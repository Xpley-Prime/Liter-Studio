'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[],diagnostics=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')diagnostics.push(m.text())});
 await p.addInitScript(()=>{const old=WebGLRenderingContext.prototype.getShaderParameter;WebGLRenderingContext.prototype.getShaderParameter=function(shader,key){if(key===this.COMPILE_STATUS)return false;return old.call(this,shader,key)}});
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);assert.equal(await p.evaluate(()=>engine.metrics().режим),'CPU 3D');assert.ok(diagnostics.some(x=>x.includes('Liter engine init WebGL')));
 await p.evaluate(()=>{load('фон("#19201c")\nсвет(0)\nкамера(0,0,0)\nкуб("виден",0,0,4,1,1,1,"#ff0000")\nменю(да)\nx=0\nгуи_кнопка("go","Вперёд",2,2,25,10)\nпри "гуи:go"\n x+=1\n двигай("виден",0,0,1)\nконец','fallback.ter');run()});
 await p.getByRole('button',{name:'Вперёд'}).click();await p.waitForFunction(()=>rt.globals.x===1);
 let pixel=await p.evaluate(()=>{const g=scene.getContext('2d');return [...g.getImageData(scene.width/2|0,scene.height/2|0,1,1).data]});assert.ok(pixel[0]>120&&pixel[0]>2*pixel[1]);assert.deepEqual(errors,[]);console.log('Real shader init failure falls back to fresh CPU canvas, game input and pixels PASS')
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
