const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 let browser;
 try{browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})}
 catch{browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']})}
 try{
  const page=await browser.newPage();
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof engine!=='undefined'&&engine);
  const source=fs.readFileSync('EXAMPLES/RIGID_PLAYGROUND.ter','utf8').replace(/^\uFEFF/,'');
  const result=await page.evaluate(source=>{
   const a=engine.api;
   engine.reset();
   const rt=Liter.runtime(a);rt.start(Liter.compile(source));
   let rotated=false,fallen=false,pendulumError=0,moving=false;
   for(let i=0;i<480;i++){
    engine.update(1/120);
    const ball=a.объект('мяч'),lever=a.объект('рычаг');
    rotated ||= Math.abs(ball.крен)>2;
    fallen ||= a.объект('ящик4').у<3;
    moving ||= Math.abs(lever.х-4)>.1;
    const roll=lever.крен*Math.PI/180;
    pendulumError=Math.max(pendulumError,Math.hypot(lever.х-Math.sin(roll)-4,lever.у+Math.cos(roll)-4));
   }
   rt.dispose();
   engine.reset();a.шаг_физики(1/120);
   const box=a.куб('b',0,3,0,2,3,4,'белый');a.твёрдое_тело(box,'динамическое',12);
   a.вращательный_импульс(box,[25,0,0]);
   const inertia=a.состояние_тела(box);
   a.угловая_скорость(box,[0,0,0]);a.крутящий_момент(box,[25,0,0]);
   engine.update(1/120);const w=a.угловая_скорость(box)[0];
   a.крутящий_момент(box,[0,0,0]);
   a.импульс_в_точке(box,[0,0,12],[box.х+1,box.у,box.з]);
   const eccentric=a.состояние_тела(box);
   engine.reset();a.шаг_физики(1/120);
   const floor=a.стена('ground',0,-.25,0,20,.5,20,'зелёный');a.твёрдое_тело(floor,'статическое');
   const stack=[];
   for(let i=0;i<5;i++){const o=a.куб('b'+i,0,.5+i*1.001,0,1,1,1);a.твёрдое_тело(o);stack.push(o)}
   for(let i=0;i<720;i++)engine.update(1/120);
   const heights=stack.map(o=>o.у),sleep=stack.map(o=>a.состояние_тела(o).спит);
   a.импульс_в_точке(stack[4],[3,1,0]);
   const awake=!a.состояние_тела(stack[4]).спит;
   const platform=a.куб('k',5,1,0,2,.2,2);a.твёрдое_тело(platform,'кинематическое');a.линейная_скорость(platform,[1,0,0]);
   for(let i=0;i<120;i++)engine.update(1/120);
   const kinematic=platform.х;
   return {rotated,fallen,pendulumError,moving,inertia,w,eccentric,heights,sleep,awake,kinematic};
  },source);
  console.log(JSON.stringify(result));
  assert.ok(result.rotated&&result.fallen&&result.moving);
  assert.ok(result.pendulumError<.02);
  assert.deepEqual(result.inertia.инерция,[25,20,13]);
  assert.ok(Math.abs(result.inertia.вращение[0]-180/Math.PI)<1e-7);
  assert.ok(Math.abs(result.w-180/Math.PI/120)<1e-6);
  assert.ok(result.eccentric.вращение[1]<-30);
  assert.ok(result.heights.every((v,i)=>Math.abs(v-i-.5)<.04));
  assert.ok(result.sleep.every(Boolean)&&result.awake);
  assert.ok(Math.abs(result.kinematic-6)<1e-7);

  const checks=await page.evaluate(()=>{
    const a=engine.api;
    engine.reset();a.шаг_физики(1/120);
    const zone=a.куб('zone',0,0,0,2,6,2),ball=a.шар('pass',-3,1,0,.3);
    a.твёрдое_тело(zone,'триггер');a.твёрдое_тело(ball);a.линейная_скорость(ball,[6,0,0]);
    let entered=0,exited=0;
    for(let i=0;i<120;i++){engine.update(1/120);
      entered+=Number(engine.pressed.has('триггер:вход:zone:pass'));
      exited+=Number(engine.pressed.has('триггер:выход:zone:pass'));engine.pressed.clear()}
    const passX=ball.х;
    engine.reset();a.шаг_физики(1/120);
    const base=a.куб('base',0,0,0,1,1,1),wheel=a.цилиндр('wheel',1,0,0,1,.2);
    a.твёрдое_тело(base,'статическое');a.твёрдое_тело(wheel);
    const hinge=a.шарнир(base,wheel,[1,0,0],[0,0,0],[0,0,1],[0,0,1]);
    a.мотор_шарнира(hinge,90,500);
    for(let i=0;i<120;i++)engine.update(1/120);
    const speed=a.угловая_скорость(wheel);
    a.удали(wheel);const detached=a.разъедини_тела(hinge);
    const bob=a.шар('bob',0,-3,0,.4);a.твёрдое_тело(bob);a.дистанция_тел(base,bob,3);
    a.импульс_в_точке(bob,[2,0,0]);
    for(let i=0;i<120;i++)engine.update(1/120);
    const distance=Math.hypot(bob.х,bob.у,bob.з);
    engine.reset();a.шаг_физики(1/120);
    const ramp=a.куб('ramp',0,0,0,20,1,4);ramp.крен=-10;a.твёрдое_тело(ramp,'статическое');
    const roller=a.шар('roller',0,1.01,0,1);a.твёрдое_тело(roller);a.материал_тела(ramp,1,0);a.материал_тела(roller,1,0);
    for(let i=0;i<120;i++)engine.update(1/120);
    return {entered,exited,passX,speed,detached,distance,rolled:roller.х,spin:a.угловая_скорость(roller)[2]};
  });
  console.log(JSON.stringify(checks));
  assert.equal(checks.entered,1);assert.equal(checks.exited,1);assert.ok(Math.abs(checks.passX-3)<1e-6);
  assert.ok(Math.abs(Math.abs(checks.speed[2])-90)<1);assert.equal(checks.detached,false);
  assert.ok(Math.abs(checks.distance-3)<.01);assert.ok(checks.rolled>.4&&checks.spin<-20);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
