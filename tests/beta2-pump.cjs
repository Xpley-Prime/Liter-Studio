const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-pump-'));let app;
 try{
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const p=app?await app.firstWindow():await browser.newPage(),raw=JSON.parse(await fs.readFile('EXAMPLES/PUMP_STATION.terproj','utf8'));
  if(!app)await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await p.evaluate(raw=>restoreProject(raw),raw);await p.evaluate(()=>run());
  async function play(page){
   const start=page.getByRole('button',{name:'Пуск',exact:true}),stop=page.getByRole('button',{name:'Отменить',exact:true}),fault=page.getByRole('button',{name:'Перекрыть слив',exact:true});
   for(const [action,result,state] of [[stop,'Остановлен оператором','отменена'],[fault,'датчик давления','ошибка'],[null,'Цикл завершён','выполнена']]){
    await start.click();await page.waitForFunction(()=>engine.api.объект('вентиль').поворот===90);
    if(action)await action.click();
    await page.waitForFunction(text=>engine.api.гуи('пульт').текст===text,result);
    assert.deepEqual(await page.evaluate(()=>[running,rt.globals.задание.состояние,engine.api.объект('вентиль').поворот,rt.pending]),[true,state,0,0]);
   }
  }
  await play(p);const file=path.join(dir,'pump.html');await fs.writeFile(file,await p.evaluate(()=>gameHTML()));
  const game=await browser.newPage();await game.goto(pathToFileURL(file).href);await game.locator('#gameStart').click();await play(game);await game.close();
  await p.getByRole('button',{name:'Пуск',exact:true}).click();await p.waitForFunction(()=>engine.api.объект('вентиль').поворот===90);
  assert.deepEqual(await p.evaluate(()=>{const t=rt.globals.задание,handle=engine.api.объект('вентиль');stop();return [t.состояние,handle.поворот,rt===null&&engine.count===0]}),['отменена',0,true]);
  console.log('Pump station PASS: a 3D valve closes on success, an operator cancellation, a pressure fault and Studio Stop. Standalone HTML reports the cause and starts a fresh cycle.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
