// Photos: students' profile photos (live at once, monitored by admins and reports) and student-group photos
// (hidden until an admin approves). Rules mirror supabase/migrations/0009_photos.sql in the mock.
import { readFileSync, writeFileSync } from 'node:fs';
const SP = process.argv[2], B = 'http://localhost:3124', MOCK = readFileSync(new URL('../mock-supabase.js', import.meta.url), 'utf8');
let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r => setTimeout(r, 250)); } }
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const errs = [];
const cmd = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = async m => { const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method === 'Fetch.requestPaused') cmd('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }, { name: 'Access-Control-Allow-Origin', value: '*' }], body: Buffer.from(MOCK).toString('base64') });
  if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description);
  if (d.method === 'Page.javascriptDialogOpening') { errs.push('unexpected dialog: ' + d.params.message); cmd('Page.handleJavaScriptDialog', { accept: true, promptText: '' }); }
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ev = async e => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 120) { if (await ev(expr)) return true; await sleep(120); } return false; };
const nav = async u => { await cmd('Page.navigate', { url: 'about:blank' }); await sleep(100); await cmd('Page.navigate', { url: u }); await sleep(700); await waitFor(`!!document.querySelector('.comm, .school-head, .browse-head')`); await sleep(300); };
const shot = async n => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${SP}/${n}.png`, Buffer.from(r.result.data, 'base64')); };
const out = []; const ok = (n, c) => { out.push((c ? 'PASS ' : 'FAIL ') + n); if (process.env.LIVE) console.error((c ? 'PASS ' : 'FAIL ') + n); };
const T = (name) => ev(`JSON.parse(localStorage.getItem('mock:t:${name}')||'[]')`);
const files = () => ev(`JSON.parse(localStorage.getItem('mock:files')||'{}')`);
const click = async (sel) => { const r = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false; e.click(); return true})()`); await sleep(500); return r; };
const as = async (uid, admin) => { await ev(`localStorage.setItem('mock:session', JSON.stringify({ access_token: 'tok-${uid}', user: { id: '${uid}', email: '${uid}@x', user_metadata: {} } })); ${admin ? "localStorage.setItem('mock:admin','1')" : "localStorage.removeItem('mock:admin')"}; true`); };
// Picks a made-up 600x400 picture in the file input named by `sel`, as if the student chose it.
const pick = async (sel, w = 600, h = 400) => {
  await ev(`(async () => { const c = document.createElement('canvas'); c.width = ${w}; c.height = ${h}; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, ${w}, ${h}); g.fillStyle = '#3a6'; g.fillRect(0, 0, ${w / 2}, ${h});
    const b = await new Promise((r) => c.toBlob(r, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([b], 'photo.png', { type: 'image/png' }));
    const i = document.querySelector(${JSON.stringify(sel)}); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await sleep(300); await waitFor(`!document.querySelector('[data-act="comm-photo"][disabled]')`); await sleep(400);
};
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable', { patterns: [{ urlPattern: '*supabase-js*' }] });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

// Me (uid-me) and two other students, all in BBYO and visible; I made an approved camp group.
const seed = {
  'mock:session': { access_token: 'tok-uid-me', user: { id: 'uid-me', email: 'me@x', user_metadata: { name: 'Noa Levi' } } },
  'mock:t:profiles': [
    { user_id: 'uid-me', display_name: 'Noa L.', school: 'Gann Academy', grad_year: 2027, visible: true, share_list: false },
    { user_id: 'uid-b', display_name: 'Maya K.', school: 'Gann Academy', grad_year: 2027, visible: true, share_list: false },
    { user_id: 'uid-d', display_name: 'Eli R.', school: 'Ramaz', grad_year: 2028, visible: true, share_list: false },
  ],
  'mock:t:org_members': [{ user_id: 'uid-me', org_id: 'bbyo' }, { user_id: 'uid-b', org_id: 'bbyo' }, { user_id: 'uid-d', org_id: 'bbyo' }],
  'mock:t:student_groups': [{ id: 'gcamp', name: 'Camp Ramah alumni', description: 'Ramah kids going to Israel', kind: 'camp', parent_org: null, created_by: 'uid-me', status: 'approved', created_at: '2026-11-01T00:00:00Z' }],
};
await nav(B + '/login'); await ev(`localStorage.clear(); ${Object.entries(seed).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(JSON.stringify(v))});`).join('')} true`);
await nav(B + '/#/community');

