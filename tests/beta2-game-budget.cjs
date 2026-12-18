'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const Liter=require('../language/index.cjs');
const small={frame:10000,task:1000},large={frame:600000,task:100000};
function start(code,gameBudget=small,extra={}){
 const rt=Liter.runtime({},{gameTasks:true,gameBudget,...extra});
 rt.start(Liter.compile(code));
 return rt;
}
test('T07: finite, integer project values, no effect on isolated runtime',()=>{
 assert.deepEqual(Liter.gameBudget(),{frame:200000,task:30000});
 for(const v of [small,large])assert.deepEqual(Liter.gameBudget(v),v);
 for(const v of [null,1,[],false,{frame:9999},{frame:600001},{frame:10000,task:10001},{frame:1.5e4+.1},{task:0},{task:100001},{task:'3000'},{task:NaN},{frame:Infinity},{other:1}])assert.throws(()=>start('',v),/бюджет/i);
 const isolated=Liter.runtime({},{gameBudget:large});
 isolated.start(Liter.compile('кадр\n повтори 80000\n  x=1\n конец\nконец'));
 assert.throws(()=>isolated.frame(.01),/Лимит действий/);
});
test('T07/T09: frame and continuation limits, frame reset, watchdog',()=>{
 const code='x=0\nкадр\n повтори 7000\n  x+=1\n конец\nконец';
 const a=start(code);assert.throws(()=>a.frame(.01),/бюджет кадра 10000/);assert.equal(a.budgetStats().overruns,1);
 const b=start(code,large);b.frame(.01);b.frame(.01);assert.equal(b.globals.x,14000);assert.equal(b.budgetStats().frameNumber,2);
 const c=start('при начало\n ждать(0.01)\n повтори 2000\n  x=1\n конец\nконец');
 assert.throws(()=>c.frame(.1),/бюджет задачи 1000/);
 const d=start('кадр\n пока да\n  x=1\n конец\nконец');
 assert.throws(()=>d.frame(.1),/Лимит действий/);
});
test('T08: monolith vs module with the same calls, order and work',()=>{
 const lib='функция сумма(x)\n повтори 100\n  x+=1\n конец\n верни x\nконец';
 const body='\nx=0\nкадр\n повтори 5\n  x=сумма(x)\n конец\nконец';
 const a=start(lib+body);
 const b=start('из "lib.ter" импорт сумма'+body,small,{modules:{'lib.ter':lib+'\nэкспорт сумма'}});
 for(let i=1;i<=5;i++){
  a.frame(.01);b.frame(.01);
  assert.equal(a.globals.x,500*i);assert.equal(b.globals.x,a.globals.x);
  assert.equal(a.budgetStats().last,b.budgetStats().last);
 }
});
test('T08: handlers and frame share one counter, including nested dispatch',()=>{
 const handler='при "add"\n повтори 2000\n  x+=1\n конец\nконец\n';
 const a=start('x=0\n'+handler.repeat(3));
 assert.throws(()=>a.event('add'),/бюджет кадра 10000/);
 const b=start('x=0\n'+handler+'кадр\n повтори 4000\n  x+=1\n конец\nконец');
 b.event('add');assert.throws(()=>b.frame(.1),/бюджет кадра 10000/);
 const c=start('x=0\n'+handler.repeat(3),large);
 c.event('add');c.frame(.1);assert.equal(c.globals.x,6000);
 assert.ok(c.budgetStats().last>10000);
});
test('T08/T09: nested dispatch cannot reset startup or frame budget',()=>{
 const work='при событие("b")\n повтори 2000\n  x+=1\n конец\nконец\n';
 assert.throws(()=>start('x=0\n'+work+'повтори 40\n вызови("b")\nконец'),/Лимит действий/);
 const rt=start('x=0\n'+work+'при "a"\n повтори 3\n  вызови("b")\n конец\nконец');
 assert.throws(()=>rt.event('a'),/бюджет кадра 10000/);
 const storm=start('очередь_события("burst","параллельно")\nпри событие("burst")\n вызови("burst")\nконец');
 assert.throws(()=>storm.event('событие:burst'),/глубина событий/);
 assert.equal(storm.pending,0);
});
