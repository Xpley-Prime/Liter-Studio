'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--enable-precise-memory-info']});
 try{
  const p=await b.newPage({viewport:{width:1250,height:840}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const cdp=await p.context().newCDPSession(p);
  const heap=[],extended=process.argv.includes('--long'),size=extended?100:10,batches=extended?25:10;
  await p.evaluate(()=>{
   engine.reset();const a=engine.api;
   a.блочный_мир('м',1,8);
   a.поставь_блок('м',0,0,3,1);
   a.поставь_блок('м',8,0,3,1);
   a.обнови_чанки('м',32);engine.render();
  });
  for(let batch=0;batch<=batches;batch++){
   const r=await p.evaluate(size=>{
    const a=engine.api;let reads=0;
    for(let i=0;i<size;i++){
     const x=i%2,origin=[x*8+.5,.5,0],end=[origin[0],.5,6];
     const hit=()=>a.луч_блоков('м',origin,[0,0,1],6)?.блок===1&&a.проверка_камеры(origin,end).преграда;
     const o=a.куб('страж',4,1,3,.6,1,.6,'серый');
     a.нпс(o,2);o.твердый=true;
     if(!hit()||!a.проверка_камеры([4,1,0],[4,1,6]).преграда)throw Error('Missing solid');
     const part=a.выгрузи_чанк('м',x,0,0);a.удали(o);
     a.обнови_чанки('м',32);engine.render();
     if(engine.count!==1||a.луч_блоков('м',origin,[0,0,1],6)||a.проверка_камеры(origin,end).преграда||
        a.проверка_камеры([4,1,0],[4,1,6]).преграда)throw Error('Stale collider after unload');
     if(!a.луч_блоков('м',[(1-x)*8+.5,.5,0],[0,0,1],6))throw Error('Other chunk lost');
     a.загрузи_чанк('м',part);a.загрузи_чанк('м',part);
     a.обнови_чанки('м',32);engine.render();
     if(engine.count!==2||!hit())throw Error('Duplicate or missing chunk');
     reads++;
    }
    const m=engine.metrics();
    return {reads,objects:m.объекты,cache:m.кеш_моделей,triangles:a.статистика_блоков('м').треугольники};
   },size);
   assert.equal(r.reads,size);assert.equal(r.cache,2);assert.equal(r.triangles,24);
   await cdp.send('HeapProfiler.collectGarbage');
   heap.push((await cdp.send('Runtime.getHeapUsage')).usedSize);
  }
  const end=await p.evaluate(()=>{engine.reset();const m=engine.metrics();return [engine.count,m.кеш_моделей,m.физические_тела]});
  assert.deepEqual(end,[0,0,0]);assert.deepEqual(errors,[]);
  console.log('T05/T12: warmup',size,'+',size*batches,'unloads, mesh replacement, NPC removal, ray and camera queries. JS heap after GC',JSON.stringify(heap));
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
