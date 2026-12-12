'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),P=require('../engine/net-protocol.cjs'),{createLiterServer}=require('../server/liter-server.cjs'),WS=require('ws');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function peer(url){
 const ws=new WS(url),inbox=[];ws.on('message',b=>inbox.push(JSON.parse(b)));await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)});
 return {ws,inbox,send:v=>ws.send(JSON.stringify(v)),wait:async pred=>{for(let i=0;i<100;i++){let r=inbox.find(pred);if(r)return r;await sleep(20)}throw Error('Expected server message not received')}}
}
test('protocol strict fields, limits, config bounds and schema',()=>{
 assert.equal(P.config({tickHz:10}).snapshotHz,10);
 for(let v of [{type:'input',seq:0,dx:0,dz:0,rotation:0},{type:'input',seq:1,dx:2,dz:0,rotation:0},{type:'input',seq:1,dx:0,dz:0,rotation:0,x:2},{type:'chat',text:'x'.repeat(257)},{type:'hello',version:2,room:'a',name:'a'},{type:'event',name:'test',data:JSON.parse('{"__proto__":{"polluted":true}}')}])assert.throws(()=>P.clientMessage(v));
 assert.throws(()=>P.config({spawn:{x:900,y:0,z:0}}));assert.throws(()=>P.config({tickHz:100}));assert.throws(()=>P.config({entities:[{id:"a",kind:"b",x:0,y:0,z:0},{id:"a",kind:"b",x:0,y:0,z:0}]}));
 assert.throws(()=>P.eventData({fields:{damage:'number'}},{damage:'5'}));assert.deepEqual({...P.eventData({fields:{message:'string'}},{message:'ok'})},{message:'ok'});
});
test('actual loopback handshake token, room isolation, trusted hooks, expiry and protocol abuse',async()=>{
 const server=createLiterServer({roomToken:'secret',resumeMs:1000,entities:[{id:'orb',kind:'cube',x:0,y:0,z:0,properties:{n:0}}],actions:[{name:'charge',target:'orb',range:5,property:'n',op:'increment',value:1}],events:[{name:'signal',fields:{v:'number'}}],animations:['idle','walk','wave']},{
  validateAction:(ctx,request)=>request.data==='allow',
  onAction:ctx=>{ctx.moveEntity('orb',{x:1,y:0,z:0},45);ctx.animateEntity('orb','wave')},
  validateEvent:(ctx,request)=>request.data.v>=0,
  onEvent:(ctx,request)=>ctx.setProperty('orb','n',request.data.v)
 });
 const peers=[];try{
  const {url}=await server.start();async function connect(room,name,token='secret',resume){let p=await peer(url);peers.push(p);p.send({type:'hello',version:1,room,name,token,...(resume?{resume}:{})});return p}
  let bad=await connect('roomA','bad','wrong');assert.equal((await bad.wait(m=>m.type==='error')).code,'unauthorized');
  let a=await connect('roomA','a'),b=await connect('roomB','b'),aWelcome=await a.wait(m=>m.type==='welcome'),bWelcome=await b.wait(m=>m.type==='welcome');assert.notEqual(aWelcome.id,bWelcome.id);assert.equal((await a.wait(m=>m.type==='snapshot')).players.length,1);
  a.send({type:'action',name:'charge',target:'orb',data:'deny'});assert.match((await a.wait(m=>m.type==='error')).message,/отклонено/);await sleep(250);
  a.send({type:'action',name:'charge',target:'orb',data:'allow'});let snapshot=await a.wait(m=>m.type==='snapshot'&&m.entities[0].properties.n===1);assert.equal(snapshot.entities[0].x,1);assert.equal(snapshot.entities[0].rotation,45);assert.equal(snapshot.entities[0].animation,'wave');assert.equal(b.inbox.filter(m=>m.type==='snapshot').at(-1).entities[0].properties.n,0);
  a.send({type:'event',name:'signal',data:{v:12}});await a.wait(m=>m.type==='snapshot'&&m.entities[0].properties.n===12);assert.equal(b.inbox.some(m=>m.type==='event'),false);
  a.ws.terminate();await sleep(100);let resumed=await connect('roomA','a','secret',aWelcome.resume);assert.equal((await resumed.wait(m=>m.type==='welcome')).id,aWelcome.id);
  resumed.ws.terminate();await sleep(1250);let expired=await connect('roomA','a','secret',aWelcome.resume);assert.equal((await expired.wait(m=>m.type==='error')).code,'resume_invalid');
  b.send({type:'chat',text:'x'.repeat(9000)});await new Promise(r=>b.ws.once('close',r));assert.equal(b.ws.readyState,WS.CLOSED);
  assert.ok(server.inspect().clients<=2)
 }finally{for(let p of peers)if(p.ws.readyState!==WS.CLOSED)p.ws.terminate();await server.close()}
});


test('typed events admit empty optional text content, not control characters or empty chat',()=>{
 const schema={fields:{msg:'string'}};
 assert.equal(P.eventData(schema,{msg:''}).msg,'');
 for(const msg of [null,5,'\x00','a'.repeat(257)])assert.throws(()=>P.eventData(schema,{msg}));
 assert.throws(()=>P.clientMessage({type:'chat',text:''}));
});
