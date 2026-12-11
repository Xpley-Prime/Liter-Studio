const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core'),{zip}=require('./addon-zip-fixture.cjs'),contract=require('../engine/addon-contract.cjs');
function make(other=false){
 const id=other?'test.panel-liter':'test.panel-js',namespace=other?'ПанельЛ':'ПанельЖ',name=other?'Панель Литера':'Панель JavaScript',label=other?'Л-Смета':'JS-Смета',lang=other?'liter':'javascript',file=other?'main.ter':'main.js';
 const m={schemaVersion:1,apiVersion:'1',version:'1.0.0',id,name,namespace,engine:'>=1.0.0-beta.2 <2.0.0',dependencies:{},exports:{web:true},assets:[],entrypoints:{editor:{language:lang,path:file}},permissions:['editor.tools','editor.code','editor.panels','editor.menu'],commands:[],
 tools:[{name:'расчёт',label:'Рассчитать',description:'Рассчитать стоимость'},{name:'вставка',label:'Вставить',description:'Вставить строку'},{name:'меню',label:'Открыть справку',description:'Показать сообщение'}],
 panels:[{name:'смета',label,description:'Расчёт количества ресурсов',fields:[{name:'цена',label:'Цена',type:'число',default:5},{name:'количество',label:'Количество',type:'число',default:2},{name:'имя',label:'Название',type:'строка',default:'камень',options:['камень','дерево']},{name:'скидка',label:'Скидка',type:'логика',default:false}],actions:[{name:'расчёт',label:'Рассчитать стоимость',tool:'расчёт'},{name:'вставка',label:'Вставить результат',tool:'вставка'}]}],menu:[{name:'справка',label:other?'Справка о Л':'Справка о JS',location:'Проект',tool:'меню'}]};
 const js='LiterAddon.tool("расчёт",c=>({действие:"сообщение",текст:c.поля.имя+": "+c.поля.цена*c.поля.количество*(c.поля.скидка?0.5:1)}));\nLiterAddon.tool("вставка",c=>({действие:"вставить",текст:"\\n# Смета "+c.поля.имя+"\\n"}));\nLiterAddon.tool("меню",c=>({действие:"сообщение",текст:"Справка: "+c.меню}));';
 const ter='функция расчёт(к)\n    сумма=к.поля.цена*к.поля.количество\n    если к.поля.скидка\n        сумма=сумма/2\n    конец\n    верни {"действие":"сообщение","текст":к.поля.имя+": "+сумма}\nконец\nфункция вставка(к)\n    верни {"действие":"вставить","текст":"\\n# Смета "+к.поля.имя+"\\n"}\nконец\nфункция меню_аддона(к)\n    верни {"действие":"сообщение","текст":"Справка: "+к.меню}\nконец\nинструмент_аддона("расчёт",расчёт)\nинструмент_аддона("вставка",вставка)\nинструмент_аддона("меню",меню_аддона)\n';
 if(!other){m.entrypoints.runtime={language:'javascript',path:'runtime.js'};m.permissions.push('runtime.commands');m.commands=[{name:'проба',params:[],returns:'число',description:'Проба'}]}
 const data=zip([{name:'manifest.json',data:JSON.stringify(m)},{name:file,data:other?ter:js},...(!other?[{name:'runtime.js',data:'LiterAddon.command("проба",()=>23)'}]:[])]);
 return {m,data,id,label}
}
(async()=>{
 const a=make(),b=make(true),tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-addon-panel-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  assert.throws(()=>contract.manifest({...a.m,permissions:a.m.permissions.filter(x=>x!=='editor.panels')}),/editor.panels/);
  assert.throws(()=>contract.manifest({...a.m,panels:[{...a.m.panels[0],actions:[{name:'неизвестно',label:'Неверно',tool:'nope'}]}]}),/инструмент/);
  const p=await browser.newPage({viewport:{width:1500,height:930}}),errors=[],dialogs=[];let refuse=false;
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{dialogs.push(d.message());if(refuse&&d.type()==='confirm'){refuse=false;d.dismiss()}else d.accept()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await p.evaluate(()=>{load('# Исходный код\n','смета.ter');activateWork11('Аддоны')});
  for(let row of [a,b]){
   let file=path.join(tmp,row.id+'.teraddon');await fs.writeFile(file,row.data);await p.locator('#addonFile53').setInputFiles(file);await p.locator('#addonOpen26').getByRole('button',{name:'Установить и разрешить аддон',exact:true}).click();await p.waitForFunction(()=>!workspaceBusy12&&!$('addonOpen26'));
  }
  const dlg=p.locator('#addonPanel56'),out=dlg.locator('#addonPanelOutput56'),button=label=>dlg.getByRole('button',{name:label,exact:true});
  async function select(row){
   let key='@panel:'+row.id+':смета',nav=p.locator('[data-work10="'+key+'"]');
   if(await nav.isVisible())await nav.click();else{await p.locator('#workMore11').click();await p.locator('[data-overflow-work11="'+key+'"]').click()}
   await dlg.waitFor({state:'visible'});assert.equal(await p.evaluate(()=>dockedId11),'addonPanel56');assert.match(await dlg.locator('h2').innerText(),new RegExp(row.label));return key
  }
  await select(a);await dlg.getByLabel('Цена',{exact:true}).fill('12');await dlg.getByLabel('Количество',{exact:true}).fill('4');await dlg.getByLabel('Название',{exact:true}).selectOption({label:'дерево'});await dlg.getByLabel('Скидка',{exact:true}).check();await button('Рассчитать стоимость').click();await p.waitForFunction(()=>document.getElementById('addonPanelOutput56')?.textContent==='дерево: 24');
  await select(b);await dlg.getByLabel('Цена',{exact:true}).fill('7');await dlg.getByLabel('Количество',{exact:true}).fill('6');await button('Рассчитать стоимость').click();await p.waitForFunction(()=>!document.querySelector('#addonPanel56 [data-addon-action56]').disabled);assert.equal(await out.innerText(),'камень: 42');
  await select(a);assert.equal(await dlg.getByLabel('Цена',{exact:true}).inputValue(),'12');assert.equal(await dlg.getByLabel('Скидка',{exact:true}).isChecked(),true);
  let initial=await p.locator('#code').inputValue();refuse=true;await button('Вставить результат').click();await p.waitForFunction(()=>document.getElementById('addonPanelOutput56')?.textContent==='Отменено');assert.equal(await p.locator('#code').inputValue(),initial);
  await button('Вставить результат').click();await p.waitForFunction(()=>settings10.workspace==='Код'&&code.value.includes('# Смета дерево'));
  await p.locator('[data-menu11="Проект"]').click();await p.locator('[data-addon-menu56="test.panel-liter:справка"]').click();await p.waitForFunction(()=>!document.querySelector('.menuPopup11:popover-open'));await new Promise(r=>setTimeout(r,100));assert.ok(dialogs.some(x=>x==='Справка: справка'),dialogs.join('\n'));
  let html=await p.evaluate(()=>gameHTML());assert.ok(!html.includes('JS-Смета'));assert.ok(!html.includes('Справка о Л'));const gameFile=path.join(tmp,'game.html');await fs.writeFile(gameFile,html);
  const game=await browser.newPage();game.on('pageerror',e=>errors.push(e.message));await game.goto(pathToFileURL(gameFile).href);await game.locator('#gameStart').click();await game.waitForFunction(()=>running&&addonRun53.workers.size===1);assert.equal(await game.evaluate(()=>addonLock53()['test.panel-js'].manifest.panels.length),0);assert.equal(await game.evaluate(()=>document.querySelectorAll('[data-addon-extension56]').length),0);await game.close();
  await p.evaluate(()=>activateWork11('Аддоны'));const card=p.locator('#addonList53 section').filter({hasText:'Панель JavaScript'});await card.getByRole('button',{name:'Отключить',exact:true}).click();await p.waitForFunction(()=>!addonLock53()['test.panel-js'].enabled);assert.equal(await p.locator('[data-work10="@panel:test.panel-js:смета"]').count(),0);assert.equal(await p.locator('[data-addon-menu56="test.panel-js:справка"]').count(),0);assert.equal(await p.evaluate(()=>addonEditorWorkers53.size),0);assert.deepEqual(errors,[]);
  console.log('Addon panels PASS: real docked workspaces in both SDK languages, typed inputs and options, independent form state, menu action, confirmation/refusal, removal on disable, editor-free exported runtime.')
 }finally{await browser.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
