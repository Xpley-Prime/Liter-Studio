const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const source=[...new Set(['const Liter=(()=>{','const LiterIntelligence17='].map(key=>scripts.find(s=>s.includes(key))))].join('\n');
const I=new Function(source+';return LiterIntelligence17;')();
const check=s=>I.checkTypes(s,'датчик.ter');
test('finds typed globals, fields including inherited fields, indexed writes, parameters and return values before running',()=>{
 const script=`глобально число счёт=0
счёт="сбой"
класс Датчик
 число давление=1
 функция задать(число x): число
  сам.давление="нет"
  верни "ошибка"
 конец
конец
класс Резерв наследует Датчик
 масса=1
конец
прибор=Резерв()
прибор.давление="нет"
прибор.задать("один")
массив<число> значения=[1,2]
значения[0]="строка"
массив<число> неверные=[1,"нет"]
`;
 const issues=check(script);assert.deepEqual(issues.map(d=>d.line),[2,6,7,14,15,17,18]);assert.ok(issues.every(d=>d.file==='датчик.ter'&&d.kind==='тип'));
});
test('dynamic values may change type, nullable and uncertain input are accepted, static analysis never runs project code',()=>{
 const issues=check(`данные=1
данные="новое"
строка название=данные
строка? выбор=пусто
функция значение(а)
 верни а
конец
число ответ=значение(1)
попробуй
 выбросить("не должно выполняться")
наконец
 пиши "не должно выполняться"
конец
`);assert.deepEqual(issues,[]);
 assert.equal(check('число x=1\nx=\n')[0].kind,'синтаксис');
});
test('default arguments and overloads are checked without guessing between candidates',()=>{
 const d=check(`функция счёт(число n="восемь"): число
 верни n
конец
перегрузка функция вид(число n): строка
 верни "счёт"
конец
перегрузка функция вид(строка n): строка
 верни n
конец
строка a=вид("один")
строка b=вид(2)
число c=вид("два")`);
 assert.deepEqual(d.map(x=>x.line),[1,12]);
});
test('follows exported constructors, aliases and function signatures without checking private names as APIs',()=>{
 const modules=new Map([['lib.ter',`экспорт класс Образец
 число код=3
конец
экспорт функция метка(строка имя): строка
 верни имя
конец`]]);
 const src='импорт "lib.ter" как склад\nиз "lib.ter" импорт метка как имя\no=склад.Образец()\no.код="битый"\nимя(3)\nчисло a=склад.метка("ok")';
 assert.deepEqual(I.checkTypes(src,'главная.ter',{modules}).map(d=>d.line),[4,5,6]);
 const nested=new Map([['склад/класс.ter',modules.get('lib.ter')]]);
 const relative='из "./класс.ter" импорт метка как имя\nимя(3)';
 assert.deepEqual(I.checkTypes(relative,'склад/смена.ter',{modules:nested}).map(d=>d.line),[2]);
});
test('merging control flow retains only certain types and a new local may shadow a typed outer variable',()=>{
 const src=`число x=2
функция f(условие)
 локально x="локальная строка"
 если условие
  ответ="да"
 иначе
  ответ="нет"
 конец
 число неверно=ответ
 если условие
  y="строка"
 иначе
  y=5
 конец
 число возможно=y
конец`;
 assert.deepEqual(check(src).map(d=>d.line),[9]);
});
