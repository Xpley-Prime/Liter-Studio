const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-radio-'));let app;
 try{
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const p=app?await app.firstWindow():await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  if(!app)await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const raw=JSON.parse(await fs.readFile('EXAMPLES/RADIO_ROOM.terproj','utf8'));
  await p.evaluate(raw=>restoreProject(raw),raw);await p.evaluate(()=>run());
  async function play(page){
   const radio=page.getByRole('button',{name:'Передатчик',exact:true}),actions=page.getByRole('button',{name:'Действия',exact:true}),panel=page.getByRole('dialog',{name:'Подтверждение вызова'}),send=page.getByRole('button',{name:'Передать',exact:true}),cancel=page.getByRole('button',{name:'Отмена',exact:true});
   const message=page.locator('[data-widget="состояние"]');
   await radio.click({button:'right'});await page.getByRole('menuitem',{name:'Осмотреть'}).click();
   await page.waitForFunction(()=>engine.api.гуи('состояние').текст==='Передатчик исправен');
   await radio.focus();await radio.press('Shift+F10');
   const first=page.getByRole('menuitem',{name:'Осмотреть'});await first.press('End');await page.getByRole('menuitem',{name:'Вызвать пост'}).press('Enter');
   await panel.waitFor();assert.equal(await panel.getAttribute('aria-modal'),'true');
   assert.ok(await page.locator('[data-widget="рация"]').evaluate(e=>e.inert));
   assert.ok(await send.evaluate(e=>e===document.activeElement));await send.press('Shift+Tab');assert.ok(await cancel.evaluate(e=>e===document.activeElement));await cancel.press('Tab');assert.ok(await send.evaluate(e=>e===document.activeElement));
   await send.press('Escape');await panel.waitFor({state:'hidden'});
   assert.ok(await radio.evaluate(e=>e===document.activeElement));assert.equal(await page.evaluate(()=>engine.modalOpen),false);
   await actions.click();await page.getByRole('menuitem',{name:'Вызвать пост'}).click();
   await send.click();await panel.waitFor({state:'hidden'});assert.equal(await message.getAttribute('aria-label'),'Пост подтвердил вызов');
   await radio.click({button:'right'});await actions.click();await page.getByRole('menu').waitFor();
   await page.getByRole('menuitem',{name:'Осмотреть'}).press('Escape');await page.getByRole('menu').waitFor({state:'hidden'});
  }
  await play(p);const file=path.join(dir,'game.html');await fs.writeFile(file,await p.evaluate(()=>gameHTML()));
  const game=await browser.newPage();await game.goto(pathToFileURL(file).href);await game.locator('#gameStart').click();await play(game);await game.close();
  const touch=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  const phone=await touch.newPage();await phone.goto(pathToFileURL(file).href);await phone.locator('#gameStart').tap();
  await phone.getByRole('button',{name:'Действия'}).tap();await phone.getByRole('menuitem',{name:'Вызвать пост'}).tap();
  await phone.getByRole('button',{name:'Передать',exact:true}).tap();
  await phone.waitForFunction(()=>engine.api.гуи('состояние').текст==='Пост подтвердил вызов');await touch.close();
  const flags=await p.evaluate(()=>{
   const a=engine.api;a.гуи_панель('заметка',4,4,40,20,'зелёный');a.гуи_окно('заметка','Заметка',false,true);engine.render();
   const result=[engine.modalOpen,a.гуи_показать_окно('заметка'),document.querySelector('[data-widget="рация"]').inert];
   a.гуи_контекст('рация',[]);result.push(a.гуи_открыть_контекст('рация'));
   try{a.гуи_контекст('рация',['']);result.push(false)}catch{result.push(true)}
   return result;
  });assert.deepEqual(flags,[false,true,false,false,true]);
  const stack=await p.evaluate(()=>{
   const a=engine.api;a.гуи_показать_окно('панель',true);
   a.гуи_панель('дочернее',5,5,30,30,'синий');a.гуи_окно('дочернее','Частота',true,true);engine.render();
   const lower=document.querySelector('[data-widget="панель"]');
   const blocked=lower.inert;
   a.гуи_удали('дочернее');engine.render();const resumed=!lower.inert&&engine.modalOpen;
   const radio=document.querySelector('[data-widget="рация"]');
   stop();return [blocked,resumed,engine.modalOpen,radio.inert||radio.isConnected];
  });assert.deepEqual(stack,[true,true,false,false]);
  await p.evaluate(()=>{load('меню(да)','визуальный.ter');$('guiEditor').click()});
  await p.locator('#guiType').selectOption('контейнер');await p.locator('#guiAdd').click();
  const title=p.getByLabel('Заголовок игрового окна',{exact:true});await title.fill('Пульт');await title.press('Tab');
  await p.getByLabel('При запуске',{exact:true}).selectOption('открыто');
  const list=p.getByLabel('Пункты контекстного меню',{exact:true});await list.fill('Камера\nРадио');await list.press('Tab');
  assert.deepEqual(await p.evaluate(()=>guiItems[0].contextItems),['Камера','Радио']);
  await p.locator('#guiUndo14').click();assert.equal(await list.inputValue(),'');await p.locator('#guiRedo14').click();assert.equal(await list.inputValue(),'Камера\nРадио');
  await p.locator('#guiApply').click();await p.evaluate(()=>run());await p.getByRole('dialog',{name:'Пульт'}).waitFor();
  assert.equal(await p.evaluate(()=>engine.api.гуи_открыть_контекст('контейнер1')),true);
  await p.getByRole('menuitem',{name:'Радио'}).waitFor();assert.deepEqual(errors,[]);
  console.log('Radio room PASS: menu choices, keyboard and pointer opening, accessible focus trap, cancellation, explicit confirmation, modeless window, visual editor and HTML export.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
