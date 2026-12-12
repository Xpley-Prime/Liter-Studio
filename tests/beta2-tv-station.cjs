const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-tv-'));
 let app;
 try{
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const p=app?await app.firstWindow():await browser.newPage({viewport:{width:1200,height:800}}),raw=JSON.parse(await fs.readFile('EXAMPLES/TV_STATION.terproj','utf8'));
  if(!app)await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(proj=>restoreProject(proj),raw);await p.evaluate(()=>run());
  async function play(page){
   await page.locator('[data-widget="канал"]').click();
   await page.waitForFunction(()=>engine.api.гуи('статус').текст==='Канал 2'&&engine.api.гуи('титр').эффекты.дрожание===0);
   assert.equal(await page.locator('[data-widget="статус"]').evaluate(e=>getComputedStyle(e).filter),'none');
   assert.match(await page.locator('[data-widget="сигнал"]').evaluate(e=>getComputedStyle(e).filter),/liter-fx/);
   const ended=await page.evaluate(()=>engine.api.гуи_события().filter(x=>x.тип==='animationend').map(x=>x.свойство).sort());
   assert.deepEqual(ended,['дрожание','мерцание']);
  }
  await play(p);
  await p.mouse.move(0,0);
  await p.evaluate(()=>{const a=engine.api;a.гуи_эффекты('канал',{дрожание:5,аберрация:3});a.гуи_подсказка('канал','Чистый текст',0);engine.render()});
  const channel=p.locator('[data-widget="канал"]');await channel.hover();
  const tip=p.getByRole('tooltip');await tip.waitFor();assert.equal(await tip.evaluate(e=>getComputedStyle(e).filter),'none');
  await channel.click();await p.waitForFunction(()=>engine.api.гуи('статус').текст==='Канал 3');
  const html=path.join(dir,'game.html');await fs.writeFile(html,await p.evaluate(()=>gameHTML()));
  const game=await browser.newPage();await game.goto(pathToFileURL(html).href);await game.locator('#gameStart').click();await play(game);await game.close();
  const view=p.locator('[data-widget="проба"]');
  const keys=['пикселизация','квантизация','дрожание','мерцание','шум','элт','аберрация','альфа'];
  await p.mouse.move(0,0);
  await p.evaluate(keys=>{
   cancelAnimationFrame(raf);
   const a=engine.api,plain=Object.fromEntries(keys.map(k=>[k,k==='альфа'?1:0]));
   const backdrop=a.гуи_панель('фон пробы',5,10,85,65,'чёрный');backdrop.слой=1000;
   const probe=a.гуи_картинка('проба','шкала.png',8,15,75,50);probe.слой=1001;probe.ретро=false;
   a.гуи_эффекты('проба',plain);a.гуи_эффекты('сигнал',plain);engine.render();
  },keys);
  async function pixels(props){
   await p.evaluate(props=>{engine.api.гуи_эффекты('проба',props);engine.render()},props);
   const image=await view.screenshot();
   return p.evaluate(async b=>{
    const img=new Image();img.src='data:image/png;base64,'+b;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    const {data}=ctx.getImageData(0,0,img.width,img.height);let equal=0,n=0,level=0,crc=0;const colors=new Set();
    for(let y=Math.floor(img.height*.2);y<img.height*.8;y++)for(let x=Math.floor(img.width*.2)+1;x<img.width*.8;x++){
     const i=4*(y*img.width+x),color=data[i]*65536+data[i+1]*256+data[i+2];
     if(data[i]===data[i-4]&&data[i+1]===data[i-3]&&data[i+2]===data[i-2])equal++;
     colors.add(color);n++;level+=data[i]+data[i+1]+data[i+2];crc=Math.imul(crc,31)+color|0;
    }
    return {flat:equal/n,colors:colors.size,level:level/(3*n),crc};
   },image.toString('base64'));
  }
  const base=await pixels({}),block=await pixels({пикселизация:8});
  assert.ok(block.flat>base.flat+.2,JSON.stringify({base,block}));
  const quant=await pixels({пикселизация:0,квантизация:1});assert.ok(quant.colors<=8&&base.colors>128,JSON.stringify({base,quant}));
  for(const key of ['шум','аберрация','элт','дрожание','мерцание','альфа']){
   const value=key==='альфа'?.3:key==='дрожание'?8:1;
   const frames=[];
   for(let i=0;i<3;i++){
    const sample=await pixels({квантизация:0,[key]:value});frames.push(sample.crc);
    if(sample.crc!==base.crc)break;
    await p.evaluate(()=>{engine.update(.05);engine.update(.05)});
   }
   assert.ok(frames.some(crc=>crc!==base.crc),key+' did not affect any sampled frame');await pixels({[key]:key==='альфа'?1:0});
  }
  assert.equal((await pixels({})).crc,base.crc);
  const checks=await p.evaluate(()=>{
   const a=engine.api;let bad=false;try{a.гуи_эффекты('сигнал',{шум:.5,альфа:2})}catch{bad=true}
   const unchanged=a.гуи('сигнал').эффекты.шум===0;
   a.гуи_эффекты('сигнал',{шум:null});a.гуи_анимация_эффекта('сигнал','шум',1,2);engine.previewGUI34(1);
   const half=a.гуи('сигнал').эффекты.шум;
   a.гуи_эффекты('сигнал',{шум:0});engine.previewGUI34(2);return [bad,unchanged,half,a.гуи('сигнал').эффекты.шум];
  });assert.deepEqual([checks[0],checks[1],checks[3]],[true,true,0]);assert.ok(Math.abs(checks[2]-.6)<1e-9);
  await p.evaluate(()=>{stop();load('меню(да)','пульт.ter');$('guiEditor').click()});
  await p.locator('#guiType').selectOption('кнопка');await p.locator('#guiAdd').click();
  await p.getByLabel('Эффект GUI',{exact:true}).selectOption('шум');
  await p.getByLabel('Значение эффекта',{exact:true}).selectOption('задать');
  await p.getByLabel('Анимация эффекта',{exact:true}).selectOption('включена');
  const slider=p.getByLabel('Момент предпросмотра',{exact:true});await slider.fill('0.5');await slider.dispatchEvent('input');
  assert.equal(await p.evaluate(()=>guiPreviewEngine14.api.гуи('кнопка1').эффекты.шум),.5);
  await p.locator('#guiApply').click();assert.match(await p.locator('#code').inputValue(),/гуи_анимация_эффекта/);
  await p.evaluate(()=>run());await p.waitForFunction(()=>engine.api.гуи('кнопка1').эффекты.шум===1);
  await p.evaluate(()=>{engine.reset();engine.render()});assert.equal(await p.locator('[id^="liter-fx-"]').count(),0);
  console.log('TV station PASS: '+JSON.stringify({original:base,pixelated:block,quantized:quant})+'; all visual effects changed captured pixels; inherited override, independent hit testing, animation replacement, editor seek, export and cleanup.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
