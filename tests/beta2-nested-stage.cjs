const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/NESTED_STAGE.terproj','utf8'));
function listen(){window.voices47=[];window.voiceStats47=new WeakMap();const play=HTMLMediaElement.prototype.play,pause=HTMLMediaElement.prototype.pause;
 const sample=v=>{let q=voiceStats47.get(v);if(q?.playing&&v.readyState>=2)q.peak=Math.max(q.peak,v.currentTime)};
 HTMLMediaElement.prototype.play=function(){if(this instanceof HTMLAudioElement){voices47.push(this);if(!voiceStats47.has(this)){let q={playing:false,peak:0,rate:this.playbackRate};voiceStats47.set(this,q);this.addEventListener('playing',()=>{q.playing=true;sample(this)});this.addEventListener('timeupdate',()=>sample(this))}}return play.call(this)};
 HTMLMediaElement.prototype.pause=function(){sample(this);return pause.call(this)}
}
const near=(a,b,e=.03)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({actual:a,expected:b}));
async function scenario(p){
 await p.waitForFunction(()=>engine.api.есть('робот'));
 const before=await p.locator('#scene').screenshot();
 const preview=await p.evaluate(()=>{
  const a=engine.api;a.пауза_шкалы('монтаж',true);a.время_шкалы('монтаж',1);
  return {angle:a.поза_кости('робот','плечо').поворот[2],camera:a.состояние_камеры(),standalone:a.идет_шкала('внутренняя'),events:rt.globals.сигналов};
 });
 near(preview.angle,42.75);near(preview.camera.х,1);near(preview.camera.у,.5);assert.equal(preview.events,0);assert.equal(preview.standalone,false);
 const middle=await p.locator('#scene').screenshot();assert.ok(!before.equals(middle));
 const end=await p.evaluate(()=>{const a=engine.api;a.время_шкалы('монтаж',2.5);return {camera:a.состояние_камеры(),angle:a.поза_кости('робот','плечо').поворот[2],events:rt.globals.сигналов}});
 near(end.camera.х,2);near(end.angle,76.5);assert.equal(end.events,0);
 await p.evaluate(()=>engine.api.время_шкалы('монтаж',0));
 await p.getByRole('button',{name:'Начать монтаж'}).click();
 await p.waitForFunction(()=>voices47.some(v=>(!v.paused&&v.readyState>=2&&v.currentTime>.11)||(voiceStats47.get(v)?.playing&&voiceStats47.get(v).peak>.11)));
 const sound=await p.evaluate(()=>{const v=voices47.find(v=>(!v.paused&&v.readyState>=2&&v.currentTime>.11)||(voiceStats47.get(v)?.playing&&voiceStats47.get(v).peak>.11));return {rate:voiceStats47.get(v).rate,inside:engine.api.идет_шкала('внутренняя')}});
 near(sound.rate,1.5);assert.equal(sound.inside,false);
 await p.waitForFunction(()=>rt.globals.сигналов===1);
 const pause=await p.evaluate(()=>{const a=engine.api;a.пауза_шкалы('монтаж',true);return {voices:voices47.every(v=>v.paused&&!v.hasAttribute('src')),time:a.время_шкалы('монтаж')}});
 assert.ok(pause.voices);await p.waitForTimeout(130);near(await p.evaluate(()=>engine.api.время_шкалы('монтаж')),pause.time,.00001);
 await p.evaluate(()=>engine.api.пауза_шкалы('монтаж',false));
 await p.waitForFunction(()=>!engine.api.идет_шкала('монтаж'));assert.equal(await p.evaluate(()=>rt.globals.сигналов),1);
 await p.evaluate(()=>engine.api.выбери_камеру('игрок'));
 await p.getByRole('button',{name:'Перейти к наблюдению'}).click();
 await p.waitForFunction(()=>{const c=engine.api.состояние_камеры();return c.имя==='@timeline47'&&c.х>.15&&c.х<1.85});
 await p.waitForFunction(()=>engine.api.состояние_камеры().имя==='наблюдение');
 const limits=await p.evaluate(()=>{
  const a=engine.api;let self=false,rate=false;
  try{a.шкала('монтаж',[],[],false,[],2.5,[[0,'монтаж',1]])}catch{self=true}
  try{a.скорость_шкалы('монтаж',4)}catch{rate=true}
  return {self,rate};
 });
 assert.ok(limits.self&&limits.rate);
}
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-nested-stage-'));
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl','--autoplay-policy=no-user-gesture-required']});let app;
 try{
  let p;
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
  }else{p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(async q=>{await restoreProject(q);document.getElementById('timeline09').click()},fixture);
  const timeline=p.locator('#timelineDialog09'),rows=timeline.locator('#tlRows09 tr');
  assert.equal(await timeline.locator('#tlAuto47').isChecked(),false);
  assert.equal(await rows.first().getByLabel('Цель',{exact:true}).inputValue(),'кости:робот');
  await timeline.locator('#tlSaved42').selectOption({label:'монтаж'});
  assert.equal(await timeline.locator('#tlLaneLabels47>div').count(),2);
  const bars=await timeline.locator('.timelineClip47').evaluateAll(nodes=>nodes.map(n=>({top:n.style.top,width:n.style.width})));
  assert.equal(bars.length,2);assert.notEqual(bars[0].top,bars[1].top);assert.equal(bars[0].width,'40%');
  const offset=rows.first().getByLabel('Смещение, с');await offset.fill('.2');await offset.press('Tab');
  await rows.nth(1).getByLabel('Из камеры').fill('игрок');await rows.nth(1).getByLabel('Из камеры').press('Tab');
  await timeline.locator('#tlInsert09').click();await p.waitForFunction(()=>!document.getElementById('timelineDialog09').open);
  const saved=await p.evaluate(()=>pack());assert.equal((saved.code.match(/# >>> ЛИТЕР ШКАЛА/g)||[]).length,2);
  await p.evaluate(async q=>{await restoreProject(q);document.getElementById('timeline09').click()},saved);
  await timeline.locator('#tlSaved42').selectOption({label:'монтаж'});assert.equal(await rows.first().getByLabel('Смещение, с').inputValue(),'0.2');
  await timeline.locator('#tlClose09').click();await p.evaluate(listen);await p.locator('#run').click();await scenario(p);
  const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'nested.html');await fs.writeFile(file,html);
  const web=await browser.newPage({viewport:{width:1280,height:800}});await web.addInitScript(listen);await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();await scenario(web);await web.close();
  assert.deepEqual(errors,[]);console.log('Nested stage PASS: skeletal scrub, saved nested clip offset, intermediate camera geometry, real child audio at 1.5x, pause/resume, one event, cycle/rate guards and HTML playback.');
 }finally{await app?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
