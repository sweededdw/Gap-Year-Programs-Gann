// Shared Supabase client. Loads public settings from /api/config, then creates one client per page.
// Requires the supabase-js UMD script (window.supabase) to be loaded first.
(function () {
  let clientPromise = null;
  window.GYF_SB = function () {
    if (!clientPromise) {
      clientPromise = fetch("/api/config", { cache: "no-store" })
        .then((r) =>
          r.json().then((body) => {
            if (!r.ok) {
              const err = new Error(body.error || "Supabase is not configured");
              err.setup = true;
              err.missing = body.missing || [];
              throw err;
            }
            return body;
          })
        )
        .then((cfg) => {
          window.GYF_CONFIG = cfg; // public settings only: url, key, and which optional features are on
          const client = window.supabase.createClient(cfg.url, cfg.key, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
          });
          logVisit(client);
          return client;
        });
    }
    return clientPromise;
  };

  // Visit counts for the admin page (migration 0013): a random id for this browser, sent once per tab session,
  // and again if someone logs in or signs up during it (that links the browser to the account). Nothing else
  // about the browser is sent. Fails quietly, e.g. before 0013 is run.
  function visitorId() {
    let id = localStorage.getItem("gyf:visitor");
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id || "")) return id;
    if (crypto.randomUUID) id = crypto.randomUUID();
    else {
      const b = crypto.getRandomValues(new Uint8Array(16));
      b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
      const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
      id = h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
    }
    localStorage.setItem("gyf:visitor", id);
    return id;
  }
  function logVisit(client) {
    try {
      const id = visitorId();
      client.auth.getSession().then(({ data }) => {
        const who = (data && data.session && data.session.user && data.session.user.id) || "guest";
        if (sessionStorage.getItem("gyf:visit") === who) return;
        sessionStorage.setItem("gyf:visit", who);
        client.rpc("log_visit", { p_visitor: id }).then(() => {}, () => {});
      }, () => {});
    } catch (e) { /* storage blocked: don't count this visit */ }
  }
})();
