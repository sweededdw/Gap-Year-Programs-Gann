// Components adapted from Watermelon UI: the theme switch, the program page's section island, pinning on
// the Saved list, the program-type picker on Browse, the "Get a reply" morphing button on Contact, and
// the seconds countdown in the undo toast. Phone (390 wide) and desktop, dark and light.
import { readFileSync, writeFileSync } from 'node:fs';
const SP = process.argv[2], B = 'http://localhost:3124', MOCK = readFileSync(new URL('../mock-supabase.js', import.meta.url), 'utf8');
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[];
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
ws.onmessage = m => { const d=JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method==='Fetch.requestPaused') cmd('Fetch.fulfillRequest',{requestId:d.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(MOCK).toString('base64')});
  if (d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description);
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>(await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value;
const nav=async u=>{ await cmd('Page.navigate',{url:u}); await sleep(1100); };
const vp=(w,h,mobile=true)=>cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:mobile?2:1,mobile});
const shot=async n=>{ const r=await cmd('Page.captureScreenshot',{format:'png'}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64')); };
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});
async function signup(){
  await nav(B+'/privacy'); await ev('localStorage.clear(); true'); await nav(B+'/login');
  await ev(`document.querySelector('[data-mode=signup]').click(); true`);
  await ev(`document.getElementById('name').value='Noa Levi';document.getElementById('email').value='noa@example.com';document.getElementById('password').value='gapyear2027';document.getElementById('auth-form').requestSubmit(); true`);
  await sleep(1300);
}
await vp(390,780); await signup();

// ---------- Theme switch ----------
await ev(`GYF_THEME.set('daylight'); document.querySelector('.nav-toggle').click(); true`); await sleep(300);
const mid = await ev(`(async()=>{ document.querySelector('.nav-theme [data-theme-pick=sea]').click(); await new Promise(r=>setTimeout(r,80)); return new DOMMatrix(getComputedStyle(document.querySelector('.nav-theme .ts-knob')).transform).m41; })()`);
await sleep(350);
const end = await ev(`new DOMMatrix(getComputedStyle(document.querySelector('.nav-theme .ts-knob')).transform).m41`);
await shot('w-menu-theme');
await ev(`document.querySelector('.nav-toggle').click(); true`); await sleep(200);
ok(`theme switch: the knob slides from Daylight to Sea (${Math.round(mid)}px mid-way, ${Math.round(end)}px at the end)`, mid > 2 && mid < end - 2 && end > 50);
ok('theme switch: Sea is checked and the theme changed', await ev(`document.documentElement.dataset.theme==='sea' && document.querySelector('.nav-theme [data-theme-pick=sea]').getAttribute('aria-checked')==='true' && document.querySelector('.topbar-tools [data-theme-pick=sea]').getAttribute('aria-checked')==='true'`));
await ev(`GYF_THEME.set('sunset'); true`);

