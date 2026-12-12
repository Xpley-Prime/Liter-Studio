'use strict';

// Logical payload, independent of the JS engine's garbage collector. We count
// slots, UTF-16 data, retained scopes and objects. Executable code, native
// resources and JS implementation overhead are outside this model.
const DEFAULT_LIMIT=32*1024*1024;
const MAX_LIMIT=64*1024*1024;
const isReference=v=>v!==null&&(typeof v==='object'||typeof v==='function');
const slot=k=>24+2*String(k).length;
const stringBytes=v=>typeof v==='string'?2*v.length:0;

function scriptMemory({limit=DEFAULT_LIMIT,roots,links,skip,overflow}){
 if(!Number.isSafeInteger(limit)||limit<4096||limit>MAX_LIMIT)throw RangeError('Лимит данных скрипта должен быть от 4096 до 67108864 байт');
 let known=new WeakSet(),reserved=0,collections=0;
 // An iterative walk handles cycles and deep values. Never call a getter
 // (reading a task error or a script property may have side effects).
 function walk(seen,seed,remaining,overrides){
  const pending=[];
  let bytes=0;
  function add(v){
   if(typeof v==='string')bytes+=2*v.length;
   else if(isReference(v)&&!seen.has(v)){
    seen.add(v);pending.push(v);
    bytes+=typeof v==='function'?128:48;
   }
  }
  seed(add);
  while(pending.length&&bytes<=remaining){
   const value=pending.pop();
   const changes=overrides?.get(value);
   if(ArrayBuffer.isView(value)){bytes+=value.byteLength;continue}
   if(value instanceof ArrayBuffer){bytes+=value.byteLength;continue}
   const array=Array.isArray(value);
   if(array)bytes+=8*value.length;
   for(const k of Object.keys(value)){
    if(changes?.has(k))continue;
    const d=Object.getOwnPropertyDescriptor(value,k);
    if(!d||skip(value,k,d))continue;
    if(!array)bytes+=slot(k);
    if(Object.hasOwn(d,'value'))add(d.value);
    else{add(d.get);add(d.set)}
    if(bytes>remaining)break;
   }
   if(bytes<=remaining)links(value,add);
  }
  return bytes;
 }
 function census(extra,overrides){
  const seen=new WeakSet();
  const bytes=walk(seen,add=>{roots(add);extra?.(add)},limit,overrides);
  if(bytes>limit)overflow(limit);
  return {bytes,seen};
 }
 function collect(){
  const {bytes,seen}=census();
  known=seen;reserved=bytes;collections++;
  return {bytes,limit,collections};
 }
 function reserve(store,key,value){
  const array=Array.isArray(store);
  const added=array?8*Math.max(0,key+1-store.length):Object.hasOwn(store,key)?0:slot(key);
  if(!added&&!isReference(value)&&typeof value!=='string')return;
  let cost=added+stringBytes(value);
  if(isReference(value)&&!known.has(value)){
   cost+=walk(known,add=>add(value),limit-reserved-cost);
  }
  if(cost+reserved<=limit){reserved+=cost;return}
  batch([[store,key,value]]);
 }
 // Check the projected graph before changing any target. The last write to
 // a repeated destination wins, as in ordinary parallel assignment.
 function batch(writes){
  const overrides=new Map();
  for(const [store,key,value] of writes){
   if(!overrides.has(store))overrides.set(store,new Map());
   overrides.get(store).set(String(key),value);
  }
  try{
   const {bytes,seen}=census(add=>{
    for(const [store,changes] of overrides){
     add(store);
     for(const value of changes.values())add(value);
    }
   },overrides);
   let total=bytes;
   for(const [store,changes] of overrides){
    if(Array.isArray(store)){
     let length=store.length;
     for(const key of changes.keys())length=Math.max(length,Number(key)+1);
     total+=8*(length-store.length);
    }else for(const key of changes.keys())total+=slot(key);
   }
   if(total>limit)overflow(limit);
   known=seen;reserved=total;collections++;
  }catch(error){
   // A rejected value must not stay marked as already charged.
   known=new WeakSet();reserved=limit;
   throw error;
  }
 }
 function write(store,key,value){
  reserve(store,key,value);
  store[key]=value;
  return value;
 }
 function parallel(writes){
  // The cheap path only charges an upper bound. Never collect a partial
  // transaction: all its new values must fit simultaneously.
  let cost=0;
  for(const [store,key,value] of writes){
   cost+=slot(key)+stringBytes(value);
   if(Array.isArray(store))cost+=8*Math.max(0,key+1-store.length);
   if(isReference(value)&&!known.has(value))return batch(writes);
  }
  if(cost+reserved>limit)return batch(writes);
  reserved+=cost;
 }
 function retain(v){
  let cost=stringBytes(v);
  if(isReference(v)&&!known.has(v))cost=walk(known,add=>add(v),limit-reserved);
  if(cost+reserved<=limit){reserved+=cost;return}
  try{
   const next=census(add=>add(v));
   known=next.seen;reserved=next.bytes;collections++;
  }catch(error){known=new WeakSet();reserved=limit;throw error}
 }
 return {write,reserve,parallel,collect,retain};
}
module.exports={scriptMemory,DEFAULT_LIMIT};
