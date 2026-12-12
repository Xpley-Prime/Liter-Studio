'use strict';
const P=require('./net-protocol.cjs');
const copy=v=>JSON.parse(JSON.stringify(v)),now=()=>performance.now();
function checkURL(input){let u;try{u=new URL(input)}catch{throw Error('Сеть: нужен полный ws:// или wss:// URL')}if(!['ws:','wss:'].includes(u.protocol)||u.username||u.password||u.hash||u.search||u.pathname!=='/liter')throw Error('Сеть: нужен URL ws(s)://host:port/liter без логина, query и fragment');return u.href}
function validateSnapshot(v){
 P.checkFields(v,['type','tick','players','entities'],['revision','variables']);
 if(v.revision!==undefined&&(!Number.isSafeInteger(v.revision)||v.revision<0||!P.plain(v.variables)))throw Error('Неверная версия мира');
 if(v.variables!==undefined)P.data(v.variables,{max:2048,nodes:128,depth:8});if(v.type!=='snapshot'||!Number.isSafeInteger(v.tick)||v.tick<0||!Array.isArray(v.players)||v.players.length>32||!Array.isArray(v.entities)||v.entities.length>32)throw Error('Неверный snapshot');
 let ids=new Set();
 for(let p of v.players){P.checkFields(p,['id','name','x','y','z','rotation','animation','online','seq']);if(!P.idOk(p.id)||ids.has(p.id)||!P.textOk(p.name,48)||!P.idOk(p.animation)||typeof p.online!=='boolean'||!Number.isSafeInteger(p.seq)||p.seq<0||!['x','y','z','rotation'].every(k=>P.bounded(p[k],-100000,100000)))throw Error('Неверный игрок');ids.add(p.id)}
 ids.clear();
 for(let p of v.entities){P.checkFields(p,['id','kind','x','y','z','rotation','animation','properties'],['pose']);if(p.pose!==undefined)P.pose(p.pose);if(!P.idOk(p.id)||ids.has(p.id)||!P.idOk(p.kind)||!P.idOk(p.animation)||!P.plain(p.properties)||!['x','y','z','rotation'].every(k=>P.bounded(p[k],-100000,100000)))throw Error('Неверный объект');P.data(p.properties,{max:1024,nodes:128});ids.add(p.id)}return v
}
function validateRoomInfo(v,room){P.checkFields(v,['code','name','maxPlayers','access','passwordRequired','hostId'],['players']);if(v.code!==room||!P.idOk(v.code)||!P.textOk(v.name,48)||!Number.isInteger(v.maxPlayers)||v.maxPlayers<2||v.maxPlayers>32||!['public','private'].includes(v.access)||typeof v.passwordRequired!=='boolean'||v.hostId!==null&&!P.idOk(v.hostId)||v.players!==undefined&&(!Number.isInteger(v.players)||v.players<0||v.players>v.maxPlayers))throw Error('Неверная информация комнаты');return copy(v)}
class Client{
 constructor({emit=()=>{},WebSocketImpl=globalThis.WebSocket,autoReconnect=true,helloTimeoutMs=6000}={}){
  if(!Number.isInteger(helloTimeoutMs)||helloTimeoutMs<1000||helloTimeoutMs>20000)throw Error('Сеть: тайм-аут 1000..20000 мс');this.helloTimeoutMs=helloTimeoutMs;this.emit=emit;this.WebSocketImpl=WebSocketImpl;this.autoReconnect=autoReconnect;this.status='disconnected';this.id=null;this.resume=null;this.socket=null;this.room=null;this.roomInfo=null;this.url=null;this.params=null;this.sequence=0;this.snapshots=[];this.latency=null;this.retry=0;this.timer=null;this.idleTimer=null;this.startedAt=0;this.pings=new Map();this.pingSerial=0;this.lastPing=0;this.lastInput=0;this.tickHz=20;this.snapshotHz=20;this.resumeMs=30000;this.closedByUser=false;this.inputState={dx:0,dz:0,rotation:0};this.error=null;this.lastContact=0;
 }
 connect(url,room,name,token=''){
  url=checkURL(url);P.clientMessage({type:'hello',version:P.VERSION,room,name,token});
  this.disconnect();this.closedByUser=false;this.url=url;this.room=room;this.roomInfo=null;this.modern=false;this.lastSerial=0;this.request=0;this.params={room,name,token};this.retry=0;this.id=null;this.resume=null;this.snapshots=[];this.sequence=0;this.error=null;this._open(false);return true
 }
 _open(resuming){
  if(this.closedByUser)return;this.status=resuming?'reconnecting':'connecting';let socket;
  try{socket=new this.WebSocketImpl(this.url)}catch(e){this._error('connection',e.message);this._retry(resuming);return}
  this.socket=socket;this.startedAt=now();this.lastContact=now();
  socket.onopen=()=>{if(this.socket!==socket)return;this._send({type:'hello',version:P.VERSION,...this.params,...(resuming&&this.resume?{resume:this.resume}:{})},true)};
  socket.onmessage=e=>{if(this.socket!==socket)return;try{if(typeof e.data!=='string'||e.data.length>P.MAX_SNAPSHOT)throw Error('Неверное сообщение сервера');let m=P.data(JSON.parse(e.data),{max:P.MAX_SNAPSHOT,nodes:10000,depth:16});this.lastContact=now();this._message(m)}catch(err){this._error('invalid_server',err.message);try{socket.close(1002,'Invalid server frame')}catch{}}};
  socket.onerror=()=>{if(this.socket===socket)this._error('connection','Ошибка WebSocket')};
  socket.onclose=e=>{if(this.socket!==socket)return;this.socket=null;this.pings.clear();clearTimeout(this.idleTimer);this.idleTimer=null;if(this.closedByUser)return;
   this.status='disconnected';this.snapshots=[];this.inputState={dx:0,dz:0,rotation:this.inputState.rotation};this.emit('disconnected',{code:e.code,reason:e.reason||''});if(['unauthorized','room_full','kicked','room_closed'].includes(this.error?.code)||this.roomInfo&&[4100,4101].includes(e.code)){this.closedByUser=true;return}
   this._retry(!!this.resume)
  };
  clearTimeout(this.idleTimer);this.idleTimer=setTimeout(()=>{if(this.socket===socket&&this.status!=='connected'){this._error('timeout','Сервер не ответил');try{socket.close()}catch{}}},this.helloTimeoutMs)
 }
 _retry(resuming){
  if(!this.autoReconnect||this.closedByUser||this.retry>=6)return;
  this.status='reconnecting';let delay=Math.min(5000,250*2**this.retry++);clearTimeout(this.timer);this.timer=setTimeout(()=>{this.timer=null;this._open(resuming)},delay);this.emit('reconnecting',{attempt:this.retry,delay})
 }
 _error(code,message){this.error={code,message:String(message).slice(0,256)};this.emit('error',copy(this.error))}
 _message(m){
  if(!P.plain(m)||typeof m.type!=='string')throw Error('Неизвестный ответ');
  if((m.type==='action'||m.type==='event')&&m.serial!==undefined){
   if(!Number.isSafeInteger(m.serial)||m.serial<1)throw Error('Неверный номер события');
   if(m.serial<=this.lastSerial)return;
   this.lastSerial=m.serial
  }
  switch(m.type){
   case 'welcome':{
    if(this.status==='connected'||m.version!==P.VERSION||!P.idOk(m.id)||!P.idOk(m.resume)||m.room!==this.room||!Number.isInteger(m.tickHz)||!P.bounded(m.tickHz,10,60)||!Number.isInteger(m.snapshotHz)||!P.bounded(m.snapshotHz,5,m.tickHz)||!Number.isSafeInteger(m.seq)||m.seq<0||!P.bounded(m.resumeMs,1000,120000))throw Error('Неверный welcome');
    let reconnected=this.id===m.id;
    this.modern=m.worldSync===1;if(!reconnected)this.lastSerial=0;
    this.request=Number.isSafeInteger(m.lastRequest)&&m.lastRequest>=0?m.lastRequest:0;
    if(this.modern)this._send({type:'subscribe'},true);this.roomInfo=m.roomInfo?validateRoomInfo(m.roomInfo,this.room):null;this.id=m.id;this.resume=m.resume;this.sequence=m.seq;this.tickHz=m.tickHz;this.snapshotHz=m.snapshotHz;this.resumeMs=m.resumeMs;this.snapshots=[];this.latency=null;this.pings.clear();this.lastPing=0;this.lastInput=0;this.status='connected';this.retry=0;this.error=null;clearTimeout(this.idleTimer);this.idleTimer=null;this.emit(reconnected?'reconnected':'connected',{id:this.id,room:this.room,tickHz:this.tickHz,snapshotHz:this.snapshotHz});break
   }
   case 'room_info':{if(this.status!=='connected')throw Error('Room info без welcome');this.roomInfo=validateRoomInfo(m.info,this.room);this.emit('room_info',copy(this.roomInfo));break}
   case 'room_closed':{if(m.reason!=='host_closed')throw Error('Неверное закрытие комнаты');this.error={code:'room_closed',message:'Хост закрыл комнату'};this.emit('room_closed',{reason:m.reason,room:this.room});break}
   case 'snapshot':{if(this.status!=='connected')throw Error('Snapshot без welcome');let v=validateSnapshot(m),last=this.snapshots.at(-1);if(this.modern&&v.revision===undefined)return;
    if(last&&(v.tick<last.tick||v.tick===last.tick&&(v.revision??0)<=(last.revision??0)))return;
    if(last&&v.tick===last.tick)this.snapshots.pop();
    this.snapshots.push({...v,received:now()});if(this.snapshots.length>8)this.snapshots.shift();break}
   case 'pong':{if(!Number.isSafeInteger(m.nonce))throw Error('Неверный pong');let t=this.pings.get(m.nonce);if(t!==undefined){this.pings.delete(m.nonce);let r=now()-t;this.latency=this.latency===null?r:this.latency*.8+r*.2}break}
   case 'error':if(typeof m.code!=='string'||typeof m.message!=='string')throw Error('Неверная ошибка');this._error(m.code,m.message);if(m.code==='kicked')this.emit('kicked',{room:this.room,message:m.message});if(m.code==='resume_invalid'){this.resume=null;this.id=null;this.sequence=0}break;
   case 'chat':if(!P.idOk(m.id)||!P.textOk(m.name,48)||!P.textOk(m.text,256))throw Error('Неверный чат');this.emit('chat',{id:m.id,name:m.name,text:m.text,tick:m.tick});break;
   case 'presence':if(!P.idOk(m.id)||typeof m.online!=='boolean'||typeof m.left!=='boolean')throw Error('Неверное присутствие');for(let snap of this.snapshots){if(m.left)snap.players=snap.players.filter(p=>p.id!==m.id);else for(let p of snap.players)if(p.id===m.id)p.online=m.online}this.emit('presence',{id:m.id,online:m.online,left:m.left});break;
   case 'action':if(!P.idOk(m.id)||!P.idOk(m.name)||!P.idOk(m.target))throw Error('Неверное действие');this.emit('action',{id:m.id,name:m.name,target:m.target,tick:m.tick});break;
   case 'event':if(!P.idOk(m.id)||!P.idOk(m.name))throw Error('Неверное событие');this.emit('event',{id:m.id,name:m.name,data:P.data(m.data,{max:2048,nodes:128}),tick:m.tick});break;
   case 'left':break;
   default:throw Error('Неизвестный тип ответа '+m.type)
  }
 }
 _send(value,handshake=false){
  let socket=this.socket;if(!socket||socket.readyState!==1||!handshake&&this.status!=='connected')return false;
  if(socket.bufferedAmount>65536){this._error('backpressure','Очередь отправки заполнена');return false}
  if(this.modern&&['action','event','world'].includes(value.type))value={...value,request:++this.request};
  const json=JSON.stringify(P.clientMessage(value));
  if(new TextEncoder().encode(json).length>P.MAX_MESSAGE)throw Error('Сеть: пакет превышает 8192 байта');
  socket.send(json);return true
 }
 input(dx,dz,rotation=0){P.clientMessage({type:'input',seq:1,dx,dz,rotation});this.inputState={dx,dz,rotation};return this.status==='connected'}
 chat(text){return this._send({type:'chat',text})}
 world(put,remove=[],variables){
  if(!this.modern||!this.id||this.roomInfo?.hostId!==this.id)throw Error('Изменять мир может только хост');
  return this._send({type:'world',put,remove,...(variables===undefined?{}:{variables})})
 }
 action(name,target,data=null){return this._send({type:'action',name,target,data})}
 event(name,data){return this._send({type:'event',name,data})}
 animation(name){return this._send({type:'animation',name})}
 _frame(t=now()){
  if(this.status!=='connected')return;
  if(t-this.lastContact>10000){this._error('timeout','Потерян ответ сервера');try{this.socket?.close()}catch{}return}
  if(t-this.lastInput>=1000/Math.min(this.tickHz,30)){this.lastInput=t;this._send({type:'input',seq:++this.sequence,...this.inputState})}
  if(t-this.lastPing>=1000){this.lastPing=t;let nonce=++this.pingSerial;this.pings.set(nonce,t);while(this.pings.size>4)this.pings.delete(this.pings.keys().next().value);this._send({type:'ping',nonce})}
 }
 latest(){let v=this.snapshots.at(-1);return v?{tick:v.tick,players:copy(v.players),entities:copy(v.entities),...(v.revision===undefined?{}:{revision:v.revision,variables:copy(v.variables)})}:{tick:0,players:[],entities:[]}}
 interpolated(t=now(),delay=null){
  let latest=this.snapshots.at(-1);if(!latest)return this.latest();let lag=delay??Math.max(35,1000/this.snapshotHz+Math.min(40,(this.latency??0)*.25)),target=latest.tick+(t-latest.received-lag)*this.tickHz/1000,first=this.snapshots[0];
  if(target>=latest.tick)return this.latest();let a=first,b=first;
  for(let s of this.snapshots){if(s.tick<=target)a=s;if(s.tick>=target){b=s;break}}
  let f=b.tick===a.tick?0:Math.max(0,Math.min(1,(target-a.tick)/(b.tick-a.tick)));
  const blend=(ar,br)=>{const old=new Map(ar.map(x=>[x.id,x]));return br.map(x=>{let prev=old.get(x.id);if(!prev)return copy(x);const d=((x.rotation-prev.rotation)%360+540)%360-180;return {...copy(x),x:prev.x+(x.x-prev.x)*f,y:prev.y+(x.y-prev.y)*f,z:prev.z+(x.z-prev.z)*f,rotation:prev.rotation+d*f}})};
  // Interpolate continuous fields only. Membership and gameplay state must be current.
  function present(rows,poses){
   const byId=new Map(poses.map(o=>[o.id,o]));
   return rows.map(item=>{const p=byId.get(item.id);return p?{...copy(item),x:p.x,y:p.y,z:p.z,rotation:p.rotation}:copy(item)})
  }
  return {tick:target,players:present(latest.players,blend(a.players,b.players)),entities:present(latest.entities,blend(a.entities,b.entities))}
 }
 disconnect(){
  this.closedByUser=true;clearTimeout(this.timer);clearTimeout(this.idleTimer);this.timer=this.idleTimer=null;if(this.socket){try{this._send({type:'leave'});this.socket.close(1000,'Leave')}catch{}this.socket=null}
  this.status='disconnected';this.snapshots=[];this.resume=null;this.id=null;this.roomInfo=null;this.params=null;this.pings.clear();this.sequence=0;this.inputState={dx:0,dz:0,rotation:0};return true
 }
}
module.exports={Client,checkURL,validateSnapshot};
