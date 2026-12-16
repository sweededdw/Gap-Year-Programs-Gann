// Tests for the serverless functions in api/, with fake requests and a fake Supabase.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const config = require("../api/config.js");
const deleteAccount = require("../api/delete-account.js");
const people = require("../api/people.js");
const resend = require("../api/resend-confirmation.js");

const ENV = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY", "TURNSTILE_SITE_KEY"];
function env(vals) { ENV.forEach((k) => delete process.env[k]); Object.assign(process.env, vals); }
const BASE = { NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co/", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" };
const USER = "0b6c7d1e-1111-4222-8333-944455556666";

async function call(handler, { method = "GET", headers = {}, url } = {}) {
  const res = { statusCode: 200, headers: {}, body: "", setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = b || ""; } };
  await handler({ method, headers, url }, res);
  return { status: res.statusCode, headers: res.headers, json: res.body ? JSON.parse(res.body) : null };
}
function fakeFetch(routes) {
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || "GET", headers: opts.headers || {}, body: opts.body });
    const r = routes(url, opts);
    return { ok: r.status < 300, status: r.status, json: async () => r.body };
  };
  return calls;
}

test("config: 503 and names what's missing when Supabase isn't set", async () => {
  env({});
  const r = await call(config);
  assert.equal(r.status, 503);
  assert.deepEqual(r.json.missing, ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]);
});
test("config: public values only; features off by default", async () => {
  env(BASE);
  const r = await call(config);
  assert.equal(r.status, 200);
  assert.equal(r.json.key, "sb_publishable_x");
  assert.equal(r.json.accountDeletion, false);
  assert.equal(r.json.turnstileSiteKey, null);
});
test("config: Google comes straight back to the site on the live address only", async () => {
  env(BASE);
  assert.match((await call(config, { headers: { host: "www.myisraelgapyear.com" } })).json.googleClientId, /\.apps\.googleusercontent\.com$/);
  for (const host of ["gap-year-git-x.vercel.app", "localhost:3000", "myisraelgapyear.com"]) assert.equal((await call(config, { headers: { host } })).json.googleClientId, null);
});
test("config: never leaks the secret key, only that it exists", async () => {
  env({ ...BASE, SUPABASE_SECRET_KEY: "sb_secret_TOPSECRET", TURNSTILE_SITE_KEY: "0x4AAA" });
  const r = await call(config);
  assert.equal(r.json.accountDeletion, true);
  assert.equal(r.json.turnstileSiteKey, "0x4AAA");
  assert.ok(!JSON.stringify(r.json).includes("TOPSECRET"));
  assert.equal(r.headers["cache-control"], "no-store");
});

