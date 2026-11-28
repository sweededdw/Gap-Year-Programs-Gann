// Ambient sound for the login scenery: waves, birds or desert wind, matching the photo on screen. It is off
// until the sound button is pressed (browsers only allow audio after a tap), and it crossfades when the
// photo changes to a place with a different sound. Everything is made live with the Web Audio API from
// filtered noise and short tones, so there are no audio files to download. It fades out while the tab is
// hidden. Each photo's sound is its data-sound attribute (waves | birds | wind).
(function () {
  "use strict";
  const btn = document.getElementById("sound-btn");
  const nameEl = document.getElementById("sound-name");
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!btn) return;
  if (!AC) { btn.hidden = true; return; }

  const NAMES = { waves: "Waves", birds: "Birds", wind: "Desert wind" };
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

  // Each soundscape: an output gain, a scheduler tick (called every 250ms with the time), and its sources.
  function makeScape(kind) {
    const out = gain(0), srcs = [], nodes = [];
    const sc = { kind, out, srcs, next: 0, tick: null };
    out.connect(master);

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
    sc.nodes = nodes;
    return sc;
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
      master.gain.linearRampToValueAtTime(0.7, t + 1);
    } else if (ctx) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 0.5);
      setTimeout(() => { if (!on && ctx.state === "running") ctx.suspend(); }, 600);
    }
  }
  function label() {
    nameEl.textContent = on ? NAMES[want] : "Sound";
    btn.setAttribute("aria-label", on ? "Turn off the " + NAMES[want].toLowerCase() + " sound" : "Play the sound of this place");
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
    else { ctx.resume(); master.gain.linearRampToValueAtTime(0.7, t + 0.8); }
  });
  window.GYF_AMBIENT = { state: () => ({ on: on, want: want, playing: playing, live: Object.keys(scapes), ctx: ctx ? ctx.state : null }) };
})();
