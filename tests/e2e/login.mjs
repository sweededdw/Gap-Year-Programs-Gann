// The login page: scenery that changes on its own, a first-visit choice screen, the forms, and the
// Google / Apple buttons that appear only when Supabase has them switched on.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const SP = process.argv[2], B = 'http://localhost:3124', MOCK = readFileSync(new URL('../mock-supabase.js', import.meta.url), 'utf8');
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[]; let googleUrl='';
const WX = JSON.stringify({current:{temperature_2m:21.4,weather_code:0,cloud_cover:5}});
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
ws.onmessage = async m => { const d=JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method==='Fetch.requestPaused' && /^https:\/\/accounts\.google\.com/.test(d.params.request.url)) { // stand in for Google's page
    if (/\/o\/oauth2\//.test(d.params.request.url)) googleUrl = d.params.request.url; // (not the favicon)
    cmd('Fetch.fulfillRequest',{requestId:d.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html'}],body:Buffer.from('<title>Google</title>').toString('base64')}); return;
  }
  if (d.method==='Fetch.requestPaused') {
    const wx = /open-meteo/.test(d.params.request.url);
    cmd('Fetch.fulfillRequest',{requestId:d.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:wx?'application/json':'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(wx?WX:MOCK).toString('base64')});
  }
  if (d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description);
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>(await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value;
const nav=async u=>{ await cmd('Page.navigate',{url:u}); await sleep(1200); };
// Waits until a condition holds (up to ms), so a slow machine gets more time instead of a failed check.
const until=async(expr,ms=5000)=>{ const t=Date.now(); while(Date.now()-t<ms){ if(await ev(expr)) return true; await sleep(100); } return !!(await ev(expr)); };
const vp=(w,h)=>cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<500});
const shot=async n=>{ const r=await cmd('Page.captureScreenshot',{format:'png'}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64')); };
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
const shown=(sel)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); return !!e && !!e.offsetParent})()`);
const txt=(sel)=>ev(`document.querySelector(${JSON.stringify(sel)})?.textContent||""`);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'},{urlPattern:'*api.open-meteo.com*'},{urlPattern:'https://accounts.google.com/*'}]});
const click=async(sel)=>{ const r=await ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2]})()`); for (const type of ['mousePressed','mouseReleased']) await cmd('Input.dispatchMouseEvent',{type,x:r[0],y:r[1],button:'left',clickCount:1}); };
await vp(1366,820);

// ---- First visit: the choice screen ----
await nav(B+'/login'); await ev('localStorage.clear(); true'); await nav(B+'/login');
ok('first visit opens on the choice screen', /Find your gap year/.test(await txt('#title')) && await shown('.auth-choices') && !(await shown('#auth-form')));
ok('choices: email, guest, and Log in', await shown('.auth-choices [data-mode=signup]') && await shown('#guest') && await shown('.auth-choices [data-mode=login]'));
ok('no Google / Apple buttons when Supabase has only email on', await ev('document.getElementById("providers").hidden && !document.querySelector(".auth-provider")'));
ok('wide screens: photo panel on the left, sheet on the right', await ev('(()=>{const s=document.querySelector(".scene").getBoundingClientRect(), f=document.querySelector(".sheet-inner").getBoundingClientRect(); return s.width>500 && s.right<=f.left && s.height>700})()'));
ok('pieces of the screen come in one after another', await ev('(()=>{const r=[...document.querySelectorAll(".rise")]; return r.length>=4 && r.map(e=>+e.style.getPropertyValue("--i")).join()===r.map((_, i)=>i).join()})()'));
await shot('login-start');

// ---- Scenery ----
ok('fourteen scenes with a dot each; the first photo loads at once', await ev('document.querySelectorAll(".scene-slide").length===14 && document.querySelectorAll(".scene-dot").length===14 && document.querySelector(".scene-slide img").complete'));
ok('only the first and next photos load up front', await ev('document.querySelectorAll(".scene-slide img[data-src]").length===12'));
ok('every scene has a place, a photo credit and a sound mix', await ev('[...document.querySelectorAll(".scene-slide")].every(s=>s.dataset.place && s.dataset.by && /^https:\\/\\/unsplash\\.com\\/photos\\//.test(s.dataset.href) && /^(waves|lapping|wind|breeze|birds|gulls|chatter|feet|water|bees|clinks|market|kotel)(:[0-9.]+)?( (waves|lapping|wind|breeze|birds|gulls|chatter|feet|water|bees|clinks|market|kotel)(:[0-9.]+)?)*$/.test(s.dataset.sound) && s.querySelector("img").alt)'));
ok('the Western Wall replaces the old Jerusalem photo, and Tel Aviv has its beach and market', await ev('(()=>{const p=[...document.querySelectorAll(".scene-slide")].map(s=>s.dataset.place); return p.includes("Western Wall, Jerusalem") && !p.includes("Jerusalem") && p.includes("Tel Aviv beach") && p.includes("Tel Aviv market")})()'));
await ev('document.querySelectorAll(".scene-dot")[3].click(); true'); await sleep(300);
ok('a dot jumps to its scene with its place and photo credit', await txt('#scene-place')==='Mitzpe Ramon' && /goni nachmani \/ Unsplash/.test(await txt('#scene-credit')) && await ev('document.querySelectorAll(".scene-slide")[3].classList.contains("on") && /j-g3z4-7V3w/.test(document.getElementById("scene-credit").href)'));
ok('the photo drifts slowly and the dot fills', await ev('(()=>{const i=getComputedStyle(document.querySelector(".scene-slide.on img")), d=getComputedStyle(document.querySelector(".scene-dot.on span"), "::after"); return i.animationName==="scene-drift" && parseFloat(i.animationDuration)>=6 && d.animationName==="scene-fill"})()'));
ok('no arrow buttons on the photo', !(await ev('!!document.querySelector(".scene-arrow, [aria-label=\\"Next photo\\"], [aria-label=\\"Previous photo\\"]")')));
await click('.scene-tap-next'); await sleep(250);
ok('a tap on the right of the photo goes forward', await txt('#scene-place')==='Bahá’í Gardens, Haifa');
await click('.scene-tap-prev'); await click('.scene-tap-prev'); await sleep(250);
ok('a tap on the left of the photo goes back', await txt('#scene-place')==='Tel Aviv beach');
ok('the photo before the current one is loaded for going back', await ev('!document.querySelectorAll(".scene-slide img")[1].hasAttribute("data-src")'));
await ev('document.querySelector(".scene-dot.on").focus(); true');
await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39}); await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39}); await sleep(250);
ok('the right arrow key goes forward', await txt('#scene-place')==='Mitzpe Ramon');
await ev('GYF_SCENE.go(0); true'); await click('.scene-tap-prev'); await sleep(250);
ok('going back from the first scene wraps to the last', await txt('#scene-place')==='Tel Aviv' && await ev('document.querySelectorAll(".scene-dot")[13].getAttribute("aria-current")==="true"'));
await ev('GYF_SCENE.go(3); true'); await sleep(7200);
ok('scenes change on their own', await txt('#scene-place')!=='Mitzpe Ramon');
ok('the photo over the brand stays the light mark in Daylight', await ev('document.documentElement.setAttribute("data-theme","daylight"); /logo-mark\\.svg$/.test(document.querySelector(".scene-mark").getAttribute("src"))'));
await ev('document.documentElement.setAttribute("data-theme","sunset"); true');

