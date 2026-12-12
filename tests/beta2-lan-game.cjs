'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{_electron:electron}=require('./studio-playwright.cjs'),{createKit}=require('../desktop/builder.cjs'),{noPort}=require('./beta2-room-game.cjs');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/HOST_AND_PLAY_ARENA.terproj','utf8'));
const btn=(p,n)=>p.locator('[data-widget="'+n+'"]'),field=(p,n)=>p.locator('[data-widget="'+n+'"] input');
(async()=>{let tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-lan-game-')),studio,kit,repo=path.resolve('.'),errors=[];
 try{
 studio=await electron.launch({executablePath:require('electron'),args:[repo,'--user-data-dir='+path.join(tmp,'studio')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
 const host=await studio.firstWindow();host.setDefaultTimeout(15000);host.on('pageerror',e=>errors.push(e.message));await host.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 await host.evaluate(async q=>{await restoreProject(q);run()},fixture);await host.waitForFunction(()=>running);
 const html=await host.evaluate(()=>gameHTML('win')),out=await createKit({target:'win',html,name:'LAN workshop',id:'org.liter.lanworkshop',orientation:'landscape'},tmp,path.join(repo,'android-template'));
 await fs.cp(path.join(repo,'node_modules','ws'),path.join(out.desktop,'node_modules','ws'),{recursive:true});
 kit=await electron.launch({timeout:30000,executablePath:require('electron'),args:[out.desktop,'--user-data-dir='+path.join(tmp,'native')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
 const guest=await kit.firstWindow();guest.setDefaultTimeout(15000);guest.on('pageerror',e=>errors.push(e.message));await guest.locator('#gameStart').click();await guest.waitForFunction(()=>running);
 await studio.evaluate(({dialog})=>{let old=dialog.showMessageBox;dialog.showMessageBox=async(...a)=>a.at(-1)?.title==='Сетевой режим игры'?{response:0}:old(...a)});
 await field(host,'name').fill('LAN Host');await field(host,'password').fill('lanpass');await btn(host,'create').click();await host.waitForFunction(()=>rt.globals.инфо?.hostId&&rt.globals.инфо.discovery===true);
 const info=await host.evaluate(()=>rt.globals.инфо),code=info.code;
 await btn(guest,'scan').click();await guest.waitForFunction(code=>rt.globals.поиски===1&&rt.globals.комнаты.some(r=>r.code===code),code);
 const rows=await guest.evaluate(()=>rt.globals.комнаты),found=rows.find(r=>r.code===code);assert.equal(found.name,info.name);assert.equal(found.players,1);assert.equal(found.passwordRequired,true);assert.equal(found.access,'public');
 const selector=btn(guest,'rooms').locator('select');await selector.selectOption(String(rows.findIndex(r=>r.code===code)));await btn(guest,'select').click();await guest.waitForFunction(code=>rt.globals.приглашение.текст===code,code);
 await field(guest,'name').fill('LAN Guest');await field(guest,'password').fill('lanpass');await btn(guest,'join').click();await guest.waitForFunction(()=>rt.globals.вошёл===1&&network57?.status==='connected');
 await host.waitForFunction(()=>network57.latest().players.length===2);
 // Private room does not appear in normal public scans; directed code lookup still works.
 await btn(host,'private').click();await guest.waitForFunction(()=>rt.globals.сеть_информация_комнаты()?.access==='private');
 await btn(guest,'scan').click();await guest.waitForFunction(()=>rt.globals.поиски===2);assert.equal(await guest.evaluate(code=>rt.globals.комнаты.some(r=>r.code===code),code),false);
 await btn(guest,'close').click();await guest.waitForFunction(()=>!network57);await host.waitForFunction(()=>network57.latest().players.length===1);
 await field(guest,'invite').fill(code.toLowerCase());await btn(guest,'join').click();await guest.waitForFunction(()=>rt.globals.вошёл===2&&network57?.status==='connected');
 assert.equal(await guest.evaluate(()=>rt.globals.сеть_информация_комнаты()?.access),'private');
 await btn(host,'close').click();await guest.waitForFunction(()=>rt.globals.закрыто===1&&network57?.status==='disconnected');await noPort(info.port);
 await btn(guest,'scan').click();await guest.waitForFunction(()=>rt.globals.поиски===3);assert.equal(await guest.evaluate(code=>rt.globals.комнаты.some(r=>r.code===code),code),false);
 // Cancelling a scan on Stop releases the native UDP socket; restarting can scan again.
 await btn(host,'scan').click();await host.waitForFunction(()=>roomScans72.size===1);await host.evaluate(()=>stop());await host.waitForFunction(()=>roomScans72.size===0);
 await host.evaluate(()=>run());await host.waitForFunction(()=>running);await btn(host,'scan').click();await host.waitForFunction(()=>rt.globals.поиски===1);
 assert.deepEqual(errors,[]);console.log('LAN discovery game PASS: actual UDP scan between Electron Studio and independent Windows game kit, selection and code-only join, password, private hidden/targeted code, TCP and discovery released, Stop cancellation. '+JSON.stringify({code,addresses:found.addresses,players:found.players,scope:'same machine actual network interfaces; no external service'}))
 }finally{await kit?.close();await studio?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
