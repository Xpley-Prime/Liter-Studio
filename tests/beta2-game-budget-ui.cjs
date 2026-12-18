'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-t07-'));
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 const errors=[];
 try{
  const open=async file=>{
   const page=await browser.newPage({viewport:{width:1380,height:840}});
   page.on('pageerror',err=>errors.push(err.message));
   page.on('dialog',d=>d.accept());
   await page.goto(pathToFileURL(path.resolve(file)).href);
   return page;
  };
  const page=await open('index.html');
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const source='x=0\nкадр\n если x==0\n  повтори 30000\n   x+=1\n  конец\n конец\nконец';
  await page.evaluate(s=>load(s,'test-budget.ter'),source);
  await page.evaluate(()=>$('budgetSettings101').click());
  const set=async(frame,task)=>{
   await page.fill('#frameLimit101',String(frame));await page.fill('#taskLimit101',String(task));
   await page.click('#budgetSave101');
  };
  await set(12000,13000);
  assert.match(await page.innerText('#budgetStatus101'),/в пределах/);
  assert.equal(await page.evaluate(()=>projectExtra10.gameBudget101),undefined);
  await set(10000,1000);
  await page.click('#run');
  await page.waitForFunction(()=>!running&&$('log').innerText.includes('бюджет кадра 10000'));
  await page.evaluate(()=>$('budgetSettings101').click());
  await page.click('#budgetDefault101');
  assert.equal(await page.inputValue('#frameLimit101'),'200000');
  await set(370000,44000);
  const data=await page.evaluate(()=>encodeProjectDisk60(pack(),null,true).file);
  assert.deepEqual(data.extensions.gameBudget101,{frame:370000,task:44000});
  const project=path.join(dir,'sample.terproj');
  await fs.writeFile(project,JSON.stringify(data));
  await page.evaluate(()=>{delete projectExtra10.gameBudget101;load('x=1','empty.ter')});
  await page.setInputFiles('#projectFile',project);
  await page.waitForFunction(()=>!workspaceBusy12&&projectExtra10.gameBudget101?.frame===370000);
  async function verify(p){
   await p.waitForFunction(()=>running&&rt.globals.x===30000);
   const usage=await p.evaluate(()=>rt.budgetStats());
   assert.equal(usage.frame,370000);assert.equal(usage.task,44000);
   assert.ok(usage.peak>50000);assert.equal(usage.overruns,0);
   return usage.peak;
  }
  await page.click('#run');
  const studio=await verify(page);
  const file=path.join(dir,'game.html');await fs.writeFile(file,await page.evaluate(()=>gameHTML()));
  const web=await open(file);await web.click('#gameStart');
  assert.equal(await verify(web),studio);
  await page.click('#stop');
  await page.evaluate(()=>{
   load('блочный_мир("privateWorld")\nобнови_чанки("privateWorld",2)\nфункция сбой()\n выбросить("privatePayload")\nконец\nпри начало\n ждать(0.01)\n сбой()\nконец','event.ter');
   run();
  });
  await page.waitForFunction(()=>running&&$('log').innerText.includes('privatePayload'),null,{timeout:5000});
  await page.click('#stop');
  await page.evaluate(()=>{load('x=41+1','recovery.ter');run()});
  await page.waitForFunction(()=>running&&rt.globals.x===42);
  await page.click('#stop');
  await page.reload();await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await page.evaluate(()=>$('budgetSettings101').click());await page.click('#faultOpen101');
  const reports=JSON.parse(await page.innerText('#faultText101'));
  assert.ok(reports.some(r=>r.kind==='budget'&&r.line>0&&r.budget.overruns>0),JSON.stringify(reports));
  const e=reports.find(r=>r.scope==='event');
  assert.ok(e&&e.operations.includes('обнови_чанки')&&e.stack.some(s=>s.name==='сбой'),JSON.stringify(e));
  assert.doesNotMatch(JSON.stringify(reports),/privatePayload|privateWorld/);
  await page.click('#faultClear101');assert.equal(await page.evaluate(()=>localStorage.getItem(faultKey101)),null);
  assert.deepEqual(errors,[]);
  console.log('T07 / T09 studio + v3 + HTML PASS, peak operations',studio);
 }finally{await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:4})}
})().catch(err=>{console.error(err);process.exitCode=1});
