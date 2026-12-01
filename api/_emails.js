// Shared pieces of the automated emails: which dates to remind about, and what the emails say.
// Files in api/ that start with "_" are not web routes on Vercel; api/cron/emails.js uses this one.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SITE = "https://www.myisraelgapyear.com";
const NAME = "My Israel Gap Year";
const ISO = /^\d{4}-\d{2}-\d{2}$/;

// ---------- Program data ----------
// The site's built-in program list lives in public/js/data.js (a browser script that sets
// window.GYF_DATA). Run it in a sandbox to get the same list the site shows.
function builtinPrograms() {
  const tries = [path.join(__dirname, "..", "public", "js", "data.js"), path.join(process.cwd(), "public", "js", "data.js")];
  const file = tries.find((f) => fs.existsSync(f));
  if (!file) throw new Error("public/js/data.js not found");
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox, { timeout: 2000 });
  const D = sandbox.window.GYF_DATA || {};
  if (D.offSite) OFF_SITE = { types: D.offSite.types || [], ids: D.offSite.ids || [] };
  return D.programs || [];
}
// Programs kept in the data but off the site (GYF_DATA.offSite in data.js, the same list the site uses).
let OFF_SITE = { types: [], ids: [] };
// Admin edits (programs table) replace the built-in entry with the same id; data.hidden takes it off the site.
function mergePrograms(builtin, edits) {
  const byId = {};
  builtin.forEach((p) => (byId[p.id] = p));
  (edits || []).forEach((row) => {
    if (!row || !row.data || typeof row.data !== "object") return;
    if (row.data.hidden) delete byId[row.id];
    else if (row.data.app && Array.isArray(row.data.app.deadlines)) byId[row.id] = Object.assign({}, row.data, { id: row.id });
  });
  Object.keys(byId).forEach((id) => { if (OFF_SITE.types.indexOf(byId[id].type) >= 0 || OFF_SITE.ids.indexOf(id) >= 0) delete byId[id]; });
  return byId;
}

// ---------- Dates ----------
// "Today" for students is US Eastern time.
function todayIn(tz, now) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz || "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now || new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return get("year") + "-" + get("month") + "-" + get("day");
}
function daysBetween(fromIso, toIso) {
  return Math.round((Date.parse(toIso + "T00:00:00Z") - Date.parse(fromIso + "T00:00:00Z")) / 86400000);
}
function fmt(iso) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

// Everything with a date that a student should hear about, from their saved programs and colleges.
// Mirrors the timeline on each program page, minus anything their tracker says is already handled.
function datesFor(state, programsById) {
  const out = [];
  const st = state && typeof state === "object" ? state : {};
  const saved = st.saved && typeof st.saved === "object" ? st.saved : {};
  const per = st.p && typeof st.p === "object" ? st.p : {};
  const add = (date, what, where, id) => { if (typeof date === "string" && ISO.test(date)) out.push({ date, what: String(what || "Deadline"), where, id }); };
  Object.keys(saved).forEach((id) => {
    const p = programsById[id];
    if (!saved[id] || !p || !p.app) return;
    const s = per[id] && typeof per[id] === "object" ? per[id] : {};
    const a = p.app, dc = a.decision || {};
    if (s.result === "rejected" || s.result === "withdrew") return;
    if (!s.result) (a.deadlines || []).forEach((d) => d && add(d.date, d.label, p.name, id));
    const dep = a.fees && a.fees.depositDeadline;
    if (dep && !s.committed && !(a.deadlines || []).some((d) => d && d.date === dep)) add(dep, "Deposit due", p.name, id);
    if (s.interviewDate) add(s.interviewDate, "Your interview", p.name, id);
    if (s.result === "applied" || s.result === "waiting") add(dc.release || s.release, "Decision release", p.name, id);
    if (s.result === "accepted" && !s.committed) add(s.commit || dc.commit, "Commit deadline", p.name, id);
  });
  (Array.isArray(st.colleges) ? st.colleges : []).forEach((c, i) => {
    if (!c || c.status || c.app === "rejected") return;
    add(c.deadline, "Ask for your gap year deferral", c.name || "College", "college:" + (c.name || i));
  });
  return out;
}

// Reminders go out once a week ahead (2-7 days left) and once more at the last minute (today or tomorrow).
// If the daily job misses a day, the next run still catches the date.
function dueReminders(userId, state, programsById, today) {
  return datesFor(state, programsById)
    .map((d) => Object.assign(d, { days: daysBetween(today, d.date) }))
    .filter((d) => d.days >= 0 && d.days <= 7)
    .map((d) => Object.assign(d, { stage: d.days <= 1 ? "last" : "week", key: [userId, d.id, d.date, d.what, d.days <= 1 ? "last" : "week"].join("|").slice(0, 300) }))
    .sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : x.where < y.where ? -1 : 1));
}

// ---------- Emails ----------
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const when = (days) => (days === 0 ? "today" : days === 1 ? "tomorrow" : "in " + days + " days");

