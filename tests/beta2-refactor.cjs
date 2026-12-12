'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core'),codec=require('../engine/project-codec.cjs');
const q={version:2,name:'Программа.ter',active:'',assets:[],controls:[],scripts:[['lib.ter','экспорт функция расчёт(x)\n верни x+5\nконец'],['extra.ter','импорт "lib.ter" как мод\nэкспорт функция ещё()\n верни мод.расчёт(3)\nконец']],code:'из "lib.ter" импорт расчёт\nиз "extra.ter" импорт ещё\nитог=расчёт(2)+ещё()\n# расчёт'};
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
 const p=await b.newPage({viewport:{width:1480,height:910},acceptDownloads:true}),errors=[];p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 await p.evaluate(q=>restoreProject(q),q);
 const code=p.locator('#code');
 await code.fill('сеть_изменить_м');await code.press('End');await code.press('Control+Space');
 assert.match(await p.locator('#complete09').innerText(),/сеть_изменить_мир/);
 await code.press('Escape');await code.fill(q.code);
 const go=async()=>{await code.focus();await code.press('Control+Home');await code.press('ArrowDown');await code.press('ArrowDown');await code.press('End');await code.press('Home');for(let i=0;i<7;i++)await code.press('ArrowRight');await code.press('F2')};
 await go();assert.equal(await p.locator('#refList77 button').count(),4);await p.locator('#newName77').fill('итог');await p.locator('#apply77').click();assert.match(await p.locator('#refStatus77').innerText(),/уже используется/);
 await p.locator('#newName77').fill('вычислить');await p.locator('#apply77').click();await p.locator('#refactor77').waitFor({state:'detached'});
 assert.match(await code.inputValue(),/итог=вычислить\(2\)/);assert.match(await code.inputValue(),/# расчёт/);
 await code.press('Control+z');assert.equal(await code.inputValue(),q.code);assert.equal(await p.evaluate(()=>scripts.get('extra.ter')),q.scripts[1][1]);
 await code.press('Control+y');assert.match(await p.evaluate(()=>scripts.get('extra.ter')),/мод.вычислить/);
 await go();await p.locator('#refList77 button').filter({hasText:'экспорт функция'}).first().click();assert.equal(await p.evaluate(()=>activeScript),'lib.ter');
 await code.press('Control+h');await p.locator('#query77').fill('x+5');await p.locator('#newName77').fill('x+6');await p.locator('#apply77').click();
 await code.press('Control+Home');await code.press('Alt+[');
 const folded=p.locator('#foldInput77');await folded.waitFor();assert.doesNotMatch(await folded.inputValue(),/верни/);
 await folded.press('Control+Home');await folded.press('Enter');await folded.press('Control+Home');await folded.pressSequentially('# test');
 const hiddenDownload=p.waitForEvent('download');await folded.press('Control+s');
 const hiddenProject=codec.decode(JSON.parse(await fs.readFile(await (await hiddenDownload).path(),'utf8')));
 assert.match(new Map(hiddenProject.scripts).get('lib.ter'),/верни x\+6/);
 assert.doesNotMatch(JSON.stringify(hiddenProject),/⋯/);
 await folded.press('Alt+]');assert.match(await code.inputValue(),/^# test\nэкспорт/);assert.match(await code.inputValue(),/верни x\+6/);
 await p.locator('#openFiles11 button').filter({hasText:'Программа.ter'}).first().click();
 await go();await p.locator('#refList77 button').filter({hasText:'мод.вычислить'}).first().click();assert.equal(await p.evaluate(()=>activeScript),'extra.ter');
 await code.press('Control+End');await code.press('Enter');await code.pressSequentially('# third file');
 await p.locator('#openFiles11 button').filter({hasText:'Программа.ter'}).first().click();
 await code.press('Control+End');await code.press('Enter');await code.pressSequentially('# main');
 const download=p.waitForEvent('download');await code.press('Control+s');const saved=codec.decode(JSON.parse(await fs.readFile(await (await download).path(),'utf8')));
 assert.match(saved.code,/вычислить\(2\)/);assert.ok(saved.code.endsWith('# main'));assert.ok(new Map(saved.scripts).get('extra.ter').endsWith('# third file'));let modules=new Map(saved.scripts);assert.match(modules.get('extra.ter'),/мод.вычислить/);assert.match(modules.get('lib.ter'),/вычислить\(x\)\n верни x\+6/);
 await p.evaluate(q=>restoreProject(q),saved);await p.locator('#run').click();assert.equal(await p.evaluate(()=>rt?.globals.итог),17,await p.locator('#log').innerText());
 assert.deepEqual(errors,[]);console.log('Three-file rename, collisions, atomic undo/redo, navigation, Ctrl+H, Ctrl+S actual v3 download, reload and execution PASS')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
