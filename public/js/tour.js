// The site tour: the first time someone signs in or joins as a guest, it takes them through the quiz (which
// can't be skipped), the swipe deck, Home (watch the video), their youth group, Colleges, and ends on Browse all, where
// they're free to explore. Every section after the quiz can be skipped, and the tour can be ended from any step,
// the first one included ("Skip the tour", with Undo), or taken again from the footer.
//
// app.js creates it with GYF_TOUR(ctx) and calls sync() after every render. Progress lives in the student's
// saved state (state.tour): { i: <step index> } while it runs, "done" once it's finished or ended. So it
// follows the account to other devices, and a guest who signs up mid-tour carries on where they were.
window.GYF_TOUR = function (ctx) {
  const reduce = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Each section is one page (or the quiz). Its steps can point at an element to highlight on that page.
  function sections() {
    const done = ctx.quizDone(), n = ctx.count();
    return [
      { key: "quiz", label: "Quiz", steps: [done
        ? { hash: "#/start", view: "quiz", title: "The quiz", text: "You’ve taken the quiz already. Retake it any time from Discover." }
        : { hash: "#/start", view: "quiz", quiz: true, title: "Start with the quiz", text: "A few short screens, and we’ll rank every program by how well it fits you. The tour carries on when you finish." }] },
      { key: "swipe", label: "Swipe", steps: [ctx.swipeRoundDone && ctx.swipeRoundDone()
        // After the first 6 swipes the tour moves on (the page still offers the next 6 for later).
        ? { hash: "#/swipe", view: "swipe", target: [".swipe-done"], title: "That’s your top 6", text: "Nice. Your saved programs are under Saved, and you can keep swiping any time from Discover. Next stop: Home." }
        : { hash: "#/swipe", view: "swipe", target: [".swipe-stage"], also: [".swipe-actions"], title: "Swipe through your top 6", text: "Swipe right or tap the heart to save a program, left to pass. Tap a card to see its details. After 6, the tour moves on." },
      ] },
      { key: "home", label: "Home", steps: [
        { hash: "#/", view: "home", target: [".home-video"], video: true, title: "Watch the video", text: "Press play for a quick look at a year in Israel. It’s under a minute and a half." },
      ] },
      { key: "groups", label: "Youth groups", steps: [
        // Highlights the "Are you in a youth group?" card at the top of Community, or the youth movements
        // further down for students who already joined a group (or hid the card).
        { hash: "#/community", view: "community", target: [".group-nudge", ".org-grid[data-kind=movement]"], title: "Your youth group",
          text: ctx.guest() ? "Make a free account to join your youth group and see which programs other members are looking at."
            : "Tap your youth group to join it and see which programs other members are looking at. Not in one? Skip ahead." },
      ] },
      { key: "colleges", label: "Colleges", steps: [
        { hash: "#/colleges", view: "colleges", target: [".colsearch"], title: "Colleges", text: "Look up your colleges’ gap year policies, then track your application and deferral for each one." },
      ] },
      { key: "browse", label: "Browse all", steps: [
        { hash: "#/browse", view: "finder", target: [".toolbar"], end: true, title: "Browse all programs", text: "Search all " + n + " programs and filter by what matters to you. That’s the tour. Explore freely from here." },
      ] },
    ];
  }
  // Every step in order, each knowing its section.
  function flat() {
    const out = [];
    sections().forEach((s, si) => s.steps.forEach((st, k) => out.push(Object.assign({ sec: s, si: si, k: k, of: s.steps.length }, st))));
    return out;
  }

  let dock = null, ring = null, shownKey = "", lastIndex = -1, revealed = -1;
  const index = () => { const t = ctx.getTour(); return t && typeof t === "object" && typeof t.i === "number" ? t.i : -1; };
  const active = () => index() >= 0;

  function setIndex(i) {
    const steps = flat();
    if (i >= steps.length) return finish();
    ctx.setTour({ i: i });
    const st = steps[i];
    if (location.hash === st.hash || (st.hash === "#/" && !location.hash)) ctx.rerender(); else location.hash = st.hash;
  }
  function nextSection() {
    const steps = flat(), cur = steps[index()];
    const j = steps.findIndex((s) => s.si === cur.si + 1);
    setIndex(j < 0 ? steps.length : j);
  }
  function finish() {
    ctx.setTour("done");
    teardown();
  }
  function endEarly() {
    const at = index();
    ctx.setTour("done");
    teardown();
    ctx.undoToast("Tour ended. Take it again from the bottom of any page.", () => setIndex(at));
  }
  function teardown() {
    if (dock) dock.remove();
    if (ring) ring.remove();
    dock = ring = null; shownKey = ""; lastIndex = -1; revealed = -1;
    document.documentElement.classList.remove("touring");
    document.documentElement.style.removeProperty("--tour-h");
  }

  // A brand-new student (nothing saved, quiz not taken) gets the tour once. The local test server sets
  // GYF_TOUR_OFF so the other test suites start as before; the tour's own test sets gyf:tour-test.
  function maybeStart() {
    if (ctx.getTour() !== undefined || !ctx.fresh()) return false;
    let forced = false;
    try { forced = localStorage.getItem("gyf:tour-test") === "1"; } catch (e) { /* ignore */ }
    if (window.GYF_TOUR_OFF && !forced) return false;
    ctx.setTour({ i: 0 });
    history.replaceState(null, "", location.pathname + "#/start");
    return true;
  }
  function restart() { ctx.setTour({ i: 0 }); setIndex(0); }

  // The quiz is finished: carry on to the swipe deck (the tour's next stop) instead of the results.
  function onQuizDone() {
    if (!active()) return false;
    const st = flat()[index()];
    if (!st || st.sec.key !== "quiz") return false;
    nextSection();
    return true;
  }

  function el(tag, cls, html) { const x = document.createElement(tag); if (cls) x.className = cls; if (html != null) x.innerHTML = html; return x; }
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function build() {
    dock = el("section", "tour");
    dock.setAttribute("role", "dialog");
    dock.setAttribute("aria-label", "Site tour");
    dock.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tour]");
      if (!b) return;
      const a = b.dataset.tour, i = index();
      if (a === "next") setIndex(i + 1);
      else if (a === "skip") nextSection();
      else if (a === "end") endEarly();
      else if (a === "finish") finish(); // stay on Browse all and explore from there
      else if (a === "play") { const v = document.querySelector("video.promo-video"); if (v) { v.play().catch(() => {}); v.focus({ preventScroll: true }); } }
      else if (a === "back-to") { const st = flat()[i]; if (st) location.hash = st.hash; }
    });
    ring = el("div", "tour-ring");
    ring.setAttribute("aria-hidden", "true");
    document.body.append(ring, dock);
    if (window.ResizeObserver) new ResizeObserver(() => { if (dock) document.documentElement.style.setProperty("--tour-h", dock.offsetHeight + "px"); }).observe(dock);
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
  }

  function visible(sel) {
    const list = [].concat(sel || []);
    for (let i = 0; i < list.length; i++) {
      const x = document.querySelector(list[i]);
      if (x && x.getClientRects().length && x.getBoundingClientRect().width > 0) return x;
    }
    return null;
  }
  // The highlighted part: the step's target, stretched over any "also" elements (e.g. the swipe buttons).
  let target = null, extras = [];
  function box() {
    const r = target.getBoundingClientRect();
    let l = r.left, t = r.top, rt = r.right, b = r.bottom;
    extras.forEach((x) => { if (!x.isConnected) return; const q = x.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); rt = Math.max(rt, q.right); b = Math.max(b, q.bottom); });
    return { left: l, top: t, right: rt, bottom: b, width: rt - l, height: b - t };
  }
  function place() {
    if (!ring) return;
    if (!target || !target.isConnected) { ring.classList.remove("on"); return; }
    const r = box(), pad = 6;
    ring.style.transform = "translate(" + Math.round(r.left - pad) + "px," + Math.round(r.top - pad) + "px)";
    ring.style.width = Math.round(r.width + pad * 2) + "px";
    ring.style.height = Math.round(r.height + pad * 2) + "px";
    ring.classList.add("on");
  }
  // Bring the highlighted part into view, below the top bar and above the tour panel.
  function reveal() {
    const r = box();
    const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h")) || 64) + 16;
    const bottom = window.innerHeight - (dock ? dock.offsetHeight + 24 : 0);
    if (r.top >= top && r.bottom <= bottom) return;
    window.scrollTo({ top: Math.max(0, window.scrollY + r.top - top), behavior: reduce() ? "auto" : "smooth" });
  }

  // Called after every render: show the panel for the current step, and highlight its part of the page.
  function sync() {
    if (!active()) { if (dock) teardown(); return; }
    const steps = flat(), i = Math.min(index(), steps.length - 1), st = steps[i];
    if (!dock) build();
    document.documentElement.classList.add("touring");
    const here = ctx.view() === st.view;
    const key = i + "|" + here + "|" + ctx.quizDone() + "|" + st.title;
    if (key !== shownKey) {
      const retitled = shownKey && shownKey.split("|")[0] === String(i) && shownKey.split("|")[3] !== st.title;
      shownKey = key;
      draw(st, steps, here);
      // The step changed in place (the swipe round just ended): point the student at the next stop.
      if (retitled && here) { const go = dock.querySelector(".tour-go"); if (go) { go.focus({ preventScroll: true }); go.classList.add("nudge"); } }
    }
    target = here && st.target ? visible(st.target) : null;
    extras = target && st.also ? st.also.map((sel) => document.querySelector(sel)).filter(Boolean) : [];
    place();
    if (i !== lastIndex) {
      const first = lastIndex === -1;
      lastIndex = i;
      // Move keyboard focus to the panel, except on the quiz (where the student is answering).
      const btn = dock.querySelector(".tour-go");
      if (btn && !st.quiz && !first) btn.focus({ preventScroll: true });
    }
    // Scroll the highlight into view once per step, including when its part of the page draws late
    // (Community shows "Loading…" first).
    if (target && revealed !== i) { revealed = i; requestAnimationFrame(reveal); }
  }

  function draw(st, steps, here) {
    const secs = sections(), total = secs.length;
    const pips = secs.map((s, j) =>
      '<li class="' + (j < st.si ? "done" : j === st.si ? "now" : "") + '"' + (j === st.si ? ' aria-current="step"' : "") + "><span>" + esc(s.label) + "</span></li>").join("");
    const locked = st.quiz; // the quiz can't be skipped: the rest of the tour builds on its results
    let actions;
    if (!here) actions = (locked ? "" : '<button type="button" class="btn ghost sm" data-tour="skip">Skip ' + esc(st.sec.label) + "</button>") +
      '<button type="button" class="btn primary sm tour-go" data-tour="back-to">' + (locked ? "Back to the quiz" : "Back to the tour") + "</button>";
    else if (locked) actions = "";
    else if (st.end) actions = '<button type="button" class="btn primary tour-go" data-tour="finish">Start exploring</button>';
    else {
      const lastInSec = st.k === st.of - 1;
      actions = (st.video ? '<button type="button" class="btn sm" data-tour="play">' + ctx.I("play") + "Play the video</button>" : "") +
        (lastInSec ? "" : '<button type="button" class="btn ghost sm" data-tour="skip">Skip ' + esc(st.sec.label) + "</button>") +
        '<button type="button" class="btn primary sm tour-go" data-tour="next">' + (lastInSec ? "Next: " + esc(secs[st.si + 1].label) : "Next") + "</button>";
    }
    dock.innerHTML =
      '<div class="tour-top"><span class="tour-where">' + (st.si + 1) + " of " + total + " · " + esc(st.sec.label) + (st.of > 1 ? ' <span class="tour-sub">' + (st.k + 1) + "/" + st.of + "</span>" : "") + "</span>" +
        (st.end ? "" : '<button type="button" class="tour-end" data-tour="end">' + (st.si === 0 ? "Skip the tour" : "End tour") + "</button>") + "</div>" +
      '<ol class="tour-pips" aria-hidden="true">' + pips + "</ol>" +
      '<div class="tour-body" aria-live="polite"><h2 class="tour-title">' + esc(st.title) + '</h2><p class="tour-text">' + esc(st.text) + "</p></div>" +
      (actions ? '<div class="tour-actions">' + actions + "</div>" : "");
  }

  return { maybeStart, sync, restart, onQuizDone, active };
};
