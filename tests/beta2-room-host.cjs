'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),net=require('node:net'),WS=require('ws'),{RoomHost}=require('../desktop/room-host.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const request=over=>({lease:crypto.randomUUID(),name:'Комната',player:'Хост',maxPlayers:3,password:'secret',access:'private',mode:'loopback',config:{resumeMs:1500},...over});
async function peer(url){const ws=new WS(url),inbox=[];ws.on('message',b=>inbox.push(JSON.parse(b)));ws.on('error',()=>{});await new Promise((res,rej)=>{ws.once('open',res);ws.once('error',rej)});return{ws,inbox,send:v=>ws.send(JSON.stringify(v)),wait:async pred=>{for(let i=0;i<150;i++){let msg=inbox.find(pred);if(msg)return msg;await sleep(16)}throw Error('missing server message')},close:()=>ws.terminate()}}
async function refused(port){await new Promise((resolve,reject)=>{let c=net.connect(port,'127.0.0.1');c.once('connect',()=>{c.destroy();reject(Error('Port still open'))});c.once('error',e=>e.code==='ECONNREFUSED'?resolve():reject(e));c.setTimeout(1000,()=>{c.destroy();reject(Error('socket timeout'))})})}
const hello=(room,name,token,resume)=>({type:'hello',version:1,room,name,token,...(resume?{resume}:{})});
test('room request validation and consent/cancellation before opening any port',async()=>{
 let confirm=0,h=new RoomHost({authorize:async()=>{confirm++;return false}});
 await assert.rejects(h.create(request({maxPlayers:33})),/параметры/);await assert.rejects(h.create(request({config:{roomToken:'bypass'}})),/задаётся комнатой/);assert.equal(confirm,0);
 await assert.rejects(h.create(request()),/отменено/);assert.equal(confirm,1);assert.equal(h.current,null);
 let release;h=new RoomHost({authorize:()=>new Promise(r=>release=r)});let q=request(),task=h.create(q);
 assert.equal(h.current.port,null);assert.equal(await h.close(q.lease),true);release(true);await assert.rejects(task,/отменено/);assert.equal(h.current,null)
});
test('authoritative actual host+guests, password, unique room, role, kick and clean port',async()=>{
 let h=new RoomHost(),peers=[];const add=async url=>{let p=await peer(url);peers.push(p);return p};
 try{
  let q=request(),r=await h.create(q);assert.match(r.info.code,/^[A-Z2-9]{10}$/);assert.equal(r.info.passwordRequired,true);assert.ok(!JSON.stringify(r.info).includes('secret'));assert.ok(!JSON.stringify(r.info).includes(r.connect.token));assert.equal(r.info.addresses.length,1);
  let early=await add(r.connect.url);early.send(hello(r.info.code,'early','secret'));assert.equal((await early.wait(m=>m.type==='error')).code,'unauthorized');
  let host=await add(r.connect.url);host.send(hello(r.info.code,'host',r.connect.token));let w=await host.wait(m=>m.type==='welcome');assert.equal(w.id,w.roomInfo.hostId);assert.equal(h.info(q.lease).hostId,w.id);
  let bad=await add(r.connect.url);bad.send(hello('wrong','guest','secret'));assert.equal((await bad.wait(m=>m.type==='error')).code,'unauthorized');let bad2=await add(r.connect.url);bad2.send(hello(r.info.code,'guest','wrong'));assert.equal((await bad2.wait(m=>m.type==='error')).code,'unauthorized');
  let guest=await add(r.connect.url);guest.send(hello(r.info.code,'guest','secret'));let g=await guest.wait(m=>m.type==='welcome');assert.notEqual(g.id,w.id);assert.equal(g.roomInfo.hostId,w.id);assert.ok(!JSON.stringify(g).includes(r.connect.token));assert.ok(!JSON.stringify(g).includes('secret'));
  guest.send({type:'input',seq:1,dx:1,dz:0,rotation:45});let moved=await host.wait(m=>m.type==='snapshot'&&m.players.some(p=>p.id===g.id&&p.x>.1));assert.equal(moved.players.find(p=>p.id===g.id).rotation,45);
  assert.throws(()=>h.info(crypto.randomUUID()),/не принадлежит/);assert.equal(h.kick(q.lease,w.id),false);
  let guest2=await add(r.connect.url);guest2.send(hello(r.info.code,'guest2','secret'));let g2=await guest2.wait(m=>m.type==='welcome');
  let full=await add(r.connect.url);full.send(hello(r.info.code,'full','secret'));assert.equal((await full.wait(m=>m.type==='error')).code,'room_full');
  h.password(q.lease,'newpass');h.access(q.lease,'public');await guest.wait(m=>m.type==='room_info'&&m.info.access==='public'&&m.info.passwordRequired);
  guest.close();await sleep(80);let resumed=await add(r.connect.url);resumed.send(hello(r.info.code,'guest','secret',g.resume));assert.equal((await resumed.wait(m=>m.type==='welcome')).id,g.id);
  assert.equal(h.kick(q.lease,g2.id),true);assert.equal((await guest2.wait(m=>m.type==='error')).code,'kicked');assert.equal(h.info(q.lease).players,2);
  let old=await add(r.connect.url);old.send(hello(r.info.code,'old','secret'));assert.equal((await old.wait(m=>m.type==='error')).code,'unauthorized');
  let late=await add(r.connect.url);late.send(hello(r.info.code,'late','newpass'));await late.wait(m=>m.type==='welcome');await late.wait(m=>m.type==='snapshot'&&m.players.length===3);
  const closing=h.close(q.lease);await resumed.wait(m=>m.type==='room_closed');await closing;await refused(r.info.port);assert.equal(h.current,null)
 }finally{for(let p of peers)p.close();await h.close()}
});
test('repeated create/close and host leave close the owning service',async()=>{
 let h=new RoomHost(),codes=new Set();
 for(let n=0;n<10;n++){const q=request({password:''}),r=await h.create(q);assert.ok(!codes.has(r.info.code));codes.add(r.info.code);assert.equal(await h.close(crypto.randomUUID()),false);await h.close(q.lease);await refused(r.info.port)}
 let q=request(),r=await h.create(q),p=await peer(r.connect.url);try{p.send(hello(r.info.code,'host',r.connect.token));await p.wait(m=>m.type==='welcome');p.send({type:'leave'});for(let i=0;i<100&&h.current;i++)await sleep(20);assert.equal(h.current,null);await sleep(220);await refused(r.info.port)}finally{p.close();await h.close()}
});

