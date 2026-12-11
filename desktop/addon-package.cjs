'use strict';
const path=require('node:path');
const {crc32}=require('node:zlib');
const {createHash}=require('node:crypto');
const contract=require('../engine/addon-contract.cjs');
const yauzl=require('yauzl');
const mib=1024*1024;
const fileTypes={'.obj':'model','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.m4a':'audio/mp4','.flac':'audio/flac'};
const text=new TextDecoder('utf-8',{fatal:true});
function validPath(value){
 return typeof value==='string'&&value.length>0&&value.length<=200&&!/[\\:\x00-\x1f]/.test(value)&&value.split('/').every(s=>s&&s!=='.'&&s!=='..');
}
async function readArchive(buffer){
 if(buffer.length>32*mib)throw Error('Архив больше 32 МБ');
 const zip=await yauzl.fromBufferPromise(buffer,{strictFileNames:true,validateEntrySizes:true}),files=new Map(),names=new Set();
 let total=0;
 try{
  if(zip.entryCount>256)throw Error('В пакете больше 256 записей');
  for await(const entry of zip.eachEntry()){
   const directory=entry.fileName.endsWith('/'),name=directory?entry.fileName.slice(0,-1):entry.fileName;
   if(!validPath(name)||names.has(name.toLowerCase()))throw Error('Недопустимый или повторяющийся путь');
   names.add(name.toLowerCase());
   const type=(entry.externalFileAttributes>>>16)&0xf000;
   if((type&&type!==(directory?0x4000:0x8000))||(entry.generalPurposeBitFlag&1))throw Error('Специальные или шифрованные записи не поддерживаются');
   if(directory){if(entry.uncompressedSize!==0)throw Error('Некорректный каталог');continue}
   if(entry.uncompressedSize>(name==='manifest.json'?65536:20*mib)||(total+=entry.uncompressedSize)>32*mib)throw Error('Превышен лимит распакованных данных');
   const stream=await zip.openReadStreamPromise(entry),chunks=[];let size=0;
   for await(const chunk of stream){size+=chunk.length;if(size>entry.uncompressedSize)throw Error('Некорректный размер записи');chunks.push(chunk)}
   const data=Buffer.concat(chunks,size);
   if(size!==entry.uncompressedSize||crc32(data)!==entry.crc32)throw Error('Повреждена запись архива');
   files.set(name,data);
  }
 }finally{zip.close()}
 return files;
}
async function inspectAddon(buffer,version){
 const files=await readArchive(buffer);if(!files.has('manifest.json'))throw Error('Отсутствует manifest.json');
 const m=contract.manifest(JSON.parse(text.decode(files.get('manifest.json'))),version);
 const roles=Object.entries(m.entrypoints),rawSources=Object.create(null);
 for(const [role,e] of roles){if(!files.has(e.path))throw Error('Нет точки входа '+e.path);rawSources[role]={language:e.language,code:text.decode(files.get(e.path))}}
 const sources=contract.sources(m,rawSources),assets=[];
 for(const name of m.assets){if(!files.has(name))throw Error('Нет ресурса '+name);const type=fileTypes[path.posix.extname(name).toLowerCase()];if(!type)throw Error('Неподдерживаемый ресурс аддона '+name);
  const data=files.get(name),key=m.id+'/'+name;if(key.length>200)throw Error('Слишком длинное имя ресурса');
  assets.push({name:key,kind:type==='model'?type:type.split('/')[0],data:type==='model'?text.decode(data):'data:'+type+';base64,'+data.toString('base64')});
 }
 if(!roles.length&&!assets.length)throw Error('Пустой аддон');
 return {id:m.id,name:m.name,version:m.version,kind:roles.length?'code':'resources',manifest:m,sources,permissions:m.permissions,entrypoints:roles.map(([role,e])=>role+' — '+e.path),
  dependencies:m.dependencies,platforms:m.exports,assetNames:m.assets,installable:true,assets,sha256:createHash('sha256').update(buffer).digest('hex')};
}
module.exports={inspectAddon};
