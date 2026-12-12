const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-sorting-'));let app;
 try{
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const p=app?await app.firstWindow():await browser.newPage(),raw=JSON.parse(await fs.readFile('EXAMPLES/SORTING_LINE.terproj','utf8'));
  if(!app)await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const damaged=structuredClone(raw);damaged.scripts[0][1]=damaged.scripts[0][1].replace('верни сам.принято','верни "ошибка"');
  damaged.code+='\nподключи "датчик.ter"';damaged.scripts.push(['датчик.ter','число вес=2\nвес="сбой"\nпиши "Датчик включён"']);
  await p.evaluate(proj=>restoreProject(proj),damaged);
  const check=()=>p.evaluate(()=>$('check09').click());
  await check();const rows=p.locator('[data-diagnostic36]');assert.equal(await rows.count(),2);
  assert.equal(await p.evaluate(()=>running),false);assert.doesNotMatch(await p.locator('#log').innerText(),/Датчик включён/);
  await rows.filter({hasText:'датчик.ter:2'}).click();
  assert.equal(await p.evaluate(()=>code.value.slice(code.selectionStart,code.selectionEnd)),'вес="сбой"');
  await p.locator('#code').press('Delete');await p.keyboard.insertText('вес=4');await check();assert.equal(await rows.count(),1);
  await rows.filter({hasText:'склад.ter:'}).click();
  assert.match(await p.evaluate(()=>code.value.slice(code.selectionStart,code.selectionEnd)),/верни "ошибка"/);
  await p.locator('#code').press('Delete');await p.keyboard.insertText('        верни сам.принято');await check();
  assert.equal(await rows.count(),0);assert.match(await p.locator('#log').innerText(),/конфликтов не найдено/);
  await p.evaluate(()=>{switchScript('');run()});
  async function play(page){
   const light=page.getByRole('button',{name:'Посылка 2 кг'}),heavy=page.getByRole('button',{name:'Посылка 8 кг'});
   await light.click();await page.waitForFunction(()=>engine.api.гуи('счёт').текст==='Принято 1');
   await heavy.click();await light.click();await page.waitForFunction(()=>engine.api.гуи('счёт').текст==='Принято 2');
   assert.equal(await page.evaluate(()=>rt.globals.смена.принято),2);
  }
  await play(p);assert.match(await p.locator('#log').innerText(),/Датчик включён/);
  const file=path.join(dir,'sorting.html');await fs.writeFile(file,await p.evaluate(()=>gameHTML()));
  const game=await browser.newPage();await game.goto(pathToFileURL(file).href);await game.locator('#gameStart').click();await play(game);await game.close();
  console.log('Sorting line PASS: two static diagnostics before execution, exact source selections in included and imported files, editing, correct result in Studio and exported game.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
