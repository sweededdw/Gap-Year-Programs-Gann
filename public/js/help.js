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
  // "Did you do this program?": right above Student stories, alumni offer to talk to students. o: { id, name }.
  // It goes to the suggestions table as kind 'alumni' (0011_alumni.sql); an admin checks it before anyone
  // is added to the page.
  function alumni(o) {
    const key = "alumni:" + o.id;
    const head = '<div class="hb-head"><span class="hb-ic">' + CHAT + "</span><div><h3>Did you do " + esc(o.name) + "?</h3>" +
      "<p>Offer to talk to students who are thinking about it. We check every offer before it goes on this page.</p></div></div>";
    const body = sentFor[key]
      ? '<p class="al-done" role="status" tabindex="-1">' + CHECK + "Thank you! We'll check it and add you to this page.</p>"
      : '<button type="button" class="btn primary sm al-open" data-al="open" aria-expanded="false">Offer to talk</button>' +
        '<form class="al-form" hidden novalidate>' +
        '<div class="al-row"><label class="field"><span>Your name</span><input class="input" name="name" maxlength="80" autocomplete="name" required placeholder="First name and last initial is fine"></label>' +
        '<label class="field"><span>When you went</span><input class="input" name="year" maxlength="40" required placeholder="e.g. 2024–25"></label></div>' +
        '<label class="field"><span>Your email</span><input class="input" type="email" name="contact" maxlength="200" autocomplete="email" required placeholder="Where students can reach you"></label>' +
        '<label class="field"><span>What you could talk about <span class="muted">(optional)</span></span><textarea class="input" name="info" rows="3" maxlength="600" placeholder="Your track, what you did after, what you wish you had known"></textarea></label>' +
        '<label class="hb-item al-ok"><input type="checkbox" name="ok" required><span>Students can see my name, when I went and my email on this page once it\u2019s checked.</span></label>' +
        '<label class="hb-trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>' +
        '<p class="al-note small" role="status" hidden></p>' +
        '<div class="hb-actions"><button type="button" class="btn ghost sm" data-al="cancel">Cancel</button><button type="submit" class="btn primary sm">Send</button></div></form>';
    return '<section class="alumni-box" id="alumni-ask" data-al-id="' + esc(o.id) + '" data-al-name="' + esc(o.name) + '">' + head + body + "</section>";
  }
  function alOpen(boxEl, on) {
    const f = boxEl.querySelector(".al-form"), b = boxEl.querySelector(".al-open");
    if (!f) return; // already sent
    f.hidden = !on; boxEl.classList.toggle("open", on);
    if (b) { b.hidden = on; b.setAttribute("aria-expanded", String(on)); }
    if (on) f.name.focus({ preventScroll: true }); else if (b) b.focus();
  }
  async function sendAlumni(f) {
    const boxEl = f.closest(".alumni-box"), d = { helpId: boxEl.dataset.alId, helpName: boxEl.dataset.alName }, key = "alumni:" + d.helpId;
    const note = f.querySelector(".al-note"), btn = f.querySelector('[type="submit"]');
    const say = (text, bad, html) => { note.hidden = false; note.classList.toggle("bad", !!bad); if (html) note.innerHTML = html; else note.textContent = text; };
    const name = f.name.value.trim(), year = f.year.value.trim(), contact = f.contact.value.trim(), info = f.info.value.trim();
    const done = () => { sentFor[key] = true; const fresh = document.createElement("div"); fresh.innerHTML = alumni({ id: d.helpId, name: d.helpName }); const nb = fresh.firstChild; boxEl.replaceWith(nb); const m = nb.querySelector(".al-done"); if (m) m.focus({ preventScroll: true }); };
    if (f.website.value) return done(); // a bot: pretend it went through
    if (name.length < 2) { say("Add your name first.", true); f.name.focus(); return; }
    if (year.length < 2) { say("Add when you went (for example 2024–25).", true); f.year.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) { say("Add an email students can reach you at.", true); f.contact.focus(); return; }
    if (!f.ok.checked) { say("Tick the box to say students can see your name and email.", true); f.ok.focus(); return; }
    const message = ("Name: " + name + "\nWhen: " + year + (info ? "\n\n" + info : "")).slice(0, MAX);
    const subject = "Alumni contact for " + d.helpName;
    const fallback = (why) => say("", true, esc(why) + ' <a href="' + esc(mailto(subject, message + "\n\nEmail: " + contact)) + '">Send it by email instead</a>.');
    if (recent().length >= PER_DAY) return fallback("That\u2019s the most for one day from this browser.");
    const sb = ctx.sb && ctx.sb();
    if (!sb) return fallback("Couldn\u2019t reach the server.");
    btn.disabled = true; btn.textContent = "Sending\u2026";
    const page = (location.pathname + location.hash).slice(0, 300);
    let res;
    try {
      res = await sb.from("suggestions").insert({ kind: "alumni", message: message, contact: contact, page: page,
        about_type: "program", about_id: String(d.helpId).slice(0, 160), about_name: String(d.helpName).slice(0, 200) });
      // Before migration 0011 there's no 'alumni' kind: send it as a plain suggestion.
      if (res && res.error) res = await sb.from("suggestions").insert({ kind: "other", message: (subject + "\n\n" + message).slice(0, MAX), contact: contact, page: page });
    } catch (err) { res = { error: err }; }
    btn.disabled = false; btn.textContent = "Send";
    if (res && res.error) return fallback("Couldn\u2019t send it here.");
    logSend();
    done();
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
      const al = e.target.closest("[data-al]");
      if (al) { const boxEl = al.closest(".alumni-box"); if (boxEl) alOpen(boxEl, al.dataset.al === "open"); return; }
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
    document.addEventListener("submit", (e) => {
      if (!e.target.classList) return;
      if (e.target.classList.contains("al-form")) { e.preventDefault(); sendAlumni(e.target); return; }
      if (!e.target.classList.contains("hb-form")) return;
      e.preventDefault();
      send(e.target);
    });
  }

  window.GYF_HELP = { box: box, ask: ask, alumni: alumni, wire: wire };
})();
