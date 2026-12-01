/* Quiz designer (admin page › Quiz, #/admin/quiz). Loaded by admin.js, only for admins.
 *
 * The quiz is a list of screens, each with questions in order; some can be folded into an "Optional" box,
 * and some left out ("Not asked"). Here an admin drags question cards between screens, starts from a
 * ready-made layout, rewords questions, previews the result as a student would see it (this tab only) and
 * publishes it to the site_settings row 'quiz' (migration 0012). The draft is kept in this browser until
 * it's published, so nothing changes for students while you experiment.
 */
(function () {
  "use strict";

  const DRAFT_KEY = "gyf:quiz-draft";
  let C = null, Q = null, root = null;
  let draft = null;       // { intro: {title, text}, steps: [{title, items: [{id, fold}]}], off: [ids], text: {id: {q, sub}} }
  let undo = [];          // earlier drafts, newest last
  let openCard = null;    // id of the card whose editor is open
  let note = null;        // { kind, text } message under the toolbar
  let busy = false;

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const KIND = { interest: "Interest", practical: "Practical", community: "Community", cost: "Cost", type: "Program type" };
  let QS = {};
  const isPref = (id) => id.indexOf("pref:") === 0;
  const esc = (s) => C.esc(s);

  function loadDraft() {
    try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); return d && Array.isArray(d.steps) ? d : null; } catch (e) { return null; }
  }
  function keep() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) { /* storage full or blocked */ } }
  function change(fn) {
    undo.push(clone(draft));
    if (undo.length > 60) undo.shift();
    fn();
    keep();
    paint();
  }
  // Every question appears exactly once: a draft from an older version of the site may miss new ones.
  function normalise(d) {
    d.intro = d.intro || { title: "", text: "" };
    d.text = d.text || {};
    d.off = (d.off || []).filter((id) => QS[id]);
    d.steps = (d.steps || []).map((s) => ({ title: s.title || "", items: (s.items || []).filter((it) => QS[it.id]).map((it) => ({ id: it.id, fold: !!it.fold && !isPref(it.id) })) }));
    if (!d.steps.length) d.steps.push({ title: "", items: [] });
    const seen = {};
    d.steps.forEach((s) => { s.items = s.items.filter((it) => !seen[it.id] && (seen[it.id] = true)); });
    d.off = d.off.filter((id) => !seen[id] && (seen[id] = true));
    Object.keys(QS).forEach((id) => {
      if (seen[id]) return;
      // A new "What matters" row joins the other rows (the quiz shows them as one set); anything else goes last.
      const si = isPref(id) ? d.steps.findIndex((s) => s.items.some((it) => isPref(it.id))) : -1;
      if (si < 0) return d.steps[d.steps.length - 1].items.push({ id: id, fold: false });
      let at = 0;
      d.steps[si].items.forEach((it, i) => { if (isPref(it.id)) at = i + 1; });
      d.steps[si].items.splice(at, 0, { id: id, fold: false });
    });
    return d;
  }
  const same = (a, b) => JSON.stringify(Q.sanitize(a)) === JSON.stringify(Q.sanitize(b));
  const shape = (l) => JSON.stringify({ steps: l.steps.map((s) => s.items.map((it) => it.id + (it.fold ? "~" : ""))), off: l.off.slice().sort() });

  // ---------- Checks: the advice the layout is meant to follow ----------
  function checks() {
    const L = Q.sanitize(draft), order = [], stepOf = {};
    L.steps.forEach((s, i) => s.items.forEach((it) => { order.push(it.id); stepOf[it.id] = i; }));
    const on = (id) => L.off.indexOf(id) < 0;
    const firstInterest = order.findIndex((id) => QS[id].kind === "interest");
    const out = [];
    out.push([!!L.intro.text, "The opening screen welcomes everyone", "Say up front that students don’t need to belong to a Jewish community, or know which kind of program they want."]);
    out.push([!on("orientation") || (firstInterest >= 0 && firstInterest < order.indexOf("orientation")), "Interests come before community labels", "Ask what kind of year sounds good before asking which community a student is comfortable with."]);
    out.push([!on("budget") || stepOf.budget === L.steps.length - 1, "Budget is on the last screen", "Tuition up front turns students away before they’ve seen what a program offers, scholarships included."]);
    const first = L.steps[0].items.map((it) => it.id).filter((id) => QS[id].kind === "community" || QS[id].kind === "type");
    out.push([!first.length, "The first screen doesn’t sort by community or program type", first.length ? "Move " + first.map((id) => "“" + qText(id) + "”").join(" and ") + " off the first screen." : "Labels like mechina or seminary can end the conversation before it starts."]);
    if (!on("mechina")) out.push([false, "Mechinot never show up", "They only join a student’s matches when the student says Yes to the mechina question, so with it left out, none of the " + Q.mechinot() + " mechinot appear."]);
    const empty = draft.steps.filter((s) => !s.items.length).length;
    if (empty) out.push([false, empty === 1 ? "One screen is empty" : empty + " screens are empty", "Empty screens are skipped. Drag a question onto them, or remove them."]);
    return out;
  }
  const qText = (id) => (draft.text[id] && draft.text[id].q) || QS[id].q;

  // ---------- Rendering ----------
  function mount(ctx, el) {
    C = ctx; Q = ctx.QUIZ; root = el;
    QS = {};
    Q.questions().forEach((q) => { QS[q.id] = q; });
    if (!draft) draft = loadDraft() || clone(Q.live());
    normalise(draft);
    paint();
  }

  function statusLine() {
    const live = Q.live(), pub = Q.published(), at = Q.publishedAt();
    const changed = !same(draft, live);
    return '<span class="chip ' + (changed ? "warn" : "ok") + '">' + (changed ? "Not published" : "Same as the live quiz") + "</span> " +
      '<span class="small muted">' + (pub ? "Live quiz published " + (at ? esc(new Date(at).toLocaleString()) : "") : "The live quiz uses the built-in layout (Wide open) until you publish one.") + "</span>";
  }
  function checksView() {
    return checks().map((c) => '<li class="' + (c[0] ? "pass" : "warn") + '"><span class="qd-ck" aria-hidden="true">' + C.I(c[0] ? "check" : "alert") + "</span><div><strong>" + esc(c[1]) + "</strong>" +
      (c[0] ? "" : '<span class="small muted">' + esc(c[2]) + "</span>") + "</div></li>").join("");
  }
  function presetView() {
    const cur = shape(Q.sanitize(draft));
    return Q.presets().map((p) =>
      '<button type="button" class="qd-preset' + (shape(p.layout) === cur ? " on" : "") + '" data-qd="preset" data-id="' + p.id + '" aria-pressed="' + (shape(p.layout) === cur) + '">' +
      '<span class="qd-mini" aria-hidden="true">' + p.layout.steps.map((s) => "<i>" + s.items.map((it) => '<b class="k-' + QS[it.id].kind + (it.fold ? " f" : "") + '"></b>').join("") + "</i>").join("") + "</span>" +
      '<span class="qd-preset-name">' + esc(p.name) + '</span><span class="small muted">' + esc(p.about) + "</span></button>").join("");
  }
  function meta(q) {
    if (q.ends) return "1–5, " + q.ends[0] + " to " + q.ends[1];
    if (q.id === "budget") return "Slider, $10k to No limit";
    return (q.options || []).join(" · ");
  }
  function card(it, col) {
    const q = QS[it.id], open = openCard === it.id, t = draft.text[it.id] || {};
    const where = draft.steps.map((s, i) => '<option value="' + i + '"' + (String(col) === String(i) ? " selected" : "") + ">Screen " + (i + 1) + (s.title ? ": " + esc(s.title) : "") + "</option>").join("") +
      '<option value="off"' + (col === "off" ? " selected" : "") + ">Not asked</option>";
    return '<li class="qd-card k-' + q.kind + (open ? " open" : "") + '" data-id="' + it.id + '">' +
      '<div class="qd-card-row"><span class="qd-grip" aria-hidden="true">' + C.I("grip") + "</span>" +
      '<div class="qd-card-main"><span class="qd-card-q">' + esc(qText(it.id)) + "</span>" +
      '<span class="qd-card-meta"><span class="qd-kind">' + KIND[q.kind] + "</span>" + esc(meta(q)) + "</span></div>" +
      '<button type="button" class="btn ghost sm qd-edit" data-qd="edit" data-id="' + it.id + '" aria-expanded="' + open + '" aria-label="Edit ' + esc(qText(it.id)) + '">Edit</button></div>' +
      (open ? '<div class="qd-panel">' +
        '<label class="field">Question<input class="input" data-qd-text="q" data-id="' + it.id + '" value="' + esc(t.q || "") + '" placeholder="' + esc(q.q) + '" maxlength="200"></label>' +
        (isPref(it.id) ? "" : '<label class="field">Line under it<textarea class="input" rows="2" data-qd-text="sub" data-id="' + it.id + '" placeholder="' + esc(q.sub || "(none)") + '" maxlength="400">' + esc(t.sub || "") + "</textarea></label>") +
        '<div class="qd-panel-row"><label class="field">Move to<select class="input" data-qd-move="' + it.id + '">' + where + "</select></label>" +
        '<span class="qd-updown"><button type="button" class="btn sm" data-qd="up" data-id="' + it.id + '" aria-label="Move up">Up</button><button type="button" class="btn sm" data-qd="down" data-id="' + it.id + '" aria-label="Move down">Down</button></span></div>' +
        (col !== "off" && !isPref(it.id) ? '<label class="admin-check"><input type="checkbox" data-qd-fold="' + it.id + '"' + (it.fold ? " checked" : "") + "> Fold into “Optional” on its screen</label>" : "") +
        (isPref(it.id) ? '<p class="small muted">“What matters” rows on the same screen show together as one swipeable set.</p>' : "") +
        (t.q || t.sub ? '<button type="button" class="btn sm" data-qd="text-reset" data-id="' + it.id + '">Back to the built-in wording</button>' : "") +
        "</div>" : "") +
      "</li>";
  }
  function column(s, i) {
    const main = s.items.filter((it) => !it.fold), fold = s.items.filter((it) => it.fold);
    return '<section class="qd-col" data-col="' + i + '" aria-label="Screen ' + (i + 1) + '">' +
      '<header class="qd-col-head"><span class="qd-num">Screen ' + (i + 1) + "</span>" +
      (draft.steps.length > 1 ? '<button type="button" class="btn ghost sm" data-qd="del-step" data-i="' + i + '" aria-label="Remove screen ' + (i + 1) + '">Remove</button>' : "") +
      '<input class="input qd-title" data-qd-title="' + i + '" value="' + esc(s.title) + '" placeholder="Screen headline" aria-label="Screen ' + (i + 1) + ' headline" maxlength="90"></header>' +
      '<ol class="qd-list" data-col="' + i + '" data-fold="0">' + main.map((it) => card(it, i)).join("") + "</ol>" +
      '<div class="qd-fold-head">Folded into “Optional”</div>' +
      '<ol class="qd-list qd-fold" data-col="' + i + '" data-fold="1">' + fold.map((it) => card(it, i)).join("") + "</ol></section>";
  }
  function paint() {
    if (!root || !root.isConnected) return;
    const focus = document.activeElement && root.contains(document.activeElement) ? document.activeElement : null;
    const fsel = focus && (focus.dataset.qdTitle != null ? '[data-qd-title="' + focus.dataset.qdTitle + '"]' : focus.dataset.qdIntro ? '[data-qd-intro="' + focus.dataset.qdIntro + '"]' : focus.dataset.qdText ? '[data-qd-text="' + focus.dataset.qdText + '"][data-id="' + focus.dataset.id + '"]' : null);
    const pos = fsel && focus.selectionStart != null ? [focus.selectionStart, focus.selectionEnd] : null;
    const board = root.querySelector(".qd-board"), sx = board ? board.scrollLeft : 0;
    root.innerHTML =
      '<div class="qd">' +
      '<div class="qd-top"><div><h2>Quiz designer</h2>' +
      '<p class="muted">Drag questions between screens, or into Not asked. Preview tries your draft in this tab; students only see it once you publish.</p>' +
      '<p class="qd-status">' + statusLine() + "</p></div>" +
      '<div class="qd-actions"><button type="button" class="btn sm" data-qd="undo"' + (undo.length ? "" : " disabled") + ">" + C.I("undo") + " Undo</button>" +
      '<button type="button" class="btn sm" data-qd="reset">Back to the live quiz</button>' +
      '<button type="button" class="btn" data-qd="preview">Preview</button>' +
      '<button type="button" class="btn primary" data-qd="publish"' + (busy ? " disabled" : "") + ">Publish to the site</button></div></div>" +
      (note ? '<div class="callout ' + note.kind + '" role="status">' + note.text + "</div>" : "") +
      '<h3 class="qd-h">Start from a layout</h3><div class="qd-presets">' + presetView() + "</div>" +
      '<div class="qd-split"><section class="qd-intro card"><h3 class="qd-h">Opening screen</h3>' +
      '<label class="field">Headline<input class="input" data-qd-intro="title" value="' + esc(draft.intro.title || "") + '" maxlength="120"></label>' +
      '<label class="field">Welcome line<textarea class="input" rows="3" data-qd-intro="text" maxlength="600" placeholder="Leave empty for no welcome line">' + esc(draft.intro.text || "") + "</textarea></label></section>" +
      '<section class="qd-checks card"><h3 class="qd-h">Checks</h3><ul>' + checksView() + "</ul></section></div>" +
      '<div class="qd-legend small muted" aria-hidden="true">' + Object.keys(KIND).map((k) => '<span><b class="k-' + k + '"></b>' + KIND[k] + "</span>").join("") + "</div>" +
      '<div class="qd-board">' + draft.steps.map(column).join("") +
      '<button type="button" class="qd-add" data-qd="add-step">+ Add a screen</button>' +
      '<section class="qd-col qd-off" data-col="off" aria-label="Not asked"><header class="qd-col-head"><span class="qd-num">Not asked</span></header>' +
      '<ol class="qd-list" data-col="off" data-fold="0">' + draft.off.map((id) => card({ id: id, fold: false }, "off")).join("") + "</ol></section></div>" +
      '<details class="qd-json"><summary>Layout as text (copy it, or paste one in)</summary>' +
      '<textarea class="input mono" rows="10" data-qd-json="1" spellcheck="false" aria-label="Layout as JSON">' + esc(JSON.stringify(Q.sanitize(draft), null, 2)) + "</textarea>" +
      '<p><button type="button" class="btn sm" data-qd="copy">Copy</button> <button type="button" class="btn sm" data-qd="json-apply">Use the pasted layout</button></p></details>' +
      "</div>";
    const b2 = root.querySelector(".qd-board"); if (b2) b2.scrollLeft = sx;
    if (fsel) { const f = root.querySelector(fsel); if (f) { f.focus(); if (pos) try { f.setSelectionRange(pos[0], pos[1]); } catch (e) { /* not a text field */ } } }
  }
  // Typing: update the draft and the parts that depend on it, without redrawing the field you're in.
  function light() {
    keep();
    const st = root.querySelector(".qd-status"); if (st) st.innerHTML = statusLine();
    const ck = root.querySelector(".qd-checks ul"); if (ck) ck.innerHTML = checksView();
    const js = root.querySelector("[data-qd-json]"); if (js && document.activeElement !== js) js.value = JSON.stringify(Q.sanitize(draft), null, 2);
  }

  // ---------- Moving questions ----------
  function locate(id) {
    for (let i = 0; i < draft.steps.length; i++) { const j = draft.steps[i].items.findIndex((it) => it.id === id); if (j >= 0) return { col: i, j: j }; }
    const j = draft.off.indexOf(id);
    return j >= 0 ? { col: "off", j: j } : null;
  }
  function take(id) {
    const at = locate(id); if (!at) return null;
    if (at.col === "off") { draft.off.splice(at.j, 1); return { id: id, fold: false }; }
    return draft.steps[at.col].items.splice(at.j, 1)[0];
  }
  function moveTo(id, col) {
    const it = take(id); if (!it) return;
    if (col === "off") draft.off.push(id);
    else { it.fold = false; draft.steps[+col].items.push(it); }
  }
  function nudge(id, dir) {
    const at = locate(id); if (!at) return;
    const list = at.col === "off" ? draft.off : draft.steps[at.col].items, k = at.j + dir;
    if (k < 0 || k >= list.length) return;
    const t = list[at.j]; list[at.j] = list[k]; list[k] = t;
  }
  // After a drag, the board's DOM order is the new layout.
  function readBoard() {
    const steps = draft.steps.map((s) => ({ title: s.title, items: [] })), off = [];
    root.querySelectorAll(".qd-list").forEach((list) => {
      const col = list.dataset.col, fold = list.dataset.fold === "1";
      list.querySelectorAll(".qd-card").forEach((c) => {
        const id = c.dataset.id;
        if (col === "off") off.push(id); else steps[+col].items.push({ id: id, fold: fold && !isPref(id) });
      });
    });
    steps.forEach((s) => { s.items.sort((a, b) => (a.fold === b.fold ? 0 : a.fold ? 1 : -1)); });
    return { steps: steps, off: off };
  }

  // Dragging with the pointer (mouse anywhere on a card; touch and pen by the grip), so it works the same on
  // trackpads, mice and touchscreens. The card itself moves through the lists while you drag; a copy follows
  // the pointer.
  let drag = null;
  function dragEnd(commit) {
    const d = drag; drag = null;
    if (!d || !d.started) return;
    d.ghost.remove();
    d.card.classList.remove("qd-placeholder");
    document.body.classList.remove("qd-dragging");
    if (commit) { const nb = readBoard(); change(() => { draft.steps.forEach((s, i) => { s.items = nb.steps[i].items; }); draft.off = nb.off; }); }
    else paint();
  }
  document.addEventListener("pointerdown", (e) => {
    if (!root || !root.isConnected || e.button !== 0) return;
    const c = e.target.closest(".qd-card");
    if (!c || !root.contains(c) || e.target.closest("button, input, textarea, select, label, .qd-panel")) return;
    if (e.pointerType !== "mouse" && !e.target.closest(".qd-grip")) return;
    drag = { card: c, x0: e.clientX, y0: e.clientY, started: false };
    if (e.target.closest(".qd-grip")) e.preventDefault();
  });
  document.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!drag.started) {
      if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 6) return;
      const r = drag.card.getBoundingClientRect();
      drag.dx = drag.x0 - r.left; drag.dy = drag.y0 - r.top;
      drag.ghost = drag.card.cloneNode(true);
      drag.ghost.classList.add("qd-ghost");
      drag.ghost.style.width = r.width + "px";
      document.body.appendChild(drag.ghost);
      drag.card.classList.add("qd-placeholder");
      document.body.classList.add("qd-dragging");
      drag.started = true;
    }
    e.preventDefault();
    drag.ghost.style.transform = "translate(" + (e.clientX - drag.dx) + "px," + (e.clientY - drag.dy) + "px)";
    const under = document.elementFromPoint(e.clientX, e.clientY);
    let list = under && under.closest(".qd-list");
    if (!list) { const col = under && under.closest(".qd-col"); if (col) list = col.querySelector('.qd-list[data-fold="0"]'); }
    if (list && root.contains(list)) {
      if (list.dataset.fold === "1" && isPref(drag.card.dataset.id)) list = list.closest(".qd-col").querySelector('.qd-list[data-fold="0"]');
      const before = [...list.children].find((x) => x !== drag.card && x.classList.contains("qd-card") && e.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
      if (before) { if (drag.card.nextSibling !== before) list.insertBefore(drag.card, before); }
      else if (list.lastElementChild !== drag.card) list.appendChild(drag.card);
    }
    // Near the edges, scroll the board sideways and the page up or down.
    const board = root.querySelector(".qd-board"), br = board.getBoundingClientRect();
    if (e.clientX > br.right - 48) board.scrollLeft += 14; else if (e.clientX < br.left + 48) board.scrollLeft -= 14;
    if (e.clientY > innerHeight - 48) window.scrollBy(0, 14); else if (e.clientY < 48) window.scrollBy(0, -14);
  }, { passive: false });
  document.addEventListener("pointerup", () => dragEnd(true));
  document.addEventListener("pointercancel", () => dragEnd(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drag && drag.started) dragEnd(false); });

  // ---------- Buttons and fields ----------
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-qd]");
    if (!b || !root || !root.contains(b)) return;
    const act = b.dataset.qd, id = b.dataset.id;
    note = null;
    if (act === "edit") { openCard = openCard === id ? null : id; return paint(); }
    if (act === "up" || act === "down") return change(() => nudge(id, act === "up" ? -1 : 1));
    if (act === "text-reset") return change(() => { delete draft.text[id]; });
    if (act === "add-step") return change(() => { draft.steps.push({ title: "", items: [] }); });
    if (act === "del-step") {
      const i = +b.dataset.i;
      return change(() => {
        const gone = draft.steps.splice(i, 1)[0];
        const into = draft.steps[Math.max(0, i - 1)];
        gone.items.forEach((it) => into.items.push(it)); // its questions join the screen before it
      });
    }
    if (act === "preset") {
      const p = Q.presets().find((x) => x.id === id); if (!p) return;
      return change(() => { const text = draft.text; draft = normalise(clone(p.layout)); draft.text = text; });
    }
    if (act === "undo") { if (!undo.length) return; draft = undo.pop(); keep(); return paint(); }
    if (act === "reset") return change(() => { draft = normalise(clone(Q.live())); });
    if (act === "preview") { keep(); return Q.preview(draft); }
    if (act === "copy") {
      const t = JSON.stringify(Q.sanitize(draft), null, 2);
      try { await navigator.clipboard.writeText(t); note = { kind: "ok", text: "Layout copied." }; } catch (err) { note = { kind: "warn", text: "Couldn’t copy. Select the text and copy it yourself." }; }
      return paint();
    }
    if (act === "json-apply") {
      const ta = root.querySelector("[data-qd-json]");
      let v; try { v = JSON.parse(ta.value); } catch (err) { note = { kind: "bad", text: "That isn’t valid JSON: " + esc(err.message) }; return paint(); }
      return change(() => { draft = normalise(Q.sanitize(v)); note = { kind: "ok", text: "Pasted layout loaded. Publish to make it live." }; });
    }
    if (act === "publish") {
      const sb = C.sb; if (!sb || busy) return;
      const data = Q.sanitize(draft);
      busy = true; paint();
      let res;
      try { res = await sb.from("site_settings").upsert({ id: "quiz", data: data }); } catch (err) { res = { error: err }; }
      busy = false;
      const er = res && res.error;
      if (er) {
        const missing = /42P01|PGRST205|does not exist|schema cache/.test((er.code || "") + " " + (er.message || ""));
        note = { kind: missing ? "warn" : "bad", text: missing
          ? "The quiz settings table isn’t set up yet. Run <code>supabase/migrations/0012_site_settings.sql</code> in the Supabase SQL editor, then publish again. Preview works in the meantime."
          : "Couldn’t publish: " + esc(er.message || String(er)) };
      } else {
        Q.setPublished(data, new Date().toISOString());
        draft = normalise(clone(Q.live()));
        keep();
        note = { kind: "ok", text: "Published. Students get this quiz from now on; each earlier version is kept in the database’s history." };
      }
      return paint();
    }
  });
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!root || !root.contains(el) || !draft) return;
    if (el.dataset.qdTitle != null) { draft.steps[+el.dataset.qdTitle].title = el.value; return light(); }
    if (el.dataset.qdIntro) { draft.intro[el.dataset.qdIntro] = el.value; return light(); }
    if (el.dataset.qdText) {
      const id = el.dataset.id, t = draft.text[id] || (draft.text[id] = {});
      t[el.dataset.qdText] = el.value;
      if (!t.q && !t.sub) delete draft.text[id];
      const cq = root.querySelector('.qd-card[data-id="' + id + '"] .qd-card-q'); if (cq) cq.textContent = qText(id);
      return light();
    }
  });
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (!root || !root.contains(el) || !draft) return;
    if (el.dataset.qdMove) return change(() => moveTo(el.dataset.qdMove, el.value));
    if (el.dataset.qdFold) {
      const at = locate(el.dataset.qdFold); if (!at || at.col === "off") return;
      return change(() => {
        const list = draft.steps[at.col].items, it = list.splice(at.j, 1)[0];
        it.fold = el.checked;
        list.push(it); // folded questions sit at the end of the screen
        list.sort((a, b) => (a.fold === b.fold ? 0 : a.fold ? 1 : -1));
      });
    }
    if (el.dataset.qdTitle != null || el.dataset.qdIntro || el.dataset.qdText) paint(); // finished typing: refresh the presets and cards
  });

  window.GYF_QUIZDESIGN = { mount: mount };
})();
