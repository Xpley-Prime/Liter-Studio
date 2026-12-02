const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),start=html.indexOf('const Liter=(()=>{'),end=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",start),Liter=new Function(html.slice(start,end)+';return Liter;')();function run(s){let r=Liter.runtime();r.start(Liter.compile(s));return r}
test('inheritance: parent constructor, override, base method and independent mutable fields',()=>{let r=run(`класс Живое
 здоровье = 10
 вещи = [1]
 функция создай(h = 10)
  сам.здоровье = h
 конец
 функция урон(n): число
  сам.здоровье -= n
  верни сам.здоровье
 конец
конец
класс Герой наследует Живое
 броня = 2
 функция создай(h = 20)
  база(h)
 конец
 функция урон(n): число
  верни база.урон(n - сам.броня)
 конец
конец
а = Герой(30)
б = Герой()
результат = а.урон(7)
а.вещи[0] = 9`);assert.equal(r.globals.результат,25);assert.equal(r.globals.б.здоровье,20);assert.equal(r.globals.б.вещи[0],1)});
test('inherited constructor and multilevel dynamic dispatch',()=>{let r=run(`класс А
 x = 1
 функция создай(n)
  сам.x = n
 конец
 функция значение()
  верни сам.x
 конец
конец
класс Б : А
 функция значение()
  верни база.значение() * 2
 конец
конец
класс В : Б
 функция значение()
  верни база.значение() + 1
 конец
конец
o = В(5)
y = o.значение()`);assert.equal(r.globals.y,11);assert.throws(()=>run('x = 2\nкласс А : x\nконец'),/только от класса/)});
test('constants and static state have checked writes and shared class storage',()=>{let r=run(`константа Максимум = 8
класс Счётчик
 статический число всего = 0
 статический функция прибавить(n): число
  Счётчик.всего += n
  верни Счётчик.всего
 конец
 константа метка = "объект"
 функция создай()
  Счётчик.прибавить(1)
 конец
конец
а = Счётчик()
б = Счётчик()
x = Счётчик.всего`);assert.equal(r.globals.x,2);for(let source of ['константа x = 1\nx = 2','константа x = 1\nлокально x = 2','класс А\n константа x = 1\nконец\na=А()\na.x=2'])assert.throws(()=>run(source),/Константу/);assert.throws(()=>run('функция f(): число\n верни "не число"\nконец\nx=f()'),/Ожидался тип/)});
test('multiline expressions preserve original statement lines and return annotations',()=>{let r=run(`функция сумма(
 число a,
 число b = 3
): число
 верни (
  a +
  b
 )
конец
x = сумма(
 2,
 4
)
d = {
 "x": x,
 "a": [1,
  2]
}`);assert.equal(r.globals.d.x,6);assert.deepEqual(r.globals.d.a,[1,2]);assert.throws(()=>Liter.compile('x = [\n1,2'),/Незакрытые скобки/);assert.throws(()=>Liter.compile('x = [\n1,2)'),/Несогласованные/)});
test('typed arrays enforce indexed and appended values through aliases',()=>{let r=Liter.runtime({добавь:(a,v)=>a.push(v)});r.start(Liter.compile('массив<число> a = [1,2]\nb=a\nдобавь(b,3)'));assert.deepEqual(r.globals.a,[1,2,3]);assert.throws(()=>r.globals.добавь(r.globals.a,'bad'),/Ожидался тип/);assert.throws(()=>run('массив<число> a=[1]\nb=a\nb[0]="x"'),/Ожидался тип/);assert.throws(()=>run('массив<массив<число>> a=[[1],[2]]\na[0][0]="x"'),/Ожидался тип/);assert.throws(()=>run('массив<число> a=[]\nмассив<строка> b=a'),/Несовместимые типы/)});
test('async functions return typed values, await other tasks and keep independent scopes',()=>{let r=run(`асинхронная функция позже(число n): число
 ждать(0.1)
 верни n * 2
конец
асинхронная функция цепочка(): число
 локально a = позже(4)
 локально результат = ожидай(a)
 число второй = ожидай(позже(3))
 верни результат + второй
конец
а = цепочка()
б = позже(5)`);assert.equal(r.globals.а.готово,false);for(let i=0;i<5;i++)r.frame(.1);assert.equal(r.globals.а.результат,14);assert.equal(r.globals.б.результат,10);assert.equal(r.pending,0);assert.equal(Object.isFrozen(r.globals.а),true)});
test('async errors are catchable; cancellation wakes waiters; siblings survive',()=>{let errors=[],r=Liter.runtime({}, {onError:e=>errors.push(e.message)});r.start(Liter.compile(`асинхронная функция ошибка(): число
 ждать(0.1)
 верни "строка"
конец
асинхронная функция долго()
 ждать(100)
 верни 5
конец
поймано = ""
отмена = ""
задача = долго()
при начало
 попробуй
  a = ожидай(ошибка())
 поймай e
  поймано = e
 конец
 попробуй
  a = ожидай(задача)
 поймай e
  отмена = e
 конец
конец`));r.frame(.1);r.frame(.1);assert.match(r.globals.поймано,/Ожидался тип/);assert.equal(r.globals.отмени_задачу(r.globals.задача),true);r.frame(.1);assert.match(r.globals.отмена,/отменена/);assert.equal(r.globals.задача.состояние,'отменена');assert.equal(r.pending,0);assert.deepEqual(errors,[])});
test('unhandled async errors report once; non-async functions cannot suspend',()=>{let errors=[],r=Liter.runtime({}, {onError:e=>errors.push(e.message)});r.start(Liter.compile('асинхронная функция f()\n ждать(0.1)\n x=1/0\nконец\nt=f()'));r.frame(.1);r.frame(.1);r.frame(.1);assert.equal(errors.length,1);assert.match(errors[0],/Деление/);assert.throws(()=>run('функция f()\n ждать(1)\nконец\nf()'),/Ожидание/);assert.throws(()=>run('асинхронная функция f()\n ждать(1)\nконец\nx=ожидай(f())'),/Ожидание/)});
test('anonymous functions capture lexical state; conditional branches are lazy',()=>{let r=run(`функция фабрика(n)
 верни функция(x) => x > 0 ? x + n : 0
конец
f=фабрика(5)
a=f(2)
b=f(-1)
c=да ? 7 : 1/0
d=нет ? 1/0 : да ? 9 : 0
z=функция() => 3
v=z()`);assert.equal(r.globals.a,7);assert.equal(r.globals.b,0);assert.equal(r.globals.c,7);assert.equal(r.globals.d,9);assert.equal(r.globals.v,3);assert.throws(()=>Liter.compile('f=функция(a,a)=>a'),/параметры/)});
test('subscription tokens, payloads, once and unsubscription preserve legacy events',()=>{let r=run(`x=0
y=0
функция добавить(n)
 x+=n
конец
t=подпишись("a", добавить)
одно=подпишись("a", функция(n)=>добавить(n * 10), да)
при событие("a")
 y+=аргументы[0]
конец
вызови("a",2)
вызови("a",3)
снято=отпишись(t)
повтор=отпишись(t)
вызови("a",4)`);assert.equal(r.globals.x,25);assert.equal(r.globals.y,9);assert.equal(r.globals.снято,true);assert.equal(r.globals.повтор,false)});
test('queued async subscribers preserve order and remove queued work on unsubscribe',()=>{let calls=[],r=Liter.runtime({запиши:n=>calls.push(n)});r.start(Liter.compile(`асинхронная функция f(n)
 запиши(n)
 ждать(0.1)
 запиши(n * 10)
конец
очередь_события("a","очередь",4)
t=подпишись("a",f)
вызови("a",1)
вызови("a",2)
вызови("a",3)`));for(let i=0;i<8;i++)r.frame(.1);assert.deepEqual(calls,[1,10,2,20,3,30]);assert.equal(r.pending,0);r.globals.вызови('a',4);r.globals.вызови('a',5);r.globals.отпишись(r.globals.t);for(let i=0;i<4;i++)r.frame(.1);assert.deepEqual(calls,[1,10,2,20,3,30,4,40]);assert.equal(r.pending,0)});
test('parallel event policy and bounded queue reject overflow without hanging',()=>{let r=run(`x=0
асинхронная функция f(n)
 ждать(0.1)
 x+=n
конец
очередь_события("p","параллельно")
подпишись("p",f)
вызови("p",1)
вызови("p",2)`);r.frame(.1);r.frame(.1);assert.equal(r.globals.x,3);r.globals.очередь_события('p','очередь',1);r.globals.вызови('p',3);r.globals.вызови('p',4);assert.throws(()=>r.globals.вызови('p',5),/Переполнение/);for(let i=0;i<5;i++)r.frame(.1);assert.equal(r.globals.x,10);r.dispose();assert.equal(r.pending,0)});
test('LANG-05: explicit templates evaluate Liter expressions in scope and leave ordinary JSON alone',()=>{
 const rt=run(`функция очки(x)
  верни ф"{{итог}} {x + 1}, { {"a": [2, 4]}["a"][1]}, {да}, {пусто}"
 конец
 json = '{"опыт": "{x}"}'
 x = очки(8)
 nested = ф'[{ф"тест {2}"}]'
 data = ф"{[1, {а: нет}]}"
 фаза = 'Старт'
 title = ф"{фаза}! {0 ? 'да' : 'нет'}"`);
 assert.equal(rt.globals.json,'{"опыт": "{x}"}');
 assert.equal(rt.globals.nested,'[тест 2]');
 assert.equal(rt.globals.x,'{итог} 9, 4, да, пусто');
 assert.equal(rt.globals.data,'[1, {"а": нет}]');assert.equal(rt.globals.title,'Старт! нет');
});
test('LANG-05: error locations, unbalanced delimiters and cyclic collections',()=>{
 for(const code of ['ф"{1 + }"','ф"х}"','ф"{}"','ф"{2"'])assert.throws(()=>Liter.compile('x=0\nx='+code),/Строка 2/);
 assert.throws(()=>run('x=1\ny=ф"{неизвестное}"'),/Строка 2:.*неизвестное/);
 assert.throws(()=>run('a=[0]\na[0]=a\nx=ф"{a}"'),/Циклическое значение/);
});
test('LANG-04: one-line and block conditions, simultaneous addresses and side effects',()=>{
 const r=run(`a = 2
 b = 3
 a,b = b,a
 list = [4,5]
 i = 0
 i,list[i] = 1,9
 если да ? нет : да: a = -1
 если {"a": a}["a"] == 3: если да: b += 4
 если b == 6:
  b %= 4
 конец
 calls=0
 функция next()
  calls++
  верни calls
 конец
 a,b=next(),next()
 константа fixed=100
 msg=""
 попробуй
  a,fixed=10,0
 поймай e
  msg=e
 конец`);
 assert.equal(r.globals.a,1);assert.equal(r.globals.b,2);
 assert.equal(r.globals.calls,2);assert.deepEqual(r.globals.list,[9,5]);
 assert.match(r.globals.msg,/Константу/);
 for(const source of ['x=1++','x=++y','x,y=1','x,y+=1,2','если да:'])assert.throws(()=>Liter.compile(source));
 const trace=run('x=1\ny=2\nx,y=y,x\nесли x==2: y++\nесли нет: y--');
 assert.equal(trace.globals.x,2);assert.equal(trace.globals.y,2);
});

