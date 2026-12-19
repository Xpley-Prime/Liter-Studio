'use strict';
const fs=require('node:fs/promises'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const codec=require('../engine/project-codec.cjs');
const source='# "wall.png"\r\nпиши "wall.png"\r\nпиши \'wall.png\'\nпиши "не wall.png"';
assert.equal(codec.renameLiteral(source,'wall.png','new.png'),'# "wall.png"\r\nпиши "new.png"\r\nпиши \'new.png\'\nпиши "не wall.png"');
for(const [marker,prefix] of [['>>> ЛИТЕР УРОВЕНЬ','ДАННЫЕ'],['НАЧАЛО ВИЗУАЛЬНОГО GUI','GUI'],['>>> ЛИТЕР ШКАЛА 012-3','ДАННЫЕ ШКАЛЫ']]){
 const header='# '+marker+'\r\n# '+prefix+' ';
 const line='[{"image":"wall.png","label":"wall.png!"}]';
 assert.equal(codec.renameLiteral(header+line,'wall.png','new.png'),header+line.replace('"wall.png"','"new.png"'));
 assert.equal(codec.renameLiteral('# Примечание\n# '+prefix+' '+line,'wall.png','new.png'),'# Примечание\n# '+prefix+' '+line);
}
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1380,height:845}}),errors=[],dialogs=[];
  p.setDefaultTimeout(7500);p.on('pageerror',err=>errors.push(err.message));
  p.on('dialog',d=>{dialogs.push(d.message());d.accept()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const texture=await p.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]);
  await p.evaluate(s=>restoreProject({version:2,name:'test.ter',code:s,scripts:[['other.ter',s]],controls:[],assets:[]}),source);
  await p.locator('#assetFiles').setInputFiles({name:'wall.png',mimeType:'image/png',buffer:Buffer.from(texture,'base64')});
  await p.waitForFunction(()=>!workspaceBusy12&&LiterAssets.has('wall.png'));
  await p.locator('#particles44').click();
  const read=()=>p.evaluate(()=>structuredClone(effectDraft44));
  const select=name=>p.locator('#effectPreset44').selectOption(name);
  await select('Огонь');const fire=await read();
  await p.locator('#effectAddFrame44').click();
  const full=await read();assert.deepEqual(full.текстуры,['wall.png']);
  await p.locator('#effectUndo88').click();assert.deepEqual(await read(),fire);
  await p.keyboard.press('Control+y');assert.deepEqual(await read(),full);
  await p.keyboard.press('Control+z');assert.deepEqual(await read(),fire);
  await p.locator('#effectRedo88').click();
  const d=p.waitForEvent('download');await p.locator('#effectExport88').click();
  const file=JSON.parse(await fs.readFile(await (await d).path(),'utf8'));
  assert.deepEqual(file.config,full);
  await select('Дым');const smoke=await read();
  // Delay redraw so a completed file read deterministically wins the race.
  await p.evaluate(()=>{cancelAnimationFrame(previewTick44);previewTick44=0;previewDirty44=true});
  const importFile=data=>p.locator('#effectFile88').setInputFiles({name:'fire.particles.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await importFile({...file,config:{...file.config,текстуры:['missing.png']}});
  await p.waitForFunction(()=>document.querySelector('#effectMessage44').textContent.includes('Ошибка импорта'));
  await p.evaluate(()=>effectTick44(performance.now()));
  assert.match(await p.locator('#effectMessage44').innerText(),/Ошибка импорта/);
  assert.deepEqual(await read(),smoke);
  // A slow failed read from the previous selection cannot overwrite the next result.
  await p.evaluate(()=>{
   const input=document.querySelector('#effectFile88');
   const file={size:32,text:()=>new Promise((resolve,reject)=>{window.rejectPrevious=reject})};
   window.olderImport=input.onchange({target:{files:[file],value:'old'}});
  });
  await importFile(file);await p.waitForFunction(()=>effectDraft44.текстуры.length===1);
  await p.waitForFunction(()=>!previewDirty44);
  await p.evaluate(async()=>{window.rejectPrevious(new Error('older selection'));await window.olderImport});
  assert.match(await p.locator('#effectMessage44').innerText(),/Параметры загружены/);
  assert.deepEqual(await read(),full);
  await p.locator('#effectName44').fill('Сигнал');await p.locator('#effectSave44').click();
  const disk=()=>p.evaluate(()=>encodeProjectDisk60(pack(),null,true).file);
  const initial=await disk();
  await p.locator('[data-work10="Код"]').click();
  await p.evaluate(()=>renameAsset(LiterAssets.get('wall.png'),'new.png'));
  const renamed=await disk();
  const check=(file,name)=>{
   const project=codec.decode(file);
   assert.equal(project.particleEffects[0].config.текстуры[0],name);
   assert.equal(project.assets[0].name,name);
   assert.equal(file.assets[0].uid,initial.assets[0].uid);
   for(const text of [project.code,project.scripts[0][1]]){
    assert.ok(text.includes('# "wall.png"')&&text.includes('пиши "'+name+'"')&&text.includes("пиши '"+name+"'"));
   }
  };
  check(renamed,'new.png');
  await p.evaluate(()=>document.getElementById('assets').click());
  await p.locator('#assetUndo82').click();check(await disk(),'wall.png');
  await p.keyboard.press('Control+Shift+z');check(await disk(),'new.png');
  await p.locator('#assetClose').click();
  await p.locator('#particles44').click();assert.deepEqual((await read()).текстуры,['new.png']);
  await p.locator('#effectUndo88').click();assert.deepEqual(await read(),smoke);
  await p.locator('#effectRedo88').click();assert.deepEqual((await read()).текстуры,['new.png']);
  await p.locator('[data-work10="Код"]').click();
  await p.locator('#code').fill('пиши "изменено"');
  await p.evaluate(()=>document.getElementById('assets').click());
  await p.locator('#assetUndo82').click();
  assert.match(dialogs.at(-1),/Скрипт изменён/);
  assert.equal(await p.locator('#code').inputValue(),'пиши "изменено"');
  assert.equal((await disk()).assets[0].name,'new.png');
  await p.locator('#assetClose').click();await p.evaluate(file=>restoreProject(file),renamed);
  check(await disk(),'new.png');
  await p.locator('#particles44').click();
  assert.ok(await p.locator('#effectUndo88').isDisabled());
  await p.locator('#effectLibrary44').selectOption('Сигнал');
  assert.deepEqual((await read()).текстуры,['new.png']);
  assert.deepEqual(errors,[]);
  console.log('Particle settings import/export, missing texture, draft history, asset rename/undo/redo, script conflict and v3 reopen PASS');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
