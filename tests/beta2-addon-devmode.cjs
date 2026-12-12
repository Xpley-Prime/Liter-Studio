const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const source='# Аддон создан внутри Studio.\nитог=0\nменю(да)\nгуи_кнопка("запуск","Вызвать созданный аддон",10,70,80,16,"зелёный")\nпри "гуи:запуск"\n    итог=ожидай(DevKit.плюс(4,5),2)\nконец\n';
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-addon-dev-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let app;
 try{
  const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  const p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));p.setDefaultTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const id=n=>p.locator('#'+n),click=n=>id(n).click(),set=async(n,v)=>{let el=id(n);await el.fill(String(v));await el.press('Tab')},work=p.locator('#work10 [data-work10="Разработка аддонов"]');
  const openDev=async()=>{if(await work.isVisible())await work.click();else{await click('workMore11');await p.locator('#workPopup11 [data-overflow-work11="Разработка аддонов"]').click()}};
  assert.equal(await work.isVisible(),false);await click('settings10');assert.equal(await id('addonDevMode54').isChecked(),false);await id('addonDevMode54').check();await p.locator('[data-close10="settingsDialog10"]').click();assert.equal(await p.evaluate(()=>devAllowed54()),true);await openDev();await id('addonDevDialog54').waitFor({state:'visible'});
  await set('addonDevId54','test.devkit');await set('addonDevName54','Dev Kit');await set('addonDevNamespace54','DevKit');
  await id('addonDevTree54').locator('[data-file54="runtime"]').click();await id('addonDevCode54').fill('функция плюс(а,б)\n верни а*б\nконец\nкоманда_аддона("плюс",плюс)');
  await set('addonDevArgs54','[4,5]');await click('addonDevTest54');await p.waitForFunction(()=>$('addonDevLog54').textContent.includes('Результат плюс: 20'));
  await id('addonDevRuntime54').selectOption('javascript');await id('addonDevCode54').fill('LiterAddon.command("плюс",(a,b)=>a+b+10);');await click('addonDevTest54');await p.waitForFunction(()=>$('addonDevLog54').textContent.includes('Результат плюс: 19'));
  await id('addonDevEditor54').selectOption('liter');await id('addonDevRole54').selectOption('editor');await set('addonDevArgs54','[{"проект":"Тест"}]');await click('addonDevTest54');await p.waitForFunction(()=>$('addonDevLog54').textContent.includes('Привет из аддона'));
  await id('addonDevAssets54').setInputFiles({name:'форма.obj',mimeType:'text/plain',buffer:Buffer.from('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n')});await p.waitForFunction(()=>addonDevDraft54.assets.length===1);
  await click('addonDevSave54');await p.waitForFunction(()=>$('addonDevLog54').textContent.includes('Черновик сохранён'));
  await click('addonDevInstall54');await id('addonOpen26').waitFor({state:'visible'});await id('addonOpen26').getByRole('button',{name:'Установить и разрешить аддон',exact:true}).click();
  await p.waitForFunction(()=>addonLock53()['test.devkit']?.enabled&&LiterAssets.has('test.devkit/форма.obj'));const row=await p.evaluate(()=>addonLock53()['test.devkit']);assert.equal(row.sources.runtime.language,'javascript');assert.equal(row.sources.editor.language,'liter');assert.match(row.sha256,/^[a-f0-9]{64}$/);
  await p.evaluate(s=>{activateWork11('Код',false);load(s,'devkit.ter')},source);await click('run');await p.waitForFunction(()=>running&&addonRun53.workers.size===1);await p.locator('[data-widget="запуск"]').click();await p.waitForFunction(()=>rt.globals.итог===19);await click('stop');
  await openDev();assert.equal(await id('addonDevDialog54').isVisible(),true);await click('settings10');await id('addonDevMode54').uncheck();await p.locator('[data-close10="settingsDialog10"]').click();assert.equal(await work.isVisible(),false);assert.equal(await id('addonDevDialog54').isVisible(),false);assert.equal(await p.evaluate(()=>addonDevWorker54),null);
  const web=await browser.newPage();await web.goto(pathToFileURL(path.resolve('index.html')).href);await web.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);assert.equal(await web.locator('#addonDevDialog54').count(),0);assert.equal(await web.locator('#addonDevMode54').count(),0);assert.equal(await web.locator('[data-work10="Разработка аддонов"]').count(),0);
  assert.deepEqual(errors,[]);console.log('Addon developer mode PASS: desktop-only opt-in workspace, actual Liter/JS previews, editor role/resource, draft, native ZIP build and install, game command, opt-out cleanup; no web controls.')
 }finally{await app?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});