test("delete-account: POST only", async () => {
  env({ ...BASE, SUPABASE_SECRET_KEY: "sb_secret_k" });
  assert.equal((await call(deleteAccount, { method: "GET" })).status, 405);
});
test("delete-account: 503 until the secret key is set", async () => {
  env(BASE);
  const r = await call(deleteAccount, { method: "POST", headers: { authorization: "Bearer abc" } });
  assert.equal(r.status, 503);
});
test("delete-account: 401 without a login token, and Supabase is never called", async () => {
  env({ ...BASE, SUPABASE_SECRET_KEY: "sb_secret_k" });
  const calls = fakeFetch(() => ({ status: 200, body: {} }));
  const r = await call(deleteAccount, { method: "POST" });
  assert.equal(r.status, 401);
  assert.equal(calls.length, 0);
});
test("delete-account: 401 when Supabase rejects the token; nothing deleted", async () => {
  env({ ...BASE, SUPABASE_SECRET_KEY: "sb_secret_k" });
  const calls = fakeFetch(() => ({ status: 401, body: { msg: "bad jwt" } }));
  const r = await call(deleteAccount, { method: "POST", headers: { authorization: "Bearer expired.jwt.token" } });
  assert.equal(r.status, 401);
  assert.equal(calls.filter((c) => c.method === "DELETE").length, 0);
});
test("delete-account: deletes exactly the token's user; new secret key goes in apikey only", async () => {
  env({ ...BASE, SUPABASE_SECRET_KEY: "sb_secret_k" });
  const calls = fakeFetch((url, o) => (o.method === "DELETE" ? { status: 200, body: {} } : { status: 200, body: { id: USER } }));
  const r = await call(deleteAccount, { method: "POST", headers: { authorization: "Bearer good.jwt.token" } });
  assert.equal(r.status, 200);
  assert.equal(calls[0].url, "https://abc.supabase.co/auth/v1/user");
  assert.equal(calls[0].headers.Authorization, "Bearer good.jwt.token");
  assert.equal(calls[0].headers.apikey, "sb_publishable_x");
  assert.equal(calls[1].url, "https://abc.supabase.co/auth/v1/admin/users/" + USER);
  assert.equal(calls[1].method, "DELETE");
  assert.deepEqual(calls[1].headers, { apikey: "sb_secret_k" });
});
test("delete-account: also removes the user's photo files, and only theirs", async () => {
  env({ ...BASE, SUPABASE_SECRET_KEY: "sb_secret_k" });
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || "GET", body: opts.body ? JSON.parse(opts.body) : null });
    if (url.endsWith("/auth/v1/user")) return new Response(JSON.stringify({ id: USER }), { status: 200 });
    if (url.includes("/object/list/photos")) return new Response(JSON.stringify([{ name: "me-abc.webp" }, { name: "g-1-x.jpg" }, { name: "../evil" }]), { status: 200 });
    return new Response("{}", { status: 200 });
  };
  const r = await call(deleteAccount, { method: "POST", headers: { authorization: "Bearer good.jwt.token" } });
  assert.equal(r.status, 200);
  assert.deepEqual(calls[2].body, { prefix: USER, limit: 1000 });
  assert.equal(calls[3].url, "https://abc.supabase.co/storage/v1/object/photos");
  assert.equal(calls[3].method, "DELETE");
  assert.deepEqual(calls[3].body.prefixes, [USER + "/me-abc.webp", USER + "/g-1-x.jpg"]);
});
test("delete-account: legacy service_role key also goes in Authorization", async () => {
  env({ ...BASE, SUPABASE_SERVICE_ROLE_KEY: "eyJlegacy.jwt.key" });
  const calls = fakeFetch((url, o) => (o.method === "DELETE" ? { status: 200, body: {} } : { status: 200, body: { id: USER } }));
  await call(deleteAccount, { method: "POST", headers: { authorization: "Bearer good.jwt.token" } });
  assert.deepEqual(calls[1].headers, { apikey: "eyJlegacy.jwt.key", Authorization: "Bearer eyJlegacy.jwt.key" });
});
test("delete-account: 502 with a friendly message if Supabase fails", async () => {
  env({ ...BASE, SUPABASE_SECRET_KEY: "sb_secret_k" });
  fakeFetch((url, o) => (o.method === "DELETE" ? { status: 500, body: {} } : { status: 200, body: { id: USER } }));
  const orig = console.error; console.error = () => {};
  const r = await call(deleteAccount, { method: "POST", headers: { authorization: "Bearer good.jwt.token" } });
  console.error = orig;
  assert.equal(r.status, 502);
  assert.match(r.json.error, /Try again/);
});
test("delete-account: odd user ids are refused", async () => {
  env({ ...BASE, SUPABASE_SECRET_KEY: "sb_secret_k" });
  const calls = fakeFetch(() => ({ status: 200, body: { id: "../../etc" } }));
  const r = await call(deleteAccount, { method: "POST", headers: { authorization: "Bearer good.jwt.token" } });
  assert.equal(r.status, 401);
  assert.equal(calls.filter((c) => c.method === "DELETE").length, 0);
});

