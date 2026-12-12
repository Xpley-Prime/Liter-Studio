const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const {zip}=require('./addon-zip-fixture.cjs');
const jsFile=path.resolve('EXAMPLES/Торговец-js.teraddon'),literFile=path.resolve('EXAMPLES/Помощник-liter.teraddon');
const script='# Торговая лаборатория: команды из двух изолированных аддонов.\nфункция удвоить(n)\n    верни n*2\nконец\nэкспорт_для_аддона("удвоить",удвоить)\nитог=0\nменю(да)\nгуи_текст("результат","Ожидаю расчёт",8,15,84,15,"белый")\nгуи_кнопка("расчёт","Посчитать",15,75,70,15,"зелёный")\nпри "гуи:расчёт"\n    а=ожидай(Торговец.скидка(100,15),2)\n    б=ожидай(Торговец.ответ(7),2)\n    в=ожидай(Помощник.стоимость(3,4),2)\n    г=ожидай(Помощник.ответ(8),2)\n    итог=а+б+в+г\n    гуи("результат").текст=формат("Итого: {0}",итог)\nконец\n';
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-addon-game-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let app;
 try{
  let p;if(process.argv.includes('--browser')){p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  else{const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
   const security=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences());for(let k of ['contextIsolation','sandbox','webSecurity'])assert.equal(security[k],true);assert.equal(security.nodeIntegration,false)
  }
  const dialogs=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{dialogs.push(d.message());d.accept()});p.setDefaultTimeout(15000);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await p.evaluate(()=>activateWork11('Аддоны'));
  const id=n=>p.locator('#'+n),card=name=>id('addonList53').locator('section').filter({hasText:name}),button=(c,name)=>c.getByRole('button',{name,exact:true});
  async function install(file){await id('addonFile53').setInputFiles(file);await p.locator('#addonOpen26').waitFor({state:'visible'});await p.locator('#addonOpen26').getByRole('button',{name:'Установить и разрешить аддон',exact:true}).click();await p.waitForFunction(()=>!workspaceBusy12&&!document.getElementById('addonOpen26'))}
  await install(literFile);await p.waitForFunction(()=>$('addonStatus53').textContent.includes('зависимость'));assert.equal(await p.evaluate(()=>Object.keys(addonLock53()).length),0);
  await install(jsFile);await p.waitForFunction(()=>addonLock53()['xpley.merchant']?.enabled);await install(literFile);await p.waitForFunction(()=>addonLock53()['xpley.helper']?.enabled);
  assert.equal(await card('Торговец-js').count(),1);assert.equal(await card('Помощник-liter').count(),1);
  const collision=path.join(temp,'collision.teraddon'),bad={schemaVersion:1,apiVersion:'1',id:'test.collision',name:'Конфликт',version:'1.0.0',engine:'*',namespace:'куб',entrypoints:{runtime:{language:'javascript',path:'main.js'}},dependencies:{},exports:{web:true},permissions:['runtime.commands'],assets:[],commands:[{name:'проба',params:[],returns:'число',description:'Проба'}],tools:[]};
  await fs.writeFile(collision,zip([{name:'manifest.json',data:JSON.stringify(bad)},{name:'main.js',data:'LiterAddon.command("проба",()=>1);'}]));await install(collision);
  await p.waitForFunction(()=>$('addonStatus53').textContent.includes('имён занято'));assert.equal(await p.evaluate(()=>!!addonLock53()['test.collision']),false);assert.equal(await p.evaluate(()=>typeof engine.api.куб),'function');
  
  await button(card('Торговец-js'),'Отключить').click();await p.waitForFunction(()=>$('addonStatus53').textContent.includes('отключена'));assert.equal(await p.evaluate(()=>addonLock53()['xpley.merchant'].enabled),true);
  await button(card('Помощник-liter'),'Отключить').click();await p.waitForFunction(()=>!addonLock53()['xpley.helper'].enabled);await button(card('Торговец-js'),'Отключить').click();await p.waitForFunction(()=>!addonLock53()['xpley.merchant'].enabled);
  await button(card('Торговец-js'),'Включить / разрешить').click();await p.waitForFunction(()=>addonLock53()['xpley.merchant'].enabled);await button(card('Помощник-liter'),'Включить / разрешить').click();await p.waitForFunction(()=>addonLock53()['xpley.helper'].enabled);
  // Both tool languages edit through the same explicit typed editor action.
  await p.evaluate(()=>{activateWork11('Код',false);load('# Инструменты\\n','main.ter');code.setSelectionRange(code.value.length,code.value.length);activateWork11('Аддоны')});
  await button(card('Торговец-js'),'Добавить настройку торговца').click();await p.waitForFunction(()=>code.value.includes('наценка_аддона=7'));
  await p.evaluate(()=>{code.setSelectionRange(code.value.length,code.value.length);activateWork11('Аддоны')});
  await button(card('Помощник-liter'),'Добавить настройку помощника').click();await p.waitForFunction(()=>code.value.includes('помощник_активен=да'));
  await p.evaluate(()=>{load('Торговец.','main.ter');code.focus();code.setSelectionRange(code.value.length,code.value.length)});
  await id('code').press('Control+Space');await id('complete09').waitFor({state:'visible'});const hints=await id('complete09').innerText();assert.match(hints,/скидка/);assert.match(hints,/ответ/);
  await p.evaluate(src=>load(src,'торговля.ter'),script);
  const md=await p.evaluate(()=>allDocs17().filter(x=>x.n==='Торговец.скидка'||x.n==='Помощник.стоимость'));assert.equal(md.length,2);assert.match(md[0].s,/задача число/);
  await id('run').click();await p.waitForFunction(()=>running&&addonRun53.workers.size===2).catch(async e=>{console.log(await p.evaluate(()=>({status:$("log").textContent.slice(-1200),workers:addonRun53.workers.size,init:addonRun53.initializing,prepared:addonRun53.prepared,workspace:settings10.workspace,progress:workspaceBusy12})));throw e});await p.locator('[data-widget="расчёт"]').click();await p.waitForFunction(()=>rt.globals.итог===128);
  const own=await p.evaluate(()=>{let rejected=false;try{addonRun53.namespaces.Торговец.скидка('не число')}catch{rejected=true}return {rejected,workers:addonRun53.workers.size,value:engine.api.гуи('результат').текст,frames:document.querySelectorAll('iframe[title^="Изолированный аддон"]').length}});
  assert.ok(own.rejected);assert.equal(own.value,'Итого: 128');
  await id('stop').click();assert.equal(await p.evaluate(()=>addonRun53.workers.size),0);
  const saved=await p.evaluate(()=>pack());if(process.argv.includes('--write-example'))await fs.writeFile('EXAMPLES/ADDON_MARKET.terproj',JSON.stringify(saved,null,2)+'\n');
  await p.evaluate(async q=>{await restoreProject(q);activateWork11('Аддоны')},saved);assert.match(await card('Торговец-js').innerText(),/требует подтверждения/);
  await button(card('Торговец-js'),'Включить / разрешить').click();await p.waitForFunction(()=>isAddonApproved53('xpley.merchant',addonLock53()['xpley.merchant']));await button(card('Помощник-liter'),'Включить / разрешить').click();await p.waitForFunction(()=>isAddonApproved53('xpley.helper',addonLock53()['xpley.helper']));
  const forbidden=await p.evaluate(()=>{let lock=addonLock53(),row=lock['xpley.merchant'];try{lock['xpley.merchant']={...row,exports:{...row.exports,web:false},manifest:{...row.manifest,exports:{...row.manifest.exports,web:false}}};gameHTML();return false}catch(e){return e.message.includes('запрещает экспорт')}finally{lock['xpley.merchant']=row}});assert.equal(forbidden,true);
  const html=await p.evaluate(()=>gameHTML());assert.ok(!html.includes('function invokeEditorTool53('));const file=path.join(temp,'addon-market.html');await fs.writeFile(file,html);
  const web=await browser.newPage({viewport:{width:1050,height:720}});web.on('pageerror',e=>errors.push(e.message));web.on('dialog',d=>{console.error(d.message());d.accept()});await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();await web.waitForFunction(()=>running&&addonRun53.workers.size===2);assert.equal(await web.locator('#addonDialog53').count(),0);assert.equal(await web.locator('#work10 [data-work10="Аддоны"]').count(),0);await web.locator('[data-widget="расчёт"]').click();await web.waitForFunction(()=>rt.globals.итог===128);
  const exportInfo=await web.evaluate(()=>Object.values(addonLock53()).map(r=>({editor:!!r.sources.editor,tools:r.manifest.tools.length,permissions:r.manifest.permissions})));assert.ok(exportInfo.every(r=>!r.editor&&r.tools===0&&!r.permissions.some(p=>p.startsWith('editor.'))));
  await web.evaluate(()=>stop());assert.equal(await web.evaluate(()=>document.querySelectorAll('iframe[title^="Изолированный аддон"]').length),0);
  await button(card('Помощник-liter'),'Удалить пакет').click();await p.waitForFunction(()=>!addonLock53()['xpley.helper']);await button(card('Торговец-js'),'Удалить пакет').click();await p.waitForFunction(()=>Object.keys(addonLock53()).length===0);assert.equal(await p.evaluate(()=>allDocs17().some(d=>d.n==='Торговец.скидка')),false);assert.deepEqual(errors,[]);
  console.log('Addon market PASS: actual ZIP installation, dependency and permission gates, JS/Liter editor tools, namespace IntelliSense, awaited typed commands and reverse RPC, exported HTML without editor code, cleanup.',JSON.stringify({own,exportInfo,confirmations:dialogs.length}))
 }finally{await app?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});