// Same look as the sign-in emails in supabase/email-templates.
function shell(title, bodyHtml, footHtml) {
  return '<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#f4f5f7;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:32px 12px;"><tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;border:1px solid #e3e6eb;">' +
    '<tr><td style="padding:28px 32px 8px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>' +
    '<td style="vertical-align:middle;"><img src="' + SITE + '/static/logo-email.png" width="48" height="48" alt="" style="display:block;border:0;"></td>' +
    '<td style="vertical-align:middle;padding-left:10px;font-family:Georgia,\'Times New Roman\',serif;font-size:19px;font-weight:700;color:#0f1217;">' +
    '<span style="display:block;margin-bottom:5px;font-family:Arial,Helvetica,sans-serif;font-size:9px;font-weight:700;letter-spacing:4px;color:#b07a1e;">MY</span><span style="color:#0038b8;">Israel</span> Gap Year</td>' +
    '</tr></table></td></tr>' +
    '<tr><td style="padding:12px 32px 4px;font-family:Arial,Helvetica,sans-serif;">' +
    '<h1 style="margin:0 0 12px;font-size:20px;color:#0f1217;">' + esc(title) + "</h1>" + bodyHtml + "</td></tr>" +
    '<tr><td style="padding:20px 32px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#8a8f9c;">' + footHtml + "</td></tr>" +
    "</table></td></tr></table></body></html>";
}
const button = (href, label) =>
  '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0 0;"><tr><td style="border-radius:8px;background:#2f5fe0;">' +
  '<a href="' + esc(href) + '" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">' + esc(label) + "</a></td></tr></table>";
const p = (html) => '<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#33384a;">' + html + "</p>";

function reminderEmail(items, unsubUrl) {
  const first = items[0];
  const subject = items.length === 1
    ? first.what + " " + when(first.days) + ": " + first.where
    : items.length + " gap year dates coming up, the first " + when(first.days);
  const rows = items.map((d) =>
    '<tr><td style="padding:10px 0;border-top:1px solid #eceef2;font-size:14px;line-height:1.45;color:#33384a;">' +
    '<strong style="color:#0f1217;">' + esc(d.where) + "</strong><br>" + esc(d.what) + " · " + esc(fmt(d.date)) +
    ' <span style="color:' + (d.days <= 1 ? "#b3261e" : "#6b7180") + ';font-weight:700;">(' + when(d.days) + ")</span></td></tr>").join("");
  const html = shell("Coming up", p("From the programs and colleges on your list:") +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + rows + "</table>" +
    button(SITE + "/#/my-list", "Open my list"),
    "You get these because you turned on deadline emails. Dates come from each program's published information; always confirm with the program.<br>" +
    '<a href="' + esc(unsubUrl) + '" style="color:#6b7180;">Turn off deadline emails</a>');
  const text = "Coming up, from the programs and colleges on your list:\n\n" +
    items.map((d) => "- " + d.where + ": " + d.what + ", " + fmt(d.date) + " (" + when(d.days) + ")").join("\n") +
    "\n\nOpen your list: " + SITE + "/#/my-list\n\nDates come from each program's published information; always confirm with the program.\nTurn off deadline emails: " + unsubUrl + "\n";
  return { subject, html, text };
}

function welcomeEmail(name) {
  const hi = name ? "Hi " + esc(String(name).split(" ")[0]) + "," : "Hi,";
  const html = shell("Welcome to " + NAME,
    p(hi) +
    p("Your account is ready. Take the quiz to see the programs that fit you, save the ones you like, and track each application in one place.") +
    p("Want a heads-up before deadlines? Open the account menu at the top right and turn on <strong>Deadline emails</strong>. We'll email you a week before and the day before each date on your list.") +
    button(SITE + "/", "Find your year"),
    "You're getting this one-time email because you created an account at " + esc(SITE.replace("https://", "")) + ".");
  const text = (name ? "Hi " + String(name).split(" ")[0] + "," : "Hi,") +
    "\n\nYour account is ready. Take the quiz to see the programs that fit you, save the ones you like, and track each application in one place.\n\n" +
    "Want a heads-up before deadlines? Open the account menu at the top right and turn on Deadline emails. We'll email you a week before and the day before each date on your list.\n\n" +
    SITE + "/\n";
  return { subject: "Welcome to " + NAME, html, text };
}

const KIND = { program: "Add a program", feature: "Feature idea", fix: "Something's wrong", other: "Other" };
function suggestionEmail(rows) {
  const subject = rows.length === 1 ? "New suggestion: " + (KIND[rows[0].kind] || "Other") : rows.length + " new suggestions";
  const items = rows.map((r) =>
    '<tr><td style="padding:10px 0;border-top:1px solid #eceef2;font-size:14px;line-height:1.45;color:#33384a;">' +
    '<strong style="color:#0f1217;">' + esc(KIND[r.kind] || "Other") + "</strong>" + (r.contact ? " · " + esc(r.contact) : "") + "<br>" +
    esc(r.message).replace(/\n/g, "<br>") + "</td></tr>").join("");
  const html = shell(subject, '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + items + "</table>" +
    button(SITE + "/#/admin", "Open the admin page"), "Sent to site admins when someone uses the Contact page.");
  const text = rows.map((r) => "[" + (KIND[r.kind] || "Other") + "]" + (r.contact ? " " + r.contact : "") + "\n" + r.message).join("\n\n") + "\n\n" + SITE + "/#/admin\n";
  return { subject, html, text };
}

module.exports = { SITE, NAME, builtinPrograms, mergePrograms, todayIn, daysBetween, datesFor, dueReminders, reminderEmail, welcomeEmail, suggestionEmail };
