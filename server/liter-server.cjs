'use strict';
const http=require('node:http'),crypto=require('node:crypto'),{WebSocketServer,WebSocket}=require('ws'),P=require('../engine/net-protocol.cjs');
const clone=v=>JSON.parse(JSON.stringify(v)),token=()=>crypto.randomBytes(24).toString('base64url');
const playerState=p=>({id:p.id,name:p.name,x:p.x,y:p.y,z:p.z,rotation:p.rotation,animation:p.animation,online:!!p.socket,seq:p.seq});
function createLiterServer(raw={},hooks={}){
 const cfg=P.config(raw),policy=hooks.roomPolicy||null;if(Buffer.byteLength(JSON.stringify(cfg.entities))>36000)throw Error('Сеть: общие объекты превышают бюджет snapshot');
 const rooms=new Map(),clients=new Set(),server=http.createServer((req,res)=>{if(req.url==='/health'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({service:'liter-server',protocol:P.VERSION}))}else{res.writeHead(404);res.end()}});
 const wss=new WebSocketServer({noServer:true,maxPayload:P.MAX_MESSAGE,perMessageDeflate:false,clientTracking:false});
 let tickTimer=null,heartTimer=null,closed=false,started=false,serial=0;
 server.on('upgrade',(req,socket,head)=>{if(closed||req.url!=='/liter'||clients.size>=cfg.maxRooms*cfg.maxPlayers+16){socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');socket.destroy();return}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))});
 function send(c,message){let ws=c?.ws;if(!ws||ws.readyState!==WebSocket.OPEN)return false;const json=JSON.stringify(message);if(Buffer.byteLength(json)>P.MAX_SNAPSHOT){ws.close(1011,'Snapshot overflow');return false}if(ws.bufferedAmount>256*1024){ws.close(1013,'Client too slow');return false}ws.send(json);return true}
 function broadcast(room,message){for(let p of room.players.values())if(p.socket)send(p.socket,message)}
 function error(c,code,message,invalid=false){send(c,{type:'error',code,message:String(message).slice(0,256)});if(invalid&&++c.invalid>=8)c.ws.close(1008,'Invalid messages')}
 function roomFor(id){let room=rooms.get(id);if(!room){if(rooms.size>=cfg.maxRooms)throw Error('Слишком много комнат');room={id,players:new Map(),sessions:new Map(),entities:new Map(cfg.entities.map(e=>[e.id,clone(e)])),tick:0,snapshotAccum:0,hostId:null,revision:0,serial:0,variables:{}};rooms.set(id,room)}return room}
 function snapshot(room,modern=false){
  const entities=[...room.entities.values()].map(e=>{if(modern||!e.pose)return e;let {pose,...legacy}=e;return legacy});
  return {type:'snapshot',tick:room.tick,players:[...room.players.values()].map(playerState),entities,...(modern?{revision:room.revision,variables:room.variables}:{})}
 }
 function publish(room){
  let current,legacy;
  for(const p of room.players.values())if(p.socket)send(p.socket,p.socket.modern?(current??=snapshot(room,true)):(legacy??=snapshot(room)))
 }
 function worldChange(room,p,v){
  if(!policy||p.role!=='host'||p.id!==room.hostId)throw Error('Изменять мир может только хост');
  const next=new Map(room.entities),variables=v.variables??room.variables;
  for(const id of v.remove){
   if(cfg.actions.some(action=>action.target===id))throw Error('Нельзя удалить цель серверного правила');
   next.delete(id)
  }
  for(const e of v.put){
   const {pose,...row}=e;
   const obj=P.config({bounds:cfg.bounds,spawn:cfg.spawn,animations:cfg.animations,entities:[row]}).entities[0];
   if(pose)obj.pose=pose;
   const old=next.get(obj.id);
   if(old&&old.kind!==obj.kind)throw Error('Нельзя сменить тип объекта');
   for(const rule of cfg.actions)if(rule.target===obj.id&&typeof obj.properties[rule.property]!==typeof old.properties[rule.property])throw Error('Свойство действия несовместимо');
   next.set(obj.id,obj)
  }
  if(next.size>32||Buffer.byteLength(JSON.stringify([...next.values()]))>36000||Buffer.byteLength(JSON.stringify(variables))>4096)throw Error('Лимит состояния мира');
  // Commit only after validating the whole transaction, including UTF-8 volume.
  room.entities=next;room.variables=variables;room.revision++;publish(room)
 }
 function removePlayer(room,p){if(policy&&p.id===room.hostId){room.hostId=null;if(!closed)queueMicrotask(()=>policy.hostGone?.())}room.players.delete(p.id);room.sessions.delete(p.token);broadcast(room,{type:'presence',id:p.id,online:false,left:true});if(!room.players.size)rooms.delete(room.id)}
 function disconnect(c,explicit=false){if(c.detached)return;c.detached=true;clients.delete(c);clearTimeout(c.helloTimer);let p=c.player,room=c.room;if(p&&p.socket===c){p.socket=null;p.dx=p.dz=0;p.lastInput=0;p.expires=Date.now()+cfg.resumeMs;if(explicit)removePlayer(room,p);else broadcast(room,{type:'presence',id:p.id,online:false,left:false})}}
 function handshake(c,v){
  let role=policy?policy.authorize(v):'guest';
  if(!role||!policy&&cfg.roomToken&&v.token!==cfg.roomToken){error(c,'unauthorized','Неверная комната или пароль');c.ws.close(1008,'Unauthorized');return}
  let room;try{room=roomFor(v.room)}catch(e){error(c,'room_full',e.message);c.ws.close(1013,'Room limit');return}
  let p=null;if(v.resume!==undefined){p=room.sessions.get(v.resume);if(!p||p.expires<Date.now()||p.socket||policy&&role!=='resume'&&p.role!==role){error(c,'resume_invalid','Сессия недействительна или уже подключена');c.ws.close(1008,'Resume invalid');if(!room.players.size)rooms.delete(room.id);return}}
  else{if(policy&&(role==='guest'&&!room.hostId||role==='host'&&room.hostId)){error(c,'unauthorized','Хост ещё не подключён или уже существует');c.ws.close(1008,'Unauthorized');if(!room.players.size)rooms.delete(room.id);return}if(room.players.size>=cfg.maxPlayers){error(c,'room_full','Комната заполнена');c.ws.close(1013,'Room full');return}let id='p_'+(++serial).toString(36)+'_'+crypto.randomBytes(6).toString('hex');p={id,name:v.name,...cfg.spawn,rotation:0,animation:cfg.animations[0],seq:0,dx:0,dz:0,lastInput:0,lastChat:0,lastAction:0,lastEvent:0,eventCredits:3,expires:Infinity,socket:null,role,lastRequest:0,token:token()};room.players.set(id,p);if(policy&&role==='host')room.hostId=id;room.sessions.set(p.token,p)}
  clearTimeout(c.helloTimer);c.player=p;c.room=room;p.socket=c;p.expires=Infinity;p.dx=p.dz=0;p.lastInput=0;
  send(c,{type:'welcome',version:P.VERSION,worldSync:1,lastRequest:p.lastRequest,id:p.id,resume:p.token,room:room.id,tickHz:cfg.tickHz,snapshotHz:cfg.snapshotHz,tick:room.tick,resumeMs:cfg.resumeMs,seq:p.seq,...(policy?{roomInfo:policy.publicInfo(room.hostId)}:{})});
  send(c,snapshot(room));broadcast(room,{type:'presence',id:p.id,online:true,left:false})
 }
 function context(room,p){
  const entity=id=>room.entities.get(id),requireEntity=id=>{let e=entity(id);if(!e)throw Error('Нет общего объекта');return e};
  return Object.freeze({room:room.id,tick:room.tick,player:p?playerState(p):null,players:()=>[...room.players.values()].map(playerState),entity:id=>{let e=entity(id);return e?clone(e):null},
   setProperty(id,key,value){let e=requireEntity(id);if(!Object.hasOwn(e.properties,key)||typeof e.properties[key]!==typeof value)throw Error('Нет свойства или неверный тип');let next=P.data({...e.properties,[key]:value},{max:1024,nodes:128});if(Buffer.byteLength(JSON.stringify(next))>1024)throw Error('Бюджет свойств объекта');e.properties=next;return true},
   moveEntity(id,pos,rotation=null){let e=requireEntity(id);P.checkFields(pos,['x','y','z']);if(!P.inside(pos,cfg.bounds)||rotation!==null&&!P.bounded(rotation,-360,360))throw Error('Позиция вне границ');Object.assign(e,pos);if(rotation!==null)e.rotation=rotation;return true},
   animateEntity(id,name){let e=requireEntity(id);if(!cfg.animations.includes(name))throw Error('Неизвестная анимация');e.animation=name;return true}
  })
 }
 function process(c,v){
  if(!c.player){if(v.type!=='hello')throw Error('Сначала hello');return handshake(c,v)}
  let p=c.player,room=c.room,now=Date.now();
  if(v.request!==undefined){if(v.request<=p.lastRequest)return;p.lastRequest=v.request}
  switch(v.type){
   case 'subscribe':if(!c.modern){c.modern=true;send(c,snapshot(room,true))}break;
   case 'world':worldChange(room,p,v);break;
   case 'hello':throw Error('Уже подключён');
   case 'input':if(v.seq<=p.seq)throw Error('Устаревший ввод');p.seq=v.seq;let len=Math.hypot(v.dx,v.dz)||1;p.dx=v.dx/Math.max(1,len);p.dz=v.dz/Math.max(1,len);p.rotation=v.rotation;p.lastInput=now;break;
   case 'animation':if(!cfg.animations.includes(v.name))throw Error('Анимация не разрешена сервером');p.animation=v.name;break;
   case 'chat':if(now-p.lastChat<350)throw Error('Слишком частый чат');p.lastChat=now;broadcast(room,{type:'chat',id:p.id,name:p.name,text:v.text,tick:room.tick});break;
   case 'action':{
    if(now-p.lastAction<200)throw Error('Слишком частое действие');p.lastAction=now;let rule=cfg.actions.find(a=>a.name===v.name&&a.target===v.target),e=room.entities.get(v.target);
    if(!rule||!e)throw Error('Действие не разрешено сервером');if(Math.hypot(p.x-e.x,p.y-e.y,p.z-e.z)>rule.range)throw Error('Объект вне дистанции');
    const ctx=context(room,p),request=Object.freeze({name:v.name,target:v.target,data:v.data});if(hooks.validateAction&&hooks.validateAction(ctx,request)!==true)throw Error('Действие отклонено сервером');
    let old=e.properties[rule.property],next=rule.op==='toggle'?!old:rule.op==='increment'?Math.max(-1000000,Math.min(1000000,old+rule.value)):rule.value;ctx.setProperty(e.id,rule.property,next);hooks.onAction?.(ctx,request);room.revision++;publish(room);broadcast(room,{type:'action',serial:++room.serial,id:p.id,name:v.name,target:e.id,tick:room.tick});break
   }
   case 'event':{
    // Network jitter may deliver several legitimate channels together.
    // Allow a short burst, retaining one credit per 80 ms in steady state.
    p.eventCredits=Math.min(3,p.eventCredits+Math.max(0,now-p.lastEvent)/80);p.lastEvent=now;
    if(p.eventCredits<1)throw Error('Слишком частое событие');p.eventCredits--;
    let schema=cfg.events.find(e=>e.name===v.name);if(!schema)throw Error('Событие не разрешено сервером');let data=P.eventData(schema,v.data),ctx=context(room,p),request={name:v.name,data};if(hooks.validateEvent&&hooks.validateEvent(ctx,request)!==true)throw Error('Событие отклонено сервером');hooks.onEvent?.(ctx,request);room.revision++;publish(room);broadcast(room,{type:'event',serial:++room.serial,id:p.id,name:v.name,data,tick:room.tick});break
   }
   case 'ping':send(c,{type:'pong',nonce:v.nonce,tick:room.tick});break;
   case 'leave':send(c,{type:'left'});disconnect(c,true);c.ws.close(1000,'Left');break;
  }
 }
 wss.on('connection',ws=>{
  const c={ws,room:null,player:null,detached:false,invalid:0,rateAt:Date.now(),rate:0,alive:true,helloTimer:null};clients.add(c);
  c.helloTimer=setTimeout(()=>{error(c,'hello_timeout','Не получен hello');ws.close(1008,'Hello timeout')},5000);
  ws.on('pong',()=>c.alive=true);ws.on('error',()=>{});ws.on('close',()=>disconnect(c));
  ws.on('message',(raw,binary)=>{if(c.detached)return;let now=Date.now();if(now-c.rateAt>=1000){c.rateAt=now;c.rate=0}if(++c.rate>80){error(c,'rate_limit','Слишком много сообщений',true);return}let v;try{if(binary)throw Error('Требуется JSON текст');v=P.clientMessage(JSON.parse(raw.toString('utf8')))}catch(e){error(c,'rejected',e.message,true);return}try{process(c,v)}catch(e){error(c,'rejected',e.message)}})
 });
 function tick(){
  let now=Date.now(),dt=1/cfg.tickHz;for(let room of [...rooms.values()]){
   room.tick++;
   for(let p of [...room.players.values()]){
    if(!p.socket){if(p.expires<=now)removePlayer(room,p);continue}
    if(now-p.lastInput>500)p.dx=p.dz=0;p.x+=p.dx*cfg.speed*dt;p.z+=p.dz*cfg.speed*dt;P.clampPoint(p,cfg.bounds);
    if(cfg.animations.includes('walk')&&cfg.animations.includes('idle')&&['walk','idle'].includes(p.animation))p.animation=Math.hypot(p.dx,p.dz)>.01?'walk':'idle';
   }
   if(!rooms.has(room.id))continue;try{hooks.onTick?.(context(room,null),dt)}catch(e){hooks.onError?.(e)}
   room.snapshotAccum+=cfg.snapshotHz;if(room.snapshotAccum>=cfg.tickHz){room.snapshotAccum-=cfg.tickHz;publish(room)}
  }
 }
 async function start({host='127.0.0.1',port=0}={}){
  if(started||closed)throw Error('Сервер уже запущен или закрыт');if(typeof host!=='string'||!Number.isInteger(port)||port<0||port>65535)throw Error('Неверный адрес сервера');
  await new Promise((resolve,reject)=>{const fail=e=>{server.off('listening',ok);reject(e)},ok=()=>{server.off('error',fail);resolve()};server.once('error',fail);server.once('listening',ok);server.listen(port,host)});
  started=true;if(closed){await new Promise(resolve=>server.close(()=>resolve()));throw Error('Запуск сервера отменён')}tickTimer=setInterval(tick,1000/cfg.tickHz);heartTimer=setInterval(()=>{for(let c of clients){if(!c.alive)c.ws.terminate();else{c.alive=false;c.ws.ping()}}},10000);
  const addr=server.address();return {host:addr.address,port:addr.port,url:'ws://'+(addr.address.includes(':')?'['+addr.address+']':addr.address)+':'+addr.port+'/liter'}
 }
 async function close(){if(closed)return;closed=true;clearInterval(tickTimer);clearInterval(heartTimer);
  if(policy&&clients.size){for(let room of rooms.values())broadcast(room,{type:'room_closed',reason:'host_closed'});for(let c of [...clients])try{c.ws.close(4100,'Host closed room')}catch{};await new Promise(resolve=>setTimeout(resolve,150))}
  for(let c of [...clients]){disconnect(c,true);c.ws.terminate()}rooms.clear();wss.close();if(started)await new Promise(resolve=>server.close(()=>resolve()))}
 function roomInfo(){if(!policy)return null;let r=rooms.get(policy.id);return policy.publicInfo(r?.hostId||null,r?.players.size||0)}
 function updateRoomInfo(){if(!policy)return null;let r=rooms.get(policy.id);if(r)broadcast(r,{type:'room_info',info:policy.publicInfo(r.hostId)});return roomInfo()}
 function kick(id){if(!policy||!P.idOk(id))return false;let r=rooms.get(policy.id),p=r?.players.get(id);if(!p||p.id===r.hostId)return false;if(p.socket){let c=p.socket;send(c,{type:'error',code:'kicked',message:'Хост исключил вас из комнаты'});disconnect(c,true);c.ws.close(4101,'Kicked')}else removePlayer(r,p);return true}
 return Object.freeze({start,close,roomInfo,updateRoomInfo,kick,inspect:()=>({rooms:[...rooms.values()].map(r=>({id:r.id,tick:r.tick,players:r.players.size,online:[...r.players.values()].filter(p=>p.socket).length})),clients:clients.size})})
}
module.exports={createLiterServer};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),args=process.argv.slice(2),get=(key,def)=>{let i=args.indexOf(key);return i<0?def:args[i+1]};
 const configFile=get('--config',null),handlerFile=get('--handler',null),config=configFile?JSON.parse(fs.readFileSync(configFile,'utf8')):{},hooks=handlerFile?require(path.resolve(handlerFile)):{},server=createLiterServer(config,hooks);
 server.start({host:get('--host','127.0.0.1'),port:Number(get('--port','8765'))}).then(address=>console.log(JSON.stringify({service:'liter-server',protocol:P.VERSION,...address}))).catch(e=>{console.error(e.message);process.exitCode=1});
 for(let event of ['SIGINT','SIGTERM'])process.on(event,()=>server.close().then(()=>process.exit(0)))
}
