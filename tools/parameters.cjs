'use strict';
// Parse the existing Liter signature, not the minified JS parameter labels.
// Keep tuple notation and quoted separators intact.
function labels(signature,start){
 const fields=[];let depth=0,quote='',field='';
 for(let i=start;i<signature.length;i++){
  const c=signature[i];
  if(quote){
   field+=c;
   if(c==='\\')field+=signature[++i];else if(c===quote)quote='';
   continue;
  }
  if(c==='"'||c==="'")quote=c;
  if(!depth&&(c===','||c===')')){
   if(field.trim())fields.push(field.trim());field='';
   if(c===')')return fields;
   continue;
  }
  if('([{'.includes(c))depth++;
  if(')]}'.includes(c))depth--;
  field+=c;
 }
 throw Error('Unclosed signature '+signature);
}
const computed={
 размер:['значение ширины','значение ширины'],
 перенеси_старое_сохранение:['старый слот'],
 состояние_камеры:['активная камера'],
 логарифм:['число e'],
 срез:['до конца последовательности'],
 компонент_аддона:['чтение без изменения данных'],
 сеть_локальные_комнаты:['тайм-аут из настроек сети']
};
const namedTypes={
 план_чанков:['строка','массив троек индексов','целое число'],
 заявка_чанка:['строка'],
 ответ_чанка:['строка','целое число','массив или пусто'],
 поток_чанков:['строка'],
 ёмкость_задач:['целое число'],
 ёмкость_частиц:['целое число'],
 состояние_нпс:['объект или имя','строка'],
 переход_нпс:['объект или имя','строка','строка','строка'],
 сигнал_нпс:['объект или имя','строка'],
 события_нпс:['объект или имя'],
 восприятие_нпс:['объект или имя','число','число','число','число'],
 видит_нпс:['объект или имя','объект или имя'],
 шум_нпс:['объект или имя','число','строка'],
 последний_шум:['объект или имя','число'],
 область_нпс:['объект или имя','массив прямоугольников','число','логика'],
 доступная_точка:['объект или имя','число','число'],
 патруль:['объект или имя','массив точек','логика'],
 гуи_переключатель:['строка','непустая строка','строка','число','число','число','число','логика'],
 гуи_анимация:['строка','строка','число или цвет','число','строка'],
 габариты_объекта:['объект или имя'],
 контакт_коробок:['объект или имя','объект или имя'],
 прижать_к:['объект или имя','объект или имя','массив из трёх чисел или вектор3','число'],
 бюджет_маршрутов:['целое число','число','число','число'],
 вектор2:['число','число'],вектор3:['число','число','число'],
 куб:['строка','число','число','число','число','число','число','цвет'],
 стена:['строка','число','число','число','число','число','число','цвет']
};
function describe(row,contract){
 const {s,n}=row;
 const start=s.indexOf(n+'(');
 if(start<0)throw Error('Missing signature '+n);
 const fields=labels(s,start+n.length+1);
 if(['куб','стена'].includes(n)){
  contract.defaults=[[1,0],[2,0],[3,0],[4,1],[7,'#aab4ae']];
  contract.calculatedDefaults=[5,6];
 }
 if(n==='сортируй')contract.defaults=[[1,null],[2,false]];
 if(n==='сверни')contract.defaults=[[2,null]];
 const defaults=new Map(contract.defaults);
 const calculated=new Map((contract.calculatedDefaults||[]).map((i,j)=>{
  const description=n==='куб'||n==='стена'?'значение ширины':computed[n]?.[j];
  if(!description)throw Error('Undocumented computed default '+n);
  return [i,description];
 }));
 if(n==='сеть_войди_в_комнату')contract.overloads=[['ссылка','имя','пароль'],['адрес','код','имя','пароль']];
 if(n==='иди_к')contract.overloads=[['объект','х','з'],['объект','цель']];
 contract.parameters=fields.map((label,i)=>{
  const p={label:label.split('=')[0].replace(/\?$/,'').trim()};
  if(defaults.has(i))p.default=defaults.get(i);
  if(calculated.has(i))p.calculatedDefault=calculated.get(i);
  if(label.endsWith('?')||defaults.has(i)||calculated.has(i))p.optional=true;
  const type=namedTypes[n]?.[i];
  if(type)p.type=type;
  else if(contract.checks?.[i])p.checkedAs=contract.checks[i];
  const observed=contract.observed?.arguments?.[i];
  if(observed?.length)p.observed=observed;
  if(!type&&!p.checkedAs&&!observed?.length){
   const hint=require('./parameter-hints.cjs')(n,p.label);
   if(hint)p.hint=hint;
  }
  return p;
 });
 for(const i of [...defaults.keys(),...calculated.keys()])if(i>=fields.length)throw Error('Missing argument '+i+' in '+s);
 delete contract.checks;
}
module.exports={describe,labels};
