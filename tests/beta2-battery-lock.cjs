const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,_electron:electron}=require('./studio-playwright.cjs');

async function play(page){
 const click=label=>page.getByRole('button',{name:label}).click();
 const expectText=(widget,message)=>page.waitForFunction(([w,m])=>engine.api.гуи(w).текст===m,[widget,message],{timeout:10000});
 await expectText('показания','Контур 2 · резерв 2');
 await click('Открыть шлюз');await expectText('статус','Для замка нужно 3 единицы');
 await click('Передать заряд');await expectText('показания','Контур 3 · резерв 1');
 await click('Передать заряд');await expectText('статус','Оставлен аварийный запас');
 await click('Открыть шлюз');await expectText('статус','Шлюз открыт');
 await expectText('показания','Контур 0 · резерв 1');
 const observed=await page.evaluate(()=>({height:engine.api.объект('створка').у,open:rt.globals.открыто,
  privateField:Object.hasOwn(rt.globals.резерв,'запас'),installed:rt.globals.питание.Элемент.количество}));
 assert.deepEqual(observed,{height:4,open:true,privateField:false,installed:2});
}

async function main(){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-airlock-'));
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 let app;
 try{
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const page=app?await app.firstWindow():await browser.newPage();
  if(!app)await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const project=JSON.parse(await fs.readFile('EXAMPLES/BATTERY_LOCK.terproj','utf8'));
  await page.evaluate(raw=>restoreProject(raw),project);
  await page.evaluate(()=>$('check09').click());
  assert.equal(await page.locator('[data-diagnostic36]').count(),0,await page.locator('#log').innerText());
  await page.evaluate(()=>run());
  await play(page);
  const file=path.join(dir,'airlock.html');await fs.writeFile(file,await page.evaluate(()=>gameHTML()));
  const game=await browser.newPage();await game.goto(pathToFileURL(file).href);
  await game.locator('#gameStart').click();
  await play(game);
  console.log('Battery lock PASS: charge transfer, inherited emergency reserve, lock power threshold, independent instances and opening the 3D gate in Studio and HTML.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
}
main().catch(err=>{console.error(err);process.exitCode=1});
