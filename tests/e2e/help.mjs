// "We want your help!": program pages and colleges with missing details ask for them; what people send
// lands in the suggestions table (kind 'info') and on the admin page under Comments › Information.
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
const T=async(t)=>JSON.parse(await ev(`localStorage.getItem('mock:t:${t}')||'[]'`));
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});
await size(1280,900);

// ---- A guest on a program page with missing details
await nav(B+'/login'); await ev('localStorage.clear(); localStorage.setItem("gyf:guest","1"); true');
// The first program whose page has a "Know this?" link (a section that isn't published).
const pid = await (async () => { for (const id of ['aardvark','kivunim','hevruta','year-course','midreshet-lindenbaum']) { await nav(B+'/#/program/'+id, '!!document.getElementById("key-features")'); if (await has('.hb-ask')) return id; } return null; })();
ok('a program page with missing details has the box: ' + pid, !!pid && await has('.help-box[data-help-type="program"]'));
ok('it says "We want your help!" and asks for the information', /We want your help!/.test(await txt('.help-box h2')) && /If you have access to any of this information, please submit it here\./.test(await txt('.help-box .hb-head p')));
const missing = await ev(`[...document.querySelectorAll('.hb-missing li')].map(x=>x.textContent)`);
ok('it lists what is missing ' + JSON.stringify(missing.slice(0,4)), missing.length > 0 && missing.every((m) => m.length > 2));
ok('the form stays closed until you ask for it', await ev(`document.querySelector('.hb-form').hidden`));
const item = await ev(`document.querySelector('.hb-ask').dataset.item`);
await ev(`document.querySelector('.hb-ask').click(); true`); await sleep(500);
ok('"Know this?" in a section opens the form with that item ticked: ' + item, !(await ev(`document.querySelector('.hb-form').hidden`)) && await ev(`[...document.querySelectorAll('.hb-form input[name=item]:checked')].map(x=>x.value).join()`)===item);
await shot('help-program-form');
await ev(`document.querySelector('.hb-form [type=submit]').click(); true`); await sleep(300);
ok('sending it empty asks for the information first', /Write what you know/.test(await txt('.hb-note')) && (await T('suggestions')).length===0);
await ev(`(()=>{const f=document.querySelector('.hb-form'); f.info.value='The interview is a 20-minute Zoom call with the director.'; f.src.value='The admissions office told me'; f.contact.value='parent@example.com'; f.querySelector('[type=submit]').click(); return true})()`);
await until(`!!document.querySelector('.hb-done')`);
const r1 = (await T('suggestions'))[0] || {};
ok('it goes to the suggestions table as information about this program', r1.kind==='info' && r1.about_type==='program' && r1.about_id===pid && !!r1.about_name && r1.missing===item);
ok('with the message, its source and the reply email', /20-minute Zoom/.test(r1.message) && /Source: The admissions office told me/.test(r1.message) && r1.contact==='parent@example.com' && r1.page==='/#/program/'+pid);
ok('the box thanks you', /Thank you!/.test(await txt('.hb-done')));

// ---- Colleges
const nfName = await ev(`(()=>{const n=(window.GYF_COLLEGES.notFound||[])[0]; return typeof n==='string'?n:n&&n.name})()`);
const gapCol = await ev(`(window.GYF_COLLEGES.colleges.find(c=>!c.deadline)||{}).name`);
const search = async (q) => { await ev(`(()=>{const i=document.querySelector('[data-act=college-search]'); i.value=${JSON.stringify(q)}; i.dispatchEvent(new Event('input',{bubbles:true})); return true})()`); await sleep(600); };
await nav(B+'/#/colleges', '!!document.querySelector("[data-act=college-search]")');
await search(nfName);
ok('a college with no published policy asks for it: ' + nfName, await has('.nf-list .help-box.compact[data-help-type="college"]') && /We want your help!/.test(await txt('.nf-list .help-box h3')));
await search(gapCol);
ok('a college missing part of its policy asks inside "Full policy": ' + gapCol, await ev(`!!document.querySelector('.college-more .help-box.compact')`) && await ev(`[...document.querySelectorAll('.college-more .hb-item input')].some(x=>x.value==='Request-by date')`));
await ev(`document.querySelector('.college-more').open = true; document.querySelector('.college-more [data-help=open]').click(); true`); await sleep(300);
await ev(`(()=>{const f=document.querySelector('.college-more .hb-form'); f.querySelector('input[value="Request-by date"]').checked=true; f.info.value='Deferral requests are due May 1.'; f.querySelector('[type=submit]').click(); return true})()`);
await until(`!!document.querySelector('.college-more .hb-done')`);
const r2 = (await T('suggestions'))[1] || {};
ok('a college one goes in as information about that college', r2.kind==='info' && r2.about_type==='college' && r2.about_name===gapCol && r2.missing==='Request-by date');
await shot('help-college');

