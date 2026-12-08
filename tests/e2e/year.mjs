import { writeFileSync } from 'node:fs';
const [SP, ROOT] = process.argv.slice(2); const B = 'file://' + ROOT + '/public/index.html';
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[];
const cmd=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}));});
ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.id&&pend.has(d.id)){pend.get(d.id)(d);pend.delete(d.id);} if(d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>(await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value;
const vp=(w,h)=>cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<500});
const shot=async n=>{const r=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64'));};
const click=async sel=>{ await ev(`document.querySelector(${JSON.stringify(sel)}).click(); true`); await sleep(150); };
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
// Opens a page and waits (up to 8s) until the app has drawn it, instead of a fixed pause that a busy Mac outruns.
const go=async h=>{ await cmd('Page.navigate',{url:'about:blank'}); await sleep(100); await cmd('Page.navigate',{url:B+h});
  const t=Date.now(); await sleep(300);
  while(Date.now()-t<8000 && !(await ev(`document.readyState==='complete' && !!document.getElementById('app') && !/^\\s*Loading/.test(document.getElementById('app').textContent) && document.getElementById('app').textContent.trim().length>40 && (!/^#\\/program\\//.test(location.hash) || !!document.getElementById('key-features'))`))) await sleep(100);
  await sleep(150); };
const txt=sel=>ev(`document.querySelector(${JSON.stringify(sel)})?.textContent||""`);
await cmd('Page.enable'); await cmd('Runtime.enable'); await vp(1280,1400);
await go('#/browse'); await ev('localStorage.clear(); true');
// Aardvark: the deep sections
await go('#/program/aardvark');
const tabs = await ev('[...document.querySelectorAll(".tabs a")].map(a=>a.textContent)');
ok('menu jumps to Key features, About, The year, Real cost, Application', tabs.join("|")==="Key features|About|The year|Real cost|Application");
const order = await ev('[...document.querySelectorAll(".sections details.acc")].map(d=>d.dataset.sec).join(",")');
ok(`drawers in order: overview, the year, real cost, then application (${order.slice(0,60)}…)`, /^overview,time,life,(tracks,)?stories,cost,deadlines,portal/.test(order));
ok('key features come first, before any drawer', await ev('document.querySelector("#key-features").compareDocumentPosition(document.querySelector("details.acc")) & Node.DOCUMENT_POSITION_FOLLOWING') > 0);
ok('key features: the price is an ordinary fact (same size, not first, not full width)', await ev(`(()=>{const c=document.querySelector('#key-features .kf-tile[data-jump=sec-cost]'), l=document.querySelector('#key-features .kf-tile'); if(!c) return false; const v=getComputedStyle(c.querySelector('.kf-value')), w=getComputedStyle(l.querySelector('.kf-value')); return c!==l && v.fontSize===w.fontSize && v.color===w.color && c.getBoundingClientRect().width < document.querySelector('#key-features .kf-tiles').getBoundingClientRect().width*0.7})()`));
ok('key features: blurb, highlights and the decision facts', await ev('document.querySelectorAll("#key-features .kf-points li").length') >= 2 && /Real cost, estimated/.test(await txt('#key-features')) && /Next deadline/.test(await txt('#key-features')) && /Israeli peers/.test(await txt('#key-features')) && /Most of the week/.test(await txt('#key-features')));
await ev('scrollTo(0,0); true'); await sleep(200); { const r=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}); (await import('node:fs')).writeFileSync(`${SP}/y-key-features.png`,Buffer.from(r.result.data,'base64')); }
ok('drawers start closed', await ev('[...document.querySelectorAll("details.acc")].every(d=>!d.open)'));
await ev('document.querySelector(".kf-tile.link[data-jump=sec-cost]").click(); true'); await sleep(400);
ok('Real cost tile opens the Real cost drawer', await ev('document.getElementById("sec-cost").open'));
await ev('document.querySelector("[data-act=acc-all]").click(); true'); await sleep(100);
ok('Open all opens every drawer', await ev('[...document.querySelectorAll("details.acc")].every(d=>d.open)') && (await txt('[data-act=acc-all]'))==='Close all');
await ev('document.querySelector("[data-act=acc-all]").click(); true'); await sleep(100);
ok('Close all closes them', await ev('[...document.querySelectorAll("details.acc")].every(d=>!d.open)'));
await ev('document.querySelector("#sec-docs > summary").click(); true'); await sleep(100);
await ev('(()=>{const c=document.querySelector("#sec-docs input[type=checkbox]"); c.click(); return true;})()'); await sleep(300);
ok('a drawer stays open after checking something inside it (page redraws)', await ev('document.getElementById("sec-docs").open'));
await ev('(()=>{const c=document.querySelector("#sec-docs input[type=checkbox]"); c.click(); return true;})()'); await sleep(200);
ok('Daily life: housing near Machane Yehuda, meals budget, 24/7 counselors', /Machane Yehuda/.test(await txt('#sec-life')) && /₪1,000/.test(await txt('#sec-life')) && /24\/7/.test(await txt('#sec-life')));
ok('Internships: how placements work + 16–20 hours + sectors + 4 tracks', /Placement coordinators/.test(await txt('#sec-tracks')) && /16–20 hours/.test(await txt('#sec-tracks')) && await ev('document.querySelectorAll("#sec-tracks .track").length')===4 && await ev('document.querySelectorAll("#sec-tracks .intern .chip").length')>=8);
ok('Student stories: testimonial placeholder, and alumni can offer to talk', /Testimonials coming soon/.test(await txt('#sec-stories')) && !!(await ev('!!document.querySelector("#sec-stories .ott-stories .ott-btn")')) && await ev('(()=>{const b=document.querySelector(".alumni-box"); return !!b && !!b.querySelector(".ott-btn") && b.nextElementSibling===document.querySelector("#sec-stories")})()'));
ok('details sources added to sidebar', /aardvarkisrael\.com\/jerusalem-apt/.test(await ev('document.querySelector(".sources").textContent')));
ok('Daily life is bullet points (more bullets than items, every bullet ends cleanly)', await ev('document.querySelectorAll("#sec-life .life-list li").length') > await ev('document.querySelectorAll("#sec-life .life-item").length') && await ev('[...document.querySelectorAll("#sec-life .life-list:not(.sched) li")].every(li=>/[.!?)”"]$/.test(li.textContent))'));
await go('#/program/year-course'); await ev('document.getElementById("sec-life").scrollIntoView(); window.scrollBy(0,-90); true'); await sleep(200); await shot('y-yc');
await go('#/program/aardvark');
await ev('document.getElementById("sec-life").scrollIntoView(); window.scrollBy(0,-90); true'); await sleep(200); await shot('y-aardvark');
// stories render when data exists (same object the app reads)
await ev(`GYF_STORIES.aardvark={testimonials:[{quote:"Best year of my life.",name:"Test S.",year:"2025–26",school:"Gann '25"}],contacts:[{name:"Test S.",role:"Alum",email:"test@example.com",note:"Ask me about the tech track."}]}; location.hash="#/program/hevruta"; true`); await sleep(300);
await ev('location.hash="#/program/aardvark"; true'); await sleep(400);
ok('testimonials + contact render from stories.js', /Best year of my life/.test(await txt('#sec-stories')) && !!(await ev('!!document.querySelector("#sec-stories a[href=\\"mailto:test@example.com\\"]")')));
// program with no details: only stories
await go('#/program/ohr-avraham');
ok('no Daily life when nothing is published (Ohr Avraham), stories still there', !(await ev('!!document.getElementById("sec-life")')) && !!(await ev('!!document.getElementById("sec-stories")')));
// the program's office email shows in the Application section when its site lists one
await go('#/program/kby');
// Application sections only carry a badge when something is missing
ok('badges: no "Published" or standard badges, only what is missing', await ev('!document.querySelector("#app .badge.verified, #app .badge.neutral")') && await ev('[...document.querySelectorAll("#app .badge")].every(b=>/^(Not published|Partly published|No .+)$/.test(b.textContent))'));
ok('contact email: a mailto link for the program office (KBY)', await ev('!!document.querySelector(\'.app-contact a[href="mailto:il@kby.org.il"]\')') && !(await ev('(()=>{location.hash="#/program/ohr-avraham"; return false})()')));
await sleep(300);
ok('no contact line when none is listed (Ohr Avraham)', !(await ev('!!document.querySelector(".app-contact")')));
// what a program has confirmed it doesn't ask for
await go('#/program/aardvark');
ok('a program with no essay says "No essay"', await ev('[...document.querySelectorAll("#app .badge.none")].some(b=>b.textContent==="No essay")'));
await go('#/program/derech-institute');
ok('a free application says "No application fee" (Derech)', await ev('[...document.querySelectorAll("#app .badge.none")].some(b=>b.textContent==="No application fee")'));
// yeshiva daily schedule
await go('#/program/ytva');
ok('YTVA schedule: one row per time, times in bold column', await ev('document.querySelectorAll("#sec-life .sched li").length')===8 && await ev('document.querySelector("#sec-life .sched .t").textContent')==='5:45');
await ev('document.getElementById("sec-life").scrollIntoView(); window.scrollBy(0,-90); true'); await sleep(200); await shot('y-ytva');
ok('YTVA: men-only yeshiva label + daily schedule', /Yeshiva · Men only/.test(await txt('.school-head .type-badge')) && /5:45 Chovat Hatalmidim/.test(await txt('#sec-life')));
await go('#/program/mtva');
ok('MTVA: women-only seminary label', /Seminary · Women only/.test(await txt('.school-head .type-badge')));
// FZY: audience + pounds
await go('#/program/fzy-year-course');
ok('FZY: "Who it\'s for" callout + priced in pounds', /Who it\u2019s for:.*Young Judaea/.test(await txt('#sec-overview')) && /priced in pounds/.test(await txt('#key-features')) && /£23\.?5?k|£23,499/.test(await txt('#key-features')));
ok('program header shows the restriction label (UK-specific)', /UK-specific/.test(await txt('.school-head .aud-tag')));
await shot('y-fzy');
// Garin Tzabar: null end date doesn't break passport check
await go('#/program/garin-tzabar');
await ev(`(()=>{const i=document.querySelector('input[type=date][data-bind*="passportExpiry"]'); i.value="2028-01-01"; i.dispatchEvent(new Event("change",{bubbles:true})); return true})()`); await sleep(300);
ok('no end date -> passport warning instead of a crash', /hasn\u2019t published its end date/.test(await txt('#sec-docs')));
// Browse: audience tags + aliyah type
await go('#/browse');
ok('browse card shows restriction label (FZY: UK-specific)', /UK-specific/.test(await ev('document.querySelector(\'.bcard[data-href="#/program/fzy-year-course"] .aud-tag\')?.textContent||""')));
ok('FZY card price in pounds (£23.5k)', /£23\.5k/.test(await ev('document.querySelector(\'.bcard[data-href="#/program/fzy-year-course"] .bcard-facts\').textContent')));
await ev('document.querySelector("[data-act=toggle-filters]").click(); true'); await sleep(200);
ok('Aliyah & IDF type filter (1 program)', /Aliyah & IDF\s*1/.test(await ev('document.querySelector(".td-pop [data-value=aliyah]")?.textContent||""')));
await ev('document.querySelector("[data-act=type-open]").click(); true'); await sleep(250);
await ev('document.querySelector(".td-pop [data-value=aliyah]").click(); true'); await sleep(500);
ok('aliyah filter shows Garin Tzabar only', await ev('document.querySelectorAll(".bcard").length')===1 && /Garin Tzabar/.test(await txt('.bcard h3')));
// Program replies (Nov 2026): schedules, files and the Torah Tech rename
await go('#/program/torat-shraga');
ok('Torat Shraga: daily schedule, one row per entry, times on the left', await ev('document.querySelectorAll("#sec-life .sched li").length')===15 && await ev('document.querySelector("#sec-life .sched .t").textContent')==='8:00' && /Gemara b.iyun/.test(await txt('#sec-life')));
await go('#/program/tomer-devorah');
ok('Tomer Devorah: schedule + PDF download', /10:50–11:10/.test(await txt('#sec-life .sched')) && await ev('!!document.querySelector(\'#sec-life .dl-files a[download][href="programs/tomer-devorah/weekly-schedule-fall-2026-27.pdf"]\')'));
ok('Tomer Devorah: joint seminary app (applytosem.org, $125 + $10, Dec 6)', await ev('[...document.querySelectorAll("a")].some(a=>/applytosem\\.org/.test(a.href))') && /\$125 per seminary/.test(await txt('#app')));
await go('#/program/moriah');
ok('Moriah: catalog PDF, rakezet, night schedule', /Course catalog, Fall 5787/.test(await txt('#sec-life .dl-files')) && /rakezet/.test(await txt('#sec-life')) && /9:30–10:20/.test(await txt('#sec-life .sched')));
await go('#/program/kivunim');
ok('Kivunim: the booklet links out to Google Drive (new tab, not a download)', await ev('(()=>{const a=document.querySelector("#sec-life .dl-files a"); return !!a && /drive\\.google\\.com/.test(a.href) && a.target==="_blank" && !a.hasAttribute("download")})()'));
await go('#/program/aish-gesher-women');
ok('Aish Gesher Women: FAQ schedule, joint seminary app, schedule + catalog links', /9:00–12:30/.test(await txt('#sec-life .sched')) && await ev('[...document.querySelectorAll("#sec-life .dl-files a")].length')===2 && await ev('[...document.querySelectorAll("a")].some(a=>/applytosem\\.org/.test(a.href))'));
await go('#/program/torah-tech');
ok('Torah Tech is now "The Opportunity Year" at the same link', /The Opportunity Year/.test(await txt('#app h1')) && /Torah Tech/.test(await txt('#app')));
await go('#/browse'); await ev('localStorage.clear(); location.reload(); true'); await sleep(1500); await ev(`(()=>{const s=document.querySelector("[data-act=search]"); s.value="torah tech"; s.dispatchEvent(new Event("input",{bubbles:true})); return true})()`); await sleep(400);
ok('searching "torah tech" still finds it', [...await ev('[...document.querySelectorAll(".bcard")].map(c=>c.dataset.href)')].includes('#/program/torah-tech'));
await ev('localStorage.clear(); true');
await vp(390,900); await go('#/program/aardvark'); await ev('document.getElementById("sec-tracks").scrollIntoView(); true'); await sleep(200); await shot('y-mobile');
ok('no JS errors', errs.length===0); if(errs.length) console.log(errs);
console.log(out.join('\n')); process.exit(0);
