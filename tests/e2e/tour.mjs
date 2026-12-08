// The site tour: a new guest or account goes through the quiz, the swipe deck, Home, then each page, and can skip any
// section, end the tour (with Undo) or take it again from the footer.
import { readFileSync, writeFileSync } from 'node:fs';
const SP = process.argv[2], B = 'http://localhost:3124', MOCK = readFileSync(new URL('../mock-supabase.js', import.meta.url), 'utf8');
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[];
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
ws.onmessage = async m => { const d=JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method==='Fetch.requestPaused') cmd('Fetch.fulfillRequest',{requestId:d.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(MOCK).toString('base64')});
  if (d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description);
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>(await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value;
const nav=async u=>{ await cmd('Page.navigate',{url:u}); await sleep(1100); };
const size=async(w,h)=>{ await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<500}); await sleep(200); };
const shot=async(n)=>{ await sleep(350); const r=await cmd('Page.captureScreenshot',{format:'png'}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64')); };
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});
await size(1280,860);
const hash=()=>ev('location.hash');
const has=(sel)=>ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const txt=(sel)=>ev(`document.querySelector(${JSON.stringify(sel)})?.textContent||""`);
const where=()=>txt('.tour-where');
const click=async(sel,ms=700)=>{ await ev(`document.querySelector(${JSON.stringify(sel)}).click(); true`); await sleep(ms); };
const act=(a,ms)=>click(`.tour [data-tour="${a}"]`,ms);
const ringOn=()=>ev(`!!document.querySelector('.tour-ring.on')`);
// The ring sits around the element (within its padding), and that element is on screen.
const ringAround=(sel)=>ev(`(() => { const r=document.querySelector('.tour-ring.on'), t=document.querySelector(${JSON.stringify(sel)}); if(!r||!t) return false;
  const a=r.getBoundingClientRect(), b=t.getBoundingClientRect(); return Math.abs(a.left-(b.left-6))<3 && Math.abs(a.top-(b.top-6))<3 && Math.abs(a.width-(b.width+12))<3 && b.top < innerHeight && b.bottom > 0; })()`);
const tourState=()=>ev(`(JSON.parse(localStorage.getItem('gyf:v1')||'{}')).tour`);

// --- Browser automation (every other test suite) never gets the tour on its own.
await nav(B+'/'); await ev('localStorage.clear(); true'); await nav(B+'/login');
await click('#guest',1300);
ok('without the test switch, the test server keeps the tour off (the other suites start as before)', await ev('window.GYF_TOUR_OFF')===true && !(await has('.tour')) && (await hash())!=='#/start');

