'use strict';
const VERSION=1,MAX_MESSAGE=8192,MAX_SNAPSHOT=65536;
const idOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const textOk=(v,max=64)=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const bounded=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
function data(v,{max=4096,nodes=512,depth=12}={}){
 let count=0,bytes=0,seen=new Set();
 function walk(x,d){if(d>depth||++count>nodes)throw Error('Сеть: структура превышает лимит');
  if(x===null||typeof x==='boolean')return x;
  if(typeof x==='number'){if(!Number.isFinite(x)||Math.abs(x)>1e9)throw Error('Сеть: недопустимое число');return x}
  if(typeof x==='string'){bytes+=x.length;if(bytes>max)throw Error('Сеть: превышен лимит данных');return x}
  if(!x||typeof x!=='object'||seen.has(x)||!plain(x)&&!Array.isArray(x))throw Error('Сеть: только простые данные без ссылок');
  seen.add(x);let out;
  if(Array.isArray(x)){out=[];for(let i=0;i<x.length;i++){const prop=Object.getOwnPropertyDescriptor(x,String(i));if(!prop||!Object.hasOwn(prop,'value'))throw Error('Сеть: разреженный массив или getter');out.push(walk(prop.value,d+1))}}
  else{out=Object.create(null);for(let k of Object.keys(x)){if(['__proto__','prototype','constructor'].includes(k)||k.length>128)throw Error('Сеть: недопустимый ключ');bytes+=k.length;if(bytes>max)throw Error('Сеть: превышен лимит данных');const prop=Object.getOwnPropertyDescriptor(x,k);if(!prop||!Object.hasOwn(prop,'value'))throw Error('Сеть: getter запрещён');out[k]=walk(prop.value,d+1)}}
  seen.delete(x);return out
 }
 const out=walk(v,0);if(JSON.stringify(out).length>max)throw Error('Сеть: превышен лимит JSON');return out
}
function checkFields(v,required,optional=[]){if(!plain(v)||required.some(k=>!Object.hasOwn(v,k))||Object.keys(v).some(k=>!required.includes(k)&&!optional.includes(k)))throw Error('Сеть: неверные поля сообщения')}
function point(v,label='позиция'){
 checkFields(v,['x','y','z']);for(let k of ['x','y','z'])if(!bounded(v[k],-100000,100000))throw Error('Сеть: неверная '+label);return {x:v.x,y:v.y,z:v.z}
}
function config(raw={}){
 let c=data(raw,{max:MAX_SNAPSHOT,nodes:4096}),out={};checkFields(c,[],['tickHz','snapshotHz','maxPlayers','maxRooms','resumeMs','speed','bounds','spawn','roomToken','animations','entities','actions','events']);
 const int=(k,def,min,max)=>{const n=c[k]??def;if(!Number.isInteger(n)||n<min||n>max)throw Error('Сеть: неверный '+k);return n};
 out.tickHz=int('tickHz',20,10,60);out.snapshotHz=int('snapshotHz',Math.min(20,out.tickHz),5,out.tickHz);out.maxPlayers=int('maxPlayers',16,2,32);out.maxRooms=int('maxRooms',8,1,32);out.resumeMs=int('resumeMs',30000,1000,120000);
 out.speed=c.speed??4;if(!bounded(out.speed,.1,50))throw Error('Сеть: скорость вне диапазона');
 let b=c.bounds??{minX:-50,maxX:50,minY:-10,maxY:50,minZ:-50,maxZ:50};checkFields(b,['minX','maxX','minY','maxY','minZ','maxZ']);
 for(let axis of ['X','Y','Z'])if(!bounded(b['min'+axis],-100000,100000)||!bounded(b['max'+axis],-100000,100000)||b['min'+axis]>=b['max'+axis])throw Error('Сеть: неверные границы мира');out.bounds=b;
 out.spawn=point(c.spawn??{x:0,y:0,z:0},'точка появления');if(!inside(out.spawn,b))throw Error('Сеть: spawn вне мира');
 out.roomToken=c.roomToken??'';if(typeof out.roomToken!=='string'||out.roomToken.length>128||/[\x00-\x1f]/.test(out.roomToken))throw Error('Сеть: неверный токен комнаты');
 out.animations=c.animations??['idle','walk'];if(!Array.isArray(out.animations)||!out.animations.length||out.animations.length>32||out.animations.some(x=>!idOk(x))||new Set(out.animations).size!==out.animations.length)throw Error('Сеть: неверный список анимаций');
 const rows=c.entities??[];if(!Array.isArray(rows)||rows.length>32)throw Error('Сеть: до 32 общих объектов на комнату');let ids=new Set();
 out.entities=rows.map(e=>{checkFields(e,['id','kind','x','y','z'],['rotation','properties','animation']);if(!idOk(e.id)||ids.has(e.id)||!idOk(e.kind)||!inside(e,b))throw Error('Сеть: неверный общий объект');ids.add(e.id);let rotation=e.rotation??0,properties=data(e.properties??{},{max:1024,nodes:128}),animation=e.animation??out.animations[0];if(!bounded(rotation,-360,360)||!plain(properties)||!out.animations.includes(animation))throw Error('Сеть: неверные свойства общего объекта');return {id:e.id,kind:e.kind,...point({x:e.x,y:e.y,z:e.z}),rotation,properties,animation}});
 const actions=c.actions??[];if(!Array.isArray(actions)||actions.length>32)throw Error('Сеть: до 32 действий');let actionNames=new Set();
 out.actions=actions.map(a=>{checkFields(a,['name','target','range','property','op'],['value']);let target=out.entities.find(e=>e.id===a.target);if(!idOk(a.name)||actionNames.has(a.name)||!target||!bounded(a.range,.01,1000)||!idOk(a.property)||!Object.hasOwn(target.properties,a.property)||!['toggle','increment','set'].includes(a.op))throw Error('Сеть: неверное действие');actionNames.add(a.name);let current=target.properties[a.property],value=a.value??null;if(a.op==='toggle'&&typeof current!=='boolean'||a.op==='increment'&&(!bounded(current,-1e6,1e6)||!bounded(value,-1000,1000))||a.op==='set'&&typeof current!==typeof value)throw Error('Сеть: неверный тип действия');return {...a,value:data(value,{max:512,nodes:64})}});
 const events=c.events??[];if(!Array.isArray(events)||events.length>32)throw Error('Сеть: до 32 пользовательских событий');let eventNames=new Set();
 out.events=events.map(e=>{checkFields(e,['name','fields']);if(!idOk(e.name)||eventNames.has(e.name)||!plain(e.fields)||Object.keys(e.fields).length>12||Object.entries(e.fields).some(([k,t])=>!idOk(k)||!['number','string','boolean'].includes(t)))throw Error('Сеть: неверное событие');eventNames.add(e.name);return e});
 return out
}
function inside(p,b){return ['x','y','z'].every(k=>bounded(p[k],b['min'+k.toUpperCase()],b['max'+k.toUpperCase()]))}
function clampPoint(p,b){for(let k of ['x','y','z'])p[k]=Math.max(b['min'+k.toUpperCase()],Math.min(b['max'+k.toUpperCase()],p[k]))}
function eventData(schema,payload){checkFields(payload,Object.keys(schema.fields));for(let [k,t] of Object.entries(schema.fields))if(typeof payload[k]!==t||t==='string'&&payload[k]!==''&&!textOk(payload[k],256)||t==='number'&&!bounded(payload[k],-1e6,1e6))throw Error('Сеть: неверное поле события '+k);return data(payload,{max:2048,nodes:64})}
function pose(v){
 checkFields(v,['pitch','roll','width','height','depth','visible']);
 if(typeof v.visible!=='boolean'||!['width','height','depth'].every(k=>bounded(v[k],.001,10000))||!['pitch','roll'].every(k=>bounded(v[k],-360,360)))throw Error('Сеть: неверный размер, угол или видимость');
 return v
}
function clientMessage(v){
 v=data(v,{max:MAX_MESSAGE,nodes:512});if(!plain(v)||typeof v.type!=='string')throw Error('Сеть: неверное сообщение');
 if(['world','action','event'].includes(v.type)&&v.request!==undefined&&(!Number.isSafeInteger(v.request)||v.request<1))throw Error('Сеть: неверный номер запроса');
 switch(v.type){
  case 'subscribe':checkFields(v,['type']);break;
  case 'world':{
   checkFields(v,['type','request','put','remove'],['variables']);
   if(!Array.isArray(v.put)||!Array.isArray(v.remove)||v.put.length+v.remove.length>32||!v.remove.every(idOk))throw Error('Сеть: до 32 изменений мира');
   const ids=new Set(v.remove);
   for(const e of v.put){
    checkFields(e,['id','kind','x','y','z'],['pose','properties','rotation','animation']);
    if(!idOk(e.id)||!idOk(e.kind))throw Error('Сеть: неверный ID объекта');
    if(e.pose!==undefined)pose(e.pose);ids.add(e.id)
   }
   if(ids.size!==v.put.length+v.remove.length)throw Error('Сеть: повтор ID');
   if(v.variables!==undefined){if(!plain(v.variables))throw Error('Сеть: требуется словарь мира');data(v.variables,{max:2048,nodes:128,depth:8})}
   break
  }
  case 'hello':checkFields(v,['type','version','room','name'],['resume','token']);if(v.version!==VERSION||!idOk(v.room)||!textOk(v.name,48)||v.resume!==undefined&&!idOk(v.resume)||v.token!==undefined&&(typeof v.token!=='string'||v.token.length>128))throw Error('Сеть: неверное подключение');break;
  case 'input':checkFields(v,['type','seq','dx','dz','rotation']);if(!Number.isSafeInteger(v.seq)||v.seq<1||!bounded(v.dx,-1,1)||!bounded(v.dz,-1,1)||!bounded(v.rotation,-360,360))throw Error('Сеть: неверный ввод');break;
  case 'animation':checkFields(v,['type','name']);if(!idOk(v.name))throw Error('Сеть: неверная анимация');break;
  case 'chat':checkFields(v,['type','text']);if(!textOk(v.text,256))throw Error('Сеть: неверный чат');break;
  case 'action':checkFields(v,['type','name','target'],['data','request']);if(!idOk(v.name)||!idOk(v.target))throw Error('Сеть: неверное действие');v.data=data(v.data??null,{max:2048,nodes:128});break;
  case 'event':checkFields(v,['type','name','data'],['request']);if(!idOk(v.name))throw Error('Сеть: неверное событие');v.data=data(v.data,{max:2048,nodes:128});break;
  case 'ping':checkFields(v,['type','nonce']);if(!Number.isSafeInteger(v.nonce)||v.nonce<0)throw Error('Сеть: неверный ping');break;
  case 'leave':checkFields(v,['type']);break;
  default:throw Error('Сеть: неизвестный или неавторизованный тип сообщения')
 }return v
}
module.exports={pose,VERSION,MAX_MESSAGE,MAX_SNAPSHOT,idOk,textOk,plain,bounded,data,checkFields,config,inside,clampPoint,eventData,clientMessage};

