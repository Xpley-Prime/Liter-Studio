'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:1450,height:880}});await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof engine!=='undefined'&&engine);
  const proof=await p.evaluate(()=>{
   const a=engine.api;engine.reset();a.камера(0,0,0);a.ретро(320,0);a.окружение('#ffffff',.03);
   const gl=scene.getContext('webgl'),wall=a.куб('стена',0,0,6,12,10,.4,'#ffffff');
   const capture=()=>{engine.render();let v=new Uint8Array(4);gl.readPixels(scene.width>>1,scene.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,v);return v[0]};
   const dark=capture();a.лампа('центр',0,0,4,'#ff0000',1,5);const large=capture();
   wall.ширина=wall.высота=2;const small=capture();
   for(let i=0;i<4;i++)a.прожектор('назад'+i,.05*i,0,4,180,0,25,'#ffffff',3,10);
   const away=capture();a.прожектор('назад0',0,0,4,0,0,25,'#ffffff',3,10);const toward=capture();
   return {dark,large,small,away,toward}
  });
  console.log('WebGL wall and spotlight center samples',proof);
  assert.ok(proof.large>proof.dark+50);assert.ok(Math.abs(proof.small-proof.large)<12);assert.ok(Math.abs(proof.away-proof.small)<12);assert.ok(proof.toward>proof.away+50);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
