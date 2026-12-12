'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const h=fs.readFileSync('index.html','utf8'),a=h.indexOf('const Liter=(()=>{'),b=h.indexOf("if(typeof module!=='undefined')module.exports=Liter;",a),L=new Function(h.slice(a,b)+';return Liter;')();
function run(src,api={},options={}){const r=L.runtime(api,{filename:'safety.ter',...options});r.start(L.compile(src,'safety.ter'));return r}
test('K03: reserved and declared constants reject normal, typed, local, parameter and compound writes',()=>{
 for(const src of ['да=7','пи+=1','нет=да','пусто=0','число пи=2','функция f()\n локально да=1\nконец\nf()','функция f(пи)\n верни пи\nконец\nf(5)','константа v=3\nv=4','функция f()\n константа пи=4\nконец\nf()']){
  assert.throws(()=>run(src),/Константу нельзя изменить/,src)
 }assert.equal(run('x=да\ny=пи').globals.y,Math.PI)
});
test('K10: finite operands/results, numeric external values and bounded strings; K12 equals literal',()=>{
 for(const src of ['x=1%0','x=1%"0"','x=1/0','x=1e309','x=1e308*1e308','x=+"bad"','x=проверка()'])assert.throws(()=>run(src,{проверка:()=>NaN}),/Число не является конечным|Деление на ноль|Остаток от деления на ноль/,src);
 assert.equal(run('x = "="').globals.x,'=');assert.equal(run('x=3+4*2').globals.x,11);
 assert.throws(()=>run('x="abc"\nповтори 21\n x=x+x\nконец'),/Строка превышает/);
});
test('prototype pollution is rejected at literal, write, and property read',()=>{
 for(const src of ['x={"__proto__":{"polluted":1}}','x={}\nx["__proto__"]=1','x=[]\ny=x.constructor','x={}\nx["constructor"]=1','x={}\nx["prototype"]=1'])assert.throws(()=>run(src),/Недоступное свойство/,src);
 assert.equal({}.polluted,undefined)
});
test('action budgets halt runaway programs; recursion, array and async quota, cancellation',()=>{
 assert.throws(()=>run('x=0\nпока да\n x+=1\nконец'),/Лимит действий/);
 assert.throws(()=>run('функция f()\n f()\nконец\nf()'),/Слишком глубокий вызов/);
 assert.throws(()=>run('a=[]\na[100001]=1'),/Неверный индекс/);
 const app=run('a=[]\na[100000]=1\nотказ=нет\nпопробуй\n добавь(a,1)\nпоймай e\n отказ=да\nконец',{добавь:(a,v)=>a.push(v)});assert.equal(app.globals.отказ,true);
 const tasks=run('асинхронная функция f()\n ждать(100)\nконец\nуспех=0\nотказ=нет\nпопробуй\n повтори 129\n  t=f()\n  успех+=1\n конец\nпоймай e\n отказ=да\nконец\nотмени_задачу(t)');
 assert.equal(tasks.globals.успех,128);assert.equal(tasks.globals.отказ,true);assert.equal(tasks.pending,127);tasks.dispose();assert.equal(tasks.pending,0)
});
test('compiler errors expose exact invalid symbol, runtime errors expose statement column and stack',()=>{
 assert.throws(()=>L.compile('x=1\n    x=@','broken.ter'),e=>e.kind35==='компиляция'&&e.file==='broken.ter'&&e.line===2&&e.column===7);
 const r=run('функция f()\n    верни 1/0\nконец\ninfo=пусто\nпопробуй\n    x=f()\nпоймай подробно причина\n    info=причина\nконец');
 assert.equal(r.globals.info.файл,'safety.ter');assert.equal(r.globals.info.строка,2);assert.equal(r.globals.info.столбец,5);assert.equal(r.globals.info.стек.at(-1).столбец,5);
});

test('BUG-002: startup yields preserve order, explicit waits remain illegal and cleanup runs on stop',()=>{
 const opt={sliceStartup:true};
 const r=run('x=0\nкадр\n x=-1\nконец\nпри "начало"\n x+=10\nконец\nповтори 100000\n x+=1\nконец',{},opt);
 assert.ok(r.initializing);let steps=0;
 while(r.initializing){assert.ok(++steps<200);r.frame(.01)}
 assert.equal(r.globals.x,100010);assert.ok(steps>1);r.frame(.01);assert.equal(r.globals.x,-1);
 assert.throws(()=>run('ждать(1)',{},opt),/Ожидание/);
 let closed=0;const c=run('попробуй\n пока да\n  x=1\n конец\nнаконец\n закрыть()\nконец',{закрыть:()=>closed++},opt);
 assert.ok(c.initializing);c.dispose();assert.equal(closed,1);assert.equal(c.initializing,false);assert.equal(c.pending,0);
 assert.throws(()=>run('повтори 100000\n x=1\nконец'),e=>/бюджет/.test(e.message)&&!/бесконечн|пока да/.test(e.message));
 assert.throws(()=>run('пока да\n x=1\nконец'),/пока да/);
});
test('K04/K05: declarations keep execution order and wait is a statement, not an expression',()=>{
 assert.throws(()=>run('ответ=f()\nфункция f()\n верни 3\nконец'),/Неизвестное имя «f»/);
 assert.equal(run('функция f()\n верни 3\nконец\nответ=f()').globals.ответ,3);
 assert.throws(()=>run('x=ждать(1)'),/Неизвестное имя «ждать»/);
 assert.throws(()=>run('функция f()\n ждать(1)\nконец\nf()'),/Ожидание/);
 assert.throws(()=>run('кадр\n ждать(1)\nконец').frame(.01),/Ожидание/);
 const r=run('x=0\nпри "e"\n ждать(0.1)\n x+=1\nконец');
 r.event('e');r.frame(.05);assert.equal(r.globals.x,0);
 r.frame(.06);assert.equal(r.globals.x,1);r.dispose();
});
