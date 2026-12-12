const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const sources=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
const language=sources.find(source=>source.includes('const Liter=(()=>{'));
const intelligence=sources.find(source=>source.includes('const LiterIntelligence17='));
const I=new Function([...new Set([language,intelligence])].join('\n')+';return LiterIntelligence17;')();
const complete=(s,options={})=>{let cursor=s.indexOf('|');s=s.replace('|','');return I.complete(s,cursor,options).items};
test('completion resolves instance/inherited/static members without executing code',()=>{let s=`класс База
 здоровье=10
 функция лечить(число n)
  здоровье+=n
 конец
конец
класс Герой наследует База
 броня=2
 статический число предел=100
конец
герой=Герой()
пиши 1/0
герой.|`;let items=complete(s);assert.deepEqual(items.map(x=>x.n).sort(),['броня','здоровье','лечить']);assert.match(items.find(x=>x.n==='лечить').s,/число n/);assert.deepEqual(complete(s.replace('герой.|','Герой.|')).map(x=>x.n),['предел']);assert.deepEqual(complete(s.replace('герой.|','неизвестный.|')),[])});
test('completion respects function scope and resolves module exports',()=>{let s=`внешняя=1
функция работа(параметр)
 локально тайна=2
 та|
конец
`;assert.deepEqual(complete(s).map(x=>x.n),['тайна']);assert.deepEqual(complete(s.replace(' та|',' тайна').replace(/\n$/,'\nта|')).map(x=>x.n),[]);let modules=new Map([['lib.ter','скрыто=1\nэкспорт функция сумма(число a, число b)\n верни a+b\nконец']]);assert.deepEqual(complete('импорт "lib.ter" как модуль\nмодуль.|',{modules}).map(x=>x.n),['сумма']);assert.equal(complete('из "lib.ter" импорт сумма как сложить\nсл|',{modules})[0].file,'lib.ter')});
test('completion avoids comments/strings and indexes dictionary fields',()=>{assert.deepEqual(complete('x="гу|"',{docs:[{n:'гуи',s:'гуи()'}]}),[]);assert.deepEqual(complete('# гу|',{docs:[{n:'гуи',s:'гуи()'}]}),[]);assert.deepEqual(complete('данные={очки:1, имя:"А"}\nданные.|').map(x=>x.n).sort(),['имя','очки'])});
test('signature help tracks nested arguments without evaluating expressions',()=>{let s='функция сумма(число a, число b)\n верни a+b\nконец\nсумма([1, 2], ';let hint=I.signature(s,s.length);assert.equal(hint.argument,1);assert.equal(hint.params[1],'число b');let nested=s+'сумма(3, ';assert.equal(I.signature(nested,nested.length).argument,1);let quoted='сумма("a,b", ';assert.equal(I.signature(quoted,quoted.length,{docs:[{n:'сумма',s:'сумма(a, b)'}]}).argument,1)});

test('definition follows imported aliases; enum, constructor metadata and asset arguments',()=>{let modules=new Map([['lib.ter','экспорт функция f(x)\n верни x\nконец']]),s='из "lib.ter" импорт f как alias\nalias(1)';assert.deepEqual(I.definition(s,s.indexOf('alias(1)')+2,{modules}),{file:'lib.ter',line:1,name:'alias'});assert.deepEqual(complete('перечисление Цвет=["красный","синий"]\nЦвет.|').map(x=>x.n),['красный','синий']);assert.deepEqual(complete('o=куб("a")\no.|',{docs:[{n:'куб',s:'куб()',resultMembers:['х','у']}]}).map(x=>x.n).sort(),['у','х']);let asset=complete('аудио("sho|',{docs:[{n:'аудио',s:'аудио(файл)',assetArguments:{0:'audio'}}],assets:[{name:'shot.wav',kind:'audio'},{name:'short.png',kind:'image'}]});assert.deepEqual(asset.map(x=>x.n),['shot.wav']);});
test('multiple assignment contributes independently resolved names and fields to completion',()=>{
 const items=complete('a,b = {баллы:1}, {уровень:2}\nx=b.ур|');
 assert.ok(items.some(x=>x.n==='уровень'));
});

test('project references and rename follow module paths, keep strings, comments, aliases and unrelated fields',()=>{
 const mod='экспорт функция расчёт(x)\n верни x+1\nконец';
 const main='из "lib.ter" импорт расчёт\nзначение=расчёт(3) # расчёт\nстрока=ф"расчёт {расчёт(4)}"\nд={расчёт:5}\nx=д.расчёт';
 const files=new Map([['',main],['lib.ter',mod],['ui.ter','импорт "lib.ter" как ф\nx=ф.расчёт(1)'],['alias.ter','из "lib.ter" импорт расчёт как плюс\nx=плюс(4)'],['other.ter','расчёт=9']]);
 const r=I.references77(files,'',main.indexOf('расчёт(')+1,'итог');
 assert.equal(r.changes.size,4);assert.equal(r.hits.length,6);
 assert.ok(r.changes.get('').includes('ф"расчёт {итог(4)}"'));
 assert.ok(r.changes.get('').includes('# расчёт'));assert.ok(r.changes.get('').includes('д={расчёт:5}\nx=д.расчёт'));
 assert.ok(r.changes.get('alias.ter').endsWith('итог как плюс\nx=плюс(4)'));
 assert.throws(()=>I.references77(files,'',main.indexOf('расчёт('),'значение'),/уже используется/);
 files.set('lib.ter',mod+'\nфункция иная(расчёт)\n верни расчёт\nконец');
 assert.throws(()=>I.references77(files,'',main.indexOf('расчёт('),'итог'),/Вложенное/);
 assert.equal(files.get(''),main)
});
test('signature skips completed calls, handles nested multiline calls and invalidates edited sources',()=>{
 const full='функция расчёт(x,y)\n верни x+y\nконец\nответ=расчёт(\n 1,\n 2)';
 const a=I.signature(full,full.length-1);assert.equal(a.argument,1);
 const changed=full.replace('x,y','x,z');assert.match(I.signature(changed,changed.length-1).signature,/z/);
 assert.equal(I.signature(full,full.length),null);
});
