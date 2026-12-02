const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),start=html.indexOf('const Liter=(()=>{'),end=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",start),Liter=new Function(html.slice(start,end)+';return Liter;')();function run(s,options={}){let r=Liter.runtime({},options);r.start(Liter.compile(s));return r}
test('explicit overloads select by type and arity; legacy redefinition still replaces',()=>{let r=run(`перегрузка функция f(число n): число
 верни n * 2
конец
перегрузка функция f(строка s): строка
 верни s + "!"
конец
перегрузка функция f(число n, число b = 3): число
 верни n + b
конец
a=f(2)
b=f("да")
c=f(2,7)
функция g()
 верни 1
конец
функция g()
 верни 2
конец
d=g()`);assert.equal(r.globals.a,4);assert.equal(r.globals.b,'да!');assert.equal(r.globals.c,9);assert.equal(r.globals.d,2);assert.throws(()=>r.globals.f(true),/подходящей перегрузки/);assert.throws(()=>run('перегрузка функция f(x)\nконец\nперегрузка функция f(y)\nконец'),/Повтор сигнатуры/)});
test('modules isolate globals, cache initialization, export live bindings and classes',()=>{let calls=0,r=Liter.runtime({отметь:()=>calls++},{filename:'main.ter',modules:{'lib/state.ter':`отметь()
секрет=9
экспорт число x=1
экспорт функция прибавить()
 глобально x=x+1
 верни x
конец
экспорт класс Герой
 здоровье=10
конец`,'lib/reexport.ter':'из "./state.ter" импорт прибавить\nэкспорт прибавить'}});r.start(Liter.compile(`секрет=123
x=100
импорт "lib/state.ter" как state
из "lib/state.ter" импорт x как imported, Герой
из "lib/reexport.ter" импорт прибавить
y=прибавить()
z=imported
герой=Герой()`));assert.equal(calls,1);assert.equal(r.globals.x,100);assert.equal(r.globals.секрет,123);assert.equal(r.globals.y,2);assert.equal(r.globals.z,2);assert.equal(r.globals.герой.здоровье,10);assert.equal(Object.hasOwn(r.globals.state,'секрет'),false);assert.equal(Object.isFrozen(r.globals.state),true)});
test('modules reject cycles, escapes, private names and imported writes with file diagnostics',()=>{function check(source,modules){return run(source,{modules,filename:'main.ter'})}assert.throws(()=>check('импорт "a" как a',{a:'импорт "b" как b',b:'импорт "a" как a'}),/Циклический/);assert.throws(()=>check('импорт "../outside" как x',{}),/вне проекта/);assert.throws(()=>check('из "a" импорт secret',{a:'secret=1'}),/не экспортирует/);assert.throws(()=>check('из "a" импорт x\nx=2',{a:'экспорт x=1'}),/Константу/);try{check('импорт "bad" как b',{bad:'x=1\ny=1/0'});assert.fail('expected error')}catch(e){assert.equal(e.file,'bad');assert.equal(e.line,2)}});
test('namespaces expose own bindings and preserve outer state',()=>{let r=run(`x=10
пространство Игра
 x=1
 функция шаг()
  x+=1
  верни x
 конец
конец
y=Игра.шаг()`);assert.equal(r.globals.x,10);assert.equal(r.globals.y,2);assert.equal(r.globals.Игра.x,2)});

test('failed module initialization rolls back scheduled handlers and dependency cache',()=>{let hits=[],r=Liter.runtime({запиши:n=>hits.push(n)},{modules:{dep:'кадр\n запиши(1)\nконец\nпри событие("ping")\n запиши(2)\nконец',bad:'импорт "dep" как d\nасинхронная функция pending()\n ждать(10)\nконец\nt=pending()\nx=1/0'}});r.start(Liter.compile('попробуй\n импорт "bad" как b\nпоймай e\n ошибка=e\nконец\nимпорт "dep" как d'));assert.equal(r.pending,0);r.frame(.1);r.globals.вызови('ping');assert.deepEqual(hits,[1,2]);});

test('failed module does not leak deferred async error reports',()=>{let errors=[],r=Liter.runtime({}, {onError:e=>errors.push(e.message),modules:{bad:'асинхронная функция f()\n x=1/0\nконец\nt=f()\ny=1/0'}});r.start(Liter.compile('ошибка=""\nпопробуй\n импорт "bad" как b\nпоймай e\n ошибка=e\nконец'));r.frame(.1);assert.deepEqual(errors,[]);assert.match(r.globals.ошибка,/Деление/)});
test('LANG-07: independent private names in sibling modules, repeated import, project-scoped cache and original source locations',()=>{
 let initializations=0;
 const modules={'zones/a.ter':'отметь()\nсекрет=7\nэкспорт функция прочти()\n верни секрет\nконец',
  'zones/b.ter':'отметь()\nсекрет=9\nэкспорт функция прочти()\n верни секрет\nконец\nэкспорт функция сбой()\n верни 1/0\nконец'};
 const main='импорт "zones/a.ter" как а\nиз "zones/a.ter" импорт прочти как снова\nимпорт "zones/b.ter" как б\nитог=[а.прочти(),снова(),б.прочти()]';
 for(let i=1;i<=2;i++){
  const r=Liter.runtime({отметь:()=>initializations++},{modules,filename:'main.ter'});
  r.start(Liter.compile(main,'main.ter'));assert.deepEqual(r.globals.итог,[7,7,9]);assert.equal(initializations,2*i);
  assert.throws(()=>r.globals.б.сбой(),e=>e.file==='zones/b.ter'&&e.line===7);
 }
});
