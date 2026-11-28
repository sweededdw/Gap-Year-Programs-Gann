// The live sky over Jerusalem on the login page. The chip shows the local time and the weather there, and
// every photo is tinted to match: a gold glow around sunrise and sunset, deep blue with stars at night,
// greyer under cloud. The sun's height is worked out here from the clock (no service needed); the weather
// comes from Open-Meteo (free, no key) and is kept for 15 minutes. If the weather can't load, the chip
// shows just the time and the tint still follows the sun.
// Preview another time of day with ?sky=day | golden | sunset | dusk | night (and ?wx=<WMO code>).
(function () {
  "use strict";
  const scene = document.querySelector(".scene");
  const chip = document.getElementById("sky-chip");
  if (!scene || !chip) return;
  const timeEl = document.getElementById("sky-time"), wxEl = document.getElementById("sky-wx"), icEl = document.getElementById("sky-ic");
  const LAT = 31.7683, LON = 35.2137, TZ = "Asia/Jerusalem";
  const q = new URLSearchParams(location.search);
  const PRESET = { day: 40, golden: 2, sunset: -1, dusk: -7, night: -20 }[q.get("sky")];
  const fahrenheit = /^en(-US)?$/i.test(navigator.language || "en-US");
  const clamp = (v) => Math.max(0, Math.min(1, v));
  let wx = null; // { code, temp (C), cloud (0-100) }

  // Solar elevation in degrees (the usual low-precision formulas; good to a fraction of a degree).
  function sunElevation(t) {
    const r = Math.PI / 180, d = t / 86400000 - 10957.5; // days since J2000.0
    const g = (357.529 + 0.98560028 * d) * r;
    const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r;
    const e = (23.439 - 0.00000036 * d) * r;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const gmst = ((18.697374558 + 24.06570982441908 * d) % 24) * 15 * r;
    const h = gmst + LON * r - ra;
    return Math.asin(Math.sin(LAT * r) * Math.sin(dec) + Math.cos(LAT * r) * Math.cos(dec) * Math.cos(h)) / r;
  }

  // WMO weather codes, as Open-Meteo reports them.
  function describe(c) {
    if (c === 0) return ["Clear", "clear"];
    if (c === 1) return ["Mostly clear", "clear"];
    if (c === 2) return ["Partly cloudy", "cloud"];
    if (c === 3) return ["Cloudy", "cloud"];
    if (c === 45 || c === 48) return ["Fog", "cloud"];
    if (c >= 51 && c <= 57) return ["Drizzle", "rain"];
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return ["Rain", "rain"];
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ["Snow", "snow"];
    if (c >= 95) return ["Thunderstorms", "rain"];
    return ["", "clear"];
  }
  function overcast() {
    if (!wx) return 0;
    const kind = describe(wx.code)[1];
    const byCode = { clear: 0, cloud: wx.code === 2 ? 0.35 : 0.7, rain: 0.85, snow: 0.8 }[kind];
    return Math.max(byCode, wx.cloud != null ? (wx.cloud / 100) * 0.6 : 0);
  }

  const SVG = (p) => '<svg class="ic" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>";
  const ICONS = {
    sun: SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
    low: SVG('<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 9V3M4.22 10.22l1.42 1.42M1 18h2M21 18h2M18.36 11.64l1.42-1.42M23 22H1"/>'),
    moon: SVG('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
    cloud: SVG('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>'),
    rain: SVG('<path d="M20 16.6A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/><path d="M8 19v2M8 13v2M16 19v2M16 13v2M12 21v2M12 15v2"/>'),
  };

  let lastIcon = "";
  function paint() {
    const now = Date.now();
    const elev = PRESET != null ? PRESET : sunElevation(now);
    const rising = PRESET != null ? false : sunElevation(now + 600000) > elev;
    const oc = overcast();
    // Weights for each layer, 0 to 1.
    const gold = clamp(1 - Math.abs(elev - 1) / (elev > 1 ? 12 : 7)) * (1 - 0.55 * oc);
    const glow = clamp(1 - Math.abs(elev + 1) / 5) * (1 - 0.6 * oc);
    const night = clamp((-elev - 1) / 10);
    const stars = clamp((-elev - 5) / 7) * (1 - oc);
    const s = scene.style;
    s.setProperty("--k-gold", gold.toFixed(3));
    s.setProperty("--k-glow", glow.toFixed(3));
    s.setProperty("--k-night", night.toFixed(3));
    s.setProperty("--k-stars", stars.toFixed(3));
    s.setProperty("--k-grey", (oc * (1 - 0.5 * night)).toFixed(3));
    // Mornings run pinker, evenings more orange.
    s.setProperty("--gold-a", rising ? "#ffb48a" : "#ff9a3d");
    s.setProperty("--gold-b", rising ? "#ffd9b0" : "#ffc76b");
    const phase = elev > 14 ? "day" : elev > -1 ? "golden" : elev > -6 ? "sunset" : elev > -12 ? "dusk" : "night";
    scene.dataset.sky = phase;

    // The chip: Jerusalem's clock, then the weather once it's in.
    let t;
    try { t = new Intl.DateTimeFormat(undefined, { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(now); }
    catch (e) { t = ""; }
    timeEl.textContent = t;
    const [label, kind] = wx ? describe(wx.code) : ["", "clear"];
    if (wx && typeof wx.temp === "number") {
      const deg = Math.round(fahrenheit ? wx.temp * 9 / 5 + 32 : wx.temp);
      wxEl.textContent = deg + "°" + (fahrenheit ? "F" : "C");
      if (label) { const c = document.createElement("span"); c.className = "sky-cond"; c.textContent = " " + label; wxEl.appendChild(c); }
      wxEl.hidden = false;
    } else wxEl.hidden = true;
    const icon = kind === "rain" || kind === "snow" ? "rain" : kind === "cloud" && oc > 0.5 ? "cloud" : elev > 6 ? "sun" : elev > -6 ? "low" : "moon";
    if (icon !== lastIcon) { icEl.innerHTML = ICONS[icon]; lastIcon = icon; }
    const when = { day: "Daytime", golden: rising ? "Sunrise" : "Golden hour", sunset: rising ? "Dawn" : "Sunset", dusk: rising ? "First light" : "Dusk", night: "Night" }[phase];
    chip.title = when + " in Jerusalem right now";
  }

  // Stars: two layers of tiny dots (box-shadows on one pixel) that twinkle out of step. Redrawn on resize.
  const layers = scene.querySelectorAll(".sky-stars i");
  function seeded(n) { let x = n; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
  function drawStars() {
    const w = scene.clientWidth, h = scene.clientHeight * 0.7;
    if (!w || !h) return;
    const count = Math.round(Math.min(160, (w * h) / 4200));
    layers.forEach((el, k) => {
      const rnd = seeded(7 + k * 101), out = [];
      for (let i = 0; i < count; i++) {
        const big = rnd() > 0.9;
        out.push(Math.round(rnd() * w) + "px " + Math.round(rnd() * h) + "px 0 " + (big ? "0.6px" : "0") + " rgba(255,255,255," + (0.45 + rnd() * 0.55).toFixed(2) + ")");
      }
      el.style.boxShadow = out.join(",");
    });
  }
  let rs = null;
  addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(drawStars, 200); });

  const KEY = "gyf:jlm-wx";
  function loadWeather() {
    const forced = q.get("wx");
    if (forced != null) { wx = { code: +forced, temp: 18, cloud: null }; paint(); return; }
    try {
      const c = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (c && Date.now() - c.at < 15 * 60000) { wx = c.wx; paint(); return; }
    } catch (e) { /* storage blocked */ }
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const stop = setTimeout(() => ctl && ctl.abort(), 8000);
    fetch("https://api.open-meteo.com/v1/forecast?latitude=" + LAT + "&longitude=" + LON + "&current=temperature_2m,weather_code,cloud_cover&timezone=" + encodeURIComponent(TZ), ctl ? { signal: ctl.signal } : {})
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const c = d && d.current;
        if (!c || typeof c.weather_code !== "number") return;
        wx = { code: c.weather_code, temp: c.temperature_2m, cloud: c.cloud_cover };
        try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), wx: wx })); } catch (e) { /* storage blocked */ }
        paint();
      })
      .catch(() => { /* offline or blocked: time only */ })
      .then(() => clearTimeout(stop));
  }

  drawStars();
  paint();
  loadWeather();
  // Tick on the minute so the clock turns over on time; the weather refreshes every 15 minutes.
  setTimeout(function tick() { paint(); setTimeout(tick, 60000 - (Date.now() % 60000) + 50); }, 60000 - (Date.now() % 60000) + 50);
  setInterval(() => { if (!document.hidden) loadWeather(); }, 15 * 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(); });
  window.GYF_SKY = { elevation: () => (PRESET != null ? PRESET : sunElevation(Date.now())), sunElevation: sunElevation };
})();
