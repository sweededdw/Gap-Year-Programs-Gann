// Quiz designer (admin page › Quiz): presets, dragging questions between screens, checks, wording, preview
// in this tab only, publishing to site_settings, and students then getting the published quiz.
import { readFileSync, writeFileSync } from 'node:fs';
const OUT = process.argv[2], B = 'http://localhost:3124', MOCK = readFileSync(new URL('../mock-supabase.js', import.meta.url), 'utf8');
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[];
const cmd=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});
ws.onmessage = async m => { const d=JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method==='Fetch.requestPaused') cmd('Fetch.fulfillRequest',{requestId:d.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(MOCK).toString('base64')});
  if (d.method==='Page.javascriptDialogOpening') { console.log('FAIL unexpected dialog: ' + d.params.message.slice(0,80)); cmd('Page.handleJavaScriptDialog',{accept:true}); }
  if (d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>{ const r=await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}); if (r.result?.exceptionDetails) console.log('eval error:', e.slice(0,80), r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
const nav=async u=>{ await cmd('Page.navigate',{url:'about:blank'}); await sleep(80); await cmd('Page.navigate',{url:u}); await sleep(1300); };
const vp=(w,h)=>cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<500});
const shot=async(n)=>{ const r=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}); writeFileSync(`${OUT}/${n}.png`,Buffer.from(r.result.data,'base64')); };
const ok=(n,c)=>console.log((c?'PASS ':'FAIL ')+n);
const text=(sel)=>ev(`(document.querySelector(${JSON.stringify(sel)})||{}).textContent||''`);
const click=async(sel,wait=300)=>{ const r=await ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}); if(!b) return false; b.click(); return true})()`); if(!r) console.log('not found:', sel); await sleep(wait); };
const draft=()=>ev(`JSON.parse(localStorage.getItem('gyf:quiz-draft')||'null')`);
const stepOf=(d,qid)=>d.steps.findIndex(s=>s.items.some(it=>it.id===qid));
const checks=()=>ev(`[...document.querySelectorAll('.qd-checks li')].map(l=>(l.classList.contains('pass')?'+':'-')+l.querySelector('strong').textContent)`);
// A real pointer drag: press on one element, move in steps, release over another.
async function drag(fromSel, toSel, where='top') {
  const pts = await ev(`(()=>{const a=document.querySelector(${JSON.stringify(fromSel)}), b=document.querySelector(${JSON.stringify(toSel)}); if(!a||!b) return null; a.scrollIntoView({block:'center'}); const r=a.getBoundingClientRect(), t=b.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2, t.left+t.width/2, ${where==='top'?'t.top+4':'t.top+t.height-4'}]})()`);
  if (!pts) { console.log('drag: not found', fromSel, toSel); return; }
  const [x0,y0,x1,y1] = pts;
  await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:x0,y:y0});
  await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:x0,y:y0,button:'left',clickCount:1,buttons:1});
  for (let i=1;i<=12;i++) { await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:x0+(x1-x0)*i/12,y:y0+(y1-y0)*i/12,button:'left',buttons:1}); await sleep(16); }
  await sleep(60);
  await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:x1,y:y1,button:'left',clickCount:1,buttons:0});
  await sleep(300);
}

await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});
await vp(1440,1000);

// --- sign up, become an admin, open the Quiz tab ---
await nav(B+'/login'); await ev('localStorage.clear(); sessionStorage.clear(); true');
await nav(B+'/login?mode=signup');
await ev(`document.getElementById('name').value='Admin'; document.getElementById('email').value='a@example.com'; document.getElementById('password').value='admin-pass-1'; document.getElementById('auth-form').requestSubmit(); true`); await sleep(1300);
await ev(`localStorage.setItem('mock:admin','1'); true`);
await nav(B+'/#/admin/quiz'); await sleep(600);
ok('admin page has a Quiz tab that opens the designer', /Quiz/.test(await text('.admin .tabs')) && !!(await ev(`!!document.querySelector('.qd .qd-board')`)));
ok('5 ready-made layouts; "Wide open" (the default) is the one in use', await ev(`document.querySelectorAll('.qd-preset').length`)===5 && /Wide open/.test(await text('.qd-preset.on')));
ok('3 screens plus Not asked, every question on a card once', await ev(`document.querySelectorAll('.qd-col:not(.qd-off)').length`)===3 && await ev(`(()=>{const ids=[...document.querySelectorAll('.qd-card')].map(c=>c.dataset.id); return ids.length===15 && new Set(ids).size===15})()`));
ok('nothing published yet: says the live quiz is the built-in one', /built-in layout/.test(await text('.qd-status')) && /Same as the live quiz/.test(await text('.qd-status')));
const c0 = await checks();
ok('the default passes every check ' + JSON.stringify(c0), c0.length===4 && c0.every(c=>c[0]==='+'));
await shot('qd-default');

// --- drag the budget onto the first screen: the check flags it; Undo puts it back ---
await drag('.qd-card[data-id="budget"]', '.qd-col[data-col="0"] .qd-list[data-fold="0"] .qd-card');
let d = await draft();
ok('dragging the budget card to the top of screen 1 moves it there', d && stepOf(d,'budget')===0 && d.steps[0].items[0].id==='budget');
ok('… the "Budget is on the last screen" check now warns', (await checks()).some(c=>c==='-Budget is on the last screen'));
ok('… and the draft is marked Not published', /Not published/.test(await text('.qd-status')));
await click('[data-qd=undo]');
d = await draft();
ok('Undo puts it back on screen 3', stepOf(d,'budget')===2 && (await checks()).every(c=>c[0]==='+'));
// Drag a question into a screen's "Optional" box, and one into Not asked.
await drag('.qd-card[data-id="gender"]', '.qd-col[data-col="1"] .qd-list[data-fold="1"]');
d = await draft();
ok('dropping Setting in the "Optional" box folds it', d.steps[1].items.find(it=>it.id==='gender').fold===true);
await drag('.qd-card[data-id="must"]', '.qd-off .qd-list');
d = await draft();
ok('dropping Must-haves in Not asked leaves it out', d.off.includes('must') && stepOf(d,'must')<0);
ok('"What matters" rows can\'t be folded away', await (async()=>{ await drag('.qd-card[data-id="pref:social"]', '.qd-col[data-col="0"] .qd-list[data-fold="1"]'); const x=await draft(); return x.steps[0].items.find(it=>it.id==='pref:social').fold===false; })());

// --- presets ---
await click('.qd-preset[data-id="classic"]');
const cc = await checks();
ok('"Basics first" fails the advice checks ' + JSON.stringify(cc), cc.filter(c=>c[0]==='-').length>=3 && cc.includes('-Interests come before community labels'));
await click('.qd-preset[data-id="one"]');
ok('"One at a time" has a screen per question (9)', await ev(`document.querySelectorAll('.qd-col:not(.qd-off)').length`)===9);
await click('.qd-preset[data-id="interests"]');
ok('"Interests only" leaves community and budget out', (await draft()).off.includes('orientation') && (await draft()).off.includes('budget'));
await click('.qd-preset[data-id="wide"]');
ok('back to "Wide open"', /Wide open/.test(await text('.qd-preset.on')));
await drag('.qd-card[data-id="must"]', '.qd-off .qd-list');
ok('… and Must-haves out again', (await draft()).off.includes('must'));

// --- screens and wording ---
await click('[data-qd=add-step]');
ok('Add a screen adds an empty one, and the checks say so', await ev(`document.querySelectorAll('.qd-col:not(.qd-off)').length`)===4 && (await checks()).some(c=>/empty/.test(c)));
await drag('.qd-card[data-id="budget"]', '.qd-col[data-col="3"] .qd-list[data-fold="0"]');
ok('dragging into the new screen works', stepOf(await draft(),'budget')===3);
await ev(`(()=>{const i=document.querySelector('[data-qd-title="3"]'); i.focus(); i.value='Last thing: cost'; i.dispatchEvent(new Event('input',{bubbles:true})); return true})()`);
ok('screen headlines can be renamed (typing keeps focus)', (await draft()).steps[3].title==='Last thing: cost' && await ev(`document.activeElement && document.activeElement.dataset.qdTitle==='3'`));
await ev(`(()=>{const t=document.querySelector('[data-qd-intro="text"]'); t.value='Is there room for me? Yes. You don’t need to belong to any Jewish community to start.'; t.dispatchEvent(new Event('input',{bubbles:true})); t.dispatchEvent(new Event('change',{bubbles:true})); return true})()`);
await click('.qd-card[data-id="orientation"] [data-qd=edit]');
ok('Edit opens the wording and a Move to menu', !!(await ev(`!!document.querySelector('.qd-card[data-id="orientation"] .qd-panel [data-qd-text="q"]') && !!document.querySelector('[data-qd-move="orientation"]')`)));
await ev(`(()=>{const t=document.querySelector('[data-qd-text="q"][data-id="orientation"]'); t.value='Any communities you feel at home in?'; t.dispatchEvent(new Event('input',{bubbles:true})); t.dispatchEvent(new Event('change',{bubbles:true})); return true})()`);
ok('rewording shows on the card', /Any communities you feel at home in\?/.test(await text('.qd-card[data-id="orientation"] .qd-card-q')));
await ev(`(()=>{const s=document.querySelector('[data-qd-move="city"]'); if(!s){ document.querySelector('.qd-card[data-id="city"] [data-qd=edit]').click(); } return true})()`); await sleep(200);
await ev(`(()=>{const s=document.querySelector('[data-qd-move="city"]'); s.value='0'; s.dispatchEvent(new Event('change',{bubbles:true})); return true})()`); await sleep(200);
ok('Move to (no mouse needed) moves a question to another screen', stepOf(await draft(),'city')===0);
await ev(`(()=>{const s=document.querySelector('[data-qd-move="city"]'); s.value='1'; s.dispatchEvent(new Event('change',{bubbles:true})); return true})()`); await sleep(200);
await click('.qd-card[data-id="city"] [data-qd=up]');
ok('Up moves it within its screen', (await draft()).steps[1].items.findIndex(it=>it.id==='city') < (await draft()).steps[1].items.length-1);
const json = await ev(`JSON.parse(document.querySelector('[data-qd-json]').value)`);
ok('the layout is shown as text to copy', json.steps.length===4 && json.text.orientation.q==='Any communities you feel at home in?');
await shot('qd-edited');

// --- preview: this tab only, the admin's own answers untouched ---
await ev(`(()=>{const s=JSON.parse(localStorage.getItem('gyf:v1')||'{}'); return true})()`);
const ownQuiz = () => ev(`(()=>{const k=Object.keys(localStorage).find(k=>k.indexOf('gyf:v1')===0); const q=(JSON.parse(localStorage.getItem(k))||{}).quiz; return JSON.stringify(q && q.answers && q.answers.deal || {})})()`);
const ownBefore = await ownQuiz();
await click('[data-qd=preview]', 700);
ok('Preview opens the quiz with a "previewing" bar', (await ev('location.hash'))==='#/start' && /Previewing your draft/.test(await text('.quiz-preview-bar')));
ok('… showing the new welcome line', /Is there room for me\? Yes/.test(await text('.quiz-welcome')));
await click('[data-act=quiz-next]', 400);
ok('… and the draft\'s 4 screens', await ev(`document.querySelectorAll('.quiz-dots span').length`)===4);
await click('[data-act=quiz-next]', 300); await click('[data-act=quiz-next]', 300);
ok('… with the reworded community question, and no Must-haves anywhere', /Any communities you feel at home in\?/.test(await text('.quiz')) && !(await ev(`!!document.querySelector('[data-key=must]')`)));
await click('[data-act=deal-pick][data-key=orientation][data-value=reform]', 300);
await click('[data-act=quiz-next]', 300);
ok('… the screen you named comes last', /Last thing: cost/.test(await text('.quiz h1')) && !!(await ev(`!!document.querySelector('[data-act=quiz-finish]')`)));
const ownAfter = await ownQuiz();
ok('previewing leaves your own quiz answers alone (the pick went to the preview) ' + ownBefore + ' / ' + ownAfter, ownBefore===ownAfter && !/reform/.test(ownAfter) && /reform/.test(await ev(`sessionStorage.getItem('gyf:quiz-preview')`)));
await click('[data-act=quiz-preview-end]', 700);
ok('End preview goes back to the designer, with the draft kept', (await ev('location.hash'))==='#/admin/quiz' && (await draft()).steps.length===4 && !(await ev(`!!sessionStorage.getItem('gyf:quiz-preview')`)));

// --- publish ---
await click('[data-qd=publish]', 700);
const rows = await ev(`JSON.parse(localStorage.getItem('mock:t:site_settings')||'[]')`);
ok('Publish saves the layout to site_settings (id quiz)', rows.length===1 && rows[0].id==='quiz' && rows[0].data.steps.length===4 && rows[0].data.off.includes('must'));
ok('… says so, and the draft now matches the live quiz', /Published/.test(await text('.qd .callout')) && /Same as the live quiz/.test(await text('.qd-status')) && /published/.test(await text('.qd-status')));
await click('.qd-preset[data-id="quick"]'); await click('[data-qd=publish]', 700);
ok('publishing again keeps the earlier layout in history', (await ev(`JSON.parse(localStorage.getItem('mock:t:content_history')||'[]').filter(h=>h.table_name==='site_settings').length`))===1);
await click('[data-qd=undo]'); await click('[data-qd=publish]', 700);
await vp(390, 900); await sleep(300); await shot('qd-phone'); await vp(1440, 1000);

// --- a student gets the published quiz ---
await ev(`localStorage.removeItem('mock:admin'); localStorage.removeItem('mock:session'); sessionStorage.clear(); true`);
await nav(B+'/login?mode=signup');
await ev(`document.getElementById('name').value='Student'; document.getElementById('email').value='s2@example.com'; document.getElementById('password').value='student-pass-2'; document.getElementById('auth-form').requestSubmit(); true`); await sleep(1300);
await nav(B+'/#/start'); await sleep(400);
ok('students get the published welcome line', /Is there room for me\? Yes/.test(await text('.quiz-welcome')));
await click('[data-act=quiz-next]', 400);
ok('… and its 4 screens, with Must-haves not asked', await ev(`document.querySelectorAll('.quiz-dots span').length`)===4 && /Last thing: cost/.test(await ev(`[...document.querySelectorAll('.quiz-dots em')].map(e=>e.textContent).join('|')`)));
const denied = await ev(`(async()=>{ const sb = await window.GYF_SB(); const r = await sb.from('site_settings').upsert({id:'quiz',data:{steps:[]}}); return r.error && r.error.code })()`);
ok('a student can\'t change the quiz layout (row-level security)', denied==='42501');
// An answer to a question the layout no longer asks doesn't filter anything.
// (A student's answers come from their account copy, so set them there.)
const filt = await ev(`(()=>{ const uid=JSON.parse(localStorage.getItem('mock:session')).user.id, r=JSON.parse(localStorage.getItem('mock:rows')||'{}'); r[uid]={ state:{ saved:{}, colleges:[], p:{}, filters:{}, tour:'done', quiz:{v:3,step:3,done:false,answers:{deal:{must:['credit']},prefs:{},field:[],city:[]}} }, updated_at:'2026-01-02T00:00:00.000Z' }; localStorage.setItem('mock:rows', JSON.stringify(r)); Object.keys(localStorage).filter(k=>k.indexOf('gyf:v1')===0).forEach(k=>localStorage.removeItem(k)); return true })()`);
await nav(B+'/#/start'); await sleep(400);
ok('(the old answers are loaded: on screen 3)', await ev(`[...document.querySelectorAll('.quiz-dots span')].findIndex(x=>x.classList.contains('now'))`)===2);
const cMust = await ev(`+document.querySelector('.live-count strong').textContent`);
ok(`an old Must-haves answer no longer filters (${cMust} programs)`, filt && cMust===await ev(`GYF_DATA.programs.filter(p=>p.type!=='mechina').length`));

const real = errs.filter(e=>!/boom-test/.test(e||''));
ok('no JS errors', real.length===0); if(real.length) console.log(real.slice(0,5));
ws.close(); process.exit(0);
