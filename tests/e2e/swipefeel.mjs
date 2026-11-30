// How the swipe deck feels, frame by frame (CPU slowed 4x, like a phone): the card behind is never rebuilt
// or snapped forward, a quick flick counts, fast presses each count, a short drag springs back, the card
// leaves at the speed it was let go (no stall, no lurch), touch drags work, and reduced motion is instant.
const [SP, ROOT] = process.argv.slice(2); const B = 'file://' + ROOT + '/public/index.html';
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[];
const cmd=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}));});
ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.id&&pend.has(d.id)){pend.get(d.id)(d);pend.delete(d.id);} if(d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>{ const r=await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}); if (r.result?.exceptionDetails) console.log('eval error:', e.slice(0,80), r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
const ok=(n,c)=>console.log((c?'PASS ':'FAIL ')+n);
await cmd('Page.enable'); await cmd('Runtime.enable');
await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
const QUIZ = JSON.stringify({saved:{},colleges:[],p:{},filters:{},quiz:{v:3,done:true,step:0,answers:{deal:{},prefs:{academics:{want:4,weight:2}},field:[],city:[]}}});
const open = async () => { await cmd('Page.navigate',{url:B}); await sleep(500); await ev(`localStorage.clear(); localStorage.setItem("gyf:v1", ${JSON.stringify(QUIZ)}); location.hash="#/swipe"; location.reload(); true`); await sleep(1200); };
await open();
await cmd('Emulation.setCPUThrottlingRate',{rate:4});
await ev(`(()=>{ document.addEventListener('pointerup', ()=>{ window.__rt=performance.now(); }, true);
  window.__rec=(ms)=>new Promise(res=>{ const out=[], t0=performance.now();
    const tick=()=>{ const now=performance.now();
      out.push({ t:now-t0, after: now >= (window.__rt||Infinity), top:(document.querySelector('.scard.top')||{dataset:{}}).dataset.id,
        cards:[...document.querySelectorAll('.swipe-stage .scard')].map(c=>{ const r=c.getBoundingClientRect(), tf=getComputedStyle(c).transform; c.__n = c.__n || Math.random();
          return { id:c.dataset.id, n:c.__n, y:r.top, w:r.width, tx: tf && tf!=='none' ? new DOMMatrix(tf).m41 : 0 }; }) });
      if (now-t0<ms) requestAnimationFrame(tick); else res(out); };
    requestAnimationFrame(tick); }); return true; })()`);
const topId = () => ev(`(document.querySelector('.scard.top')||{dataset:{}}).dataset.id`);
const secondId = () => ev(`(()=>{const c=[...document.querySelectorAll('.swipe-stage .scard:not(.leaving)')].reverse(); return c[1] && c[1].dataset.id})()`);
const center = () => ev(`(()=>{const b=document.querySelector('.scard.top').getBoundingClientRect(); return {x:b.left+b.width/2, y:b.top+b.height*0.7}})()`);
async function drag(dist, steps, stepMs, quickRelease) {
  const c = await center();
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:c.x,y:c.y});
  await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:c.x,y:c.y,button:'left',clickCount:1});
  for (let i=1;i<=steps;i++){ await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:c.x+dist*i/steps,y:c.y+2*i/steps,button:'left',buttons:1}); if (!(quickRelease && i===steps)) await sleep(stepMs); }
  await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:c.x+dist,y:c.y+2,button:'left',clickCount:1});
}
const press = async (act) => { const b = await ev(`(()=>{const r=document.querySelector('[data-act=${act}]').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:b.x,y:b.y,button:'left',clickCount:1}); await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:b.x,y:b.y,button:'left',clickCount:1}); };
// Follow the card that ends up on top: the biggest one-frame jump, and whether it was ever a different element.
function follow(frames, idEnd) {
  let prev = null, jump = 0, rebuilt = false;
  for (const f of frames) { const c = f.cards.find(x=>x.id===idEnd); if (!c) continue;
    // Per 16.7ms of real time, so a frame the test machine drops doesn't count as a jump.
    if (prev) { const dt = Math.max(16.7, f.t - prev.t); jump = Math.max(jump, (Math.abs(c.y-prev.y) + 0) * 16.7 / dt, Math.abs(c.w-prev.w) * 16.7 / dt); if (prev.n !== c.n) rebuilt = true; }
    if (prev && prev.n === c.n && (Math.abs(c.y-prev.y) > 18 || Math.abs(c.w-prev.w) > 18)) jump = Math.max(jump, 99); // a real snap
    prev = Object.assign({ t: f.t }, c); }
  return { jump, rebuilt };
}
const advances = (frames) => { let n = 0; for (let k=1;k<frames.length;k++) if (frames[k].top && frames[k].top !== frames[k-1].top) n++; return n; };

// 1. Save button: the card behind steps forward smoothly and is the same element, picture included.
await sleep(400);
let second = await secondId();
let rec = ev('window.__rec(900)'); await sleep(20); await press('swipe-like'); let f = await rec;
let r = follow(f, second);
ok(`Save: the next card moves to the front in small steps (biggest one-frame move ${r.jump.toFixed(1)}px)`, r.jump < 9 && f[f.length-1].top === second);
ok('Save: the next card is the same element, not rebuilt', !r.rebuilt);
ok('Save: its picture is already there when it reaches the front', await ev(`(()=>{const i=document.querySelector('.scard.top .scard-hero img'); return !i || i.complete})()`));
ok('Save: the deck keeps three cards and the leaving one is cleaned up', await ev(`document.querySelectorAll('.swipe-stage .scard').length`)===3 && !(await ev(`!!document.querySelector('.scard.leaving')`)));
ok('Save: the counter and the Saved badge update without a redraw', /^2 of 6 · \d+ matches · 1 saved$/.test(await ev(`document.querySelector('.swipe-count').textContent`)) && await ev('document.getElementById("saved-count").textContent')==='1');

// 2. A long drag: the card behind grows as you pull, and the card keeps its speed when let go.
// (Speed checks run at normal CPU speed: slowed down, the test's mouse events arrive in bursts.)
await cmd('Emulation.setCPUThrottlingRate',{rate:1});
await sleep(400);
second = await secondId();
const growBefore = await ev(`(()=>{const c=[...document.querySelectorAll('.swipe-stage .scard:not(.leaving)')].reverse()[1]; return c.getBoundingClientRect().width})()`);
const first = await topId();
await ev('window.__rt = Infinity; true');
rec = ev('window.__rec(1100)'); await sleep(20);
await drag(260, 16, 16); f = await rec;
const pre = f.filter(x=>!x.after).map(x=>({t:x.t, c:x.cards.find(c=>c.id===first)})).filter(x=>x.c);
const post = f.filter(x=>x.after).map(x=>({t:x.t, c:x.cards.find(c=>c.id===first)})).filter(x=>x.c);
const grew = Math.max(...pre.map(x=>{ const c = x.c && f.find(y=>y.t===x.t).cards.find(c=>c.id===second); return c ? c.w : 0; }));
let keep = null;
if (pre.length > 4 && post.length > 3) { const a = pre[pre.length-4], b = pre[pre.length-1], c = post.find(x=>x.t - b.t >= 33) || post[post.length-1];
  const vPre = Math.abs(b.c.tx - a.c.tx) / (b.t - a.t), vPost = Math.abs(c.c.tx - b.c.tx) / (c.t - b.t); keep = vPre > 0.05 ? vPost / vPre : null; }
ok(`drag: the card behind grows toward the front while you pull (${growBefore.toFixed(0)} to ${grew.toFixed(0)}px wide)`, grew > growBefore + 6);
ok(`drag: let go and, in the first frames, the card carries on at about the same speed (${keep && keep.toFixed(2)}x), no stall or lurch`, keep != null && keep > 0.4 && keep < 2.5);
r = follow(f, second);
ok(`drag: the next card reaches the front without a jump (${r.jump.toFixed(1)}px) and isn't rebuilt`, r.jump < 9 && !r.rebuilt && f[f.length-1].top === second);

// 3. A quick short flick counts; a slow short drag springs back.
await sleep(500);
let before = await topId();
await drag(80, 4, 10, true); await sleep(600);
ok('a quick 80px flick counts as a swipe', (await topId()) !== before);
await sleep(300);
before = await topId();
await drag(60, 10, 40); await sleep(700);
ok('a slow 60px drag springs back to the middle', (await topId()) === before && await ev(`(()=>{const tf=getComputedStyle(document.querySelector('.scard.top')).transform; return tf==='none' || Math.abs(new DOMMatrix(tf).m41) < 1})()`));

// 4. Two fast presses move two cards (the second no longer waits for the first to finish).
await sleep(300);
rec = ev('window.__rec(1000)'); await sleep(20);
await press('swipe-pass'); await sleep(90); await press('swipe-pass');
f = await rec;
ok(`two fast presses move two cards (${advances(f)})`, advances(f) === 2);
await sleep(300);
// (Rounds are 6 cards, so near a round's end fewer than three are left to stack.)
ok('after fast presses the deck still has three cards (or what is left of the round), one on top', await ev(`(()=>{ const m=document.querySelector('.swipe-count').textContent.match(/^(\\d+) of (\\d+)/); return document.querySelectorAll('.swipe-stage .scard').length===Math.min(3, m[2]-m[1]+1) && document.querySelectorAll('.scard.top').length===1; })()`));

// 5. Undo brings the last card back.
const beforeUndo = await topId();
await press('swipe-undo'); await sleep(500);
ok('Undo brings back the card you just passed', (await topId()) !== beforeUndo);

// 6. Touch: the front card takes the gesture (the page doesn't steal it), and a touch swipe works.
await cmd('Emulation.setCPUThrottlingRate',{rate:1});
ok('the front card keeps touch gestures for itself', await ev(`getComputedStyle(document.querySelector('.scard.top')).touchAction`)==='none');
await cmd('Emulation.setTouchEmulationEnabled',{enabled:true, maxTouchPoints:1});
before = await topId();
const c = await center();
await cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:c.x,y:c.y}]});
for (let i=1;i<=10;i++){ await cmd('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x-22*i,y:c.y+3*i}]}); await sleep(16); }
await cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await sleep(600);
ok('a touch swipe to the left passes the card', (await topId()) !== before);
await cmd('Emulation.setTouchEmulationEnabled',{enabled:false});

// 7. Reduced motion: the card goes at once.
await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
before = await topId();
await press('swipe-like'); await sleep(40);
ok('reduced motion: the card is gone at once, nothing flies', !(await ev(`!!document.querySelector('.scard.leaving')`)) && (await topId()) !== before);
await cmd('Emulation.setEmulatedMedia',{features:[]});

// 8. Swiping through to the end shows the end screen.
for (let k=0;k<400;k++) { if (await ev(`!!document.querySelector('[data-act=swipe-more]')`)) { await ev(`document.querySelector('[data-act=swipe-more]').click(); true`); await sleep(60); continue; } if (!(await ev(`!!document.querySelector('.scard.top')`))) { await sleep(400); if (await ev(`!!document.querySelector('.scard.top, [data-act=swipe-more]')`)) continue; break; } await ev(`document.querySelector('[data-act=swipe-pass]').click(); true`); await sleep(30); }
await sleep(500);
ok('the last swipe leads to the end screen', /seen all your matches/.test(await ev(`document.getElementById('app').textContent`)));

ok('no JS errors', errs.length===0); if (errs.length) console.log(errs.slice(0,3).join('\n'));
process.exit(0);
