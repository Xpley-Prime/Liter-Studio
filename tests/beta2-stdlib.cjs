const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),lo=html.indexOf('const Liter=(()=>{'),hi=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",lo),Liter=new Function(html.slice(lo,hi)+';return Liter;')();
function run(code,options={},builtins={}){let r=Liter.runtime(builtins,options);r.start(Liter.compile(code));return r}
const plain=v=>JSON.parse(JSON.stringify(v)),eq=(a,b)=>assert.deepEqual(plain(a),b),near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,a+' != '+b);
test('degree math, row-major matrix creation, transpose/multiply/inverse and vector rotations',()=>{
 let g=run('а=матрица([[4,7],[2,6]])\nб=обратная_матрица(а)\nед=умножь_матрицы(а,б)\nдет=определитель(а)\nт=транспонируй_матрицу(а)\nв=матрица_вектор(матрица_поворота(вектор3(0,1,0),90),вектор3(1,0,0))\nугол=угол_векторов(вектор2(1,0),вектор2(0,1))\nзначения_углов=[тангенс(45),арксинус(.5),арккосинус(0),арктангенс(1,1)]').globals;
 near(g.дет,10);near(g.ед[0][0],1);near(g.ед[0][1],0);near(g.ед[1][0],0);near(g.ед[1][1],1);eq(g.т,[[4,2],[7,6]]);
 near(g.в.х,0);near(g.в.у,0);near(g.в.з,-1);near(g.угол,90);g.значения_углов.forEach((v,i)=>near(v,[1,30,90,45][i]));
 eq(run('е=единичная_матрица(3)').globals.е,[[1,0,0],[0,1,0],[0,0,1]]);
 const extra=run('а=[логарифм(8,2),экспонента(0),знак(-9),смешай(1,3,.25),плавный_шаг(0,10,5),расстояние_векторов(вектор2(0,0),вектор2(3,4))]').globals.а;eq(extra,[3,1,-1,1.5,.5,5]);
 assert.throws(()=>run('а=обратная_матрица([[1,2],[2,4]])'),/Вырожденная/);assert.throws(()=>run('а=матрица([[1],[2,3]])'),/прямоугольной/);assert.throws(()=>run('а=тангенс(90)'),/не определён/);
});
test('Unicode code points, negative bounds, case, normalization, literal replacements and formatting',()=>{
 let src='т="А😀Бе́"\nед=длина_строки(т)\nчасть=срез(т,1,-1)\nпоследний=срез(т,-1)\nнашёл=найди(т,"Б")\nнету=найди(т,"Я")\nзнаки=символы("А😀Б")\nнорм=нормализуй_строку("е́")\nверх=верхний_регистр("ёж")\nниз=нижний_регистр("ЁЖ")\nслова=раздели_строку("а|б|","|")\nсклейка=соедини_строки(слова,";")\nзамена=замени_строку("а.а.","а.","X")\nшаблон=формат("{{{0}}} {1:.2f}","Урон",12.3456)\nпорядок=сортируй(["😀","\\uE000","А"])';
 // The lexer supports literal Unicode characters, not JS-style Unicode escapes in a normal string.
 src=src.replace('\\uE000','\uE000');
 let g=run(src).globals;assert.equal(g.ед,5);assert.equal(g.часть,'😀Бе');assert.equal(g.последний,'́');assert.equal(g.нашёл,2);assert.equal(g.нету,-1);eq(g.знаки,['А','😀','Б']);assert.equal(g.норм,'е́'.normalize('NFC'));assert.equal(g.верх,'ЁЖ');assert.equal(g.низ,'ёж');eq(g.слова,['а','б','']);assert.equal(g.склейка,'а;б;');assert.equal(g.замена,'XX');assert.equal(g.шаблон,'{Урон} 12.35');eq(g.порядок,['А','\uE000','😀']);
 assert.throws(()=>run('а=формат("{1}",1)'),/заполнитель/);assert.throws(()=>run('а=срез([1],.5)'),/индекс/);
});
test('higher-order synchronous callbacks: map/filter/reduce/find, stable sort and shallow copy',()=>{
 let g=run('функция удвой(x,i)\n верни x*2+i\nконец\nфункция нечёт(x,i)\n верни x%2==1\nконец\nфункция сумма(s,x,i)\n верни s+x\nконец\nфункция сравни(a,b)\n верни a.урон-b.урон\nконец\nданные=[3,2,3,1]\nкарта=отобрази(данные,удвой)\nфильтр=фильтруй(данные,нечёт)\nпервый=найди_если(данные,нечёт)\nитог=сверни(данные,сумма,10)\nсорт=сортируй(данные)\nобрат=сортируй(данные,пусто,да)\nоружие=[{"урон":3,"имя":"А"},{"урон":2,"имя":"Б"},{"урон":3,"имя":"В"}]\nсписок=сортируй(оружие,сравни)\nсписок[1].имя="Изменено"\nсрезанный=срез(данные,-3,-1)\nпустой=срез(данные,4)\nесть=содержит(данные,3)').globals;
 eq(g.карта,[6,5,8,5]);eq(g.фильтр,[3,3,1]);assert.equal(g.первый,3);assert.equal(g.итог,19);eq(g.сорт,[1,2,3,3]);eq(g.обрат,[3,3,2,1]);eq(g.данные,[3,2,3,1]);eq(g.список.map(x=>x.имя),['Б','Изменено','В']);assert.equal(g.оружие[0].имя,'Изменено');eq(g.срезанный,[2,3]);eq(g.пустой,[]);assert.equal(g.есть,true);
 assert.throws(()=>run('функция f(x)\n верни 1\nконец\nа=фильтруй([1],f)'),/Фильтр должен/);assert.throws(()=>run('а=сортируй([1,"а"])'),/одного типа/);
 assert.throws(()=>run('асинхронная функция f(x)\n верни x\nконец\nа=отобрази([1],f)'),/синхронн|Асинхронный/);
});
test('JSON roundtrip uses mutable null-prototype dictionaries, bounded copying and prototype guards',()=>{
 let g=run('данные={"еда":[1,2],"уровень":3,"вектор":вектор3(1,2,3)}\nкопия=копия_данных(данные)\nкопия.еда[0]=9\nстр= json_строка(данные)\nзапись=прочитай_json(стр)\nзапись.новый=да\nсписок=пары(запись)\nналичие=содержит(запись,"новый")').globals;
 assert.equal(g.данные.еда[0],1);assert.equal(g.копия.еда[0],9);assert.equal(g.копия.вектор.__вектор10,3);assert.equal(Object.getPrototypeOf(g.запись),null);assert.equal(g.запись.новый,true);eq(g.запись.вектор,{х:1,у:2,з:3});assert.ok(g.наличие);
 assert.throws(()=>run('а=прочитай_json('+JSON.stringify('{"__proto__":{"взлом":1}}')+')'),/Недоступное свойство/);
 assert.throws(()=>run('а=прочитай_json("1e400")'),/конечное/);
 assert.throws(()=>run('а={}\nа.цикл=а\nб=json_строка(а)'),/не сериализуемы/);
 assert.throws(()=>run('а=генератор_случая(1)\nб=json_строка(а)'),/не сериализуемы/);
});
test('CSV handles quoted separators, escaped quotes, multiline, BOM and trailing empty cell',()=>{
 const csv='\uFEFFимя,описание,цена\r\n"Меч, сталь","строка ""1""\nстрока 2",12\r\nЗелье,обычное,';
 let g=run('таб=прочитай_csv('+JSON.stringify(csv)+')\nтекст_csv=csv_строка(таб)\nкопия=прочитай_csv(текст_csv)\nдругая=прочитай_csv("а;б\\nв;г",";")').globals;
 eq(g.таб,[['имя','описание','цена'],['Меч, сталь','строка "1"\nстрока 2','12'],['Зелье','обычное','']]);eq(g.копия,plain(g.таб));eq(g.другая,[['а','б'],['в','г']]);assert.ok(g.текст_csv.includes('""1""'));
 assert.throws(()=>run('а=прочитай_csv('+JSON.stringify('"abc')+')'),/незакрытое/);assert.throws(()=>run('а=прочитай_csv('+JSON.stringify('"a"x,b')+')'),/после закрывающей/);
});
test('independent seeded RNG, reseed, uniform inclusive bounds, UTC calendar and monotonic clock',()=>{
 let g=run('а=генератор_случая("Мир")\nб=генератор_случая("Мир")\nв=генератор_случая(123)\nпервый=[случайное_из(а),случай_из(а,-10,10),случайное_из(а)]\nдругой=случайное_из(в)\nвторой=[случайное_из(б),случай_из(б,-10,10),случайное_из(б)]\nсброс_генератора(а,"Мир")\nснова=случайное_из(а)\nфикс=случай_из(в,7,7)\nдата=дата_время(0)\niso=дата_iso(0)\nсек=прочитай_дату("2024-02-29T12:34:56.123Z")\nначало=монотонное_время()\nреальное=календарное_время()').globals;
 eq(g.первый,plain(g.второй));assert.equal(g.снова,g.первый[0]);assert.ok(g.первый[0]>=0&&g.первый[0]<1&&g.первый[1]>=-10&&g.первый[1]<=10);assert.equal(g.фикс,7);assert.equal(g.дата.год,1970);assert.equal(g.дата.день_недели,4);assert.equal(g.iso,'1970-01-01T00:00:00.000Z');near(g.сек,Date.parse('2024-02-29T12:34:56.123Z')/1000);assert.ok(g.начало>=0&&Math.abs(g.реальное-Date.now()/1000)<5);
 assert.throws(()=>run('а=прочитай_дату("2025-02-29T00:00:00Z")'),/календарная дата/);assert.throws(()=>run('а=случай_из(генератор_случая(1),5,4)'),/Диапазон/);
});
test('debugger enters a synchronous collection callback without losing the outer map',()=>{
 const r=run('функция f(x,i)\n локально y=x+i\n верни y*2\nконец\nответ=отобрази([1,2],f)',{debug:n=>n===2});
 assert.equal(r.paused,true);assert.equal(r.globals.ответ,undefined);r.debugContinue();assert.equal(r.paused,true);r.debugContinue();assert.equal(r.paused,false);eq(r.globals.ответ,[2,6]);
});

