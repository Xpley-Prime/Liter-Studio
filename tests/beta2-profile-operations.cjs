'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const Liter=require('../language/index.cjs');

const scene=[
 'функция нагрузка(n)',
 ' локально x=0',
 ' повтори n',
 '  x+=1',
 ' конец',
 ' верни x',
 'конец',
 'асинхронная функция сигнал()',
 ' ждать(0.01)',
 ' верни 7',
 'конец',
 'запрос=сигнал()',
 'ответ=нагрузка(500)',
 'ответ+=нагрузка(1000)'
].join('\n');

function measure(code,debug){
 const rt=Liter.runtime({},{gameTasks:true,debug:debug?()=>false:null});
 rt.start(Liter.compile(code,'счёт.ter'));
 rt.frame(.02);
 return {rows:rt.functionProfile('operations'),value:rt.globals.ответ};
}
const busy=measure(scene,true),idle=measure(scene.replace('500','1').replace('1000','2'),true);
const job=o=>o.rows.find(r=>r.name==='сигнал');
assert.equal(job(busy).operations,job(idle).operations);
assert.equal(job(busy).segments,2);
assert.ok(job(busy).operations>0&&job(busy).maxSegmentOperations<job(busy).operations);
assert.equal(busy.rows[0].name,'нагрузка');assert.equal(busy.rows[0].calls,2);
assert.ok(busy.rows[0].operations>1500);
assert.deepEqual(measure(scene,false),{value:1500,rows:[]});
const rt=Liter.runtime({},{gameTasks:true,gameBudget:{frame:10000,task:1000}});
rt.start(Liter.compile('x=0\nкадр\n повтори 5000\n  x+=1\n конец\nконец'));
assert.throws(()=>rt.frame(.01),/бюджет кадра/);
const fault=rt.budgetStats().lastOverrun;
assert.equal(fault.scope,'frame');assert.equal(fault.limit,10000);assert.ok(fault.line>0);
fault.limit=0;assert.equal(rt.budgetStats().lastOverrun.limit,10000);

(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1450,height:890}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const world=scene+'\nстена("барьер",0,0,6,2,1,.1)\nнпс(куб("гид",0,0,1,.4,1,.4),1)\nтаймер("пульс",30,да)\nпри начало\n ждать(60)\nконец';
  await p.evaluate(s=>load(s,'счёт.ter'),world);
  await p.locator('[data-work10="Отладка"]').click();
  await p.check('#dbgEnable09');
  await p.evaluate(()=>run());
  await p.waitForFunction(()=>running&&rt.globals.ответ===1500&&rt.pending===1);
  await p.selectOption('#profileSort109','operations');
  const data=await p.evaluate(()=>{refreshDebug09();return profileSnapshot20()});
  assert.equal(data.scene.объекты,2);assert.deepEqual(data.composition,{npc:1,solid:1});
  assert.equal(data.queue.tasks,1);assert.equal(data.queue.events,0);assert.equal(data.queue.timers,1);
  assert.equal(data.functionTiming[0].operations,busy.rows[0].operations);
  assert.equal(data.budget.overruns,0);
  assert.match(await p.innerText('#dbgFunctions39'),/нагрузка.*вызовов 2.*операций/);
  assert.match(await p.innerText('#profile20'),/NPC: 1.*таймеры: 1/);
  const link=p.waitForEvent('download');await p.click('#profileExport20');
  const file=await (await link).path(),json=JSON.parse(await require('node:fs/promises').readFile(file,'utf8'));
  assert.deepEqual(json.functionTiming,data.functionTiming);
  assert.equal(json.queue.tasks,1);assert.equal(json.composition.npc,1);
  await p.evaluate(()=>stop());
  await p.uncheck('#dbgEnable09');await p.evaluate(()=>run());
  await p.waitForFunction(()=>running&&rt.globals.ответ===1500);
  assert.deepEqual(await p.evaluate(()=>profileSnapshot20().functionTiming),[]);
  assert.deepEqual(errors,[]);
  console.log('T17 PASS: operations',busy.rows[0].operations,'async',job(busy).operations,'objects, NPC, solid, timer, task, budget, sort, JSON and disable');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
