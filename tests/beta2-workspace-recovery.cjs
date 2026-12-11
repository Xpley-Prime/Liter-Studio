const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
(async()=>{
 let browser;
 try{
  try{browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})}
  catch{browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']})}
  const p=await browser.newPage({viewport:{width:1500,height:900}});
  p.on('dialog',d=>d.accept());
  await p.route('http://liter.test/**',route=>route.fulfill({contentType:'text/html',body:route.request().url().endsWith('/seed')?'<!doctype html>':fs.readFileSync(path.resolve('index.html'))}));
  await p.goto('http://liter.test/seed');
  const id='d0f96958-eabd-4d11-a773-ce3a624ccfda';
  await p.evaluate(id=>new Promise((resolve,reject)=>{
   const r=indexedDB.open('literStudio10',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects',{keyPath:'id'});
   r.onsuccess=()=>{const db=r.result,t=db.transaction('projects','readwrite');
    t.objectStore('projects').put({id,name:'Маяк',updated:1,project:{version:2,name:'main.ter',code:'пиши 101',scripts:[],assets:[],controls:[]}});
    t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error)};
  }),id);
  await p.goto('http://liter.test/studio');await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(async id=>{
   const r=await library10.get(id);r.project.code='пиши 202';r.updated=2;await library10.put(r);
   await drawCatalog10();activateWork11('Проекты');
  },id);
  const restore=p.getByRole('button',{name:'Восстановить копию',exact:true});await restore.click();
  await p.waitForFunction(()=>document.activeElement===code&&code.value==='пиши 101'&&!workspaceBusy12);
  await p.keyboard.press('Control+End');await p.keyboard.insertText('\nпиши 303');
  const contents=await p.evaluate(async id=>({original:(await library10.get(id)).project.code,backup:(await library10.backup(id)).project.code,active:managedId10,edited:code.value}),id);
  assert.equal(contents.original,'пиши 202');assert.equal(contents.backup,'пиши 101');assert.notEqual(contents.active,id);assert.match(contents.edited,/303$/);
  const data='v 0 0 0\nv 1 0 0\nv 0 1 0\n'+'f 1 2 3\n'.repeat(20000);
  await p.evaluate(()=>{
   window.stages34=[];const observer=new MutationObserver(()=>{const d=$('workspaceProgress12');if(d?.open)stages34.push(d.textContent)});
   observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['value','open']});
  });
  await p.locator('#assetFiles').setInputFiles([{name:'предел.obj',mimeType:'text/plain',buffer:Buffer.from(data)},{name:'неверный.obj',mimeType:'text/plain',buffer:Buffer.from('v 0 0 0')}]);
  await p.locator('#workspaceError12').waitFor({state:'visible'});
  assert.equal(await p.evaluate(()=>LiterAssets.has('предел.obj')),false);
  await p.locator('#workspaceError12 [data-cancel]').click();
  await p.waitForFunction(()=>!workspaceBusy12);assert.equal(await p.evaluate(()=>LiterAssets.size),0);
  await p.locator('#assetFiles').setInputFiles({name:'предел.obj',mimeType:'text/plain',buffer:Buffer.from(data)});
  await p.waitForFunction(()=>!workspaceBusy12&&LiterAssets.has('предел.obj'));
  const check=await p.evaluate(async()=>{
   const saved=pack(),first=LiterAssets.get('предел.obj').model;
   let ticks=0;const timer=setInterval(()=>ticks++,0);
   try{await restoreProject(JSON.parse(JSON.stringify(saved)))}finally{clearInterval(timer)}
   return {ticks,count:LiterAssets.get('предел.obj').model.triangles.length,first:first.triangles[0],last:first.triangles.at(-1),stages:stages34,focus:document.activeElement===code};
  });
  assert.equal(check.count,20000);assert.equal(check.first.polygon,0);assert.equal(check.last.polygon,19999);const {polygon:firstPolygon,...first}=check.first,{polygon:lastPolygon,...last}=check.last;assert.deepEqual(first,last);assert.ok(check.ticks>0);assert.ok(check.focus);
  assert.ok(check.stages.some(s=>s.includes('неверный.obj')&&s.includes('50%')));
  assert.ok(check.stages.some(s=>s.includes('Добавление ресурсов')&&s.includes('100%')));
  console.log('Workspace PASS: real IndexedDB v1 upgrade, independent recovery copy, keyboard input, atomic multi-file import, actual per-file progress and responsive reopening of 20,000-triangle OBJ.');
 }finally{await browser?.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
