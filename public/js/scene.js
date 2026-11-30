// Login page scenery: photos of Israel that crossfade every few seconds while each drifts slowly (the drift
// is CSS). Move through them with the arrows, the dots, a tap on either side of the photo, a swipe, or the
// arrow keys. The dots show progress. With reduced motion the photo stays put until you move it.
// Each change fires a "scene:change" event on document with the slide's place and sound (js/ambient.js).
(function () {
  "use strict";
  const scene = document.querySelector(".scene");
  const slides = Array.prototype.slice.call(document.querySelectorAll(".scene-slide"));
  const dots = document.querySelector(".scene-dots");
  const place = document.getElementById("scene-place");
  const credit = document.getElementById("scene-credit");
  if (!scene || !slides.length || !dots) return;

  const HOLD = 6500; // ms each scene stays
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let at = 0, timer = null;

  slides.forEach((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "scene-dot";
    b.setAttribute("aria-label", s.dataset.place + " (" + (i + 1) + " of " + slides.length + ")");
    b.innerHTML = "<span></span>";
    b.addEventListener("click", () => { go(i); });
    dots.appendChild(b);
  });
  const dotEls = dots.children;

  function load(i) {
    const n = slides.length;
    const img = slides[((i % n) + n) % n].querySelector("img[data-src]");
    if (img) { img.src = img.dataset.src; img.removeAttribute("data-src"); }
  }
  function go(i) {
    const n = slides.length;
    i = ((i % n) + n) % n;
    load(i);
    const was = slides[at];
    if (i !== at) {
      // The old scene keeps drifting while it fades out (same animation, so it doesn't jump back).
      was.classList.add("out"); was.classList.remove("on");
      setTimeout(() => { if (!was.classList.contains("on")) was.classList.remove("out"); }, 1400);
    }
    dotEls[at].classList.remove("on");
    dotEls[at].removeAttribute("aria-current");
    at = i;
    const s = slides[at];
    // Restart this scene's drift from the beginning.
    s.classList.remove("on", "out"); void s.offsetWidth; s.classList.add("on");
    dotEls[at].classList.remove("on"); void dotEls[at].offsetWidth; dotEls[at].classList.add("on");
    dotEls[at].setAttribute("aria-current", "true");
    place.textContent = s.dataset.place;
    credit.textContent = "Photo: " + s.dataset.by + " / Unsplash";
    credit.href = s.dataset.href;
    // Scenes with a recorded sound credit its recordist too (CC BY asks for it; CC0 gets it anyway).
    const sc = document.getElementById("sound-credit");
    if (sc) {
      sc.hidden = !s.dataset.soundBy;
      if (s.dataset.soundBy) {
        sc.textContent = "Sound: " + s.dataset.soundBy + " / Freesound" + (s.dataset.soundLicense && s.dataset.soundLicense !== "CC0" ? ", " + s.dataset.soundLicense : "");
        sc.href = s.dataset.soundHref;
      }
    }
    load(at + 1); // the next one is ready before it's needed
    load(at - 1); // and so is the one before, for going back
    document.dispatchEvent(new CustomEvent("scene:change", { detail: { index: at, place: s.dataset.place, sound: s.dataset.sound } }));
    schedule();
  }
  function step(d) { go(at + d); }
  function schedule() {
    clearTimeout(timer);
    if (still.matches || document.hidden) return;
    timer = setTimeout(() => go(at + 1), HOLD);
  }

  // A tap on either half of the photo goes back or forward.
  scene.querySelectorAll("[data-step]").forEach((el) => {
    el.addEventListener("click", () => step(+el.dataset.step));
  });
  // Arrow keys while anything in the scenery has focus.
  scene.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  });
  // Swipe: a mostly sideways drag of 40px or more. A short tap falls through to the halves above.
  let sx = null, sy = 0, swiped = false;
  scene.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { sx = e.clientX; sy = e.clientY; swiped = false; } });
  scene.addEventListener("pointerup", (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; step(dx < 0 ? 1 : -1); }
  });
  scene.addEventListener("pointercancel", () => { sx = null; });
  // A swipe that ends over a tap half shouldn't also count as a tap.
  scene.addEventListener("click", (e) => { if (swiped && e.target.closest(".scene-tap")) { e.stopPropagation(); swiped = false; } }, true);

  document.documentElement.style.setProperty("--scene-hold", HOLD + "ms");
  dotEls[0].classList.add("on");
  dotEls[0].setAttribute("aria-current", "true");
  // Start the rest loading once the first photo is up, then begin the cycle.
  const first = slides[0].querySelector("img");
  const begin = () => { load(1); schedule(); };
  if (first.complete) begin(); else first.addEventListener("load", begin, { once: true });
  document.addEventListener("visibilitychange", schedule);
  if (still.addEventListener) still.addEventListener("change", schedule);
  window.GYF_SCENE = { current: () => ({ index: at, place: slides[at].dataset.place, sound: slides[at].dataset.sound }), go: go, count: slides.length };
})();
