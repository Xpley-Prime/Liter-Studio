const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const {execFileSync}=require('node:child_process');

(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  const page=await browser.newPage();
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.evaluate(()=>{
   load('импорт "маяк.ter" как станция\nкуб("маяк",0,0,4)\nпри "e"\n станция.проверить()\nконец','игра.ter');
   scripts.set('маяк.ter','экспорт функция проверить()\n число заряд=0\n верни 1/заряд\nконец');
   run();
  });
  await page.waitForFunction(()=>running&&profiler20.total>=25);
  const baseline=await page.evaluate(()=>profileSnapshot20());
  const slow=await page.evaluate(async baseline=>{
   const duration=Math.max(50,baseline.frame.averageMs*2);
   profiler20.reset();
   await new Promise(resolve=>{
    let frames=0;
    function work(){
     const end=performance.now()+duration;
     while(performance.now()<end){}
     if(++frames<25)requestAnimationFrame(work);
     else requestAnimationFrame(()=>requestAnimationFrame(resolve));
    }
    requestAnimationFrame(work);
   });
   return profileSnapshot20();
  },baseline);
  assert.ok(slow.frame.fps<baseline.frame.fps*.78);
  assert.ok(slow.frame.averageMs>baseline.frame.averageMs);
  assert.ok(slow.frame.updateMs+slow.frame.scriptMs+slow.frame.renderMs<=slow.frame.averageMs+1);
  assert.ok(slow.frame.physicsMs<=slow.frame.updateMs+1);
  assert.equal(slow.scene.объекты,1);
  await page.evaluate(()=>scene.focus());await page.keyboard.press('e');
  const diagnostic=page.locator('#log .error').filter({hasText:'маяк.ter:3'});
  await diagnostic.waitFor();assert.match(await diagnostic.innerText(),/Деление/);
  assert.equal(await page.evaluate(()=>running),true);
  const report={sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
   renderer:'CPU',baseline,slow,diagnostic:(await diagnostic.innerText()).trim()};
  if(process.argv[2])await fs.writeFile(process.argv[2],JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({fps:baseline.frame.fps,throttled:slow.frame.fps,diagnostic:report.diagnostic}));
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
