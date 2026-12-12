'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-tabs-')),errors=[];let app,p;
 async function launch(){
  const installed=process.env.LITER_TEST_INSTALLED_EXE;
  app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+dir],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  p=await app.firstWindow();p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1024,740));
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 }
 const tabs={'Проекты':'projectsDialog10','Сцена':'levelDialog','Код':'code','Модели':'modelDialog','Текстуры':'textureDialog10','Ландшафт':'levelDialog','GUI':'guiDialog','Анимации':'timelineDialog09','Звук':'soundDialog50','Аддоны':'addonDialog53','Ресурсы':'assetDialog','Устройства':'deviceDialog','Отладка':'debugDock11','Разработка аддонов':'addonDevDialog54','Частицы':'particleDialog44'};
 async function inspect(name){
  const area=p.locator('#'+tabs[name]);await area.waitFor({state:'visible'});
  assert.equal(await p.locator('#work10 [aria-selected=true]').getAttribute('data-work10'),name);
  if(name!=='Код'&&name!=='Отладка')assert.ok(await area.locator('button:enabled,input:enabled,select:enabled').count()>1,name);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('liter.studio10.settings')).workspace),name);
 }
 try{
  await launch();
  assert.ok(await p.locator('[data-overflow-work11="Разработка аддонов"]').evaluate(el=>el.hidden));
  await p.locator('#settings10').click();await p.locator('#addonDevMode54').check();await p.locator('[data-close10="settingsDialog10"]').click();
  let overflow=0;
  for(const name of Object.keys(tabs)){
   const tab=p.locator('#work10 [data-work10="'+name+'"]');
   if(await tab.isVisible())await tab.click();
   else{overflow++;await p.locator('#workMore11').click();await p.locator('[data-overflow-work11="'+name+'"]').click()}
   await inspect(name);
  }
  assert.ok(overflow>0);await app.close();app=null;await launch();await inspect('Частицы');
  assert.deepEqual(errors,[]);console.log('Studio workspaces PASS',Object.keys(tabs).length,'overflow',overflow,'restart: Частицы')
 }finally{await app?.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
})().catch(err=>{console.error(err);process.exitCode=1});
