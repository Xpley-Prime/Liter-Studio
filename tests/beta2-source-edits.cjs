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
  // Simulate splitting the HTML parser before the trailing refactor UI script.
  // An early document open must already have the rename transaction state.
  const sourceHTML=await fs.readFile(path.resolve('index.html'),'utf8');
  const cut=sourceHTML.indexOf('</script>',sourceHTML.indexOf('load=function',sourceHTML.indexOf('function resetEdits82()')));
  assert.ok(cut>0);
  const early=await browser.newPage();
  const script='<script>try{load("пиши 77","early.ter");window.earlyEdit=code.value}catch(e){window.earlyEdit=e.message}</script>';
  await early.route('http://early.test/',route=>route.fulfill({contentType:'text/html',body:sourceHTML.slice(0,cut+9)+script+sourceHTML.slice(cut+9)}));
  await early.goto('http://early.test/');
  assert.equal(await early.evaluate(()=>window.earlyEdit),'пиши 77');
  await early.close();
  async function loadProject(source,secondary=[]){
   await p.evaluate(([source,secondary])=>restoreProject({version:2,name:'main.ter',code:source,scripts:secondary,controls:[],assets:[]}),[source,secondary]);
  }
  async function openGUI(){
   await p.locator('[data-work10="GUI"]').click();
   await p.locator('#guiDialog').waitFor({state:'visible'});
  }
  async function save(){
   await p.locator('[data-work10="Код"]').click();
   const d=p.waitForEvent('download');await code.press('Control+s');
   return codec.decode(JSON.parse(await fs.readFile(await (await d).path(),'utf8')));
  }
  await loadProject('пиши 100');await code.fill('пиши 111');
  await loadProject('пиши 200');await code.press('Control+z');
  assert.equal(await code.inputValue(),'пиши 200','undo must not import text from another project');
  const before='# ручная часть\r\nфлаг=0\n';
  const after='\r\nпри "e"\n    флаг+=1 # ручной обработчик\r\nконец\r\n';
  const embedded='# КОНЕЦ ВИЗУАЛЬНОГО GUI';
  const header='# НАЧАЛО ВИЗУАЛЬНОГО GUI';
  const item={kind:'текст',name:'метка',text:embedded,x:3,y:5,w:40,h:10,color:'#ffffff',size:18,show:true};
  const region=header+'\r\n# GUI '+JSON.stringify([item])+'\r\nгуи_текст("метка","'+embedded+'",3,5,40,10,"#ffffff")\r\n'+embedded;
  const raw=before+region+after;
  await loadProject(raw);await openGUI();
  await p.locator('#guiType').selectOption('контейнер');await p.locator('#guiAdd').click();
  await p.locator('#guiApply').click();
  const saved=await save();
  assert.ok(saved.code.startsWith(before)&&saved.code.endsWith(after),'preserve mixed line endings outside the region');
  const blocks=codec.managedBlocks(saved.code);assert.equal(blocks.blocks.length,1);assert.deepEqual(blocks.warnings,[]);
  assert.equal(saved.code.split('гуи_текст(').length,2,'end marker in a string must not truncate the replacement');
  assert.equal(JSON.parse(blocks.blocks[0].block.split(/\r?\n/)[1].slice(6)).length,2);
  await code.press('Control+z');assert.equal((await save()).code,raw);
  await code.press('Control+y');assert.equal((await save()).code,saved.code);
  await loadProject(saved.code);await p.locator('#run').click();await p.keyboard.press('e');
  await p.waitForFunction(()=>running&&rt.globals.флаг===1);
  await p.locator('#stop').click();
  // Same text in a different module must not bypass the conflict check.
  await loadProject(raw,[['other.ter',raw]]);
  await openGUI();await p.locator('#guiAdd').click();
  await p.evaluate(()=>switchScript('other.ter'));
  await p.locator('#guiApply').click();
  assert.match(await p.locator('#guiMsg').innerText(),/изменился|другой скрипт/i);
  assert.equal(await code.inputValue(),raw.replace(/\r\n/g,'\n'));
  await p.locator('[data-work10="Код"]').click();
  // Duplicated and broken markers must never be treated as an empty editor.
  for(const s of [region+'\n'+region,header+'\n# GUI []',header+'\n# GUI []\n# >>> ЛИТЕР УРОВЕНЬ\n'+embedded]){
   await loadProject(s);dialogs.length=0;
   await p.evaluate(()=>$('guiEditor').click());
   assert.ok(dialogs.some(x=>/границ|блок/i.test(x)),dialogs.join('\n'));
   assert.equal(await code.inputValue(),s.replace(/\r\n/g,'\n'));
  }
  // The scene editor must not decompile a computed constructor or an event.
  const source='х=4\r\nкуб("ручной",х,1,7)\nфлаг=0'+after;
  await loadProject(source);
  const scene=p.locator('[data-work10="Сцена"]');
  await scene.click();
  assert.equal(await p.locator('#lvList [data-level-name]').count(),0);
  await p.locator('#lvAdd').click();
  const field=p.locator('#lvProps').getByLabel('Имя',{exact:true});
  await field.fill('визуальный');await field.press('Tab');await p.locator('#lvApply').click();
  const level1=await save();
  assert.ok(level1.code.endsWith(source),'manual scene source preserved');
  await scene.click();await p.locator('#lvList [data-level-name="визуальный"]').click();
  const x=p.locator('#lvProps').getByLabel('X',{exact:true});
  await x.fill('5');await x.press('Tab');await p.locator('#lvApply').click();
  const level2=await save();
  assert.notEqual(level1.code,level2.code);assert.ok(level2.code.endsWith(source));
  await scene.click();
  await p.evaluate(()=>{code.value=code.value.replace('# ДАННЫЕ ','# ДАННЫЕ  ')});
  const conflict=await code.inputValue();await p.locator('#lvApply').click();
  assert.match(await p.locator('#lvMsg').innerText(),/изменился/);assert.equal(await code.inputValue(),conflict);
  await p.locator('[data-work10="Код"]').click();
  const timeline=p.locator('[data-work10="Анимации"]');
  await loadProject(level2.code);await timeline.click();await p.locator('#tlInsert09').click();
  const clip=await save();assert.ok(clip.code.startsWith(level2.code));
  assert.equal(codec.managedBlocks(clip.code).blocks.length,2);
  await timeline.click();await p.evaluate(()=>{code.value=code.value.replace('# ДАННЫЕ ШКАЛЫ ','# ДАННЫЕ ШКАЛЫ  ')});
  const changedClip=await code.inputValue();await p.locator('#tlInsert09').click();
  assert.match(await p.locator('#tlMsg09').innerText(),/изменился/);assert.equal(await code.inputValue(),changedClip);
  assert.deepEqual(errors,[]);
  console.log('Project-specific undo, marker strings, byte-preserving visual edits, v3 download, live event, conflict and malformed marker checks PASS');
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,320),err.stack.split('\n').slice(-2));process.exitCode=1});