// --- A new guest.
await ev('localStorage.clear(); localStorage.setItem("gyf:tour-test","1"); true'); await nav(B+'/login');
await click('#guest',1400);
ok('new guest: the tour opens on the quiz', (await hash())==='#/start' && await has('.tour') && /Start with the quiz/.test(await txt('.tour-title')));
ok('step 1 of 6 · Quiz', /^1 of 6 · Quiz/.test(await where()));
ok('the quiz step has no "Skip Quiz", but "Skip the tour" from the start', !(await has('.tour [data-tour="skip"]')) && (await txt('.tour [data-tour="end"]'))==='Skip the tour' && !(await has('.tour-actions')));
ok('the quiz has no dimming (the student is answering)', !(await ringOn()));
ok('the panel is a labelled dialog', (await ev(`document.querySelector('.tour').getAttribute('role')`))==='dialog' && (await ev(`document.querySelector('.tour').getAttribute('aria-label')`))==='Site tour');
ok('tour progress is saved with the guest list', JSON.stringify(await tourState())==='{"i":0}');
await shot('tour-quiz');
await act('end',500);
ok('"Skip the tour" closes it at once and offers Undo', !(await has('.tour')) && /Tour ended/.test(await txt('.undo-toast .ut-text')) && (await tourState())==='done' && (await hash())==='#/start');
await click('.undo-toast .ut-undo',800);
ok('… Undo brings it back on the quiz step', await has('.tour') && /^1 of 6 · Quiz/.test(await where()) && JSON.stringify(await tourState())==='{"i":0}');
await nav(B+'/#/browse'); await sleep(200);
ok('leaving the quiz: only "Back to the quiz", still no skip', /Back to the quiz/.test(await txt('.tour-actions')) && !(await has('.tour [data-tour="skip"]')));
await act('back-to',900);
ok('… which goes back to it', (await hash())==='#/start');
await ev(`(async()=>{ for (let i=0;i<12 && !document.querySelector('[data-act="quiz-finish"]');i++){ document.querySelector('[data-act="quiz-next"]').click(); await new Promise(r=>setTimeout(r,300)); } return true })()`); // through every screen of the quiz
await click('[data-act="quiz-finish"]',1200);
ok('finishing the quiz goes to the swipe deck, outlined', (await hash())==='#/swipe' && /^2 of 6 · Swipe/.test(await where()) && await ringOn());
ok('the outline covers the card and the save / pass buttons', await ev(`(() => { const r=document.querySelector('.tour-ring.on').getBoundingClientRect(), b=document.querySelector('.swipe-actions').getBoundingClientRect(); return r.bottom >= b.bottom && r.top <= document.querySelector('.swipe-stage').getBoundingClientRect().top; })()`));
ok('Swipe has Next: Home and End tour', /Next: Home/.test(await txt('.tour [data-tour="next"]')) && await has('.tour [data-tour="end"]'));
await shot('tour-swipe');
// After 6 swipes the round ends and the tour points on to the next stop.
for (let k=0;k<6;k++){ await ev(`document.querySelector('[data-act=swipe-pass]')?.click(); true`); await sleep(380); }
await sleep(300);
ok('after 6 swipes: the tour says that was the top 6 and focuses Next: Home', /top 6/.test(await txt('.tour-title')) && /Next: Home/.test(await txt('.tour [data-tour="next"]')) && await ev(`document.activeElement && document.activeElement.dataset.tour === 'next'`) && await has('[data-act=swipe-more]'));
await shot('tour-swipe-done');
await act('next',1000);
ok('then Home', (await hash())==='#/' && await has('video.promo-video'));
ok('Home: asks you to watch the video, which is outlined', /^3 of 6 · Home/.test(await where()) && /Watch the video/.test(await txt('.tour-title')) && await ringAround('.home-video'));
ok('Home has Play, Next and End tour', /Play the video/.test(await txt('.tour-actions')) && /Next: Youth groups/.test(await txt('.tour [data-tour="next"]')) && await has('.tour [data-tour="end"]'));
await shot('tour-home');
await ev(`window.__played=0; const v=document.querySelector('video.promo-video'), pl=v.play.bind(v); v.play=()=>{ window.__played++; return pl(); }; true`);
await act('play',600);
ok('"Play the video" starts the video', (await ev('window.__played'))===1);
await act('next',1300);
ok('Youth groups: on Community, guest wording', (await hash())==='#/community' && /^4 of 6 · Youth groups/.test(await where()) && /join your youth group/.test(await txt('.tour-text')));
ok('Youth groups: nothing is highlighted or dimmed', !(await ringOn()));
ok('focus moved to the Next button', await ev(`document.activeElement && document.activeElement.dataset.tour === 'next'`));
await nav(B+'/#/compare'); await sleep(300);
ok('wandering off: no outline; "Skip Youth groups" or "Back to the tour"', !(await ringOn()) && /Back to the tour/.test(await txt('.tour-actions')) && /Skip Youth groups/.test(await txt('.tour-actions')));
await act('back-to',1200);
ok('"Back to the tour" returns to that step', (await hash())==='#/community');
await act('next',1000);
ok('Colleges, outlined', (await hash())==='#/colleges' && /^5 of 6 · Colleges/.test(await where()) && await ringAround('.colsearch'));
await act('next',1000);
ok('the end is Browse all, with "Start exploring"', (await hash())==='#/browse' && /^6 of 6 · Browse all/.test(await where()) && await ringAround('.toolbar') && /Start exploring/.test(await txt('.tour-actions')));
await shot('tour-end');
await act('finish',600);
ok('"Start exploring" closes the tour and stays on Browse all', (await hash())==='#/browse' && !(await has('.tour')) && !(await has('.tour-ring')) && (await tourState())==='done' && !(await ev(`document.documentElement.classList.contains('touring')`)));
await nav(B+'/#/colleges');
ok('after a reload it stays closed', !(await has('.tour')));

// --- Take it again; end it; undo.
ok('the footer has "Take the tour"', /Take the tour/.test(await txt('#tour-again')));
await click('#tour-again',1000);
ok('taking it again starts at the quiz step, which knows the quiz is done', (await hash())==='#/start' && /taken the quiz already/.test(await txt('.tour-text')) && /Next: Swipe/.test(await txt('.tour [data-tour="next"]')));
await act('next',1000); await act('next',1000);
ok('… and goes on through Swipe to Home', (await hash())==='#/' && /Home/.test(await where()));
await act('end',500);
ok('End tour closes it and offers Undo', !(await has('.tour')) && /Tour ended/.test(await txt('.undo-toast .ut-text')) && (await tourState())==='done');
await click('.undo-toast .ut-undo',800);
ok('Undo brings it back on the same step', await has('.tour') && /^3 of 6 · Home/.test(await where()));

