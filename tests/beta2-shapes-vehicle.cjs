const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 let browser;
 try{browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})}
 catch{browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']})}
 try{
  const page=await browser.newPage();await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof engine!=='undefined'&&engine);
  const vehicle=fs.readFileSync('EXAMPLES/MOTOR_VEHICLE.ter','utf8');
  page.on('dialog',dialog=>dialog.accept());
  await page.evaluate(()=>activateWork11('Проекты'));
  await page.locator('#projectExample18').selectOption('Машина на шарнирах');
  await page.locator('#projectNew10').click();await page.locator('#nameValue').fill('Транспорт');await page.locator('#nameValue').press('Enter');
  await page.waitForFunction(()=>settings10.workspace==='Код'&&document.activeElement===code&&!workspaceBusy12);
  assert.equal((await page.locator('#code').inputValue()).trim(),vehicle.replaceAll('\r\n','\n').trim());
  const result=await page.evaluate(async source=>{
    const a=engine.api;
    engine.reset();const rt=Liter.runtime(a);rt.start(Liter.compile(source));
    const chassis=a.объект('кузов'),advance=n=>{for(let i=0;i<n;i++){rt.frame(1/120);engine.update(1/120)}};
    advance(60);engine.keys.add('w');advance(240);const drive=chassis.з;
    engine.keys.add('a');advance(120);const yaw=chassis.поворот;
    engine.keys.clear();rt.dispose();
    function gate(x){
      engine.reset();a.шаг_физики(1/120);
      const arch=a.куб('gate',0,0,0,1,1,1);
      a.твёрдое_тело(arch,'статическое',1,[{форма:'коробка',размер:[1,4,.4],смещение:[-1.5,0,0]},{форма:'коробка',размер:[1,4,.4],смещение:[1.5,0,0]}]);
      const ball=a.шар('b',x,1,-2,.2);a.твёрдое_тело(ball);a.линейная_скорость(ball,[0,0,8]);
      for(let i=0;i<50;i++)engine.update(1/120);
      return ball.з;
    }
    const gap=gate(0),blocked=gate(1.5);
    engine.reset();a.шаг_физики(1/120);
    const floor=a.куб('floor',0,-.25,0,20,.5,20);a.твёрдое_тело(floor,'статическое');
    const capsule=a.цилиндр('capsule',0,2,0,1,2);a.твёрдое_тело(capsule,'динамическое',1,'капсула');
    for(let i=0;i<240;i++)engine.update(1/120);
    const height=capsule.у;
    const asset=await decodeAsset('tetra.obj','model','v -1 -1 -1\nv 1 -1 -1\nv -1 1 -1\nv -1 -1 1\nf 1 3 2\nf 1 2 4\nf 1 4 3\nf 2 3 4');
    LiterAssets.set('tetra.obj',asset);
    function hull(x,y){
      engine.reset();a.шаг_физики(1/120);
      const tetra=a.модель('tetra','tetra.obj',0,0,0,2,'белый');a.твёрдое_тело(tetra,'статическое',1,'оболочка');
      const ball=a.шар('b',x,y,-2,.2);a.твёрдое_тело(ball);a.линейная_скорость(ball,[0,0,16]);
      for(let i=0;i<25;i++)engine.update(1/120);
      return ball.з;
    }
    return {drive,yaw,gap,blocked,height,hullGap:hull(.7,.7),hullHit:hull(-.65,-.3)};
  },vehicle);
  console.log(JSON.stringify(result));
  assert.ok(Math.abs(result.drive)>2);assert.ok(Math.abs(result.yaw)>3);
  assert.ok(result.gap>1&&result.blocked<0);
  assert.ok(Math.abs(result.height-1)<.02);
  assert.ok(result.hullGap>1&&result.hullHit<0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
