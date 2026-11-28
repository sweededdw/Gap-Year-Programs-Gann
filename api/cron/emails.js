// Vercel cron job: GET /api/cron/emails, once a day (schedule in vercel.json).
// Sends, through Resend:
//   1. deadline reminders to students who turned them on (a week before and the day before),
//   2. a one-time welcome email to students who signed up in the last 3 days,
//   3. a note to the site admins about new Contact-page suggestions.
// Every email is first claimed in email_log (unique kind+key), so a retry or a second run never sends it twice.
//
// Needs in Vercel: CRON_SECRET (Vercel sends it as "Authorization: Bearer ..."), SUPABASE_SECRET_KEY,
// RESEND_API_KEY. Optional: EMAIL_FROM, EMAIL_REPLY_TO, ADMIN_EMAIL.
// Add ?dry=1 to see what would go out without sending anything.
const E = require("../_emails.js");

const json = (res, code, body) => {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};

module.exports = async (req, res) => {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return json(res, 503, { error: "CRON_SECRET isn't set." });
  if ((req.headers.authorization || "") !== "Bearer " + cronSecret) return json(res, 401, { error: "Not allowed." });

  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Matched in any letter case, so a key saved in Vercel as Resend_API_Key still works.
  const resendKey = process.env[Object.keys(process.env).find((k) => k.toUpperCase() === "RESEND_API_KEY" && process.env[k]) || "RESEND_API_KEY"];
  const dry = /[?&]dry=1\b/.test(req.url || "");
  if (!url || !secret) return json(res, 503, { error: "Supabase secret key isn't set." });
  if (!resendKey && !dry) return json(res, 200, { skipped: "RESEND_API_KEY isn't set, so no emails are sent yet." });

  const from = process.env.EMAIL_FROM || E.NAME + " <hello@myisraelgapyear.com>";
  const replyTo = process.env.EMAIL_REPLY_TO || "contact@myisraelgapyear.com";
  const H = secret.startsWith("sb_secret_") ? { apikey: secret } : { apikey: secret, Authorization: "Bearer " + secret };

  async function rest(pathAndQuery, opts = {}) {
    const r = await fetch(url + "/rest/v1/" + pathAndQuery, { ...opts, headers: { ...H, "Content-Type": "application/json", ...(opts.headers || {}) } });
    const body = r.status === 204 ? null : await r.json().catch(() => null);
    if (!r.ok) { const e = new Error("Supabase " + r.status + " on " + pathAndQuery.split("?")[0]); e.status = r.status; e.code = body && body.code; throw e; }
    return body;
  }
  // Claim an email before sending it. Returns false if it was already sent (or claimed by another run).
  async function claim(kind, key, userId) {
    if (dry) return true;
    const rows = await rest("email_log?on_conflict=kind,key", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify([{ kind, key, user_id: userId || null }]),
    });
    return Array.isArray(rows) && rows.length === 1;
  }
  async function unclaim(kind, key) {
    if (!dry) await rest("email_log?kind=eq." + kind + "&key=eq." + encodeURIComponent(key), { method: "DELETE" }).catch(() => {});
  }
  const planned = [];
  async function send(to, mail, extraHeaders) {
    planned.push({ to, subject: mail.subject });
    if (dry) return true;
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: replyTo, subject: mail.subject, html: mail.html, text: mail.text, headers: extraHeaders || undefined }),
    });
    if (!r.ok) console.error("emails: Resend returned", r.status);
    return r.ok;
  }

  // Everyone with a confirmed email (the auth admin API pages through users).
  async function allUsers() {
    const users = [];
    for (let page = 1; page <= 50; page++) {
      const r = await fetch(url + "/auth/v1/admin/users?page=" + page + "&per_page=200", { headers: H });
      if (!r.ok) throw new Error("Supabase auth " + r.status);
      const body = await r.json();
      const list = (body && body.users) || [];
      users.push(...list);
      if (list.length < 200) break;
    }
    return users.filter((u) => u && u.email && u.email_confirmed_at);
  }

  const counts = { reminders: 0, welcome: 0, suggestions: 0, failed: 0 };
  try {
    const users = await allUsers();
    const byId = {};
    users.forEach((u) => (byId[u.id] = u));

    // 1. Deadline reminders
    const prefs = await rest("email_prefs?reminders=eq.true&select=user_id,unsub_token");
    if (prefs.length) {
      const programs = E.mergePrograms(E.builtinPrograms(), await rest("programs?select=id,data"));
      const today = E.todayIn("America/New_York");
      const trackers = await rest("gap_year_trackers?select=user_id,state&user_id=in.(" + prefs.map((x) => x.user_id).join(",") + ")");
      const stateOf = {};
      trackers.forEach((t) => (stateOf[t.user_id] = t.state));
      for (const pref of prefs) {
        const u = byId[pref.user_id];
        if (!u) continue;
        const due = E.dueReminders(u.id, stateOf[u.id], programs, today);
        const fresh = [];
        for (const d of due) if (await claim("reminder", d.key, u.id)) fresh.push(d);
        if (!fresh.length) continue;
        const unsub = E.SITE + "/api/unsubscribe?t=" + pref.unsub_token;
        const ok = await send(u.email, E.reminderEmail(fresh, unsub), { "List-Unsubscribe": "<" + unsub + ">", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" });
        if (ok) counts.reminders++;
        else { counts.failed++; for (const d of fresh) await unclaim("reminder", d.key); }
      }
    }

    // 2. Welcome email, once, for accounts confirmed in the last 3 days
    const since = Date.now() - 3 * 86400000;
    for (const u of users) {
      if (Date.parse(u.created_at) < since) continue;
      if (!(await claim("welcome", u.id, u.id))) continue;
      const name = (u.user_metadata && (u.user_metadata.name || u.user_metadata.full_name)) || "";
      if (await send(u.email, E.welcomeEmail(name))) counts.welcome++;
      else { counts.failed++; await unclaim("welcome", u.id); }
    }

    // 3. New suggestions (last 7 days) to the admins
    const recent = await rest("suggestions?select=id,kind,message,contact,created_at&order=created_at.asc&created_at=gte." + new Date(Date.now() - 7 * 86400000).toISOString());
    if (recent.length) {
      const admins = await rest("admins?select=user_id");
      const to = admins.map((a) => byId[a.user_id] && byId[a.user_id].email).filter(Boolean);
      if (!to.length && process.env.ADMIN_EMAIL) to.push(process.env.ADMIN_EMAIL);
      const fresh = [];
      if (to.length) for (const s of recent) if (await claim("suggestion", "s:" + s.id, null)) fresh.push(s);
      if (fresh.length) {
        let sent = 0;
        for (const addr of to) if (await send(addr, E.suggestionEmail(fresh))) sent++;
        if (sent) counts.suggestions = fresh.length;
        else { counts.failed++; for (const s of fresh) await unclaim("suggestion", "s:" + s.id); }
      }
    }
  } catch (e) {
    console.error("emails:", e && e.message);
    if (e && (e.code === "PGRST205" || e.code === "42P01")) return json(res, 503, { error: "Run supabase/migrations/0008_emails.sql first.", counts });
    return json(res, 502, { error: "Couldn't finish: " + (e && e.message), counts });
  }
  return json(res, 200, dry ? { dry: true, planned } : { ok: true, counts });
};
