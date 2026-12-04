// Getting students into their groups: the "Are you in a youth group?" card on Results, Saved and Community,
// "students from your group" on program pages, invite links (kept through signing in), and "I'm not in a group".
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
  if (d.method==='Page.javascriptDialogOpening') { out.push('FAIL unexpected dialog: '+d.params.message); cmd('Page.handleJavaScriptDialog',{accept:true}); }
};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>(await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value;
const nav=async u=>{ await cmd('Page.navigate',{url:'about:blank'}); await sleep(100); await cmd('Page.navigate',{url:u}); await sleep(1200); };
const go=async h=>{ await ev(`location.hash=${JSON.stringify(h)}; true`); await sleep(600); };
const shot=async(n,w=1280,h=900)=>{ await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<500}); await sleep(300); const r=await cmd('Page.captureScreenshot',{format:'png'}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64')); };
const out=[]; const ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);
const T=(name)=>ev(`JSON.parse(localStorage.getItem('mock:t:${name}')||'[]')`);
const text=(sel='#app')=>ev(`(document.querySelector(${JSON.stringify(sel)})||{}).innerText||''`);
const has=(sel)=>ev(`!!document.querySelector(${JSON.stringify(sel)})`);
const click=async(sel,wait=500)=>{ const r=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return false; e.click(); return true})()`); await sleep(wait); return r; };
const row=()=>ev(`(JSON.parse(localStorage.getItem('mock:rows')||'{}')['uid-me']||{}).state||{}`);
await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Fetch.enable',{patterns:[{urlPattern:'*supabase-js*'}]});
await cmd('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});

// uid-me has taken the quiz and saved Aardvark, but isn't in any group. Maya (BBYO) and Eli (NCSY) share Aardvark.
const SESSION = { access_token:'tok-uid-me', user:{ id:'uid-me', email:'me@x', user_metadata:{ name:'Noa Levi' } } };
const seed = {
  'mock:users': { 'me@x': { id:'uid-me', email:'me@x', password:'gapyear2027', confirmed:true, user_metadata:{ name:'Noa Levi' } } },
  'mock:session': SESSION,
  'mock:rows': { 'uid-me': { state: { saved:{ aardvark:1 }, colleges:[], p:{}, filters:{}, tour:'done', quiz:{ v:3, step:0, done:true, answers:{ deal:{}, prefs:{ academics:{ want:4, weight:2 } }, field:[], city:[] } } }, updated_at:'2026-01-01T00:00:00.000Z' } },
  'mock:t:profiles': [
    { user_id:'uid-b', display_name:'Maya K.', school:'Gann Academy', grad_year:2027, visible:true, share_list:true },
    { user_id:'uid-d', display_name:'Eli R.', school:'Ramaz', grad_year:2028, visible:true, share_list:true },
  ],
  'mock:t:org_members': [ { user_id:'uid-b', org_id:'bbyo' }, { user_id:'uid-d', org_id:'ncsy' } ],
  'mock:t:program_interest': [ { user_id:'uid-b', program_id:'aardvark' }, { user_id:'uid-d', program_id:'aardvark' } ],
};
await nav(B+'/login'); await ev(`localStorage.clear(); ${Object.entries(seed).map(([k,v])=>`localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(JSON.stringify(v))});`).join('')} true`);

// --- The card on Results and Saved
await nav(B+'/#/results'); await sleep(500);
ok('Results shows "Are you in a youth group?"', await has('.results .group-nudge') && /Are you in a youth group or Jewish day school\?/.test(await text('.group-nudge')));
ok('… it says joining is private until your profile is on', /doesn.t show you to anyone until you turn on your profile/.test(await text('.group-nudge')));
const tiles = await ev(`[...document.querySelectorAll('.group-nudge .gn-tile')].map(t=>t.dataset.id)`);
ok('… with the youth movements as tap-to-join tiles (BBYO first)', tiles[0]==='bbyo' && tiles.length >= 10 && await ev(`window.GYF_ORGS.orgs.filter(o=>o.kind==='movement').every(o=>${JSON.stringify(tiles)}.includes(o.id))`));
ok('… plus "More organizations", "My group isn\'t listed" and "I\'m not in a group"', /More organizations/.test(await text('.gn-foot')) && /My group isn.t listed/.test(await text('.gn-foot')) && /I.m not in a group/.test(await text('.gn-foot')));
ok('… with "Youth groups" and "Schools" tabs, Youth groups on', await ev(`[...document.querySelectorAll('.gn-tab')].map(b=>b.textContent+':'+b.getAttribute('aria-pressed')).join()`)==='Youth groups:true,Schools:false');
ok('… and a close button', await has('.group-nudge .gn-x[data-act=comm-nudge-off]'));
await shot('nudge-results');
ok('the row has ‹ › arrows: ‹ off at the start, › pages along', await ev(`document.querySelector('.gn-arrow.prev').disabled && !document.querySelector('.gn-arrow.next').disabled`));
await click('.gn-arrow.next', 900);
ok('… › scrolled the row, and ‹ is on now', await ev(`document.querySelector('.gn-tiles').scrollLeft > 100 && !document.querySelector('.gn-arrow.prev').disabled`));
await click('.gn-tab[data-id=school]', 600); await shot('nudge-schools');
ok('"Schools" shows the day schools (Gann among them), and the row starts at the beginning again', await ev(`document.querySelector('.gn-tab[data-id=school]').getAttribute('aria-pressed')==='true' && document.querySelectorAll('.gn-tile').length>=60 && !!document.querySelector('.gn-tile[data-id=gann]') && !document.querySelector('.gn-tile[data-id=bbyo]') && document.querySelector('.gn-tiles').scrollLeft < 7`));
await click('.gn-tab[data-id=movement]', 600);
ok('… and "Youth groups" goes back', await has('.gn-tile[data-id=bbyo]'));
await go('#/my-list');
ok('Saved shows the card too', await has('.list-page .group-nudge'));
await go('#/program/aardvark'); await sleep(400);
ok('program page: a one-line "Join yours" hint for students in no group', /In a youth group\? Join yours/.test(await text('#comm-card')) && !(await has('#comm-card .comm-mates')));

// --- Join from the card
await go('#/results');
await click('.group-nudge .gn-tile[data-id=bbyo]', 700);
ok('tapping BBYO joins it', (await T('org_members')).some(m=>m.user_id==='uid-me' && m.org_id==='bbyo'));
ok('… the tile shows Joined', await ev(`document.querySelector('.gn-tile[data-id=bbyo]').getAttribute('aria-pressed')`)==='true' && await has('.gn-tile[data-id=bbyo] .gn-check'));
ok('… the card says you joined and how to be seen', /You joined BBYO/.test(await text('.group-nudge')) && /make a profile/.test(await text('.group-nudge')) && /See who else is in BBYO/.test(await text('.group-nudge')));
await shot('nudge-joined');
await go('#/program/aardvark'); await sleep(400);
const card = await text('#comm-card');
ok('program page: "1 student from BBYO" and Maya listed first', /1 student from BBYO/.test(card) && await ev(`document.querySelector('#comm-card .people .person strong').textContent`)==='Maya K.');
ok('… and no join hint now', !/Join yours/.test(card));
await ev(`document.getElementById('comm-card').scrollIntoView({block:'center'}); true`); await shot('program-mates');
await go('#/results');
await click('.group-nudge [data-act=comm-nudge-done]', 500);
ok('"Done" puts the card away', !(await has('.group-nudge')));
await go('#/my-list');
ok('students in a group don\'t see the card on Saved', !(await has('.group-nudge')));

// --- Invites
await go('#/community/org/bbyo');
ok('group page: members get an "Invite friends" button', /Invite friends/.test(await text('.school-head .actions')));
await ev(`window.__copied=''; navigator.clipboard.writeText=(u)=>{ window.__copied=u; return Promise.resolve(); }; true`);
await click('.school-head .comm-invite', 400);
ok('the invite link opens BBYO and carries ?invite=bbyo', await ev(`window.__copied`)===B+'/?invite=bbyo#/community/org/bbyo');
ok('… and the button says the link was copied', await ev(`document.querySelector('.school-head .comm-invite').classList.contains('copied')`));
await go('#/community');
ok('Community: "Students in your groups" has "Invite friends from BBYO"', /Invite friends from BBYO/.test(await text('.sections')));

// Opening an invite link while signed out: the login page, then that group's page once signed in.
await ev(`localStorage.removeItem('mock:session'); true`);
await nav(B+'/?invite=ncsy#/community/org/ncsy');
ok('signed out: an invite link goes to log in', await ev(`location.pathname`)==='/login');
ok('… and remembers the group', await ev(`(JSON.parse(localStorage.getItem('gyf:invite')||'{}')).id`)==='ncsy');
await ev(`localStorage.setItem('mock:session', ${JSON.stringify(JSON.stringify(SESSION))}); true`);
await nav(B+'/'); await sleep(400);
ok('after signing in, it lands on NCSY\'s page (address without ?invite)', await ev(`location.hash`)==='#/community/org/ncsy' && await ev(`location.search`)==='');
await go('#/results');
ok('the card comes back for the invited group, NCSY first and marked Invited', await has('.group-nudge') && await ev(`document.querySelector('.gn-tile').dataset.id`)==='ncsy' && /Invited/i.test(await text('.gn-tile[data-id=ncsy]')) && /You were invited to join NCSY/.test(await text('.group-nudge')));
await shot('nudge-invited');
await click('.gn-tile[data-id=ncsy]', 700);
ok('joining the invited group uses up the invite', (await T('org_members')).some(m=>m.user_id==='uid-me' && m.org_id==='ncsy') && !(await ev(`localStorage.getItem('gyf:invite')`)));
await nav(B+'/'); await sleep(300);
ok('… and doesn\'t redirect again', await ev(`location.hash`)!=='#/community/org/ncsy');

// --- "I'm not in a group", for good (in the account), with Undo
await ev(`localStorage.setItem('mock:t:org_members', JSON.stringify(JSON.parse(localStorage.getItem('mock:t:org_members')).filter(m=>m.user_id!=='uid-me'))); true`);
await nav(B+'/#/results'); await sleep(500);
ok('out of every group again: the card is back', await has('.group-nudge'));
await click('.group-nudge .gn-foot [data-act=comm-nudge-off]', 900);
ok('"I\'m not in a group" hides it and offers Undo', !(await has('.group-nudge')) && /join a group any time from Community/.test(await ev(`(document.querySelector('.undo-toast')||{}).innerText||''`)));
ok('… and the choice is saved to the account', (await row()).groupNudge==='off');
await click('.undo-toast .ut-undo', 700);
ok('Undo brings it back', await has('.group-nudge') && (await row()).groupNudge===undefined);
await click('.group-nudge .gn-x', 900);
await nav(B+'/#/my-list'); await sleep(400);
ok('hidden on every page after a reload', !(await has('.group-nudge')));
await go('#/program/aardvark'); await sleep(400);
ok('… including the program page hint', !/Join yours/.test(await text('#comm-card')));
await go('#/community');
ok('Community still lists every organization to join', await ev(`document.querySelectorAll('.org-tile').length`) === await ev(`window.GYF_ORGS.orgs.length`) && !(await has('.group-nudge')));

// --- "My group isn't listed" without a profile: Community, with a note to make one first
await ev(`(() => { const r = JSON.parse(localStorage.getItem('mock:rows')); delete r['uid-me'].state.groupNudge; localStorage.setItem('mock:rows', JSON.stringify(r)); return true; })()`);
await nav(B+'/#/results'); await sleep(500);
await click('.group-nudge [data-act=comm-group-start]', 900);
ok('"My group isn\'t listed" goes to Community and asks for a profile first', await ev(`location.hash`)==='#/community' && /Make a profile first/.test(await text('#comm-profile')));
ok('… scrolled to the profile form', await ev(`(() => { const r = document.getElementById('comm-profile').getBoundingClientRect(); return r.top >= -2 && r.top < innerHeight / 2; })()`));
await ev(`document.getElementById('cp-name').value='Noa L.'; true`); await click('[data-act=comm-save]', 600);
await go('#/results');
await click('.group-nudge [data-act=comm-group-start]', 900);
ok('with a profile it opens the "create a group" form', await has('#cg-name') && await ev(`(() => { const r = document.getElementById('student-groups').getBoundingClientRect(); return r.top >= -2 && r.top < innerHeight / 2; })()`));
await go('#/results');
await click('.group-nudge [data-act=comm-goto][data-id=orgs]', 900);
ok('"More organizations" scrolls to the full list', await ev(`(() => { const r = document.getElementById('orgs').getBoundingClientRect(); return r.top >= -2 && r.top < innerHeight / 2; })()`));

// --- Phone
await go('#/results'); await sleep(300);
await shot('nudge-phone', 390, 844);
ok('phone: the card fits without sideways scrolling', await ev(`document.documentElement.scrollWidth <= 390`) && await ev(`document.querySelector('.group-nudge').getBoundingClientRect().right <= 390`));
await ev(`document.querySelector('.group-nudge').scrollIntoView(); true`); await shot('nudge-phone-card', 390, 844);

ok('no script errors', !errs.length);
if (errs.length) out.push('   ' + errs.join('\n   '));
console.log(out.join('\n'));
process.exit(0);
