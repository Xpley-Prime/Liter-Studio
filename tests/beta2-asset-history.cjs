'use strict';
const {chromium}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),codec=require('../engine/project-codec.cjs');
(async()=>{
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:1450,height:940}}),errors=[],dialogs=[];
  p.setDefaultTimeout(7500);p.on('pageerror',err=>errors.push(err.message));
  p.on('dialog',d=>{dialogs.push(d.message());return d.accept()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const code=p.locator('#code');
  async function loadProject(source,secondary=[]){
   await p.evaluate(([source,secondary])=>restoreProject({version:2,name:'main.ter',code:source,scripts:secondary,controls:[],assets:[]}),[source,secondary]);
  }
  async function save(){
   await p.locator('[data-work10="Код"]').click();
   const d=p.waitForEvent('download');await code.press('Control+s');
   return codec.decode(JSON.parse(await fs.readFile(await (await d).path(),'utf8')));
  }
  const image=await p.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]);
  const open=async()=>{await p.evaluate(()=>document.getElementById('assets').click());await p.locator('#assetDialog').waitFor({state:'visible'})};
  const undo=p.locator('#assetUndo82'),redo=p.locator('#assetRedo82');
  async function roundtrip(){
   await p.locator('#assetClose').click();
   const project=await save();
   await open();return project;
  }
  await loadProject('пиши 1');await open();
  await p.locator('#assetFiles').setInputFiles([
   {name:'box.obj',mimeType:'text/plain',buffer:Buffer.from('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n')},
   {name:'wall.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')}
  ]);
  const rows=p.locator('#assetList .assetrow'),texture=rows.locator('select');
  await texture.waitFor();await undo.click();assert.equal(await rows.count(),0);
  await redo.click();const initial=await roundtrip();
  assert.equal(initial.assets.length,2);
  await p.evaluate(()=>dirty10=false);
  await texture.selectOption('wall.png');assert.equal(await p.evaluate(()=>dirty10),true);
  const linked=await roundtrip();assert.equal(linked.assets.find(a=>a.name==='box.obj').texture,'wall.png');
  const remove=rows.filter({hasText:'wall.png'}).filter({has:p.locator('img')}).getByRole('button',{name:'×',exact:true});
  await remove.click();assert.match(dialogs.at(-1),/box\.obj/);
  assert.equal(await rows.count(),2);await undo.click();assert.equal(await texture.inputValue(),'');
  await redo.click();assert.equal(await texture.inputValue(),'wall.png');await undo.click();
  await p.evaluate(()=>dirty10=false);await remove.click();assert.equal(await p.evaluate(()=>dirty10),true);
  assert.equal((await roundtrip()).assets.length,1);assert.equal(await redo.isDisabled(),true);
  await undo.click();const restored=await roundtrip();assert.deepEqual(restored.assets,initial.assets);
  assert.deepEqual(restored.projectIdentity60.ids,initial.projectIdentity60.ids);
  await redo.click();await undo.click();assert.equal(await rows.count(),2);
  await p.locator('#assetClose').click();await p.evaluate(project=>restoreProject(project),linked);
  await open();assert.equal(await texture.inputValue(),'wall.png');assert.ok(await undo.isDisabled()&&await redo.isDisabled());
  assert.deepEqual(errors,[]);
  console.log('Asset import, grouped undo/redo, model binding, deletion guard, dirty state, stable IDs across saves and project isolation PASS');
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,320),err.stack.split('\n').slice(-2));process.exitCode=1});
