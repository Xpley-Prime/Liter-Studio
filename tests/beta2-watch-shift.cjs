const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
function listen(){
 window.clipsPlayed=[];
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){if(this instanceof HTMLAudioElement)clipsPlayed.push(this);return play.call(this)};
}
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-watch-shift-'));
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl','--autoplay-policy=no-user-gesture-required']});let app;
 try{
  let p;
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   p=await app.firstWindow();
  }else{p=await browser.newPage({viewport:{width:1500,height:940}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const source=JSON.parse(await fs.readFile('EXAMPLES/WATCH_SHIFT.terproj','utf8'));
  await p.evaluate(async q=>{await restoreProject(q);
   const asset=LiterAssets.get('звонок.wav');
   renameAsset(asset,'сигнал.wav');
   document.getElementById('timeline09').click()},source);
  const timeline=p.locator('#timelineDialog09');
  assert.equal(await timeline.locator('#tlRows09 tr').count(),6);
  assert.equal(await timeline.locator('#tlRows09 tr select').last().inputValue(),'сигнал.wav');
  assert.equal(await p.evaluate(()=>code.value.includes('звонок.wav')),false);
  if(!process.argv.includes('--desktop')){
   const download=p.waitForEvent('download');await timeline.locator('#tlExport89').click();
   const payload=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
   const importFile=async obj=>timeline.locator('#tlFile89').setInputFiles({name:'clip.timeline.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});
   await importFile({...payload,data:{...payload.data,duration:.01}});
   await p.waitForFunction(()=>document.querySelector('#tlMsg09').textContent.includes('Ошибка импорта'));
   assert.equal(await timeline.locator('#tlDuration09').inputValue(),String(payload.data.duration));
   assert.ok(await timeline.locator('#tlUndo89').isDisabled());
   await importFile({...payload,data:{...payload.data,speed:1.75}});
   await p.waitForFunction(()=>document.querySelector('#tlSpeed42').value==='1.75');
   await timeline.locator('#tlUndo89').click();
   assert.equal(await timeline.locator('#tlSpeed42').inputValue(),String(payload.data.speed));
   await p.keyboard.press('Control+y');
   assert.equal(await timeline.locator('#tlSpeed42').inputValue(),'1.75');
   await timeline.locator('#tlUndo89').click();
  }
  const camera=timeline.locator('#tlRows09 tr').first();
  assert.equal(await camera.getByLabel('Исходящая кривая').inputValue(),'bezier');
  await camera.getByLabel('y2').fill('0.8');await camera.getByLabel('y2').press('Tab');
  await timeline.locator('#tlSpeed42').fill('1.25');
  const event=timeline.locator('.keymark').nth(4);await event.scrollIntoViewIfNeeded();const bar=await timeline.locator('#tlBar09').boundingBox(),marker=await event.boundingBox();
  assert.ok(await event.evaluate(el=>{let r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el}),'Timeline marker must be visible and hit-testable before dragging');
  await p.mouse.move(marker.x+marker.width/2,marker.y+marker.height/2);await p.mouse.down();
  await p.mouse.move(bar.x+bar.width*.44,marker.y+marker.height/2,{steps:4});await p.mouse.up();await p.waitForFunction(()=>Math.abs(tlRows09[4].time-1.1)<.02);
  await timeline.locator('#tlUndo89').click();
  assert.equal(await p.evaluate(()=>tlRows09[4].time),1);
  await timeline.locator('#tlRedo89').click();
  await timeline.locator('#tlInsert09').click();
  await p.waitForFunction(()=>!document.getElementById('timelineDialog09').open);
  const project=await p.evaluate(()=>pack());
  assert.equal((project.code.match(/# >>> ЛИТЕР ШКАЛА/g)||[]).length,1);
  assert.ok(project.code.startsWith(source.code.split('# >>>')[0]));
  const data=JSON.parse(project.code.split('# ДАННЫЕ ШКАЛЫ ')[1].split('\n')[0]);
  assert.equal(data.speed,1.25);assert.equal(data.rows[0].curve[3],.8);
  assert.ok(Math.abs(data.rows[4].time-1.1)<.02);
  await p.evaluate(async q=>{await restoreProject(q);document.getElementById('timeline09').click()},project);
  assert.equal(await timeline.locator('#tlSpeed42').inputValue(),'1.25');
  await timeline.locator('#tlClose09').click();
  const html=await p.evaluate(()=>gameHTML());const file=path.join(temp,'watch.html');await fs.writeFile(file,html);
  await p.evaluate(listen);
  await p.locator('#run').click();
  async function playScene(page){
   await page.waitForFunction(()=>clipsPlayed.some(v=>!v.paused&&v.readyState>=2&&v.currentTime>.11));
   const progress=await page.evaluate(()=>{
    const q=engine.api,name='допуск',voice=clipsPlayed.at(-1);
    const info=[voice.playbackRate,voice.volume,q.скорость_шкалы(name)];
    q.пауза_шкалы(name,true);q.время_шкалы(name,.5);
    return {info,paused:voice.paused,assetReleased:!voice.hasAttribute('src'),cam:q.глаз().х,y:q.объект('проход').у,position:q.время_шкалы(name)};
   });
   assert.deepEqual(progress.info,[1.25,.35,1.25]);assert.ok(progress.paused&&progress.assetReleased);
   assert.equal(progress.position,.5);assert.ok(progress.cam>0&&progress.cam<.5);assert.equal(progress.y,1.75);
   await page.evaluate(()=>engine.api.пауза_шкалы('допуск',false));
   await page.waitForFunction(()=>engine.api.есть('лампа')&&engine.api.объект('лампа').цвет==='зелёный');
   await page.waitForFunction(()=>engine.api.есть('вышка'));assert.equal(await page.evaluate(()=>clipsPlayed.every(v=>v.paused)),true);
   await page.getByRole('button',{name:'Вернуться на пост'}).click();
   await page.waitForFunction(()=>engine.api.есть('проход')&&engine.api.идет_шкала('допуск'));
  }
  await playScene(p);
  const web=await browser.newPage();await web.addInitScript(listen);await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();await playScene(web);
  console.log('Watch shift PASS: editor block reopened, Bezier key edited, event dragged, real audio decoded and advanced at clip rate, pause/seek released audio, two scene transitions in Studio and exported HTML.');
 }finally{await app?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:150})}
})().catch(e=>{console.error(e);process.exitCode=1});
