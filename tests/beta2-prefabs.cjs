const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

(async()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'liter-prefab-'));
 let browser;
 try{
  try{browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})}
  catch{browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']})}
  const page=await browser.newPage({viewport:{width:1500,height:930}});
  page.on('dialog',dialog=>dialog.accept());
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const source='пиши "# <<< ЛИТЕР УРОВЕНЬ"\n# заметка # >>> ЛИТЕР УРОВЕНЬ';
  await page.evaluate(source=>{load(source,'уровень.ter');activateWork11('Сцена')},source);
  const button=id=>page.locator('#'+id).click();
  const row=name=>page.locator('[data-level-name="'+name+'"]').click();
  const edit=async(label,value)=>{
   const input=page.locator('#lvProps').getByLabel(label,{exact:true});
   await input.fill(String(value));await input.press('Tab');
  };
  const namedAction=async(id,name)=>{
   await button(id);await page.locator('#nameValue').fill(name);
   await page.locator('#nameDialog button[value="ok"]').click();
  };
  await button('lvAdd');await edit('Имя','рама');
  await button('lvAdd');await edit('Имя','плафон');await edit('X',2);await edit('Слой рендеринга','освещение');
  await edit('Слой рендеринга','*');
  assert.equal(await page.getByLabel('Слой рендеринга',{exact:true}).inputValue(),'освещение');
  await page.getByLabel('Родитель',{exact:true}).selectOption('рама');
  await row('рама');await namedAction('lvCapture32','Светильник');
  await button('lvUndo');assert.equal(await page.locator('#lvPrefabs32 option').count(),1);
  await button('lvRedo');assert.equal(await page.locator('#lvPrefabs32 option').count(),2);
  await button('lvApply');
  const project=path.join(temp,'дом.terproj');
  fs.writeFileSync(project,await page.evaluate(()=>JSON.stringify(pack())));
  async function reopen(){
   await page.evaluate(async json=>{await restoreProject(JSON.parse(json));activateWork11('Сцена')},fs.readFileSync(project,'utf8'));
  }
  await reopen();
  await page.locator('#lvPrefabs32').selectOption({label:'Светильник'});
  await namedAction('lvSpawn32','А');await namedAction('lvSpawn32','Б');
  await row('А/плафон');await edit('Ширина',3);await edit('Слой рендеринга','ремонт');
  await row('Б/плафон');await edit('Высота',4);
  const size=await page.locator('[data-level-name]').count();
  await namedAction('lvSpawn32','А');assert.equal(await page.locator('[data-level-name]').count(),size);
  await page.waitForFunction(()=>document.getElementById('lvMsg').textContent.includes('занято'));
  await button('lvApply');
  const saved=await page.evaluate(()=>pack());
  assert.ok(saved.code.endsWith(source));
  assert.equal(saved.levelPrefabs.length,1);
  assert.equal(saved.levelPrefabs[0].nodes[1].w,1);
  assert.equal(saved.levelPrefabs[0].nodes[1].renderLayer,'освещение');
  assert.equal(saved.levelPrefabs[0].nodes[0].renderLayer,undefined);
  const nodes=JSON.parse(saved.code.split('\n')[1].slice(9));
  assert.deepEqual(nodes.find(n=>n.name==='А/плафон').prefab.overrides,{w:3,renderLayer:'ремонт'});
  assert.deepEqual(nodes.find(n=>n.name==='Б/плафон').prefab.overrides,{h:4});
  saved.code+='\nэкземпляр_префаба("Светильник", "В", 12, 5, 1)';
  fs.writeFileSync(project,JSON.stringify(saved));await reopen();
  await row('А/плафон');assert.equal(await page.getByLabel('Ширина',{exact:true}).inputValue(),'3');
  await row('Б/плафон');assert.equal(await page.getByLabel('Высота',{exact:true}).inputValue(),'4');
  const html=await page.evaluate(()=>gameHTML()),game=path.join(temp,'game.html');
  fs.writeFileSync(game,html);
  const exported=await browser.newPage();await exported.goto(pathToFileURL(game).href);
  await exported.locator('#gameStart').click();await exported.waitForFunction(()=>running,{},{timeout:6000});
  const result=await exported.evaluate(()=>{
   const a=engine.api;
   let duplicate=false;try{a.экземпляр_префаба('Светильник','В',0,0,0)}catch{duplicate=true}
   return {one:a.объект('А/плафон').ширина,two:a.объект('Б/плафон').высота,
    x:a.объект('В/плафон').х,parent:a.предок('В/плафон').имя,duplicate};
  });
  assert.deepEqual(result,{one:3,two:4,x:14,parent:'В',duplicate:true});
  const layers=await exported.evaluate(()=>{
   const a=engine.api;
   const layer=name=>a.слой_рендера(name);
   const camera='участок';
   const viewers=()=>a.статистика_цели_рендера(camera).поверхности;
   a.цель_рендера(camera,120,120,1,'освещение',0);
   a.поверхность_камеры('В/плафон',camera);
   a.копия('В/плафон','ручная копия');
   a.шаблон('сборка','В');
   a.создать_из_шаблона('сборка',2,0,0,'Г');
   const child='Г/В/плафон',initial=viewers();
   const assigned=['В','А/плафон','Б/плафон','В/плафон','ручная копия',child].map(layer);
   a.слой_рендера(child,'смена');
   a.поверхность_камеры('ручная копия',null);
   a.удали('Г');
   const survivors=viewers(),original=layer('В/плафон');
   a.удалить_цель_рендера(camera);
   a.создать_из_шаблона('сборка',0,0,0,'Д');
   const fallback=layer('Д/В/плафон');
   a.цель_рендера(camera,120,120,1,'освещение',0);
   const before=viewers();
   a.создать_из_шаблона('сборка',0,0,0,'Е');
   return {assigned,initial,survivors,original,fallback,before,after:viewers()};
  });
  assert.deepEqual(layers,{assigned:['основной','ремонт','освещение','освещение','освещение','освещение'],
   initial:3,survivors:1,original:'освещение',fallback:'освещение',before:0,after:1});
  console.log('Camera prefab PASS: editor layer, project round trip, exported overrides, clone, owned children, missing and recreated camera.');
  const protectedEdit=await page.evaluate(()=>{
   code.value=code.value.replace('# ДАННЫЕ ','# внешнее изменение ');
   const latest=code.value;document.getElementById('lvApply').click();
   return {preserved:code.value===latest,message:document.getElementById('lvMsg').textContent};
  });
  assert.ok(protectedEdit.preserved);assert.match(protectedEdit.message,/изменился/);
  console.log('ENG-03 PASS: hierarchy captured, Undo/Redo, .terproj disk round trip, two independent saved overrides, source retained, duplicate rejected, public spawn in standalone HTML.');
 }finally{if(browser)await browser.close();fs.rmSync(temp,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exitCode=1});
