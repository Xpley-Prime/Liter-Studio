const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),lo=html.indexOf('const Liter=(()=>{'),hi=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",lo);
const Liter=new Function(html.slice(lo,hi)+';return Liter;')();
const game=`класс Станок
 функция удвой(число n): число
  локально число ответ=n*2
  верни ответ
 конец
конец
станок=Станок()
функция собрать(n)
 локально вес=станок.удвой(n)
 верни вес+1
конец
итог=0
при событие("заказ")
 локально номер=аргументы[0]
 итог=собрать(номер)
 итог+=1
конец
при событие("заказ")
 запиши(итог)
конец`;
test('enter, over and out use the paused task and preserve locals, frames and queued deliveries',()=>{
 const sent=[];let bp=15;const r=Liter.runtime({запиши:n=>sent.push(n)},{debug:(n,f)=>f==='цех.ter'&&n===bp});
 r.start(Liter.compile(game,'цех.ter'));
 r.globals.вызови('заказ',4);
 const line=()=>r.debugInfo()?.line;
 assert.equal(line(),15);bp=0;
 r.debugContinue('into');assert.equal(line(),9);assert.equal(r.debugWatch('n').value,4);
 r.debugContinue('into');assert.equal(line(),3);
 assert.deepEqual(r.debugInfo().stack.map(f=>f.name),['собрать','удвой']);
 r.globals.вызови('заказ',5);
 assert.equal(r.debugActivity().tasks.filter(t=>t.state==='пауза').length,1);assert.ok(r.debugActivity().events.some(q=>q.name.includes('заказ')));
 r.debugContinue('over');assert.equal(line(),4);assert.equal(r.debugWatch('ответ').value,8);
 r.debugContinue('out');assert.equal(line(),10);assert.deepEqual(r.debugInfo().stack.map(f=>f.name),['собрать']);
 r.debugContinue('out');assert.equal(line(),16);assert.equal(r.globals.итог,9);
 r.debugContinue();r.frame(.01);assert.deepEqual(sent,[10,12]);assert.equal(r.pending,0);
});
test('an explicit breakpoint in a module method reports the module line and resumes a caller expression once',()=>{
 let bp=true;
 const module=`экспорт класс Датчик
  функция вес()
    локально x=4
    верни x
  конец
конец`;
 const r=Liter.runtime({},{modules:new Map([['модуль.ter',module]]),debug:(n,f)=>bp&&n===4&&f==='модуль.ter'});
 r.start(Liter.compile('импорт "модуль.ter" как м\nдатчик=м.Датчик()\nрезультат=[1+датчик.вес(),9]','пульт.ter'));
 assert.equal(r.debugInfo().file,'модуль.ter');assert.equal(r.debugWatch('x').value,4);
 assert.equal(r.debugInfo().stack.at(-1).file,'пульт.ter');
 bp=false;r.debugContinue();assert.deepEqual(r.globals.результат,[5,9]);
});
test('step over a nested call evaluates arguments once and a paused synchronous finally releases on stop',()=>{
 const seen=[];let bp=15;
 const r=Liter.runtime({запиши:n=>seen.push(n)},{debug:n=>n===bp});r.start(Liter.compile(game));r.globals.вызови('заказ',2);bp=0;
 r.debugContinue('over');assert.equal(r.debugInfo().line,16);assert.equal(r.globals.итог,5);
 r.debugContinue();r.frame(.01);assert.deepEqual(seen,[6]);
 let paused=3;const cleanup=Liter.runtime({журнал:n=>seen.push(n)},{debug:n=>n===paused});
 cleanup.start(Liter.compile('функция клапан()\n попробуй\n  журнал(7)\n наконец\n  журнал(8)\n конец\nконец\nклапан()'));
 assert.equal(cleanup.debugInfo().line,3);paused=5;cleanup.dispose();
 assert.deepEqual(seen,[6,8]);assert.equal(cleanup.pending,0);
});
test('break in an asynchronous callee holds the caller and later event until Continue',()=>{
 const log=[];let armed=true;
 const r=Liter.runtime({отметь:n=>log.push(n)},{debug:n=>armed&&n===3});
 r.start(Liter.compile(`асинхронная функция плавка()
 отметь(1)
 отметь(2)
 ждать(0)
 отметь(4)
конец
при событие("ход")
 заявка=плавка()
 отметь(3)
конец
при событие("ход")
 отметь(9)
конец`));
 r.globals.вызови('ход');assert.equal(r.paused,true);assert.deepEqual(log,[1]);armed=false;
 r.debugContinue();assert.deepEqual(log,[1,2,3]);
 r.frame(.01);assert.deepEqual(log,[1,2,3,9,4]);
 assert.equal(r.pending,0);
});
test('overloads, computed properties and default argument calls preserve values while stepping',()=>{
 const seen=[],code=`функция начальный()
 верни 2
конец
класс Касса
 закрытый число запас=0
 функция создай(число x=начальный())
  сам.сумма=x
 конец
 свойство сумма(): число
  верни сам.запас
 конец
 свойство сумма(число v)
  сам.запас=v
 конец
конец
перегрузка функция плюс(число x)
 верни x+1
конец
перегрузка функция плюс(строка x)
 верни x+"!"
конец
к=Касса()
к.сумма+=плюс(3)
выход=[к.сумма,плюс("а")]`;
 const normal=Liter.runtime();normal.start(Liter.compile(code));
 const r=Liter.runtime({},{debug:l=>[2,7,10,13,17,20].includes(l)});r.start(Liter.compile(code));
 for(let i=0;i<30&&r.paused;i++){seen.push(r.debugInfo().line);r.debugContinue()}
 assert.deepEqual(r.globals.выход,normal.globals.выход);assert.deepEqual(r.globals.выход,[6,'а!']);
 for(const line of [2,7,10,13,17,20])assert.ok(seen.includes(line),'missed line '+line);
});
test('stack restored after a resumed task waits again, without stale inner frames',()=>{
 let bp=2;
 const r=Liter.runtime({},{debug:n=>n===bp});
 r.start(Liter.compile(`функция размер()
 верни 3
конец
асинхронная функция сборка()
 x=размер()
 ждать(0)
 локально y=6
конец
з=сборка()`));
 assert.deepEqual(r.debugInfo().stack.map(f=>f.name),['сборка','размер']);
 bp=7;r.debugContinue();r.frame(.01);assert.equal(r.debugInfo().line,7);
 assert.deepEqual(r.debugInfo().stack.map(f=>f.name),['сборка']);
});

