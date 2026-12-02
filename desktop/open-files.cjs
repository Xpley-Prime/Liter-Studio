'use strict';
const path=require('node:path'),fs=require('node:fs/promises'),{randomUUID}=require('node:crypto');
const {inspectAddon}=require('./addon-package.cjs');
function launchFiles(argv,cwd){
 return argv.filter(v=>typeof v==='string'&&!v.startsWith('-')&&/\.(ter|terproj|teraddon)$/i.test(v)).map(v=>path.resolve(cwd,v));
}
class OpenFiles{
 constructor(version){this.version=version;this.queue=[];this.current=null}
 add(argv,cwd){this.queue.push(...launchFiles(argv,cwd))}
 async next(){
  if(this.current||!this.queue.length)return null;
  const file=this.queue.shift(),ticket=randomUUID(),name=path.basename(file),kind=path.extname(file).toLowerCase().slice(1);
  this.current={ticket,file,kind};
  try{
   const handle=await fs.open(file,'r');let bytes;
   try{const stat=await handle.stat(),limit={ter:8,teraddon:32,terproj:128}[kind]*1024*1024;
    if(!stat.isFile()||stat.size>limit)throw Error('Неподдерживаемый тип или размер файла');
    bytes=Buffer.alloc(stat.size);let offset=0;
    while(offset<bytes.length){const {bytesRead}=await handle.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error('Размер файла изменился');offset+=bytesRead}
   }finally{await handle.close()}
   if(kind==='teraddon')return {kind,ticket,name,addon:await inspectAddon(bytes,this.version)};
   return {kind,ticket,name,text:new TextDecoder('utf-8',{fatal:true}).decode(bytes)};
  }catch(e){return {kind,ticket,name,error:e.message}}
 }
 finish(ticket,opened){if(!this.current||ticket!==this.current.ticket)throw Error('Запрос открытия устарел');
  const item=this.current;this.current=null;return opened&&item.kind==='terproj'?item.file:null;
 }
}
module.exports={OpenFiles,launchFiles};