// ---- Student stories: alumni offer to talk to students
await nav(B+'/#/program/'+pid, '!!document.querySelector(".alumni-box")');
ok('"Did you do …?" sits right above Student stories, outside it', await ev(`(()=>{const b=document.querySelector('.alumni-box'); return !!b && b.nextElementSibling===document.querySelector('#sec-stories') && !b.closest('details')})()`) && /^Did you do /.test(await txt('.alumni-box h3')));
await ev(`(()=>{const d=document.querySelector('.alumni-box').closest('details'); if (d) d.open=true; return true})()`); await sleep(500);
await ev(`document.querySelector('.alumni-box [data-al=open]').click(); true`); await sleep(300);
ok('the alumni form opens on your name', await ev(`!document.querySelector('.alumni-box .al-form').hidden && document.activeElement && document.activeElement.name==='name'`));
await ev(`document.querySelector('.alumni-box [type=submit]').click(); true`); await sleep(300);
ok('sending it empty asks for your name', /Add your name/.test(await txt('.alumni-box .al-note')));
await ev(`(()=>{const f=document.querySelector('.alumni-box .al-form'); f.name.value='Dana K.'; f.year.value='2024–25'; f.contact.value='dana@example.com'; f.info.value='The tech track and the internship.'; f.querySelector('[type=submit]').click(); return true})()`); await sleep(300);
ok('it needs the OK to show your email', /Tick the box/.test(await txt('.alumni-box .al-note')));
await ev(`(()=>{const f=document.querySelector('.alumni-box .al-form'); f.ok.checked=true; f.querySelector('[type=submit]').click(); return true})()`);
await until(`!!document.querySelector('.alumni-box .al-done')`);
const ra = (await T('suggestions')).find(r=>r.kind==='alumni') || {};
ok('an alumni offer goes in for this program, with name, year and email', ra.about_type==='program' && ra.about_id===pid && /Name: Dana K\./.test(ra.message) && /When: 2024–25/.test(ra.message) && ra.contact==='dana@example.com');
ok('it thanks you, and nothing shows on the page until it is checked', /Thank you!/.test(await txt('.alumni-box .al-done')) && !/Dana K\./.test(await txt('#sec-stories .contacts')));

// ---- No server table: the same message opens as an email instead
await ev(`localStorage.setItem('mock:notable','1'); true`);
await nav(B+'/#/program/'+pid, '!!document.querySelector(".help-box")');
await ev(`(()=>{const b=document.querySelector('.help-box'); b.querySelector('[data-help=open]').click(); const f=b.querySelector('.hb-form'); f.info.value='Tuition is $28,000.'; f.querySelector('[type=submit]').click(); return true})()`);
await until(`/Send it by email instead/.test(document.querySelector('.hb-note')?.textContent||'')`);
ok('if it can’t be sent, it offers an email with the details filled in', await ev(`(()=>{const a=document.querySelector('.hb-note a'); return !!a && /^mailto:contact@myisraelgapyear\\.com/.test(a.href) && /Tuition%20is/.test(a.href)})()`));
await ev(`localStorage.removeItem('mock:notable'); true`);

