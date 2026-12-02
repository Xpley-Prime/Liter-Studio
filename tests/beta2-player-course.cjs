const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 let browser;
 try{browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})}
 catch{browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']})}
 try{
  const page=await browser.newPage();
  await page.goto(pathToFileURL(path.resolve('index.html')).href);await page.waitForFunction(()=>typeof engine!=='undefined'&&engine);
  const source=fs.readFileSync('EXAMPLES/PLAYER_COURSE.ter','utf8').replace(/^\uFEFF/,'');
  const result=await page.evaluate(source=>{
    const a=engine.api;engine.reset();
    const rt=Liter.runtime(a);rt.start(Liter.compile(source));
    const key=(name,on)=>on?engine.keys.add(name):engine.keys.delete(name);
    const step=n=>{for(let i=0;i<n;i++)engine.update(1/120)};
    const pos=()=>{const c=a.глаз();return {x:c.х,y:c.у,z:c.з,...a.состояние_игрока()}};
    step(5);key('w',true);step(100);const blocked=pos();
    key('c',true);step(75);const under=pos();
    key('c',false);step(1);const attempted=pos();
    step(140);const after=pos();
    a.позиция(a.глаз(),0,1.6,5);key('w',true);step(30);const stair=pos();
    key('w',false);a.позиция(a.глаз(),0,1.6,9);key(' ',true);step(35);const swim=pos();
    key(' ',false);key('c',true);step(14);const dive=pos();
    key('c',false);a.позиция(a.глаз(),0,1.6,12);key(' ',true);step(60);const climb=pos();key(' ',false);
    a.область_движения('подъём','нет');step(5);const outside=pos();
    rt.dispose();engine.reset();
    const terrain=a.местность('склон',0,0,0,4,4,1,1,'зелёный');
    for(let x=0;x<2;x++){a.вершина(terrain,x,0,0);a.вершина(terrain,x,1,4)}
    a.игрок(0,2.6,-1,4);a.проходимость(.9,.5,30);step(3);key('w',true);step(45);const steep=pos();
    a.проходимость(.9,.5,55);step(45);const allowed=pos();
    return {blocked,under,attempted,after,stair,swim,dive,climb,outside,steep,allowed};
  },source);
  console.log(JSON.stringify(result));
  assert.ok(result.blocked.z<1.8);
  assert.ok(result.under.z>2.5&&result.under.присел);
  assert.equal(result.attempted.высота,.9);assert.ok(result.attempted.присел);
  assert.ok(result.after.z>4.3&&!result.after.присел);assert.ok(Math.abs(result.after.стопы)<.001||result.after.стопы===.25);
  assert.ok(Math.abs(result.stair.стопы-.25)<.001);
  assert.equal(result.swim.среда,'вода');assert.ok(result.swim.вертикальная_скорость>1);
  assert.ok(result.dive.вертикальная_скорость<0);assert.equal(result.climb.среда,'лестница');assert.ok(result.climb.y>2.7);
  assert.equal(result.outside.среда,'воздух');assert.ok(result.outside.вертикальная_скорость<2.4);
  assert.ok(Math.abs(result.steep.z+1)<.001);assert.ok(result.allowed.z>.3&&result.allowed.y>3.8);

  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'liter-course-'));
  try{
    const html=await page.evaluate(src=>{load(src,'course.ter');return gameHTML()},source);
    const output=path.join(dir,'course.html');fs.writeFileSync(output,html);
    await page.goto(pathToFileURL(output).href);await page.locator('#gameStart').click();
    await page.waitForFunction(()=>running);await page.locator('#scene').click();
    await page.keyboard.down('w');
    await page.waitForFunction(()=>engine.api.глаз().з>1.6);
    await page.keyboard.down('c');await page.waitForFunction(()=>engine.api.глаз().з>2.4);
    await page.keyboard.up('w');await page.keyboard.up('c');
    assert.equal(await page.evaluate(()=>engine.api.состояние_игрока().присел),true);
    await page.keyboard.down('w');await page.waitForFunction(()=>engine.api.глаз().з>4.5&&!engine.api.состояние_игрока().присел);
    await page.keyboard.up('w');console.log('Standalone HTML: real W/C input, blocked standing, automatic return to full height PASS');
  }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
