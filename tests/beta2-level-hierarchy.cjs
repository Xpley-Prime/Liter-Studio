const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{
 let b;try{b=await chromium.launch({channel:'msedge',args:['--disable-webgl']})}catch{b=await chromium.launch({channel:'chrome',args:['--disable-webgl']})}
 try{
 const p=await b.newPage({viewport:{width:1500,height:930}});p.on('dialog',dialog=>dialog.accept());
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 const before='# Ручной скрипт до и после редактирования\nпиши "Мой уровень"';
 await p.evaluate(code=>{load(code,'scene.ter');activateWork11('Сцена')},before);
 const row=name=>p.locator('#lvList').locator('[data-level-name="'+name+'"]');
 const field=name=>p.locator('#lvProps').getByRole(name==='Имя'?'textbox':'spinbutton',{name,exact:true});
 const edit=async(name,value)=>{let e=field(name);await e.fill(String(value));await e.press('Tab')};
 const parent=p.locator('#lvProps').getByRole('combobox',{name:'Родитель'});
 await p.locator('#lvAdd').click();await edit('Имя','база');await edit('X',0);
 await p.locator('#lvAdd').click();await edit('Имя','фонарь');await edit('X',2);
 await parent.selectOption('база');assert.equal(await field('X').inputValue(),'2');
 await p.locator('#lvUndo').click();await row('фонарь').click();assert.equal(await parent.inputValue(),'');
 await p.locator('#lvRedo').click();await row('фонарь').click();assert.equal(await parent.inputValue(),'база');
 await row('база').click();assert.equal(await parent.locator('option[value="фонарь"]').count(),0);
 await edit('Ширина',2);await edit('Поворот',90);
 await row('фонарь').click();let x=+await field('X').inputValue(),z=+await field('Z').inputValue();
 assert.ok(Math.abs(x)<1e-7);assert.ok(Math.abs(z)<1e-7);
 await row('база').click();await edit('Имя','основание');
 await row('фонарь').click();assert.equal(await parent.inputValue(),'основание');
 await p.locator('#lvApply').click();
 const source=await p.locator('#code').inputValue();
 assert.ok(source.startsWith('# >>> ЛИТЕР УРОВЕНЬ'),await p.locator('#lvMsg').textContent());assert.ok(source.endsWith(before));assert.match(source,/смени_родителя\("фонарь", "основание", да\)/);
 const result=await p.evaluate(async()=>{
  const stored=pack();await restoreProject(JSON.parse(JSON.stringify(stored)));run();
  if(!running)throw Error(document.querySelector('#log').textContent);
  const a=engine.api,o=a.объект('фонарь'),name=a.предок(o).имя;
  a.двигай('основание',3,0,0);engine.update(.01);const x=o.х,z=o.з;
  stop();activateWork11('Сцена');return {name,x,z};
 });
 assert.equal(result.name,'основание');assert.ok(Math.abs(result.x-3)<1e-7&&Math.abs(result.z)<1e-7);
 await row('фонарь').click();assert.equal(await parent.inputValue(),'основание');
 console.log('ENG-02 PASS: visual reparent with world pose retained, Undo/Redo, cycle exclusion, scaled/rotated descendant, rename, generated code, save/reopen, runtime motion and hand-written code preserved.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
