'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const MAX=128*1024*1024,Codec=require('../engine/project-codec.cjs');
function checkId(id){if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Некорректный ID проекта');return id.toLowerCase()}
function normalizedRecord(r){if(!r||typeof r.name!=='string'||!r.name.trim()||r.name.length>120||!Number.isFinite(r.updated)||r.updated<0)throw Error('Некорректная запись каталога');checkId(r.id);const p=Codec.decode(r.project);Codec.legacyShape(p);return p}
function checkRecord(r,previous=null){const p=normalizedRecord(r),prior=p.projectIdentity60?.projectId===r.id?p.projectIdentity60:previous;const {text}=Codec.encode({...p,displayName:r.name,projectId:r.id,libraryUpdated:r.updated},{projectId:r.id,previous:prior});if(Buffer.byteLength(text,'utf8')>MAX)throw Error('Проект больше 128 МБ');return text}
async function ordinary(p,missing=false){try{let st=await fs.lstat(p);if(!st.isFile()||st.isSymbolicLink())throw Error('Ожидался обычный файл');if(st.size>MAX)throw Error('Файл больше 128 МБ');return st}catch(e){if(missing&&e.code==='ENOENT')return null;throw e}}
async function atomicWrite(file,text,backup=false){let dir=path.dirname(file);await fs.mkdir(dir,{recursive:true});let tmp=path.join(dir,'.liter-'+crypto.randomUUID()+'.tmp'),fd;try{let old=await ordinary(file,true);fd=await fs.open(tmp,'wx',0o600);await fd.writeFile(text,'utf8');await fd.sync();await fd.close();fd=null;if(old&&backup){let b=file+'.bak';await ordinary(b,true);let prev=await fs.readFile(file,'utf8');await atomicWrite(b,prev,false)}await fs.rename(tmp,file)}finally{await fd?.close().catch(()=>{});await fs.rm(tmp,{force:true}).catch(()=>{})}}
async function readableRoot115(root){
 if(typeof root!=='string'||!path.isAbsolute(root))throw Error('Неверная папка');
 await fs.mkdir(root,{recursive:true});
 const resolved=await fs.realpath(root);
 const directory=await fs.opendir(resolved);
 await directory.close();
 return resolved;
}

// Startup recovery is deliberately session-only. Changing the saved location
// is a separate, explicit action in Studio's project manager.
async function openLibrary115(library,dialog){
 let temporary=null;
 for(;;){
  try{
   if(temporary)library.root=await readableRoot115(temporary);
   else await library.init();
   return true;
  }catch(error){
   const {response}=await dialog.showMessageBox({
    type:'warning',title:'Liter Studio',message:'Не удалось открыть папку проектов',
    detail:[error.message,'Проверьте доступ к папке или выберите другую на этот запуск. Сохранённый путь и проекты останутся без изменений.'].join('\n\n'),
    buttons:['Повторить','Другая папка на этот запуск…','Выйти'],defaultId:0,cancelId:2,noLink:true
   });
   if(response===2)return false;
   temporary=null;
   if(response===1){
    const choice=await dialog.showOpenDialog({title:'Папка проектов на этот запуск',properties:['openDirectory','createDirectory']});
    if(!choice.canceled)temporary=choice.filePaths[0];
   }
  }
 }
}
class ProjectLibrary{
 constructor(root,config){this.root=path.resolve(root);this.config=config;this.queue=Promise.resolve()}
 async init(){
  let config;
  try{config=await fs.readFile(this.config,'utf8')}
  catch(error){if(error.code!=='ENOENT')throw error}
  let root=this.root;
  if(config!==undefined){
   let saved;
   try{saved=JSON.parse(config)}catch{throw Error('Повреждены настройки папки проектов')}
   if(typeof saved?.root!=='string'||!path.isAbsolute(saved.root))throw Error('Неверный путь в настройках папки проектов');
   root=saved.root;
  }
  this.root=await readableRoot115(root);
 }
 async setRoot(root){return this.serial(async()=>{
  const resolved=await readableRoot115(root);
  await atomicWrite(this.config,JSON.stringify({root:resolved}));this.root=resolved
 })}
 serial(fn){let p=this.queue.then(fn);this.queue=p.catch(()=>{});return p}
 file(id){return path.join(this.root,checkId(id)+'.terproj')}
 async read(id,backup=false){let f=this.file(id)+(backup?'.bak':''),disk;try{await ordinary(f);disk=JSON.parse(await fs.readFile(f,'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}let project=Codec.decode(disk),r={id:checkId(id),name:String(project.displayName||'Проект'),updated:Number(project.libraryUpdated)||0,project,diskVersion:disk.version};normalizedRecord(r);return r}
 get(id){return this.serial(()=>this.read(id))}
async listRecords(){
  const ids=new Set(),out=[];
  for(const entry of await fs.readdir(this.root,{withFileTypes:true})){
   if(!entry.isFile())continue;
   const name=entry.name.match(/^([a-f0-9-]{36})\.terproj(?:\.bak)?$/i);
   if(name){try{ids.add(checkId(name[1]))}catch{}}
  }
  for(const id of ids){
   let current,backup;
   try{current=await this.read(id)}catch{}
   try{if(current)backup=await ordinary(this.file(id)+'.bak',true);else backup=await this.read(id,true)}catch{}
   const record=current||backup;if(!record)continue;
   out.push({id,name:record.name,updated:record.updated,version:record.diskVersion,hasBackup:!!backup,backupOnly:!current,cover:Codec.coverPreview(record.project.cover)});
  }
  return out;
 }
 list(){return this.serial(()=>this.listRecords())}
 getBackup(id){return this.serial(()=>this.read(id,true))}
 put(r){return this.serial(async()=>{
  let prior=null,rotate=true;
  try{prior=(await this.read(r.id))?.project.projectIdentity60}
  catch(error){
   // A bad primary is not a newer backup. Never replace a readable .bak
   // with unparseable project data. Real I/O errors must stop the write.
   if(error.code)throw error;
   try{
    const recovery=await this.read(r.id,true);
    if(recovery){prior=recovery.project.projectIdentity60;rotate=false}
   }catch(backupError){if(backupError.code)throw backupError}
  }
  const text=checkRecord(r,prior);
  await atomicWrite(this.file(r.id),text,rotate);return {id:r.id}
 })}
 async trashRoot(create=false){const dir=path.join(this.root,'.trash');if(create)await fs.mkdir(dir,{recursive:true});let st;try{st=await fs.lstat(dir)}catch(e){if(e.code==='ENOENT'&&!create)return null;throw e}if(st.isSymbolicLink()||!st.isDirectory())throw Error('Некорректная корзина');return dir}
 async readTrash(name){if(typeof name!=='string'||!/^([a-f0-9-]{36})\.terproj-(\d{10,16})-([a-f0-9-]{36})$/i.test(name))throw Error('Некорректная запись корзины');const match=name.match(/^([a-f0-9-]{36})\.terproj-(\d{10,16})-([a-f0-9-]{36})$/i);checkId(match[1]);checkId(match[3]);const dir=await this.trashRoot();if(!dir)return null;const file=path.join(dir,name);try{await ordinary(file)}catch(e){if(e.code==='ENOENT')return null;throw e}let disk,project,backupOnly=false;try{disk=JSON.parse(await fs.readFile(file,'utf8'));project=Codec.decode(disk)}catch(e){const backup=path.join(dir,match[1]+'.terproj.bak-'+match[2]+'-'+match[3]);await ordinary(backup);disk=JSON.parse(await fs.readFile(backup,'utf8'));project=Codec.decode(disk);backupOnly=true}return {trashId:name,id:match[1],name:String(project.displayName||project.name||'Проект'),deletedAt:Number(match[2]),version:disk.version,cover:Codec.coverPreview(project.cover),backupOnly,project}}
 listTrash(){return this.serial(async()=>{const dir=await this.trashRoot();if(!dir)return [];let names=(await fs.readdir(dir,{withFileTypes:true})).filter(e=>e.isFile()&&/^[a-f0-9-]{36}\.terproj-\d{10,16}-[a-f0-9-]{36}$/i.test(e.name)).map(e=>e.name);names.sort((a,b)=>Number(b.split('.terproj-')[1].split('-')[0])-Number(a.split('.terproj-')[1].split('-')[0]));let out=[];for(let name of names.slice(0,100))try{let r=await this.readTrash(name);if(r){delete r.project;out.push(r)}}catch{}return out})}
 getTrash(name){return this.serial(()=>this.readTrash(name))}
 remove(id){return this.serial(async()=>{let file=this.file(id);if(!await ordinary(file,true))return false;const trash=await this.trashRoot(true),suffix=Date.now()+'-'+crypto.randomUUID(),dest=path.join(trash,path.basename(file)+'-'+suffix),backup=file+'.bak',backupDest=path.join(trash,path.basename(backup)+'-'+suffix),hasBackup=!!await ordinary(backup,true);await fs.rename(file,dest);try{if(hasBackup)await fs.rename(backup,backupDest)}catch(e){await fs.rename(dest,file);throw e}return true})}
}
module.exports={ProjectLibrary,atomicWrite,checkId,checkRecord,openLibrary115};
