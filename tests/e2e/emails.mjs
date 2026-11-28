// Account menu › Deadline emails switch (public/js/emails.js, email_prefs table).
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
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});
await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
const fill=(o)=>ev(Object.entries(o).map(([k,v])=>`document.getElementById('${k}').value=${JSON.stringify(v)};`).join('')+'true');
const submit=async()=>{ await ev(`document.getElementById('auth-form').requestSubmit(); true`); await sleep(1100); };
const sw=()=>ev(`(()=>{const b=document.getElementById('acct-emails'); return {hidden:b.hidden, pressed:b.getAttribute('aria-pressed'), text:b.querySelector('.acct-state').textContent};})()`);
const prefs=()=>ev(`JSON.parse(localStorage.getItem('mock:t:email_prefs')||'[]')`);

await nav(B+'/'); await ev('localStorage.clear(); true'); await nav(B+'/login');
await ev(`document.querySelector('[data-mode=signup]').click(); true`);
await fill({name:'Noa Levi',email:'noa@example.com',password:'gapyear2027'}); await submit();
await sleep(400);
let s = await sw();
ok('signed in: Deadline emails shows in the account menu, Off '+JSON.stringify(s), !s.hidden && s.pressed==='false' && s.text==='Off');
await ev(`document.getElementById('account').open=true; document.getElementById('acct-emails').click(); true`); await sleep(500);
s = await sw(); let rows = await prefs();
ok('click turns it On and saves it for this student '+JSON.stringify(rows), s.pressed==='true' && s.text==='On' && rows.length===1 && rows[0].reminders===true && rows[0].user_id===await ev(`JSON.parse(localStorage.getItem('mock:session')).user.id`));
await nav('about:blank'); await nav(B+'/#/browse'); await sleep(400);
s = await sw();
ok('reload: still On', s.pressed==='true' && s.text==='On');
await ev(`document.getElementById('acct-emails').click(); true`); await sleep(500);
s = await sw(); rows = await prefs();
ok('click again turns it Off', s.pressed==='false' && rows.length===1 && rows[0].reminders===false);
await ev(`localStorage.setItem('mock:notable','1'); true`); await nav('about:blank'); await nav(B+'/#/colleges'); await sleep(400);
ok('table missing: switch stays hidden', (await sw()).hidden===true);
ok('no JS errors', errs.length===0); if(errs.length) console.log(errs.slice(0,5));
console.log(out.join('\n')); ws.close(); process.exit(0);
