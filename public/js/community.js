// Community: opt-in student profiles, the organizations students belong to (BBYO, NCSY, ...), and which
// programs are on students' lists (only for students who choose to share their list). The privacy rules live in the database (supabase/migrations/0003_community.sql):
// this page only shows what the database returns, which is your own rows plus profiles other students chose to show.
(function () {
  window.GYF_COMMUNITY = function (ctx) {
    const { esc, I, byId } = ctx;
    const ORGS = window.GYF_ORGS || { kinds: {}, orgs: [] };
    const orgById = {};
    ORGS.orgs.forEach((o) => (orgById[o.id] = o));
    const S = { loaded: false, loading: null, off: false, failed: false, profiles: {}, members: [], interest: [], bans: {}, editing: false, formError: "", flash: "",
      groups: {}, groupsOff: false, reports: [], groupForm: false, groupKind: "", groupError: "",
      photos: {}, photoUrl: {}, photosOff: true, strikes: 0, photoBusy: false,
      nudgeJoined: [], scrollTo: "", hint: "", nudgeKind: "" };
    // The join card's tabs: [kind in orgs.js, tab label, how the heading asks]. A kind with no orgs is left out,
    // and with only one there are no tabs.
    const NUDGE_KINDS = [["movement", "Youth groups", "youth group"]];
    const GROUP_KIND = { chapter: "Chapter of an organization", school: "School", camp: "Camp", friends: "Friends", other: "Student group" };
    const RULES = ["No racism, antisemitism, xenophobia or hate toward any group of people", "No bullying, threats or harassment", "No phone numbers, addresses, links or social media", "An admin reviews every new group before other students can see it"];
    // Organizations from orgs.js, or a student group from the database ("g-" + its id).
    function org(id) {
      if (orgById[id]) return orgById[id];
      const g = typeof id === "string" && id.indexOf("g-") === 0 ? S.groups[id.slice(2)] : null;
      if (!g) return null;
      const parent = g.parent_org && orgById[g.parent_org];
      const ph = shownPhoto("group", g.id);
      return { id: id, name: g.name, short: initials(g.name), logo: ph ? ph.url : null, kind: "student", community: GROUP_KIND[g.kind] || GROUP_KIND.other, parent: parent || null,
        grades: null, blurb: g.description || "", website: null, sources: [], programs: [], group: g };
    }
    const label = (o) => (o.group ? o.name : o.short);
    // The organization's logo, or its short name when it has none (or the image doesn't load: see the
    // data-fallback handler in app.js, which puts data-short back).
    const orgMark = (o, cls) => o.logo
      ? '<span class="' + cls + ' has-logo-img" data-short="' + esc(o.short) + '" aria-hidden="true"><img src="' + esc(o.logo) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="1"></span>'
      : '<span class="' + cls + '" aria-hidden="true">' + esc(o.short) + "</span>";
    const wordingMsg = (e) => (e && e.code === "23514" && /wording/i.test(e.message || "") ? "That wording isn't allowed here. Please change it." : null);
    const uid = () => ctx.userId();
    const missing = (e) => !!e && (e.code === "42P01" || e.code === "PGRST205" || /does not exist|schema cache/i.test(e.message || ""));
    const LINK = /(https?:\/\/|www\.)/i;

    // ---------- Data ----------
    function load(force) {
      if (!ctx.sb()) { S.off = true; S.loaded = true; return Promise.resolve(); }
      if (S.loaded && !force) return Promise.resolve();
      if (S.loading) return S.loading;
      const sb = ctx.sb();
      const qs = [
        sb.from("profiles").select("user_id, display_name, school, grad_year, visible, share_list").limit(5000),
        sb.from("org_members").select("user_id, org_id").limit(20000),
        sb.from("program_interest").select("user_id, program_id").limit(20000),
      ];
      qs.push(ctx.isAdmin() ? sb.from("community_bans").select("user_id").limit(5000) : Promise.resolve({ data: [] }));
      qs.push(sb.from("student_groups").select("id, name, description, kind, parent_org, created_by, status, created_at").limit(5000));
      qs.push(ctx.isAdmin() ? sb.from("community_reports").select("id, target_type, target_id, reason, created_at, resolved").eq("resolved", false).limit(500) : Promise.resolve({ data: [] }));
      S.loading = Promise.all(qs.map((q) => Promise.resolve(q).catch((e) => ({ error: e })))).then((all) => {
        const res = all.slice(0, 4), gr = all[4], rp = all[5];
        S.groupsOff = !!gr.error;
        S.groups = {};
        if (!gr.error) (gr.data || []).forEach((g) => (S.groups[g.id] = g));
        S.reports = rp.error ? [] : rp.data || [];
        const bad = res.find((r) => r.error);
        S.off = !!bad && missing(bad.error);
        S.failed = !!bad && !S.off;
        if (!bad) {
          S.profiles = {};
          (res[0].data || []).forEach((p) => (S.profiles[p.user_id] = p));
          S.members = res[1].data || [];
          S.interest = (res[2].data || []).filter((m) => byId[m.program_id]);
          S.bans = {};
          ((res[3] && res[3].data) || []).forEach((b) => (S.bans[b.user_id] = 1));
        }
        return loadPhotos();
      }).then(() => {
        S.loaded = true;
        syncSaved(true);
      }).finally(() => { S.loading = null; });
      return S.loading;
    }

    // ---------- Photos (0009_photos.sql) ----------
    // One row per profile ("profile:<user id>") or student group ("group:<group id>"). Files sit in a private
    // bucket, so each one is shown through a link that works for an hour, made only for photos the
    // database lets this student see.
    const pkey = (t, id) => t + ":" + id;
    async function loadPhotos() {
      const sb = ctx.sb();
      if (!sb || !sb.storage) { S.photosOff = true; return; }
      const [ph, st] = await Promise.all([
        sb.from("photos").select("target_type, target_id, owner, path, status, checked, created_at").limit(5000),
        sb.from("photo_strikes").select("user_id, strikes").limit(5000),
      ].map((q) => Promise.resolve(q).catch((e) => ({ error: e }))));
      if (ph.error) { S.photosOff = true; S.photos = {}; return; }
      S.photosOff = false;
      S.photos = {};
      (ph.data || []).forEach((r) => (S.photos[pkey(r.target_type, r.target_id)] = r));
      S.strikes = 0;
      ((st && st.data) || []).forEach((r) => { if (r.user_id === uid()) S.strikes = r.strikes; });
      S.photoUrl = {};
      const paths = Object.keys(S.photos).map((k) => S.photos[k]).filter((r) => ctx.isAdmin() || (r.status !== "removed" && r.status !== "rejected")).map((r) => r.path);
      if (!paths.length) return;
      try {
        const { data } = await sb.storage.from("photos").createSignedUrls(paths, 3600);
        (data || []).forEach((x) => { const u = x && (x.signedUrl || x.signedURL); if (u && !x.error) S.photoUrl[x.path] = u; });
      } catch (e) { /* photos just don't show */ }
    }
    // The photo this student may see now: live ones for everyone; owners and admins also see their
    // own while they wait for review or are hidden by reports.
    function shownPhoto(t, id) {
      const r = S.photos[pkey(t, id)];
      if (!r || !S.photoUrl[r.path]) return null;
      const ok = r.status === "live" || ((r.owner === uid() || ctx.isAdmin()) && (r.status === "pending" || r.status === "review"));
      return ok ? { url: S.photoUrl[r.path], status: r.status } : null;
    }
    function avatar(id, name, extra) {
      const ph = shownPhoto("profile", id), cls = "avatar" + (extra ? " " + extra : "");
      return ph ? '<span class="' + cls + ' has-photo" aria-hidden="true"><img src="' + esc(ph.url) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></span>'
        : '<span class="' + cls + '" aria-hidden="true">' + esc(initials(name)) + "</span>";
    }
    const PHOTO_NOTE = {
      pending: '<span class="chip warn">Photo waiting for admin review</span>',
      review: '<span class="chip bad">Photo hidden: reported, under review</span>',
      removed: '<span class="chip bad">Photo removed by an admin</span>',
      rejected: '<span class="chip bad">Photo not approved</span>',
    };
    // Add / change / remove buttons for your own profile photo or your group's photo.
    function photoControls(t, id) {
      if (S.photosOff) return "";
      const r = S.photos[pkey(t, id)], gone = !r || r.status === "removed" || r.status === "rejected";
      const note = r ? PHOTO_NOTE[r.status] || "" : "";
      if (S.strikes >= 2) return '<div class="photo-row">' + note + '<span class="small muted">Photo uploads are turned off for your account.</span></div>';
      return '<div class="photo-row"><input type="file" accept="image/*" class="sr-only photo-input" id="photo-' + t + '" data-t="' + t + '" data-id="' + esc(id) + '" tabindex="-1" aria-hidden="true">' +
        '<button class="btn sm" data-act="comm-photo" data-t="' + t + '" data-id="' + esc(id) + '"' + (S.photoBusy ? " disabled" : "") + ">" +
        (S.photoBusy ? "Uploading…" : gone ? (t === "group" ? "Add a photo or logo" : "Add a photo") : "Change photo") + "</button>" +
        (r && !gone && r.owner === uid() ? '<button class="btn ghost sm" data-act="comm-photo-remove" data-t="' + t + '" data-id="' + esc(id) + '">Remove photo</button>' : "") + note + "</div>";
    }
    // Shrinks a photo to a 320px square and re-encodes it (WebP, or JPEG where WebP isn't available).
    // Re-encoding drops hidden details such as GPS location.
    async function squareImage(file) {
      const bmp = await createImageBitmap(file);
      const side = Math.min(bmp.width, bmp.height), size = Math.min(320, side);
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
      if (bmp.close) bmp.close();
      const out = (type, qy) => new Promise((r) => c.toBlob(r, type, qy));
      let b = await out("image/webp", 0.86);
      if (!b || b.type !== "image/webp") b = await out("image/jpeg", 0.86);
      if (b && b.size > 240000) b = await out("image/jpeg", 0.7);
      if (!b) throw new Error("encode");
      return b;
    }
    async function uploadPhoto(t, id, file) {
      const sb = ctx.sb();
      if (!sb || S.photoBusy) return;
      if (!/^image\//.test(file.type) && !/\.(heic|heif)$/i.test(file.name || "")) return ctx.banner("Choose a photo (JPEG, PNG, WebP or HEIC).");
      if (file.size > 25 * 1024 * 1024) return ctx.banner("That photo is too big. Choose one under 25 MB.");
      S.photoBusy = true; ctx.render();
      try {
        let blob;
        try { blob = await squareImage(file); } catch (e) { return ctx.banner("Couldn't read that photo. Try a JPEG or PNG."); }
        const path = uid() + "/" + (t === "group" ? "g-" + id : "me") + "-" + Date.now().toString(36) + "." + (blob.type === "image/webp" ? "webp" : "jpg");
        const up = await sb.storage.from("photos").upload(path, blob, { contentType: blob.type, upsert: false, cacheControl: "3600" });
        if (up.error) return ctx.banner(S.strikes >= 2 ? "Photo uploads are turned off for your account." : "Couldn't upload your photo. Check your connection and try again.");
        const old = S.photos[pkey(t, id)];
        const res = await sb.from("photos").upsert({ target_type: t, target_id: String(id), path: path }, { onConflict: "target_type,target_id" }).select();
        if (res.error) {
          sb.storage.from("photos").remove([path]).catch(() => {});
          return ctx.banner(/turned off/i.test(res.error.message || "") ? "Photo uploads are turned off for your account." : "Couldn't save your photo. Try again.");
        }
        if (old && old.path !== path && old.owner === uid()) sb.storage.from("photos").remove([old.path]).catch(() => {});
        await loadPhotos();
        ctx.banner("");
        S.flash = t === "group" ? "Your group's photo was sent for review. Other students will see it once an admin approves it." : "Your photo is up. Admins check every new photo.";
      } finally {
        S.photoBusy = false;
        ctx.render();
      }
    }
    async function removePhoto(t, id) {
      const sb = ctx.sb(), r = S.photos[pkey(t, id)];
      if (!sb || !r) return;
      const { error } = await sb.from("photos").delete().eq("target_type", t).eq("target_id", String(id));
      if (error) return ctx.banner("Couldn't remove the photo. Try again.");
      sb.storage.from("photos").remove([r.path]).catch(() => {});
      delete S.photos[pkey(t, id)];
      ctx.banner("");
      ctx.render();
    }
    // The join card's ‹ › arrows scroll its row of tiles by about a screenful; they grey out at either end.
    const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function syncArrows(row) {
      const box = row && row.closest(".gn-row");
      if (!box) return;
      const max = row.scrollWidth - row.clientWidth - 6;
      box.querySelector(".gn-arrow.prev").disabled = row.scrollLeft <= 6; // (scroll-snap can rest a few px in)
      box.querySelector(".gn-arrow.next").disabled = row.scrollLeft >= max;
      box.classList.toggle("fits", max <= 0);
    }
    document.addEventListener("click", (e) => {
      const b = e.target && e.target.closest ? e.target.closest(".gn-arrow") : null;
      if (!b) return;
      const row = b.parentNode.querySelector(".gn-tiles");
      row.scrollBy({ left: +b.dataset.dir * Math.max(120, row.clientWidth - 120), behavior: reduceMotion() ? "auto" : "smooth" });
    });
    document.addEventListener("scroll", (e) => { if (e.target && e.target.classList && e.target.classList.contains("gn-tiles")) syncArrows(e.target); }, true);
    window.addEventListener("resize", () => document.querySelectorAll(".gn-tiles").forEach(syncArrows));
    // On an organization's page, the keyboard's ← and → go to the previous and next one.
    document.addEventListener("keydown", (e) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (!ctx.isView("community") || !/^#\/community\/org\//.test(location.hash)) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(t.tagName))) return;
      const a = document.querySelector(e.key === "ArrowLeft" ? ".org-pager .org-prev" : ".org-pager .org-next");
      if (a) { e.preventDefault(); location.hash = a.getAttribute("href"); }
    });
    document.addEventListener("change", (e) => {
      const inp = e.target && e.target.closest ? e.target.closest(".photo-input") : null;
      if (!inp || !inp.files || !inp.files[0]) return;
      const f = inp.files[0];
      inp.value = "";
      uploadPhoto(inp.dataset.t, inp.dataset.id, f);
    });

    const me = () => S.profiles[uid()] || null;
    const meShown = () => !!(me() && me().visible);
    // People the viewer may see: themselves, plus whoever the database returned (shown profiles).
    // Admins also get hidden profiles back so they can unhide them; those aren't listed with everyone else.
    const listed = (id) => id === uid() || (!!S.profiles[id] && !S.bans[id]);
    const orgsOf = (id) => S.members.filter((m) => m.user_id === id).map((m) => org(m.org_id)).filter(Boolean);
    const interestsOf = (id) => S.interest.filter((m) => m.user_id === id).map((m) => byId[m.program_id]);
    const membersOf = (oid) => S.members.filter((m) => m.org_id === oid && listed(m.user_id)).map((m) => m.user_id);
    const groupOpen = (o) => !o.group || o.group.status === "approved" || o.group.created_by === uid();
    const interestedIn = (pid) => S.interest.filter((m) => m.program_id === pid && listed(m.user_id)).map((m) => m.user_id);
    const isMember = (oid) => S.members.some((m) => m.user_id === uid() && m.org_id === oid);
    const isInterested = (pid) => S.interest.some((m) => m.user_id === uid() && m.program_id === pid);
    // An invite link (/?invite=<org id>#/community/org/<org id>) is remembered by app.js under this key for
    // 30 days, so it survives signing up. Its group comes first in the join card until joined or dismissed.
    const INVITE_KEY = "gyf:invite";
    function invited() {
      try {
        const v = JSON.parse(localStorage.getItem(INVITE_KEY) || "null");
        if (v && typeof v.id === "string" && Date.now() - v.t < 30 * 864e5 && org(v.id) && groupOpen(org(v.id))) return v.id;
      } catch (e) { /* ignore */ }
      return null;
    }
    const clearInvite = () => { try { localStorage.removeItem(INVITE_KEY); } catch (e) { /* ignore */ } };
    // Groups other students can open from a link: organizations, and student groups an admin approved.
    const shareable = (o) => !o.group || o.group.status === "approved";
    const inviteBtn = (o, text) => shareable(o)
      ? ctx.shareBtn("#/community/org/" + o.id, o.name + " on My Israel Gap Year", esc(text || "Invite friends"), "sm comm-invite", "?invite=" + o.id) : "";
    const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
    function rank(ids) {
      const n = {};
      S.interest.forEach((m) => { if (ids.indexOf(m.user_id) >= 0) n[m.program_id] = (n[m.program_id] || 0) + 1; });
      return Object.keys(n).map((id) => ({ p: byId[id], n: n[id] })).sort((a, b) => b.n - a.n || a.p.name.localeCompare(b.p.name));
    }
    function mine() {
      return { profile: me(), organizations: orgsOf(uid()).map((o) => (o.group ? { id: o.id, name: o.name } : o.id)), sharedList: interestsOf(uid()).map((p) => p.id),
        profilePhoto: S.photos[pkey("profile", uid())] ? { status: S.photos[pkey("profile", uid())].status, addedAt: S.photos[pkey("profile", uid())].created_at } : null,
        groupsCreated: Object.keys(S.groups).map((id) => S.groups[id]).filter((g) => g.created_by === uid()).map((g) => ({ name: g.name, description: g.description, status: g.status })) };
    }

    // ---------- Pieces ----------
    const initials = (name) => String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    function personRow(id, opts) {
      opts = opts || {};
      const p = S.profiles[id], self = id === uid();
      const name = p ? p.display_name : "You";
      const sub = [p && p.school, p && p.grad_year ? "Class of " + p.grad_year : ""].filter(Boolean).join(" · ");
      const groups = orgsOf(id).filter((o) => o.id !== opts.skipOrg).slice(0, 3).map((o) => '<a class="chip" href="#/community/org/' + o.id + '">' + esc(label(o)) + "</a>").join("");
      const ints = opts.interests === false ? "" : interestsOf(id).slice(0, 3).map((x) => '<a class="chip accent" href="#/program/' + x.id + '">' + esc(x.name) + "</a>").join("");
      const tag = self ? '<span class="chip">' + (meShown() ? "You" : "You · only you can see this") + "</span>" : "";
      const mod = self || !p ? "" : ctx.isAdmin() ? '<button class="btn ghost sm" data-act="comm-hide" data-id="' + esc(id) + '">Hide</button>'
        : '<button class="btn ghost sm comm-report" data-act="comm-report-profile" data-id="' + esc(id) + '" aria-label="Report ' + esc(name) + '">Report</button>';
      return '<li class="person">' + avatar(id, name) +
        '<div class="person-body"><div class="person-name"><strong>' + esc(name) + "</strong> " + tag + "</div>" +
        (sub ? '<div class="small muted">' + esc(sub) + "</div>" : "") +
        (groups || ints ? '<div class="chips person-chips">' + groups + ints + "</div>" : "") + "</div>" + mod + "</li>";
    }
    function joinButton(o) {
      if (!groupOpen(o)) return "";
      const on = isMember(o.id);
      return '<button class="btn sm' + (on ? " on" : " primary") + '" data-act="comm-join" data-id="' + o.id + '" aria-pressed="' + on + '">' + (on ? I("check") + " Joined" : "Join") + "</button>";
    }
    function profileForm(p) {
      const y0 = new Date().getFullYear(), years = [];
      for (let y = y0 - 1; y <= y0 + 4; y++) years.push(y);
      if (p && p.grad_year && years.indexOf(p.grad_year) < 0) years.push(p.grad_year);
      return '<div class="comm-form">' +
        (S.formError ? '<p class="callout bad small" role="alert">' + esc(S.formError) + "</p>" : S.hint ? '<p class="callout info small" role="status">' + esc(S.hint) + "</p>" : "") +
        '<div class="form-grid">' +
        '<label class="field">Name to show<input class="input" id="cp-name" maxlength="40" autocomplete="off" placeholder="First name and last initial" value="' + esc(p ? p.display_name : "") + '"></label>' +
        '<label class="field">School (optional)<input class="input" id="cp-school" maxlength="80" autocomplete="off" placeholder="e.g. Gann Academy" value="' + esc((p && p.school) || "") + '"></label>' +
        '<label class="field">Graduating<select class="input" id="cp-year"><option value="">Choose</option>' +
        years.sort().map((y) => '<option value="' + y + '"' + (p && p.grad_year === y ? " selected" : "") + ">" + y + "</option>").join("") + "</select></label></div>" +
        '<label class="check"><input type="checkbox" id="cp-visible"' + (p && p.visible ? " checked" : "") + "> Show my profile to other students on this site</label>" +
        '<label class="check"><input type="checkbox" id="cp-share"' + (p && p.share_list ? " checked" : "") + "> Show the programs on my list</label>" +
        '<p class="small muted comm-note">Only logged-in students see profiles. Don\'t add your phone, address or social media.</p>' +
        '<div class="comm-actions"><button class="btn primary" data-act="comm-save">Save profile</button>' +
        (p ? '<button class="btn ghost" data-act="comm-cancel">Cancel</button>' : "") + "</div></div>";
    }
    function profileCard() {
      const p = me();
      const flash = S.flash ? '<p class="callout ok small" role="status">' + esc(S.flash) + "</p>" : "";
      S.flash = "";
      if (!p || S.editing) {
        return '<section class="card sec comm-profile" id="comm-profile"><div class="sec-head"><h2>' + (p ? "Edit your profile" : "Make your profile") + "</h2></div>" +
          profileForm(p) + "</section>";
      }
      const sub = [p.school, p.grad_year ? "Class of " + p.grad_year : ""].filter(Boolean).join(" · ");
      return '<section class="card sec comm-profile" id="comm-profile">' + flash +
        '<div class="person me">' + avatar(uid(), p.display_name, "big") +
        '<div class="person-body"><div class="person-name"><strong>' + esc(p.display_name) + "</strong> " +
        (p.visible ? '<span class="chip ok">Visible to students</span>' : '<span class="chip">Private: only you</span>') +
        (p.share_list ? '<span class="chip ok">List shared</span>' : '<span class="chip">List private</span>') + "</div>" +
        (sub ? '<div class="small muted">' + esc(sub) + "</div>" : "") + "</div></div>" +
        photoControls("profile", uid()) +
        '<div class="comm-actions"><button class="btn sm" data-act="comm-edit">Edit</button>' +
        '<button class="btn sm" data-act="comm-visible">' + (p.visible ? "Make private" : "Show to students") + "</button>" +
        '<button class="btn sm" data-act="comm-share">' + (p.share_list ? "Keep my list private" : "Share my list") + "</button>" +
        '<button class="btn ghost sm danger" data-act="comm-delete">Delete profile</button></div></section>';
    }
    const STATUS_CHIP = { pending: '<span class="chip warn">Waiting for admin review</span>', review: '<span class="chip bad">Hidden: reported, under review</span>', rejected: '<span class="chip bad">Not approved</span>' };
    // On the main page each organization is just its name; the description, Join button, members and
    // sources are on its own page (#/community/org/<id>).
    function orgCard(o) {
      const on = isMember(o.id);
      const st = o.group && o.group.status !== "approved" ? STATUS_CHIP[o.group.status] || "" : "";
      return '<a class="org-tile' + (o.group ? " student-group" : "") + (on ? " joined" : "") + '" href="#/community/org/' + o.id + '">' +
        orgMark(o, "org-logo") + '<span class="org-tile-body"><span class="org-name">' + esc(o.name) + "</span>" + st + "</span>" +
        (on ? '<span class="org-joined" title="Joined">' + I("check") + '<span class="sr-only">Joined</span></span>' : "") + "</a>";
    }
    function groupForm() {
      const opts = ORGS.orgs.map((o) => '<option value="' + o.id + '">' + esc(o.name) + "</option>").join("");
      const school = S.groupKind === "school";
      return '<div class="card sec comm-form group-form">' +
        (school ? '<h3 style="margin:0 0 10px">Add your school</h3>' : "") +
        (S.groupError ? '<p class="callout bad small" role="alert">' + esc(S.groupError) + "</p>" : "") +
        '<div class="form-grid">' +
        '<label class="field">Group name<input class="input" id="cg-name" maxlength="60" autocomplete="off" placeholder="' + (school ? "Your school's name" : "e.g. BBYO Boston seniors") + '"></label>' +
        '<label class="field">Type<select class="input" id="cg-kind">' + Object.keys(GROUP_KIND).map((k) => '<option value="' + k + '"' + (k === (S.groupKind || "chapter") ? " selected" : "") + ">" + esc(GROUP_KIND[k]) + "</option>").join("") + "</select></label>" +
        '<label class="field">Part of (optional)<select class="input" id="cg-parent"><option value="">None</option>' + opts + "</select></label></div>" +
        '<label class="field" style="margin-top:10px">What it\'s about<textarea class="textarea" id="cg-desc" maxlength="300" placeholder="' + (school ? "Where it is and who it\'s for, like seniors thinking about a gap year. 300 characters at most." : "Who it\'s for and what you\'ll talk about. 300 characters at most.") + '"></textarea></label>' +
        '<div class="comm-rules"><strong>Community rules</strong><ul>' + RULES.map((r) => "<li>" + esc(r) + "</li>").join("") + "</ul>" +
        '<label class="check"><input type="checkbox" id="cg-rules"> I agree to these rules</label></div>' +
        '<div class="comm-actions"><button class="btn primary" data-act="comm-group-save">Send for review</button><button class="btn ghost" data-act="comm-group-cancel">Cancel</button></div></div>';
    }
    function groupsSection() {
      if (S.groupsOff) return "";
      const list = Object.keys(S.groups).map((id) => org("g-" + id)).filter((o) => o.group.status === "approved" || o.group.created_by === uid())
        .sort((a, b) => (b.group.created_by === uid()) - (a.group.created_by === uid()) || membersOf(b.id).length - membersOf(a.id).length || a.name.localeCompare(b.name));
      const schools = list.filter((o) => o.group.kind === "school"), others = list.filter((o) => o.group.kind !== "school");
      const grid = (l) => '<div class="org-grid">' + l.map(orgCard).join("") + "</div>";
      return '<h2 class="group-h" id="student-groups">Student groups</h2>' +
        '<p class="small muted" style="margin:4px 0 12px">Checked by an admin before others see them.</p>' +
        (S.groupForm ? groupForm() : me() ? '<p class="comm-actions"><button class="btn" data-act="comm-group-new">+ Create a group</button><button class="btn" data-act="comm-group-new" data-id="school">+ Add your school</button></p>'
          : '<p class="small muted">Make a profile above to create a group or add your school.</p>') +
        (!list.length ? '<p class="small muted">No student groups yet.</p>'
          : schools.length ? '<h3 class="comm-kind">Schools</h3>' + grid(schools) + (others.length ? '<h3 class="comm-kind">Other groups</h3>' + grid(others) : "")
          : grid(others));
    }

    // ---------- "Are you in a youth group?" card ----------
    // Shown on Results, Saved and the top of Community to signed-in students who haven't joined a group,
    // until they join one or say they aren't in one (that choice is kept in their account: ctx.nudgeOff).
    // It never blocks anything. Joining is private until the student turns on their profile.
    const nudgeOn = () => !!ctx.sb() && !ctx.nudgeOff();
    function showNudge() {
      if (!nudgeOn() || !S.loaded || S.off || S.failed) return false;
      const inv = invited();
      return !orgsOf(uid()).length || S.nudgeJoined.some(isMember) || (!!inv && !isMember(inv));
    }
    function nudge(where) {
      if (!nudgeOn()) return "";
      if (!S.loaded) {
        if (!S.loading) load().then(() => { if (ctx.isView(where) && showNudge()) ctx.render(); });
        return "";
      }
      if (!showNudge()) return "";
      const inv = invited();
      const joined = S.nudgeJoined.filter(isMember).map(org).filter(Boolean);
      // Youth groups (and any other kind in NUDGE_KINDS, as tabs), the invited group and anything just joined
      // first; the row scrolls with ‹ ›.
      const kinds = NUDGE_KINDS.filter(([k]) => ORGS.orgs.some((o) => o.kind === k));
      const kind = (kinds.find(([k]) => k === S.nudgeKind) || kinds[0] || ["movement"])[0];
      const picks = (inv ? [org(inv)] : []).concat(joined, ORGS.orgs.filter((o) => o.kind === kind))
        .filter((o, i, a) => a.indexOf(o) === i);
      requestAnimationFrame(() => document.querySelectorAll(".gn-tiles").forEach(syncArrows));
      const tab = (k, t) => '<button type="button" class="gn-tab' + (kind === k ? " on" : "") + '" data-act="comm-nudge-kind" data-id="' + k + '" aria-pressed="' + (kind === k) + '">' + t + "</button>";
      // The name without its long tail: "Bnei Akiva of the US & Canada" -> "Bnei Akiva", "USY (United ...)" -> "USY".
      const tileName = (o) => o.group ? o.name : o.name.replace(/\s*\([^)]*\)$/, "").replace(/ (of the US & Canada|North America)$/, "");
      const tile = (o) => {
        const on = isMember(o.id), isInv = o.id === inv && !on;
        return '<button type="button" class="gn-tile' + (on ? " on" : "") + (isInv ? " inv" : "") + '" data-act="comm-join" data-id="' + o.id + '" aria-pressed="' + on + '">' +
          orgMark(o, "org-logo") + '<span class="gn-name">' + esc(tileName(o)) + "</span>" +
          (isInv ? '<span class="gn-inv">Invited</span>' : "") +
          (on ? '<span class="gn-check">' + I("check") + '<span class="sr-only">Joined</span></span>' : "") + "</button>";
      };
      const hidden = !meShown();
      const head = joined.length
        ? "<h2>You joined " + esc(joined.map(label).join(" and ")) + "</h2>" +
          '<p class="small muted">' + (hidden ? "Other members won't see you until you " + (me() ? "make your profile visible" : "make a profile") + ' on <a href="#/community" data-act="comm-goto" data-id="comm-profile">Community</a>. '
            : "") + '<a href="#/community/org/' + joined[0].id + '">See who else is in ' + esc(label(joined[0])) + "</a>.</p>"
        : "<h2>Are you in a " + kinds.map(([, , q]) => q).join(" or ") + "?</h2>" +
          '<p class="small muted">' + (inv ? "You were invited to join " + esc(org(inv).name) + ". " : "") +
          "Join yours to see which programs other members are looking at. Joining doesn't show you to anyone until you turn on your profile.</p>";
      return '<section class="card sec group-nudge" aria-label="Join your groups">' +
        '<div class="gn-head"><div>' + head + "</div>" +
        '<button type="button" class="gn-x" data-act="' + (joined.length ? "comm-nudge-done" : "comm-nudge-off") + '" aria-label="' + (joined.length ? "Close" : "Hide this for good") + '">' + I("x") + "</button></div>" +
        (kinds.length > 1 ? '<div class="gn-tabs">' + kinds.map(([k, t]) => tab(k, t)).join("") + "</div>" : "") +
        '<div class="gn-row"><button type="button" class="gn-arrow prev" data-dir="-1" aria-label="Previous" disabled>' + I("chevL") + "</button>" +
        '<div class="gn-tiles" tabindex="-1">' + picks.map(tile).join("") + "</div>" +
        '<button type="button" class="gn-arrow next" data-dir="1" aria-label="Next">' + I("chevR") + "</button></div>" +
        '<div class="gn-foot">' +
        '<button type="button" class="btn ghost sm" data-act="comm-goto" data-id="orgs">More organizations</button>' +
        '<button type="button" class="btn ghost sm" data-act="comm-group-start">My group isn\'t listed</button>' +
        '<button type="button" class="btn ghost sm" data-act="comm-group-start" data-id="school">Add my school</button>' +
        (joined.length ? '<button type="button" class="btn sm" data-act="comm-nudge-done">Done</button>'
          : '<button type="button" class="btn ghost sm" data-act="comm-nudge-off">I\'m not in a group</button>') +
        "</div></section>";
    }
    function adminCards() {
      if (!ctx.isAdmin()) return "";
      const waiting = Object.keys(S.groups).map((id) => S.groups[id]).filter((g) => g.status === "pending" || g.status === "review");
      const name = (r) => (r.target_type === "group" ? (S.groups[r.target_id] || {}).name || "A deleted group"
        : r.target_type === "photo" ? (/^group:/.test(r.target_id) ? (S.groups[r.target_id.slice(6)] || {}).name || "A group" : (S.profiles[r.target_id.slice(8)] || {}).display_name || "A student") + "'s photo"
        : (S.profiles[r.target_id] || {}).display_name || "A hidden or private profile");
      return '<div class="card"><h3>Groups to review (admin)</h3>' + (waiting.length ? '<ul class="people">' + waiting.map((g) =>
          '<li class="person"><div class="person-body"><strong>' + esc(g.name) + "</strong> " + (STATUS_CHIP[g.status] || "") +
          '<div class="small muted">' + esc(GROUP_KIND[g.kind] || "") + (g.parent_org && orgById[g.parent_org] ? " · " + esc(orgById[g.parent_org].short) : "") + "</div>" +
          (g.description ? '<div class="small">' + esc(g.description) + "</div>" : "") +
          '<div class="comm-actions"><button class="btn sm primary" data-act="comm-approve" data-id="' + esc(g.id) + '">Approve</button><button class="btn sm" data-act="comm-reject" data-id="' + esc(g.id) + '">Reject</button></div></div></li>').join("") + "</ul>"
        : '<p class="small muted">Nothing waiting.</p>') + "</div>" +
        photoQueue() +
        '<div class="card"><h3>Reports (admin)</h3>' + (S.reports.length ? '<ul class="people">' + S.reports.map((r) =>
          '<li class="person"><div class="person-body"><strong>' + esc(name(r)) + '</strong> <span class="chip">' + (r.target_type === "group" ? "Group" : r.target_type === "photo" ? "Photo" : "Profile") + "</span>" +
          '<div class="small muted">' + (r.reason ? esc(r.reason) : "No reason given") + "</div>" +
          '<div class="comm-actions"><button class="btn sm" data-act="comm-report-dismiss" data-id="' + r.id + '">Dismiss</button><button class="btn sm danger" data-act="comm-report-hide" data-id="' + r.id + '">Hide it</button></div></div></li>').join("") + "</ul>"
        : '<p class="small muted">No open reports.</p>') + "</div>";
    }
    // Admin review: OK a photo (it goes or stays live, and leaves the list), or take it out (profile photos
    // count as a strike; the file is deleted). Open reports about the photo are closed either way.
    async function reviewPhoto(key, ok, fromReport) {
      const sb = ctx.sb(), r = S.photos[key];
      if (!r) return { error: null };
      const status = ok ? "live" : r.target_type === "group" ? "rejected" : "removed";
      const res = await sb.from("photos").update({ status: status, checked: true }).eq("target_type", r.target_type).eq("target_id", r.target_id);
      if (res.error) return res;
      r.status = status; r.checked = true;
      if (!ok) { sb.storage.from("photos").remove([r.path]).catch(() => {}); delete S.photoUrl[r.path]; }
      if (!fromReport) {
        const same = S.reports.filter((x) => x.target_type === "photo" && x.target_id === key);
        for (const x of same) await sb.from("community_reports").update({ resolved: true }).eq("id", x.id);
        S.reports = S.reports.filter((x) => same.indexOf(x) < 0);
      }
      return { error: null };
    }
    function photoQueue() {
      if (!ctx.isAdmin() || S.photosOff) return "";
      const rows = Object.keys(S.photos).map((k) => S.photos[k]).filter((r) =>
        r.status === "review" || (r.target_type === "group" && r.status === "pending") || (r.target_type === "profile" && r.status === "live" && !r.checked));
      const who = (r) => r.target_type === "group" ? (S.groups[r.target_id] || {}).name || "A deleted group" : (S.profiles[r.target_id] || {}).display_name || "A student without a visible profile";
      const why = (r) => r.status === "review" ? "Reported, hidden for now" : r.target_type === "group" ? "Group photo, waiting for approval" : "New profile photo, already showing";
      return '<div class="card"><h3>Photos to review (admin)</h3>' + (rows.length ? '<ul class="people photo-queue">' + rows.map((r) => {
        const k = pkey(r.target_type, r.target_id), url = S.photoUrl[r.path];
        return '<li class="person">' + (url ? '<span class="avatar big has-photo"><img src="' + esc(url) + '" alt="Photo from ' + esc(who(r)) + '" referrerpolicy="no-referrer"></span>' : '<span class="avatar big">?</span>') +
          '<div class="person-body"><strong>' + esc(who(r)) + '</strong><div class="small muted">' + why(r) + "</div>" +
          '<div class="comm-actions"><button class="btn sm primary" data-act="comm-photo-ok" data-key="' + esc(k) + '">' + (r.status === "live" ? "Looks fine" : "Approve") + "</button>" +
          '<button class="btn sm danger" data-act="comm-photo-out" data-key="' + esc(k) + '">Remove</button></div></div></li>';
      }).join("") + "</ul>" : '<p class="small muted">Nothing waiting.</p>') + "</div>";
    }
    function rankList(items, empty) {
      if (!items.length) return '<p class="small muted">' + empty + "</p>";
      const top = items[0].n;
      return '<ol class="comm-rank">' + items.slice(0, 8).map((x) =>
        '<li><a href="#/program/' + x.p.id + '"><span class="cr-name">' + esc(x.p.name) + '</span><span class="cr-n">' + x.n + "</span></a>" +
        '<span class="cr-bar" aria-hidden="true"><span style="width:' + Math.round((x.n / top) * 100) + '%"></span></span></li>').join("") + "</ol>";
    }
    function notice() {
      if (!ctx.sb()) return '<div class="card empty"><h2>Join the Community</h2><p class="muted">See which programs other students have on their lists and join your youth groups. Profiles and groups need a free account, so you\'re browsing as a guest.</p><div class="end-actions" style="margin-top:12px"><a class="btn primary" href="/login?mode=signup">Create a free account</a><a class="btn" href="/login">Log in</a></div></div>';
      if (S.off) return '<div class="card empty"><h2>Community is almost ready</h2><p class="muted">Profiles and groups switch on once the site\'s database is updated.' +
        (ctx.isAdmin() ? " Admin: run supabase/migrations/0003_community.sql in the Supabase SQL editor." : "") + "</p></div>";
      if (S.failed) return '<div class="card empty"><h2>Couldn\'t load Community</h2><p class="muted">Check your connection and try again.</p><button class="btn" data-act="comm-retry">Try again</button></div>';
      return "";
    }

    // ---------- Pages ----------
    function renderPage($app, sub) {
      if (!S.loaded) {
        $app.innerHTML = '<p class="muted">Loading Community…</p>';
        load().then(() => { if (ctx.isView("community")) ctx.render(); });
        return;
      }
      const m = /^org\/([a-z0-9-]+)$/.exec(sub || "");
      if (m && org(m[1])) return renderOrg($app, org(m[1]));
      const n = notice();
      if (n) { $app.innerHTML = '<div class="browse-head"><h1>Community</h1></div>' + n; return; }
      const myOrgs = orgsOf(uid());
      const peers = [];
      myOrgs.forEach((o) => membersOf(o.id).forEach((id) => { if (id !== uid() && peers.indexOf(id) < 0) peers.push(id); }));
      const everyone = Object.keys(S.profiles).filter(listed).concat(S.profiles[uid()] ? [] : [uid()]);
      const myList = ctx.savedIds().map((id) => byId[id]).filter(Boolean);
      const kinds = Object.keys(ORGS.kinds);
      const hidden = ctx.isAdmin() ? Object.keys(S.bans).filter((id) => S.profiles[id]) : [];
      $app.innerHTML =
        '<div class="browse-head"><h1>Community</h1></div>' +
        '<div class="detail comm"><div class="sections">' +
        nudge("community") +
        profileCard() +
        (myOrgs.length ? '<section class="card sec"><div class="sec-head"><h2>Students in your groups</h2><span class="small muted">' + myOrgs.map((o) => esc(label(o))).join(", ") + "</span></div>" +
          (peers.length ? '<ul class="people">' + peers.slice(0, 40).map((id) => personRow(id)).join("") + "</ul>"
            : '<p class="small muted">Nobody else from your groups is here yet, or their profiles are private. Send them a link.</p>') +
          (myOrgs.some(shareable) ? '<div class="comm-actions">' + myOrgs.filter(shareable).slice(0, 3).map((o) => inviteBtn(o, "Invite friends from " + label(o))).join("") + "</div>" : "") +
          "</section>" : "") +
        '<h2 class="group-h" id="orgs">Organizations</h2><p class="small muted" style="margin:4px 0 12px">Memberships are self-reported. Logos belong to their organizations.</p>' +
        kinds.map((k) => {
          const list = ORGS.orgs.filter((o) => o.kind === k);
          return list.length ? '<h3 class="comm-kind">' + esc(ORGS.kinds[k]) + '</h3><div class="org-grid" data-kind="' + k + '">' + list.map(orgCard).join("") + "</div>" : "";
        }).join("") +
        groupsSection() +
        "</div>" +
        '<aside class="side">' +
        '<div class="card"><h3>Most saved by students</h3>' + rankList(rank(everyone), "No shared lists yet.") + "</div>" +
        '<div class="card"><h3>Your list</h3>' + (myList.length
          ? '<ul class="comm-mine">' + myList.map((p) => '<li><a href="#/program/' + p.id + '">' + esc(p.name) + "</a></li>").join("") + "</ul>" +
            '<p class="small muted">' + (me() && me().share_list && meShown() ? "Shared with other students." : me() && me().share_list ? "Shared, but your profile is private, so no one else sees it yet." : "Private. Only you can see it.") + "</p>"
          : '<p class="small muted">Nothing saved yet.</p>') + "</div>" +
        adminCards() +
        (hidden.length ? '<div class="card"><h3>Hidden profiles (admin)</h3><ul class="people">' + hidden.map((id) =>
          '<li class="person">' + avatar(id, S.profiles[id].display_name) + '<div class="person-body"><strong>' + esc(S.profiles[id].display_name) + '</strong></div><button class="btn sm" data-act="comm-unhide" data-id="' + esc(id) + '">Unhide</button></li>').join("") + "</ul></div>" : "") +
        "</aside></div>";
      // "More organizations" / "My group isn't listed" / "make your profile visible" land on their part of the page.
      if (S.scrollTo) {
        const t = document.getElementById(S.scrollTo);
        S.scrollTo = "";
        if (t) requestAnimationFrame(() => t.scrollIntoView({ block: "start" }));
      }
    }
    // The organizations in the same section as o (or the student groups), in page order: for the ‹ › arrows.
    function siblings(o) {
      if (o.group) return Object.keys(S.groups).map((id) => org("g-" + id)).filter((x) => x.group.status === "approved" || x.group.created_by === uid())
        .sort((a, b) => (b.group.created_by === uid()) - (a.group.created_by === uid()) || membersOf(b.id).length - membersOf(a.id).length || a.name.localeCompare(b.name));
      return ORGS.orgs.filter((x) => x.kind === o.kind);
    }
    function pager(o) {
      const list = siblings(o), i = list.findIndex((x) => x.id === o.id);
      if (i < 0 || list.length < 2) return "";
      const prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
      const section = o.group ? "Student groups" : ORGS.kinds[o.kind] || "";
      return '<nav class="org-pager" aria-label="' + esc(section) + '">' +
        '<a class="btn sm org-prev" href="#/community/org/' + prev.id + '" aria-label="Previous: ' + esc(prev.name) + '">' + I("chevL") + '<span class="op-name">' + esc(label(prev)) + "</span></a>" +
        '<span class="op-where small muted">' + esc(section) + " · " + (i + 1) + " of " + list.length + "</span>" +
        '<a class="btn sm org-next" href="#/community/org/' + next.id + '" aria-label="Next: ' + esc(next.name) + '"><span class="op-name">' + esc(label(next)) + "</span>" + I("chevR") + "</a></nav>";
    }
    function renderOrg($app, o) {
      const n = notice();
      const ids = n ? [] : membersOf(o.id);
      const progs = (o.programs || []).map((id) => byId[id]).filter(Boolean);
      $app.innerHTML =
        '<div class="org-top"><a class="back" href="#/community">← Community</a>' + pager(o) + "</div>" +
        '<header class="card school-head">' + orgMark(o, "logo org-logo-lg") + '<div class="info"><h1>' + esc(o.name) + "</h1>" +
        '<p class="muted">' + esc([o.group ? "Student group" : "", o.community, o.parent ? "part of " + o.parent.name : "", o.grades].filter(Boolean).join(" · ")) + "</p>" +
        (o.group && o.group.status !== "approved" ? STATUS_CHIP[o.group.status] || "" : "") + (o.blurb ? "<p>" + esc(o.blurb) + "</p>" : "") +
        (o.group ? '<p class="small muted">Made by a student and checked by an admin. See something wrong? Report it.</p>' : "") +
        (o.group && !n && o.group.created_by === uid() ? photoControls("group", o.group.id) : "") + "</div>" +
        '<div class="actions">' + (n ? "" : joinButton(o)) + (!n && isMember(o.id) ? inviteBtn(o) : "") +
        (o.website ? '<a class="btn" href="' + esc(o.website) + '" target="_blank" rel="noopener">Official website ↗</a>' : "") +
        (o.group && !n && o.group.created_by !== uid() && !ctx.isAdmin() ? '<button class="btn ghost sm" data-act="comm-report" data-id="' + esc(o.group.id) + '">Report</button>' : "") +
        (o.group && !n && (o.group.created_by === uid() || ctx.isAdmin()) ? '<button class="btn ghost sm danger" data-act="comm-group-delete" data-id="' + esc(o.group.id) + '">Delete group</button>' : "") +
        "</div></header>" +
        (n || "") +
        '<div class="detail comm"><div class="sections">' +
        (n ? "" : '<section class="card sec"><div class="sec-head"><h2>Students (' + ids.length + ")</h2></div>" +
          (ids.length ? '<ul class="people">' + ids.map((id) => personRow(id, { skipOrg: o.id })).join("") + "</ul>"
            : '<p class="small muted">No one has joined yet. Be the first, and other ' + esc(label(o)) + " students will find you here.</p>") + "</section>") +
        (progs.length ? '<section class="card sec"><div class="sec-head"><h2>Gap years run by ' + esc(o.short) + '</h2></div><ul class="comm-mine">' +
          progs.map((p) => '<li><a href="#/program/' + p.id + '">' + esc(p.name) + "</a> <span class=\"small muted\">" + esc(p.operator) + "</span></li>").join("") + "</ul></section>" : "") +
        "</div>" +
        '<aside class="side">' +
        (n ? "" : '<div class="card"><h3>' + (o.group ? "What members are looking at" : "What " + esc(o.short) + " students are looking at") + "</h3>" + rankList(rank(ids), "None of these students have marked a program yet.") + "</div>") +
        (o.group ? "" : '<div class="card"><h3>Sources</h3><p class="small muted">Researched ' + esc(ctx.fmtDate(o.asOf || ORGS.asOf)) + ". Details vary by local chapter, so check with yours.</p>" + "<div class=\"sources\">" +
        o.sources.map((u) => '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\/(www\.)?/, "")) + "</a>").join("") + "</div></div>") +
        "</aside></div>";
    }

    // Sidebar card on each program page.
    function programCard(p) {
      if (!ctx.sb()) return "";
      return '<div class="card comm-card" id="comm-card" data-pid="' + p.id + '">' + cardInner(p) + "</div>";
    }
    function cardInner(p) {
      const h = "<h3>On students' lists</h3>";
      if (!S.loaded) { load().then(refreshCard); return h + '<p class="small muted">Loading…</p>'; }
      if (S.off) return h + '<p class="small muted">Coming soon: see which students have this program on their list.</p>';
      if (S.failed) return h + '<p class="small muted">Couldn\'t load this right now.</p><button class="btn sm" data-act="comm-retry">Try again</button>';
      const mineSaved = ctx.savedIds().indexOf(p.id) >= 0;
      const shared = !!(me() && me().share_list), seen = mineSaved && shared && meShown();
      // Students from the viewer's own groups come first, with a line counting them per group.
      const myOrgs = orgsOf(uid()), mateIds = {};
      const mates = myOrgs.map((o) => {
        const ids = membersOf(o.id);
        const n = interestedIn(p.id).filter((id) => id !== uid() && ids.indexOf(id) >= 0);
        n.forEach((id) => (mateIds[id] = 1));
        return { o: o, n: n.length };
      }).filter((x) => x.n);
      const others = interestedIn(p.id).filter((id) => id !== uid()).sort((a, b) => (mateIds[b] || 0) - (mateIds[a] || 0));
      const n = others.length + (seen ? 1 : 0);
      return h +
        (mates.length ? '<p class="comm-mates">' + I("users") + " <span>" + mates.slice(0, 3).map((x) => plural(x.n, "student") + " from " + esc(label(x.o))).join(", ") + "</span></p>" : "") +
        '<p class="small muted">' + (n ? plural(n, "student has", "students have") + " this on their list" + (seen ? ", including you" : "") : "No shared lists include it yet.") + "</p>" +
        (!myOrgs.length && nudgeOn() ? '<p class="small comm-note comm-join-hint">In a youth group? <a href="#/community">Join yours</a> to see which programs its members are picking.</p>' : "") +
        (others.length ? '<ul class="people compact">' + others.slice(0, 6).map((id) => personRow(id, { interests: false })).join("") + "</ul>" +
          (others.length > 6 ? '<p class="small muted">and ' + (others.length - 6) + " more</p>" : "") : "") +
        (mineSaved && !shared ? '<p class="small muted comm-note">It\'s on your list, which is private. <a href="#/community">Share your list</a> to appear here.</p>'
          : mineSaved && !seen ? '<p class="small muted comm-note">Your list is shared, but your profile is private, so other students don\'t see you here. <a href="#/community">Turn on your profile</a>.</p>' : "");
    }
    function refreshCard() {
      const c = document.getElementById("comm-card");
      if (c && byId[c.dataset.pid]) c.innerHTML = cardInner(byId[c.dataset.pid]);
    }
    const rerender = () => (ctx.isView("detail") ? refreshCard() : ctx.render());

    // ---------- Actions ----------
    function fail(error, what) {
      ctx.banner(error && error.code === "23514" && /30/.test(error.message || "") ? "You can add up to 30 " + what + "." : "Couldn't save that. Check your connection and try again.");
    }
    async function click(act, el) {
      const sb = ctx.sb();
      if (!sb) return;
      const id = el.dataset.id;
      if (act === "comm-retry") { await load(true); return rerender(); }
      if (act === "comm-edit") { S.editing = true; S.formError = ""; return ctx.render(); }
      if (act === "comm-cancel") { S.editing = false; S.formError = ""; return ctx.render(); }
      if (act === "comm-save") return saveProfile(el);
      if (act === "comm-group-new") { S.groupForm = true; S.groupKind = id === "school" ? "school" : ""; S.groupError = ""; ctx.render(); const f = document.getElementById("cg-name"); if (f) f.focus(); return; }
      if (act === "comm-group-cancel") { S.groupForm = false; S.groupKind = ""; S.groupError = ""; return ctx.render(); }
      if (act === "comm-group-save") return saveGroup(el);
      if (act === "comm-nudge-off") {
        ctx.setNudgeOff(true);
        clearInvite();
        ctx.render();
        return ctx.undoToast("Got it. You can join a group any time from Community.", () => { ctx.setNudgeOff(false); ctx.render(); });
      }
      if (act === "comm-nudge-done") { S.nudgeJoined = []; clearInvite(); return ctx.render(); }
      if (act === "comm-nudge-kind") { S.nudgeKind = id; return ctx.render(); }
      // Go to a part of the Community page (the page scrolls there once it's drawn).
      if (act === "comm-goto" || act === "comm-group-start") {
        S.scrollTo = act === "comm-group-start" ? (me() ? "student-groups" : "comm-profile") : id;
        if (act === "comm-group-start" && me()) { S.groupForm = true; S.groupKind = id === "school" ? "school" : ""; S.groupError = ""; }
        if (act === "comm-group-start" && !me()) S.hint = "Make a profile first. Then you can create your group under Student groups.";
        if (location.hash === "#/community") ctx.render(); else location.hash = "#/community";
        return;
      }
      if (act === "comm-photo") { const f = document.getElementById("photo-" + el.dataset.t); if (f) f.click(); return; }
      if (act === "comm-photo-remove") {
        if (!confirm(el.dataset.t === "group" ? "Remove this group's photo?" : "Remove your photo?")) return;
        return removePhoto(el.dataset.t, id);
      }
      if ((act === "comm-photo-ok" || act === "comm-photo-out") && ctx.isAdmin()) {
        el.disabled = true;
        const { error } = await reviewPhoto(el.dataset.key, act === "comm-photo-ok");
        if (error) { el.disabled = false; return fail(error); }
        return ctx.render();
      }
      el.disabled = true;
      try {
        if (act === "comm-join") {
          const on = isMember(id);
          const { error } = on ? await sb.from("org_members").delete().eq("user_id", uid()).eq("org_id", id)
            : await sb.from("org_members").insert({ user_id: uid(), org_id: id });
          if (error && error.code !== "23505") return fail(error, "groups");
          const inv = invited();
          S.members = S.members.filter((m) => !(m.user_id === uid() && m.org_id === id));
          if (!on) S.members.push({ user_id: uid(), org_id: id });
          if (!on && el.closest(".group-nudge") && S.nudgeJoined.indexOf(id) < 0) S.nudgeJoined.push(id);
          if (!on && id === inv) clearInvite();
          ctx.banner("");
          return rerender();
        }
        if (act === "comm-share") {
          const next = !me().share_list;
          const { error } = await sb.from("profiles").update({ share_list: next }).eq("user_id", uid());
          if (error) return fail(error);
          me().share_list = next;
          if (next) await syncSaved(true); else S.interest = S.interest.filter((m) => m.user_id !== uid());
          S.flash = next ? "Your list is shared." + (meShown() ? "" : " Turn on your profile so other students can see it.") : "Your list is private again.";
          return ctx.render();
        }
        if (act === "comm-visible") {
          const next = !me().visible;
          const { error } = await sb.from("profiles").update({ visible: next }).eq("user_id", uid());
          if (error) return fail(error);
          me().visible = next;
          S.flash = next ? "Your profile is now visible to other students." : "Your profile is now private.";
          return ctx.render();
        }
        if (act === "comm-delete") {
          if (!confirm("Delete your community profile? This also takes you out of your groups and stops sharing your list. Your saved programs stay on your list.")) return;
          const ok = await deleteAll();
          if (!ok) return ctx.banner("Couldn't delete your profile. Try again.");
          S.flash = "";
          return ctx.render();
        }
        if (act === "comm-report" || act === "comm-report-profile") {
          const reason = prompt("What's wrong? An admin will look at your report. (Optional)");
          if (reason === null) return;
          const why = reason.trim().slice(0, 300) || null;
          const { error } = await sb.from("community_reports").insert({ target_type: act === "comm-report" ? "group" : "profile", target_id: id, reason: why });
          // Reporting someone with a photo reports the photo too: 2 reports hide it until an admin looks.
          const pk = act === "comm-report" ? pkey("group", id) : pkey("profile", id);
          if (S.photos[pk] && S.photos[pk].status === "live") await sb.from("community_reports").insert({ target_type: "photo", target_id: pk, reason: why });
          if (error && error.code !== "23505") return fail(error);
          return ctx.banner(error ? "You've already reported this. An admin will review it." : "Thanks for reporting. An admin will review it.");
        }
        if (act === "comm-group-delete") {
          if (!confirm("Delete this group? Everyone in it is removed. This can't be undone.")) return;
          const gp = S.photos[pkey("group", id)];
          if (gp) await sb.storage.from("photos").remove([gp.path]).catch(() => {});
          const { error } = await sb.from("student_groups").delete().eq("id", id);
          if (error) return fail(error);
          delete S.groups[id];
          S.members = S.members.filter((m) => m.org_id !== "g-" + id);
          location.hash = "#/community";
          return;
        }
        if ((act === "comm-approve" || act === "comm-reject") && ctx.isAdmin()) {
          const status = act === "comm-approve" ? "approved" : "rejected";
          const { error } = await sb.from("student_groups").update({ status: status, reviewed_at: new Date().toISOString(), reviewed_by: uid() }).eq("id", id);
          if (error) return fail(error);
          S.groups[id].status = status;
          return ctx.render();
        }
        if ((act === "comm-report-dismiss" || act === "comm-report-hide") && ctx.isAdmin()) {
          const r = S.reports.find((x) => String(x.id) === String(id));
          if (!r) return;
          if (act === "comm-report-hide") {
            const res = r.target_type === "group"
              ? await sb.from("student_groups").update({ status: "rejected", reviewed_at: new Date().toISOString(), reviewed_by: uid() }).eq("id", r.target_id)
              : r.target_type === "photo" ? await reviewPhoto(r.target_id, false, true)
              : await sb.from("community_bans").insert({ user_id: r.target_id });
            if (res.error && res.error.code !== "23505") return fail(res.error);
            if (r.target_type === "group" && S.groups[r.target_id]) S.groups[r.target_id].status = "rejected";
            if (r.target_type === "profile") S.bans[r.target_id] = 1;
          }
          const same = S.reports.filter((x) => x.target_type === r.target_type && x.target_id === r.target_id);
          for (const x of same) { const { error } = await sb.from("community_reports").update({ resolved: true }).eq("id", x.id); if (error) return fail(error); }
          S.reports = S.reports.filter((x) => same.indexOf(x) < 0);
          return ctx.render();
        }
        if (act === "comm-hide" && ctx.isAdmin()) {
          if (!confirm("Hide this student's profile from everyone? Their groups and interests disappear from the site too. You can unhide them later.")) return;
          const { error } = await sb.from("community_bans").insert({ user_id: id });
          if (error && error.code !== "23505") return fail(error);
          S.bans[id] = 1;
          return rerender();
        }
        if (act === "comm-unhide" && ctx.isAdmin()) {
          const { error } = await sb.from("community_bans").delete().eq("user_id", id);
          if (error) return fail(error);
          delete S.bans[id];
          await load(true);
          return ctx.render();
        }
      } finally {
        if (el.isConnected) el.disabled = false;
      }
    }
    async function saveProfile(el) {
      const v = (k) => (document.getElementById(k) || {}).value || "";
      const name = v("cp-name").trim(), school = v("cp-school").trim(), year = parseInt(v("cp-year"), 10) || null;
      const visible = !!(document.getElementById("cp-visible") || {}).checked;
      const again = (msg) => { S.formError = msg; ctx.render(); const f = document.getElementById("cp-name"); if (f) f.focus(); };
      if (!name) return again("Add a name to show, like your first name and last initial.");
      if (LINK.test(name + " " + school)) return again("Links aren't allowed in profiles.");
      const share = !!(document.getElementById("cp-share") || {}).checked;
      const row = { display_name: name.slice(0, 40), school: school ? school.slice(0, 80) : null, grad_year: year, visible: visible, share_list: share };
      el.disabled = true;
      const sb = ctx.sb(), had = !!me();
      const { error } = had ? await sb.from("profiles").update(row).eq("user_id", uid())
        : await sb.from("profiles").insert(Object.assign({ user_id: uid() }, row));
      el.disabled = false;
      if (error) return again(wordingMsg(error) || "Couldn't save your profile. Check your connection and try again.");
      S.profiles[uid()] = Object.assign({ user_id: uid() }, me() || {}, row);
      if (!share) S.interest = S.interest.filter((m) => m.user_id !== uid());
      S.editing = false; S.formError = ""; S.hint = "";
      if (share) await syncSaved(true);
      S.flash = visible ? "Saved. Other students can now see your profile." : "Saved. Your profile is private until you choose to show it.";
      ctx.render();
    }
    async function saveGroup(el) {
      const v = (k) => (document.getElementById(k) || {}).value || "";
      const name = v("cg-name").trim(), desc = v("cg-desc").trim(), kind = v("cg-kind") || "other", parent = v("cg-parent") || null;
      const again = (msg) => {
        const keep = { name: v("cg-name"), desc: v("cg-desc"), kind: kind, parent: parent || "" };
        S.groupError = msg; ctx.render();
        const set = (k, x) => { const f = document.getElementById(k); if (f) f.value = x; };
        set("cg-name", keep.name); set("cg-desc", keep.desc); set("cg-kind", keep.kind); set("cg-parent", keep.parent);
        const f = document.getElementById("cg-name"); if (f) f.focus();
      };
      if (name.length < 3) return again("Give the group a name (3 to 60 characters).");
      if (LINK.test(name + " " + desc) || /\.com\b/i.test(name + " " + desc)) return again("Links aren't allowed in groups.");
      if (!(document.getElementById("cg-rules") || {}).checked) return again("Please agree to the community rules first.");
      el.disabled = true;
      const { data, error } = await ctx.sb().from("student_groups").insert({ name: name.slice(0, 60), description: desc ? desc.slice(0, 300) : null, kind: kind, parent_org: parent }).select("id, name, description, kind, parent_org, created_by, status, created_at");
      el.disabled = false;
      if (error) return again(wordingMsg(error) || (/up to 3 groups/i.test(error.message || "") ? "You can create up to 3 groups." : "Couldn't create the group. Check your connection and try again."));
      const g = (data && data[0]) || { id: "local-" + Date.now(), name: name, description: desc, kind: kind, parent_org: parent, created_by: uid(), status: "pending" };
      S.groups[g.id] = g;
      S.groupForm = false; S.groupKind = ""; S.groupError = "";
      S.flash = "Your group was sent for review. Other students will see it once an admin approves it. You can join it now.";
      ctx.render();
    }
    // The shared list mirrors the saved list (up to 60 programs), only for students who chose to share it.
    let syncTimer = null;
    function syncSaved(now) {
      clearTimeout(syncTimer);
      if (!now) { syncTimer = setTimeout(() => syncSaved(true), 800); return Promise.resolve(); }
      const sb = ctx.sb();
      if (!sb || !S.loaded || S.off || S.failed || !me() || !me().share_list) return Promise.resolve();
      const want = ctx.savedIds().slice(0, 60), have = S.interest.filter((m) => m.user_id === uid()).map((m) => m.program_id);
      const add = want.filter((id) => have.indexOf(id) < 0), drop = have.filter((id) => want.indexOf(id) < 0);
      if (!add.length && !drop.length) return Promise.resolve();
      const jobs = drop.map((id) => sb.from("program_interest").delete().eq("user_id", uid()).eq("program_id", id));
      if (add.length) jobs.push(sb.from("program_interest").insert(add.map((id) => ({ user_id: uid(), program_id: id }))));
      return Promise.all(jobs).then((res) => {
        if (res.some((r) => r.error && r.error.code !== "23505")) return;
        S.interest = S.interest.filter((m) => !(m.user_id === uid() && drop.indexOf(m.program_id) >= 0)).concat(add.map((id) => ({ user_id: uid(), program_id: id })));
        if (ctx.isView("detail")) refreshCard();
      }).catch(() => {});
    }
    // Removes the student's profile, groups and interests. Used by "Delete profile" and "Delete my saved data".
    async function deleteAll() {
      const sb = ctx.sb();
      if (!sb) return true;
      const res = await Promise.all([
        sb.from("program_interest").delete().eq("user_id", uid()),
        sb.from("org_members").delete().eq("user_id", uid()),
      ]);
      const mp = S.photos[pkey("profile", uid())];
      if (mp) {
        await sb.from("photos").delete().eq("target_type", "profile").eq("target_id", uid());
        if (sb.storage) await sb.storage.from("photos").remove([mp.path]).catch(() => {});
        delete S.photos[pkey("profile", uid())];
      }
      const res2 = await sb.from("profiles").delete().eq("user_id", uid());
      const bad = res.concat([res2]).find((r) => r.error && !missing(r.error));
      if (bad) return false;
      delete S.profiles[uid()];
      S.members = S.members.filter((m) => m.user_id !== uid());
      S.interest = S.interest.filter((m) => m.user_id !== uid());
      S.editing = false;
      return true;
    }

    return { load, renderPage, programCard, click, mine, deleteAll, syncSaved, nudge };
  };
})();
