'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{_electron:electron}=require('./studio-playwright.cjs'),{createKit}=require('../desktop/builder.cjs'),{noPort}=require('./beta2-room-game.cjs');
const source=require('node:fs').readFileSync(path.resolve(process.argv[2]));
// This local test accepts the native LAN consent prompt for this one fixture.
assert.equal(require('node:crypto').createHash('sha256').update(source).digest('hex'),'3a98f39d8cb2a04da9b6d75c3d91192433f3701e7cf7edb4f475bb40efa8cf71');
const fixture=JSON.parse(source);
const btn=(p,n)=>p.locator('[data-widget="'+n+'"]'),field=(p,n)=>p.locator('[data-widget="'+n+'"] input');
(async()=>{let tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-lan-game-')),studio,kit,repo=path.resolve('.'),errors=[];
 try{
 studio=await electron.launch({executablePath:require('electron'),args:[repo,'--mute-audio','--user-data-dir='+path.join(tmp,'studio')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
 const host=await studio.firstWindow();
 const received=[],rejected=[];
 function observe(p){p.on('websocket',ws=>ws.on('framereceived',({payload})=>{
  const m=JSON.parse(payload);
  if(m.type==='error')rejected.push(m.message);
  if(m.type==='event'&&m.name==='coop'&&m.data.kind==='level_state')received.push(m.serial)
 }))}
 observe(host);host.setDefaultTimeout(120000);host.on('pageerror',e=>errors.push(e.message));await host.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 await host.evaluate(async q=>{await restoreProject(q)},fixture);await host.locator('#run').click();await host.waitForFunction(()=>running);
 const html=await host.evaluate(()=>gameHTML('win')),out=await createKit({target:'win',html,name:'LAN workshop',id:'org.liter.lanworkshop',orientation:'landscape'},tmp,path.join(repo,'android-template'));
 await fs.cp(path.join(repo,'node_modules','ws'),path.join(out.desktop,'node_modules','ws'),{recursive:true});
 kit=await electron.launch({timeout:30000,executablePath:require('electron'),args:[out.desktop,'--mute-audio','--user-data-dir='+path.join(tmp,'native')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
 const guest=await kit.firstWindow();observe(guest);for(const page of [host,guest])page.on('pageerror',e=>console.error(e.message));guest.setDefaultTimeout(120000);guest.on('pageerror',e=>errors.push(e.message));await guest.locator('#gameStart').click();await guest.waitForFunction(()=>running);
 await studio.evaluate(({dialog})=>{let old=dialog.showMessageBox;dialog.showMessageBox=async(...a)=>a.at(-1)?.title==='Сетевой режим игры'?{response:0}:old(...a)});
 const state=p=>p.evaluate(()=>({mode:rt?.globals.ИГРА?.режим,role:rt?.globals.СЕТЬ_РОЛЬ,avatars:rt?.globals.СЕТЬ_МОДЕЛИ?.map(o=>[o.клип,o.х,o.з,o.цз]),world:rt?.globals.СЕТЬ_МИР?.clock,error:network57?.error,objects:engine.count,lights:rt?.globals.ЛАМПЫ?.length,clock:rt?.globals.ИГРА?.время_игры,eye:engine.api.глаз().з,profile:prof09}));
 for(const [p,n] of [[host,'Host'],[guest,'Guest']]){
  await p.bringToFront();await btn(p,'сеть_меню').click();await field(p,'lan_name').fill(n);
 }
 console.log('Both titles loaded');
 await host.bringToFront();await btn(host,'lan_host').click();
 await host.waitForFunction(()=>network57?.status==='connected'&&!rt.globals.СЕТЬ_ЗАНЯТО,null,{timeout:18000});
 const code=await host.evaluate(()=>rt.globals.сеть_код_комнаты());
 await guest.bringToFront();await field(guest,'lan_code').fill(code);await btn(guest,'lan_join').click();
 await guest.waitForFunction(()=>network57?.status==='connected'&&!rt.globals.СЕТЬ_ЗАНЯТО,null,{timeout:18000});
 for(const p of [host,guest]){await p.bringToFront();await btn(p,'lan_start').click();await p.waitForFunction(()=>rt?.globals.ИГРА.режим==='игра',null,{timeout:30000})}
 await guest.waitForFunction(()=>rt.globals.СЕТЬ_МИР&&rt.globals.СЕТЬ_МОДЕЛИ.length===1,null,{timeout:45000});
 await host.bringToFront();await host.waitForFunction(()=>rt.globals.СЕТЬ_МОДЕЛИ.length===1,null,{timeout:30000});
 const first=await state(guest);console.log('Guest world',JSON.stringify(first));
 if(!await host.evaluate(()=>document.pointerLockElement===scene))await host.locator('#scene').click();
 const t=Date.now();await host.keyboard.down('w');
 try{await guest.waitForFunction(z=>Math.abs(rt.globals.СЕТЬ_МОДЕЛИ[0].цз-z)>.1,first.avatars[0][3],{timeout:30000})}finally{await host.keyboard.up('w')}
 const ms=Date.now()-t;const last=await state(guest);console.log('Movement update ms',ms,JSON.stringify(last));console.log('Host',JSON.stringify(await state(host)));
 for(let i=0;i<80&&received.length<2&&!rejected.length;i++)await guest.waitForTimeout(125);
 assert.deepEqual(rejected,[]);assert.ok(received.length>=2,'missing level_state');
 assert.ok(last.world>=first.world);assert.equal(last.eye,first.eye);assert.ok(last.avatars[0][0]==='walk'||last.avatars[0][0]==='run');assert.deepEqual(errors,[]);
 console.log('Backrooms LAN PASS, same PC Studio and desktop export kit')
 }catch(e){for(let w of [studio,kit])if(w)console.error(await (await w.firstWindow()).evaluate(()=>[$('log').innerText.slice(-460),rt?.globals.СЕТЬ_СОСТ,rt?.globals.ИГРА?.режим,network57?.error,rt?.globals.СЕТЬ_МОДЕЛИ?.length]));throw e}finally{await kit?.close();await studio?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
