const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),{pathToFileURL}=require('node:url');
(async()=>{for(const cpu of [true,false]){let b;const args=cpu?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader'];try{b=await chromium.launch({channel:'msedge',headless:true,args})}catch{b=await chromium.launch({channel:'chrome',headless:true,args})}try{const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await p.waitForFunction(()=>typeof engine!=='undefined'&&engine);
 const program=`камера(0, 0, 0)
меню(да)
гуи_вид3д("red", 5, 5, 40, 80, 256, 20)
гуи_вид3д("blue", 55, 5, 40, 80, 256, 20)
левая = гуи_сцена("red")
правая = гуи_сцена("blue")
левая.камера(0, 0, 0)
правая.камера(0, 0, 0)
левая.свет(0)
правая.свет(0)
модель_слева = левая.куб("same", 0, 0, 4, 2, 2, 2, "красный")
правая.шар("same", 0, 0, 4, 1, "синий")
кадр
 модель_слева.поворот += дельта * 45
конец`;
 await p.evaluate(s=>{load(s,'viewport.ter');run();cancelAnimationFrame(raf)},program);assert.equal(await p.evaluate(()=>running),true,await p.locator('#log').innerText());await p.waitForTimeout(70);
 const result=await p.evaluate(()=>{engine.render();function sample(n){let c=document.querySelector('[data-widget="'+n+'"] canvas'),gl=c.getContext('webgl'),ctx=gl?null:c.getContext('2d');function pixel(x,y){if(ctx)return [...ctx.getImageData(x,y,1,1).data];let b=new Uint8Array(4);gl.readPixels(x,c.height-1-y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);return [...b]}return {center:pixel(c.width/2|0,c.height/2|0),corner:pixel(0,0),width:c.width}}return {red:sample('red'),blue:sample('blue'),mainObjects:engine.count,mainCamera:engine.api.глаз().з}});
 assert.ok(result.red.center[0]>result.red.center[2]*2);assert.ok(result.blue.center[2]>result.blue.center[0]*2);assert.equal(result.red.corner[3],0);assert.equal(result.blue.corner[3],0);assert.equal(result.red.width,256);assert.equal(result.mainObjects,0);assert.equal(result.mainCamera,0);
 assert.deepEqual(result.red.corner,[0,0,0,0],'transparent clear must have zero RGB for premultiplied compositing');assert.deepEqual(result.blue.corner,[0,0,0,0]);
 const ortho=await p.evaluate(()=>{let a=engine.api,s=a.гуи_сцена('red');function width(){a.гуи_проекция('red','ортографическая',5);engine.render();let c=document.querySelector('[data-widget="red"] canvas'),g=c.getContext('webgl'),row;if(g){row=new Uint8Array(c.width*4);g.readPixels(0,c.height/2|0,c.width,1,g.RGBA,g.UNSIGNED_BYTE,row)}else row=c.getContext('2d').getImageData(0,c.height/2|0,c.width,1).data;let count=0;for(let i=3;i<row.length;i+=4)if(row[i]>128)count++;return count}let near=width();s.объект('same').з=8;let far=width();return {near,far}});assert.ok(ortho.near>10);assert.ok(Math.abs(ortho.near-ortho.far)<=1,'orthographic scale must not change with depth');
 await fs.mkdir(path.resolve(__dirname,'../verification'),{recursive:true});await p.locator('#view').screenshot({path:path.resolve(__dirname,'../verification/viewport-'+(cpu?'cpu':'webgl')+'.png')});
 const exported=path.resolve(__dirname,'../verification/viewport-export.html');await fs.writeFile(exported,await p.evaluate(()=>gameHTML()));const q=await b.newPage();q.on('pageerror',e=>errors.push(e.message));await q.goto(pathToFileURL(exported).href);await q.locator('#gameStart').click();await q.waitForFunction(()=>running);assert.equal(await q.locator('[data-widget="red"] canvas').count(),1);assert.equal(await q.locator('[data-widget="blue"] canvas').count(),1);await q.close();
 const disposed=await p.evaluate(()=>{let a=engine.api,scene=a.гуи_сцена('red');a.гуи_удали('red');engine.render();let stale=false;try{scene.объект('same')}catch{stale=true}a.гуи_удали('blue');return stale&&!document.querySelector('[data-widget="red"]')});assert.equal(disposed,true);assert.deepEqual(errors,[]);console.log((cpu?'CPU':'WebGL SwiftShader')+': independent live scenes, same object names, transparent backgrounds, fixed resolution, removal and stale handles PASS');
}finally{await b.close()}}})().catch(e=>{console.error(e);process.exitCode=1});
