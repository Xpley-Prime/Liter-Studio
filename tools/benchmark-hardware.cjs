// Run with Node on a Windows PC with a hardware WebGL driver and Microsoft Edge.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const os=require('node:os');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const root=path.join(__dirname,'..');
const html=path.join(root,'index.html');
const stress=fs.readFileSync(path.join(root,'EXAMPLES/STRESS_STATIC.ter'),'utf8');
const digest=data=>crypto.createHash('sha256').update(data).digest('hex');

async function capture(page,frames) {
 return page.evaluate(count=>new Promise(resolve=>{
  const intervals=[],gpu=[];
  let start,last,previous=engine.metrics().таймер_gpu.образец;
  function tick(ts){
   if(start===undefined) start=ts;
   if(last!==undefined) intervals.push(ts-last);
   last=ts;
   const timer=engine.metrics().таймер_gpu;
   if(timer.мс!==null && timer.образец!==previous) gpu.push(timer.мс);
   previous=timer.образец;
   if(intervals.length<count){requestAnimationFrame(tick);return;}
   const sorted=intervals.slice().sort((a,b)=>a-b);
   gpu.sort((a,b)=>a-b);
   const percentile=(values,q)=>values.length?values[Math.ceil(q*values.length)-1]:null;
   const worst=sorted.slice(-Math.ceil(sorted.length*.01));
   resolve({frames:count,wallMs:ts-start,fps:1000*count/(ts-start),low1Fps:1000*worst.length/worst.reduce((a,b)=>a+b,0),
    frameP95Ms:percentile(sorted,.95),gpuSampledFrames:gpu.length,gpuMedianMs:percentile(gpu,.5),gpuP95Ms:percentile(gpu,.95),
    buffer:[scene.width,scene.height],scene:engine.metrics(),heapBytes:performance.memory?.usedJSHeapSize??null});
  }
  requestAnimationFrame(tick);
 }),frames);
}

async function soak(page,report){
 const game=fs.readFileSync(path.join(root,'EXAMPLES/STRESS_TERRAIN.ter'),'utf8');
 const session=await page.context().newCDPSession(page);
 async function start(){
  await page.evaluate(s=>{load(s,'terrain-stress.ter');run()},game);
  await page.waitForFunction(()=>rt?.globals.построено===1000 && engine.metrics().частицы>0,null,{timeout:60000});
 }
 async function health(){
  const state=await page.evaluate(()=>({playing:running,tasks:rt?.pending,scene:engine.metrics(),resources:window.gpuResources37(scene.getContext('webgl'))}));
  assert.ok(state.playing && state.scene.объекты===1002 && state.scene.частицы>0 && state.scene.физические_тела===1 && state.scene.свет===1);
  assert.ok(state.scene.таймер_gpu.мс>0);
  return state;
 }
 await start();
 await capture(page,30);
 const startTime=performance.now(),windows=[];
 while(performance.now()-startTime<600000){
  const sample=await capture(page,180);
  assert.ok(sample.gpuSampledFrames>0);
  windows.push({elapsedMs:performance.now()-startTime,fps:sample.fps,low1Fps:sample.low1Fps,gpuMedianMs:sample.gpuMedianMs,particles:sample.scene.частицы});
 }
 const active=await health();
 const restarts=[];
 for(let i=0;i<20;i++){
  await page.evaluate(()=>stop());
  await start();
  await capture(page,30);
  const state=await health();
  await session.send('HeapProfiler.collectGarbage');
  const heap=await session.send('Runtime.getHeapUsage');
  restarts.push({restart:i+1,usedHeapBytes:heap.usedSize,resources:state.resources,particles:state.scene.частицы});
 }
 assert.ok(restarts.every(row=>row.resources.buffers===active.resources.buffers && row.resources.textures===active.resources.textures),'Рост числа живых буферов или текстур после перезапуска');
 await page.evaluate(()=>stop());
 const end=await page.evaluate(()=>engine.metrics().таймер_gpu);
 assert.equal(end.включён,false);
 assert.equal(end.мс,null);
 report.soak={game:'EXAMPLES/STRESS_TERRAIN.ter',gameSHA256:digest(game),durationMs:windows.at(-1).elapsedMs,windows,active,restarts,
  heapStrictlyIncreasing:restarts.slice(1).every((row,i)=>row.usedHeapBytes>restarts[i].usedHeapBytes)};
 report.soak.heapDeltaBytes=restarts.at(-1).usedHeapBytes-restarts[0].usedHeapBytes;
 await session.detach();
}

// Count WebGL resources owned by the measured context. Weak keys do not retain contexts.
function trackResources(){
 const contexts=new WeakMap();
 window.gpuResources37=gl=>contexts.get(gl);
 for(const [suffix,key] of [['Buffer','buffers'],['Texture','textures']]){
  const proto=WebGLRenderingContext.prototype;
  const live=new WeakSet();
  for(const op of ['create','delete']){
   const name=op+suffix,original=proto[name];
   proto[name]=function(...args){
    const result=original.apply(this,args);
    if(!contexts.has(this)) contexts.set(this,{buffers:0,textures:0});
    const counts=contexts.get(this);
    if(op==='create' && result){live.add(result);counts[key]++;}
    if(op==='delete' && live.delete(args[0]))counts[key]--;
    return result;
   };
  }
 }
}


async function main(){
 const target=process.argv[2];
 if(!target) throw Error('Укажите путь для отчёта JSON.');
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',headless:true,args:['--use-angle=d3d11','--enable-gpu','--disable-software-rasterizer']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const extended=process.argv.includes("--soak");
  if(extended) await page.addInitScript(trackResources);
  await page.goto(pathToFileURL(html).href);
  await page.waitForFunction(()=>typeof engine!=='undefined'&&engine);
  const report={started:new Date().toISOString(),sourceSHA256:digest(fs.readFileSync(html)),projectSHA256:digest(stress),
   os:os.type()+' '+os.release(),browser:browser.version(),viewport:[1280,800],workload:'EXAMPLES/STRESS_STATIC.ter, public Liter API, one scene per count',warmupFrames:30,levels:[]};
  for(const count of [100,500,1000,2500,5000,10000]){
   const script='замеры_gpu(да)\n'+stress.replaceAll('10000',String(count));
   await page.evaluate(s=>{load(s,'hardware-stress.ter');run()},script);
   await page.waitForFunction(n=>rt?.globals.построено===n&&rt.pending===0,count,{timeout:90000});
   const capability=await page.evaluate(()=>engine.metrics().таймер_gpu);
   assert.ok(capability.включён,JSON.stringify(capability));
   assert.ok(capability.адаптер && !/swiftshader|llvmpipe|software|basic render|warp/i.test(capability.адаптер),'Нужен аппаратный адаптер');
   if (!report.adapter) console.log(report.adapter=capability.адаптер);
   await capture(page,report.warmupFrames);
   const measured=await capture(page,180);
   assert.equal(measured.scene.объекты,count);
   assert.ok(measured.gpuSampledFrames>0,'Драйвер не вернул ни одного положительного измерения GPU');
   assert.ok(measured.scene.инстансы>0,'Инстансинг не активировался');
   report.levels.push({count,...measured});
   console.log(count,measured.gpuMedianMs,measured.fps,measured.scene.видимые);
   await page.evaluate(()=>stop());
  }
  if(extended) await soak(page,report);
  assert.deepEqual(errors,[]);
  report.completed=new Date().toISOString();
  fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');
  if(extended) assert.equal(report.soak.heapStrictlyIncreasing,false,'Куча растёт после каждого перезапуска');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
