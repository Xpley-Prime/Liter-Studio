'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
async function exercise(p){
 await p.waitForFunction(()=>running&&rt.globals.индикатор);
 const state=()=>p.evaluate(()=>({alive:running,message:rt.globals.ошибка,length:rt.globals.буфер.length,rotation:rt.globals.индикатор.поворот,memory:rt.memoryUsage()}));
 const start=await state();
 await p.locator('#scene').click();
 for(let i=0;i<2;i++){
  await p.keyboard.press('e');
  await p.waitForFunction(()=>!running||rt.globals.ошибка!=='');
  const full=await state();
  assert.ok(full.alive);assert.match(full.message,/лимит памяти/);
  assert.equal(full.memory.limit,32*1024*1024);
  assert.ok(full.length>=13&&full.length<=15,JSON.stringify(full));
  assert.ok(full.memory.bytes>26*1024*1024&&full.memory.bytes<=full.memory.limit);
  await p.keyboard.press('q');
  await p.waitForFunction(()=>!rt.globals.буфер.length);
  const cleared=await state();
  assert.ok(cleared.alive&&cleared.rotation!==start.rotation&&cleared.memory.bytes<65536);
  console.log('E/Q',i+1,full.length,full.memory.bytes,cleared.memory.bytes);
 }
}
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-memory-'));
 let browser;
 try{
  browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
  const p=await browser.newPage({viewport:{width:1440,height:910}}),errors=[];
  p.setDefaultTimeout(9500);p.on('pageerror',err=>errors.push(err.message));
  p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.locator('#file').setInputFiles(path.resolve('EXAMPLES/SCRIPT_MEMORY.ter'));
  await p.waitForFunction(()=>!workspaceBusy12&&filename==='SCRIPT_MEMORY.ter');
  await p.locator('#run').click();await exercise(p);
  await p.evaluate(()=>document.exitPointerLock());await p.waitForFunction(()=>!document.pointerLockElement);
  await p.locator('#stop').click();
  await p.locator('[data-menu11="Файл"]').click();
  const next=p.waitForEvent('download');await p.locator('#exportGame').click();
  const file=path.join(tmp,'game.html');await (await next).saveAs(file);
  await p.goto(pathToFileURL(file).href);await p.locator('#gameStart').click();await exercise(p);
  assert.deepEqual(errors,[]);
  console.log('Script data limits and recovery PASS in Studio and exported HTML');
 }finally{await browser?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4})}
})().catch(err=>{console.error(err);process.exitCode=1});
