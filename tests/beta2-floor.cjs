'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage();
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const rows=await p.evaluate(()=>{
   const results=[],a=engine.api;
   for(const dt of [1/120,1/60,1/30,.05])for(const start of [10.123,95.123]){
    for(const surface of ['пол','перекрытие','поворот','мимо','проём']){
     engine.reset();
     a.пол('низ',0,-3,0,50,50,'серый');
     const y=.37;
     if(surface==='пол')a.пол('опора',0,y,0,6,6,'зелёный');
     else if(surface==='проём'){
      for(const x of [-2,2])a.стена('бок'+x,x,y-.005,0,3,.01,4,'зелёный')
     }else{
      const o=a.стена('опора',0,y-.005,0,6,.01,.25,'зелёный');
      if(surface!=='перекрытие')o.поворот=45;
     }
     const x=surface==='поворот'||surface==='мимо'?1:0;
     const z=surface==='мимо'?1:-x;
     a.игрок(x,start,z,4);
     for(let i=0;i<Math.ceil((start<20?2:5)/dt);i++){engine.update(dt);engine.endInputFrame()}
     const state=a.состояние_игрока();
     results.push({dt,start,surface,feet:state.стопы,grounded:state.на_земле,expected:['мимо','проём'].includes(surface)?-3:y})
    }
   }
   return results;
  });
  const errors=rows.filter(x=>!x.grounded||Math.abs(x.feet-x.expected)>1e-7);
  console.log('Legacy landing',rows.length,'cases, misses',errors.length,errors.slice(0,3));
  assert.equal(errors.length,0);
  // A non-integral top exercises subtraction roundoff when walking after landing.
  await p.locator('#code').fill('пол("основа",0,0.37,0,40,40,"серый")\nигрок(0,3,0,4)\nсобытий=0\nкадров=0\nпри "e"\n если нажата("e")\n  событий+=1\n конец\nконец\nкадр\n если нажата("e")\n  кадров+=1\n конец\nконец');
  await p.locator('#run').click();
  const ground=()=>p.waitForFunction(()=>running&&engine.api.состояние_игрока().на_земле,null,{timeout:8000});
  await ground();
  await p.locator('#scene').click();
  await p.keyboard.press('e');
  await p.waitForFunction(()=>rt.globals.кадров===1&&rt.globals.событий===1,null,{timeout:3000});
  await p.keyboard.down('w');
  await p.waitForFunction(()=>engine.api.глаз().з>.2,null,{timeout:3000});
  await p.keyboard.up('w');
  await p.keyboard.press('Space');
  await p.waitForFunction(()=>engine.api.состояние_игрока().стопы>.65,null,{timeout:3000});
  await ground();
  const result=await p.evaluate(()=>[engine.api.состояние_игрока().стопы,rt.globals.кадров,rt.globals.событий]);
  assert.ok(Math.abs(result[0]-.37)<1e-7);
  assert.deepEqual(result.slice(1),[1,1]);
  console.log('Legacy Studio walk, jump, landing and one event + one frame for the same key PASS');
 }finally{await b.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
