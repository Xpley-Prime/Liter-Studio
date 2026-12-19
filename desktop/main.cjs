const {app,BrowserWindow,dialog,ipcMain,Menu}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {ProjectLibrary,atomicWrite,openLibrary115}=require('./projects.cjs');const ProjectCodec=require('../engine/project-codec.cjs');
const {BuildManager,validateText,checkTools}=require('./builder.cjs');
const {SaveSession}=require('./save-session.cjs');const saves=new SaveSession();let win,manager,library,roomIPC71,testClients73;
let localNetwork57=null;
async function stopNetwork57(lease=null){const current=localNetwork57;if(!current||lease!==null&&current.lease!==lease)return false;localNetwork57=null;await current.server.close();return true}
async function startNetwork57(request){if(localNetwork57)throw Error('Локальный сервер уже запущен');if(!request||!Number.isInteger(request.port)||request.port<0||request.port>65535||typeof request.lease!=='string'||!/^[0-9a-f-]{36}$/i.test(request.lease))throw Error('Неверный порт или идентификатор запуска');const server=require('../server/liter-server.cjs').createLiterServer(request.config??{}),current={server,lease:request.lease};localNetwork57=current;try{let result=await server.start({host:'127.0.0.1',port:request.port});if(localNetwork57!==current)throw Error('Запуск отменён');return result}catch(e){if(localNetwork57===current)localNetwork57=null;await server.close();throw e}}
const verify=e=>{if(!win||e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Недопустимый источник');};
function handle(name,fn){ipcMain.handle('liter:'+name,async(e,...args)=>{verify(e);return fn(...args)})}
const {OpenFiles}=require('./open-files.cjs');
const files=new OpenFiles(app.getVersion());
if(!app.requestSingleInstanceLock())app.quit();
else{
 files.add(process.argv.slice(1),process.cwd());
 app.on('second-instance',(_event,argv,cwd)=>{
  files.add(argv.slice(1),cwd);
  if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.show();win.focus();win.webContents.send('liter:fileAvailable')}
 });
app.whenReady().then(async()=>{
 library=new ProjectLibrary(path.join(app.getPath('documents'),'Liter Studio','Projects'),path.join(app.getPath('userData'),'project-library.json'));
 if(!await openLibrary115(library,dialog)){app.quit();return}
 const template=app.isPackaged?path.join(process.resourcesPath,'android-template'):path.join(__dirname,'..','android-template');
 manager=new BuildManager(template,s=>{if(win&&!win.isDestroyed())win.webContents.send('liter:log',s)});
 win=new BrowserWindow({width:1550,height:940,minWidth:640,minHeight:400,title:'Liter Studio '+app.getVersion(),backgroundColor:'#141917',icon:path.join(__dirname,'..','build','icon.png'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});
 const exits=require('./process-reports.cjs').installReports(app,win.webContents);
 handle('processReports',exits.get);handle('clearProcessReports',exits.clear);
 win.webContents.on('will-prevent-unload',event=>{
  const answer=dialog.showMessageBoxSync(win,{
   type:'warning',title:'Liter Studio',message:'В проекте есть несохранённые изменения.',
   detail:'Вернитесь в редактор и сохраните проект перед выходом. При закрытии последние правки могут быть потеряны.',
   buttons:['Вернуться в редактор','Закрыть без сохранения'],defaultId:0,cancelId:0,noLink:true
  });
  // In Electron preventDefault here explicitly overrides renderer cancellation.
  if(answer===1)event.preventDefault()
 });
 Menu.setApplicationMenu(null);win.webContents.on('did-finish-load',()=>{win.focus();win.webContents.focus()});win.webContents.on('before-input-event',(event,input)=>{if(input.type==='keyDown'&&(input.control||input.meta)&&!input.shift&&!input.alt){let action={KeyC:'copy',KeyV:'paste',KeyX:'cut'}[input.code];if(action){event.preventDefault();win.webContents[action]()}}});win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());win.webContents.session.setPermissionRequestHandler((wc,p,cb)=>cb(wc===win.webContents&&['pointerLock','fullscreen'].includes(p)));win.loadFile(path.join(__dirname,'..','index.html'));
 handle('networkStart',startNetwork57);handle('networkStop',stopNetwork57);
 roomIPC71=require('./room-ipc.cjs').installRoomIPC({ipcMain,dialog,window:win,entryPath:path.join(__dirname,'..','index.html')});
 testClients73=new (require('./network-test-windows.cjs').NetworkTestWindows)({app,BrowserWindow,dialog,ipcMain});
 handle('openNetworkTest',request=>testClients73.open(request));handle('closeNetworkTests',()=>testClients73.close());
 win.once('closed',()=>{testClients73?.close().catch(()=>{})});
 const gameFiles67=new (require('./game-files.cjs').GameFiles)(dialog,win);handle('gameFileRead',ext=>gameFiles67.read(ext));handle('gameFileWrite',(name,bytes)=>gameFiles67.write(name,bytes));
 handle('buildAddon',request=>require('./addon-package.cjs').buildAddon(request,app.getVersion()));
 handle('inspectAddon',bytes=>{if(!(bytes instanceof Uint8Array)||bytes.byteLength>32*1024*1024)throw Error('Некорректный архив аддона');return require('./addon-package.cjs').inspectAddon(Buffer.from(bytes),app.getVersion())});
 handle('nextFile',()=>files.next());
 handle('finishFile',(ticket,opened)=>{const file=files.finish(ticket,opened===true);if(file)saves.setPath(file)});
 handle('libraryList',()=>library.list());handle('libraryGet',id=>library.get(id));handle('libraryBackup',id=>library.getBackup(id));handle('libraryPut',r=>library.put(r));handle('libraryDelete',id=>library.remove(id));handle('libraryTrashList',()=>library.listTrash());handle('libraryTrashGet',id=>library.getTrash(id));handle('libraryPath',()=>library.root);handle('libraryDefault',async()=>{await library.setRoot(path.join(app.getPath('documents'),'Liter Studio','Projects'));return library.root});handle('libraryFolder',async()=>{let r=await dialog.showOpenDialog(win,{title:'Каталог проектов Liter Studio',properties:['openDirectory','createDirectory']});if(r.canceled)return null;await library.setRoot(r.filePaths[0]);return library.root});
 handle('open',async()=>{const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Литер проект',extensions:['terproj']}]});if(r.canceled)return null;const p=r.filePaths[0],st=await fs.stat(p);if(st.size>128*1024*1024)throw Error('Проект больше 128 МБ');let text=await fs.readFile(p,'utf8');let parsed=JSON.parse(text);ProjectCodec.decode(parsed);saves.setPath(p);return {text,name:path.basename(p)}});
 handle('save',async r=>{validateText(r.text);const parsed=JSON.parse(r.text);ProjectCodec.decode(parsed);return saves.save(r,async name=>{let s=await dialog.showSaveDialog(win,{defaultPath:path.basename(String(name||'game.terproj')),filters:[{name:'Литер проект',extensions:['terproj']}]});return s.canceled?null:s.filePath})});
 handle('html',async text=>{validateText(text);let s=await dialog.showSaveDialog(win,{defaultPath:'game.html',filters:[{name:'HTML',extensions:['html']}]});if(s.canceled)return null;await fs.writeFile(s.filePath,text,'utf8');return {name:path.basename(s.filePath)}});
 handle('archive',async(bytes,name)=>{if(!(bytes instanceof Uint8Array)||bytes.byteLength<22||bytes.byteLength>128*1024*1024||bytes[0]!==80||bytes[1]!==75||typeof name!=='string'||name.length>120||!name.toLowerCase().endsWith('.zip')||path.basename(name)!==name)throw Error('Неверный архив');let d=await dialog.showSaveDialog(win,{defaultPath:name,filters:[{name:'ZIP приложения',extensions:['zip']}]});if(d.canceled)return null;await atomicWrite(d.filePath,Buffer.from(bytes),false);return {name:path.basename(d.filePath)}});
 handle('tools',checkTools);
 handle('build',async r=>{if(manager.busy)throw Error('Сборка уже выполняется');manager.validate(r);let d=await dialog.showOpenDialog(win,{title:'Куда сохранить сборку игры',properties:['openDirectory','createDirectory']});if(d.canceled)return {cancelled:true};return manager.build(r,d.filePaths[0])});
 handle('cancel',()=>manager.cancel());
});
}
app.on('window-all-closed',()=>{manager?.cancel();stopNetwork57().catch(()=>{});roomIPC71?.close().catch(()=>{});app.quit()});
