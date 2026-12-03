const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const start=html.indexOf('const Liter=(()=>{'),end=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",start);
const Liter=new Function(html.slice(start,end)+';return Liter;')();
const source=`класс Счёт
 закрытый число баланс=0
 закрытый список=[1]
 закрытый статический число открыто=0
 закрытый функция пересчёт(число сумма)
  сам.баланс+=сумма
 конец
 функция создай(число начало=1)
  сам.баланс=начало
  Счёт.открыто+=1
 конец
 свойство остаток(): число
  верни сам.баланс
 конец
 свойство остаток(число сумма)
  если сумма<0
   выбросить("сумма ниже нуля")
  конец
  сам.пересчёт(сумма-сам.баланс)
 конец
 статический свойство количество(): число
  верни Счёт.открыто
 конец
 функция запись(число значение)
  сам.список[0]=значение
 конец
 функция чтение()
  верни сам.список[0]
 конец
 функция сравни(другой)
  верни сам.баланс-другой.баланс
 конец
конец
класс Премиум наследует Счёт
 закрытый число баланс=45
 функция свой_баланс()
  верни сам.баланс
 конец
конец
а=Премиум(10)
б=Счёт(4)
`;
function run(code){const r=Liter.runtime();r.start(Liter.compile(code));return r}
test('typed properties, private storage per class and instance, inherited constructor and private static field',()=>{
 const r=run(source+`а.остаток+=7
а.запись(23)
итог=[а.остаток,а.свой_баланс(),а.сравни(б),а.чтение(),б.чтение(),Счёт.количество]`);
 assert.deepEqual(r.globals.итог,[17,45,13,23,1,2]);
 for(const name of ['баланс','список','пересчёт'])assert.equal(Object.hasOwn(r.globals.а,name),false);
 assert.equal(Object.hasOwn(r.globals.Счёт,'открыто'),false);
});
test('external reads, writes and indexed access cannot reach private slots',()=>{
 for(const action of ['х=а.баланс','а["баланс"]=40','а.пересчёт(10)','Счёт.открыто=3']){
  assert.throws(()=>run(source+action),/Закрытый член/);
 }
 assert.throws(()=>run(source+'Счёт.количество=99'),/для чтения/);
 assert.throws(()=>run(source+'а.остаток="три"'),/тип|число/i);
 assert.throws(()=>run(source+'а.остаток=-1'),/сумма ниже нуля/);
});
test('getters stay lazy through inheritance and class declaration',()=>{
 const r=run(`вызовы=0
класс А
 статический свойство размер()
  вызовы+=1
  верни 8
 конец
 свойство длина()
  вызовы+=1
  верни 4
 конец
конец
класс Б наследует А
конец
б=Б()
до=вызовы
сумма=б.длина+Б.размер`);
 const display=Liter.debugValue(r.globals.б);assert.equal(display.длина,"[вычисляемое свойство]");assert.equal(r.globals.до,0);assert.equal(r.globals.сумма,12);assert.equal(r.globals.вызовы,2);
});
test('property signatures, duplicate accessors and visibility are validated at compilation',()=>{
 for(const members of ['свойство x(a,b)\nконец','закрытый функция создай()\nконец','свойство x()\nконец\nсвойство x()\nконец','закрытый x=2\nx=3']){
  assert.throws(()=>Liter.compile('класс А\n'+members+'\nконец'));
 }
});

test('module consumers and editor diagnostics respect lexical visibility and property setters',()=>{
 const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 const bundle=[...new Set(['const Liter=(()=>{','const LiterIntelligence17='].map(k=>scripts.find(s=>s.includes(k))))].join('\n');
 const I=new Function(bundle+';return LiterIntelligence17;')();
 const code=source+'поле=б.баланс\nб.остаток="нет"\nСчёт.количество=8';
 const issues=I.checkTypes(code,'счёт.ter');
 assert.equal(issues.length,3,JSON.stringify(issues));
 assert.ok(issues.some(i=>i.message.includes('Закрытый')));
 assert.ok(issues.some(i=>i.message.includes('чтения')));
 assert.ok(issues.some(i=>i.message.includes('число')));
 const completion=I.complete(source+'ответ=а.',(source+'ответ=а.').length,{}).items.map(v=>v.n);
 assert.ok(completion.includes('остаток'),JSON.stringify(completion));
 for(const name of ['баланс','список','пересчёт','открыто'])assert.ok(!completion.includes(name));
});
test('a rejected multiple assignment cannot partially mutate ordinary fields before an accessor',()=>{
 const r=run(source+`контроль=9
попробуй
 контроль,а.остаток=4,-1
поймай причина
 глобально сообщение=причина
конец`);
 assert.equal(r.globals.контроль,9);assert.equal(r.globals.а.остаток,10);
});
test('a derived method cannot read a private parent slot; a closure defined by its owner retains access',()=>{
 const r=run(`класс А
 закрытый число ключ=41
 функция выдать()
  верни функция(x)=>сам.ключ+x
 конец
конец
класс Б наследует А
 функция прочитать()
  верни сам.ключ
 конец
конец
б=Б()
вызов=б.выдать()
значение=вызов(1)
попробуй
 б.прочитать()
поймай причина
 глобально сообщение=причина
конец`);
 assert.equal(r.globals.значение,42);
 assert.match(r.globals.сообщение,/Закрытый/);
});

test('private static method, awaited class method and public callback keep the defining class scope',()=>{
 const r=run(`класс Блок
 закрытый число запас=7
 статический закрытый функция надбавка()
  верни 3
 конец
 асинхронная функция вычислить()
  ждать(0)
  верни сам.запас+Блок.надбавка()
 конец
конец
элемент=Блок()
запрос=элемент.вычислить()
при начало
 глобально ответ=ожидай(запрос)
конец`);
 for(let i=0;i<5;i++)r.frame(.016);
 assert.equal(r.globals.ответ,10);
 assert.equal(Object.hasOwn(r.globals.Блок,'надбавка'),false);
});
