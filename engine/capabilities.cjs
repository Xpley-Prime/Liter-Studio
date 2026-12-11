'use strict';
const {toBase64,fromBase64,utf8,MAX_FILE}=require('./capability-archive.cjs');
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const fail=m=>{throw Error(m)},enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const HTTP_MAX=1024*1024,REQUEST_MAX=256*1024,WS_MAX=64*1024,WS_QUEUE=2*1024*1024;
const defaults=Object.freeze({fileRead:false,fileWrite:false,http:[],websocket:[],loopback:false});
function ownValue(o,k){const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!Object.hasOwn(d,'value'))fail('Getter запрещён');return d.value}
function loopHost(host){return ['localhost','127.0.0.1','[::1]'].includes(host)}
function urlFor(raw,kind,loopback){
 if(typeof raw!=='string'||raw.length>2048||/[\x00-\x20\x7f]/.test(raw))fail('Некорректный URL');
 let u;try{u=new URL(raw)}catch{fail('Некорректный URL')}
 if(u.username||u.password||u.hash)fail('URL не должен содержать логин, пароль или фрагмент');
 const loop=loopHost(u.hostname),secure=kind==='http'?'https:':'wss:',insecure=kind==='http'?'http:':'ws:';
 if(loop&&!loopback)fail('Доступ к loopback не объявлен');
 if(u.protocol!==secure&&!(loop&&loopback&&u.protocol===insecure))fail('Требуется '+secure+' (HTTP/WS разрешены только для явно включённого loopback)');
 if(!loop&&(!u.hostname.includes('.')||u.hostname.startsWith('[')||/^\d+(?:\.\d+){0,3}$/.test(u.hostname)||/\.(local|localhost|lan|internal)$/i.test(u.hostname)))fail('Требуется публичное DNS-имя; внутренние адреса не разрешены');
 return u
}
function normalizePolicy(raw={}){
 if(!plain(raw))fail('Возможности проекта: ожидается словарь');let out={...defaults};
 for(const k of Object.keys(raw)){if(!Object.hasOwn(defaults,k))fail('Неизвестная возможность '+k);out[k]=ownValue(raw,k)}
 for(const k of ['fileRead','fileWrite','loopback'])if(typeof out[k]!=='boolean')fail('Флаг возможности должен быть логическим');
 for(const k of ['http','websocket']){
  if(!Array.isArray(out[k])||out[k].length>16)fail('До 16 разрешённых origin для '+k);
  let list=[];for(const v of out[k]){let u=urlFor(v,k,out.loopback);if(u.pathname!=='/'||u.search)fail('В разрешениях укажите только origin без пути/запроса');if(!list.includes(u.origin))list.push(u.origin)}out[k]=list
 }
 return out
}
function filename(value){
 if(typeof value!=='string'||value!==value.normalize('NFC')||!value.trim()||value.length>120||/[<>:"/\\|?*\x00-\x1f\x7f]/.test(value)||/[. ]$/.test(value)||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(value)||value==='.'||value==='..')fail('Неверное имя файла');return value
}
function extensions(value=[]){if(!Array.isArray(value)||value.length>12)fail('До 12 расширений');return [...new Set(value.map(x=>{if(typeof x!=='string'||!/^[a-zA-Z0-9]{1,12}$/.test(x))fail('Расширение без точки, латиница/цифры');return x.toLowerCase()}))]}
function format(value='text'){if(!['text','base64'].includes(value))fail('Формат: "text" или "base64"');return value}
function dataBytes(value,fmt,limit=MAX_FILE){return fmt==='base64'?fromBase64(value,limit):utf8(value,limit)}
function bodyResult(raw,fmt){return fmt==='base64'?toBase64(raw):dec.decode(raw)}
function httpOptions(raw={}){
 if(!plain(raw))fail('HTTP: параметры должны быть словарём');const allowed=new Set(['метод','заголовки','тело','формат','таймаут']);for(const k of Object.keys(raw))if(!allowed.has(k))fail('Неизвестный HTTP параметр '+k);
 const get=(k,d)=>Object.hasOwn(raw,k)?ownValue(raw,k):d,method=get('метод','GET'),headersRaw=get('заголовки',{}),body=get('тело',null),fmt=format(get('формат','text')),timeout=get('таймаут',10000);
 if(typeof method!=='string'||!['GET','HEAD','POST','PUT','PATCH','DELETE'].includes(method))fail('HTTP: метод GET/HEAD/POST/PUT/PATCH/DELETE');
 if(!Number.isInteger(timeout)||timeout<100||timeout>30000)fail('HTTP: таймаут 100..30000 мс');
 if(!plain(headersRaw)||Object.keys(headersRaw).length>16)fail('HTTP: до 16 заголовков');let headers={};
 for(const key of Object.keys(headersRaw)){
  let v=ownValue(headersRaw,key);if(!/^(accept|content-type|authorization|x-[a-z0-9-]{1,60})$/i.test(key)||typeof v!=='string'||v.length>2048||/[\x00-\x1f\x7f]/.test(v))fail('HTTP: недопустимый заголовок '+key);headers[key]=v
 }
 if(body!==null){if(['GET','HEAD'].includes(method))fail('GET/HEAD без тела');utf8(body,REQUEST_MAX)}
 return {method,headers,body,fmt,timeout}
}
async function readStream(response,limit,signal){
 const expected=response.headers?.get?.('content-length');if(expected!==null&&expected!==undefined&&Number(expected)>limit)fail('Ответ превышает 1 МиБ');
 if(!response.body)return new Uint8Array();
 let reader=response.body.getReader(),chunks=[],size=0;const abort=()=>reader.cancel(signal.reason).catch(()=>{});signal.addEventListener('abort',abort,{once:true});
 try{while(true){signal.throwIfAborted();let x=await reader.read();if(x.done)break;if(!(x.value instanceof Uint8Array)||(size+=x.value.length)>limit){await reader.cancel('limit');fail('Ответ превышает 1 МиБ')}chunks.push(x.value)}signal.throwIfAborted();let out=new Uint8Array(size),off=0;for(let c of chunks){out.set(c,off);off+=c.length}return out}
 finally{signal.removeEventListener('abort',abort);reader.releaseLock()}
}
let nextSession=0;
class Session{
 constructor({policy={},authorize=()=>false,fetchImpl=globalThis.fetch?.bind(globalThis),WebSocketImpl=globalThis.WebSocket,emit=()=>{},now=Date.now}={}){
  Object.assign(this,{policy:normalizePolicy(policy),authorize,fetchImpl,WebSocketImpl,emit,now});this.granted=new Set();this.denied=new Set();this.pending=new Set();this.sockets=new Map();this.serial=0;this.sessionId=Date.now().toString(36)+'-'+(++nextSession);this.httpTimes=[];this.connectTimes=[];this.fileAttempts=0;this.closed=false;this.fileBusy=false
 }
 require(kind,origin=''){
  if(this.closed)fail('Сеанс возможностей закрыт');let declared=kind==='fileRead'||kind==='fileWrite'?this.policy[kind]:this.policy[kind]?.includes(origin);
  if(!declared)fail('Проект не объявил возможность '+kind+(origin?' '+origin:''));
  const token=kind+':'+origin;if(this.denied.has(token))fail('Пользователь отказал в возможности');if(!this.granted.has(token)){if(this.authorize(kind,origin)!==true){this.denied.add(token);fail('Пользователь отказал в возможности')}this.granted.add(token)}
 }
 declared(){return normalizePolicy(this.policy)}
 async http(raw,options={},external){
  const u=urlFor(raw,'http',this.policy.loopback),opt=httpOptions(options);this.require('http',u.origin);
  if(typeof this.fetchImpl!=='function')fail('HTTP на этой платформе недоступен');if(this.pending.size>=8)fail('До восьми активных HTTP запросов');let now=this.now();this.httpTimes=this.httpTimes.filter(t=>now-t<60000);if(this.httpTimes.length>=120)fail('Лимит HTTP 120 запросов/мин');this.httpTimes.push(now);
  const ctrl=new AbortController(),abort=()=>ctrl.abort(external?.reason);if(external){external.throwIfAborted();external.addEventListener('abort',abort,{once:true})}
  this.pending.add(ctrl);const timer=setTimeout(()=>ctrl.abort(Error('HTTP: истёк таймаут')),opt.timeout);
  try{
   ctrl.signal.throwIfAborted();const response=await this.fetchImpl(u.href,{method:opt.method,headers:opt.headers,body:opt.body,signal:ctrl.signal,mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});
   const bytes=await readStream(response,HTTP_MAX,ctrl.signal);return {статус:response.status,успех:response.ok,тип:(response.headers.get('content-type')||'').slice(0,256),формат:opt.fmt,тело:bodyResult(bytes,opt.fmt),байты:bytes.length}
  }catch(e){if(ctrl.signal.aborted)throw ctrl.signal.reason||e;throw Error('HTTP: '+String(e?.message||e).slice(0,300))}
  finally{clearTimeout(timer);external?.removeEventListener('abort',abort);this.pending.delete(ctrl)}
 }
 socketRecord(id){if(typeof id!=='string'||!this.sockets.has(id))fail('Неизвестное WebSocket соединение');return this.sockets.get(id)}
 async connect(raw,external){
  const u=urlFor(raw,'websocket',this.policy.loopback);this.require('websocket',u.origin);if(typeof this.WebSocketImpl!=='function')fail('WebSocket недоступен');
  if([...this.sockets.values()].filter(r=>['подключение','подключено','закрывается'].includes(r.state)).length>=4)fail('До четырёх WebSocket соединений');
  while(this.sockets.size>=16){let old=[...this.sockets].find(([,r])=>['закрыто','ошибка'].includes(r.state));if(!old)fail('Лимит соединений');this.sockets.delete(old[0])}
  external?.throwIfAborted();let now=this.now();this.connectTimes=this.connectTimes.filter(t=>now-t<60000);if(this.connectTimes.length>=20)fail('Лимит WebSocket 20 подключений/мин');this.connectTimes.push(now);let id='ws-'+this.sessionId+'-'+(++this.serial),socket=new this.WebSocketImpl(u.href),r={id,socket,state:'подключение',queue:[],queueBytes:0,error:'',code:null,sent:[],received:[]};this.sockets.set(id,r);socket.binaryType='arraybuffer';
  const emit=(event,value)=>{if(!this.closed)this.emit(event,value)};
  const disconnect=(message)=>{r.error=message;r.state='ошибка';try{socket.close(1000,'limit')}catch{}emit('ws_ошибка',{id,ошибка:message})};
  socket.addEventListener('message',event=>{
   if(this.closed||r.state!=='подключено')return;let value,fmt,raw;
   try{const now=this.now();r.received=r.received.filter(t=>now-t<1000);if(r.received.length>=120)throw Error('Входной лимит 120/сек');r.received.push(now);
    if(typeof event.data==='string'){raw=utf8(event.data,WS_MAX);value=event.data;fmt='text'}else if(event.data instanceof ArrayBuffer){raw=new Uint8Array(event.data);if(raw.length>WS_MAX)throw Error('Сообщение >64 КиБ');value=toBase64(raw);fmt='base64'}else throw Error('Неподдерживаемое сообщение');
    if(r.queue.length>=128||r.queueBytes+raw.length>WS_QUEUE)throw Error('Переполнена очередь WebSocket');r.queue.push({формат:fmt,данные:value,байты:raw.length});r.queueBytes+=raw.length;emit('ws_сообщение',{id})
   }catch(e){disconnect(e.message)}
  });
  socket.addEventListener('close',e=>{r.code=e.code??null;if(r.state!=='ошибка')r.state='закрыто';emit('ws_закрыто',{id,код:r.code})});
  socket.addEventListener('error',()=>{if(r.state==='подключено'){r.error='Ошибка WebSocket';r.state='ошибка';try{socket.close()}catch{}emit('ws_ошибка',{id,ошибка:r.error})}});
  return new Promise((resolve,reject)=>{
   let done=false,timer;const finish=(ok,error)=>{if(done)return;done=true;r.cancelConnect=null;clearTimeout(timer);external?.removeEventListener('abort',abort);socket.removeEventListener('open',open);socket.removeEventListener('error',errorEvent);socket.removeEventListener('close',beforeClose);if(ok){r.state='подключено';emit('ws_подключено',{id});resolve(id)}else{r.state='ошибка';r.error=String(error?.message||error).slice(0,300);try{socket.close()}catch{}reject(Error(r.error))}};
   const open=()=>finish(true),errorEvent=()=>finish(false,Error('WebSocket: подключение не удалось')),beforeClose=()=>finish(false,Error('WebSocket закрыт до подключения')),abort=()=>finish(false,external.reason||Error('Подключение отменено'));
   socket.addEventListener('open',open);socket.addEventListener('error',errorEvent);socket.addEventListener('close',beforeClose);external?.addEventListener('abort',abort,{once:true});r.cancelConnect=()=>finish(false,Error('Runtime остановлен'));timer=setTimeout(()=>finish(false,Error('WebSocket: истёк таймаут')),10000);if(external?.aborted)abort()
  })
 }
 send(id,value,fmt='text'){if(this.closed)fail('Сеанс закрыт');let r=this.socketRecord(id);if(r.state!=='подключено'||r.socket.readyState!==1)fail('WebSocket не подключён');fmt=format(fmt);let raw=dataBytes(value,fmt,WS_MAX),now=this.now();r.sent=r.sent.filter(t=>now-t<1000);if(r.sent.length>=60||r.socket.bufferedAmount>WS_MAX*16)fail('Лимит исходящих сообщений');r.sent.push(now);r.socket.send(fmt==='text'?value:raw);return true}
 receive(id){let r=this.socketRecord(id),x=r.queue.shift();if(!x)return null;r.queueBytes-=x.байты;return x}
 status(id){let r=this.socketRecord(id);return {id,состояние:r.state,очередь:r.queue.length,ошибка:r.error,код:r.code}}
 closeSocket(id){let r=this.socketRecord(id);if(['закрыто','ошибка','закрывается'].includes(r.state))return false;r.state='закрывается';try{r.socket.close(1000,'closed by game')}catch(e){r.state='ошибка';r.error=String(e.message);throw e}return true}
 async file(kind,work,signal){if(this.fileBusy)fail('Уже открыто файловое окно');this.require(kind);if(this.fileAttempts>=32)fail('До 32 файловых окон за запуск');this.fileAttempts++;this.fileBusy=true;try{signal?.throwIfAborted();let result=await work();signal?.throwIfAborted();if(this.closed)fail('Сеанс закрыт');return result}finally{this.fileBusy=false}}
 dispose(){if(this.closed)return;this.closed=true;for(let c of this.pending)c.abort(Error('Runtime остановлен'));this.pending.clear();for(let r of this.sockets.values()){r.cancelConnect?.();try{r.socket.close(1000,'runtime stopped')}catch{}r.queue.length=0;r.queueBytes=0}this.sockets.clear();this.granted.clear();this.denied.clear()}
}
module.exports={Session,normalizePolicy,urlFor,httpOptions,filename,extensions,format,dataBytes,bodyResult,defaults,HTTP_MAX,WS_MAX};