test('LANG-10 dispatches by priority, preserves equal-order subscriptions and queued events across a breakpoint',()=>{
 const calls=[],errors=[];
 let armed=false;
 const rt=Liter.runtime({запиши:(value)=>calls.push(value)},{
  debug:line=>armed&&line===8,onError:error=>errors.push(error.message)
 });
 rt.start(Liter.compile(`функция высокий(число n)
 запиши(n*10+1)
конец
функция низкий(число n)
 запиши(n*10+4)
конец
при событие("ход")
 запиши(аргументы[0]*10+2)
конец
т=подпишись("ход", низкий, нет, -8)
подпишись("ход", высокий, да, 8)
подпишись("ход", функция(n)=>запиши(n*10+3))`));
 armed=true; rt.globals.вызови('ход',1);
 assert.equal(rt.paused,true);assert.deepEqual(calls,[11]);
 rt.globals.вызови('ход',2);rt.globals.вызови('ход',3);
 assert.equal(rt.globals.отпишись(rt.globals.т),true);
 armed=false;rt.debugContinue();rt.frame(.02);
 assert.deepEqual(calls,[11,12,13,22,23,32,33]);assert.deepEqual(errors,[]);
 assert.equal(rt.pending,0);
 assert.throws(()=>rt.globals.подпишись('ход',()=>{},false,0.5),/Приоритет/);
 rt.globals.подпишись('тип',rt.globals.высокий);
 rt.globals.вызови('тип','строка');assert.match(errors[0],/Ожидался тип/);
 rt.dispose();
});
test('LANG-08 timeouts run on frame time, leave shared work alive and preserve later errors',()=>{
 const errors=[], rt=Liter.runtime({}, {onError:error=>errors.push(error.message)});
 rt.start(Liter.compile(`асинхронная функция работа()
 ждать(0.3)
 верни 51
конец
асинхронная функция ждать_ответ(з, время)
 попробуй
  верни ожидай(з, время)
 поймай ошибка
  верни ошибка
 конец
конец
асинхронная функция отказ()
 ждать(0.3)
 верни 1/0
конец
з=работа()
быстро=ждать_ответ(з,0.1)
позже=ждать_ответ(з,1)
сразу=ждать_ответ(з,0)
плохое=ждать_ответ(з,-1)
отказавшая=отказ()
отказ_время=ждать_ответ(отказавшая,0.1)`));
 const g=rt.globals;
 assert.match(g.сразу.результат,/Истекло время/);assert.match(g.плохое.результат,/Таймаут/);
 rt.frame(0);assert.equal(g.быстро.готово,false);
 rt.frame(.1);assert.match(g.быстро.результат,/Истекло время/);
 assert.equal(g.з.готово,false);rt.frame(.21);rt.frame(.01);
 assert.equal(g.позже.результат,51);assert.equal(g.ждать_ответ(g.з,0).результат,51);
 assert.equal(errors.length,1);assert.match(errors[0],/Деление/);rt.dispose();
});
test('predicate failures re-enter their suspended Liter try/catch and propagate through await',()=>{
 const r=run(`делитель=1
асинхронная функция проверка()
 попробуй
  ждать_пока(1/делитель>2)
 поймай причина
  верни причина
 конец
конец
асинхронная функция без_обработки()
 ждать_пока(1/делитель>2)
конец
асинхронная функция получить(з)
 попробуй
  верни ожидай(з)
 поймай причина
  верни причина
 конец
конец
а=проверка()
б=получить(без_обработки())
делитель=0`);
 r.frame(.02);r.frame(.02);
 assert.match(r.globals.а.результат,/Деление/);assert.match(r.globals.б.результат,/Деление/);assert.equal(r.pending,0);
});
