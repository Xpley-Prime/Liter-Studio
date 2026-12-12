'use strict';
const Multiplayer=require('./multiplayer-settings.cjs');
const FORMAT='liter-studio-project',VERSION=3,MAX=128*1024*1024;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const own=(o,k)=>Object.hasOwn(o,k);
const idOk=v=>typeof v==='string'&&UUID.test(v);
const safeKey=k=>!['__proto__','prototype','constructor'].includes(k);
function uuid(){if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();const b=new Uint8Array(16);globalThis.crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;let x=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');return x.slice(0,8)+'-'+x.slice(8,12)+'-'+x.slice(12,16)+'-'+x.slice(16,20)+'-'+x.slice(20)}
function fail(message){throw Error('Проект v3: '+message)}
function fields(o,allowed,required=[]){if(!plain(o)||Object.keys(o).some(k=>!safeKey(k)||!allowed.includes(k))||required.some(k=>!own(o,k)))fail('некорректные поля')}
function rows(v,max,label){if(!Array.isArray(v)||v.length>max)fail('некорректный список '+label);return v}
function string(v,max,label,empty=false){if(typeof v!=='string'||v.length>max||!empty&&!v.trim()||/[\x00]/.test(v))fail('некорректное '+label);return v}
function clone(v){if(v===undefined)return undefined;let out=JSON.parse(JSON.stringify(v)),nodes=0;const visit=(x,depth)=>{if(++nodes>2000000||depth>64)fail('структура расширения превышает лимит');if(!x||typeof x!=='object')return;for(let k of Object.keys(x)){if(!safeKey(k))fail('опасный ключ расширения '+k);visit(x[k],depth+1)}};visit(out,0);return out}
function extras(o,known){let out=Object.create(null);for(let k of Object.keys(o)){if(!safeKey(k))fail('опасный ключ '+k);if(!known.includes(k)&&o[k]!==undefined)out[k]=clone(o[k])}return out}
function assignExtras(target,v,known){
 if(v===undefined)return target;if(!plain(v))fail('расширения должны быть словарём');
 for(let k of Object.keys(v)){if(!safeKey(k)||known.includes(k)||own(target,k))fail('конфликт расширения '+k);target[k]=clone(v[k])}
 return target
}
const legacyKeys=['version','name','code','active','scripts','controls','assets','sceneLibrary','levelPrefabs','particleEffects','textureClips','audioEdits50','addonLock','addonStorage55','addonBackups54','storageId55','exportSettings58','projectId','displayName','libraryUpdated','projectIdentity60','projectMigrationWarnings60','legacyProjectId60'];
const resourceSectionMap={prefabs:'levelPrefabs',particles:'particleEffects',textureClips:'textureClips',audioEdits:'audioEdits50'};
const assetKnown=['name','kind','data','rig','paintDocument','materials48'];
const sceneKnown=['version','id','name','script','assets'];
const key=(...parts)=>JSON.stringify(parts);
function legacyShape(p){
 if(!plain(p)||![1,2].includes(p.version)||typeof p.code!=='string'||p.code.length>2000000||!Array.isArray(p.assets)||p.assets.length>1000||!Array.isArray(p.scripts||[])||!Array.isArray(p.controls||[]))fail('некорректный старый проект');
 if(p.multiplayer73!==undefined)Multiplayer.normalize(p.multiplayer73);return p
}
function managedBlocks(source){
 const out=[],warnings=[],marks=[...source.matchAll(/^# (>>> ЛИТЕР УРОВЕНЬ|<<< ЛИТЕР УРОВЕНЬ|НАЧАЛО ВИЗУАЛЬНОГО GUI|КОНЕЦ ВИЗУАЛЬНОГО GUI|>>> ЛИТЕР ШКАЛА ([\w-]+)|<<< ЛИТЕР ШКАЛА ([\w-]+))\r?$/gm)],seen=new Set();
 for(let i=0;i<marks.length;i++){
  let a=marks[i],name=a[1],kind=name==='>>> ЛИТЕР УРОВЕНЬ'?'level':name==='НАЧАЛО ВИЗУАЛЬНОГО GUI'?'gui':a[2]?'timeline':null;if(!kind)continue;
  let marker=kind==='timeline'?a[2]:'main',endText=kind==='level'?'<<< ЛИТЕР УРОВЕНЬ':kind==='gui'?'КОНЕЦ ВИЗУАЛЬНОГО GUI':'<<< ЛИТЕР ШКАЛА '+marker,b=marks[i+1],signature=kind+':'+marker;
  if(!b||b[1]!==endText||seen.has(signature)){warnings.push('Сохранён как обычный текст: '+name);continue}
  let end=b.index+b[0].length,block=source.slice(a.index,end),line=block.split(/\r?\n/)[1]||'',prefix=kind==='level'?'# ДАННЫЕ ':kind==='gui'?'# GUI ':'# ДАННЫЕ ШКАЛЫ ';
  try{if(!line.startsWith(prefix))throw Error();let data=JSON.parse(line.slice(prefix.length));if(kind==='timeline'?!plain(data):!Array.isArray(data))throw Error()}
  catch{warnings.push('Сохранён как обычный текст: '+name);i++;continue}
  seen.add(signature);out.push({kind,marker,start:a.index,end,block});i++;
 }return {blocks:out,warnings}
}
function encode(input,{projectId=null,previous=null,idFactory=uuid}={}){
 if(input?.version===3)input=decode(input);const p=legacyShape(input),prior=previous||p.projectIdentity60||null;
 let projectUid=projectId??(idOk(prior?.projectId)?prior.projectId:idOk(p.projectId)?p.projectId:idFactory());
 if(!idOk(projectUid))fail('неверный ID проекта');
 const priorIds=prior?.projectId===projectUid&&plain(prior.ids)?prior.ids:{},ids=Object.create(null),used=new Set([projectUid]);
 function uid(k){let existing=priorIds[k],id=idOk(existing)&&!used.has(existing)?existing:idFactory();if(!idOk(id)||used.has(id))fail('коллизия ID');used.add(id);ids[k]=id;return id}
 const resources={materials:[],animations:[],paint:[],gui:[],levels:[]},warnings=[],scripts=[],scriptIds=new Map(),scriptPaths=new Set();
 function script(path,source){string(path,200,'путь скрипта',true);string(source,2000000,'сценарий',true);if(scriptPaths.has(path))fail('повторный скрипт '+path);scriptPaths.add(path);
  const scriptUid=uid(key('script',path));scriptIds.set(path,scriptUid);const {blocks,warnings:notes}=managedBlocks(source);for(let n of notes)warnings.push((path||p.name||'main')+': '+n);
  let parts=[],offset=0;
  for(let b of blocks){if(b.start>offset)parts.push({text:source.slice(offset,b.start)});let rid=uid(key('managed',path,b.kind,b.marker)),record={uid:rid,kind:b.kind,scriptUid,marker:b.marker,block:b.block};(b.kind==='gui'?resources.gui:b.kind==='level'?resources.levels:resources.animations).push(record);parts.push({resource:rid});offset=b.end}
  if(offset<source.length||!parts.length)parts.push({text:source.slice(offset)});scripts.push({uid:scriptUid,path,parts});return scriptUid
 }
 let entryUid=script('',p.code);
 for(let row of rows(p.scripts||[],1000,'скриптов')){if(!Array.isArray(row)||row.length!==2)fail('некорректный скрипт');if(row[0]===''){if(row[1]!==p.code)fail('конфликт главного сценария');continue}script(row[0],row[1])}
 let activeUid=scriptIds.get(p.active||'');if(!activeUid)fail('активный скрипт отсутствует');
 function asset(a,scope){
  if(!plain(a))fail('некорректный ресурс');let name=string(a.name,200,'имя ресурса'),kind=a.kind;if(!['model','image','audio','font'].includes(kind))fail('тип ресурса');
  const assetUid=uid(key('asset',scope,name)),record={uid:assetUid,name,kind,data:string(a.data,32*1024*1024,'данные ресурса',true)},ext=extras(a,assetKnown);
  if(Object.keys(ext).length)record.extensions=ext;
  if(a.materials48!==undefined){record.materials=rows(a.materials48,1000,'материалов').map((material,slot)=>{let rid=uid(key('material',scope,name,slot));resources.materials.push({uid:rid,assetUid,slot,data:clone(material)});return rid})}
  if(a.rig!==undefined){let rid=uid(key('rig',scope,name)),data=clone(a.rig),rigRow={uid:rid,kind:'rig',assetUid,data};if(plain(data)&&plain(data.clips)){rigRow.clips=Object.entries(data.clips).map(([clipName,frames])=>{let clipUid=uid(key('skeletalClip',scope,name,clipName));resources.animations.push({uid:clipUid,kind:'skeletalClip',assetUid,name:clipName,data:clone(frames)});return clipUid});delete data.clips}resources.animations.push(rigRow);record.rig=rid}
  if(a.paintDocument!==undefined){let rid=uid(key('paint',scope,name));resources.paint.push({uid:rid,assetUid,data:clone(a.paintDocument)});record.paint=rid}
  return record
 }
 function assets(list,scope){let names=new Set();return rows(list,1000,'ресурсов').map(a=>{if(names.has(a?.name))fail('повторный ресурс '+a.name);names.add(a?.name);return asset(a,scope)})}
 const sharedAssets=assets(p.assets,'shared'),scenes=[{uid:uid(key('scene','главная')),runtimeId:'главная',name:'Главная сцена',scriptUid:entryUid,main:true}],sceneIds=new Set(['главная']);
 for(let row of rows(p.sceneLibrary||[],1000,'сцен')){if(!plain(row))fail('некорректная сцена');let runtimeId=string(row.id,200,'ID сцены'),name=string(row.name,200,'имя сцены'),scriptUid=scriptIds.get(row.script);if(sceneIds.has(runtimeId)||!scriptUid||scriptUid===entryUid)fail('неверная ссылка сцены');sceneIds.add(runtimeId);
  let r={uid:uid(key('scene',runtimeId)),runtimeId,name,scriptUid,version:row.version??1};if(row.assets!==undefined)r.assets=assets(row.assets,runtimeId);let ext=extras(row,sceneKnown);if(Object.keys(ext).length)r.extensions=ext;scenes.push(r)}
 for(let [section,old] of Object.entries(resourceSectionMap))if(p[old]!==undefined){
  let usedKeys=new Set();resources[section]=rows(p[old],1000,section).map((v,i)=>{let k=String(v?.id||v?.name||i);let base=k,suffix=0;while(usedKeys.has(k))k=base+':'+i+':'+(++suffix);usedKeys.add(k);return {uid:uid(key(section,k)),key:k,data:clone(v)}})
 }
 const project={uid:projectUid,name:string(p.name||'main.ter',200,'имя проекта'),sceneLibraryPresent:own(p,'sceneLibrary')};
 for(let k of ['displayName','libraryUpdated'])if(p[k]!==undefined)project[k]=clone(p[k]);
 if(p.legacyProjectId60!==undefined)project.legacyId=clone(p.legacyProjectId60);else if(p.projectId!==undefined&&!idOk(p.projectId))project.legacyId=clone(p.projectId);
 if(warnings.length)project.migrationWarnings=warnings.slice(0,1000);
 const settings={controls:clone(p.controls||[])};if(p.exportSettings58!==undefined)settings.export=clone(p.exportSettings58);
 const addons={};for(let [k,old] of [['lock','addonLock'],['storage','addonStorage55'],['backups','addonBackups54'],['storageId','storageId55']])if(p[old]!==undefined)addons[k]=clone(p[old]);
 const file={version:VERSION,format:FORMAT,project,entryScriptUid:entryUid,activeScriptUid:activeUid,scripts,scenes,assets:sharedAssets,resources,settings,addons,extensions:extras(p,legacyKeys)};
 const text=JSON.stringify(file);if(new TextEncoder().encode(text).byteLength>MAX)fail('проект больше 128 МБ');
 return {file,text,identity:{projectId:projectUid,ids},warnings}
}
function decode(file){
 if(file?.version!==3)return legacyShape(file);
 fields(file,['version','format','project','entryScriptUid','activeScriptUid','scripts','scenes','assets','resources','settings','addons','extensions'],['version','format','project','entryScriptUid','activeScriptUid','scripts','scenes','assets','resources','settings','addons','extensions']);
 if(file.format!==FORMAT)fail('неподдерживаемый формат');const p=file.project;
 fields(p,['uid','name','displayName','libraryUpdated','sceneLibraryPresent','legacyId','migrationWarnings'],['uid','name','sceneLibraryPresent']);if(!idOk(p.uid)||typeof p.sceneLibraryPresent!=='boolean')fail('ID проекта');if(own(p,'displayName'))string(p.displayName,120,'название проекта');if(own(p,'libraryUpdated')&&(!Number.isFinite(p.libraryUpdated)||p.libraryUpdated<0))fail('неверная дата проекта');
 const used=new Set([p.uid]),ids=Object.create(null),resourceMap=new Map(),consumed=new Set(),allAssets=new Map(),scriptMap=new Map(),scriptPaths=new Set();
 function claim(id,k){if(!idOk(id)||used.has(id)||own(ids,k))fail('повторный или неверный ID '+id);used.add(id);ids[k]=id;return id}
 const resources=file.resources,sections=['materials','animations','paint','gui','levels',...Object.keys(resourceSectionMap)];fields(resources,sections,['materials','animations','paint','gui','levels']);
 function indexResource(section,r){if(!plain(r)||!idOk(r.uid)||resourceMap.has(r.uid))fail('повторный ID ресурса');resourceMap.set(r.uid,{section,r})}
 for(let section of sections)if(resources[section]!==undefined)for(let r of rows(resources[section],3000,section))indexResource(section,r);
 function take(id,section,extra){let item=resourceMap.get(id);if(!item||item.section!==section||consumed.has(id))fail('неверная ссылка ресурса '+id);consumed.add(id);if(extra&&!extra(item.r))fail('ресурс относится к другому владельцу');return item.r}
 function script(row){fields(row,['uid','path','parts'],['uid','path','parts']);let path=string(row.path,200,'путь скрипта',true);if(scriptPaths.has(path))fail('повторный путь скрипта');scriptPaths.add(path);claim(row.uid,key('script',path));let parts=[];
  for(let part of rows(row.parts,3000,'частей скрипта')){fields(part,['text','resource']);if(own(part,'text')===own(part,'resource'))fail('некорректная часть скрипта');if(own(part,'text')){parts.push(string(part.text,2000000,'текст скрипта',true));continue}
   let item=resourceMap.get(part.resource);if(!item||!['gui','levels','animations'].includes(item.section))fail('неверная ссылка блока');let r=take(part.resource,item.section,x=>x.scriptUid===row.uid);fields(r,['uid','kind','scriptUid','marker','block'],['uid','kind','scriptUid','marker','block']);
   let expected=item.section==='gui'?'gui':item.section==='levels'?'level':'timeline';if(r.kind!==expected)fail('тип блока');let marker=string(r.marker,200,'маркер блока'),block=string(r.block,2000000,'блок',true),parsed=managedBlocks(block);if(parsed.blocks.length!==1||parsed.blocks[0].start!==0||parsed.blocks[0].end!==block.length||parsed.blocks[0].kind!==expected||parsed.blocks[0].marker!==marker)fail('повреждённый managed block');claim(r.uid,key('managed',path,expected,marker));parts.push(block)
  }
  let source=parts.join('');string(source,2000000,'скрипт',true);scriptMap.set(row.uid,{path,source})
 }
 for(let row of rows(file.scripts,1001,'скриптов'))script(row);
 const entry=scriptMap.get(file.entryScriptUid),active=scriptMap.get(file.activeScriptUid);if(!entry||entry.path!==''||!active)fail('нет главного или активного сценария');
 function asset(row,scope){fields(row,['uid','name','kind','data','extensions','materials','rig','paint'],['uid','name','kind','data']);let name=string(row.name,200,'имя ресурса'),kind=row.kind;if(!['model','image','audio','font'].includes(kind)||allAssets.has(row.uid))fail('некорректный ресурс');claim(row.uid,key('asset',scope,name));let a={name,kind,data:string(row.data,32*1024*1024,'данные ресурса',true)};allAssets.set(row.uid,a);
  if(row.materials!==undefined){if(kind!=='model')fail('материалы модели');a.materials48=rows(row.materials,1000,'ссылок материалов').map((id,slot)=>{let r=take(id,'materials',x=>x.assetUid===row.uid);fields(r,['uid','assetUid','slot','data'],['uid','assetUid','slot','data']);if(r.slot!==slot)fail('порядок материалов');claim(r.uid,key('material',scope,name,slot));return clone(r.data)})}
  if(row.rig!==undefined){if(kind!=='model')fail('скелет модели');let r=take(row.rig,'animations',x=>x.assetUid===row.uid);fields(r,['uid','kind','assetUid','data','clips'],['uid','kind','assetUid','data']);if(r.kind!=='rig')fail('тип скелета');claim(r.uid,key('rig',scope,name));a.rig=clone(r.data);if(r.clips!==undefined){if(!plain(a.rig)||own(a.rig,'clips'))fail('конфликт клипов скелета');let clips=Object.create(null);for(let id of rows(r.clips,1000,'клипов')){let clip=take(id,'animations',x=>x.assetUid===row.uid);fields(clip,['uid','kind','assetUid','name','data'],['uid','kind','assetUid','name','data']);let clipName=string(clip.name,200,'имя клипа');if(clip.kind!=='skeletalClip'||!safeKey(clipName)||own(clips,clipName))fail('тип или имя клипа');claim(clip.uid,key('skeletalClip',scope,name,clipName));clips[clipName]=clone(clip.data)}a.rig.clips=clips}}
  if(row.paint!==undefined){if(kind!=='image')fail('слои изображения');let r=take(row.paint,'paint',x=>x.assetUid===row.uid);fields(r,['uid','assetUid','data'],['uid','assetUid','data']);claim(r.uid,key('paint',scope,name));a.paintDocument=clone(r.data)}
  return assignExtras(a,row.extensions,assetKnown)
 }
 function assetList(list,scope){let names=new Set();return rows(list,1000,'ресурсов').map(row=>{if(names.has(row?.name))fail('повторный ресурс '+row.name);names.add(row?.name);return asset(row,scope)})}
 let out={version:2,name:string(p.name,200,'имя проекта'),code:entry.source,active:active.path,scripts:[...scriptMap.values()].filter(r=>r.path!=='').map(r=>[r.path,r.source]),assets:assetList(file.assets,'shared')};
 let scenes=[],sceneIds=new Set(),mainCount=0;
 for(let row of rows(file.scenes,1001,'сцен')){fields(row,['uid','runtimeId','name','scriptUid','main','version','assets','extensions'],['uid','runtimeId','name','scriptUid']);let rid=string(row.runtimeId,200,'ID сцены'),name=string(row.name,200,'имя сцены'),script=scriptMap.get(row.scriptUid);if(!script||sceneIds.has(rid))fail('ссылка сцены');sceneIds.add(rid);claim(row.uid,key('scene',rid));
  if(row.main===true){if(rid!=='главная'||row.scriptUid!==file.entryScriptUid||row.assets!==undefined||++mainCount!==1)fail('главная сцена');continue}
  if(rid==='главная'||script.path==='')fail('неверная отдельная сцена');let s={version:row.version??1,id:rid,name,script:script.path};if(row.assets!==undefined)s.assets=assetList(row.assets,rid);assignExtras(s,row.extensions,sceneKnown);scenes.push(s)
 }
 if(mainCount!==1)fail('нет главной сцены');if(scenes.length||p.sceneLibraryPresent)out.sceneLibrary=scenes;
 for(let [section,old] of Object.entries(resourceSectionMap))if(resources[section]!==undefined){out[old]=resources[section].map(r=>{fields(r,['uid','key','data'],['uid','key','data']);let item=take(r.uid,section);let k=string(r.key,300,'ключ ресурса');claim(item.uid,key(section,k));return clone(r.data)})}
 if(consumed.size!==resourceMap.size)fail('неиспользованный или потерянный ресурс');
 fields(file.settings,['controls','export'],['controls']);out.controls=clone(rows(file.settings.controls,1000,'управления'));if(own(file.settings,'export'))out.exportSettings58=clone(file.settings.export);
 fields(file.addons,['lock','storage','backups','storageId']);for(let [k,old] of [['lock','addonLock'],['storage','addonStorage55'],['backups','addonBackups54'],['storageId','storageId55']])if(own(file.addons,k))out[old]=clone(file.addons[k]);
 for(let k of ['displayName','libraryUpdated'])if(own(p,k))out[k]=clone(p[k]);out.projectId=p.uid;if(own(p,'legacyId'))out.legacyProjectId60=clone(p.legacyId);if(own(p,'migrationWarnings'))out.projectMigrationWarnings60=clone(rows(p.migrationWarnings,1000,'предупреждений'));
 assignExtras(out,file.extensions,legacyKeys);if(out.multiplayer73!==undefined)Multiplayer.normalize(out.multiplayer73);out.projectIdentity60={projectId:p.uid,ids};return out
}
function renameIdentity(identity,category,scope,oldName,newName){
 if(!plain(identity)||!plain(identity.ids)||!['asset','script'].includes(category))return;
 let changes=[];for(let [k,id] of Object.entries(identity.ids)){let p;try{p=JSON.parse(k)}catch{continue}if(!Array.isArray(p))continue;
  if(category==='asset'&&['asset','material','rig','skeletalClip','paint'].includes(p[0])&&p[1]===scope&&p[2]===oldName){p[2]=newName;changes.push([k,JSON.stringify(p),id])}
  if(category==='script'&&['script','managed'].includes(p[0])&&p[1]===oldName){p[1]=newName;changes.push([k,JSON.stringify(p),id])}
 }
 for(let [old,next,id] of changes){delete identity.ids[old];identity.ids[next]=id}
}
function coverPreview(value){if(typeof value!=='string'||value.length>512*1024||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return null;try{let h=atob(value.slice(22,66));if(h.length<24||h.charCodeAt(0)!==137||h.slice(1,4)!=='PNG'||h.slice(12,16)!=='IHDR')return null;let n=i=>((h.charCodeAt(i)<<24)>>>0)+(h.charCodeAt(i+1)<<16)+(h.charCodeAt(i+2)<<8)+h.charCodeAt(i+3),w=n(16),height=n(20);return w>0&&w<=1024&&height>0&&height<=1024?value:null}catch{return null}}
module.exports={...require('./raster-guard.cjs'),...require('./source-edits.cjs'),FORMAT,VERSION,encode,decode,legacyShape,managedBlocks,renameIdentity,idOk,coverPreview};
