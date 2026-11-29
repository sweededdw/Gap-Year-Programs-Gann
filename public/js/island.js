/*
 * Program pages: a floating "island" at the bottom of the screen, adapted by hand from Watermelon UI's
 * Scroll Island (React, MIT). The small pill shows how far down the page you are (a ring) and which
 * section you're reading. Tap it and it opens into the list of sections; pick one and the page opens that
 * drawer and scrolls to it. It shows once the page's own section tabs scroll away. It reads the page
 * app.js drew, so it needs nothing from app.js. Motion: 240ms or less, no overshoot.
 */
(function () {
  "use strict";
  const app = document.getElementById("app");
  if (!app) return;
  const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const svg = (d) => '<svg class="ic" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">' + d + "</svg>";
  // Material Icons (via @mui/icons-material, MIT), like the rest of the site.
  const CHEV = svg('<path d="M15.88 9.29 12 13.17 8.12 9.29a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.59 4.59c.39.39 1.02.39 1.41 0l4.59-4.59c.39-.39.39-1.02 0-1.41-.39-.38-1.03-.39-1.42 0"/>'), CHECK = svg('<path d="M9 16.17 5.53 12.7a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71c.39-.39.39-1.02 0-1.41a.996.996 0 0 0-1.41 0z"/>');

  const el = document.createElement("div");
  el.className = "island";
  el.hidden = true;
  el.innerHTML =
    '<div class="isl-back" aria-hidden="true"></div>' +
    '<div class="isl-box">' +
      '<nav class="isl-list" id="isl-list" aria-label="Sections on this page"><div class="isl-list-in"></div></nav>' +
      '<button type="button" class="isl-pill" aria-expanded="false" aria-controls="isl-list">' +
        '<span class="isl-ring" aria-hidden="true"></span><span class="isl-now"></span><span class="isl-chev">' + CHEV + '</span><span class="isl-pct"></span>' +
      "</button>" +
    "</div>";
  document.body.appendChild(el);
  const box = el.querySelector(".isl-box"), pill = el.querySelector(".isl-pill"), listIn = el.querySelector(".isl-list-in");
  const nowEl = el.querySelector(".isl-now"), pctEl = el.querySelector(".isl-pct"), ring = el.querySelector(".isl-ring");

  let marks = []; // [{ el, title, group, id }]
  let shown = false, open = false;

  // What's on the page: the group headings ("The year", "Application") and each drawer under them.
  function read() {
    const secs = app.querySelector(".detail .sections");
    if (!secs || !secs.querySelector("details.acc")) { marks = []; return false; }
    const state = {}; // Done / Started, from the checklist in the sidebar
    app.querySelectorAll(".toc.route a.rt").forEach((a) => {
      const id = (a.getAttribute("href") || "").slice(1);
      state[id] = a.classList.contains("rt-done") ? "done" : a.classList.contains("rt-some") ? "some" : "";
    });
    marks = [];
    let group = "";
    [...secs.children].forEach((c) => {
      if (c.matches("h2.group-h")) { group = c.textContent.trim(); return; }
      if (!c.matches("details.acc")) return;
      const h = c.querySelector("summary h2");
      marks.push({ el: c, id: c.id, title: (h ? h.textContent : c.dataset.sec || "").trim(), group, state: state[c.id] || "" });
    });
    let last = "";
    listIn.innerHTML = marks.map((m, i) => {
      const head = m.group && m.group !== last ? '<p class="isl-group">' + esc(m.group) + "</p>" : "";
      last = m.group;
      return head + '<button type="button" class="isl-item" data-i="' + i + '">' +
        '<span class="isl-dot ' + (m.state ? "is-" + m.state : "") + '" aria-hidden="true">' + (m.state === "done" ? CHECK : "") + "</span>" +
        '<span class="isl-t">' + esc(m.title) + "</span>" +
        (m.state ? '<span class="sr-only">, ' + (m.state === "done" ? "done" : "started") + "</span>" : "") + "</button>";
    }).join("");
    return true;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }

  // Where you are: the ring fills with the share of the page scrolled, and the label names the section at
  // the top third of the screen (or the first one, above them all).
  function update() {
    if (!marks.length) return setShown(false);
    const doc = document.documentElement, max = doc.scrollHeight - innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((scrollY / max) * 100))) : 100;
    ring.style.setProperty("--p", pct);
    pctEl.textContent = pct + "%";
    const line = innerHeight * 0.35;
    let cur = 0;
    marks.forEach((m, i) => { if (m.el.getBoundingClientRect().top <= line) cur = i; });
    const t = marks[cur].title;
    if (nowEl.textContent !== t) nowEl.textContent = t;
    listIn.querySelectorAll(".isl-item").forEach((b) => b.classList.toggle("on", +b.dataset.i === cur));
    // Show it once the page's own section tabs have scrolled away (that's when you lose your way around).
    const tabs = app.querySelector(".acc-nav") || app.querySelector(".school-head");
    setShown(!!tabs && tabs.getBoundingClientRect().bottom < 0);
  }
  function setShown(v) {
    if (v === shown) return;
    shown = v;
    if (v) { el.hidden = false; void el.offsetWidth; el.classList.add("in"); }
    else { setOpen(false); el.classList.remove("in"); if (reduce) el.hidden = true; }
  }
  el.addEventListener("transitionend", (e) => { if (e.target === el && !shown) el.hidden = true; });

  function setOpen(v) {
    if (v === open) return;
    open = v;
    el.classList.toggle("open", v);
    pill.setAttribute("aria-expanded", String(v));
    if (v) { const on = listIn.querySelector(".isl-item.on"); if (on) on.scrollIntoView({ block: "nearest" }); }
  }
  pill.addEventListener("click", () => setOpen(!open));
  el.querySelector(".isl-back").addEventListener("pointerdown", () => setOpen(false));
  listIn.addEventListener("click", (e) => {
    const b = e.target.closest(".isl-item");
    if (!b) return;
    const m = marks[+b.dataset.i];
    setOpen(false);
    if (!m || !m.el.isConnected) return;
    m.el.open = true;
    m.el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    const s = m.el.querySelector("summary");
    if (s) s.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) { setOpen(false); pill.focus(); } });

  // app.js redraws the page after every route and edit: read it again on the next frame.
  let queued = false;
  const refresh = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; read(); update(); }); };
  new MutationObserver(refresh).observe(app, { childList: true });
  addEventListener("scroll", () => { if (marks.length) update(); }, { passive: true });
  addEventListener("resize", refresh);
  refresh();
})();