test('BUG-005: world transactions, request deduplication, legacy peer and event serial',async()=>{
 const h=new RoomHost(),q=request({config:{events:[{name:'bell',fields:{on:'boolean'}}]}}),r=await h.create(q);
 let a,g;
 try{
  a=await peer(r.connect.url);a.send(hello(r.info.code,'host',r.connect.token));await a.wait(m=>m.type==='welcome');a.send({type:'subscribe'});
  g=await peer(r.connect.url);g.send(hello(r.info.code,'old','secret'));await g.wait(m=>m.type==='welcome');
  const obj={id:'a',kind:'door',x:1,y:0,z:0,pose:{width:2,height:1,depth:1,pitch:2,roll:3,visible:false}};
  const msg={type:'world',request:1,put:[obj],remove:[],variables:{n:2}};
  a.send(msg);a.send({...msg,variables:{n:999}});await a.wait(m=>m.variables?.n===2);
  const old=await g.wait(m=>m.entities?.length===1);assert.equal(old.entities[0].pose,undefined);assert.equal(old.revision,undefined);
  a.send({...msg,request:2,put:[{...obj,x:0},{...obj,id:'b',x:1000}],variables:{n:3}});
  await a.wait(m=>m.code==='rejected');
  const event={type:'event',name:'bell',request:3,data:{on:true}};a.send(event);await sleep(125);a.send(event);await sleep(150);
  const last=a.inbox.filter(m=>m.type==='snapshot').at(-1);assert.equal(last.variables.n,2);assert.equal(last.entities[0].x,1);assert.equal(last.entities[0].pose.visible,false);
  const events=g.inbox.filter(m=>m.type==='event');assert.equal(events.length,1);assert.equal(events[0].serial,1);
  for(let i=4;i<=7;i++)a.send({...event,request:i});
  await a.wait(m=>m.code==='rejected'&&m.message.includes('частое событие'));
  await g.wait(m=>m.type==='event'&&m.serial===4);
  assert.equal(g.inbox.filter(m=>m.type==='event').length,4);
  let emitted=0;const {Client}=require('../engine/net-client.cjs'),c=new Client({WebSocketImpl:WS,emit:t=>{if(t==='event')emitted++}});
  c._message(events[0]);c._message(events[0]);assert.equal(emitted,1);
 }finally{a?.close();g?.close();await h.close(q.lease)}
});