test('paused debugger does not charge idle time to sync functions and reports real timer countdown',()=>{
 let time=0,armed=true;const controlled=new Function('performance',html.slice(lo,hi)+';return Liter;')({now:()=>time});
 const r=controlled.runtime({работа:()=>{time+=2}},{debug:n=>armed&&n===3});
 r.start(controlled.compile('функция собрать()\n работа()\n работа()\nконец\nтаймер("доставка",1,да)\nсобрать()'));
 assert.equal(r.paused,true);time+=7000;
 r.frame(.25);
 assert.deepEqual(r.debugActivity().timers,[{name:'доставка',remaining:1,period:1,repeat:true}]);
 armed=false;r.debugContinue();
 assert.equal(r.functionProfile().find(f=>f.name==='собрать').totalMs,4);
 r.frame(.25);assert.equal(r.debugActivity().timers[0].remaining,.75);
});
test('debugger enforces normal function wait restriction and preserves errors from its module',()=>{
 for(const options of [{},{debug:()=>false}]){
  const r=Liter.runtime({},options);assert.throws(()=>r.start(Liter.compile('функция нарушить()\n ждать(1)\nконец\nнарушить()')),/Ожидание разрешено/);
 }
 const module='экспорт функция сломать()\n выбросить("узел занят")\nконец';
 const r=Liter.runtime({},{debug:()=>false,modules:new Map([['узел.ter',module]])});
 assert.throws(()=>r.start(Liter.compile('импорт "узел.ter" как узел\nузел.сломать()','пульт.ter')),e=>e.file==='узел.ter' && e.line===2 && e.literStack.some(f=>f.name==='сломать'));
});
