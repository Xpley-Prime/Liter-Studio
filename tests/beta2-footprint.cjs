'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const {sample}=require('../engine/footprint.cjs');
const o={х:0,у:0,з:0,ширина:2,высота:2,глубина:2};
assert.equal(sample(o,null,null,null,1.21,1.21,.28,2,0,1).blocked,false);
assert.equal(sample(o,null,null,null,1.19,1.19,.28,2,0,1).blocked,true);
// Multi-leaf BVH, two disjoint layers, off-centre pivot and nonuniform dimensions.
const data=[];
for(let i=0;i<60;i++)for(const y of [0,2]){
 for(const [x,z] of [[-1,-1],[0,2],[1,-1]])data.push(i*3+x,y,z,0,1,0,0,0);
}
const mesh={data},basis=()=>[[1,0,0],[0,1,0],[0,0,1]];
for(let i=0;i<60;i++){
 const hit=sample({...o,высота:1.5},'сетка',mesh,basis,i*6,0,.2,1,.01,2.9);
 assert.equal(hit.floor,0);assert.equal(hit.roof,3);assert.equal(hit.blocked,false);
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const res=await page.evaluate(async script=>{
   const a=engine.api,step=(n,dt=1/120)=>{while(n-->0)engine.update(dt)};
   function start(x=0,z=-1){
    engine.reset();const rt=Liter.runtime(a);rt.start(Liter.compile(script));
    a.позиция(a.глаз(),x,1.6,z);step(3);
   }
   function state(){const cam=a.глаз();return [cam.з,cam.у-1.6,a.состояние_игрока().на_земле]}
   const slopes=[];
   for(const rate of [30,60,120]){
    start();engine.keys.add('w');step(rate,1/rate);const middle=state();step(rate,1/rate);
    const top=state();engine.keys.delete('w');engine.keys.add('s');step(rate,1/rate);
    slopes.push([middle,top,state()]);engine.keys.delete('s');
   }
   start(4);engine.keys.add('w');step(220);engine.keys.delete('w');const steep=state();
   start();a.стена('потолок',0,1.85,-1,2,.002,2,'белый');
   a.движение(4,1.6,30,12,1.6,.28,.15,.35);
   engine.pressed.add(' ');step(1,.05);engine.pressed.delete(' ');const jump=state();
   // An open doorway in one OBJ, with a lintel above the controller.
   const obj=['v -2 -2 0','v -0.6 -2 0','v -0.6 0 0','v -2 0 0',
    'v 0.6 -2 0','v 2 -2 0','v 2 0 0','v 0.6 0 0','v 2 2 0','v -2 2 0',
    'f 1 2 3','f 1 3 4','f 5 6 7','f 5 7 8','f 4 7 9','f 4 9 10'].join('\n');
   const door=await decodeAsset('door.obj','model',obj);LiterAssets.set('door.obj',door);
   const crossings=[];
   for(const [x,shape] of [[0,'сетка'],[1,'сетка'],[0,'коробка']]){
    engine.reset();a.пол('пол',0,0,0,20,20,'белый');a.игрок(x,1.6,-1,4);
    const frame=a.модель('проём','door.obj',0,2,0,4,'белый');a.коллайдер(frame,shape,true);
    step(4);engine.keys.add('w');step(60);engine.keys.delete('w');crossings.push(state());
   }
   engine.reset();a.игрок(0,1.6,-1,100);a.пол('низ',0,0,0,20,20,'белый');
   const wall=a.стена('узкая',0,1,0,5,2,.005,'белый');wall.поворот=45;
   step(4);engine.keys.add('w');step(1,.05);engine.keys.delete('w');
   const blocked=state();engine.reset();
   const rt=Liter.runtime(a);rt.start(Liter.compile([
    'брус=куб("брус",0,0,0,6,0.2,0.5,"белый")','брус.крен=30',
    'ящик=куб("ящик",0,5,0,1,1,1,"белый")',
    'рамка=габариты_объекта(брус)',
    'мимо=прижать_к(ящик,брус,[0,-1,0],2)',
    'путь=прижать_к(ящик,брус,[0,-1,0],6)',
    'кас=контакт_коробок(ящик,брус)'].join('\n')));
   const box=a.объект('ящик'),plank=a.объект('брус'),y=box.у;
   box.у-=.2;
   const overlap=a.прижать_к(box,plank,[0,-1,0]),touch=a.контакт_коробок(box,plank);
   return {slopes,steep,jump,crossings,wall:blocked,y,overlap,touch,
     dimensions:rt.globals.рамка,miss:rt.globals.мимо==null,hit:rt.globals.путь,contact:rt.globals.кас};

  },fs.readFileSync('EXAMPLES/RAMP_COURSE.ter','utf8'));
  const queue=await page.evaluate(()=>{
   engine.reset();const a=engine.api;
   const rates=[];
   a.камера(0,0,0,0,0);a.бюджет_маршрутов(3,10,.5,2);
   for(let i=0;i<60;i++){
    const actor=a.куб('робот'+i,i,1,0,.4,1,.4,'белый');
    rates.push(a.нпс(actor,2));a.иди_к(actor,i,5);
   }
   const frames=[];
   function step(){engine.update(1/120);frames.push(engine.metrics().маршруты)}
   step();a.удали('робот4');a.стоп_нпс('робот6');a.иди_к('робот59',59,-5);
   for(let i=0;i<19;i++)step();
   const near=rates[0].таймер,far=rates[59].таймер;
   for(let i=0;i<60;i++)step();
   const z=a.объект('робот59').з,stopped=a.объект('робот6').з;
   engine.reset();return {frames,near,far,z,stopped,after:engine.metrics().маршруты};
  });
  assert.equal(queue.frames[0].ожидают,57);
  assert.ok(queue.frames.every(f=>f.пересчитано<=3));
  assert.equal(queue.frames.slice(0,20).reduce((sum,f)=>sum+f.пересчитано,0),58);
  assert.equal(queue.frames[19].ожидают,0);
  assert.ok(queue.near<.5&&queue.far===2&&queue.z<-.5&&queue.stopped===0);
  assert.equal(queue.after,null);
  console.log(JSON.stringify({...res,queue:{...queue,frames:queue.frames.length}}));assert.deepEqual(errors,[]);
  for(const [up,top,down] of res.slopes){
   for(const row of [up,down]){
    const angle=Math.PI/9;
    assert.ok(Math.abs(row[0]-3)<1e-6&&row[2]);
    assert.ok(Math.abs(row[1]-(1+.28*Math.tan(angle)+.02/Math.cos(angle)))<1e-6);
   }
   assert.ok(top[0]>6.9&&Math.abs(top[1]-2.04)<1e-6&&top[2]);
  }
  assert.ok(res.steep[0]<2&&res.steep[1]<.3);
  assert.ok(Math.abs(res.jump[1]-.249)<1e-7);
  assert.ok(res.wall[0]<-.39&&res.wall[0]>-.56);
  assert.ok(res.miss&&Math.abs(res.y-(.5+(.1+.25)/Math.cos(Math.PI/6)))<1e-6);
  assert.ok(Math.abs(res.hit.расстояние+res.y-5)<1e-7&&res.contact.глубина<1e-7);
  assert.ok(Math.abs(res.overlap.глубина-.2*Math.cos(Math.PI/6))<1e-6&&res.touch.глубина<1e-7);
  assert.ok(Math.abs(res.dimensions.мировые[1]-(3+Math.sqrt(3)*.1))<1e-6);
  assert.deepEqual(res.dimensions.локальные,[6,.2,.5]);
  const [door,post,box]=res.crossings;
  assert.ok(door[0]>.95&&post[0]<-.27&&box[0]<-.27);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