// ---- Your own profile photo ----
ok('your profile offers "Add a photo"', (await ev(`(document.querySelector('.comm-profile [data-act="comm-photo"]')||{}).textContent`)) === 'Add a photo');
ok('without a photo, avatars show initials', (await ev(`document.querySelector('.comm-profile .avatar').textContent`)) === 'NL');
await pick('#photo-profile');
let ph = await T('photos'), f = await files();
const mine = ph.find((r) => r.target_id === 'uid-me');
ok('uploading puts it live right away, unchecked by an admin yet', mine && mine.target_type === 'profile' && mine.status === 'live' && mine.checked === false && mine.owner === 'uid-me');
ok(`the file is in your own folder, small, and re-encoded (${mine && mine.path})`, mine && /^uid-me\/me-[a-z0-9]+\.(webp|jpg)$/.test(mine.path) && f[mine.path] && f[mine.path].size < 262144 && /image\/(webp|jpeg)/.test(f[mine.path].type));
const dims = await ev(`new Promise((r) => { const i = document.querySelector('.comm-profile .avatar img'); if (!i) return r(null); const done = () => r([i.naturalWidth, i.naturalHeight]); i.complete ? done() : i.onload = done; })`);
ok(`your photo shows, cropped to a 320px square (${dims})`, dims && dims[0] === 320 && dims[1] === 320);
ok('a note says admins check new photos', /Admins check every new photo/.test(await ev(`document.getElementById('app').innerText`)));
ok('the button now says "Change photo", with "Remove photo"', (await ev(`[...document.querySelectorAll('.comm-profile .photo-row button')].map(b=>b.textContent).join('|')`)) === 'Change photo|Remove photo');
await shot('photos-mine');
// Replacing it swaps the file and deletes the old one.
const firstPath = mine.path;
await pick('#photo-profile', 300, 500);
ph = await T('photos'); f = await files();
const second = ph.find((r) => r.target_id === 'uid-me');
ok('changing your photo replaces the file and deletes the old one', second.path !== firstPath && !f[firstPath] && !!f[second.path] && ph.filter((r) => r.target_id === 'uid-me').length === 1);

// ---- What other students see ----
await as('uid-b'); await nav(B + '/#/community/org/bbyo');
ok('another student sees your photo next to your name', await ev(`[...document.querySelectorAll('.person')].some(p => /Noa L\\./.test(p.innerText) && p.querySelector('.avatar img'))`));
await as('uid-me'); await nav(B + '/#/community'); await click('[data-act="comm-visible"]');
await as('uid-b'); await nav(B + '/#/community/org/bbyo');
ok('make your profile private, and nobody else gets your photo either', !(await ev(`[...document.querySelectorAll('.avatar img')].length`)) && !(await ev(`document.getElementById('app').innerText.includes('Noa L.')`)));
await as('uid-me'); await nav(B + '/#/community'); await click('[data-act="comm-visible"]');

// ---- Reports: 2 different students hide a photo until an admin looks ----
await as('uid-b'); await nav(B + '/#/community/org/bbyo');
await ev(`window.prompt = () => 'not appropriate'; (() => { const row = [...document.querySelectorAll('.person')].find(p => /Noa L\\./.test(p.innerText)); row.querySelector('[data-act="comm-report-profile"]').click(); return true; })()`); await sleep(600);
let rep = await T('community_reports');
ok('reporting a student with a photo also reports the photo', rep.some((r) => r.target_type === 'photo' && r.target_id === 'profile:uid-me') && rep.some((r) => r.target_type === 'profile' && r.target_id === 'uid-me'));
ok('one report leaves the photo up', (await T('photos')).find((r) => r.target_id === 'uid-me').status === 'live');
await as('uid-d'); await nav(B + '/#/community/org/bbyo');
await ev(`window.prompt = () => ''; (() => { const row = [...document.querySelectorAll('.person')].find(p => /Noa L\\./.test(p.innerText)); row.querySelector('[data-act="comm-report-profile"]').click(); return true; })()`); await sleep(600);
ok('a second student reporting it hides it at once', (await T('photos')).find((r) => r.target_id === 'uid-me').status === 'review');
await nav(B + '/#/community/org/bbyo');
ok('hidden photos are gone for other students', !(await ev(`[...document.querySelectorAll('.person')].some(p => /Noa L\\./.test(p.innerText) && p.querySelector('.avatar img'))`)));
await as('uid-me'); await nav(B + '/#/community');
ok('you still see your photo, marked as hidden while it is reviewed', await ev(`!!document.querySelector('.comm-profile .avatar img')`) && /Photo hidden: reported, under review/.test(await ev(`document.querySelector('.comm-profile').innerText`)));

