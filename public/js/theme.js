// Color themes: Sunset (warm dark, the default), Daylight (warm light) and Sea (cool dark, Mediterranean night).
// Runs in <head> so the page paints in the right theme. The choice is remembered in this browser.
(function () {
  var THEMES = { sunset: "Sunset", daylight: "Daylight", sea: "Sea" };
  var KEY = "gyf:theme";
  var BAR = { sunset: "#15110d", daylight: "#fbf5ea", sea: "#0b141b" }; // browser toolbar color on phones
  var root = document.documentElement;
  function saved() {
    try { var t = localStorage.getItem(KEY); if (THEMES[t]) return t; } catch (e) { /* storage blocked */ }
    try { if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) return "daylight"; } catch (e) { /* ignore */ }
    return "sunset";
  }
  // The palm in the logo is white for dark themes; Daylight uses the version drawn for light backgrounds.
  function marks(t) {
    var imgs = document.querySelectorAll("img.logo-mark, img.about-mark");
    for (var i = 0; i < imgs.length; i++) {
      var src = imgs[i].getAttribute("src") || "";
      var want = t === "daylight" ? src.replace("logo-mark.svg", "logo-mark-light.svg") : src.replace("logo-mark-light.svg", "logo-mark.svg");
      if (want !== src) imgs[i].setAttribute("src", want);
    }
  }
  // The switch is a radio group: the picked stop is checked and is the one Tab lands on.
  function paintPicker(t) {
    var opts = document.querySelectorAll("[data-theme-pick]");
    for (var i = 0; i < opts.length; i++) {
      var on = opts[i].getAttribute("data-theme-pick") === t;
      opts[i].setAttribute("aria-checked", String(on));
      opts[i].tabIndex = on ? 0 : -1;
    }
  }
  function apply(t) {
    if (!THEMES[t]) t = "sunset";
    root.setAttribute("data-theme", t);
    var bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.setAttribute("content", BAR[t]);
    marks(t);
    paintPicker(t);
  }
  function set(t) {
    try { localStorage.setItem(KEY, t); } catch (e) { /* still applies for this visit */ }
    // No transitions while the colors change, so nothing smears; they come back on the next frame.
    root.classList.add("theme-switching");
    apply(t);
    void root.offsetWidth;
    (window.requestAnimationFrame || setTimeout)(function () { root.classList.remove("theme-switching"); });
  }
  apply(saved());
  document.addEventListener("DOMContentLoaded", function () {
    apply(root.getAttribute("data-theme"));
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-theme-pick]");
      if (!b) return;
      e.preventDefault();
      set(b.getAttribute("data-theme-pick"));
    });
    // Arrow keys move along the switch, as in any radio group.
    document.addEventListener("keydown", function (e) {
      var b = e.target.closest && e.target.closest(".theme-switch [data-theme-pick]");
      if (!b) return;
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      var opts = b.parentNode.querySelectorAll("[data-theme-pick]");
      var i = Array.prototype.indexOf.call(opts, b), n = opts[(i + step + opts.length) % opts.length];
      set(n.getAttribute("data-theme-pick"));
      n.focus();
    });
    menus();
    // New logo images (the homepage renders after load) pick up the right version too.
    new MutationObserver(function () { marks(root.getAttribute("data-theme")); }).observe(document.body, { childList: true, subtree: true });
  });
  // ---------- Header dropdowns (the account menu) ----------
  // They live here because this file runs on every page. Only one is open at a time, a tap anywhere else
  // closes them, and each opens under its own button but is moved sideways to stay on screen (on a phone
  // the buttons sit on the left, so a menu lined up with the button's right edge ran off the left side).
  // Opening one fires "gyf:menu-open", and topbar.js closes the phone Menu panel when it hears it.
  var MENUS = "details.acct-menu", EDGE = 8;
  function closeMenus(except) {
    var open = document.querySelectorAll(MENUS);
    for (var i = 0; i < open.length; i++) if (open[i] !== except && open[i].open) open[i].open = false;
  }
  function placeMenu(d) {
    var pop = d.querySelector(".acct-pop"), btn = d.querySelector("summary");
    if (!pop || !btn) return;
    pop.style.left = ""; pop.style.right = "";
    var vw = document.documentElement.clientWidth, b = btn.getBoundingClientRect(), w = pop.offsetWidth;
    var left = b.right - w; // usual place: right edges lined up
    if (left < EDGE) left = b.left; // no room to the left: line up the left edges instead
    left = Math.max(EDGE, Math.min(left, vw - EDGE - w));
    pop.style.left = Math.round(left - d.getBoundingClientRect().left) + "px";
    pop.style.right = "auto";
  }
  function menus() {
    // Watch the open attribute rather than the toggle event: the observer runs before the next paint,
    // so a menu is never drawn, even for one frame, in its old off-screen spot.
    var watch = new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var d = recs[i].target;
        if (!d.open) { // closed: back to the stylesheet's place, so nothing stale is left behind
          var p = d.querySelector(".acct-pop");
          if (p) { p.style.left = ""; p.style.right = ""; }
          continue;
        }
        closeMenus(d);
        document.dispatchEvent(new CustomEvent("gyf:menu-open", { detail: d })); // first, as closing the Menu panel moves things
        placeMenu(d);
      }
    });
    var all = document.querySelectorAll(MENUS);
    for (var i = 0; i < all.length; i++) watch.observe(all[i], { attributes: true, attributeFilter: ["open"] });
    // A tap, or keyboard focus, anywhere outside an open menu closes it. pointerdown, not click:
    // iOS Safari doesn't send clicks from taps on plain page areas up to the document.
    function outside(e) {
      var open = document.querySelectorAll(MENUS);
      for (var i = 0; i < open.length; i++) if (open[i].open && !open[i].contains(e.target)) open[i].open = false;
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var d = document.querySelector("details.acct-menu[open]");
      if (!d) return;
      d.open = false;
      var s = d.querySelector("summary");
      if (s) s.focus();
    });
    window.addEventListener("resize", function () {
      var d = document.querySelector("details.acct-menu[open]");
      if (d) placeMenu(d);
    });
  }
  window.GYF_MENUS = { close: closeMenus };

  window.GYF_THEME = { themes: THEMES, get: function () { return root.getAttribute("data-theme"); }, set: set };
})();
