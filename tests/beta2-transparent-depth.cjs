'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
async function exercise(browser,cpu){
 const p=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 p.setDefaultTimeout(9000);p.on('pageerror',err=>errors.push(err.message));
 await p.goto(pathToFileURL(path.resolve('index.html')).href);
 await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 const code=p.locator('#code');
 for(const yaw of [0,90,180]){
  const angle=yaw*Math.PI/180,u=Math.round(Math.sin(angle)),v=Math.round(Math.cos(angle));
  const rows=['камера(0,0,0,'+yaw+',0)','свет(0)','туман(0)','ретро(384,0)','фон("#010101")',
   'лист = куб("лист",'+4*u+',0,'+4*v+','+(u?'.02,4,12':'12,4,.02')+',"#ff0000")','лист.прозрачность=.55',
   'фонарь = куб("фонарь",'+5*u+',0,'+5*v+','+(u?'.02,4,4':'4,4,.02')+',"#0000ff")','фонарь.прозрачность=.55',
   'меню(да)','при "q"','    постэффекты(1,.7,.5,.5)','конец','при "e"','    постэффекты(0,0,0,0)','конец'];
  await code.fill(rows.join('\n'));await p.locator('#run').click();
  await p.waitForFunction(()=>running&&engine.api.есть('лист'));
  const check=await p.evaluate(({u,v})=>{
   const c=$('scene'),ctx=c.getContext('2d'),gl=ctx?null:c.getContext('webgl'),a=engine.api;
   const pixels=[0,4,-4].map(shift=>{
    const sheet=a.объект('лист');sheet.х=4*u+shift*v;sheet.з=4*v-shift*u;
    engine.render();const d=new Uint8Array(4),x=(c.width>>1)+1,y=c.height>>1;
    if(ctx)return [...ctx.getImageData(x,y,1,1).data];gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,d);return [...d]
   });
   return {mode:engine.metrics().режим,pixels};
  },{u,v});
  assert.equal(check.mode,cpu?'CPU 3D':'WebGL');
  for(const [red,,blue] of check.pixels)assert.ok(red>blue*2&&blue>10,JSON.stringify({yaw,check}));
  if(yaw===0){
   const fx=p.locator('[data-liter-post="1"]');
   await p.keyboard.press('q');await fx.waitFor({state:'visible'});
   await p.keyboard.press('e');await fx.waitFor({state:'detached'});
  }
  await p.locator('#stop').click()
 }
 if(process.argv[2]){
  const baseline=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8'));
  assert.equal(baseline.api.source_commit,'fcb64bf331f96480aa83f1f0ed2ca212ca951a39');
  for(const name of ['01_move','04_door','12_cutscene']){
   const doc=baseline.projects['projects/'+name+'/'+name+'.terproj'];
   await p.evaluate(q=>restoreProject(q),doc);await p.locator('#run').click();
   await p.waitForFunction(()=>running&&engine.count>=2);
   const report=await p.evaluate(()=>{
    const c=$('scene'),ctx=c.getContext('2d'),gl=ctx?null:c.getContext('webgl'),w=c.width,h=c.height;
    engine.render();
    let data=new Uint8Array(4*w*h);
    if(ctx)data=ctx.getImageData(0,0,w,h).data;else gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
    const colors=new Set();
    for(let i=0;i<data.length;i+=16)colors.add((data[i]<<16)+(data[i+1]<<8)+data[i+2]);
    return [engine.metrics().режим,engine.count,colors.size]
   });
   assert.equal(report[0],cpu?'CPU 3D':'WebGL');assert.ok(report[2]>=2,JSON.stringify({name,report}));
   console.log(name,report);await p.locator('#stop').click()
  }
 }
 assert.deepEqual(errors,[]);await p.close()
}
(async()=>{
 for(const cpu of [true,false]){
  const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:cpu?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{await exercise(browser,cpu)}finally{await browser.close()}
 }
 console.log('Transparent panels: CPU + WebGL, 3 camera angles x 3 lateral offsets, CRT on/off PASS')
})().catch(err=>{console.error(err.message.slice(0,230),err.stack.split('\n').slice(-2));process.exitCode=1});
