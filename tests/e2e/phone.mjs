// Phone layout bugs found on an iPhone (Safari, 375 and 390 wide), in both a dark and the light theme:
//   1. the account menu (and the old theme menu, now a switch) opened off the left edge of the screen;
//   2. more than one menu could be open at once;
//   3. the Colleges page scrolled sideways: iOS gives selects and date inputs a natural width that ignores
//      width: 100% in a grid. Chrome lets them shrink, so this test forces every control 300px wide to act
//      like Safari, and checks that nothing still pushes past the screen edge;
//   4. on the login page, the photo's caption ran into the logo.
// Taps are real touch events (touchStart/touchEnd), which is how a phone opens and closes the menus.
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
const vp=(w,h)=>cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile:true});
const shot=async n=>{ const r=await cmd('Page.captureScreenshot',{format:'png'}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64')); };
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});

const tapAt=async(x,y)=>{ await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]}); await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await sleep(250); };
const tap=async sel=>{ const p=await ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2];})()`); await tapAt(p[0],p[1]); };
const st=()=>ev(`({acct:document.getElementById('account').open, menu:document.querySelector('.topbar').classList.contains('nav-open')})`);
// A menu is on screen when its box, and every item in it, sits inside the screen with an 8px margin.
const onScreen=sel=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); const r=e.getBoundingClientRect(); const W=document.documentElement.clientWidth;
  const cut=[...e.querySelectorAll('button,a')].filter(k=>k.offsetParent).filter(k=>{const q=k.getBoundingClientRect(); return q.left<0||q.right>W||k.scrollWidth>k.clientWidth+1;}).map(k=>k.textContent);
  return {l:Math.round(r.left), r:Math.round(r.right), W, ok:r.left>=7.5&&r.right<=W-7.5&&!cut.length, cut};})()`);
async function signup(){
  await nav(B+'/privacy'); await ev('localStorage.clear(); true'); await nav(B+'/login');
  await ev(`document.querySelector('[data-mode=signup]').click(); true`);
  await ev(`document.getElementById('name').value='Noa Levi';document.getElementById('email').value='noa@example.com';document.getElementById('password').value='gapyear2027';document.getElementById('auth-form').requestSubmit(); true`);
  await sleep(1300);
}

// ---------- 1 and 2: the menus ----------
await vp(390,664); await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
await signup();
ok('signed in, so the account menu is there', await ev(`!document.getElementById('account').hidden`));
for (const theme of ['sunset','daylight']) for (const w of [375,390]) {
  const T=`${theme} ${w}:`;
  await vp(w,664); await ev(`GYF_THEME.set('${theme}'); location.hash='#/colleges'; true`); await sleep(500);
  await tap('#account > summary');
  let s=await st(), v=await onScreen('.acct-pop');
  ok(`${T} account menu opens fully on screen, under its button (${JSON.stringify(v)})`, s.acct && v.ok && await ev(`document.querySelector('.acct-pop').getBoundingClientRect().top >= document.querySelector('#account > summary').getBoundingClientRect().bottom`));
  await shot(`phone-acct-${theme}-${w}`);
  const other = theme === 'sunset' ? 'sea' : 'sunset';
  await tap('.nav-toggle'); s=await st();
  ok(`${T} opening Menu closes Account`, s.menu && !s.acct);
  await tap(`.nav-theme [data-theme-pick=${other}]`);
  s=await st(); v=await ev(`(()=>{const r=document.querySelector('.nav-theme .theme-switch').getBoundingClientRect(); return {l:Math.round(r.left), r:Math.round(r.right), W:document.documentElement.clientWidth};})()`);
  ok(`${T} the theme switch in the Menu panel changes the theme, is on screen, and leaves the panel open (${JSON.stringify(v)})`, s.menu && v.l>=8 && v.r<=v.W-8 && await ev('document.documentElement.dataset.theme')===other);
  await tap(`.nav-theme [data-theme-pick=${theme}]`); await tap('.nav-toggle');
  await tap('#account > summary'); await tapAt(w/2, 600); s=await st();
  ok(`${T} tapping the page closes Account`, !s.acct && !s.menu);
  await tap('#account > summary'); await tap('.nav-toggle'); s=await st();
  ok(`${T} opening Menu closes Account`, s.menu && !s.acct);
  await tap('#account > summary'); s=await st();
  ok(`${T} opening Account closes Menu`, s.acct && !s.menu);
  await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); true`); await sleep(100);
  ok(`${T} Escape closes Account`, !(await st()).acct);
}
await vp(390,664); await ev('location.hash="#/swipe"; true'); await sleep(500);
await tap('.nav-toggle'); await tap('.qs-open'); await sleep(200);
ok('opening search closes the Menu panel', !(await st()).menu);
await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); true`); await sleep(300);

