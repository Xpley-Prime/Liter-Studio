'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core'),S=require('../studio/spatial.js').LiterSpatial18;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
function swept(){
 const o={х:0,у:0,з:2,ширина:1,высота:1,глубина:1};
 const tri={data:[[-1,-1,0],[1,-1,0],[0,1,0]].flatMap(p=>p.concat(0,0,0,0,0))};
 for(const v of [1,-1]){
  const dir=[0,0,v],f=(x,y)=>S.cameraMesh(o,tri,[x,y,2-v*2],dir,4,.2);
  close(f(0,0).distance,1.8);
  close(f(0,-1.12).distance,1.84);
  close(f(0,1.12).distance,1.84);
  assert.equal(f(0,1.21),null);
 }
 const box={center:[0,0,3],axes:S.basis({...o,поворот:45}),half:[2,2,.005]};
 close(S.cameraBox([0,0,0],[0,0,1],6,.1,box).distance,3-.105*Math.SQRT2);
 assert.equal(S.cameraBox([0,0,3],[1,0,0],5,.1,box).distance,0);
}
async function run(){
 swept();
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const page=await b.newPage({viewport:{width:1440,height:910}});
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const source=require('fs').readFileSync('CAMERA_BETA2.md','utf8').split(/\r?\n/).filter(x=>x.startsWith('    ')).map(x=>x.slice(4)).join('\n');
  await page.evaluate(s=>{load(s,'guard.ter');run()},source);
  await page.waitForFunction(()=>!running||rt.globals.препятствие==='стенка',null,{timeout:5000});
  assert.equal(await page.evaluate(()=>running?rt.globals.препятствие:$('log').innerText),'стенка');
  await page.evaluate(()=>stop());
  const r=await page.evaluate(()=>{
   engine.reset();const a=engine.api;
   a.игрок(0,1.7,0);a.камера(0,1.7,0);a.обзор(75);
   a.куб("пол",0,-.05,0,9,.1,9,"серый").твердый=true;
   const p=[0,1.7,0],q=[0,1.7,-3];
   const wall=a.куб('стенка',.16,1.7,-1,.16,3,.02,'красный');
   wall.твердый=true;
   const near=a.проверка_камеры(p,q,.18);
   const before=a.третье_лицо(3,0),blocked=before.з;
   a.слой(wall,'сквозь');a.слои_сталкиваются('обычный','сквозь',false);
   const masked=a.проверка_камеры(p,q,.18);
   engine.update(.02);const spring=before.з;
   for(let i=0;i<60;i++)engine.update(.02);
   const recovered=before.з;
   a.слои_сталкиваются('обычный','сквозь',true);
   wall.х=0;wall.з=-.26;engine.render();const pulled=before.з;
   const ignore=a.проверка_камеры(p,q,.18,wall);
   wall.твердый=false;const trigger=a.проверка_камеры(p,q,.18);
   const narrow=a.проверка_камеры(p,q).радиус;
   a.обзор(115);const wide=a.проверка_камеры(p,q).радиус;
   a.третье_лицо(0);a.обзор(75);a.камера(0,1.7,0,0,85);
   const roof=a.куб('крыша',0,1.72,0,4,.02,4,'красный');roof.твердый=true;
   a.фон('зелёный');engine.render();
   const ctx=scene.getContext('2d');
   const pixels=()=>[...ctx.getImageData(scene.width>>1,scene.height>>1,1,1).data];
   const red=pixels(),eye=a.глаз().у;
   roof.видимый=false;roof.твердый=false;engine.render();const green=pixels();
   return {near,masked,blocked,spring,recovered,pulled,ignore,trigger,narrow,wide,red,green,eye};
  });
  assert.equal(r.near.имя,'стенка');assert.ok(r.near.расстояние<.82);
  assert.ok(!r.masked.преграда&&!r.ignore.преграда&&!r.trigger.преграда);
  assert.ok(r.blocked>-.9&&r.spring<r.blocked&&r.spring> -2&&r.recovered< -2.999);
  assert.ok(r.pulled>-.12&&r.pulled<=0);assert.ok(r.wide>r.narrow);
  assert.ok(r.red[0]>r.red[1]&&r.green[0]<r.green[1],JSON.stringify(r));
  close(r.eye,1.7);
  console.log('T13 PASS: face, edge, vertex, thin obstacle, return, masks, moving wall and ceiling pixels',r.red,r.green);
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
