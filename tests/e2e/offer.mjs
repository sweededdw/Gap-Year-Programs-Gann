// Offer to talk (help.js offerToTalkButton) on the Kivunim page: idle -> loading -> success -> saved, the error
// path, keyboard only, signed in vs guest, reduced motion, phones. Uses the mock database, never the real one.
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
const until=async(expr,ms=6000)=>{ const t=Date.now(); while(Date.now()-t<ms){ if(await ev(expr)) return true; await sleep(100); } return !!(await ev(expr)); };
const nav=async (u, ready='true')=>{ await cmd('Page.navigate',{url:'about:blank'}); await sleep(100); await cmd('Page.navigate',{url:u}); await until(`document.readyState==='complete' && !!document.getElementById('app') && !/^\\s*Loading/.test(document.getElementById('app').textContent) && (${ready})`); await sleep(200); };
const size=async(w,h)=>{ await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<500}); await sleep(200); };
const shot=async(n)=>{ await sleep(250); const r=await cmd('Page.captureScreenshot',{format:'png'}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64')); };
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
const txt=(sel)=>ev(`document.querySelector(${JSON.stringify(sel)})?.textContent||""`);
const has=(sel)=>ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const key=async(k)=>{ const m={Tab:[9,'Tab',''],Enter:[13,'Enter','\r'],' ':[32,'Space',' ']}[k]; await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:m[1],windowsVirtualKeyCode:m[0],text:m[2]||undefined}); await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:k,code:m[1],windowsVirtualKeyCode:m[0]}); await sleep(40); };
const st=()=>ev(`document.querySelector('.ott-btn').dataset.state`);
const w=()=>ev(`Math.round(document.querySelector('.ott-btn').getBoundingClientRect().width)`);
const live=()=>txt('.ott-status');
const rows=()=>ev(`JSON.parse(localStorage.getItem('mock:t:suggestions')||'[]').filter(r=>r.kind==='alumni')`);
const shotBox=async(n)=>{ await ev(`document.querySelector('.alumni-box').scrollIntoView({block:'center'}); true`); await sleep(120); const r=await ev(`(()=>{const b=document.querySelector('.alumni-box').getBoundingClientRect(); return {x:b.left+scrollX-8,y:b.top+scrollY-8,width:b.width+16,height:b.height+16}})()`); const s=await cmd('Page.captureScreenshot',{format:'png',clip:Object.assign(r,{scale:1})}); writeFileSync(`${SP}/${n}.png`,Buffer.from(s.result.data,'base64')); };
// Slow the real submission down so the loading state can be seen: it resolves when the database answers.
const slow=(ms)=>ev(`(()=>{ const real=GYF_HELP.submitOffer; GYF_HELP.submitOffer=(o)=>new Promise(r=>setTimeout(r,${ms})).then(()=>real(o)); return true })()`);
const P = B+'/#/program/kivunim';
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});
await size(1280,900);