// ---- Live Jerusalem sky ----
const jlm = await ev('new Intl.DateTimeFormat(undefined,{timeZone:"Asia/Jerusalem",hour:"numeric",minute:"2-digit"}).format(Date.now())');
ok('the chip shows the time in Jerusalem', await txt('#sky-time')===jlm && /Jerusalem/.test(await txt('#sky-chip')));
ok('and the weather there', await until('/^\\d+°[FC] Clear$/.test(document.getElementById("sky-wx").textContent) && !document.getElementById("sky-wx").hidden'));
ok('the sun is worked out from the clock (high at noon, below the horizon at midnight, Jerusalem time)', await ev('(()=>{const e=GYF_SKY.sunElevation; return e(Date.parse("2026-06-21T09:40:00Z"))>75 && e(Date.parse("2026-06-21T21:40:00Z"))<-30 && Math.abs(e(Date.parse("2026-12-21T14:40:00Z")))<3})()'));
ok('the photos are shown as they are: no sky tint, no stars', !(await ev('!!document.querySelector(".sky, .sky-gold, .sky-stars")')));
await nav(B+'/login?sky=night');
ok('at night the chip shows a moon, and the photo still isn\'t tinted', await until('!!document.querySelector("#sky-ic path[d^=\\"M9.37 5.\\"]")') && !(await ev('!!document.querySelector(".sky")')));
await nav(B+'/login?sky=day&wx=61');
ok('rain in Jerusalem: the chip says Rain', await until('/Rain/.test(document.getElementById("sky-wx").textContent)'));
await shot('login-sky-rain');
await nav(B+'/login'); await sleep(300);