// ---------- 3: nothing wider than the screen, even with Safari-wide controls ----------
await ev('location.hash="#/colleges"; true'); await sleep(500);
for (const q of ['Tulane','Texas, Austin']) {
  await ev(`(()=>{const i=document.querySelector('[data-act=college-search]'); i.value=${JSON.stringify(q)}; i.dispatchEvent(new Event('input',{bubbles:true})); return true;})()`); await sleep(400);
  await ev(`document.querySelector('[data-act=col-add]').click(); true`); await sleep(300);
}
ok('two colleges added, the last one open with its form', await ev(`document.querySelectorAll('.mycol').length===2 && !!document.querySelector('.mycol.open input[type=date]')`));
await ev(`(()=>{const s=document.createElement('style'); s.textContent='input:not([type=checkbox]):not([type=radio]):not([type=range]), select { width: 300px !important; }'; document.head.append(s); return true;})()`);
const wider = `(()=>{const W=document.documentElement.clientWidth; const o=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect(); if(!r.width||r.right<=W+0.5||!e.checkVisibility()) return false;
  for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){ if(/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return false; } return true;})
  .map(e=>e.tagName.toLowerCase()+'.'+[...e.classList].join('.')); return {sw:document.documentElement.scrollWidth, W, o:o.slice(0,6)};})()`;
for (const w of [375,390]) {
  await vp(w,664);
  for (const r of ['#/colleges','#/compare/aardvark,year-course,torah-tech','#/browse','#/my-list','#/contact','#/program/year-course','#/quiz']) {
    await ev(`location.hash=${JSON.stringify(r)}; true`); await sleep(600);
    const m=await ev(wider);
    ok(`${w}: ${r} is no wider than the screen (${JSON.stringify(m)})`, m.sw<=m.W && !m.o.length);
  }
  await ev('location.hash="#/colleges"; true'); await sleep(500);
  const f=await ev(`(()=>{const c=document.querySelector('.mycol.open').getBoundingClientRect(); const d=document.querySelector('.mycol.open input[type=date]').getBoundingClientRect(); return [Math.round(c.right), Math.round(d.right), document.documentElement.clientWidth];})()`);
  ok(`${w}: the open college card and its "Request deferral by" field end inside the screen (${f})`, f[0]<=f[2] && f[1]<=f[0]);
  await ev('scrollTo(0, 400); true'); await sleep(150);
  ok(`${w}: the top bar stays put when the page scrolls`, await ev(`Math.round(document.querySelector('.topbar').getBoundingClientRect().left)===0 && scrollX===0`));
  await ev(`scrollTo(0, document.querySelector('.mycol.open').offsetTop - 80); true`); await sleep(150);
  await shot(`phone-colleges-${w}`);
}

// ---------- 4: login page, logo and caption keep apart ----------
await cmd('Emulation.setTouchEmulationEnabled',{enabled:false});
const gap=`(()=>{const b=document.querySelector('.scene-brand').getBoundingClientRect(); const kids=[...document.querySelector('.scene-copy').children].map(k=>k.getBoundingClientRect()).filter(r=>r.height); return Math.round(Math.min(...kids.map(r=>r.top))-b.bottom);})()`;
for (const theme of ['sunset','daylight']) for (const [w,h] of [[320,480],[375,548],[390,664],[430,740],[700,500],[1280,560]]) {
  await vp(w,h); await nav(B+'/privacy'); await ev(`localStorage.clear(); localStorage.setItem('gyf:theme','${theme}'); true`); await nav(B+'/login'); await sleep(300);
  const a=await ev(gap);
  await ev(`document.querySelector('[data-mode=login]').click(); true`); await sleep(500);
  const b=await ev(gap);
  ok(`login ${theme} ${w}x${h}: at least 16px between the logo and the caption (start ${a}, log in ${b})`, a>=16 && b>=16);
  const t=await ev(`(()=>{const b=document.querySelector('.scene-brand').getBoundingClientRect(), t=document.querySelector('.theme-corner .theme-switch').getBoundingClientRect(); return Math.round(t.left-b.right);})()`);
  ok(`login ${theme} ${w}x${h}: the logo stays clear of the theme switch (${t}px)`, t>=8);
  if (w===390) await shot(`phone-login-${theme}`);
}

ok('no JS errors', errs.length===0); if (errs.length) console.log(errs);
console.log(out.join('\n')); process.exit(0);