// ---- A guest: one email field, button off until it's a real address
await nav(B+'/login'); await ev('localStorage.clear(); localStorage.setItem("gyf:guest","1"); localStorage.setItem("gyf:v1", JSON.stringify({tour:"done"})); true');
await nav(P, '!!document.querySelector(".alumni-box .ott-btn")');
ok('Kivunim keeps the card ("Did you do Kivunim?" and its description)', /^Did you do Kivunim/.test(await txt('.alumni-box h3')) && /Offer to talk to students who are thinking about it\. We check every offer/.test(await txt('.alumni-box .hb-head p')));
ok('the card\'s control is one real <button> saying "Offer to talk" (no form)', await ev(`document.querySelectorAll('.alumni-box button').length===1 && document.querySelector('.ott-btn').tagName==='BUTTON' && document.querySelector('.ott-btn').type==='button'`) && /^Offer to talk$/.test((await txt('.ott-idle')).trim()) && !(await has('.alumni-box form')));
ok('guest: a labeled email field sits left of the button', await ev(`(()=>{const i=document.querySelector('.ott input[name="ott-email"]'), b=document.querySelector('.ott-btn'); return !!i && i.labels.length===1 && /Email to be contacted at/.test(i.labels[0].textContent) && i.type==='email' && i.getBoundingClientRect().right <= b.getBoundingClientRect().left})()`));
ok('idle: 210px wide, 56px tall, colors #2c3654 / #e3e7f3', await w()===210 && await ev(`(()=>{const c=getComputedStyle(document.querySelector('.ott-btn')); return c.height==='56px' && c.backgroundColor==='rgb(44, 54, 84)' && c.color==='rgb(227, 231, 243)'})()`));
ok('the button stays off until the email is valid', await ev(`document.querySelector('.ott-btn').disabled`));
await ev(`(()=>{const i=document.querySelector('.ott input[name="ott-email"]'); i.value='dana@'; i.dispatchEvent(new Event('input',{bubbles:true})); return true})()`);
ok('… still off for "dana@"', await ev(`document.querySelector('.ott-btn').disabled`));
ok('guest: no "Filled in from your account" line', !(await has('.ott-hint')));
ok('typing in the card fills in the Student stories copy too', await ev(`document.querySelector('#sec-stories .ott input[name="ott-email"]').value==='dana@'`));
await ev(`(()=>{const i=document.querySelector('.ott input[name="ott-email"]'); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); return true})()`);
await shotBox('offer-1-idle');
ok('Student stories: the old "No one has signed up" line is replaced by the same Offer to talk button, with an email field', await ev(`(()=>{const s=document.querySelector('#sec-stories'); return !/No one has signed up/.test(s.textContent) && /Talk to someone who went/.test(s.textContent) && /Did you do Kivunim\?/.test(s.querySelector('.ott-stories').textContent) && !!s.querySelector('.ott-stories .ott-btn') && !!s.querySelector('.ott-stories input[name="ott-email"]')})()`));
await ev(`(()=>{const d=document.querySelector('#sec-stories'); d.open=true; d.scrollIntoView({block:'start'}); return true})()`); await sleep(400);
{ const r=await ev(`(()=>{const b=document.querySelector('#sec-stories').getBoundingClientRect(); return {x:b.left+scrollX-8,y:b.top+scrollY-8,width:b.width+16,height:b.height+16,scale:1}})()`); const s2=await cmd('Page.captureScreenshot',{format:'png',clip:r}); writeFileSync(`${SP}/offer-0-stories.png`,Buffer.from(s2.result.data,'base64')); }
await ev(`document.querySelector('#sec-stories').open=false; window.scrollTo(0,0); true`); await sleep(200);