// ---- Ambient sound ----
ok('sound starts off', await ev('document.getElementById("sound-btn").getAttribute("aria-pressed")==="false" && GYF_AMBIENT.state().ctx===null'));
await ev('GYF_SCENE.go(0); true'); await click('#sound-btn'); await sleep(1200);
ok('the sound button plays the scene’s sound (Dead Sea: lapping water and a breeze)', await ev('(()=>{const s=GYF_AMBIENT.state(); return s.on && s.playing==="lapping breeze:0.8" && s.ctx==="running"})()') && await txt('#sound-name')==='Lapping water and breeze' && await ev('document.getElementById("sound-btn").getAttribute("aria-pressed")==="true"'));
await click('.scene-tap-next'); await sleep(300);
ok('the sound follows the photo (Western Wall: a real recording of prayer, with chatter)', await ev('GYF_AMBIENT.state().playing==="kotel chatter:0.35"') && await txt('#sound-name')==='Prayer and chatter');
let kot = false; for (let i = 0; i < 30 && !kot; i++) { await sleep(200); kot = await ev('GYF_AMBIENT.state().recordingsPlaying===1'); }
ok('the Western Wall recording loads and plays', kot);
ok('its recordist is credited, with the license (CC BY)', await ev('(()=>{const a=document.getElementById("sound-credit"); return !a.hidden && a.textContent==="Sound: Oh_my_dear_deer / Freesound, CC BY 4.0" && a.href==="https://freesound.org/s/524354/" && a.target==="_blank"})()'));
await click('.scene-tap-next'); await sleep(2000);
ok('and crossfades, letting the old sound go (Tel Aviv beach: waves, chatter and gulls)', await ev('(()=>{const s=GYF_AMBIENT.state(); return s.playing==="waves chatter:0.6 gulls:0.7" && s.live.length===1})()') && await txt('#sound-name')==='Waves and chatter');
ok('photos without a recording show no sound credit', await ev('document.getElementById("sound-credit").hidden'));
await ev('GYF_SCENE.go(7); true'); await sleep(300);
ok('the market plays a real recording of the Carmel Market', await ev('GYF_AMBIENT.state().playing==="market"') && await txt('#sound-name')==='Market crowd');
let rec = false; for (let i = 0; i < 30 && !rec; i++) { await sleep(200); rec = await ev('GYF_AMBIENT.state().recordingsPlaying===1'); }
ok('the market credits its recordist too', await txt('#sound-credit')==='Sound: TOC1 / Freesound');
ok('the recording loads and starts looping', rec && await ev('performance.getEntriesByType("resource").some(e=>/media\\/sounds\\/carmel-market\\.mp3$/.test(e.name))'));
await ev('GYF_SCENE.go(8); true'); await sleep(2200);
ok('moving on fades the recording out and stops it', await ev('(()=>{const s=GYF_AMBIENT.state(); return s.recordingsPlaying===0 && s.playing!=="market"})()'));
await ev('GYF_SCENE.go(7); true'); await sleep(300);
await click('#sound-btn'); await sleep(800);
ok('pressing it again turns the sound off', await ev('(()=>{const s=GYF_AMBIENT.state(); return !s.on && s.ctx==="suspended"})()') && await txt('#sound-name')==='Sound');

