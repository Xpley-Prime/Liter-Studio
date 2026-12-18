'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const {installReports}=require('../desktop/process-reports.cjs');
const {_electron}=require('./studio-playwright.cjs');
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-t03-'));
 let app;
 try{
  const fake=Object.assign(new EventEmitter(),{getVersion:()=> '1.0.0-beta.2.dev.107',getPath:()=>tmp});
  const contents=new EventEmitter(),history=installReports(fake,contents);
  for(let i=0;i<8;i++)fake.emit('child-process-gone',{},{
   type:'GPU',exitCode:i,reason:'oom',name:'secret1',serviceName:'secret2',url:'file:///secret3'});
  contents.emit('render-process-gone',{}, {reason:'clean-exit',exitCode:0});
  assert.deepEqual(history.get().rows.map(r=>r.exitCode),[3,4,5,6,7]);
  const file=path.join(tmp,'studio-process-exits.json');
  assert.doesNotMatch(await fs.readFile(file,'utf8'),/secret/);
  contents.emit('destroyed');
  assert.equal(fake.listenerCount('child-process-gone'),0);
  assert.ok(history.clear());
  await fs.writeFile(file,'not json');
  const retry=installReports(fake,new EventEmitter());
  assert.equal(retry.get().failed,true);
  assert.equal(retry.clear(),true);
  const profile=path.join(tmp,'test-profile');
  const launch=async()=>await _electron.launch({executablePath:require('electron'),
   args:[path.resolve('.'),'--user-data-dir='+profile,'--disable-gpu'],
   env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  app=await launch();
  const first=await app.firstWindow();
  await first.waitForFunction(()=>window.literDesktop?.processReports!==undefined);
  assert.deepEqual(await first.evaluate(()=>literDesktop.processReports()),{rows:[],failed:false});
  // Only an empty, hidden test window in a fresh, verified profile is affected.
  // Never crash the editor or another window sharing its renderer.
  const result=await app.evaluate(async({app,BrowserWindow},args)=>{
   if(app.getPath('userData')!==args.profile)throw Error('Unexpected profile');
   const target=new BrowserWindow({show:false,webPreferences:{partition:'isolated-t03',sandbox:true,contextIsolation:true,nodeIntegration:false}});
   try{
    await target.loadURL('about:blank');
    const wc=target.webContents,pid=wc.getOSProcessId();
    if(pid<=0||BrowserWindow.getAllWindows().some(w=>w!==target&&w.webContents.getOSProcessId()===pid))throw Error('Renderer is not isolated');
    const journal=process.mainModule.require(args.module).installReports(app,wc);
    const result=await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('Renderer did not exit')),15000);
     wc.once('render-process-gone',()=>{clearTimeout(timer);resolve(journal.get())});
     wc.forcefullyCrashRenderer();
    });
    return result;
   }finally{target.destroy()}
  },{profile,module:path.resolve('desktop/process-reports.cjs')});
  assert.equal(result.failed,false);
  const last=result.rows.at(-1);
  assert.equal(last.type,'renderer');assert.notEqual(last.reason,'unknown');
  await app.close();app=null;
  app=await launch();
  const p=await app.firstWindow();
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(()=>$('budgetSettings101').click());await p.click('#faultOpen101');
  await p.waitForFunction(()=>$('processText107').innerText.includes('renderer'));
  const saved=JSON.parse(await p.innerText('#processText107'));
  assert.ok(saved.some(r=>r.at===last.at&&r.reason===last.reason&&r.exitCode===last.exitCode));
  await p.click('#processClear107');
  await p.waitForFunction(()=>$('processText107').innerText==='Записей нет.');
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(profile,'studio-process-exits.json'),'utf8')),[]);
  console.log('T03 isolated renderer exit, Studio relaunch and clear PASS',last.reason,last.exitCode);
 }finally{await app?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:300})}
})().catch(err=>{console.error(err);process.exitCode=1});
