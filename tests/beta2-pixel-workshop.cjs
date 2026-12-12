const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-pixel-tools-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let app;
 try{
  let p;
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
  }else{p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  p.setDefaultTimeout(15000);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(()=>{load('куб("сигнал",0,0,4)\nклип_текстуры("сигнал","мигание")','мастерская.ter');activateWork11('Текстуры')});
  const click=id=>p.locator('#'+id).click(),tool=v=>p.locator('#paintTool10').selectOption(v),canvas=p.locator('#paint10');
  async function gesture(x,y,X=x,Y=y){
   await canvas.scrollIntoViewIfNeeded();const coords=await canvas.evaluate((el,v)=>{const r=el.getBoundingClientRect(),k=Math.min(el.clientWidth/el.width,el.clientHeight/el.height);
    return v.map(([a,b])=>[r.left+el.clientLeft+(el.clientWidth-el.width*k)/2+(a+.5)*k,r.top+el.clientTop+(el.clientHeight-el.height*k)/2+(b+.5)*k])},[[x,y],[X,Y]]);
   await p.mouse.move(...coords[0]);await p.mouse.down();await p.mouse.move(...coords[1],{steps:3});await p.mouse.up();
  }
  const pixel=(x,y)=>p.evaluate(([x,y])=>[...pc10.getImageData(x,y,1,1).data],[x,y]);
  await p.locator('#paintSize10').selectOption('64');await click('paintNew10');await click('layerAdd43');await p.locator('#paintColor10').fill('#ff0000');await click('addColor43');
  await tool('line');await gesture(4,3,8,3);assert.deepEqual(await pixel(6,3),[255,0,0,255]);
  await tool('select');await gesture(4,3,8,3);await p.locator('[data-region43="copy"]').click();await p.locator('[data-region43="turn"]').click();
  assert.deepEqual(await pixel(4,7),[255,0,0,255]);assert.equal((await pixel(6,3))[3],0);
  await tool('move');await gesture(4,4,12,10);assert.equal((await pixel(4,7))[3],0);assert.deepEqual(await pixel(12,10),[255,0,0,255]);
  await tool('select');await gesture(20,20);await p.locator('[data-region43="paste"]').click();assert.deepEqual(await pixel(24,20),[255,0,0,255],JSON.stringify(await p.evaluate(()=>({selection:region43,clipboard:[regionClip43?.width,regionClip43?.height],canvas:[paint.clientWidth,paint.clientHeight]}))));
  await click('layerAdd43');await p.locator('#paintColor10').fill('#2060ff');await click('addColor43');
  await tool('rect');await gesture(30,30,40,40);assert.equal((await pixel(35,35))[3],0);
  await tool('fill');await gesture(35,35);assert.deepEqual(await pixel(35,35),[32,96,255,255]);await click('paintUndo10');assert.equal((await pixel(35,35))[3],0);
  await tool('ellipse');await gesture(32,32,38,38);assert.deepEqual(await pixel(35,32),[32,96,255,255]);
  await p.locator('#pxGrid43').check();await canvas.scrollIntoViewIfNeeded();assert.equal(await p.locator('#paintGrid43').evaluate(el=>el.hidden),false);
  await p.locator('#paintName10').fill('знак.png');await click('paintSave10');await p.waitForFunction(()=>LiterAssets.get('знак.png')?.paintDocument?.layers.length===3);
  const png=path.join(dir,'sign.png');
  if(app){
   await app.evaluate(({session},dir)=>session.defaultSession.once('will-download',(_event,item)=>{item.setSavePath(dir)}),png);
   await click('paintExport10');
   const deadline=Date.now()+10000;
   while(Date.now()<deadline){try{const data=await fs.readFile(png);if(data.length>30&&data.subarray(-8,-4).toString()==='IEND')break}catch{}await new Promise(r=>setTimeout(r,100))}
  }else{
   const download=p.waitForEvent('download');await click('paintExport10');const exported=await download;await exported.saveAs(png);
  }
  const disk=await fs.readFile(png);assert.equal(disk.readUInt32BE(16),64);assert.equal(disk.readUInt32BE(20),64);
  const alpha=await p.evaluate(async b=>{const img=new Image();img.src='data:image/png;base64,'+b;await img.decode();const cv=document.createElement('canvas');cv.width=cv.height=64;const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(0,0,1,1).data[3]},disk.toString('base64'));assert.equal(alpha,0);
  await click('paintNew10');await tool('fill');await gesture(0,0);await p.locator('#paintName10').fill('фон.png');await click('paintSave10');await p.waitForFunction(()=>LiterAssets.has('фон.png'));
  await p.locator('summary').filter({hasText:'Анимация текстуры'}).click();
  await p.locator('#clipName43').fill('мигание');await p.locator('#clipFPS43').fill('4');
  await p.locator('#clipImage43').selectOption('фон.png');await click('clipAdd43');await p.locator('#clipImage43').selectOption('знак.png');await click('clipAdd43');await click('clipPrev43');
  await click('clipPlay43');await p.waitForFunction(()=>$('clipFrames43').selectedIndex===1);await click('clipPlay43');await click('clipSave43');
  const saved=await p.evaluate(()=>pack());assert.deepEqual(saved.textureClips,[{name:'мигание',frames:['знак.png','фон.png'],fps:4,loop:true}]);
  await p.evaluate(async q=>{await restoreProject(q);activateWork11('Текстуры')},saved);
  await p.locator('#paintAsset10').selectOption('знак.png');await click('paintLoad10');await p.waitForFunction(()=>layers43.length===3&&palette43.length===2);
  await p.locator('#swatches43').getByRole('button',{name:'#ff0000'}).click();assert.equal(await p.locator('#paintColor10').inputValue(),'#ff0000');assert.equal((await pixel(0,0))[3],0);
  const html=await p.evaluate(()=>gameHTML()),file=path.join(dir,'clip.html');await fs.writeFile(file,html);
  const game=await browser.newPage();await game.goto(pathToFileURL(file).href);await game.locator('#gameStart').click();
  for(const f of ['знак.png','фон.png','знак.png'])await game.waitForFunction(f=>engine.api.объект('сигнал').изображение===f,f);
  console.log('Pixel workshop PASS: 64x64, three editable layers, palette, grid, geometry, selection copy/paste/rotate/move, flood undo, PNG alpha, clip reorder/preview and game HTML frame cycling.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
