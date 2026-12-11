'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),dgram=require('node:dgram'),{LanResponder,discover,targets,validateQuery,validateReply}=require('../desktop/lan-discovery.cjs');
const record={hostId:'p_host',code:'ABCD234567',name:'LAN arena',maxPlayers:4,players:2,passwordRequired:true,access:'public',port:32123};
test('broadcast targets from real IPv4 netmasks; datagram schema strict',()=>{
 assert.deepEqual(targets({lan:[{family:'IPv4',internal:false,address:'192.168.17.129',netmask:'255.255.255.128'}],v6:[{family:'IPv6',address:'::1'}]}),['127.0.0.1','255.255.255.255','192.168.17.255']);
 const q={type:'liter-discover',version:1,nonce:'a'.repeat(24)};assert.ok(validateQuery(q));assert.equal(validateQuery({...q,unknown:1}),null);assert.equal(validateQuery({...q,code:'..'}),null);
 assert.equal(validateReply({type:'liter-room'},q.nonce,null),null)
});
test('real UDP discovery public, private targeted only, counts, no secrets, close stops replies',async()=>{
 let info={...record},r=new LanResponder(()=>info,{port:0}),port=await r.start();const opts={port,addresses:['127.0.0.1'],timeout:240};
 try{
  let rooms=await discover(opts);assert.equal(rooms.length,1);let a=rooms[0];assert.deepEqual([a.code,a.name,a.players,a.maxPlayers,a.passwordRequired,a.access],[record.code,record.name,2,4,true,'public']);assert.equal(a.invite,'ws://127.0.0.1:32123/liter#ABCD234567');assert.ok(!('hostId' in a));
  info={...record,access:'private',players:3};assert.deepEqual(await discover(opts),[]);assert.deepEqual(await discover({...opts,code:'ZZZZZZZZZZ'}),[]);let direct=await discover({...opts,code:record.code});assert.equal(direct.length,1);assert.equal(direct[0].players,3);assert.equal(direct[0].access,'private');
  info={...info,hostId:null};assert.deepEqual(await discover({...opts,code:record.code}),[])
 }finally{await r.close()}assert.deepEqual(await discover(opts),[]);
});
test('invalid, oversized and unsolicited packets produce no response; discovery rejects spoofed nonce',async()=>{
 const r=new LanResponder(()=>record,{port:0}),port=await r.start(),sock=dgram.createSocket('udp4');let count=0;sock.on('message',()=>count++);
 try{
  await new Promise(resolve=>sock.bind(0,'127.0.0.1',resolve));
  for(let bytes of [Buffer.from('{bad'),Buffer.alloc(900,65),Buffer.from(JSON.stringify({type:'liter-discover',nonce:'x',version:1})),Buffer.from(JSON.stringify({type:'liter-discover',nonce:'a'.repeat(24),version:2}))])sock.send(bytes,port,'127.0.0.1');
  await new Promise(r=>setTimeout(r,200));assert.equal(count,0)
 }finally{sock.close();await r.close()}
});


test('active discovery cancellation and responder startup/close race release sockets',async()=>{
 const c=new AbortController(),scan=discover({addresses:['127.0.0.1'],timeout:3000,signal:c.signal});c.abort();await assert.rejects(scan,/отменён/);
 let responder=new LanResponder(()=>record,{port:0}),starting=responder.start().catch(e=>e.message);await responder.close();await starting;assert.equal(responder.socket,null)
});
