'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{_electron:electron}=require('./studio-playwright.cjs'),{launchPortable}=require('./native-portable-run.cjs'),{exercise,noPort}=require('./beta2-room-game.cjs');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/HOST_AND_PLAY_ARENA.terproj','utf8')),settings={title:'Зелёная мастерская',description:'Host & Play Liter',version:'1.0.0',versionCode:100, id:'org.liter.hostandplay',width:1120,height:720,orientation:'landscape',quality:'low',fixedAspect:true,fullscreen:false,loadingText:'Загрузка мастерской…'};
(async()=>{const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-native-room-')),dest=path.resolve(process.env.LITER_NATIVE_ROOM_OUTPUT||path.join(tmp,'output'));await fs.mkdir(dest,{recursive:true});const err=[];let studio,host,guest,exe;
try{
 if(process.env.LITER_NATIVE_ROOM_EXISTING_EXE)exe=path.resolve(process.env.LITER_NATIVE_ROOM_EXISTING_EXE);
 else{
  studio=await electron.launch({executablePath:require('electron'),args:[path.resolve('.'),'--user-data-dir='+path.join(tmp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  const p=await studio.firstWindow();p.on('pageerror',e=>err.push(e.message));p.setDefaultTimeout(15000);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(async q=>{await restoreProject(q)}, {...fixture,exportSettings58:{...settings,target:'win'}});
  await studio.evaluate(({dialog},output)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[output]})},dest);
  await p.locator('[data-menu11="Файл"]').click();await p.locator('#nativeExport').click();await p.locator('#buildWin').click();
  await p.waitForFunction(()=>!$('buildWin').disabled&&/^(Готово: |Ошибка: |Отменено)/.test($('buildStatus').textContent),null,{timeout:600000});
  const status=await p.locator('#buildStatus').innerText();if(!status.startsWith('Готово: '))throw Error(status+'\n'+(await p.locator('#buildLog').innerText()).slice(-2300));exe=status.slice('Готово: '.length);
  await studio.close();studio=null
 }
 const bytes=await fs.readFile(exe);assert.equal(bytes.toString('ascii',0,2),'MZ');assert.equal(bytes.toString('ascii',bytes.readUInt32LE(0x3c),bytes.readUInt32LE(0x3c)+4),'PE\0\0');assert.ok(bytes.length>1e6);
 console.log('Actual Host & Play Windows EXE built:',bytes.length,'bytes');
 host=await launchPortable(exe,dest);guest=await launchPortable(exe,dest);
 for(let g of [host,guest]){g.page.setDefaultTimeout(15000);g.page.on('pageerror',e=>err.push(e.message));await g.page.locator('#gameStart').click();await g.page.waitForFunction(()=>running&&engine.api.есть('маяк'))}
 const security=await host.main('(()=>{let p=win.webContents.getLastWebPreferences();return {sandbox:p.sandbox,webSecurity:p.webSecurity,contextIsolation:p.contextIsolation,nodeIntegration:p.nodeIntegration}})()');assert.deepEqual(security,{sandbox:true,webSecurity:true,contextIsolation:true,nodeIntegration:false});assert.equal(await host.page.evaluate(()=>typeof require),'undefined');
 // Inject only choice in the OS dialog, not any network/room result.
 await host.main("(()=>{let calls=0,original=e.dialog.showMessageBox;e.dialog.showMessageBox=async(...a)=>a.at(-1)?.title==='Сетевой режим игры'?{response:calls++===0?1:0}:original(...a);return true})()");
 const result=await exercise(host.page,guest.page,{denyFirst:true});
 // Restart a new room and close the real host application while the second EXE is connected.
 const btn=(p,n)=>p.locator('[data-widget="'+n+'"]'),field=(p,n)=>p.locator('[data-widget="'+n+'"] input');
 await btn(host.page,'create').click();await host.page.waitForFunction(()=>rt.globals.создано===2&&rt.globals.инфо?.port&&rt.globals.инфо.code===network57?.roomInfo?.code);
 const second=await host.page.evaluate(()=>rt.globals.инфо);assert.notEqual(second.code,await guest.page.evaluate(()=>rt.globals.инфо?.code));assert.equal(second.discovery,true);await btn(guest.page,'scan').click();await guest.page.waitForFunction(code=>rt.globals.поиски===1&&rt.globals.комнаты.some(r=>r.code===code),second.code);
 const index=await guest.page.evaluate(code=>rt.globals.комнаты.findIndex(r=>r.code===code),second.code);await btn(guest.page,'rooms').locator('select').selectOption(String(index));await btn(guest.page,'select').click();await guest.page.waitForFunction(code=>rt.globals.приглашение.текст===code,second.code);await field(guest.page,'password').fill('newpass');await btn(guest.page,'join').click();await guest.page.waitForFunction(()=>rt.globals.вошёл===3&&network57?.status==='connected');
 await host.close();host=null;await guest.page.waitForFunction(()=>rt.globals.закрыто===2&&network57?.status==='disconnected');await noPort(second.port);
 assert.deepEqual(err,[]);const report={artifact:exe,size:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),security,exercise:result,secondRoom:{code:second.code,port:second.port,actualHostProcessExit:true,guestReceivedClosed:true,portReleased:true,actualUDPDiscovery:true,joinedByCode:true},scope:'Two actual independent portable Windows EXE processes on one machine; same-host network interface, not a physical second computer or Internet test.'};
 await fs.writeFile(path.join(dest,'native-room-win.json'),JSON.stringify(report,null,2)+'\n');console.log('Actual portable Host & Play PASS',JSON.stringify(report))
}finally{await host?.close();await guest?.close();await studio?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
})().catch(e=>{console.error(e);process.exitCode=1});
