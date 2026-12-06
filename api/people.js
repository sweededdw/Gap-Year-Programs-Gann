// Vercel serverless function: GET /api/people
// The admin page's People tab: every account, how it signs in, when it joined and last signed in, and how many
// programs it has saved, plus visit counts (migration 0013): how many browsers opened the site, how many of them
// have an account, and how often each account came back and logged in. Only for site admins (public.admins): the asker's own login token is checked with
// Supabase, and is_admin() is called AS them, before the secret key is used to read the account list.
//
// Needs SUPABASE_SECRET_KEY (or the legacy SUPABASE_SERVICE_ROLE_KEY) in Vercel; the same key account deletion uses.
const json = (res, code, body) => {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};
const count = (o) => (o && typeof o === "object" ? Object.keys(o).length : 0);

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return json(res, 405, { error: "Use GET." });
  }
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const publishable =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !publishable || !secret) return json(res, 503, { error: "The People list needs SUPABASE_SECRET_KEY in Vercel." });

  const m = /^Bearer\s+([A-Za-z0-9._-]+)$/.exec(req.headers.authorization || "");
  if (!m) return json(res, 401, { error: "Please log in again." });

  try {
    // 1. Is the asker a site admin? is_admin() runs with their own token, so it answers for them.
    const asMe = { apikey: publishable, Authorization: "Bearer " + m[1], "Content-Type": "application/json" };
    const who = await fetch(url + "/auth/v1/user", { headers: asMe });
    if (!who.ok) return json(res, 401, { error: "Please log in again." });
    const adm = await fetch(url + "/rest/v1/rpc/is_admin", { method: "POST", headers: asMe, body: "{}" });
    if (!adm.ok || (await adm.json().catch(() => false)) !== true) return json(res, 403, { error: "Admins only." });

    // Visit counts, asked as the admin (visit_stats() checks is_admin() itself). Null until 0013 is run.
    let tz = "UTC";
    try { tz = new URL(req.url || "/", "http://x").searchParams.get("tz") || "UTC"; } catch (e) { /* keep UTC */ }
    if (!/^[A-Za-z0-9_+\-\/]{1,60}$/.test(tz)) tz = "UTC";
    const visitsP = fetch(url + "/rest/v1/rpc/visit_stats", { method: "POST", headers: asMe, body: JSON.stringify({ tz }) })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null);

    // 2. Every account (the auth admin API pages through them), and each one's saved list.
    const H = secret.startsWith("sb_secret_") ? { apikey: secret } : { apikey: secret, Authorization: "Bearer " + secret };
    const users = [];
    for (let page = 1; page <= 50; page++) {
      const r = await fetch(url + "/auth/v1/admin/users?page=" + page + "&per_page=200", { headers: H });
      if (!r.ok) throw new Error("Supabase auth " + r.status);
      const list = ((await r.json()) || {}).users || [];
      users.push(...list);
      if (list.length < 200) break;
    }
    const lists = {};
    const t = await fetch(url + "/rest/v1/gap_year_trackers?select=user_id,updated_at,saved:state->saved&limit=20000", { headers: H });
    if (t.ok) ((await t.json()) || []).forEach((row) => { lists[row.user_id] = row; });

    const v = await visitsP;
    const vu = (v && v.users) || {}, logins = v && v.logins;
    const people = users.filter((u) => u && u.id).map((u) => {
      const meta = u.user_metadata || {};
      const app = u.app_metadata || {};
      const providers = Array.isArray(app.providers) && app.providers.length ? app.providers : app.provider ? [app.provider] : ["email"];
      const row = lists[u.id];
      return {
        name: String(meta.name || meta.full_name || "").slice(0, 120),
        email: u.email || "",
        providers,
        created: u.created_at || null,
        lastSignIn: u.last_sign_in_at || null,
        confirmed: !!(u.email_confirmed_at || u.confirmed_at),
        saved: row ? count(row.saved) : 0,
        lastActive: row ? row.updated_at : null,
        visits: v ? (vu[u.id] && vu[u.id].visits) || 0 : null,
        lastVisit: (vu[u.id] && vu[u.id].last) || null,
        logins: logins ? logins[u.id] || 0 : null,
      };
    });
    const traffic = v && Array.isArray(v.days) ? { since: v.since || null, visits: v.visits || 0, visitors: v.visitors || 0, withAccount: v.withAccount || 0,
      visitors7: v.visitors7 || 0, withAccount7: v.withAccount7 || 0, days: v.days } : null;
    return json(res, 200, { people, traffic, at: new Date().toISOString() });
  } catch (e) {
    console.error("people:", e && e.message);
    return json(res, 502, { error: "Couldn't reach the account server. Try again in a minute." });
  }
};
