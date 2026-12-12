'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{_electron:electron}=require('./studio-playwright.cjs'),{launchPortable}=require('./native-portable-run.cjs');
const project=JSON.parse(require('node:fs').readFileSync('EXAMPLES/FPS_STABILIZATION.terproj','utf8'));
async function exercise(p,fullscreen){
 p.setDefaultTimeout(10000);await p.bringToFront();
 await p.waitForFunction(()=>running||$('log').innerText.includes('Ошибка'));
 assert.ok(await p.evaluate(()=>running),await p.locator('#log').innerText());
 const lock=async()=>{
  if(!await p.evaluate(()=>document.pointerLockElement===scene))await p.locator('#scene').click();
  await p.waitForFunction(()=>document.pointerLockElement===scene&&document.hasFocus());
 };
 const turn=async()=>p.evaluate(async()=>{
  const eye=engine.api.глаз(),y=eye.поворот,v=eye.наклон,frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const move=(movementX,movementY)=>scene.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',movementX,movementY,bubbles:true}));
  // A recenter spike plus a known 1000-packet sequence while really locked.
  move(32767,-32768);for(let i=0;i<1000;i++)move(1,0);await frame();
  const single=eye.поворот-y;
  for(let i=0;i<10;i++){for(let j=0;j<100;j++)move(-1,0);await frame()}
  const back=eye.поворот-y;
  for(let i=0;i<20;i++)move(0,-90);await frame();const top=eye.наклон;
  for(let i=0;i<20;i++)move(0,90);await frame();
  return [single,back,top,eye.наклон,v]
 });
 const check=values=>{for(let i=0;i<4;i++)assert.ok(Math.abs(values[i]-[150,0,85,-85][i])<.001,JSON.stringify(values))};
 await lock();const first=await turn();check(first);
 await p.keyboard.down('w');await p.waitForFunction(()=>engine.api.глаз().з>.05);await p.keyboard.up('w');
 await p.keyboard.press('e');await p.waitForFunction(()=>engine.menu&&!document.pointerLockElement);
 const before=await p.evaluate(()=>engine.api.глаз().поворот);await p.mouse.move(70,80);
 await p.locator('[data-widget="resume"]').click();await p.waitForFunction(()=>!engine.menu);await lock();
 assert.equal(await p.evaluate(()=>engine.api.глаз().поворот),before);
 await fullscreen(true);await p.waitForTimeout(450);await lock();const second=await turn();check(second);
 await p.evaluate(()=>document.exitPointerLock());await p.waitForFunction(()=>!document.pointerLockElement);
 await fullscreen(false);await p.waitForTimeout(450);await lock();await p.keyboard.press('Control+f');
 assert.ok(await p.evaluate(()=>running&&!document.querySelector('dialog:modal')));
 await p.evaluate(()=>document.exitPointerLock());return {windowed:first,fullscreen:second}
}
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-native-fps-')),out=path.resolve(process.env.LITER_FPS_OUT||path.join(tmp,'out'));await fs.mkdir(out,{recursive:true});
 let app,portable;
 try{
  app=await electron.launch({executablePath:require('electron'),args:[path.resolve('.'),'--user-data-dir='+path.join(tmp,'studio')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  const p=await app.firstWindow();await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(q=>restoreProject(q),project);await p.locator('#run').click();
  const studio=await exercise(p,on=>app.evaluate(({BrowserWindow},on)=>BrowserWindow.getAllWindows()[0].setFullScreen(on),on));console.log('Studio FPS',studio);
  await p.locator('#stop').click();if(process.argv.includes('--studio'))return;
  let exe=process.env.LITER_FPS_EXE;
  if(!exe){
   await app.evaluate(({dialog},out)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[out]})},out);
   await p.locator('[data-menu11="Файл"]').click();await p.locator('#nativeExport').click();await p.locator('#buildWin').click();
   await p.waitForFunction(()=>!$('buildWin').disabled&&/^(Готово: |Ошибка: |Отменено)/.test($('buildStatus').textContent),null,{timeout:600000});
   const status=await p.locator('#buildStatus').innerText();assert.ok(status.startsWith('Готово: '),status);exe=status.slice('Готово: '.length);
  }
  await app.close();app=null;portable=await launchPortable(exe,out);const g=portable.page;await g.locator('#gameStart').click();
  const result=await exercise(g,on=>portable.main('win.setFullScreen('+on+')'));
  assert.deepEqual(result,studio);
  const proof={studio,portable:result,bytes:(await fs.stat(exe)).size,sha256:require('node:crypto').createHash('sha256').update(await fs.readFile(exe)).digest('hex'),scope:'Real pointer lock, keyboard, menu, full screen and portable EXE. Deterministic injected pointer samples, not hardware polling.'};
  await fs.writeFile(path.join(out,'fps.json'),JSON.stringify(proof,null,2)+'\n');console.log('Windows portable FPS PASS',JSON.stringify(proof))
 }finally{await portable?.close();await app?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
})().catch(err=>{console.error(err);process.exitCode=1});
