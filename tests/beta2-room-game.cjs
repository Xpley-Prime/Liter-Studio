'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),net=require('node:net'),{pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs'),{createKit}=require('../desktop/builder.cjs');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/HOST_AND_PLAY_ARENA.terproj','utf8'));
const button=(p,n)=>p.locator('[data-widget="'+n+'"]'),field=(p,n)=>p.locator('[data-widget="'+n+'"] input');
async function noPort(port){for(let i=0;i<60;i++){let closed=await new Promise(res=>{let c=net.connect(port,'127.0.0.1');c.once('connect',()=>{c.destroy();res(false)});c.once('error',()=>res(true));c.setTimeout(500,()=>{c.destroy();res(false)})});if(closed)return;await new Promise(r=>setTimeout(r,30))}throw Error('Server port remains open: '+port)}
async function exercise(host,guest,{denyFirst=false}={}){
 await field(host,'name').fill('Хозяин');await field(host,'password').fill('test1234');
 if(denyFirst){await button(host,'create').click();await host.waitForFunction(()=>rt.globals.ошибка.includes('отменено'));assert.equal(await host.evaluate(()=>hostedRoom71),null)}
 await button(host,'create').click();await host.waitForFunction(()=>rt.globals.создано===1&&rt.globals.инфо?.hostId);
 const info=await host.evaluate(()=>rt.globals.инфо);assert.ok(info.port>0&&info.passwordRequired&&info.invites.length>=1);assert.ok(!JSON.stringify(info).includes('test1234'));assert.ok(!('token' in info));
 const aid=await host.evaluate(()=>network57.id);assert.equal(info.hostId,aid);assert.equal(await host.evaluate(()=>rt.globals.сеть_я_хост()),true);
 const invite=info.invites.length>1?info.invites[1]:info.invites[0];await field(guest,'invite').fill(invite);await field(guest,'name').fill('Гость');await field(guest,'password').fill('wrong');
 await button(guest,'join').click();await guest.waitForFunction(()=>rt.globals.ошибка.includes('пароль')&&roomJoin71===null&&rt.pending===0);assert.equal(await guest.evaluate(()=>rt.globals.вошёл),0);
 await field(guest,'password').fill('test1234');await button(guest,'join').click();await guest.waitForFunction(()=>rt.globals.вошёл===1&&network57?.status==='connected').catch(async e=>{console.log('Guest retry diagnostic',await guest.evaluate(()=>({error:rt.globals.ошибка,pending:rt.pending,join:!!roomJoin71,status:network57?.status,pass:rt.globals.пароль.текст=== 'test1234'})));throw e});const bid=await guest.evaluate(()=>network57.id);assert.notEqual(aid,bid);
 assert.equal(await guest.evaluate(()=>rt.globals.сеть_я_хост()),false);assert.equal(await guest.evaluate(()=>rt.globals.сеть_хост()),aid);
 await Promise.all([host.waitForFunction(id=>engine.api.есть(id)&&network57.latest().players.length===2,bid),guest.waitForFunction(id=>engine.api.есть(id)&&network57.latest().players.length===2,aid)]);
 await button(host,'walk').click();await button(guest,'left').click();
 await host.waitForFunction(ids=>{let p=network57.latest().players;return p.find(x=>x.id===ids[0])?.x>1.1&&p.find(x=>x.id===ids[1])?.x<-.5},[aid,bid]);
 await button(host,'halt').click();await button(guest,'halt').click();await button(host,'toggle').click();
 await Promise.all([host.waitForFunction(()=>engine.api.объект('маяк').цвет==='#68e477'),guest.waitForFunction(()=>engine.api.объект('маяк').цвет==='#68e477')]);
 await guest.evaluate(()=>network57.socket.close(4000,'link lost'));await guest.waitForFunction(id=>rt.globals.восстановлено===1&&network57.id===id,bid);
 await button(host,'private').click();await guest.waitForFunction(()=>rt.globals.сеть_информация_комнаты()?.access==='private');
 await field(host,'password').fill('newpass');await button(host,'setpass').click();await host.waitForFunction(()=>rt.globals.смена?.passwordRequired===true);
 await button(host,'kick').click();await guest.waitForFunction(()=>rt.globals.исключён===1&&network57?.status==='disconnected');await host.waitForFunction(()=>network57.latest().players.length===1);
 await field(guest,'password').fill('newpass');await button(guest,'join').click();await guest.waitForFunction(()=>rt.globals.вошёл===2&&network57?.status==='connected');assert.notEqual(await guest.evaluate(()=>network57.id),bid);
 await guest.waitForFunction(()=>engine.api.объект('маяк').цвет==='#68e477');
 await button(host,'close').click();await host.waitForFunction(()=>rt.globals.закрыто===1);await guest.waitForFunction(()=>rt.globals.закрыто===1&&network57?.status==='disconnected');await noPort(info.port);
 await host.waitForFunction(()=>rt.globals.сеть_информация_комнаты()===null);assert.equal(await host.evaluate(()=>rt.globals.закрыто),1);
 return {port:info.port,inviteAddress:new URL(invite).hostname,hostId:aid,guestId:bid,closed:true,password:true,reconnect:true}
}
if(require.main===module)(async()=>{const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-room-game-')),repo=path.resolve('.'),desktop=process.argv.includes('--kit'),errors=[];let app,kit,browser;
 try{
  app=await electron.launch({executablePath:process.env.LITER_TEST_INSTALLED_EXE||require('electron'),args:[...(process.env.LITER_TEST_INSTALLED_EXE?[]:[repo]),'--user-data-dir='+path.join(tmp,'studio')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  const studio=await app.firstWindow();studio.setDefaultTimeout(15000);studio.on('pageerror',e=>errors.push(e.message));
  await studio.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await studio.evaluate(async p=>{await restoreProject(p);run()},fixture);await studio.waitForFunction(()=>running&&engine.api.есть('маяк'));
  const html=await studio.evaluate(()=>gameHTML()),file=path.join(tmp,'guest.html');await fs.writeFile(file,html);
  browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});const guest=await browser.newPage({viewport:{width:1250,height:850}});guest.setDefaultTimeout(15000);guest.on('pageerror',e=>errors.push(e.message));await guest.goto(pathToFileURL(file).href);await guest.locator('#gameStart').click();await guest.waitForFunction(()=>running);
  let h=studio;
  if(desktop){
    await studio.evaluate(()=>stop());let settings={target:'win',html:await studio.evaluate(()=>gameHTML('win')),name:'Host and Play',id:'org.liter.roomtest',orientation:'landscape',version:'1.0.0'};
    const out=await createKit(settings,tmp,path.join(repo,'android-template'));await fs.cp(path.join(repo,'node_modules','ws'),path.join(out.desktop,'node_modules','ws'),{recursive:true});
    kit=await electron.launch({timeout:30000,executablePath:require('electron'),args:[out.desktop,'--user-data-dir='+path.join(tmp,'native')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined,NODE_PATH:path.join(repo,'node_modules')}});
    h=await kit.firstWindow();h.setDefaultTimeout(15000);h.on('pageerror',e=>errors.push(e.message));await h.locator('#gameStart').click();await h.waitForFunction(()=>running);
  }
  const target=kit||app;await target.evaluate(({dialog})=>{let calls=0,original=dialog.showMessageBox;dialog.showMessageBox=async(...args)=>args.at(-1)?.title==='Сетевой режим игры'?{response:calls++===0?1:0}:original(...args)});
  const result=await exercise(h,guest,{denyFirst:true});
  assert.deepEqual(errors,[]);console.log((desktop?'Native Windows kit runtime':'Electron Studio')+' room game PASS:',JSON.stringify(result))
 }finally{await kit?.close();await app?.close();await browser?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={exercise,noPort};
