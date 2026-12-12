'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium,_electron}=require('./studio-playwright.cjs');
const ready=p=>p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-dirty-'));
 let app;
 try{
  const context=await b.newContext(),p=await context.newPage();p.setDefaultTimeout(9000);
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await ready(p);
  const id='1f7ff785-aab4-4509-b678-edd395c1734d';
  await p.evaluate(async id=>{
   settings10.autosave=false;
   await library10.put({id,name:'Проверка',updated:1,project:{version:2,name:'а.ter',displayName:'Проверка',code:'пиши 8',scripts:[['б.ter','пиши 2']],assets:[],controls:[]}});
   await catalogOpen10(id);switchScript('б.ter');
  },id);
  assert.equal(await p.evaluate(()=>dirty10),false,'tab switch must not dirty a saved project');
  await p.locator('#code').fill('пиши 123');
  let prompts=0;
  p.on('dialog',d=>{prompts++;return d.dismiss()});
  await p.locator('#examples').selectOption({index:1},{force:true});
  await p.locator('#file').setInputFiles({name:'чужой.ter',mimeType:'text/plain',buffer:Buffer.from('пиши 0')});
  await p.waitForFunction(()=>document.querySelector('#file').files.length===0);
  await p.waitForTimeout(100);
  assert.equal(prompts,2);
  assert.deepEqual(await p.evaluate(()=>[managedId10,code.value,activeScript,projectExtra10.displayName,dirty10]),[id,'пиши 123','б.ter','Проверка',true]);
  await p.keyboard.press('Control+s');
  await p.waitForFunction(()=>!dirty10&&!projectBusy10);
  assert.equal(await p.evaluate(async id=>(await library10.get(id)).project.scripts[0][1],id),'пиши 123');
  await p.locator('#scriptFiles').setInputFiles({name:'в.ter',mimeType:'text/plain',buffer:Buffer.from('пиши 456')});
  await p.waitForFunction(()=>dirty10&&scripts.has('в.ter'));
  await p.evaluate(()=>saveManaged10());
  p.removeAllListeners('dialog');
  p.on('dialog',d=>d.accept());
  await p.locator('#file').setInputFiles({name:'свой.ter',mimeType:'text/plain',buffer:Buffer.from('пиши 999')});
  await p.waitForFunction(()=>code.value==='пиши 999');
  assert.deepEqual(await p.evaluate(()=>[managedId10,activeScript,filename,[...scripts.keys()],dirty10]),[null,'','свой.ter',[''],true]);
  await p.locator('#code').click();
  p.removeAllListeners('dialog');
  let prompt;
  p.on('dialog',d=>{prompt=d.type();return d.dismiss()});
  await p.close({runBeforeUnload:true});
  await new Promise(resolve=>setTimeout(resolve,300));
  assert.equal(prompt,'beforeunload');
  assert.equal(await p.locator('#code').inputValue(),'пиши 999');

  app=await _electron.launch({executablePath:require('electron'),args:[path.resolve('.'),'--user-data-dir='+dir],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  const desktop=await app.firstWindow();desktop.setDefaultTimeout(12000);await ready(desktop);
  await desktop.evaluate(()=>activateWork11('Код',false));
  await desktop.locator('#code').fill('пиши 777');
  // Native modal answers are automated. Actual BrowserWindow close and unload
  // are exercised, including cancellation and an explicit discard.
  await app.evaluate(({BrowserWindow,dialog})=>{
   const w=BrowserWindow.getAllWindows()[0];
   dialog.showMessageBoxSync=(_win,opts)=>{
    w.lastPrompt=[opts.defaultId,opts.cancelId,opts.buttons[1]];
    return w.discard?1:0;
   };
   w.close();
  });
  await desktop.waitForTimeout(350);
  assert.deepEqual(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].lastPrompt),[0,0,'Закрыть без сохранения']);
  assert.equal(await desktop.locator('#code').inputValue(),'пиши 777');
  const closed=desktop.waitForEvent('close');
  await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.discard=true;w.close()});
  await closed;app=null;
  console.log('Dirty close PASS: cancelled example/file kept project, Ctrl+S saved module, import marked dirty, standalone file protected, Electron cancelled then discarded.');
 }finally{await b.close();await app?.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
})().catch(err=>{console.error(err);process.exitCode=1});
