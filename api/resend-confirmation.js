// Vercel serverless function: POST /api/resend-confirmation  { "email": "...", "newEmail": "..." (optional) }
// Admin page › People: send a new "confirm your email" message to someone who signed up with email and
// never confirmed. With newEmail (a typo fix, e.g. gmail.con -> gmail.com), the account's email is changed
// first and the message goes to the new address. Only unconfirmed accounts can be changed this way. Only for site admins: the asker's own login token is checked with Supabase, and
// is_admin() is called AS them, before the secret key is used. Only accounts that exist, sign in with email
// and aren't confirmed yet get one. The secret key lets the request past the login page's captcha check.
//
// Needs SUPABASE_SECRET_KEY (or the legacy SUPABASE_SERVICE_ROLE_KEY) in Vercel, like /api/people.
const json = (res, code, body) => {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};
const SITE = "https://www.myisraelgapyear.com";

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "Use POST." });
  }
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const publishable =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !publishable || !secret) return json(res, 503, { error: "Resending needs SUPABASE_SECRET_KEY in Vercel." });

  const m = /^Bearer\s+([A-Za-z0-9._-]+)$/.exec(req.headers.authorization || "");
  if (!m) return json(res, 401, { error: "Please log in again." });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;
  const email = String((body && body.email) || "").trim().toLowerCase();
  const newEmail = String((body && body.newEmail) || "").trim().toLowerCase();
  if (!isEmail(email) || (newEmail && !isEmail(newEmail))) return json(res, 400, { error: "That isn't an email address." });

  try {
    // 1. Is the asker a site admin? is_admin() runs with their own token, so it answers for them.
    const asMe = { apikey: publishable, Authorization: "Bearer " + m[1], "Content-Type": "application/json" };
    const who = await fetch(url + "/auth/v1/user", { headers: asMe });
    if (!who.ok) return json(res, 401, { error: "Please log in again." });
    const adm = await fetch(url + "/rest/v1/rpc/is_admin", { method: "POST", headers: asMe, body: "{}" });
    if (!adm.ok || (await adm.json().catch(() => false)) !== true) return json(res, 403, { error: "Admins only." });

    // 2. Find the account: it must sign in with email and not be confirmed yet.
    const H = secret.startsWith("sb_secret_") ? { apikey: secret } : { apikey: secret, Authorization: "Bearer " + secret };
    let user = null, taken = false;
    for (let page = 1; page <= 50; page++) {
      const r = await fetch(url + "/auth/v1/admin/users?page=" + page + "&per_page=200", { headers: H });
      if (!r.ok) throw new Error("Supabase auth " + r.status);
      const list = ((await r.json()) || {}).users || [];
      user = user || list.find((u) => u && String(u.email || "").toLowerCase() === email) || null;
      taken = taken || (!!newEmail && list.some((u) => u && String(u.email || "").toLowerCase() === newEmail));
      if (list.length < 200) break;
    }
    if (!user) return json(res, 404, { error: "No account uses that email." });
    if (user.email_confirmed_at || user.confirmed_at) return json(res, 409, { error: "That email is already confirmed." });
    if (newEmail && newEmail !== email) {
      if (taken) return json(res, 409, { error: "Another account already uses " + newEmail + "." });
      const u = await fetch(url + "/auth/v1/admin/users/" + encodeURIComponent(user.id), {
        method: "PUT",
        headers: Object.assign({ "Content-Type": "application/json" }, H),
        body: JSON.stringify({ email: newEmail }),
      });
      if (!u.ok) {
        const e = (await u.json().catch(() => null)) || {};
        console.error("resend-confirmation: email change", u.status, e.msg || e.message || "");
        return json(res, 502, { error: "Couldn't change the email: " + String(e.msg || e.message || "Supabase said no") });
      }
      user = Object.assign({}, user, { email: newEmail });
    }

    // 3. Send it, the same message the login page's "Resend email" sends.
    const r = await fetch(url + "/auth/v1/resend", {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json" }, H),
      body: JSON.stringify({ type: "signup", email: user.email, options: { email_redirect_to: SITE + "/login" } }),
    });
    if (!r.ok) {
      const e = (await r.json().catch(() => null)) || {};
      const msg = String(e.msg || e.message || e.error_description || "");
      console.error("resend-confirmation:", r.status, msg);
      if (r.status === 429 || /rate limit/i.test(msg)) return json(res, 429, { error: "Supabase's email limit was reached. Try again in an hour." });
      return json(res, 502, { error: "Supabase didn't send it" + (msg ? ": " + msg : ".") });
    }
    return json(res, 200, { sent: true, email: user.email });
  } catch (e) {
    console.error("resend-confirmation:", e && e.message);
    return json(res, 502, { error: "Couldn't reach the account server. Try again in a minute." });
  }
};
