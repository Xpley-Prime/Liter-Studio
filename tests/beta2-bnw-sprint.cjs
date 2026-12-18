'use strict';
// A local project is required. Do not commit the game or raw console output.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),os=require('os'),{pathToFileURL}=require('url');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--enable-gpu','--disable-software-rasterizer','--mute-audio','--enable-precise-memory-info']});
const page=await browser.newPage({viewport:{width:1440,height:910}}), log=console.log;
page.on('pageerror',e=>log(e.stack?.slice(0,600)));page.on('crash',()=>log('crash'));page.on('dialog',d=>{d.message()==='Заменить проект?'?d.accept():d.dismiss()});
const project=process.argv[2], minutes=Number(process.argv[3]||60);
const sha=f=>require('crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex');
if(!project||!Number.isFinite(minutes)||minutes<=0)throw Error('Supply a .terproj and a positive duration in minutes');
const original=sha(project);
log(JSON.stringify({original,studio:sha('index.html'),minutes,date:new Date()}));
async function sample(){return await page.evaluate(()=>{let g=rt?.globals;return [running,g?.ИГРА?.режим,g?.ИГРА?.этап,g?.УРОВЕНЬ,g?.ИГРА?.время_игры,engine.count,engine.api.глаз(),!!document.pointerLockElement,Math.round(performance.memory.usedJSHeapSize/1048576),$('log').innerText.slice(-350),[...document.querySelectorAll('[data-widget]')].filter(e=>e.offsetWidth&&e.offsetHeight&&e.textContent).map(e=>e.dataset.widget).slice(-18)]})}
try{
await page.goto(pathToFileURL(path.resolve('index.html')).href);
await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
await page.locator('#projectFile').setInputFiles(project);
await page.waitForFunction(()=>!workspaceBusy12&&code.value.includes('BACKROOMS'),null,{timeout:90000});log('ready');
await page.locator('#run').click();log('Play');
async function startExpedition(){
for(let id of ['старт','base_start']){
 if(id==='base_start'){await page.waitForFunction(()=>!running||rt.globals.ИГРА.режим==='лобби');await page.waitForTimeout(1250);await page.locator('#scene').focus();await page.keyboard.press('p',{delay:160})}
 await page.waitForFunction(id=>!running||document.querySelector('[data-widget="'+id+'"]')?.offsetWidth,id,{timeout:id==='старт'?150000:10000});
 if(!(await sample())[0]) throw Error('Stopped at '+id);
 await page.locator('[data-widget="'+id+'"]').click({timeout:5000});
}
await page.waitForFunction(()=>!running||rt.globals.ИГРА?.режим==='игра',null,{timeout:60000});if(!await page.evaluate(()=>document.pointerLockElement===scene))await page.locator('#scene').click();
await page.keyboard.down('Shift');await page.keyboard.down('w');
}
await startExpedition();
const start=Date.now();
await page.evaluate(()=>{
 let previous=0;
 window.samples101=[];
 requestAnimationFrame(function tick(t){
  if(previous&&samples101.length<30000)samples101.push(t-previous);
  previous=t;requestAnimationFrame(tick);
 });
});
let last,walk=0,stuck=0,turn=0,previousMode='',lastMinute=-1;
for(let i=0;Date.now()-start<minutes*60000;i++){
 await page.waitForTimeout(1000);
 const s=await sample(),[active,mode,stage,level,time,objects,camera,lock,heap,tail]=s;
 const ms=Date.now()-start;
 const extra=await page.evaluate(full=>{
  const g=rt?.globals,m=engine.metrics();
  let interval;
  if(full){
   const times=samples101.splice(0).sort((a,b)=>a-b);
   interval={frames:times.length,p50:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],p99:times[Math.floor(times.length*.99)],max:times.at(-1),metrics:m};
  }
  return {tasks:rt?.pending,budget:rt?.budgetStats(),seedState:g?.СЕТЬ_СЕМЯ,lives:g?.ИГРА?.жизни,interval,errors:g?.ИГРА?.ошибок};
 },Math.floor(ms/60000)>lastMinute);lastMinute=Math.floor(ms/60000);
 let dist=last?Math.hypot(last.camera.х-camera.х,last.camera.з-camera.з):0;
 walk+=dist;stuck=dist<.25?stuck+1:0;
 log(JSON.stringify(last={ms,mode,time,level,camera,objects,lock,heap,walk,turn,...extra}));
 if(!active||extra.budget?.overruns>0||tail.includes('Лимит действий')||tail.includes('Ошибка'))throw Error('Игра прервана '+mode+' '+tail);
 if(mode==='конец'){
  await page.keyboard.up('w');await page.keyboard.up('Shift');
  await page.locator('[data-widget="заново"]').click({timeout:10000});
  log('Restart after game over at',ms);
  await startExpedition();
  last=null;stuck=0;previousMode='';continue;
 }
 if(mode!=='игра'){previousMode=mode;continue}
 if(previousMode!=='игра'||stuck&&stuck%4===0){
  // A cutscene/respawn can disable the controller. Send a new physical press.
  await page.keyboard.up('w');await page.keyboard.down('w');
 }
 previousMode=mode;
 if(stuck>=30)throw Error('No movement despite repeated turns and key presses');
 if(stuck||i%5===4){
  const x=stuck?860:400;
  turn++;
  await page.mouse.move(350,380);await page.mouse.move(350+x,380,{steps:10});
  await page.keyboard.press('e',{delay:90});
 }
 if(i%14===11)await page.keyboard.up('Shift');
 if(i%14===13)await page.keyboard.down('Shift');
}
await page.keyboard.up('w');await page.keyboard.up('Shift');
await page.keyboard.press('Escape');
await page.evaluate(()=>stop());
if(!await page.evaluate(()=>!running)||walk<5||original!==sha(project))throw Error('Stop, movement or project integrity');
log('STOP and integrity OK',walk);
await page.locator('#run').click();
await page.waitForFunction(()=>running&&rt.globals.ИГРА?.режим==='титул',null,{timeout:150000});
log('PLAY again OK')
} catch(e){process.exitCode=1;log(e.stack);if(!page.isClosed())log(await sample().catch(()=>null))}
finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})
