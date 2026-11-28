// Account menu › "Deadline emails" on/off switch. Saved in the email_prefs table
// (supabase/migrations/0008_emails.sql); the daily job in api/cron/emails.js sends the reminders.
// Shows only for logged-in students, once emails are switched on for the site (/api/config "emails")
// and the table exists.
(function () {
  const btn = document.getElementById("acct-emails");
  if (!btn || !window.GYF_SB) return;
  const label = btn.querySelector(".acct-state");
  let uid = null, on = false;

  function show(v) {
    on = v;
    btn.setAttribute("aria-pressed", String(v));
    label.textContent = v ? "On" : "Off";
    btn.title = v ? "You'll get an email a week before and the day before each date on your list" : "Get an email a week before and the day before each date on your list";
    btn.hidden = false;
  }

  window.GYF_SB().then(async (sb) => {
    if (!window.GYF_CONFIG || !window.GYF_CONFIG.emails) return;
    async function load(session) {
      uid = (session && session.user && session.user.id) || null;
      btn.hidden = true;
      if (!uid) return;
      try {
        const { data, error } = await sb.from("email_prefs").select("reminders").eq("user_id", uid).maybeSingle();
        if (error) return; // table not created yet
        show(!!(data && data.reminders));
      } catch (e) { /* leave the switch hidden */ }
    }
    const { data } = await sb.auth.getSession();
    load(data && data.session);
    sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") load(session);
    });
    btn.addEventListener("click", async () => {
      if (!uid || btn.getAttribute("aria-busy") === "true") return;
      const next = !on;
      btn.setAttribute("aria-busy", "true");
      let error = null;
      try { ({ error } = await sb.from("email_prefs").upsert({ user_id: uid, reminders: next }, { onConflict: "user_id" })); } catch (e) { error = e; }
      btn.removeAttribute("aria-busy");
      if (!error) show(next);
    });
  }).catch(() => {});
})();
