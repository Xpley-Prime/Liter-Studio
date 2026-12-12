const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');

async function watchPixel(page,predicate,selector='[data-widget="монитор"] canvas'){
 const camera=page.locator(selector);
 let sample;
 for(let i=0;i<18;i++){
  const image=await camera.screenshot();
  sample=await page.evaluate(async base64=>{
   const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();
   const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
   return [...ctx.getImageData(img.width>>1,img.height>>1,1,1).data].slice(0,3);
  },image.toString('base64'));
  if(predicate(sample))return sample;
 }
 throw Error('Центральный пиксель монитора: '+sample);
}
async function watchGame(page){
 const red=await watchPixel(page,([r,g,b])=>r>60&&r>2*g&&r>2*b);
 const stats=await page.evaluate(()=>engine.api.гуи_статистика_вида('монитор'));
 assert.equal(stats.объекты,1);assert.equal(stats.видимые,1);assert.equal(stats.слой,'лента');
 await page.getByRole('button',{name:'Отправить груз'}).click();
 await page.waitForFunction(()=>rt.globals.груз.х===8);
 const empty=await watchPixel(page,arr=>arr.every(c=>c<48));
 await page.getByRole('button',{name:'Камера ворот'}).click();
 const blue=await watchPixel(page,([r,g,b])=>b>60&&b>2*r&&b>2*g);
 assert.equal(await page.evaluate(()=>rt.globals.пульт.есть('ворота')),false);
 await page.getByRole('button',{name:'Проверка связи'}).click();
 const green=await watchPixel(page,([r,g,b])=>g>60&&g>2*r&&g>2*b);
 assert.equal(await page.evaluate(()=>engine.api.гуи_слой_сцены('монитор')),null);
 const counts=await page.evaluate(()=>{
  const a=engine.api,view='монитор',number=()=>a.гуи_статистика_вида(view).объекты;
  a.гуи_слой_сцены(view,'лента');a.слой_рендера('ворота','лента');const both=number();
  a.удали('ворота');const removed=number();a.слой_рендера('посылка','основной');const reassigned=number();
  a.гуи_слой_сцены(view,'*');const all=number();a.гуи_слой_сцены(view,'основной');
  return [both,removed,reassigned,all,number(),a.слой_рендера('посылка')];
 });
 assert.deepEqual(counts,[2,1,0,1,1,'основной']);
 return {mode:stats.режим,red,empty,blue,green};
}
async function monitorGame(page){
 const pixel=predicate=>watchPixel(page,predicate,'#scene');
 const red=await pixel(([r,g,b])=>r>70&&r>g*2&&r>b*2);
 await page.getByRole('button',{name:'Разрешить вход'}).click();
 const green=await pixel(([r,g,b])=>g>70&&g>2*r&&g>2*b);
 await page.getByRole('button',{name:'Замкнуть камеры'}).click();
 const loop=await pixel(rgb=>rgb.every(c=>c<36));
 await page.getByRole('button',{name:'Отключить пост'}).click();
 const restored=await pixel(rgb=>rgb.every(c=>c>140));
 assert.equal(await page.evaluate(()=>running),true);
 assert.equal(await page.evaluate(()=>{try{rt.globals.наблюдение.камера(0,0,0);return false}catch{return true}}),true);
 return {red,green,loop,restored};
}
function instrumentTargets(){
 const records=new Map();window.targetRecords41=records;
 const proto=WebGLRenderingContext.prototype,clear=proto.clear,deleted=proto.deleteTexture;
 function record(gl){
  if(!records.has(gl))records.set(gl,{gl,deleted:0,frames:0});return records.get(gl);
 }
 proto.clear=function(...args){record(this).frames++;return clear.apply(this,args)};
 proto.deleteTexture=function(...args){record(this).deleted++;return deleted.apply(this,args)};
}
async function resourceCheck(page){
 const record=await page.evaluate(()=>{
  const a=engine.api;
  const outer=[...targetRecords41.values()].find(r=>!r.gl.canvas.isConnected&&r.gl.canvas.width===240&&r.gl.canvas.height===180&&!r.gl.isContextLost());
  if(!outer)throw Error('Не найден живой контекст внешней камеры');
  window.targetBefore41=outer;
  const main=targetRecords41.get(scene.getContext('webgl'));
  let before=main.deleted;
  a.размер_цели_рендера('пост',199,131,4);
  const counters=a.статистика_цели_рендера('пост');
  return {freed:main.deleted-before,counters,position:a.глаз().з};
 });
 assert.ok(record.freed>=1,'resize must release the uploaded texture in the main context');
 assert.equal(record.counters.поверхности,1);assert.equal(record.position,0);
 await page.waitForFunction(()=>targetBefore41.gl.canvas.width===199&&targetBefore41.gl.canvas.height===131);
 await watchPixel(page,([r,g,b])=>r>60&&r>g*2&&r>b*2,'#scene');
 const cadence=await page.evaluate(()=>new Promise(resolve=>{
  const first=performance.now(),number=()=>engine.api.статистика_цели_рендера('пост').кадры,initial=number();
  function sample(now){if(now-first<1050){requestAnimationFrame(sample);return}resolve({duration:now-first,frames:number()-initial})}
  requestAnimationFrame(sample);
 }));
 assert.ok(cadence.frames>=1&&cadence.frames<=1+Math.ceil(cadence.duration/250),JSON.stringify(cadence));
 await page.evaluate(()=>engine.api.удалить_цель_рендера('пост'));
 await page.waitForFunction(()=>targetBefore41.gl.isContextLost());
 await watchPixel(page,rgb=>rgb.every(c=>c>140),'#scene');
 console.log('Render target lifecycle PASS:',JSON.stringify({freed:record.freed,...cadence}));
}


