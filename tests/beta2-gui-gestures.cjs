'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const source=[
 'меню(да)',
 'предмет=гуи_панель("item",5,15,12,15,"красный")',
 'гуи_перетаскивание("item",да)',
 'слот=гуи_панель("slot",58,15,24,24,"синий")',
 'гуи_перетаскивание("slot",нет,да)',
 'клавиша2=гуи_кнопка("pad","Вторая",5,65,18,18)',
 'гуи_касание("pad","none")',
 'ярлык=гуи_кнопка("label","Внутри",25,25,50,50)',
 'гуи_родитель("label","slot")'
].join('\n');
async function exercise(page){
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const center=async name=>{
  const r=await page.locator('[data-widget="'+name+'"]').boundingBox();
  return {x:r.x+r.width/2,y:r.y+r.height/2};
 };
 const events=()=>page.evaluate(()=>engine.api.гуи_события());
 const position=()=>page.evaluate(()=>engine.api.гуи('item').х);
 const move=({x,y})=>page.mouse.move(x,y,{steps:4});
 const item=await center('item'),pad=await center('pad'),slot=await center('slot');
 await move(item);await page.mouse.down();await move({x:item.x+35,y:item.y});
 assert.ok(await position()>5);
 await touch('touchStart',[{...pad,id:1}]);await touch('touchCancel');
 const first=await events();
 assert.equal(first.filter(e=>e.имя==='pad'&&e.тип==='cancel').length,1);
 assert.equal(first.some(e=>e.имя==='item'&&e.тип==='cancel'),false,'secondary touch cancelled primary drag');
 assert.ok(await position()>5);
 await move(slot);await page.mouse.up();
 const dropped=await events();
 assert.deepEqual(dropped.filter(e=>e.тип==='drop').map(e=>[e.имя,e.источник]),[['slot','item']]);
 assert.equal(dropped.filter(e=>e.тип==='dragend'&&e.цель==='slot').length,1);
 // The destination may move during an animation without a pointermove.
 await page.evaluate(()=>{let o=engine.api.гуи('item');o.х=5;o.у=15;engine.render()});
 await move(item);await page.mouse.down();await move({x:slot.x,y:slot.y});
 const hovering=await events();assert.ok(hovering.some(e=>e.тип==='dragenter'&&e.имя==='slot'));
 await page.evaluate(()=>{engine.api.гуи('slot').у=64;engine.render()});
 await page.mouse.up();
 const moved=await events();
 assert.equal(moved.some(e=>e.тип==='drop'),false,'stale target received drop');
 assert.deepEqual(moved.filter(e=>e.тип==='dragend').map(e=>e.цель),['']);
 await page.evaluate(()=>{let o=engine.api.гуи('item');o.х=5;o.у=15;engine.render()});
 await move(item);await page.mouse.down();await move({x:item.x+35,y:item.y});
 await page.evaluate(()=>gamePauseReason63('native:background',true));
 assert.equal(await position(),5);
 await page.evaluate(()=>gamePauseReason63('native:background',false));
 await page.mouse.up();
 const paused=await events();
 assert.equal(paused.filter(e=>e.тип==='cancel'&&e.имя==='item').length,1);
 assert.ok(!paused.some(e=>e.тип==='dragend'||e.тип==='drop'));
 // Both pointers are actual emulated touches. Losing capture on the
 // second control must not roll back the first finger's drag.
 await page.evaluate(()=>{engine.api.гуи('slot').у=15;engine.render()});
 await events();
 await touch('touchStart',[{...item,id:1},{...pad,id:2}]);
 await touch('touchMove',[{x:item.x+32,y:item.y,id:1},{x:pad.x+2,y:pad.y,id:2}]);
 const active=await events();
 const second=active.find(e=>e.тип==='down'&&e.имя==='pad');
 assert.equal(second?.тип_указателя,'touch');
 await page.locator('[data-widget="pad"]').evaluate((el,id)=>{
  if(!el.hasPointerCapture(id))throw Error('Missing implicit touch capture');
  el.releasePointerCapture(id);
 },second.указатель);
 await touch('touchMove',[{...slot,id:1},{x:pad.x+5,y:pad.y,id:2}]);
 await touch('touchEnd');
 const two=await events();
 assert.equal(two.filter(e=>e.тип==='cancel'&&e.имя==='pad').length,1);
 assert.equal(two.filter(e=>e.тип==='drop'&&e.имя==='slot').length,1);
 assert.ok(!two.some(e=>e.тип==='cancel'&&e.имя==='item'));
 assert.ok(!two.some(e=>e.тип==='up'&&e.имя==='pad'));
 // A modal window takes input priority over a captured lower widget.
 await page.evaluate(()=>{let o=engine.api.гуи('item');o.х=5;o.у=15;engine.render()});
 await move(item);await page.mouse.down();await move(slot);
 await page.evaluate(()=>{
  const a=engine.api;
  a.гуи_контейнер('dialog',30,30,40,40);
  a.гуи_окно('dialog','Диалог',true,true);
  engine.render();
 });
 await page.mouse.up();
 const modal=await events();
 assert.equal(await position(),5);
 assert.equal(modal.filter(e=>e.тип==='cancel'&&e.имя==='item').length,1);
 assert.ok(!modal.some(e=>e.тип==='drop'||e.тип==='dragend'));
 await cdp.detach();
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const errors=[];
  const context=await browser.newContext({hasTouch:true,viewport:{width:1280,height:800}});
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  const p=await context.newPage();
  await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await p.waitForFunction(()=>typeof engine!=='undefined'&&engine);
  await p.evaluate(s=>{load(s,'gestures.ter');run()},source);
  await p.locator('[data-widget="item"]').waitFor({timeout:5000});
  const html=await p.evaluate(()=>gameHTML('web'));
  await exercise(p);
  const game=await context.newPage();
  await game.route('https://liter.invalid/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await game.goto('https://liter.invalid/index.html');
  await game.locator('#gameStart').click();
  await game.locator('[data-widget="item"]').waitFor({timeout:5000});
  await exercise(game);
  assert.deepEqual(errors,[]);
  console.log('Studio and HTML: independent pointers, nested slot drop, moving destination, background cancellation PASS');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
