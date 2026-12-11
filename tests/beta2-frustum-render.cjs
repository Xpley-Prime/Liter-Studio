'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{for(const mode of ['CPU','WebGL']){const b=await chromium.launch({channel:'msedge',args:mode==='CPU'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{
 const p=await b.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof engine!=='undefined'&&engine);
 const r=await p.evaluate(()=>{engine.reset();let a=engine.api;a.камера(0,0,0);a.свет(0);a.ретро(320,0);
 a.куб('front',0,0,6,2,2,2,'#cc3020');a.куб('edge',4,0,6,2,2,2,'#30cc20');a.куб('rotated',-4,0,8,2,2,2,'#4090cc').поворот=30;
 for(let i=0;i<200;i++)a.куб('hidden'+i,i%20-10,0,-10-i,1,1,1,'#ffffff');
 for(let i=0;i<200;i++)a.куб('side'+i,100+i,0,8,1,1,1,'#ffffff');
 const cpu=engine.metrics().режим==='CPU 3D',capture=()=>{if(cpu)return Array.from(scene.getContext('2d').getImageData(0,0,scene.width,scene.height).data);let gl=scene.getContext('webgl'),v=new Uint8Array(scene.width*scene.height*4);gl.readPixels(0,0,scene.width,scene.height,gl.RGBA,gl.UNSIGNED_BYTE,v);return Array.from(v)};
 a.отсечение_камеры(false);engine.render();let before=capture(),off=a.статистика_сцены();a.отсечение_камеры(true);engine.render();let after=capture(),on=a.статистика_сцены();
 let diff=0;for(let i=0;i<before.length;i++)if(before[i]!==after[i])diff++;
 a.камера(0,0,0,180,0);engine.render();let reversed=a.статистика_сцены();
 return {diff,off,on,reversed}});
 assert.equal(r.diff,0,'frustum must preserve exact pixels');assert.equal(r.off.отсечено,0);assert.ok(r.on.отсечено>=400);assert.equal(r.on.треугольники,r.off.треугольники);
 assert.ok(r.on.отрисовано_треугольников<=36);assert.ok(r.reversed.видимые>0);
 if(mode==='WebGL')assert.ok(r.on.draw_calls<r.off.draw_calls||r.on.инстансы<r.off.инстансы);
 else assert.ok(r.on.cpu_треугольники<r.off.cpu_треугольники);
 console.log(mode,'frustum preserved exact pixels; culled',r.on.отсечено,'submitted triangles',r.off.отрисовано_треугольников,'->',r.on.отрисовано_треугольников);
 }finally{await b.close()}}})().catch(e=>{console.error(e);process.exitCode=1});
