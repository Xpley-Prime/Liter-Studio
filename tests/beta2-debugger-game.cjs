const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');

async function main(){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-debugger-'));
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 let app;
 try{
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--disable-gpu','--user-data-dir='+path.join(dir,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  }
  const page=app?await app.firstWindow():await browser.newPage({viewport:{width:1500,height:920}});
  if(!app)await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const project=JSON.parse(await fs.readFile('EXAMPLES/SORTING_LINE.terproj','utf8'));
  await page.evaluate(raw=>restoreProject(raw),project);
  await page.locator('[data-work10="Код"]').click();
  const line=await page.locator('#code').evaluate(el=>{
   const at=el.value.indexOf('    обработать(2)');if(at<0)throw Error('Нет строки обработчика');
   el.focus();el.setSelectionRange(at,at);return el.value.slice(0,at).split('\n').length;
  });
  await page.locator('[data-work10="Отладка"]').click();
  await page.locator('#dbgCondition39').fill('смена.принято>=1');
  await page.locator('#dbgConditionApply39').click();
  await page.locator('#dbgWatch39').fill('смена.принято+1');await page.locator('#dbgWatch39').press('Enter');
  assert.match(await page.locator('#dbgStatus09').textContent(),new RegExp(':'+line+' '));
  await page.locator('[data-work10="Код"]').click();
  await page.locator('#run').click();
  const light=page.getByRole('button',{name:'Посылка 2 кг'});
  await light.click();await page.waitForFunction(()=>engine.api.гуи('счёт').текст==='Принято 1');
  await light.click();await page.waitForFunction(()=>rt?.debugInfo()?.reason==='условие');
  await page.locator('[data-work10="Отладка"]').click();
  await page.waitForFunction(()=>$('dbgWatchRows39').textContent.includes('= 2'));
  assert.match(await page.locator('#dbgStatus09').textContent(),new RegExp(':'+line+' ·'));
  assert.match(await page.locator('#dbgFunctions39').textContent(),/принять/);
  await page.locator('#dbgInto40').click();
  await page.waitForFunction(()=>rt.debugInfo()?.stack.at(-1)?.name==='обработать');
  await page.keyboard.press('F11');
  await page.waitForFunction(()=>rt.debugInfo()?.file==='склад.ter'&&rt.debugInfo().stack.at(-1)?.name==='принять');
  assert.match(await page.locator('#dbgStack39').textContent(),/принять/);
  await page.locator('#dbgSource40').click();
  assert.match(await page.locator('#code').evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),/если масса<=4/);
  await page.locator('[data-work10="Отладка"]').click();
  await page.locator('#dbgStep09').click();
  await page.waitForFunction(()=>rt.debugInfo()?.line===6&&rt.debugInfo()?.file==='склад.ter');
  await page.keyboard.press('Shift+F11');
  await page.waitForFunction(()=>rt.debugInfo()?.stack.at(-1)?.name==='обработать');
  await page.locator('#dbgContinue09').click();
  await page.waitForFunction(()=>engine.api.гуи('счёт').текст==='Принято 2'&&!rt.paused);
  const rows=await page.evaluate(()=>profileSnapshot20().functionTiming);
  assert.equal(rows.find(r=>r.name==='принять').calls,2);
  await page.getByRole('button',{name:'Убрать наблюдение смена.принято+1'}).click();
  assert.equal(await page.locator('#dbgWatchRows39').locator('button').count(),0);
  console.log('Nested debugger PASS: entered a function and its imported method through Studio, selected the original module line, stepped over, stepped out and continued the actual game.');
  console.log('Conditional debugger PASS: second parcel pauses on its actual source line, a watch reads the next count, Continue delivers the parcel and the profiler records both module calls.');
 }finally{await app?.close();await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
}
main().catch(err=>{console.error(err);process.exitCode=1});
