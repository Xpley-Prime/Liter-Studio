'use strict';
const path=require('node:path');
const {crc32,deflateRawSync}=require('node:zlib');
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

async function buildAddon(input,version){
 if(!input||typeof input!=='object'||!Array.isArray(input.assets||[]))throw Error('Некорректный проект аддона');
 const m=contract.manifest(input.manifest,version),sources=contract.sources(m,input.sources),assets=input.assets||[],entries=[],names=new Set();let total=0;
 function add(name,bytes){if(!validPath(name)||names.has(name.toLowerCase()))throw Error('Повторный путь в проекте аддона: '+name);names.add(name.toLowerCase());if(bytes.length>(name==='manifest.json'?65536:20*mib)||(total+=bytes.length)>32*mib)throw Error('Проект аддона превышает лимит ZIP');entries.push({name,bytes})}
 add('manifest.json',Buffer.from(JSON.stringify(m,null,2),'utf8'));
 for(const [role,e] of Object.entries(m.entrypoints))add(e.path,Buffer.from(sources[role].code,'utf8'));
 for(const name of m.assets){const a=assets.find(v=>v?.path===name),type=fileTypes[path.posix.extname(name).toLowerCase()];if(!a||!type||a.kind!==(type==='model'?'model':type.split('/')[0])||typeof a.data!=='string'||a.data.length>32*mib)throw Error('Некорректный ресурс '+name);
  let bytes;if(type==='model')bytes=Buffer.from(a.data,'utf8');else{const match=/^data:([^;,]+);base64,([A-Za-z0-9+/]*={0,2})$/.exec(a.data);if(!match||match[1]!==type)throw Error('Неверный тип ресурса '+name);bytes=Buffer.from(match[2],'base64');if(bytes.toString('base64')!==match[2])throw Error('Повреждён base64 ресурса '+name)}add(name,bytes)
 }
 if(assets.length!==m.assets.length)throw Error('Необъявленный или повторный ресурс');
 const local=[],central=[];let offset=0;
 for(const {name,bytes} of entries){const filename=Buffer.from(name,'utf8'),compressed=deflateRawSync(bytes),crc=crc32(bytes),l=Buffer.alloc(30),c=Buffer.alloc(46);
  l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(0x800,6);l.writeUInt16LE(8,8);l.writeUInt32LE(crc,14);l.writeUInt32LE(compressed.length,18);l.writeUInt32LE(bytes.length,22);l.writeUInt16LE(filename.length,26);
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE((3<<8)|20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(8,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(compressed.length,20);c.writeUInt32LE(bytes.length,24);c.writeUInt16LE(filename.length,28);c.writeUInt32LE((0o100644<<16)>>>0,38);c.writeUInt32LE(offset,42);
  local.push(l,filename,compressed);central.push(c,filename);offset+=l.length+filename.length+compressed.length
 }
 const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
 const result=Buffer.concat([...local,dir,end]);if(result.length>32*mib)throw Error('Готовый ZIP больше 32 МБ');await inspectAddon(result,version);return result
}


module.exports={inspectAddon,buildAddon};
