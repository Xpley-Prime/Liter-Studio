const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),start=html.indexOf('const Liter=(()=>{'),end=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",start);
const Liter=new Function(html.slice(start,end)+';return Liter;')();
function game(source){
 const log=[],errors=[],rt=Liter.runtime({отметь:v=>log.push(v)},{filename:'пост.ter',onError:e=>errors.push(e)});
 rt.start(Liter.compile(source,'пост.ter'));return {log,errors,rt};
}
test('structured errors retain module location, cause and call stack; catch strings still work',()=>{
 const m='экспорт функция вызвать()\n выбросить("линия занята", "нет сигнала")\nконец';
 const rt=Liter.runtime({},{filename:'игра.ter',modules:new Map([['связь.ter',m]])});
 rt.start(Liter.compile(`импорт "связь.ter" как связь
результат=пусто
старое=""
попробуй
 попробуй
  связь.вызвать()
 поймай подробно подробность
  выбросить("вызов прерван", подробность)
 конец
поймай подробно ответ
 результат=ответ
конец
попробуй
 выбросить(результат)
поймай строка_ошибки
 старое=строка_ошибки
конец`,'игра.ter'));
 const e=rt.globals.результат;assert.equal(e.тип,'выполнение');assert.equal(e.файл,'игра.ter');assert.equal(e.строка,8);
 assert.equal(e.причина.файл,'связь.ter');assert.equal(e.причина.строка,2);assert.equal(e.причина.причина.сообщение,'нет сигнала');
 assert.ok(e.причина.стек.length>=2);assert.match(rt.globals.старое,/Строка 8: вызов прерван/);
 assert.throws(()=>Liter.compile('попробуй\nнаконец 12\nконец','битая.ter'),err=>err.kind35==='компиляция'&&err.file==='битая.ter'&&err.line===2);
});
test('finally runs on return, break, continue, caught and uncaught errors, in nesting order',()=>{
 const g=game(`функция выйти()
 попробуй
  попробуй
   верни 17
  наконец
   отметь(1)
  конец
 наконец
  отметь(2)
 конец
конец
результат=выйти()
i=0
пока i<3
 i+=1
 попробуй
  если i==1
   продолжи
  конец
  прерви
 наконец
  отметь(i+10)
 конец
конец
попробуй
 попробуй
  выбросить("А")
 поймай e
  выбросить("Б")
 наконец
  отметь(3)
 конец
поймай e
 отметь(e)
наконец
 отметь(4)
конец`);
 assert.equal(g.rt.globals.результат,17);assert.deepEqual(g.log.slice(0,5),[1,2,11,12,3]);assert.match(g.log[5],/Б/);assert.equal(g.log[6],4);
});
test('explicit cancellation waits for an asynchronous finalizer once; joined task observes cancellation',()=>{
 const g=game(`асинхронная функция загрузка()
 попробуй
  ждать(100)
 наконец
  отметь(1)
  ждать(0.05)
  отметь(2)
 конец
конец
при "событие:наблюдать"
 попробуй
  x=ожидай(з)
 поймай подробно причина
  отметь(причина.тип)
 конец
конец
з=загрузка()
вызови("наблюдать")`);
 const api=g.rt.globals;assert.equal(api.отмени_задачу(api.з),true);assert.equal(api.отмени_задачу(api.з),false);assert.equal(api.з.готово,false);
 assert.deepEqual(g.log,[1]);g.rt.frame(.06);g.rt.frame(.01);assert.deepEqual(g.log,[1,2,'отмена']);assert.equal(g.rt.pending,0);assert.equal(api.з.состояние,'отменена');assert.deepEqual(g.errors,[]);
});
test('teardown executes synchronous finalizers and a broken cleanup cannot strand other tasks',()=>{
 const g=game(`асинхронная функция работа(n)
 попробуй
  ждать(100)
 наконец
  отметь(n)
  если n==1
   выбросить("нельзя закрыть")
  конец
 конец
конец
а=работа(1)
б=работа(2)`);
 g.rt.dispose();assert.deepEqual(g.log,[1,2]);assert.equal(g.rt.pending,0);assert.equal(g.errors.length,1);assert.match(g.errors[0].message,/нельзя закрыть/);
});
test('async errors after suspension retain the creation stack, the error record and finalizer failures',()=>{
 const g=game(`асинхронная функция приём()
 попробуй
  ждать(0.01)
 наконец
  выбросить("нет ответа")
 конец
конец
функция начать()
 верни приём()
конец
з=начать()`);
 g.rt.frame(.02);const h=g.rt.globals.з,e=h.подробности;assert.equal(h.состояние,'ошибка');assert.equal(e.строка,5);assert.equal(e.файл,'пост.ter');
 assert.ok(e.стек.some(v=>v.имя==='начать'));assert.match(h.ошибка,/нет ответа/);g.rt.frame(.02);assert.deepEqual(g.errors,[]);
});
test('cancelling during an already waiting finalizer completes it without entering the subsequent body',()=>{
 const g=game(`асинхронная функция цикл()
 попробуй
  отметь(1)
 наконец
  ждать(0.05)
  отметь(2)
 конец
 отметь(3)
конец
з=цикл()`);
 const a=g.rt.globals;assert.equal(a.отмени_задачу(a.з),true);g.rt.frame(.1);assert.deepEqual(g.log,[1,2]);assert.equal(a.з.состояние,'отменена');
});
test('forced teardown reports a forbidden wait, closes outer handlers and leaves no runnable tasks',()=>{
 const g=game(`асинхронная функция цикл()
 попробуй
  попробуй
   ждать(100)
  наконец
   ждать(100)
   отметь(1)
  конец
 наконец
  отметь(2)
 конец
конец
з=цикл()`);
 g.rt.dispose();assert.deepEqual(g.log,[2]);assert.equal(g.rt.pending,0);assert.equal(g.errors.length,1);assert.match(g.errors[0].message,/Нельзя ждать/);
});
test('syntax errors in imported files remain distinct from runtime faults',()=>{
 const rt=Liter.runtime({},{modules:new Map([['поломка.ter','если да\n  пиши 1']])});
 rt.start(Liter.compile('детали=пусто\nпопробуй\n импорт "поломка.ter" как модуль\nпоймай подробно е\n детали=е\nконец','проверка.ter'));
 assert.equal(rt.globals.детали.тип,'компиляция');assert.equal(rt.globals.детали.файл,'поломка.ter');assert.ok(rt.globals.детали.строка>=1);
});
