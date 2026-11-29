// Jerusalem right now, in a chip on the login page: the local time and the weather there. The photos are
// shown as they are (no tint). The sun's height, worked out from the clock, only picks the chip's icon
// (sun, low sun, moon); the weather comes from Open-Meteo (free, no key) and is kept for 15 minutes. If it
// can't load, the chip shows just the time.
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
    return { clear: 0, cloud: wx.code === 2 ? 0.35 : 0.7, rain: 0.85, snow: 0.8 }[kind];
  }

  // Material Icons (via @mui/icons-material, MIT), like the rest of the site.
  const SVG = (p) => '<svg class="ic" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">' + p + "</svg>";
  const ICONS = {
    sun: SVG('<path d="M12 9c1.65 0 3 1.35 3 3s-1.35 3-3 3-3-1.35-3-3 1.35-3 3-3m0-2c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5M2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1m18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1M11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1m0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1M5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0z"/>'),
    low: SVG('<path d="m19.07 9.37.71-.71c.39-.39.39-1.02 0-1.41a.996.996 0 0 0-1.41 0l-.71.71c-.39.39-.39 1.02 0 1.41.38.39 1.02.39 1.41 0M21 18H3c-.55 0-1 .45-1 1s.45 1 1 1h18c.55 0 1-.45 1-1s-.45-1-1-1M12 7c.56 0 1-.45 1-1V5c0-.55-.45-1-1-1s-1 .45-1 1v1c0 .55.45 1 1 1M4.96 9.34c.39.39 1.02.39 1.41 0s.39-1.02 0-1.41l-.71-.71a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41zM19 16c0-3.87-3.13-7-7-7s-7 3.13-7 7z"/>'),
    moon: SVG('<path d="M9.37 5.51c-.18.64-.27 1.31-.27 1.99 0 4.08 3.32 7.4 7.4 7.4.68 0 1.35-.09 1.99-.27C17.45 17.19 14.93 19 12 19c-3.86 0-7-3.14-7-7 0-2.93 1.81-5.45 4.37-6.49M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1"/>'),
    cloud: SVG('<path d="M12 6c2.62 0 4.88 1.86 5.39 4.43l.3 1.5 1.53.11c1.56.1 2.78 1.41 2.78 2.96 0 1.65-1.35 3-3 3H6c-2.21 0-4-1.79-4-4 0-2.05 1.53-3.76 3.56-3.97l1.07-.11.5-.95C8.08 7.14 9.94 6 12 6m0-2C9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96C18.67 6.59 15.64 4 12 4"/>'),
    rain: SVG('<path d="M14.5 6.92 13 5.77V3.4c0-.26.22-.48.5-.48s.5.21.5.48V4h2v-.6C16 2.07 14.88 1 13.5 1S11 2.07 11 3.4v2.37L9.5 6.92 6 6.07l5.05 15.25c.15.45.55.68.95.68s.8-.23.95-.69L18 6.07zM13.28 8.5l.76.58.92-.23L13 14.8V8.29zm-3.32.59.76-.58.28-.22v6.51L9.03 8.86z"/>'),
  };

  let lastIcon = "";
  function paint() {
    const now = Date.now();
    const elev = PRESET != null ? PRESET : sunElevation(now);
    const rising = PRESET != null ? false : sunElevation(now + 600000) > elev;
    const oc = overcast();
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

  paint();
  loadWeather();
  // Tick on the minute so the clock turns over on time; the weather refreshes every 15 minutes.
  setTimeout(function tick() { paint(); setTimeout(tick, 60000 - (Date.now() % 60000) + 50); }, 60000 - (Date.now() % 60000) + 50);
  setInterval(() => { if (!document.hidden) loadWeather(); }, 15 * 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) paint(); });
  window.GYF_SKY = { elevation: () => (PRESET != null ? PRESET : sunElevation(Date.now())), sunElevation: sunElevation };
})();
