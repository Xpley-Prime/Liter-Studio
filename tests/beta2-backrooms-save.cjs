'use strict';
// Supply a local Backrooms 1.3 project. No source or asset data in reports.
const fs=require('node:fs/promises'),assert=require('node:assert/strict'),path=require('node:path');
const {isDeepStrictEqual:same}=require('node:util'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
(async()=>{
 const file=path.resolve(process.argv[2]),original=JSON.parse(await fs.readFile(file,'utf8'));
 const originalCode=original.scripts[0].parts[0].text;
 assert.equal(original.resources.animations.length,13);assert.equal(original.assets.length,85);assert.equal(originalCode.split('\n').length,5037);
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 const errors=[];
 async function open(source,expected){
  const p=await b.newPage({viewport:{width:1440,height:910}});
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.locator('#projectFile').setInputFiles(source);
  await p.waitForFunction(()=>!workspaceBusy12&&code.value.includes('СЕТЬ_КАДР_НОМЕР'));
  assert.ok(await p.evaluate(expected=>document.activeElement===code&&code.value===expected&&LiterAssets.size===85,expected),'focus, script or assets after open');
  return p;
 }
 try{
  const p=await open(file,originalCode);
  // Dismissing an example used to detach the file before confirmation.
  p.removeAllListeners('dialog');
  p.once('dialog',d=>d.dismiss());
  await p.locator('[data-menu11="Проект"]').click();
  await p.locator('#examples').selectOption({index:1});
  await p.keyboard.press('Escape');
  await p.locator('#code').focus();
  assert.ok(await p.evaluate(s=>code.value===s&&!dirty10,originalCode));
  const marker='\n// Проверка повторного открытия 79';
  await p.keyboard.press('Control+End');await p.keyboard.insertText(marker);
  const expected=originalCode+marker;
  assert.ok(await p.evaluate(s=>code.value===s&&dirty10,expected));
  const pending=p.waitForEvent('download');await p.keyboard.press('Control+s');
  const bytes=await fs.readFile(await (await pending).path());
  const saved=JSON.parse(bytes);
  // V3 resolves animation records by UID. Preserve clip references and order
  // within tracks. JSON.stringify normalizes negative zero in rotation keys.
  const target=JSON.parse(JSON.stringify(original));
  for(const game of [target,saved])game.resources.animations.sort((a,b)=>a.uid.localeCompare(b.uid));target.scripts[0].parts[0].text=expected;
  for(const key of Object.keys(target))if(!same(saved[key],target[key])){
   const names=Object.keys(target[key]).filter(k=>!same(target[key][k],saved[key]?.[k]));
   console.log('Changed section',key,names.length,names.slice(0,4))
  }
  const q=await open({name:'roundtrip.terproj',mimeType:'application/json',buffer:bytes},expected);
  assert.ok(await q.evaluate(()=>!dirty10));
  assert.deepEqual(errors,[]);
  assert.ok(same(target,saved),'v3 data changed apart from marker');
  console.log('Backrooms 1.3 Ctrl+S roundtrip: script, all 85 assets, IDs, resources, settings and extensions matched by UID after JSON number normalization.');
 }finally{await b.close()}
})().catch(err=>{console.error(err.message.slice(0,250),err.stack?.split('\n').slice(-2));process.exitCode=1});
