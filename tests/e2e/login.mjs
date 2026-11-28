// The login page: scenery that changes on its own, a first-visit choice screen, the forms, and the
// Google / Apple buttons that appear only when Supabase has them switched on.
import { readFileSync, writeFileSync } from 'node:fs';
const SP = process.argv[2], B = 'http://localhost:3124', MOCK = readFileSync(new URL('../mock-supabase.js', import.meta.url), 'utf8');
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[];
const WX = JSON.stringify({current:{temperature_2m:21.4,weather_code:0,cloud_cover:5}});
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
ws.onmessage = async m => { const d=JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method==='Fetch.requestPaused') {
    const wx = /open-meteo/.test(d.params.request.url);
    cmd('Fetch.fulfillRequest',{requestId:d.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:wx?'application/json':'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(wx?WX:MOCK).toString('base64')});
  }
  if (d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description);
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>(await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value;
const nav=async u=>{ await cmd('Page.navigate',{url:u}); await sleep(1200); };
const vp=(w,h)=>cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<500});
const shot=async n=>{ const r=await cmd('Page.captureScreenshot',{format:'png'}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64')); };
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
const shown=(sel)=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); return !!e && !!e.offsetParent})()`);
const txt=(sel)=>ev(`document.querySelector(${JSON.stringify(sel)})?.textContent||""`);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'},{urlPattern:'*api.open-meteo.com*'}]});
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
ok('every scene has a place, a photo credit, a sound and a sky share', await ev('[...document.querySelectorAll(".scene-slide")].every(s=>s.dataset.place && s.dataset.by && /^https:\\/\\/unsplash\\.com\\/photos\\//.test(s.dataset.href) && /^(waves|birds|wind)$/.test(s.dataset.sound) && s.dataset.sky!=null && s.querySelector("img").alt)'));
ok('the Western Wall replaces the old Jerusalem photo, and Tel Aviv has its beach and market', await ev('(()=>{const p=[...document.querySelectorAll(".scene-slide")].map(s=>s.dataset.place); return p.includes("Western Wall, Jerusalem") && !p.includes("Jerusalem") && p.includes("Tel Aviv beach") && p.includes("Tel Aviv market")})()'));
await ev('document.querySelectorAll(".scene-dot")[3].click(); true'); await sleep(300);
ok('a dot jumps to its scene with its place and photo credit', await txt('#scene-place')==='Mitzpe Ramon' && /goni nachmani \/ Unsplash/.test(await txt('#scene-credit')) && await ev('document.querySelectorAll(".scene-slide")[3].classList.contains("on") && /j-g3z4-7V3w/.test(document.getElementById("scene-credit").href)'));
ok('the photo drifts slowly and the dot fills', await ev('(()=>{const i=getComputedStyle(document.querySelector(".scene-slide.on img")), d=getComputedStyle(document.querySelector(".scene-dot.on span"), "::after"); return i.animationName==="scene-drift" && parseFloat(i.animationDuration)>=6 && d.animationName==="scene-fill"})()'));
await click('.scene-arrow[data-step="1"]'); await sleep(250);
ok('the next arrow moves forward', await txt('#scene-place')==='Bahá’í Gardens, Haifa');
await click('.scene-arrow[data-step="-1"]'); await click('.scene-arrow[data-step="-1"]'); await sleep(250);
ok('the back arrow moves back', await txt('#scene-place')==='Tel Aviv beach');
ok('the photo before the current one is loaded for the back arrow', await ev('!document.querySelectorAll(".scene-slide img")[1].hasAttribute("data-src")'));
await click('.scene-tap-next'); await sleep(250);
ok('a tap on the right of the photo goes forward', await txt('#scene-place')==='Mitzpe Ramon');
await click('.scene-tap-prev'); await sleep(250);
ok('a tap on the left of the photo goes back', await txt('#scene-place')==='Tel Aviv beach');
await ev('document.querySelector(".scene-arrow").focus(); true');
await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39}); await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39}); await sleep(250);
ok('the right arrow key goes forward', await txt('#scene-place')==='Mitzpe Ramon');
await ev('GYF_SCENE.go(0); true'); await click('.scene-arrow[data-step="-1"]'); await sleep(250);
ok('going back from the first scene wraps to the last', await txt('#scene-place')==='Tel Aviv' && await ev('document.querySelectorAll(".scene-dot")[13].getAttribute("aria-current")==="true"'));
await ev('GYF_SCENE.go(3); true'); await sleep(7200);
ok('scenes change on their own', await txt('#scene-place')!=='Mitzpe Ramon');
ok('the photo over the brand stays the light mark in Daylight', await ev('document.documentElement.setAttribute("data-theme","daylight"); /logo-mark\\.svg$/.test(document.querySelector(".scene-mark").getAttribute("src"))'));
await ev('document.documentElement.setAttribute("data-theme","sunset"); true');

// ---- Live Jerusalem sky ----
const jlm = await ev('new Intl.DateTimeFormat(undefined,{timeZone:"Asia/Jerusalem",hour:"numeric",minute:"2-digit"}).format(Date.now())');
ok('the chip shows the time in Jerusalem', await txt('#sky-time')===jlm && /Jerusalem/.test(await txt('#sky-chip')));
ok('and the weather there', /^\d+°[FC] Clear$/.test(await txt('#sky-wx')) && await ev('!document.getElementById("sky-wx").hidden'));
ok('the sun is worked out from the clock (high at noon, below the horizon at midnight, Jerusalem time)', await ev('(()=>{const e=GYF_SKY.sunElevation; return e(Date.parse("2026-06-21T09:40:00Z"))>75 && e(Date.parse("2026-06-21T21:40:00Z"))<-30 && Math.abs(e(Date.parse("2026-12-21T14:40:00Z")))<3})()'));
const k = (n)=>ev(`parseFloat(getComputedStyle(document.querySelector(".scene")).getPropertyValue("--k-${n}"))`);
const op = (c)=>ev(`parseFloat(getComputedStyle(document.querySelector(".${c}")).opacity)`);
await nav(B+'/login?sky=golden'); await sleep(300);
ok('golden hour: the photo glows gold, no stars', await k('gold')>0.8 && await op('sky-gold')>0.7 && await k('stars')===0 && await ev('document.querySelector(".scene").dataset.sky==="golden"'));
await shot('login-sky-golden');
await nav(B+'/login?sky=night'); await sleep(2300);
ok('night: deep blue and starry', await k('night')>0.9 && await k('stars')>0.9 && await op('sky-night')>0.8 && await ev('document.querySelector(".sky-stars i").style.boxShadow.split("rgba").length>40'));
ok('stars only where the photo has sky', await ev('getComputedStyle(document.querySelector(".scene")).getPropertyValue("--sky-h").trim()==="40%"') && await ev('GYF_SCENE.go(1); getComputedStyle(document.querySelector(".scene")).getPropertyValue("--sky-h").trim()==="0%"'));
ok('night: the chip shows a moon', await ev('!!document.querySelector("#sky-ic path[d^=\\"M21 12.8\\"]")'));
await ev('GYF_SCENE.go(0); true'); await sleep(2100); await shot('login-sky-night');
await nav(B+'/login?sky=day&wx=61'); await sleep(2300);
ok('daytime rain: no gold or stars, the photo greys and the chip says Rain', await k('gold')===0 && await k('stars')===0 && await k('grey')>0.7 && /Rain/.test(await txt('#sky-wx')));
await nav(B+'/login'); await sleep(300);

// ---- Ambient sound ----
ok('sound starts off', await ev('document.getElementById("sound-btn").getAttribute("aria-pressed")==="false" && GYF_AMBIENT.state().ctx===null'));
await ev('GYF_SCENE.go(0); true'); await click('#sound-btn'); await sleep(600);
ok('the sound button plays the scene’s sound (Dead Sea: desert wind)', await ev('(()=>{const s=GYF_AMBIENT.state(); return s.on && s.playing==="wind" && s.ctx==="running"})()') && await txt('#sound-name')==='Desert wind' && await ev('document.getElementById("sound-btn").getAttribute("aria-pressed")==="true"'));
await click('.scene-arrow[data-step="1"]'); await sleep(300);
ok('the sound follows the photo (Western Wall: birds)', await ev('GYF_AMBIENT.state().playing==="birds"') && await txt('#sound-name')==='Birds');
await click('.scene-arrow[data-step="1"]'); await sleep(2000);
ok('and crossfades, letting the old sound go (Tel Aviv beach: waves)', await ev('(()=>{const s=GYF_AMBIENT.state(); return s.playing==="waves" && s.live.join()==="waves"})()') && await txt('#sound-name')==='Waves');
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
await cmd('Page.removeScriptToEvaluateOnNewDocument',{identifier:stub.result.identifier});

// ---- Phone ----
await vp(390,844); await nav(B+'/login'); await sleep(300);
ok('phone: photo on top, sheet below, no sideways scroll', await ev('(()=>{const s=document.querySelector(".scene").getBoundingClientRect(), h=document.querySelector(".auth-sheet").getBoundingClientRect(); return s.top===0 && s.width===390 && h.top<s.bottom && document.documentElement.scrollWidth<=390})()'));
ok('phone: the sky chip, sound button, arrows and dots all fit', await ev('[...document.querySelectorAll(".sky-chip,.sound-btn,.scene-arrow,.scene-dots")].every(e=>{const r=e.getBoundingClientRect(); return r.width>0 && r.left>=0 && r.right<=390})'));
await shot('login-phone');
const tall = await ev('document.querySelector(".scene").getBoundingClientRect().height');
await ev('document.querySelector(".auth-choices [data-mode=login]").click(); true'); await sleep(500);
ok('phone: the photo steps back once a form is open', await ev('document.querySelector(".scene").getBoundingClientRect().height') < tall - 100 && await shown('#submit'));
await shot('login-phone-form');
ok('no JS errors', errs.length===0); if (errs.length) console.log(errs.slice(0,3).join('\n'));
console.log(out.join('\n')); process.exit(0);
