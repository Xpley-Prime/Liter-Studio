'use strict';
// IPv4 LAN discovery. No public directory, internet or persistent discovery socket in a client.
const dgram=require('node:dgram'),crypto=require('node:crypto'),os=require('node:os'),P=require('../engine/net-protocol.cjs');
const PORT=45871,VERSION=1,MAX_PACKET=768,codeOK=v=>typeof v==='string'&&/^[A-Z2-9]{10}$/.test(v),nonceOK=v=>typeof v==='string'&&/^[a-f0-9]{24}$/.test(v);
const ipParts=v=>typeof v==='string'&&/^\d{1,3}(?:\.\d{1,3}){3}$/.test(v)&&v.split('.').every(x=>Number(x)<=255)?v.split('.').map(Number):null;
function targets(interfaces=os.networkInterfaces()){
 const result=new Set(['127.0.0.1','255.255.255.255']);
 for(let rows of Object.values(interfaces))for(let r of rows||[])if(!r.internal&&(r.family===4||r.family==='IPv4')){let ip=ipParts(r.address),mask=ipParts(r.netmask);if(ip&&mask)result.add(ip.map((x,i)=>x|(~mask[i]&255)).join('.'))}
 return [...result]
}
function decode(data){if(!Buffer.isBuffer(data)||data.length>MAX_PACKET||data.length<2)return null;try{return P.data(JSON.parse(data.toString('utf8')),{max:MAX_PACKET,nodes:64,depth:5})}catch{return null}}
function validateQuery(v){try{P.checkFields(v,['type','version','nonce'],['code']);return v.type==='liter-discover'&&v.version===VERSION&&nonceOK(v.nonce)&&(v.code===undefined||codeOK(v.code))?v:null}catch{return null}}
function validateReply(v,nonce,code){try{
 P.checkFields(v,['type','version','nonce','code','name','maxPlayers','players','passwordRequired','access','port']);
 if(v.type!=='liter-room'||v.version!==VERSION||v.nonce!==nonce||!codeOK(v.code)||(code!==null?v.code!==code:v.access!=='public')||!P.textOk(v.name,48)||!Number.isInteger(v.maxPlayers)||v.maxPlayers<2||v.maxPlayers>32||!Number.isInteger(v.players)||v.players<0||v.players>v.maxPlayers||typeof v.passwordRequired!=='boolean'||!['public','private'].includes(v.access)||!Number.isInteger(v.port)||v.port<1||v.port>65535)return null;
 return v
}catch{return null}}
class LanResponder{
 constructor(info,{port=PORT}={}){this.info=info;this.port=port;this.socket=null;this.closed=false;this.rate=new Map()}
 async start(){if(this.socket||this.closed)throw Error('LAN: обнаружение уже запущено или закрыто');const socket=dgram.createSocket({type:'udp4',reuseAddr:true});this.socket=socket;
  try{await new Promise((resolve,reject)=>{const cleanup=()=>{socket.off('error',error);socket.off('listening',ok);socket.off('close',cancel)},error=e=>{cleanup();reject(e)},ok=()=>{cleanup();resolve()},cancel=()=>{cleanup();reject(Error('LAN: запуск отменён'))};socket.once('error',error);socket.once('listening',ok);socket.once('close',cancel);socket.bind({port:this.port,address:'0.0.0.0',exclusive:false})});if(this.closed){socket.close();throw Error('LAN: запуск отменён')}
   socket.on('error',()=>{});socket.on('message',(bytes,peer)=>this.receive(bytes,peer));return socket.address().port
  }catch(e){this.socket=null;try{socket.close()}catch{}throw e}
 }
 receive(bytes,peer){if(this.closed||!this.socket||!ipParts(peer.address)||!Number.isInteger(peer.port)||peer.port<1)return;const q=validateQuery(decode(bytes));if(!q)return;
  let info;try{info=this.info()}catch{return}if(!info||!info.hostId||q.code!==undefined&&q.code!==info.code||q.code===undefined&&info.access!=='public')return;
  // Each source can trigger only bounded small unicast replies. Keep rate state bounded.
  let n=Date.now(),r=this.rate.get(peer.address);if(!r||n-r.time>=1000){if(!r&&this.rate.size>=256)this.rate.delete(this.rate.keys().next().value);r={time:n,count:0};this.rate.set(peer.address,r)}if(++r.count>8)return;
  const m={type:'liter-room',version:VERSION,nonce:q.nonce,code:info.code,name:info.name,maxPlayers:info.maxPlayers,players:info.players,passwordRequired:info.passwordRequired,access:info.access,port:info.port};
  if(!validateReply(m,q.nonce,q.code??null))return;const b=Buffer.from(JSON.stringify(m));if(b.length>MAX_PACKET)return;this.socket.send(b,peer.port,peer.address,()=>{})
 }
 close(){this.closed=true;this.rate.clear();const s=this.socket;this.socket=null;return !s?Promise.resolve():new Promise(resolve=>{try{s.close(()=>resolve())}catch{resolve()}})}
}
async function discover({code=null,timeout=900,port=PORT,addresses=targets(),signal=null}={}){
 if(code!==null&&!codeOK(code)||!Number.isInteger(timeout)||timeout<200||timeout>3000||!Number.isInteger(port)||port<1||port>65535||!Array.isArray(addresses)||addresses.length<1||addresses.length>32||addresses.some(a=>!ipParts(a)))throw Error('LAN: неверные параметры поиска');
 if(signal?.aborted)throw Error('LAN: поиск отменён');
 const nonce=crypto.randomBytes(12).toString('hex'),query=Buffer.from(JSON.stringify({type:'liter-discover',version:VERSION,nonce,...(code===null?{}:{code})})),socket=dgram.createSocket('udp4'),rooms=new Map();
 let timer=null,repeat=null;
 return await new Promise((resolve,reject)=>{
  let done=false,successful=false,lastError=null;
  const finish=error=>{if(done)return;done=true;clearTimeout(timer);clearTimeout(repeat);signal?.removeEventListener('abort',abort);try{socket.close()}catch{}if(error)reject(error);else if(!successful&&lastError)reject(lastError);else{let result=[...rooms.values()].map(row=>{row.addresses.sort((a,b)=>Number(a.includes('127.0.0.1'))-Number(b.includes('127.0.0.1'))||a.localeCompare(b));return {...row,address:row.addresses[0],invite:row.addresses[0]+'#'+row.code}}).sort((a,b)=>a.name.localeCompare(b.name)||a.code.localeCompare(b.code));resolve(result)}};
  const abort=()=>finish(Error('LAN: поиск отменён'));signal?.addEventListener('abort',abort,{once:true});
  socket.on('error',e=>finish(e));socket.on('message',(data,peer)=>{if(done||!ipParts(peer.address))return;const v=validateReply(decode(data),nonce,code);if(!v)return;
   const url='ws://'+peer.address+':'+v.port+'/liter',key=v.code+':'+v.port;let row=rooms.get(key);if(!row){if(rooms.size>=64)return;row={code:v.code,name:v.name,maxPlayers:v.maxPlayers,players:v.players,passwordRequired:v.passwordRequired,access:v.access,addresses:[]};rooms.set(key,row)}
   if(row.addresses.length<16&&!row.addresses.includes(url))row.addresses.push(url);row.players=v.players;row.access=v.access;row.passwordRequired=v.passwordRequired
  });
  const send=()=>{if(done)return;for(let addr of new Set(addresses))socket.send(query,port,addr,e=>{if(e)lastError=e;else successful=true})};
  socket.bind(0,'0.0.0.0',()=>{try{socket.setBroadcast(true);send();repeat=setTimeout(send,Math.max(80,Math.floor(timeout/2)));timer=setTimeout(()=>finish(null),timeout)}catch(e){finish(e)}})
 })
}
module.exports={LanResponder,discover,targets,PORT,validateQuery,validateReply};
