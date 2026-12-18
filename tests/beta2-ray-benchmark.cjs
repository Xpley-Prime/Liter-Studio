'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1280,height:800}});
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  for(const count of [1000,10000]){
   const result=await p.evaluate(count=>{
    engine.reset();const a=engine.api;
    a.ёмкость_сцены(count);
    for(let i=0;i<count;i++){
     const x=i%100,z=Math.floor(i/100);
     a.куб('b'+i,3*x,1,3*z,1,1,1,'серый').твердый=true;
    }
    const rows=count/100,diagonal=rows*3*Math.SQRT2;
    const run=()=>{
     const hits=a.луч_все([-1,1,-1],[1,0,1],diagonal);
     if(hits.length!==rows||hits.some((h,i)=>h.имя!=='b'+(101*i)||Math.abs(h.расстояние-(3*i+.5)*Math.SQRT2)>1e-5))throw Error('ray mismatch');
    };
    for(let i=0;i<8;i++)run();
    const times=[];
    for(let n=0;n<3;n++){
     const samples=[];
     for(let k=0;k<36;k++){
      const t=performance.now();run();samples.push(performance.now()-t);
     }
     const sorted=[...samples].sort((a,b)=>a-b);
     times.push({p95:sorted[Math.ceil(.95*sorted.length)-1],samples});
    }
    const candidates=engine.metrics().индекс_кандидаты;
    const near=()=>a.луч_точный([0,1,-1],[0,0,1],20);
    const first=near();
    a.объект('b0').х=1.75;
    const moved=near();
    a.удали('b100');
    const deleted=near();
    return {count,version:ENGINE_VERSION53,candidates,times,normal:first.нормаль.з,ids:[first.имя,moved.имя,deleted.имя]};
   },count);
   assert.deepEqual(result.ids,['b0','b100','b200']);
   assert.equal(result.normal,-1);
   console.log(JSON.stringify(result));
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