// --- Phones.
await size(390,780);
await sleep(300);
ok('phone: the panel spans the screen with 16px gutters', await ev(`(() => { const r=document.querySelector('.tour').getBoundingClientRect(); return Math.round(r.left)===16 && Math.round(innerWidth-r.right)===16 && r.bottom <= innerHeight; })()`));
ok('phone: no sideways scroll', await ev('document.documentElement.scrollWidth <= innerWidth'));
await shot('tour-phone');
await click('.nav-toggle',500);
ok('phone: the open menu hides the tour', await ev(`getComputedStyle(document.querySelector('.tour')).display === 'none'`));
await click('.nav-toggle',400);
await act('next',1300);
ok('phone: Youth groups step fits', /Youth groups/.test(await where()) && await ev('document.documentElement.scrollWidth <= innerWidth'));
await shot('tour-phone-groups');
await size(1280,860);
await ev(`document.documentElement.dataset.theme='daylight'; true`); await sleep(200);
await shot('tour-daylight');
await ev(`document.documentElement.dataset.theme='sunset'; true`);

// --- A new account (signed in, nothing saved) gets it; the tour is saved to the account.
await ev(`localStorage.clear(); localStorage.setItem('gyf:tour-test','1');
  localStorage.setItem('mock:users', JSON.stringify({ 'new@x.com': { id: 'uid-n', email: 'new@x.com', password: 'pw', confirmed: true, user_metadata: { name: 'New' } } }));
  localStorage.setItem('mock:session', JSON.stringify({ access_token: 'tok-uid-n', user: { id: 'uid-n', email: 'new@x.com', user_metadata: { name: 'New' } } })); true`);
await nav('about:blank'); await nav(B+'/'); await sleep(900);
ok('new account: the tour opens on the quiz', (await hash())==='#/start' && /^1 of 6 · Quiz/.test(await where()));
ok('… and it is saved in the account copy', await ev(`(() => { const r = JSON.parse(localStorage.getItem('mock:rows')||'{}')['uid-n']; return !!(r && r.state && r.state.tour && r.state.tour.i === 0); })()`));
ok('new account: no way to skip the quiz', !(await has('.tour [data-tour="skip"]')));
await ev(`(async()=>{ for (let i=0;i<12 && !document.querySelector('[data-act="quiz-finish"]');i++){ document.querySelector('[data-act="quiz-next"]').click(); await new Promise(r=>setTimeout(r,300)); } return true })()`); // through every screen of the quiz
await click('[data-act="quiz-finish"]',1200);
ok('… finishing it goes on to the swipe deck', (await hash())==='#/swipe' && /Swipe/.test(await where()));
await act('next',1000); await act('next',1300);
await sleep(700);
ok('signed in: the youth group step highlights the "Are you in a youth group?" card', (await hash())==='#/community' && /Tap your youth group/.test(await txt('.tour-text')) && await ringOn() && await has('.group-nudge .gn-tile'));
ok('… and scrolls it into view', await ev(`(() => { const r = document.querySelector('.group-nudge').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; })()`));
await shot('tour-groups-card');
ok('the account menu has no "Take the tour" for students', await ev(`document.getElementById('acct-tour').hidden`));
await act('end',400);

// --- An account that has used the site already doesn't get it.
await ev(`(() => { const r = JSON.parse(localStorage.getItem('mock:rows')||'{}'); r['uid-n'] = { state: { saved: { aardvark: 1 }, colleges: [], p: {}, filters: {} }, updated_at: '2026-01-01T00:00:00.000Z' };
  localStorage.setItem('mock:rows', JSON.stringify(r)); localStorage.removeItem('gyf:v1:uid-n'); return true; })()`);
await nav('about:blank'); await nav(B+'/');
ok('an account with saved programs gets no tour', !(await has('.tour')) && (await hash())!=='#/start');

// --- Admins: "Take the tour" in the account menu, as often as they like.
await ev(`(() => { localStorage.setItem('mock:admin','1'); const r = JSON.parse(localStorage.getItem('mock:rows')||'{}');
  r['uid-n'] = { state: { saved: { aardvark: 1 }, colleges: [], p: {}, filters: {}, tour: 'done', quiz: { v: 3, step: 0, done: true, answers: { deal: {}, prefs: {}, field: [], city: [] } } }, updated_at: '2026-01-02T00:00:00.000Z' };
  localStorage.setItem('mock:rows', JSON.stringify(r)); localStorage.removeItem('gyf:v1:uid-n'); return true; })()`);
await nav('about:blank'); await nav(B+'/#/colleges'); await sleep(400);
ok('admin: the account menu has "Take the tour"', !(await ev(`document.getElementById('acct-tour').hidden`)) && /Take the tour/.test(await txt('#acct-tour')));
for (const n of [1, 2, 3]) {
  await ev(`document.getElementById('account').open = true; true`); await sleep(150);
  await click('#acct-tour',1000);
  const first = (await hash())==='#/start' && /^1 of 6 · Quiz/.test(await where()) && !(await ev(`document.getElementById('account').open`));
  await act('next',1000);
  ok('admin: take the tour again, time ' + n + ' (opens at step 1, closes the menu, goes on)', first && /^2 of 6 · Swipe/.test(await where()));
  await act('end',400);
}

ok('no page errors', errs.length===0);
if (errs.length) console.log(errs.join('\n'));
console.log(out.join('\n'));
process.exit(0);
