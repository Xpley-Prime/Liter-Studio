'use strict';
const limit=180*1024, forbidden=new Set(['__proto__','constructor','prototype']);
const fail=m=>new Error(m), msg=e=>String(e?.message||e||'Неизвестная ошибка').slice(0,500);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[null,Object.prototype].includes(Object.getPrototypeOf(v));
function safeData(input,dict=false){
 if(dict&&!plain(input))throw fail('Ожидается словарь данных');
 const seen=new Set();let nodes=0;
 function copy(v,depth){
  if(++nodes>20000||depth>24)throw fail('Слишком сложные данные');
  if(v===null||typeof v==='boolean'||typeof v==='string')return v;
  if(typeof v==='number'&&Number.isFinite(v))return v;
  if(!v||typeof v!=='object'||(!Array.isArray(v)&&!plain(v))||seen.has(v))throw fail('Недопустимые или циклические данные');
  seen.add(v);let out=Array.isArray(v)?[]:{};
  if(Array.isArray(v)){if(v.length>20000)throw fail('Слишком большой массив');for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,i);if(!d||!Object.hasOwn(d,'value'))throw fail('Недопустимый элемент массива');out.push(copy(d.value,depth+1))}}
  else for(let k of Object.keys(v)){if(forbidden.has(k)||k.length>200)throw fail('Недопустимый ключ данных');let d=Object.getOwnPropertyDescriptor(v,k);if(!d||!Object.hasOwn(d,'value'))throw fail('Getter запрещён');out[k]=copy(d.value,depth+1)}
  seen.delete(v);return out
 }
 const out=copy(input,0);if(new TextEncoder().encode(JSON.stringify(out)).length>limit)throw fail('Размер данных превышает 180 КиБ');return out
}
function bounded(s,n,label,empty=false){if(typeof s!=='string'||(!empty&&!s.length)||s.length>n||/[\x00-\x1f\x7f]/.test(s))throw fail('Некорректное поле '+label);return s}
function call(obj,name,...args){if(typeof obj?.[name]!=='function')throw fail('SDK: метод '+name+' недоступен');return obj[name](...args)}
function deadline(p,ms,label){let timer;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{timer=setTimeout(()=>reject(fail('SDK: истекло время '+label)),ms)})]).finally(()=>clearTimeout(timer))}
class Bridge{
 constructor({onPause=()=>{},emit=()=>{},initTimeout=15000,adTimeout=120000,operationTimeout=30000,now=Date.now}={}){
  Object.assign(this,{onPause,emit,initTimeout,adTimeout,operationTimeout,now});this.sdk=null;this.initializing=null;this.readied=false;this.playing=false;this.closed=false;this.modal=false;this.platformPaused=false;this.player=null;this.payments=null;this.tokens=new Set();this.saveTimes=[];this.scoreTimes=new Map();
  this.onPlatformPause=()=>this.platform(true);this.onPlatformResume=()=>this.platform(false)
 }
 init(factory){
  if(this.closed)return Promise.reject(fail('SDK закрыт'));
  if(this.initializing)return this.initializing;
  this.initializing=deadline(Promise.resolve().then(factory),this.initTimeout,'инициализации').then(sdk=>{
   if(this.closed)throw fail('SDK закрыт');if(!sdk||typeof sdk.on!=='function'||typeof sdk.off!=='function'||typeof sdk.features?.LoadingAPI?.ready!=='function'||typeof sdk.features?.GameplayAPI?.start!=='function'||typeof sdk.features?.GameplayAPI?.stop!=='function')throw fail('SDK: отсутствуют обязательные возможности');
   sdk.on('game_api_pause',this.onPlatformPause);try{sdk.on('game_api_resume',this.onPlatformResume)}catch(e){sdk.off('game_api_pause',this.onPlatformPause);throw e}this.sdk=sdk;return this
  });return this.initializing
 }
 require(){if(this.closed||!this.sdk)throw fail('Яндекс Игры: SDK недоступен');return this.sdk}
 ready(){let s=this.require();if(!this.readied){call(s.features.LoadingAPI,'ready');this.readied=true}return true}
 setGameplay(active){if(!this.sdk||this.closed||!this.readied)return false;let next=!!active&&!this.modal&&!this.platformPaused;if(next!==this.playing){call(this.sdk.features.GameplayAPI,next?'start':'stop');this.playing=next}return this.playing}
 platform(value){if(this.closed||this.platformPaused===value)return;this.platformPaused=value;this.onPause('platform',value);this.emit(value?'яндекс_пауза':'яндекс_возврат',null)}
 language(){return bounded(this.require().environment?.i18n?.lang,32,'язык')}
 async exclusive(kind,fn){this.require();if(this.modal)throw fail('Другая операция SDK уже открыта');this.modal=true;try{this.onPause('modal',true);return await fn()}finally{this.modal=false;this.onPause('modal',false)}}
 ad(rewarded=false){return this.exclusive('ad',async()=>{
  let shown=false,reward=false,error='',done=false,finish,timer;
  const result=await new Promise(resolve=>{
   finish=()=>{if(done)return;done=true;clearTimeout(timer);resolve({показано:shown,награда:reward,ошибка:error})};
   const callbacks={onOpen:()=>{if(!done)shown=true},onClose:wasShown=>{if(done)return;if(!rewarded&&typeof wasShown==='boolean')shown=wasShown;finish()},onError:e=>{if(!done){error=msg(e);finish()}},onRewarded:()=>{if(!done&&rewarded){reward=true;shown=true}}};
   timer=setTimeout(()=>{error='Истекло время ответа рекламы';finish()},this.adTimeout);
   try{let p=call(this.require().adv,rewarded?'showRewardedVideo':'showFullscreenAdv',{callbacks});if(p&&typeof p.catch==='function')p.catch(callbacks.onError)}catch(e){callbacks.onError(e)}
  });return result
 })}
 async getPlayer(){const s=this.require();if(!this.player){this.player=deadline(Promise.resolve().then(()=>call(s,'getPlayer')),this.operationTimeout,'игрока').catch(e=>{this.player=null;throw e})}return this.player}
 async playerInfo(){let p=await this.getPlayer();return {авторизован:!!call(p,'isAuthorized'),id:bounded(call(p,'getUniqueID'),256,'ID игрока')}}
 auth(){return this.exclusive('auth',async()=>{await deadline(call(this.require().auth,'openAuthDialog'),this.operationTimeout,'авторизации');this.player=null;return this.playerInfo()})}
 async load(keys){if(keys!=null){if(!Array.isArray(keys)||keys.length>200)throw fail('Ключи должны быть массивом (до 200)');keys=keys.map(k=>{bounded(k,200,'ключ');if(forbidden.has(k))throw fail('Недопустимый ключ');return k})}let p=await this.getPlayer();return safeData(await deadline(keys==null?call(p,'getData'):call(p,'getData',keys),this.operationTimeout,'загрузки'),true)}
 async save(data,flush=true){data=safeData(data,true);if(typeof flush!=='boolean')throw fail('Флаг записи должен быть логическим');let t=this.now();this.saveTimes=this.saveTimes.filter(x=>t-x<300000);if(this.saveTimes.length>=100)throw fail('Лимит 100 сохранений за 5 минут');this.saveTimes.push(t);let p=await this.getPlayer();await deadline(call(p,'setData',data,flush),this.operationTimeout,'сохранения');return true}
 rate(method,count,period){let now=this.now(),times=(this.scoreTimes.get(method)||[]).filter(t=>now-t<period);if(times.length>=count)throw fail('Лимит запроса лидерборда');times.push(now);this.scoreTimes.set(method,times)}
 async available(method){let s=this.require();if(typeof s.isAvailableMethod!=='function'||!await deadline(call(s,'isAvailableMethod',method),this.operationTimeout,'доступа к лидерборду'))throw fail('Лидерборд: метод недоступен; проверьте авторизацию')}
 leaderboardRow(r){if(!r||!Number.isSafeInteger(r.rank)||r.rank<1||!Number.isFinite(r.score)||r.score<0)throw fail('Некорректная запись лидерборда');return {место:r.rank,результат:r.score,данные:String(r.extraData||'').slice(0,1024),имя:String(r.player?.publicName||'').slice(0,200),id:String(r.player?.uniqueID||'').slice(0,256)}}
 async score(name,value,extra=''){bounded(name,100,'лидерборд');if(!Number.isSafeInteger(value)||value<0)throw fail('Результат — целое неотрицательное число');bounded(extra,1024,'данные результата',true);await this.available('leaderboards.setScore');this.rate('score',1,1000);await deadline(call(this.require().leaderboards,'setScore',name,value,extra),this.operationTimeout,'результата');return true}
 async rating(name){bounded(name,100,'лидерборд');await this.available('leaderboards.getPlayerEntry');this.rate('rating',60,300000);return this.leaderboardRow(await deadline(call(this.require().leaderboards,'getPlayerEntry',name),this.operationTimeout,'рейтинга'))}
 async leaderboard(name,top=5,include=false,around=5){bounded(name,100,'лидерборд');if(!Number.isInteger(top)||top<1||top>20||typeof include!=='boolean'||!Number.isInteger(around)||around<1||around>10)throw fail('Лидерборд: top 1..20, around 1..10, include да/нет');this.rate('leaderboard',20,300000);let r=await deadline(call(this.require().leaderboards,'getEntries',name,{quantityTop:top,includeUser:include,quantityAround:around}),this.operationTimeout,'лидерборда');if(!Array.isArray(r?.entries)||r.entries.length>100)throw fail('Некорректный лидерборд');return {место:Number.isSafeInteger(r.userRank)&&r.userRank>=0?r.userRank:0,записи:r.entries.map(x=>this.leaderboardRow(x))}}
 async getPayments(){const s=this.require();if(!this.payments)this.payments=deadline(Promise.resolve().then(()=>call(s,'getPayments')),this.operationTimeout,'платежей').catch(e=>{this.payments=null;throw e});return this.payments}
 product(row){return {id:bounded(row?.id,200,'ID товара'),название:String(row.title||'').slice(0,200),описание:String(row.description||'').slice(0,1000),иконка:String(row.imageURI||'').slice(0,2000),цена:String(row.price||'').slice(0,100),значение_цены:String(row.priceValue||'').slice(0,100),валюта:String(row.priceCurrencyCode||'').slice(0,20)}}
 purchaseRow(row){let token=bounded(row?.purchaseToken,4096,'токен');this.tokens.add(token);return {id:bounded(row.productID,200,'ID товара'),токен:token,данные:String(row.developerPayload||'').slice(0,1024)}}
 async catalog(){let p=await this.getPayments(),rows=await deadline(call(p,'getCatalog'),this.operationTimeout,'каталога');if(!Array.isArray(rows)||rows.length>2000)throw fail('Некорректный каталог');return rows.map(r=>this.product(r))}
 async purchases(){let p=await this.getPayments(),rows=await deadline(call(p,'getPurchases'),this.operationTimeout,'покупок');if(!Array.isArray(rows)||rows.length>2000)throw fail('Некорректные покупки');return rows.map(r=>this.purchaseRow(r))}
 purchase(id,payload=''){bounded(id,200,'ID товара');bounded(payload,1024,'данные покупки',true);return this.exclusive('purchase',async()=>{let p=await this.getPayments();return this.purchaseRow(await deadline(call(p,'purchase',{id,developerPayload:payload}),this.adTimeout,'покупки'))})}
 async consume(token){bounded(token,4096,'токен');if(!this.tokens.has(token))throw fail('Токен должен быть получен из покупки или списка покупок');let p=await this.getPayments();await deadline(call(p,'consumePurchase',token),this.operationTimeout,'погашения');this.tokens.delete(token);return true}
 dispose(){if(this.closed)return;try{this.setGameplay(false)}finally{this.closed=true;if(this.sdk){try{this.sdk.off('game_api_pause',this.onPlatformPause)}finally{this.sdk.off('game_api_resume',this.onPlatformResume)}}this.onPause('platform',false);this.sdk=null}}
}
module.exports={Bridge,safeData};

