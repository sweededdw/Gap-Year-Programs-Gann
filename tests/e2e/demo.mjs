// The demo account (israelgapyearfinder@gmail.com): every login starts fresh at the quiz, and nothing it does
// is saved, not to the account and not to this browser. A refresh mid-demo keeps your place. Other accounts save as usual.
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
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ev = async e => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
const nav = async u => { await cmd('Page.navigate', { url: u }); await sleep(600); if (!/\/login/.test(u)) await waitFor(`!document.querySelector('#app > p.muted') || location.pathname === '/login'`); await sleep(300); };
const shot = async n => { const r = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${SP}/${n}.png`, Buffer.from(r.result.data, 'base64')); };
const out = []; const ok = (n, c) => out.push((c ? 'PASS ' : 'FAIL ') + n);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable', { patterns: [{ urlPattern: '*supabase-js*' }] });
await cmd('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const fill = (o) => ev(Object.entries(o).map(([k, v]) => `document.getElementById('${k}').value=${JSON.stringify(v)};`).join('') + 'true');
const waitFor = async (expr, ms = 10000) => { for (let t = 0; t < ms; t += 120) { if (await ev(expr)) return true; await sleep(120); } return false; };
// Signed in and the app has finished starting: the account name is shown and the page is drawn.
const signedIn = () => waitFor(`location.pathname === '/' && !!document.getElementById('user-name') && document.getElementById('user-name').textContent.length > 0 && !document.querySelector('#app > p.muted')`);
const submit = async () => { await ev(`document.getElementById('auth-form').requestSubmit(); true`); await waitFor(`location.pathname === '/'`); await signedIn(); await sleep(300); };
const rows = () => ev(`JSON.parse(localStorage.getItem('mock:rows')||'{}')`);
const savedCount = () => ev(`document.getElementById('saved-count').textContent`);
const logout = async () => { await ev(`document.getElementById('logout').click(); true`); await waitFor(`location.pathname === '/login' && !!document.getElementById('auth-form')`); await sleep(300); };
const login = async (email, password) => { await fill({ email, password }); await submit(); };
const DEMO = 'israelgapyearfinder@gmail.com', PW = 'demo-account-2027';

// A normal account first: it saves to the account as always.
await nav(B + '/'); await ev('localStorage.clear(); sessionStorage.clear(); true'); await nav(B + '/login');
await ev(`document.querySelector('[data-mode=signup]').click(); true`);
await fill({ name: 'Noa Levi', email: 'noa@example.com', password: 'gapyear2027' }); await submit();
await nav(B + '/#/browse'); await ev(`document.querySelector('.bcard .heart').click(); true`); await sleep(900);
ok('a normal account still saves to the account', Object.keys(((await rows())['uid-0'] || {}).state?.saved || {}).length === 1);
ok('a normal account has no demo note', !/Demo account/.test(await ev(`document.getElementById('banner').textContent`)));
await logout();

// The demo account signs up, and already has leftovers from an earlier session in the account and this browser.
await ev(`document.querySelector('[data-mode=signup]').click(); true`);
await fill({ name: 'Demo', email: DEMO, password: PW }); await submit();
const uid = await ev(`JSON.parse(localStorage.getItem('mock:users'))[${JSON.stringify(DEMO)}].id`);
await logout();
await ev(`(() => { const r = JSON.parse(localStorage.getItem('mock:rows') || '{}'); r[${JSON.stringify(uid)}] = { state: { saved: { aardvark: 1, kivunim: 1 }, colleges: [], p: {}, filters: {}, quiz: { v: 3, step: 1, done: true, answers: { deal: {}, prefs: {}, field: [], city: [] } } }, updated_at: '2026-01-01T00:00:00.000Z' }; localStorage.setItem('mock:rows', JSON.stringify(r)); localStorage.setItem('gyf:v1:' + ${JSON.stringify(uid)}, JSON.stringify({ saved: { hevruta: 1 } })); return true; })()`);

await login(DEMO, PW);
let r = await rows();
ok(`logging in as the demo starts at the quiz (${await ev('location.hash')})`, (await ev('location.hash')) === '#/start' && !!(await ev(`!!document.querySelector('.quiz')`)));
ok('the demo starts with nothing saved', (await savedCount()) === '0');
ok('leftovers are wiped from the account copy', Object.keys(r[uid].state.saved || {}).length === 0 && !r[uid].state.quiz);
ok("and from this browser's long-term storage", !(await ev(`Object.keys(localStorage).some(k => k.indexOf('gyf:v1') === 0)`)));
ok('a note says it is the demo account and resets', /Demo account/.test(await ev(`document.getElementById('banner').textContent`)) && /nothing you do here is saved/.test(await ev(`document.getElementById('storage-note').textContent`)));
await shot('demo-start');
const wiped = r[uid].updated_at;

// Use the demo: save a program and answer the quiz.
await nav(B + '/#/browse');
await ev(`document.querySelector('.bcard .heart').click(); true`); await sleep(400);
await ev(`document.querySelectorAll('.bcard .heart')[2].click(); true`); await sleep(900);
r = await rows();
ok('saving during the demo writes nothing to the account', r[uid].updated_at === wiped && Object.keys(r[uid].state.saved || {}).length === 0);
ok("and nothing to this browser's long-term storage", !(await ev(`Object.keys(localStorage).some(k => k.indexOf('gyf:v1') === 0)`)));
ok('the demo still works: the saves count', (await savedCount()) === '2');
await cmd('Page.reload'); await sleep(600); await signedIn(); await sleep(300);
ok('a refresh mid-demo keeps your place', (await savedCount()) === '2' && (await ev('location.hash')) === '#/browse');

// Log out and back in: fresh again.
await logout();
ok('log out -> /login', (await ev('location.pathname')) === '/login');
await login(DEMO, PW);
ok('logging in again starts fresh at the quiz', (await ev('location.hash')) === '#/start' && (await savedCount()) === '0');

// A new tab (new browser session) also starts fresh.
await nav(B + '/#/browse'); await ev(`document.querySelector('.bcard .heart').click(); true`); await sleep(400);
await ev(`sessionStorage.clear(); true`); await cmd('Page.reload'); await sleep(600); await signedIn(); await sleep(300);
ok('opening the site in a new tab while logged in starts fresh too', (await ev('location.hash')) === '#/start' && (await savedCount()) === '0');

// The normal account kept its data the whole time.
await logout(); await login('noa@example.com', 'gapyear2027');
await nav(B + '/#/browse');
ok("the normal account's saves are untouched", (await savedCount()) === '1');
ok('no page errors', errs.length === 0);
console.log(out.join('\n'));
if (errs.length) console.log('FAIL errors: ' + errs.join(' | '));
process.exit(0);
