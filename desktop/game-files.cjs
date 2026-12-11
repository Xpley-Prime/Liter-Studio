'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{atomicWrite}=require('./projects.cjs'),{filename,extensions}=require('../engine/capabilities.cjs'),{MAX_FILE}=require('../engine/capability-archive.cjs');
class GameFiles{
 constructor(dialog,window){this.dialog=dialog;this.window=window;this.busy=false}
 async exclusive(fn){if(this.busy)throw Error('Другое файловое окно уже открыто');this.busy=true;try{return await fn()}finally{this.busy=false}}
 read(ext=[]){ext=extensions(ext);return this.exclusive(async()=>{
  const request={title:'Игра запрашивает файл — выберите сами',properties:['openFile']};if(ext.length)request.filters=[{name:'Разрешённые типы',extensions:ext}];
  const choice=await this.dialog.showOpenDialog(this.window,request);if(choice.canceled)return null;
  const file=choice.filePaths?.[0];if(typeof file!=='string'||!path.isAbsolute(file))throw Error('Неверный результат выбора файла');
  const name=filename(path.basename(file));if(ext.length&&!ext.includes(path.extname(name).slice(1).toLowerCase()))throw Error('Файл не соответствует разрешённым расширениям');
  const handle=await fs.open(file,'r');try{const stat=await handle.stat();if(!stat.isFile()||stat.size>MAX_FILE)throw Error('Файл должен быть обычным и не больше 2 МиБ');const bytes=Buffer.alloc(stat.size);let off=0;while(off<bytes.length){const result=await handle.read(bytes,off,bytes.length-off,off);if(!result.bytesRead)throw Error('Размер файла изменился');off+=result.bytesRead}if((await handle.stat()).size!==stat.size)throw Error('Размер файла изменился');return {name,bytes:new Uint8Array(bytes)}}finally{await handle.close()}
 })}
 write(name,bytes){name=filename(name);if(!(bytes instanceof Uint8Array)||bytes.byteLength>MAX_FILE)throw Error('Данные файла до 2 МиБ');const copy=Buffer.from(bytes);return this.exclusive(async()=>{
  const d=await this.dialog.showSaveDialog(this.window,{title:'Игра запрашивает сохранение файла — выберите место',defaultPath:name});if(d.canceled)return null;const file=d.filePath;if(typeof file!=='string'||!path.isAbsolute(file))throw Error('Неверный результат выбора файла');
  await atomicWrite(file,copy,false);return {name:path.basename(file),size:copy.length}
 })}
}
module.exports={GameFiles};
