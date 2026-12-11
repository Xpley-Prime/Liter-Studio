'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{WebSocketServer,WebSocket}=require('ws'),{Session,normalizePolicy,httpOptions,filename,extensions}=require('../engine/capabilities.cjs'),{GameFiles}=require('../desktop/game-files.cjs');
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',r)),close=s=>new Promise(r=>s.close(r)),wait=ms=>new Promise(r=>setTimeout(r,ms));
test('strict capability declarations, URL and HTTP options',()=>{
 assert.deepEqual(normalizePolicy(),{fileRead:false,fileWrite:false,http:[],websocket:[],loopback:false});
 assert.deepEqual(normalizePolicy({http:['https://example.com','https://example.com/'],websocket:['wss://example.org']}),{fileRead:false,fileWrite:false,http:['https://example.com'],websocket:['wss://example.org'],loopback:false});
 for(const policy of [{http:['http://example.com']},{http:['https://127.0.0.1']},{http:['https://192.168.1.1']},{http:['file:///x']},{http:['https://user:pass@example.com']},{http:['https://example.com/path']},{websocket:['ws://localhost:3000']},{http:['https://server.local']},{fileRead:'yes'},{bad:true}])assert.throws(()=>normalizePolicy(policy));
 assert.equal(normalizePolicy({loopback:true,http:['http://127.0.0.1:10001'],websocket:['ws://localhost:10001']}).loopback,true);
 assert.throws(()=>httpOptions({метод:'CONNECT'}));assert.throws(()=>httpOptions({заголовки:{Cookie:'secret'}}));assert.throws(()=>httpOptions({заголовки:{'X-Test':'bad\r\nvalue'}}));assert.throws(()=>httpOptions({тело:'x'}));assert.throws(()=>filename('../x'));assert.throws(()=>extensions(['../txt']));
});
test('actual local HTTP and WebSocket, deny-before-network, quotas, cancellation and redirect refusal',async()=>{
 let hits=[],s=http.createServer((req,res)=>{hits.push({url:req.url,cookie:req.headers.cookie});if(req.url==='/redirect'){res.writeHead(302,{Location:'/secret'});return res.end()}if(req.url==='/slow'){setTimeout(()=>res.end('late'),400);return}if(req.url==='/big'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('x'.repeat(1024*1024+10))}if(req.method==='POST'){let chunks=[];req.on('data',b=>chunks.push(b));req.on('end',()=>res.end(req.headers['x-probe']+':'+Buffer.concat(chunks).toString()));return}res.setHeader('Content-Type','text/plain');res.end('Привет')});
 let wss=new WebSocketServer({server:s,path:'/socket'}),sockets=[];wss.on('connection',w=>{sockets.push(w);w.on('message',(data,binary)=>w.send(data,{binary}))});
 await listen(s);let origin='http://127.0.0.1:'+s.address().port,wsOrigin=origin.replace('http','ws'),policy={loopback:true,http:[origin],websocket:[wsOrigin]},grants=0,session;
 try{
  let nope=new Session({policy:{loopback:true},authorize:()=>{throw Error('must not ask')}});await assert.rejects(nope.http(origin),/не объявил/);assert.equal(hits.length,0);
  let denied=new Session({policy,authorize:()=>{grants++;return false}});await assert.rejects(denied.http(origin),/отказал/);await assert.rejects(denied.http(origin),/отказал/);assert.equal(grants,1);assert.equal(hits.length,0);
  let events=[];session=new Session({policy,authorize:()=>{grants++;return true},WebSocketImpl:WebSocket,emit:(...x)=>events.push(x)});
  let r=await session.http(origin+'/text');assert.deepEqual([r.статус,r.успех,r.тело],[200,true,'Привет']);assert.equal(hits[0].cookie,undefined);
  r=await session.http(origin+'/post',{метод:'POST',тело:'body',заголовки:{'X-Probe':'probe'}});assert.equal(r.тело,'probe:body');
  await assert.rejects(session.http(origin+'/redirect'),/HTTP:/);assert.ok(!hits.some(x=>x.url==='/secret'));await assert.rejects(session.http(origin+'/big'),/1 МиБ/);
  await assert.rejects(session.http(origin+'/slow',{таймаут:100}),/таймаут/);let ac=new AbortController(),pending=session.http(origin+'/slow',{},ac.signal);setTimeout(()=>ac.abort(Error('cancelled test')),30);await assert.rejects(pending,/cancelled/);assert.equal(session.pending.size,0);
  let id=await session.connect(wsOrigin+'/socket');assert.equal(session.status(id).состояние,'подключено');session.send(id,'Привет');session.send(id,'AAH/','base64');for(let i=0;i<100&&session.status(id).очередь<2;i++)await wait(10);
  assert.deepEqual(session.receive(id),{формат:'text',данные:'Привет',байты:12});assert.deepEqual(session.receive(id),{формат:'base64',данные:'AAH/',байты:3});assert.equal(session.receive(id),null);assert.ok(events.some(e=>e[0]==='ws_сообщение'));
  assert.throws(()=>session.send(id,'x'.repeat(65537)),/лимит|ограниченный/);for(let i=0;i<58;i++)session.send(id,'x');assert.throws(()=>session.send(id,'x'),/Лимит исходящих/);assert.equal(session.closeSocket(id),true);for(let i=0;i<100&&session.status(id).состояние!=='закрыто';i++)await wait(10);assert.equal(session.status(id).состояние,'закрыто');
  let id2=await session.connect(wsOrigin+'/socket');assert.equal(session.status(id2).состояние,'подключено');session.dispose();for(let i=0;i<100&&sockets.at(-1).readyState!==3;i++)await wait(10);assert.equal(sockets.at(-1).readyState,3);
 }finally{session?.dispose();for(let w of sockets)w.terminate();await close(wss);await close(s)}
});
test('native file chooser receives no arbitrary path, real bounded read and atomic user-chosen write',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'liter-file-cap-'));try{let src=path.join(root,'source.txt'),dst=path.join(root,'chosen.txt'),reads=0,writes=0;await fs.writeFile(src,'Литер');let dialog={showOpenDialog:async(_,opts)=>{reads++;assert.deepEqual(opts.properties,['openFile']);return {canceled:false,filePaths:[src]}},showSaveDialog:async(_,opts)=>{writes++;assert.equal(opts.defaultPath,'game.txt');return {canceled:false,filePath:dst}}};let f=new GameFiles(dialog,null);
 assert.throws(()=>f.read(['../txt']));assert.throws(()=>f.write('../escape',new Uint8Array([1])));assert.equal(reads+writes,0);let r=await f.read(['txt']);assert.deepEqual(Object.keys(r).sort(),['bytes','name']);assert.equal(r.name,'source.txt');assert.equal(new TextDecoder().decode(r.bytes),'Литер');
 let saved=await f.write('game.txt',new TextEncoder().encode('новый файл'));assert.deepEqual(saved,{name:'chosen.txt',size:19});assert.equal(await fs.readFile(dst,'utf8'),'новый файл');dialog.showSaveDialog=async()=>({canceled:true});assert.equal(await f.write('game.txt',new Uint8Array([1])),null);assert.equal(await fs.readFile(dst,'utf8'),'новый файл');
 }finally{await fs.rm(root,{recursive:true,force:true})}
});


test('per-session HTTP/file quotas and deny-before-picker',async()=>{
 let now=0,calls=0,picks=0,s=new Session({policy:{http:['https://example.com'],fileRead:true},authorize:()=>true,now:()=>now,fetchImpl:async()=>{calls++;return new Response('ok')}});
 for(let i=0;i<120;i++)await s.http('https://example.com/api');await assert.rejects(s.http('https://example.com/api'),/120 запросов/);assert.equal(calls,120);now=60001;await s.http('https://example.com/api');assert.equal(calls,121);
 for(let i=0;i<32;i++)await s.file('fileRead',async()=>{picks++;return null});await assert.rejects(s.file('fileRead',async()=>{picks++}),/32 файловых/);assert.equal(picks,32);
 let denied=new Session();await assert.rejects(denied.file('fileRead',async()=>{picks++}),/не объявил/);assert.equal(picks,32);s.dispose();await assert.rejects(s.http('https://example.com/api'),/закрыт/);
});