// ---- Automated emails ----
const E = require("../api/_emails.js");
const cron = require("../api/cron/emails.js");
const unsubscribe = require("../api/unsubscribe.js");
const ENV2 = ["CRON_SECRET", "RESEND_API_KEY", "Resend_API_Key", "EMAIL_FROM", "EMAIL_REPLY_TO", "ADMIN_EMAIL"];
async function call2(handler, { method = "GET", url = "/", headers = {} } = {}) {
  const res = { statusCode: 200, headers: {}, body: "", setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = b || ""; } };
  await handler({ method, url, headers }, res);
  let j = null; try { j = JSON.parse(res.body); } catch {}
  return { status: res.statusCode, headers: res.headers, body: res.body, json: j };
}
const P = { id: "aa", name: "Program A", app: { deadlines: [{ label: "Regular deadline", date: "2027-01-08" }, { label: "Rolling", date: null }], fees: { depositDeadline: "2027-01-02" }, decision: { release: "2027-01-03", commit: "2027-01-04" } } };

test("emails: the site's program list loads from data.js", () => {
  const list = E.builtinPrograms();
  assert.ok(list.length > 100 && list.every((p) => p.id && p.app && Array.isArray(p.app.deadlines)));
});
test("emails: admin edits replace programs, hidden ones drop out", () => {
  const m = E.mergePrograms([P, { id: "bb", app: { deadlines: [] } }], [{ id: "aa", data: { hidden: true } }, { id: "cc", data: { name: "C", app: { deadlines: [] } } }, { id: "bb", data: { broken: 1 } }]);
  assert.deepEqual(Object.keys(m).sort(), ["bb", "cc"]);
});
test("emails: which dates a student hears about", () => {
  const ids = { aa: P };
  const pick = (s) => E.datesFor(s, ids).map((d) => d.what).sort();
  assert.deepEqual(pick({ saved: { aa: true } }), ["Deposit due", "Regular deadline"]);
  assert.deepEqual(pick({ saved: { aa: true }, p: { aa: { result: "applied", interviewDate: "2027-01-05" } } }), ["Decision release", "Deposit due", "Your interview"]);
  assert.deepEqual(pick({ saved: { aa: true }, p: { aa: { result: "accepted" } } }), ["Commit deadline", "Deposit due"]);
  assert.deepEqual(pick({ saved: { aa: true }, p: { aa: { result: "accepted", committed: true } } }), []);
  assert.deepEqual(pick({ saved: { aa: true }, p: { aa: { result: "rejected" } } }), []);
  assert.deepEqual(pick({ saved: { aa: false } }), []);
  assert.deepEqual(pick({ colleges: [{ name: "Brandeis", deadline: "2027-01-06" }, { name: "Done U", deadline: "2027-01-06", status: "approved" }, { name: "Bad", deadline: "May 1" }] }), ["Ask for your gap year deferral"]);
  assert.deepEqual(pick(null), []);
});
test("emails: a week ahead and the last day, never past dates", () => {
  const due = (today) => E.dueReminders("u1", { saved: { aa: true } }, { aa: P }, today).map((d) => d.what + ":" + d.stage + ":" + d.days);
  assert.deepEqual(due("2026-12-20"), []);
  assert.deepEqual(due("2026-12-26"), ["Deposit due:week:7"]);
  assert.deepEqual(due("2027-01-01"), ["Deposit due:last:1", "Regular deadline:week:7"]);
  assert.deepEqual(due("2027-01-03"), ["Regular deadline:week:5"]);
  assert.deepEqual(due("2027-01-09"), []);
  const keys = E.dueReminders("u1", { saved: { aa: true } }, { aa: P }, "2027-01-01").map((d) => d.key);
  assert.equal(new Set(keys).size, 2);
});
test("emails: today is US Eastern", () => {
  assert.equal(E.todayIn("America/New_York", new Date("2027-01-02T03:00:00Z")), "2027-01-01");
});
test("emails: reminder email lists items and has the unsubscribe link; names are escaped", () => {
  const m = E.reminderEmail([{ where: "A <b>", what: "Deposit due", date: "2027-01-02", days: 1 }], "https://www.myisraelgapyear.com/api/unsubscribe?t=x");
  assert.match(m.subject, /Deposit due tomorrow/);
  assert.ok(m.html.includes("A &lt;b&gt;") && !m.html.includes("A <b>"));
  assert.ok(m.html.includes("/api/unsubscribe?t=x") && m.text.includes("/api/unsubscribe?t=x"));
});

