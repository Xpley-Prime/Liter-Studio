const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert/strict'),{pathToFileURL}=require('url');
const root=path.resolve(__dirname,'..'),{chromium}=require('playwright-core');
(async()=>{const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});const dir=fs.mkdtempSync(path.join(os.tmpdir(),'liter-dev15-export-'));try{
 const page=await browser.newPage();await page.goto(pathToFileURL(path.join(root,'index.html')).href);await page.waitForFunction(()=>typeof engine!=='undefined'&&engine);
 for(const example of ['BODY_CONTACTS','FAST_BODY_CONTACTS','RIGID_PLAYGROUND','MOTOR_VEHICLE','CONTINUOUS_COLLISION','SPRING','RAMP_COURSE']){
 const source=fs.readFileSync('EXAMPLES/'+example+'.ter','utf8').replace(/^\uFEFF/,'');
 const html=await page.evaluate(source=>{load(source,'game.ter');return gameHTML()},source);
 const name=path.join(dir,example+'.html');fs.writeFileSync(name,html);
 const exported=await browser.newPage();await exported.goto(pathToFileURL(name).href);await exported.locator('#gameStart').click();
 await exported.waitForFunction(()=>running);const check=await exported.evaluate(example=>{
 cancelAnimationFrame(raf);
 for(let i=0;i<120;i++)engine.update(1/120);
 if(example==='RAMP_COURSE'){
   engine.keys.add('w');
   for(let i=0;i<120;i++)engine.update(1/120);
   return typeof engine.api.прижать_к==='function'&&Math.abs(engine.api.состояние_игрока().стопы-1.123195221)<1e-6;
 }
 if(example==='MOTOR_VEHICLE'){
   engine.keys.add('w');
   for(let i=0;i<240;i++){rt.frame(1/120);engine.update(1/120)}
   return Math.abs(engine.api.объект('кузов').з)>2;
 }
 if(example==='RIGID_PLAYGROUND')return engine.api.объект('ящик4').у<4 && engine.api.состояние_тела('рычаг').инерция[2]>0;
 if(example==='FAST_BODY_CONTACTS')return engine.api.скорость_тела('левый').х===-840;
 if(example==='BODY_CONTACTS')return engine.api.скорость_тела('левый').х===-3.5;
 if(example==='CONTINUOUS_COLLISION')return engine.api.скорость_тела('шарик').х===-960;
 return engine.api.объект('груз').у>3;
 },example);assert.equal(check,true,example);await exported.close();console.log(example+' standalone HTML PASS');
 }
}finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
