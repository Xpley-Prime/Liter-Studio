'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const {LiterGrid22}=require('../studio/spatial.js');
function check(){
 let seed=381912;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const g=new LiterGrid22(2);
 const objects=Array.from({length:350},(_,id)=>g.track({id,тип:id===0?'модель':'куб',х:rand()*60-30,з:rand()*60-30,ширина:1,высота:1,глубина:1}));
 for(let i=0;i<600;i++){
  const a=rand()*100-50,b=rand()*100-50,x=i%30===0?0:rand()*100-50,z=i%20===0?0:rand()*100-50,r=i%2?rand()*3:0;
  objects[10].х=a;objects[10].з=b;
  const actual=g.segment(a,b,a+x,b+z,r);
  const hits=new Set(actual);
  assert.equal(actual.length,hits.size);assert.equal(actual[0].id,0);
  assert.ok(actual.every((o,k)=>k===0||o.id>actual[k-1].id));
  for(const o of objects){
   const u=o.х-a,v=o.з-b,t=Math.max(0,Math.min(1,(u*x+v*z)/(x*x+z*z||1)));
   if(Math.hypot(u-x*t,v-z*t)<=r+Math.sqrt(3)/2)assert.ok(hits.has(o),'missed '+o.id);
  }
 }
 assert.equal(g.segment(-1e10,0,1e10,1e10).length,objects.length);
}
(async()=>{
 check();
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1250,height:840}});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const r=await p.evaluate(()=>{
   engine.reset();const a=engine.api;
   const o=a.куб('близко',0,1,1,1,1,1,'синий');o.твердый=true;a.слой(o,'дым');
   const far=a.куб('далеко',0,1,5,1,1,1,'белый');far.твердый=true;
   const ray=f=>a.луч_все([0,1,0],[0,0,1],10,f).map(q=>q.имя);
   a.слой(a.глаз(),'взгляд');a.слои_сталкиваются('взгляд','дым',false);
   const options={маска:a.глаз()};
   const names=[ray(),ray({слои:['дым']}),ray(options),ray({...options,слои:['дым']}),ray({слои:[]}),
    a.пересечения_сферы([0,1,3],4,options).map(q=>q.имя),
    a.ближайшие_объекты([0,1,3],4,{слои:['дым']}).map(q=>q.имя)];
   let bad=false;try{ray({слои:'дым'})}catch{bad=true}
   for(let i=0;i<190;i++){
    const c=a.куб('m'+i,i%19*1.6-15,1,Math.floor(i/19)*2-8,.6,1,1.5,'серый');
    c.поворот=(i*37)%360;c.твердый=i%7!==0;
   }
   function queries(index){
    a.пространственный_индекс(index,1);
    const results=[];
    for(let i=0;i<128;i++){
     const x=18*Math.cos(i),z=18*Math.sin(i),start=[x,1,z],end=[-x,1,-z];
     const hits=a.луч_все(start,[-x,0,-z],36,options);
     results.push([hits.map(h=>[h.имя,h.расстояние]),a.проверка_камеры(start,end,.27)]);
    }
    return results;
   }
   return {names,bad,match:JSON.stringify(queries(true))===JSON.stringify(queries(false))};
  });
  assert.deepEqual(r.names,[['близко','далеко'],['близко'],['далеко'],[],[],['далеко'],['близко']]);
  assert.ok(r.bad&&r.match,JSON.stringify(r));
  console.log('T15 PASS: 600 paths x 350 records, 128 indexed vs full ray / camera sweeps, layers, mask, overlap and nearest');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
