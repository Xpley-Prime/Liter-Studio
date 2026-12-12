const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-tabs-'));
 let app;
 try{
  const project=JSON.parse(await fs.readFile('EXAMPLES/DISPATCH.terproj','utf8'));
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const page=app?await app.firstWindow():await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(!app)await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await page.evaluate(raw=>restoreProject(raw),project);await page.evaluate(()=>run());
  async function play(p){
   const map=p.getByRole('tab',{name:'Карта'}),radio=p.getByRole('tab',{name:'Связь'}),log=p.getByRole('tab',{name:'Журнал'});
   await map.waitFor();assert.equal(await map.getAttribute('aria-selected'),'true');
   assert.equal(await p.getByRole('tabpanel').count(),1);
   await map.focus();await map.press('End');assert.equal(await radio.evaluate(e=>e===document.activeElement),true);
   assert.equal(await p.getByRole('tabpanel',{name:'Связь'}).isVisible(),true);
   const send=p.getByRole('button',{name:'Отправить сигнал'}),tip=p.getByRole('tooltip');
   await send.hover();await tip.waitFor();assert.equal(await tip.innerText(),'Занести ответ поста в журнал');
   assert.equal(await send.getAttribute('aria-describedby'),await tip.getAttribute('id'));
   await p.keyboard.press('Escape');await tip.waitFor({state:'detached'});
   await send.focus();await tip.waitFor();await send.click();await tip.waitFor({state:'detached'});
   await p.waitForFunction(()=>document.querySelector('[data-widget="запись"]')?.getAttribute('aria-label')==='Сигнал принят');
   assert.equal(await log.getAttribute('aria-selected'),'true');assert.equal(await p.getByRole('tabpanel',{name:'Журнал'}).count(),1);
   await log.focus();await log.press('ArrowRight');await radio.press('ArrowRight');
   assert.equal(await map.getAttribute('aria-selected'),'true');await radio.click();
   const events=await p.evaluate(()=>{const a=engine.api;a.гуи_вкладка('разделы',2);return a.гуи_события().filter(e=>e.тип==='change'&&e.имя==='разделы').map(e=>e.значение)});
   assert.deepEqual(events,[2,1,2,0,2]);assert.equal(await p.getByRole('tabpanel').count(),1);
  }
  await play(page);
  const file=path.join(dir,'dispatch.html');await fs.writeFile(file,await page.evaluate(()=>gameHTML()));
  const game=await browser.newPage();await game.goto(pathToFileURL(file).href);await game.locator('#gameStart').click();await play(game);await game.close();
  const mobile=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  const phone=await mobile.newPage(),session=await mobile.newCDPSession(phone);
  await phone.goto(pathToFileURL(file).href);await phone.locator('#gameStart').tap();await phone.getByRole('tab',{name:'Связь'}).tap();
  const signal=phone.getByRole('button',{name:'Отправить сигнал'}),box=await signal.boundingBox(),point={x:box.x+box.width/2,y:box.y+box.height/2};
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await phone.getByRole('tooltip').waitFor();
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+20,y:point.y}]});
  await phone.getByRole('tooltip').waitFor({state:'detached'});
  await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await mobile.close();
  const rejects=await page.evaluate(()=>{
   const a=engine.api;let errors=0;
   for(const fn of [()=>a.гуи_вкладка('разделы',-1),()=>a.гуи_страница('сигнал','разделы',0),()=>a.гуи_вкладки('x',[]),()=>a.гуи_страница('карта','разделы',3)]){
    try{fn()}catch{errors++}
   }
   a.гуи_страница('карта','');engine.render();return errors;
  });
  assert.equal(rejects,4);assert.equal(await page.locator('[data-widget="карта"]').getAttribute('role'),null);
  await page.evaluate(()=>{load('меню(да)','editor.ter');$('guiEditor').click()});
  await page.locator('#guiType').selectOption('вкладки');await page.locator('#guiAdd').click();
  const labels=page.getByLabel('Названия вкладок',{exact:true});await labels.fill('Обзор\nЗаявки');await labels.press('Tab');
  await page.locator('#guiType').selectOption('контейнер');await page.locator('#guiAdd').click();
  await page.getByLabel('Панель вкладок',{exact:true}).selectOption('вкладки1');
  const index=page.getByLabel('Номер страницы',{exact:true});await index.fill('1');await index.press('Tab');
  assert.equal(await page.evaluate(()=>guiItems[1].tabIndex),1);
  await page.locator('#guiUndo14').click();assert.equal(await index.inputValue(),'0');
  await page.locator('#guiRedo14').click();assert.equal(await index.inputValue(),'1');
  const tip=page.getByLabel('Подсказка',{exact:true});await tip.fill('Активные заявки');await tip.press('Tab');
  await page.locator('#guiApply').click();await page.evaluate(()=>run());
  const tabs=page.getByRole('tab',{name:'Заявки'});await tabs.click();assert.equal(await page.getByRole('tabpanel',{name:'Заявки'}).isVisible(),true);
  assert.equal(await page.evaluate(()=>engine.api.гуи('контейнер1').подсказка),'Активные заявки');
  assert.deepEqual(errors,[]);console.log('Dispatch PASS: mouse, keyboard, ARIA tab panels, notifications, focus and hover tooltips, emulated touch hold and movement, editor, undo, redo, exported game.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
