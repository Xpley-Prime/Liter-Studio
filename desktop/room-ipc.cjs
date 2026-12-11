'use strict';
const path=require('node:path'),{fileURLToPath}=require('node:url'),{RoomHost}=require('./room-host.cjs');
function installRoomIPC({ipcMain,dialog,window:win,entryPath}){
 const expected=path.resolve(entryPath),wc=win.webContents;
 const host=new RoomHost({authorize:async info=>{
  if(win.isDestroyed())return false;
  const exposure=info.mode==='lan'?'Откроется случайный входящий порт для игроков локальной сети. Windows может запросить разрешение в брандмауэре.':'Сервер будет доступен только на этом компьютере.';
  const answer=await dialog.showMessageBox(win,{type:'question',title:'Сетевой режим игры',message:'Создать комнату «'+info.name+'»?',detail:exposure+'\nУчастников: до '+info.maxPlayers+'. Не разрешайте соединения в недоверенной сети.',buttons:['Создать комнату','Отмена'],defaultId:1,cancelId:1,noLink:true});
  return answer.response===0
 }});
 const verify=e=>{if(wc.isDestroyed()||e.sender!==wc||e.senderFrame!==wc.mainFrame)throw Error('Недопустимый источник сетевой команды');let file;try{file=path.resolve(fileURLToPath(new URL(e.senderFrame.url)))}catch{throw Error('Недопустимый источник сетевой команды')}if(process.platform==='win32'?file.toLowerCase()!==expected.toLowerCase():file!==expected)throw Error('Недопустимый файл сетевой команды')};
 const handlers={roomCreate:r=>host.create(r),roomClose:l=>typeof l==='string'?host.close(l):false,roomInfo:l=>host.info(l),roomKick:(l,id)=>host.kick(l,id),roomPassword:(l,v)=>host.password(l,v),roomAccess:(l,v)=>host.access(l,v)};
 for(let [key,handler] of Object.entries(handlers))ipcMain.handle('liter:'+key,(e,...args)=>{verify(e);return handler(...args)});
 const stop=()=>host.close().catch(()=>{});
 wc.on('render-process-gone',stop);wc.on('did-start-navigation',(_e,_url,inPlace,isMainFrame)=>{if(isMainFrame&&!inPlace)stop()});
 win.once('closed',()=>{stop();for(let key of Object.keys(handlers))ipcMain.removeHandler('liter:'+key)});
 return {close:()=>host.close(),host}
}
module.exports={installRoomIPC};
