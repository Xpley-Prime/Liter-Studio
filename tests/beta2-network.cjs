const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs'),WebSocket=require('ws');
const ready=(child)=>new Promise((resolve,reject)=>{let out='',err='',timer=setTimeout(()=>reject(Error('Сервер не запустился: '+err)),10000);child.stdout.on('data',b=>{out+=b;let i=out.indexOf('\n');if(i>=0){try{let info=JSON.parse(out.slice(0,i));clearTimeout(timer);resolve(info)}catch(e){reject(e)}}});child.stderr.on('data',b=>err+=b);child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+' '+err))});child.once('error',reject)});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-net-')),servers=[],browsers=[],errors=[];let app;const sockets=[];
 try{
  const bundled=process.argv.includes('--server-bundle'),server=spawn(process.execPath,[bundled?'dist/network-server/liter-server.cjs':'server/liter-server.cjs','--port','0','--config',bundled?'dist/network-server/network-arena.json':'server/network-arena.json'],{stdio:['ignore','pipe','pipe'],windowsHide:true});servers.push(server);const info=await ready(server);assert.equal(info.host,'127.0.0.1');
  let fixture=JSON.parse(await fs.readFile('EXAMPLES/NETWORK_ARENA.terproj','utf8'));
  const aBrowser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});browsers.push(aBrowser);const bBrowser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});browsers.push(bBrowser);
  const a=await aBrowser.newPage({viewport:{width:1280,height:800}}),b=await bBrowser.newPage({viewport:{width:1280,height:800}});
  for(let p of [a,b]){p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message))}
  await a.goto(pathToFileURL(path.resolve('index.html')).href);await a.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await a.evaluate(async o=>{await restoreProject(o);run()},fixture);await a.waitForFunction(()=>running);
  const html=await a.evaluate(()=>gameHTML()),file=path.join(tmp,'arena.html');await fs.writeFile(file,html);await b.goto(pathToFileURL(file).href);await b.locator('#gameStart').click();await b.waitForFunction(()=>running);
  const button=(p,n)=>p.locator('[data-widget="'+n+'"]'),field=(p,n)=>p.locator('[data-widget="'+n+'"] input');
  async function connect(p,name){await field(p,'адрес').fill(info.url);await field(p,'имя').fill(name);await button(p,'connect').click();await p.waitForFunction(()=>network57?.status==='connected'&&network57.latest().players.length>=1);return p.evaluate(()=>network57.id)}
  const aid=await connect(a,'Альфа'),bid=await connect(b,'Бета');assert.notEqual(aid,bid);
  await Promise.all([a.waitForFunction(id=>network57.latest().players.length===2&&engine.api.есть(id),bid),b.waitForFunction(id=>network57.latest().players.length===2&&engine.api.есть(id),aid)]);
  // The beacon is initially out of range. Only the server can decide whether it changes.
  await button(a,'beacon').click();await a.waitForFunction(()=>rt.globals.ошибка_сети.includes('дистанции'));assert.equal(await b.evaluate(()=>network57.latest().entities[0].properties.on),false);
  await button(a,'walk').click();await a.waitForFunction(id=>network57.latest().players.find(p=>p.id===id).x>1.15,aid);await button(a,'halt').click();
  await b.waitForFunction(id=>engine.api.объект(id).х>1,aid);await a.waitForFunction(id=>network57.latest().players.find(p=>p.id===id).animation==='idle',aid);
  let set=await a.evaluate(id=>({server:network57.latest().players.find(p=>p.id===id).x,own:engine.api.объект(id).х}),aid);assert.ok(set.server>1&&set.server<3);assert.ok(Math.abs(set.server-set.own)<1);
  await button(a,'beacon').click();await Promise.all([a.waitForFunction(()=>network57.latest().entities[0].properties.on&&engine.api.объект('маяк').цвет==='#68e477'),b.waitForFunction(()=>network57.latest().entities[0].properties.on&&engine.api.объект('маяк').цвет==='#68e477')]);
  await field(a,'слово').fill('Сигнал принят');await button(a,'send').click();await b.waitForFunction(()=>rt.globals.сообщение==='Альфа: Сигнал принят');
  await button(a,'wave').click();await b.waitForFunction(id=>rt.globals.полученное==='Приветствие'&&network57.latest().players.find(p=>p.id===id).animation==='wave',aid);
  await a.waitForFunction(()=>Number.isFinite(network57.latency));let rtt=await a.evaluate(()=>network57.latency);assert.ok(rtt>=0);
  // Abrupt network failure and real reconnect while the other client is still playing.
  await a.evaluate(()=>network57.socket.close(4000,'link lost'));await b.waitForFunction(id=>network57.latest().players.some(p=>p.id===id&&!p.online),aid);
  await a.waitForFunction(id=>rt.globals.восстановлено===1&&network57.status==='connected'&&network57.id===id,aid);await b.waitForFunction(id=>network57.latest().players.some(p=>p.id===id&&p.online),aid);assert.equal(await b.evaluate(()=>network57.latest().entities[0].properties.on),true);
  // A third raw network client cannot submit state/position/damage, malformed input, or undeclared user events.
  const raw=new WebSocket(info.url),messages=[];sockets.push(raw);raw.on('message',buf=>messages.push(JSON.parse(buf)));await new Promise((res,rej)=>{raw.once('open',res);raw.once('error',rej)});
  raw.send(JSON.stringify({type:'hello',version:1,room:'arena',name:'Нарушитель'}));for(let i=0;i<50&&!messages.some(x=>x.type==='welcome');i++)await delay(20);const rid=messages.find(x=>x.type==='welcome').id;
  for(let v of [{type:'state',health:0,x:1000},{type:'input',seq:1,dx:100,dz:0,rotation:0},{type:'event',name:'damage',data:{amount:999}},{type:'action',name:'toggle',target:'beacon'}])raw.send(JSON.stringify(v));
  for(let i=0;i<100&&messages.filter(x=>x.type==='error').length<4;i++)await delay(20);assert.equal(messages.filter(x=>x.type==='error').length,4);const snap=messages.filter(x=>x.type==='snapshot').at(-1),r=snap.players.find(x=>x.id===rid);assert.equal(r.x,0);assert.equal(snap.entities[0].properties.on,true);
  raw.send(JSON.stringify({type:'leave'}));await new Promise(res=>raw.once('close',res));await b.waitForFunction(()=>network57.latest().players.length===2);
  await button(a,'leave').click();await b.waitForFunction(id=>network57.latest().players.length===1&&!engine.api.есть(id),aid);await a.waitForFunction(()=>network57===null);
  await button(b,'leave').click();assert.deepEqual(errors,[]);
  if(process.argv.includes('--desktop')){
   app=await electron.launch({executablePath:process.env.LITER_TEST_INSTALLED_EXE||require('electron'),args:[...(process.env.LITER_TEST_INSTALLED_EXE?[]:[path.resolve('.')]),'--user-data-dir='+path.join(tmp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   const p=await app.firstWindow();p.on('pageerror',e=>errors.push(e.message));await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
   const script='асинхронная функция сервер()\n    адрес=ожидай(сеть_создай_сервер(0,{"tickHz":30,"snapshotHz":15}))\n    сеть_подключись(адрес.url,"local","Хозяин")\nконец\nзадача=сервер()\n';
   await p.evaluate(s=>{load(s,'сеть.ter');run()},script);await p.waitForFunction(()=>network57?.status==='connected'&&networkLocal57);
   const url=await p.evaluate(()=>network57.url),outside=new WebSocket(url);sockets.push(outside);await new Promise((res,rej)=>{outside.once('open',res);outside.once('error',rej)});outside.send(JSON.stringify({type:'hello',version:1,room:'local',name:'Гость'}));await p.waitForFunction(()=>network57.latest().players.length===2);
   const closed=new Promise((resolve,reject)=>{const timer=setTimeout(()=>{outside.terminate();reject(Error('Local server client was not closed'))},5000);outside.once('close',()=>{clearTimeout(timer);resolve()})});await p.evaluate(()=>stop());await closed;assert.equal(await p.evaluate(()=>network57===null&&networkLocal57===false),true);
   console.log('Network desktop PASS: real loopback server from Liter task, independent client, stop closes transport, Electron sandbox retained.')
  }
  console.log('Network arena PASS: independent server and two browser processes, Studio and exported game, authoritative movement and shared beacon, chat and typed events, animation state, real reconnect with same ID, malformed/unauthorized actions rejected. '+JSON.stringify({x:set.server,rttMs:rtt,players:2,rejected:4}))
 }finally{for(let socket of sockets)if(socket.readyState!==WebSocket.CLOSED)socket.terminate();await app?.close();await Promise.all(browsers.map(x=>x.close()));for(let child of servers)if(child.exitCode===null){child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),delay(3000)])}await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});

