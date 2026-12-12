const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-components-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let app;
 try{
  let p;
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
  }else{p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const script='# Физическая мастерская\nкамера(0,2,-6,0,-12)\nтело2=экземпляр_префаба("Снаряд","копия",3,4,4)';
  await p.evaluate(code=>{load(code,'мастерская.ter');activateWork11('Сцена')},script);
  const click=id=>p.locator('#'+id).click(),field=n=>p.locator('#lvProps').getByLabel(n,{exact:true}),edit=async(n,value)=>{const f=field(n);await f.fill(String(value));await f.press('Tab')};
  const row=name=>p.locator('#lvList [data-level-name="'+name+'"]').click();
  await p.locator('#lvType').selectOption('пол');await click('lvAdd');await edit('Имя','площадка');await edit('Ширина',12);await edit('Глубина',12);
  await field('Физическое тело').check();await field('Режим тела').selectOption('статическое');
  await p.locator('#lvType').selectOption('шар');await click('lvAdd');await edit('Имя','снаряд');await edit('Y',4);await edit('X',-2);
  await field('Физическое тело').check();await field('Форма тела').selectOption('шар');await edit('Масса',3);await edit('Трение',.2);await edit('Упругость',.4);
  await field('Родитель').selectOption('площадка');assert.equal(await field('Родитель').inputValue(),'');
  await field('Материал объекта').check();await edit('Прозрачность',.75);await edit('Свечение',.3);
  await field('Коллайдер и физический слой').check();await field('Форма коллайдера').selectOption('сфера');await edit('Слой столкновений','снаряды');
  await field('Источник света').check();await edit('Сила света',1.5);await edit('Радиус света',3);
  await edit('Теги через запятую','мяч, опасность');
  await p.getByRole('button',{name:'Добавить компонент',exact:true}).click();await field('Имя компонента 1').fill('боеприпас');
  await field('Данные компонента 1').fill('{"заряд":7,"активен":true,"эффекты":[null,"искры"]}');
  await p.getByRole('button',{name:'Применить компонент',exact:true}).click();
  await click('lvUndo');await row('снаряд');assert.equal(await field('Имя компонента 1').inputValue(),'Компонент');
  await click('lvRedo');await row('снаряд');assert.equal(await field('Имя компонента 1').inputValue(),'боеприпас');
  await click('lvCapture32');await p.locator('#nameValue').fill('Снаряд');await p.locator('#nameDialog button[value="ok"]').click();
  await click('lvApply');const saved=await p.evaluate(()=>pack());
  if(process.argv.includes('--write-example'))await fs.writeFile('EXAMPLES/COMPONENT_WORKSHOP.terproj',JSON.stringify(saved,null,2)+'\n');
  assert.ok(saved.code.endsWith(script));assert.ok(saved.code.includes('твёрдое_тело("снаряд", "динамическое", 3, "шар")'));
  const record=saved.levelPrefabs[0].nodes[0].components47;assert.equal(record.physics.mass,3);assert.deepEqual(record.tags,['мяч','опасность']);assert.equal(record.custom[0].data.активен,true);
  await p.evaluate(async q=>{await restoreProject(q);activateWork11('Сцена')},saved);await row('снаряд');assert.equal(await field('Масса').inputValue(),'3');
  assert.equal(await field('Прозрачность').inputValue(),'0.75');
  await click('lvApply');
  const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'components.html');await fs.writeFile(file,html);
  const web=await browser.newPage({viewport:{width:1280,height:800}});await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();
  await web.waitForFunction(()=>engine.api.есть('копия'));const state=await web.evaluate(()=>{
   const a=engine.api,o=a.объект('снаряд'),copy=a.объект('копия'),one=a.компонент(o,'боеприпас'),two=a.компонент(copy,'боеприпас');two.заряд=11;
   return {a:a.состояние_тела(o),b:a.состояние_тела(copy),tags:a.теги(copy),alpha:copy.прозрачность,emission:copy.свечение,one:one.заряд,two:two.заряд,active:one.активен,effects:one.эффекты,lights:engine.metrics().свет};
  });
  assert.equal(state.a.масса,3);assert.equal(state.b.масса,3);assert.equal(state.b.режим,'динамическое');assert.deepEqual(state.tags,['мяч','опасность']);
  assert.equal(state.alpha,.75);assert.equal(state.emission,.3);assert.equal(state.one,7);assert.equal(state.two,11);assert.equal(state.active,true);assert.deepEqual(state.effects,[null,'искры']);assert.equal(state.lights,2);
  await web.waitForFunction(()=>{const a=engine.api;return a.объект('снаряд').у<1&&a.объект('копия').у<1},{},{timeout:10000});
  await web.close();assert.deepEqual(errors,[]);console.log('Level components PASS: inspector physics, light, material, collision, tags and JSON data; undo/redo, saved prefab independence, generated code and two falling balls in exported game.');
 }finally{await app?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