// ---- Phones: the box fits
await size(390,800);
await nav(B+'/#/program/'+pid, '!!document.querySelector(".help-box")');
await ev(`document.querySelector('.help-box [data-help=open]').click(); document.querySelector('.help-box').scrollIntoView(); true`); await sleep(300);
ok('phone: no sideways scroll with the form open', await ev('document.documentElement.scrollWidth <= innerWidth'));
await shot('help-phone');
await size(1280,900);

// ---- Admin › Comments › Information
await ev(`(()=>{ const rows = JSON.parse(localStorage.getItem('mock:t:suggestions')||'[]');
  rows.push({ id: 900, created_at: '2026-11-29T10:00:00Z', kind: 'feature', message: 'A dark map', contact: null, page: '/#/contact' });
  rows.push({ id: 901, created_at: '2026-11-28T10:00:00Z', kind: 'other', message: 'Information for Tufts University (college). Missing: How to ask\\n\\nEmail admissions.', contact: null, page: '/#/colleges' });
  localStorage.setItem('mock:t:suggestions', JSON.stringify(rows));
  localStorage.setItem('mock:admin','1');
  localStorage.setItem('mock:users', JSON.stringify({ 'adm@x.com': { id: 'uid-a', email: 'adm@x.com', password: 'pw', confirmed: true, user_metadata: { name: 'Admin' } } }));
  localStorage.setItem('mock:session', JSON.stringify({ access_token: 'tok-uid-a', user: { id: 'uid-a', email: 'adm@x.com', user_metadata: { name: 'Admin' } } }));
  localStorage.removeItem('gyf:guest'); return true; })()`);
await nav(B+'/#/admin/comments', '!!document.querySelector(".admin")');
await until(`!!document.querySelector('.admin-info, .admin .subtabs')`);
ok('admin: the tab is called Comments', /Comments/.test(await txt('.admin .tabs a.active')));
ok('Comments opens on Information, with a count', /Information\s*3/.test(await txt('.admin .subtabs a.on')));
const infoRows = await ev(`[...document.querySelectorAll('.admin-info li')].map(li=>li.textContent)`);
ok('Information lists what people sent, program and college, newest first (and older plain ones) ' + infoRows.length, infoRows.length===3 && /Tufts University|Email admissions/.test(infoRows.join(' ')) && /20-minute Zoom/.test(infoRows.join(' ')));
ok('each shows what it fills in, and links to the page and the editor', await ev(`(()=>{const li=[...document.querySelectorAll('.admin-info li')].find(x=>/20-minute Zoom/.test(x.textContent)); return !!li && /Fills in/.test(li.textContent) && !!li.querySelector('a[href="#/program/${pid}"]') && !!li.querySelector('a[href="#/admin/programs/${pid}"]')})()`));
await shot('help-admin');
await nav(B+'/#/admin/suggestions', '!!document.querySelector(".admin")');
await until(`!!document.querySelector('.admin-ideas, .admin .subtabs')`);
ok('the old Suggestions link opens Comments › Suggestions, without the information', /Suggestions/.test(await txt('.admin .subtabs a.on')) && await ev(`document.querySelectorAll('.admin-ideas li').length`)===1 && /A dark map/.test(await txt('.admin-ideas')));
await ev(`(()=>{ location.hash = '#/admin/comments/information'; return true; })()`); await sleep(500);
const before = (await T('suggestions')).length;
await ev(`document.querySelector('.admin-info [data-adm=idea-del]').click(); true`); await sleep(500);
ok('admin can delete one', (await T('suggestions')).length===before-1 && await ev(`document.querySelectorAll('.admin-info li').length`)===2);
await ev(`(()=>{ location.hash = '#/admin/comments/alumni'; return true; })()`); await sleep(500);
ok('Comments › Alumni lists the offer, separate from Information', /Alumni\s*1/.test(await txt('.admin .subtabs a.on')) && /Dana K\./.test(await txt('.admin-info')) && /dana@example\.com/.test(await txt('.admin-info')));

ok('no page errors', errs.length===0);
if (errs.length) console.log(errs.join('\n'));
console.log(out.join('\n'));
process.exit(0);
