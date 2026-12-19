'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict');
if(process.versions.electron){
 // Isolated Electron test entry. Only the two native OS chooser responses
 // are automated. The application opens its own BrowserWindow and preload.
 const {app,dialog}=require('electron');
 const dir=process.env.LITER_STARTUP_FIXTURE;
 app.setPath('documents',dir);
 global.startupTest115=[];
 dialog.showMessageBox=async options=>{
  global.startupTest115.push(options);
  return {response:global.startupTest115.length===1?1:2}
 };
 dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path.join(dir,'Рабочая папка')]});
 require('../desktop/main.cjs');
}else{
 main().catch(error=>{console.error(error);process.exitCode=1});
}
async function main(){
 const {ProjectLibrary,openLibrary115}=require('../desktop/projects.cjs');
 const {_electron}=require('./studio-playwright.cjs');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'Студия запуск '));
 const profile=path.join(dir,'Отдельный профиль'),fallback=path.join(dir,'Исходная папка');
 const config=path.join(profile,'project-library.json'),blocked=path.join(dir,'Бывшая папка');
 const alternative=path.join(dir,'Рабочая папка');
 const lib=()=>new ProjectLibrary(fallback,config);
 let app;
 try{
  await fs.mkdir(profile);await fs.writeFile(blocked,'untouched');
  const normal=lib();assert.ok(await openLibrary115(normal,{}));
  assert.equal(normal.root,await fs.realpath(fallback));
  await fs.writeFile(config,'{');
  assert.equal(await openLibrary115(lib(),{showMessageBox:async o=>{
   assert.match(o.detail,/Повреждены настройки/);assert.equal(o.cancelId,2);return {response:2}
  }}),false);
  assert.equal(await fs.readFile(config,'utf8'),'{');
  const retried=lib();
  assert.ok(await openLibrary115(retried,{showMessageBox:async()=>{
   await fs.writeFile(config,JSON.stringify({root:alternative}));return {response:0}
  }}));
  assert.equal(retried.root,await fs.realpath(alternative));
  const prefs=JSON.stringify({root:blocked});
  await fs.writeFile(config,prefs);
  let prompts=0;
  assert.equal(await openLibrary115(lib(),{
   showMessageBox:async()=>({response:++prompts===1?1:2}),
   showOpenDialog:async()=>({canceled:true,filePaths:[]})
  }),false);assert.equal(prompts,2);
  assert.equal(await fs.readFile(config,'utf8'),prefs);
  await assert.rejects(retried.setRoot(blocked));
  assert.equal(retried.root,await fs.realpath(alternative));
  app=await _electron.launch({executablePath:require('electron'),
   args:[__filename,'--user-data-dir='+profile,'--disable-gpu'],
   env:{...process.env,ELECTRON_RUN_AS_NODE:undefined,LITER_STARTUP_FIXTURE:dir}});
  const p=await app.firstWindow({timeout:15000});
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const promptsSeen=await app.evaluate(()=>global.startupTest115);
  assert.equal(promptsSeen.length,1);assert.match(promptsSeen[0].message,/папку проектов/);
  assert.ok(promptsSeen[0].detail.includes('Бывшая папка'));
  await p.evaluate(()=>activateWork11('Проекты'));
  await p.locator('#projectNew10').click();await p.locator('#nameValue').fill('Новый маяк');
  await p.locator('#nameValue').press('Enter');
  await p.waitForFunction(()=>!workspaceBusy12&&document.activeElement===code);
  await p.keyboard.press('Control+End');await p.keyboard.press('Enter');await p.keyboard.type('пиши 78');
  await p.keyboard.press('Control+s');
  const disk=new ProjectLibrary(alternative,config);
  const end=Date.now()+7000;
  let found=false;
  do{
   const row=(await disk.list()).find(r=>r.name==='Новый маяк');
   if(row&&(await disk.get(row.id)).project.code.endsWith('пиши 78')){found=true;break}
   await new Promise(resolve=>setTimeout(resolve,80))
  }while(Date.now()<end);
  assert.ok(found,'Project must be saved in selected folder');
  await app.close();app=null;
  assert.equal(await fs.readFile(config,'utf8'),prefs);
  assert.equal(await fs.readFile(blocked,'utf8'),'untouched');
  assert.deepEqual(await fs.readdir(fallback),[]);
  console.log('PASS initial startup, malformed prefs, retry, cancel and Electron launch with unavailable root, actual creation and Ctrl+S in session-only Cyrillic folder')
 }finally{
  await app?.close();
  await fs.rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})
 }
}
