const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-resources-'));
 let app;
 try{
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),
    args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],
    env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const p=app?await app.firstWindow():await browser.newPage(),raw=JSON.parse(await fs.readFile('EXAMPLES/OBSERVATORY.terproj','utf8'));
  if(!app)await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(async raw=>{await restoreProject(raw);run()},raw);
  const play=async page=>{
   assert.equal(await page.evaluate(()=>residentSceneAssets30.size),0);
   await page.locator('[data-widget="вход"]').click();await page.locator('[data-widget="дальше"]').waitFor();
   assert.equal(await page.evaluate(()=>residentSceneAssets30.size),1);
   const key=await page.evaluate(()=>engine.api.объект('кристалл').ресурс);
   await page.locator('[data-widget="дальше"]').click();await page.locator('[data-widget="выход"]').waitFor();
   assert.deepEqual(await page.evaluate(k=>{
    const other=engine.api.ресурс_сцены('экспонат.obj');
    return [engine.api.объект('кристалл').ресурс===k,k!==other,residentSceneAssets30.get(k).model.triangles.length,residentSceneAssets30.get(other).model.triangles.length];
   },key),[true,true,2,4]);
   await page.locator('[data-widget="выход"]').click();await page.locator('[data-widget="вход"]').waitFor();
   assert.equal(await page.evaluate(()=>residentSceneAssets30.size),0);
  };
  await play(p);
  const file=path.join(dir,'observatory.html');await fs.writeFile(file,await p.evaluate(()=>gameHTML()));
  const standalone=await browser.newPage();await standalone.goto(pathToFileURL(file).href);await standalone.locator('#gameStart').click();await play(standalone);await standalone.close();
  await p.evaluate(()=>{stop();document.getElementById('scripts').click()});
  const select=p.locator('#projectScenes28');await select.selectOption({label:'Первый зал'});
  const added='новый.obj';await p.locator('#sceneFiles30').setInputFiles({name:added,mimeType:'text/plain',buffer:Buffer.from('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3')});
  await p.waitForFunction(()=>sceneEntries28()[0].assets.length===2&&!workspaceBusy12);
  assert.equal(await p.evaluate(()=>LiterAssets.size),0);
  await p.locator('#sceneAsset30').selectOption(added);p.once('dialog',d=>d.accept());await p.locator('#sceneRemove30').click();
  await p.locator('#playScene28').click();await p.waitForFunction(()=>running&&engine.api.есть('кристалл'));
  assert.deepEqual(await p.evaluate(()=>pack().sceneLibrary),raw.sceneLibrary);
  const broken=structuredClone(raw);broken.sceneLibrary[0].assets[0].data='broken mesh';
  await p.evaluate(async project=>{await restoreProject(project);run();engine.api.перейти_в_сцену('Первый зал')},broken);
  await p.waitForFunction(()=>!pendingScene28&&document.getElementById('log').textContent.includes('экспонат.obj'));
  assert.deepEqual(await p.evaluate(()=>[running,engine.api.текущая_сцена(),residentSceneAssets30.size]),[true,'главная',0]);
  const large=structuredClone(raw);
  large.sceneLibrary[0].assets.push({name:'архив.obj',kind:'model',data:'v 0 0 0\nv 1 0 0\nv 0 1 0\n'+'f 1 2 3\n'.repeat(20000)});
  await p.evaluate(project=>restoreProject(project),large);
  const loading=await p.evaluate(()=>{
   run();
   const a=engine.api;window.progress30=[];
   window.sample30=setInterval(()=>{const progress=a.загрузка_сцены();if(progress)progress30.push([a.текущая_сцена(),progress.готово,progress.ресурс])},1);
   a.перейти_в_сцену('Первый зал');return a.загрузка_сцены().всего;
  });
  assert.equal(loading,2);await p.waitForFunction(()=>engine.api.есть('кристалл'));
  const measured=await p.evaluate(()=>{clearInterval(sample30);return {progress:progress30.some(v=>v[0]==='главная'&&v[1]===1&&v[2]==='архив.obj'),
   triangles:residentSceneAssets30.get(engine.api.ресурс_сцены('архив.obj')).model.triangles.length}});
  assert.deepEqual(measured,{progress:true,triangles:20000});
  await p.evaluate(project=>restoreProject(project),large);
  await p.evaluate(()=>{run();engine.api.перейти_в_сцену('Первый зал');window.aborted30=pendingScene28.abort.signal;stop()});
  assert.deepEqual(await p.evaluate(()=>[aborted30.aborted,rt===null,residentSceneAssets30.size]),[true,true,0]);
  console.log('Scene assets PASS: deferred decoding, editor import and removal, isolated same-name OBJ resources, pinned model, cleanup, failed load, scene preview and standalone export.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
