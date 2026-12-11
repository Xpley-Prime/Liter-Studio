const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core'),{zip}=require('./addon-zip-fixture.cjs'),{createLiterServer}=require('../server/liter-server.cjs');
const base={schemaVersion:1,apiVersion:'1',engine:'>=1.0.0-beta.2 <2.0.0',version:'1.0.0',dependencies:{},exports:{web:true,windows:true},assets:[],tools:[]};
const cmd=(name,returns,params=[])=>({name,returns,params,description:name});
const a={...base,id:'test.net-js',name:'Сеть JS',namespace:'СвязьJS',entrypoints:{runtime:{language:'javascript',path:'main.js'}},permissions:['runtime.commands','runtime.events','runtime.network.read','runtime.network.send'],commands:[cmd('состояние','словарь'),cmd('сообщи','логика',[{name:'текст',type:'строка'}])],events:[{name:'приём',event:'событие:сеть_чат'}]};
const js='LiterAddon.command("состояние",async()=>({state:await LiterAddon.networkState(),players:await LiterAddon.networkPlayers(),objects:await LiterAddon.networkObjects()}));\nLiterAddon.command("сообщи",text=>LiterAddon.networkChat(text));\nLiterAddon.event("приём",async ctx=>{await LiterAddon.emit("получено",[ctx.аргументы[0].text])});';
const b={...base,id:'test.net-liter',name:'Сеть Литер',namespace:'СвязьЛ',entrypoints:{runtime:{language:'liter',path:'main.ter'}},permissions:['runtime.commands','runtime.network.read'],commands:[cmd('проверь','словарь')]};
const ter='асинхронная функция проверь()\n    ст=ожидай(сеть_аддона())\n    игроки=ожидай(игроки_аддона())\n    отказ=нет\n    попробуй\n        ответ=ожидай(чат_аддона("Запрещено"))\n    поймай ошибка\n        отказ=да\n    конец\n    верни {"статус":ст.статус,"игроки":игроки,"отказ":отказ}\nконец\nкоманда_аддона("проверь",проверь)\n';
const pkg=(m,file,data)=>zip([{name:'manifest.json',data:JSON.stringify(m)},{name:file,data}]);
(async()=>{
 const server=createLiterServer({entities:[{id:'orb',kind:'cube',x:2,y:0,z:0,properties:{on:true}}]}),tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-addon-net-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  const {url}=await server.start(),p=await browser.newPage({viewport:{width:1500,height:930}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const source='меню(да)\nитог=пусто\nитог_л=пусто\nуспех=нет\nчат=""\nгуи_кнопка("проверка","Проверить",10,20,35,12,"зелёный")\nсеть_подключись('+JSON.stringify(url)+',"addon","Игрок")\nпри "гуи:проверка"\n    итог=ожидай(СвязьJS.состояние())\n    итог_л=ожидай(СвязьЛ.проверь())\n    успех=ожидай(СвязьJS.сообщи("Разрешено"))\nконец\nпри событие("СвязьJS.получено")\n    чат=аргументы[0]\nконец\n';
  await p.evaluate(s=>{load(s,'сеть_sdk.ter');activateWork11('Аддоны')},source);
  for(let [name,data] of [['js.teraddon',pkg(a,'main.js',js)],['liter.teraddon',pkg(b,'main.ter',ter)]]){let f=path.join(tmp,name);await fs.writeFile(f,data);await p.locator('#addonFile53').setInputFiles(f);await p.locator('#addonOpen26').getByRole('button',{name:'Установить и разрешить аддон',exact:true}).click();await p.waitForFunction(()=>!workspaceBusy12&&!$('addonOpen26'))}
  async function play(page){
   await page.waitForFunction(()=>network57?.status==='connected'&&network57.latest().players.length===1);await page.locator('[data-widget="проверка"]').click();await page.waitForFunction(()=>rt.globals.успех===true&&rt.globals.чат==='Разрешено');
   let r=await page.evaluate(()=>({a:rt.globals.итог,b:rt.globals.итог_л,id:network57.id}));assert.equal(r.a.state.статус,'connected');assert.equal(r.a.players[0].id,r.id);assert.equal(r.a.objects[0].properties.on,true);assert.equal(r.b.статус,'connected');assert.equal(r.b.игроки[0].id,r.id);assert.equal(r.b.отказ,true);
  }
  await p.evaluate(()=>activateWork11('Код',false));await p.locator('#run').click();await play(p);await p.locator('#stop').click();await p.evaluate(async()=>{await addonClosing55});await p.waitForFunction(()=>addonRun53.workers.size===0);
  const html=await p.evaluate(()=>gameHTML()),file=path.join(tmp,'net.html');await fs.writeFile(file,html);const g=await browser.newPage();g.on('pageerror',e=>errors.push(e.message));await g.goto(pathToFileURL(file).href);await g.locator('#gameStart').click();await play(g);await g.evaluate(async()=>{stop();await addonClosing55});await g.close();assert.deepEqual(errors,[]);
  console.log('Addon network PASS: JS/Liter scoped network read, explicit send permission, real server chat and event subscription, denied Liter send, standalone HTML.')
 }finally{await browser.close();await server.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});