// ---- Forms ----
await ev('document.querySelector(".auth-choices [data-mode=signup]").click(); true'); await sleep(350);
ok('Continue with email opens sign-up with a Back button', /Create your account/.test(await txt('#title')) && await shown('#name') && await shown('.auth-back'));
ok('show password', await ev('(()=>{const p=document.getElementById("password"), e=document.getElementById("pw-eye"); e.click(); const a=p.type==="text" && e.getAttribute("aria-pressed")==="true"; e.click(); return a && p.type==="password"})()'));
await ev('document.querySelector(".auth-back").click(); true'); await sleep(300);
ok('Back returns to the choice screen', /Find your gap year/.test(await txt('#title')) && await shown('.auth-choices'));
await nav(B+'/login?mode=signup');
ok('?mode=signup opens the sign-up form directly', /Create your account/.test(await txt('#title')));

// ---- Returning user ----
await ev('localStorage.setItem("gyf:has-account","1"); true'); await nav(B+'/login');
ok('someone who has logged in here before lands on Log in', /^Log in$/.test(await txt('#title')) && await shown('#email') && !(await shown('#name')));
await nav(B+'/login?deleted=1');
ok('after deleting the account, back to the first-visit screen', /Find your gap year/.test(await txt('#title')) && await ev('localStorage.getItem("gyf:has-account")===null'));

