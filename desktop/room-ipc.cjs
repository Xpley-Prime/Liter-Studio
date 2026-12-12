'use strict';
const path=require('node:path'),{fileURLToPath}=require('node:url'),{RoomHost}=require('./room-host.cjs');
const {discover}=require('./lan-discovery.cjs');
const registries=new WeakMap();
function installRoomIPC({ipcMain,dialog,window:win,entryPath}){
 const expected=path.resolve(entryPath),wc=win.webContents,scans=new Map();
 const host=new RoomHost({authorize:async info=>{
  if(win.isDestroyed())return false;
  const exposure=info.mode==='lan'?'Откроется случайный входящий TCP-порт и, если разрешено в игре, UDP-порт обнаружения комнат локальной сети. Windows может запросить разрешение в брандмауэре.':'Сервер будет доступен только на этом компьютере.';
  const answer=await dialog.showMessageBox(win,{type:'question',title:'Сетевой режим игры',message:'Создать комнату «'+info.name+'»?',detail:exposure+'\nУчастников: до '+info.maxPlayers+'. Не разрешайте соединения в недоверенной сети.',buttons:['Создать комнату','Отмена'],defaultId:1,cancelId:1,noLink:true});
  return answer.response===0
 }});
 const verify=e=>{if(wc.isDestroyed()||e.sender!==wc||e.senderFrame!==wc.mainFrame)throw Error('Недопустимый источник сетевой команды');let file;try{file=path.resolve(fileURLToPath(new URL(e.senderFrame.url)))}catch{throw Error('Недопустимый источник сетевой команды')}if(process.platform==='win32'?file.toLowerCase()!==expected.toLowerCase():file!==expected)throw Error('Недопустимый файл сетевой команды')};
 function cancelScan(id){if(typeof id!=='string')return false;let c=scans.get(id);if(!c)return false;c.abort();return true}
 async function search(request){if(!request||typeof request!=='object'||Object.keys(request).some(k=>!['id','code','timeout'].includes(k))||typeof request.id!=='string'||!/^[0-9a-f-]{36}$/i.test(request.id)||scans.has(request.id)||scans.size>=2)throw Error('LAN: неверный запрос или слишком много поисков');const c=new AbortController();scans.set(request.id,c);try{return await discover({code:request.code??null,timeout:request.timeout??900,signal:c.signal})}finally{scans.delete(request.id)}}
 const handlers={roomDiscover:search,roomCancelDiscovery:cancelScan,roomCreate:r=>host.create(r),roomClose:l=>typeof l==='string'?host.close(l):false,roomInfo:l=>host.info(l),roomKick:(l,id)=>host.kick(l,id),roomPassword:(l,v)=>host.password(l,v),roomAccess:(l,v)=>host.access(l,v)};
 let registry=registries.get(ipcMain);if(!registry){registry=new Map();registries.set(ipcMain,registry);for(let key of Object.keys(handlers))ipcMain.handle('liter:'+key,(event,...args)=>{const entry=registry.get(event.sender.id);if(!entry)throw Error('Недопустимое окно сетевой команды');entry.verify(event);return entry.handlers[key](...args)})}
 if(registry.has(wc.id))throw Error('Сетевые обработчики окна уже зарегистрированы');const windowId=wc.id;registry.set(windowId,{verify,handlers});
 const stop=()=>{for(let c of scans.values())c.abort();return host.close().catch(()=>{})};
 wc.on('render-process-gone',stop);wc.on('did-start-navigation',(_e,_url,inPlace,isMainFrame)=>{if(isMainFrame&&!inPlace)stop()});
 win.once('closed',()=>{stop();registry.delete(windowId);if(!registry.size){for(let key of Object.keys(handlers))ipcMain.removeHandler('liter:'+key);registries.delete(ipcMain)}});
 return {close:stop,host}
}
module.exports={installRoomIPC};
