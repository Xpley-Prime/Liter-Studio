'use strict';
const idRe=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i,forbidden=new Set(['__proto__','prototype','constructor']),encoder=new TextEncoder();
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const fail=m=>{throw Error(m)},bytes=x=>encoder.encode(x).byteLength;
function name(value,label='Имя'){
 const s=String(value);if(!s.trim()||s.length>80||/[\x00-\x1f\x7f]/.test(s)||forbidden.has(s))fail(label+': 1–80 символов без управляющих кодов');return s
}
function safeTree(value,{maxBytes=512*1024,maxNodes=30000,maxDepth=32}={}){
 let nodes=0,chars=0;const seen=new Set();
 function clone(v,depth){
  if(++nodes>maxNodes||depth>maxDepth)fail('Превышен лимит структуры данных');
  if(v===null||typeof v==='boolean')return v;
  if(typeof v==='number'){if(!Number.isFinite(v))fail('Сохранение: число должно быть конечным');return v}
  if(typeof v==='string'){chars+=v.length;if(chars>maxBytes)fail('Слишком много строковых данных');return v}
  if(!v||typeof v!=='object'||seen.has(v)||!Array.isArray(v)&&!plain(v))fail('Сохраняются простые словари/массивы без циклов, функций и handles');
  seen.add(v);let out;
  if(Array.isArray(v)){if(v.length>maxNodes)fail('Слишком большой массив');out=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!Object.hasOwn(d,'value'))fail('Разреженный массив или getter');out.push(clone(d.value,depth+1))}}
  else{out=Object.create(null);for(let k of Object.keys(v)){if(forbidden.has(k)||k.length>256)fail('Опасный или слишком длинный ключ');chars+=k.length;if(chars>maxBytes)fail('Слишком много ключей');let d=Object.getOwnPropertyDescriptor(v,k);if(!d||!Object.hasOwn(d,'value'))fail('Getter запрещён');out[k]=clone(d.value,depth+1)}}
  seen.delete(v);return out
 }
 let out=clone(value,0);if(bytes(JSON.stringify(out))>maxBytes)fail('Данные превышают лимит '+Math.floor(maxBytes/1024)+' КиБ');return out
}
function mapRows(value,label,{max=10000}={}){
 if(!Array.isArray(value)||value.length>max)fail('Некорректный список '+label);
 const keys=new Set();return value.map(row=>{if(!Array.isArray(row)||row.length!==2||typeof row[0]!=='string'||row[0].length>256||forbidden.has(row[0])||keys.has(row[0]))fail('Некорректная запись '+label);keys.add(row[0]);return [row[0],safeTree(row[1])]})
}
function gameSnapshot(value){
 if(!plain(value)||!Object.hasOwn(value,'v'))fail('Некорректное сохранение игры');
 const allowed=new Set(['v','inv','quests','story','meta']);for(const k of Object.keys(value))if(!allowed.has(k))fail('Неизвестное поле сохранения '+k);
 const out={v:safeTree(value.v),inv:mapRows(value.inv??[],'инвентаря'),quests:mapRows(value.quests??[],'заданий'),story:mapRows(value.story??[],'сюжета'),meta:value.meta==null?null:GameData.validateMeta(value.meta)};
 return safeTree(out)
}
class GameStore{
 constructor(storage,id,{maxSlots=64,maxSlotBytes=512*1024,maxTotalBytes=2*1024*1024,now=Date.now}={}){
  if(typeof id!=='string'||!idRe.test(id))fail('Некорректный ID игры');if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function'||typeof storage.removeItem!=='function')fail('Локальное хранилище недоступно');
  Object.assign(this,{storage,id:id.toLowerCase(),maxSlots,maxSlotBytes,maxTotalBytes,now});this.prefix='liter.game66.'+this.id+'.'
 }
 key(kind,n=''){if(kind==='meta')return this.prefix+'meta';if(!['slot','checkpoint'].includes(kind))fail('Неизвестный вид сохранения');return this.prefix+kind+'.'+encodeURIComponent(name(n,'Слот'))}
 keys(){let list=[];for(let i=0;i<this.storage.length;i++){let k=this.storage.key(i);if(typeof k==='string'&&k.startsWith(this.prefix))list.push(k)}return list}
 parse(raw){try{if(typeof raw!=='string'||bytes(raw)>this.maxSlotBytes)fail('Запись превышает лимит');let r=JSON.parse(raw);if(!plain(r)||r.version!==1||!Number.isFinite(r.savedAt)||r.savedAt<0||!Object.hasOwn(r,'data')||Object.keys(r).length!==3)fail('Неверная запись');return {version:1,savedAt:r.savedAt,data:safeTree(r.data,{maxBytes:this.maxSlotBytes})}}catch(e){fail('Сохранение повреждено: '+e.message)}}
 write(kind,n,data,{replace=true}={}){
  const key=this.key(kind,n),previous=this.storage.getItem(key);if(previous!==null&&!replace)fail('Слот уже существует');
  const snapshot=safeTree(data,{maxBytes:this.maxSlotBytes}),record=JSON.stringify({version:1,savedAt:this.now(),data:snapshot}),size=bytes(record);
  if(size>this.maxSlotBytes)fail('Сохранение больше '+Math.floor(this.maxSlotBytes/1024)+' КиБ');const keys=this.keys();
  if(previous===null&&kind!=='meta'&&keys.filter(k=>k!==this.key('meta')).length>=this.maxSlots)fail('Лимит слотов игры');
  let total=size;for(const k of keys)if(k!==key){const raw=this.storage.getItem(k);if(raw!==null)total+=bytes(raw)}
  if(total>this.maxTotalBytes)fail('Общее хранилище игры превышает '+Math.floor(this.maxTotalBytes/1024)+' КиБ');
  try{this.storage.setItem(key,record)}catch(e){fail('Не удалось сохранить: '+e.message)}return true
 }
 read(kind,n=''){const raw=this.storage.getItem(this.key(kind,n));return raw===null?null:this.parse(raw)}
 has(kind,n=''){return this.storage.getItem(this.key(kind,n))!==null}
 remove(kind,n=''){const key=this.key(kind,n);if(this.storage.getItem(key)===null)return false;this.storage.removeItem(key);return true}
 list(kind='slot'){
  if(!['slot','checkpoint'].includes(kind))fail('Неверный вид слотов');const prefix=this.prefix+kind+'.',rows=[];
  for(const k of this.keys())if(k.startsWith(prefix)){let n;try{n=decodeURIComponent(k.slice(prefix.length));name(n,'Слот')}catch{continue}const raw=this.storage.getItem(k);if(raw===null)continue;try{let r=this.parse(raw);rows.push({имя:n,время:r.savedAt,байты:bytes(raw),повреждено:false})}catch{rows.push({имя:n,время:0,байты:bytes(raw),повреждено:true})}}
  return rows.sort((a,b)=>b.время-a.время||a.имя.localeCompare(b.имя))
 }
 importLegacy(oldSlot,newSlot=oldSlot,approved=false){
  if(approved!==true)fail('Требуется явное согласие на импорт старого общего сохранения');
  oldSlot=name(oldSlot,'Старый слот');newSlot=name(newSlot,'Новый слот');let raw=this.storage.getItem('liter.game.'+oldSlot);if(raw===null)return false;
  if(bytes(raw)>this.maxSlotBytes)fail('Старое сохранение слишком велико');let snapshot;try{snapshot=gameSnapshot(JSON.parse(raw))}catch(e){fail('Старое сохранение повреждено: '+e.message)}
  return this.write('slot',newSlot,snapshot,{replace:false})
 }
}
class GameData{
 constructor(emit=()=>{}){this.emit=emit;this.reset()}
 reset(){this.settings=new Map();this.progress=new Map();this.definitions=new Map();this.tables=new Map();this.defaultLang='ru';this.language='ru'}
 setting(k,value){k=name(k,'Настройка');if(arguments.length<2)return this.settings.has(k)?safeTree(this.settings.get(k)):null;if(!this.settings.has(k)&&this.settings.size>=128)fail('До 128 настроек');let safe=safeTree(value,{maxBytes:64*1024,maxNodes:4000});const next=new Map(this.settings);next.set(k,safe);safeTree(Object.fromEntries(next),{maxBytes:192*1024,maxNodes:10000});this.settings=next;return safeTree(safe)}
 settingsList(){return safeTree(Object.fromEntries(this.settings))}
 removeSetting(k){return this.settings.delete(name(k,'Настройка'))}
 localize(tables,defaultLang='ru'){
  if(!plain(tables)||typeof defaultLang!=='string'||!/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{2,8}){0,3}$/.test(defaultLang))fail('Некорректная локализация');
  let normalized=safeTree(tables,{maxBytes:512*1024,maxNodes:6000}),langs=new Map(),keys=0;
  for(const [lang,row] of Object.entries(normalized)){if(!/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{2,8}){0,3}$/.test(lang)||!plain(row)||langs.size>=16)fail('До 16 языков с BCP-47-подобными кодами');let table=new Map();for(const [k,v] of Object.entries(row)){name(k,'Ключ перевода');if(typeof v!=='string'||v.length>4096||++keys>5000)fail('До 5000 текстов, каждый до 4096 символов');table.set(k,v)}langs.set(lang,table)}
  if(!langs.has(defaultLang))fail('Нет основного языка');let old=this.language;this.tables=langs;this.defaultLang=defaultLang;if(!langs.has(this.language))this.language=defaultLang;if(old!==this.language)this.emit('язык_изменён',{прежний:old,язык:this.language});return this.languages()
 }
 languages(){return [...this.tables.keys()]}
 lang(value){if(value===undefined)return this.language;if(typeof value!=='string'||!this.tables.has(value))fail('Неизвестный язык');let old=this.language;this.language=value;if(old!==value)this.emit('язык_изменён',{прежний:old,язык:value});return value}
 translate(k,args=[]){k=name(k,'Ключ перевода');if(!Array.isArray(args)||args.length>32||args.some(v=>v!==null&&!['string','number','boolean'].includes(typeof v)||typeof v==='number'&&!Number.isFinite(v)))fail('Аргументы перевода: массив до 32 простых значений');let text=this.tables.get(this.language)?.get(k)??this.tables.get(this.defaultLang)?.get(k)??k;return text.replace(/\{(\d{1,2})\}/g,(full,i)=>Number(i)<args.length?String(args[Number(i)]):full)}
 defineAchievement(k,target=1,description=''){k=name(k,'Достижение');if(!Number.isFinite(target)||target<=0||target>1e9||typeof description!=='string'||description.length>512)fail('Некорректное достижение');let old=this.definitions.get(k);if(!old&&this.definitions.size>=256)fail('До 256 достижений');if(old&&old.target!==target)fail('Цель достижения уже определена');this.definitions.set(k,{target,description});if(this.progress.has(k))this.progress.set(k,Math.min(target,this.progress.get(k)));return this.achievement(k)}
 achievement(k){k=name(k,'Достижение');const d=this.definitions.get(k);if(!d)fail('Неизвестное достижение '+k);let p=Math.min(d.target,this.progress.get(k)||0);return {имя:k,цель:d.target,описание:d.description,прогресс:p,получено:p>=d.target}}
 addProgress(k,delta=1){let before=this.achievement(k);if(!Number.isFinite(delta)||delta<0||delta>1e9)fail('Некорректный прогресс');if(!this.progress.has(before.имя)&&this.progress.size>=256)fail('До 256 записей прогресса');this.progress.set(before.имя,Math.min(before.цель,before.прогресс+delta));let after=this.achievement(k);if(!before.получено&&after.получено)this.emit('достижение:'+before.имя,after);return after}
 achievements(){return [...this.definitions.keys()].map(k=>this.achievement(k))}
 snapshot(){return {settings:this.settingsList(),progress:safeTree(Object.fromEntries(this.progress)),language:this.language}}
 static validateMeta(raw){
  if(!plain(raw)||Object.keys(raw).some(k=>!['settings','progress','language'].includes(k)))fail('Некорректные игровые данные');let settings=safeTree(raw.settings??{},{maxBytes:192*1024,maxNodes:10000}),progress=safeTree(raw.progress??{},{maxBytes:64*1024,maxNodes:2000}),language=raw.language??'ru';
  if(!plain(settings)||Object.keys(settings).length>128||!plain(progress)||Object.keys(progress).length>256||typeof language!=='string'||!/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{2,8}){0,3}$/.test(language))fail('Некорректные настройки/достижения');
  for(let k of Object.keys(settings))name(k,'Настройка');for(let [k,v] of Object.entries(progress)){name(k,'Достижение');if(!Number.isFinite(v)||v<0||v>1e9)fail('Некорректный progress')}
  return {settings,progress,language}
 }
 restore(raw){let data=GameData.validateMeta(raw),old=this.language;this.settings=new Map(Object.entries(data.settings));this.progress=new Map(Object.entries(data.progress));this.language=this.tables.size&&!this.tables.has(data.language)?this.defaultLang:data.language;if(old!==this.language)this.emit('язык_изменён',{прежний:old,язык:this.language});return this.snapshot()}
}
module.exports={GameStore,GameData,safeTree,gameSnapshot,idRe};