// ---- Keyboard only: Tab to the field, type, Tab to the button, Enter
await ev(`document.activeElement && document.activeElement.blur(); window.scrollTo(0,0); true`);
let tabs=0; while (tabs<400 && !(await ev(`document.activeElement && document.activeElement.name==='ott-email'`))) { await key('Tab'); tabs++; }
ok(`Tab reaches the email field (${tabs} presses)`, await ev(`document.activeElement.name==='ott-email'`));
await cmd('Input.insertText',{text:'dana@example.com'}); await sleep(80);
ok('typing a valid email turns the button on', !(await ev(`document.querySelector('.ott-btn').disabled`)));
await key('Tab');
ok('the next Tab lands on the button (the bot trap is skipped)', await ev(`document.activeElement===document.querySelector('.ott-btn')`));
ok('the focused button shows a focus ring', await ev(`(()=>{const c=getComputedStyle(document.activeElement); return c.outlineStyle==='solid' && parseFloat(c.outlineWidth)>=2})()`));
await shotBox('offer-2-focus');
await slow(2500);
// Record every state change with its time, inside the page.
await ev(`(()=>{ window.__st=[]; const b=document.querySelector('.ott-btn'); new MutationObserver(()=>window.__st.push([b.dataset.state, performance.now()])).observe(b,{attributes:true,attributeFilter:['data-state']}); return true })()`);
await key('Enter'); await sleep(80);
ok('Enter starts it: loading, "Sending" announced', await st()==='loading' && /^Sending$/.test(await live()) && await ev(`document.querySelector('.ott-status').getAttribute('aria-live')==='polite'`));
await sleep(700);
ok('loading: a 56px circle, #8aa2ff, with a spinner turning', await w()===56 && await ev(`(()=>{const c=getComputedStyle(document.querySelector('.ott-btn')), s=getComputedStyle(document.querySelector('.ott-spin')); return c.backgroundColor==='rgb(138, 162, 255)' && s.animationName==='ott-spin' && getComputedStyle(document.querySelector('.ott-load')).opacity==='1'})()`));
ok('… spinner track #5d74d6, arc #141a2e', await ev(`(()=>{const s=document.querySelector('.ott-spin'); return s.querySelector('circle').getAttribute('stroke')==='#5d74d6' && s.querySelector('path').getAttribute('stroke')==='#141a2e'})()`));
ok('… and the width grows past the target before settling (spring)', await ev(`/cubic-bezier\\(0\\.3, 1\\.42/.test(getComputedStyle(document.querySelector('.ott-btn')).transitionTimingFunction)`));
await shotBox('offer-3-loading');
ok('… it stays loading until the submission resolves', await st()==='loading');
await until(`document.querySelector('.ott-btn').dataset.state==='success'`, 3000);
await sleep(250);
ok('success: the check pops in (#141a2e on #8aa2ff), still a circle', await st()==='success' && await w()===56 && await ev(`(()=>{const k=getComputedStyle(document.querySelector('.ott-check')); return k.color==='rgb(20, 26, 46)' && k.animationName==='ott-pop'})()`));
await sleep(100); await shotBox('offer-4-success');
await until(`document.querySelector('.ott-btn').dataset.state==='saved'`, 3000);
const seq = await ev(`window.__st`), tL = seq.find(x=>x[0]==='loading'), tSu = seq.find(x=>x[0]==='success'), tSa = seq.find(x=>x[0]==='saved');
const dL = Math.round(tSu[1]-tL[1]), dS = Math.round(tSa[1]-tSu[1]);
ok(`states run loading -> success -> saved (${seq.map(x=>x[0]).join(' -> ')}); loading lasted as long as the submission (${dL}ms)`, seq.map(x=>x[0]).join()==='loading,success,saved' && dL>=2450);
ok(`success lasts 800ms (${dS}ms)`, dS>=780 && dS<1000);
await sleep(700);
ok('saved: "Offer sent", 210px, #222a40 with a 2px border, check #a9b1cb, text #c3cae0', /Offer sent/.test(await txt('.ott-saved-text')) && await w()===210 && await ev(`(()=>{const c=getComputedStyle(document.querySelector('.ott-btn')), k=getComputedStyle(document.querySelector('.ott-check')), t=getComputedStyle(document.querySelector('.ott-saved-text')); return c.backgroundColor==='rgb(34, 42, 64)' && c.borderTopWidth==='2px' && c.borderTopColor==='rgba(255, 255, 255, 0.1)' && k.color==='rgb(169, 177, 203)' && t.color==='rgb(195, 202, 224)'})()`));
ok('… announced: "Offer sent"; the button is aria-disabled', /^Offer sent$/.test(await live()) && await ev(`document.querySelector('.ott-btn').getAttribute('aria-disabled')==='true'`));
await shotBox('offer-5-saved');
const r1 = await rows();
ok('one offer reached the database: program Kivunim, the guest\'s email, no name', r1.length===1 && r1[0].about_type==='program' && r1[0].about_id==='kivunim' && r1[0].about_name==='Kivunim' && r1[0].contact==='dana@example.com' && /Offered to talk to students about Kivunim/.test(r1[0].message) && !/Name:/.test(r1[0].message));
await key('Enter'); await key(' '); await ev(`document.querySelector('.ott-btn').click(); true`); await sleep(400);
ok('clicking or pressing Enter/Space once sent does nothing (no undo, no second offer)', await st()==='saved' && (await rows()).length===1);
ok('the copy inside Student stories shows it\'s sent too', await ev(`(()=>{const b=document.querySelector('#sec-stories .ott-btn'); return !!b && b.dataset.state==='saved' && b.getAttribute('aria-disabled')==='true'})()`));
ok('a redraw keeps it sent', await (async()=>{ await ev(`location.hash='#/browse'; true`); await sleep(400); await ev(`location.hash='#/program/kivunim'; true`); await until(`!!document.querySelector('.ott-btn')`); return await st()==='saved' && !(await has('.ott input[name="ott-email"]')); })());

// ---- Error path: submitOffer fails once -> back to idle with the inline error; the retry works
await nav(P, '!!document.querySelector(".alumni-box .ott-btn")');
await ev(`(()=>{ const real=GYF_HELP.submitOffer; let n=0; GYF_HELP.submitOffer=(o)=>n++ ? real(o) : new Promise((_,rej)=>setTimeout(()=>rej(new Error('forced')),300)); const i=document.querySelector('.ott input[name="ott-email"]'); i.value='eli@example.com'; i.dispatchEvent(new Event('input',{bubbles:true})); return true })()`);
await ev(`document.querySelector('.ott-btn').click(); true`); await sleep(80);
ok('error path: loading first', await st()==='loading');
await until(`document.querySelector('.ott-btn').dataset.state==='idle'`, 3000); await sleep(700);
ok('… then back to idle with "Couldn’t send. Try again." under the button', await st()==='idle' && await w()===210 && !(await ev(`document.querySelector('.ott-err').hidden`)) && /Couldn’t send\. Try again\./.test(await txt('.ott-err')) && await ev(`document.querySelector('.ott-err').getBoundingClientRect().top >= document.querySelector('.ott-btn').getBoundingClientRect().bottom`));
ok('… the email is kept and the status is cleared', await ev(`document.querySelector('.ott input[name="ott-email"]').value==='eli@example.com'`) && (await live())==='');
await shotBox('offer-6-error');
await ev(`document.querySelector('.ott-btn').click(); true`); await sleep(80);
ok('trying again hides the error', await ev(`document.querySelector('.ott-err').hidden`));
await until(`document.querySelector('.ott-btn').dataset.state==='saved'`, 3000);
ok('… and the retry is sent', await st()==='saved' && (await rows()).some(r=>r.contact==='eli@example.com'));
// Enter in the email field sends too.
await nav(P, '!!document.querySelector(".alumni-box .ott-btn")');
await ev(`document.querySelector('.ott input[name="ott-email"]').focus(); true`); await cmd('Input.insertText',{text:'noa@example.com'}); await key('Enter');
await until(`document.querySelector('.ott-btn').dataset.state==='saved'`, 3000);
ok('Enter in the email field sends it', (await rows()).some(r=>r.contact==='noa@example.com'));

