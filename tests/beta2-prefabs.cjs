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
  await button('lvAdd');await edit('Имя','плафон');await edit('X',2);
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
  await row('А/плафон');await edit('Ширина',3);
  await row('Б/плафон');await edit('Высота',4);
  const size=await page.locator('[data-level-name]').count();
  await namedAction('lvSpawn32','А');assert.equal(await page.locator('[data-level-name]').count(),size);
  await page.waitForFunction(()=>document.getElementById('lvMsg').textContent.includes('занято'));
  await button('lvApply');
  const saved=await page.evaluate(()=>pack());
  assert.ok(saved.code.endsWith(source));
  assert.equal(saved.levelPrefabs.length,1);
  assert.equal(saved.levelPrefabs[0].nodes[1].w,1);
  const nodes=JSON.parse(saved.code.split('\n')[1].slice(9));
  assert.deepEqual(nodes.find(n=>n.name==='А/плафон').prefab.overrides,{w:3});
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
  const protectedEdit=await page.evaluate(()=>{
   code.value=code.value.replace('# ДАННЫЕ ','# внешнее изменение ');
   const latest=code.value;document.getElementById('lvApply').click();
   return {preserved:code.value===latest,message:document.getElementById('lvMsg').textContent};
  });
  assert.ok(protectedEdit.preserved);assert.match(protectedEdit.message,/изменился/);
  console.log('ENG-03 PASS: hierarchy captured, Undo/Redo, .terproj disk round trip, two independent saved overrides, source retained, duplicate rejected, public spawn in standalone HTML.');
 }finally{if(browser)await browser.close();fs.rmSync(temp,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exitCode=1});
