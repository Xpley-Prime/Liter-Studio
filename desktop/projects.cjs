'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const MAX=128*1024*1024,Codec=require('../engine/project-codec.cjs');
function checkId(id){if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Некорректный ID проекта');return id.toLowerCase()}
function normalizedRecord(r){if(!r||typeof r.name!=='string'||!r.name.trim()||r.name.length>120||!Number.isFinite(r.updated)||r.updated<0)throw Error('Некорректная запись каталога');checkId(r.id);const p=Codec.decode(r.project);Codec.legacyShape(p);return p}
function checkRecord(r,previous=null){const p=normalizedRecord(r),prior=p.projectIdentity60?.projectId===r.id?p.projectIdentity60:previous;const {text}=Codec.encode({...p,displayName:r.name,projectId:r.id,libraryUpdated:r.updated},{projectId:r.id,previous:prior});if(Buffer.byteLength(text,'utf8')>MAX)throw Error('Проект больше 128 МБ');return text}
async function ordinary(p,missing=false){try{let st=await fs.lstat(p);if(!st.isFile()||st.isSymbolicLink())throw Error('Ожидался обычный файл');if(st.size>MAX)throw Error('Файл больше 128 МБ');return st}catch(e){if(missing&&e.code==='ENOENT')return null;throw e}}
async function atomicWrite(file,text,backup=false){let dir=path.dirname(file);await fs.mkdir(dir,{recursive:true});let tmp=path.join(dir,'.liter-'+crypto.randomUUID()+'.tmp'),fd;try{let old=await ordinary(file,true);fd=await fs.open(tmp,'wx',0o600);await fd.writeFile(text,'utf8');await fd.sync();await fd.close();fd=null;if(old&&backup){let b=file+'.bak';await ordinary(b,true);let prev=await fs.readFile(file,'utf8');await atomicWrite(b,prev,false)}await fs.rename(tmp,file)}finally{await fd?.close().catch(()=>{});await fs.rm(tmp,{force:true}).catch(()=>{})}}
class ProjectLibrary{
 constructor(root,config){this.root=path.resolve(root);this.config=config;this.queue=Promise.resolve()}
 async init(){try{let c=JSON.parse(await fs.readFile(this.config,'utf8'));if(typeof c.root==='string'&&path.isAbsolute(c.root))this.root=c.root}catch{}await fs.mkdir(this.root,{recursive:true});this.root=await fs.realpath(this.root)}
 async setRoot(root){return this.serial(async()=>{if(typeof root!=='string'||!path.isAbsolute(root))throw Error('Неверная папка');await fs.mkdir(root,{recursive:true});let resolved=await fs.realpath(root);await atomicWrite(this.config,JSON.stringify({root:resolved}));this.root=resolved})}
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
   out.push({id,name:record.name,updated:record.updated,version:record.diskVersion,hasBackup:!!backup,backupOnly:!current});
  }
  return out;
 }
 list(){return this.serial(()=>this.listRecords())}
 getBackup(id){return this.serial(()=>this.read(id,true))}
 put(r){return this.serial(async()=>{let prior=null;try{prior=(await this.read(r.id))?.project.projectIdentity60}catch{}let text=checkRecord(r,prior);await atomicWrite(this.file(r.id),text,true);return {id:r.id}})}
 remove(id){return this.serial(async()=>{let file=this.file(id);if(!await ordinary(file,true))return false;let trash=path.join(this.root,'.trash');await fs.mkdir(trash,{recursive:true});if((await fs.lstat(trash)).isSymbolicLink()||!((await fs.lstat(trash)).isDirectory()))throw Error('Некорректная корзина');let suffix=Date.now()+'-'+crypto.randomUUID();await fs.rename(file,path.join(trash,path.basename(file)+'-'+suffix));let backup=file+'.bak';if(await ordinary(backup,true))await fs.rename(backup,path.join(trash,path.basename(backup)+'-'+suffix));return true})}
}
module.exports={ProjectLibrary,atomicWrite,checkId,checkRecord};
