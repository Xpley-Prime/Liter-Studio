'use strict';
const semver=require('semver');
const reserved=new Set(['__proto__','prototype','constructor','да','нет','пусто','пи','сам','база','локально','константа','если','иначе','конец','при','функция','ожидай','верни','класс','регистрируй']);
const permissions=new Set(['runtime.commands','runtime.call','editor.tools','editor.code','log']);
const typeNames=new Set(['число','строка','логика','массив','словарь','любой','пусто']);
const dictionary=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const identifier=v=>typeof v==='string'&&v.length<=72&&/^[\p{L}_][\p{L}\p{N}_]*$/u.test(v)&&!reserved.has(v);
const packageId=v=>typeof v==='string'&&v.length<=120&&/^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/.test(v);
const pathOk=v=>typeof v==='string'&&v.length>0&&v.length<=200&&!/[\\:\x00-\x1f]/.test(v)&&v.split('/').every(s=>s&&s!=='.'&&s!=='..');
function boundedString(v,max,label,empty=false){if(typeof v!=='string'||v.length>max||!empty&&!v.trim())throw Error('Аддон: '+label);return v}
function data(v,limits={}){
 let nodes=0,chars=0,seen=new Set(),maxNodes=limits.nodes||4096,maxChars=limits.chars||65536;
 function walk(x,depth){
  if(depth>24||++nodes>maxNodes)throw Error('Аддон: превышен лимит структуры RPC');
  if(x===null||typeof x==='boolean')return x;
  if(typeof x==='number'){if(!Number.isFinite(x))throw Error('Аддон: число должно быть конечным');return x}
  if(typeof x==='string'){chars+=x.length;if(chars>maxChars)throw Error('Аддон: превышен лимит сообщения');return x}
  if(!x||typeof x!=='object'||seen.has(x))throw Error('Аддон: только сериализуемые данные без циклов');
  const proto=Object.getPrototypeOf(x);if(!Array.isArray(x)&&proto!==null&&proto!==Object.prototype)throw Error('Аддон: объект/handle не передаётся напрямую');
  seen.add(x);let out;
  if(Array.isArray(x)){out=[];for(let i=0;i<x.length;i++){const d=Object.getOwnPropertyDescriptor(x,String(i));if(!d||!Object.hasOwn(d,'value'))throw Error('Аддон: разреженный массив или getter');out.push(walk(d.value,depth+1))}}
  else{out=Object.create(null);for(let k of Object.keys(x)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Аддон: опасный ключ');chars+=k.length;if(chars>maxChars)throw Error('Аддон: превышен лимит сообщения');const d=Object.getOwnPropertyDescriptor(x,k);if(!d||!Object.hasOwn(d,'value'))throw Error('Аддон: getter не разрешён');out[k]=walk(d.value,depth+1)}}
  seen.delete(x);return out
 }
 const result=walk(v,0);if(JSON.stringify(result).length>maxChars)throw Error('Аддон: RPC больше лимита');return result
}
function typeOk(t,v){if(typeof t!=='string')return false;let nullable=t.endsWith('?'),base=nullable?t.slice(0,-1):t;if(!typeNames.has(base))return false;if(v===null)return nullable||base==='любой'||base==='пусто';switch(base){case 'любой':return true;case 'число':return typeof v==='number'&&Number.isFinite(v);case 'строка':return typeof v==='string';case 'логика':return typeof v==='boolean';case 'массив':return Array.isArray(v);case 'словарь':return dictionary(v);default:return false}}
function validType(t){return typeof t==='string'&&typeNames.has(t.endsWith('?')?t.slice(0,-1):t)}
function manifest(m,engineVersion){
 if(!dictionary(m)||m.schemaVersion!==1||m.apiVersion!=='1'||!packageId(m.id)||!semver.valid(m.version)||typeof m.engine!=='string'||!semver.validRange(m.engine)||engineVersion&&!semver.satisfies(engineVersion,m.engine,{includePrerelease:true}))throw Error('Некорректный или несовместимый manifest аддона');
 boundedString(m.name,120,'имя пакета');if(!dictionary(m.entrypoints)||!dictionary(m.dependencies)||!dictionary(m.exports)||!Array.isArray(m.permissions)||!Array.isArray(m.assets))throw Error('Manifest должен содержать entrypoints, dependencies, exports, permissions и assets');
 const entrypoints=Object.create(null);for(const [role,e] of Object.entries(m.entrypoints)){if(!['editor','runtime'].includes(role)||!dictionary(e)||!['liter','javascript'].includes(e.language)||!pathOk(e.path)||!e.path.toLowerCase().endsWith(e.language==='liter'?'.ter':'.js'))throw Error('Некорректная точка входа');entrypoints[role]={language:e.language,path:e.path}}
 const dependencies=Object.create(null);for(const [id,range] of Object.entries(m.dependencies)){if(!packageId(id)||id===m.id||typeof range!=='string'||!semver.validRange(range))throw Error('Некорректная зависимость');dependencies[id]=range}
 if(Object.keys(dependencies).length>32)throw Error('До 32 зависимостей');
 if(m.permissions.length>16||m.permissions.some(x=>!permissions.has(x))||new Set(m.permissions).size!==m.permissions.length)throw Error('Неизвестное или повторное разрешение аддона');
 const exportTargets=Object.create(null);for(const [k,v] of Object.entries(m.exports)){if(!['windows','web','android'].includes(k)||typeof v!=='boolean')throw Error('Некорректные платформы экспорта');exportTargets[k]=v}
 if(m.assets.length>256||m.assets.some(a=>!pathOk(a))||new Set(m.assets).size!==m.assets.length)throw Error('Некорректный список ресурсов');
 const executable=Object.keys(entrypoints).length>0,namespace=m.namespace??null;
 if(executable&&!identifier(namespace))throw Error('Исполняемый аддон требует уникальное пространство имён Литера');
 if(!executable&&(m.permissions.length||m.commands?.length||m.tools?.length))throw Error('Пакет без кода не может регистрировать команды или инструменты');
 const commands=m.commands??[],tools=m.tools??[];
 if(!Array.isArray(commands)||commands.length>64||!Array.isArray(tools)||tools.length>32)throw Error('До 64 команд и 32 инструментов');
 if(commands.length&&(!entrypoints.runtime||!m.permissions.includes('runtime.commands')))throw Error('Команды требуют runtime и runtime.commands');
 if(tools.length&&(!entrypoints.editor||!m.permissions.includes('editor.tools')))throw Error('Инструменты требуют editor и editor.tools');
 let seen=new Set();const cleanCommands=commands.map(c=>{
  if(!dictionary(c)||!identifier(c.name)||seen.has(c.name)||!Array.isArray(c.params)||c.params.length>16||!validType(c.returns))throw Error('Некорректная команда аддона');seen.add(c.name);boundedString(c.description,1000,'документация команды');
  let keys=new Set(),hasDefault=false,params=c.params.map(p=>{if(!dictionary(p)||!identifier(p.name)||keys.has(p.name)||!validType(p.type))throw Error('Некорректный параметр');keys.add(p.name);
   const out={name:p.name,type:p.type};if(Object.hasOwn(p,'default')){hasDefault=true;out.default=data(p.default);if(!typeOk(p.type,out.default))throw Error('Неверный тип значения по умолчанию')}else if(hasDefault)throw Error('Обязательный параметр после default');return out
  });return {name:c.name,description:c.description,params,returns:c.returns}
 });
 seen=new Set();const cleanTools=tools.map(t=>{if(!dictionary(t)||!identifier(t.name)||seen.has(t.name))throw Error('Некорректный инструмент аддона');seen.add(t.name);boundedString(t.label,120,'название инструмента');boundedString(t.description,1000,'описание инструмента');return {name:t.name,label:t.label,description:t.description}});
 return {schemaVersion:1,apiVersion:'1',id:m.id,name:m.name,version:m.version,engine:m.engine,namespace,entrypoints,dependencies,exports:exportTargets,permissions:m.permissions.slice(),assets:m.assets.slice(),commands:cleanCommands,tools:cleanTools}
}
function sources(m,src){if(!dictionary(src))throw Error('Нет кода аддона');let out=Object.create(null);for(let [role,e] of Object.entries(m.entrypoints)){let row=src[role];if(!dictionary(row)||row.language!==e.language||typeof row.code!=='string'||row.code.length>262144||row.code.includes('\0'))throw Error('Некорректный код аддона '+role);out[role]={language:row.language,code:row.code}}if(Object.keys(src).some(r=>!Object.hasOwn(m.entrypoints,r)))throw Error('Необъявленный модуль аддона');return out}
function args(command,input){if(!Array.isArray(input)||input.length>command.params.length)throw Error('Неверное число аргументов '+command.name);let result=[];for(let [i,p] of command.params.entries()){let v=i<input.length?data(input[i]):Object.hasOwn(p,'default')?data(p.default):undefined;if(v===undefined||!typeOk(p.type,v))throw Error('Параметр '+p.name+': ожидался '+p.type);result.push(v)}return data(result)}
function result(command,value){value=data(value);if(!typeOk(command.returns,value))throw Error('Команда '+command.name+': ожидался результат '+command.returns);return value}
function ordered(lock,{enabledOnly=true}={}){
 const ids=Object.keys(lock),out=[],visiting=new Set(),done=new Set();if(ids.length>32)throw Error('До 32 пакетов аддонов проекта');
 function visit(id){if(done.has(id))return;if(visiting.has(id))throw Error('Цикл зависимостей аддонов');const row=lock[id];if(!row||!packageId(id))throw Error('Нет зависимости '+id);if(enabledOnly&&row.kind==='code'&&!row.enabled)throw Error('Зависимость отключена: '+id);visiting.add(id);
  for(let [dependency,range] of Object.entries(row.manifest?.dependencies||{})){const d=lock[dependency];if(!d||!semver.satisfies(d.version,range,{includePrerelease:true}))throw Error('Не удовлетворена зависимость '+dependency+' '+range);visit(dependency)}
  visiting.delete(id);done.add(id);out.push(id)
 }
 for(let id of ids)if(!enabledOnly||lock[id].kind!=='code'||lock[id].enabled)visit(id);return out
}
module.exports={manifest,sources,args,result,data,ordered,identifier,packageId,permissions:[...permissions],versionOk:(version,range)=>semver.satisfies(version,range,{includePrerelease:true}),compareVersions:(a,b)=>semver.compare(a,b)};
