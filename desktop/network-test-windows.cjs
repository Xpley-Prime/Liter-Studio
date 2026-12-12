'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),{installRoomIPC}=require('./room-ipc.cjs');
class NetworkTestWindows{
 constructor({app,BrowserWindow,dialog,ipcMain}){Object.assign(this,{app,BrowserWindow,dialog,ipcMain});this.windows=new Map();this.pending=0;this.epoch=0}
 async open(request){
  if(!request||typeof request.html!=='string'||Buffer.byteLength(request.html)>128*1024*1024||!request.html.startsWith('<!doctype html>')||!request.html.includes('gameStart')||typeof request.name!=='string'||request.name.length>256)throw Error('Некорректная тестовая игра');
  if(this.windows.size+this.pending>=4)throw Error('До четырёх независимых тестовых клиентов');
  this.pending++;const epoch=this.epoch;let root,entry;
  try{
   const base=this.app.getPath('temp');root=await fs.mkdtemp(path.join(base,'liter-test-client-'));const file=path.join(root,'game.html');await fs.writeFile(file,request.html,'utf8');if(epoch!==this.epoch)throw Error('Открытие тестового клиента отменено');
   const id=crypto.randomUUID(),win=new this.BrowserWindow({width:1120,height:760,minWidth:640,minHeight:400,show:false,title:'Тестовый клиент · '+request.name.slice(0,100),backgroundColor:'#171c24',webPreferences:{preload:path.join(__dirname,'room-preload.cjs'),partition:'liter-test-'+id,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
   const wc=win.webContents,allowed=(c,p,d)=>c===wc&&['pointerLock','fullscreen'].includes(p)&&d?.isMainFrame!==false;
   wc.session.setPermissionRequestHandler((c,p,cb,d)=>cb(allowed(c,p,d)));wc.session.setPermissionCheckHandler((c,p,o,d)=>allowed(c,p,d));wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-navigate',e=>e.preventDefault());
   const room=installRoomIPC({ipcMain:this.ipcMain,dialog:this.dialog,window:win,entryPath:file});entry={id,win,root,room};this.windows.set(id,entry);
   win.once('closed',()=>{this.windows.delete(id);room.close().finally(()=>fs.rm(root,{recursive:true,force:true,maxRetries:3,retryDelay:100}).catch(()=>{}))});
   await win.loadFile(file);if(epoch!==this.epoch||win.isDestroyed())throw Error('Тестовый клиент закрыт');win.show();win.focus();return {id,count:this.windows.size}
  }catch(e){if(entry&&!entry.win.isDestroyed())entry.win.destroy();else if(root)await fs.rm(root,{recursive:true,force:true,maxRetries:3,retryDelay:100}).catch(()=>{});throw e}finally{this.pending--}
 }
 async close(){this.epoch++;let items=[...this.windows.values()];await Promise.all(items.map(async e=>{await e.room.close();if(!e.win.isDestroyed())e.win.destroy()}));return {closed:items.length,count:this.windows.size}}
}
module.exports={NetworkTestWindows};
