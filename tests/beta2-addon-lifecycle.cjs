const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core'),{zip}=require('./addon-zip-fixture.cjs');
const command={name:'секрет',params:[],returns:'строка',description:'Собственное значение хранилища'};
function pkg({other=false,updated=false}={}){
 const id=other?'test.other':'test.lifecycle',namespace=other?'Другой':'Жизнь',lang=other?'liter':'javascript',file='main.'+(other?'ter':'js'),defaults=other?{secret:'beta',events:0}:{secret:'alpha',events:0,activation:0,deactivation:0,disposed:0};
 const m={schemaVersion:1,apiVersion:'1',id,name:other?'Другой пакет':'Жизненный цикл',version:updated?'1.1.0':'1.0.0',engine:'>=1.0.0-beta.2 <2.0.0',namespace,entrypoints:{runtime:{language:lang,path:file}},dependencies:{},exports:{web:true,windows:true},permissions:['runtime.commands','runtime.events','storage'],assets:[],commands:[command],tools:[],events:[{name:'пульс',event:'событие:пульс'}],lifecycle:other?{}:{runtime:['activate','deactivate','dispose']},storage:{version:updated?2:1,defaults,migrate:updated}};
 let code=other?'асинхронная функция секрет()\n    значение=ожидай(получи_хранилище("secret"))\n    верни значение\nконец\nасинхронная функция пульс(контекст)\n    n=ожидай(получи_хранилище("events",0))\n    результат=ожидай(запиши_хранилище("events",n+1))\nконец\nкоманда_аддона("секрет",секрет)\nсобытие_аддона("пульс",пульс)\n':'async function inc(k){let n=await LiterAddon.storageGet(k,0);await LiterAddon.storageSet(k,n+1);return n+1}\nLiterAddon.command("секрет",async()=>await LiterAddon.storageGet("secret"));\nLiterAddon.event("пульс",async e=>{let n=await inc("events");await LiterAddon.emit("готово",[n])});\nLiterAddon.activate(async()=>{await inc("activation")});\nLiterAddon.deactivate(async()=>{await inc("deactivation")});\nLiterAddon.dispose(async()=>{await inc("disposed")});\n'+(updated?'LiterAddon.migrate((from,to,data)=>({...data,versioned:"v2"}));':'');
 return zip([{name:'manifest.json',data:JSON.stringify(m)},{name:file,data:code}])
}
const script='# События и изолированное хранилище пакетов.\nитог=0\nсекреты=[]\nменю(да)\nгуи_кнопка("пульс","Пульс",10,72,36,15,"зелёный")\nгуи_кнопка("читай","Читать",54,72,36,15,"синий")\nпри "гуи:пульс"\n    вызови("пульс",1)\nконец\nпри событие("Жизнь.готово")\n    итог=аргументы[0]\nконец\nпри "гуи:читай"\n    а=ожидай(Жизнь.секрет())\n    б=ожидай(Другой.секрет())\n    секреты=[а,б]\nконец\n';
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-addon-life-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:1500,height:930}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(15000);await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  for(let [name,data] of [['life',pkg()],['other',pkg({other:true})],['update',pkg({updated:true})]])await fs.writeFile(path.join(tmp,name+'.teraddon'),data);
  const c=n=>p.locator('#addonList53 section').filter({hasText:n}),btn=(n,t)=>c(n).getByRole('button',{name:t,exact:true}),manager=()=>p.evaluate(()=>activateWork11('Аддоны'));
  async function install(name,update=false){await p.locator('#addonFile53').setInputFiles(path.join(tmp,name+'.teraddon'));await p.locator('#addonOpen26').getByRole('button',{name:update?'Обновить и разрешить аддон':'Установить и разрешить аддон',exact:true}).click();await p.waitForFunction(()=>!workspaceBusy12&&!$('addonOpen26'))}
  await p.evaluate(s=>load(s,'жизнь.ter'),script);await manager();await install('life');await p.waitForFunction(()=>addonLock53()['test.lifecycle']?.enabled);await install('other');await p.waitForFunction(()=>addonLock53()['test.other']?.enabled);
  async function game(cycle,read=false){
   await p.evaluate(()=>activateWork11('Код',false));await p.locator('#run').click();await p.waitForFunction(()=>running&&addonRun53.workers.size===2);
   let prior=await p.evaluate(()=>projectExtra10.addonStorage55['test.other'].runtime.data.events);await p.locator('[data-widget="пульс"]').click();await p.waitForFunction(n=>rt.globals.итог===n,cycle);await p.waitForFunction(n=>projectExtra10.addonStorage55['test.other'].runtime.data.events===n,prior+1);
   if(read){await p.locator('[data-widget="читай"]').click();await p.waitForFunction(()=>rt.globals.секреты.length===2);assert.deepEqual(await p.evaluate(()=>rt.globals.секреты),['alpha','beta'])}
   await p.locator('#stop').click();await p.evaluate(async()=>{await addonClosing55;return true});await p.waitForFunction(()=>document.querySelectorAll('iframe[title^="Изолированный аддон"]').length===0);assert.equal(await p.evaluate(()=>addonRun53.workers.size),0);await manager()
  }
  for(let i=1;i<=10;i++){
   await game(i,i===1);
   let state=await p.evaluate(()=>projectExtra10.addonStorage55);let d=state['test.lifecycle'].runtime.data,o=state['test.other'].runtime.data;
   assert.deepEqual([d.activation,d.events,d.deactivation,d.disposed,o.events],[i,i,i,i,i]);assert.equal(d.secret,'alpha');assert.equal(o.secret,'beta');
   await btn('Жизненный цикл','Отключить').click();await p.waitForFunction(()=>!addonLock53()['test.lifecycle'].enabled);await btn('Другой пакет','Отключить').click();await p.waitForFunction(()=>!addonLock53()['test.other'].enabled);
   await p.evaluate(()=>addonEventDispatch55('событие:пульс',[99]));assert.equal(await p.evaluate(()=>projectExtra10.addonStorage55['test.lifecycle'].runtime.data.events),i);
   await btn('Жизненный цикл','Включить / разрешить').click();await p.waitForFunction(()=>addonLock53()['test.lifecycle'].enabled);await btn('Другой пакет','Включить / разрешить').click();await p.waitForFunction(()=>addonLock53()['test.other'].enabled);
  }
  await install('update',true);await p.waitForFunction(()=>addonLock53()['test.lifecycle'].version==='1.1.0');await game(11);
  let migrated=await p.evaluate(()=>projectExtra10.addonStorage55['test.lifecycle'].runtime);assert.equal(migrated.version,2);assert.equal(migrated.data.versioned,'v2');assert.equal(migrated.data.events,11);
  await btn('Жизненный цикл','Вернуть 1.0.0').click();await p.waitForFunction(()=>addonLock53()['test.lifecycle'].version==='1.0.0');let reverted=await p.evaluate(()=>projectExtra10.addonStorage55['test.lifecycle'].runtime);assert.equal(reverted.version,1);assert.equal(reverted.data.versioned,undefined);assert.equal(reverted.data.events,10);await game(11);
  const html=await p.evaluate(()=>gameHTML()),file=path.join(tmp,'life.html');await fs.writeFile(file,html);const context=await browser.newContext();
  async function exported(expected,filename=file){let web=await context.newPage();web.on('pageerror',e=>errors.push(e.message));web.on('dialog',d=>d.accept());await web.goto(pathToFileURL(filename).href);await web.locator('#gameStart').click();await web.waitForFunction(()=>running&&addonRun53.workers.size===2);assert.equal(await web.evaluate(()=>projectExtra10.addonStorage55),undefined);await web.locator('[data-widget="пульс"]').click();await web.waitForFunction(n=>rt.globals.итог===n,expected);await web.evaluate(async()=>{stop();await addonClosing55});await web.close()}
  await exported(1);await exported(2);
  const distinct=await p.evaluate(()=>{const old=projectExtra10.storageId55;try{projectExtra10.storageId55=crypto.randomUUID();return gameHTML()}finally{projectExtra10.storageId55=old}}),otherFile=path.join(tmp,'life-other.html');await fs.writeFile(otherFile,distinct);await exported(1,otherFile);await context.close();assert.deepEqual(errors,[]);
  console.log('Addon lifecycle PASS: 10 actual enable/disable/play/stop cycles, activate/deactivate/dispose counts, scoped JS/Liter event and storage, no iframe/listener accumulation, migration and storage rollback, standalone persistence and separate game identity.')
 }finally{await browser.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});

