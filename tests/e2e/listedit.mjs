// Saved list: your own order (drag the handle or use the arrow keys), sort by deadline or name, and
// select several programs to remove, with Undo. The order is kept after a reload.
import { writeFileSync } from 'node:fs';
const [SP, ROOT] = process.argv.slice(2); const B = 'file://' + ROOT + '/public/index.html';
let list; for (let i=0;i<40;i++){ try { list = await (await fetch('http://localhost:9342/json/list')).json(); break; } catch { await new Promise(r=>setTimeout(r,250)); } }
const ws = new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[];
const cmd=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}));});
ws.onmessage=m=>{const d=JSON.parse(m.data); if(d.id&&pend.has(d.id)){pend.get(d.id)(d);pend.delete(d.id);} if(d.method==='Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async e=>{ const r=await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}); if (r.result?.exceptionDetails) console.log('eval error:', e.slice(0,80), r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
const vp=(w,h)=>cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<500});
const shot=async n=>{const r=await cmd('Page.captureScreenshot',{format:'png'}); writeFileSync(`${SP}/${n}.png`,Buffer.from(r.result.data,'base64'));};
const ok=(n,c)=>console.log((c?'PASS ':'FAIL ')+n);
const order=()=>ev(`[...document.querySelectorAll('.list-table tbody tr')].map(r=>r.dataset.id).join(',')`);
const store=()=>ev(`JSON.parse(localStorage.getItem('gyf:v1'))`);
const IDS = ['year-course','aardvark','kivunim','hevruta','fzy-year-course'];
await cmd('Page.enable'); await cmd('Runtime.enable'); await vp(1280,900);
const open = async () => { await cmd('Page.navigate',{url:'about:blank'}); await sleep(80); await cmd('Page.navigate',{url:B+'#/my-list'}); await sleep(1300); };
await cmd('Page.navigate',{url:B}); await sleep(500);
await ev(`localStorage.setItem("gyf:v1", JSON.stringify({saved:${JSON.stringify(Object.fromEntries(IDS.map(i=>[i,true])))},colleges:[],p:{},filters:{},quiz:{v:3,done:true,step:0,answers:{}}})); true`);
await open();

ok('opens in your order (the order you saved them)', (await order())===IDS.join(','));
ok('a move handle on every row, an order menu and a Select button', await ev(`document.querySelectorAll('.list-table .grip').length`)===5 && await ev(`document.querySelector('[data-l=sort]').value`)==='mine' && /Select/.test(await ev(`document.querySelector('[data-l=select]').textContent`)));
await shot('l-list');

