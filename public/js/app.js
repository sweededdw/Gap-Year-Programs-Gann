/* My Israel Gap Year — app logic (no build step, no dependencies). */
(function () {
  "use strict";

  const D = window.GYF_DATA;
  const L = D.labels;
  const byId = {};
  D.programs.forEach((p) => (byId[p.id] = p));
  const $app = document.getElementById("app");

  // ---------- Error log ----------
  // Errors students hit are sent to the `client_errors` table (5 per page load at most),
  // so problems show up on the admin page before anyone has to report them.
  const errQueue = [];
  let errCount = 0;
  function logError(message) {
    message = String(message || "").slice(0, 2000);
    if (!message || /^Script error\.?$/.test(message) || errCount >= 5) return;
    errCount++;
    errQueue.push({ page: (location.pathname + location.hash).slice(0, 300), message: message, user_agent: navigator.userAgent.slice(0, 300) });
    flushErrors();
  }
  function flushErrors() {
    try { if (!sb || !userId) return; } catch (e) { return; } // an error before setup finished: keep it queued
    while (errQueue.length) {
      const row = Object.assign({ user_id: userId }, errQueue.shift());
      Promise.resolve(sb.from("client_errors").insert(row)).catch(() => {});
    }
  }
  window.addEventListener("error", (e) => {
    if (!e.message && !e.error) return; // a failed image or script load, not a code error
    logError((e.message || String(e.error)) + (e.filename ? " @ " + e.filename.split("/").pop() + ":" + e.lineno + ":" + e.colno : "") + (e.error && e.error.stack ? "\n" + e.error.stack : ""));
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    logError("Unhandled promise: " + ((r && (r.stack || r.message)) || String(r)));
  });

  // ---------- Content edits ----------
  // The built-in data (data.js, details.js, time.js, colleges.js) is the base. Edits saved on the admin
  // page live in the `programs` and `colleges` tables and replace the built-in entry with the same id
  // (or add a new one). `data.hidden` takes an entry off the site without deleting it.
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const RAW_DETAILS = (window.GYF_DETAILS && window.GYF_DETAILS.programs) || {};
  const RAW_TIME = window.GYF_TIME || {};
  const RAW_COLLEGES = window.GYF_COLLEGES || { colleges: [], notFound: [] };
  const BUILTIN = { programs: {}, colleges: {} };
  D.programs.forEach((p) => {
    BUILTIN.programs[p.id] = Object.assign(clone(p), { details: RAW_DETAILS[p.id] ? clone(RAW_DETAILS[p.id]) : null, time: RAW_TIME[p.id] ? clone(RAW_TIME[p.id]) : null });
  });
  (RAW_COLLEGES.colleges || []).forEach((c) => { BUILTIN.colleges[c.name] = { kind: "policy", data: clone(c) }; });
  (RAW_COLLEGES.notFound || []).forEach((n) => { const c = typeof n === "string" ? { name: n } : n; BUILTIN.colleges[c.name] = { kind: "not_found", data: clone(c) }; });
  const EDITS = { programs: {}, colleges: {} }; // id -> { data, verified_at, updated_at } from the database

  // Programs kept in the data (and on the admin page) but not shown on the site: the lists live in
  // data.js (GYF_DATA.offSite) so the AI-agent feed (api/programs.js) hides the same ones.
  const OFF_SITE_TYPES = (D.offSite && D.offSite.types) || [];
  const OFF_SITE_IDS = (D.offSite && D.offSite.ids) || [];
  const offSite = (p) => OFF_SITE_TYPES.indexOf(p.type) >= 0 || OFF_SITE_IDS.indexOf(p.id) >= 0;
  for (let i = D.programs.length - 1; i >= 0; i--) if (offSite(D.programs[i])) { delete byId[D.programs[i].id]; D.programs.splice(i, 1); }

  // What a valid program looks like is learned from the built-in data: every field all built-in
  // programs have must be present, with one of the types they use. A bad edit is skipped, not shown broken.
  const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
  function shapeOf(list) {
    const shape = {};
    if (!list.length) return shape;
    Object.keys(list[0]).forEach((k) => {
      if (list.every((x) => k in x)) shape[k] = list.reduce((set, x) => ((set[typeOf(x[k])] = 1), set), {});
    });
    return shape;
  }
  const PROGRAM_SHAPE = shapeOf(D.programs);
  const APP_SHAPE = shapeOf(D.programs.map((p) => p.app));
  function checkShape(obj, shape, prefix) {
    const problems = [];
    Object.keys(shape).forEach((k) => {
      if (!(k in obj)) problems.push("Missing field: " + prefix + k);
      else if (!shape[k][typeOf(obj[k])]) problems.push(prefix + k + " should be " + Object.keys(shape[k]).join(" or ") + ", not " + typeOf(obj[k]));
    });
    return problems;
  }
  function programProblems(d, id) {
    if (!d || typeOf(d) !== "object") return ["The data must be an object { ... }."];
    const out = checkShape(d, PROGRAM_SHAPE, "");
    if (d.id !== id) out.push('"id" must be "' + id + '".');
    ["name", "short", "blurb", "website"].forEach((k) => { if (typeof d[k] === "string" && !d[k].trim()) out.push(k + " can't be empty"); });
    if (typeof d.website === "string" && d.website.trim() && !/^https:\/\//.test(d.website)) out.push("website must start with https://");
    if (d.app && typeOf(d.app) === "object") out.push.apply(out, checkShape(d.app, APP_SHAPE, "app."));
    if (d.details != null && typeOf(d.details) !== "object") out.push("details should be an object or null");
    if (d.time != null && typeOf(d.time) !== "object") out.push("time should be an object or null");
    return out;
  }
  function collegeProblems(d, id) {
    if (!d || typeOf(d) !== "object") return ["The data must be an object { ... }."];
    const out = [];
    if (d.name !== id) out.push('"name" must be "' + id + '".');
    if (d.deferral != null && ["yes", "case", "no"].indexOf(d.deferral) < 0) out.push('deferral must be "yes", "case", "no" or null');
    if (d.creditLevel != null && ["yes", "none", "limited", "unclear"].indexOf(d.creditLevel) < 0) out.push('creditLevel must be "yes", "none", "limited", "unclear" or null');
    if (d.deadlineDate != null && !/^\d{4}-\d{2}-\d{2}$/.test(d.deadlineDate)) out.push("deadlineDate must look like 2027-05-01");
    return out;
  }
  // Put one program (an edit, or the built-in copy when edit is null) into the live data.
  function applyProgram(id, edit) {
    const src = edit ? edit.data : BUILTIN.programs[id];
    const i = D.programs.findIndex((x) => x.id === id);
    delete byId[id]; delete RAW_DETAILS[id]; delete RAW_TIME[id];
    if (!src || src.hidden || offSite(Object.assign({ id: id }, src))) { if (i >= 0) D.programs.splice(i, 1); return; }
    const p = clone(src);
    // An edit saved before a rating existed (e.g. Jewish learning, Dec 2026) takes that rating from the built-in copy.
    const bp = edit && BUILTIN.programs[id] && BUILTIN.programs[id].profile;
    if (bp && p.profile) Object.keys(bp).forEach((k) => { if (!(k in p.profile)) p.profile[k] = clone(bp[k]); });
    const details = p.details, time = p.time;
    delete p.details; delete p.time; delete p.hidden;
    if (i >= 0) D.programs[i] = p;
    else {
      const order = Object.keys(BUILTIN.programs);
      const at = order.indexOf(id);
      const before = at < 0 ? -1 : D.programs.findIndex((x) => order.indexOf(x.id) > at);
      if (before < 0) D.programs.push(p); else D.programs.splice(before, 0, p);
    }
    byId[id] = p;
    if (details) RAW_DETAILS[id] = details;
    if (time) RAW_TIME[id] = time;
  }
  function applyCollege(id, edit) {
    const b = BUILTIN.colleges[id];
    const src = edit ? { kind: edit.kind, data: edit.data } : b;
    ["colleges", "notFound"].forEach((k) => {
      const list = RAW_COLLEGES[k] || (RAW_COLLEGES[k] = []);
      const i = list.findIndex((c) => (typeof c === "string" ? c : c.name) === id);
      if (i >= 0) list.splice(i, 1);
    });
    if (!src || src.data.hidden) return;
    const c = clone(src.data); delete c.hidden;
    const list = src.kind === "not_found" ? RAW_COLLEGES.notFound : RAW_COLLEGES.colleges;
    list.push(c);
    if (src.kind !== "not_found") list.sort((x, y) => x.name.localeCompare(y.name));
  }
  function setEdit(table, id, row) {
    if (row) EDITS[table][id] = row; else delete EDITS[table][id];
    if (table === "programs") applyProgram(id, row); else applyCollege(id, row);
  }
  async function loadEdits() {
    const [pr, co, qz] = await Promise.all([
      sb.from("programs").select("id, data, verified_at, updated_at"),
      sb.from("colleges").select("id, kind, data, verified_at, updated_at"),
      sb.from("site_settings").select("id, data, updated_at").eq("id", "quiz"),
    ]);
    // The quiz layout admins published (0012_site_settings.sql); until then, or if it's missing, the default.
    const qrow = !qz.error && qz.data && qz.data[0];
    if (qrow && qrow.data) setPublishedLayout(qrow.data, qrow.updated_at);
    // Tables missing (migration 0002 not run yet) or unreachable: keep the built-in data.
    (pr.error ? [] : pr.data || []).forEach((r) => {
      const bad = programProblems(r.data, r.id).length && !(r.data && r.data.hidden); // hidden drafts may be unfinished
      if (bad) return logError("Skipped invalid program edit: " + r.id);
      setEdit("programs", r.id, r);
    });
    (co.error ? [] : co.data || []).forEach((r) => {
      if (collegeProblems(r.data, r.id).length) return logError("Skipped invalid college edit: " + r.id);
      setEdit("colleges", r.id, r);
    });
  }
  // "Last checked" date for a program: when someone verified the edit, otherwise the research date.
  const checkedOn = (id) => (EDITS.programs[id] && EDITS.programs[id].verified_at) || D.asOf;

  // ---------- Persistence ----------
  // On the website: accounts are Supabase Auth; progress is saved to the
  // `gap_year_trackers` table (one row per user, protected by row-level security).
  // Opened as a plain file (file://): no accounts, progress stays in this browser.
  const HAS_BACKEND = /^https?:$/.test(location.protocol) && typeof window.GYF_SB === "function";
  const TABLE = "gap_year_trackers";
  const STORE_KEY = "gyf:v1";
  const blankState = () => ({ saved: {}, colleges: [], p: {}, filters: {} });
  let state = blankState();
  let sb = null;
  let userId = null;
  let remoteOk = false;
  let saveTimer = null;
  let lastSeen = null;     // updated_at of the account copy this device last read or wrote
  let conflict = false;    // true while another device's newer save is waiting for a decision

  const localKey = () => STORE_KEY + (userId ? ":" + userId : "");
  // Demo account: each login starts fresh at the quiz, and nothing it does is kept. Its progress lives only in
  // this tab (sessionStorage), so a refresh mid-demo keeps your place, and closing the tab or logging out drops it.
  // To make another account a demo, add its email here.
  const DEMO_EMAILS = ["israelgapyearfinder@gmail.com"];
  const DEMO_STARTED = "gyf:demo-started";
  let demo = false;
  const box = () => (demo ? sessionStorage : localStorage);
  // Guests browse without an account; their list stays in this browser (under the plain key) until they sign up.
  const GUEST_KEY = "gyf:guest";
  // Guest mode is switched off unless /api/config says guestMode (GUEST_MODE=on in Vercel); the code stays for later.
  const guestModeOn = () => !!(window.GYF_CONFIG && window.GYF_CONFIG.guestMode);
  const isGuest = () => {
    if (!guestModeOn()) return false;
    if (/[?&]guest=1\b/.test(location.search)) { try { localStorage.setItem(GUEST_KEY, "1"); } catch (e) { /* this visit only */ } return true; }
    try { return localStorage.getItem(GUEST_KEY) === "1"; } catch (e) { return false; }
  };
  const endGuest = () => { try { localStorage.removeItem(GUEST_KEY); } catch (e) { /* ignore */ } };
  function guestCopy() {
    try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); return s && typeof s === "object" ? Object.assign(blankState(), s) : null; } catch (e) { return null; }
  }
  function loadLocal() {
    try {
      const raw = box().getItem(localKey());
      if (raw) {
        const s = JSON.parse(raw);
        if (s && typeof s === "object") return Object.assign(blankState(), s);
      }
    } catch (e) { /* storage blocked: run without persistence */ }
    return blankState();
  }
  function saveLocal() {
    try { box().setItem(localKey(), JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function banner(text) {
    const b = document.getElementById("banner");
    b.textContent = text;
    b.hidden = !text;
  }
  // Undo instead of "Are you sure?": the change happens right away and a small bar offers to take it back.
  // The bar leaves when its countdown ends (it pauses while the pointer or keyboard focus is on it), or on Dismiss.
  let undoBar = null;
  function undoToast(text, undo) {
    if (undoBar) undoBar.remove();
    const t = (undoBar = document.createElement("div"));
    t.className = "undo-toast";
    t.setAttribute("role", "status");
    t.innerHTML = '<span class="ut-text"></span><button type="button" class="ut-undo"><span class="ut-sec" aria-hidden="true"><b>10</b></span>Undo</button>' +
      '<button type="button" class="ut-x" aria-label="Dismiss">' + I("x") + '</button><span class="ut-timer" aria-hidden="true"></span>';
    t.querySelector(".ut-text").textContent = text;
    const close = () => { if (undoBar === t) undoBar = null; t.remove(); };
    t.querySelector(".ut-undo").addEventListener("click", () => { close(); undo(); });
    t.querySelector(".ut-x").addEventListener("click", close);
    t.querySelector(".ut-timer").addEventListener("animationend", close);
    document.body.appendChild(t);
    // The seconds left, rolling down beside Undo (Watermelon UI's Timed Undo Action). Read from the timer
    // bar's own animation, so it pauses with it while you point at the toast.
    const bar = t.querySelector(".ut-timer"), sec = t.querySelector(".ut-sec");
    const anim = bar.getAnimations ? bar.getAnimations()[0] : null;
    if (!anim) { sec.remove(); return; }
    const total = (anim.effect && anim.effect.getTiming().duration) || 10000;
    let shown = Math.ceil(total / 1000);
    sec.firstChild.textContent = shown;
    const tick = setInterval(() => {
      if (!t.isConnected) return clearInterval(tick);
      const left = Math.max(1, Math.ceil((total - (anim.currentTime || 0)) / 1000));
      if (left === shown) return;
      shown = left;
      const old = sec.firstChild, n = document.createElement("b");
      n.textContent = left;
      old.classList.add("out");
      old.addEventListener("animationend", () => old.remove(), { once: true });
      sec.appendChild(n);
    }, 100);
  }
  // Share a page: the system share sheet on phones, otherwise copy the link and say so on the button.
  function shareLink(btn) {
    const url = (btn.dataset.query ? location.origin + location.pathname + btn.dataset.query : location.href.split("#")[0]) + btn.dataset.hash;
    const live = btn.querySelector(".cp-live");
    const done = () => {
      btn.classList.add("copied");
      if (live) live.textContent = "Link copied";
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.classList.remove("copied"); if (live) live.textContent = ""; }, 1800);
    };
    const touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) { navigator.share({ title: btn.dataset.title || document.title, url }).catch(() => {}); return; }
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = url; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      ta.remove(); btn.focus();
      if (ok) done(); else window.prompt("Copy this link:", url);
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
  }
  // query (optional) goes before the hash, e.g. "?invite=bbyo" for a group invite link.
  function shareBtn(hash, title, label, cls, query) {
    return '<button class="btn copy-btn' + (cls ? " " + cls : "") + '" type="button" data-act="share" data-hash="' + esc(hash) + '" data-title="' + esc(title) + '"' + (query ? ' data-query="' + esc(query) + '"' : "") + ">" +
      '<span class="cp-a">' + I("link") + " " + label + '</span><span class="cp-b" aria-hidden="true">' + I("check") + " Link copied</span>" +
      '<span class="cp-live" role="status"></span></button>';
  }
  // Save to the account copy only if nobody else changed it since we last read it
  // (another device or tab). Otherwise stop and let the student choose which version to keep.
  async function pushRemote(force) {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!sb || !remoteOk || (conflict && !force)) return;
    const now = new Date().toISOString();
    let res;
    if (!lastSeen) res = await sb.from(TABLE).insert({ user_id: userId, state: state, updated_at: now }).select("updated_at");
    else if (force) res = await sb.from(TABLE).update({ state: state, updated_at: now }).eq("user_id", userId).select("updated_at");
    else res = await sb.from(TABLE).update({ state: state, updated_at: now }).eq("user_id", userId).eq("updated_at", lastSeen).select("updated_at");
    const { data, error } = res;
    if (error && !(error.code === "23505")) {
      banner("Couldn't save your latest changes to your account. They're kept in this browser, and we'll retry on your next change.");
      return;
    }
    if (data && data.length === 1) { lastSeen = data[0].updated_at; conflict = false; banner(""); return; }
    // No row matched: the account copy changed elsewhere (or was created elsewhere first).
    const { data: row } = await sb.from(TABLE).select("state, updated_at").eq("user_id", userId).maybeSingle();
    if (!row) { lastSeen = null; return pushRemote(); }
    conflict = true;
    conflictBanner(row);
  }
  function conflictBanner(row) {
    const b = document.getElementById("banner");
    b.textContent = "Your account was updated on another device or tab. ";
    const mk = (label, fn, primary) => { const x = document.createElement("button"); x.type = "button"; x.className = "btn sm" + (primary ? " primary" : ""); x.textContent = label; x.addEventListener("click", fn); b.appendChild(x); };
    mk("Load the newer version", () => {
      state = Object.assign(blankState(), row.state || {}); lastSeen = row.updated_at; conflict = false; saveLocal(); banner(""); render();
    }, true);
    mk("Keep mine", () => { conflict = false; pushRemote(true); });
    b.hidden = false;
  }
  async function downloadData(email) {
    let community = null;
    if (sb) { try { await COMM.load(true); community = COMM.mine(); } catch (e) { community = null; } }
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), account: email || null, data: state, community: community }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "my-israel-gap-year-data.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function deleteData() {
    if (!confirm("Delete everything you've saved: your saved programs, application progress, quiz answers, colleges and your community profile? This can't be undone.")) return;
    const tour = state.tour;
    state = blankState();
    if (tour !== undefined) state.tour = tour; // don't replay the site tour
    if (sb) { try { await COMM.deleteAll(); } catch (e) { /* the tables may not exist yet */ } }
    try { Object.keys(localStorage).filter((k) => k.indexOf(STORE_KEY) === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
    if (sb && remoteOk) { conflict = false; await pushRemote(true); }
    saveLocal();
    location.hash = "#/start";
    render();
    banner("Your saved data was deleted.");
  }
  function save() {
    savePreview(); // a quiz preview's answers live in this tab only
    saveLocal(); // always keep a local copy as a safety net
    if (sb && COMM && !demo) COMM.syncSaved(); // the shared list follows the saved list (if the student shares it)
    if (sb && remoteOk) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(pushRemote, 500); // batch rapid typing into one request
    }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && saveTimer) pushRemote(); });
  function ps(id) {
    const s = (state.p[id] = state.p[id] || {});
    s.parts = s.parts || {};
    s.extraParts = s.extraParts || [];
    s.essays = s.essays || {};
    s.customEssays = s.customEssays || [];
    s.recs = s.recs || [];
    s.docs = s.docs || {};
    s.aid = s.aid || {};
    return s;
  }

  // ---------- Helpers ----------
  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TODAY = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
  function parseDate(s) {
    if (!s) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function iso(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function fmtDate(s, opts) {
    const d = typeof s === "string" ? parseDate(s) : s;
    return d ? d.toLocaleDateString("en-US", opts || { month: "short", day: "numeric", year: "numeric" }) : "";
  }
  function daysUntil(s) {
    const d = parseDate(s);
    return d ? Math.round((d - TODAY) / 86400000) : null;
  }
  function countdown(s) {
    const n = daysUntil(s);
    if (n === null) return "";
    if (n < 0) return '<span class="cd past">passed</span>';
    if (n === 0) return '<span class="cd urgent">today</span>';
    const cls = n <= 14 ? "urgent" : n <= 45 ? "soon" : "";
    return '<span class="cd ' + cls + '">in ' + n + " day" + (n === 1 ? "" : "s") + "</span>";
  }
  const money = (n) => "$" + Number(n).toLocaleString("en-US");
  const shortCost = (p) => p.costText.split(" · ")[0];
  const bindAttr = (path, scope) => ' data-scope="' + (scope || "p") + '" data-bind="' + esc(JSON.stringify(path)) + '"';

  function setPath(root, path, value) {
    let o = root;
    for (let i = 0; i < path.length - 1; i++) {
      const k = path[i];
      if (o[k] == null) o[k] = typeof path[i + 1] === "number" ? [] : {};
      o = o[k];
    }
    o[path[path.length - 1]] = value;
  }

  const PART_STATUS = [["", "Not started"], ["progress", "In progress"], ["submitted", "Submitted"]];
  const REC_STATUS = [["", "Not asked"], ["asked", "Asked"], ["submitted", "Submitted"]];
  const AID_STATUS = [["", "Not started"], ["progress", "In progress"], ["submitted", "Submitted"], ["awarded", "Awarded"]];
  const DEFER_STATUS = [["", "Not requested"], ["requested", "Requested"], ["approved", "Approved"], ["denied", "Denied"]];
  const RESULT_STATUS = [["", "Not applied yet"], ["applied", "Applied, waiting"], ["accepted", "Accepted"], ["waiting", "Waitlisted"], ["rejected", "Not accepted"], ["withdrew", "Withdrew"]];

  function statusSelect(path, value, opts, scope, label) {
    const v = value || "";
    return (
      '<select class="status s-' + (v || "none") + '" aria-label="' + esc(label || "Status") + '"' + bindAttr(path, scope) + ">" +
      opts.map((o) => '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>").join("") +
      "</select>"
    );
  }

  // ---------- Derived data ----------
  function nextDeadline(p) {
    const future = p.app.deadlines.filter((d) => d.date && daysUntil(d.date) >= 0).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (future.length) return { kind: "date", d: future[0] };
    if (p.app.rolling) return { kind: "rolling" };
    return { kind: "unknown", d: p.app.deadlines[0] || null };
  }
  function deadlineSummary(p) {
    const nd = nextDeadline(p);
    if (nd.kind === "date") return fmtDate(nd.d.date, { month: "short", day: "numeric" }) + " " + countdown(nd.d.date);
    if (nd.kind === "rolling") return '<span class="pill rolling">Rolling</span>';
    return '<span class="muted">Not posted</span>';
  }
  function allParts(p) {
    return p.app.portal.parts.concat(ps(p.id).extraParts);
  }
  function allEssays(p) {
    const s = ps(p.id);
    const out = p.app.essays.items.map((e, i) => ({ status: s.essays[i] }));
    s.customEssays.forEach((e) => out.push({ status: e.status }));
    return out;
  }
  function progress(p) {
    const s = ps(p.id);
    let done = 0, total = 0;
    const tally = (v, half) => { total++; if (v === "submitted" || v === true) done++; else if (v && half.indexOf(v) >= 0) done += 0.5; };
    allParts(p).forEach((n) => tally(s.parts[n], ["progress"]));
    allEssays(p).forEach((e) => tally(e.status, ["progress"]));
    s.recs.forEach((r) => tally(r.status, ["asked"]));
    p.app.documents.forEach((d) => tally(!!s.docs[d.name], []));
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  // ---------- Router ----------
  let current = { view: "quiz", id: null };
  let lastListView = "swipe"; // where "← Back" on a program page returns to
  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/");
    if (parts[0] === "program" && byId[parts[1]]) current = { view: "detail", id: parts[1] };
    else if (parts[0] === "my-list") current = { view: "list", id: null };
    else if (parts[0] === "browse") current = { view: "finder", id: null };
    else if (parts[0] === "colleges") current = { view: "colleges", id: null };
    else if (parts[0] === "admin") current = { view: "admin", id: parts.slice(1).join("/") || null };
    else if (parts[0] === "community") current = { view: "community", id: parts.slice(1).join("/") || null };
    else if (parts[0] === "contact") current = { view: "contact", id: null };
    else if (parts[0] === "compare") {
      if (parts[1]) { state.compare = parts[1].split(",").filter((id, i, a) => byId[id] && a.indexOf(id) === i).slice(0, CMP_MAX); save(); }
      current = { view: "compare", id: null };
    }
    else if (parts[0] === "results") current = { view: quiz().done ? "results" : "quiz", id: null };
    else if (parts[0] === "start") current = { view: "quiz", id: null };
    else if (parts[0] === "swipe") current = { view: quiz().done ? "swipe" : "quiz", id: null };
    else current = { view: "home", id: null };
    if (current.view !== "detail") lastListView = current.view;
    render();
  }
  const NAV_FOR = { home: "home", quiz: "discover", swipe: "discover", results: "discover", finder: "finder", list: "discover", colleges: "colleges", compare: "compare", community: "community", contact: "home" };
  // Once the quiz is done, Discover moves to the end of the menu (the other pages come first).
  function orderNav() {
    const nav = document.querySelector(".topnav"), disc = nav && nav.querySelector('[data-nav="discover"]');
    if (!disc) return;
    // Home always stays first; Discover sits right after Home until the quiz is done, then at the end.
    if (quiz().done) { if (disc.nextElementSibling) nav.appendChild(disc); return; }
    const home = nav.querySelector('[data-nav="home"]');
    if (!home) return;
    // Home's sub-pages (Overview, Contact) sit right after it; Discover goes after those.
    const anchor = home.nextElementSibling && home.nextElementSibling.classList.contains("nav-sub") ? home.nextElementSibling : home;
    if (disc.previousElementSibling !== anchor) anchor.after(disc);
  }
  function render() {
    orderNav();
    // Sound plays only on Home: leaving it pauses the promo video. (Taking a video out of the page is meant
    // to pause it, but iPhone Safari kept the music going on other pages, so pause it ourselves.)
    if (current.view !== "home" && homeVideo && !homeVideo.paused) homeVideo.pause();
    if (current.view === "home") { renderHome(); $app.insertAdjacentHTML("afterbegin", homeTabs("overview")); return navState(); }
    if (current.view === "contact") { $app.innerHTML = ""; window.GYF_CONTACT.render($app, { sb: () => sb }); $app.insertAdjacentHTML("afterbegin", homeTabs("contact")); return navState(); }
    if (current.view !== "compare") cmpSig = null; // coming back to Compare plays its entrance again
    if (current.view === "detail") renderDetail(byId[current.id]);
    else if (current.view === "list") renderList();
    else if (current.view === "quiz") renderQuiz();
    else if (current.view === "swipe") renderSwipe();
    else if (current.view === "colleges") renderColleges();
    else if (current.view === "compare") renderCompare();
    else if (current.view === "results") renderResults();
    else if (current.view === "admin") renderAdmin();
    else if (current.view === "community") COMM.renderPage($app, current.id);
    else renderFinder();
    if (NAV_FOR[current.view] === "discover") $app.insertAdjacentHTML("afterbegin", discoverTabs());
    navState();
  }
  // Home's sub-tabs: the homepage and Contact (contact.js). The 3D map is parked in parked/map/.
  function homeTabs(sub) {
    return '<nav class="subtabs" aria-label="Home">' + [["overview", "#/", "Overview"], ["contact", "#/contact", "Contact"]].map((t) =>
      '<a href="' + t[1] + '" data-sub="' + t[0] + '"' + (t[0] === sub ? ' class="on" aria-current="page"' : "") + ">" + t[2] + "</a>").join("") + "</nav>";
  }
  // Discover's sub-tabs. Saved lives here (it used to be its own top-level tab).
  function savedCount() { return Object.keys(state.saved).filter((k) => state.saved[k] && byId[k]).length; }
  function discoverTabs() {
    const n = savedCount();
    const tabs = quiz().done
      ? [["swipe", "#/swipe", "Swipe"], ["results", "#/results", "Top 3"], ["list", "#/my-list", "Saved"]]
      : [["quiz", "#/start", "Quiz"], ["list", "#/my-list", "Saved"]];
    return '<nav class="subtabs" aria-label="Discover">' + tabs.map((t) =>
      '<a href="' + t[1] + '" data-sub="' + t[0] + '"' + (current.view === t[0] ? ' class="on" aria-current="page"' : "") + ">" + t[2] +
      (t[0] === "list" ? ' <span class="sub-count">' + n + "</span>" : "") + "</a>").join("") + "</nav>";
  }
  const TITLES = { quiz: "Find your year", swipe: "Discover", results: "Your top 3", finder: "All programs", list: "Saved", colleges: "Colleges", compare: "Compare", community: "Community", contact: "Contact", admin: "Edit site data" };
  function navState() {
    const pageName = current.view === "detail" && byId[current.id] ? byId[current.id].name : TITLES[current.view];
    document.title = (pageName ? pageName + " · " : "") + "My Israel Gap Year";
    document.querySelectorAll("[data-nav]").forEach((a) => {
      a.classList.toggle("active", a.dataset.nav === NAV_FOR[current.view]);
    });
    document.getElementById("saved-count").textContent = savedCount();
    if (TOUR) TOUR.sync();
  }

  // ---------- Home: the promo video, with its credits underneath (no shortcuts; the menu does the navigating) ----------
  // The promo video is made once and moved back in on every visit to Home, so its poster and loaded frames
  // don't flash and reload each time. Leaving Home pauses it (see render); it picks up from the same spot.
  let homeVideo = null;
  function renderHome() {
    const touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    $app.innerHTML =
      // Invite friends: shares the site (the share sheet on phones, otherwise copies the link).
      '<section class="home-invite" aria-labelledby="home-invite-h"><div class="hi-text"><h2 id="home-invite-h">Invite your friends!</h2>' +
      "<p>A gap year is better together. Send them the site and plan yours side by side.</p></div>" +
      shareBtn("#/", "My Israel Gap Year", touch ? "Share invite link" : "Copy invite link", "primary big hi-btn") + "</section>" +
      '<section class="home-video">' +
      '<video class="promo-video" controls playsinline preload="metadata" poster="media/promo-poster.jpg" width="1920" height="1080" aria-label="My Israel Gap Year video">' +
      '<source src="media/israel-gap-year-finder-promo.mp4" type="video/mp4"></video>' +
      '</section>' +
      '<p class="home-mission"><strong>We\'re making a gap year in Israel accessible to more students, allowing them to build a deep connection with the land that will remain with them into their futures.</strong></p>' +
      '<p class="home-cta"><a class="btn primary big" href="' + (quiz().done ? "#/results" : "#/start") + '">' + (quiz().done ? "See your top 3" : "Find your year") + "</a>" +
      "</p>" +
      '<section class="video-credits" aria-label="Video credits"><h2>Video credits</h2>' +
      '<p><strong>Photos</strong> from Unsplash, used under the <a href="https://unsplash.com/license" target="_blank" rel="noopener">Unsplash License</a>: <a href="https://unsplash.com/photos/PiU7uW9ZX9c" target="_blank" rel="noopener">Thomas Vogel</a>, <a href="https://unsplash.com/photos/TgUs0JOtXZA" target="_blank" rel="noopener">Bruno Aguirre</a>, <a href="https://unsplash.com/photos/d_so1tRFKJk" target="_blank" rel="noopener">Sander Crombach</a>, <a href="https://unsplash.com/photos/mNkxc_7yX-o" target="_blank" rel="noopener">Maayan Nemanov</a>, <a href="https://unsplash.com/photos/qgyyK3QVy9g" target="_blank" rel="noopener">menachem weinreb</a>, <a href="https://unsplash.com/photos/iuynaSIE7Tg" target="_blank" rel="noopener">Jonny Gios</a>, <a href="https://unsplash.com/photos/VkZuNpXxdIg" target="_blank" rel="noopener">Robert Bye</a>, <a href="https://unsplash.com/photos/eTa53Uf0StE" target="_blank" rel="noopener">Sammy Leigh Scholl</a>, <a href="https://unsplash.com/photos/j-g3z4-7V3w" target="_blank" rel="noopener">goni nachmani</a>, <a href="https://unsplash.com/photos/X_aF9qf2lIk" target="_blank" rel="noopener">Sylvain Brison</a>, Roi Solomon (<a href="https://unsplash.com/photos/4zfLHZ-g5p4" target="_blank" rel="noopener">1</a>, <a href="https://unsplash.com/photos/7fPQWx4Jkic" target="_blank" rel="noopener">2</a>), <a href="https://unsplash.com/photos/ZQ-e8l9ULVA" target="_blank" rel="noopener">Vera Gorbunova</a>, <a href="https://unsplash.com/photos/6iQYuGo42Uo" target="_blank" rel="noopener">Viktor SOLOMONIK</a>, <a href="https://unsplash.com/photos/IB3ssMDyDSY" target="_blank" rel="noopener">Arno Smit</a>, Micah Camper (<a href="https://unsplash.com/photos/HeOkiMENrw4" target="_blank" rel="noopener">1</a>, <a href="https://unsplash.com/photos/_Ou7g0w3wUU" target="_blank" rel="noopener">2</a>, <a href="https://unsplash.com/photos/jK6Z2dupM3U" target="_blank" rel="noopener">3</a>), PIERRE LEMON (<a href="https://unsplash.com/photos/h_bPuESqmDY" target="_blank" rel="noopener">1</a>, <a href="https://unsplash.com/photos/JvSUjAMKA6s" target="_blank" rel="noopener">2</a>), <a href="https://unsplash.com/photos/aZ8kboPshm8" target="_blank" rel="noopener">Piotr Musioł</a>, <a href="https://unsplash.com/photos/7pkwUyKVNTM" target="_blank" rel="noopener">Noam Cohen</a>, <a href="https://unsplash.com/photos/U-0GzSly-i8" target="_blank" rel="noopener">Levi Meir Clancy</a>, <a href="https://unsplash.com/photos/3k3l2brxmwQ" target="_blank" rel="noopener">Joel Muniz</a>.</p>' +
      '<p><strong>Video footage:</strong> stock clips of Israel. <strong>Music:</strong> an original score made for this video.</p>' +
      '<p><strong>Program logos</strong> belong to their organizations (Young Judaea Year Course, Kivunim, Hevruta (Shalom Hartman Institute), Aardvark Israel, Tel Aviv University, FZY, Israel XP at Bar-Ilan University, World Bnei Akiva, the Hebrew University of Jerusalem and Tzofim) and appear only to show programs listed on this site. None of these programs has endorsed My Israel Gap Year.</p>' +
      '</section>';
    const fresh = $app.querySelector("video.promo-video");
    if (homeVideo && fresh) fresh.replaceWith(homeVideo); else homeVideo = fresh;
  }

  // ---------- Finder ----------
  const FILTER_GROUPS = [
    { key: "orientation", title: "Jewish community", options: L.orientation, match: (p, v) => p.orientation === v },
    { key: "focus", title: "Focus", options: L.focus, match: (p, v) => p.focus.indexOf(v) >= 0 },
    // Adventure is rated, not a listed field: programs rated 4–5 count (interestFit, in the quiz section).
    { key: "field", title: "What you can do", options: Object.keys(L.field).reduce((o, k) => ((o[k] = L.field[k][1]), o), { adventure: "Hiking & adventure" }), match: (p, v) => (v === "adventure" ? interestFit(p, v) === 1 : !!p.fields[v]) },
    { key: "city", title: "Where", options: L.city, match: (p, v) => p.cities.indexOf(v) >= 0 },
    { key: "israeliPeers", title: "Israeli peers", options: L.israeliPeers, match: (p, v) => p.israeliPeers === v },
    { key: "gender", title: "Setting", options: L.gender, match: (p, v) => p.gender === v },
  ];
  // Tuition slider (quiz + Browse): $10k–$40k in $1k steps; the top position means no limit.
  const BUDGET_MIN = 10000, BUDGET_TOP = 40000;
  const budgetLabel = (v) => (!v ? "No limit" : "Up to $" + Number(v).toLocaleString("en-US"));
  const budgetValue = (el) => (+el.value >= BUDGET_TOP ? null : +el.value);
  function budgetSlider(act, val, label) {
    return '<div class="budget-slider"><div class="bs-val">' + budgetLabel(val) + "</div>" +
      '<input type="range" class="range" min="' + BUDGET_MIN + '" max="' + BUDGET_TOP + '" step="1000" value="' + (val || BUDGET_TOP) + '" data-act="' + act + '" aria-label="' + esc(label) + '" aria-valuetext="' + budgetLabel(val) + '">' +
      '<div class="bs-ends small muted"><span>$10k</span><span>$25k</span><span>No limit</span></div></div>';
  }
  function filters() {
    const f = (state.filters = state.filters || {});
    FILTER_GROUPS.forEach((g) => (f[g.key] = f[g.key] || []));
    if (f.type && !D.programs.some((p) => p.type === f.type)) f.type = ""; // a saved type that is no longer shown
    return f;
  }
  function filtered() {
    const f = filters();
    const q = (f.q || "").trim().toLowerCase();
    let list = D.programs.filter((p) => {
      for (const g of FILTER_GROUPS) {
        const sel = f[g.key];
        if (sel.length && !sel.some((v) => g.match(p, v))) return false;
      }
      if (f.type && p.type !== f.type) return false;
      if (f.maxCost && p.costUSD != null && p.costUSD > f.maxCost) return false;
      if (f.semester && !p.semesterOption) return false;
      if (f.credit && !p.credit) return false;
      if (q && (p.name + " " + p.operator + " " + p.base + " " + p.blurb).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    const sort = f.sort || "featured";
    const dkey = (p) => { const nd = nextDeadline(p); return nd.kind === "date" ? nd.d.date : nd.kind === "rolling" ? "9998" : "9999"; };
    // Featured: a fresh random order every day (seeded by today's date, so it holds still all day and is the
    // same for everyone). Programs with a logo or photo still come before plain cards.
    const pic = (p) => (p.logo || p.photo ? 1 : 0);
    list.sort((a, b) =>
      sort === "cost" ? (a.costUSD == null ? 1e9 : a.costUSD) - (b.costUSD == null ? 1e9 : b.costUSD)
        : sort === "name" ? a.name.localeCompare(b.name)
        : sort === "featured" ? pic(b) - pic(a) || dailyRank(a.id) - dailyRank(b.id)
        : dkey(a) < dkey(b) ? -1 : dkey(a) > dkey(b) ? 1 : a.name.localeCompare(b.name)
    );
    return list;
  }

  // A number for each program that's random but fixed for the day: a hash of today's local date plus the id.
  function dailyRank(id) {
    const d = new Date(), s = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate() + ":" + id;
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return h >>> 0;
  }

  function upcomingDeadlines(limitDays) {
    const items = [];
    D.programs.forEach((p) => {
      p.app.deadlines.forEach((d) => {
        const n = daysUntil(d.date);
        if (n !== null && n >= 0 && n <= limitDays) items.push({ p, d, date: d.date });
      });
    });
    items.sort((a, b) => (a.date < b.date ? -1 : 1));
    // Collapse identical joint-application deadlines into one tile.
    const seen = {};
    return items.filter((it) => {
      const k = it.date + "|" + it.d.label;
      if (it.d.label.indexOf("Joint") === 0) { if (seen[k]) { seen[k].count++; return false; } seen[k] = it; it.count = 1; }
      return true;
    });
  }

  // ---------- Shared visuals: type badge + photo header ----------
  const TYPE_ORDER = ["gap", "mechina", "university", "movement", "service", "aliyah", "yeshiva", "seminary"];
  const TYPE_PLURAL = { gap: "Gap year programs", mechina: "Mechinot", university: "University", movement: "Youth movement", service: "Service", aliyah: "Aliyah & IDF", yeshiva: "Yeshivot", seminary: "Seminaries" };
  const shownTypes = () => TYPE_ORDER.filter((t) => D.programs.some((p) => p.type === t)); // types with programs on the site
  const TYPE_ICON = { "": "grid", gap: "compass", mechina: "tent", university: "cap", movement: "users", service: "heart", aliyah: "plane", yeshiva: "bookopen", seminary: "book" };
  // Small line icons (inline SVG, inherit text color). Used instead of emoji.
  // Icons: Google's Material Icons (Outlined and Rounded), path data copied from @mui/icons-material 7.3.11
  // (MIT). Each entry is [outline, filled]; I(name, true) draws the filled one where there is one.
  const SVG = {
    heart: ['<path d="M19.66 3.99c-2.64-1.8-5.9-.96-7.66 1.1-1.76-2.06-5.02-2.91-7.66-1.1-1.4.96-2.28 2.58-2.34 4.29-.14 3.88 3.3 6.99 8.55 11.76l.1.09c.76.69 1.93.69 2.69-.01l.11-.1c5.25-4.76 8.68-7.87 8.55-11.75-.06-1.7-.94-3.32-2.34-4.28M12.1 18.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05"/>', '<path d="M13.35 20.13c-.76.69-1.93.69-2.69-.01l-.11-.1C5.3 15.27 1.87 12.16 2 8.28c.06-1.7.93-3.33 2.34-4.29 2.64-1.8 5.9-.96 7.66 1.1 1.76-2.06 5.02-2.91 7.66-1.1 1.41.96 2.28 2.59 2.34 4.29.14 3.88-3.3 6.99-8.55 11.76z"/>'],
    play: ['<path d="M10 8.64 15.27 12 10 15.36zM8 5.14v13.72L19 12z"/>', '<path d="M8 6.82v10.36c0 .79.87 1.27 1.54.84l8.14-5.18c.62-.39.62-1.29 0-1.69L9.54 5.98C8.87 5.55 8 6.03 8 6.82"/>'],
    x: ['<path d="M18.3 5.71a.996.996 0 0 0-1.41 0L12 10.59 7.11 5.7a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41L10.59 12 5.7 16.89c-.39.39-.39 1.02 0 1.41s1.02.39 1.41 0L12 13.41l4.89 4.89c.39.39 1.02.39 1.41 0s.39-1.02 0-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4"/>', ''],
    undo: ['<path d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L3.71 8.71C3.08 8.08 2 8.52 2 9.41V15c0 .55.45 1 1 1h5.59c.89 0 1.34-1.08.71-1.71l-1.91-1.91c1.39-1.16 3.16-1.88 5.12-1.88 3.16 0 5.89 1.84 7.19 4.5.27.56.91.84 1.5.64.71-.23 1.07-1.04.75-1.72C20.23 10.42 16.65 8 12.5 8"/>', ''],
    info: ['<path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8"/>', ''],
    pin: ['<path d="M12 12c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2m6-1.8C18 6.57 15.35 4 12 4s-6 2.57-6 6.2c0 2.34 1.95 5.44 6 9.14 4.05-3.7 6-6.8 6-9.14M12 2c4.2 0 8 3.22 8 8.2 0 3.32-2.67 7.25-8 11.8-5.33-4.55-8-8.48-8-11.8C4 5.22 7.8 2 12 2"/>', '<path d="M12 2c-4.2 0-8 3.22-8 8.2 0 3.18 2.45 6.92 7.34 11.23.38.33.95.33 1.33 0C17.55 17.12 20 13.38 20 10.2 20 5.22 16.2 2 12 2m0 10c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2"/>'],
    cost: ['<path d="M19 14V6c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2m-2 0H3V6h14zm-7-7c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3m13 0v11c0 1.1-.9 2-2 2H4v-2h17V7z"/>', ''],
    cal: ['<path d="M20 3h-1V1h-2v2H7V1H5v2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 18H4V10h16zm0-13H4V5h16z"/>', ''],
    clock: ['<path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2M12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8m.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/>', ''],
    chevL: ['<path d="M14.71 6.71a.996.996 0 0 0-1.41 0L8.71 11.3a.996.996 0 0 0 0 1.41l4.59 4.59a.996.996 0 1 0 1.41-1.41L10.83 12l3.88-3.88c.39-.39.38-1.03 0-1.41"/>', ''],
    chevR: ['<path d="M9.29 6.71a.996.996 0 0 0 0 1.41L13.17 12l-3.88 3.88a.996.996 0 1 0 1.41 1.41l4.59-4.59a.996.996 0 0 0 0-1.41L10.7 6.7c-.38-.38-1.02-.38-1.41.01"/>', ''],
    chev: ['<path d="M15.88 9.29 12 13.17 8.12 9.29a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.59 4.59c.39.39 1.02.39 1.41 0l4.59-4.59c.39-.39.39-1.02 0-1.41-.39-.38-1.03-.39-1.42 0"/>', ''],
    alert: ['<path d="M12 5.99 19.53 19H4.47zM2.74 18c-.77 1.33.19 3 1.73 3h15.06c1.54 0 2.5-1.67 1.73-3L13.73 4.99c-.77-1.33-2.69-1.33-3.46 0zM11 11v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1m0 5h2v2h-2z"/>', ''],
    home: ['<path d="m12 5.69 5 4.5V18h-2v-6H9v6H7v-7.81zM12 3 2 12h3v8h6v-6h2v6h6v-8h3z"/>', ''],
    meals: ['<path d="M16 6v8h3v8h2V2c-2.76 0-5 2.24-5 4m-5 3H9V2H7v7H5V2H3v7c0 2.21 1.79 4 4 4v9h2v-9c2.21 0 4-1.79 4-4V2h-2z"/>', ''],
    candle: ['<path d="m16 6-.44.55c-.42.52-.98.75-1.54.75C13 7.3 12 6.52 12 5.3V2S4 6 4 13c0 4.42 3.58 8 8 8s8-3.58 8-8c0-2.96-1.61-5.62-4-7m-4 13c-1.1 0-2-.87-2-1.94 0-.51.2-.99.58-1.36L12 14.3l1.43 1.4c.37.37.57.85.57 1.36 0 1.07-.9 1.94-2 1.94m3.96-1.5c.04-.36.22-1.89-1.13-3.22L12 11.5l-2.83 2.78C7.81 15.62 8 17.16 8.04 17.5 6.79 16.4 6 14.79 6 13c0-3.16 2.13-5.65 4.03-7.25.23 1.99 1.93 3.55 3.99 3.55.78 0 1.54-.23 2.18-.66C17.34 9.78 18 11.35 18 13c0 1.79-.79 3.4-2.04 4.5"/>', ''],
    map: ['<path d="m20.5 3-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5M10 5.47l4 1.4v11.66l-4-1.4zm-5 .99 3-1.01v11.7l-3 1.16zm14 11.08-3 1.01V6.86l3-1.16z"/>', ''],
    users: ['<path d="M9 13.75c-2.34 0-7 1.17-7 3.5V19h14v-1.75c0-2.33-4.66-3.5-7-3.5M4.34 17c.84-.58 2.87-1.25 4.66-1.25s3.82.67 4.66 1.25zM9 12c1.93 0 3.5-1.57 3.5-3.5S10.93 5 9 5 5.5 6.57 5.5 8.5 7.07 12 9 12m0-5c.83 0 1.5.67 1.5 1.5S9.83 10 9 10s-1.5-.67-1.5-1.5S8.17 7 9 7m7.04 6.81c1.16.84 1.96 1.96 1.96 3.44V19h4v-1.75c0-2.02-3.5-3.17-5.96-3.44M15 12c1.93 0 3.5-1.57 3.5-3.5S16.93 5 15 5c-.54 0-1.04.13-1.5.35.63.89 1 1.98 1 3.15s-.37 2.26-1 3.15c.46.22.96.35 1.5.35"/>', ''],
    work: ['<path d="M14 6V4h-4v2zM4 9v9c0 .55.45 1 1 1h14c.55 0 1-.45 1-1V9c0-.55-.45-1-1-1H5c-.55 0-1 .45-1 1m16-3c1.11 0 2 .89 2 2v11c0 1.11-.89 2-2 2H4c-1.11 0-2-.89-2-2l.01-11c0-1.11.88-2 1.99-2h4V4c0-1.11.89-2 2-2h4c1.11 0 2 .89 2 2v2z"/>', ''],
    quote: ['<path d="M7.17 17c.51 0 .98-.29 1.2-.74l1.42-2.84c.14-.28.21-.58.21-.89V8c0-.55-.45-1-1-1H5c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h2l-1.03 2.06c-.45.89.2 1.94 1.2 1.94m10 0c.51 0 .98-.29 1.2-.74l1.42-2.84c.14-.28.21-.58.21-.89V8c0-.55-.45-1-1-1h-4c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h2l-1.03 2.06c-.45.89.2 1.94 1.2 1.94"/>', ''],
    mail: ['<path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2m-1 14H5c-.55 0-1-.45-1-1V8l6.94 4.34c.65.41 1.47.41 2.12 0L20 8v9c0 .55-.45 1-1 1m-7-7L4 6h16z"/>', ''],
    check: ['<path d="M9 16.17 5.53 12.7a.996.996 0 0 0-1.41 0c-.39.39-.39 1.02 0 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71c.39-.39.39-1.02 0-1.41a.996.996 0 0 0-1.41 0z"/>', ''],
    star: ['<path d="m19.65 9.04-4.84-.42-1.89-4.45c-.34-.81-1.5-.81-1.84 0L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18-1.1 4.72c-.2.86.73 1.54 1.49 1.08l4.15-2.5 4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.73 3.67-3.18c.67-.58.32-1.68-.56-1.75M12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28z"/>', '<path d="m12 17.27 4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.72 3.67-3.18c.67-.58.31-1.68-.57-1.75l-4.83-.41-1.89-4.46c-.34-.81-1.5-.81-1.84 0L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18-1.1 4.72c-.2.86.73 1.54 1.49 1.08z"/>'],
    funnel: ['<path d="M7 6h10l-5.01 6.3zm-2.75-.39C6.27 8.2 10 13 10 13v6c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-6s3.72-4.8 5.74-7.39c.51-.66.04-1.61-.79-1.61H5.04c-.83 0-1.3.95-.79 1.61"/>', ''],
    grid: ['<path d="M3 3v8h8V3zm6 6H5V5h4zm-6 4v8h8v-8zm6 6H5v-4h4zm4-16v8h8V3zm6 6h-4V5h4zm-6 4v8h8v-8zm6 6h-4v-4h4z"/>', ''],
    compass: ['<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8m-5.5-2.5 7.51-3.49L17.5 6.5 9.99 9.99zm5.5-6.6c.61 0 1.1.49 1.1 1.1s-.49 1.1-1.1 1.1-1.1-.49-1.1-1.1.49-1.1 1.1-1.1"/>', ''],
    tent: ['<path d="M23 11V9c-6-2-11-7-11-7S7 7 1 9v2c0 1.49.93 2.75 2.24 3.26C3.2 16.76 2.92 19.69 2 22h20c-.92-2.31-1.2-5.24-1.24-7.74C22.07 13.75 23 12.49 23 11M12 4.71c1.33 1.14 3.49 2.84 6.11 4.29H5.89C8.51 7.55 10.67 5.85 12 4.71M13 11h3c0 .83-.67 1.5-1.5 1.5S13 11.83 13 11m-3.5 1.5c-.83 0-1.5-.67-1.5-1.5h3c0 .83-.67 1.5-1.5 1.5M6 11c0 .83-.67 1.5-1.5 1.5S3 11.83 3 11zm-1.34 9c.39-1.86.54-3.82.57-5.58.68-.15 1.29-.49 1.76-.98.25.25.54.45.85.62-.1 1.87-.26 4-.52 5.93H4.66zm4.69 0c.24-1.83.39-3.78.48-5.53.84-.08 1.61-.45 2.17-1.02.56.57 1.32.94 2.17 1.02.1 1.75.24 3.7.48 5.53zm7.32 0c-.27-1.94-.43-4.07-.52-5.93.31-.17.61-.37.85-.62.47.48 1.08.83 1.76.98.03 1.76.18 3.72.57 5.58h-2.66zm2.83-7.5c-.83 0-1.5-.67-1.5-1.5h3c0 .83-.67 1.5-1.5 1.5"/>', ''],
    cap: ['<path d="M12 3 1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9zm6.82 6L12 12.72 5.18 9 12 5.28zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73z"/>', ''],
    plane: ['<path d="M21 14.58c0-.36-.19-.69-.49-.89L13 9V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-7.51 4.69c-.3.19-.49.53-.49.89 0 .7.68 1.21 1.36 1L10 13.5V19l-1.8 1.35c-.13.09-.2.24-.2.4v.59c0 .33.32.57.64.48L11.5 21l2.86.82c.32.09.64-.15.64-.48v-.59c0-.16-.07-.31-.2-.4L13 19v-5.5l6.64 2.08c.68.21 1.36-.3 1.36-1"/>', ''],
    bookopen: ['<path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1m0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5z"/><path d="M17.5 10.5c.88 0 1.73.09 2.5.26V9.24c-.79-.15-1.64-.24-2.5-.24-1.7 0-3.24.29-4.5.83v1.66c1.13-.64 2.7-.99 4.5-.99M13 12.49v1.66c1.13-.64 2.7-.99 4.5-.99.88 0 1.73.09 2.5.26V11.9c-.79-.15-1.64-.24-2.5-.24-1.7 0-3.24.3-4.5.83m4.5 1.84c-1.7 0-3.24.29-4.5.83v1.66c1.13-.64 2.7-.99 4.5-.99.88 0 1.73.09 2.5.26v-1.52c-.79-.16-1.64-.24-2.5-.24"/>', ''],
    book: ['<path d="M22.47 5.2c-.47-.24-.96-.44-1.47-.61v12.03c-1.14-.41-2.31-.62-3.5-.62-1.9 0-3.78.54-5.5 1.58V5.48C10.38 4.55 8.51 4 6.5 4c-1.79 0-3.48.44-4.97 1.2-.33.16-.53.51-.53.88v12.08c0 .58.47.99 1 .99q.24 0 .48-.12C3.69 18.4 5.05 18 6.5 18c2.07 0 3.98.82 5.5 2 1.52-1.18 3.43-2 5.5-2 1.45 0 2.81.4 4.02 1.04q.24.12.48.12c.52 0 1-.41 1-.99V6.08c0-.37-.2-.72-.53-.88M10 16.62C8.86 16.21 7.69 16 6.5 16s-2.36.21-3.5.62V6.71C4.11 6.24 5.28 6 6.5 6c1.2 0 2.39.25 3.5.72zM19 .5l-5 5V15l5-4.5z"/>', ''],
    pushpin: ['<path d="M14 4v5c0 1.12.37 2.16 1 3H9c.65-.86 1-1.9 1-3V4zm3-2H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3V4h1c.55 0 1-.45 1-1s-.45-1-1-1"/>', '<path d="M19 12.87c0-.47-.34-.85-.8-.98C16.93 11.54 16 10.38 16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.38-.93 2.54-2.2 2.89-.46.13-.8.51-.8.98V13c0 .55.45 1 1 1h4.98l.02 7c0 .55.45 1 1 1s1-.45 1-1l-.02-7H18c.55 0 1-.45 1-1z"/>'],
    grip: ['<path d="M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2m-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2m0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2m6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2m0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2m0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2"/>', ''],
    sliders: ['<path d="M3 18c0 .55.45 1 1 1h5v-2H4c-.55 0-1 .45-1 1M3 6c0 .55.45 1 1 1h9V5H4c-.55 0-1 .45-1 1m10 14v-1h7c.55 0 1-.45 1-1s-.45-1-1-1h-7v-1c0-.55-.45-1-1-1s-1 .45-1 1v4c0 .55.45 1 1 1s1-.45 1-1M7 10v1H4c-.55 0-1 .45-1 1s.45 1 1 1h3v1c0 .55.45 1 1 1s1-.45 1-1v-4c0-.55-.45-1-1-1s-1 .45-1 1m14 2c0-.55-.45-1-1-1h-9v2h9c.55 0 1-.45 1-1m-5-3c.55 0 1-.45 1-1V7h3c.55 0 1-.45 1-1s-.45-1-1-1h-3V4c0-.55-.45-1-1-1s-1 .45-1 1v4c0 .55.45 1 1 1"/>', ''],
    flag: ['<path d="m14 6-.72-1.45c-.17-.34-.52-.55-.9-.55H6c-.55 0-1 .45-1 1v15c0 .55.45 1 1 1s1-.45 1-1v-6h5l.72 1.45c.17.34.52.55.89.55H19c.55 0 1-.45 1-1V7c0-.55-.45-1-1-1zm4 8h-4l-1-2H7V6h5l1 2h5z"/>', '<path d="m14.4 6-.24-1.2c-.09-.46-.5-.8-.98-.8H6c-.55 0-1 .45-1 1v15c0 .55.45 1 1 1s1-.45 1-1v-6h5.6l.24 1.2c.09.47.5.8.98.8H19c.55 0 1-.45 1-1V7c0-.55-.45-1-1-1z"/>'],
    download: ['<path d="M16.59 9H15V4c0-.55-.45-1-1-1h-4c-.55 0-1 .45-1 1v5H7.41c-.89 0-1.34 1.08-.71 1.71l4.59 4.59c.39.39 1.02.39 1.41 0l4.59-4.59c.63-.63.19-1.71-.7-1.71M5 19c0 .55.45 1 1 1h12c.55 0 1-.45 1-1s-.45-1-1-1H6c-.55 0-1 .45-1 1"/>'],
    link: ['<path d="M17 7h-3c-.55 0-1 .45-1 1s.45 1 1 1h3c1.65 0 3 1.35 3 3s-1.35 3-3 3h-3c-.55 0-1 .45-1 1s.45 1 1 1h3c2.76 0 5-2.24 5-5s-2.24-5-5-5m-9 5c0 .55.45 1 1 1h6c.55 0 1-.45 1-1s-.45-1-1-1H9c-.55 0-1 .45-1 1m2 3H7c-1.65 0-3-1.35-3-3s1.35-3 3-3h3c.55 0 1-.45 1-1s-.45-1-1-1H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h3c.55 0 1-.45 1-1s-.45-1-1-1"/>', ''],
  };
  function I(name, filled) {
    const pair = SVG[name] || SVG.info;
    return '<svg class="ic" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">' + ((filled && pair[1]) || pair[0]) + "</svg>";
  }
  function typeBadge(p) {
    const t = L.type[p.type] || L.type.gap;
    const g = p.gender === "men" ? " · Men only" : p.gender === "women" ? " · Women only" : "";
    return '<span class="type-badge t-' + p.type + '">' + esc(t[1]) + g + "</span>";
  }
  // A photo from the program's own site when we have one; otherwise an illustrated gradient.
  // If a photo fails to load, the illustration takes over automatically.
  // A program's photo; if it has none, its logo on a light panel; otherwise the illustrated card.
  const logoImg = (p, lazy) => '<img class="ph-logo" src="' + esc(p.logo) + '" alt="" ' + (lazy ? 'loading="lazy" ' : "") + 'referrerpolicy="no-referrer" data-fallback="1">';
  function photoBox(p, cls, inner) {
    const logo = !p.photo && p.logo;
    return '<div class="ph ' + cls + " g-" + p.orientation + (p.photo ? " has-photo" : logo ? " has-logo" : "") + '">' +
      (p.photo ? '<img src="' + esc(p.photo) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="1">' : logo ? logoImg(p, true) : "") +
      '<div class="ph-mark" aria-hidden="true">' + esc(p.short) + "</div>" + (inner || "") + "</div>";
  }
  function compactCost(p) {
    if (p.costUSD === 0) return "Free";
    if (p.costUSD != null) return "$" + String(Math.round(p.costUSD / 100) / 10).replace(/\.0$/, "") + "k";
    const nis = /₪\s?([\d,]+)/.exec(p.costText);
    if (nis) return "₪" + Math.round(+nis[1].replace(/,/g, "") / 1000) + "k";
    const gbp = /£\s?([\d,]+)/.exec(p.costText);
    if (gbp) return "£" + String(Math.round(+gbp[1].replace(/,/g, "") / 100) / 10).replace(/\.0$/, "") + "k";
    return "Price TBD";
  }
  // "How it rates": each of the 13 ratings is a knob on a line between its two plain-words ends (1 to 5).
  // Rows the student asked about in the quiz get a dash at their pick and turn green when the program is
  // close (within 1) or red when it's far. A dashed knob is our estimate.
  function ratingsBox(p) {
    const prefs = quiz().answers.prefs;
    const keys = Object.keys(L.categories);
    const asked = (k) => (prefs[k] && +prefs[k].weight ? prefs[k].want : 0);
    const gap = (k) => { const r = p.profile[k], w = asked(k); return r && w ? Math.abs(r.v - w) : null; };
    const pos = (v) => ((v - 1) / 4) * 100;
    const fitTag = (k) => {
      const g = gap(k);
      if (g === null) return "";
      if (g === 0) return '<span class="rfit yes">' + I("check") + "Your pick</span>";
      if (g === 1) return '<span class="rfit near">Close to your pick</span>';
      return '<span class="rfit off">You picked ' + asked(k) + "</span>";
    };
    const askedKeys = keys.filter((k) => gap(k) !== null), hits = askedKeys.filter((k) => gap(k) <= 1).length;
    return '<div class="fields-box ratings"><div class="r-head"><h3>How it rates</h3>' +
      (askedKeys.length ? '<span class="r-score"><strong>' + hits + "</strong> of " + askedKeys.length + " of your picks fit</span>" : "") +
      '<span class="r-key small muted">Dashed: our estimate</span></div><div class="r-spec">' +
      keys.map((k) => {
        const c = L.categories[k], r = p.profile[k], w = asked(k), g = gap(k);
        return '<div class="rrow' + (g === null ? "" : g <= 1 ? " fits" : " far") + '"><div class="rs-top"><span class="rl">' + esc(c.label) + "</span>" + fitTag(k) + "</div>" +
          '<div class="rs-track"' + (r ? ' style="--p:' + pos(r.v) + '%"' : "") + ">" +
          (r ? '<span class="rs-fill"></span><span class="rs-knob' + (r.est ? ' est" title="Our estimate' : "") + '">' + r.v + "</span>" : '<span class="rs-none">Unknown</span>') +
          (w ? '<span class="rs-you" style="--y:' + pos(w) + '%" title="What you asked for"></span>' : "") + "</div>" +
          '<div class="rs-ends small"><span>' + esc(c.low) + "</span><span>" + esc(c.high) + "</span></div></div>";
      }).join("") + "</div>" +
      '<p class="small muted r-foot">Learning style: <strong>' + esc(L.learning[p.learning]) + "</strong>" +
      (askedKeys.length ? ' · <span class="rs-you-key" aria-hidden="true"></span> marks what you asked for' : "") + "</p></div>";
  }
  function fieldsBox(p) {
    const keys = Object.keys(p.fields || {});
    if (!keys.length) return "";
    const picked = (quiz().answers.field || []);
    return '<div class="fields-box"><h3>What you can do here</h3><ul>' +
      keys.map((k) => '<li class="' + (picked.indexOf(k) >= 0 ? "match" : "") + '"><div><strong>' + esc(L.field[k][1]) + "</strong>" +
        (picked.indexOf(k) >= 0 ? ' <span class="chip ok">✓ your pick</span>' : "") + '<div class="small muted">' + esc(p.fields[k]) + "</div></div></li>").join("") +
      "</ul></div>";
  }
  function websiteLink(p, cls, extra) {
    return '<a class="' + cls + '" href="' + esc(p.website) + '" target="_blank" rel="noopener"' + (extra || "") + ">" +
      (p.websiteLabel ? esc(p.websiteLabel) : "Website") + " ↗</a>";
  }

  // Program type, as Watermelon UI's Filter Disclosure: a round funnel button with the current type's icon
  // tucked beside it. It opens into the list of types (each with a check circle); picking one checks it,
  // and a moment later the list closes and the page shows that type. One choice at a time, "All" included.
  function typePicker(cur, typeCount) {
    const opts = [["", "All programs", D.programs.length]].concat(shownTypes().map((t) => [t, TYPE_PLURAL[t], typeCount(t)]));
    const label = cur ? TYPE_PLURAL[cur] : "All programs";
    return '<div class="tdisc">' +
      '<button type="button" class="td-btn" data-act="type-open" aria-haspopup="true" aria-expanded="false" aria-controls="td-pop" aria-label="Program type: ' + esc(label) + '" title="Program type">' +
        '<span class="td-funnel">' + I("funnel") + '</span><span class="td-cur' + (cur ? " on" : "") + '">' + I(TYPE_ICON[cur] || "grid") + "</span></button>" +
      '<div class="td-pop" id="td-pop" role="menu" aria-label="Program type">' +
      opts.map((o, i) => '<button type="button" class="td-opt" role="menuitemradio" aria-checked="' + (o[0] === cur) + '" data-act="type-pick" data-value="' + o[0] + '" style="--i:' + i + '">' +
        '<span class="td-ic">' + I(TYPE_ICON[o[0]] || "grid") + '</span><span class="td-l">' + esc(o[1]) + '</span><span class="td-n">' + o[2] + '</span><span class="td-check" aria-hidden="true">' + I("check") + "</span></button>").join("") +
      "</div></div>";
  }
  function typePickerOpen(wrap, open) {
    if (!wrap) return;
    wrap.classList.toggle("open", open);
    const b = wrap.querySelector(".td-btn"); b.setAttribute("aria-expanded", String(open));
    if (!open) return;
    // Open under the button, moved sideways if needed so it stays on screen.
    // Measured with offsetWidth: the opening animation scales the box, which would throw off its rect.
    const pop = wrap.querySelector(".td-pop"), box = wrap.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, w = pop.offsetWidth;
    let left = box.left; // usual place: left edges lined up
    if (left + w > vw - 8) left = box.right - w; // no room: line up the right edges instead
    left = Math.max(8, Math.min(left, vw - 8 - w));
    pop.style.left = Math.round(left - box.left) + "px";
    pop.style.transformOrigin = left < box.left ? "calc(100% - 24px) 0" : "24px 0";
    const on = pop.querySelector('[aria-checked="true"]') || pop.querySelector(".td-opt");
    if (on) on.focus({ preventScroll: true });
  }
  document.addEventListener("pointerdown", (e) => { const w = $app.querySelector(".tdisc.open"); if (w && !w.contains(e.target)) typePickerOpen(w, false); });
  document.addEventListener("keydown", (e) => {
    const w = $app.querySelector(".tdisc.open");
    if (!w) return;
    if (e.key === "Escape") { typePickerOpen(w, false); w.querySelector(".td-btn").focus(); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const opts = [...w.querySelectorAll(".td-opt")], i = opts.indexOf(document.activeElement);
    opts[(i + step + opts.length) % opts.length].focus();
  });
  function renderFinder() {
    const f = filters();
    const list = filtered();
    const up = upcomingDeadlines(45);
    const activeFilters = FILTER_GROUPS.reduce((n, g) => n + f[g.key].length, 0) + (f.semester ? 1 : 0) + (f.credit ? 1 : 0) + (f.maxCost ? 1 : 0);
    const typeCount = (t) => D.programs.filter((p) => p.type === t).length;
    const filterSummary = list.length + " shown" + (activeFilters ? " · " + activeFilters + " on" : "");
    $app.innerHTML =
      '<div class="browse-head"><div><h1>All programs</h1>' +
      '<p class="muted">' + D.programs.length + ' programs</p></div></div>' +
      '<div class="toolbar"><input class="search" type="search" placeholder="Search by name or city…" aria-label="Search programs" data-act="search" value="' + esc(f.q || "") + '">' +
      typePicker(f.type || "", typeCount) +
      '<select class="select" aria-label="Sort" data-act="sort">' +
      [["featured", "Featured"], ["deadline", "Next deadline"], ["cost", "Lowest tuition"], ["name", "A–Z"]].map((o) => '<option value="' + o[0] + '"' + ((f.sort || "featured") === o[0] ? " selected" : "") + ">Sort: " + o[1] + "</option>").join("") +
      "</select></div>" +
      '<div class="dbars">' +
      // --- Filters bar ---
      '<div class="dbar-wrap"><button class="dbar" data-act="toggle-filters" aria-expanded="' + !!f.open + '">' + I("sliders") +
      '<span class="dt">Filters</span><span class="ds">' + esc(filterSummary) + "</span>" +
      (activeFilters ? '<span class="count-pill">' + activeFilters + "</span>" : "") + I("chev") + "</button>" +
      (f.open
        ? '<section class="dpanel filters-panel" aria-label="Filters">' +
          FILTER_GROUPS.filter((g) => g.key !== "gender").map((g) =>
            '<div class="fgroup"><h3>' + g.title + '</h3><div class="fchips">' +
            Object.keys(g.options).map((k) =>
              '<button class="fchip' + (f[g.key].indexOf(k) >= 0 ? " on" : "") + '" aria-pressed="' + (f[g.key].indexOf(k) >= 0) + '" data-act="filter" data-group="' + g.key + '" data-value="' + k + '">' + esc(g.options[k]) + "</button>"
            ).join("") + "</div></div>"
          ).join("") +
          '<div class="fgroup"><h3>Tuition (USD)</h3>' + budgetSlider("cost-range", f.maxCost, "Maximum tuition") + "</div>" +
          '<div class="fgroup"><h3>Must have</h3><div class="fchips">' +
          '<label class="check"><input type="checkbox" data-act="toggle" data-key="semester"' + (f.semester ? " checked" : "") + "> Semester option</label>" +
          '<label class="check"><input type="checkbox" data-act="toggle" data-key="credit"' + (f.credit ? " checked" : "") + "> College credit</label></div></div>" +
          '<div class="filters-foot"><button class="btn ghost sm" data-act="clear-filters">Clear all</button><button class="btn sm primary" data-act="toggle-filters">Show ' + list.length + " programs</button></div></section>"
        : "") + "</div>" +
      // --- Upcoming deadlines bar ---
      (up.length
        ? '<div class="dbar-wrap"><button class="dbar" data-act="toggle-deadlines" aria-expanded="' + !!f.dlOpen + '">' + I("clock") +
          '<span class="dt">Upcoming deadlines</span><span class="ds">Next: ' + fmtDate(up[0].date, { month: "short", day: "numeric" }) + " · " + esc(up[0].count > 1 ? up[0].d.label : up[0].p.name) + "</span>" +
          '<span class="count-pill">' + up.length + "</span>" + I("chev") + "</button>" +
          (f.dlOpen
            ? '<ul class="dpanel dl-list dl-upcoming" aria-label="Upcoming deadlines">' +
              up.map((it) =>
                '<li><a href="#/program/' + it.p.id + '"><span class="dl-date">' + fmtDate(it.date, { month: "short", day: "numeric" }) + "</span>" +
                '<span class="dl-name">' + esc(it.count > 1 ? it.d.label + " (" + it.count + " programs)" : it.p.name) + "</span>" + countdown(it.date) + "</a></li>"
              ).join("") + "</ul>"
            : "") + "</div>"
        : "") +
      "</div>" +
      (list.length ? '<div class="bgrid">' + list.map(card).join("") + "</div>" : '<div class="card empty">No programs match. <button class="btn sm" data-act="clear-filters">Clear filters</button></div>');
  }

  function card(p) {
    const saved = !!state.saved[p.id];
    const pr = progress(p);
    const nd = nextDeadline(p);
    const dl = nd.kind === "date" ? fmtDate(nd.d.date, { month: "short", day: "numeric" }) + " " + countdown(nd.d.date) : nd.kind === "rolling" ? "Rolling" : "Not posted";
    return (
      '<article class="card bcard" data-href="#/program/' + p.id + '">' +
      photoBox(p, "bcard-photo",
        typeBadge(p) +
        '<button class="heart' + (saved ? " on" : "") + '" data-act="save" data-id="' + p.id + '" aria-pressed="' + saved + '" aria-label="' + (saved ? "Remove from" : "Save to") + ' my list">' + I("heart", saved) + "</button>") +
      '<div class="bcard-body">' +
      '<h3><a href="#/program/' + p.id + '">' + esc(p.name) + "</a></h3>" +
      (p.audienceTag ? '<p class="aud-tag">' + I("users") + " " + esc(p.audienceTag) + "</p>" : "") +
      '<p class="small muted">' + I("pin") + " " + esc(p.base) + "</p>" +
      '<div class="bcard-facts"><span title="' + esc(p.costText) + '">' + I("cost") + " " + esc(compactCost(p)) + "</span><span>" + I("cal") + " " + esc(p.length.split(" · ")[0].split(" (")[0]) + "</span><span>" + I("clock") + " " + dl + "</span></div>" +
      (saved && pr.done > 0 ? '<div class="progress-bar" title="Your application: ' + pr.pct + '%"><span style="width:' + pr.pct + '%"></span></div>' : "") +
      '<div class="bcard-actions">' + websiteLink(p, "btn sm") + '<a class="btn ghost sm" href="#/program/' + p.id + '">Details</a></div>' +
      "</div></article>"
    );
  }

  // ---------- "We want your help!" (help.js): ask for details a program or college is missing ----------
  const HELP = window.GYF_HELP || { box: () => "", ask: () => "", alumni: () => "", offerToTalkButton: () => "", wire: () => {} };
  // What a program page shows as not published yet, in the words the page uses.
  function programMissing(p) {
    const a = p.app, out = [];
    if (!(a.deadlines.some((d) => d.date) || a.rolling)) out.push("Application deadlines");
    if (!a.portal.url) out.push("Application portal");
    if (!a.essays.verified) out.push("Essay questions");
    if (a.interview.required == null) out.push("Interview");
    if (a.recs.count == null) out.push("Recommendations");
    if (!a.fees.application) out.push("Application fee");
    if (!a.fees.deposit) out.push("Deposit");
    if (!a.decision.release && !a.decision.releaseText) out.push("Decision date");
    if (p.costUSD == null && compactCost(p) === "Price TBD") out.push("Tuition");
    if (p.credit !== true && p.credit !== false) out.push("College credit");
    if (p.websiteLabel === "Program listing") out.push("Official website");
    if (Object.keys(L.categories).some((k) => !p.profile[k])) out.push("Ratings marked Unknown");
    return out;
  }
  // The same for a college: its gap year policy, or the parts of it that aren't stated.
  function collegeMissing(c) {
    if (!c || c.kind === "not_found") return ["Gap year policy"];
    const out = [];
    if (!DEFER_LABEL[c.deferral]) out.push("Deferral policy");
    if (!c.deadline) out.push("Request-by date");
    if (!c.length) out.push("How long you can defer");
    if (!c.how) out.push("How to ask");
    if (!c.credit) out.push("Credit during the gap year");
    return out;
  }
  const collegeHelp = (name, missing) => (missing.length ? HELP.box({ type: "college", id: name, name: name, missing: missing, compact: true }) : "");

  // ---------- Program detail ("school page") ----------
  const SECTIONS = [
    ["deadlines", "Deadlines"], ["portal", "Application portal"], ["essays", "Essays & short answers"], ["interview", "Interview"],
    ["recs", "Recommendations"], ["docs", "Documents"], ["fees", "Fees"], ["aid", "Financial aid"], ["visa", "Visa"],
    ["deferral", "College deferral"], ["decision", "Decision"],
  ];

  // A section header only carries a badge for what isn't there: "Not published" or "Partly published" when
  // we don't know, and "No essay", "No interview" and so on (kind "none") when the program has confirmed
  // it doesn't ask for one. Sections the program does publish show no badge.
  function badge(kind, text) {
    if (kind !== "missing" && kind !== "partial" && kind !== "none") return "";
    const t = text || { partial: "Partly published", missing: "Not published" }[kind];
    return '<span class="badge ' + kind + '">' + esc(t) + "</span>";
  }
  // Program page sections open and close like drawers. Which ones are open is remembered per program while
  // you're on the site, so editing a field (which redraws the page) doesn't snap them shut.
  const openSecs = {};
  let accFor = null;
  function acc(key, head, body) {
    const open = accFor && openSecs[accFor] && openSecs[accFor][key];
    return '<details class="card sec acc" id="sec-' + key + '" data-sec="' + key + '"' + (open ? " open" : "") + '><summary class="sec-head">' + head +
      '<span class="acc-chev" aria-hidden="true">' + I("chev") + '</span></summary><div class="sec-body">' + body + "</div></details>";
  }
  // Which missing item a "Know this?" link in each application section stands for.
  const ASK_FOR = { deadlines: "Application deadlines", portal: "Application portal", essays: "Essay questions", interview: "Interview", recs: "Recommendations", fees: "Application fee", decision: "Decision date" };
  function section(i, key, title, badgeHtml, body) {
    return acc(key, '<span class="sec-num">' + (i + 1) + "</span><h2>" + esc(title) + "</h2>" + badgeHtml, body);
  }
  function unknown(text) {
    return '<p class="muted">' + esc(text || "Not published. Check the program's application portal.") + "</p>";
  }

  function sectionStatus(p) {
    // For the sidebar checklist: how far along is each section (none / some / done)?
    const s = ps(p.id);
    const frac = (vals) => (vals.length === 0 ? null : vals.filter((v) => v === "done").length === vals.length ? "done" : vals.some((v) => v !== "none") ? "some" : "none");
    const st = (v, half) => (v === "submitted" || v === "awarded" || v === "approved" || v === true ? "done" : v && half.indexOf(v) >= 0 ? "some" : "none");
    return {
      deadlines: null,
      portal: frac(allParts(p).map((n) => st(s.parts[n], ["progress"]))),
      essays: frac(allEssays(p).map((e) => st(e.status, ["progress"]))),
      interview: s.interviewDate || s.interviewNotes ? "some" : "none",
      recs: frac(s.recs.map((r) => st(r.status, ["asked"]))) || "none",
      docs: frac(p.app.documents.map((d) => st(!!s.docs[d.name], []))),
      fees: s.feePaid && (s.depositPaid || !p.app.fees.deposit) ? "done" : s.feePaid || s.depositPaid ? "some" : "none",
      aid: frac(aidItems(p).map((a) => st(s.aid[a.key], ["progress", "submitted"]))),
      visa: s.visaDone ? "done" : "none",
      deferral: frac(state.colleges.map((c) => st(c.status, ["requested"]))) || "none",
      decision: s.result === "accepted" || s.committed ? "done" : s.result ? "some" : "none",
    };
  }

  function aidItems(p) {
    return p.app.aid.program.map((name) => ({ key: "program:" + name, name, amount: null, deadline: null, url: null, kind: "Program" }))
      .concat(p.app.aid.outside.map((a) => ({ key: "outside:" + a.name, name: a.name, amount: a.amount, deadline: a.deadline, url: a.url, kind: "Outside" })));
  }

  // ---------- Time charts ----------
  // Hours a week by category (time.js). Bars share one fixed scale (TIME_SCALE) so programs compare honestly.
  const TIME = window.GYF_TIME || {};
  const TCATS = [["rel", "Religious study"], ["acad", "Academic classes"], ["intern", "Internships"], ["vol", "Volunteering"], ["other", "Other structured time"]];
  const TIME_SCALE = 50;
  const tTotal = (t) => TCATS.reduce((n, c) => n + (t[c[0]] || 0), 0);
  const tPub = (t, k) => (t.pub || []).indexOf(k) >= 0;
  const tVal = (t, k) => (tPub(t, k) ? "" : "≈") + (t[k] || 0) + " h";
  function stackBar(t, cls) {
    const tot = tTotal(t) || 1;
    return '<div class="tstack ' + (cls || "") + '" role="img" aria-label="' + esc(TCATS.filter((c) => t[c[0]]).map((c) => c[1] + " " + Math.round((t[c[0]] / tot) * 100) + "%").join(", ")) + '">' +
      TCATS.filter((c) => t[c[0]]).map((c) => {
        const pct = (t[c[0]] / tot) * 100;
        return '<span class="seg c-' + c[0] + '" style="flex:' + t[c[0]] + '" data-tip="' + esc(c[1] + ": " + tVal(t, c[0]) + " a week (" + Math.round(pct) + "%)") + '">' +
          (pct >= 14 && cls !== "tstack-sm" ? '<b>' + Math.round(pct) + "%</b>" : "") + "</span>";
      }).join("") + "</div>";
  }
  function timeSection(p) {
    const t = TIME[p.id];
    if (!t) return null;
    const tot = tTotal(t), anyPub = (t.pub || []).length > 0;
    const rows = TCATS.map((c) => {
      const v = t[c[0]] || 0;
      return '<div class="trow"><span class="tlabel"><i class="key c-' + c[0] + '"></i>' + c[1] + '</span><span class="ttrack"><span class="tbar c-' + c[0] + '" style="width:' + Math.min(100, (v / TIME_SCALE) * 100).toFixed(1) + '%" data-tip="' + esc(c[1] + ": " + tVal(t, c[0]) + " a week") + '"></span></span><span class="tval">' + (v ? tVal(t, c[0]) : '<span class="muted">0</span>') + "</span></div>";
    }).join("");
    return ["time", "Time breakdown",
      '<div class="viz">' +
      '<div class="thead"><div class="hero"><span class="hero-n">' + (TCATS.every((c) => !t[c[0]] || tPub(t, c[0])) ? "" : "≈") + tot + '</span><span class="hero-u">structured hours a week</span></div>' +
      '<span class="pbadge ' + (anyPub ? "ok" : "muted") + '">' + (anyPub ? "Partly from the published schedule" : "Our estimate") + "</span></div>" +
      '<h4 class="viz-h">Hours a week by activity</h4><div class="trows">' + rows + '</div><div class="taxis"><span>0</span><span>' + TIME_SCALE / 2 + ' h</span><span>' + TIME_SCALE + " h</span></div>" +
      '<h4 class="viz-h">Total time: how the week splits</h4>' + stackBar(t) +
      '<ul class="tlegend">' + TCATS.filter((c) => t[c[0]]).map((c) => '<li><i class="key c-' + c[0] + '"></i>' + c[1] + " <strong>" + Math.round((t[c[0]] / tot) * 100) + "%</strong></li>").join("") + "</ul>" +
      '<p class="small muted viz-note">' + esc(t.note) + " Free time isn't counted. ≈ = our estimate; numbers without ≈ come from the program's published schedule.</p>" +
      '<button class="btn sm" data-act="cmp-add" data-id="' + p.id + '">Compare with other programs</button>' +
      "</div>"];
  }

  // ---------- Compare (head to head) ----------
  const CMP_MAX = 4;
  const cmpList = () => (state.compare = (state.compare || []).filter((id) => byId[id]).slice(0, CMP_MAX));
  function renderCompare() {
    const ids = cmpList();
    const P = ids.map((id) => byId[id]);
    const prefs = quiz().answers.prefs || {};
    const answered = Object.keys(prefs).filter((k) => prefs[k] && prefs[k].want);
    const showSame = !!state.cmpSame;
    const n = P.length;
    const opts = (sel) => '<option value="">' + (sel ? "Change program…" : "Add a program…") + "</option>" +
      shownTypes().map((ty) => '<optgroup label="' + esc(TYPE_PLURAL[ty]) + '">' + D.programs.filter((q) => q.type === ty).map((q) => '<option value="' + q.id + '"' + (q.id === sel ? " selected" : "") + ">" + esc(q.name) + "</option>").join("") + "</optgroup>").join("");
    const slots = [];
    const cols = Math.max(3, n); // three columns; the fourth appears once a fourth program is added
    for (let i = 0; i < cols; i++) slots.push(P[i] || null);
    const wins = slots.map(() => []);   // per column: labels of rows it leads outright
    let hidden = 0, sameRows = 0, rowNo = 0;
    // "What matters most": rows the student stars count double on the scoreboard.
    const stars = (state.cmpStar = Array.isArray(state.cmpStar) ? state.cmpStar : []);
    const starred = (k) => stars.indexOf(k) >= 0;
    const prio = [];                    // rankable rows on screen, in table order: the chips
    // One row. spec.vals = numbers for ranking (null = n/a); spec.lead = "max" | "min";
    // spec.tag = word on the winner chip; spec.win = what the scoreboard says the winner is best at.
    const row = (label, cell, spec) => {
      spec = spec || {};
      const texts = slots.map((q, i) => (q ? cell(q, i) : ""));
      const live = texts.filter((t, i) => slots[i]);
      const same = n > 1 && live.every((t) => t === live[0]);
      if (same && !spec.keep) sameRows++;
      if (same && !showSame && !spec.keep) { hidden++; return ""; }
      let leader = -1;
      if (spec.lead && spec.vals) {
        const v = spec.vals.map((x, i) => (slots[i] ? x : null));
        const ok = v.filter((x) => x != null);
        if (ok.length > 1) {
          if (spec.win && prio.indexOf(spec.win) < 0) prio.push(spec.win);
          const best = spec.lead === "min" ? Math.min.apply(null, ok) : Math.max.apply(null, ok);
          const at = v.map((x, i) => (x === best ? i : -1)).filter((i) => i >= 0);
          if (at.length === 1) { leader = at[0]; if (spec.win) wins[leader].push(spec.win); }
        }
      }
      const star = spec.win && starred(spec.win);
      return "<tr" + (star ? ' class="starred"' : "") + (same ? ' data-same="1"' : "") + ' style="--i:' + rowNo++ + '"><th class="rowh" scope="row">' + label + "</th>" + slots.map((q, i) =>
        "<td" + (i === leader ? ' class="lead"' : leader >= 0 && q ? ' class="lose"' : "") + ">" + texts[i] +
        (i === leader && spec.tag ? '<span class="win-tag">' + spec.tag + "</span>" : "") + "</td>").join("") + "</tr>";
    };
    const group = (title, sub) => '<tr class="grp"><th colspan="' + (cols + 1) + '">' + title + (sub ? ' <span class="grp-sub">' + sub + "</span>" : "") + "</th></tr>";
    const v = (fn) => slots.map((q) => (q ? fn(q) : null));
    const tm = (q) => TIME[q.id];
    const det = (q) => DETAILS[q.id] || {};
    const nd = (q) => { const x = nextDeadline(q); return x.kind === "date" ? fmtDate(x.d.date, { month: "short", day: "numeric" }) + " " + countdown(x.d.date) : x.kind === "rolling" ? "Rolling" : '<span class="muted">Not posted</span>'; };
    const PEERS = { none: 1, some: 2, integrated: 3 };
    let basics = "", time = "", ratings = "", more = "";
    if (n) {
      // Tuition also says how much more than the cheapest one each program costs (USD prices only).
      const usd = P.map((q) => q.costUSD).filter((x) => x != null);
      const cheapest = usd.length > 1 ? Math.min.apply(null, usd) : null;
      const more$ = (q) => (cheapest != null && q.costUSD != null && q.costUSD > cheapest
        ? '<span class="cmp-delta">+$' + String(Math.round((q.costUSD - cheapest) / 100) / 10).replace(/\.0$/, "") + "k</span>" : "");
      basics =
        row("Tuition", (q) => '<span title="' + esc(q.costText) + '">' + esc(compactCost(q)) + "</span>" + more$(q), { lead: "min", vals: v((q) => q.costUSD), tag: "Lowest", win: "Lowest tuition", keep: true }) +
        (COST ? row("Masa grant <span class=\"small muted\">(under 22)</span>", (q) => esc(COST.compactMasa(q))) : "") +
        row("Length", (q) => esc(q.length.split(" · ")[0].split(" (")[0])) +
        row("Next deadline", nd) +
        row("Israeli peers", (q) => esc(L.israeliPeers[q.israeliPeers]), { lead: "max", vals: v((q) => PEERS[q.israeliPeers]), tag: "Most", win: "Most Israeli contact" }) +
        row("College credit", (q) => (q.credit === true ? "Yes" : q.credit === false ? "No" : '<span class="muted">Not researched</span>'), { lead: "max", vals: v((q) => (q.credit === true ? 1 : q.credit === false ? 0 : null)), win: "College credit" }) +
        row("Semester option", (q) => (q.semesterOption ? "Yes" : "No"), { lead: "max", vals: v((q) => (q.semesterOption ? 1 : 0)), win: "Semester option" }) +
        row("Community", (q) => esc(L.orientation[q.orientation])) +
        row("Setting", (q) => esc(L.gender[q.gender])) +
        row("Where", (q) => esc(q.base.split(" (")[0]));
      // time: bars scaled to the row's own max so the winner's bar is the longest
      time = TCATS.map((c) => {
        const vals = v((q) => (tm(q) ? tm(q)[c[0]] || 0 : null));
        const mx = Math.max.apply(null, vals.filter((x) => x != null).concat([1]));
        return row('<i class="key c-' + c[0] + '"></i>' + c[1], (q) => {
          const t = tm(q); if (!t) return '<span class="muted">Not enough info</span>';
          const x = t[c[0]] || 0;
          return '<span class="cval">' + (x ? tVal(t, c[0]) : "0 h") + '</span><span class="cbar"><span class="tbar c-' + c[0] + '" style="width:' + ((x / mx) * 100).toFixed(1) + '%" data-tip="' + esc(q.short + " · " + c[1] + ": " + tVal(t, c[0]) + " a week") + '"></span></span>';
        }, c[0] === "other" ? {} : { lead: "max", vals, tag: "Most", win: "Most " + c[1].toLowerCase() });
      }).join("") +
        row("Week split", (q) => (tm(q) ? stackBar(tm(q), "tstack-sm") + '<span class="small muted">≈' + tTotal(tm(q)) + " h a week</span>" : '<span class="muted">—</span>'), { keep: true });
      const rkeys = answered.length ? answered : [];
      const ratingRow = (k) => {
        const c = L.categories[k], want = prefs[k] && prefs[k].want;
        return row(esc(c.label) + (want ? '<div class="small muted">you: ' + want + "</div>" : ""), (q) => {
          const rt = q.profile[k];
          if (!rt) return '<span class="muted">Unknown</span>';
          return '<span class="rdots">' + [1, 2, 3, 4, 5].map((x) => '<span class="rdot' + (x <= rt.v ? " on" : "") + '"></span>').join("") + '</span> <span class="cval">' + (rt.est ? "≈" : "") + rt.v + "</span>";
        }, want ? { lead: "max", vals: v((q) => (q.profile[k] ? -Math.abs(q.profile[k].v - want) : null)), tag: "Closest to you", win: c.label + " (your pick)" } : {});
      };
      ratings = rkeys.map(ratingRow).join("");
      const otherKeys = Object.keys(L.categories).filter((k) => rkeys.indexOf(k) < 0);
      const clip = (t) => (t ? '<span class="clip">' + esc(t) + "</span>" : '<span class="muted">Not published</span>');
      more =
        otherKeys.map(ratingRow).join("") +
        row("Housing", (q) => clip(det(q).housing)) +
        row("Meals", (q) => clip(det(q).meals)) +
        row("Internships", (q) => { const it = det(q).internships; return it && it.offered ? "Yes" + (it.hours ? '<div class="small muted">' + esc(it.hours) + "</div>" : "") : it && it.offered === false ? "No" : '<span class="muted">Not stated</span>'; }) +
        row("Tracks", (q) => { const tr = det(q).tracks || []; return tr.length ? esc(tr.map((x) => x.name).join(", ")) : '<span class="muted">—</span>'; }) +
        row("Interview", (q) => (q.app.interview.required === true ? "Yes" : q.app.interview.required === false ? "No" : q.app.interview.required === "case" ? "Case by case" : '<span class="muted">Not stated</span>')) +
        row("Deposit", (q) => (q.app.fees.deposit ? esc(q.app.fees.deposit) : '<span class="muted">Not published</span>'));
    }
    const ms = n ? matches() : [];
    const matchPct = (q) => { const m = ms.find((x) => x.p.id === q.id); return m && m.pct != null && answered.length ? m.pct : null; };
    const pcts = slots.map((q) => (q ? matchPct(q) : null));
    const bestPct = Math.max.apply(null, pcts.filter((x) => x != null).concat([-1]));
    const soloBest = pcts.filter((x) => x === bestPct).length === 1;
    // Points: one per row won, two when the student starred that row.
    const pts = wins.map((w) => w.length + w.filter(starred).length);
    const starsOn = prio.filter(starred);
    const most = Math.max.apply(null, pts);
    const outOf = Math.max(1, prio.length + starsOn.length);
    // The leader (gold): the most points; a tie on points goes to the best quiz match.
    // Starring rows changes the points, so the same rule picks the leader with or without stars.
    let champ = -1, champTag = "";
    const tied = pts.map((x, i) => i).filter((i) => slots[i] && pts[i] === most);
    if (tied.length === 1 && most > 0) { champ = tied[0]; champTag = "Leads"; }
    else if (tied.length > 1) {
      const bp = Math.max.apply(null, tied.map((i) => pcts[i]).filter((x) => x != null).concat([-1]));
      const fit = tied.filter((i) => pcts[i] === bp);
      if (bp >= 0 && fit.length === 1) { champ = fit[0]; champTag = "Best fit"; }
    }
    const head = '<tr class="cmp-headrow"><th class="rowh"></th>' + slots.map((q, i) => '<th class="cmp-col">' +
      (q ? '<div class="cmp-top">' + (q.photo ? '<div class="cmp-ph" style="background-image:url(\'' + esc(q.photo) + '\')"></div>' : q.logo ? '<div class="cmp-ph ph has-logo">' + logoImg(q, true) + "</div>" : '<div class="cmp-ph ph g-' + q.orientation + '"><span>' + esc(q.short) + "</span></div>") +
          '<div class="cmp-id"><a class="cmp-name" href="#/program/' + q.id + '">' + esc(q.name) + "</a>" + typeBadge(q) + "</div>" +
          '<button class="cmp-x" data-act="cmp-remove" data-i="' + i + '" aria-label="Remove ' + esc(q.name) + '">' + I("x") + "</button></div>"
        : '<div class="cmp-empty">Add a program</div>') +
      '<select class="select sm" data-act="cmp-pick" data-i="' + i + '" aria-label="Program ' + (i + 1) + '">' + opts(q && q.id) + "</select></th>").join("") + "</tr>";
    const board = n > 1 ? '<tr class="cmp-board"><th class="rowh">Head to head</th>' + slots.map((q, i) => {
      if (!q) return "<td></td>";
      const w = wins[i], top = i === champ;
      const p = pcts[i], mine = w.filter(starred).length;
      // With starred rows the big number is points (a starred win counts 2); otherwise rows won.
      const big = starsOn.length ? pts[i] : w.length;
      const unit = starsOn.length ? (big === 1 ? "point" : "points") : "row" + (w.length === 1 ? "" : "s") + " won";
      return '<td class="' + (top ? "champ" : "") + '" data-id="' + q.id + '"><div class="score"><span class="score-n" data-to="' + big + '">' + big + '</span><span class="score-l">' + unit + "</span>" + (top ? '<span class="win-tag">' + champTag + "</span>" : "") + "</div>" +
        '<div class="score-meter" aria-hidden="true"><span style="width:' + ((pts[i] / outOf) * 100).toFixed(1) + '%"></span></div>' +
        (starsOn.length ? '<div class="small score-mine">' + I("star", true) + ' <span class="sm-long">' + w.length + " row" + (w.length === 1 ? "" : "s") + " won, " + mine + " of your " + starsOn.length + " priorit" + (starsOn.length === 1 ? "y" : "ies") + '</span><span class="sm-short">' + mine + " of " + starsOn.length + "</span></div>" : "") +
        (p != null ? '<div class="small">' + (p === bestPct && soloBest ? "<strong>" + p + "% match</strong> · best for you" : p + "% match") + "</div>" : "") +
        (w.length ? '<div class="best-at">Best at: ' + esc(w.slice(0, 3).join(" · ")) + (w.length > 3 ? " +" + (w.length - 3) : "") + "</div>" : '<div class="best-at muted">No outright wins</div>') + "</td>";
    }).join("") + "</tr>" : "";
    $app.innerHTML =
      '<div class="browse-head cmp-headline"><div><h1>Compare programs</h1></div></div>' + ringHTML(ids, matchPct) +
      '<div class="browse-head cmp-headline">' + (ringList().length && n ? "<h2>Side by side</h2>" : "") +
      (n > 1 && sameRows ? '<label class="switch small"><input type="checkbox" role="switch" data-act="cmp-same"' + (showSame ? " checked" : "") + '><span class="sw-track" aria-hidden="true"></span>Show rows where they\'re the same <span class="muted">(' + sameRows + ")</span></label>" : "") + "</div>" +
      (n > 1 && prio.length ? '<div class="cmp-prio" role="group" aria-label="What matters most to you"><span class="cmp-prio-l">What matters most? Starred rows count double.</span><div class="cmp-chips">' +
        prio.map((k) => '<button type="button" class="pchip' + (cmpPop === k ? " pop" : "") + '" data-act="cmp-star" data-k="' + esc(k) + '" aria-pressed="' + starred(k) + '">' + I("star", starred(k)) + esc(chipName(k)) + "</button>").join("") + "</div></div>" : "") +
      (n === 3 ? '<div class="cmp-fourth"><select class="select sm" data-act="cmp-pick" data-i="3" aria-label="Program 4">' + opts("").replace("Add a program…", "Add a fourth program…") + "</select></div>" : "") +
      (n ? '<div class="cmp-pin' + (n > 3 ? " cmp4" : "") + '" aria-hidden="true">' + slots.map((q) => "<span>" + (q ? esc(q.name) : "") + "</span>").join("") + "</div>" : "") +
      '<div class="card table-wrap cmp-wrap' + (n > 3 ? " cmp4" : "") + '"><table class="cmp"><thead>' + head + "</thead><tbody>" + board +
      (n ? group("Basics") + basics + group("Time", "approx. hours a week · ≈ = our estimate") + time +
        (ratings ? group("Your quiz picks", "ratings 1–5") + ratings : "") : "") +
      "</tbody></table></div>" +
      (n ? '<details class="cmp-more"><summary>More details: ' + (answered.length ? "other ratings, " : "ratings, ") + "housing, meals, internships, applying</summary>" +
        '<div class="card table-wrap cmp-wrap' + (n > 3 ? " cmp4" : "") + '"><table class="cmp"><tbody>' + more + "</tbody></table></div></details>" : "") +
      (n ? "" : '<div class="card empty" style="margin-top:12px">Choose programs above, or tap "Compare" on any program page. Programs you save with the heart show up here too. <a href="#/results">Compare your Top 3</a>.</div>') +
      (n ? '<p class="cmp-share">' + shareBtn("#/compare/" + ids.join(","), "Program comparison", "Copy link to this comparison", "sm") + "</p>" : "");
    wireRing();
    pinCompareNames();
    cmpMotion(ids.join(","));
  }
  // The ring at the top of Compare (after 21st.dev's Orbit Carousel): saved programs stand in a circle with
  // their key facts. Click one to bring it forward; the front one opens, or joins the comparison below.
  // Unlike the original, every card keeps facing the reader (no mirrored text), nothing repeats, and it
  // doesn't turn by itself, so the facts can be read.
  let ringAt = null; // id of the program in front
  const ringList = () => listInOrder();
  function ringHTML(ids, matchPct) {
    const list = ringList();
    if (!list.length) return "";
    if (!list.some((p) => p.id === ringAt)) ringAt = list[0].id;
    const fact = (k, v) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>";
    return '<section class="orbit" role="group" aria-roledescription="carousel" aria-label="Your saved programs"><div class="orbit-stage">' +
      list.map((p) => {
        const on = ids.indexOf(p.id) >= 0, full = !on && ids.length >= CMP_MAX, pct = matchPct(p);
        return '<article class="orbit-card" data-id="' + p.id + '" aria-label="' + esc(p.name) + '">' +
          photoBox(p, "orbit-ph", typeBadge(p) + (pct != null ? '<span class="orbit-pct">' + pct + "% match</span>" : "")) +
          '<div class="orbit-body"><a class="orbit-name" href="#/program/' + p.id + '">' + esc(p.name) + "</a><dl>" +
          fact("Tuition", '<span title="' + esc(p.costText) + '">' + esc(compactCost(p)) + "</span>") +
          fact("Length", esc(p.length.split(" · ")[0].split(" (")[0])) +
          fact("Next deadline", deadlineSummary(p)) +
          fact("Where", esc(p.base.split(" (")[0])) + "</dl>" +
          '<button type="button" class="btn sm' + (on ? " on" : full ? "" : " primary") + '" data-act="orbit-cmp" data-id="' + p.id + '" aria-pressed="' + on + '"' + (full ? " disabled" : "") + ">" +
          (on ? I("check") + " Comparing" : full ? "Comparing " + CMP_MAX + " already" : "Add to compare") + "</button></div></article>";
      }).join("") + "</div>" +
      '<div class="orbit-nav">' + (list.length > 1 ? '<button type="button" class="orbit-btn" data-act="orbit-go" data-d="-1" aria-label="Previous program">' + I("chevL") + "</button>" : "") +
      '<span class="orbit-count" aria-live="polite"></span>' +
      (list.length > 1 ? '<button type="button" class="orbit-btn" data-act="orbit-go" data-d="1" aria-label="Next program">' + I("chevR") + "</button>" : "") + "</div></section>";
  }
  function ringPlace() {
    const ring = $app.querySelector(".orbit");
    if (!ring) { if (ringSize) { ringSize.disconnect(); ringSize = null; } return; } // left Compare
    const cards = [...ring.querySelectorAll(".orbit-card")], n = cards.length;
    const at = Math.max(0, cards.findIndex((c) => c.dataset.id === ringAt));
    const w = ring.clientWidth, cw = cards[0].offsetWidth;
    // Neighbours just clear each other when there's room; a long list shows only the cards near the front.
    const step = Math.max(360 / n, w < 700 ? 45 : 36);
    const R = Math.min(w * 0.46, Math.max(cw * 1.5, (cw + 28) / 2 / Math.tan(Math.PI / Math.max(n, 3))));
    cards.forEach((c, i) => {
      let d = (i - at + n) % n; if (d > n / 2) d -= n;
      // Two programs: the other one stands beside the front card, not hidden behind it.
      const deg = n === 2 ? d * 110 : d * step, a = (deg * Math.PI) / 180, far = Math.abs(deg) > 180, front = d === 0;
      c.style.transform = "translate3d(" + (far ? 0 : Math.sin(a) * R).toFixed(1) + "px,0," + (far ? -2 * R : (Math.cos(a) - 1) * R).toFixed(1) + "px) rotateY(" + (far ? 0 : Math.sin(a) * 28).toFixed(1) + "deg)";
      c.style.opacity = far ? 0 : 1;
      c.style.setProperty("--dim", front ? 0 : Math.min(0.8, 0.2 + Math.abs(deg) / 240).toFixed(2)); // cards behind fade into the panel, but stay solid
      c.style.zIndex = front ? 200 : Math.round(180 - Math.min(180, Math.abs(deg)));
      c.style.pointerEvents = far ? "none" : "";
      c.classList.toggle("front", front);
      c.setAttribute("aria-hidden", String(!front));
      c.querySelectorAll("a, button").forEach((b) => { b.tabIndex = front ? 0 : -1; });
    });
    ring.querySelector(".orbit-count").innerHTML = '<span class="sr-only">' + esc(byId[ringAt].name) + ", </span>" + (at + 1) + " of " + n;
  }
  function ringGo(d) {
    const l = ringList(); if (l.length < 2) return;
    ringAt = l[(l.findIndex((p) => p.id === ringAt) + d + l.length) % l.length].id;
    ringPlace();
  }
  let ringSize = null;
  function wireRing() {
    if (ringSize) { ringSize.disconnect(); ringSize = null; }
    const ring = $app.querySelector(".orbit"); if (!ring) return;
    ringPlace();
    void ring.offsetWidth; ring.classList.add("ready"); // cards glide only after they are first placed
    if ("ResizeObserver" in window) { ringSize = new ResizeObserver(ringPlace); ringSize.observe(ring); }
    ring.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (!d) return;
      e.preventDefault();
      const inCard = e.target.closest(".orbit-card");
      ringGo(d);
      if (inCard) ring.querySelector(".orbit-card.front .orbit-name").focus({ preventScroll: true });
    });
    // Swipe sideways to turn it. The click that ends a swipe is ignored.
    const stage = ring.querySelector(".orbit-stage");
    let x0 = null, swiped = false;
    stage.addEventListener("pointerdown", (e) => { x0 = e.clientX; swiped = false; });
    stage.addEventListener("pointerup", (e) => {
      const dx = x0 == null ? 0 : e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { swiped = true; ringGo(dx < 0 ? 1 : -1); setTimeout(() => { swiped = false; }, 50); }
    });
    stage.addEventListener("pointercancel", () => { x0 = null; });
    stage.addEventListener("dragstart", (e) => e.preventDefault());
    stage.addEventListener("click", (e) => {
      const c = e.target.closest(".orbit-card");
      if (!swiped && (!c || c.classList.contains("front"))) return;
      e.preventDefault(); e.stopPropagation();
      if (!swiped) { ringAt = c.dataset.id; ringPlace(); }
    }, true);
  }
  // Compare motion (after Watermelon UI's stepper and continuous-tabs): rows and bars ease in when the
  // line-up changes, scoreboard numbers count to their new value, and pointing at a column lights it.
  // Chip names drop the scoreboard's "Most …" ("Most internships" becomes "Internships").
  const chipName = (k) => { const t = k.replace(/^Most /, "").replace(/ \(your pick\)$/, ""); return t.charAt(0).toUpperCase() + t.slice(1); };
  let cmpSig = null, cmpPop = null, cmpReveal = false, cmpPrev = {}, cmpPrevW = {};
  function cmpMotion(sig) {
    const wrap = $app.querySelector(".cmp-wrap");
    const fresh = sig !== cmpSig;
    const cells = [...$app.querySelectorAll(".cmp-board td[data-id]")];
    const now = {};
    const nowW = {};
    cells.forEach((td) => {
      const el = td.querySelector(".score-n"), bar = td.querySelector(".score-meter span");
      if (el) now[td.dataset.id] = +el.dataset.to;
      if (bar) nowW[td.dataset.id] = bar.style.width;
    });
    if (wrap && !reduceMotion()) {
      if (fresh) wrap.classList.add("cmp-enter");
      if (cmpReveal) wrap.classList.add("cmp-reveal");
      cells.forEach((td) => {
        const el = td.querySelector(".score-n"); if (!el) return;
        const to = +el.dataset.to, from = fresh ? 0 : cmpPrev[td.dataset.id];
        if (from == null || from === to) return;
        const t0 = performance.now(), dur = 520;
        el.textContent = from;
        const step = (t) => {
          if (!el.isConnected) return;
          const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(from + (to - from) * e);
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        if (!fresh) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
      });
      // The win meter slides from its old length to the new one (fresh line-ups grow in from CSS).
      if (!fresh) cells.forEach((td) => {
        const bar = td.querySelector(".score-meter span"), was = cmpPrevW[td.dataset.id];
        if (!bar || was == null || was === bar.style.width) return;
        const to = bar.style.width;
        bar.style.transition = "none"; bar.style.width = was; void bar.offsetWidth;
        bar.style.transition = ""; bar.style.width = to;
      });
    }
    if (window.matchMedia && window.matchMedia("(hover: hover)").matches) $app.querySelectorAll(".cmp-wrap").forEach((wrap) => {
      // Column spotlight: the cell's column index (1 to 4) goes on the wrapper; CSS tints that column.
      wrap.addEventListener("mouseover", (e) => {
        const c = e.target.closest && e.target.closest("td, th");
        const i = c && c.parentElement && !c.classList.contains("rowh") ? c.cellIndex : 0;
        if (i > 0) wrap.dataset.col = i; else delete wrap.dataset.col;
      });
      wrap.addEventListener("mouseleave", () => { delete wrap.dataset.col; });
    });
    cmpSig = sig; cmpPrev = now; cmpPrevW = nowW; cmpPop = null; cmpReveal = false;
  }
  // Phones: once the program header scrolls away, a slim bar of the names stays pinned under the top bar.
  let cmpPinObs = null;
  function pinCompareNames() {
    if (cmpPinObs) { cmpPinObs.disconnect(); cmpPinObs = null; }
    const pin = $app.querySelector(".cmp-pin"), headRow = $app.querySelector(".cmp-headrow");
    if (!pin || !headRow || !("IntersectionObserver" in window)) return;
    const bar = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--bar-h"), 10) || 0;
    cmpPinObs = new IntersectionObserver((es) => es.forEach((e) => pin.classList.toggle("show", !e.isIntersecting && e.boundingClientRect.top < bar)), { rootMargin: "-" + (bar + 36) + "px 0px 0px 0px" });
    cmpPinObs.observe(headRow);
  }

  // ---------- "The year" sections: daily life, internships & tracks, student stories ----------
  const DETAILS = (window.GYF_DETAILS && window.GYF_DETAILS.programs) || {};
  const STORIES = window.GYF_STORIES || {};
  const COST = window.GYF_COST || null;
  function infoSection(key, title, body, sub) {
    return acc(key, "<h2>" + esc(title) + "</h2>" + (sub ? '<span class="small muted acc-sub">' + sub + "</span>" : ""), body);
  }
  // The first thing on a program page: what stands out, and the facts most people decide on.
  function keyFeatures(p, nd) {
    const t = TIME[p.id], d = DETAILS[p.id] || {};
    const top = t ? TCATS.filter((c) => c[0] !== "other" && (t[c[0]] || 0) > 0).sort((x, y) => (t[y[0]] || 0) - (t[x[0]] || 0)).slice(0, 2) : [];
    const r = COST ? COST.compute(p, d, ps(p.id).cost) : null;
    const m = quiz().done ? matches().find((x) => x.p.id === p.id) : null;
    const listed = p.costUSD != null ? compactCost(p) + " tuition" : /[₪£]|NIS/.test(p.costText) ? compactCost(p) + " tuition" + (p.costText.indexOf("£") >= 0 ? ", priced in pounds" : ", priced in shekels") : "";
    const tile = (icon, label, value, sub, jump) =>
      "<" + (jump ? 'a href="#' + jump + '" data-jump="' + jump + '"' : "div") + ' class="kf-tile' + (jump ? " link" : "") + '"><span class="kf-txt"><span class="kf-label">' + label + '</span><span class="kf-value">' + value + "</span>" +
      (sub ? '<span class="kf-sub">' + sub + "</span>" : "") + "</span></" + (jump ? "a" : "div") + ">";
    const costTile = !r ? "" : tile("cost", "Real cost, estimated", r.tuitionKnown ? "$" + Math.round(r.net).toLocaleString("en-US") : "Price not published", r.tuitionKnown ? esc(listed || "Tuition") + (r.masa ? ", after the Masa grant" : "") + (r.flights ? ", with flights" : "") : "Ask the program", "sec-cost");
    // The price is one fact among the others, not the headline (it sits after where you'd live and the community).
    const tiles = [
      tile("cal", "Length", esc(p.length.split(" · ")[0].split(" (")[0]), p.semesterOption ? "Semester option" : "Full year"),
      tile("clock", "Next deadline", nd.kind === "date" ? fmtDate(nd.d.date, { month: "short", day: "numeric" }) : nd.kind === "rolling" ? "Rolling" : "Not posted",
        nd.kind === "date" ? esc(nd.d.label) + " " + countdown(nd.d.date) : nd.kind === "rolling" ? "Apply early, it can fill" : "Confirm with the program", "sec-deadlines"),
      tile("pin", "Where you live", esc(p.base.split(" (")[0]), ""),
      tile("candle", "Community", esc(L.orientation[p.orientation]), esc(L.gender[p.gender])),
      costTile,
      tile("users", "Israeli peers", esc(L.israeliPeers[p.israeliPeers]), ""),
      tile("check", "College credit", p.credit === true ? "Yes" : p.credit === false ? "No" : "Not researched", ""),
      top.length ? tile("work", "Most of the week", top.map((c) => esc(c[1]) + " " + tVal(t, c[0])).join(", "), "hours a week", "sec-time") : "",
      m && m.pct != null ? tile("heart", "Your match", m.pct + "%", "from your quiz answers") : "",
    ].join("");
    const picked = quiz().answers.field || [];
    const fields = Object.keys(p.fields || {});
    return '<section class="card kf" id="key-features"><h2 class="kf-title">Key features</h2>' +
      (p.audience ? '<div class="callout warn kf-aud"><span aria-hidden="true">' + I("users") + '</span><div><strong>Who it\'s for:</strong> ' + esc(p.audience) + "</div></div>" : "") +
      '<div class="kf-grid">' +
      '<div class="kf-left"><p class="kf-blurb">' + esc(p.blurb) + "</p>" +
      (p.highlights && p.highlights.length ? '<ul class="kf-points">' + p.highlights.map((h) => "<li>" + esc(h) + "</li>").join("") + "</ul>" : "") +
      (fields.length ? '<div class="kf-fields"><span class="kf-label">What you can do here</span><div class="chips">' + fields.map((k) => '<span class="chip' + (picked.indexOf(k) >= 0 ? " ok" : "") + '">' + (picked.indexOf(k) >= 0 ? "✓ " : "") + esc(L.field[k][1]) + "</span>").join("") + "</div></div>" : "") +
      "</div>" +
      '<div class="kf-tiles">' + tiles + "</div></div></section>";
  }
  // Turn a details paragraph into bullets: schedules split on " · " (times in bold), prose by sentence and semicolon.
  function bulletList(t) {
    if (t.indexOf(" · ") >= 0) {
      return '<ul class="life-list sched">' + t.split(" · ").map((x) => {
        x = x.trim().replace(/\.$/, "");
        const m = /^(\d{1,2}:\d{2}(?:[–-]\d{1,2}:\d{2})?)\s+(.*)$/.exec(x);
        return "<li>" + (m ? '<strong class="t">' + esc(m[1]) + "</strong> <span>" + esc(m[2]) + "</span>" : '<span class="t"></span><span>' + esc(x.charAt(0).toUpperCase() + x.slice(1)) + "</span>") + "</li>";
      }).join("") + "</ul>";
    }
    const parts = t.split(/(?<=[.!?])\s+(?=[A-Z0-9₪$£"“'(])|;\s+/).map((x) => x.trim()).filter(Boolean);
    return '<ul class="life-list">' + parts.map((x) => {
      x = x.charAt(0).toUpperCase() + x.slice(1);
      if (!/[.!?)”"]$/.test(x)) x += ".";
      return "<li>" + esc(x) + "</li>";
    }).join("") + "</ul>";
  }
  function yearSections(p) {
    const d = DETAILS[p.id] || {};
    const out = [];
    const ts = timeSection(p);
    if (ts) out.push(ts);
    const life = [["users", "Who's there", d.people], ["cal", "A typical week", d.week], ["clock", "A typical day", d.day], ["home", "Housing", d.housing], ["meals", "Meals", d.meals],
      ["candle", "Shabbat & holidays", d.shabbat], ["map", "Trips & travel", d.trips], ["users", "Staff & support", d.staff], ["check", "Included in the price", d.included]].filter((x) => x[2]);
    // Files the program sent us (schedules, catalogs, brochures): ours are served from programs/<id>/, others link out.
    const dl = (d.downloads || []).filter((x) => x && x.url && x.label);
    if (life.length || dl.length) out.push(["life", "Daily life", (life.length ? '<div class="life-grid">' + life.map((x) =>
      '<div class="life-item"><span class="life-ic">' + I(x[0]) + "</span><div><h4>" + x[1] + "</h4>" + bulletList(x[2]) + "</div></div>").join("") + "</div>" : "") +
      (dl.length ? '<div class="dl-files"><h4>From the program</h4><ul>' + dl.map((x) => {
        const ext = /^https?:/.test(x.url);
        return '<li><a class="btn sm" href="' + esc(x.url) + '"' + (ext ? ' target="_blank" rel="noopener"' : " download") + ">" + I("download") + " " + esc(x.label) + (ext ? " ↗" : "") + "</a>" +
          (x.note ? ' <span class="small muted">' + esc(x.note) + "</span>" : "") + "</li>";
      }).join("") + "</ul></div>" : "")]);
    if (COST) out.push(["cost", "Real cost", COST.render(p, d, ps(p.id).cost, { esc, I })]);
    const it = d.internships, tracks = d.tracks || [];
    if ((it && it.offered) || tracks.length) {
      const title = it && it.offered && tracks.length ? "Internships & tracks" : it && it.offered ? "Internships" : "Tracks";
      out.push(["tracks", title,
        (it && it.offered
          ? '<div class="intern"><h4>' + I("work") + " How internships work</h4>" + (it.how ? "<p>" + esc(it.how) + "</p>" : "") +
            (it.hours ? '<p class="small"><strong>Time:</strong> ' + esc(it.hours) + "</p>" : "") +
            (it.sectors && it.sectors.length ? '<div class="chips" style="margin-top:8px">' + it.sectors.map((x) => '<span class="chip">' + esc(x) + "</span>").join("") + "</div>" : "") + "</div>"
          : "") +
        (tracks.length ? '<div class="track-grid">' + tracks.map((t) => '<div class="track"><h4>' + esc(t.name) + "</h4>" + (t.desc ? "<p>" + esc(t.desc) + "</p>" : "") + "</div>").join("") + "</div>" : "")]);
    }
    const st = STORIES[p.id] || {}, tm = st.testimonials || [], ct = st.contacts || [];
    out.push(["stories", "Student stories",
      (tm.length ? '<div class="quotes">' + tm.map((q) => '<figure class="quote">' + I("quote") + "<blockquote>" + esc(q.quote) + "</blockquote><figcaption>" + esc([q.name, q.year, q.school].filter(Boolean).join(" · ")) + "</figcaption></figure>").join("") + "</div>"
        : '<div class="placeholder">' + I("quote") + "<div><strong>Testimonials coming soon</strong><p class=\"small muted\">We're collecting short write-ups from students who did " + esc(p.short.length > 4 ? p.name : p.name) + ".</p></div></div>") +
      '<h4 class="contacts-h">Talk to someone who went</h4>' +
      (ct.length ? '<div class="contacts">' + ct.map((c) => '<div class="contact"><div><strong>' + esc(c.name) + "</strong>" + (c.role ? '<div class="small muted">' + esc(c.role) + "</div>" : "") + (c.note ? '<p class="small">' + esc(c.note) + "</p>" : "") + "</div>" +
          (c.email ? '<a class="btn sm" href="mailto:' + esc(c.email) + '">' + I("mail") + " Email</a>" : "") + "</div>").join("") + "</div>"
        : "") +
      // In place of the old "No one has signed up yet" line: the same Offer to talk button as the card above.
      '<div class="ott-stories"><p class="small muted">Did you do ' + esc(p.name) + "? Offer to talk to students who are thinking about it. We check every offer before it goes on this page.</p>" +
      HELP.offerToTalkButton({ program: p.name, id: p.id }) + "</div>",
      // Right above the section (always visible, not folded inside it): alumni offer to talk to students.
      // An admin checks each offer before the person is added under "Talk to someone who went".
      HELP.alumni({ id: p.id, name: p.name })]);
    return out;
  }

  function renderDetail(p) {
    const s = ps(p.id);
    const a = p.app;
    const saved = !!state.saved[p.id];
    const pr = progress(p);
    const nd = nextDeadline(p);

    // ---- 1. Deadlines
    const dlBody =
      (a.rolling ? '<div class="callout warn" style="margin-bottom:12px"><span aria-hidden="true">' + I("alert") + '</span><div><strong>Rolling admissions.</strong> Spots go to complete applications as they arrive, and popular programs can fill months before any posted date. Apply as early as you can.</div></div>' : "") +
      (a.deadlines.length
        ? '<div class="rows">' + a.deadlines.map((d) =>
            '<div class="row date-row"><div class="when">' + (d.date ? fmtDate(d.date) : '<span class="muted">' + (d.type === "rolling" ? "No fixed date" : "Date not posted") + "</span>") + '</div><div class="grow"><div class="title">' + esc(d.label) + ' <span class="pill ' + d.type + '">' + esc(d.type === "other" ? "Other" : d.type) + "</span></div>" +
            (d.note ? '<div class="sub">' + esc(d.note) + "</div>" : "") + "</div>" + (d.date ? countdown(d.date) : "") + "</div>"
          ).join("") + "</div>"
        : unknown("No deadlines published yet. Check the program site, and treat it as rolling until you hear otherwise."));
    const dlBadge = a.deadlines.some((d) => d.date) ? badge("verified") : a.rolling ? badge("none", "No fixed deadline") : a.deadlines.length ? badge("partial") : badge("missing");
    const noAppFee = /^(free|\$0)\b|^none\.?$/i.test(a.fees.application || "");

    // ---- 2. Portal
    const portalUrl = a.portal.url || s.portalUrl;
    const portalBody =
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px">' +
      (portalUrl ? '<a class="btn primary" href="' + esc(portalUrl) + '" target="_blank" rel="noopener">Open ' + esc(a.portal.label) + " ↗</a>" : '<span class="muted">Portal link not published.</span>') +
      "</div>" +
      // The program's office or admissions email, when its own site lists one.
      (p.contact ? '<p class="small muted app-contact" style="margin:-4px 0 14px">Questions for the program: <a href="mailto:' + esc(p.contact) + '">' + esc(p.contact) + "</a></p>" : "") +
      (!a.portal.url ? '<label class="field" style="margin-bottom:14px">Your portal link<input class="input" type="url" placeholder="https://…" value="' + esc(s.portalUrl || "") + '"' + bindAttr(["portalUrl"]) + "></label>" : "") +
      '<div class="rows">' +
      allParts(p).map((n, i) => {
        const extraIdx = i - a.portal.parts.length;
        return '<div class="row"><div class="grow title">' + esc(n) + "</div>" + statusSelect(["parts", n], s.parts[n], PART_STATUS, "p", n + " status") +
          (extraIdx >= 0 ? '<button class="btn ghost sm" data-act="del-part" data-i="' + extraIdx + '" aria-label="Remove ' + esc(n) + '">✕</button>' : "") + "</div>";
      }).join("") +
      '</div><div class="inline-form"><input class="input" id="np-name" placeholder="Add a part (e.g. transcript upload)" aria-label="New application part"><button class="btn sm" data-act="add-part">Add part</button></div>';

    // ---- 3. Essays
    const essayRows = a.essays.items.map((e, i) =>
      '<div class="row" style="align-items:flex-start"><div class="grow"><div class="prompt"><q>' + esc(e.prompt) + '</q><br><span class="limit">' + esc(e.limit || "No limit stated") + "</span></div></div>" +
      statusSelect(["essays", i], s.essays[i], PART_STATUS, "p", "Essay " + (i + 1) + " status") + "</div>"
    ).concat(s.customEssays.map((e, i) =>
      '<div class="row" style="align-items:flex-start"><div class="grow"><div class="prompt"><q>' + esc(e.prompt) + '</q><br><span class="limit">' + esc(e.limit || "No limit entered") + '</span> <span class="small muted">· added by you</span></div></div>' +
      statusSelect(["customEssays", i, "status"], e.status, PART_STATUS, "p", "Prompt status") +
      '<button class="btn ghost sm" data-act="del-essay" data-i="' + i + '" aria-label="Remove prompt">✕</button></div>'
    ));
    const essaysBody =
      (a.essays.verified ? '<p class="note" style="margin:0 0 12px">' + esc(a.essays.note) + "</p>" : '<div class="callout info" style="margin-bottom:12px"><span aria-hidden="true">ℹ</span><div>' + esc(a.essays.note) + " Paste each prompt below exactly as written so you can track it here.</div></div>") +
      (essayRows.length ? '<div class="rows">' + essayRows.join("") + "</div>" : "") +
      '<div class="inline-form"><input class="input" id="ce-prompt" placeholder="Paste a prompt word for word" aria-label="Essay prompt"><input class="input" id="ce-limit" placeholder="Word limit" style="flex:0 1 140px" aria-label="Word limit"><button class="btn sm" data-act="add-essay">Add prompt</button></div>';

    // ---- 4. Interview
    const iv = a.interview;
    const interviewBody =
      '<div class="kv" style="margin-bottom:12px"><div><div class="k">Interview</div><div class="v">' + (iv.required === true ? "Yes" : iv.required === false ? "No" : iv.required === "case" ? "Case by case" : "Not stated") + "</div></div>" +
      '<div style="grid-column:span 2"><div class="k">Format</div><div class="v" style="font-weight:500">' + esc(iv.format || iv.note || "Not published") + "</div></div></div>" +
      '<div class="form-grid"><label class="field">Your interview date<input class="input" type="date" value="' + esc(s.interviewDate || "") + '"' + bindAttr(["interviewDate"]) + "></label></div>" +
      '<label class="field" style="margin-top:10px">Prep notes<textarea class="textarea" placeholder="Why this program? What do you want to ask them? Stories to tell…"' + bindAttr(["interviewNotes"]) + ">" + esc(s.interviewNotes || "") + "</textarea></label>";

    // ---- 5. Recommendations
    const rc = a.recs;
    const recsBody =
      '<div class="kv" style="margin-bottom:12px"><div><div class="k">How many</div><div class="v">' + (rc.count != null ? rc.count : "Not stated") + "</div></div>" +
      '<div style="grid-column:span 2"><div class="k">From whom</div><div class="v" style="font-weight:500">' + esc(rc.from || rc.note || "Not published") + "</div></div></div>" +
      (s.recs.length
        ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Recommender</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>' +
          s.recs.map((r, i) =>
            '<tr><td><input class="input" placeholder="Name" aria-label="Recommender name" value="' + esc(r.name || "") + '"' + bindAttr(["recs", i, "name"]) + "></td>" +
            '<td><input class="input" placeholder="e.g. Tanakh teacher" aria-label="Recommender role" value="' + esc(r.role || "") + '"' + bindAttr(["recs", i, "role"]) + "></td>" +
            "<td>" + statusSelect(["recs", i, "status"], r.status, REC_STATUS, "p", "Recommendation status") + "</td>" +
            '<td><button class="btn ghost sm" data-act="del-rec" data-i="' + i + '" aria-label="Remove recommender">✕</button></td></tr>'
          ).join("") + "</tbody></table></div>"
        : "") +
      '<div class="inline-form"><button class="btn sm" data-act="add-rec">+ Add recommender</button></div>';

    // ---- 6. Documents
    const passportItem = (d) => {
      let check = "";
      if (s.passportExpiry && !p.endDate) {
        check = '<div class="callout warn small" style="margin-top:6px">' + I("alert") + " This program hasn't published its end date. Keep your passport valid at least 6 months past the end of the year.</div>";
      } else if (s.passportExpiry) {
        const end = parseDate(p.endDate);
        const need = new Date(end.getFullYear(), end.getMonth() + 6, end.getDate());
        const exp = parseDate(s.passportExpiry);
        check = exp && exp >= need
          ? '<div class="callout ok small" style="margin-top:6px">✓ Valid through ' + fmtDate(need) + ", 6 months past the program's approximate end (" + fmtDate(end) + ").</div>"
          : '<div class="callout bad small" style="margin-top:6px">' + I("alert") + ' Renew before you apply for the visa. It should stay valid until at least ' + fmtDate(need) + ", 6 months past the program's approximate end.</div>";
      }
      return '<label class="field" style="margin-top:6px;max-width:260px">Passport expiration date<input class="input" type="date" value="' + esc(s.passportExpiry || "") + '"' + bindAttr(["passportExpiry"]) + "></label>" + check;
    };
    const docsBody = p.app.documents.map((d) =>
      '<div class="doc-check"><input type="checkbox" id="doc-' + esc(d.name) + '"' + (s.docs[d.name] ? " checked" : "") + bindAttr(["docs", d.name]) + '><div class="grow"><label for="doc-' + esc(d.name) + '" class="title" style="font-weight:600;cursor:pointer">' + esc(d.name) + '</label><div class="sub muted small">' + esc(d.note) + "</div>" +
      (d.isPassport ? passportItem(d) : "") + "</div></div>"
    ).join("");

    // ---- 7. Fees
    const fe = a.fees;
    const feesBody =
      '<div class="kv"><div><div class="k">Application fee</div><div class="v">' + esc(fe.application || "Not published") + "</div></div>" +
      '<div><div class="k">Deposit</div><div class="v">' + esc(fe.deposit || "Not published") + "</div></div>" +
      '<div><div class="k">Deposit deadline</div><div class="v">' + (fe.depositDeadline ? fmtDate(fe.depositDeadline) + " " + countdown(fe.depositDeadline) : "Not published") + "</div></div></div>" +
      (fe.note ? '<p class="note">' + esc(fe.note) + "</p>" : "") +
      '<label class="check" style="margin-top:12px"><input type="checkbox"' + (s.feePaid ? " checked" : "") + bindAttr(["feePaid"]) + "> Application fee paid</label>" +
      '<label class="check"><input type="checkbox"' + (s.depositPaid ? " checked" : "") + bindAttr(["depositPaid"]) + "> Deposit paid</label>";

    // ---- 8. Aid
    const aid = aidItems(p);
    const aidBody =
      '<div class="rows">' + aid.map((it) =>
        '<div class="row" style="align-items:flex-start"><div class="grow"><div class="title">' + esc(it.name) + ' <span class="chip">' + it.kind + "</span></div>" +
        (it.amount ? '<div class="sub">Amount: ' + esc(it.amount) + "</div>" : "") +
        (it.deadline ? '<div class="sub">Deadline: ' + esc(it.deadline) + "</div>" : "") +
        (it.url ? '<div class="sub"><a href="' + esc(it.url) + '" target="_blank" rel="noopener">Details ↗</a></div>' : "") +
        "</div>" + statusSelect(["aid", it.key], s.aid[it.key], AID_STATUS, "p", it.name + " status") + "</div>"
      ).join("") + "</div>" +
      (!a.aid.program.length ? '<p class="note">This program has not published its own scholarships. Ask admissions directly.</p>' : "");

    // ---- 9. Visa
    const visaBody =
      '<div class="cols-2"><div class="col-box"><h4>Program handles</h4><p>' + esc(a.visa.program) + '</p></div><div class="col-box"><h4>You file</h4><p>' + esc(a.visa.student) + "</p></div></div>" +
      '<div class="callout warn" style="margin-top:12px"><span aria-hidden="true">' + I("alert") + '</span><div><strong>Dual citizens / children of Israelis:</strong> ' + esc(a.visa.dualCitizen) + "</div></div>" +
      '<label class="check" style="margin-top:12px"><input type="checkbox"' + (s.visaDone ? " checked" : "") + bindAttr(["visaDone"]) + "> My visa (or Israeli passport and army-status paperwork) is sorted</label>";

    // ---- 10. College deferral (shared across programs)
    const conflicts = p.credit === true
      ? state.colleges.map((c) => collegeInfo(c.name)).filter((ci) => ci && ci.creditLevel === "none")
      : [];
    const defBody =
      '<ul class="plain small">' + (a.deferral || []).concat(D.deferralGuidance).map((g) => "<li>" + esc(g) + "</li>").join("") + "</ul>" +
      (conflicts.length
        ? '<div class="callout bad" style="margin-top:12px"><span aria-hidden="true">' + I("alert") + '</span><div><strong>Credit conflict:</strong> this program offers college credit, but ' +
          conflicts.map((c) => esc(c.name)).join(", ") + " " + (conflicts.length > 1 ? "don't" : "doesn't") +
          " allow credit-bearing study during a deferral. Skip the credit option or ask the college before you enroll.</div></div>"
        : "") +
      '<p class="small" style="margin-top:12px"><a href="#/colleges">Every college\'s gap year policy</a></p>' +
      (state.colleges.length
        ? '<div class="table-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>College</th><th>Gap year policy</th><th>Request deferral by</th><th>Status</th><th></th></tr></thead><tbody>' +
          state.colleges.map((c, i) => {
            const ci = collegeInfo(c.name);
            return '<tr><td><input class="input" placeholder="College" aria-label="College name" list="college-list" value="' + esc(c.name || "") + '"' + bindAttr(["colleges", i, "name"], "g") + ">" +
              (ci ? '<div style="margin-top:4px">' + deferBadge(ci) + " " + creditBadge(ci) + ' <a class="small" href="' + esc(ci.source) + '" target="_blank" rel="noopener">source ↗</a></div>' : "") + "</td>" +
              '<td><input class="input" placeholder="e.g. Allowed; no outside credit" aria-label="Gap year policy" value="' + esc(c.policy || "") + '"' + bindAttr(["colleges", i, "policy"], "g") + "></td>" +
              '<td><input class="input" type="date" aria-label="Deferral request deadline" value="' + esc(c.deadline || "") + '"' + bindAttr(["colleges", i, "deadline"], "g") + ">" + (c.deadline ? " " + countdown(c.deadline) : "") + "</td>" +
              "<td>" + statusSelect(["colleges", i, "status"], c.status, DEFER_STATUS, "g", "Deferral status") + "</td>" +
              '<td><button class="btn ghost sm" data-act="del-college" data-i="' + i + '" aria-label="Remove college">✕</button></td></tr>';
          }).join("") + "</tbody></table></div>"
        : "") +
      '<datalist id="college-list">' + COLLEGES.colleges.map((c) => '<option value="' + esc(c.name) + '">').join("") + "</datalist>" +
      '<div class="inline-form"><input class="input" id="new-college" list="college-list" placeholder="Start typing a college (e.g. Tufts)" aria-label="Add a college">' +
      '<button class="btn sm" data-act="add-college">+ Add college</button></div>';

    // ---- 11. Decision
    const dc = a.decision;
    const decisionBody =
      '<div class="form-grid">' +
      '<label class="field">Decision release' + (dc.release || dc.releaseText ? '<div class="v" style="color:var(--text)">' + (dc.release ? fmtDate(dc.release) : esc(dc.releaseText)) + "</div>" : '<input class="input" type="date" value="' + esc(s.release || "") + '"' + bindAttr(["release"]) + ">") + "</label>" +
      '<label class="field">Your result' + statusSelect(["result"], s.result, RESULT_STATUS, "p", "Your result") + "</label>" +
      '<label class="field">Commit deadline<input class="input" type="date" value="' + esc(s.commit || dc.commit || "") + '"' + bindAttr(["commit"]) + "></label></div>" +
      (dc.note ? '<p class="note">' + esc(dc.note) + "</p>" : "") +
      '<label class="check" style="margin-top:12px"><input type="checkbox"' + (s.committed ? " checked" : "") + bindAttr(["committed"]) + "> I've committed to this program</label>";

    const sections = [
      [dlBadge, dlBody],
      [a.portal.url ? badge("verified") : badge("missing"), portalBody],
      [a.essays.verified ? (a.essays.items.length ? badge("verified", "Verbatim") : badge("none", a.essays.label || "No essay")) : badge("missing"), essaysBody],
      [iv.required === false ? badge("none", "No interview") : iv.required != null ? badge("verified") : badge("missing"), interviewBody],
      [rc.count === 0 ? badge("none", "No recommendations") : rc.count != null ? badge("verified") : badge("missing"), recsBody],
      [badge("neutral", "Standard checklist"), docsBody],
      [noAppFee ? badge("none", "No application fee") : fe.application && fe.deposit ? badge("verified") : fe.application || fe.deposit ? badge("partial") : badge("missing"), feesBody],
      [a.aid.program.length ? badge("verified") : badge("partial"), aidBody],
      [badge("neutral", "Masa A/2"), visaBody],
      [badge("neutral", "Your colleges"), defBody],
      [dc.release || dc.releaseText ? badge("verified") : dc.note ? badge("partial") : badge("missing"), decisionBody],
    ];

    accFor = p.id;
    const missing = programMissing(p);
    const yearSecs = yearSections(p);
    const costSec = yearSecs.find((x) => x[0] === "cost"), yearOnly = yearSecs.filter((x) => x[0] !== "cost");
    const det = DETAILS[p.id];
    const allSources = p.sources.concat(det && det.sources ? det.sources.filter((u) => p.sources.indexOf(u) < 0) : []);
    // ---- Sidebar: progress, checklist, timeline, sources
    const status = sectionStatus(p);
    const tl = [];
    a.deadlines.forEach((d) => d.date && tl.push({ date: d.date, what: d.label }));
    if (a.fees.depositDeadline && !a.deadlines.some((d) => d.date === a.fees.depositDeadline)) tl.push({ date: a.fees.depositDeadline, what: "Deposit due" });
    if (s.interviewDate) tl.push({ date: s.interviewDate, what: "Your interview" });
    if (dc.release || s.release) tl.push({ date: dc.release || s.release, what: "Decision release" });
    if (s.commit || dc.commit) tl.push({ date: s.commit || dc.commit, what: "Commit deadline" });
    state.colleges.forEach((c) => c.deadline && tl.push({ date: c.deadline, what: "Deferral request: " + (c.name || "college") }));
    tl.sort((x, y) => (x.date < y.date ? -1 : 1));
    const R = 26, C = 2 * Math.PI * R;
    const ring =
      '<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="' + R + '" fill="none" stroke="var(--surface-2)" stroke-width="7"/>' +
      '<circle cx="32" cy="32" r="' + R + '" fill="none" stroke="var(--ok)" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - pr.pct / 100)).toFixed(1) + '" transform="rotate(-90 32 32)"/></svg>';

    $app.innerHTML =
      '<a class="back" href="' + ({ list: "#/my-list", finder: "#/browse", results: "#/results" }[lastListView] || "#/swipe") + '">← ' + ({ list: "Saved programs", finder: "All programs", results: "Your top 3" }[lastListView] || "Back to swiping") + "</a>" +
      // The whole photo shows, never cropped; a blurred copy of it fills any space beside a tall photo.
      (p.photo ? photoBox(p, "detail-banner", '<img class="ph-fill" src="' + esc(p.photo) + '" alt="" aria-hidden="true" referrerpolicy="no-referrer" data-fill="1">') : "") +
      '<header class="card school-head' + (p.photo ? " with-banner" : "") + '">' + (p.logo || !p.photo ? '<span class="logo o-' + p.orientation + (p.logo ? " has-logo-img" : "") + '">' + (p.logo ? '<img src="' + esc(p.logo) + '" alt="' + esc(p.name) + ' logo" referrerpolicy="no-referrer" data-fallback="1">' : esc(p.short)) + "</span>" : "") + '<div class="info"><h1>' + esc(p.name) + "</h1>" +
      (p.audienceTag ? '<p class="aud-tag">' + I("users") + " " + esc(p.audienceTag) + "</p>" : "") +
      '<p class="muted">' + (p.operator && p.name.toLowerCase().indexOf(p.operator.toLowerCase()) < 0 ? esc(p.operator) + ", " : "") + esc(p.base) + "</p>" +
      '<div class="chips">' + typeBadge(p) + '<span class="chip accent">' + esc(L.orientation[p.orientation]) + '</span><span class="chip">' + esc(L.gender[p.gender]) + '</span><span class="chip">' + esc(L.israeliPeers[p.israeliPeers]) + "</span>" +
      (p.credit ? '<span class="chip">College credit</span>' : "") + (p.semesterOption ? '<span class="chip">Semester option</span>' : "") + "</div>" +
      (allSources.length ? '<a class="src-line" href="#sources" data-jump="sources">' + I("check") + " Facts from " + allSources.length + " source" + (allSources.length === 1 ? "" : "s") + ", checked " + fmtDate(checkedOn(p.id), { month: "short", day: "numeric" }) + "</a>" : "") + "</div>" +
      '<div class="actions"><button class="btn' + (saved ? "" : " primary") + '" data-act="save" data-id="' + p.id + '" aria-pressed="' + saved + '">' + (saved ? I("heart", true) + " On my list" : I("heart") + " Add to my list") + "</button>" +
      '<button class="btn" data-act="cmp-add" data-id="' + p.id + '">Compare</button>' +
      shareBtn("#/program/" + p.id, p.name, "Share") +
      '<a class="btn" href="' + esc(p.website) + '" target="_blank" rel="noopener">' + (p.websiteLabel ? esc(p.websiteLabel) : "Official website") + " ↗</a></div></header>" +
      keyFeatures(p, nd) +
      '<nav class="tabs acc-nav" aria-label="Page sections"><a href="#key-features" data-jump="key-features">Key features</a><a href="#grp-about" data-jump="grp-about">About</a>' +
      (yearOnly.length ? '<a href="#grp-year" data-jump="grp-year">The year</a>' : "") + (costSec ? '<a href="#sec-cost" data-jump="sec-cost">Real cost</a>' : "") +
      '<a href="#grp-app" data-jump="grp-app">Application</a><button class="btn ghost sm acc-all" data-act="acc-all" type="button">Open all</button></nav>' +
      '<div class="detail"><div class="sections">' +
      '<h2 class="group-h" id="grp-about">About the program</h2>' +
      acc("overview", "<h2>Overview</h2>",
      (p.audience ? '<div class="callout warn" style="margin-bottom:12px"><span aria-hidden="true">' + I("users") + '</span><div><strong>Who it\'s for:</strong> ' + esc(p.audience) + "</div></div>" : "") +
      "<p>" + esc(p.blurb) + "</p>" +
      // A program's own description, when it sent us one: shown as written, credited to the program.
      (p.about && p.about.length ? '<div class="in-their-words"><h3>In ' + esc(p.aboutSource || p.operator) + "\u2019s words</h3>" + p.about.map((x) => "<p>" + esc(x) + "</p>").join("") + "</div>" : "") +
      '<div class="facts"><div class="fact"><div class="k">Community</div><div class="v">' + esc(L.orientation[p.orientation]) + '</div></div><div class="fact"><div class="k">Where</div><div class="v">' + esc(p.base) + "</div></div>" +
      '<div class="fact"><div class="k">Tuition</div><div class="v">' + esc(p.costText) + '</div></div><div class="fact"><div class="k">Focus</div><div class="v">' + esc(p.focus.map((f) => L.focus[f]).join(", ")) + "</div></div>" +
      '<div class="fact"><div class="k">College credit</div><div class="v">' + (p.credit === true ? "Yes" : p.credit === false ? "No" : "Not researched") + '</div></div><div class="fact"><div class="k">Israeli peers</div><div class="v">' + esc(L.israeliPeers[p.israeliPeers]) + "</div></div>" +
      '<div class="fact"><div class="k">Website</div><div class="v"><a href="' + esc(p.website) + '" target="_blank" rel="noopener">' + esc(p.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) + " ↗</a></div></div></div>" + fieldsBox(p) + ratingsBox(p)) +
      (yearOnly.length ? '<h2 class="group-h" id="grp-year">The year</h2>' + yearOnly.map((x) => (x[3] || "") + infoSection(x[0], x[1], x[2])).join("") : "") +
      (costSec ? '<h2 class="group-h" id="grp-cost">Cost</h2>' + infoSection(costSec[0], costSec[1], costSec[2]) : "") +
      '<h2 class="group-h" id="grp-app">Application</h2>' +
      sections.map((x, i) => section(i, SECTIONS[i][0], SECTIONS[i][1], x[0], x[1] + (ASK_FOR[SECTIONS[i][0]] && missing.indexOf(ASK_FOR[SECTIONS[i][0]]) >= 0 ? '<p class="hb-ask-row">' + HELP.ask(ASK_FOR[SECTIONS[i][0]]) + "</p>" : ""))).join("") +
      (missing.length ? HELP.box({ type: "program", id: p.id, name: p.name, missing: missing }) : "") +
      "</div>" +
      '<aside class="side">' +
      '<div class="card"><div class="ring">' + ring + '<div><div class="big">' + pr.pct + '%</div><div class="small muted">' + (pr.done % 1 ? pr.done.toFixed(1) : pr.done) + " of " + pr.total + " items done</div></div></div></div>" +
      COMM.programCard(p) +
      '<div class="card"><h3>Checklist</h3><div class="toc route">' + SECTIONS.map((x) => {
        const v = status[x[0]];
        const end = x[0] === "decision";
        return '<a class="rt rt-' + (v || "info") + (end ? " rt-end" : "") + '" href="#sec-' + x[0] + '" data-jump="sec-' + x[0] + '"><span class="rt-stop" aria-hidden="true">' + (end ? I("flag", v === "done") : v === "done" ? I("check") : "") + "</span><span>" + x[1] + "</span>" +
          (v === "done" || v === "some" ? '<span class="rt-state">' + (v === "done" ? "Done" : "Started") + "</span>" : "") + "</a>";
      }).join("") + "</div></div>" +
      '<div class="card"><h3>Key dates</h3>' + (tl.length ? '<div class="timeline">' + tl.map((t) =>
        '<div class="tl-item' + (daysUntil(t.date) < 0 ? " past" : "") + '"><div class="tl-date">' + fmtDate(t.date, { month: "short", day: "numeric" }) + '</div><div class="tl-what">' + esc(t.what) + "<br>" + countdown(t.date) + "</div></div>"
      ).join("") + "</div>" : '<p class="small muted">No dates yet.</p>') + "</div>" +
      '<div class="card" id="sources"><h3>Sources</h3><p class="small muted">Checked ' + fmtDate(checkedOn(p.id)) + ".</p><div class=\"sources\">" +
      allSources.map((u) => (/^https?:\/\//.test(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\/(www\.)?/, "")) + "</a>" : '<span class="src-text">' + esc(u) + "</span>")).join("") + "</div></div>" +
      "</aside></div>";
  }

  // ---------- My list ----------
  // A small logo when the program has one (white logos sit on the dark panel); otherwise its initials.
  // If the image fails to load, the fallback handler puts the initials back.
  function listLogo(p) {
    return p.logo
      ? '<span class="logo sm has-logo-img o-' + p.orientation + '" data-short="' + esc(p.short) + '"><img src="' + esc(p.logo) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="1"></span>'
      : '<span class="logo sm o-' + p.orientation + '">' + esc(p.short) + "</span>";
  }
  // ---------- Saved list: your own order, select and remove ----------
  // The order is kept in state.listOrder (saved with the account); programs saved later go to the end.
  // Drag a row by its handle (or focus the handle and use the arrow keys) to move it. Select picks several
  // to remove at once, with Undo.
  let listSelecting = false, listPicked = {};
  function listInOrder() {
    const ids = Object.keys(state.saved).filter((k) => state.saved[k] && byId[k]);
    const have = new Set(ids);
    const ord = (state.listOrder || []).filter((id, i, a) => have.has(id) && a.indexOf(id) === i);
    ids.forEach((id) => { if (ord.indexOf(id) < 0) ord.push(id); });
    return ord.map((id) => byId[id]);
  }
  // Pin-item's glide: note where each row is, redraw, then slide every row from its old place to its new
  // one (240ms, no overshoot). The group labels fade in.
  function flipRows(redraw) {
    const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const was = {};
    $app.querySelectorAll(".list-table tr[data-id]").forEach((r) => { was[r.dataset.id] = r.getBoundingClientRect().top; });
    const hadGroups = !!$app.querySelector(".list-table .l-grp");
    redraw();
    if (reduce) return;
    $app.querySelectorAll(".list-table tr[data-id]").forEach((r) => {
      const dy = was[r.dataset.id] != null ? was[r.dataset.id] - r.getBoundingClientRect().top : 0;
      if (!dy) return;
      r.style.transition = "none"; r.style.transform = "translateY(" + dy + "px)";
      void r.offsetHeight;
      r.style.transition = "transform .24s cubic-bezier(.2, .8, .2, 1)"; r.style.transform = "";
      r.addEventListener("transitionend", () => { r.style.transition = ""; }, { once: true });
    });
    if (!hadGroups) $app.querySelectorAll(".list-table .l-grp").forEach((g) => g.classList.add("l-grp-in"));
  }
  const LIST_SORTS = [["mine", "Your order"], ["deadline", "Next deadline"], ["name", "Name"]];
  function renderList() {
    const sort = state.listSort || "mine";
    let list = listInOrder();
    if (sort === "deadline") {
      const k = (p) => { const nd = nextDeadline(p); return nd.kind === "date" ? nd.d.date : "9999"; };
      list = list.slice().sort((a, b) => (k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0));
    } else if (sort === "name") list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    // Pinned programs (pin-item) stay at the top in their own group, in the same order as the rest.
    const pins = state.pinned || {};
    const pinned = list.filter((p) => pins[p.id]), rest = list.filter((p) => !pins[p.id]);
    list = pinned.concat(rest);
    Object.keys(listPicked).forEach((id) => { if (!state.saved[id]) delete listPicked[id]; });
    if (!list.length) listSelecting = false;
    const canMove = sort === "mine" && !listSelecting && list.length > 1;
    const picked = list.filter((p) => listPicked[p.id]).length;
    const resultLabel = (v) => (RESULT_STATUS.find((r) => r[0] === (v || "")) || RESULT_STATUS[0])[1];
    const groups = (pinned.length ? [{ pin: true, items: pinned }] : []).concat(rest.length ? [{ pin: false, items: rest }] : []);
    const lead = listSelecting
      ? '<th class="l-lead"><input type="checkbox" data-l="all" aria-label="Select all"' + (picked && picked === list.length ? " checked" : "") + "></th>"
      : canMove ? '<th class="l-lead"><span class="sr-only">Move</span></th>' : "";
    const cols = 5 + (lead ? 1 : 0);
    $app.innerHTML =
      '<section class="list-page">' +
      '<div class="hero-intro list-head"><div><h1>Saved programs</h1></div>' +
      (list.length ? '<div class="list-tools">' +
        '<label class="list-sort"><span class="sr-only">Order</span><select class="input" data-l="sort">' +
        LIST_SORTS.map((o) => '<option value="' + o[0] + '"' + (o[0] === sort ? " selected" : "") + ">" + o[1] + "</option>").join("") + "</select></label>" +
        '<button class="btn sm' + (listSelecting ? " primary" : "") + '" type="button" data-l="select" aria-pressed="' + listSelecting + '">' + (listSelecting ? "Done" : "Select") + "</button></div>" : "") +
      "</div>" +
      (list.length
        ? '<div class="card table-wrap"><table class="tbl list-table' + (listSelecting ? " selecting" : "") + '"><thead><tr>' + lead + "<th>Program</th><th>Next deadline</th><th>Tuition</th><th>Progress</th><th>Result</th></tr></thead>" +
          groups.map((g) => '<tbody class="l-body' + (g.pin ? " l-pins" : "") + '">' +
            (pinned.length ? '<tr class="l-grp"><th colspan="' + cols + '" scope="colgroup">' + (g.pin ? I("pushpin", true) + " Pinned" : "All saved") + "</th></tr>" : "") +
            g.items.map((p) => {
            const pr = progress(p), on = !!listPicked[p.id], pin = !!pins[p.id];
            const first = listSelecting
              ? '<td class="l-lead"><input type="checkbox" data-l="pick" data-id="' + p.id + '" aria-label="Select ' + esc(p.name) + '"' + (on ? " checked" : "") + "></td>"
              : canMove ? '<td class="l-lead"><button type="button" class="grip" data-l="grip" aria-label="Move ' + esc(p.name) + ', use the up and down arrow keys">' + I("grip") + "</button></td>" : "";
            return '<tr data-id="' + p.id + '"' + (on ? ' class="picked"' : "") + ">" + first +
              '<td><div class="l-name"><a href="#/program/' + p.id + '" style="display:flex;gap:14px;align-items:center;color:var(--text)">' + listLogo(p) + "<span><strong>" + esc(p.name) + '</strong><br><span class="small muted">' + esc(L.type[p.type][1]) + " · " + esc(L.orientation[p.orientation]) + "</span></span></a>" +
                (listSelecting ? "" : '<button type="button" class="pin-btn' + (pin ? " on" : "") + '" data-l="pin" data-id="' + p.id + '" aria-pressed="' + pin + '" aria-label="' + (pin ? "Unpin " : "Pin ") + esc(p.name) + '" title="' + (pin ? "Unpin" : "Pin to the top") + '">' + I("pushpin", pin) + "</button>") + "</div></td>" +
              "<td>" + deadlineSummary(p) + "</td><td>" + esc(shortCost(p)) + "</td>" +
              '<td style="min-width:120px"><div class="small">' + pr.pct + '%</div><div class="route-bar' + (pr.pct >= 100 ? " done" : "") + '"><div class="progress-bar"><span style="width:' + pr.pct + '%"></span></div>' + I("flag", pr.pct >= 100) + "</div></td>" +
              "<td>" + esc(resultLabel(ps(p.id).result)) + "</td></tr>";
          }).join("") + "</tbody>").join("") + "</table></div>" +
          (listSelecting ? '<div class="list-bulk" role="group" aria-label="Selected programs"><span class="lb-count">' + picked + ' selected</span>' +
            '<button class="btn sm danger" type="button" data-l="remove"' + (picked ? "" : " disabled") + ">Remove</button>" +
            '<button class="btn sm ghost" type="button" data-l="cancel">Cancel</button></div>' : "")
        : '<div class="card empty">Nothing saved yet. Save a program with its heart and it shows up here. <a href="#/browse">Browse all programs</a></div>') +
      (list.length ? COMM.nudge("list") : "") +
      '<p class="sr-only" aria-live="polite" id="list-live"></p></section>';
    wireList();
  }
  function wireList() {
    const root = $app.querySelector(".list-page");
    if (!root) return;
    const table = root.querySelector("table.list-table");
    const live = (t) => { const el = document.getElementById("list-live"); if (el) el.textContent = t; };
    const keep = (fn) => { const y = window.scrollY; fn(); window.scrollTo(0, y); };
    const saveOrder = () => {
      state.listOrder = [...table.querySelectorAll("tr[data-id]")].map((r) => r.dataset.id);
      state.listSort = "mine";
      save();
    };
    const syncPicked = () => {
      const rows = [...table.querySelectorAll("tr[data-id]")];
      const n = rows.filter((r) => listPicked[r.dataset.id]).length;
      rows.forEach((r) => r.classList.toggle("picked", !!listPicked[r.dataset.id]));
      const c = root.querySelector(".lb-count"); if (c) c.textContent = n + " selected";
      const rm = root.querySelector('[data-l="remove"]'); if (rm) rm.disabled = !n;
      const all = root.querySelector('[data-l="all"]'); if (all) { all.checked = n === rows.length; all.indeterminate = n > 0 && n < rows.length; }
    };
    root.addEventListener("change", (e) => {
      const el = e.target;
      if (el.dataset.l === "sort") { state.listSort = el.value; save(); keep(render); const ns = $app.querySelector('[data-l="sort"]'); if (ns) ns.focus(); return; }
      if (el.dataset.l === "pick") { if (el.checked) listPicked[el.dataset.id] = true; else delete listPicked[el.dataset.id]; return syncPicked(); }
      if (el.dataset.l === "all") { table.querySelectorAll('[data-l="pick"]').forEach((c) => { c.checked = el.checked; if (el.checked) listPicked[c.dataset.id] = true; else delete listPicked[c.dataset.id]; }); return syncPicked(); }
    });
    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-l]");
      if (!b || b.tagName === "INPUT" || b.tagName === "SELECT") return;
      const act = b.dataset.l;
      if (act === "select") { listSelecting = !listSelecting; listPicked = {}; keep(render); const t = $app.querySelector('[data-l="select"]'); if (t) t.focus(); return; }
      if (act === "cancel") { listSelecting = false; listPicked = {}; keep(render); return; }
      if (act === "pin") {
        const id = b.dataset.id, p = byId[id];
        state.pinned = Object.assign({}, state.pinned);
        if (state.pinned[id]) delete state.pinned[id]; else state.pinned[id] = true;
        const on = !!state.pinned[id];
        save();
        flipRows(() => keep(render));
        const nb = $app.querySelector('[data-l="pin"][data-id="' + id + '"]'); if (nb) nb.focus({ preventScroll: true });
        const el2 = document.getElementById("list-live"); if (el2) el2.textContent = (on ? "Pinned " : "Unpinned ") + (p ? p.name : "");
        return;
      }
      if (act === "remove") {
        const ids = Object.keys(listPicked).filter((id) => state.saved[id]);
        if (!ids.length) return;
        ids.forEach((id) => { delete state.saved[id]; });
        listSelecting = false; listPicked = {};
        save(); keep(render);
        undoToast("Removed " + (ids.length === 1 ? (byId[ids[0]] || {}).name || "1 program" : ids.length + " programs") + " from Saved.", () => {
          ids.forEach((id) => { state.saved[id] = true; }); save(); keep(render);
        });
      }
    });
    if (!table || !table.querySelector(".grip")) return;
    // Move a row, sliding the rows it passes into their new places (FLIP: measure, move, animate back to 0).
    const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    // Rows move only within their own group (Pinned, or All saved).
    function moveRow(row, before) {
      if (row === before || row.nextElementSibling === before) return false;
      if (before && !before.dataset.id) return false; // never above the group's label
      const body = row.parentElement;
      const rows = [...body.querySelectorAll("tr[data-id]")];
      const was = new Map(rows.map((r) => [r, r.getBoundingClientRect().top]));
      body.insertBefore(row, before);
      if (reduce) return true;
      rows.forEach((r) => {
        const dy = was.get(r) - r.getBoundingClientRect().top;
        if (!dy) return;
        r.style.transition = "none"; r.style.transform = "translateY(" + dy + "px)";
        void r.offsetHeight;
        r.style.transition = "transform .18s cubic-bezier(.2, .8, .2, 1)"; r.style.transform = "";
      });
      return true;
    }
    const dataRows = (row) => [...row.parentElement.querySelectorAll("tr[data-id]")];
    const position = (row) => dataRows(row).indexOf(row) + 1;
    table.querySelectorAll(".grip").forEach((g) => {
      const row = g.closest("tr");
      g.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        const moved = e.key === "ArrowUp" ? (row.previousElementSibling && row.previousElementSibling.dataset.id && moveRow(row, row.previousElementSibling)) : (row.nextElementSibling && moveRow(row, row.nextElementSibling.nextElementSibling));
        if (!moved) return;
        g.focus({ preventScroll: false });
        saveOrder();
        live("Moved to " + position(row) + " of " + dataRows(row).length);
      });
      g.addEventListener("pointerdown", (e) => {
        if (e.button > 0) return;
        e.preventDefault();
        // Follow the pointer on the whole page: moving the row in the page would drop a pointer capture.
        const pid = e.pointerId;
        row.classList.add("lifting");
        const start = position(row);
        let lastY = e.clientY, raf = 0;
        const step = () => {
          raf = 0;
          const others = dataRows(row).filter((r) => r !== row);
          let before = null;
          // Where rows sit in the layout, not where their slide animation has them right now.
          for (const r of others) {
            const base = (r.offsetParent || row.parentElement).getBoundingClientRect().top - ((r.offsetParent || {}).scrollTop || 0);
            if (lastY < base + r.offsetTop + r.offsetHeight / 2) { before = r; break; }
          }
          moveRow(row, before);
        };
        const move = (ev) => { if (ev.pointerId !== pid) return; ev.preventDefault(); lastY = ev.clientY; if (!raf) raf = requestAnimationFrame(step); };
        const up = (ev) => {
          if (ev && ev.pointerId !== pid) return;
          document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
          if (raf) { cancelAnimationFrame(raf); step(); }
          row.classList.remove("lifting");
          if (position(row) !== start) { saveOrder(); live("Moved to " + position(row) + " of " + dataRows(row).length); }
        };
        document.addEventListener("pointermove", move, { passive: false }); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
      });
    });
  }

  // ---------- College gap year policies ----------
  const COLLEGES = window.GYF_COLLEGES || { colleges: [], notFound: [] };
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
  function collegeInfo(name) {
    const n = norm(name);
    if (n.length < 3) return null;
    return COLLEGES.colleges.find((c) => norm(c.name) === n) || null;
  }
  const DEFER_LABEL = { yes: ["ok", "Deferral allowed"], case: ["warn", "Case-by-case"], no: ["warn", "Contact the college"], open: ["ok", "Open enrollment"] };
  const CREDIT_LABEL = { yes: ["ok", "Gap-year credit accepted"], none: ["bad", "No college credit"], limited: ["warn", "Limited credit"], unclear: ["muted", "Ask the college about credit"] };
  // Only a stated "no credit" rule is shown as final. A college that says no to deferrals, or says nothing, reads
  // "Contact the college": some students get exceptions. Its own words stay under "Full policy".
  const deferBadge = (c) => { const l = DEFER_LABEL[c.deferral] || ["muted", "Contact the college"]; return '<span class="pbadge ' + l[0] + '">' + l[1] + "</span>"; };
  const creditBadge = (c) => { if ((c.deferral === "no" || !DEFER_LABEL[c.deferral]) && (c.creditLevel || "unclear") === "unclear") return ""; const l = CREDIT_LABEL[c.creditLevel] || CREDIT_LABEL.unclear; return '<span class="pbadge ' + l[0] + '">' + l[1] + "</span>"; };
  function collegeSummary(c) {
    return [DEFER_LABEL[c.deferral] ? DEFER_LABEL[c.deferral][1] : "", c.deadline ? "request by " + c.deadline : "", c.credit || ""].filter(Boolean).join(" · ");
  }
  function hillelLine(c) {
    const h = c.hillel;
    if (!h) return "";
    return '<p class="hillel-line small">' + Number(h.jewish).toLocaleString("en-US") + " Jewish undergrads" + (h.rank ? ", #" + h.rank + " on Hillel's list" : "") + ", " + esc(String(h.type).toLowerCase()) + "</p>";
  }
  const APP_STATUS = [["", "Planning to apply"], ["applied", "Applied"], ["accepted", "Accepted"], ["waiting", "Waitlisted / deferred"], ["rejected", "Not accepted"], ["committed", "Committed"]];
  const APP_PLAN = [["", "Choose"], ["binding", "Binding"], ["nonbinding", "Non-binding"]];
  // Older saves used specific plans; Early Decision (I or II) is binding, everything else isn't.
  const PLAN_MIGRATE = { ed: "binding", ed2: "binding", ea: "nonbinding", rea: "nonbinding", rd: "nonbinding", rolling: "nonbinding" };
  const label = (opts, v) => (opts.find((o) => o[0] === (v || "")) || ["", ""])[1];
  const notFoundList = () => (COLLEGES.notFound || []).map((n) => (typeof n === "string" ? { name: n } : n));
  const myIndex = (name) => state.colleges.findIndex((c) => norm(c.name) === norm(name));
  function policyFacts(c) {
    return '<dl class="college-facts">' +
      "<div><dt>Request deferral by</dt><dd>" + (c.deadline ? esc(c.deadline) + (c.deadlineDate ? " " + countdown(c.deadlineDate) : "") : '<span class="muted">Not stated</span>') + "</dd></div>" +
      "<div><dt>How long</dt><dd>" + esc(c.length || "Not stated") + "</dd></div>" +
      '<div class="wide"><dt>How to ask</dt><dd>' + esc(c.how || "Not stated") + (c.deposit ? " Requires your enrollment deposit." : "") + "</dd></div>" +
      '<div class="wide"><dt>Credit during the gap year</dt><dd>' + esc(c.credit || "Not stated. Contact the college.") + "</dd></div>" +
      (c.grades ? '<div class="wide"><dt>Grades & credits from the gap year</dt><dd>' + esc(c.grades) + "</dd></div>" : "") +
      (c.israel ? '<div class="wide"><dt>Israel programs</dt><dd>' + esc(c.israel) + "</dd></div>" : "") +
      "</dl>" +
      (c.deferral === "no" ? '<p class="small"><strong>Its site says no deferrals.</strong> Contact admissions before you rule it out: some students get exceptions, and your program may give you a letter to send.</p>'
        : c.creditLevel !== "none" ? '<p class="small">Contact the college to confirm its deferral and credit rules for your program.</p>' : "") +
      (c.quote ? '<blockquote class="college-quote">“' + esc(c.quote) + "”</blockquote>" : "") +
      (c.note ? '<p class="small" style="color:var(--warn)">' + I("alert") + " " + esc(c.note) + "</p>" : "") +
      (c.source ? '<a class="small" href="' + esc(c.source) + '" target="_blank" rel="noopener">Source: ' + esc(c.source.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]) + " ↗</a>" : "");
  }
  function addButton(name) {
    return myIndex(name) >= 0
      ? '<span class="pbadge ok">In my colleges</span>'
      : '<button class="btn sm primary" data-act="col-add" data-name="' + esc(name) + '">+ Add to my colleges</button>';
  }
  // What to do next for one college, from its application and deferral status.
  function nextStep(c, ci) {
    const by = (d) => (d ? " by " + fmtDate(d, { month: "short", day: "numeric" }) + " " + countdown(d) : "");
    if (!c.app) return "Next: submit your application";
    if (c.app === "applied") return "Waiting on a decision.";
    if (c.app === "waiting") return "Waitlisted or deferred. Send any update the college asks for.";
    if (c.app === "rejected") return "";
    if (ci && ci.deferral === "no") return "Its site says no deferrals. Contact admissions to ask about an exception, or about reapplying.";
    if (!c.status) return "Next: request your gap year deferral" + by(c.deadline);
    if (c.status === "requested") return "Deferral requested. Waiting to hear back.";
    if (c.status === "approved") return "Deferral approved." + (ci && ci.creditLevel === "none" ? " Don't take college-credit courses during the year." : "");
    return "Deferral denied. Talk to admissions about your options.";
  }
  function myCollegeCard(c, i) {
    if (PLAN_MIGRATE[c.plan]) c.plan = PLAN_MIGRATE[c.plan];
    const ci = collegeInfo(c.name);
    const step = nextStep(c, ci);
    const open = !!(state.colOpen || {})[c.name];
    const bits = [c.plan ? label(APP_PLAN, c.plan) : null, label(APP_STATUS, c.app), "Deferral: " + label(DEFER_STATUS, c.status).toLowerCase()].filter(Boolean);
    return '<article class="card mycol' + (open ? " open" : "") + '">' +
      '<div class="mycol-head">' +
      '<button class="mycol-toggle" data-act="col-toggle" data-i="' + i + '" aria-expanded="' + open + '">' +
        '<span class="mycol-chev">' + I("chev") + "</span>" +
        '<span class="mycol-title"><span class="mycol-name">' + esc(c.name || "College") + "</span>" +
        '<span class="mycol-sum">' + esc(bits.join(" · ")) + "</span>" +
        (!open && step ? '<span class="mycol-sum next">' + step + "</span>" : "") + "</span></button>" +
      '<button class="btn ghost sm" data-act="del-college" data-i="' + i + '" aria-label="Remove ' + esc(c.name) + '">' + I("x") + "</button></div>" +
      (open
        ? '<div class="mycol-body">' + (ci ? hillelLine(ci) : "") +
          '<div class="chips">' + (ci ? deferBadge(ci) + creditBadge(ci) + (ci.noApplyingElsewhere ? '<span class="pbadge warn">Can\'t apply elsewhere</span>' : "") : '<span class="pbadge muted">No published gap year policy</span><span class="pbadge warn">Contact the college</span>') + "</div>" +
          (step ? '<p class="mycol-next small">' + step + "</p>" : "") +
          '<div class="mycol-grid">' +
          '<label class="field"><span>Plan</span>' + statusSelect(["colleges", i, "plan"], c.plan, APP_PLAN, "g", "Application plan") + "</label>" +
          '<label class="field"><span>Application</span>' + statusSelect(["colleges", i, "app"], c.app, APP_STATUS, "g", "Application status") + "</label>" +
          '<label class="field"><span>Gap year deferral</span>' + statusSelect(["colleges", i, "status"], c.status, DEFER_STATUS, "g", "Deferral status") + "</label>" +
          '<label class="field"><span>Request deferral by</span><input class="input" type="date" value="' + esc(c.deadline || "") + '"' + bindAttr(["colleges", i, "deadline"], "g") + "></label>" +
          '<label class="field wide"><span>Notes</span><textarea class="textarea" rows="2" placeholder="Portal login, essays, who to email about the deferral…"' + bindAttr(["colleges", i, "notes"], "g") + ">" + esc(c.notes || "") + "</textarea></label>" +
          "</div>" +
          (c.plan === "binding" ? '<p class="small muted">Binding: if you\'re admitted you commit to attend, so confirm the gap year deferral rules before you apply.</p>' : "") +
          (ci ? '<details class="mycol-policy"><summary>Gap year policy</summary>' + policyFacts(ci) + collegeHelp(ci.name, collegeMissing(ci)) + "</details>" : collegeHelp(c.name || "College", ["Gap year policy"])) +
          "</div>"
        : "") +
      "</article>";
  }
  function renderColleges() {
    const raw = (state.collegeQuery || "").trim();
    const q = norm(raw);
    const rank = (c) => (c.hillel && c.hillel.rank) || 999;
    const mine = state.colleges;
    const count = (k, v) => mine.filter((c) => c[k] === v).length;
    const summary = mine.length
      ? [mine.length + " college" + (mine.length === 1 ? "" : "s"), count("app", "applied") + " applied", count("app", "accepted") + count("app", "committed") + " accepted", count("status", "approved") + " deferral" + (count("status", "approved") === 1 ? "" : "s") + " approved"].join(" · ")
      : "";
    let results = "";
    if (q.length >= 2) {
      const hits = COLLEGES.colleges.filter((c) => norm(c.name).indexOf(q) >= 0).sort((x, y) => rank(x) - rank(y) || x.name.localeCompare(y.name));
      const nf = notFoundList().filter((n) => norm(n.name).indexOf(q) >= 0).sort((x, y) => rank(x) - rank(y));
      const exact = hits.concat(nf).some((c) => norm(c.name) === q) || myIndex(raw) >= 0;
      results =
        '<p class="results-count" style="margin:2px 0 12px">' + (hits.length + nf.length ? hits.length + nf.length + " match" + (hits.length + nf.length === 1 ? "" : "es") : "No colleges in our list match “" + esc(raw) + "”.") + "</p>" +
        (hits.length ? '<div class="college-grid">' + hits.slice(0, 12).map((c) =>
          // The card answers three things at a glance (can I defer, will credit count, by when); the full policy opens on a click.
          '<article class="card college"><div class="college-head"><div class="college-title"><h3>' + esc(c.name) + "</h3>" + addButton(c.name) + "</div>" +
          '<div class="chips">' + deferBadge(c) + creditBadge(c) + (c.noApplyingElsewhere ? '<span class="pbadge warn">Can\'t apply elsewhere</span>' : "") + "</div>" +
          (c.deadline ? '<p class="college-by small"><span class="muted">Ask by</span> ' + esc(c.deadline) + (c.deadlineDate ? " " + countdown(c.deadlineDate) : "") + "</p>" : "") + "</div>" +
          '<details class="college-more"><summary>Full policy' + I("chev") + "</summary>" + hillelLine(c) + policyFacts(c) + collegeHelp(c.name, collegeMissing(c)) + "</details></article>").join("") + "</div>" + (hits.length > 12 ? '<p class="small muted" style="margin-top:8px">Showing 12 of ' + hits.length + ". Keep typing to narrow it down.</p>" : "") : "") +
        (nf.length ? '<div class="nf-list">' + nf.map((n) =>
          '<div class="nf-row"><div><strong>' + esc(n.name) + "</strong>" + (n.hillel && n.hillel.rank ? ' <span class="muted small">Hillel #' + n.hillel.rank + "</span>" : "") +
          '<p class="small muted">No published gap year policy found. Contact the college.</p></div>' + addButton(n.name) + "</div>" + collegeHelp(n.name, ["Gap year policy"])).join("") + "</div>" : "") +
        (!exact ? '<p style="margin-top:12px"><button class="btn sm" data-act="col-add" data-name="' + esc(raw) + '">+ Add “' + esc(raw) + "” as my own college</button></p>" : "");
    }
    $app.innerHTML =
      '<div class="browse-head"><div><h1>Colleges</h1>' +
      '<p class="small muted">From each college\'s own site, checked ' + fmtDate(COLLEGES.asOf) + ".</p></div></div>" +
      '<section class="mycols"><div class="sec-head"><h2>My colleges</h2>' + (summary ? '<span class="small muted">' + summary + "</span>" : "") + "</div>" +
      (mine.length ? '<div class="mycol-list">' + mine.map(myCollegeCard).join("") + "</div>"
        : '<div class="card empty">No colleges yet. Search below and add the schools you\'re applying to. Each one gets its own tracker for the application and the gap year deferral.</div>') +
      "</section>" +
      '<section class="colsearch"><div class="sec-head"><h2>Find a college</h2></div>' +
      '<input class="search" type="search" placeholder="Search colleges" aria-label="Search colleges" data-act="college-search" value="' + esc(raw) + '">' +
      (q.length >= 2 ? results
        : '' +
          '<div class="callout info" style="margin-top:12px"><span aria-hidden="true">' + I("info") + '</span><div>Programs that give college credit can clash with colleges marked <span class="pbadge bad">No college credit</span>. For any other college, contact admissions: rules change, and some students get exceptions.</div></div>') +
      "</section>";
  }

  // ---------- Discover: quick quiz ----------
  // ---------- Matching model ----------
  // 1) Dealbreakers knock programs out before scoring (religious environment, setting, budget, length).
  // 2) For each category the user picks what they want (1–5) and how much they care (weight 0–3).
  // 3) Fit per category = 1 − |want − program rating| / 4. Match = weighted average of fits.
  const CATS = L.categories;
  // Screen 2: one row per category, a 1–5 scale (with short end labels) or "Don't care".
  const PREF_ROWS = [
    ["academics", "Light", "Intense"],
    ["social", "Quiet", "Lively"],
    ["internships", "None", "A big part"],
    ["service", "A little", "A lot"],
    ["independence", "Dorm & meals", "Own apartment"],
    ["peers", "Americans", "Israelis"],
    ["jewishLearning", "A little", "Most of the day"],
  ];
  // "What do you want to do this year?": things to do (adventure, army prep, kibbutz...) and subjects to dig
  // into, as chips. Most come from the program's published fields (p.fields); adventure comes from its
  // adventure rating. Jewish studies isn't here: the Jewish learning row above asks that.
  const INTEREST_MAX = 3;
  const INTEREST_GROUPS = [
    ["Things to do", ["adventure", "military", "agriculture", "social", "sports", "culinary"]],
    ["Subjects and careers", ["business", "tech", "medicine", "science", "education", "advocacy", "global", "arts"]],
  ];
  const INTEREST_KEYS = INTEREST_GROUPS.reduce((o, g) => o.concat(g[1]), []);
  const INTEREST_LABEL = { adventure: "Hiking & adventure" };
  const interestLabel = (k) => INTEREST_LABEL[k] || (L.field[k] ? L.field[k][1] : k);
  // How well a program offers one interest, 0 to 1. Adventure: rated 4–5 is a yes, 3 is partway, unrated is neutral.
  function interestFit(p, k) {
    if (k === "adventure") { const r = p.profile.adventure; return !r ? 0.5 : r.v >= 4 ? 1 : r.v === 3 ? 0.5 : 0; }
    return p.fields[k] ? 1 : 0;
  }
  // Screen 1: dealbreakers. Anything left blank doesn't filter.
  const CITY_PICKS = ["jerusalem", "tel-aviv", "central", "beit-shemesh", "gush-etzion", "north", "kibbutz", "abroad"];
  const DEAL = {
    orientation: { q: "Which communities do you feel comfortable with?", sub: "You don’t need to belong to one. Pick any that sound comfortable, or Open to all.", multi: true, anyLabel: "Open to all",
      options: [["pluralistic", "", "Pluralistic"], ["conservative", "", "Conservative"], ["reform", "", "Reform"], ["mo-coed", "", "Modern Orthodox"], ["orthodox", "", "Orthodox"], ["secular", "", "Not religious"]] },
    gender: { q: "Setting", sub: "Pick as many as you like.", multi: true, options: [["coed", "", "Co-ed"], ["men", "", "Men's"], ["women", "", "Women's"]] },
    hebrew: { q: "Your Hebrew right now", multi: false, anyLabel: "Skip",
      levels: true, options: [["none", "", "None yet"], ["basic", "", "Basics"], ["conversational", "", "Conversational"], ["fluent", "", "Fluent"]] },
    must: { q: "Must-haves", multi: true, options: [["semester", "", "Semester option"], ["credit", "", "College credit"]] },
  };
  // Mechinot (pre-army academies) are a different kind of year, so they only show up when the student says yes.
  const MECH_Q = { q: "Open to a mechina?", sub: "A pre-army leadership academy: you live and learn with Israelis, mostly in Hebrew. They only show up in your matches if you pick Yes.",
    multi: false, noAny: true, options: [["yes", "", "Yes"], ["no", "", "No"]] };

  // ---------- Quiz layout ----------
  // Every question the quiz can ask, by id. A layout says which screen each one is on, in what order, which
  // ones are folded into an "Optional" box, and which aren't asked. Admins rearrange it by dragging on the
  // admin page (Quiz tab, quizdesign.js); the published layout is the site_settings row 'quiz' (0012).
  // kind: interest | practical | community | cost | type (a kind of program), used by the designer's checks.
  const QUESTIONS = {
    orientation: { kind: "community", q: DEAL.orientation.q, sub: DEAL.orientation.sub, fold: "your community" },
    budget: { kind: "cost", q: "What can you spend on tuition?", sub: "Many programs offer scholarships, and Masa grants can lower the cost. Leave it at No limit to see everything.", fold: "a budget" },
    gender: { kind: "practical", q: DEAL.gender.q, sub: DEAL.gender.sub, fold: "a setting" },
    hebrew: { kind: "practical", q: DEAL.hebrew.q, fold: "your Hebrew" },
    must: { kind: "practical", q: DEAL.must.q, fold: "must-haves" },
    mechina: { kind: "type", q: MECH_Q.q, sub: MECH_Q.sub, fold: "a mechina" },
    field: { kind: "interest", q: "What do you want to do this year?", sub: "Pick up to " + INTEREST_MAX + ". Programs where you can do them move up your list.", fold: "something you want to do" },
    city: { kind: "practical", q: "Where", fold: "a city" },
  };
  PREF_ROWS.forEach((r) => { QUESTIONS["pref:" + r[0]] = { kind: "interest", pref: r[0], q: r[0] === "peers" ? "Peer mix" : CATS[r[0]].label, ends: [r[1], r[2]] }; });
  const isPrefQ = (id) => id.indexOf("pref:") === 0;
  const PREFS_ALL = PREF_ROWS.map((r) => "pref:" + r[0]);
  const QUIZ_INTRO = { title: "Find your year in Israel", text: "You don’t need to belong to a particular Jewish community—or know which kind of program you want—to start exploring." };
  const step = (title, ids, fold) => ({ title: title, items: ids.map((id) => ({ id: id, fold: false })).concat((fold || []).map((id) => ({ id: id, fold: true }))) });
  // Ready-made layouts the designer offers as starting points. The first is the site's default.
  const QUIZ_PRESETS = [
    { id: "wide", name: "Wide open", about: "Interests first; community and cost come last, with a welcome for students who aren’t part of a community.",
      layout: { intro: QUIZ_INTRO, steps: [step("What kind of year sounds good?", PREFS_ALL.concat(["field"])), step("A few practical things", ["hebrew", "gender", "mechina"], ["city", "must"]), step("Community and cost", ["orientation", "budget"])], off: [] } },
    { id: "quick", name: "Two screens", about: "Interests on one screen, everything practical on the next, budget at the very end.",
      layout: { intro: QUIZ_INTRO, steps: [step("What kind of year sounds good?", PREFS_ALL.concat(["field"])), step("A few practical things", ["hebrew", "gender", "orientation", "mechina", "budget"], ["city", "must"])], off: [] } },
    { id: "one", name: "One at a time", about: "A screen per question, like a conversation. Longer, but each screen is simple.",
      layout: { intro: QUIZ_INTRO, steps: [step("What kind of year sounds good?", PREFS_ALL), step("What do you want to do?", ["field"]), step("Your Hebrew", ["hebrew"]), step("Setting", ["gender"]), step("Where in Israel?", ["city"]), step("A year with Israelis?", ["mechina"]), step("Must-haves", ["must"]), step("Community", ["orientation"]), step("Cost", ["budget"])], off: [] } },
    { id: "interests", name: "Interests only", about: "No community or budget questions at all: students narrow those down later on Browse.",
      layout: { intro: QUIZ_INTRO, steps: [step("What kind of year sounds good?", PREFS_ALL.concat(["field"])), step("A few practical things", ["hebrew", "mechina"], ["city", "gender"])], off: ["orientation", "budget", "must"] } },
    { id: "classic", name: "Basics first", about: "The quiz as it was: dealbreakers like community and budget up front, then what matters.",
      layout: { intro: { title: QUIZ_INTRO.title, text: "" }, steps: [step("The basics", ["orientation", "budget", "gender", "hebrew", "must"]), step("What matters to you?", PREFS_ALL.concat(["mechina"]), ["field", "city"])], off: [] } },
  ];
  // Clean up a layout from the database or the designer: unknown or repeated questions are dropped, empty
  // screens removed, and any question added to the site after the layout was saved goes on the last screen.
  function sanitizeLayout(L0) {
    const L = L0 && typeof L0 === "object" ? L0 : {};
    const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
    const seen = {};
    const take = (id) => typeof id === "string" && QUESTIONS[id] && !seen[id] && (seen[id] = true);
    const steps = (Array.isArray(L.steps) ? L.steps : []).slice(0, 20).map((s) => ({
      title: str(s && s.title, 90),
      items: (s && Array.isArray(s.items) ? s.items : []).map((it) => (typeof it === "string" ? { id: it } : it || {}))
        .filter((it) => take(it.id)).map((it) => ({ id: it.id, fold: !!it.fold && !isPrefQ(it.id) })),
    })).filter((s) => s.items.length);
    if (!steps.length) return sanitizeLayout(QUIZ_PRESETS[0].layout);
    const off = (Array.isArray(L.off) ? L.off : []).filter(take);
    Object.keys(QUESTIONS).forEach((id) => {
      if (seen[id] || off.indexOf(id) >= 0) return;
      // A new "What matters" row joins the other rows (they show as one set); anything else goes last.
      const si = isPrefQ(id) ? steps.findIndex((s) => s.items.some((it) => isPrefQ(it.id))) : -1;
      if (si < 0) return steps[steps.length - 1].items.push({ id: id, fold: false });
      const items = steps[si].items;
      let at = 0;
      items.forEach((it, i) => { if (isPrefQ(it.id)) at = i + 1; });
      items.splice(at, 0, { id: id, fold: false });
    });
    const text = {};
    Object.keys(L.text && typeof L.text === "object" ? L.text : {}).forEach((id) => {
      if (!QUESTIONS[id]) return;
      const t = { q: str(L.text[id].q, 200), sub: str(L.text[id].sub, 400) };
      if (t.q || t.sub) text[id] = t;
    });
    const intro = L.intro && typeof L.intro === "object" ? L.intro : QUIZ_INTRO;
    return { intro: { title: str(intro.title, 120) || QUIZ_INTRO.title, text: str(intro.text, 600) }, steps: steps, off: off, text: text };
  }
  let publishedLayout = null, publishedAt = null; // the site_settings row, once loaded
  function setPublishedLayout(data, at) { publishedLayout = data; publishedAt = at || null; layoutCache = null; }
  // An admin previewing a draft from the designer: that layout and a throwaway set of answers, kept for
  // this browser tab only, so their own quiz answers are left alone.
  const PREVIEW_KEY = "gyf:quiz-preview";
  let preview = null;
  try { preview = JSON.parse(sessionStorage.getItem(PREVIEW_KEY) || "null"); } catch (e) { preview = null; }
  if (preview) preview.layout = sanitizeLayout(preview.layout);
  const savePreview = () => { try { if (preview) sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(preview)); else sessionStorage.removeItem(PREVIEW_KEY); } catch (e) { /* ignore */ } };
  let layoutCache = null;
  function quizLayout() {
    if (preview) return preview.layout;
    return layoutCache || (layoutCache = sanitizeLayout(publishedLayout || QUIZ_PRESETS[0].layout));
  }
  const qSteps = () => quizLayout().steps;
  // A question's wording: the layout's own text (set in the designer) over the built-in text.
  function qText(id) {
    const t = quizLayout().text[id] || {}, b = QUESTIONS[id];
    return { q: t.q || b.q, sub: t.sub != null && t.sub !== "" ? t.sub : b.sub || "" };
  }
  const asked = (id) => quizLayout().off.indexOf(id) < 0;
  // Hebrew level → the program Hebrew rating (1–5) that suits it. Programs far above your level score lower;
  // English-friendly programs cost a fluent speaker a little. A beginner skips programs taught fully in Hebrew (rating 5).
  const HEB_TARGET = { none: 2, basic: 3, conversational: 4, fluent: 5 };
  const HEB_NAME = { none: "none yet", basic: "basics", conversational: "conversational", fluent: "fluent" };
  function hebrewFit(level, r) { const t = HEB_TARGET[level]; return r > t ? Math.max(0, 1 - (r - t) / 3) : 1 - (t - r) / 6; }

  function quiz() {
    let q = preview ? preview.quiz : state.quiz;
    if (!q || q.v !== 3) { // older quiz format: start fresh
      q = { v: 3, step: 0, done: false, answers: {} };
      if (preview) preview.quiz = q; else state.quiz = q;
    }
    if (q.step > qSteps().length) q.step = qSteps().length; // the layout lost a screen since
    const a = q.answers;
    a.deal = a.deal || {};
    if (a.deal.budget) { // older answers used budget chips
      if (a.deal.max === undefined) a.deal.max = { u15: 15000, "15-25": 25000, "25-35": 35000 }[a.deal.budget[0]] || null;
      delete a.deal.budget;
    }
    a.prefs = a.prefs || {};
    a.field = a.field || [];
    // Dec 2026: the Adventure row became the "Hiking & adventure" interest, and the "Jewish studies" interest
    // became the Jewish learning row. Carry older answers over, then drop anything the quiz no longer asks.
    if (a.prefs.adventure) {
      if (a.prefs.adventure.want >= 4 && a.field.indexOf("adventure") < 0 && a.field.length < INTEREST_MAX) a.field.push("adventure");
      delete a.prefs.adventure;
    }
    if (a.field.indexOf("jewish") >= 0 && !a.prefs.jewishLearning) a.prefs.jewishLearning = { want: 4, weight: 2 };
    a.field = a.field.filter((k) => INTEREST_KEYS.indexOf(k) >= 0);
    // (intl is the second half of the Peer mix answer.) Before Dec 2026 Peer mix only went Americans → Israelis:
    // those answers sit on the bottom row of the pad (no international students).
    if (a.prefs.peers && a.prefs.peers.want && !a.prefs.intl) a.prefs.intl = { want: 1, weight: 2 };
    Object.keys(a.prefs).forEach((k) => { if (k !== "intl" && !PREF_ROWS.some((r) => r[0] === k)) delete a.prefs[k]; });
    a.city = a.city || [];
    a.mechina = a.mechina || [];
    a.any = a.any || {}; // groups where the student explicitly chose "Any" / "Don't care" / "Skip"
    return q;
  }

  function catLabel(k) {
    if (k === "peers") return "Peer mix";
    if (CATS[k]) return CATS[k].label;
    if (k === "learning") return "Learning style";
    if (k === "city") return "Location";
    if (k === "hebrewLevel") return "Hebrew level";
    if (k.indexOf("field:") === 0) return interestLabel(k.slice(6));
    return k;
  }

  function matches(answers) {
    const a0 = answers || quiz().answers;
    // Answers to questions the quiz no longer asks (an admin took them out) don't count.
    const a = Object.assign({}, a0, { deal: {}, prefs: {}, field: asked("field") ? a0.field || [] : [], city: asked("city") ? a0.city || [] : [] });
    Object.keys(a0.deal || {}).forEach((k) => { if (asked(k === "max" ? "budget" : k)) a.deal[k] = a0.deal[k]; });
    Object.keys(a0.prefs || {}).forEach((k) => { if (asked("pref:" + k)) a.prefs[k] = a0.prefs[k]; });
    const d = a.deal, prefs = a.prefs;
    const out = [];
    D.programs.forEach((p) => {
      // --- dealbreakers ---
      if (d.orientation && d.orientation.length && d.orientation.indexOf(p.orientation) < 0) return;
      if (d.gender && d.gender.length && d.gender.indexOf(p.gender) < 0) return;
      if (p.type === "mechina" && !(a.mechina && a.mechina[0] === "yes")) return; // mechinot only when asked for
      if (d.max && p.costUSD != null && p.costUSD > d.max) return;
      if (d.must && d.must.indexOf("semester") >= 0 && !p.semesterOption) return;
      if (d.must && d.must.indexOf("credit") >= 0 && p.credit !== true) return;
      const heb = d.hebrew && d.hebrew[0], hr = p.profile.hebrew;
      if (heb === "none" && hr && hr.v >= 5) return;
      // A place you picked narrows the list: only programs based there (any of your picks) stay in.
      if (a.city.length && !a.city.some((c) => (p.cities || []).indexOf(c) >= 0)) return;
      // --- weighted fit ---
      let totW = 0, tot = 0;
      const parts = [];
      const add = (k, w, fit, extra) => { totW += w; tot += w * fit; parts.push(Object.assign({ k, w, fit }, extra || {})); };
      Object.keys(CATS).forEach((k) => {
        const pref = prefs[k];
        if (k === "hebrew") return; // asked as your current level on screen 1 instead
        if (k === "intl") return; // scored with peers, below
        if (!pref || !pref.want || !+pref.weight) return;
        const r = p.profile[k];
        // Peer mix is one answer on two axes (more Israelis →, more international ↑): the fit falls off with
        // the straight-line distance between your point and the program's. Unknown international = Israelis only.
        const iw = k === "peers" && prefs.intl && prefs.intl.want;
        if (iw && r) {
          const ri = p.profile.intl, dx = pref.want - r.v, dy = ri ? iw - ri.v : 0;
          return add(k, +pref.weight, Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 4), { want: pref.want, have: r.v, est: r.est || !ri || ri.est, want2: iw, have2: ri ? ri.v : null });
        }
        if (!r) return add(k, +pref.weight, 0.5, { unknown: true, want: pref.want });
        add(k, +pref.weight, 1 - Math.abs(pref.want - r.v) / 4, { want: pref.want, have: r.v, est: r.est });
      });
      if (heb && hr) add("hebrewLevel", 2, hebrewFit(heb, hr.v), { level: heb, have: hr.v, est: hr.est });
      if (a.learning && a.learning !== "any") {
        const fit = p.learning === a.learning ? 1 : p.learning === "both" || a.learning === "both" ? 0.6 : 0;
        add("learning", 2, fit);
      }
      if (a.city.length) add("city", 2, 1); // everything left is in a place you picked
      a.field.forEach((f) => { if (INTEREST_KEYS.indexOf(f) >= 0) add("field:" + f, 2, interestFit(p, f)); });
      const score = totW ? tot / totW : 0;
      const strong = parts.filter((x) => x.fit >= 0.75).sort((x, y) => y.w * y.fit - x.w * x.fit);
      const weak = parts.filter((x) => x.fit <= 0.25 && x.w >= 2).sort((x, y) => y.w - x.w);
      out.push({ p, score, pct: totW ? Math.round(score * 100) : null, parts, strong, weak,
        reasons: strong.slice(0, 5).map((x) => catLabel(x.k)) });
    });
    const dkey = (p) => { const nd = nextDeadline(p); return nd.kind === "date" ? nd.d.date : "9999"; };
    out.sort((x, y) => y.score - x.score || (dkey(x.p) < dkey(y.p) ? -1 : 1));
    return out;
  }

  const PROPER = /^(Jewish|Hebrew|Israel|Middle|Tel|Jerusalem|Torah|Kibbutz)\b/;
  function listPhrase(arr) {
    const l = arr.map((s) => (PROPER.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1)));
    return l.length <= 1 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
  }
  function whyLine(m) {
    if (!m.parts.length) return "Fits your dealbreakers. Add preferences to rank it.";
    const s = m.strong.slice(0, 2).map((x) => catLabel(x.k));
    return s.length ? "Matched on " + listPhrase(s) + "." : "A partial match on your preferences.";
  }

  // One quiz question. Multiple choice = chips that gain a check when picked; single choice = a segmented
  // control whose highlight slides to the pick (motion.js animates it). "Any" is always an explicit choice.
  function choiceGroup(key, def, picked, act) {
    const anyOn = !picked.length && !!quiz().answers.any[key]; // nothing is pre-selected; "Any" lights up once you pick it
    const seg = def.multi === false;
    const check = '<span class="qc-check" aria-hidden="true">' + I("check") + "</span>";
    const chip = (value, label, on, extra) => '<button class="qchip' + (value === "__any" ? " any" : "") + (on ? " on" : "") + '" aria-pressed="' + on +
      '" data-act="' + act + '" data-key="' + key + '" data-value="' + value + '">' + (seg ? "" : check) + (extra || "") + "<span>" + esc(label) + "</span></button>";
    const chips = (opts) => opts.map((o, i) => chip(o[0], o[2], picked.indexOf(o[0]) >= 0, def.levels ? levelBars(i + 1, opts.length) : "")).join("");
    const head = '<div class="qgroup' + (picked.length || anyOn ? " answered" : "") + '"><h3>' + esc(def.q) + "</h3>" + (def.sub ? '<p class="small muted">' + esc(def.sub) + "</p>" : "");
    const any = def.noAny ? "" : chip("__any", def.anyLabel || "Any", anyOn);
    // Options in labeled sets (def.groups = [[title, options]]): "Any" leads the first set.
    if (def.groups) return head + def.groups.map((g, gi) => '<p class="qsub-h">' + esc(g[0]) + "</p>" +
      '<div class="qchips" role="group" aria-label="' + esc(def.q + ": " + g[0]) + '">' + (gi ? "" : any) + chips(g[1]) + "</div>").join("") + "</div>";
    return head + '<div class="' + (seg ? "qseg" : "qchips") + '" role="group" aria-label="' + esc(def.q) + '">' + any + chips(def.options) + "</div></div>";
  }
  function levelBars(n, of) {
    let b = "";
    for (let i = 1; i <= of; i++) b += '<rect x="' + (i - 1) * 5 + '" y="' + (12 - i * 3) + '" width="3" height="' + i * 3 + '" rx="1"' + (i <= n ? "" : ' class="off"') + "/>";
    return '<svg class="lvl" viewBox="0 0 ' + (of * 5 - 2) + ' 12" width="' + (of * 5 - 2) + '" height="12" aria-hidden="true">' + b + "</svg>";
  }
  // Peer mix: a 5×5 pad. Bottom-left is Americans only; right = more Israelis, up = more students from other
  // countries. Picking a square fills the rectangle from the corner to it, like the 1–5 meters.
  function peerPad(pref, label) {
    const x = pref.want || 0, y = (quiz().answers.prefs.intl || {}).want || 0;
    let cells = "";
    for (let yy = 5; yy >= 1; yy--) for (let xx = 1; xx <= 5; xx++) {
      const on = xx === x && yy === y, lit = x && y && xx <= x && yy <= y;
      cells += '<button class="pcell' + (on ? " on" : lit ? " lit" : "") + '" aria-pressed="' + on + '" data-act="peer-pick" data-key="peers" data-value="' + xx + "," + yy +
        '" aria-label="Israelis ' + xx + " of 5, international " + yy + ' of 5"></button>';
    }
    return '<div class="ppad-wrap"><span class="ppad-y" aria-hidden="true">More international →</span>' +
      '<div class="ppad" role="group" aria-label="' + esc(label) + ': right for more Israelis, up for more international students">' + cells + "</div>" +
      '<div class="ppad-xrow" aria-hidden="true"><span>Americans only</span><span>More Israelis →</span></div></div>' +
      '<p class="ppad-read small muted">' + (x && y ? "Israelis " + x + " of 5 · international " + y + " of 5" : "Tap where you’d like to land") + "</p>";
  }
  function prefRow(row, i, rows) {
    const k = row[0], c = { label: qText("pref:" + k).q };
    const pref = quiz().answers.prefs[k] || {};
    if (k === "peers") return '<div class="prow prow-pad' + (pref.want || pref.dc ? " active" : "") + '" data-k="' + k + '" role="group" aria-label="' + esc(c.label) + ", " + (i + 1) + " of " + rows.length + '">' +
      '<div class="prow-top"><span class="prow-label">' + esc(c.label) + "</span>" +
      '<button class="popt dc' + (!pref.want && pref.dc ? " on" : "") + '" aria-pressed="' + (!pref.want && !!pref.dc) + '" data-act="pref-pick" data-key="' + k + '" data-value="0">Don\'t care</button></div>' +
      peerPad(pref, c.label) + "</div>";
    return '<div class="prow' + (pref.want || pref.dc ? " active" : "") + '" data-k="' + k + '" role="group" aria-label="' + esc(c.label) + ", " + (i + 1) + " of " + rows.length + '">' +
      '<div class="prow-top"><span class="prow-label">' + esc(c.label) + "</span>" +
      '<button class="popt dc' + (!pref.want && pref.dc ? " on" : "") + '" aria-pressed="' + (!pref.want && !!pref.dc) + '" data-act="pref-pick" data-key="' + k + '" data-value="0">Don\'t care</button></div>' +
      '<div class="pnums" role="group" aria-label="' + esc(c.label) + ': 1 = ' + esc(row[1]) + ", 5 = " + esc(row[2]) + '">' +
      [1, 2, 3, 4, 5].map((n) => {
        const on = pref.want === n;
        return '<button class="pnum' + (on ? " on" : "") + (pref.want >= n ? " lit" : "") + '" style="--n:' + n + '" aria-pressed="' + on + '" data-act="pref-pick" data-key="' + k + '" data-value="' + n + '"><span>' + n + "</span></button>";
      }).join("") +
      '</div><div class="prow-ends"><span class="pend">' + esc(row[1]) + '</span><span class="pend">' + esc(row[2]) + "</span></div></div>";
  }
  function prefScroller(rows) {
    const prefs = quiz().answers.prefs;
    const done = rows.filter((r) => prefs[r[0]] && (prefs[r[0]].want || prefs[r[0]].dc)).length;
    return '<div class="pcar-wrap">' +
      '<div class="pcar-head"><span class="pcar-count"><strong>' + done + "</strong> of " + rows.length + " answered</span>" +
      '<span class="pcar-nav"><button class="pcar-btn" type="button" data-act="pcar" data-dir="-1" aria-label="Previous">' + I("chevL") + '</button>' +
      '<button class="pcar-btn" type="button" data-act="pcar" data-dir="1" aria-label="Next">' + I("chevR") + "</button></span></div>" +
      '<div class="prows pcar">' + rows.map((r, i) => prefRow(r, i, rows)).join("") + "</div>" +
      '<div class="pcar-pips">' + rows.map((r, i) => {
        const p = prefs[r[0]] || {};
        return '<button type="button" class="pip' + (p.want || p.dc ? " done" : "") + '" data-act="pcar-go" data-i="' + i + '" aria-label="' + esc(qText("pref:" + r[0]).q) + '"></button>';
      }).join("") + "</div></div>";
  }
  // Tuition budget as a ruler: one tick per $1,000; the range input sits on top, so dragging, arrow keys
  // and screen readers all work the native way.
  function budgetRuler(val) {
    const span = (BUDGET_TOP - BUDGET_MIN) / 1000, v = val || BUDGET_TOP, pos = (v - BUDGET_MIN) / (BUDGET_TOP - BUDGET_MIN);
    let ticks = "";
    for (let i = 0; i <= span; i++) ticks += '<i class="tick' + (i % 5 ? "" : " major") + '" style="--i:' + i + '"></i>';
    return '<div class="budget-slider ruler"><div class="bs-val">' + budgetLabel(val) + "</div>" +
      '<div class="ruler-track" style="--p:' + pos.toFixed(4) + ";--span:" + span + '"><div class="ruler-ticks" aria-hidden="true">' + ticks + '</div><span class="ruler-thumb" aria-hidden="true"></span>' +
      '<input type="range" class="range ruler-input" min="' + BUDGET_MIN + '" max="' + BUDGET_TOP + '" step="1000" value="' + v + '" data-act="budget-range" aria-label="Maximum tuition" aria-valuetext="' + budgetLabel(val) + '"></div>' +
      '<div class="bs-ends small muted" aria-hidden="true"><span>$10k</span><span>$20k</span><span>$30k</span><span>No limit</span></div></div>';
  }

  // One question of the layout, as HTML.
  function quizQuestion(id) {
    const a = quiz().answers, t = qText(id);
    if (id === "budget") return '<div class="qgroup' + (a.deal.max ? " answered" : "") + '" data-q="budget"><h3>' + esc(t.q) + "</h3>" + (t.sub ? '<p class="small muted">' + esc(t.sub) + "</p>" : "") + budgetRuler(a.deal.max) + "</div>";
    if (id === "mechina") return choiceGroup("mechina", Object.assign({}, MECH_Q, t), a.mechina, "mech-pick");
    if (id === "field") return choiceGroup("field", { q: t.q, sub: t.sub, anyLabel: "Not sure yet", groups: INTEREST_GROUPS.map((g) => [g[0], g[1].map((k) => [k, "", interestLabel(k)])]) }, a.field, "field-pick");
    if (id === "city") return choiceGroup("city", { q: t.q, sub: t.sub, anyLabel: "Don't care", options: CITY_PICKS.map((k) => [k, "", L.city[k]]) }, a.city, "city-pick");
    return choiceGroup(id, Object.assign({}, DEAL[id], t), a.deal[id] || [], "deal-pick");
  }
  function qAnswered(id) {
    const a = quiz().answers;
    if (isPrefQ(id)) { const p = a.prefs[QUESTIONS[id].pref]; return !!(p && (p.want || p.dc)); }
    if (id === "budget") return !!a.deal.max;
    if (id === "mechina") return !!a.mechina.length;
    if (id === "field" || id === "city") return !!(a[id].length || a.any[id]);
    return !!((a.deal[id] || []).length || a.any[id]);
  }
  // The intro's headline, with "Israel" in the logo's blue.
  const introTitle = (t) => esc(t).replace(/Israel(?![\s\S]*Israel)/, '<span class="il">Israel</span>');
  function renderQuiz() {
    const q = quiz();
    const steps = qSteps(), total = steps.length, lay = quizLayout();
    const previewBar = preview ? '<div class="callout quiz-preview-bar"><span>Previewing your draft quiz. Students still see the published one.</span>' +
      '<span><a class="btn sm" href="#/admin/quiz">Back to the designer</a> <button class="btn sm" data-act="quiz-preview-end">End preview</button></span></div>' : "";
    if (q.step === 0) {
      $app.innerHTML =
        '<section class="quiz quiz-intro">' + previewBar +
        "<h1>" + introTitle(lay.intro.title) + "</h1>" +
        (lay.intro.text ? '<p class="quiz-welcome">' + esc(lay.intro.text) + "</p>" : "") +
        '<button class="btn primary big" data-act="quiz-next">Start the quiz</button>' +
        '<p class="small muted">or <a href="#/browse">browse all ' + D.programs.length + " programs</a>" +
        (q.done ? ' · <a href="#/results">back to my top 3</a>' : "") + "</p></section>";
      return;
    }
    const count = matches().length;
    const last = q.step === total;
    const st = steps[q.step - 1];
    // The "What matters" rows on a screen are one swipeable set, placed where the first of them is.
    const prefRows = st.items.filter((it) => isPrefQ(it.id)).map((it) => PREF_ROWS.find((r) => r[0] === QUESTIONS[it.id].pref));
    let prefsShown = false;
    const main = st.items.filter((it) => !it.fold || isPrefQ(it.id)), folded = st.items.filter((it) => it.fold && !isPrefQ(it.id));
    const body = "<h1>" + esc(st.title || "A few questions") + "</h1>" +
      main.map((it) => {
        if (!isPrefQ(it.id)) return quizQuestion(it.id);
        if (prefsShown) return "";
        prefsShown = true;
        return prefScroller(prefRows);
      }).join("") +
      (folded.length ? '<details class="extras"' + (folded.some((it) => qAnswered(it.id) && !quiz().answers.any[it.id]) ? " open" : "") + "><summary>Optional: " +
        esc(listOr(folded.map((it) => QUESTIONS[it.id].fold))) + " you have in mind</summary>" + folded.map((it) => quizQuestion(it.id)).join("") + "</details>" : "");
    // How much of this screen is answered: drives the line along the top of the floating bar.
    const groups = Math.max(1, main.length);
    const answered = main.filter((it) => qAnswered(it.id)).length;
    $app.innerHTML =
      '<section class="quiz">' + previewBar +
      '<div class="quiz-top"><button class="btn ghost sm" data-act="quiz-back">' + I("chevL") + " Back</button>" +
      '<div class="quiz-dots qsteps' + (total > 4 ? " many" : "") + '" role="img" aria-label="Step ' + q.step + " of " + total + ": " + esc(st.title) + '">' +
      steps.map((x, i) => '<span class="' + (i < q.step - 1 ? "done" : i === q.step - 1 ? "now" : "") + '"><i class="qs-bar"><i class="qs-fill" style="--f:' + (i < q.step - 1 ? 1 : i === q.step - 1 ? Math.max(0.06, answered / groups).toFixed(3) : 0) + '"></i></i><em>' + esc(x.title) + "</em></span>").join("") +
      '</div><span class="route-end" title="Your top 3" aria-hidden="true">' + I("flag") + "</span></div>" +
      body +
      '<div class="quiz-foot" style="--f:' + (answered / groups).toFixed(3) + '"><span class="live-count">' + liveCount(count) + "</span>" +
      '<button class="btn primary qnext" data-act="' + (last ? "quiz-finish" : "quiz-next") + '"' + (last && !count ? " disabled" : "") + ">" +
      (last ? I("flag") + " See my top 3" : "Next") + "</button></div>" +
      (count === 0 ? '<div class="callout warn" style="margin-top:14px">No programs fit all of these. Try fewer picks' + (asked("budget") ? " or a higher budget" : "") + ".</div>" : "") +
      "</section>";
  }
  const liveCount = (n) => "<strong>" + n + "</strong> program" + (n === 1 ? "" : "s") + " fit so far";
  const listOr = (arr) => (arr.length <= 1 ? arr.join("") : arr.slice(0, -1).join(", ") + " or " + arr[arr.length - 1]);

  // ---------- Results: top 3 with breakdown ----------
  function breakdownRows(m) {
    return m.parts.slice().sort((x, y) => y.w - x.w || y.fit - x.fit).map((x) => {
      const c = CATS[x.k];
      const cls = x.fit >= 0.75 ? "good" : x.fit >= 0.5 ? "ok" : "bad";
      const mark = x.fit >= 0.75 ? "✓" : x.fit >= 0.5 ? "~" : "✕";
      return '<li class="' + cls + '"><span class="bm">' + mark + "</span>" + esc(catLabel(x.k)) +
        (x.want2 ? '<span class="bv">Israelis: you ' + x.want + " · program " + x.have + "; international: you " + x.want2 + " · program " + (x.have2 == null ? "?" : x.have2) + (x.est ? ' <abbr title="our estimate">≈</abbr>' : "") + "</span>"
          : c && !x.unknown ? '<span class="bv">you ' + x.want + " · program " + (x.est ? '<abbr title="our estimate">≈</abbr>' : "") + x.have + "</span>" : "") +
        (x.k === "hebrewLevel" ? '<span class="bv">you: ' + HEB_NAME[x.level] + " · program " + (x.est ? "≈" : "") + x.have + "/5</span>" : "") + "</li>";
    }).join("");
  }
  function renderResults() {
    const all = matches();
    const top = all.slice(0, 3);
    if (!top.length) { $app.innerHTML = '<section class="quiz quiz-intro"><h1>No programs pass your dealbreakers</h1><button class="btn primary" data-act="retake">Change my answers</button></section>'; return; }
    $app.innerHTML =
      '<section class="results">' +
      '<div class="results-head"><div><h1>Your top 3</h1><p class="muted">Best fits out of ' + all.length + " programs.</p></div>" +
      '<div class="swipe-head-actions"><button class="btn ghost sm" data-act="retake">Change answers</button><button class="btn sm" data-act="cmp-top3">Compare these 3</button><button class="btn sm" data-act="restart">' + I("undo") + ' Retake quiz</button></div></div>' +
      '<div class="top3">' + top.map((m, i) => {
        const p = m.p, saved = !!state.saved[p.id];
        return '<article class="card topcard">' +
          photoBox(p, "top-photo", '<span class="rank">#' + (i + 1) + "</span>" + typeBadge(p) +
            '<button class="heart' + (saved ? " on" : "") + '" data-act="save" data-id="' + p.id + '" aria-pressed="' + saved + '" aria-label="Save">' + I("heart", saved) + "</button>") +
          '<div class="topcard-body"><div class="tc-title"><h2><a href="#/program/' + p.id + '">' + esc(p.name) + "</a></h2>" +
          (m.pct != null ? '<span class="match-pill">' + m.pct + "% match</span>" : "") + "</div>" +
          (p.audienceTag ? '<p class="aud-tag">' + I("users") + " " + esc(p.audienceTag) + "</p>" : "") +
          '<p class="why">' + esc(whyLine(m)) + "</p>" +
          (m.weak.length ? '<p class="small weak">Weaker on ' + esc(listPhrase(m.weak.slice(0, 1).map((x) => catLabel(x.k)))) + ".</p>" : "") +
          (m.parts.length ? '<details class="more"><summary>See breakdown</summary><ul class="blist">' + breakdownRows(m) + "</ul></details>" : "") +
          '<div class="bcard-actions">' + websiteLink(p, "btn sm") + '<a class="btn sm primary" href="#/program/' + p.id + '">Details</a></div>' +
          "</div></article>";
      }).join("") + "</div>" +
      '<div class="results-foot"><a class="btn primary big" href="#/swipe">Swipe through your matches</a>' +
      "</div>" +
      COMM.nudge("results") +
      "</section>";
  }

  // ---------- Discover: swipe deck ----------
  function deck() {
    const passed = state.passed || {};
    return matches().filter((m) => !state.saved[m.p.id] && !passed[m.p.id]);
  }
  // Swiping goes 6 cards at a time, best matches first. state.swipeRound counts the cards decided in this
  // round; once it reaches ROUND the deck stops and offers the next 6.
  const ROUND = 6;
  const roundDone = () => state.swipeRound || 0;
  function roundDeck() { return deck().slice(0, Math.max(0, ROUND - roundDone())); }
  // The first round is the top 6: nothing was decided before it.
  const firstRound = (all, d) => all.length - d.length - roundDone() <= 0;
  function swipeCard(m, i) {
    const p = m.p;
    const nd = nextDeadline(p);
    const deadline = nd.kind === "date" ? fmtDate(nd.d.date, { month: "short", day: "numeric" }) + " " + countdown(nd.d.date) : nd.kind === "rolling" ? "Rolling — apply early" : "Not posted yet";
    return (
      '<article class="scard' + (i === 0 ? " top" : "") + '" data-id="' + p.id + '" style="--i:' + i + '"' + (i === 0 ? ' tabindex="0" aria-label="' + esc(p.name) + '"' : ' aria-hidden="true"') + ">" +
      '<div class="scard-hero ph g-' + p.orientation + (p.photo ? " has-photo" : p.logo ? " has-logo" : "") + '">' +
      (p.photo ? '<img src="' + esc(p.photo) + '" alt="" draggable="false" referrerpolicy="no-referrer" data-fallback="1">' : p.logo ? logoImg(p).replace("<img ", '<img draggable="false" ') : "") +
      '<span class="stamp like" aria-hidden="true">SAVE</span><span class="stamp nope" aria-hidden="true">PASS</span>' +
      (m.pct != null ? '<span class="scard-match">' + m.pct + "% match</span>" : "") +
      '<div class="scard-mark ph-mark" aria-hidden="true">' + esc(p.short) + "</div>" +
      '<div class="scard-title">' + typeBadge(p) + ' <span class="scard-tag">' + esc(L.orientation[p.orientation]) + "</span>" +
      (p.audienceTag ? ' <span class="scard-tag aud">' + esc(p.audienceTag) + "</span>" : "") + "<h2>" + esc(p.name) + "</h2>" +
      "<p>" + I("pin") + " " + esc(p.base.split(" (")[0]) + "</p></div></div>" +
      '<div class="scard-body">' +
      '<div class="scard-stats"><div>' + I("cost") + "<strong>" + esc(compactCost(p)) + "</strong></div><div>" + I("cal") + "<strong>" + esc(p.length.split(" · ")[0].split(" (")[0]) + '</strong></div><div>' + I("clock") + "<strong>" + deadline + "</strong></div></div>" +
      (p.highlights.length ? '<ul class="scard-points">' + p.highlights.map((h) => "<li>" + esc(h) + "</li>").join("") + "</ul>" : '<p class="scard-blurb">' + esc(p.blurb) + "</p>") +
      (m.reasons.length ? '<div class="chips">' + m.reasons.slice(0, 5).map((r) => '<span class="chip ok">✓ ' + esc(r) + "</span>").join("") + "</div>" : "") +
      '<div class="scard-links">' +
      '<a class="btn sm" href="' + esc(p.website) + '" target="_blank" rel="noopener" tabindex="' + (i === 0 ? 0 : -1) + '">' + (p.websiteLabel ? esc(p.websiteLabel) : "Visit website") + " ↗</a>" +
      '<a class="btn ghost sm" href="#/program/' + p.id + '" tabindex="' + (i === 0 ? 0 : -1) + '">Full details</a></div>' +
      "</div></article>"
    );
  }
  function renderSwipe() {
    const all = matches();
    const d = deck();
    const savedHere = all.filter((m) => state.saved[m.p.id]).length;
    const seen = all.length - d.length;
    const hist = (state.swipeHistory || []).length;
    const r = roundDeck();
    if (d.length && !r.length) {
      // This round of 6 is done: offer the next 6 (and, on the tour, the tour panel offers the next stop).
      const first = firstRound(all, d), touring = TOUR && TOUR.active();
      $app.innerHTML =
        '<section class="quiz quiz-intro swipe-done"><h1>' + (first ? "That's your top " + roundDone() : "That's " + roundDone() + " more") + "</h1>" +
        '<p class="muted">' + (savedHere ? "You've saved <strong>" + savedHere + "</strong> " + (savedHere === 1 ? "program" : "programs") + " so far. " : "") +
        d.length + " more " + (d.length === 1 ? "match" : "matches") + " to go, next best first.</p>" +
        '<div class="end-actions">' +
        '<button class="btn' + (touring ? "" : " primary big") + '" data-act="swipe-more">Keep swiping: next ' + Math.min(ROUND, d.length) + "</button>" +
        (savedHere ? '<a class="btn" href="#/my-list">See my saved programs</a>' : "") +
        '<a class="btn ghost" href="#/results">Your top 3</a></div>' +
        (hist ? '<p class="small"><button class="btn ghost sm" data-act="swipe-undo">' + I("undo") + ' Undo last swipe</button></p>' : "") + "</section>";
      return;
    }
    if (!d.length) {
      $app.innerHTML =
        '<section class="quiz quiz-intro"><h1>' + (all.length ? "You've seen all your matches" : "No matches yet") + "</h1>" +
        '<p class="muted">' + (all.length ? "You saved <strong>" + savedHere + "</strong> of " + all.length + " programs." : "Try the quiz again with fewer must-haves.") + "</p>" +
        '<div class="end-actions">' +
        (savedHere ? '<a class="btn primary big" href="#/my-list">See my saved programs</a>' : "") +
        (all.length > savedHere ? '<button class="btn" data-act="swipe-reset">Review the ones I passed</button>' : "") +
        '<button class="btn" data-act="retake">Change answers</button><button class="btn" data-act="restart">' + I("undo") + ' Retake quiz</button><a class="btn ghost" href="#/browse">Browse all programs</a></div>' +
        (hist ? '<p class="small"><button class="btn ghost sm" data-act="swipe-undo">' + I("undo") + ' Undo last swipe</button></p>' : "") + "</section>";
      return;
    }
    $app.innerHTML =
      '<section class="swipe">' +
      '<div class="swipe-head"><div><h1>' + (firstRound(all, d) ? "Your top " : "Your next ") + (roundDone() + r.length) + "</h1>" + '<p class="small muted swipe-count">' + swipeCount(all) + "</p></div>" +
      '<div class="swipe-head-actions"><button class="btn ghost sm" data-act="retake">Change answers</button></div></div>' +
      '<div class="swipe-stage">' + r.slice(0, 3).map(swipeCard).reverse().join("") + "</div>" +
      '<div class="swipe-actions">' +
      '<button class="sbtn small" data-act="swipe-undo"' + (hist ? "" : " disabled") + ' aria-label="Undo last swipe" title="Undo">' + I("undo") + '</button>' +
      '<button class="sbtn nope" data-act="swipe-pass" aria-label="Pass" title="Pass (←)">' + I("x") + '</button>' +
      '<button class="sbtn small info" data-act="swipe-info" aria-label="See full details" title="Details (↑)">' + I("info") + '</button>' +
      '<button class="sbtn like" data-act="swipe-like" aria-label="Save for later" title="Save (→)">' + I("heart", true) + '</button>' +
      "</div>" +
      "</section>";
    bindTop();
  }
  function swipeCount(all) {
    const size = roundDone() + roundDeck().length, saved = all.filter((m) => state.saved[m.p.id]).length;
    return Math.min(roundDone() + 1, size) + " of " + size + " · " + all.length + " matches · " + saved + " saved";
  }

  // ---------- The deck ----------
  // The page is drawn once; after that each swipe only moves cards: the top card flies off from where it
  // is, at the speed it was thrown, the cards behind step forward (CSS transition on --i), and one new card
  // joins at the back. Nothing is rebuilt, so the next card never snaps or reloads its picture.
  // Motion stays within the site's rule: 300ms or less, eased out, no overshoot.
  const reduceMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let wheelLocked = false, wheelUnlockTimer = null;
  function lockWheel() {
    wheelLocked = true;
    clearTimeout(wheelUnlockTimer);
    wheelUnlockTimer = setTimeout(() => { wheelLocked = false; }, 400); // the momentum stream has to go quiet first
  }
  const stageEl = () => $app.querySelector(".swipe-stage");
  const topCard = () => $app.querySelector(".swipe-stage .scard.top");
  function setPull(card, x, y) {
    card._x = x; card._y = y;
    card.style.transform = "translate(" + x + "px," + y + "px) rotate(" + x / 16 + "deg)";
    card.style.setProperty("--like", Math.max(0, Math.min(1, x / 110)));
    card.style.setProperty("--nope", Math.max(0, Math.min(1, -x / 110)));
    // The card behind grows toward the front as this one is pulled away.
    const st = stageEl(); if (st) st.style.setProperty("--pull", Math.min(1, Math.abs(x) / 140).toFixed(3));
  }
  function springBack(card) {
    const st = stageEl();
    if (st) st.classList.remove("dragging");
    card.style.transition = "transform .22s cubic-bezier(.2, .8, .2, 1)";
    card.style.transform = "";
    card._x = card._y = 0;
    card.style.setProperty("--like", 0); card.style.setProperty("--nope", 0);
    if (st) st.style.setProperty("--pull", 0);
  }
  function decide(kind, speed) {
    const card = topCard(), st = stageEl();
    if (!card || !st) return;
    const id = card.dataset.id, dir = kind === "like" ? 1 : -1;
    if (kind === "like") state.saved[id] = true;
    else (state.passed = state.passed || {})[id] = true;
    state.swipeHistory = (state.swipeHistory || []).concat([{ id: id, kind: kind }]).slice(-30);
    state.swipeRound = roundDone() + 1;
    save();
    const hadFocus = card.contains(document.activeElement);
    // The leaving card: no longer the top, above everything, on its way out.
    card.classList.remove("top"); card.classList.add("leaving");
    card.setAttribute("aria-hidden", "true");
    const x0 = card._x || 0, y0 = card._y || 0;
    // It only needs to clear the stage: it fades out on the way.
    const dist = card.offsetWidth * 1.15;
    const ms = reduceMotion() ? 0 : 260;
    // Start the fly-out at the speed the card was let go, so it carries on instead of lurching or stalling:
    // the ease-out curve's starting slope (y1 / x1) is set to that speed. From a button or key, a plain ease-out.
    const v = speed ? Math.max(0.5, Math.abs(speed)) : 0; // never slower than 0.5px/ms, so it can't stall
    const y1 = v ? Math.max(0.04, Math.min(1, 0.3 * v * ms / dist)) : 0.7;
    const ease = "cubic-bezier(" + (v ? 0.3 : 0.25) + ", " + y1.toFixed(3) + ", 0.3, 1)";
    card.style.setProperty(kind === "like" ? "--like" : "--nope", 1);
    if (ms) {
      card.style.transition = "transform " + ms + "ms " + ease + ", opacity " + ms + "ms cubic-bezier(.5, 0, .9, .6)";
      const x1 = dir * (Math.abs(x0) + dist);
      card.style.transform = "translate(" + x1 + "px," + (y0 + 30) + "px) rotate(" + x1 / 16 + "deg)";
      card.style.opacity = "0";
      setTimeout(() => card.remove(), ms + 30);
    } else card.remove();
    st.classList.remove("dragging");
    st.style.setProperty("--pull", 0);
    // The rest step forward, and one more joins at the back (only from this round's 6).
    const d = roundDeck();
    const live = [...st.querySelectorAll(".scard:not(.leaving)")].reverse(); // front first
    live.forEach((c, k) => c.style.setProperty("--i", k));
    const have = live.length;
    if (have < 3 && d[have]) {
      const tmp = document.createElement("div");
      tmp.innerHTML = swipeCard(d[have], have);
      const fresh = tmp.firstElementChild;
      fresh.classList.add("entering");
      st.prepend(fresh);
      requestAnimationFrame(() => requestAnimationFrame(() => fresh.classList.remove("entering")));
    }
    const next = st.querySelector(".scard:not(.leaving)");
    const front = live[0];
    if (front) {
      front.classList.add("top");
      front.removeAttribute("aria-hidden");
      front.setAttribute("tabindex", "0");
      front.setAttribute("aria-label", (byId[front.dataset.id] || {}).name || "");
      front.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "0"));
      if (hadFocus) front.focus({ preventScroll: true });
      bindTop();
    }
    const cnt = $app.querySelector(".swipe-count"); if (cnt) cnt.textContent = swipeCount(matches());
    const badge = document.getElementById("saved-count"); if (badge) badge.textContent = savedCount();
    const undo = $app.querySelector('[data-act="swipe-undo"]'); if (undo) undo.disabled = false;
    if (!next) setTimeout(() => { if (current.view === "swipe") render(); }, ms + 40); // that was the last one
  }
  function undoSwipe() {
    const h = state.swipeHistory || [];
    const lastMove = h.pop();
    if (!lastMove) return;
    if (lastMove.kind === "like") delete state.saved[lastMove.id];
    else if (state.passed) delete state.passed[lastMove.id];
    state.swipeRound = Math.max(0, roundDone() - 1);
    save();
    if (current.view !== "swipe") location.hash = "#/swipe"; else render();
  }
  function bindTop() {
    const card = topCard(), st = stageEl();
    if (!card || card._bound) return;
    card._bound = true;
    let sx = 0, sy = 0, dx = 0, dy = 0, down = false, raf = 0, trail = [];
    const paint = () => { raf = 0; setPull(card, dx, dy * 0.4); };
    card.addEventListener("pointerdown", (e) => {
      if (!card.classList.contains("top") || e.button > 0 || e.target.closest("a, button")) return; // let links work normally
      down = true; sx = e.clientX; sy = e.clientY; dx = dy = 0; trail = [[e.timeStamp, 0]];
      card.setPointerCapture(e.pointerId);
      card.style.transition = "none";
      if (st) st.classList.add("dragging");
    });
    card.addEventListener("pointermove", (e) => {
      if (!down) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      trail.push([e.timeStamp, dx]); if (trail.length > 6) trail.shift();
      if (!raf) raf = requestAnimationFrame(paint); // one update per frame, however fast the pointer reports
    });
    const end = (e) => {
      if (!down) return;
      down = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; paint(); }
      // Speed over the last ~100ms of the drag, so a quick flick counts even if it's short.
      const now = e && e.timeStamp || performance.now();
      const old = trail.find((t) => now - t[0] <= 100) || trail[0];
      const vx = old && now > old[0] ? (dx - old[1]) / (now - old[0]) : 0;
      const flick = Math.abs(dx) > 30 && Math.abs(vx) > 0.45 && Math.sign(vx) === Math.sign(dx);
      if (dx > 100 || (flick && dx > 0)) return decide("like", vx);
      if (dx < -100 || (flick && dx < 0)) return decide("pass", vx);
      springBack(card);
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && e && e.type === "pointerup") location.hash = "#/program/" + card.dataset.id; // a tap opens details
    };
    card.addEventListener("pointerup", end);
    card.addEventListener("pointercancel", end);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter") location.hash = "#/program/" + card.dataset.id; });
    if (st && !st._wheel) {
      // Two-finger trackpad swipe (Mac) and horizontal mouse wheels: the top card follows your fingers.
      st._wheel = true;
      let wx = 0, idle = null, wlast = 0, wv = 0;
      st.addEventListener("wheel", (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical scrolling still scrolls the page
        e.preventDefault(); // also stops the browser's swipe-to-go-back gesture
        const c = topCard();
        if (!c || wheelLocked) { lockWheel(); return; } // still inside the last swipe's momentum
        const dt = e.timeStamp - wlast; wlast = e.timeStamp;
        wv = dt > 0 && dt < 80 ? -e.deltaX / dt : 0;
        wx -= e.deltaX;
        c.style.transition = "none"; st.classList.add("dragging");
        setPull(c, wx, 0);
        clearTimeout(idle);
        if (Math.abs(wx) > 120) { lockWheel(); const k = wx > 0 ? "like" : "pass"; wx = 0; return decide(k, wv); }
        idle = setTimeout(() => { wx = 0; const t = topCard(); if (t) springBack(t); }, 180); // fingers lifted before the threshold
      }, { passive: false });
    }
  }
  document.addEventListener("keydown", (e) => {
    if (current.view !== "swipe" || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || "")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); decide("like"); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); decide("pass"); }
    else if (e.key === "ArrowUp") { const c = $app.querySelector(".scard.top"); if (c) { e.preventDefault(); location.hash = "#/program/" + c.dataset.id; } }
    else if ((e.key === "z" && (e.metaKey || e.ctrlKey)) || e.key === "Backspace") { e.preventDefault(); undoSwipe(); }
  });

  function quizAct(act, el) {
    const q = quiz();
    const a = q.answers;
    const k = el && el.dataset.key, v = el && el.dataset.value;
    if (v === "__any") { // "Any" / "Don't care" / "Skip": an explicit choice that clears the group
      a.any[k] = true;
      if (act === "deal-pick") a.deal[k] = [];
      else if (act === "field-pick") a.field = [];
      else if (act === "city-pick") a.city = [];
      save(); const y0 = window.scrollY; render(); window.scrollTo(0, y0); return;
    }
    if (/^(deal|field|city)-pick$/.test(act)) a.any[k] = false;
    if (act === "deal-pick") {
      const def = DEAL[k];
      let arr = (a.deal[k] || []).slice();
      const i = arr.indexOf(v);
      if (def.multi) { if (i >= 0) arr.splice(i, 1); else arr.push(v); }
      else arr = i >= 0 ? [] : [v];
      a.deal[k] = arr;
    } else if (act === "mech-pick") {
      a.mechina = a.mechina[0] === v ? [] : [v];
    } else if (act === "pref-pick") {
      const cur = a.prefs[k] && a.prefs[k].want;
      a.prefs[k] = !+v ? { want: 0, weight: 0, dc: true } : cur === +v ? { want: 0, weight: 0 } : { want: +v, weight: 2 };
      if (k === "peers") delete a.prefs.intl;
    } else if (act === "peer-pick") { // "x,y" on the Peer mix pad; the same square again clears it
      const xy = v.split(",").map(Number), cur = a.prefs.peers || {}, ci = a.prefs.intl || {};
      if (cur.want === xy[0] && ci.want === xy[1]) { a.prefs.peers = { want: 0, weight: 0 }; delete a.prefs.intl; }
      else { a.prefs.peers = { want: xy[0], weight: 2 }; a.prefs.intl = { want: xy[1], weight: 2 }; }
    }
    else if (act === "city-pick") { const i = a.city.indexOf(v); if (i >= 0) a.city.splice(i, 1); else a.city.push(v); }
    else if (act === "field-pick") { const i = a.field.indexOf(v); if (i >= 0) a.field.splice(i, 1); else { if (a.field.length >= INTEREST_MAX) a.field.shift(); a.field.push(v); } }
    else if (act === "quiz-next") { q.step = Math.min(qSteps().length, q.step + 1); save(); render(); window.scrollTo(0, 0); return; }
    else if (act === "quiz-preview-end") { preview = null; savePreview(); location.hash = "#/admin/quiz"; return; }
    else if (act === "quiz-back") { q.step = Math.max(0, q.step - 1); save(); render(); window.scrollTo(0, 0); return; }
    else if (act === "quiz-finish") {
      q.done = true; q.step = 0;
      state.passed = {}; state.swipeHistory = []; state.swipeRound = 0;
      save();
      if (TOUR && TOUR.onQuizDone()) { window.scrollTo(0, 0); return; } // the site tour carries on to the swipe deck
      if (location.hash === "#/results") route(); else location.hash = "#/results";
      window.scrollTo(0, 0);
      return;
    }
    save();
    const y = window.scrollY, car = $app.querySelector(".pcar"), sl = car ? car.scrollLeft : 0;
    render();
    window.scrollTo(0, y); // keep your place while tapping options
    const car2 = $app.querySelector(".pcar");
    if (car2) {
      car2.scrollLeft = sl;
      if (act === "pref-pick" || act === "peer-pick") { // answered a card: bring the next unanswered one into view
        const cards = [...car2.querySelectorAll(".prow")], i = cards.findIndex((c) => c.dataset.k === k);
        const next = cards.slice(i + 1).find((c) => !c.classList.contains("active"));
        if (next) car2.scrollTo({ left: next.offsetLeft - car2.offsetLeft - 4, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    }
  }

  // ---------- Events ----------
  function bound(el, value) {
    const path = JSON.parse(el.dataset.bind);
    if (el.dataset.scope === "g") setPath(state, path, value);
    else setPath(ps(current.id), path, value);
    save();
  }

  $app.addEventListener("click", (e) => {
    const jump = e.target.closest("[data-jump]");
    if (jump) {
      e.preventDefault();
      const t = document.getElementById(jump.dataset.jump);
      if (t && t.tagName === "DETAILS") t.open = true;
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const el = e.target.closest("[data-act]");
    if (!el) {
      const cardEl = e.target.closest("[data-href]");
      if (cardEl && !e.target.closest("a, button, input, label")) location.hash = cardEl.dataset.href;
      return;
    }
    if (el.tagName === "INPUT" || el.tagName === "SELECT") return;
    const act = el.dataset.act;
    const s = current.id ? ps(current.id) : null;
    e.preventDefault();
    e.stopPropagation();
    if (/^(quiz-|deal-pick|mech-pick|pref-pick|peer-pick|city-pick|field-pick)/.test(act)) return quizAct(act, el);
    if (act.indexOf("comm-") === 0) return COMM.click(act, el);
    if (act === "share") return shareLink(el);
    if (act === "pcar" || act === "pcar-go") {
      const car = $app.querySelector(".pcar"); if (!car) return;
      const cards = [...car.querySelectorAll(".prow")], w = cards[0] ? cards[0].offsetWidth + 12 : 300;
      const smooth = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      if (act === "pcar") car.scrollBy({ left: +el.dataset.dir * w, behavior: smooth });
      else if (cards[+el.dataset.i]) car.scrollTo({ left: cards[+el.dataset.i].offsetLeft - car.offsetLeft - 4, behavior: smooth });
      return;
    }
    if (act === "swipe-like") return decide("like");
    if (act === "swipe-pass") return decide("pass");
    if (act === "swipe-undo") return undoSwipe();
    if (act === "swipe-info") { const c = $app.querySelector(".scard.top"); if (c) location.hash = "#/program/" + c.dataset.id; return; }
    if (act === "swipe-reset") { state.passed = {}; state.swipeRound = 0; save(); return render(); }
    if (act === "swipe-more") { state.swipeRound = 0; save(); render(); window.scrollTo(0, 0); return; }
    if (act === "restart" && preview) { preview.quiz = { v: 3, step: 1, done: false, answers: {} }; savePreview(); if (location.hash === "#/start") render(); else location.hash = "#/start"; return; }
    if (act === "restart") {
      const before = JSON.stringify({ quiz: state.quiz, passed: state.passed, swipeHistory: state.swipeHistory, swipeRound: state.swipeRound });
      state.quiz = { v: 3, step: 1, done: false, answers: {} };
      state.passed = {}; state.swipeHistory = []; state.swipeRound = 0;
      save();
      if (location.hash === "#/start") render(); else location.hash = "#/start";
      window.scrollTo(0, 0);
      undoToast("Quiz answers cleared. Saved programs stay saved.", () => {
        const b = JSON.parse(before);
        state.quiz = b.quiz; state.passed = b.passed || {}; state.swipeHistory = b.swipeHistory || []; state.swipeRound = b.swipeRound || 0;
        save();
        const to = quiz().done ? "#/results" : "#/start";
        if (location.hash === to) render(); else location.hash = to;
      });
      return;
    }
    if (act === "retake") {
      quiz().step = 1;
      save();
      if (location.hash === "#/start") render(); else location.hash = "#/start";
      return;
    }
    if (act === "type-open") { const w = el.closest(".tdisc"); return typePickerOpen(w, !w.classList.contains("open")); }
    if (act === "type-pick") {
      const w = el.closest(".tdisc"), v = el.dataset.value || "";
      w.querySelectorAll(".td-opt").forEach((o) => o.setAttribute("aria-checked", String(o === el)));
      setTimeout(() => { typePickerOpen(w, false); filters().type = v; save(); render(); const b = $app.querySelector(".td-btn"); if (b) b.focus({ preventScroll: true }); }, 220);
      return;
    }
    if (act === "cmp-add") {
      const l = cmpList();
      if (l.indexOf(el.dataset.id) < 0) { if (l.length >= CMP_MAX) l.pop(); l.push(el.dataset.id); }
      save(); location.hash = "#/compare"; return;
    }
    if (act === "orbit-go") return ringGo(+el.dataset.d);
    if (act === "orbit-cmp") {
      const l = cmpList(), at = l.indexOf(el.dataset.id);
      if (at >= 0) l.splice(at, 1); else if (l.length < CMP_MAX) l.push(el.dataset.id);
      const y = window.scrollY;
      save(); render(); window.scrollTo(0, y);
      const b = $app.querySelector(".orbit-card.front [data-act=orbit-cmp]");
      if (b) b.focus({ preventScroll: true });
      return;
    }
    if (act === "cmp-star") {
      const k = el.dataset.k, l = (state.cmpStar = Array.isArray(state.cmpStar) ? state.cmpStar : []), at = l.indexOf(k);
      if (at >= 0) l.splice(at, 1); else { l.push(k); cmpPop = k; }
      save(); render();
      const f = $app.querySelector('[data-act="cmp-star"][data-k="' + CSS.escape(k) + '"]');
      if (f) f.focus({ preventScroll: true });
      return;
    }
    if (act === "cmp-remove") { cmpList().splice(+el.dataset.i, 1); save(); return render(); }
    if (act === "cmp-top3") { state.compare = matches().slice(0, 3).map((m) => m.p.id); save(); location.hash = "#/compare"; return; }
    if (act === "toggle-filters") { filters().open = !filters().open; save(); return render(); }
    if (act === "toggle-deadlines") { filters().dlOpen = !filters().dlOpen; save(); return render(); }
    if (act === "acc-all") {
      const all = [...$app.querySelectorAll("details.acc")], openAll = all.some((d) => !d.open);
      all.forEach((d) => (d.open = openAll));
      el.textContent = openAll ? "Close all" : "Open all";
      return;
    }
    if (act === "save") {
      state.saved[el.dataset.id] = !state.saved[el.dataset.id];
      if (!state.saved[el.dataset.id]) delete state.saved[el.dataset.id];
    } else if (act === "filter") {
      const arr = filters()[el.dataset.group];
      const i = arr.indexOf(el.dataset.value);
      if (i >= 0) arr.splice(i, 1); else arr.push(el.dataset.value);
    } else if (act === "clear-filters") {
      const old = state.filters || {};
      state.filters = { sort: old.sort, type: old.type, open: old.open, dlOpen: old.dlOpen };
    } else if (act === "add-rec") {
      s.recs.push({ name: "", role: "", status: "" });
    } else if (act === "del-rec") {
      s.recs.splice(+el.dataset.i, 1);
    } else if (act === "add-college") {
      const inp = document.getElementById("new-college");
      const name = inp ? inp.value.trim() : "";
      const ci = collegeInfo(name);
      state.colleges.push({
        name: ci ? ci.name : name,
        policy: ci ? collegeSummary(ci) : "",
        deadline: ci && ci.deadlineDate ? ci.deadlineDate : "",
        status: "",
      });
    } else if (act === "col-toggle") {
      const nm = state.colleges[+el.dataset.i].name;
      state.colOpen = state.colOpen || {};
      state.colOpen[nm] = !state.colOpen[nm];
    } else if (act === "col-add") {
      const name = (el.dataset.name || "").trim();
      if (!name || myIndex(name) >= 0) return;
      state.colOpen = state.colOpen || {};
      const ci = collegeInfo(name);
      const nf = notFoundList().find((n) => norm(n.name) === norm(name));
      state.colleges.push({ name: ci ? ci.name : nf ? nf.name : name, policy: ci ? collegeSummary(ci) : "", deadline: ci && ci.deadlineDate ? ci.deadlineDate : "", status: "", app: "", plan: "", appDeadline: "", notes: "" });
      state.colOpen[state.colleges[state.colleges.length - 1].name] = true; // a just-added college opens so you can fill it in
    } else if (act === "del-college") {
      const at = +el.dataset.i, gone = state.colleges.splice(at, 1)[0];
      if (gone) undoToast("Removed " + (gone.name || "the college") + " from every program page.", () => { state.colleges.splice(Math.min(at, state.colleges.length), 0, gone); save(); render(); });
    } else if (act === "add-essay") {
      const pr = document.getElementById("ce-prompt"), li = document.getElementById("ce-limit");
      if (!pr.value.trim()) { pr.focus(); return; }
      s.customEssays.push({ prompt: pr.value.trim(), limit: li.value.trim(), status: "" });
    } else if (act === "del-essay") {
      s.customEssays.splice(+el.dataset.i, 1);
    } else if (act === "add-part") {
      const np = document.getElementById("np-name");
      const v = np.value.trim();
      if (!v) { np.focus(); return; }
      if (allParts(byId[current.id]).indexOf(v) < 0) s.extraParts.push(v);
    } else if (act === "del-part") {
      s.extraParts.splice(+el.dataset.i, 1);
    } else return;
    save();
    render();
  });

  $app.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.cost) { if (el.tagName === "SELECT" || el.type === "checkbox") costInput(el, true); return; }
    if (el.dataset.bind) {
      const isText = el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && el.type !== "date" && el.type !== "checkbox");
      if (isText) return; // already saved on input; re-rendering on blur would swallow the next click
      bound(el, el.type === "checkbox" ? el.checked : el.value);
      render(); // selects, checkboxes and dates refresh progress, badges and the timeline
      return;
    }
    const act = el.dataset.act;
    if (act === "toggle") { filters()[el.dataset.key] = el.checked; save(); render(); }
    else if (act === "sort") { filters().sort = el.value; save(); render(); }
    else if (act === "cmp-same") { state.cmpSame = el.checked; cmpReveal = el.checked; save(); render(); }
    else if (act === "cmp-pick") {
      const l = cmpList(), i = +el.dataset.i;
      if (el.value) { const at = l.indexOf(el.value); if (at >= 0) l.splice(at, 1); l.splice(Math.min(i, l.length), i < l.length ? 1 : 0, el.value); }
      state.compare = l.slice(0, CMP_MAX); save(); render();
    }
    else if (act === "cost-range") { // re-render the grid once the slider is released (or per arrow key)
      filters().maxCost = budgetValue(el); save();
      const y = window.scrollY; render(); window.scrollTo(0, y);
      const r = $app.querySelector('[data-act="cost-range"]'); if (r) r.focus();
    }
  });

  // Real cost calculator: typing updates the total in place (keeps focus); selects and checkboxes redraw the calculator.
  function costInput(el, redraw) {
    const id = el.dataset.id, p = byId[id], s = ps(id), c = (s.cost = s.cost || {}), k = el.dataset.cost;
    c[k] = el.type === "checkbox" ? el.checked : el.value;
    if (k === "city") c.flights = ""; // new city: use its fare range
    save();
    const box = el.closest(".costcalc");
    if (!box || !p) return;
    if (!redraw) {
      const out = box.querySelector(".cc-out"); if (!out) return;
      const num = (x) => (x ? +x.textContent.replace(/[^0-9.]/g, "") : NaN), was = num(out.querySelector(".cc-net"));
      out.innerHTML = COST.summary(p, DETAILS[id] || {}, c, { esc, I });
      const net = out.querySelector(".cc-net"), now = num(net);
      if (net && was === was && now === now && was !== now) net.classList.add(now > was ? "net-up" : "net-down");
      return;
    }
    const ways = box.querySelector(".cc-ways"), open = ways && ways.open, y = window.scrollY;
    box.outerHTML = COST.render(p, DETAILS[id] || {}, c, { esc, I });
    const nb = $app.querySelector('.costcalc[data-cost-for="' + id + '"]');
    if (nb && open) nb.querySelector(".cc-ways").open = true;
    window.scrollTo(0, y);
    const again = nb && nb.querySelector('[data-cost="' + k + '"]'); if (again) again.focus();
  }
  $app.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.cost && el.tagName === "INPUT" && el.type !== "checkbox") return costInput(el, false);
    if (el.dataset.bind && (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && el.type !== "date" && el.type !== "checkbox"))) {
      bound(el, el.value); // typing saves without re-rendering, so focus is kept
    } else if (el.dataset.act === "budget-range" || el.dataset.act === "cost-range") {
      const v = budgetValue(el);
      el.setAttribute("aria-valuetext", budgetLabel(v));
      el.closest(".budget-slider").querySelector(".bs-val").textContent = budgetLabel(v);
      const track = el.closest(".ruler-track");
      if (track) track.style.setProperty("--p", ((+el.value - BUDGET_MIN) / (BUDGET_TOP - BUDGET_MIN)).toFixed(4));
      if (el.dataset.act === "budget-range") {
        quiz().answers.deal.max = v;
        save();
        const n = matches().length, lc = $app.querySelector(".live-count");
        if (lc) lc.innerHTML = liveCount(n);
      }
    } else if (el.dataset.act === "college-search") {
      state.collegeQuery = el.value;
      const pos = el.selectionStart;
      render();
      const c = $app.querySelector('[data-act="college-search"]');
      if (c) { c.focus(); c.setSelectionRange(pos, pos); }
    } else if (el.dataset.act === "search") {
      filters().q = el.value;
      save();
      const pos = el.selectionStart;
      render();
      const s = $app.querySelector('[data-act="search"]');
      if (s) { s.focus(); s.setSelectionRange(pos, pos); }
    }
  });

  // A program photo that fails to load falls back to the illustrated card (no inline handlers: the CSP forbids them).
  document.addEventListener("error", (e) => {
    const t = e.target;
    if (t && t.tagName === "IMG" && t.dataset.fill) { t.remove(); return; }
    if (t && t.tagName === "IMG" && t.dataset.fallback) {
      const box = t.parentNode;
      const fill = box && box.querySelector(".ph-fill"); if (fill) fill.remove();
      if (box) { box.classList.remove("has-photo", "has-logo", "has-logo-img"); if ((box.classList.contains("logo") || box.classList.contains("org-logo")) && !box.textContent) box.textContent = (byId[box.dataset.short ? "" : current.id] || {}).short || box.dataset.short || ""; }
      t.remove();
    }
  }, true);

  // The program-page photo box takes the photo's own shape (up to a maximum height), so nothing is cut off.
  document.addEventListener("load", (e) => {
    const t = e.target;
    if (t && t.tagName === "IMG" && t.dataset.fallback && t.naturalWidth && t.parentNode && t.parentNode.classList.contains("detail-banner"))
      t.parentNode.style.setProperty("--ar", String(t.naturalWidth / t.naturalHeight));
  }, true);

  // Hover tooltip for chart marks ([data-tip]); values are also printed as text, so this is a convenience.
  const tip = document.createElement("div");
  tip.className = "viz-tip"; tip.hidden = true; document.body.appendChild(tip);
  document.addEventListener("mouseover", (e) => {
    const t = e.target.closest && e.target.closest("[data-tip]");
    if (!t) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip; tip.hidden = false;
  });
  document.addEventListener("mousemove", (e) => {
    if (tip.hidden) return;
    const w = tip.offsetWidth;
    tip.style.left = Math.min(window.innerWidth - w - 8, e.clientX + 12) + "px";
    tip.style.top = e.clientY + 14 + "px";
  });

  // The phone menu and the nav highlight live in topbar.js (shared with the map page).
  window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); });
  // Remember which program-page drawers are open, so a redraw (after any edit) keeps them open.
  document.addEventListener("toggle", (e) => {
    const d = e.target;
    if (!d.classList || !d.classList.contains("acc") || !accFor) return;
    (openSecs[accFor] = openSecs[accFor] || {})[d.dataset.sec] = d.open;
    const btn = $app.querySelector('[data-act="acc-all"]');
    if (btn) btn.textContent = [...$app.querySelectorAll("details.acc")].some((x) => !x.open) ? "Open all" : "Close all";
  }, true);
  document.getElementById("as-of").textContent = fmtDate(D.asOf);
  document.getElementById("cycle").textContent = D.cycle;

  // ---------- Admin ----------
  // The editor lives in admin.js, which only loads for admins. The database enforces who can write
  // (row-level security with is_admin()); hiding the link is only for tidiness.
  let isAdmin = false;
  async function checkAdmin() {
    try {
      const { data, error } = await sb.rpc("is_admin");
      isAdmin = !error && data === true;
    } catch (e) { isAdmin = false; }
    document.getElementById("acct-admin").hidden = !isAdmin;
    document.getElementById("acct-tour").hidden = !isAdmin; // admins can replay the tour as often as they like
  }
  let adminScript = null;
  function renderAdmin() {
    if (!isAdmin) { $app.innerHTML = '<div class="empty"><h2>Admins only</h2><p class="muted">This page is for editing the site\'s program and college data.</p><a class="btn" href="#/">Back to home</a></div>'; return; }
    const go = () => window.GYF_ADMIN.render(adminCtx(), current.id);
    if (window.GYF_ADMIN) return go();
    $app.innerHTML = '<p class="muted">Loading the editor…</p>';
    if (!adminScript) {
      adminScript = document.createElement("script");
      adminScript.src = "/js/admin.js";
      adminScript.addEventListener("error", () => { adminScript = null; $app.innerHTML = '<p class="callout bad">Couldn\'t load the editor. Refresh to try again.</p>'; });
      document.body.appendChild(adminScript);
    }
    adminScript.addEventListener("load", () => { if (current.view === "admin") go(); });
  }
  const adminCtx = () => ({
    sb, $app, esc, I, fmtDate, D, byId, userId, BUILTIN, EDITS, COLLEGES: RAW_COLLEGES, DETAILS: RAW_DETAILS, TIME: RAW_TIME,
    programProblems, collegeProblems, setEdit, clone, banner,
    // The quiz designer (quizdesign.js): what the quiz can ask, the layouts, and preview/publish hooks.
    QUIZ: {
      questions: () => Object.keys(QUESTIONS).map((id) => Object.assign({ id: id }, QUESTIONS[id], { options: id === "budget" ? null : isPrefQ(id) ? null : id === "field" ? INTEREST_KEYS.map(interestLabel) : id === "city" ? CITY_PICKS.map((k) => L.city[k]) : (id === "mechina" ? MECH_Q : DEAL[id]).options.map((o) => o[2]) })),
      presets: () => QUIZ_PRESETS.map((p) => ({ id: p.id, name: p.name, about: p.about, layout: sanitizeLayout(p.layout) })),
      sanitize: sanitizeLayout,
      published: () => (publishedLayout ? sanitizeLayout(publishedLayout) : null),
      publishedAt: () => publishedAt,
      live: () => sanitizeLayout(publishedLayout || QUIZ_PRESETS[0].layout),
      setPublished: setPublishedLayout,
      count: () => D.programs.length,
      mechinot: () => D.programs.filter((p) => p.type === "mechina").length,
      preview: (layout) => { preview = { layout: sanitizeLayout(layout), quiz: { v: 3, step: 0, done: false, answers: {} } }; savePreview(); location.hash = "#/start"; },
    },
  });

  // ---------- Community (community.js) ----------
  const COMM = window.GYF_COMMUNITY({
    sb: () => (userId ? sb : null), userId: () => userId, isAdmin: () => isAdmin, isView: (v) => current.view === v,
    esc, I, byId, D, banner, render, fmtDate, undoToast, shareBtn,
    savedIds: () => Object.keys(state.saved).filter((k) => state.saved[k] && byId[k]),
    // "I'm not in a group" on the join card: kept in the account so it stays hidden on every device.
    nudgeOff: () => state.groupNudge === "off",
    setNudgeOff: (v) => { if (v) state.groupNudge = "off"; else delete state.groupNudge; save(); },
  });

  // The signed-in student (name and email), for "Offer to talk"; null for guests.
  let me = null;
  HELP.wire({ sb: () => sb, me: () => me });

  // ---------- Site tour (tour.js): new students go through the quiz, Home and each page ----------
  const TOUR = window.GYF_TOUR ? window.GYF_TOUR({
    view: () => current.view, quizDone: () => quiz().done, count: () => D.programs.length,
    // The program page it shows: your best match, or else the first program with a logo.
    topId: () => { const m = quiz().done ? matches() : []; const p = (m[0] && m[0].p) || D.programs.find((x) => x.logo) || D.programs[0]; return p ? p.id : ""; },
    guest: () => !userId,
    fresh: () => !quiz().done && !savedCount() && !Object.keys(state.p).length && !(state.colleges || []).length,
    getTour: () => state.tour, setTour: (v) => { state.tour = v; save(); },
    rerender: render, undoToast, I: (n) => I(n, true),
    swipeRoundDone: () => quiz().done && !!deck().length && !roundDeck().length,
  }) : null;
  const tourAgain = document.getElementById("tour-again");
  if (tourAgain && TOUR) tourAgain.addEventListener("click", () => { window.scrollTo(0, 0); TOUR.restart(); });
  const acctTour = document.getElementById("acct-tour");
  if (acctTour && TOUR) acctTour.addEventListener("click", () => {
    const menu = document.getElementById("account"); if (menu) menu.open = false;
    window.scrollTo(0, 0); TOUR.restart();
  });

  // ---------- Delete my account ----------
  // Shown only when the server has the Supabase secret key (api/config says so). The secret key stays
  // on the server: api/delete-account checks who's asking with their login token, then deletes them.
  async function setupAccountDeletion() {
    let on = false;
    try { on = !!(window.GYF_CONFIG && window.GYF_CONFIG.accountDeletion); } catch (e) { on = false; }
    const btn = document.getElementById("acct-close");
    btn.hidden = !on;
    if (on && !btn.dataset.wired) { btn.dataset.wired = "1"; btn.addEventListener("click", deleteAccount); }
  }
  async function deleteAccount() {
    if (!confirm("Delete your account? This removes your login and everything you've saved, on every device. It can't be undone.")) return;
    if (prompt('To confirm, type DELETE') !== "DELETE") return banner("Account not deleted.");
    const { data: sess } = await sb.auth.getSession();
    const token = sess && sess.session && sess.session.access_token;
    let res;
    try { res = await fetch("/api/delete-account", { method: "POST", headers: { Authorization: "Bearer " + token } }); } catch (e) { res = null; }
    if (!res || !res.ok) {
      let msg = "Couldn't delete your account. Try again in a minute.";
      try { msg = (await res.json()).error || msg; } catch (e) { /* keep default */ }
      return banner(msg);
    }
    clearTimeout(saveTimer); saveTimer = null; remoteOk = false;
    try { Object.keys(localStorage).filter((k) => k.indexOf(STORE_KEY) === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
    try { await sb.auth.signOut({ scope: "local" }); } catch (e) { /* the account is gone either way */ }
    location.replace("/login?deleted=1");
  }

  // A group invite link (/?invite=bbyo#/community/org/bbyo): remember the group for 30 days so it survives
  // signing up (community.js shows it first on the join card), then take ?invite out of the address.
  const INVITE_KEY = "gyf:invite";
  function takeInvite() {
    const m = /[?&]invite=([a-z0-9-]{1,40})(?=&|$)/.exec(location.search);
    if (!m) return;
    try { localStorage.setItem(INVITE_KEY, JSON.stringify({ id: m[1], t: Date.now() })); } catch (e) { /* ignore */ }
    const rest = location.search.replace(/([?&])invite=[^&]*&?/, "$1").replace(/[?&]$/, "");
    history.replaceState(null, "", location.pathname + rest + location.hash);
  }
  // Someone who opened an invite link while signed out lands on that group's page once they're in (within a day).
  function landInvite() {
    try {
      const v = JSON.parse(localStorage.getItem(INVITE_KEY) || "null");
      if (!v || v.landed || Date.now() - v.t > 864e5) return;
      v.landed = true;
      localStorage.setItem(INVITE_KEY, JSON.stringify(v));
      if (!location.hash || location.hash === "#" || location.hash === "#/") history.replaceState(null, "", location.pathname + location.search + "#/community/org/" + v.id);
    } catch (e) { /* ignore */ }
  }

  async function init() {
    takeInvite();
    if (!HAS_BACKEND) {
      state = loadLocal();
      return route();
    }
    try {
      sb = await window.GYF_SB();
    } catch (e) {
      // Not configured yet → the login page explains what's missing.
      if (e.setup) return location.replace("/login");
      state = loadLocal();
      banner("Couldn't reach the server, so changes are only saved in this browser for now.");
      return route();
    }
    const { data: sess } = await sb.auth.getSession();
    if (!sess.session) {
      if (!isGuest()) return location.replace("/login");
      // Guest: the whole site works; saving stays in this browser, and Community asks you to sign up.
      if (location.search) history.replaceState(null, "", "/" + location.hash);
      state = loadLocal();
      document.getElementById("guest-tools").hidden = false;
      document.getElementById("storage-note").textContent = "Your list stays in this browser.";
      await loadEdits().catch(() => {});
      if (TOUR) TOUR.maybeStart();
      return route();
    }
    endGuest();
    const user = sess.session.user;
    userId = user.id;
    document.getElementById("user-name").textContent = (user.user_metadata && user.user_metadata.name) || user.email;
    me = { name: (user.user_metadata && user.user_metadata.name) || "", email: user.email };
    document.getElementById("account").hidden = false;
    document.getElementById("acct-download").addEventListener("click", () => downloadData(user.email));
    document.getElementById("acct-delete").addEventListener("click", deleteData);
    flushErrors();
    document.getElementById("logout").addEventListener("click", async () => {
      try { sessionStorage.removeItem(DEMO_STARTED); } catch (e) { /* ignore */ }
      await pushRemote();
      await sb.auth.signOut();
      location.replace("/login");
    });
    sb.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_OUT") return;
      try { sessionStorage.removeItem(DEMO_STARTED); } catch (e) { /* ignore */ }
      location.replace("/login");
    });

    demo = DEMO_EMAILS.indexOf(String(user.email || "").toLowerCase()) !== -1;
    if (demo) return startDemo(user);

    const [{ data: row, error }] = await Promise.all([
      sb.from(TABLE).select("state, updated_at").eq("user_id", userId).maybeSingle(),
      loadEdits().catch((e) => logError("Loading edits failed: " + (e && e.message))),
      checkAdmin(),
      setupAccountDeletion(),
    ]);
    if (error) {
      remoteOk = false;
      state = loadLocal();
      banner("Your progress is being saved in this browser only, because the account database isn't set up yet (run supabase/schema.sql).");
    } else {
      remoteOk = true;
      const local = loadLocal();
      if (row) lastSeen = row.updated_at;
      if (row && row.state && typeof row.state === "object") state = Object.assign(blankState(), row.state);
      else if (Object.keys(local.saved).length || Object.keys(local.p).length) { state = local; save(); } // first sync
      else { // a guest who just made an account: bring their list along
        const g = guestCopy();
        if (g && (Object.keys(g.saved).length || Object.keys(g.p).length || g.colleges.length)) {
          state = g; saveLocal();
          try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
          // Saving clears the banner, so say hello once the copy is safely in the account.
          Promise.resolve(pushRemote()).then(() => banner("Welcome! Everything you saved in this browser is now in your account."));
        }
      }
      document.getElementById("storage-note").textContent = "";
    }
    landInvite();
    if (TOUR) TOUR.maybeStart();
    route();
    // Fetch Community's data while the browser is idle, so the tab opens straight to its content.
    (window.requestIdleCallback || ((f) => setTimeout(f, 400)))(() => { Promise.resolve(COMM.load()).catch(() => {}); });
  }
  // The demo account: wipe anything left from before (the account copy, this browser's copies, community
  // data) once per login, open the quiz, and never write to the account while the demo runs.
  async function startDemo(user) {
    remoteOk = false;
    let fresh = true;
    try { fresh = sessionStorage.getItem(DEMO_STARTED) !== user.id; } catch (e) { /* storage blocked: always fresh */ }
    await Promise.all([loadEdits().catch((e) => logError("Loading edits failed: " + (e && e.message))), checkAdmin()]);
    if (fresh) {
      state = blankState();
      try {
        Object.keys(localStorage).filter((k) => k.indexOf(STORE_KEY) === 0).forEach((k) => localStorage.removeItem(k));
        sessionStorage.removeItem(localKey());
        sessionStorage.setItem(DEMO_STARTED, user.id);
      } catch (e) { /* ignore */ }
      try { await sb.from(TABLE).update({ state: blankState(), updated_at: new Date().toISOString() }).eq("user_id", userId); } catch (e) { /* no row yet */ }
      if (COMM) { try { await COMM.deleteAll(); } catch (e) { /* the tables may not exist yet */ } }
      saveLocal();
      if (location.hash !== "#/start") history.replaceState(null, "", "/#/start");
    } else {
      state = loadLocal();
    }
    banner("Demo account: you start fresh at the quiz each time you log in, and nothing is kept.");
    document.getElementById("storage-note").textContent = "This is the demo account, so nothing you do here is saved.";
    if (TOUR) TOUR.maybeStart();
    route();
  }
  init();
})();
