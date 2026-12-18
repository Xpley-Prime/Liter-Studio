'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const {LiterSpatial18:S}=require('../studio/spatial.js');
function check(){
 const shape={х:0,у:0,з:0,ширина:1,высота:1,глубина:1};
 const tri=(a,b,c)=>[...a,0,0,1,0,0,...b,0,0,1,1,0,...c,0,0,1,0,1];
 // Compare a watertight reference cube to the analytic oriented box.
 const cube={data:[]};
 for(let k=0;k<3;k++)for(const d of [-.5,.5]){
  const face=[[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]].map(pair=>{pair.splice(k,0,d);return pair});
  cube.data.push(...tri(face[0],face[1],face[2]),...tri(face[0],face[2],face[3]));
 }
 const body={...shape,х:-3,у:1,з:4,ширина:2,высота:4,глубина:.6,наклон:-27,поворот:45,крен:10};
 const bounds=S.obb(body,cube);
 let seed=10;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<500;i++){
  const point=[-3,1,4].map(v=>v+(rnd()-.5)*5);
  const r=rnd(),box={center:point,half:[rnd(),rnd(),rnd()],axes:[[1,0,0],[0,1,0],[0,0,1]]};
  assert.equal(S.contact(body,cube,point,r,true),S.sphere(point,r,bounds));
  assert.equal(S.contact(body,cube,point,box.half,true),S.overlap(box,bounds));
 }
 const t={data:tri([0,0,0],[4,0,0],[0,4,0])};
 for(const extent of [.5,[.3,.3,.5]]){
  assert.ok(S.contact(shape,t,[1,1,.5],extent,false));
  assert.ok(!S.contact(shape,t,[1,1,.51],extent,false));
  assert.ok(!S.contact(shape,t,[3,3,0],extent,false));
  assert.ok(S.contact(shape,t,[2,2,0],extent,false));
 }
 assert.ok(S.contact(shape,t,[4.5,0,0],.5,false));
 assert.ok(!S.contact(shape,t,[4.51,0,0],.5,false));
 const degenerate={data:tri([0,0,0],[0,0,0],[0,0,0])};
 assert.ok(S.contact(shape,degenerate,[0,0,0],0,false));
 assert.ok(!S.contact(shape,degenerate,[0,1,0],.5,false));
 const square={data:[...tri([0,0,0],[1,1,0],[1,0,0]),...tri([0,0,0],[1,1,0],[0,1,0])]};
 assert.ok(S.contact({...shape,х:3,поворот:90,ширина:4},square,[3,.3,-3],.1,false));
 assert.ok(!S.contact({...shape,х:3,поворот:90,ширина:4},square,[2.8,.3,-3],.1,false));
}
(async()=>{
 check();
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:840}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const project=JSON.parse(require('node:fs').readFileSync('EXAMPLES/DOORWAY_TEST.terproj','utf8'));
  await p.evaluate(async doc=>{await restoreProject(doc);run()},project);
  assert.ok(await p.evaluate(()=>running),await p.locator('#log').innerText());
  const html=await p.evaluate(()=>gameHTML());
  async function play(page){
   assert.deepEqual(await page.evaluate(()=>[rt.globals.габариты,rt.globals.свободно]),[false,true]);
   await page.waitForFunction(()=>running&&!rt.initializing&&inputFocused65&&!document.hidden);
   await page.locator('#scene').focus();
   await page.keyboard.press('e');
   try{await page.waitForFunction(()=>rt.globals.проходы===1,null,{timeout:6500})}
   catch(e){console.error(await page.evaluate(()=>[document.activeElement?.id,rt.globals.проходы,$('log').innerText.slice(-210)]));throw e}
   const q=await page.evaluate(()=>{
    const a=engine.api,f={точность:'поверхность'},solid={точность:'тело'};
    const size=[.4,.4,.4],gap=[0,1,0],hit=[1,1,0];
    const query=(center,filter)=>a.пересечения_сферы(center,.2,filter).map(o=>o.имя);
    const gapSphere=query(gap,f),post=query(hit,f),lintel=query([0,3,0],f);
    const frame=a.объект('ворота');frame.поворот=90;
    const rotated=query([0,1,-1],f),rotatedGap=query(gap,f);
    const inner=a.стена('коробка',0,1,0,2,2,2,'белый');
    const actual=a.пересечения_объёма(gap,size,{...f,лимит:1});
    const closed=query(gap,{...solid,игнорировать:[frame]});
    const touch=query([1.2,1,0],{...solid,игнорировать:[frame]});
    let rejected=false;try{query(gap,{точность:'bad'})}catch{rejected=true}
    return {gapSphere,post,lintel,rotated,rotatedGap,actual:actual.length,closed,touch,rejected};
   });
   assert.deepEqual(q,{gapSphere:[],post:['ворота'],lintel:['ворота'],rotated:['ворота'],rotatedGap:[],actual:0,closed:['коробка'],touch:['коробка'],rejected:true});
  }
  await play(p);
  const g=await b.newPage();g.on('pageerror',e=>errors.push(e.message));
  await g.route('https://liter.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await g.goto('https://liter.invalid/');await g.locator('#gameStart').click();
  await g.waitForFunction(()=>running);await play(g);
  assert.deepEqual(errors,[]);console.log('Doorway, sphere and box, tangency, degenerate faces, rotation, solid containment and Studio + HTML PASS');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
