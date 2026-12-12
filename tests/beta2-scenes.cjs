const {chromium,_electron:electron}=require('./studio-playwright.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-scenes-'));
 let app;
 try{
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),
    args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],
    env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const page=app?await app.firstWindow():await browser.newPage(),project=JSON.parse(await fs.readFile('EXAMPLES/AIRLOCK.terproj','utf8'));
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  if(!app)await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof restoreProject==='function'&&typeof dockReady11!=='undefined'&&dockReady11);
  await page.evaluate(async p=>{await restoreProject(p);run()},project);
  async function play(p){
   await p.locator('[data-widget="шлюз"]').click();
   await p.waitForFunction(()=>running&&engine.api.есть('дверь'),null,{timeout:7000});
   const previous=await p.evaluateHandle(()=>({rt,task:rt.globals.задача}));
   assert.equal(await p.evaluate(()=>engine.api.есть('пульт')),false);
   assert.equal(await p.evaluate(()=>engine.api.текущая_сцена()),project.sceneLibrary[0].id);
   assert.deepEqual(await p.evaluate(()=>{rt.globals.пропуск.допуск[0]=0;return engine.api.данные_перехода().допуск}),[7,9]);
   await p.locator('[data-widget="назад"]').click();
   await p.waitForFunction(()=>running&&engine.api.есть('пульт'),null,{timeout:7000});
   assert.deepEqual(await previous.evaluate(old=>[old.rt.pending,old.task.состояние]),[0,'отменена']);
   assert.equal(await p.evaluate(()=>engine.api.есть('дверь')),false);await previous.dispose();
  }
  await play(page);
  const pack=await page.evaluate(()=>{stop();return JSON.parse(JSON.stringify(window.pack()))});
  assert.deepEqual(pack.sceneLibrary,project.sceneLibrary);
  const disk=path.join(dir,'Копия станции.terproj');await fs.writeFile(disk,JSON.stringify(pack));
  await page.evaluate(async p=>{await restoreProject(p);run()},JSON.parse(await fs.readFile(disk,'utf8')));await play(page);
  const exported=path.join(dir,'airlock.html');
  await fs.writeFile(exported,await page.evaluate(()=>gameHTML()));
  const game=await browser.newPage();game.on('pageerror',error=>errors.push(error.message));
  await game.goto(pathToFileURL(exported).href);await game.locator('#gameStart').click();await play(game);
  await game.close();
  await page.evaluate(()=>{scripts.set('шлюз.ter','если (');window.originalRuntime28=rt;engine.api.перейти_в_сцену('Шлюз')});
  await page.waitForFunction(()=>!pendingScene28);
  assert.equal(await page.evaluate(()=>rt===originalRuntime28&&running&&engine.api.есть('пульт')),true);
  assert.match(await page.locator('#log').innerText(),/шлюз\.ter:1/);
  await page.evaluate(async p=>{await restoreProject(p);run();engine.api.перейти_в_сцену('Шлюз');stop()},project);
  assert.equal(await page.evaluate(()=>pendingScene28===null&&rt===null),true);
  const dialog=page.locator('#scriptDialog');
  async function openList(){await page.evaluate(()=>document.getElementById('scripts').click());await dialog.waitFor()}
  async function nameAfter(button,text){
   await dialog.locator('#'+button).click();
   await page.locator('#nameValue').fill(text);
   await page.locator('#nameDialog button[value="ok"]').click();
  }
  await openList();await nameAfter('newScene28','Склад');await dialog.waitFor({state:'hidden'});
  await page.locator('#code').fill('куб("ящик",0,0,4)');await openList();
  const select=dialog.locator('#projectScenes28');
  await select.selectOption({label:'Склад'});const depotId=await select.inputValue();
  await nameAfter('renameScene28','Склад Б');await select.selectOption({label:'Склад Б'});assert.equal(await select.inputValue(),depotId);
  await nameAfter('copyScene28','Запасной склад');await dialog.waitFor({state:'hidden'});await openList();
  await select.selectOption({label:'Запасной склад'});const copyId=await select.inputValue();assert.notEqual(copyId,depotId);
  await dialog.locator('#playScene28').click();await page.waitForFunction(id=>running&&engine.api.есть('ящик')&&engine.api.текущая_сцена()===id,copyId);
  await openList();await select.selectOption(copyId);page.once('dialog',d=>d.accept());await dialog.locator('#deleteScene28').click();
  const edited=await page.evaluate(()=>pack());
  assert.equal(edited.sceneLibrary.some(x=>x.id===copyId),false);
  assert.equal(edited.sceneLibrary.find(x=>x.id===depotId).name,'Склад Б');
  assert.equal(edited.code,project.code);
  const bad={...edited,sceneLibrary:[{...edited.sceneLibrary[0],script:'missing.ter'}]};
  assert.equal(await page.evaluate(p=>{try{validateProject10(p);return false}catch{return true}},bad),true);
  assert.deepEqual(errors,[]);console.log('Scene package PASS: Studio, round trip, exported HTML, two real transitions, task cancellation, syntax failure and stop during loading.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