// Drag the first row down below the third.
const pt = (sel) => ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return {x:b.left+b.width/2, y:b.top+b.height/2}})()`);
const g = await pt('.list-table tbody tr:nth-child(1) .grip');
const t3 = await ev(`(()=>{const b=document.querySelector('.list-table tbody tr:nth-child(3)').getBoundingClientRect(); return b.top+b.height*0.8})()`);
await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:g.x,y:g.y});
await cmd('Input.dispatchMouseEvent',{type:'mousePressed',x:g.x,y:g.y,button:'left',clickCount:1});
ok('pressing the handle lifts the row', await ev(`document.querySelector('.list-table tbody tr:nth-child(1)').classList.contains('lifting')`));
let moving = false;
for (let i=1;i<=12;i++) { await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:g.x,y:g.y+(t3-g.y)*i/12,button:'left',buttons:1}); await sleep(20);
  moving = moving || await ev(`document.getAnimations().some(a=>a.effect && a.effect.target && a.effect.target.tagName==='TR' && a.transitionProperty==='transform')`); }
await sleep(60);
await cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:g.x,y:t3,button:'left',clickCount:1}); await sleep(300);
ok('dragging it down moves it below the third program ' + await order(), (await order())==='aardvark,kivunim,year-course,hevruta,fzy-year-course');
ok('the rows it passes slide into place (not a jump)', moving);
ok('the new order is saved', (await store()).listOrder.join(',')==='aardvark,kivunim,year-course,hevruta,fzy-year-course' && !(await ev(`!!document.querySelector('tr.lifting')`)));

// Keyboard: arrow keys on a handle.
await ev(`document.querySelector('.list-table tbody tr:nth-child(3) .grip').focus(); true`);
await cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38}); await cmd('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38}); await sleep(250);
ok('arrow up on a handle moves that program up one, and the handle keeps focus', (await order())==='aardvark,year-course,kivunim,hevruta,fzy-year-course' && await ev(`document.activeElement.closest('tr').dataset.id`)==='year-course');
ok('the move is announced for screen readers', /Moved to 2 of 5/.test(await ev(`document.getElementById('list-live').textContent`)));

// Order survives a reload.
await open();
ok('your order is kept after a reload', (await order())==='aardvark,year-course,kivunim,hevruta,fzy-year-course');

// Sort by name, then back.
await ev(`(()=>{const s=document.querySelector('[data-l=sort]'); s.value='name'; s.dispatchEvent(new Event('change',{bubbles:true})); return true})()`); await sleep(300);
const names = await ev(`[...document.querySelectorAll('.list-table tbody tr strong')].map(s=>s.textContent)`);
ok('sorting by name lists them A to Z, without move handles', JSON.stringify(names)===JSON.stringify([...names].sort((a,b)=>a.localeCompare(b))) && await ev(`document.querySelectorAll('.grip').length`)===0);
await ev(`(()=>{const s=document.querySelector('[data-l=sort]'); s.value='mine'; s.dispatchEvent(new Event('change',{bubbles:true})); return true})()`); await sleep(300);
ok('back to your order: the same order as before', (await order())==='aardvark,year-course,kivunim,hevruta,fzy-year-course');

// Select two and remove them, then undo.
await ev(`document.querySelector('[data-l=select]').click(); true`); await sleep(300);
ok('Select shows a checkbox per row and a select-all, and hides the handles', await ev(`document.querySelectorAll('[data-l=pick]').length`)===5 && await ev(`!!document.querySelector('[data-l=all]')`) && await ev(`document.querySelectorAll('.grip').length`)===0);
ok('with nothing picked, Remove is off', await ev(`document.querySelector('[data-l=remove]').disabled`));
await ev(`document.querySelector('[data-l=pick][data-id=kivunim]').click(); document.querySelector('[data-l=pick][data-id=fzy-year-course]').click(); true`); await sleep(150);
ok('picking two marks the rows and says "2 selected"', /2 selected/.test(await ev(`document.querySelector('.lb-count').textContent`)) && await ev(`document.querySelectorAll('tr.picked').length`)===2 && !(await ev(`document.querySelector('[data-l=remove]').disabled`)));
ok('select-all shows as partly checked', await ev(`document.querySelector('[data-l=all]').indeterminate`));
await shot('l-select');
await ev(`document.querySelector('[data-l=remove]').click(); true`); await sleep(400);
ok('Remove takes them off the list and leaves select mode', (await order())==='aardvark,year-course,hevruta' && !(await ev(`!!document.querySelector('[data-l=pick]')`)));
ok('they are no longer saved, and the Saved count drops', !(await store()).saved.kivunim && !(await store()).saved['fzy-year-course'] && await ev(`document.getElementById('saved-count').textContent`)==='3');
ok('an Undo note appears', /Removed 2 programs from Saved/.test(await ev(`(document.querySelector('.undo-toast')||{}).textContent||''`)));
await ev(`document.querySelector('.undo-toast .ut-undo').click(); true`); await sleep(400);
ok('Undo puts both back in their old places', (await order())==='aardvark,year-course,kivunim,hevruta,fzy-year-course' && await ev(`document.getElementById('saved-count').textContent`)==='5');

// Select all, then Cancel leaves everything.
await ev(`document.querySelector('[data-l=select]').click(); true`); await sleep(250);
await ev(`document.querySelector('[data-l=all]').click(); true`); await sleep(150);
ok('select-all picks every row', /5 selected/.test(await ev(`document.querySelector('.lb-count').textContent`)));
await ev(`document.querySelector('[data-l=cancel]').click(); true`); await sleep(250);
ok('Cancel removes nothing', (await order()).split(',').length===5 && await ev(`document.querySelectorAll('.grip').length`)===5);

// Removing the last ones shows the empty state.
await ev(`document.querySelector('[data-l=select]').click(); true`); await sleep(250);
await ev(`document.querySelector('[data-l=all]').click(); document.querySelector('[data-l=remove]').click(); true`); await sleep(400);
ok('removing everything shows the empty list', /Nothing saved yet/.test(await ev(`document.getElementById('app').textContent`)));
await ev(`document.querySelector('.undo-toast .ut-undo').click(); true`); await sleep(400);

// Phone: everything fits, the handle is a real touch target.
await vp(390,844); await open();
ok('phone: the page doesn\'t scroll sideways (the table scrolls in its card)', await ev(`document.documentElement.scrollWidth<=390`));
ok('phone: the handle is at least 32x40 and keeps touch gestures', await ev(`(()=>{const g=document.querySelector('.grip'), b=g.getBoundingClientRect(); return b.width>=32 && b.height>=40 && getComputedStyle(g).touchAction==='none'})()`));
await shot('l-phone');
ok('no JS errors', errs.length===0); if (errs.length) console.log(errs.slice(0,3).join('\n'));
process.exit(0);
