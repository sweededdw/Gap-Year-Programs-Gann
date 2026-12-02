// "We want your help!": program pages and colleges with missing details ask anyone who knows them to send
// them in. A message says which program or college it's about and which missing items it fills in, and goes
// to the `suggestions` table as kind 'info' (supabase/migrations/0010_info_help.sql). Admins read them on the
// admin page › Comments › Information. Before 0010 runs, it's sent as an ordinary suggestion instead; if the
// server can't be reached at all, the same message opens as an email.
//
// app.js draws a box with GYF_HELP.box({...}) wherever details are missing, and small "Know this?" links
// with GYF_HELP.ask(item). Clicks and sends are handled here, once, for the whole page.
(function () {
  "use strict";
  const EMAIL = "contact@myisraelgapyear.com";
  const MAX = 2000, PER_DAY = 8, LIMIT_KEY = "gyf:info-log";
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Material Icons (via @mui/icons-material, MIT), the same set as the rest of the site.
  const ICON = (d) => '<svg class="ic" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">' + d + "</svg>";
  const HAND = ICON('<path d="M18.5 8c-.28 0-.5.22-.5.5V12h-1V3.5c0-.83-.67-1.5-1.5-1.5S14 2.67 14 3.5V11h-1V2.5c0-.83-.67-1.5-1.5-1.5S10 1.67 10 2.5V11H9V4.5C9 3.67 8.33 3 7.5 3S6 3.67 6 4.5v9.06l-2.49-1.43a1.5 1.5 0 0 0-1.86.32c-.47.55-.46 1.37.03 1.91l4.76 5.27C7.39 20.49 8.81 21 10.3 21H16c2.21 0 4-1.79 4-4V8.5c0-.83-.67-1.5-1.5-1.5"/>');
 // Material "forum" (two speech bubbles)
  const CHAT = ICON('<path d="M20 6h-1v8c0 .55-.45 1-1 1H6v1c0 1.1.9 2 2 2h10l4 4V8c0-1.1-.9-2-2-2m-3 5V4c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v13l4-4h9c1.1 0 2-.9 2-2"/>');
  const CHECK = ICON('<path d="M9 16.17 5.53 12.7a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71c.39-.39.39-1.02 0-1.41a.996.996 0 0 0-1.41 0z"/>');

  let ctx = { sb: () => null };
  const sentFor = {}; // "program:aardvark" -> true once sent this visit, so a redraw keeps the thank-you

  function recent() {
    try { const day = Date.now() - 864e5; return JSON.parse(localStorage.getItem(LIMIT_KEY) || "[]").filter((t) => t > day); } catch (e) { return []; }
  }
  function logSend() { try { const r = recent(); r.push(Date.now()); localStorage.setItem(LIMIT_KEY, JSON.stringify(r)); } catch (e) { /* storage off */ } }
  const mailto = (subject, body) => "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

  // o: { type: "program" | "college", id, name, missing: ["Interview", …], compact: bool }
  function box(o) {
    const key = o.type + ":" + o.id, missing = (o.missing || []).filter(Boolean);
    const head = '<div class="hb-head"><span class="hb-ic">' + HAND + "</span><div>" +
      (o.compact ? "<h3>We want your help!</h3>" : "<h2>We want your help!</h2>") +
      "<p>If you have access to any of this information, please submit it here.</p></div></div>";
    const list = missing.length && !o.compact ? '<ul class="hb-missing" aria-label="Missing for ' + esc(o.name) + '">' + missing.map((m) => "<li>" + esc(m) + "</li>").join("") + "</ul>" : "";
    const body = sentFor[key]
      ? '<p class="hb-done" role="status" tabindex="-1">' + CHECK + "Thank you! An admin will check it before it goes on the site.</p>"
      : '<button type="button" class="btn primary sm hb-open" data-help="open" aria-expanded="false">Submit it here</button>' +
        '<form class="hb-form" hidden novalidate>' +
        (missing.length ? '<fieldset class="hb-items"><legend>What do you know?</legend>' + missing.map((m) =>
          '<label class="hb-item"><input type="checkbox" name="item" value="' + esc(m) + '"><span>' + esc(m) + "</span></label>").join("") + "</fieldset>" : "") +
        '<label class="field"><span>The information</span><textarea class="input" name="info" rows="4" maxlength="' + MAX + '" required placeholder="What you know, as exactly as you can (dates, amounts, names)"></textarea></label>' +
        '<label class="field"><span>Where it’s from <span class="muted">(optional)</span></span><input class="input" name="src" maxlength="300" placeholder="A link, or how you know (e.g. the program’s staff told me)"></label>' +
        '<label class="field"><span>Your email <span class="muted">(optional, if you’d like a reply)</span></span><input class="input" type="email" name="contact" maxlength="200" autocomplete="email"></label>' +
        '<label class="hb-trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>' +
        '<p class="hb-note small" role="status" hidden></p>' +
        '<div class="hb-actions"><button type="button" class="btn ghost sm" data-help="cancel">Cancel</button><button type="submit" class="btn primary sm">Send</button></div></form>';
    return '<section class="help-box' + (o.compact ? " compact" : "") + '" data-help-type="' + esc(o.type) + '" data-help-id="' + esc(o.id) + '" data-help-name="' + esc(o.name) + '">' + head + list + body + "</section>";
  }
  // "Did you do this program?": right above Student stories, alumni offer to talk to students who are
  // thinking about it. The card's only control is the Offer to talk button below. Offers go to the
  // suggestions table as kind 'alumni' (0011_alumni.sql); an admin checks each one before anyone is added
  // to the page. o: { id, name }.
  function alumni(o) {
    const head = '<div class="hb-head"><span class="hb-ic">' + CHAT + "</span><div><h3>Did you do " + esc(o.name) + "?</h3>" +
      "<p>Offer to talk to students who are thinking about it. We check every offer before it goes on this page.</p></div></div>";
    return '<section class="alumni-box" id="alumni-ask" data-al-id="' + esc(o.id) + '" data-al-name="' + esc(o.name) + '">' + head + offerToTalkButton({ program: o.name, id: o.id }) + "</section>";
  }

  // ---------- Offer to talk button ----------
  // offerToTalkButton({ program: "Kivunim", id: "kivunim" }) returns the button's HTML; clicks are handled
  // once for the whole page (see wire), so any program page can use it.
  //
  // Rebuilt from Watermelon UI's Save Toggle (React + motion) in this site's plain JS and CSS:
  // idle "Offer to talk" (210px pill) -> loading (56px circle, spinner) -> success (check pops, 800ms)
  // -> saved "Offer sent" (210px pill, aria-disabled, clicks do nothing).
  // Assumptions:
  // - Everyone types an email (signed in, it starts as the account's email and can be changed to any
  //   other, with a line saying so); the button stays disabled until it's a valid address. Signed in,
  //   the account's name goes with it too.
  // - A program page can show the button twice (the card above Student stories, and inside the section);
  //   both are the same offer, so sending from one marks the other sent as well.
  // - "When you went" and the "students can see my email" tick box are gone with the old form, so the
  //   admin confirms those by email (Reply to) before adding anyone to the page.
  // - Colors are the fixed dark ones from the design, in every theme.
  // - Reduced motion: no width spring, no spinner rotation and no check pop; the states still change.
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const SUCCESS_MS = 800;
  const SPIN = '<svg class="ott-spin" viewBox="0 0 26 26" width="32" height="32" aria-hidden="true"><circle cx="13" cy="13" r="10" fill="none" stroke="#5d74d6" stroke-width="3"/>' +
    '<path d="M13 3 A10 10 0 0 1 23 13" fill="none" stroke="#141a2e" stroke-width="3" stroke-linecap="round"/></svg>';
  // Bootstrap Icons "check-circle-fill" (MIT), the icon the original uses.
  const CHECK_FILL = '<svg class="ott-check" viewBox="0 0 16 16" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/></svg>';
  let ottN = 0;
  const pending = {}; // "alumni:<id>" -> true while that offer is being sent
  function offerToTalkButton(o) {
    const key = "alumni:" + o.id, me = ctx.me && ctx.me(), sent = !!sentFor[key], n = ++ottN, mail = me && EMAIL_RE.test(me.email || "") ? me.email : "";
    const btn = '<button type="button" class="ott-btn" data-ott="go" data-state="' + (sent ? "saved" : "idle") + '"' +
      (sent ? ' aria-disabled="true"' : !mail ? " disabled" : "") + ' aria-describedby="ott-err-' + n + '">' +
      '<span class="ott-face ott-idle">Offer to talk</span>' +
      '<span class="ott-face ott-load" aria-hidden="true">' + SPIN + "</span>" +
      '<span class="ott-face ott-done" aria-hidden="true">' + CHECK_FILL + '<span class="ott-saved-text">Offer sent</span></span>' +
      '<span class="ott-sr">' + (sent ? "Offer sent" : "") + "</span></button>";
    const email = sent ? "" :
      '<label class="field ott-email"><span>Email to be contacted at</span><input class="input" type="email" name="ott-email" maxlength="200" autocomplete="email" required placeholder="Where can we reach you?" value="' + esc(mail) + '"' +
      (mail ? ' aria-describedby="ott-hint-' + n + '"' : "") + "></label>" +
      '<label class="hb-trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>';
    return '<div class="ott" data-ott-program="' + esc(o.program) + '" data-ott-id="' + esc(o.id) + '">' +
      '<div class="ott-row">' + email + btn + "</div>" +
      // Signed in, say plainly that the account's email is only a starting point.
      (!sent && mail ? '<p class="ott-hint small muted" id="ott-hint-' + n + '">Filled in from your account. Change it to any email you’d rather be contacted at.</p>' : "") +
      '<p class="ott-status ott-sr" aria-live="polite">' + (sent ? "Offer sent" : "") + "</p>" +
      '<p class="ott-err small" id="ott-err-' + n + '" role="alert" hidden>Couldn’t send. Try again.</p></div>';
  }
  // The existing path: the suggestions table, as kind 'alumni' (before 0011, a plain suggestion). Throws if
  // it can't be sent. Exposed as GYF_HELP.submitOffer so tests can make it fail.
  async function submitOffer(o) {
    if (recent().length >= PER_DAY) throw new Error("daily limit");
    const sb = ctx.sb && ctx.sb();
    if (!sb) throw new Error("no server");
    const message = ((o.name ? "Name: " + o.name + "\n" : "") + "Offered to talk to students about " + o.program + ".").slice(0, MAX);
    const page = (location.pathname + location.hash).slice(0, 300);
    let res = await sb.from("suggestions").insert({ kind: "alumni", message: message, contact: o.email, page: page,
      about_type: "program", about_id: String(o.id).slice(0, 160), about_name: String(o.program).slice(0, 200) });
    if (res && res.error) res = await sb.from("suggestions").insert({ kind: "other", message: ("Alumni contact for " + o.program + "\n\n" + message).slice(0, MAX), contact: o.email, page: page });
    if (res && res.error) throw new Error(res.error.message || "insert failed");
    logSend();
  }
  async function offer(btn) {
    const box = btn.closest(".ott"), key = "alumni:" + box.dataset.ottId;
    if (btn.dataset.state !== "idle" || btn.disabled || pending[key] || sentFor[key]) return; // working, or already sent
    const me = ctx.me && ctx.me(), input = box.querySelector('input[name="ott-email"]');
    const email = input ? input.value.trim() : "";
    if (!EMAIL_RE.test(email)) { if (input) input.focus(); return; }
    const status = box.querySelector(".ott-status"), err = box.querySelector(".ott-err");
    const set = (st) => { btn.dataset.state = st; };
    err.hidden = true;
    set("loading");
    btn.setAttribute("aria-busy", "true");
    status.textContent = "Sending";
    if (input) input.disabled = true;
    pending[key] = true;
    try {
      const trap = box.querySelector('input[name="website"]');
      if (!(trap && trap.value)) await api.submitOffer({ program: box.dataset.ottProgram, id: box.dataset.ottId, email: email, name: me ? me.name || null : null }); // a bot: pretend
    } catch (e) {
      pending[key] = false;
      set("idle");
      btn.removeAttribute("aria-busy");
      status.textContent = "";
      err.hidden = false;
      if (input) input.disabled = false;
      return;
    }
    pending[key] = false;
    sentFor[key] = true;
    set("success");
    setTimeout(() => {
      set("saved");
      btn.removeAttribute("aria-busy");
      btn.setAttribute("aria-disabled", "true");
      btn.querySelector(".ott-sr").textContent = "Offer sent";
      status.textContent = "Offer sent";
      const hint = box.querySelector(".ott-hint"); if (hint) hint.hidden = true; // nothing left to change
      // The page's other copy of this button (card or Student stories) shows it's sent too.
      document.querySelectorAll(".ott").forEach((x) => {
        if (x === box || x.dataset.ottId !== box.dataset.ottId) return;
        const t = document.createElement("div"); t.innerHTML = offerToTalkButton({ program: x.dataset.ottProgram, id: x.dataset.ottId }); x.replaceWith(t.firstChild);
      });
    }, SUCCESS_MS);
  }
  // The button turns on once the email looks right; Enter in the field sends. The page's two copies (card
  // and Student stories) are one offer, so typing in one fills in the other.
  function emailInput(input) {
    const box = input.closest(".ott");
    document.querySelectorAll(".ott").forEach((x) => {
      if (x.dataset.ottId !== box.dataset.ottId) return;
      const i = x.querySelector('input[name="ott-email"]'), btn = x.querySelector(".ott-btn");
      if (i && i !== input) i.value = input.value;
      if (btn.dataset.state === "idle") btn.disabled = !EMAIL_RE.test(input.value.trim());
    });
  }

  // A small link inside a section that's missing details: opens the page's box with that item ticked.
  function ask(item) {
    return '<button type="button" class="hb-ask" data-help="ask" data-item="' + esc(item) + '">Know this? Help us fill it in</button>';
  }

  function open(boxEl, item) {
    const f = boxEl.querySelector(".hb-form"), b = boxEl.querySelector(".hb-open");
    if (!f) return; // already sent
    f.hidden = false; boxEl.classList.add("open"); if (b) { b.hidden = true; b.setAttribute("aria-expanded", "true"); }
    if (item) f.querySelectorAll('input[name="item"]').forEach((x) => { if (x.value === item) x.checked = true; });
    const ta = f.querySelector("textarea"); if (ta) ta.focus({ preventScroll: true });
  }
  function close(boxEl) {
    const f = boxEl.querySelector(".hb-form"), b = boxEl.querySelector(".hb-open");
    if (f) f.hidden = true; boxEl.classList.remove("open"); if (b) { b.hidden = false; b.setAttribute("aria-expanded", "false"); b.focus(); }
  }

  async function send(f) {
    const boxEl = f.closest(".help-box"), d = boxEl.dataset, key = d.helpType + ":" + d.helpId;
    const note = f.querySelector(".hb-note"), btn = f.querySelector('[type="submit"]');
    const say = (text, bad, html) => { note.hidden = false; note.classList.toggle("bad", !!bad); if (html) note.innerHTML = html; else note.textContent = text; };
    const items = [...f.querySelectorAll('input[name="item"]:checked')].map((x) => x.value);
    const info = f.info.value.trim(), src = f.src.value.trim(), contact = f.contact.value.trim();
    const done = () => { sentFor[key] = true; const fresh = document.createElement("div"); fresh.innerHTML = box({ type: d.helpType, id: d.helpId, name: d.helpName, missing: [], compact: boxEl.classList.contains("compact") }); const nb = fresh.firstChild; boxEl.replaceWith(nb); const t = nb.querySelector(".hb-done"); if (t) t.focus(); };
    if (f.website.value) return done(); // a bot: pretend it went through
    if (info.length < 3) { say("Write what you know first.", true); f.info.focus(); return; }
    if (contact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) { say("That email doesn’t look right. Leave it empty if you don’t want a reply.", true); f.contact.focus(); return; }
    const message = (info + (src ? "\n\nSource: " + src : "")).slice(0, MAX);
    const what = d.helpType === "college" ? "College" : "Program";
    const subject = "Information for " + d.helpName;
    const emailBody = what + ": " + d.helpName + (items.length ? "\nMissing: " + items.join(", ") : "") + "\n\n" + message + (contact ? "\n\nReply to: " + contact : "");
    const fallback = (why) => say("", true, esc(why) + ' <a href="' + esc(mailto(subject, emailBody)) + '">Send it by email instead</a>.');
    if (recent().length >= PER_DAY) return fallback("That’s the most for one day from this browser.");
    const sb = ctx.sb && ctx.sb();
    if (!sb) return fallback("Couldn’t reach the server.");
    btn.disabled = true; btn.textContent = "Sending…";
    const page = (location.pathname + location.hash).slice(0, 300);
    let res;
    try {
      res = await sb.from("suggestions").insert({ kind: "info", message: message, contact: contact || null, page: page,
        about_type: d.helpType, about_id: String(d.helpId).slice(0, 160), about_name: String(d.helpName).slice(0, 200), missing: items.join(", ").slice(0, 600) || null });
      // Before migration 0010 the table has no 'info' kind or about_* columns: send it as a plain suggestion.
      if (res && res.error) {
        const plain = ("Information for " + d.helpName + " (" + what.toLowerCase() + ")" + (items.length ? ". Missing: " + items.join(", ") : "") + "\n\n" + message).slice(0, MAX);
        res = await sb.from("suggestions").insert({ kind: "other", message: plain, contact: contact || null, page: page });
      }
    } catch (err) { res = { error: err }; }
    btn.disabled = false; btn.textContent = "Send";
    if (res && res.error) return fallback("Couldn’t send it here.");
    logSend();
    done();
  }

  let wired = false;
  function wire(c) {
    ctx = c || ctx;
    if (wired) return; wired = true;
    document.addEventListener("click", (e) => {
      const ob = e.target.closest('[data-ott="go"]');
      if (ob) { offer(ob); return; }
      const b = e.target.closest("[data-help]");
      if (!b) return;
      const a = b.dataset.help;
      if (a === "ask") {
        const boxEl = document.querySelector("#app .help-box");
        if (!boxEl) return;
        open(boxEl, b.dataset.item);
        boxEl.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        return;
      }
      const boxEl = b.closest(".help-box");
      if (!boxEl) return;
      if (a === "open") open(boxEl);
      else if (a === "cancel") close(boxEl);
    });
    document.addEventListener("input", (e) => { if (e.target.name === "ott-email") emailInput(e.target); });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.target.name !== "ott-email") return;
      e.preventDefault();
      const b = e.target.closest(".ott").querySelector(".ott-btn"); if (!b.disabled) offer(b);
    });
    document.addEventListener("submit", (e) => {
      if (!e.target.classList) return;
      if (!e.target.classList.contains("hb-form")) return;
      e.preventDefault();
      send(e.target);
    });
  }

  const api = { box: box, ask: ask, alumni: alumni, offerToTalkButton: offerToTalkButton, submitOffer: submitOffer, wire: wire };
  window.GYF_HELP = api;
})();