// ---- Admin: the review list ----
await as('uid-b', true); await nav(B + '/#/community');
let q = await ev(`(() => { const c = [...document.querySelectorAll('.card')].find(x => /Photos to review/.test(x.innerText)); return c ? [...c.querySelectorAll('.person')].map(p => p.innerText.replace(/\\s+/g, ' ')) : null; })()`);
ok(`admins get a "Photos to review" list with the reported photo (${JSON.stringify(q)})`, q && q.length === 1 && /Noa L\./.test(q[0]) && /Reported/.test(q[0]) && await ev(`!!document.querySelector('.photo-queue img')`));
ok('the photo report shows in Reports too', /Noa L\.’?'?s photo/.test(await ev(`[...document.querySelectorAll('.card')].find(x => /Reports \\(admin\\)/.test(x.innerText)).innerText`)));
await shot('photos-admin');
await click('[data-act="comm-photo-ok"]');
ph = await T('photos'); rep = await T('community_reports');
ok('"Approve" puts it back up, marks it checked, and closes its reports', ph.find((r) => r.target_id === 'uid-me').status === 'live' && ph.find((r) => r.target_id === 'uid-me').checked === true && rep.filter((r) => r.target_type === 'photo').every((r) => r.resolved));
ok('a checked photo leaves the list', !(await ev(`!!document.querySelector('[data-act="comm-photo-ok"]')`)));

// ---- Group photo: hidden until approved ----
await as('uid-me'); await nav(B + '/#/community/org/g-gcamp');
ok('the group\'s creator can add a photo or logo', (await ev(`(document.querySelector('.school-head [data-act="comm-photo"]')||{}).textContent`)) === 'Add a photo or logo');
await pick('#photo-group');
let gp = (await T('photos')).find((r) => r.target_type === 'group');
ok('a group photo starts out waiting for review', gp && gp.target_id === 'gcamp' && gp.status === 'pending' && /^uid-me\/g-gcamp-/.test(gp.path));
ok('the creator sees it, marked as waiting', await ev(`!!document.querySelector('.school-head img')`) && /Photo waiting for admin review/.test(await ev(`document.querySelector('.school-head').innerText`)));
await as('uid-d'); await nav(B + '/#/community');
const tile = () => ev(`(() => { const t = document.querySelector('.org-tile[href="#/community/org/g-gcamp"]'); return t ? { img: !!t.querySelector('img'), text: t.innerText } : null; })()`);
ok('other students don\'t see it yet: the tile keeps its initials', (await tile()) && !(await tile()).img);
await nav(B + '/#/community/org/g-gcamp');
ok('and only the creator gets the photo buttons', !(await ev(`!!document.querySelector('.school-head [data-act="comm-photo"]')`)));
await as('uid-b', true); await nav(B + '/#/community');
q = await ev(`[...document.querySelectorAll('.photo-queue .person')].map(p => p.innerText.replace(/\\s+/g, ' '))`);
ok(`the group photo waits in the admins' list (${JSON.stringify(q)})`, q.length === 1 && /Camp Ramah alumni/.test(q[0]) && /waiting for approval/.test(q[0]));
await click('[data-act="comm-photo-ok"]');
await as('uid-d'); await nav(B + '/#/community');
ok('once approved, everyone sees it on the group\'s tile', (await tile()).img);

// ---- Removing: strikes ----
await as('uid-b', true); await nav(B + '/#/community');
await ev(`window.confirm = () => true; true`);
await ev(`(async () => { const r = JSON.parse(localStorage.getItem('mock:t:photos')); r.find(x => x.target_id === 'uid-me').checked = false; localStorage.setItem('mock:t:photos', JSON.stringify(r)); return true; })()`);
await nav(B + '/#/community');
const before = (await T('photos')).find((r) => r.target_id === 'uid-me').path;
await click('[data-act="comm-photo-out"]');
ph = await T('photos'); f = await files();
ok('an admin removing a photo hides it and deletes the file', ph.find((r) => r.target_id === 'uid-me').status === 'removed' && !f[before]);
ok('and counts a strike against its owner', ((await T('photo_strikes')).find((s) => s.user_id === 'uid-me') || {}).strikes === 1);
await as('uid-me'); await nav(B + '/#/community');
ok('the owner is told an admin removed it, and can add another', /Photo removed by an admin/.test(await ev(`document.querySelector('.comm-profile').innerText`)) && (await ev(`document.querySelector('.comm-profile [data-act="comm-photo"]').textContent`)) === 'Add a photo' && !(await ev(`!!document.querySelector('.comm-profile .avatar img')`)));
await pick('#photo-profile');
ok('a new photo after one strike is allowed', (await T('photos')).find((r) => r.target_id === 'uid-me').status === 'live');
await as('uid-b', true); await nav(B + '/#/community'); await click('[data-act="comm-photo-out"]');
await as('uid-me'); await nav(B + '/#/community');
ok('after a second removed photo, uploads are turned off', /Photo uploads are turned off for your account/.test(await ev(`document.querySelector('.comm-profile').innerText`)) && !(await ev(`!!document.querySelector('.comm-profile [data-act="comm-photo"]')`)));
const sneak = await ev(`(async () => { const sb = await window.GYF_SB(); const b = new Blob([new Uint8Array(10)], { type: 'image/webp' }); const up = await sb.storage.from('photos').upload('uid-me/me-x.webp', b); const row = await sb.from('photos').upsert({ target_type: 'profile', target_id: 'uid-me', path: 'uid-me/me-x.webp' }).select(); return !!up.error && !!row.error; })()`);
ok('and the server refuses uploads from that account too', sneak === true);

// ---- Safety: nobody can set someone else's photo ----
await as('uid-d'); await nav(B + '/#/community');
const other = await ev(`(async () => { const sb = await window.GYF_SB(); const a = await sb.from('photos').upsert({ target_type: 'profile', target_id: 'uid-b', path: 'uid-d/me-1.webp' }).select(); const b = await sb.from('photos').upsert({ target_type: 'group', target_id: 'gcamp', path: 'uid-d/g-gcamp-1.webp' }).select(); const c = await sb.storage.from('photos').upload('uid-b/me-2.webp', new Blob([new Uint8Array(10)], { type: 'image/webp' })); const d = await sb.from('photos').update({ status: 'live', checked: true }).eq('target_type', 'profile').eq('target_id', 'uid-me'); return [!!a.error, !!b.error, !!c.error, !!d.error]; })()`);
ok(`no setting another student's photo, another creator's group photo, uploading to their folder, or approving your own (${other})`, JSON.stringify(other) === '[true,true,true,true]');

// ---- Remove your own; deleting your profile takes your photo ----
await as('uid-b'); await nav(B + '/#/community');
await pick('#photo-profile');
const bp = (await T('photos')).find((r) => r.target_id === 'uid-b');
await ev(`window.confirm = () => true; true`); await click('[data-act="comm-photo-remove"]');
ok('"Remove photo" deletes the photo and its file', !(await T('photos')).some((r) => r.target_id === 'uid-b') && !(await files())[bp.path]);
await pick('#photo-profile');
const bp2 = (await T('photos')).find((r) => r.target_id === 'uid-b');
await ev(`window.confirm = () => true; true`); await click('[data-act="comm-delete"]');
ok('deleting your profile deletes your photo too', !(await T('photos')).some((r) => r.target_id === 'uid-b') && !(await files())[bp2.path]);
ok('no page errors', errs.length === 0);
if (errs.length) out.push('FAIL errors: ' + errs.slice(0, 3).join(' | '));
console.log(out.join('\n'));
process.exit(0);
