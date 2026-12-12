'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
async function measure(browser,file){
 const p=await browser.newPage({viewport:{width:1250,height:840}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve(file)).href);
 await p.waitForFunction(()=>typeof engine!=='undefined'&&engine);
 const frames=await p.evaluate(async()=>{
  engine.reset();
  const a=engine.api,frames=[],objects=[];
  a.ретро(320,0);a.свет(.65);a.оптимизация(true,60);
  const cpu=engine.metrics().режим==='CPU 3D';
  const capture=async()=>{
   let data;
   if(cpu)data=scene.getContext('2d').getImageData(0,0,scene.width,scene.height).data;
   else{
    const gl=scene.getContext('webgl');
    data=new Uint8Array(scene.width*scene.height*4);
    gl.readPixels(0,0,scene.width,scene.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
   }
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('');
  };
  let reads=0;
  for(const key of ['clientWidth','clientHeight']){
   const {get}=Object.getOwnPropertyDescriptor(Element.prototype,key);
   Object.defineProperty(scene,key,{configurable:true,get(){reads++;return get.call(this)}});
  }
  for(let i=0;i<240;i++){
   const t=i*.81,r=i%70+3;
   const o=a.куб('box'+i,r*Math.cos(t),i%9-4,r*Math.sin(t),1+i%3,.9,1.3,i%2?'#e09552':'#45acd9');
   o.поворот=i*13;
   if(i%5===0)o.прозрачность=.55;
   objects.push(o);
  }
  for(const [w,h,yaw,pitch,fov] of [[640,360,0,0,70],[640,360,175,8,70],[360,640,175,8,70],[360,640,175,8,100],[512,512,-27,-13,40],[800,400,270,5,85],[640,360,0,0,70]]){
   scene.style.setProperty('width',w+'px','important');
   scene.style.setProperty('height',h+'px','important');
   a.камера(0,0,0,yaw,pitch);a.обзор(fov);
   reads=0;
   engine.render();
   const layoutReads=reads;
   const {передано_рендереру:submitted,видимые:visible,отрисовано_треугольников:triangles}=a.статистика_сцены();
   const rad=x=>x*Math.PI/180,sa=Math.sin(rad(yaw)),ca=Math.cos(rad(yaw)),sb=Math.sin(rad(pitch)),cb=Math.cos(rad(pitch));
   const half=Math.atan(Math.tan(rad(fov)/2)*Math.hypot(1,scene.clientWidth/Math.max(1,scene.clientHeight)));
   const expected=objects.filter(o=>{
    const x=o.х,y=o.у,z=o.з,r=Math.hypot(o.ширина,o.высота,o.глубина)/2,d=Math.hypot(x,y,z);
    if(d-r>60)return false;
    return d<=r||Math.acos(Math.max(-1,Math.min(1,(x*sa*cb+y*sb+z*ca*cb)/d)))<=half+Math.asin(r/d);
   }).length;
   frames.push({layoutReads,submitted,visible,expected,triangles,hash:await capture(),cpu});
  }
  return frames;
 });
 await p.close();assert.deepEqual(errors,[]);
 return frames;
}
(async()=>{
 for(const mode of ['CPU','WebGL']){
  const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:mode==='CPU'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
   const frames=await measure(browser,process.argv[2]||'index.html');
   if(process.argv[3]){
    const previous=await measure(browser,process.argv[3]);
    const exact=({layoutReads,...rest})=>rest;
    assert.deepEqual(frames.map(exact),previous.map(exact));
    console.log(mode,'exact baseline match, previous layout reads',previous.map(r=>r.layoutReads).join(','));
   }
   for(const f of frames){
    assert.equal(f.cpu,mode==='CPU');
    assert.equal(f.submitted,f.expected);
    assert.ok(f.layoutReads<=10,'layout reads per pass '+f.layoutReads);
    assert.ok(f.visible>0&&f.triangles>0);
   }
   assert.deepEqual(frames[0],frames.at(-1));
   assert.ok(new Set(frames.map(f=>f.hash)).size>=5);
   console.log(mode,'7 camera passes PASS, layout reads',frames.map(r=>r.layoutReads).join(','));
  }finally{await browser.close()}
 }
})().catch(err=>{console.error(err);process.exitCode=1});
