'use strict';
const semver=require('semver');
const reserved=new Set(['__proto__','prototype','constructor','да','нет','пусто','пи','сам','база','локально','константа','если','иначе','конец','при','функция','ожидай','верни','класс','регистрируй']);
const permissions=new Set(['runtime.commands','runtime.call','runtime.events','runtime.objects.read','runtime.objects.write','runtime.components','runtime.resources','runtime.scenes','runtime.network.read','runtime.network.send','editor.tools','editor.code','editor.panels','editor.menu','editor.inspectors','editor.import','editor.export','editor.profiles','storage','log']);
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
 if(m.permissions.length>permissions.size||m.permissions.some(x=>!permissions.has(x))||new Set(m.permissions).size!==m.permissions.length)throw Error('Неизвестное или повторное разрешение аддона');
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
 const eventRows=m.events??[];if(!Array.isArray(eventRows)||eventRows.length>32||eventRows.length&&(!entrypoints.runtime||!m.permissions.includes('runtime.events')))throw Error('События требуют runtime.events');
 let eventNames=new Set(),events=eventRows.map(e=>{if(!dictionary(e)||!identifier(e.name)||eventNames.has(e.name))throw Error('Некорректная подписка аддона');eventNames.add(e.name);boundedString(e.event,120,'имя события');return {name:e.name,event:e.event}});
 const lifecycle=Object.create(null);if(m.lifecycle!==undefined&&!dictionary(m.lifecycle))throw Error('Некорректный lifecycle');
 for(let [role,rows] of Object.entries(m.lifecycle||{})){if(!entrypoints[role]||!Array.isArray(rows)||rows.some(n=>!['activate','deactivate','dispose'].includes(n))||new Set(rows).size!==rows.length)throw Error('Некорректный lifecycle '+role);lifecycle[role]=rows.slice()}
 const componentRows=m.components??[];if(!Array.isArray(componentRows)||componentRows.length>32||componentRows.length&&(!entrypoints.runtime||!m.permissions.includes('runtime.components')))throw Error('Компоненты требуют runtime.components');
 let componentNames=new Set(),components=componentRows.map(c=>{if(!dictionary(c)||!identifier(c.name)||componentNames.has(c.name)||!Array.isArray(c.fields)||c.fields.length>32)throw Error('Некорректный компонент');componentNames.add(c.name);boundedString(c.description,1000,'описание компонента');let seen=new Set(),fields=c.fields.map(f=>{if(!dictionary(f)||!identifier(f.name)||seen.has(f.name)||!validType(f.type))throw Error('Некорректное поле компонента');seen.add(f.name);let out={name:f.name,type:f.type};if(Object.hasOwn(f,'default')){out.default=data(f.default);if(!typeOk(f.type,out.default))throw Error('Неверный default компонента')}return out});return {name:c.name,description:c.description,fields}});
 const toolNames=new Set(cleanTools.map(t=>t.name));
 const panelRows=m.panels??[],menuRows=m.menu??[];
 if(!Array.isArray(panelRows)||panelRows.length>16||panelRows.length&&(!entrypoints.editor||!m.permissions.includes('editor.panels')))throw Error('Панели требуют editor.panels');
 let panelNames=new Set(),panels=panelRows.map(v=>{
  if(!dictionary(v)||!identifier(v.name)||panelNames.has(v.name)||!Array.isArray(v.fields)||v.fields.length>24||!Array.isArray(v.actions)||!v.actions.length||v.actions.length>12)throw Error('Некорректная панель');
  panelNames.add(v.name);boundedString(v.label,80,'название панели');boundedString(v.description,1000,'описание панели',true);
  let keys=new Set(),fields=v.fields.map(f=>{if(!dictionary(f)||!identifier(f.name)||keys.has(f.name)||!['число','строка','логика'].includes(f.type)||!Object.hasOwn(f,'default')||!typeOk(f.type,f.default))throw Error('Некорректное поле панели');keys.add(f.name);boundedString(f.label,80,'название поля');let out={name:f.name,label:f.label,type:f.type,default:data(f.default)};
   if(f.type==='строка'&&out.default.length>4096)throw Error('Строка панели больше 4096');if(f.type==='число'&&Math.abs(out.default)>1000000)throw Error('Число панели вне диапазона');
   if(f.options!==undefined){if(!Array.isArray(f.options)||!f.options.length||f.options.length>50||f.options.some(x=>!typeOk(f.type,x)||typeof x==='string'&&x.length>120)||!f.options.includes(f.default)||new Set(f.options).size!==f.options.length)throw Error('Некорректный список вариантов');out.options=data(f.options)}
   return out
  });
  let names=new Set(),actions=v.actions.map(a=>{if(!dictionary(a)||!identifier(a.name)||names.has(a.name)||!toolNames.has(a.tool))throw Error('Действие панели должно ссылаться на объявленный инструмент');names.add(a.name);boundedString(a.label,80,'название действия');return {name:a.name,label:a.label,tool:a.tool}});
  return {name:v.name,label:v.label,description:v.description,fields,actions}
 });
 if(!Array.isArray(menuRows)||menuRows.length>24||menuRows.length&&(!entrypoints.editor||!m.permissions.includes('editor.menu')))throw Error('Меню требует editor.menu');
 let menuNames=new Set(),menu=menuRows.map(v=>{if(!dictionary(v)||!identifier(v.name)||menuNames.has(v.name)||!['Файл','Проект','Вид'].includes(v.location)||!toolNames.has(v.tool))throw Error('Некорректный пункт меню');menuNames.add(v.name);boundedString(v.label,80,'название пункта меню');return {name:v.name,label:v.label,location:v.location,tool:v.tool}});
 const inspectorRows=m.inspectors??[];
 if(!Array.isArray(inspectorRows)||inspectorRows.length>32||inspectorRows.length&&(!entrypoints.editor||!m.permissions.includes('editor.inspectors')))throw Error('Инспекторы требуют editor.inspectors');
 let inspectorNames=new Set(),inspectors=inspectorRows.map(v=>{if(!dictionary(v)||!componentNames.has(v.component)||inspectorNames.has(v.component))throw Error('Инспектор должен ссылаться на объявленный компонент');inspectorNames.add(v.component);boundedString(v.label,80,'название инспектора');return {component:v.component,label:v.label}});
 const conversionRows=(rows,permission,role)=>{
  if(!Array.isArray(rows)||rows.length>16||rows.length&&(!entrypoints.editor||!m.permissions.includes(permission)))throw Error('Конвертеры требуют '+permission);
  let names=new Set();return rows.map(v=>{if(!dictionary(v)||!identifier(v.name)||names.has(v.name)||typeof v.extension!=='string'||!/^\.[a-z0-9]{1,12}$/.test(v.extension)||!['text','base64'].includes(v.encoding)||!['model','image','audio','font'].includes(v.kind))throw Error('Некорректный '+role);names.add(v.name);boundedString(v.label,80,'название конвертера');return {name:v.name,label:v.label,extension:v.extension,encoding:v.encoding,kind:v.kind}})
 };
 const importers=conversionRows(m.importers??[],'editor.import','импортёр'),exporters=conversionRows(m.exporters??[],'editor.export','экспортёр');
 const profileRows=m.profiles??[];
 if(!Array.isArray(profileRows)||profileRows.length>16||profileRows.length&&(!entrypoints.editor||!m.permissions.includes('editor.profiles')))throw Error('Профили требуют editor.profiles');
 let profileNames=new Set(),profiles=profileRows.map(v=>{if(!dictionary(v)||!identifier(v.name)||profileNames.has(v.name)||!['web','yandex','win','android','kit'].includes(v.target))throw Error('Некорректный профиль экспорта');profileNames.add(v.name);boundedString(v.label,80,'название профиля');boundedString(v.description,500,'описание профиля',true);return {name:v.name,label:v.label,target:v.target,description:v.description}});
 let storage=null;if(m.storage!==undefined&&m.storage!==null){let v=m.storage;if(!m.permissions.includes('storage')||!dictionary(v)||!Number.isInteger(v.version)||v.version<1||v.version>1000||!dictionary(v.defaults)||v.migrate!==undefined&&typeof v.migrate!=='boolean')throw Error('Некорректная схема storage');storage={version:v.version,defaults:data(v.defaults),migrate:!!v.migrate}}
 if(m.permissions.includes('storage')&&!storage)throw Error('Разрешение storage требует схемы storage');
 return {schemaVersion:1,apiVersion:'1',id:m.id,name:m.name,version:m.version,engine:m.engine,namespace,entrypoints,dependencies,exports:exportTargets,permissions:m.permissions.slice(),assets:m.assets.slice(),commands:cleanCommands,tools:cleanTools,events,lifecycle,storage,components,panels,menu,inspectors,importers,exporters,profiles}
}
function sources(m,src){if(!dictionary(src))throw Error('Нет кода аддона');let out=Object.create(null);for(let [role,e] of Object.entries(m.entrypoints)){let row=src[role];if(!dictionary(row)||row.language!==e.language||typeof row.code!=='string'||row.code.length>262144||row.code.includes('\0'))throw Error('Некорректный код аддона '+role);out[role]={language:row.language,code:row.code}}if(Object.keys(src).some(r=>!Object.hasOwn(m.entrypoints,r)))throw Error('Необъявленный модуль аддона');return out}
function args(command,input){if(!Array.isArray(input)||input.length>command.params.length)throw Error('Неверное число аргументов '+command.name);let result=[];for(let [i,p] of command.params.entries()){let v=i<input.length?data(input[i]):Object.hasOwn(p,'default')?data(p.default):undefined;if(v===undefined||!typeOk(p.type,v))throw Error('Параметр '+p.name+': ожидался '+p.type);result.push(v)}return data(result)}
function result(command,value){value=data(value);if(!typeOk(command.returns,value))throw Error('Команда '+command.name+': ожидался результат '+command.returns);return value}
function componentData(component,input){if(!dictionary(input))throw Error('Данные компонента должны быть словарём');let value=data(input),out=Object.create(null),known=new Set(component.fields.map(f=>f.name));for(let k of Object.keys(value))if(!known.has(k))throw Error('Неизвестное поле компонента: '+k);
 for(let f of component.fields){let v=Object.hasOwn(value,f.name)?value[f.name]:Object.hasOwn(f,'default')?data(f.default):undefined;if(v===undefined||!typeOk(f.type,v))throw Error('Поле '+f.name+': ожидался '+f.type);out[f.name]=v}return data(out)
}
function ordered(lock,{enabledOnly=true}={}){
 const ids=Object.keys(lock),out=[],visiting=new Set(),done=new Set();if(ids.length>32)throw Error('До 32 пакетов аддонов проекта');
 function visit(id){if(done.has(id))return;if(visiting.has(id))throw Error('Цикл зависимостей аддонов');const row=lock[id];if(!row||!packageId(id))throw Error('Нет зависимости '+id);if(enabledOnly&&row.kind==='code'&&!row.enabled)throw Error('Зависимость отключена: '+id);visiting.add(id);
  for(let [dependency,range] of Object.entries(row.manifest?.dependencies||{})){const d=lock[dependency];if(!d||!semver.satisfies(d.version,range,{includePrerelease:true}))throw Error('Не удовлетворена зависимость '+dependency+' '+range);visit(dependency)}
  visiting.delete(id);done.add(id);out.push(id)
 }
 for(let id of ids)if(!enabledOnly||lock[id].kind!=='code'||lock[id].enabled)visit(id);return out
}
module.exports={manifest,sources,args,result,data,componentData,ordered,typeOk,identifier,packageId,permissions:[...permissions],versionOk:(version,range)=>semver.satisfies(version,range,{includePrerelease:true}),compareVersions:(a,b)=>semver.compare(a,b)};
