'use strict';
const crypto=require('node:crypto'),os=require('node:os'),P=require('../engine/net-protocol.cjs'),{createLiterServer}=require('../server/liter-server.cjs');
const {LanResponder}=require('./lan-discovery.cjs');
const leaseOK=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const passwordOK=v=>typeof v==='string'&&v.length<=128&&!/[\x00-\x1f\x7f]/.test(v);
const accessOK=v=>['public','private'].includes(v);
const safeEqual=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;let A=crypto.createHash('sha256').update(a).digest(),B=crypto.createHash('sha256').update(b).digest();return crypto.timingSafeEqual(A,B)};
function randomCode(){let alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',out='';for(let i=0;i<10;i++)out+=alphabet[crypto.randomInt(alphabet.length)];return out}
function validateRequest(raw){
 const v=P.data(raw,{max:65536,nodes:8192,depth:20});P.checkFields(v,['lease','name','player','maxPlayers','password','access','mode','config'],['discover']);
 if(!leaseOK(v.lease)||!P.textOk(v.name,48)||!P.textOk(v.player,48)||!Number.isInteger(v.maxPlayers)||v.maxPlayers<2||v.maxPlayers>32||!passwordOK(v.password)||!accessOK(v.access)||!['lan','loopback'].includes(v.mode)||!P.plain(v.config)||v.discover!==undefined&&typeof v.discover!=='boolean')throw Error('Сеть: неверные параметры комнаты');
 // Ignore no host override: validate closed settings through the dedicated protocol.
 for(let k of ['maxPlayers','maxRooms','roomToken'])if(Object.hasOwn(v.config,k))throw Error('Сеть: параметр '+k+' задаётся комнатой');
 const config=P.config({...v.config,maxPlayers:v.maxPlayers,maxRooms:1,roomToken:''});return {...v,config,discover:v.mode==='lan'&&(v.discover??true)}
}
function lanAddresses(port,mode){let ips=['127.0.0.1'];if(mode==='lan')for(let rows of Object.values(os.networkInterfaces()))for(let r of rows||[])if((r.family==='IPv4'||r.family===4)&&!r.internal&&/^\d+\.\d+\.\d+\.\d+$/.test(r.address)&&!ips.includes(r.address))ips.push(r.address);return ips.map(ip=>'ws://'+ip+':'+port+'/liter')}
class RoomHost{
 constructor({authorize=async()=>true}={}){this.authorize=authorize;this.current=null;this.closing=new Map()}
 async create(raw){
  const v=validateRequest(raw);if(this.current)throw Error('Сеть: комната уже создаётся или открыта');
  const c={lease:v.lease,name:v.name,player:v.player,maxPlayers:v.maxPlayers,access:v.access,password:v.password,mode:v.mode,code:randomCode(),hostToken:crypto.randomBytes(32).toString('base64url'),server:null,addresses:[],port:null,closing:null,beacon:null,discovery:false,discoveryError:null};
  this.current=c;
  try{
   if(!await this.authorize({name:c.name,mode:c.mode,maxPlayers:c.maxPlayers,access:c.access}))throw Error('Сеть: создание комнаты отменено');
   if(this.current!==c)throw Error('Сеть: создание комнаты отменено');
   const policy={id:c.code,authorize:h=>h.room!==c.code?null:h.resume?'resume':safeEqual(h.token,c.hostToken)?'host':safeEqual(h.token??'',c.password)?'guest':null,
    publicInfo:(hostId,players)=>({code:c.code,name:c.name,maxPlayers:c.maxPlayers,access:c.access,passwordRequired:!!c.password,hostId,...(players===undefined?{}:{players})}),
    hostGone:()=>this.close(c.lease).catch(()=>{})};
   c.server=createLiterServer(v.config,{roomPolicy:policy});
   const address=await c.server.start({host:c.mode==='lan'?'0.0.0.0':'127.0.0.1',port:0});
   if(this.current!==c){await c.server.close();throw Error('Сеть: создание комнаты отменено')}
   c.port=address.port;c.addresses=lanAddresses(address.port,c.mode);
   if(v.discover){try{c.beacon=new LanResponder(()=>this.info(c.lease));await c.beacon.start();if(this.current!==c)throw Error('Создание комнаты отменено');c.discovery=true}catch(e){await c.beacon?.close();c.beacon=null;if(this.current!==c)throw e;c.discoveryError=String(e.message||e).slice(0,256)}}
   if(this.current!==c)throw Error('Создание комнаты отменено');
   return {lease:c.lease,connect:{url:c.addresses[0],room:c.code,name:c.player,token:c.hostToken},info:this.info(c.lease)}
  }catch(e){if(this.current===c)this.current=null;await c.beacon?.close();await c.server?.close();throw e}
 }
 require(lease){if(!leaseOK(lease)||this.current?.lease!==lease||!this.current.server||!this.current.port)throw Error('Сеть: комната не принадлежит этому запуску');return this.current}
 info(lease){let c=this.require(lease);return {...c.server.roomInfo(),mode:c.mode,port:c.port,discovery:c.discovery,discoveryError:c.discoveryError,addresses:c.addresses.slice(),invites:c.addresses.map(u=>u+'#'+c.code)}}
 async close(lease=null){let c=this.current;
  if(!c||lease!==null&&c.lease!==lease){if(lease!==null)return this.closing.get(lease)||false;if(!this.closing.size)return false;await Promise.all([...this.closing.values()]);return true}
  this.current=null;let closing=(async()=>{await c.beacon?.close();await c.server?.close();return true})();this.closing.set(c.lease,closing);
  try{await closing;if(lease===null&&this.closing.size>1)await Promise.all([...this.closing].filter(([k])=>k!==c.lease).map(([,v])=>v));return true}finally{this.closing.delete(c.lease)}
 }
 kick(lease,id){const c=this.require(lease);if(!P.idOk(id))throw Error('Сеть: неверный ID игрока');return c.server.kick(id)}
 password(lease,value){const c=this.require(lease);if(!passwordOK(value))throw Error('Сеть: пароль не более 128 символов без управляющих знаков');c.password=value;c.server.updateRoomInfo();return this.info(lease)}
 access(lease,value){const c=this.require(lease);if(!accessOK(value))throw Error('Сеть: доступ public/private');c.access=value;c.server.updateRoomInfo();return this.info(lease)}
}
module.exports={RoomHost,validateRequest,randomCode,lanAddresses};
