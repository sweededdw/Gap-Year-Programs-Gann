// Vercel serverless function: /api/unsubscribe?t=<token>
// The link at the bottom of every deadline email. GET only shows a confirm button (mail scanners open
// links on their own, so opening the link must not change anything); POST turns reminders off.
// Mail apps' one-click unsubscribe (RFC 8058) also POSTs here.
const PAGE = (title, body) =>
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
  "<title>" + title + " · My Israel Gap Year</title><meta name=\"robots\" content=\"noindex\">" +
  "<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f5f7;color:#0f1217;font:16px/1.5 Arial,Helvetica,sans-serif}" +
  ".card{max-width:420px;margin:16px;padding:28px 32px;background:#fff;border:1px solid #e3e6eb;border-radius:12px}h1{margin:0 0 10px;font:700 21px Georgia,serif}p{margin:0 0 16px;color:#33384a}" +
  "button,a.btn{display:inline-block;padding:12px 22px;min-height:44px;box-sizing:border-box;border:0;border-radius:8px;background:#2f5fe0;color:#fff;font:700 15px Arial,sans-serif;text-decoration:none;cursor:pointer}" +
  "@media (prefers-color-scheme:dark){body{background:#15110d;color:#f6efe4}.card{background:#211b15;border-color:#3a2f24}p{color:#d9cfc2}}</style></head>" +
  '<body><main class="card"><h1>' + title + "</h1>" + body + "</main></body></html>";

const html = (res, code, page) => {
  res.statusCode = code;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(page);
};
const TOKEN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

module.exports = async (req, res) => {
  const t = (/[?&]t=([^&#]+)/.exec(req.url || "") || [])[1] || "";
  const token = decodeURIComponent(t);
  if (!TOKEN.test(token)) return html(res, 400, PAGE("Link not recognized", "<p>This unsubscribe link looks incomplete. You can also turn deadline emails off in the account menu on the site.</p><a class=\"btn\" href=\"/\">Go to the site</a>"));

  if (req.method === "GET" || req.method === "HEAD") {
    return html(res, 200, PAGE("Turn off deadline emails?",
      "<p>You'll stop getting reminders about the deadlines on your list. You can turn them back on any time in the account menu.</p>" +
      '<form method="post" action="/api/unsubscribe?t=' + token + '"><button type="submit">Turn them off</button></form>'));
  }
  if (req.method !== "POST") { res.setHeader("Allow", "GET, POST"); return html(res, 405, PAGE("Not allowed", "<p>Use the button on the unsubscribe page.</p>")); }

  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return html(res, 503, PAGE("Try again later", "<p>Unsubscribing isn't available right now. You can turn deadline emails off in the account menu on the site.</p>"));
  const H = secret.startsWith("sb_secret_") ? { apikey: secret } : { apikey: secret, Authorization: "Bearer " + secret };
  try {
    const r = await fetch(url + "/rest/v1/email_prefs?unsub_token=eq." + token, {
      method: "PATCH",
      headers: { ...H, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ reminders: false, updated_at: new Date().toISOString() }),
    });
    if (!r.ok) throw new Error("Supabase " + r.status);
  } catch (e) {
    console.error("unsubscribe:", e && e.message);
    return html(res, 502, PAGE("Try again later", "<p>Couldn't reach the server. Try the link again in a minute, or turn deadline emails off in the account menu on the site.</p>"));
  }
  return html(res, 200, PAGE("Deadline emails are off", "<p>You won't get any more reminders. Turn them back on any time in the account menu.</p><a class=\"btn\" href=\"/\">Go to the site</a>"));
};
