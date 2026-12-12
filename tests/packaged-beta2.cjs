const {_electron:electron}=require('./studio-playwright.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-packaged-'));
 let app;
 try{
  const profile=path.join(temp,'profile'),library=path.join(temp,'projects');
  await fs.mkdir(profile);await fs.mkdir(library);
  await fs.writeFile(path.join(profile,'project-library.json'),JSON.stringify({root:library}));
  const source=process.argv.includes('--source');
  const executablePath=source?require('electron'):process.env.LITER_TEST_INSTALLED_EXE||path.resolve(__dirname,'../dist/win-unpacked/Liter Studio.exe');
  if(!source)require('./studio-package-files.cjs')(executablePath);
  app=await electron.launch({executablePath,args:[...(source?[path.resolve(__dirname,'..')]:[]),'--disable-gpu','--user-data-dir='+profile],
   env:{...process.env,ELECTRON_RUN_AS_NODE:undefined},timeout:60000});
  const p=await app.firstWindow(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{await p.waitForFunction(()=>typeof engine!=='undefined'&&!!engine&&typeof dockReady11!=='undefined'&&dockReady11&&document.readyState==='complete',null,{polling:100})}
  catch(error){
   const details=await p.evaluate(()=>({url:location.href,ready:document.readyState,visibility:document.visibilityState,
    state:document.getElementById('state')?.textContent,log:document.getElementById('log')?.innerText}));
   throw Error('Инициализация установленной Studio: '+JSON.stringify({errors,...details}),{cause:error});
  }
  const isolation=await p.evaluate(()=>({node:typeof require,process:typeof process,bridge:typeof window.literDesktop?.saveProject}));
  assert.deepEqual(isolation,{node:'undefined',process:'undefined',bridge:'function'});
  assert.equal(path.normalize(await p.evaluate(()=>literDesktop.libraryPath())).toLowerCase(),path.normalize(await fs.realpath(library)).toLowerCase());
  await p.evaluate(()=>{load(examples['Персонаж GUI Beta2'],'preview.ter');run()});
  await p.waitForFunction(()=>running&&document.querySelector('[data-widget="персонаж"] canvas'));
  await p.locator('[data-widget="экипировка"] input').uncheck();await p.waitForFunction(()=>rt.globals.броня.видимый===false);
  const id='47e3b705-65f0-4805-9b55-aa28f1c37724';
  await p.evaluate(async id=>{
   stop();
   const r={id,name:'Проверка копии',updated:1,project:{version:2,name:'main.ter',code:'пиши 1',assets:[],scripts:[],controls:[]}};
   await literDesktop.libraryPut(r);r.project.code='пиши 2';r.updated=2;await literDesktop.libraryPut(r);
  },id);
  await fs.writeFile(path.join(library,id+'.terproj'),'{');
  p.on('dialog',d=>d.accept());
  await p.evaluate(()=>activateWork11('Проекты'));
  await p.getByRole('button',{name:'Восстановить копию',exact:true}).click();
  await p.waitForFunction(()=>document.activeElement===code&&code.value==='пиши 1'&&managedId10);
  await p.keyboard.press('Control+End');await p.keyboard.insertText('\nпиши 3');
  assert.match(await p.locator('#code').inputValue(),/пиши 3$/);
  assert.equal(await fs.readFile(path.join(library,id+'.terproj'),'utf8'),'{');
  const backupDisk=JSON.parse(await fs.readFile(path.join(library,id+'.terproj.bak'),'utf8'));assert.equal(backupDisk.version,3);assert.equal(require('../engine/project-codec.cjs').decode(backupDisk).code,'пиши 1');
  const recoveredId=await p.evaluate(()=>managedId10);assert.notEqual(recoveredId,id);
  await p.evaluate(()=>{settings10.autosave=false;clearTimeout(savePending10)});
  await app.evaluate(({dialog})=>{dialog.showSaveDialog=async()=>{throw Error('Unexpected Save As for a catalog project')}});
  await p.keyboard.press('Control+s');
  const end=Date.now()+5000;
  while(require('../engine/project-codec.cjs').decode(JSON.parse(await fs.readFile(path.join(library,recoveredId+'.terproj'),'utf8'))).code!=='пиши 1\nпиши 3'){
   if(Date.now()>end)throw Error('Ctrl+S did not save the recovered project');await new Promise(resolve=>setTimeout(resolve,30));
  }
  assert.equal(await fs.readFile(path.join(library,id+'.terproj'),'utf8'),'{');
  assert.deepEqual(errors,[]);
  console.log((source?'Source Electron':'Packaged Windows EXE')+': isolated renderer, interactive 3D GUI, corrupt catalog entry recovered via preload into separate editable project.');
 }finally{try{await app?.close()}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:200})}}
})().catch(error=>{console.error(error);process.exitCode=1});
