/* Admin page (#/admin): edit program and college data without touching code.
 * Loaded only for admins (see checkAdmin in app.js). The database itself enforces who may write:
 * row-level security only lets users listed in public.admins change these tables.
 *
 * A saved edit replaces the built-in entry with the same id for every student, straight away.
 * Every save copies the previous version to content_history, so any change can be undone.
 */
(function () {
  "use strict";

  let C = null;              // context from app.js (sb, data, helpers)
  let tab = "programs";
  let query = "";
  let openId = null;         // item being edited
  let draft = null;          // working copy of the item being edited
  let draftKind = "policy";  // colleges only: "policy" or "not_found"
  let draftFor = null;       // "programs:<id>" the draft belongs to
  let checked = false;       // "I checked this against the source today"
  let note = null;           // { kind, text } message shown above the editor
  let history = null;        // earlier versions of the open item
  let errors = null;         // rows from client_errors
  let people = null;         // People tab: { rows } from /api/people, or { error }
  let peopleSort = "recent"; // "recent" (last signed in), "new" (joined), "saved", "visits"
  const resent = {};         // People tab: email -> "sending" | "sent" | an error message, for "Resend confirmation"
  let ideas = null;          // rows from suggestions: Home › Contact, and "We want your help!" (kind 'info')
  let commentsSub = "information"; // Comments tab: "information" or "suggestions"
  const pendingNew = {};     // new items not saved yet: "programs:<id>" -> data

  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  const hashFor = (t, id) => "#/admin/" + t + (id != null ? "/" + encodeURIComponent(id) : "");
  const get = (o, path) => path.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o);
  function set(o, path, v) {
    const ks = path.split(".");
    let x = o;
    ks.slice(0, -1).forEach((k) => { if (x[k] == null || typeof x[k] !== "object") x[k] = {}; x = x[k]; });
    if (v === undefined) delete x[ks[ks.length - 1]]; else x[ks[ks.length - 1]] = v;
  }

  // ---------- Field definitions ----------
  // kind: text | url | number | date | area | lines (one list item per line) | select | deadlines
  const PROGRAM_FIELDS = [
    ["Basics"],
    ["name", "Name", "text"],
    ["short", "Short name (on cards)", "text"],
    ["operator", "Run by", "text"],
    ["website", "Official website", "url"],
    ["blurb", "Description", "area"],
    ["highlights", "Highlights (one per line, shown on swipe cards)", "lines"],
    ["audience", "Who can apply (leave empty if open to everyone)", "area", { optional: true }],
    ["Cost and dates"],
    ["costUSD", "Cost in US dollars (number, for filters and sorting)", "number"],
    ["costText", "Cost as shown to students", "text"],
    ["length", "Length", "text"],
    ["endDate", "Program end date", "date"],
    ["base", "Where students live", "text"],
    ["Application"],
    ["app.deadlines", "Deadlines", "deadlines"],
    ["app.rolling", "Rolling admissions", "select", { options: [[true, "Yes"], [false, "No"]] }],
  ];
  const DEADLINE_TYPES = [["priority", "Priority / early"], ["regular", "Regular"], ["rolling", "Rolling"], ["other", "Other"]];
  const COLLEGE_FIELDS = [
    ["Deferral"],
    ["deferral", "Deferral for a gap year", "select", { options: [[null, "Not published"], ["yes", "Yes"], ["case", "Case by case"], ["no", "No"]] }],
    ["how", "How to request it", "area"],
    ["deadline", "Request by (as the college words it)", "text"],
    ["deadlineDate", "Request-by date (for reminders)", "date"],
    ["length", "How long you can defer", "text"],
    ["deposit", "Deposit required", "select", { options: [[null, "Not published"], [true, "Yes"], [false, "No"]] }],
    ["noApplyingElsewhere", "Can't apply to other colleges while deferred", "select", { options: [[null, "Not published"], [true, "Yes"], [false, "No"]] }],
    ["Credit and rules"],
    ["creditLevel", "Gap year credit", "select", { options: [["unclear", "Unclear"], ["yes", "Accepted"], ["limited", "Limited"], ["none", "Not accepted"]] }],
    ["credit", "Credit details", "area"],
    ["grades", "Rules while deferred", "area"],
    ["israel", "Anything about Israel programs", "area"],
    ["Source"],
    ["source", "Source page (the college's own website)", "url"],
    ["quote", "Quote from the source", "area"],
  ];
  const COLLEGE_BLANK = { deferral: null, how: null, deadline: null, deadlineDate: null, length: null, deposit: null, creditLevel: "unclear", credit: null, grades: null, israel: null, noApplyingElsewhere: null, source: null, quote: null };

  // ---------- Data helpers ----------
  const tableOf = (t) => (t === "programs" ? "programs" : "colleges");
  function allIds(t) {
    const ids = Object.keys(C.BUILTIN[t]);
    Object.keys(C.EDITS[t]).forEach((id) => { if (ids.indexOf(id) < 0) ids.push(id); });
    return ids;
  }
  function current(t, id) {
    const e = C.EDITS[t][id];
    if (t === "programs") return e ? e.data : C.BUILTIN.programs[id];
    return e ? e.data : C.BUILTIN.colleges[id] && C.BUILTIN.colleges[id].data;
  }
  const kindOf = (id) => { const e = C.EDITS.colleges[id]; return e ? e.kind : C.BUILTIN.colleges[id] ? C.BUILTIN.colleges[id].kind : "policy"; };
  function status(t, id) {
    const e = C.EDITS[t][id], d = current(t, id) || {};
    const out = [];
    if (pendingNew[t + ":" + id]) out.push(["warn", "Not saved"]);
    else if (e && !C.BUILTIN[t][id]) out.push(["accent", "Added"]);
    else if (e) out.push(["accent", "Edited"]);
    if (d.hidden) out.push(["bad", "Hidden"]);
    return out;
  }
  const pills = (list) => list.map((x) => '<span class="chip ' + x[0] + '">' + x[1] + "</span>").join(" ");
  const IDEA_KIND = { program: "Program", feature: "Feature", fix: "Fix", other: "Other", info: "Information" };
  // "We want your help!" messages: kind 'info' (after migration 0010), or, sent before it ran, a plain
  // suggestion that starts "Information for …".
  const isInfo = (r) => r.kind === "info" || /^Information for /.test(r.message || "");
  const isAlumni = (r) => r.kind === "alumni" || /^Alumni contact for /.test(r.message || "");
  const when = (r) => C.esc(new Date(r.created_at).toLocaleString());
  const replyTo = (r) => (r.contact ? ' · Reply to <a href="mailto:' + C.esc(r.contact) + '">' + C.esc(r.contact) + "</a>" : "");
  const delBtn = (r) => '<button class="btn sm" type="button" data-adm="idea-del" data-id="' + C.esc(r.id) + '">Delete</button>';
  function commentsView() {
    if (ideas == null) return '<p class="muted">Loading…</p>';
    if (ideas.error) return '<div class="callout warn">Couldn\'t load comments. If you haven\'t yet, run <code>supabase/migrations/0007_suggestions.sql</code> (and <code>0010_info_help.sql</code>) in the Supabase SQL editor.</div>';
    const info = ideas.rows.filter(isInfo), alum = ideas.rows.filter(isAlumni), rest = ideas.rows.filter((r) => !isInfo(r) && !isAlumni(r));
    const subLink = (k, label, n) => '<a href="#/admin/comments/' + k + '"' + (commentsSub === k ? ' class="on" aria-current="page"' : "") + ">" + label + ' <span class="sub-count">' + n + "</span></a>";
    return '<nav class="subtabs" aria-label="Comments">' + subLink("information", "Information", info.length) + subLink("alumni", "Alumni", alum.length) + subLink("suggestions", "Suggestions", rest.length) + "</nav>" +
      '<div class="adm-comments-bar"><p class="muted">' + (commentsSub === "information"
        ? "Missing details that people sent from program pages and colleges (“We want your help!”), newest first. Check them before adding them to the site."
        : commentsSub === "alumni"
        ? "People who did a program and offered to talk to students (Student stories › “Did you do …?”), newest first. Check each one, then add them to the program in stories.js."
        : "What people sent from Home › Contact, newest first.") + "</p>" +
      '<button class="btn sm" type="button" data-adm="ideas-reload">Refresh</button></div>' +
      (commentsSub === "information" ? infoList(info) : commentsSub === "alumni" ? alumniList(alum) : ideaList(rest));
  }
  function infoList(rows) {
    if (!rows.length) return '<p class="muted" style="margin-top:12px">No information sent yet.</p>';
    return '<ul class="admin-errs admin-info">' + rows.map((r) => {
      const t = r.about_type === "college" ? "colleges" : r.about_type === "program" ? "programs" : null;
      const name = r.about_name || (/^Information for (.+?) \((program|college)\)/.exec(r.message || "") || [])[1] || "";
      const page = r.page ? r.page.replace(/^\/(?=#)/, "") : "";
      return '<li><div class="small muted"><span class="tag">' + C.esc(r.about_type === "college" ? "College" : r.about_type === "program" ? "Program" : "Information") + "</span> " +
        (name ? "<strong>" + C.esc(name) + "</strong> · " : "") + when(r) + replyTo(r) + "</div>" +
        (r.missing ? '<p class="small adm-missing">Fills in: ' + r.missing.split(/,\s*/).map((m) => '<span class="chip">' + C.esc(m) + "</span>").join(" ") + "</p>" : "") +
        '<p class="admin-idea">' + C.esc(r.message || "") + "</p>" +
        '<p class="adm-info-acts">' + (page && /^#\//.test(page) ? '<a class="btn sm" href="' + C.esc(page) + '">See the page</a>' : "") +
        (t && r.about_id ? '<a class="btn sm" href="' + hashFor(t, r.about_id) + '">Edit ' + (t === "colleges" ? "this college" : "this program") + "</a>" : "") + delBtn(r) + "</p></li>";
    }).join("") + "</ul>";
  }
  function alumniList(rows) {
    if (!rows.length) return '<p class="muted" style="margin-top:12px">No alumni offers yet.</p>';
    return '<ul class="admin-errs admin-info">' + rows.map((r) => {
      const name = r.about_name || (/^Alumni contact for (.+)/.exec(r.message || "") || [])[1] || "";
      const page = r.page ? r.page.replace(/^\/(?=#)/, "") : "";
      const msg = (r.message || "").replace(/^Alumni contact for .+\n\n/, "");
      return '<li><div class="small muted"><span class="tag">Alumni</span> ' + (name ? "<strong>" + C.esc(name) + "</strong> · " : "") + when(r) + replyTo(r) + "</div>" +
        '<p class="admin-idea">' + C.esc(msg) + "</p>" +
        '<p class="adm-info-acts">' + (page && /^#\//.test(page) ? '<a class="btn sm" href="' + C.esc(page) + '">See the page</a>' : "") + delBtn(r) + "</p></li>";
    }).join("") + "</ul>";
  }
  function ideaList(rows) {
    if (!rows.length) return '<p class="muted" style="margin-top:12px">No suggestions yet.</p>';
    return '<ul class="admin-errs admin-ideas">' + rows.map((r) =>
      '<li><div class="small muted"><span class="tag">' + C.esc(IDEA_KIND[r.kind] || r.kind) + "</span> " + when(r) + replyTo(r) + "</div>" +
      '<p class="admin-idea">' + C.esc(r.message || "") + "</p>" + delBtn(r) + "</li>").join("") + "</ul>";
  }

  const verified = (t, id) => (C.EDITS[t][id] && C.EDITS[t][id].verified_at) || null;

  // ---------- Rendering ----------
  function render(ctx, sub) {
    C = ctx;
    const parts = (sub || "").split("/");
    // Comments has two lists; the old #/admin/suggestions link opens its Suggestions list.
    if (parts[0] === "suggestions") parts.splice(0, 1, "comments", "suggestions");
    tab = ["programs", "colleges", "quiz", "errors", "comments", "people"].indexOf(parts[0]) >= 0 ? parts[0] : "programs";
    if (tab === "quiz" || tab === "people") parts.length = 1;
    if (tab === "comments") { commentsSub = parts[1] === "suggestions" || parts[1] === "alumni" ? parts[1] : "information"; parts.length = 1; }
    openId = parts[1] ? decodeURIComponent(parts.slice(1).join("/")) : null;
    const key = tab + ":" + openId;
    if (openId && draftFor !== key) {
      const src = pendingNew[key] || current(tab, openId);
      if (!src) { openId = null; } else {
        draft = C.clone(src);
        draftKind = tab === "colleges" ? (pendingNew[key] ? "policy" : kindOf(openId)) : null;
        draftFor = key; checked = false; history = null; note = null;
        loadHistory(tab, openId);
      }
    }
    if (!openId) { draftFor = null; draft = null; }
    if (tab === "errors" && errors == null) loadErrors();
    if (tab === "comments" && ideas == null) loadIdeas();
    if (tab === "people" && people == null) loadPeople();
    paint();
  }

  function paint() {
    const counts = { programs: allIds("programs").length, colleges: allIds("colleges").length };
    const tabLink = (t, label) => '<a href="' + hashFor(t) + '"' + (tab === t ? ' class="active"' : "") + ">" + label + "</a>";
    C.$app.innerHTML =
      '<div class="admin">' +
      '<div class="admin-head"><div><h1>Edit site data</h1>' +
      '<p class="muted">Changes go live for every student as soon as you save. Each save keeps the previous version under History, so nothing is lost.</p></div>' +
      '<button class="btn" type="button" data-adm="export">Download all data</button></div>' +
      '<nav class="tabs" aria-label="Admin sections">' + tabLink("programs", "Programs (" + counts.programs + ")") + tabLink("colleges", "Colleges (" + counts.colleges + ")") + tabLink("quiz", "Quiz") + tabLink("errors", "Errors") + tabLink("comments", "Comments") + tabLink("people", "People") + "</nav>" +
      (tab === "quiz" ? '<div id="qd-root"><p class="muted">Loading the quiz designer…</p></div>' : tab === "errors" ? errorsView() : tab === "comments" ? commentsView() : tab === "people" ? peopleView() : openId ? editorView() : listView()) +
      "</div>";
    if (tab === "quiz") mountQuiz();
  }
  // The quiz designer lives in its own file, loaded the first time the Quiz tab opens.
  let quizScript = null;
  function mountQuiz() {
    const go = () => { const el = document.getElementById("qd-root"); if (el && tab === "quiz") window.GYF_QUIZDESIGN.mount(C, el); };
    if (window.GYF_QUIZDESIGN) return go();
    if (!quizScript) {
      quizScript = document.createElement("script");
      quizScript.src = "/js/quizdesign.js";
      quizScript.addEventListener("error", () => { quizScript = null; const el = document.getElementById("qd-root"); if (el) el.innerHTML = '<p class="callout bad">Couldn\'t load the quiz designer. Refresh to try again.</p>'; });
      document.body.appendChild(quizScript);
    }
    quizScript.addEventListener("load", go);
  }

  function listView() {
    const q = query.trim().toLowerCase();
    const ids = allIds(tab).filter((id) => {
      const d = current(tab, id) || {};
      return !q || (id + " " + (d.name || "") + " " + (d.short || "")).toLowerCase().indexOf(q) >= 0;
    }).sort((a, b) => String((current(tab, a) || {}).name || a).localeCompare(String((current(tab, b) || {}).name || b)));
    const edited = allIds(tab).filter((id) => C.EDITS[tab][id]).length;
    return '<div class="admin-bar"><input class="input" type="search" placeholder="Search ' + tab + '…" value="' + C.esc(query) + '" data-adm-input="search" aria-label="Search" />' +
      (tab === "colleges" ? '<button class="btn primary" type="button" data-adm="new">Add a college</button>' : "") + "</div>" +
      '<p class="small muted">' + edited + " of " + allIds(tab).length + " have edits saved on top of the built-in data." + (tab === "programs" ? " To add a program, start from a similar one: open it and choose Duplicate." : "") + "</p>" +
      '<ul class="admin-list">' + ids.map((id) => {
        const d = current(tab, id) || {};
        const v = verified(tab, id);
        return '<li><a href="' + hashFor(tab, id) + '"><span class="admin-name">' + C.esc(d.name || id) + "</span>" +
          '<span class="admin-meta">' + pills(status(tab, id)) + (tab === "colleges" && kindOf(id) === "not_found" ? ' <span class="chip">No policy found</span>' : "") +
          (v ? ' <span class="small muted">checked ' + C.esc(C.fmtDate(v)) + "</span>" : "") + "</span></a></li>";
      }).join("") + "</ul>" +
      (ids.length ? "" : '<p class="muted">Nothing matches "' + C.esc(query) + '".</p>');
  }

  function fieldHtml(f) {
    if (f.length === 1) return '<h3 class="admin-group">' + f[0] + "</h3>";
    const [path, label, kind, opt] = f;
    const v = get(draft, path);
    const name = ' data-adm-field="' + path + '" data-kind="' + kind + '"';
    const id = "f-" + path.replace(/\W/g, "-");
    let input;
    if (kind === "area") input = '<textarea class="input" rows="3" id="' + id + '"' + name + ">" + C.esc(v == null ? "" : v) + "</textarea>";
    else if (kind === "lines") input = '<textarea class="input" rows="3" id="' + id + '"' + name + ">" + C.esc((v || []).join("\n")) + "</textarea>";
    else if (kind === "select") input = '<select class="input" id="' + id + '"' + name + ">" + opt.options.map((o) => '<option value="' + C.esc(JSON.stringify(o[0])) + '"' + (JSON.stringify(o[0]) === JSON.stringify(v === undefined ? null : v) ? " selected" : "") + ">" + o[1] + "</option>").join("") + "</select>";
    else if (kind === "deadlines") return deadlinesHtml(v || []);
    else input = '<input class="input" id="' + id + '" type="' + (kind === "number" ? "number" : kind === "date" ? "date" : kind === "url" ? "url" : "text") + '" value="' + C.esc(v == null ? "" : v) + '"' + name + " />";
    return '<label class="field" for="' + id + '">' + label + input + "</label>";
  }
  function deadlinesHtml(list) {
    return '<div class="field"><span>Deadlines</span><div class="admin-dl">' + list.map((d, i) =>
      '<div class="admin-dl-row">' +
      '<input class="input" placeholder="Label, e.g. Early Action" value="' + C.esc(d.label || "") + '" data-adm-dl="' + i + '" data-k="label" aria-label="Deadline label" />' +
      '<input class="input" type="date" value="' + C.esc(d.date || "") + '" data-adm-dl="' + i + '" data-k="date" aria-label="Deadline date" />' +
      '<select class="input" data-adm-dl="' + i + '" data-k="type" aria-label="Deadline type">' + DEADLINE_TYPES.map((t) => '<option value="' + t[0] + '"' + (d.type === t[0] ? " selected" : "") + ">" + t[1] + "</option>").join("") + "</select>" +
      '<input class="input admin-dl-note" placeholder="Note (optional)" value="' + C.esc(d.note || "") + '" data-adm-dl="' + i + '" data-k="note" aria-label="Deadline note" />' +
      '<button class="btn sm" type="button" data-adm="dl-remove" data-i="' + i + '" aria-label="Remove this deadline">Remove</button></div>'
    ).join("") + '<button class="btn sm" type="button" data-adm="dl-add">Add a deadline</button></div></div>';
  }

  function editorView() {
    const t = tab, id = openId, key = t + ":" + id;
    const isNew = !!pendingNew[key];
    const e = C.EDITS[t][id];
    const fields = t === "programs" ? PROGRAM_FIELDS : COLLEGE_FIELDS;
    const v = verified(t, id);
    const problems = t === "programs" ? C.programProblems(draft, id) : C.collegeProblems(draft, id);
    const viewHref = t === "programs" && C.byId[id] ? "#/program/" + id : null;
    return '<p><a href="' + hashFor(t) + '">← All ' + t + "</a></p>" +
      '<div class="admin-ed-head"><div><h2>' + C.esc(draft.name || id) + "</h2>" +
      '<p class="small muted">' + pills(status(t, id)) + " " +
      (isNew ? "New, not saved yet." : e ? "Last saved " + C.esc(C.fmtDate(e.updated_at.slice(0, 10))) + "." : "Built-in data, no edits yet.") +
      (v ? " Checked against the source " + C.esc(C.fmtDate(v)) + "." : "") +
      (viewHref ? ' <a href="' + viewHref + '">View on site →</a>' : "") + "</p></div></div>" +
      (note ? '<div class="callout ' + note.kind + '" role="status">' + C.esc(note.text) + "</div>" : "") +
      (draft.hidden ? '<div class="callout warn">Hidden: students don\'t see this ' + (t === "programs" ? "program" : "college") + ". Choose Show on site when it's ready.</div>" : "") +
      '<div class="admin-ed">' +
      '<div class="admin-form card">' +
      (t === "colleges" ? '<label class="field" for="f-kind">Type<select class="input" id="f-kind" data-adm-kind="1"><option value="policy"' + (draftKind === "policy" ? " selected" : "") + '>Has a gap year policy</option><option value="not_found"' + (draftKind === "not_found" ? " selected" : "") + ">No policy found on its website</option></select></label>" : "") +
      fields.map(fieldHtml).join("") +
      '<details class="admin-json"><summary>All fields (advanced)</summary>' +
      '<p class="small muted">Everything stored for this ' + (t === "programs" ? "program, including daily life (details) and the weekly time breakdown (time)" : "college") + '. Edit carefully; it\'s checked before saving. Unknown facts should be <code>null</code>, never guessed.</p>' +
      '<textarea class="input mono" rows="18" data-adm-json="1" spellcheck="false" aria-label="All fields as JSON">' + C.esc(JSON.stringify(draft, null, 2)) + "</textarea>" +
      '<button class="btn sm" type="button" data-adm="json-apply">Apply these fields</button></details>' +
      "</div>" +
      '<aside class="admin-side">' +
      '<div class="card">' +
      (problems.length && !draft.hidden ? '<div class="callout bad"><strong>Fix before saving:</strong><ul>' + problems.slice(0, 8).map((x) => "<li>" + C.esc(x) + "</li>").join("") + "</ul></div>" : "") +
      '<label class="admin-check"><input type="checkbox" data-adm-check="1"' + (checked ? " checked" : "") + " /> I checked this against " + (t === "programs" ? "the program's" : "the college's") + " own website today</label>" +
      '<button class="btn primary admin-save" type="button" data-adm="save">' + (isNew ? "Save" : "Save changes") + "</button>" +
      '<div class="admin-actions">' +
      '<button class="btn sm" type="button" data-adm="toggle-hidden">' + (draft.hidden ? "Show on site" : "Hide from site") + "</button>" +
      (t === "programs" ? '<button class="btn sm" type="button" data-adm="duplicate">Duplicate as a new program</button>' : "") +
      (e && C.BUILTIN[t][id] ? '<button class="btn sm" type="button" data-adm="revert">Undo all edits (back to built-in)</button>' : "") +
      (e && !C.BUILTIN[t][id] ? '<button class="btn sm danger" type="button" data-adm="delete">Delete</button>' : "") +
      (isNew ? '<button class="btn sm" type="button" data-adm="discard">Discard</button>' : "") +
      "</div></div>" +
      '<div class="card"><h3>History</h3>' + historyHtml() + "</div>" +
      "</aside></div>";
  }
  function historyHtml() {
    if (history == null) return '<p class="small muted">Loading…</p>';
    if (history.error) return '<p class="small muted">Couldn\'t load history.</p>';
    if (!history.rows.length) return '<p class="small muted">No earlier versions yet. Each save keeps the version before it here.</p>';
    return '<p class="small muted">Versions from before each save. Loading one puts it in the form; nothing changes until you save.</p><ul class="admin-hist">' +
      history.rows.map((h, i) => "<li><span>" + C.esc(new Date(h.changed_at).toLocaleString()) + '</span><button class="btn sm" type="button" data-adm="hist-load" data-i="' + i + '">Load</button></li>').join("") + "</ul>";
  }

  function errorsView() {
    if (errors == null) return '<p class="muted">Loading…</p>';
    if (errors.error) return '<div class="callout warn">Couldn\'t load the error log. If you haven\'t yet, run <code>supabase/migrations/0002_content_admin.sql</code> in the Supabase SQL editor.</div>';
    return '<p class="muted">The latest errors students\' browsers ran into (at most 5 per visit). Who it was isn\'t shown.</p>' +
      '<button class="btn sm" type="button" data-adm="errors-reload">Refresh</button>' +
      (errors.rows.length ? '<ul class="admin-errs">' + errors.rows.map((r) =>
        '<li><div class="small muted">' + C.esc(new Date(r.created_at).toLocaleString()) + " · " + C.esc(r.page || "") + "</div>" +
        "<pre>" + C.esc(r.message || "") + "</pre>" +
        '<div class="small muted">' + C.esc(r.user_agent || "") + "</div></li>").join("") + "</ul>"
        : '<p class="muted" style="margin-top:12px">No errors logged. Good news.</p>');
  }

  // ---------- People: who has an account, how they sign in, and whether they come back ----------
  // The list comes from /api/people, which checks on the server that you're an admin before reading it.
  const DAY = 86400000;
  const localDay = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  function ago(iso) {
    if (!iso) return "Never";
    const t = Date.parse(iso), d = new Date(t), now = new Date();
    const days = Math.round((new Date(localDay(now)) - new Date(localDay(d))) / DAY);
    const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (days <= 0) return "Today, " + time;
    if (days === 1) return "Yesterday, " + time;
    if (days < 7) return days + " days ago";
    return d.toLocaleDateString([], { month: "short", day: "numeric", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
  }
  const METHOD = { google: "Google", email: "Email", apple: "Apple" };
  function peopleView() {
    if (people == null) return '<p class="muted">Loading…</p>';
    if (people.error) return '<div class="callout warn">' + C.esc(people.error) + "</div>";
    const P = people.rows, now = Date.now();
    const within = (iso, n) => !!iso && now - Date.parse(iso) < n * DAY;
    const uses = (p, k) => p.providers.indexOf(k) >= 0;
    const n = { all: P.length, new7: P.filter((p) => within(p.created, 7)).length, back7: P.filter((p) => within(p.lastSignIn, 7)).length,
      google: P.filter((p) => uses(p, "google")).length, email: P.filter((p) => uses(p, "email")).length,
      unconfirmed: P.filter((p) => !p.confirmed).length, saving: P.filter((p) => p.saved > 0).length };
    const stat = (label, value, sub) => '<div class="stat"><div class="label">' + label + '</div><div class="value">' + value + '</div><div class="sub">' + sub + "</div></div>";
    // Sign-ups per day for the last 30 days (today on the right).
    const byDay = {};
    P.forEach((p) => { if (p.created) { const k = localDay(new Date(p.created)); byDay[k] = (byDay[k] || 0) + 1; } });
    const days = [];
    for (let i = 29; i >= 0; i--) { const d = new Date(now - i * DAY); days.push({ k: localDay(d), d, c: byDay[localDay(d)] || 0 }); }
    const max = Math.max(1, ...days.map((x) => x.c)), total30 = days.reduce((a, x) => a + x.c, 0);
    const label = (d) => d.toLocaleDateString([], { month: "short", day: "numeric" });
    const chart = '<div class="ppl-chart" role="img" aria-label="' + total30 + ' sign-ups in the last 30 days">' +
      days.map((x) => '<span class="ppl-bar' + (x.c ? "" : " zero") + '" style="--h:' + Math.round((x.c / max) * 100) + '%" title="' + C.esc(label(x.d)) + ": " + x.c + '">' + (x.c ? "<b>" + x.c + "</b>" : "") + "</span>").join("") +
      '</div><div class="ppl-axis small muted"><span>' + C.esc(label(days[0].d)) + "</span><span>" + C.esc(label(days[15].d)) + "</span><span>Today</span></div>";
    const order = { recent: (a, b) => (Date.parse(b.lastSignIn) || 0) - (Date.parse(a.lastSignIn) || 0),
      new: (a, b) => (Date.parse(b.created) || 0) - (Date.parse(a.created) || 0),
      saved: (a, b) => b.saved - a.saved || (Date.parse(b.lastSignIn) || 0) - (Date.parse(a.lastSignIn) || 0),
      visits: (a, b) => (b.visits || 0) - (a.visits || 0) || (b.logins || 0) - (a.logins || 0) || (Date.parse(b.lastSignIn) || 0) - (Date.parse(a.lastSignIn) || 0) };
    const hasVisits = P.some((p) => p.visits != null), hasLogins = P.some((p) => p.logins != null);
    const numCell = (v) => '<td class="num">' + (v == null ? '<span class="muted">–</span>' : v) + "</td>";
    const rows = P.slice().sort(order[peopleSort]);
    const sortBtn = (k, t) => '<button class="btn sm' + (peopleSort === k ? " primary" : "") + '" type="button" data-adm="ppl-sort" data-k="' + k + '" aria-pressed="' + (peopleSort === k) + '">' + t + "</button>";
    return '<p class="muted">Everyone with an account, and everyone who visits. Only admins can see this page.</p>' +
      trafficView(people.traffic, P.length) +
      '<div class="card stats ppl-stats">' +
        stat("Accounts", n.all, n.new7 + " new this week") +
        stat("Signed in this week", n.back7, n.all ? Math.round((n.back7 / n.all) * 100) + "% of accounts" : "") +
        stat("Google · Email", n.google + " · " + n.email, n.unconfirmed ? n.unconfirmed + " email sign-up" + (n.unconfirmed === 1 ? "" : "s") + " not confirmed yet" : "All confirmed") +
        stat("Saved a program", n.saving, n.all ? Math.round((n.saving / n.all) * 100) + "% of accounts" : "") +
      "</div>" +
      '<div class="card ppl-card ppl-signups"><h3>Sign-ups, last 30 days <span class="muted small">(' + total30 + ")</span></h3>" + chart + "</div>" +
      '<div class="ppl-tools"><span class="small muted">Sort by</span>' + sortBtn("recent", "Last signed in") + sortBtn("new", "Newest") + sortBtn("saved", "Most saved") + (hasVisits || hasLogins ? sortBtn("visits", "Most visits") : "") +
        '<button class="btn sm" type="button" data-adm="ppl-reload" style="margin-left:auto">Refresh</button></div>' +
      (rows.length ? '<div class="ppl-wrap"><table class="ppl-table"><thead><tr><th>Name</th><th>Email</th><th>Signs in with</th><th>Joined</th><th>Last signed in</th>' +
        (hasVisits ? '<th class="num" title="Times they opened the site while logged in, since visit counting began">Visits</th>' : "") +
        (hasLogins ? '<th class="num" title="Times they typed their password or used a sign-in link (all time)">Log-ins</th>' : "") +
        '<th class="num">Saved</th></tr></thead><tbody>' +
        rows.map((p) => "<tr><td>" + (p.name ? C.esc(p.name) : '<span class="muted">No name</span>') + "</td>" +
          "<td>" + C.esc(p.email) + (p.confirmed ? "" : ' <span class="chip">Not confirmed</span>' + resendBtn(p)) + "</td>" +
          "<td>" + p.providers.map((k) => '<span class="chip">' + C.esc(METHOD[k] || k) + "</span>").join(" ") + "</td>" +
          "<td>" + C.esc(p.created ? new Date(p.created).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "") + "</td>" +
          "<td>" + C.esc(ago(p.lastSignIn)) + "</td>" + (hasVisits ? numCell(p.visits) : "") + (hasLogins ? numCell(p.logins) : "") +
          '<td class="num">' + p.saved + "</td></tr>").join("") +
        "</tbody></table></div>" : '<p class="muted" style="margin-top:12px">No accounts yet.</p>');
  }
  // Visitors vs accounts (migration 0013). A visitor is one browser, counted once per tab session.
  function trafficView(t, accounts) {
    if (!t) return '<div class="card ppl-card ppl-traffic"><h3>Visitors</h3><p class="muted small" style="margin:0">Visit counting starts once migration 0013_visits.sql is run in Supabase › SQL Editor.</p></div>';
    const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "–");
    const stat = (label, value, sub) => '<div class="stat"><div class="label">' + label + '</div><div class="value">' + value + '</div><div class="sub">' + sub + "</div></div>";
    const since = t.since ? new Date(t.since).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "";
    const days = (t.days || []).map((x) => ({ d: new Date(x.d + "T12:00:00"), v: x.v || 0, a: x.a || 0 }));
    const max = Math.max(1, ...days.map((x) => x.v));
    const label = (d) => d.toLocaleDateString([], { month: "short", day: "numeric" });
    const chart = days.length ? '<div class="ppl-chart ppl-visits" role="img" aria-label="Visitors per day, last 30 days">' +
      days.map((x) => '<span class="ppl-bar' + (x.v ? "" : " zero") + '" style="--h:' + Math.round((x.v / max) * 100) + "%;--a:" + (x.v ? Math.round((x.a / x.v) * 100) : 0) + '%" title="' +
        C.esc(label(x.d) + ": " + x.v + " visitor" + (x.v === 1 ? "" : "s") + ", " + x.a + " with an account") + '">' + (x.v ? "<b>" + x.v + "</b>" : "") + "</span>").join("") +
      '</div><div class="ppl-axis small muted"><span>' + C.esc(label(days[0].d)) + "</span><span>" + C.esc(label(days[Math.min(15, days.length - 1)].d)) + "</span><span>Today</span></div>" +
      '<div class="ppl-legend small muted"><span><i class="sw acct"></i>Has an account</span><span><i class="sw guest"></i>No account</span></div>' : "";
    return '<div class="card stats ppl-traffic-stats">' +
        stat("Visitors", t.visitors, t.visitors7 + " this week") +
        stat("Have an account", t.withAccount, pct(t.withAccount, t.visitors) + " of visitors") +
        stat("No account", t.visitors - t.withAccount, pct(t.visitors - t.withAccount, t.visitors) + " of visitors") +
        stat("Visits", t.visits, since ? "since " + C.esc(since) : "") +
      "</div>" +
      '<div class="card ppl-card ppl-traffic"><h3>Visitors per day, last 30 days</h3>' + chart +
        '<p class="small muted" style="margin:10px 0 0">A visitor is one browser, so someone on a phone and a laptop counts twice. Accounts total: ' + accounts + ".</p></div>";
  }
  // Email sign-ups that never confirmed: send them the "confirm your email" message again (api/resend-confirmation.js).
  function resendBtn(p) {
    if (p.providers.indexOf("email") < 0) return "";
    const st = resent[p.email];
    if (st === "sent") return ' <span class="chip ok">Sent again</span>';
    return ' <button class="btn sm ppl-resend" type="button" data-adm="ppl-resend" data-email="' + C.esc(p.email) + '"' + (st === "sending" ? " disabled" : "") + ">" +
      (st === "sending" ? "Sending…" : "Resend confirmation") + "</button>" +
      (st === "sending" ? "" : ' <button class="btn ghost sm" type="button" data-adm="ppl-fix-email" data-email="' + C.esc(p.email) + '">Fix email</button>') +
      (st && st !== "sending" ? ' <span class="small bad-text">' + C.esc(st) + "</span>" : "");
  }
  // A typo'd address (gmail.con, gmial.com, ...): suggest the likely fix; the admin confirms or edits it.
  const TYPO = [[/@gmail\.con$/, "@gmail.com"], [/@gmial\.com$/, "@gmail.com"], [/@gmai\.com$/, "@gmail.com"], [/@gmail\.co$/, "@gmail.com"], [/@yahoo\.con$/, "@yahoo.com"], [/@hotmail\.con$/, "@hotmail.com"], [/@icloud\.con$/, "@icloud.com"], [/\.con$/, ".com"]];
  function fixEmail(email) {
    const hit = TYPO.find((t) => t[0].test(email));
    const next = window.prompt("Change this account's email, then send the confirmation to the new address:", hit ? email.replace(hit[0], hit[1]) : email);
    if (next == null) return;
    const to = next.trim().toLowerCase();
    if (!to || to === email) return;
    return resendConfirmation(email, to);
  }
  async function resendConfirmation(email, newEmail) {
    resent[email] = "sending"; paint();
    let res = null, body = null;
    try {
      const { data: sess } = await C.sb.auth.getSession();
      const token = sess && sess.session && sess.session.access_token;
      res = await fetch("/api/resend-confirmation", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(newEmail ? { email, newEmail } : { email }) });
      body = await res.json().catch(() => null);
    } catch (e) { res = null; }
    if (res && res.ok && newEmail && people && people.rows) {
      people.rows.forEach((p) => { if (p.email === email) p.email = body.email || newEmail; });
      delete resent[email];
      email = body.email || newEmail;
    }
    resent[email] = res && res.ok ? "sent" : (body && body.error) || "Couldn't send it. Try again in a minute.";
    if (tab === "people") paint();
  }
  async function loadPeople() {
    let res = null, body = null;
    try {
      const { data: sess } = await C.sb.auth.getSession();
      const token = sess && sess.session && sess.session.access_token;
      let tz = "UTC";
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { /* keep UTC */ }
      res = await fetch("/api/people?tz=" + encodeURIComponent(tz), { headers: { Authorization: "Bearer " + token } });
      body = await res.json().catch(() => null);
    } catch (e) { res = null; }
    people = res && res.ok && body && Array.isArray(body.people) ? { rows: body.people, traffic: body.traffic || null }
      : { error: (body && body.error) || "Couldn't load the list. Try again in a minute." };
    if (tab === "people") paint();
  }

  // ---------- Loading ----------
  async function loadHistory(t, id) {
    const key = t + ":" + id;
    if (pendingNew[key]) { history = { rows: [] }; return; }
    const { data, error } = await C.sb.from("content_history").select("id, data, changed_at").eq("table_name", tableOf(t)).eq("item_id", id).order("changed_at", { ascending: false }).limit(15);
    if (draftFor !== key) return;
    history = error ? { error: true } : { rows: data || [] };
    paintSide();
  }
  async function loadErrors() {
    const { data, error } = await C.sb.from("client_errors").select("created_at, page, message, user_agent").order("created_at", { ascending: false }).limit(50);
    errors = error ? { error: true } : { rows: data || [] };
    if (tab === "errors") paint();
  }
  async function loadIdeas() {
    const q = (cols) => C.sb.from("suggestions").select(cols).order("created_at", { ascending: false }).limit(200);
    let { data, error } = await q("id, created_at, kind, message, contact, page, about_type, about_id, about_name, missing");
    if (error) ({ data, error } = await q("id, created_at, kind, message, contact, page")); // before migration 0010
    ideas = error ? { error: true } : { rows: (data || []).slice().sort((a, b) => (a.created_at < b.created_at ? 1 : -1)) };
    if (tab === "comments") paint();
  }
  // Repaint without losing the cursor in the field being typed in.
  function paintSide() {
    const f = document.activeElement;
    const sel = f && f.dataset && (f.dataset.admInput ? '[data-adm-input="' + f.dataset.admInput + '"]' : f.dataset.admField ? '[data-adm-field="' + f.dataset.admField + '"]' : f.dataset.admDl != null ? '[data-adm-dl="' + f.dataset.admDl + '"][data-k="' + f.dataset.k + '"]' : f.dataset.admJson ? "[data-adm-json]" : null);
    const pos = sel && "selectionStart" in f ? [f.selectionStart, f.selectionEnd] : null;
    const scroll = window.scrollY;
    paint();
    if (sel) {
      const g = C.$app.querySelector(sel);
      if (g) { g.focus(); try { if (pos) g.setSelectionRange(pos[0], pos[1]); } catch (e) { /* not a text field */ } }
    }
    window.scrollTo(0, scroll);
  }

  // ---------- Saving ----------
  const COLS = { programs: "id, data, verified_at, updated_at", colleges: "id, kind, data, verified_at, updated_at" };
  async function save() {
    const t = tab, id = openId, key = t + ":" + id;
    const problems = t === "programs" ? C.programProblems(draft, id) : C.collegeProblems(draft, id);
    if (problems.length && !draft.hidden) { note = { kind: "bad", text: "Not saved: fix the problems listed first." }; return paintSide(); }
    const prev = C.EDITS[t][id];
    const payload = { data: draft, verified_at: checked ? today() : prev ? prev.verified_at : null };
    if (t === "colleges") payload.kind = draftKind;
    // Only save over the version this page loaded, so two editors can't silently overwrite each other.
    const q = prev
      ? C.sb.from(tableOf(t)).update(payload).eq("id", id).eq("updated_at", prev.updated_at)
      : C.sb.from(tableOf(t)).insert(Object.assign({ id: id }, payload));
    note = { kind: "ok", text: "Saving…" }; paintSide();
    const { data, error } = await q.select(COLS[t]);
    if ((error && error.code === "23505") || (!error && (!data || !data.length))) {
      note = { kind: "bad", text: "Not saved: someone else saved this since you opened it. Reload the page to see their version, then make your change again." };
      return paintSide();
    }
    if (error) {
      note = { kind: "bad", text: "Not saved: " + (error.message || "the database refused the change") + (/permission|policy|42501/i.test(error.message + error.code) ? ". Is your account listed in the admins table?" : "") };
      return paintSide();
    }
    delete pendingNew[key];
    C.setEdit(t, id, data[0]);
    draft = C.clone(data[0].data);
    checked = false;
    note = { kind: "ok", text: "Saved. Students see this now." };
    history = null; paintSide(); loadHistory(t, id);
  }
  async function removeEdit(label) {
    const t = tab, id = openId, prev = C.EDITS[t][id];
    if (!prev) return;
    const { data, error } = await C.sb.from(tableOf(t)).delete().eq("id", id).eq("updated_at", prev.updated_at).select("id");
    if (error || !data || !data.length) { note = { kind: "bad", text: error ? "Couldn't " + label + ": " + error.message : "Not changed: someone else saved this since you opened it. Reload the page." }; return paintSide(); }
    C.setEdit(t, id, null);
    if (C.BUILTIN[t][id]) {
      draft = C.clone(current(t, id)); draftKind = t === "colleges" ? kindOf(id) : null;
      note = { kind: "ok", text: "Back to the built-in version. The edit you removed is under History." };
      history = null; paintSide(); loadHistory(t, id);
    } else {
      draftFor = null; location.hash = hashFor(t);
    }
  }

  function exportAll() {
    const programs = allIds("programs").map((id) => Object.assign({ verified_at: verified("programs", id) }, current("programs", id)));
    const colleges = allIds("colleges").map((id) => ({ kind: kindOf(id), verified_at: verified("colleges", id), data: current("colleges", id) }));
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), programs, colleges }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "my-israel-gap-year-site-data-" + today() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- Events (one set of listeners, active only on the admin page) ----------
  const onAdmin = () => C && location.hash.indexOf("#/admin") === 0 && C.$app.querySelector(".admin");
  function fieldValue(el) {
    const k = el.dataset.kind;
    if (k === "select") return JSON.parse(el.value);
    if (k === "lines") return el.value.split("\n").map((x) => x.trim()).filter(Boolean);
    if (k === "number") return el.value === "" ? null : Number(el.value);
    const v = el.value.trim();
    return v === "" ? null : v;
  }
  function syncJson() {
    const j = C.$app.querySelector("[data-adm-json]");
    if (j && document.activeElement !== j) j.value = JSON.stringify(draft, null, 2);
  }
  function updateField(el) {
    const f = (tab === "programs" ? PROGRAM_FIELDS : COLLEGE_FIELDS).find((x) => x[0] === el.dataset.admField);
    let v = fieldValue(el);
    if (v === null && f && f[3] && f[3].optional) v = undefined; // optional fields are left out when empty
    set(draft, el.dataset.admField, v);
    note = null; syncJson();
  }
  document.addEventListener("input", (e) => {
    if (!onAdmin()) return;
    const el = e.target;
    if (el.dataset.admInput === "search") { query = el.value; return paintSide(); }
    if (el.dataset.admField) return updateField(el);
    if (el.dataset.admDl != null) {
      const list = get(draft, "app.deadlines") || [];
      const d = list[+el.dataset.admDl];
      if (d) { const v = el.value.trim(); d[el.dataset.k] = v === "" ? null : v; }
      syncJson();
    }
  });
  document.addEventListener("change", (e) => {
    if (!onAdmin()) return;
    const el = e.target;
    if (el.dataset.admCheck) { checked = el.checked; return; }
    if (el.dataset.admKind) { draftKind = el.value; return; }
    if (el.dataset.admField) updateField(el);
    // Refresh the problems list after picks; not after typing, where a repaint on blur would swallow the next click.
    if ((el.dataset.admField || el.dataset.admDl != null) && (el.tagName === "SELECT" || el.type === "date")) return paintSide();
  });
  document.addEventListener("click", async (e) => {
    if (!onAdmin()) return;
    const b = e.target.closest("[data-adm]");
    if (!b) return;
    const act = b.dataset.adm;
    if (act === "export") return exportAll();
    if (act === "errors-reload") { errors = null; paint(); return loadErrors(); }
    if (act === "ppl-reload") { people = null; paint(); return loadPeople(); }
    if (act === "ppl-sort") { peopleSort = b.dataset.k; return paint(); }
    if (act === "ppl-resend") return resendConfirmation(b.dataset.email);
    if (act === "ppl-fix-email") return fixEmail(b.dataset.email);
    if (act === "ideas-reload") { ideas = null; paint(); return loadIdeas(); }
    if (act === "idea-del") {
      const id = b.dataset.id;
      const { error } = await C.sb.from("suggestions").delete().eq("id", id);
      if (!error && ideas && ideas.rows) ideas.rows = ideas.rows.filter((r) => String(r.id) !== String(id));
      return paint();
    }
    if (act === "save") return save();
    if (act === "dl-add") { const app = draft.app || (draft.app = {}); (app.deadlines = app.deadlines || []).push({ label: "", date: null, type: "regular", note: null }); return paintSide(); }
    if (act === "dl-remove") { draft.app.deadlines.splice(+b.dataset.i, 1); return paintSide(); }
    if (act === "json-apply") {
      let v;
      try { v = JSON.parse(C.$app.querySelector("[data-adm-json]").value); } catch (err) { note = { kind: "bad", text: "That isn't valid JSON: " + err.message }; return paintSide(); }
      draft = v; note = { kind: "ok", text: "Fields applied. Save to keep them." };
      return paintSide();
    }
    if (act === "toggle-hidden") {
      if (draft.hidden) delete draft.hidden; else draft.hidden = true;
      return save();
    }
    if (act === "revert") {
      if (!confirm("Remove all saved edits to this " + (tab === "programs" ? "program" : "college") + " and go back to the built-in data?")) return;
      return removeEdit("undo the edits");
    }
    if (act === "delete") {
      if (!confirm("Delete " + (draft.name || openId) + " from the site? It stays in History.")) return;
      return removeEdit("delete it");
    }
    if (act === "discard") { delete pendingNew[tab + ":" + openId]; draftFor = null; location.hash = hashFor(tab); return; }
    if (act === "hist-load") {
      const h = history && history.rows && history.rows[+b.dataset.i];
      if (!h || !h.data) return;
      draft = C.clone(h.data);
      note = { kind: "warn", text: "Loaded the version from " + new Date(h.changed_at).toLocaleString() + ". Save to make it live again." };
      return paintSide();
    }
    if (act === "duplicate" || act === "new") {
      const isProgram = tab === "programs";
      const name = (prompt(isProgram ? "Name of the new program:" : "Full name of the college, as the college writes it:") || "").trim();
      if (!name) return;
      const id = isProgram ? slug(name) : name;
      if (!id || current(tab, id) || pendingNew[tab + ":" + id]) { alert("There's already " + (isProgram ? "a program" : "a college") + " with that name."); return; }
      let data;
      if (isProgram) {
        data = C.clone(draft);
        data.id = id; data.name = name; data.short = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 4).toUpperCase();
        // Keep the structure, drop facts that belong only to the original program.
        data.photo = null; data.website = null; data.sources = []; data.highlights = [];
        data.details = null; data.time = null; delete data.audience;
        data.blurb = ""; data.costText = ""; data.costUSD = null; data.length = ""; data.base = ""; data.endDate = null; data.operator = "";
        if (data.app) data.app.deadlines = [];
        data.hidden = true; // starts hidden until it's filled in
        note = { kind: "warn", text: "Copied from " + draft.name + ". Fill in this program's own facts (leave unknowns empty), and check the match ratings under All fields, which are still the original's. Then choose Show on site." };
      } else {
        data = Object.assign({ name: name }, COLLEGE_BLANK);
      }
      pendingNew[tab + ":" + id] = data;
      draftFor = null;
      const keep = note;
      location.hash = hashFor(tab, id);
      setTimeout(() => { if (keep && draftFor === tab + ":" + id) { note = keep; paintSide(); } }, 0);
      return;
    }
  });

  window.GYF_ADMIN = { render: render };
})();
