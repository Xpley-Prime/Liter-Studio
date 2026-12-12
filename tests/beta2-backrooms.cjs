'use strict';
// Supply the user's own .terproj as argv[2]. The project and exported copy stay local.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const widget=(p,id)=>p.locator('[data-widget="'+id+'"]');
const state=p=>p.evaluate(()=>({running,log:$('log').innerText.slice(-450),stage:rt?.globals.ИГРА?.режим,clock:rt?.globals.ИГРА?.время_игры,lights:rt?.globals.ЛАМПЫ?.length,objects:engine.count,mode:engine.mode,pos:engine.api.глаз(),widgets:[...document.querySelectorAll('[data-widget]')].map(e=>e.dataset.widget).slice(-12)}));
async function play(p){
 const t=Date.now();await widget(p,'старт').click({timeout:150000});console.log('Title + click ms',Date.now()-t);
 await p.waitForFunction(()=>!running||rt.globals.ИГРА?.режим==='игра'||$('log').innerText.includes('Ошибка'),null,{timeout:60000});
 const first=await state(p);console.log('Start',first);assert.equal(first.stage,'игра');
 if(!await p.evaluate(()=>document.pointerLockElement===scene))await p.locator('#scene').click();
 await p.keyboard.down('w');await p.waitForFunction(()=>!running||rt.globals.ИГРА.время_игры>.35,null,{timeout:30000});await p.keyboard.up('w');
 const end=await state(p);console.log('Walk',end);assert.ok(end.running&&end.clock>first.clock);assert.ok(Math.hypot(end.pos.х-first.pos.х,end.pos.з-first.pos.з)>.01);
 assert.ok(!end.log.includes('Ошибка'));await p.evaluate(()=>document.exitPointerLock())
}
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-br-')),browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 let p;try{
 const page=async()=>{const q=await browser.newPage({viewport:{width:1440,height:910}});q.setDefaultTimeout(15000);q.on('dialog',d=>{console.log('dialog',d.message().slice(0,180));d.accept()});q.on('pageerror',e=>console.error(e.message.slice(0,200)));return q};
 p=await page();await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 await p.locator('#projectFile').setInputFiles(path.resolve(process.argv[2]));await p.waitForFunction(()=>!workspaceBusy12&&code.value.includes('СЕТЬ_КАДР_НОМЕР'));
 await p.locator('#run').click();await play(p);
 if(!process.argv.includes('--studio')){
  await p.locator('#stop').click();const file=path.join(tmp,'game.html');await fs.writeFile(file,await p.evaluate(()=>gameHTML()));await p.close();
  p=await page();await p.goto(pathToFileURL(file).href);await p.locator('#gameStart').click();await play(p)
 }
 }catch(e){if(p&&!p.isClosed())console.error(await state(p));throw e}
 finally{await browser.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4})}
})().catch(err=>{console.error(err);process.exitCode=1});
