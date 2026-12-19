'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright-core'),fs=require('node:fs/promises'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-layers-')),errors=[];
 const code=await fs.readFile('EXAMPLES/GUI_LAYERS.ter','utf8');
 function listen(p){
  p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
 }
 async function scene(p,label){
  const node=name=>p.locator('[data-widget="'+name+'"]');
  await node('use').waitFor();
  const metrics=()=>node('use').evaluate(e=>{
   const c=e.querySelector('canvas'),s=document.querySelector('[data-widget="status"]');
   const region=document.createRange();region.selectNodeContents(s);
   return {size:c&&[c.width,c.height],pixels:c?.style.imageRendering,
    smooth:s.firstChild.nodeType===3&&region.getBoundingClientRect().width<s.getBoundingClientRect().width,
    font:c?.getContext('2d').font,ink:c?.getContext('2d').fillStyle}
  });
  const a=await metrics();
  console.log(label,JSON.stringify(a));
  assert.deepEqual(a.size,[150,45]);assert.equal(a.pixels,'pixelated');
  assert.equal(a.smooth,true);assert.match(a.font,/18px/);assert.equal(a.ink,'#ffe294');
  const box=await node('bag').boundingBox(),center=await node('use').boundingBox();
  assert.ok(Math.abs(center.x+center.width/2-box.x-box.width/2)<1);
  assert.ok(Math.abs(center.y+center.height/2-box.y-box.height/2)<1);
  const point=(x,y)=>[box.x+x*box.width,box.y+y*box.height];
  async function hit(x,y,wanted){
   const xy=point(x,y);
   const name=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-widget]')?.dataset.widget,xy);
   assert.equal(name,wanted,label+' '+x+','+y+' got '+name+' expected '+wanted);
   await p.mouse.click(...xy)
  }
  if(process.env.LITER_GUI_PROOF)await p.screenshot({path:path.join(process.env.LITER_GUI_PROOF,label+'.png')});
  await hit(.95,.5,'edge');await p.waitForFunction(()=>rt.globals.ввод===10);
  await hit(1.05,.5,'map');await p.waitForFunction(()=>rt.globals.ввод===11);
  await hit(.88,.22,'map');await p.waitForFunction(()=>rt.globals.ввод===12);
  await hit(.5,.5,'use');await node('yes').waitFor();
  assert.ok(await node('map').evaluate(e=>!!e.closest('[inert]')));
  await hit(1.18,.5,undefined);
  await hit(.5,.5,'yes');await node('yes').waitFor({state:'hidden'});
  assert.equal(await node('status').innerText(),'Здоровье 65 · В запасе 2');
  assert.equal(await p.evaluate(()=>rt.globals.ввод),12);
  await hit(.5,.5,'use');await node('yes').waitFor();
  await p.keyboard.press('Escape');await node('yes').waitFor({state:'hidden'});
  assert.equal(await p.evaluate(()=>rt.globals.запас),2);
  await p.evaluate(()=>{engine.api.гуи('use').ретро=false});
  await node('use').locator('canvas').waitFor({state:'detached'});
  assert.equal(await node('use').innerText(),'Аптечка');
  await p.evaluate(()=>{engine.api.гуи('use').ретро=true});
  await node('use').locator('canvas').waitFor();assert.deepEqual(await metrics(),a);
  // Change coordinate system and parent dimensions without recreating the button.
  await p.evaluate(()=>{
   const api=engine.api;
   api.гуи_единицы('use','%');
   Object.assign(api.гуи('use'),{ширина:80,высота:50});
   Object.assign(api.гуи('bag'),{ширина:60,высота:60});
   api.гуи_оформление('use',{рамка:0});
  });
  await p.waitForFunction(()=>document.querySelector('[data-widget="use"] canvas')?.width===288);
  const resized=await metrics();
  assert.deepEqual(resized.size,[288,101]);assert.match(resized.font,/11px/);
  assert.equal(resized.ink,'#ffffff');
  await node('use').click();await node('yes').waitFor();
  await node('yes').click();await p.waitForFunction(()=>rt.globals.запас===1);
  await node('use').click();await node('yes').waitFor();
  await node('yes').click();await p.waitForFunction(()=>rt.globals.запас===0);
  assert.equal(await node('use').getAttribute('aria-disabled'),'true');
  assert.equal(await node('use').getAttribute('aria-label'),'Пусто');
 }
 try{
  const p=await b.newPage({viewport:{width:1500,height:940}});listen(p);
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(src=>{load(src,'layers.ter');run()},code);
  await scene(p,'studio');
  await p.locator('#stop').click();await p.locator('[data-menu11="Файл"]').click();
  const d=p.waitForEvent('download');await p.locator('#exportGame').click();
  const file=path.join(dir,'layers.html');await (await d).saveAs(file);
  for(const [width,height,deviceScaleFactor] of [[1280,720,1],[1920,1080,1.25],[1024,768,1.5]]){
   const q=await b.newPage({viewport:{width,height},deviceScaleFactor});listen(q);
   await q.goto(pathToFileURL(file).href);await q.locator('#gameStart').click();
   await scene(q,'web-'+width);await q.close()
  }
  assert.deepEqual(errors,[]);console.log('PASS T20 HUD, inventory, clipping, mask, modal, reference size, styles and input')
 }finally{await b.close();await fs.rm(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
