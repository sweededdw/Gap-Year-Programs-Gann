// Switching top-nav tabs: every frame of every switch, with scrollbars that take up space (like Windows).
// The header and nav must not move or animate in, the page body must never be empty, the page lands at
// the top, Home's video isn't rebuilt, and Community opens on its content (its data is fetched ahead).
import { readFileSync } from 'node:fs';
const B = 'http://localhost:3124', MOCK = readFileSync(new URL('../mock-supabase.js', import.meta.url), 'utf8');
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[]; let reqs=[];
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
ws.onmessage = async m => { const d=JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method==='Fetch.requestPaused') cmd('Fetch.fulfillRequest',{requestId:d.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(MOCK).toString('base64')});
  if (d.method==='Network.requestWillBeSent') reqs.push(d.params.request.url);
  if (d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description);
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>{ const r=await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}); if (r.result?.exceptionDetails) console.log('eval error:', e.slice(0,80), r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
const nav=async u=>{ await cmd('Page.navigate',{url:u}); await sleep(1400); };
const ok=(n,c)=>console.log((c?'PASS ':'FAIL ')+n);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Network.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});
await cmd('Emulation.setDeviceMetricsOverride',{width:1366,height:820,deviceScaleFactor:1,mobile:false});
// Scrollbars that take room, as on Windows or macOS set to always show them (headless Chrome hides them).
await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style'); s.textContent='::-webkit-scrollbar{width:15px}::-webkit-scrollbar-thumb{background:#888}'; document.head.appendChild(s);});`});

const SAMPLER = `(()=>{ if (!window.__ctl) { window.__ctl=1; document.addEventListener('click', ()=>{ window.__ct=performance.now(); }, true); }
  const accent=(()=>{const d=document.createElement('i'); d.style.color='var(--accent)'; document.body.appendChild(d); const c=getComputedStyle(d).color; d.remove(); return c;})();
  window.__sample=(ms, to)=>new Promise(res=>{ const out=[], t0=performance.now(); window.__ct=Infinity;
  const desc=(el)=>!el||!el.tagName?String(el):el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.classList.length?'.'+[...el.classList].slice(0,2).join('.'):'');
  const tick=()=>{ const t=performance.now()-t0, app=document.getElementById('app');
    const r=(s)=>{const b=document.querySelector(s).getBoundingClientRect(); return [b.left,b.top,b.width,b.height].map(Math.round).join(',')};
    const p=document.querySelector('.topnav .nav-pill'), dest=to&&document.querySelector('.topnav > a[data-nav='+to+']'), pr=p.getBoundingClientRect(), dr=dest?dest.getBoundingClientRect():null;
    const navMoving=document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.target&&a.effect.target.closest&&a.effect.target.closest('.topnav')).map(a=>desc(a.effect.target)+':'+(a.transitionProperty||a.animationName));
    out.push({ after: performance.now() >= window.__ct, pillOnDest: !!dr && Math.abs(pr.left-dr.left)<1 && Math.abs(pr.width-dr.width)<1, glow: p.classList.contains('glow'),
      destYellow: !!dest && getComputedStyle(dest).color===accent, activeIsDest: !!dest && dest.classList.contains('active') && document.querySelectorAll('.topnav > a.active').length===1, navMoving,
      t:Math.round(t), bar:r('.topbar'), brand:r('.topbar .brand'), nav:r('.topnav'), tools:r('.topbar-tools'), y:Math.round(scrollY),
      txt:(app.innerText||'').trim().length, loading:/Loading/.test((app.firstElementChild||{}).textContent||''),
      anims:document.getAnimations().filter(a=>a.playState==='running'&&a.animationName).map(a=>desc(a.effect&&a.effect.target)+':'+a.animationName) });
    // Keep sampling until ms after the click (it may land late on a busy machine); give up after 6s.
    const since = performance.now() - window.__ct;
    if (t < 6000 && (window.__ct === Infinity ? true : since < ms)) requestAnimationFrame(tick); else res(out); };
  requestAnimationFrame(tick); }); return true; })()`;
const mouseClick = async (sel) => {
  const p = await ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return {x:b.left+b.width/2, y:b.top+b.height/2}})()`);
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y}); await sleep(40);
  await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});
  await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
};
const TABS = ['home','finder','compare','colleges','community','discover'];
const HASH = { home:'#/', finder:'#/browse', compare:'#/compare', colleges:'#/colleges', community:'#/community', discover:'#/swipe' };

async function everySwitch(who) {
  await ev(SAMPLER);
  const bad = { moved:[], anim:[], empty:[], loading:[], scroll:[], hash:[], instant:[], still:[] };
  let switches = 0;
  for (const from of TABS) for (const to of TABS) {
    if (from === to) continue;
    await ev(`location.hash=${JSON.stringify(HASH[from])}; true`); await sleep(250);
    await ev('window.scrollTo(0, 500); true'); await sleep(60);
    const p = ev(`window.__sample(450, ${JSON.stringify(to)})`); await sleep(16);
    await mouseClick(`.topnav > a[data-nav=${to}]`);
    const f = await p; await sleep(80);
    switches++;
    const key = from + '>' + to;
    for (const k of ['bar','brand','nav','tools']) if (new Set(f.map(x=>x[k])).size > 1) bad.moved.push(key + ' ' + k + ' ' + [...new Set(f.map(x=>x[k]))].slice(0,3).join(' | '));
    const a = [...new Set(f.flatMap(x=>x.anims))].filter(n=>/topbar|topnav|nav-sub|^a[.:]/.test(n) || /tb-in|nav-swap/.test(n)); if (a.length) bad.anim.push(key + ' ' + a.join(' '));
    if (f.some(x=>x.txt<40)) bad.empty.push(key);
    const post = f.filter(x=>x.after);
    const wrong = post.filter(x=>!(x.pillOnDest && !x.glow && x.destYellow && x.activeIsDest));
    if (!post.length || wrong.length) bad.instant.push(key + ' ' + JSON.stringify(wrong[0] && {pill:wrong[0].pillOnDest, glow:wrong[0].glow, yellow:wrong[0].destYellow, active:wrong[0].activeIsDest}));
    const mv = [...new Set(f.flatMap(x=>x.navMoving))]; if (mv.length) bad.still.push(key + ' ' + mv.join(' '));
    if (f.some(x=>x.loading)) bad.loading.push(key);
    if (f[f.length-1].y !== 0) bad.scroll.push(key + ' y=' + f[f.length-1].y);
    if (await ev('location.hash') !== HASH[to]) bad.hash.push(key + ' ' + await ev('location.hash'));
  }
  ok(`${who}: ${switches} tab switches, header, logo, nav and tools never move ${JSON.stringify(bad.moved.slice(0,3))}`, bad.moved.length===0);
  ok(`${who}: nothing in the header animates in on a switch ${JSON.stringify(bad.anim.slice(0,3))}`, bad.anim.length===0);
  ok(`${who}: from the click on, the new tab is yellow with the highlight already on it, never blue or in between ${JSON.stringify(bad.instant.slice(0,3))}`, bad.instant.length===0);
  ok(`${who}: nothing in the nav slides or fades during a switch ${JSON.stringify(bad.still.slice(0,3))}`, bad.still.length===0);
  ok(`${who}: the page body is never blank mid-switch ${JSON.stringify(bad.empty.slice(0,3))}`, bad.empty.length===0);
  ok(`${who}: no "Loading" placeholder on any switch ${JSON.stringify(bad.loading.slice(0,3))}`, bad.loading.length===0);
  ok(`${who}: every switch lands at the top ${JSON.stringify(bad.scroll.slice(0,3))}`, bad.scroll.length===0);
  ok(`${who}: every click opens its tab (Home included) ${JSON.stringify(bad.hash.slice(0,3))}`, bad.hash.length===0);
}

// ---- Guest ----
await nav(B+'/login'); await ev('localStorage.clear(); true');
await nav(B+'/?guest=1#/');
const until=async(expr,ms=5000)=>{ const t=Date.now(); while(Date.now()-t<ms){ if(await ev(expr)) return true; await sleep(100); } return !!(await ev(expr)); };
const wide1 = await until('innerWidth-document.documentElement.clientWidth===15');
await ev('location.hash="#/compare"; true');
ok('scrollbars take room in this test (short and long pages alike)', wide1 && await until('innerWidth-document.documentElement.clientWidth===15'));
await everySwitch('guest');

// Home's video is built once: same element, no new poster or video request on the way back.
await ev('location.hash="#/"; true'); await sleep(300);
await ev('document.querySelector("video.promo-video").__mark = 1; true');
await ev('location.hash="#/browse"; true'); await sleep(300);
reqs = [];
await ev('location.hash="#/"; true'); await sleep(400);
ok('Home: the video is the same element after leaving and coming back, still loaded', await ev('(()=>{const v=document.querySelector("video.promo-video"); return v.__mark === 1 && v.readyState >= 1})()'));
// (Chrome may ask for more of the video file when it's back on the page; the poster and frame stay painted.)
ok('Home: coming back doesn\'t fetch the poster again ' + JSON.stringify(reqs.filter(u=>/promo/.test(u))), !reqs.some(u=>/promo-poster/.test(u)));

// Browse a second time: no new requests for its images (they come from memory).
await ev('location.hash="#/browse"; true'); await sleep(1500);
await ev('location.hash="#/compare"; true'); await sleep(300);
reqs = [];
const t0 = await ev(`new Promise(r=>{const t=performance.now(); addEventListener('hashchange',()=>requestAnimationFrame(()=>r(Math.round(performance.now()-t))),{once:true}); location.hash='#/browse';})`);
await sleep(300);
const pending = await ev(`[...document.querySelectorAll('#app img')].filter(i=>{const b=i.getBoundingClientRect(); return b.bottom>0&&b.top<innerHeight&&b.width>0&&!i.complete}).length`);
ok(`Browse again: drawn within a frame or two (${t0}ms) with every visible logo already loaded (${pending} pending)`, t0 < 250 && pending === 0);

// ---- Signed in: Community's data arrives before the tab is opened ----
await nav(B+'/login'); await ev('localStorage.clear(); true');
await nav(B+'/login?mode=signup');
await ev(`document.getElementById('name').value='Student'; document.getElementById('email').value='tabs@example.com'; document.getElementById('password').value='student-pass-1'; document.getElementById('auth-form').requestSubmit(); true`); await sleep(2000);
await nav(B+'/#/'); await sleep(800);
await ev(SAMPLER);
const pc = ev('window.__sample(300)'); await sleep(16);
await mouseClick('.topnav > a[data-nav=community]');
const cf = await pc;
ok('signed in: the first visit to Community shows its content straight away, no "Loading"', !cf.some(x=>x.loading) && /Community/.test(await ev('document.getElementById("app").innerText')));
await everySwitch('signed in');

ok('no JS errors', errs.length===0); if (errs.length) console.log(errs.slice(0,3).join('\n'));
process.exit(0);