// ---- Reduced motion: same states, no width spring, no spinning
await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
await nav(P, '!!document.querySelector(".alumni-box .ott-btn")');
await slow(600);
await ev(`(()=>{const i=document.querySelector('.ott input[name="ott-email"]'); i.value='rm@example.com'; i.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('.ott-btn').click(); return true})()`); await sleep(60);
ok('reduced motion: loading is a circle at once (no width transition) and the spinner is still', await st()==='loading' && await w()===56 && !/width/.test(await ev(`getComputedStyle(document.querySelector('.ott-btn')).transitionProperty`)) && await ev(`getComputedStyle(document.querySelector('.ott-spin')).animationName`)==='none');
await until(`document.querySelector('.ott-btn').dataset.state==='saved'`, 3000);
ok('… and it still ends on "Offer sent"', await st()==='saved' && await w()===210);
await cmd('Emulation.setEmulatedMedia',{features:[]});

// ---- Phone: the field and the button fit, the button is still 56px tall
await size(390,844);
await nav(P, '!!document.querySelector(".alumni-box .ott-btn")');
ok('phone: no sideways scroll, button at least 44px tall', await ev('document.documentElement.scrollWidth <= innerWidth') && await ev(`document.querySelector('.ott-btn').getBoundingClientRect().height>=44`));
await shotBox('offer-7-phone');
await size(1280,900);

// ---- Signed in: no email field; the account's name and email go with it
await ev(`localStorage.clear(); sessionStorage.clear(); true`);
await nav(B+'/login?mode=signup');
await ev(`document.getElementById('name').value='Dana Katz'; document.getElementById('email').value='dana.k@example.com'; document.getElementById('password').value='student-pass-1'; document.getElementById('auth-form').requestSubmit(); true`); await sleep(1400);
await ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.indexOf('gyf:v1')===0); return true})()`);
await nav(P, '!!document.querySelector(".alumni-box .ott-btn")');
await ev(`(()=>{const t=document.querySelector('[data-tour="end"]'); if(t) t.click(); return true})()`); await sleep(300);
ok('signed in: it still asks for an email, filled in with the account\'s, and the button is on', await ev(`document.querySelector('.ott input[name="ott-email"]').value`)==='dana.k@example.com' && !(await ev(`document.querySelector('.ott-btn').disabled`)));
ok('… with a line saying it can be changed to any email, tied to the field', /Change it to any email you’d rather be contacted at/.test(await txt('.alumni-box .ott-hint')) && await ev(`(()=>{const i=document.querySelector('.alumni-box input[name="ott-email"]'); return i.getAttribute('aria-describedby')===document.querySelector('.alumni-box .ott-hint').id})()`));
await shotBox('offer-8-signed-in');
await ev(`(()=>{const i=document.querySelector('.ott input[name="ott-email"]'); i.value='not-an-email'; i.dispatchEvent(new Event('input',{bubbles:true})); return true})()`);
ok('… clearing it to a bad address turns the button off', await ev(`document.querySelector('.ott-btn').disabled`));
await ev(`(()=>{const i=document.querySelector('.ott input[name="ott-email"]'); i.value='dana.alum@example.com'; i.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('.ott-btn').click(); return true})()`);
await until(`document.querySelector('.ott-btn').dataset.state==='saved'`, 3000);
const r2 = (await rows()).find(r=>r.contact==='dana.alum@example.com') || {};
ok('… once sent, the hint goes with the field', await ev(`!document.querySelector('.alumni-box .ott-hint') || document.querySelector('.alumni-box .ott-hint').hidden`));
ok('… sends the email typed there, with the account name and the program', r2.about_id==='kivunim' && /Name: Dana Katz/.test(r2.message) && !!r2.user_id);
ok('no JS errors', errs.length===0); if (errs.length) console.log(errs.slice(0,5));
console.log(out.join('\n')); ws.close(); process.exit(0);
