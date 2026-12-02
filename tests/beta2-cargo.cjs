const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-cargo-'));
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  const studio=await browser.newPage(),project=JSON.parse(await fs.readFile('EXAMPLES/TRANSIT_CARGO.terproj','utf8'));
  await studio.goto(pathToFileURL(path.resolve('index.html')).href);
  await studio.evaluate(async p=>{await restoreProject(p);run()},project);
  async function deliver(page){
   assert.equal(await page.evaluate(()=>running),true,await page.locator('#log').innerText());
   const before=await page.evaluateHandle(()=>{
    const a=engine.api,box=a.объект('контейнер'),platform=a.объект('платформа');
    const axle=a.куб('ось',box.х+2,box.у,box.з);
    a.твёрдое_тело(axle,'динамическое',2);a.сохранять_объект(axle);
    a.твёрдое_тело(platform,'статическое',1);
    const retained=a.дистанция_тел(box,axle,2),discarded=a.дистанция_тел(box,platform,3);
    a.звук(330,8,.04);
    if(rt.pending<1)throw Error('Expected a suspended scene event');
    if(engine.metrics().звуки!==1)throw Error('Expected a playing sound');
    return {box,camera:a.глаз(),runtime:rt,retained,discarded};
   });
   await page.locator('[data-widget="отправить"]').click();
   await page.locator('[data-widget="принять"]').waitFor({timeout:7000});
   const result=await before.evaluate(old=>{const a=engine.api,o=old.box;return {identity:o===a.объект('контейнер'),label:a.предок('табличка')===o,
    cargo:a.компонент(o,'накладная').количество,speed:a.линейная_скорость(o)[0],platform:a.есть('платформа'),start:o.х,
    player:old.camera===a.глаз()&&a.состояние_игрока().высота===1.6,
    oldTasks:old.runtime.pending,sounds:engine.metrics().звуки,
    keptJoint:a.разъедини_тела(old.retained),oldJoint:a.разъедини_тела(old.discarded)}});
   assert.deepEqual([result.identity,result.label,result.cargo,result.speed,result.platform],[true,true,3,.8,false]);
   assert.deepEqual([result.player,result.oldTasks,result.sounds,result.keptJoint,result.oldJoint],[true,0,0,true,false]);
   await page.waitForFunction(start=>engine.api.объект('контейнер').х>start+.02,result.start);
   await page.locator('[data-widget="принять"]').click();
   await page.waitForFunction(()=>engine.api.текущая_сцена()==='главная');
   assert.deepEqual(await page.evaluate(()=>[engine.api.есть('контейнер'),engine.api.есть('табличка')]),[false,false]);
   assert.equal(await before.evaluate(old=>old.camera===engine.api.глаз()),true);
   await before.dispose();
  }
  await deliver(studio);
  await studio.evaluate(()=>{run();const a=engine.api,c=a.объект('контейнер');c.устаревшее=a.объект('платформа');a.перейти_в_сцену('Приёмка')});
  await studio.waitForFunction(()=>!pendingScene28);
  assert.equal(await studio.evaluate(()=>engine.api.текущая_сцена()),'главная');
  assert.match(await studio.locator('#log').innerText(),/ссылается на объект/);
  const file=path.join(dir,'cargo.html');await fs.writeFile(file,await studio.evaluate(()=>gameHTML()));
  const game=await browser.newPage();await game.goto(pathToFileURL(file).href);await game.locator('#gameStart').click();await deliver(game);
  console.log('Cargo PASS: identity, quantity, child attachment, kinematic velocity, departing platform released, invalid reference refused, unloading, standalone HTML.');
 }finally{await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
