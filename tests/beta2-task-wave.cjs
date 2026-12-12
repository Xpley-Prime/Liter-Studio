'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const Liter=require('../language/index.cjs'),{schedulerState}=require('../language/scheduler.cjs');
// Heap operations are compared to an independent ordered-list oracle.
function scheduler(){
 const {tasks}=schedulerState(),all=[];let seed=0x1a127,clock=0;
 function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
 for(let i=0;i<1024;i++){
  const t={id:i,wait:{kind:'time',left:Math.floor(rand()*100)*.01}};
  tasks.add(t);tasks.wait(t);all.push({t,due:t.wait.left});
 }
 for(let i=0;i<490;i++){
  const [item]=all.splice(Math.floor(rand()*all.length),1);
  tasks.delete(item.t);
 }
 assert.equal(tasks.sleep.length,all.length);
 for(let i=0;i<110;i++){
  clock+=.01;
  const ready=tasks.ready(.01);
  assert.deepEqual(ready.map(t=>t.id),all.filter(row=>row.due<=clock+1e-9&&tasks.has(row.t)).map(row=>row.t.id));
  for(const t of ready)tasks.delete(t);
 }
 assert.equal(tasks.size+tasks.sleep.length+tasks.active.size,0);
}
function language(){
 const rt=Liter.runtime({},{gameTasks:true});
 const source='ёмкость_задач(1024)\nпринято=0\nасинхронная функция сигнал()\n ждать(1)\n принято+=1\nконец\nповтори 1024\n задача=сигнал()\nконец';
 const boot=Liter.runtime({},{gameTasks:true,sliceStartup:true});
 boot.start(Liter.compile(source));for(let i=0;i<200&&boot.initializing;i++)boot.continueStartup();
 assert.equal(boot.initializing,false);assert.equal(boot.pending,1024);boot.dispose();
 rt.start(Liter.compile(source));assert.equal(rt.pending,1024);
 assert.throws(()=>rt.globals.сигнал(),/Слишком много/);
 assert.throws(()=>rt.globals.ёмкость_задач(400),/Лимит/);
 rt.frame(.8);assert.equal(rt.globals.принято,0);
 assert.ok(rt.globals.отмени_задачу(rt.globals.задача));assert.equal(rt.pending,1023);
 for(let k=1;k<=8;k++){rt.frame(k===1?.2:0);assert.equal(rt.globals.принято,Math.min(1023,k*128))}
 assert.equal(rt.pending,0);assert.equal(rt.globals.задача.состояние,'отменена');
 const isolated=Liter.runtime();
 assert.equal(isolated.globals.ёмкость_задач(),128);
 for(const v of [0,1.5,129,1024])assert.throws(()=>isolated.globals.ёмкость_задач(v),/Лимит/);
 const task=rt.globals.сигнал();rt.dispose();assert.equal(task.состояние,'отменена');
}
(async()=>{
 scheduler();language();
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const source=fs.readFileSync('EXAMPLES/TASK_WAVE.ter','utf8');
  await p.evaluate(s=>{load(s,'датчики.ter');run()},source);
  async function check(page){
   try{
    await page.waitForFunction(()=>rt?.pending===1024,null,{timeout:8500});
    await page.waitForFunction(()=>rt.pending===0&&rt.globals.принято===1024,null,{timeout:8500});
   }catch(e){console.error(await page.evaluate(()=>[$('log').innerText.slice(-330),rt?.pending]));throw e}
   assert.deepEqual(await page.evaluate(()=>[rt.globals.сумма,rt.globals.порядок,engine.api.гуи('табло').текст]),[523776,true,'Сигналы 1024 / 1024']);
  }
  await check(p);
  const html=await p.evaluate(()=>gameHTML());
  const g=await b.newPage();g.on('pageerror',e=>errors.push(e.message));
  await g.route('https://liter.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await g.goto('https://liter.invalid/');await g.locator('#gameStart').click();await check(g);
  assert.deepEqual(errors,[]);
  console.log('Task queue PASS: 1024 sleepers, 490 arbitrary deletions, time, order, rejection, cancellation, isolation and real Studio and HTML frames');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