// ---- Google when Supabase has it on ----
const stub = await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{const f=window.fetch; window.fetch=function(u,o){ if(String(u).indexOf("/auth/v1/settings")>=0) return Promise.resolve(new Response(JSON.stringify({external:{email:true,google:true,apple:false}}),{status:200,headers:{"Content-Type":"application/json"}})); return f.apply(this,arguments); };})();`});
await ev('localStorage.clear(); true'); await nav(B+'/login'); await sleep(300);
ok('Google switched on: a Continue with Google button, and no Apple', await shown('.auth-provider.p-google') && /Continue with Google/.test(await txt('.auth-provider.p-google')) && !(await ev('!!document.querySelector(".auth-provider.p-apple")')));
await ev('document.querySelector(".auth-choices [data-mode=login]").click(); true'); await sleep(400);
ok('Google is also on the Log in screen, above the form, with "or" between', await shown('.auth-provider.p-google') && await shown('#providers-or') && await ev('document.getElementById("providers").getBoundingClientRect().bottom <= document.getElementById("auth-form").getBoundingClientRect().top'));
await shot('login-google');
await ev('document.querySelector("#auth-form [data-mode=signup]").click(); true'); await sleep(400);
ok('and on Sign up', await shown('.auth-provider.p-google') && await shown('#providers-or'));
await ev('document.querySelector("#auth-form [data-mode=login]").click(); true'); await sleep(200);
await ev('document.querySelector("[data-mode=forgot]").click(); true'); await sleep(400);
ok('but not on Forgot password', !(await shown('.auth-provider.p-google')) && !(await shown('#providers-or')));
await ev('localStorage.setItem("gyf:has-account","1"); true'); await nav(B+'/login'); await sleep(300);
ok('a returning user (straight to Log in) sees Google too', /^Log in$/.test(await txt('#title')) && await shown('.auth-provider.p-google'));
await click('.auth-provider.p-google'); await sleep(300);
ok('without a Google client ID (previews): sign-in goes through Supabase', !googleUrl && await ev('JSON.parse(localStorage.getItem("mock:lastOAuth")||"{}").provider')==='google');
await ev('localStorage.clear(); true');

// ---- Google straight back to this page (the live site) ----
const BG = 'http://localhost:3127', start = async()=>{ googleUrl=''; await nav(BG+'/login'); await ev('localStorage.clear(); true'); await nav(BG+'/login'); await sleep(300); await click('.auth-provider.p-google'); for (let i=0;i<50&&!googleUrl;i++) await sleep(100); await sleep(300); return new URL(googleUrl||'http://none').searchParams; };
let g = await start();
ok('Google button: asks Google for an ID token, coming back to /login on this site', g.get('client_id')==='test-client' && g.get('redirect_uri')===BG+'/login' && g.get('response_type')==='id_token' && /^[0-9a-f]{64}$/.test(g.get('nonce')) && /^[0-9a-f]{64}$/.test(g.get('state')));
await nav(BG+'/login#state='+g.get('state')+'&id_token=good.token&authuser=0');
ok('back from Google: logged in and in the app', await until('location.pathname==="/" && JSON.parse(localStorage.getItem("mock:session")||"{}").user?.email==="gal@example.com"'));
const sentNonce = await ev('JSON.parse(localStorage.getItem("mock:lastIdToken")).nonce');
ok('Supabase gets the token and the nonce whose SHA-256 Google got', await ev('JSON.parse(localStorage.getItem("mock:lastIdToken")).token')==='good.token' && createHash('sha256').update(sentNonce).digest('hex')===g.get('nonce'));
g = await start(); await nav(BG+'/login#state='+g.get('state')+'&id_token=bad');
ok('a refused token: an error, still on the login page, nothing left in the address bar', /Bad ID token/.test(await txt('#msg')) && await ev('location.pathname+location.hash')==='/login');
g = await start(); await nav(BG+'/login#state=someone-elses&id_token=good.token');
ok('a sign-in this tab did not start is refused', /didn.t finish/.test(await txt('#msg')) && await ev('localStorage.getItem("mock:session")===null && localStorage.getItem("mock:lastIdToken")===null'));
g = await start(); await nav(BG+'/login#state='+g.get('state')+'&error=access_denied');
ok('cancelled at Google: says so, and the button works again', /cancelled/.test(await txt('#msg')) && await ev('!document.querySelector(".auth-provider.p-google").disabled'));
await ev('localStorage.clear(); true');
await cmd('Page.removeScriptToEvaluateOnNewDocument',{identifier:stub.result.identifier});

// ---- Guest mode off (as on the live site) ----
const BN = 'http://localhost:3127';
await nav(BN+'/login'); await ev('localStorage.clear(); true'); await nav(BN+'/login');
ok('guest mode off: no "Continue as a guest"', !(await shown('#guest')) && await shown('.auth-choices [data-mode=signup]'));
await nav(BN+'/?guest=1'); await sleep(400);
ok('guest mode off: ?guest=1 still goes to the login page', await ev('location.pathname')==='/login');
await ev('localStorage.setItem("gyf:guest","1"); true'); await nav(BN+'/'); await sleep(400);
ok('guest mode off: a former guest goes to the login page and is told their list comes along', await ev('location.pathname')==='/login' && /saved as a guest comes with you/.test(await txt('#msg')) && !(await shown('#guest')));
await ev('localStorage.clear(); true');

// ---- Phone ----
await vp(390,844); await nav(B+'/login'); await sleep(300);
ok('phone: photo on top, sheet below, no sideways scroll', await ev('(()=>{const s=document.querySelector(".scene").getBoundingClientRect(), h=document.querySelector(".auth-sheet").getBoundingClientRect(); return s.top===0 && s.width===390 && h.top<s.bottom && document.documentElement.scrollWidth<=390})()'));
ok('phone: the sky chip, sound button and dots all fit', await ev('[...document.querySelectorAll(".sky-chip,.sound-btn,.scene-dots")].every(e=>{const r=e.getBoundingClientRect(); return r.width>0 && r.left>=0 && r.right<=390})'));
await shot('login-phone');
const tall = await ev('document.querySelector(".scene").getBoundingClientRect().height');
await ev('document.querySelector(".auth-choices [data-mode=login]").click(); true'); await sleep(500);
ok('phone: the photo steps back once a form is open', await ev('document.querySelector(".scene").getBoundingClientRect().height') < tall - 100 && await shown('#submit'));
await shot('login-phone-form');
ok('no JS errors', errs.length===0); if (errs.length) console.log(errs.slice(0,3).join('\n'));
console.log(out.join('\n')); process.exit(0);
