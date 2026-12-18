'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1250,height:840}});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const rows=await p.evaluate(source=>{
   const a=engine.api,results=[];
   for(const dt of [1/120,1/60,1/30,1/15,.2,.25]){
    for(const angle of [0,37,89]){
     for(const traversal of [false,true])for(const r of [.05,.28]){
      engine.reset();
      a.пол('пол',0,0,0,100,100,'серый');
      const wall=a.стена('преграда',0,1.5,0,100,3,.01,'белый');
      wall.поворот=angle;
      const d=angle*Math.PI/180,nx=Math.sin(d),nz=Math.cos(d);
      a.игрок(-nx*3,1.6,-nz*3,100);a.камера(-nx*3,1.6,-nz*3,angle,0);
      a.движение(100,10,5,12,1.6,r);
      if(traversal)a.проходимость();
      engine.keys.add('w');engine.keys.add('shift');engine.update(dt);
      const eye=a.глаз(),signed=eye.х*nx+eye.з*nz;
      results.push({dt,angle,r,traversal,signed});
     }
    }
    engine.reset();
    const rt=Liter.runtime(a);rt.start(Liter.compile(source));
    const o=a.объект('шарик');a.скорость_тела(o).гравитация=0;
    engine.update(dt);
    results.push({dt,ball:o.х,steps:engine.metrics().шагов_физики});
    rt.dispose();
   }
   return results;
  },fs.readFileSync('EXAMPLES/CONTINUOUS_COLLISION.ter','utf8'));
  const failed=rows.filter(q=>'ball' in q?!Number.isFinite(q.ball)||q.ball>=0||q.steps>16:!(Number.isFinite(q.signed)&&q.signed<=-q.r+.0001&&q.signed>=-q.r-.16));
  console.log(JSON.stringify({scenarios:rows.length,failed}));assert.deepEqual(failed,[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
