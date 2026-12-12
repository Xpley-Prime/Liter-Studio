'use strict';
const {_electron,chromium}=require('./studio-playwright.cjs'),fs=require('node:fs/promises');
const assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-prefs-')),profile=path.join(temp,'profile'),folder=path.join(temp,'Каталог');
 const errors=[];let app,browser;
 async function ready(p){
  p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 }
 async function start(){
  app=await _electron.launch({executablePath:require('electron'),args:[path.resolve('.'),'--user-data-dir='+profile,'--disable-gpu'],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  const p=await app.firstWindow();await ready(p);return p;
 }
 async function edit(p){
  await p.locator('#settings10').click();
  await p.locator('#theme10').selectOption('Amber');await p.locator('#theme10').selectOption('Custom');
  const accent=p.locator('#palette83 input').nth(5);assert.equal(await accent.inputValue(),'#e8bd70');
  await accent.evaluate(c=>{c.value='#6fdbc3';c.dispatchEvent(new Event('input',{bubbles:true}))});
  await p.locator('#font10').selectOption('Courier New');await p.locator('#fontSize10').fill('17');
  await p.locator('#modelPrefs83 summary').click();await p.locator('#orbit83').press('End');await p.locator('#zoom83').press('Home');
  await p.locator('#lite83').check();await p.locator('#retro83').uncheck();
  await p.locator('#hotPrefs83 summary').click();await p.locator('#key83_run').selectOption('F6');
  assert.equal(await p.locator('#key83_stop').inputValue(),'F5');
  await p.locator('#key83_run').selectOption('F7');await p.locator('#key83_stop').selectOption('F8');
 }
 const close=async p=>p.locator('[data-close10="settingsDialog10"]').click();
 try{
  await fs.mkdir(folder);await fs.mkdir(profile);
  // Windows TEMP may contain an 8.3 alias. ProjectLibrary.setRoot resolves it.
  const realFolder=await fs.realpath(folder);
  let p=await start();const initial=await p.evaluate(()=>literDesktop.libraryPath());
  // Stub only the native chooser. The actual IPC, directory and disk config are used.
  await app.evaluate(({dialog},dir)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dir]})},folder);
  await edit(p);await p.locator('#folder83').click();await p.waitForFunction(path=>document.querySelector('#libraryPath83').textContent.toLowerCase()===path.toLowerCase(),realFolder);
  await close(p);await app.close();app=null;p=await start();
  assert.equal((await p.evaluate(()=>literDesktop.libraryPath())).toLowerCase(),realFolder.toLowerCase());
  assert.deepEqual(await p.evaluate(()=>[document.body.style.getPropertyValue('--accent'),settings10.font,settings10.fontSize,settings10.lite83,settings10.retro83,sensitivity83('orbit83'),sensitivity83('zoom83')]),['#6fdbc3','Courier New',17,true,false,3,.25]);
  await p.locator('#code').fill('куб("куб",0,1,2,1,1,1,"белый")');await p.keyboard.press('F7');
  await p.waitForFunction(()=>running);await p.locator('#code').click();await p.keyboard.press('F8');await p.waitForFunction(()=>!running);
  const png=await p.evaluate(()=>{let c=document.createElement('canvas'),g=c.getContext('2d');c.width=c.height=64;g.fillStyle='red';g.fillRect(0,0,64,64);return c.toDataURL().split(',')[1]});
  await p.locator('#assetFiles').setInputFiles({name:'paint.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await p.waitForFunction(()=>!workspaceBusy12&&LiterAssets.has('paint.png'));
  await p.locator('[data-work10="Модели"]').click();
  const canvas=p.locator('#modelCanvas');await canvas.waitFor();await canvas.scrollIntoViewIfNeeded();
  await p.locator('#modelTex').selectOption('paint.png');
  async function redPixels(){
   return p.evaluate(()=>{let count=0;const data=mc.getImageData(0,0,mcanvas.width,mcanvas.height).data;
    for(let i=0;i<data.length;i+=4)if(data[i]>200&&data[i+1]<30&&data[i+2]<30)count++;return count});
  }
  assert.ok(await redPixels()>500);
  await canvas.hover();const bounds=await canvas.boundingBox(),angle=await p.evaluate(()=>ma);
  await p.mouse.down({button:'right'});await p.mouse.move(bounds.x+bounds.width/2+14,bounds.y+bounds.height/2);
  assert.ok(Math.abs((await p.evaluate(()=>ma))-angle)>5);
  assert.equal(await redPixels(),0);await p.mouse.up({button:'right'});assert.ok(await redPixels()>500);
  const z=await p.evaluate(()=>modelZoom48());await canvas.hover();await p.mouse.wheel(0,-120);
  await p.waitForFunction(z=>modelZoom48()!==z,z);assert.equal(await p.evaluate(()=>modelZoom48()),Math.round(z*Math.exp(.03)));
  await p.locator('[data-work10="Код"]').click();await p.locator('#settings10').click();
  await p.locator('#defaultFolder83').click();await p.waitForFunction(path=>document.querySelector('#libraryPath83').textContent===path,initial);
  await p.locator('#settingsReset10').click();await close(p);
  assert.deepEqual(await p.evaluate(()=>[settings10.theme,settings10.font,settings10.fontSize,bindings83().run,bindings83().stop,sensitivity83('orbit83'),settings10.retro83]),['Classic','Consolas',13,'F5','F6',1,true]);
  await app.close();app=null;
  browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
  p=await browser.newPage({viewport:{width:1450,height:940}});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await ready(p);
  await p.locator('#code').fill('куб("тест",0,1,2,1,1,1,"белый")');await edit(p);assert.ok(await p.locator('#folderPrefs83').isHidden());await close(p);
  assert.ok(!(await p.evaluate(()=>JSON.stringify(pack()))).includes('#6fdbc3'));
  await p.locator('[data-menu11="Файл"]').click();const download=p.waitForEvent('download');await p.locator('#exportGame').click();
  const file=path.join(temp,'game.html');await (await download).saveAs(file);
  assert.ok(!(await fs.readFile(file,'utf8')).includes('#6fdbc3'));
  await p.goto(pathToFileURL(file).href);await p.locator('#gameStart').click();
  await p.waitForFunction(()=>running&&engine.api.есть('тест'));
  assert.notEqual(await p.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--accent').trim()),'#6fdbc3');
  assert.deepEqual(errors,[]);
  console.log('Settings PASS: desktop restart, directory selection and reset, nine-color palette, font, key swap, F7/F8, model zoom, reset, browser HTML game isolation.');
 }finally{await app?.close();await browser?.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:3})}
})().catch(err=>{console.error(err.message.slice(0,320),err.stack.split('\n').slice(-2));process.exitCode=1});
