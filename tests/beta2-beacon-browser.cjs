const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-beacon-'));
 try{
  const studio=await browser.newPage(),errors=[];
  studio.on('pageerror',error=>errors.push(error.message));
  await studio.goto(pathToFileURL(path.resolve('index.html')).href);
  const source=(await fs.readFile('EXAMPLES/BEACON_STATION.ter','utf8')).replace(/^\uFEFF/,'');
  await studio.evaluate(source=>{load(source,'Маяк.ter');run()},source);
  assert.equal(await studio.evaluate(()=>running),true,await studio.locator('#log').innerText());
  async function startCharging(page){
   await page.evaluate(()=>scene.focus());
   await page.keyboard.press('e');
   await page.waitForFunction(()=>rt.globals.режим==='ожидание');
  }
  await startCharging(studio);
  const initial=await studio.evaluate(()=>engine.api.глаз().з);
  await studio.keyboard.down('w');
  await studio.waitForFunction(start=>engine.api.глаз().з>start+.2&&rt.globals.режим==='ожидание',initial);
  await studio.keyboard.up('w');
  await studio.evaluate(()=>{window.beaconRuntime=rt;stop()});
  assert.deepEqual(await studio.evaluate(()=>[beaconRuntime.pending,beaconRuntime.globals.очки]),[0,0]);
  const output=path.join(dir,'beacon.html');
  await fs.writeFile(output,await studio.evaluate(()=>gameHTML()));
  const game=await browser.newPage();
  game.on('pageerror',error=>errors.push(error.message));
  await game.goto(pathToFileURL(output).href);
  await game.locator('#gameStart').click();
  await game.waitForFunction(()=>running);
  await startCharging(game);
  await game.waitForFunction(()=>rt.globals.режим==='заряжен');
  assert.deepEqual(await game.evaluate(()=>[rt.globals.очки,rt.globals.порядок]),[5,'АБ']);
  assert.deepEqual(await studio.evaluate(()=>[beaconRuntime.pending,beaconRuntime.globals.очки]),[0,0]);
  assert.deepEqual(errors,[]);
  console.log('Beacon station PASS: movement during wait, Stop cancels the active charge, exported game resolves a timed-out wait and delivers the reward in priority order.');
 }finally{
  await browser.close();
  await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100});
 }
})().catch(error=>{console.error(error);process.exitCode=1});
