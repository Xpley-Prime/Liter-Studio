'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{_electron:electron}=require('./studio-playwright.cjs'),{noPort}=require('./beta2-room-game.cjs');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/HOST_AND_PLAY_ARENA.terproj','utf8'));
const btn=(p,n)=>p.locator('[data-widget="'+n+'"]'),field=(p,n)=>p.locator('[data-widget="'+n+'"] input');
(async()=>{let tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-network-settings-')),app,errors=[];
 try{
  app=await electron.launch({executablePath:process.env.LITER_TEST_INSTALLED_EXE||require('electron'),args:[...(process.env.LITER_TEST_INSTALLED_EXE?[]:[path.resolve('.')]),'--user-data-dir='+path.join(tmp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  const main=await app.firstWindow();main.setDefaultTimeout(15000);main.on('pageerror',e=>errors.push(e.message));await main.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await main.evaluate(q=>restoreProject(q),fixture);await main.locator('[data-menu11="Файл"]').click();await main.locator('#multiplayerSettings73').click();await main.locator('#multiplayerDialog73').waitFor({state:'visible'});
  for(let [id,value] of Object.entries({mpPlayers73:6,mpTick73:25,mpSnapshot73:10,mpResume73:3500,mpTimeout73:5000,mpDiscoveryMs73:600}))await main.locator('#'+id).fill(String(value));
  await main.locator('#mpDiagnostics73').check();await main.locator('#mpSave73').click();assert.match(await main.locator('#mpStatus73').textContent(),/сохранены/);
  const policy=await main.evaluate(()=>LiterProjectCodec.decode(encodeProjectDisk60(pack(),null,true).file).multiplayer73);assert.deepEqual([policy.maxPlayers,policy.tickHz,policy.snapshotHz,policy.connectTimeoutMs,policy.discoveryTimeoutMs],[6,25,10,5000,600]);
  let prompts=0;await app.evaluate(({dialog})=>{globalThis.mpPromptCount73=0;const old=dialog.showMessageBox;dialog.showMessageBox=async(...a)=>{if(a.at(-1)?.title==='Сетевой режим игры'){globalThis.mpPromptCount73++;return {response:0}}return old(...a)}});
  const launch=async()=>{const w=app.waitForEvent('window',{timeout:15000});await main.locator('#mpTest73').click();const page=await w;page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));await page.locator('#gameStart').click();await page.waitForFunction(()=>running);return page};
  const host=await launch(),guest=await launch();await main.waitForFunction(()=>$('mpStatus73').textContent.includes('2'));
  assert.equal(app.windows().length,3);await host.evaluate(()=>localStorage.setItem('liter.test.independent','host-only'));assert.equal(await guest.evaluate(()=>localStorage.getItem('liter.test.independent')),null);
  const security=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().filter(w=>w.webContents.getURL().includes('game.html')).map(w=>{const p=w.webContents.getLastWebPreferences();return[p.sandbox,p.webSecurity,p.contextIsolation,p.nodeIntegration]}));assert.deepEqual(security,[[true,true,true,false],[true,true,true,false]]);
  await field(host,'name').fill('Тестовый хост');await field(host,'password').fill('secret');await btn(host,'create').click();await host.waitForFunction(()=>rt.globals.инфо?.hostId&&network57?.status==='connected');
  assert.deepEqual(await host.evaluate(()=>[network57.tickHz,network57.snapshotHz,network57.resumeMs,rt.globals.сеть_настройки().maxPlayers]),[25,10,3500,6]);const info=await host.evaluate(()=>rt.globals.инфо);
  // IPC room ownership is scoped to the initiating window, not the process.
  const lease=await host.evaluate(()=>hostedRoom71.lease);assert.equal(await guest.evaluate(async lease=>{try{await window.literRoomDesktop.info(lease);return false}catch{return true}},lease),true);
  await btn(guest,'scan').click();await guest.waitForFunction(code=>rt.globals.поиски===1&&rt.globals.комнаты.some(r=>r.code===code),info.code);
  await field(guest,'invite').fill(info.code);await field(guest,'password').fill('secret');await btn(guest,'join').click();await guest.waitForFunction(()=>rt.globals.вошёл===1&&network57?.status==='connected');await host.waitForFunction(()=>network57.latest().players.length===2);
  await main.locator('#mpCloseTests73').click();await main.waitForFunction(()=>$('mpStatus73').textContent.includes('закрыты'));assert.equal(app.windows().length,1);await noPort(info.port);
  await main.locator('#mpEnabled73').uncheck();await main.locator('#mpSave73').click();await main.locator('#mpClose73').click();await main.evaluate(()=>run());await main.waitForFunction(()=>running);
  await btn(main,'create').click();await main.waitForFunction(()=>rt.globals.ошибка.includes('отключён'));assert.equal(await main.evaluate(()=>hostedRoom71),null);
  assert.equal(await app.evaluate(()=>globalThis.mpPromptCount73),1);assert.deepEqual(errors,[]);
  console.log('Multiplayer settings + independent clients PASS: v3 persistence, actual tick/snapshot/resume limits, 2 sandboxed game windows with isolated storage and scoped IPC, LAN discovery and join, close releases port, disabled mode denies before prompt.')
 }finally{await app?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
