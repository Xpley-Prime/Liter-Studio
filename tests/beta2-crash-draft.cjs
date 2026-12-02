const {chromium}=require('playwright-core');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs/promises');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'liter-crash-'));let ctx;
 const url=pathToFileURL(path.resolve('index.html')).href;
 async function open(){
  ctx=await chromium.launchPersistentContext(profile,{channel:'msedge',args:['--disable-webgl'],viewport:{width:1500,height:900}});
  const p=ctx.pages()[0];p.on('dialog',d=>d.accept());await p.goto(url);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  return p;
 }
 try{
  let p=await open();
  async function until(read){
   const deadline=Date.now()+12000;
   while(Date.now()<deadline){if(await read())return;await new Promise(resolve=>setTimeout(resolve,50))}
   throw Error('Не дождались завершения транзакции черновика');
  }
  const original='ff8ee869-933f-4d6d-ba8b-9a4146213933';
  const obj='v 0 0 0\nv 2 0 0\nv 0 2 0\nf 1 2 3\n';
  await p.evaluate(async({original,obj})=>{
   const project={version:2,displayName:'Ангар',name:'main.ter',code:'пиши 1',scripts:[['пульт.ter','пиши 2']],controls:[],assets:[{name:'корпус.obj',kind:'model',data:obj}]};
   project.sceneLibrary=[{id:'2019483a-936c-49ec-9fb0-eb96cadd1c35',version:1,name:'Рубка',script:'пульт.ter',assets:[{name:'корпус.obj',kind:'model',data:obj+'# local\n'}]}];
   await library10.put({id:original,name:'Ангар',updated:1,project});
   settings10.autosave=false;await catalogOpen10(original);
  },{original,obj});
  await p.locator('#code').fill('пиши 101');
  await p.evaluate(()=>{switchScript('пульт.ter');activateWork11('Код',false)});
  await p.locator('#code').fill('пиши 202');
  await p.locator('#assetFiles').setInputFiles({name:'дверь.obj',mimeType:'text/plain',buffer:Buffer.from(obj)});
  // Observe a committed checkpoint through a separate IndexedDB transaction.
  await until(()=>p.evaluate(async()=>{
   if(workspaceBusy12||!activeDraft35)return false;
   const p=await readDraft35(activeDraft35.id).catch(()=>null);
   return p?.assets.length===2&&p.code==='пиши 101'&&p.scripts[0][1]==='пиши 202';
  }));
  const id=await p.evaluate(()=>activeDraft35.id);
  assert.equal((await p.evaluate(id=>readDraft35(id),id)).assets.length,2);
  const session=await ctx.newCDPSession(p),crashed=p.waitForEvent('crash');
  session.send('Page.crash').catch(()=>{});await crashed;await ctx.close();ctx=null;
  p=await open();await p.locator('#reopenDraft35').click();await p.locator('#draftList35 button').filter({hasText:'Открыть черновик'}).click();
  await p.waitForFunction(()=>document.activeElement===code&&!workspaceBusy12&&code.value==='пиши 202');
  const check=await p.evaluate(async original=>{
   const saved=pack(),old=await library10.get(original),copy=await library10.get(managedId10);
   return {saved,old:old.project,copy:copy.project,id:managedId10,triangles:LiterAssets.get('дверь.obj').model.triangles.length};
  },original);
  assert.notEqual(check.id,original);assert.equal(check.copy.active,'пульт.ter');
  assert.equal(check.copy.code,'пиши 101');assert.deepEqual(check.copy.scripts,[['пульт.ter','пиши 202']]);assert.equal(check.triangles,1);
  assert.deepEqual(check.saved.assets.map(a=>a.data),[obj,obj]);assert.equal(check.old.code,'пиши 1');assert.equal(check.old.assets.length,1);
  assert.equal(check.copy.sceneLibrary[0].assets[0].data,obj+'# local\n');
  await p.keyboard.press('Control+End');await p.keyboard.insertText('\nпиши 303');
  await p.waitForFunction(()=>!!activeDraft35);
  await p.evaluate(async()=>{await flushDraft35();await saveManaged10()});
  await until(()=>p.evaluate(async id=>(await listDrafts35()).every(d=>d.id===id),id));
  const portable=await p.evaluate(()=>gameHTML());assert.ok(!portable.includes('Ангар · '));
  console.log('Renderer crash and persistent-profile restart PASS: main and secondary scripts, active tab, original asset bytes, imported model, separate recovered project, ordinary key input, managed-save cleanup.');
 }finally{try{await ctx?.close()}finally{await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250})}}
})().catch(e=>{console.error(e);process.exitCode=1});
