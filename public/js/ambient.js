// Ambient sound for the login scenery, matching the photo on screen. It is off until the sound button is
// pressed (browsers only allow audio after a tap), and it crossfades when the photo changes. Everything is made
// live with the Web Audio API from filtered noise and short tones, so there are no audio files to download.
// It fades out while the tab is hidden.
// Each photo's sound is its data-sound attribute: a mix of layers, each with an optional level, e.g.
// "chatter feet:0.7 birds:0.4". Layers: waves, lapping (small waves on a lake), wind (desert wind), breeze,
// birds, gulls, chatter (a crowd talking), feet (people walking), water (a stream or fountain), bees, clinks
// (market stalls). The button names the first two.
// Two layers are real recordings instead: market (the Carmel Market in Tel Aviv, by TOC1 on Freesound,
// https://freesound.org/s/217203/, CC0) and kotel (prayer at the Western Wall, by Oh_my_dear_deer on
// Freesound, https://freesound.org/s/524354/, CC BY 4.0; credited on the page while it plays). They download
// only when sound is turned on, and loop seamlessly.
(function () {
  "use strict";
  const btn = document.getElementById("sound-btn");
  const nameEl = document.getElementById("sound-name");
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!btn) return;
  if (!AC) { btn.hidden = true; return; }

  const NAMES = { waves: "Waves", lapping: "Lapping water", wind: "Desert wind", breeze: "Breeze", birds: "Birds", gulls: "Gulls",
    chatter: "Chatter", feet: "Footsteps", water: "Running water", bees: "Bees", clinks: "Market stalls", market: "Market crowd", kotel: "Prayer" };
  const parse = (mix) => String(mix || "waves").trim().split(/\s+/).map((x) => { const [k, v] = x.split(":"); return { kind: k, level: v ? +v : 1 }; }).filter((l) => NAMES[l.kind]);
  // Each layer's level on its own, measured, then trimmed so they sit together: steady beds around -27 to
  // -30 dB, calls and footsteps loud enough to pick out over them.
  const TRIM = { waves: 0.75, lapping: 1.4, wind: 1, breeze: 1.8, birds: 1.3, gulls: 7, chatter: 4.4, feet: 3.5, water: 3.2, bees: 7, clinks: 9, market: 1.2, kotel: 2.5 };
  // Recorded layers, with the part to loop (seconds; skips each recording's own fade-in and fade-out). The
  // market averages -35 dB and the Western Wall -41 dB; their trims put both near -33 dB, a background bed.
  const RECORDINGS = {
    market: { url: "/media/sounds/carmel-market.mp3", from: 3, to: 52 },
    kotel: { url: "/media/sounds/western-wall.mp3", from: 5, to: 57 },
  };
  const nameOf = (mix) => { const n = parse(mix).slice(0, 2).map((l) => NAMES[l.kind]); return n.length > 1 ? n[0] + " and " + n[1].toLowerCase() : n[0] || "Sound"; };
  // Overall volume of every scene (0.7 at first; the user asked for everything 30% quieter: 0.7 x 0.7).
  const VOLUME = 0.49;
  let ctx = null, master = null, on = false, want = currentSound(), playing = null;
  const scapes = {}; // kind -> live soundscape while it plays or fades
  const rnd = (a, b) => a + Math.random() * (b - a);

  function currentSound() {
    const s = window.GYF_SCENE && window.GYF_SCENE.current();
    return (s && s.sound) || (document.querySelector(".scene-slide.on") || {}).dataset?.sound || "waves";
  }

  // ---- Noise ----
  const buffers = {};
  function noise(kind) {
    if (buffers[kind]) return buffers[kind];
    const len = ctx.sampleRate * 6, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "white") d[i] = w * 0.5;
      else if (kind === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else { // pink (Paul Kellet's filter)
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
    }
    // Crossfade the loop point so it doesn't click.
    const f = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[len - f + i] * (1 - k); }
    return (buffers[kind] = b);
  }
  function source(kind) {
    const s = ctx.createBufferSource();
    s.buffer = noise(kind); s.loop = true; s.start(ctx.currentTime, rnd(0, 5));
    return s;
  }
  function filter(type, freq, Q) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (Q != null) f.Q.value = Q; return f; }
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function chain() { for (let i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); return arguments[arguments.length - 1]; }

  // A soundscape is a mix of layers: one output gain, and each layer with its own level, sources and a
  // scheduler tick (called every 250ms with the time).
  function makeScape(mix) {
    const out = gain(0), srcs = [], ticks = [];
    out.connect(master);
    parse(mix).forEach((l) => {
      const lg = gain(l.level * (TRIM[l.kind] || 1)); lg.connect(out);
      const layer = makeLayer(l.kind, lg);
      layer.srcs.forEach((x) => srcs.push(x));
      if (layer.tick) ticks.push(layer.tick);
    });
    return { kind: mix, out, srcs, tick: (t) => ticks.forEach((f) => f(t)) };
  }

  // A recording, decoded once and made loopable: its last 2 seconds are blended into its start (equal
  // power), so the loop has no seam.
  const recs = {};
  let recPlaying = 0;
  function recording(kind) {
    if (!recs[kind]) {
      const R = RECORDINGS[kind];
      recs[kind] = fetch(R.url)
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej)))
        .then((buf) => {
          const a = Math.min(Math.floor((R.from || 0) * buf.sampleRate), buf.length - 1);
          const b = Math.max(a + 1, Math.min(buf.length, Math.floor((R.to || buf.duration) * buf.sampleRate)));
          const span = b - a, f = Math.min(Math.floor(buf.sampleRate * 2), Math.floor(span / 4)), len = span - f;
          const out = ctx.createBuffer(buf.numberOfChannels, len, buf.sampleRate);
          for (let c = 0; c < buf.numberOfChannels; c++) {
            const src = buf.getChannelData(c).subarray(a, b), dst = out.getChannelData(c);
            dst.set(src.subarray(0, len));
            for (let i = 0; i < f; i++) { const k = i / f; dst[i] = src[i] * Math.sqrt(k) + src[len + i] * Math.sqrt(1 - k); }
          }
          return out;
        })
        .catch(() => { delete recs[kind]; return null; }); // try again next time; meanwhile this layer is silent
    }
    return recs[kind];
  }

  function makeLayer(kind, out) {
    const srcs = [], nodes = [];
    const sc = { srcs, next: 0, tick: null };

    if (RECORDINGS[kind]) {
      // Starts as soon as the file is ready, at a random point so it doesn't always open the same way.
      let src = null, stopped = false;
      srcs.push({ stop() { stopped = true; if (src) { try { src.stop(); } catch (e) { /* already stopped */ } recPlaying--; src = null; } } });
      recording(kind).then((buf) => {
        if (!buf || stopped) return;
        src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        src.connect(out);
        src.start(ctx.currentTime + 0.05, rnd(0, buf.duration));
        recPlaying++;
      });
      return sc;
    }

    if (kind === "waves") {
      // A low, steady surf, then waves that swell, break (brighter) and draw back, with foam hiss after.
      const bed = source("brown"); srcs.push(bed);
      chain(bed, filter("lowpass", 420), gain(0.22), out);
      const swellSrc = source("brown"), swellF = filter("lowpass", 300, 0.6), swellG = gain(0.04); srcs.push(swellSrc);
      chain(swellSrc, swellF, swellG, out);
      const foamSrc = source("white"), foamF = filter("highpass", 2600), foamG = gain(0); srcs.push(foamSrc);
      chain(foamSrc, foamF, filter("lowpass", 9000), foamG, out);
      sc.tick = (t) => {
        if (t < sc.next) return;
        const rise = rnd(1.8, 3), fall = rnd(3.2, 5), peak = rnd(0.55, 0.95), t0 = Math.max(t, sc.next);
        swellG.gain.cancelScheduledValues(t0); swellG.gain.setValueAtTime(swellG.gain.value, t0);
        swellG.gain.linearRampToValueAtTime(peak, t0 + rise);
        swellG.gain.setTargetAtTime(0.04, t0 + rise, fall / 3);
        swellF.frequency.cancelScheduledValues(t0); swellF.frequency.setValueAtTime(swellF.frequency.value, t0);
        swellF.frequency.linearRampToValueAtTime(rnd(1300, 2300), t0 + rise);
        swellF.frequency.setTargetAtTime(300, t0 + rise, fall / 3);
        foamG.gain.cancelScheduledValues(t0); foamG.gain.setValueAtTime(0, t0);
        foamG.gain.setTargetAtTime(peak * 0.16, t0 + rise - 0.2, 0.25);
        foamG.gain.setTargetAtTime(0, t0 + rise + 0.6, fall / 4);
        sc.next = t0 + rise + rnd(3.5, 6.5);
      };
    } else if (kind === "wind") {
      // Broad wind whose pitch and strength wander, a low rumble, and a faint whistle in the gusts.
      const a = source("pink"), aF = filter("bandpass", 500, 0.7), aG = gain(0.45); srcs.push(a);
      chain(a, aF, aG, out);
      const r = source("brown"), rG = gain(0.3); srcs.push(r);
      chain(r, filter("lowpass", 170), rG, out);
      const w = source("white"), wF = filter("bandpass", 1100, 9), wG = gain(0); srcs.push(w);
      chain(w, wF, wG, out);
      sc.tick = (t) => {
        if (t < sc.next) return;
        const gust = Math.random();
        aF.frequency.setTargetAtTime(rnd(260, 850), t, rnd(0.8, 1.8));
        aG.gain.setTargetAtTime(0.25 + gust * 0.55, t, rnd(0.9, 1.6));
        rG.gain.setTargetAtTime(rnd(0.18, 0.4), t, 1.5);
        wF.frequency.setTargetAtTime(rnd(700, 1500), t, 1.2);
        wG.gain.setTargetAtTime(gust > 0.6 ? rnd(0.05, 0.14) : 0, t, 1);
        sc.next = t + rnd(1.5, 3.5);
      };
    } else if (kind === "breeze") {
      // Everyday wind: softer and higher than the desert wind, rising and settling slowly, with a leafy hiss.
      const a = source("pink"), aF = filter("bandpass", 700, 0.5), aG = gain(0.16); srcs.push(a);
      chain(a, aF, aG, out);
      const h = source("white"), hG = gain(0.015); srcs.push(h);
      chain(h, filter("highpass", 3200), filter("lowpass", 8000), hG, out);
      sc.tick = (t) => {
        if (t < sc.next) return;
        const puff = Math.random();
        aF.frequency.setTargetAtTime(rnd(450, 1100), t, rnd(1.5, 3));
        aG.gain.setTargetAtTime(0.08 + puff * 0.16, t, rnd(1.4, 2.6));
        hG.gain.setTargetAtTime(0.008 + puff * 0.03, t, 1.8);
        sc.next = t + rnd(2.5, 5);
      };
    } else if (kind === "lapping") {
      // Small waves on a still shore: a quiet bed and a soft lap every couple of seconds.
      const bed = source("brown"); srcs.push(bed);
      chain(bed, filter("lowpass", 300), gain(0.08), out);
      const lap = source("brown"), lapF = filter("lowpass", 500, 0.7), lapG = gain(0); srcs.push(lap);
      chain(lap, lapF, lapG, out);
      const sp = source("white"), spF = filter("bandpass", 1800, 1.1), spG = gain(0); srcs.push(sp);
      chain(sp, spF, spG, out);
      sc.tick = (t) => {
        if (t < sc.next) return;
        const t0 = Math.max(t, sc.next), up = rnd(0.35, 0.6), pk = rnd(0.25, 0.5);
        lapG.gain.setValueAtTime(lapG.gain.value, t0); lapG.gain.linearRampToValueAtTime(pk, t0 + up); lapG.gain.setTargetAtTime(0, t0 + up, rnd(0.35, 0.6));
        lapF.frequency.setValueAtTime(380, t0); lapF.frequency.linearRampToValueAtTime(rnd(700, 1000), t0 + up); lapF.frequency.setTargetAtTime(380, t0 + up, 0.5);
        spG.gain.setValueAtTime(0, t0 + up - 0.05); spG.gain.linearRampToValueAtTime(pk * 0.08, t0 + up + 0.02); spG.gain.setTargetAtTime(0, t0 + up + 0.05, 0.18);
        sc.next = t0 + rnd(1.6, 3.2);
      };
    } else if (kind === "water") {
      // A stream or fountain: steady rush plus many tiny bubbles (short rising tones).
      const r = source("white"), rG = gain(0.05); srcs.push(r);
      chain(r, filter("bandpass", 1400, 0.6), filter("lowpass", 5000), rG, out);
      const r2 = source("pink"); srcs.push(r2);
      chain(r2, filter("lowpass", 700), gain(0.06), out);
      let until = 0;
      sc.tick = (t) => {
        if (until < t) until = t;
        while (until < t + 0.3) {
          until += rnd(0.03, 0.12);
          const o = ctx.createOscillator(), g = gain(0), f = rnd(500, 1500), d = rnd(0.02, 0.05);
          o.type = "sine"; chain(o, g, out);
          o.frequency.setValueAtTime(f, until); o.frequency.exponentialRampToValueAtTime(f * rnd(1.4, 2), until + d);
          g.gain.setValueAtTime(0, until); g.gain.linearRampToValueAtTime(rnd(0.006, 0.02), until + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, until + d);
          o.start(until); o.stop(until + d + 0.02); o.onended = () => g.disconnect();
        }
      };
    } else if (kind === "chatter") {
      // A crowd talking: a murmur bed that rises and falls with the rhythm of speech, and a few nearer
      // voices (a buzzing tone through two moving vowel filters) speaking in short phrases.
      const m = source("pink"), mG = gain(0.12), f1 = filter("bandpass", 480, 1.3), f2 = filter("bandpass", 1350, 1.6); srcs.push(m);
      m.connect(f1); m.connect(f2); f1.connect(mG); f2.connect(mG);
      chain(mG, filter("lowpass", 3200), out);
      const voices = [0, 1, 2].map(() => {
        const female = Math.random() > 0.5;
        return { f0: female ? rnd(185, 235) : rnd(100, 140), pan: rnd(-0.8, 0.8), level: rnd(0.018, 0.035), next: 0 };
      });
      const VOWELS = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [440, 1020], [660, 1700], [300, 870]];
      let beat = 0;
      sc.tick = (t) => {
        if (beat < t) beat = t;
        while (beat < t + 0.3) { beat += rnd(0.09, 0.2); mG.gain.setTargetAtTime(rnd(0.06, 0.16), beat, 0.05); }
        voices.forEach((v) => {
          if (t < v.next) return;
          const t0 = Math.max(t, v.next) + rnd(0, 0.2), n = 3 + Math.floor(Math.random() * 6);
          const o = ctx.createOscillator(), a = filter("bandpass", 600, 6), b = filter("bandpass", 1500, 8), g = gain(0);
          const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
          o.type = "sawtooth"; o.connect(a); o.connect(b); a.connect(g); b.connect(g);
          const lp = filter("lowpass", 2600);
          if (pan) { pan.pan.value = v.pan; chain(g, lp, pan, out); } else chain(g, lp, out);
          let s = t0;
          for (let i = 0; i < n; i++) {
            const d = rnd(0.11, 0.22), vw = VOWELS[Math.floor(Math.random() * VOWELS.length)];
            const pitch = v.f0 * (1 + (Math.random() - 0.5) * 0.18) * (i === n - 1 ? 0.88 : 1);
            o.frequency.setTargetAtTime(pitch, s, 0.03);
            a.frequency.setTargetAtTime(vw[0], s, 0.025); b.frequency.setTargetAtTime(vw[1], s, 0.025);
            g.gain.setTargetAtTime(v.level, s, 0.02); g.gain.setTargetAtTime(0.0001, s + d * 0.75, 0.03);
            s += d + rnd(0.01, 0.06);
          }
          o.start(t0); o.stop(s + 0.2);
          o.onended = () => { g.disconnect(); lp.disconnect(); if (pan) pan.disconnect(); };
          v.next = s + rnd(0.8, 3.5);
        });
      };
    } else if (kind === "feet") {
      // People walking past: a few walkers, each with their own pace, weight and side, coming and going.
      const walkers = [0, 1, 2, 3].map(() => ({ pace: rnd(0.48, 0.62), pan: rnd(-0.9, 0.9), tone: rnd(800, 2000), level: rnd(0.08, 0.16), next: 0, left: 0 }));
      sc.tick = (t) => {
        walkers.forEach((w) => {
          while (w.next < t + 0.3) {
            if (w.next < t) w.next = t + rnd(0, 0.4);
            if (w.left <= 0) { // start a new pass after a pause
              w.left = 6 + Math.floor(Math.random() * 14); w.pan = rnd(-0.9, 0.9); w.drift = rnd(-0.08, 0.08); w.pace = rnd(0.48, 0.62);
              w.next += rnd(0.5, 3); continue;
            }
            step(w, w.next, out);
            w.left--; w.pan = Math.max(-1, Math.min(1, w.pan + w.drift));
            w.next += w.pace * rnd(0.94, 1.06);
          }
        });
      };
    } else if (kind === "gulls") {
      // Seagulls now and then, far off: a rising-then-falling cry, two to four times.
      const birds = [0, 1].map(() => ({ pan: rnd(-0.9, 0.9), pitch: rnd(0.9, 1.15), next: 0 }));
      sc.tick = (t) => {
        birds.forEach((b) => {
          if (t < b.next) return;
          const t0 = Math.max(t, b.next) + rnd(0.5, 4);
          gull(b, t0, out);
          b.next = t0 + rnd(5, 13);
        });
      };
    } else if (kind === "bees") {
      // A bee drifting past every so often: a soft buzz that swells and fades as it goes by.
      sc.tick = (t) => {
        if (t < sc.next) return;
        const t0 = Math.max(t, sc.next) + rnd(0.5, 3), d = rnd(1.8, 3.5), f = rnd(190, 250);
        const o = ctx.createOscillator(), bp = filter("bandpass", f * 2, 2), g = gain(0);
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        o.type = "sawtooth"; chain(o, bp, g);
        if (pan) { pan.pan.setValueAtTime(rnd(-1, -0.3), t0); pan.pan.linearRampToValueAtTime(rnd(0.3, 1), t0 + d); g.connect(pan); pan.connect(out); } else g.connect(out);
        o.frequency.setValueAtTime(f * 1.04, t0); o.frequency.linearRampToValueAtTime(f * 0.96, t0 + d);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(rnd(0.02, 0.04), t0 + d / 2); g.gain.linearRampToValueAtTime(0, t0 + d);
        o.start(t0); o.stop(t0 + d + 0.05); o.onended = () => { g.disconnect(); if (pan) pan.disconnect(); };
        sc.next = t0 + d + rnd(3, 9);
      };
    } else if (kind === "clinks") {
      // Market stalls: glass and metal now and then (a few bell-like partials that ring briefly).
      sc.tick = (t) => {
        if (t < sc.next) return;
        const t0 = Math.max(t, sc.next) + rnd(0, 0.3), f = rnd(1300, 2800), L = rnd(0.015, 0.04);
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, g = gain(1);
        if (pan) { pan.pan.value = rnd(-0.9, 0.9); chain(g, pan, out); } else g.connect(out);
        [1, 2.76, 5.4].forEach((k, i) => {
          const o = ctx.createOscillator(), og = gain(0), d = rnd(0.18, 0.45) / (i + 1);
          o.frequency.value = f * k; chain(o, og, g);
          og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(L / (i + 1), t0 + 0.003); og.gain.exponentialRampToValueAtTime(0.0003, t0 + d);
          o.start(t0); o.stop(t0 + d + 0.02);
          if (i === 0) o.onended = () => { g.disconnect(); if (pan) pan.disconnect(); };
        });
        sc.next = t0 + rnd(1.2, 4.5);
      };
    } else {
      // Birds: soft air underneath, and a few birds, each with its own voice and spot, calling now and then.
      const air = source("pink"); srcs.push(air);
      chain(air, filter("highpass", 250), filter("lowpass", 1600), gain(0.07), out);
      const flock = [0, 1, 2, 3].map((i) => ({
        type: ["chirp", "warble", "whistle", "trill"][i], pitch: rnd(0.85, 1.2), pan: rnd(-0.85, 0.85), level: rnd(0.1, 0.22), next: 0,
      }));
      sc.tick = (t) => {
        flock.forEach((b) => {
          if (t < b.next) return;
          const t0 = Math.max(t, b.next) + rnd(0, 0.2);
          sing(b, t0, out, nodes);
          b.next = t0 + rnd(1.2, 6) * (b.type === "whistle" ? 1.6 : 1);
        });
      };
    }
    return sc;
  }

  // One footstep: a short scuff (filtered noise) on a soft heel thump.
  function step(w, t, out) {
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, g = gain(1);
    if (pan) { pan.pan.value = w.pan; chain(g, pan, out); } else g.connect(out);
    const n = ctx.createBufferSource(); n.buffer = noise("white");
    const bp = filter("bandpass", w.tone * rnd(0.9, 1.1), 1.2), ng = gain(0), d = rnd(0.045, 0.08), L = w.level * rnd(0.7, 1);
    chain(n, bp, ng, g);
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(L, t + 0.003); ng.gain.exponentialRampToValueAtTime(0.0004, t + d);
    n.start(t, rnd(0, 5)); n.stop(t + d + 0.02);
    const o = ctx.createOscillator(), og = gain(0);
    o.frequency.setValueAtTime(rnd(80, 110), t); o.frequency.exponentialRampToValueAtTime(50, t + 0.06); chain(o, og, g);
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(L * 0.9, t + 0.004); og.gain.exponentialRampToValueAtTime(0.0004, t + 0.07);
    o.start(t); o.stop(t + 0.09);
    o.onended = () => { g.disconnect(); if (pan) pan.disconnect(); };
  }

  // One gull: a few "kyow" cries, each rising then falling, through a narrow nasal filter.
  function gull(b, t, out) {
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, g = gain(0);
    const o = ctx.createOscillator(), bp = filter("bandpass", 1900 * b.pitch, 3), lp = filter("lowpass", 4200);
    o.type = "sawtooth"; chain(o, bp, lp, g);
    if (pan) { pan.pan.value = b.pan; chain(g, pan, out); } else g.connect(out);
    const n = 2 + Math.floor(Math.random() * 3), L = rnd(0.03, 0.06);
    let s = t;
    for (let i = 0; i < n; i++) {
      const d = rnd(0.28, 0.42), f = rnd(1150, 1400) * b.pitch;
      o.frequency.setValueAtTime(f * 0.85, s); o.frequency.linearRampToValueAtTime(f * 1.25, s + d * 0.3); o.frequency.exponentialRampToValueAtTime(f * 0.7, s + d);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(L, s + 0.03); g.gain.setValueAtTime(L, s + d * 0.5); g.gain.linearRampToValueAtTime(0, s + d);
      s += d + rnd(0.1, 0.22);
    }
    o.start(t); o.stop(s + 0.05);
    o.onended = () => { g.disconnect(); if (pan) pan.disconnect(); };
  }

  // One call from one bird, on its own short-lived oscillator(s).
  function sing(b, t, out, nodes) {
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const g = gain(0);
    if (pan) { pan.pan.value = b.pan; chain(g, pan, out); } else g.connect(out);
    const o = ctx.createOscillator(); o.type = "sine";
    o.connect(g);
    const p = b.pitch, L = b.level;
    let end = t;
    if (b.type === "chirp") {
      const n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const s = t + i * rnd(0.12, 0.18), d = rnd(0.06, 0.1);
        o.frequency.setValueAtTime(rnd(4200, 5200) * p, s);
        o.frequency.exponentialRampToValueAtTime(rnd(2500, 3100) * p, s + d);
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(L, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, s + d);
        end = s + d;
      }
    } else if (b.type === "warble") {
      const d = rnd(0.35, 0.75), lfo = ctx.createOscillator(), depth = gain(rnd(250, 520) * p);
      lfo.frequency.value = rnd(16, 32); chain(lfo, depth, o.frequency); lfo.start(t); lfo.stop(t + d + 0.05);
      o.frequency.setValueAtTime(rnd(2800, 3700) * p, t);
      o.frequency.linearRampToValueAtTime(rnd(2600, 4000) * p, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L * 0.8, t + 0.04);
      g.gain.setValueAtTime(L * 0.8, t + d - 0.08); g.gain.linearRampToValueAtTime(0, t + d);
      end = t + d;
    } else if (b.type === "whistle") {
      const f1 = rnd(2000, 2500) * p, f2 = f1 * rnd(0.72, 0.82);
      o.frequency.setValueAtTime(f1, t); o.frequency.linearRampToValueAtTime(f1 * 1.03, t + 0.18);
      o.frequency.setValueAtTime(f2, t + 0.24); o.frequency.linearRampToValueAtTime(f2 * 0.97, t + 0.52);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L * 0.7, t + 0.03);
      g.gain.linearRampToValueAtTime(0, t + 0.19); g.gain.linearRampToValueAtTime(L * 0.7, t + 0.27);
      g.gain.linearRampToValueAtTime(0, t + 0.52);
      end = t + 0.52;
    } else { // trill
      const n = 10 + Math.floor(Math.random() * 9), rate = rnd(18, 26), f = rnd(3600, 4600) * p;
      for (let i = 0; i < n; i++) {
        const s = t + i / rate, d = 0.6 / rate;
        o.frequency.setValueAtTime(f * 1.08, s); o.frequency.linearRampToValueAtTime(f * 0.92, s + d);
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(L * 0.6 * (1 - i / (n * 1.6)), s + 0.005); g.gain.linearRampToValueAtTime(0, s + d);
      }
      end = t + n / rate;
    }
    o.start(t); o.stop(end + 0.05);
    o.onended = () => { g.disconnect(); if (pan) pan.disconnect(); };
  }

  // ---- Playing ----
  let ticker = null;
  function runTicker() {
    if (ticker) return;
    ticker = setInterval(() => {
      const t = ctx.currentTime + 0.1;
      Object.keys(scapes).forEach((k) => scapes[k].tick && scapes[k].tick(t));
    }, 250);
  }
  function fadeTo(kind) {
    if (playing === kind && scapes[kind]) return;
    const t = ctx.currentTime;
    if (playing && scapes[playing]) {
      const old = scapes[playing];
      old.out.gain.cancelScheduledValues(t); old.out.gain.setValueAtTime(old.out.gain.value, t);
      old.out.gain.linearRampToValueAtTime(0, t + 1.4);
      setTimeout(() => {
        if (scapes[old.kind] !== old || playing === old.kind) return;
        old.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* already stopped */ } });
        old.out.disconnect(); delete scapes[old.kind];
      }, 1600);
    }
    playing = kind;
    const sc = scapes[kind] || (scapes[kind] = makeScape(kind));
    sc.out.gain.cancelScheduledValues(t); sc.out.gain.setValueAtTime(sc.out.gain.value, t);
    sc.out.gain.linearRampToValueAtTime(1, t + 1.6);
    sc.tick && sc.tick(t + 0.05);
  }
  function setOn(v) {
    on = v;
    btn.setAttribute("aria-pressed", String(v));
    btn.classList.toggle("is-on", v);
    label();
    if (v) {
      if (!ctx) {
        ctx = new AC();
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.ratio.value = 3;
        master = gain(0); chain(master, comp, ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      runTicker();
      fadeTo(want);
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(VOLUME, t + 1);
    } else if (ctx) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 0.5);
      setTimeout(() => { if (!on && ctx.state === "running") ctx.suspend(); }, 600);
    }
  }
  function label() {
    nameEl.textContent = on ? nameOf(want) : "Sound";
    btn.setAttribute("aria-label", on ? "Turn off the sound (" + nameOf(want).toLowerCase() + ")" : "Play the sound of this place");
  }

  btn.addEventListener("click", () => setOn(!on));
  document.addEventListener("scene:change", (e) => {
    want = (e.detail && e.detail.sound) || "waves";
    label();
    if (on && ctx) fadeTo(want);
  });
  document.addEventListener("visibilitychange", () => {
    if (!on || !ctx) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
    if (document.hidden) { master.gain.linearRampToValueAtTime(0, t + 0.3); setTimeout(() => { if (document.hidden) ctx.suspend(); }, 400); }
    else { ctx.resume(); master.gain.linearRampToValueAtTime(VOLUME, t + 0.8); }
  });
  window.GYF_AMBIENT = { state: () => ({ on: on, want: want, playing: playing, live: Object.keys(scapes), ctx: ctx ? ctx.state : null, recordingsPlaying: recPlaying }) };
})();
