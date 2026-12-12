'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{
 const hardware=process.argv.includes('--hardware');
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:hardware?['--use-angle=d3d11','--enable-gpu','--disable-software-rasterizer']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const software of [false,true]){
   const p=await b.newPage({viewport:{width:1450,height:890}}),errors=[];
   if(software)await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...r){return t.includes('webgl')?null:get.call(this,t,...r)};
   });
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve('index.html')).href);
   await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
   const report=await p.evaluate(software=>{
    const a=engine.api;engine.reset();a.камера(0,0,0);a.ретро(320,0);a.окружение('#ffffff',.03);
    const gl=scene.getContext('webgl');if(software===!!gl)throw Error('wrong renderer');
    function capture(){
     engine.render();
     if(!gl)return scene.getContext('2d').getImageData(0,0,scene.width,scene.height).data;
     const v=new Uint8Array(scene.width*scene.height*4);gl.readPixels(0,0,scene.width,scene.height,gl.RGBA,gl.UNSIGNED_BYTE,v);return v;
    }
    function diff(a,b){
     let changed=0,peak=0,total=0;
     for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);if(d)changed++;peak=Math.max(peak,d);total+=d}
     return {changed,peak,total};
    }
    const wall=a.куб('стена',0,0,6,3,3,.4,'#ffffff');
    const dark=capture(),light=a.лампа('лампа',0,0,4,'#ff1111',1,5);
    a.лампа('широкая',0,3,-10,'#113377',.5,120);
    const bright=capture();
    for(let i=0;i<254;i++)a.лампа('мир'+i,120+i*8,0,4,'#ffffff',2,5);
    const full=capture(),frame=a.статистика_сцены();
    let over=false;try{a.лампа('слишком много',0,0,2)}catch{over=true}
    light.х=-50;
    const moved=capture();a.убери_свет('лампа');const removed=capture();
    wall.ширина=28;const distant=a.лампа('край',1,0,4,'#55ff55',1,5);
    const wide=capture();
    for(let i=0;i<254;i++)a.убери_свет('мир'+i);
    const normal=capture();
    const result={software,over,lights:frame.свет,tests:frame.проверки_света,changed:diff(dark,bright).changed,full:diff(bright,full),moved:diff(moved,full).changed,removed:diff(moved,removed),wide:diff(wide,normal)};
    engine.reset();a.камера(0,0,0);a.ретро(320,0);
    const before=capture();
    for(const [name,z,mode] of [['1',4,'обычное'],['2',5,'сложение'],['3',6,'обычное']]){
     const q={поток:0,всплеск:20,лимит:20,размер:.5,жизнь:4,скорость:1};
     if(mode==='сложение')q.наложение=mode;
     a.эффект_частиц(name,q,0,0,z);
    }
    const original=Math.random;let seed=11;
    try{
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     a.всплеск(0,0,5,'#bb9922',60,2,4,.2,0);
    }finally{Math.random=original}
    for(let i=0;i<8;i++)engine.update(.05);
    a.инстансинг(false);const unbatched=capture(),draws=a.статистика_сцены().draw_calls;
    const enabled=a.инстансинг(true),batched=capture(),metrics=a.статистика_сцены();
    Object.assign(result,{delta:diff(unbatched,batched),nonempty:diff(before,unbatched).changed,enabled,draws,batches:metrics.draw_calls,instances:metrics.инстансы});
    if(gl){
     const ext=gl.getExtension('WEBGL_debug_renderer_info');
     result.adapter=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
     if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
    }
    return result;
   },software);
   console.log(JSON.stringify(report));
   assert.ok(report.over&&report.lights===256&&report.changed>100&&report.moved>100&&report.tests>0&&report.tests<256);
   assert.equal(report.full.changed+report.removed.changed+report.wide.changed,0);
   assert.ok(report.nonempty>100);assert.ok(report.delta.peak<=2&&report.delta.total<1200);
   if(!software){
    if(hardware)assert.ok(report.adapter&&!/software|swiftshader|basic render|warp/i.test(report.adapter));
    assert.ok(report.enabled&&report.instances>=60&&report.batches<report.draws);
    const levels=await p.evaluate(()=>{
     const a=engine.api;engine.reset();a.ретро(320,0);a.камера(0,0,0);
     const levels=[];let previous=0;
     for(const count of [100,500,1000,2500,5000]){
      a.ёмкость_частиц(count);
      a.всплеск(0,0,8,'#62a153',count-previous,5,4,.03,0);
      engine.update(.05);engine.render();const m=a.статистика_сцены();
      levels.push([m.частицы,m.инстансы,m.draw_calls]);previous=count;
     }
     let rejected=0;for(const value of [0,5001,1.5,4999])try{a.ёмкость_частиц(value)}catch{rejected++}
     for(let i=0;i<120;i++)engine.update(.05);
     const empty=a.статистика_сцены().частицы;
     a.всплеск(0,0,6,'#ffffff',5000,1,1,.04,0);engine.update(.05);engine.render();
     const recycled=a.статистика_сцены().частицы;
     engine.reset();return {levels,rejected,empty,recycled,reset:a.ёмкость_частиц()};
    });
    console.log(JSON.stringify(levels));
    assert.deepEqual(levels.levels.map(a=>a[0]),[100,500,1000,2500,5000]);
    assert.ok(levels.levels.every(([n,k,c])=>k===n&&c===1));
    assert.deepEqual([levels.rejected,levels.empty,levels.recycled,levels.reset],[4,0,5000,360]);
   }
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