const UID = "0b6c7d1e-1111-4222-8333-944455556666", TOK = "7f1c2a3b-4d5e-4f60-8a71-b2c3d4e5f607";
function emailWorld({ claimed = false, users } = {}) {
  const sent = [];
  const calls = fakeFetch((url, opts) => {
    if (url.startsWith("https://api.resend.com/")) { sent.push(JSON.parse(opts.body)); return { status: 200, body: { id: "e1" } }; }
    if (url.includes("/auth/v1/admin/users")) return { status: 200, body: { users: users || [
      { id: UID, email: "noa@example.com", email_confirmed_at: "2026-01-01", created_at: new Date().toISOString(), user_metadata: { name: "Noa Levi" } },
      { id: "admin-1", email: "admin@example.com", email_confirmed_at: "2026-01-01", created_at: "2026-01-01T00:00:00Z" },
      { id: "unconfirmed", email: "x@example.com", email_confirmed_at: null, created_at: new Date().toISOString() },
    ] } };
    if (url.includes("/rest/v1/email_prefs")) return { status: 200, body: [{ user_id: UID, unsub_token: TOK }] };
    if (url.includes("/rest/v1/programs")) return { status: 200, body: [{ id: "aa", data: P }] };
    if (url.includes("/rest/v1/gap_year_trackers")) return { status: 200, body: [{ user_id: UID, state: { saved: { aa: true } } }] };
    if (url.includes("/rest/v1/suggestions")) return { status: 200, body: [{ id: 5, kind: "program", message: "Add Program B", contact: null }] };
    if (url.includes("/rest/v1/admins")) return { status: 200, body: [{ user_id: "admin-1" }] };
    if (url.includes("/rest/v1/email_log")) return { status: 201, body: claimed ? [] : [{ id: 1 }] };
    return { status: 404, body: {} };
  });
  return { sent, calls };
}
const CRON = { ...BASE, SUPABASE_SECRET_KEY: "sb_secret_x", CRON_SECRET: "cs", RESEND_API_KEY: "re_x" };
function env2(vals) { ENV2.forEach((k) => delete process.env[k]); env(vals); }

