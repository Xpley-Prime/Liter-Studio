const path=require('node:path'),os=require('node:os'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const Codec=require('../engine/project-codec.cjs');
const {spawn,execFile}=require('node:child_process'),{promisify}=require('node:util'),{_electron:electron}=require('./studio-playwright.cjs');
(async()=>{
 const root=path.resolve(__dirname,'..'),temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-open-'));
 const installed=process.env.LITER_TEST_INSTALLED_EXE,source=process.argv.includes('--source'),shell=process.env.LITER_TEST_SHELL_OPEN==='1';
 if(shell&&!installed)throw Error('Shell test requires isolated Windows CI installation');
 const executable=source?require('electron'):installed||path.join(root,'dist/win-unpacked/Liter Studio.exe');
 const args=[...(source?[root]:[]),...(shell?[]:['--user-data-dir='+path.join(temp,'profile')])];
 const textFile=path.join(temp,'русский скрипт.ter'),projectFile=path.join(temp,'новая игра.terproj'),packageFile=path.join(temp,'пример маяка.teraddon');
 const project={version:2,name:'база.ter',code:'пиши 51',scripts:[],controls:[],assets:[]};
 await fs.writeFile(textFile,'пиши 41');await fs.writeFile(projectFile,Codec.encode(project).text);await fs.copyFile(path.join(root,'EXAMPLES','Маяк.teraddon'),packageFile);
 let app;
 async function open(file){
  if(shell){
   await promisify(execFile)('powershell.exe',['-NoProfile','-NonInteractive','-Command','Start-Process -FilePath $env:LITER_OPEN_TEST_FILE -WindowStyle Hidden'],{env:{...process.env,LITER_OPEN_TEST_FILE:file},windowsHide:true});
  }else{
   await new Promise((resolve,reject)=>{const p=spawn(executable,[...args,file],{stdio:'ignore',windowsHide:true});p.on('error',reject);p.on('exit',code=>code===0?resolve():reject(Error('Second instance exited '+code)))});
  }
 }
 try{
  app=await electron.launch({executablePath:executable,args:[...args,'--disable-gpu',textFile],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined},timeout:60000});
  const p=await app.firstWindow();let deny=false,prompts=0;
  p.on('dialog',async dialog=>{if(dialog.type()==='confirm'){prompts++;if(deny){deny=false;await dialog.dismiss();return}}await dialog.accept()});
  await p.waitForFunction(()=>typeof code!=='undefined'&&code.value==='пиши 41'&&document.activeElement===code);
  await p.locator('#code').fill('пиши 42');deny=true;
  await open(projectFile);
  const deadline=Date.now()+7000;while(deny&&Date.now()<deadline)await new Promise(r=>setTimeout(r,40));
  assert.equal(deny,false);assert.equal(await p.locator('#code').inputValue(),'пиши 42');
  await open(projectFile);
  try{await p.waitForFunction(()=>code.value==='пиши 51'&&document.activeElement===code)}
  catch(error){
   const state=await p.evaluate(()=>({code:code.value,focus:document.activeElement?.id,busy:workspaceBusy12,
    error:document.getElementById("workspaceError12")?.innerText,modals:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),log:document.getElementById('log').innerText}));
   throw Error('Повторное открытие после отмены: '+JSON.stringify({prompts,...state}),{cause:error});
  }
  assert.equal(await p.evaluate(()=>running),false);
  await open(packageFile);await p.locator('#addonOpen26').waitFor();
  assert.ok((await p.locator('#addonOpen26').innerText()).includes('liter.example.beacon'));
  await p.locator('#addonOpen26').getByText('Закрыть',{exact:true}).click();assert.equal(await p.evaluate(()=>LiterAssets.size),0);
  await open(packageFile);await p.getByRole('button',{name:'Добавить ресурсы в проект',exact:true}).click();
  await p.waitForFunction(()=>LiterAssets.has('liter.example.beacon/маяк.obj')&&!workspaceBusy12);
  const stats=await p.evaluate(()=>{const p=pack(),o=engine.api.модель('маяк','liter.example.beacon/маяк.obj',0,0,2,1);
   return {kind:o.тип,hash:p.addonLock['liter.example.beacon'].sha256,count:LiterAssets.get(o.ресурс).model.triangles.length}});
  assert.equal(stats.kind,'модель');assert.equal(stats.count,6);assert.match(stats.hash,/^[a-f0-9]{64}$/);
  await p.locator('#code').fill('модель("башня", "liter.example.beacon/маяк.obj", 0, 0, 2, 1)');
  const exported=path.join(temp,'игра.html');
  await fs.writeFile(exported,await p.evaluate(()=>gameHTML()));
  const browser=await require('./studio-playwright.cjs').chromium.launch({channel:'msedge',args:['--disable-webgl']});
  try{
   const q=await browser.newPage();
   await q.goto(require('node:url').pathToFileURL(exported).href);await q.locator('#gameStart').click();
   await q.waitForFunction(()=>running&&engine.api.есть('башня'));
  }finally{await browser.close()}
  await p.keyboard.press('Control+s');
  let saved;for(let i=0;i<90;i++){const file=JSON.parse(await fs.readFile(projectFile,'utf8'));assert.equal(file.version,3);saved=Codec.decode(file);if(saved.addonLock?.['liter.example.beacon'])break;await new Promise(r=>setTimeout(r,70))}
  assert.equal(saved.addonLock['liter.example.beacon'].sha256,stats.hash);assert.ok(saved.code.includes('liter.example.beacon/маяк.obj'));assert.ok(prompts>=2);assert.equal(app.windows().length,1);
  console.log((shell?'Windows ShellExecute':'Second-instance argv')+' PASS: initial TER, Cyrillic path with spaces, dirty cancellation, TERPROJ, separate addon consent, real model import, correct save target, one Studio window.');
 }finally{try{await app?.close()}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}}
})().catch(error=>{console.error(error);process.exitCode=1});