async function main(){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-live-camera-'));
 try{
  const project=JSON.parse(await fs.readFile('EXAMPLES/CARGO_CAMERA.terproj','utf8'));
  for(const mode of (process.argv.includes('--hardware')?['hardware']:['cpu','software'])){
   const softwareGL=mode!=='cpu';
   const browser=await chromium.launch({channel:'msedge',args:mode==='hardware'?['--use-angle=d3d11','--enable-gpu','--disable-software-rasterizer']:softwareGL?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl']});
   let app;
   try{
    if(!softwareGL&&process.argv.includes('--desktop')){
     const installed=process.env.LITER_TEST_INSTALLED_EXE;
     app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--disable-webgl','--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
    }
    const p=app?await app.firstWindow():await browser.newPage({viewport:{width:1280,height:800}});
    if(softwareGL)await p.addInitScript(instrumentTargets);
    if(!app)await p.goto(pathToFileURL(path.resolve('index.html')).href);
    await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
    await p.evaluate(async raw=>{await restoreProject(raw);run()},project);
    if(mode==='hardware'){
     const adapter=await p.evaluate(()=>{if(!engine.api.замеры_gpu(true))throw Error('Нет аппаратного таймера');return engine.metrics().таймер_gpu.адаптер});
     console.log('Hardware adapter:',adapter);
    }
    const report=await watchGame(p);
    if(app)assert.ok(['CPU 3D','WebGL'].includes(report.mode));else assert.equal(report.mode,softwareGL?'WebGL':'CPU 3D');
    console.log(JSON.stringify({surface:app?'Electron':'Edge',...report}));
    const out=path.join(dir,'camera.html');await fs.writeFile(out,await p.evaluate(()=>gameHTML()));
    const html=await browser.newPage();await html.goto(pathToFileURL(out).href);await html.locator('#gameStart').click();
    await watchGame(html);await html.close();
    const surveillance=JSON.parse(await fs.readFile('EXAMPLES/SECURITY_POST.terproj','utf8'));
    await p.evaluate(async raw=>{await restoreProject(raw);run()},surveillance);
    console.log('World surfaces',JSON.stringify(await monitorGame(p)));
    await fs.writeFile(out,await p.evaluate(()=>gameHTML()));
    const video=await browser.newPage();await video.goto(pathToFileURL(out).href);await video.locator('#gameStart').click();
    await monitorGame(video);
    if(softwareGL){await p.evaluate(async raw=>{await restoreProject(raw);run()},surveillance);await watchPixel(p,([r,g,b])=>r>70&&r>g*2&&r>b*2,'#scene');await resourceCheck(p)}
   }finally{await app?.close();await browser.close()}
  }
  console.log('Cargo camera PASS: visible pixels of a moving world object, live reassignment, removal, independent camera and private scene restored in Studio and exported HTML.');
 }finally{await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