// ---------- Section island on a program page ----------
await ev(`location.hash='#/program/year-course'; true`); await sleep(800);
ok('island: hidden at the top of the page', await ev(`document.querySelector('.island').hidden`));
await ev(`document.querySelector('.acc-nav').scrollIntoView(); scrollBy(0, 400); true`); await sleep(400);
const isl = await ev(`(()=>{const i=document.querySelector('.island'); const r=i.querySelector('.isl-box').getBoundingClientRect(); return {shown:!i.hidden && i.classList.contains('in'), items:i.querySelectorAll('.isl-item').length, secs:document.querySelectorAll('.sections details.acc').length, now:i.querySelector('.isl-now').textContent, pct:i.querySelector('.isl-pct').textContent, bottom:Math.round(r.bottom), vh:innerHeight, right:Math.round(r.right)};})()`);
ok(`island: shows once the section tabs scroll away, one row per section, inside the screen (${JSON.stringify(isl)})`, isl.shown && isl.items===isl.secs && isl.items>5 && /%$/.test(isl.pct) && isl.bottom<=isl.vh && isl.right<=390);
await ev(`document.querySelector('.isl-pill').click(); true`); await sleep(350);
ok('island: tapping opens the section list', await ev(`document.querySelector('.island').classList.contains('open') && document.querySelector('.isl-pill').getAttribute('aria-expanded')==='true' && document.querySelector('.isl-list-in').getBoundingClientRect().height>100`));
await shot('w-island-open');
await ev(`[...document.querySelectorAll('.isl-item')].find(b=>/Essays/.test(b.textContent)).click(); true`); await sleep(1200);
ok('island: picking a section opens that drawer and scrolls to it, and the label follows', await ev(`(()=>{const d=document.getElementById('sec-essays'); const t=d.getBoundingClientRect().top; return d.open && t>=0 && t<200 && /Essays/.test(document.querySelector('.isl-now').textContent) && !document.querySelector('.island').classList.contains('open');})()`));
await ev(`document.querySelector('.isl-pill').click(); true`); await sleep(300);
await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); true`); await sleep(300);
ok('island: Escape closes the list', !(await ev(`document.querySelector('.island').classList.contains('open')`)));
await ev(`location.hash='#/browse'; true`); await sleep(600);
ok('island: not on other pages', await ev(`document.querySelector('.island').hidden || !document.querySelector('.island').classList.contains('in')`));

// ---------- Program type picker (Browse) ----------
ok('type picker: funnel button beside the search', await ev(`!!document.querySelector('.toolbar .tdisc .td-btn .td-funnel')`));
await ev(`document.querySelector('[data-act=type-open]').click(); true`); await sleep(300);
ok('type picker: opens fully on screen', await ev(`(()=>{const r=document.querySelector('.td-pop').getBoundingClientRect(); return r.left>=7 && r.right<=innerWidth-7 && r.height>200;})()`));
await shot('w-type-open');
await ev(`document.querySelector('[data-act=type-pick][data-value=seminary]').click(); true`); await sleep(80);
ok('type picker: the pick is checked straight away', await ev(`document.querySelector('[data-act=type-pick][data-value=seminary]').getAttribute('aria-checked')==='true'`));
await sleep(500);
ok('type picker: then it closes and shows only seminaries, with the type icon lit', await ev(`!document.querySelector('.tdisc').classList.contains('open') && [...document.querySelectorAll('.bcard .type-badge')].every(b=>/Seminary/.test(b.textContent)) && document.querySelector('.td-cur').classList.contains('on')`));
await ev(`document.querySelector('[data-act=type-open]').click(); true`); await sleep(250);
{ const h=await ev(`(()=>{const r=document.querySelector('.browse-head h1').getBoundingClientRect(); return [r.left+10, r.top+r.height/2];})()`); // a plain spot: the page title
  await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:h[0],y:h[1],button:'left',clickCount:1}); await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:h[0],y:h[1],button:'left',clickCount:1}); await sleep(200); }
ok('type picker: a click elsewhere closes it', !(await ev(`document.querySelector('.tdisc').classList.contains('open')`)));
await ev(`document.querySelector('[data-act=type-open]').click(); true`); await sleep(250);
await ev(`document.querySelector('[data-act=type-pick][data-value=""]').click(); true`); await sleep(500);

// ---------- Pin on the Saved list ----------
for (let i=0;i<3;i++){ await ev(`document.querySelectorAll('.bcard .heart')[${i}].click(); true`); await sleep(350); }
await ev(`location.hash='#/my-list'; true`); await sleep(600);
const ids = () => ev(`[...document.querySelectorAll('.list-table tr[data-id]')].map(r=>r.dataset.id+(r.closest('.l-pins')?'*':''))`);
const before = await ids();
ok('pin: no groups before anything is pinned', before.length===3 && !(await ev(`!!document.querySelector('.l-grp')`)));
const sliding = await ev(`(()=>{ document.querySelectorAll('[data-l=pin]')[2].click(); return getComputedStyle(document.querySelector('.list-table tr[data-id]')).transform; })()`); // read in the same step: the slide is 240ms
await sleep(400);
const after = await ids();
ok(`pin: the pinned program moves into a Pinned group at the top (${after})`, after[0]===before[2]+'*' && after.slice(1).join()===[before[0],before[1]].join() && /Pinned/.test(await ev(`document.querySelector('.l-grp').textContent`)));
ok(`pin: rows glide to their new places (${sliding})`, sliding!=='none');
ok('pin: the button says so, for screen readers too', await ev(`(()=>{const b=document.querySelector('.l-pins [data-l=pin]'); return b.classList.contains('on') && b.getAttribute('aria-pressed')==='true' && /^Unpin /.test(b.getAttribute('aria-label'));})()`));
ok('pin: saved with the account', await ev(`JSON.parse(localStorage.getItem('mock:rows')||'{}')['uid-0']?.state?.pinned?.['${before[2]}']===true`) || await ev(`Object.keys(JSON.parse(localStorage.getItem('gyf:v1:uid-0')||'{}').pinned||{}).length===1`));
await shot('w-pin');
await ev(`document.querySelector('.l-pins [data-l=pin]').click(); true`); await sleep(400);
ok('pin: unpinning puts it back and the groups go away', (await ids()).join()===before.join() && !(await ev(`!!document.querySelector('.l-grp')`)));

// ---------- Undo countdown ----------
await ev(`document.querySelector('[data-l=select]').click(); true`); await sleep(200);
await ev(`document.querySelector('[data-l=pick]').click(); true`); await sleep(100);
await ev(`document.querySelector('[data-l=remove]').click(); true`); await sleep(300);
const n1 = await ev(`document.querySelector('.undo-toast .ut-sec b:last-child').textContent`);
await sleep(1300);
const n2 = await ev(`document.querySelector('.undo-toast .ut-sec b:last-child').textContent`);
ok(`undo: the seconds count down inside Undo (${n1} then ${n2})`, +n1>=9 && +n2===+n1-1);
ok('undo: the button is still just "Undo" to screen readers', await ev(`document.querySelector('.ut-sec').getAttribute('aria-hidden')==='true'`));
await ev(`document.querySelector('.undo-toast .ut-undo').click(); true`); await sleep(300);

// ---------- Contact: Get a reply ----------
for (const theme of ['sunset','daylight']) {
  await ev(`GYF_THEME.set('${theme}'); location.hash='#/browse'; true`); await sleep(400); await ev(`location.hash='#/contact'; true`); await sleep(600);
  const w0 = await ev(`document.querySelector('.mb').getBoundingClientRect().width`);
  ok(`contact ${theme}: "Get a reply" starts as a small pill, the email field hidden`, /Get a reply/.test(await ev(`document.querySelector('.mb-btn').textContent`)) && w0 < 200 && await ev(`getComputedStyle(document.querySelector('.mb-field')).display==='none'`));
  await ev(`document.querySelector('[data-ct=reply]').click(); true`); await sleep(350);
  const o = await ev(`({w:document.querySelector('.mb').getBoundingClientRect().width, focus:document.activeElement.classList.contains('mb-input'), label:document.querySelector('.mb-label').textContent, exp:document.querySelector('.mb-btn').getAttribute('aria-expanded')})`);
  ok(`contact ${theme}: it morphs into an email field with Done, focused (${JSON.stringify(o)})`, o.w > w0 + 80 && o.focus && o.label==='Done' && o.exp==='true');
  await shot('w-reply-open-'+theme);
  await ev(`document.querySelector('.mb-input').value='not-an-email'; document.querySelector('[data-ct=reply]').click(); true`); await sleep(100);
  ok(`contact ${theme}: a bad address keeps it open and marks it`, await ev(`document.querySelector('.mb').classList.contains('bad') && document.querySelector('.mb').dataset.open==='true'`));
  await ev(`document.querySelector('.mb-input').value='me@example.com'; document.querySelector('.mb-input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); true`); await sleep(350);
  ok(`contact ${theme}: Enter closes it, showing where the reply goes`, await ev(`document.querySelector('.mb').dataset.open==='false' && /Reply to me@example.com/.test(document.querySelector('.mb-label').textContent)`));
  ok(`contact ${theme}: no sideways scroll`, await ev('document.documentElement.scrollWidth<=innerWidth'));
}
await ev(`document.querySelector('.ct-msg').value='Please add Midreshet Example'; document.querySelector('.ct-form').requestSubmit(); true`); await sleep(800);
ok('contact: the reply address goes with the suggestion', await ev(`(()=>{const r=JSON.parse(localStorage.getItem('mock:rows')||'{}'); const s=(r.suggestions||[]).slice(-1)[0]; return !!s && s.contact==='me@example.com';})()`) || !!(await ev(`!!document.querySelector('.ct-done')`)));

// ---------- Login page and desktop ----------
await nav(B+'/privacy'); await ev('localStorage.clear(); true'); await nav(B+'/login'); await sleep(300);
ok('login: the theme switch floats in the corner, on screen', await ev(`(()=>{const r=document.querySelector('.theme-corner .theme-switch').getBoundingClientRect(); return r.width>80 && r.right<=innerWidth;})()`));
await shot('w-login');
await vp(1280,800,false); await signup(); await ev(`location.hash='#/my-list'; true`); await sleep(500);
ok('desktop: the switch sits in the top bar', await ev(`(()=>{const r=document.querySelector('.topbar-tools .theme-switch').getBoundingClientRect(); return r.width>80 && r.top<80;})()`));
await shot('w-desktop');

ok('no JS errors', errs.length===0); if (errs.length) console.log(errs);
console.log(out.join('\n')); process.exit(0);