test("cron: refuses without CRON_SECRET set, or with the wrong one", async () => {
  env2({ ...CRON, CRON_SECRET: "" });
  assert.equal((await call2(cron, { headers: { authorization: "Bearer cs" } })).status, 503);
  env2(CRON);
  assert.equal((await call2(cron, { headers: { authorization: "Bearer nope" } })).status, 401);
});
test("cron: does nothing until RESEND_API_KEY is set", async () => {
  env2({ ...CRON, RESEND_API_KEY: "" });
  const { calls } = emailWorld();
  const r = await call2(cron, { headers: { authorization: "Bearer cs" } });
  assert.equal(r.status, 200); assert.match(r.json.skipped, /RESEND_API_KEY/); assert.equal(calls.length, 0);
});
test("cron: sends reminders, welcome and suggestion alerts, with unsubscribe headers", async () => {
  env2(CRON);
  // Only the deposit (Jan 2) can be in range for "today" if today is late Dec; use real today by pointing P at it.
  const today = E.todayIn("America/New_York");
  const inThree = new Date(Date.parse(today + "T00:00:00Z") + 3 * 86400000).toISOString().slice(0, 10);
  P.app.deadlines[0].date = inThree; P.app.fees.depositDeadline = "2020-01-01";
  const { sent } = emailWorld();
  const r = await call2(cron, { headers: { authorization: "Bearer cs" } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual(r.json.counts, { reminders: 1, welcome: 1, suggestions: 1, failed: 0 });
  const rem = sent.find((m) => /Regular deadline in 3 days/.test(m.subject));
  assert.ok(rem && rem.to[0] === "noa@example.com");
  assert.equal(rem.headers["List-Unsubscribe"], "<https://www.myisraelgapyear.com/api/unsubscribe?t=" + TOK + ">");
  assert.ok(sent.some((m) => m.subject === "Welcome to My Israel Gap Year" && m.to[0] === "noa@example.com"));
  assert.ok(sent.some((m) => /New suggestion/.test(m.subject) && m.to[0] === "admin@example.com"));
  assert.ok(!sent.some((m) => m.to[0] === "x@example.com"));
  assert.ok(sent.every((m) => m.from === "My Israel Gap Year <hello@myisraelgapyear.com>"));
});
test("cron: already-claimed emails are not sent again", async () => {
  env2(CRON);
  const { sent } = emailWorld({ claimed: true });
  const r = await call2(cron, { headers: { authorization: "Bearer cs" } });
  assert.equal(r.status, 200); assert.equal(sent.length, 0);
});
test("cron: dry run sends and claims nothing", async () => {
  env2({ ...CRON, RESEND_API_KEY: "" });
  const { sent, calls } = emailWorld();
  const r = await call2(cron, { url: "/api/cron/emails?dry=1", headers: { authorization: "Bearer cs" } });
  assert.equal(r.status, 200); assert.ok(r.json.dry && r.json.planned.length >= 2);
  assert.equal(sent.length, 0); assert.equal(calls.filter((c) => c.url.includes("email_log")).length, 0);
});
test("cron: tells you to run the migration when the tables are missing", async () => {
  env2(CRON);
  fakeFetch((url) => (url.includes("/auth/v1/") ? { status: 200, body: { users: [] } } : { status: 404, body: { code: "PGRST205" } }));
  const r = await call2(cron, { headers: { authorization: "Bearer cs" } });
  assert.equal(r.status, 503); assert.match(r.json.error, /0008_emails/);
});
test("unsubscribe: opening the link changes nothing, the button turns emails off", async () => {
  env2(CRON);
  const calls = fakeFetch(() => ({ status: 204, body: null }));
  let r = await call2(unsubscribe, { url: "/api/unsubscribe?t=" + TOK });
  assert.equal(r.status, 200); assert.match(r.body, /<form method="post"/); assert.equal(calls.length, 0);
  r = await call2(unsubscribe, { method: "POST", url: "/api/unsubscribe?t=" + TOK });
  assert.equal(r.status, 200); assert.match(r.body, /Deadline emails are off/);
  assert.equal(calls.length, 1); assert.equal(calls[0].method, "PATCH"); assert.ok(calls[0].url.endsWith("email_prefs?unsub_token=eq." + TOK));
});
test("unsubscribe: bad tokens are refused without touching the database", async () => {
  env2(CRON);
  const calls = fakeFetch(() => ({ status: 204, body: null }));
  const r = await call2(unsubscribe, { method: "POST", url: "/api/unsubscribe?t=1%27%20or%201=1" });
  assert.equal(r.status, 400); assert.equal(calls.length, 0);
});
test("config: emails flag follows RESEND_API_KEY", async () => {
  env2(BASE); assert.equal((await call2(config)).json.emails, false);
  env2({ ...BASE, RESEND_API_KEY: "re_x" }); assert.equal((await call2(config)).json.emails, true);
});
test("config + cron: the Resend key works under any letter case (Resend_API_Key)", async () => {
  env2({ ...BASE, Resend_API_Key: "re_x" }); assert.equal((await call2(config)).json.emails, true);
  env2({ ...CRON, RESEND_API_KEY: "", Resend_API_Key: "re_x" });
  const { sent } = emailWorld({ claimed: false });
  const r = await call2(cron, { headers: { authorization: "Bearer cs" } });
  assert.equal(r.status, 200); assert.ok(!r.json.skipped && sent.length >= 1);
});

// ---------- /api/programs: the program data for AI agents ----------
const programs = require("../api/programs.js");
async function get(query) {
  const res = { statusCode: 200, headers: {}, body: "", setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = b || ""; } };
  await programs({ method: "GET", query }, res);
  return { status: res.statusCode, headers: res.headers, json: JSON.parse(res.body) };
}
test("programs: a summary of every program on the site, readable from anywhere", async () => {
  const r = await get({});
  assert.equal(r.status, 200);
  assert.equal(r.headers["access-control-allow-origin"], "*");
  assert.ok(r.json.count > 100 && r.json.programs.length === r.json.count);
  const yc = r.json.programs.find((p) => p.id === "year-course");
  assert.ok(yc.name && yc.page.endsWith("#/program/year-course") && yc.details.endsWith("?id=year-course"));
  assert.equal(yc.app, undefined); // summary only
});
test("programs: programs kept off the site stay out", async () => {
  const r = await get({ full: "1" });
  assert.ok(!r.json.programs.some((p) => ["kesher-gevuras-yitzchok", "yeud", "kulanu", "chosein-yehoshua", "bircas-hatorah"].indexOf(p.id) >= 0));
  assert.ok(r.json.programs.some((p) => p.type === "mechina")); // mechinot are back on the site
  assert.ok(r.json.programs.every((p) => p.profile === undefined && p._hl === undefined));
});
test("programs: one program in full, with its application and daily life", async () => {
  const r = await get({ id: "arevim" });
  assert.equal(r.status, 200);
  assert.ok(r.json.program.app.portal && r.json.program.details && r.json.program.details.housing);
  assert.equal((await get({ id: "no-such-program" })).status, 404);
});
test("programs: read-only", async () => {
  const res = { statusCode: 200, setHeader() {}, end() {} };
  await programs({ method: "POST", query: {} }, res);
  assert.equal(res.statusCode, 405);
});

// ---- /api/people (admin page › People) ----
const SECRET = { SUPABASE_SECRET_KEY: "sb_secret_s" };
const peopleRoutes = (admin) => (url, opts) => {
  if (url.endsWith("/auth/v1/user")) return { status: 200, body: { id: USER } };
  if (url.endsWith("/rest/v1/rpc/is_admin")) return { status: 200, body: admin };
  if (url.includes("/auth/v1/admin/users")) return { status: 200, body: { users: [
    { id: "u1", email: "g@example.com", created_at: "2026-12-01T10:00:00Z", last_sign_in_at: "2026-12-03T10:00:00Z", email_confirmed_at: "2026-12-01T10:00:00Z", user_metadata: { full_name: "Gal Google" }, app_metadata: { provider: "google", providers: ["google"] } },
    { id: "u2", email: "e@example.com", created_at: "2026-12-02T10:00:00Z", last_sign_in_at: null, user_metadata: { name: "Eli Email" }, app_metadata: { provider: "email", providers: ["email"] } },
  ] } };
  if (url.includes("/rest/v1/gap_year_trackers")) return { status: 200, body: [{ user_id: "u1", updated_at: "2026-12-03T10:00:00Z", saved: { a: 1, b: 1, c: 1 } }] };
  if (url.endsWith("/rest/v1/rpc/visit_stats")) return visitStats;
  return { status: 404, body: null };
};
let visitStats = { status: 200, body: { since: "2026-12-01T00:00:00Z", visits: 9, visitors: 5, withAccount: 2, visitors7: 4, withAccount7: 2,
  days: [{ d: "2026-12-06", v: 3, a: 1 }], users: { u1: { visits: 4, last: "2026-12-06T10:00:00Z" } }, logins: { u1: 2 } } };
test("people: GET only, and 503 until the secret key is set", async () => {
  env({ ...BASE, ...SECRET });
  assert.equal((await call(people, { method: "POST" })).status, 405);
  env(BASE);
  assert.equal((await call(people, { headers: { authorization: "Bearer tok" } })).status, 503);
});
test("people: 401 without a token; Supabase never called", async () => {
  env({ ...BASE, ...SECRET });
  const calls = fakeFetch(peopleRoutes(true));
  assert.equal((await call(people)).status, 401);
  assert.equal(calls.length, 0);
});
test("people: 403 for a student who isn't an admin, and the secret key is never used", async () => {
  env({ ...BASE, ...SECRET });
  const calls = fakeFetch(peopleRoutes(false));
  const r = await call(people, { headers: { authorization: "Bearer tok" } });
  assert.equal(r.status, 403);
  assert.ok(!calls.some((c) => c.headers.apikey === "sb_secret_s"));
  assert.ok(!calls.some((c) => /admin\/users|gap_year_trackers/.test(c.url)));
});
test("people: admins get every account with sign-in method, dates and saved count", async () => {
  env({ ...BASE, ...SECRET });
  const calls = fakeFetch(peopleRoutes(true));
  const r = await call(people, { headers: { authorization: "Bearer tok" } });
  assert.equal(r.status, 200);
  const rpc = calls.find((c) => c.url.endsWith("/rpc/is_admin"));
  assert.equal(rpc.headers.Authorization, "Bearer tok"); // is_admin() asked as the student, not with the secret key
  const [g, e] = r.json.people;
  assert.deepEqual([g.name, g.providers, g.saved, g.confirmed], ["Gal Google", ["google"], 3, true]);
  assert.deepEqual([e.name, e.providers, e.saved, e.confirmed, e.lastSignIn], ["Eli Email", ["email"], 0, false, null]);
});
test("people: visit counts per account and visitors vs accounts, asked as the admin in their time zone", async () => {
  env({ ...BASE, ...SECRET });
  const calls = fakeFetch(peopleRoutes(true));
  const r = await call(people, { url: "/api/people?tz=America%2FNew_York", headers: { authorization: "Bearer tok" } });
  assert.equal(r.status, 200);
  const vs = calls.find((c) => c.url.endsWith("/rpc/visit_stats"));
  assert.equal(vs.headers.Authorization, "Bearer tok"); // visit_stats() checks is_admin() as the asker
  assert.deepEqual(JSON.parse(vs.body), { tz: "America/New_York" });
  const [g, e] = r.json.people;
  assert.deepEqual([g.visits, g.logins, e.visits, e.logins], [4, 2, 0, 0]);
  assert.deepEqual([r.json.traffic.visitors, r.json.traffic.withAccount, r.json.traffic.visits, r.json.traffic.days.length], [5, 2, 9, 1]);
  assert.ok(!("users" in r.json.traffic));
});
test("people: before migration 0013, visit counts are null and the list still works", async () => {
  env({ ...BASE, ...SECRET });
  const keep = visitStats;
  visitStats = { status: 404, body: { code: "PGRST202" } };
  try {
    fakeFetch(peopleRoutes(true));
    const r = await call(people, { url: "/api/people?tz=bad tz;drop", headers: { authorization: "Bearer tok" } });
    assert.equal(r.status, 200);
    assert.equal(r.json.traffic, null);
    assert.deepEqual([r.json.people[0].visits, r.json.people[0].logins, r.json.people[0].saved], [null, null, 3]);
  } finally { visitStats = keep; }
});

// ---- /api/resend-confirmation (admin page › People › "Resend confirmation") ----
async function post(handler, body, headers = { authorization: "Bearer tok" }) {
  const res = { statusCode: 200, headers: {}, body: "", setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(b) { this.body = b || ""; } };
  await handler({ method: "POST", headers, body }, res);
  return { status: res.statusCode, json: res.body ? JSON.parse(res.body) : null };
}
const resendRoutes = (admin, resendStatus = 200) => (url, opts) => {
  if (url.endsWith("/auth/v1/resend")) return { status: resendStatus, body: resendStatus === 200 ? {} : { msg: "email rate limit exceeded" } };
  return peopleRoutes(admin)(url, opts);
};
test("resend: POST only, 503 without the secret key, 401 without a token, 400 for a bad email", async () => {
  env({ ...BASE, ...SECRET });
  assert.equal((await call(resend)).status, 405);
  env(BASE);
  assert.equal((await post(resend, { email: "e@example.com" })).status, 503);
  env({ ...BASE, ...SECRET });
  const calls = fakeFetch(resendRoutes(true));
  assert.equal((await post(resend, { email: "e@example.com" }, {})).status, 401);
  assert.equal((await post(resend, { email: "not an email" })).status, 400);
  assert.equal(calls.length, 0);
});
test("resend: students who aren't admins can't send anything", async () => {
  env({ ...BASE, ...SECRET });
  const calls = fakeFetch(resendRoutes(false));
  assert.equal((await post(resend, { email: "e@example.com" })).status, 403);
  assert.ok(!calls.some((c) => /\/resend|admin\/users/.test(c.url)));
});
test("resend: sends to an unconfirmed email account, with the secret key and the site's login page", async () => {
  env({ ...BASE, ...SECRET });
  const sent = [];
  const calls = fakeFetch((url, opts) => { if (url.endsWith("/auth/v1/resend")) sent.push(JSON.parse(opts.body)); return resendRoutes(true)(url, opts); });
  const r = await post(resend, JSON.stringify({ email: " E@Example.com " }));
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { sent: true, email: "e@example.com" });
  assert.deepEqual(sent, [{ type: "signup", email: "e@example.com", options: { email_redirect_to: "https://www.myisraelgapyear.com/login" } }]);
  assert.equal(calls.find((c) => c.url.endsWith("/auth/v1/resend")).headers.apikey, "sb_secret_s");
});
test("resend: refuses confirmed and unknown accounts; reports Supabase's email limit", async () => {
  env({ ...BASE, ...SECRET });
  let calls = fakeFetch(resendRoutes(true));
  assert.equal((await post(resend, { email: "g@example.com" })).status, 409);
  assert.equal((await post(resend, { email: "nobody@example.com" })).status, 404);
  assert.ok(!calls.some((c) => c.url.endsWith("/auth/v1/resend")));
  calls = fakeFetch(resendRoutes(true, 429));
  const r = await post(resend, { email: "e@example.com" });
  assert.equal(r.status, 429);
  assert.match(r.json.error, /email limit/);
});
test("resend: newEmail fixes a typo first, then sends to the new address", async () => {
  env({ ...BASE, ...SECRET });
  const put = [], sent = [];
  const calls = fakeFetch((url, opts) => {
    if (url.includes("/auth/v1/admin/users/u2") && opts.method === "PUT") { put.push(JSON.parse(opts.body)); return { status: 200, body: {} }; }
    if (url.endsWith("/auth/v1/resend")) sent.push(JSON.parse(opts.body).email);
    return resendRoutes(true)(url, opts);
  });
  const r = await post(resend, { email: "e@example.com", newEmail: "E@example.org" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { sent: true, email: "e@example.org" });
  assert.deepEqual(put, [{ email: "e@example.org" }]);
  assert.deepEqual(sent, ["e@example.org"]);
  assert.equal(calls.find((c) => c.method === "PUT").headers.apikey, "sb_secret_s");
});
test("resend: newEmail is refused when another account has it, or it isn't an email; nothing changes", async () => {
  env({ ...BASE, ...SECRET });
  const calls = fakeFetch(resendRoutes(true));
  assert.equal((await post(resend, { email: "e@example.com", newEmail: "g@example.com" })).status, 409);
  assert.equal((await post(resend, { email: "e@example.com", newEmail: "nope" })).status, 400);
  assert.ok(!calls.some((c) => c.method === "PUT" || c.url.endsWith("/auth/v1/resend")));
});
