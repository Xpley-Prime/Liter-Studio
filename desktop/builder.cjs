const fs=require('node:fs/promises'),path=require('node:path'),{spawn}=require('node:child_process'),{createReadStream}=require('node:fs'),{createHash}=require('node:crypto'),yauzl=require('yauzl');
const MAX=128*1024*1024;
function validateText(text){if(typeof text!=='string'||Buffer.byteLength(text)>MAX)throw Error('Некорректные данные или размер больше 128 МБ')}
const Export=require('../engine/export-contract.cjs');
function buildSettings(r){return Export.settings({title:r.name,id:r.id,orientation:r.orientation,description:r.description??'',version:r.version??'1.0.0',versionCode:r.versionCode??1,width:r.width??1280,height:r.height??720,fullscreen:r.fullscreen??false,quality:r.quality??'standard',target:r.target})}
function iconBytes(data){if(data===undefined||data===null)return null;if(typeof data!=='string'||data.length>1500000||!/^data:image\/png;base64,(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data))throw Error('Иконка должна быть PNG');let buf=Buffer.from(data.slice(22),'base64');if(buf.length<33||!buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||buf.toString('ascii',12,16)!=='IHDR'||buf.readUInt32BE(16)!==buf.readUInt32BE(20)||buf.readUInt32BE(16)<256||buf.readUInt32BE(16)>512)throw Error('Иконка должна быть квадратной PNG 256..512');return buf}
function validate(r){if(!r||!['win','android','kit'].includes(r.target))throw Error('Неизвестная платформа');validateText(r.html);if(!r.html.startsWith('<!doctype html>')||!r.html.includes('gameStart'))throw Error('Нет экспортированной игры');buildSettings(r);iconBytes(r.iconData)}
const xml=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function gameMain(s){
 const options=JSON.stringify({width:s.width,height:s.height,title:s.title,fullscreen:s.fullscreen,backgroundColor:'#181719',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
 const backgroundPrefix=JSON.stringify("if(typeof gamePauseReason63==='function')gamePauseReason63('native:background',");
 return [
  "const {app,BrowserWindow,Menu,ipcMain,dialog}=require('electron');const path=require('node:path');let roomIPC=null,shutting=false,shutdownReady=false;",
  "app.whenReady().then(()=>{Menu.setApplicationMenu(null);const opts="+options+";opts.webPreferences.preload=path.join(__dirname,'desktop','room-preload.cjs');const w=new BrowserWindow(opts);const wc=w.webContents;",
  "const allowed=(c,p,d)=>c===wc&&['pointerLock','fullscreen'].includes(p)&&d?.isMainFrame!==false;",
  "wc.session.setPermissionRequestHandler((c,p,cb,d)=>cb(allowed(c,p,d)));wc.session.setPermissionCheckHandler((c,p,o,d)=>allowed(c,p,d));",
  "wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-navigate',e=>e.preventDefault());",
  "const background=value=>{if(!wc.isDestroyed())wc.executeJavaScript("+backgroundPrefix+"+value+');').catch(()=>{})};",
  "w.on('minimize',()=>background(true));w.on('hide',()=>background(true));w.on('restore',()=>background(false));w.on('show',()=>background(false));",
  "roomIPC=require('./desktop/room-ipc.cjs').installRoomIPC({ipcMain,dialog,window:w,entryPath:path.join(__dirname,'game.html')});wc.loadFile(path.join(__dirname,'game.html'))});app.on('window-all-closed',()=>app.quit());app.on('before-quit',e=>{if(shutdownReady||!roomIPC)return;e.preventDefault();if(shutting)return;shutting=true;roomIPC.close().catch(()=>{}).finally(()=>{shutdownReady=true;app.quit()})});"
 ].join('\n')+'\n'
}

async function createKit(r,root,template){
 validate(r);const s=buildSettings(r),icon=iconBytes(r.iconData),desktop=r.target==='android'?null:path.join(root,'windows'),android=r.target==='win'?null:path.join(root,'android');
 if(desktop){
  await fs.mkdir(desktop,{recursive:true});await fs.writeFile(path.join(desktop,'game.html'),r.html);await fs.writeFile(path.join(desktop,'main.cjs'),gameMain(s));
  const files=['main.cjs','game.html','package.json','desktop/*.cjs','server/liter-server.cjs','engine/net-protocol.cjs'];
  for(const relative of ['desktop/room-preload.cjs','desktop/room-host.cjs','desktop/room-ipc.cjs','desktop/lan-discovery.cjs','server/liter-server.cjs','engine/net-protocol.cjs']){
   const destination=path.join(desktop,relative);await fs.mkdir(path.dirname(destination),{recursive:true});await fs.copyFile(path.join(__dirname,'..',relative),destination)
  }if(icon){files.push('icon.png');await fs.writeFile(path.join(desktop,'icon.png'),icon)}
  const product=Export.safeProductName(s.title);
  await fs.writeFile(path.join(desktop,'package.json'),JSON.stringify({name:'liter-game',version:s.version,description:s.description||s.title,private:true,main:'main.cjs',scripts:{'build:win':'electron-builder --win portable --x64 --publish never'},devDependencies:{electron:'40.0.0','electron-builder':'26.18.0'},dependencies:{ws:'8.23.2'},build:{appId:s.id,productName:product,artifactName:'LiterGame-'+s.version+'-${arch}.${ext}',files,directories:{output:'dist'},toolsets:{winCodeSign:'1.1.0'},win:{target:'portable',...(icon?{icon:'icon.png'}:{})}}},null,2));
 }
 if(android){
  await fs.cp(template,android,{recursive:true});await fs.mkdir(path.join(android,'app/src/main/assets'),{recursive:true});await fs.writeFile(path.join(android,'app/src/main/assets/game.html'),r.html);
  if(icon){
   const res=path.join(android,'app/src/main/res'),drawable=path.join(res,'drawable'),legacy=path.join(res,'mipmap'),adaptive=path.join(res,'mipmap-anydpi-v26'),values=path.join(res,'values');for(const dir of [drawable,legacy,adaptive,values])await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(drawable,'liter_game_icon.png'),icon);await fs.writeFile(path.join(legacy,'liter_game_launcher.png'),icon);
   await fs.writeFile(path.join(drawable,'liter_game_foreground.xml'),'<inset xmlns:android="http://schemas.android.com/apk/res/android" android:drawable="@drawable/liter_game_icon" android:inset="20dp"/>');
   await fs.writeFile(path.join(values,'liter_game_icon_colors.xml'),'<resources><color name="liter_game_icon_background">#20242B</color></resources>');
   await fs.writeFile(path.join(adaptive,'liter_game_launcher.xml'),'<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/liter_game_icon_background"/><foreground android:drawable="@drawable/liter_game_foreground"/></adaptive-icon>');
  }
  const immersive=r.fullscreen===undefined?true:s.fullscreen,manifest=path.join(android,'app/src/main/AndroidManifest.xml');await fs.writeFile(manifest,(await fs.readFile(manifest,'utf8')).replace('@@NAME@@',xml(s.title)).replace('@@ORIENTATION@@',s.orientation).replace('@@THEME@@',immersive?'@android:style/Theme.Material.NoActionBar.Fullscreen':'@android:style/Theme.Material.NoActionBar').replace('@@ICON@@',icon?' android:icon="@mipmap/liter_game_launcher" android:roundIcon="@mipmap/liter_game_launcher"':''));
  const gradle=path.join(android,'app/build.gradle');await fs.writeFile(gradle,(await fs.readFile(gradle,'utf8')).replace('@@ID@@',s.id).replace('@@VERSION_CODE@@',String(s.versionCode)).replace('@@VERSION_NAME@@',s.version));
  const activity=path.join(android,'app/src/main/java/org/liter/game/MainActivity.java');await fs.writeFile(activity,(await fs.readFile(activity,'utf8')).replace('@@FULLSCREEN@@',String(immersive)));
 }
 const guide=[];if(desktop)guide.push('Windows: Node.js 22+, cd windows, npm install, npm run build:win. Portable EXE, unsigned unless signing separately configured.');if(android)guide.push('Android: install JDK 17, Gradle 8.9, Android SDK 35; cd android, gradle assembleDebug. APK: android/app/build/outputs/apk/debug/app-debug.apk. Debug only; sign release separately.');
 await fs.writeFile(path.join(root,'README.txt'),guide.join('\n')+'\n');return {desktop,android}
}
function invocation(command,args){if(process.platform==='win32'&&['npm','gradle'].includes(command)){if(!args.every(x=>/^[a-zA-Z0-9:_-]+$/.test(x)))throw Error('Недопустимые аргументы');return [process.env.ComSpec||'cmd.exe',['/d','/s','/c',command+' '+args.join(' ')]]}return [command,args]}
function probe(command,args){return new Promise(resolve=>{const [c,a]=invocation(command,args);let p,settled=false,output='',timer;const finish=(ok)=>{if(settled)return;settled=true;clearTimeout(timer);resolve(ok?(output.trim().split(/\r?\n/).find(line=>line.trim())||'OK'):'не найден / не работает')};try{p=spawn(c,a,{windowsHide:true,stdio:['ignore','pipe','pipe']});for(const stream of [p.stdout,p.stderr]){stream.setEncoding('utf8');stream.on('data',s=>{if(output.length<2048)output+=s.slice(0,2048-output.length)})}p.once('error',()=>finish(false));p.once('close',code=>finish(code===0));timer=setTimeout(()=>{killBuildTree(p);finish(false)},10000)}catch{finish(false)}})}
async function checkTools(){const [node,npm,java,gradle]=await Promise.all([probe('node',['--version']),probe('npm',['--version']),probe('java',['-version']),probe('gradle',['--version'])]);let sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT,android='задайте ANDROID_HOME';if(sdk)try{let stat=await fs.stat(path.join(sdk,'platforms','android-35','android.jar'));android=sdk+(stat.isFile()?' (SDK 35 найден)':' (не найден android.jar)')}catch{android=sdk+' (SDK 35 не найден)'}return ['Node.js: '+node,'npm: '+npm,'Java: '+java,'Gradle: '+gradle,'Android SDK: '+android,'Сборка Windows: npm + интернет при первом запуске. Android: JDK 17, Gradle 8.9, SDK 35.'].join('\n')}
async function hashFile(file){const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);return hash.digest('hex')}
async function verifyNativeArtifact(file,target,expectedHtml){
 const st=await fs.stat(file);if(!st.isFile()||st.size<10240||st.size>1024*1024*1024)throw Error('Некорректный размер нативного файла');
 if(target==='win'){
  if(st.size<1024*1024)throw Error('Windows EXE слишком мал');
  const handle=await fs.open(file,'r');try{
   const dos=Buffer.alloc(64);if((await handle.read(dos,0,dos.length,0)).bytesRead!==64||dos.toString('ascii',0,2)!=='MZ')throw Error('Сборка не является Windows EXE');
   const offset=dos.readUInt32LE(0x3c);if(offset<64||offset>st.size-24)throw Error('Недопустимый PE header');
   const pe=Buffer.alloc(24);if((await handle.read(pe,0,pe.length,offset)).bytesRead!==24||pe.readUInt32LE(0)!==0x4550||![0x14c,0x8664,0xaa64].includes(pe.readUInt16LE(4))||!pe.readUInt16LE(6))throw Error('Отсутствует действительный PE header');
  }finally{await handle.close()}
 }else if(target==='android'){
  const zip=await yauzl.openPromise(file,{strictFileNames:true,validateEntrySizes:true}),need=new Set(['AndroidManifest.xml','classes.dex','assets/game.html']),names=new Set();
  const expected=createHash('sha256').update(expectedHtml,'utf8').digest('hex');
  try{if(zip.entryCount>100000)throw Error('Слишком много записей APK');for await(const entry of zip.eachEntry()){
   if(names.has(entry.fileName))throw Error('Повторяющееся имя в APK');names.add(entry.fileName);if(!need.has(entry.fileName))continue;if(entry.uncompressedSize<4||entry.uncompressedSize>MAX)throw Error('Некорректная запись APK: '+entry.fileName);need.delete(entry.fileName);
   const stream=await zip.openReadStreamPromise(entry),hash=createHash('sha256');let first=Buffer.alloc(0),size=0;for await(const data of stream){size+=data.length;if(first.length<8)first=Buffer.concat([first,data.subarray(0,8-first.length)]);hash.update(data)}
   if(size!==entry.uncompressedSize)throw Error('Повреждена запись APK: '+entry.fileName);
   if(entry.fileName==='assets/game.html'&&hash.digest('hex')!==expected)throw Error('APK содержит другую игру');
   if(entry.fileName==='classes.dex'&&first.toString('ascii',0,4)!=='dex\n')throw Error('Некорректный classes.dex в APK');
   if(entry.fileName==='AndroidManifest.xml'&&(first.length<8||first.readUInt16LE(0)!==3))throw Error('Некорректный бинарный AndroidManifest.xml');
  }}finally{zip.close()}
  if(need.size)throw Error('В APK отсутствуют: '+[...need].join(', '));
 }else throw Error('Неизвестный формат артефакта');
 return {size:st.size,sha256:await hashFile(file)}
}
async function publishArtifact(source,output,target,html,isCancelled=()=>false){const tmp=output+'.partial';try{if(isCancelled())throw Error('Отменено');await fs.copyFile(source,tmp);const artifact=await verifyNativeArtifact(tmp,target,html);if(isCancelled())throw Error('Отменено');await fs.rename(tmp,output);return {ok:true,path:output,...artifact}}finally{await fs.rm(tmp,{force:true}).catch(()=>{})}}
function killBuildTree(child){if(!child?.pid)return;if(process.platform==='win32'){const killer=spawn('taskkill',['/pid',String(child.pid),'/t','/f'],{windowsHide:true,stdio:'ignore'});killer.once('error',()=>{try{child.kill()}catch{}})}else try{process.kill(-child.pid,'SIGTERM')}catch{try{child.kill()}catch{}}}
class BuildManager{constructor(template,log=()=>{}){this.template=template;this.log=log;this.busy=false;this.child=null;this.cancelled=false}validate(r){validate(r)} cancel(){this.cancelled=true;if(this.child)killBuildTree(this.child);return true}
 run(command,args,cwd){if(this.cancelled)throw Error('Отменено');const [c,a]=invocation(command,args);this.log('\n> '+command+' '+args.join(' ')+'\n');return new Promise((resolve,reject)=>{let p=spawn(c,a,{cwd,windowsHide:true,detached:process.platform!=='win32',stdio:['ignore','pipe','pipe']});this.child=p;for(let stream of [p.stdout,p.stderr]){stream.setEncoding('utf8');stream.on('data',this.log)}p.on('error',e=>{this.child=null;reject(Error(command+': '+e.message))});p.on('close',code=>{this.child=null;if(this.cancelled)reject(Error('Отменено'));else if(code===0)resolve();else reject(Error(command+' завершился с кодом '+code))})})}
 async build(r,destination){if(this.busy)throw Error('Сборка уже выполняется');validate(r);this.busy=true;this.cancelled=false;let root;try{root=await fs.mkdtemp(path.join(destination,'Liter-build-'));const {desktop,android}=await createKit(r,root,this.template);if(r.target==='kit')return {ok:true,path:root};if(r.target==='win'){await this.run('npm',['install','--no-audit','--no-fund','--prefer-offline'],desktop);await this.run('npm',['run','build:win'],desktop);if(this.cancelled)throw Error('Отменено');const exe=path.join(desktop,'dist','LiterGame-'+buildSettings(r).version+'-x64.exe'),output=path.join(root,'LiterGame.exe');return await publishArtifact(exe,output,'win',r.html,()=>this.cancelled)}await this.run('gradle',['--no-daemon','assembleDebug'],android);if(this.cancelled)throw Error('Отменено');const output=path.join(root,'LiterGame-debug.apk');return await publishArtifact(path.join(android,'app/build/outputs/apk/debug/app-debug.apk'),output,'android',r.html,()=>this.cancelled)}catch(e){return {ok:false,cancelled:this.cancelled,error:e.message,path:root}}finally{this.busy=false;this.child=null}}
}
module.exports={validate,validateText,createKit,BuildManager,checkTools,verifyNativeArtifact};
