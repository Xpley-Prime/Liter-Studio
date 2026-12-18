const $=id=>document.getElementById(id),code=$('code'),logbox=$('log');let scene=$('scene'),engine,engineInitError='',rt=null,running=false,raf=0,last=0,fps=0,lastStats=0,filename='main.ter',saveTimer;function log(s,error=false){if(logbox.textContent.length>50000)logbox.textContent=logbox.textContent.slice(-25000);let e=document.createElement('span');e.textContent=String(s)+'\n';if(error)e.className='error';logbox.append(e);logbox.scrollTop=logbox.scrollHeight}function status(s){$('state').textContent=s}try{engine=makeEngine(scene,$('hud'),log);engine.render()}catch(e){
 const first=String(e.message||e);console.error('Liter engine init WebGL: '+first);log('WebGL недоступен: '+first,true);
 try{try{engine?.dispose()}catch{}const original=scene,replacement=original.cloneNode(false);original.replaceWith(replacement);scene=replacement;engine=makeEngine(scene,$('hud'),log,{forceCPU:true});engine.render();log('Включён программный CPU 3D');status('CPU 3D')}
 catch(fallback){engine=null;engineInitError=String(fallback.message||fallback);console.error('Liter engine init CPU: '+engineInitError);log(engineInitError,true);status('Ошибка 3D')}
}
const ENGINE_VERSION53='__LITER_BUILD__';
/* LITER_REGISTRY_BEGIN */
/* LITER_REGISTRY_END */
let docCache88=null;
function allDocs17(){
 const addons=addonDocs53(),key=JSON.stringify(addons);
 if(docCache88?.engine===engine&&docCache88?.key===key)return docCache88.rows;
 const rows=registry88(rawDocs88(addons),contracts88,ENGINE_VERSION53);
 docCache88={engine,key,rows};return rows;
}
function rawDocs88(addons=addonDocs53()){return [...(engine?.docs||[]),...(Liter.languageDocs||[]),...addons,...networkDocs57(),...gameClockDocs63(),...yandexDocs63(),...archiveDocs67(),...capabilitiesDocs67()]}
const keywords=new Set('если иначе конец пока повтори для в локально глобально попробуй поймай подробно наконец класс наследует база статический константа асинхронная ожидай импорт из как экспорт пространство перегрузка перечисление функция верни прерви продолжи кадр при начало и или не да нет пусто дельта'.split(' '));const functions=new Set(allDocs17().map(x=>x.n)||[]);function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}function highlightText77(s){let html='',prev=0;const re=/#.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[\p{L}_][\p{L}\p{N}_]*|\d+(?:\.\d+)?/gu;for(let m of s.matchAll(re)){html+=esc(s.slice(prev,m.index));let v=m[0],cls=v[0]==='#'?'comment':v[0]==='"'||v[0]==="'"?'str':/^\d/.test(v)?'num':keywords.has(v)?'kw':functions.has(v)?'fn':'';html+=cls?`<span class="${cls}">${esc(v)}</span>`:esc(v);prev=m.index+v.length}html+=esc(s.slice(prev));return html}function highlight(){const s=code.value;if(typeof folded77!=='undefined'&&folded77&&folded77.source!==s)unfold77(false);$('highlight').innerHTML=highlightText77(s)+'\n';let n=s.split('\n').length;$('nums').textContent=Array.from({length:n},(_,i)=>i+1).join('\n');$('lines').textContent='Строк: '+n;sync()}
function sync(){$('highlight').scrollTop=code.scrollTop;$('highlight').scrollLeft=code.scrollLeft;$('nums').scrollTop=code.scrollTop}function saveLocal(){try{localStorage.setItem('liter.code',code.value);localStorage.setItem('liter.name',filename);$('saved').textContent='Сохранено локально'}catch(e){$('saved').textContent='Автосохранение недоступно'}}function changed(){highlight();$('saved').textContent='Изменено';clearTimeout(saveTimer);saveTimer=setTimeout(saveLocal,300)}function load(s,n){stop();code.value=s;filename=n;$('filename').textContent=n;code.scrollTop=code.scrollLeft=0;changed()}
let gameDataEvents66=[];
function queueGameDataEvent66(event,data){if(!rt)return;if(gameDataEvents66.length>=512){log('Переполнена очередь игровых данных',true);return}gameDataEvents66.push([event,data])}
function dispatchGameData66(){const batch=gameDataEvents66.splice(0);for(const [event,data] of batch){if(!rt)break;rt.event(event,data)}}
const gameClock63={start:0,elapsed:0,scale:1,reasons:new Set()};let yandexGameplayIntent63=true;
function gamePaused63(){return gameClock63.reasons.size>0}
function gamePauseReason63(reason,value){
 const old=gamePaused63();if(value)gameClock63.reasons.add(reason);else gameClock63.reasons.delete(reason);const paused=gamePaused63();
 if(paused!==old){clearLook74();engine?.setSimulationPaused?.(paused);engine?.resetInput();}
 if(value&&(reason.startsWith('yandex:')||reason.startsWith('native:')||reason.startsWith('capability:'))&&document.pointerLockElement===scene)try{document.exitPointerLock()}catch{}
 if(typeof syncYandexGameplay63==='function')syncYandexGameplay63();return paused
}
function resetGameClock63(){gameClock63.reasons.delete('script');gameClock63.reasons.delete('scale');gameClock63.start=performance.now();gameClock63.elapsed=0;gameClock63.scale=1;yandexGameplayIntent63=true;engine?.setSimulationPaused?.(gamePaused63())}
function stopGameClock63(){yandexEvents63=[];gameDataEvents66=[];gameClock63.reasons.delete('script');gameClock63.reasons.delete('scale');gameClock63.start=0;gameClock63.elapsed=0;gameClock63.scale=1;yandexGameplayIntent63=true;engine?.setSimulationPaused?.(gamePaused63());if(typeof syncYandexGameplay63==='function')syncYandexGameplay63()}
function pausedFrame63(){
 if(network57?.status==='connected'){network57.input(0,0,network57.inputState.rotation);network57._frame()}
 if([...gameClock63.reasons].every(r=>r==='script'||r==='scale')){dispatchGameData66();for(let key of [...engine.pressed])if(String(key).startsWith('гуи:'))rt.event(key)}
 engine.endInputFrame();engine.render();raf=requestAnimationFrame(loop)
}
let yandexBridge63=null,yandexEvents63=[];
function isYandexExport63(){return !!document.querySelector('meta[name="liter-yandex-export"][content="1"]')}
function syncYandexGameplay63(){
 if(!yandexBridge63?.sdk)return;try{yandexBridge63.setGameplay(!!running&&yandexGameplayIntent63&&!gamePaused63())}catch(e){log('Яндекс Игры: '+e.message,true)}
}
async function initYandex63(){
 if(!isYandexExport63())return false;
 if(!yandexBridge63)yandexBridge63=new LiterYandex.Bridge({onPause:(reason,value)=>gamePauseReason63('yandex:'+reason,value),emit:(event,value)=>{if(running&&yandexEvents63.length<64)yandexEvents63.push([event,value])}});
 await yandexBridge63.init(()=>{if(typeof window.YaGames?.init!=='function')throw Error('Яндекс Игры: /sdk.js не загружен');return window.YaGames.init()});
 gamePauseReason63('yandex:visibility',document.hidden);return true
}
function yandexReady63(){if(isYandexExport63()){yandexBridge63.ready();syncYandexGameplay63()}}
document.addEventListener('visibilitychange',()=>{if(isYandexExport63()&&yandexBridge63?.sdk)gamePauseReason63('yandex:visibility',document.hidden)});
window.addEventListener('pagehide',e=>{if(isYandexExport63()&&yandexBridge63?.sdk){gamePauseReason63('yandex:visibility',true);if(!e.persisted)yandexBridge63.dispose()}});
window.addEventListener('pageshow',e=>{if(e.persisted&&isYandexExport63()&&yandexBridge63?.sdk)gamePauseReason63('yandex:visibility',document.hidden)});
function dispatchYandex63(){if(yandexEvents63.length){const list=yandexEvents63.splice(0);for(let [event,value] of list){if(!running||!rt)break;rt.event(event,value)}}}
function yandexApi63(){
 const bridge=()=>{if(!isYandexExport63()||!yandexBridge63?.sdk)throw Error('Яндекс Игры: доступно только внутри экспорта Яндекс Игры с SDK');return yandexBridge63};
 const task=(label,fn)=>rt.nativeTask(Promise.resolve().then(()=>fn(bridge())),null,'Яндекс Игры: '+label);
 return {
  яндекс_доступен:()=>!!(isYandexExport63()&&yandexBridge63?.sdk),
  яндекс_язык:()=>bridge().language(),
  яндекс_игрок:()=>task('игрок',b=>b.playerInfo()),
  яндекс_авторизация:()=>task('авторизация',b=>b.auth()),
  яндекс_сохранить:(data,flush=true)=>task('сохранение',b=>b.save(data,flush)),
  яндекс_загрузить:(keys=null)=>task('загрузка',b=>b.load(keys)),
  яндекс_реклама:()=>task('реклама',b=>b.ad(false)),
  яндекс_реклама_награда:()=>task('реклама за награду',b=>b.ad(true)),
  яндекс_рекорд:(name,value,extra='')=>task('рекорд',b=>b.score(name,value,extra)),
  яндекс_место:name=>task('место',b=>b.rating(name)),
  яндекс_лидеры:(name,top=5,include=false,around=5)=>task('лидеры',b=>b.leaderboard(name,top,include,around)),
  яндекс_каталог:()=>task('каталог',b=>b.catalog()),
  яндекс_покупки:()=>task('покупки',b=>b.purchases()),
  яндекс_купи:(id,payload='')=>task('покупка',b=>b.purchase(id,payload)),
  яндекс_погаси:token=>task('погашение',b=>b.consume(token)),
  яндекс_геймплей:value=>{bridge();if(value===undefined)return yandexGameplayIntent63;if(typeof value!=='boolean')throw Error('Ожидается да/нет');yandexGameplayIntent63=value;syncYandexGameplay63();return value}
 }
}
function yandexDocs63(){return [
 ['яндекс_доступен','яндекс_доступен()','Истина только в экспорте Яндекс Игры с успешно инициализированным SDK.'],
 ['яндекс_язык','яндекс_язык()','Язык платформы, например ru или en.'],
 ['яндекс_игрок','ожидай(яндекс_игрок())','Задача: словарь {авторизован, id}.'],
 ['яндекс_авторизация','ожидай(яндекс_авторизация())','Открывает окно авторизации; задача возвращает сведения игрока.'],
 ['яндекс_сохранить','ожидай(яндекс_сохранить(данные, сразу?))','Облачная запись словаря до 180 КиБ; до 100 запросов за 5 минут.'],
 ['яндекс_загрузить','ожидай(яндекс_загрузить(ключи?))','Возвращает словарь данных; необязательный массив ключей.'],
 ['яндекс_реклама','ожидай(яндекс_реклама())','Реклама: {показано, награда, ошибка}; симуляция приостановлена до результата.'],
 ['яндекс_реклама_награда','ожидай(яндекс_реклама_награда())','Реклама за награду; награда=да исключительно после onRewarded.'],
 ['яндекс_рекорд','ожидай(яндекс_рекорд(имя, результат, данные?))','Записывает целый неотрицательный рекорд авторизованного игрока, до 1 запроса/сек.'],
 ['яндекс_место','ожидай(яндекс_место(имя))','Запись авторизованного игрока: место, результат, данные, имя, id.'],
 ['яндекс_лидеры','ожидай(яндекс_лидеры(имя, top?, включить?, рядом?))','Словарь {место, записи}; top 1..20, рядом 1..10; до 20 запросов/5 мин.'],
 ['яндекс_каталог','ожидай(яндекс_каталог())','Массив товаров: id, название, описание, иконка, цена, значение_цены, валюта.'],
 ['яндекс_покупки','ожидай(яндекс_покупки())','Необработанные покупки: id, токен, данные.'],
 ['яндекс_купи','ожидай(яндекс_купи(id, данные?))','Запрашивает покупку; возвращает id, токен, данные. Награда — ответственность игры.'],
 ['яндекс_погаси','ожидай(яндекс_погаси(токен))','Погашает известный токен после надёжного сохранения выданной награды.'],
 ['яндекс_геймплей','яндекс_геймплей(логическое?)','Управление намерением игрового процесса. Фактический GameplayAPI учитывает паузу/рекламу/видимость.']
 ].map(([n,s,d])=>({n,s,d,domain:'platform'}))}
function appendYandexEnvelope63(h){
 let meta=document.createElement('meta');meta.name='liter-yandex-export';meta.content='1';let sdk=document.createElement('script');sdk.src='/sdk.js';h.querySelector('head').prepend(meta,sdk)
}
async function downloadYandex63(s){
 const html=gameHTML('yandex',s);if(new TextEncoder().encode(html).length>100*1024*1024)throw Error('Архив Яндекс Игры превышает 100 МиБ без сжатия');
 const blob=await zipStore59([{name:'index.html',bytes:new TextEncoder().encode(html)}]),name='Liter-Yandex-Game.zip';
 if(window.literDesktop?.saveArchive)return window.literDesktop.saveArchive(new Uint8Array(await blob.arrayBuffer()),name);
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);return true
}


function archiveTask67(label,work){
 const owner=rt,controller=new AbortController();if(!owner)throw Error('Нет активного runtime');const promise=Promise.resolve().then(()=>work(controller.signal)).then(value=>{controller.signal.throwIfAborted();return value});
 return owner.nativeTask(promise,()=>controller.abort(),label)
}
function archiveEntries67(rows){
 if(!Array.isArray(rows)||rows.length>LiterArchive.MAX_ENTRIES)throw Error('Архив: массив до 128 записей');
 return rows.map(r=>{
  if(!r||typeof r!=='object'||Array.isArray(r)||![Object.prototype,null].includes(Object.getPrototypeOf(r)))throw Error('Архив: ожидается словарь записи');
  const keys=Object.keys(r);if(keys.length!==2||!Object.hasOwn(r,'имя')||!(Object.hasOwn(r,'текст')!==Object.hasOwn(r,'base64'))||keys.some(k=>!['имя','текст','base64'].includes(k)))throw Error('Запись: имя и ровно текст либо base64');
  const get=k=>{const p=Object.getOwnPropertyDescriptor(r,k);if(!p||!Object.hasOwn(p,'value'))throw Error('Getter в записи запрещён');return p.value};
  return {name:LiterArchive.pathName(get('имя')),bytes:Object.hasOwn(r,'текст')?LiterArchive.utf8(get('текст')):LiterArchive.fromBase64(get('base64'),LiterArchive.MAX_FILE)}
 })
}
function archiveApi67(){return {
 кодируй_base64:LiterArchive.textToBase64,декодируй_base64:LiterArchive.base64ToText,
 хэш_sha256:text=>archiveTask67('SHA-256',()=>LiterArchive.sha256(text)),
 подпись_hmac_sha256:(key,text)=>archiveTask67('HMAC-SHA256',()=>LiterArchive.hmacSha256(key,text)),
 крипто_байты:LiterArchive.randomBase64,
 архив_собери:(rows,compress=true)=>{if(typeof compress!=='boolean')throw Error('Сжатие: да/нет');const entries=archiveEntries67(rows);return archiveTask67('ZIP: сборка',async signal=>LiterArchive.toBase64(await LiterArchive.pack(entries,{compress,signal})))},
 архив_распакуй:base64=>archiveTask67('ZIP: распаковка',async signal=>(await LiterArchive.unpack(LiterArchive.fromBase64(base64),{signal})).map(r=>({имя:r.name,base64:LiterArchive.toBase64(r.bytes),размер:r.bytes.length})))
}}
function archiveDocs67(){return [
 ['кодируй_base64','кодируй_base64(текст)','Кодирует UTF-8 ≤2 МиБ в Base64.'],
 ['декодируй_base64','декодируй_base64(base64)','Строгий Base64 и UTF-8, ≤2 МиБ; ошибка для произвольных бинарных данных.'],
 ['хэш_sha256','ожидай(хэш_sha256(текст))','WebCrypto SHA-256, 64 шестнадцатеричных символа; ≤2 МиБ.'],
 ['подпись_hmac_sha256','ожидай(подпись_hmac_sha256(ключ, текст))','WebCrypto HMAC-SHA256, UTF-8 ключ ≤64 КиБ, текст ≤2 МиБ; hex.'],
 ['крипто_байты','крипто_байты(количество)','1..4096 случайных байтов через WebCrypto, Base64.'],
 ['архив_собери','ожидай(архив_собери(записи, сжатие=да))','ZIP в Base64 из массива {имя, текст} или {имя, base64}, ≤128 файлов, ≤2 МиБ файл, ≤4 МиБ ZIP. Не пишет на диск.'],
 ['архив_распакуй','ожидай(архив_распакуй(base64))','Проверяет ZIP, возвращает [{имя,base64,размер}], ≤8 МиБ распакованных данных; запрещает traversal, ссылки, дубли. Не пишет на диск.']
 ].map(([n,s,d])=>({n,s,d,domain:'capability'}))}


let capabilitySession67=null,capabilitySerial67=0,capabilityEvents67=[];
function capabilityPlatform67(){
 const only=document.body.classList.contains('game-only'),target=projectExtra10.exportSettings58?.target,ua=navigator.userAgent,android=only&&(target==='android'||ua.includes(' LiterAndroid/')),desktop=!!window.literDesktop?.gameFileRead;
 return {среда:desktop?'Studio Windows':only?(android?'Android WebView':ua.includes('Electron/')?'Windows game':target==='yandex'?'Яндекс Игры':'HTML game'):'Studio Web',
  файлы:!android,точное_сохранение:desktop,http:!android&&typeof fetch==='function',websocket:!android&&typeof WebSocket==='function',крипто:!!globalThis.crypto?.subtle}
}
function closeCapabilities67(){const prior=capabilitySession67;capabilitySession67=null;capabilityEvents67=[];if(prior){prior.dispose();gamePauseReason63(prior.fileReason67,false);gamePauseReason63(prior.consentReason67,false)}}
function startCapabilities67(){
 const policy=LiterCapabilities.normalizePolicy(projectExtra10.capabilities67||{}),previous=capabilitySession67,same=previous&&previous.owner67===projectExtra10&&JSON.stringify(previous.policy)===JSON.stringify(policy),granted=same?[...previous.granted]:[],denied=same?[...previous.denied]:[];
 closeCapabilities67();const serial=++capabilitySerial67;
 let session=new LiterCapabilities.Session({policy,authorize:(kind,origin)=>{
  const label={fileRead:'выбрать файл для чтения',fileWrite:'сохранить выбранный пользователем файл',http:'отправлять HTTP(S) запросы на '+origin,websocket:'открыть WebSocket на '+origin+' (браузер может отправить site cookies)'}[kind];
  gamePauseReason63('capability:consent:'+serial,true);try{return confirm('Игра «'+String(projectExtra10.displayName||filename).slice(0,80)+'» запрашивает возможность: '+label+'.\nРазрешить до окончания запуска?')===true}finally{gamePauseReason63('capability:consent:'+serial,false)}
 },emit:(event,data)=>{if(capabilitySession67===session&&capabilityEvents67.length<256)capabilityEvents67.push([event,data])}});
 session.owner67=projectExtra10;session.fileReason67='capability:file:'+serial;session.consentReason67='capability:consent:'+serial;for(const v of granted)session.granted.add(v);for(const v of denied)session.denied.add(v);capabilitySession67=session;return session
}
function dispatchCapabilities67(){const batch=capabilityEvents67.splice(0);for(const [event,data] of batch){if(!rt)break;rt.event(event,data)}}
function requireCapability67(kind){if(!capabilitySession67||capabilitySession67.closed)throw Error('Нет активного сеанса возможностей');let p=capabilityPlatform67();if((kind==='fileRead'||kind==='fileWrite')&&!p.файлы||kind==='http'&&!p.http||kind==='websocket'&&!p.websocket)throw Error('Возможность '+kind+' недоступна на '+p.среда);return capabilitySession67}
function browserFilePrompt67(kind,options,signal){
 return new Promise((resolve,reject)=>{
  if(signal.aborted)return reject(signal.reason);
  const d=document.createElement('dialog');d.className='dialog';d.id='runtimeFile67';d.style.cssText='width:min(440px,92vw);max-height:80vh;padding:18px;z-index:999';const title=document.createElement('h3'),info=document.createElement('p'),cancel=document.createElement('button');title.textContent=kind==='fileRead'?'Выберите файл':'Скачать файл';info.textContent=kind==='fileRead'?'Игра получит только имя и содержимое выбранного файла (до 2 МиБ).':options.name+' · '+options.bytes.length+' байт. Место скачивания выбирается средствами браузера.';cancel.textContent='Отмена';d.append(title,info);
  let settled=false,timer;const done=(value,error)=>{if(settled)return;settled=true;clearTimeout(timer);signal.removeEventListener('abort',abort);if(d.open)d.close();d.remove();if(error)reject(error);else resolve(value)};
  const abort=()=>done(null,signal.reason||Error('Операция отменена'));signal.addEventListener('abort',abort,{once:true});d.addEventListener('cancel',e=>{e.preventDefault();done(null)});cancel.onclick=()=>done(null);
  if(kind==='fileRead'){
   const input=document.createElement('input');input.type='file';input.id='runtimeFileInput67';if(options.ext.length)input.accept=options.ext.map(x=>'.'+x).join(',');input.setAttribute('aria-label','Выберите файл игры');d.append(input);
   input.addEventListener('cancel',()=>done(null));input.onchange=async()=>{try{const f=input.files?.[0];if(!f)return done(null);let name=LiterCapabilities.filename(f.name.normalize('NFC')),ext=name.includes('.')?name.split('.').at(-1).toLowerCase():'';if(options.ext.length&&!options.ext.includes(ext))throw Error('Файл не соответствует разрешённым расширениям');if(f.size>LiterArchive.MAX_FILE)throw Error('Файл больше 2 МиБ');let bytes=new Uint8Array(await f.arrayBuffer());signal.throwIfAborted();done({name,bytes})}catch(e){done(null,e)}}
  }else{
   const button=document.createElement('button');button.id='runtimeFileDownload67';button.textContent='Скачать файл';button.onclick=()=>{try{signal.throwIfAborted();const url=URL.createObjectURL(new Blob([options.bytes],{type:'application/octet-stream'})),a=document.createElement('a');a.href=url;a.download=options.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);done({name:options.name,size:options.bytes.length,requested:true})}catch(e){done(null,e)}};d.append(button)
  }
  d.append(cancel);document.body.append(d);timer=setTimeout(()=>done(null,Error('Истекло время выбора файла')),120000);try{d.showModal()}catch(e){done(null,e)}
 })
}
async function gameFileRead67(session,ext,fmt,signal){
 return session.file('fileRead',async()=>{
  gamePauseReason63(session.fileReason67,true);try{
   const native=window.literDesktop?.gameFileRead;let r=native?await native(ext):await browserFilePrompt67('fileRead',{ext},signal);signal.throwIfAborted();if(!r)return null;
   const raw=r.bytes instanceof Uint8Array?r.bytes:new Uint8Array(r.bytes);if(raw.length>LiterArchive.MAX_FILE)throw Error('Файл больше 2 МиБ');return {имя:r.name,байты:raw.length,формат:fmt,данные:LiterCapabilities.bodyResult(raw,fmt)}
  }finally{gamePauseReason63(session.fileReason67,false)}
 },signal)
}
async function gameFileWrite67(session,name,bytes,signal){
 return session.file('fileWrite',async()=>{
  gamePauseReason63(session.fileReason67,true);try{
   const native=window.literDesktop?.gameFileWrite;let r=native?await native(name,bytes):await browserFilePrompt67('fileWrite',{name,bytes},signal);signal.throwIfAborted();if(!r)return null;return {имя:r.name,байты:r.size,статус:r.requested?'загрузка_запрошена':'сохранено'}
  }finally{gamePauseReason63(session.fileReason67,false)}
 },signal)
}
function capabilitiesApi67(){return {
 платформа_игры:capabilityPlatform67,
 возможности_игры:()=>LiterCapabilities.normalizePolicy(projectExtra10.capabilities67||{}),
 http_запрос:(url,opt={})=>{const s=requireCapability67('http');return archiveTask67('HTTP',signal=>s.http(url,opt,signal))},
 ws_подключись:url=>{const s=requireCapability67('websocket');return archiveTask67('WebSocket',signal=>s.connect(url,signal))},
 ws_отправь:(id,data,fmt='text')=>requireCapability67('websocket').send(id,data,fmt),
 ws_получи:id=>requireCapability67('websocket').receive(id),
 ws_состояние:id=>requireCapability67('websocket').status(id),
 ws_закрой:id=>requireCapability67('websocket').closeSocket(id),
 файл_прочитай:(ext=[],fmt='text')=>{const s=requireCapability67('fileRead'),e=LiterCapabilities.extensions(ext),f=LiterCapabilities.format(fmt);return archiveTask67('Чтение выбранного файла',signal=>gameFileRead67(s,e,f,signal))},
 файл_сохрани:(name,data,fmt='text')=>{const s=requireCapability67('fileWrite'),n=LiterCapabilities.filename(name),f=LiterCapabilities.format(fmt),bytes=LiterCapabilities.dataBytes(data,f);return archiveTask67('Сохранение выбранного файла',signal=>gameFileWrite67(s,n,bytes,signal))}
}}
function capabilitiesDocs67(){return [
 ['платформа_игры','платформа_игры()','Словарь реальных возможностей среды: среда, файлы, точное_сохранение, http, websocket, крипто.'],
 ['возможности_игры','возможности_игры()','Объявленная политика проекта (fileRead,fileWrite,http,websocket,loopback); это не выданное согласие.'],
 ['http_запрос','ожидай(http_запрос(url, параметры={}))','Явно разрешённый origin; {метод,заголовки,тело,формат,таймаут}; ответ {статус,успех,тип,формат,тело,байты}; CORS, до 1 МиБ, 120/мин, без redirect/cookies.'],
 ['ws_подключись','ожидай(ws_подключись(url))','Явно разрешённый WS/WSS origin; задача возвращает ID соединения, до 4.'],
 ['ws_отправь','ws_отправь(id, данные, формат="text")','Текст или base64, до 64 КиБ, 60/сек; истина значит помещено в socket.'],
 ['ws_получи','ws_получи(id)','Следующее входное сообщение {формат,данные,байты} или пусто.'],
 ['ws_состояние','ws_состояние(id)','Словарь id, состояние, очередь, ошибка, код закрытия.'],
 ['ws_закрой','ws_закрой(id)','Инициировать закрытие соединения.'],
 ['файл_прочитай','ожидай(файл_прочитай(расширения=[], формат="text"))','Выбранный пользователем файл ≤2 МиБ, {имя,байты,формат,данные} или пусто при отмене; нет пути.'],
 ['файл_сохрани','ожидай(файл_сохрани(имя, данные, формат="text"))','Выбор места/реальное сохранение Studio desktop, либо явно запрошенная загрузка web; {имя,байты,статус} или пусто.']
 ].map(([n,s,d])=>({n,s,d,domain:'capability'}))}
// An allowlist keeps command arguments, code, error text and data out of disk reports.
const operations101=[],faultKey101='liter:studio:script-faults:101';
let faults101=[];
const recentFaults107=new Map();
function withOperations101(api){
 operations101.length=0;recentFaults107.clear();
 if(document.body.classList.contains('game-only'))return api;
 for(const name of ['обнови_чанки','обнови_чанк','загрузи_чанк','выгрузи_чанк','снимок_чанка','модель','медиаресурс','звук','удали_звук','удали_объект','загрузи_сцену']){
  const fn=api[name];if(typeof fn!=='function')continue;
  api[name]=function(...args){
   if(operations101.length===24)operations101.shift();
   operations101.push(name);
   return fn.apply(this,args);
  };
 }
 return api;
}
function readFaults101(){
 if(faults101.length)return faults101;
 try{
  const raw=localStorage.getItem(faultKey101);
  if(raw&&raw.length<=64000){
   const rows=JSON.parse(raw);
   if(Array.isArray(rows))faults101=rows.slice(-5);
  }
 }catch{}
 return faults101;
}
function saveFault101(e,scope){
 if(document.body.classList.contains('game-only'))return;
 try{
  const {file,n}=errorLine09(e),raw=String(e.message),now=performance.now();
  const kind=/Лимит действий/.test(raw)?'budget':/глубина событий/.test(raw)?'event-depth':
   /рекурс|глубин.*вызов/i.test(raw)?'recursion':/удалён|устаревш|недействительн/i.test(raw)?'invalid-reference':'script';
  // A failure in a sibling task must not hide another failing line in the same frame.
  const key=JSON.stringify([kind,scope,file,n]);
  if(now-(recentFaults107.get(key)??-Infinity)<2000)return;
  for(const [k,at] of recentFaults107)if(now-at>=2000)recentFaults107.delete(k);
  if(recentFaults107.size>=5)return;
  recentFaults107.set(key,now);
  const id=s=>String(s||'').replace(/[^\p{L}\d_. -]/gu,'_').slice(0,72);
  const stack=Array.isArray(e.literStack)?e.literStack.slice(-16).map(f=>({name:id(f.name),line:Number(f.line)||0})):[];
  const entry={version:ENGINE_VERSION53,at:new Date().toISOString(),kind,scope,
   file:id(String(file||'').split(/[\\/]/).pop()),line:Number(n)||0,stack,
   budget:rt?.budgetStats?.(),objects:engine?.count,tasks:rt?.pending,
   heap:performance.memory?.usedJSHeapSize??null,operations:operations101.slice()};
  faults101=[...readFaults101().slice(-4),entry];
  localStorage.setItem(faultKey101,JSON.stringify(faults101));
 }catch{} // A full or disabled storage area must not prevent Stop or recovery.
}
function openFaults101(){
 const output=$('faultText101');
 output.textContent=readFaults101().length?JSON.stringify(faults101,null,2):'Ошибок пока нет.';
 $('faultClear101').onclick=()=>{
  try{localStorage.removeItem(faultKey101);faults101=[];output.textContent='История очищена.'}
  catch{output.textContent='Браузер заблокировал очистку локальных данных.'}
 };
 $('faultClose101').onclick=()=>$('faultDialog101').close();
 const host=window.literDesktop;
 if(host?.processReports){
  const block=$('processReports107'),text=$('processText107'),clear=$('processClear107');
  block.hidden=false;
  async function update(remove){
   clear.disabled=true;text.textContent='Чтение журнала…';
   try{
    if(remove&&!await host.clearProcessReports())throw Error();
    const {rows,failed}=await host.processReports();
    text.textContent=(failed?'Ошибка файла журнала. Данные могут быть неполными.\n':'')+
     (rows.length?JSON.stringify(rows,null,2):'Записей нет.');
   }catch{text.textContent='Не удалось обновить журнал процессов.'}
   finally{clear.disabled=false}
  }
  clear.onclick=()=>update(true);update(false);
 }
 $('faultDialog101').showModal();
}

function openBudget101(){
 const dialog=$('budgetDialog101'),message=$('budgetStatus101');
 function fill(limits){
  $('frameLimit101').value=limits.frame;
  $('taskLimit101').value=limits.task;
  message.textContent='';
 }
 try{fill(Liter.gameBudget(projectExtra10.gameBudget101))}
 catch(e){fill(Liter.gameBudget());message.textContent=e.message+'. Показаны стандартные значения.'}
 const usage=running&&rt?.budgetStats();
 $('budgetUsage101').textContent=usage?'Кадр '+usage.frameNumber+' · операций '+usage.last+' · пик '+usage.peak+' · превышений '+usage.overruns:'Изменения вступят в силу при следующем запуске игры.';
 $('faultOpen101').onclick=openFaults101;
 $('budgetDefault101').onclick=()=>fill(Liter.gameBudget());
 $('budgetClose101').onclick=()=>dialog.close();
 $('budgetSave101').onclick=()=>{
  try{
   projectExtra10.gameBudget101=Liter.gameBudget({frame:$('frameLimit101').valueAsNumber,task:$('taskLimit101').valueAsNumber});
   changed();dialog.close();status('Бюджет изменён. Применится при следующем запуске.');
  }catch(e){message.textContent=e.message}
 };
 dialog.showModal();
}
function openMultiplayer73(){
 const d=$('multiplayerDialog73'),p=networkPolicy73(),fields={mpPlayers73:'maxPlayers',mpTick73:'tickHz',mpSnapshot73:'snapshotHz',mpResume73:'resumeMs',mpTimeout73:'connectTimeoutMs',mpDiscoveryMs73:'discoveryTimeoutMs'};
 $('mpEnabled73').checked=p.enabled;$('mpDedicated73').checked=p.modes.includes('dedicated');$('mpHost73').checked=p.modes.includes('host');$('mpLAN73').checked=p.modes.includes('lan');$('mpDiscovery73').checked=p.discovery;$('mpDiagnostics73').checked=p.diagnostics;for(let [id,key] of Object.entries(fields))$(id).value=p[key];
 const status=$('mpStatus73');status.textContent='';$('mpSave73').onclick=()=>{try{let modes=[];if($('mpDedicated73').checked)modes.push('dedicated');if($('mpHost73').checked)modes.push('host');if($('mpLAN73').checked)modes.push('lan');const values=Object.fromEntries(Object.entries(fields).map(([id,key])=>[key,Number($(id).value)]));const next=LiterMultiplayerSettings.normalize({enabled:$('mpEnabled73').checked,modes,...values,discovery:$('mpDiscovery73').checked,diagnostics:$('mpDiagnostics73').checked});if(running)stop();projectExtra10.multiplayer73=next;changed();status.textContent='Настройки сохранены в проект.'}catch(e){status.textContent=e.message}};
 $('mpTest73').hidden=!window.literDesktop?.openNetworkTest;$('mpCloseTests73').hidden=!window.literDesktop?.closeNetworkTests;
 $('mpTest73').onclick=async()=>{try{const result=await window.literDesktop.openNetworkTest({html:gameHTML('win'),name:filename});status.textContent='Открыто тестовых клиентов: '+result.count}catch(e){status.textContent=e.message}};
 $('mpCloseTests73').onclick=async()=>{try{await window.literDesktop.closeNetworkTests();status.textContent='Тестовые клиенты закрыты.'}catch(e){status.textContent=e.message}};
 $('mpClose73').onclick=()=>d.close();d.showModal();
}
function openCapabilityDialog67(){
 stop();const d=$('capabilityDialog67'),p=LiterCapabilities.normalizePolicy(projectExtra10.capabilities67||{});$('capRead67').checked=p.fileRead;$('capWrite67').checked=p.fileWrite;$('capLoop67').checked=p.loopback;$('capHttp67').value=p.http.join('\n');$('capWs67').value=p.websocket.join('\n');$('capStatus67').textContent='';
 const lines=id=>$(id).value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 $('capSave67').onclick=()=>{try{projectExtra10.capabilities67=LiterCapabilities.normalizePolicy({fileRead:$('capRead67').checked,fileWrite:$('capWrite67').checked,loopback:$('capLoop67').checked,http:lines('capHttp67'),websocket:lines('capWs67')});changed();$('capStatus67').textContent='Политика сохранена в проект. Пользователь подтвердит возможности при запуске.'}catch(e){$('capStatus67').textContent=e.message}};$('capClose67').onclick=()=>d.close();d.showModal()
}


function gameClockApi63(){return {
 пауза_игры:value=>{if(value===undefined)return gamePaused63();if(typeof value!=='boolean')throw Error('Пауза: ожидается да/нет');return gamePauseReason63('script',value)},
 игра_на_паузе:gamePaused63,
 масштаб_времени:value=>{if(value===undefined)return gameClock63.scale;if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>4)throw Error('Масштаб времени 0..4');gameClock63.scale=value;gamePauseReason63('scale',value===0);return value},
 игровое_время:()=>gameClock63.elapsed,реальное_время:()=>gameClock63.start?(performance.now()-gameClock63.start)/1000:0
}}
function gameClockDocs63(){return [
 ['пауза_игры','пауза_игры(значение?)','Глобальная пауза симуляции и звука. Без аргумента — текущее состояние; GUI-события допускаются во время скриптовой паузы.'],
 ['игра_на_паузе','игра_на_паузе()','Истина при любой активной причине паузы.'],
 ['масштаб_времени','масштаб_времени(число?)','0..4, масштаб игровой delta/физики/таймеров. 0 замораживает игру; без аргумента — текущий масштаб.'],
 ['игровое_время','игровое_время()','Накопленное игровое время с начала запуска, не растёт в паузе.'],
 ['реальное_время','реальное_время()','Реальное монотонное время с начала запуска, независимо от масштаба и паузы.']
 ].map(([n,s,d])=>({n,s,d,domain:'game'}))}


let network57=null,networkEvents57=[],networkBindings57=new Map(),networkEpoch57=0,networkLocal57=false,networkPending57=false,networkLease57=null;
const networkEventNames57={connected:'сеть_подключена',reconnected:'сеть_восстановлена',disconnected:'сеть_отключена',reconnecting:'сеть_переподключение',error:'сеть_ошибка',chat:'сеть_чат',presence:'сеть_игрок',action:'сеть_действие',event:'сеть_событие',room_info:'сеть_комната_обновлена',room_closed:'сеть_комната_закрыта',room_closed_local:'сеть_комната_закрыта',kicked:'сеть_игрок_исключён',room_created:'сеть_комната_создана',room_create_error:'сеть_ошибка_создания_комнаты',room_join_error:'сеть_ошибка_подключения_к_комнате'};
// Host & Play uses the same authoritative protocol; native bridge never exposes credentials to Liter.
let hostedRoom71=null,roomJoin71=null;const roomScans72=new Set();
let lastNetworkSettings73=undefined,normalizedNetworkSettings73=null;
function networkPolicy73(){const raw=projectExtra10.multiplayer73??null;if(raw!==lastNetworkSettings73||!normalizedNetworkSettings73){normalizedNetworkSettings73=LiterMultiplayerSettings.normalize(raw||{});lastNetworkSettings73=raw}return normalizedNetworkSettings73}
function requireNetwork73(mode=null){const p=networkPolicy73();if(!p.enabled||mode&&!p.modes.includes(mode))throw Error('Мультиплеер: режим отключён в настройках проекта');return p}
function serverSettings73(config){const p=requireNetwork73();if(!Object.hasOwn(projectExtra10,'multiplayer73'))return config;return {...config,tickHz:p.tickHz,snapshotHz:p.snapshotHz,resumeMs:p.resumeMs}}

const roomQueue71=(type,data)=>{if(networkEvents57.length>=128)networkEvents57.shift();networkEvents57.push({type,data:LiterAddonContract.data(data,{chars:8192,nodes:256})})};
function roomPublic71(value){return value?LiterAddonContract.data(value,{chars:8192,nodes:256}):null}
function roomOptions71(name,max,raw){
 if(typeof name!=='string'||!name.trim()||name.length>48||/[\x00-\x1f\x7f]/.test(name)||!Number.isInteger(max)||max<2||max>32)throw Error('Комната: имя 1–48, 2–32 игрока');
 const policy=requireNetwork73('host');if(max>policy.maxPlayers)throw Error('Мультиплеер: максимум '+policy.maxPlayers+' игроков');const o=LiterAddonContract.data(raw,{chars:65536,nodes:4096});
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).some(k=>!['игрок','пароль','доступ','режим','настройки','обнаружение'].includes(k)))throw Error('Комната: неизвестные параметры');
 let access=o.доступ??'публичная',mode=o.режим??'лан';
 if(!['публичная','приватная'].includes(access)||!['лан','локальная'].includes(mode))throw Error('Комната: доступ публичная/приватная, режим лан/локальная');
 if(mode==='лан')requireNetwork73('lan');const player=o.игрок??'Хост',password=o.пароль??'',discover=o.обнаружение??policy.discovery;if(typeof discover!=='boolean')throw Error('Комната: обнаружение да/нет');
 if(typeof player!=='string'||!player.trim()||player.length>48||/[\x00-\x1f\x7f]/.test(player)||typeof password!=='string'||password.length>128||/[\x00-\x1f\x7f]/.test(password))throw Error('Комната: неверное имя игрока или пароль');
 return {name,player,maxPlayers:max,password,access:access==='публичная'?'public':'private',mode:mode==='лан'?'lan':'loopback',discover:discover&&policy.discovery,config:serverSettings73(o.настройки??{})}
}
function roomConnectWait71(client,alive,timeout=networkPolicy73().connectTimeoutMs){
 return new Promise((resolve,reject)=>{const started=performance.now();function check(){
  if(!alive()){reject(Error('Сетевое подключение отменено'));return}
  if(client.status==='connected'){if(!client.roomInfo){reject(Error('Сервер не является комнатой Host & Play'));return}resolve(client.roomInfo);return}
  if(['unauthorized','room_full','kicked','room_closed'].includes(client.error?.code)){reject(Error(client.error.message));return}
  if(performance.now()-started>=timeout){reject(Error(client.error?.message||'Истекло время подключения к комнате'));return}
  setTimeout(check,40)
 }check()})
}
function resetRoom71(){
 for(const id of roomScans72)window.literRoomDesktop?.cancelDiscovery?.(id).catch(()=>{});roomScans72.clear();const current=hostedRoom71;hostedRoom71=null;roomJoin71=null;
 if(current)window.literRoomDesktop?.close(current.lease).catch(()=>{})
}
function roomCreate71(name,max=4,options={}){
 const bridge=window.literRoomDesktop;if(!bridge?.create)throw Error('Создание Host & Play доступно в Windows EXE или desktop Studio. HTML/Android могут подключаться к существующему серверу.');
 if(hostedRoom71||roomJoin71||networkLocal57||networkPending57||network57&&network57.status!=='disconnected')throw Error('Сначала закройте текущую сетевую сессию');
 const request=roomOptions71(name,max,options),owner=rt,epoch=networkEpoch57,lease=crypto.randomUUID(),state={owner,epoch,lease,info:null,client:null,pending:true};hostedRoom71=state;
 const alive=()=>hostedRoom71===state&&rt===owner&&networkEpoch57===epoch;
 let promise=(async()=>{try{
  const result=await bridge.create({...request,lease});if(!alive()){await bridge.close(lease);throw Error('Создание комнаты отменено')}
  if(result?.lease!==lease||!result.connect||!result.info)throw Error('Неверный ответ службы комнаты');
  const client=networkClient57();state.client=client;client.connect(result.connect.url,result.connect.room,result.connect.name,result.connect.token);
  const info=await roomConnectWait71(client,alive);if(info.hostId!==client.id)throw Error('Сервер не подтвердил роль хоста');
  state.info=await bridge.info(lease);if(!alive())throw Error('Создание комнаты отменено');
  state.pending=false;const publicInfo=roomInfo71();roomQueue71('room_created',publicInfo);return publicInfo
 }catch(e){if(hostedRoom71===state){hostedRoom71=null;if(network57===state.client){network57?.disconnect();network57=null;releaseBindings75()}if(rt===owner)roomQueue71('room_create_error',{message:String(e.message||e).slice(0,500)})}await bridge.close(lease).catch(()=>{});throw e}})();
 return owner.nativeTask(promise,()=>{if(alive()){hostedRoom71=null;state.client?.disconnect();if(network57===state.client)network57=null;bridge.close(lease).catch(()=>{})}},'создание комнаты')
}
function roomScan72(code=null,timeout=networkPolicy73().discoveryTimeoutMs){
 const policy=requireNetwork73('lan');if(!policy.discovery)throw Error('LAN discovery отключено в настройках проекта');
 const bridge=window.literRoomDesktop;if(!bridge?.discover)throw Error('Поиск LAN-комнат доступен только в desktop Studio и Windows EXE; используйте прямое приглашение.');
 if(!Number.isInteger(timeout)||timeout<200||timeout>3000)throw Error('LAN: тайм-аут 200..3000 мс');
 if(roomScans72.size>=2)throw Error('LAN: слишком много поисков');
 const id=crypto.randomUUID();roomScans72.add(id);
 const promise=bridge.discover({id,code,timeout}).then(list=>{if(!roomScans72.has(id))throw Error('LAN: поиск отменён');return LiterAddonContract.data(list,{chars:65536,nodes:4096})}).finally(()=>roomScans72.delete(id));
 return {promise,cancel:()=>{if(roomScans72.delete(id))bridge.cancelDiscovery(id).catch(()=>{})}}
}
function localRooms72(timeout=networkPolicy73().discoveryTimeoutMs){const search=roomScan72(null,timeout);return rt.nativeTask(search.promise,search.cancel,'поиск LAN-комнат')}
function roomParseInvite71(address,code,player,password,count){
 if(typeof address!=='string')throw Error('Нужна ссылка приглашения или ws(s) адрес');
 let url;try{url=new URL(address)}catch{throw Error('Код без адреса пока требует службы обнаружения комнат; используйте ссылку приглашения')}
 if(url.hash){if(count>3)throw Error('Ссылка приглашения принимает только имя и пароль');let invite=url.hash.slice(1);url.hash='';password=count>=3?player:'';player=count>=2?code:'Игрок';code=invite}
 if(!['ws:','wss:'].includes(url.protocol)||url.username||url.password||url.search||url.pathname!=='/liter'||url.hash||typeof code!=='string'||!/^[A-Z2-9]{10}$/.test(code))throw Error('Неверная ссылка комнаты; нужен ws(s)://адрес:порт/liter#КОД или адрес и код');
 return {url:url.href,code,player:player??'Игрок',password:password??''}
}
function roomJoinAsync71(address,code,player,password){
 requireNetwork73('host');
 if(hostedRoom71||roomJoin71||networkLocal57||networkPending57||network57&&network57.status!=='disconnected')throw Error('Сначала закройте текущую сетевую сессию');
 const normalized=typeof address==='string'?address.trim().toUpperCase():'';const codeOnly=/^[A-Z2-9]{10}$/.test(normalized);if(codeOnly)address=normalized;
 if(codeOnly&&arguments.length>3)throw Error('Вход по коду принимает имя и пароль');
 const args=codeOnly?null:roomParseInvite71(address,code,player,password,arguments.length),joinName=code??'Игрок',joinPassword=player??'',owner=rt,epoch=networkEpoch57,client=networkClient57(),state={owner,epoch,client,scan:null};roomJoin71=state;
 const alive=()=>roomJoin71===state&&rt===owner&&networkEpoch57===epoch;
 let promise=(async()=>{try{
  let target=args;
  if(codeOnly){state.scan=roomScan72(address);const matches=await state.scan.promise;state.scan=null;if(!alive())throw Error('Подключение отменено');if(!matches.length)throw Error('LAN: комната с этим кодом не найдена');if(matches.length!==1)throw Error('LAN: несколько комнат с этим кодом; используйте ссылку');target={url:matches[0].address,code:address,player:joinName,password:joinPassword}}
  client.connect(target.url,target.code,target.player,target.password);let info=await roomConnectWait71(client,alive);if(!alive())throw Error('Подключение отменено');roomJoin71=null;return roomPublic71(info)}
 catch(e){if(roomJoin71===state){roomJoin71=null;state.scan?.cancel();client.disconnect();if(network57===client)network57=null;if(rt===owner)roomQueue71('room_join_error',{message:String(e.message||e).slice(0,500)})}throw e}})();
 return owner.nativeTask(promise,()=>{if(alive()){roomJoin71=null;state.scan?.cancel();client.disconnect();if(network57===client)network57=null}},'вход в комнату')
}
function roomInfo71(){
 const current=hostedRoom71,c=network57;if(current?.info&&c?.roomInfo)return roomPublic71({...c.roomInfo,...current.info,players:c.latest().players.length});
 return c?.roomInfo&&c.status==='connected'?roomPublic71({...c.roomInfo,players:c.latest().players.length}):null
}
function roomClosePromise71(){
 const current=hostedRoom71;if(!current)return Promise.resolve(false);hostedRoom71=null;
 const owner=rt,epoch=networkEpoch57;
 return window.literRoomDesktop.close(current.lease).then(result=>{if(networkEpoch57===epoch&&rt===owner){if(network57===current.client){network57?.disconnect();network57=null;releaseBindings75()}if(result&&current.client?.error?.code!=='room_closed')roomQueue71('room_closed_local',{reason:'host_closed',room:current.info?.code||null})}return result})
}
function roomClose71(){return rt.nativeTask(roomClosePromise71(),null,'закрытие комнаты')}
function roomOwnerAction71(method,value){
 const s=hostedRoom71;if(!s||s.pending||network57!==s.client||network57?.id!==network57?.roomInfo?.hostId)throw Error('Только хост открытой комнаты');
 const owner=rt,epoch=networkEpoch57;
 const p=window.literRoomDesktop[method](s.lease,value).then(r=>{if(rt!==owner||networkEpoch57!==epoch||hostedRoom71!==s)throw Error('Операция комнаты отменена');if(method!=='kick')s.info=r;return method==='kick'?!!r:roomInfo71()});
 return owner.nativeTask(p,null,'управление комнатой')
}
function roomAPI71(){return {
 сеть_настройки:()=>roomPublic71(networkPolicy73()),
 сеть_создай_комнату:roomCreate71,сеть_войди_в_комнату:roomJoinAsync71,сеть_закрой_комнату:roomClose71,сеть_локальные_комнаты:localRooms72,
 сеть_код_комнаты:()=>roomInfo71()?.code||null,сеть_информация_комнаты:roomInfo71,
 сеть_я_хост:()=>!!(hostedRoom71&&!hostedRoom71.pending&&network57?.status==='connected'&&network57.id===network57.roomInfo?.hostId),
 сеть_хост:()=>network57?.roomInfo?.hostId||null,сеть_исключи_игрока:id=>roomOwnerAction71('kick',id),
 сеть_пароль_комнаты:value=>roomOwnerAction71('password',value),
 сеть_доступ_комнаты:value=>{if(!['публичная','приватная'].includes(value))throw Error('Доступ публичная/приватная');return roomOwnerAction71('access',value==='публичная'?'public':'private')}
}}
function roomDocs71(){return [
 ['сеть_настройки','сеть_настройки()','Копия действующих настроек мультиплеера проекта. Только чтение.'],
 ['сеть_создай_комнату','сеть_создай_комнату(имя, максимум=4, параметры={})','Ожидаемая задача Host & Play: Windows EXE/Studio, native подтверждение, автоматический порт, авторитетный сервер и подключение хоста; возвращает публичное описание и приглашения.'],
 ['сеть_войди_в_комнату','сеть_войди_в_комнату(ссылка, имя="Игрок", пароль="") | (адрес, код, имя, пароль)','Ожидаемая задача, завершается после реального welcome; ссылка ws(s)://host:port/liter#КОД или точный LAN-код (Windows/Studio).'],
 ['сеть_локальные_комнаты','сеть_локальные_комнаты(тайм_аут?)','Ожидаемая задача IPv4 UDP поиска публичных LAN-комнат, 200..3000 мс; Windows/Studio. Возвращает список кодов, адресов, участников, флаг пароля.'],
 ['сеть_закрой_комнату','сеть_закрой_комнату()','Ожидаемая задача: хост закрывает сервер и все соединения. Да если закрыта.'],
 ['сеть_код_комнаты','сеть_код_комнаты()','Публичный код активной комнаты или пусто.'],
 ['сеть_информация_комнаты','сеть_информация_комнаты()','Публичное описание активной комнаты или пусто; хост видит адреса, приглашения, порт. Не содержит пароль и токены.'],
 ['сеть_я_хост','сеть_я_хост()','Да если текущий клиент подтверждён сервером как хост своей комнаты.'],
 ['сеть_хост','сеть_хост()','ID авторитетного хоста или пусто.'],
 ['сеть_исключи_игрока','сеть_исключи_игрока(id)','Ожидаемая задача хоста, исключает участника, да/нет.'],
 ['сеть_пароль_комнаты','сеть_пароль_комнаты(пароль)','Ожидаемая задача хоста: меняет пароль будущих подключений, пустая строка удаляет пароль.'],
 ['сеть_доступ_комнаты','сеть_доступ_комнаты("публичная" | "приватная")','Ожидаемая задача хоста: меняет метаданные доступа комнаты. Приватная скрывается из публичного LAN списка, точный код остаётся доступным.']
].map(([n,s,d])=>({n,s,d,domain:'network'}))}


function networkClient57(){
 const policy=requireNetwork73();if(!network57)network57=new LiterNetwork.Client({helloTimeoutMs:Object.hasOwn(projectExtra10,'multiplayer73')?policy.connectTimeoutMs:6000,emit:(type,data)=>{if(networkEvents57.length>=128)networkEvents57.shift();networkEvents57.push({type,data})}});
 return network57
}
function closeNetwork57(){
 resetRoom71();++networkEpoch57;network57?.disconnect();network57=null;networkEvents57=[];releaseBindings75();
 if(networkLease57){const lease=networkLease57;networkLease57=null;networkLocal57=networkPending57=false;window.literDesktop?.networkStop?.(lease).catch(e=>log('Сеть: '+e.message,true))}
}
function networkStart57(port=0,settings={}){
 const policy=requireNetwork73('dedicated');if(!window.literDesktop?.networkStart||document.body.classList.contains('game-only'))throw Error('Локальный сервер доступен в desktop Studio; для HTML запустите отдельный liter-server.cjs');
 if(networkLocal57||networkPending57)throw Error('Локальный сервер уже запущен');if(!Number.isInteger(port)||port<0||port>65535)throw Error('Неверный порт');
 let config=LiterAddonContract.data(settings,{chars:65536,nodes:4096});if(Object.hasOwn(projectExtra10,'multiplayer73')){if(config.maxPlayers!==undefined&&config.maxPlayers>policy.maxPlayers)throw Error('Мультиплеер: превышен лимит игроков проекта');config={...serverSettings73(config),maxPlayers:config.maxPlayers??policy.maxPlayers}}const owner=rt,epoch=networkEpoch57,lease=crypto.randomUUID();networkLease57=lease;networkPending57=true;
 const promise=window.literDesktop.networkStart({port,lease,config}).then(value=>{
  if(epoch!==networkEpoch57||owner!==rt||networkLease57!==lease){return window.literDesktop.networkStop(lease).then(()=>{throw Error('Запуск сервера отменён')})}
  networkLocal57=true;return value
 }).catch(e=>{if(networkLease57===lease){networkLease57=null;networkPending57=networkLocal57=false}throw e}).finally(()=>{if(networkLease57===lease)networkPending57=false});
 return owner.nativeTask(promise,()=>{if(networkLease57===lease&&networkPending57){networkLease57=null;networkPending57=false;window.literDesktop.networkStop(lease).catch(()=>{})}},'локальный сетевой сервер')
}
function networkStopServer57(){
 if(!window.literDesktop?.networkStop)throw Error('Локальный сервер недоступен');
 const lease=networkLease57;networkLease57=null;networkLocal57=networkPending57=false;return rt.nativeTask(lease?window.literDesktop.networkStop(lease):Promise.resolve(false),null,'остановка локального сервера')
}
function networkState57(){const c=network57;return {статус:c?.status||'disconnected',ид:c?.id||null,комната:c?.room||null,задержка:c?.latency??null,тик:c?.latest().tick||0,частота:c?.snapshotHz||0,ошибка:c?.error?LiterAddonContract.data(c.error):null}}
function releaseBindings75(){
 for(const b of networkBindings57.values())if(b.seen&&engine?.api.есть(b.name)&&engine.api.объект(b.name)===b.object)engine.api.видимость(b.object,b.initialVisible);
 networkBindings57.clear()
}
function networkBind57(id,object,kind='игрок',animations={}){
 if(!['игрок','объект'].includes(kind)||typeof id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(id)||!animations||typeof animations!=='object'||Array.isArray(animations))throw Error('Привязка: ID, объект, тип и словарь анимаций');
 const a=engine.api,o=typeof object==='string'?a.объект(object):object;if(!o||typeof o.имя!=='string'||a.объект(o.имя)!==o)throw Error('Привязка требует объект сцены со стабильным именем');
 const map=LiterAddonContract.data(animations);if(Object.keys(map).length>32||Object.entries(map).some(([k,v])=>!/^[A-Za-z0-9_-]{1,64}$/.test(k)||typeof v!=='string'||v.length>128))throw Error('Неверный словарь сетевых клипов');
 if(networkBindings57.size>=128&&!networkBindings57.has(kind+':'+id))throw Error('До 128 сетевых привязок');
 networkBindings57.set(kind+':'+id,{id,kind,object:o,name:o.имя,animations:map,lastAnimation:null,initialVisible:o.видимый});return true
}
function networkFrame57(){
 const c=network57;if(!c){dispatchNetwork71();return}c._frame();if(c.status==='disconnected'&&c.closedByUser)releaseBindings75();if(c.status==='connected'&&networkBindings57.size){const snap=c.interpolated(),players=new Map(snap.players.map(p=>[p.id,p])),entities=new Map((c.roomInfo?.hostId===c.id?c.latest().entities:snap.entities).map(p=>[p.id,p])),a=engine.api;
  for(let [key,b] of networkBindings57){if(!a.есть(b.name)||a.объект(b.name)!==b.object){networkBindings57.delete(key);continue}
   const p=(b.kind==='игрок'?players:entities).get(b.id);if(!p){if(b.seen&&c.snapshots.length){a.видимость(b.object,false);networkBindings57.delete(key)}continue}
   b.seen=true;
   try{if(b.kind==='игрок'){
     if(!p.online){if(!b.offline)b.wasVisible=b.object.видимый;b.offline=true;a.видимость(b.object,false);continue}
     if(b.offline){a.видимость(b.object,b.wasVisible);b.offline=false}
    }
    a.позиция(b.object,p.x,p.y,p.z);a.вращай(b.object,p.rotation-b.object.поворот,0,0);
    if(p.pose){
     const q=p.pose;a.вращай(b.object,0,q.pitch-b.object.наклон,q.roll-b.object.крен);
     a.размер(b.object,q.width,q.height,q.depth);a.видимость(b.object,q.visible)
    }
    if(p.animation!==b.lastAnimation){b.lastAnimation=p.animation;let clip=b.animations[p.animation];if(clip)a.анимация_костей(b.object,clip,true)}
   }catch(e){networkBindings57.delete(key);networkEvents57.push({type:'error',data:{code:'binding',message:e.message}})}
  }
 }
 dispatchNetwork71();
}
function dispatchNetwork71(){let events=networkEvents57.splice(0,32);for(let e of events){if(networkPolicy73().diagnostics)log('Сеть: '+e.type+(network57?' | '+network57.status:''));let name=networkEventNames57[e.type];if(name)rt?.event('событие:'+name,e.data);if(e.type==='presence'){rt?.event('событие:'+(e.data.online?'сеть_игрок_подключился':'сеть_игрок_отключился'),e.data);if(!e.data.online&&e.data.id===network57?.roomInfo?.hostId)rt?.event('событие:сеть_хост_отключился',e.data)}}}
function networkApi57(){return {...roomAPI71(),
 сеть_создай_сервер:networkStart57,сеть_останови_сервер:networkStopServer57,
 сеть_подключись:(url,room,name,token='')=>{requireNetwork73('dedicated');if(hostedRoom71||roomJoin71)throw Error('Сначала закройте комнату Host & Play');return networkClient57().connect(url,room,name,token)},
 сеть_отключись:()=>{if(hostedRoom71){roomClosePromise71().catch(e=>roomQueue71('error',{code:'room_close',message:e.message}));return true}roomJoin71?.scan?.cancel();roomJoin71=null;network57?.disconnect();network57=null;networkEvents57=[];releaseBindings75();return true},
 сеть_состояние:networkState57,сеть_ид:()=>network57?.id||null,
 сеть_игроки:()=>network57?.latest().players||[],сеть_объекты:()=>network57?.latest().entities||[],
 сеть_ввод:(dx,dz,rotation=0)=>networkClient57().input(dx,dz,typeof rotation==='number'?rotation%360:rotation),
 сеть_изменить_мир:(put,remove=[],variables)=>networkClient57().world(put,remove,variables),
 сеть_переменные:()=>network57?.latest().variables??{},
 сеть_анимация:name=>networkClient57().animation(name),сеть_чат:text=>networkClient57().chat(text),
 сеть_действие:(name,target,data=null)=>networkClient57().action(name,target,data),
 сеть_отправь:(name,data)=>networkClient57().event(name,data),
 сеть_привяжи:networkBind57,сеть_отвяжи:(id,kind='игрок')=>networkBindings57.delete(kind+':'+id),
 сеть_снимок:()=>network57?.latest()||{tick:0,players:[],entities:[]}
}}
function networkDocs57(){return [
 ['сеть_создай_сервер','сеть_создай_сервер(порт=0, настройки={})','Асинхронная задача: запускает локальный сервер 127.0.0.1 в Studio, возвращает {host,port,url}. В HTML используйте внешний runtime.'],
 ['сеть_останови_сервер','сеть_останови_сервер()','Асинхронно останавливает локальный сервер Studio.'],
 ['сеть_подключись','сеть_подключись(url, комната, имя, токен="")','Подключение к ws(s)://host:port/liter. Результат приходит через события сеть_подключена/сеть_ошибка.'],
 ['сеть_отключись','сеть_отключись()','Явно покидает комнату и отменяет переподключение.'],
 ['сеть_состояние','сеть_состояние()','Словарь: статус, ид, комната, задержка (мс), тик, частота snapshot, ошибка.'],
 ['сеть_ид','сеть_ид()','Стабильный ID игрока или пусто.'],
 ['сеть_игроки','сеть_игроки()','Копия игроков текущего authoritative snapshot: id,name,x,y,z,rotation,animation,online,seq.'],
 ['сеть_изменить_мир','сеть_изменить_мир(объекты, удалить=[], переменные)','Только хост. Атомарно заменить именованные записи и удалить ID. Словарь переменных заменяется целиком, пропуск сохраняет старый. Да означает отправку, подтверждение в снимке.'],
 ['сеть_переменные','сеть_переменные()','Копия общего словаря хоста. До первого снимка пусто.'],
 ['сеть_объекты','сеть_объекты()','Копия общих объектов: id,kind,x,y,z,rotation,animation,properties.'],
 ['сеть_ввод','сеть_ввод(dx, dz, поворот=0)','Оси -1..1 и угол -360..360; сервер самостоятельно рассчитывает движение.'],
 ['сеть_анимация','сеть_анимация(имя)','Запрос разрешённой сервером анимации.'],
 ['сеть_чат','сеть_чат(текст)','Текст до 256 символов; сервер отправляет событие сеть_чат.'],
 ['сеть_действие','сеть_действие(имя, цель, данные=пусто)','Запрос действия, решение принимается сервером.'],
 ['сеть_отправь','сеть_отправь(имя, данные)','Отправить объявленное пользовательское событие с валидируемой схемой.'],
 ['сеть_привяжи','сеть_привяжи(id, объект, тип="игрок", анимации={})','Интерполирует позицию и yaw объекта из snapshot; тип игрок/объект, необязательный map сетевого имени на skeletal clip.'],
 ['сеть_отвяжи','сеть_отвяжи(id, тип="игрок")','Удалить локальную привязку.'],
 ['сеть_снимок','сеть_снимок()','Копия последнего authoritative {tick,players,entities}.']
 ].map(([n,s,d])=>({n,s,d,domain:'network'})).concat(roomDocs71())}


// The inspector may keep scalar values from the last frame. Do not retain
// entities, components, GUI controls or closures owned by the stopped game.
let stoppedObjects103=null;
function releaseGame103(hadRuntime){
 stoppedObjects103=null;
 if(!hadRuntime||!engine)return;
 if(!document.body.classList.contains('game-only')){
  const keys=['имя','тип','х','у','з','ширина','высота','глубина','поворот','наклон','крен','цвет','прозрачность','свечение','твердый','видимый','ресурс'];
  stoppedObjects103=engine.snapshot().map(o=>{
   const row={};
   for(const k of keys)if(['string','number','boolean'].includes(typeof o[k]))row[k]=o[k];
   try{row.components103=engine.api.компоненты(o.имя).join(', ')}catch{}
   return row;
  });
 }
 engine.reset();
}
function stop(keepAddons53=false){const hadRuntime=!!rt||running;closeCapabilities67();if(typeof hotResourceUndo62!=='undefined')hotResourceUndo62=null;closeNetwork57();if(keepAddons53!==true)closeAddonRuntime53();cancelScene28();if(typeof preview12!=='undefined')preview12.stop();running=false;cancelAnimationFrame(raf);rt?.dispose(err=>log((err.file||'')+' '+err.message,true));rt=null;if(document.pointerLockElement===scene)document.exitPointerLock();engine?.resetInput();engine?.disableStick();engine?.api.гуи_отмени_перетаскивание();engine?.stopAudio();stopGameClock63();engine?.api.замеры_gpu(false);engine?.stopTransientUI33();releaseGame103(hadRuntime);$('overlay').textContent='Нажмите «Запуск», затем кликните по сцене';status('Остановлено');$('stop').disabled=true}function err(e){stop();status('Ошибка');log('Ошибка в '+(e.file||activeScript||filename)+': '+e.message,true);let m=e.message.match(/^Строка (\d+):/);if(m&&!activeScript&&!code.value.includes('подключи ')){let n=+m[1],a=code.value.split('\n').slice(0,n-1).join('\n').length+(n>1?1:0);code.focus();code.setSelectionRange(a,a+(code.value.split('\n')[n-1]||'').length)}}
function addonFrameBootstrap53(){
 let initialized=false;
 addEventListener('message',event=>{
  if(initialized||event.source!==parent||event.ports.length!==1||typeof event.data?.source!=='string')return;
  initialized=true;const port=event.ports[0];let worker=null,url=null;
  try{url=URL.createObjectURL(new Blob([event.data.source],{type:'text/javascript'}));worker=new Worker(url);URL.revokeObjectURL(url);url=null;
   worker.onmessage=e=>port.postMessage(e.data);worker.onerror=e=>{port.postMessage({kind:'fatal',error:e.message||'Ошибка Worker'});worker.terminate()};
   port.onmessage=e=>{if(e.data?.kind==='close'){worker.terminate();port.close()}else worker.postMessage(e.data)};port.start()
  }catch(e){if(url)URL.revokeObjectURL(url);port.postMessage({kind:'fatal',error:e.message||String(e)});worker?.terminate()}
 },{once:true})
}
function addonWorkerBootstrap53(spec,install,literSource){
 'use strict';
 for(const n of ['Worker','SharedWorker','BroadcastChannel','WebTransport'])try{Object.defineProperty(self,n,{value:undefined,writable:false,configurable:false})}catch{}
 const send=self.postMessage.bind(self),handlers=new Map(),pending=new Map(),permissions=new Set(spec.permissions),expected=new Set(spec.names);
 let sequence=0,chain=Promise.resolve(),ready=false,rt=null,activeInvocation=null;
 const err=e=>String(e?.message||e).slice(0,1000);
 function register(name,fn){if(ready||!expected.has(name)||typeof fn!=='function'||handlers.has(name))throw Error('Необъявленная или повторная команда/инструмент: '+name);handlers.set(name,fn)}
 function capPermission(cap){if(cap==='liter.call')return 'runtime.call';if(cap==='event.emit')return 'runtime.events';if(cap==='log')return 'log';if(cap.startsWith('storage.'))return 'storage';if(['objects.find','objects.read'].includes(cap))return 'runtime.objects.read';if(['objects.create','objects.set','objects.delete'].includes(cap))return 'runtime.objects.write';if(['network.state','network.players','network.objects'].includes(cap))return 'runtime.network.read';if(['network.input','network.chat','network.action','network.event','network.animation'].includes(cap))return 'runtime.network.send';if(cap.startsWith('components.'))return 'runtime.components';if(cap.startsWith('resources.'))return 'runtime.resources';if(cap.startsWith('scenes.'))return 'runtime.scenes';return null}
 function request(cap,args){if(!permissions.has(capPermission(cap)))return Promise.reject(Error('Разрешение не выдано: '+cap));if(pending.size>=16)return Promise.reject(Error('Лимит RPC аддона'));
  const id='w'+(++sequence),invocation=activeInvocation;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});send({kind:'cap',id,cap,args,invocation})})
 }
 const sdk=Object.freeze({
  command:(name,fn)=>{if(spec.role!=='runtime'||!permissions.has('runtime.commands'))throw Error('Нет разрешения runtime.commands');register(name,fn)},
  tool:(name,fn)=>{if(spec.role!=='editor'||!permissions.has('editor.tools'))throw Error('Нет разрешения editor.tools');register(name,fn)},
  importer:(name,fn)=>{if(spec.role!=='editor'||!permissions.has('editor.import'))throw Error('Нет разрешения editor.import');register('import:'+name,fn)},
  exportProfile:(name,fn)=>{if(spec.role!=='editor'||!permissions.has('editor.profiles'))throw Error('Нет разрешения editor.profiles');register('profile:'+name,fn)},
  exporter:(name,fn)=>{if(spec.role!=='editor'||!permissions.has('editor.export'))throw Error('Нет разрешения editor.export');register('export:'+name,fn)},
  event:(name,fn)=>{if(spec.role!=='runtime'||!permissions.has('runtime.events'))throw Error('Нет разрешения runtime.events');register('event:'+name,fn)},
  activate:fn=>register('life:activate',fn),deactivate:fn=>register('life:deactivate',fn),dispose:fn=>register('life:dispose',fn),migrate:fn=>register('life:migrate',fn),
  emit:(name,args=[])=>request('event.emit',[name,args]),
  storageGet:(key,fallback=null)=>request('storage.get',[key,fallback]),storageSet:(key,value)=>request('storage.set',[key,value]),storageDelete:key=>request('storage.delete',[key]),storageKeys:()=>request('storage.keys',[]),storageVersion:()=>request('storage.version',[]),
  findObject:name=>request('objects.find',[name]),readObject:(h,fields=null)=>request('objects.read',[h,fields]),setObject:(h,patch)=>request('objects.set',[h,patch]),createObject:(name,type,config={})=>request('objects.create',[name,type,config]),deleteObject:h=>request('objects.delete',[h]),
  getComponent:(h,name)=>request('components.get',[h,name]),setComponent:(h,name,data)=>request('components.set',[h,name,data]),removeComponent:(h,name)=>request('components.remove',[h,name]),
  resources:(kind=null)=>request('resources.list',[kind]),resource:name=>request('resources.info',[name]),sceneResource:name=>request('resources.scene',[name]),scenes:()=>request('scenes.list',[]),currentScene:()=>request('scenes.current',[]),loadScene:(id,data=null)=>request('scenes.load',[id,data]),
  networkState:()=>request('network.state',[]),networkPlayers:()=>request('network.players',[]),networkObjects:()=>request('network.objects',[]),networkInput:(dx,dz,rotation=0)=>request('network.input',[dx,dz,rotation]),networkChat:text=>request('network.chat',[text]),networkAction:(name,target,data=null)=>request('network.action',[name,target,data]),networkEvent:(name,data)=>request('network.event',[name,data]),networkAnimation:name=>request('network.animation',[name]),
  callLiter:(name,args=[])=>request('liter.call',[name,args]),
  log:message=>request('log',[String(message)])
 });
 async function invokeLiter(fn,args){let value=rt.callExternal(fn,args);
  if(rt.isTask(value)){
   let last=performance.now();while(!value.готово){await new Promise(r=>setTimeout(r,8));const now=performance.now();rt.frame(Math.min(.05,Math.max(.001,(now-last)/1000)));last=now}
   if(value.состояние==='ошибка')throw Error(value.ошибка);if(value.состояние!=='выполнена')throw Error('Задача аддона отменена');return value.результат
  }return value
 }
 addEventListener('message',event=>{
  let m=event.data;
  if(m?.kind==='capResult'){
   let p=pending.get(m.id);if(p){pending.delete(m.id);m.ok?p.resolve(m.value):p.reject(Error(m.error))}return
  }
  if(m?.kind==='shutdown'&&ready){ready=false;chain=chain.then(async()=>{let errors=[];for(let name of ['deactivate','dispose']){let fn=handlers.get('life:'+name);if(fn)try{if(spec.language==='liter')await invokeLiter(fn,[m.reason||'']);else await fn(m.reason||'')}catch(e){errors.push(err(e))}}send({kind:'closed',errors})});return}
  if(m?.kind!=='invoke'||!ready||!Number.isSafeInteger(m.id)||!Array.isArray(m.args))return;
  chain=chain.then(async()=>{
   activeInvocation=m.id;
   try{let fn=handlers.get(m.name);if(!fn)throw Error('Нет зарегистрированной функции '+m.name);
    let result=spec.language==='liter'?await invokeLiter(fn,m.args):await fn(...m.args);
    send({kind:'result',id:m.id,ok:true,value:result===undefined?null:result})
   }catch(e){send({kind:'result',id:m.id,ok:false,error:err(e)})}finally{activeInvocation=null}
  }).catch(e=>send({kind:'fatal',error:err(e)}))
 });
 (async()=>{try{
  if(spec.language==='liter'){
   const task=(promise,label)=>rt.nativeTask(promise,null,label);let api={команда_аддона:sdk.command,инструмент_аддона:sdk.tool,импортёр_аддона:sdk.importer,экспортёр_аддона:sdk.exporter,профиль_экспорта_аддона:sdk.exportProfile,событие_аддона:sdk.event,активация_аддона:sdk.activate,деактивация_аддона:sdk.deactivate,освобождение_аддона:sdk.dispose,миграция_аддона:sdk.migrate,
    вызов_литера:(name,args=[])=>task(sdk.callLiter(name,args),'вызов Литера'),лог_аддона:s=>task(sdk.log(s),'лог'),
    вызови_событие_аддона:(name,args=[])=>task(sdk.emit(name,args),'событие'),получи_хранилище:(k,d=null)=>task(sdk.storageGet(k,d),'хранилище'),запиши_хранилище:(k,v)=>task(sdk.storageSet(k,v),'хранилище'),удали_из_хранилища:k=>task(sdk.storageDelete(k),'хранилище'),ключи_хранилища:()=>task(sdk.storageKeys(),'хранилище'),версия_хранилища:()=>task(sdk.storageVersion(),'хранилище'),
    найди_объект_аддона:n=>task(sdk.findObject(n),'объект'),свойства_объекта:(h,f=null)=>task(sdk.readObject(h,f),'объект'),измени_объект:(h,p)=>task(sdk.setObject(h,p),'объект'),создай_объект_аддона:(n,t,c={})=>task(sdk.createObject(n,t,c),'объект'),удали_объект_аддона:h=>task(sdk.deleteObject(h),'объект'),
    получи_компонент:(h,n)=>task(sdk.getComponent(h,n),'компонент'),запиши_компонент:(h,n,d)=>task(sdk.setComponent(h,n,d),'компонент'),убери_компонент_аддона:(h,n)=>task(sdk.removeComponent(h,n),'компонент'),
    ресурсы_аддона:(k=null)=>task(sdk.resources(k),'ресурсы'),ресурс_аддона:n=>task(sdk.resource(n),'ресурс'),локальный_ресурс_аддона:n=>task(sdk.sceneResource(n),'ресурс'),сцены_аддона:()=>task(sdk.scenes(),'сцены'),текущая_сцена_аддона:()=>task(sdk.currentScene(),'сцена'),загрузи_сцену_аддона:(n,d=null)=>task(sdk.loadScene(n,d),'сцена'),
    сеть_аддона:()=>task(sdk.networkState(),'сеть'),игроки_аддона:()=>task(sdk.networkPlayers(),'сеть'),объекты_сети_аддона:()=>task(sdk.networkObjects(),'сеть'),ввод_сети_аддона:(x,z,r=0)=>task(sdk.networkInput(x,z,r),'сеть'),чат_аддона:t=>task(sdk.networkChat(t),'сеть'),действие_сети_аддона:(n,t,d=null)=>task(sdk.networkAction(n,t,d),'сеть'),событие_сети_аддона:(n,d)=>task(sdk.networkEvent(n,d),'сеть'),анимация_сети_аддона:n=>task(sdk.networkAnimation(n),'сеть')};
   rt=Liter.runtime(api,{filename:spec.path,onError:e=>{throw e}});rt.start(Liter.compile(literSource))
  }else await install(sdk);
  const missing=[...expected].filter(n=>!handlers.has(n));if(missing.length)throw Error('Не зарегистрированы: '+missing.join(', '));ready=true;send({kind:'ready',names:[...handlers.keys()]})
 }catch(e){send({kind:'fatal',error:err(e)})}})()
}
function compilerSource53(){
 const start='const Liter=(()=>{',end="if(typeof module!=='undefined')module.exports=Liter;";
 for(let script of document.scripts){const s=script.textContent,i=s.indexOf(start),j=s.indexOf(end,i);if(i>=0&&j>i)return s.slice(i,j)}
 throw Error('Компилятор Литера не найден')
}
function addonHandlerNames55(manifest,role){return [...(role==='runtime'?manifest.commands:manifest.tools).map(c=>c.name),...(role==='runtime'?manifest.events||[]:[]).map(e=>'event:'+e.name),...(role==='editor'?manifest.importers||[]:[]).map(e=>'import:'+e.name),...(role==='editor'?manifest.exporters||[]:[]).map(e=>'export:'+e.name),...(role==='editor'?manifest.profiles||[]:[]).map(e=>'profile:'+e.name),...(manifest.lifecycle?.[role]||[]).map(n=>'life:'+n),...(manifest.storage?.migrate?['life:migrate']:[])]}
function workerSource53(manifest,entry,role){
 const spec={language:entry.language,path:manifest.entrypoints[role].path,role,permissions:manifest.permissions,names:addonHandlerNames55(manifest,role)};
 if(entry.language==='liter')return compilerSource53()+'\n('+addonWorkerBootstrap53.toString()+')('+JSON.stringify(spec)+',null,'+JSON.stringify(entry.code)+');';
 return '('+addonWorkerBootstrap53.toString()+')('+JSON.stringify(spec)+',async function(LiterAddon){\n"use strict";\n'+entry.code+'\n});'
}
class AddonSandbox53{
 constructor(manifest,entry,role,capability,options={}){
  this.manifest=manifest;this.role=role;this.capability=capability;this.timeout=options.timeout??3000;this.pending=new Map();this.sequence=0;this.capPending=0;this.capTimes=[];this.closed=false;this.started=false;this.ready=this.open(entry,options.startupTimeout??5000)
 }
 open(entry,startupTimeout){
  return new Promise((resolve,reject)=>{
   this.readyResolve=resolve;this.readyReject=reject;
   try{
    const source=workerSource53(this.manifest,entry,this.role),frame=this.frame=document.createElement('iframe');frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('aria-hidden','true');frame.hidden=true;frame.title='Изолированный аддон '+this.manifest.id;
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    const csp="default-src 'none'; script-src 'nonce-"+nonce+"'; worker-src blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
    frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="'+csp+'"><script nonce="'+nonce+'">('+addonFrameBootstrap53.toString()+')()<\/script>';
    const channel=new MessageChannel();this.port=channel.port1;this.port.onmessage=e=>this.message(e.data);this.port.onmessageerror=()=>this.close('Повреждённое сообщение аддона');this.port.start();
    frame.onload=()=>{if(this.closed)return;frame.onload=null;frame.contentWindow.postMessage({source},'*',[channel.port2])};
    this.startTimer=setTimeout(()=>this.close('Аддон не завершил инициализацию за '+startupTimeout+' мс'),startupTimeout);document.body.append(frame)
   }catch(e){this.close(e.message||String(e))}
  })
 }
 message(m){
  if(this.closed||!m||typeof m!=='object')return;
  if(m.kind==='closed'){if(Array.isArray(m.errors))for(let e of m.errors.slice(0,4))log('Деактивация '+this.manifest.id+': '+String(e).slice(0,500),true);this.close(this.closeReason55||'Аддон освобождён');return}
  if(m.kind==='fatal'){this.close('Аддон '+this.manifest.id+': '+String(m.error).slice(0,1000));return}
  if(m.kind==='ready'){
   if(this.started)return;try{const list=LiterAddonContract.data(m.names),expected=addonHandlerNames55(this.manifest,this.role);if(!Array.isArray(list)||list.length!==expected.length||expected.some(n=>!list.includes(n)))throw Error('Регистрация аддона не совпадает с manifest');clearTimeout(this.startTimer);this.started=true;this.readyResolve(this)}catch(e){this.close(e.message)}return
  }
  if(m.kind==='result'){
   const p=this.pending.get(m.id);if(!p)return;this.pending.delete(m.id);clearTimeout(p.timer);if(p.cancelled)return;
   try{if(m.ok!==true)throw Error(String(m.error||'Ошибка аддона').slice(0,1000));p.resolve(LiterAddonContract.data(m.value))}catch(e){p.reject(e)}return
  }
  if(m.kind==='cap')this.handleCapability(m)
 }
 async handleCapability(m){
  if(this.closed)return;const id=m.id;if(typeof id!=='string'||!/^w[0-9]{1,12}$/.test(id))return;
  const now=performance.now();this.capTimes=this.capTimes.filter(t=>now-t<10000);this.capTimes.push(now);if(this.capTimes.length>128||this.capPending>=16){this.close('Превышен лимит запросов аддона');return}
  this.capPending++;try{
   let cap=m.cap,permission=permissionForAddon55(cap);if(this.closing55&&permission!=='storage'&&permission!=='log'||!permission||!this.manifest.permissions.includes(permission)||permission.startsWith('runtime.')&&this.role!=='runtime')throw Error('Разрешение не выдано: '+String(cap));
   const args=LiterAddonContract.data(m.args);if(!Array.isArray(args))throw Error('Некорректный запрос');
   if(m.invocation!==null&&m.invocation!==undefined&&(!this.pending.has(m.invocation)||this.pending.get(m.invocation).cancelled))throw Error('Вызов уже отменён');
   const value=await this.capability(cap,args,this,m.invocation);
   if(!this.closed)this.port.postMessage({kind:'capResult',id,ok:true,value:LiterAddonContract.data(value??null)})
  }catch(e){if(!this.closed)this.port.postMessage({kind:'capResult',id,ok:false,error:String(e.message||e).slice(0,1000)})}finally{this.capPending--}
 }
 request(name,args){
  if(this.closed||this.closing55||!this.started)throw Error('Аддон не готов');if(this.pending.size>=32)throw Error('Лимит 32 запросов');
  args=LiterAddonContract.data(args);let id=++this.sequence,record;
  const promise=new Promise((resolve,reject)=>{const timer=setTimeout(()=>this.close('Аддон '+this.manifest.id+' превысил время вызова '+name),this.timeout);record={resolve,reject,timer};this.pending.set(id,record);try{this.port.postMessage({kind:'invoke',id,name,args})}catch(e){clearTimeout(timer);this.pending.delete(id);reject(e)}});
  return {id,promise,cancel:()=>{let p=this.pending.get(id);if(!p||p.cancelled)return false;p.cancelled=true;p.reject(Error('Вызов отменён'));return true}}
 }
 shutdown(reason='Аддон остановлен'){
  if(this.closed)return Promise.resolve();if(this.closing55)return this.shutdown55;
  const life=this.manifest.lifecycle?.[this.role]||[];if(!this.started||!life.some(n=>n==='deactivate'||n==='dispose')){this.close(reason);return Promise.resolve()}
  this.closing55=true;this.closeReason55=reason;for(let p of this.pending.values()){clearTimeout(p.timer);p.reject(Error(reason))}this.pending.clear();
  this.shutdown55=new Promise(resolve=>{this.shutdownResolve55=resolve;this.shutdownTimer55=setTimeout(()=>this.close(reason+' (лимит завершения)'),1000);try{this.port.postMessage({kind:'shutdown',reason})}catch{this.close(reason)}});return this.shutdown55
 }
 close(reason='Аддон остановлен'){
  if(this.closed)return;this.closed=true;clearTimeout(this.startTimer);clearTimeout(this.shutdownTimer55);try{this.port?.postMessage({kind:'close'});this.port?.close()}catch{}this.frame?.remove();
  const error=new Error(reason);if(!this.started)this.readyReject?.(error);for(let p of this.pending.values()){clearTimeout(p.timer);p.reject(error)}this.pending.clear();try{this.onClose55?.()}catch{}this.shutdownResolve55?.()
 }
}




let addonApprovalOwner53=null,addonApprovals53=new Map(),addonEditorOwner53=null;
const addonEditorWorkers53=new Map(),addonRun53={token:0,prepared:false,initializing:false,workers:new Map(),namespaces:Object.create(null),exports:new Map()};

let addonClosing55=Promise.resolve(),editorClosing55=Promise.resolve();
const exportedStore55=new Map();
function storageId55(owner=projectExtra10){if(!owner.storageId55){owner.storageId55=typeof crypto.randomUUID==='function'?crypto.randomUUID():newId10();if(!document.body.classList.contains('game-only'))changed()}return owner.storageId55}
function storageData55(value){const out=LiterAddonContract.data(value);if(!out||typeof out!=='object'||Array.isArray(out))throw Error('Хранилище аддона должно быть словарём');return out}
function validateStoreRecord55(record){if(!record||!Number.isInteger(record.version)||record.version<1||record.version>1000)throw Error('Некорректная версия хранилища аддона');return {version:record.version,data:storageData55(record.data)}}
function validateAddonStorage55(storage,lock=null){
 if(!storage||typeof storage!=='object'||Array.isArray(storage)||Object.keys(storage).length>32)throw Error('Некорректные пространства хранилищ аддонов');
 let bytes=0;for(let [id,scopes] of Object.entries(storage)){if(!LiterAddonContract.packageId(id)||lock&&!Object.hasOwn(lock,id)||!scopes||typeof scopes!=='object'||Array.isArray(scopes))throw Error('Неизвестное пространство хранилища аддона');for(let [role,record] of Object.entries(scopes)){if(!['runtime','editor'].includes(role))throw Error('Некорректная область хранилища');bytes+=JSON.stringify(validateStoreRecord55(record)).length}}
 if(bytes>4*1024*1024)throw Error('Хранилища аддонов превышают 4 МБ');return bytes
}
function addonStorageKey55(w){return 'liter.addon55.'+storageId55(w.storageOwner55)+'.'+w.manifest.id+'.'+w.role}
function readAddonStore55(w){
 if(w.previewStore55)return w.previewStore55.record?validateStoreRecord55(w.previewStore55.record):null;
 if(w.storageOwner55!==projectExtra10)throw Error('Проект хранилища закрыт');
 if(document.body.classList.contains('game-only')){
  const key=addonStorageKey55(w);if(exportedStore55.has(key))return validateStoreRecord55(exportedStore55.get(key));
  let raw;try{raw=localStorage.getItem(key)}catch{}if(!raw)return null;let record=validateStoreRecord55(JSON.parse(raw));exportedStore55.set(key,record);return validateStoreRecord55(record)
 }
 const record=projectExtra10.addonStorage55?.[w.manifest.id]?.[w.role];return record?validateStoreRecord55(record):null
}
function writeAddonStore55(w,record){
 record=validateStoreRecord55(record);
 if(w.previewStore55){w.previewStore55.record=record;return}
 if(w.storageOwner55!==projectExtra10)throw Error('Проект хранилища закрыт');
 if(document.body.classList.contains('game-only')){
  const key=addonStorageKey55(w);exportedStore55.set(key,record);try{localStorage.setItem(key,JSON.stringify(record))}catch{if(!w.storageWarn55){w.storageWarn55=true;log('Аддон '+w.manifest.id+': хранилище доступно только в текущем сеансе')}}
  return
 }
 const all={...(projectExtra10.addonStorage55||{}),[w.manifest.id]:{...(projectExtra10.addonStorage55?.[w.manifest.id]||{}),[w.role]:record}};
 validateAddonStorage55(all,addonLock53());projectExtra10.addonStorage55=all;changed()
}
function storeKey55(key){if(typeof key!=='string'||!key||key.length>100||['__proto__','constructor','prototype'].includes(key))throw Error('Недопустимый ключ хранилища');return key}
async function storageCapability55(cap,args,w){
 if(!w.storageReady55||!w.manifest.storage)throw Error('Хранилище ещё не активировано');
 let record=readAddonStore55(w);if(!record)throw Error('Хранилище не найдено');
 if(cap==='storage.get'){if(args.length!==2)throw Error('storage.get: ключ и default');let key=storeKey55(args[0]);return Object.hasOwn(record.data,key)?record.data[key]:args[1]}
 if(cap==='storage.keys'){if(args.length)throw Error('storage.keys без аргументов');return Object.keys(record.data)}
 if(cap==='storage.version'){if(args.length)throw Error('storage.version без аргументов');return record.version}
 if(cap==='storage.set'){if(args.length!==2)throw Error('storage.set: ключ и значение');let key=storeKey55(args[0]);record.data[key]=LiterAddonContract.data(args[1]);writeAddonStore55(w,record);return true}
 if(cap==='storage.delete'){if(args.length!==1)throw Error('storage.delete: ключ');let key=storeKey55(args[0]),had=Object.hasOwn(record.data,key);if(had){delete record.data[key];writeAddonStore55(w,record)}return had}
 throw Error('Неизвестная операция хранилища')
}
async function prepareAddon55(w,preview=false){
 w.storageOwner55=projectExtra10;if(preview)w.previewStore55={record:null};
 const schema=w.manifest.storage;if(schema){
  let previous=readAddonStore55(w);
  if(!previous)writeAddonStore55(w,{version:schema.version,data:schema.defaults});
  else if(previous.version!==schema.version){if(!schema.migrate)throw Error('Нужна миграция хранилища '+previous.version+' → '+schema.version);
   let migrated=await w.request('life:migrate',[previous.version,schema.version,previous.data]).promise;writeAddonStore55(w,{version:schema.version,data:storageData55(migrated)})
  }
  w.storageReady55=true
 }
 if(w.manifest.lifecycle?.[w.role]?.includes('activate'))await w.request('life:activate',[]).promise;
}
function addonEventDispatch55(key,args){
 if(!addonRun53.workers.size)return;
 for(let w of addonRun53.workers.values()){
  if(w.closed||w.closing55||!w.started)continue;const matches=(w.manifest.events||[]).filter(e=>e.event===key);if(!matches.length)continue;
  let payload;try{payload=LiterAddonContract.data({событие:key,аргументы:args})}catch(e){log('Аддон '+w.manifest.id+': событие содержит непередаваемые данные');continue}
  for(let e of matches)try{let r=w.request('event:'+e.name,[payload]);r.promise.catch(error=>{if(!w.closed&&!w.closing55)log('Событие аддона '+w.manifest.id+': '+error.message,true)})}catch(error){if(!w.eventWarn55){w.eventWarn55=true;log('Аддон '+w.manifest.id+': очередь событий переполнена',true)}}
 }
}
function emitAddonEvent55(args,w){
 if(args.length!==2||!LiterAddonContract.identifier(args[0])||!Array.isArray(args[1])||!rt||!running)throw Error('Недопустимое событие аддона');
 rt.event('событие:'+w.manifest.namespace+'.'+args[0],...LiterAddonContract.data(args[1]));return true
}



function permissionForAddon55(cap){
 if(cap==='liter.call')return 'runtime.call';if(cap==='event.emit')return 'runtime.events';if(cap==='log')return 'log';if(typeof cap!=='string')return null;
 if(cap.startsWith('storage.'))return 'storage';if(['objects.find','objects.read'].includes(cap))return 'runtime.objects.read';
 if(['objects.create','objects.set','objects.delete'].includes(cap))return 'runtime.objects.write';
 if(['network.state','network.players','network.objects'].includes(cap))return 'runtime.network.read';if(['network.input','network.chat','network.action','network.event','network.animation'].includes(cap))return 'runtime.network.send';if(cap.startsWith('components.'))return 'runtime.components';if(cap.startsWith('resources.'))return 'runtime.resources';if(cap.startsWith('scenes.'))return 'runtime.scenes';return null
}
const addonObjectFields55=new Set(['имя','тип','х','у','з','ширина','высота','глубина','поворот','наклон','крен','цвет','видимый','твердый']);
let addonSceneEpoch55=0;
function liveAddonObject55(record){try{return engine?.api.есть(record.name)&&engine.api.объект(record.name)===record.ref}catch{return false}}
function addonHandle55(w,object){
 w.handles55??=new Map();w.handleReverse55??=new WeakMap();let prior=w.handleReverse55.get(object);
 if(prior&&w.handles55.get(prior)?.epoch===addonSceneEpoch55)return prior;
 if(w.handles55.size>=256)throw Error('Лимит 256 handles аддона');
 const token=typeof crypto.randomUUID==='function'?crypto.randomUUID():newId10(),name=object===engine.api.объект('игрок')?'игрок':object.имя;if(typeof name!=='string'||!name)throw Error('Объект не имеет стабильного имени');
 w.handles55.set(token,{name,ref:object,epoch:addonSceneEpoch55});w.handleReverse55.set(object,token);return token
}
function checkedAddonHandle55(w,token){if(typeof token!=='string'||token.length>80)throw Error('Некорректный handle');let record=w.handles55?.get(token);
 if(!record||record.epoch!==addonSceneEpoch55||!liveAddonObject55(record)){w.handles55?.delete(token);throw Error('Устаревший или чужой handle объекта')}return record
}
function invalidateAddonHandles55(){addonSceneEpoch55++;for(let w of addonRun53.workers.values()){w.handles55?.clear();w.handleReverse55=new WeakMap()}}
function objectPatch55(object,patch){
 if(!object.тип)throw Error('Камеры доступны через handle только для чтения');patch=LiterAddonContract.data(patch);if(!patch||typeof patch!=='object'||Array.isArray(patch))throw Error('Патч объекта — словарь');
 for(let [k,v] of Object.entries(patch)){if(!addonObjectFields55.has(k)||['имя','тип'].includes(k))throw Error('Свойство недоступно для записи: '+k);
  if(k==='цвет'){if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error('Цвет SDK: #RRGGBB')}
  else if(['видимый','твердый'].includes(k)){if(typeof v!=='boolean')throw Error('Ожидалась логика '+k)}
  else if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>1000000||['ширина','высота','глубина'].includes(k)&&(v<.001||v>1000))throw Error('Недопустимое число '+k)
 }
 const a=engine.api,has=k=>Object.hasOwn(patch,k),value=k=>has(k)?patch[k]:object[k];
 if(['х','у','з'].some(has))a.позиция(object,value('х'),value('у'),value('з'));
 if(['ширина','высота','глубина'].some(has))a.размер(object,value('ширина'),value('высота'),value('глубина'));
 if(['поворот','наклон','крен'].some(has))a.вращай(object,value('поворот')-object.поворот,value('наклон')-object.наклон,value('крен')-object.крен);
 if(has('цвет'))a.крась(object,patch.цвет);if(has('видимый'))a.видимость(object,patch.видимый);if(has('твердый'))a.твердый(object,patch.твердый);return true
}
function addonComponent55(w,name){let component=w.manifest.components?.find(c=>c.name===name);if(!component)throw Error('Необъявленный компонент аддона '+name);return {definition:component,key:w.manifest.namespace+'.'+name}}
function componentForGame55(full){if(typeof full!=='string')throw Error('Нужно полное имя компонента');for(let w of addonRun53.workers.values())if(!w.closed)for(let c of w.manifest.components||[])if(w.manifest.namespace+'.'+c.name===full)return {w,c,key:full};throw Error('Нет зарегистрированного компонента '+full)}
function gameAddonComponent55(object,full,data=undefined){const {c,key}=componentForGame55(full);return data===undefined?engine.api.компонент(object,key):engine.api.компонент(object,key,LiterAddonContract.componentData(c,data))}
function gameAddonComponents55(){let out=[];for(let w of addonRun53.workers.values())if(!w.closed)for(let c of w.manifest.components||[])out.push({имя:w.manifest.namespace+'.'+c.name,поля:c.fields,описание:c.description});return LiterAddonContract.data(out)}
function cleanupAddonObjects55(w){
 for(let row of w.ownedComponents55||[])if(liveAddonObject55(row))try{engine.api.убери_компонент(row.ref,row.key)}catch{}
 for(let row of w.ownedObjects55||[])if(liveAddonObject55(row))try{engine.api.удали(row.ref)}catch{}
 w.ownedComponents55=[];w.ownedObjects55=[];w.handles55?.clear();w.handleReverse55=new WeakMap()
}
function addonObjectCapability55(cap,args,w){
 if(!running||!rt||w.closing55)throw Error('Игровые объекты доступны только в запущенной сцене');const a=engine.api;
 if(cap==='objects.find'){if(args.length!==1||typeof args[0]!=='string'||args[0].length>200)throw Error('Нужно имя объекта');if(!a.есть(args[0]))return null;return addonHandle55(w,a.объект(args[0]))}
 if(cap==='objects.create'){
  if(args.length!==3||!LiterAddonContract.identifier(args[0])||!['куб','шар','цилиндр'].includes(args[1])||!args[2]||typeof args[2]!=='object'||Array.isArray(args[2]))throw Error('Создание: имя, тип и настройки');
  let cfg=args[2],name='@addon:'+w.manifest.id+':'+args[0];if(a.есть(name))throw Error('Имя объекта аддона занято');
  let object=args[1]==='куб'?a.куб(name,0,0,0,1,1,1,'#ffffff'):args[1]==='шар'?a.шар(name,0,0,0,1,'#ffffff'):a.цилиндр(name,0,0,0,1,1,'#ffffff');
  try{objectPatch55(object,cfg);let token=addonHandle55(w,object);w.ownedObjects55??=[];w.ownedObjects55.push({name,ref:object});return token}catch(e){a.удали(object);throw e}
 }
 const record=checkedAddonHandle55(w,args[0]),object=record.ref;
 if(cap==='objects.read'){if(args.length!==2||args[1]!==null&&!Array.isArray(args[1]))throw Error('Нужен список полей или пусто');let names=args[1]??[...addonObjectFields55],out=Object.create(null);if(names.length>addonObjectFields55.size||names.some(k=>!addonObjectFields55.has(k)))throw Error('Недоступное поле объекта');for(let k of names)out[k]=k==='имя'?record.name:object[k]??null;return out}
 if(cap==='objects.set'){if(args.length!==2)throw Error('Нужен патч объекта');return objectPatch55(object,args[1])}
 if(cap==='objects.delete'){if(args.length!==1||!(w.ownedObjects55||[]).some(r=>r.ref===object))throw Error('Аддон может удалять только собственные объекты');w.ownedObjects55=w.ownedObjects55.filter(r=>r.ref!==object);w.handles55.delete(args[0]);return a.удали(object)}
 if(cap.startsWith('components.')){
  const {definition,key}=addonComponent55(w,args[1]);
  if(cap==='components.get'){if(args.length!==2)throw Error('Нужно имя компонента');return a.компонент(object,key)}
  if(cap==='components.set'){if(args.length!==3)throw Error('Нужны данные компонента');let data=LiterAddonContract.componentData(definition,args[2]),value=a.компонент(object,key,data);w.ownedComponents55??=[];if(!w.ownedComponents55.some(r=>r.ref===object&&r.key===key))w.ownedComponents55.push({...record,key});return value}
  if(cap==='components.remove'){if(args.length!==2)throw Error('Нужно имя компонента');w.ownedComponents55=(w.ownedComponents55||[]).filter(r=>!(r.ref===object&&r.key===key));return a.убери_компонент(object,key)}
 }
 throw Error('Неизвестная операция объекта')
}
function addonResourcesCapability55(cap,args){
 if(!running||!rt)throw Error('Ресурсы доступны только в игре');
 if(cap==='resources.list'){if(args.length!==1||args[0]!==null&&!['model','image','audio','font'].includes(args[0]))throw Error('Некорректный тип ресурса');return [...LiterAssets.values()].filter(a=>!args[0]||a.kind===args[0]).slice(0,256).map(a=>({имя:a.name,тип:a.kind,размер:a.data.length}))}
 if(cap==='resources.info'){if(args.length!==1||typeof args[0]!=='string')throw Error('Нужно имя ресурса');let a=LiterAssets.get(args[0]);return a?{имя:a.name,тип:a.kind,размер:a.data.length}:null}
 if(cap==='resources.scene'){if(args.length!==1||typeof args[0]!=='string')throw Error('Нужно локальное имя');return engine.api.ресурс_сцены(args[0])}
 throw Error('Неизвестная операция ресурса')
}
function addonScenesCapability55(cap,args){
 if(!running||!rt)throw Error('Сцены доступны только в игре');
 if(cap==='scenes.current'){if(args.length)throw Error('Без аргументов');return engine.api.текущая_сцена()}
 if(cap==='scenes.list'){if(args.length)throw Error('Без аргументов');return sceneEntries28().map(s=>({id:s.id,имя:String(s.name||''),скрипт:String(s.script||'')}))}
 if(cap==='scenes.load'){if(args.length!==2||typeof args[0]!=='string')throw Error('Нужен ID сцены');return engine.api.перейти_в_сцену(args[0],args[1])}
 throw Error('Неизвестная операция сцены')
}


function addonLock53(){return projectExtra10.addonLock||Object.create(null)}
function normalizeAddonRow53(id,row,checkEngine=true){
 if(!LiterAddonContract.packageId(id)||!row||!['resources','code'].includes(row.kind)||typeof row.version!=='string'||!LiterAddonContract.versionOk(row.version,row.version)||typeof row.sha256!=='string'||!/^[a-f0-9]{64}$/i.test(row.sha256)||!Array.isArray(row.assets)||row.assets.length>256||row.assets.some(n=>typeof n!=='string'||!n.startsWith(id+'/')||n.length>200)||new Set(row.assets).size!==row.assets.length||!row.exports||typeof row.exports!=='object')throw Error('Некорректная запись аддона '+id);
 if(Object.entries(row.exports).some(([k,v])=>!['windows','web','android'].includes(k)||typeof v!=='boolean'))throw Error('Некорректный экспорт аддона');
 if(row.kind==='resources'){let manifest=row.manifest?LiterAddonContract.manifest(row.manifest,checkEngine?ENGINE_VERSION53:undefined):null;if(manifest&&(manifest.id!==id||manifest.version!==row.version||Object.keys(manifest.entrypoints).length))throw Error('Некорректный manifest ресурса');return {...row,manifest}}
 const manifest=LiterAddonContract.manifest(row.manifest,checkEngine?ENGINE_VERSION53:undefined),sources=LiterAddonContract.sources(manifest,row.sources);if(manifest.id!==id||manifest.version!==row.version||!Object.keys(manifest.entrypoints).length||typeof row.enabled!=='boolean'||(Object.keys(manifest.exports).length!==Object.keys(row.exports).length||Object.entries(manifest.exports).some(([k,v])=>row.exports[k]!==v)))throw Error('Несогласованный manifest аддона '+id);
 return {...row,manifest,sources}
}
function validateAddonLock53(lock,assets=null,checkEngine=true){
 if(!lock||typeof lock!=='object'||Array.isArray(lock)||Object.keys(lock).length>32)throw Error('Некорректный список аддонов');
 let rows=Object.create(null),names=new Set(),length=0;
 for(let [id,row] of Object.entries(lock)){let normalized=normalizeAddonRow53(id,row,checkEngine&&row.kind==='code'&&row.enabled);rows[id]=normalized;if(normalized.kind==='code'){
   if(normalized.enabled){if(names.has(normalized.manifest.namespace))throw Error('Повторное пространство имён аддона: '+normalized.manifest.namespace);names.add(normalized.manifest.namespace)}
   if(assets&&normalized.assets.some(n=>!assets.has(n)))throw Error('Отсутствует ресурс аддона '+id);
  }length+=JSON.stringify(row).length}
 LiterAddonContract.ordered(rows);if(length>8*1024*1024)throw Error('Код аддонов превышает лимит 8 МБ');return length
}
function approvalOwner53(){if(addonApprovalOwner53!==projectExtra10){addonApprovalOwner53=projectExtra10;addonApprovals53.clear()}}
function addonFingerprint53(row){return JSON.stringify([row.manifest,row.sources,row.sha256])}
function isAddonApproved53(id,row){approvalOwner53();return addonApprovals53.get(id)===addonFingerprint53(normalizeAddonRow53(id,row,false))}
function approveAddon53(id,row,ask=true){approvalOwner53();if(isAddonApproved53(id,row))return true;
 const m=row.manifest;if(ask&&!confirm('Разрешить изолированный аддон «'+m.name+'» ('+id+' '+m.version+')?\nРазрешения: '+(m.permissions.join(', ')||'нет')+'\nКод выполняется в отдельном Worker.'))return false;
 addonApprovals53.set(id,addonFingerprint53(normalizeAddonRow53(id,row,false)));return true
}
function namespaceAllowed53(n,used=new Set()){if(used.has(n)||Object.hasOwn(engine?.api||{},n)||Liter.languageDocs.some(d=>d.n===n)||(engine?.docs||[]).some(d=>d.n===n)||networkDocs57().some(d=>d.n===n)||gameClockDocs63().some(d=>d.n===n)||yandexDocs63().some(d=>d.n===n)||archiveDocs67().some(d=>d.n===n)||capabilitiesDocs67().some(d=>d.n===n)||['да','нет','пусто','пи','дельта','экспорт_для_аддона','компонент_аддона','компоненты_аддонов'].includes(n))throw Error('Пространство имён занято: '+n);used.add(n)}
function addonDocs53(){
 const docs=[{n:'экспорт_для_аддона',s:'экспорт_для_аддона(имя, функция)',d:'Явно разрешить аддонам с runtime.call вызвать функцию текущего сценария.',domain:'language'},{n:'компонент_аддона',s:'компонент_аддона(объект, полное_имя, данные?)',d:'Создать или получить компонент по схеме активного аддона; данные и default проверяются.',domain:'addon'},{n:'компоненты_аддонов',s:'компоненты_аддонов()',d:'Схемы компонентов активных аддонов.',domain:'addon'}];
 try{for(let [id,row] of Object.entries(addonLock53()))if(row.kind==='code'&&row.enabled){let m=normalizeAddonRow53(id,row,false).manifest;if(!m.entrypoints.runtime||!LiterAddonContract.versionOk(ENGINE_VERSION53,m.engine))continue;let members=m.commands.map(c=>({n:c.name,s:m.namespace+'.'+c.name+'('+c.params.map(p=>p.name+': '+p.type+(Object.hasOwn(p,'default')?' = '+JSON.stringify(p.default):'')).join(', ')+') → задача '+c.returns,d:c.description+' Асинхронно; ожидай(…).',kind:'api',domain:'addon',contract:{owner:'addon',namespace:m.namespace,parameters:c.params,returns:'задача '+c.returns,addonVersion:m.version}}));
   docs.push({n:m.namespace,s:m.namespace,d:'Пространство команд '+m.name,kind:'namespace',members,domain:'addon'},...members.map(c=>({...c,n:m.namespace+'.'+c.n})))
 }}catch{}return docs
}
function closeAddonRuntime53(reason='Игра остановлена'){
 addonRun53.token++;addonRun53.prepared=false;addonRun53.initializing=false;for(let w of addonRun53.workers.values())cleanupAddonObjects55(w);addonClosing55=Promise.allSettled([addonClosing55,...[...addonRun53.workers.values()].map(w=>w.shutdown(reason))]).then(()=>undefined);addonRun53.workers.clear();addonRun53.namespaces=Object.create(null);addonRun53.exports.clear()
}
function closeEditorAddons53(reason='Проект закрыт'){editorClosing55=Promise.allSettled([editorClosing55,...[...addonEditorWorkers53.values()].map(w=>w.shutdown(reason))]).then(()=>undefined);addonEditorWorkers53.clear();addonEditorOwner53=null;return editorClosing55}
function addonRuntimeRows53(){return Object.entries(addonLock53()).filter(([,r])=>r.kind==='code'&&r.enabled&&r.manifest?.entrypoints?.runtime)}
function exportToAddon53(name,fn){if(!LiterAddonContract.identifier(name)||typeof fn!=='function')throw Error('Некорректный экспорт функции Литера');if(addonRun53.exports.has(name))throw Error('Экспорт уже зарегистрирован: '+name);addonRun53.exports.set(name,fn);return name}
function addonNetworkCapability57(cap,args){
 if(!running||!rt)throw Error('Сеть доступна в запущенной игре');const c=network57;
 if(['network.state','network.players','network.objects'].includes(cap)){if(args.length)throw Error('Без аргументов');return cap==='network.state'?networkState57():cap==='network.players'?c?.latest().players||[]:c?.latest().entities||[]}
 if(!c||c.status!=='connected')return false;
 const expected={'network.input':3,'network.chat':1,'network.action':3,'network.event':2,'network.animation':1};if(args.length!==expected[cap])throw Error('Неверные аргументы сети');
 if(cap==='network.input')return c.input(...args);if(cap==='network.chat')return c.chat(...args);if(cap==='network.action')return c.action(...args);if(cap==='network.event')return c.event(...args);if(cap==='network.animation')return c.animation(...args);throw Error('Неизвестная операция сети')
}
async function addonRuntimeCapability53(cap,args,sandbox){if(cap.startsWith('network.'))return addonNetworkCapability57(cap,args);
 if(cap.startsWith('storage.'))return storageCapability55(cap,args,sandbox);if(cap==='event.emit')return emitAddonEvent55(args,sandbox);if(cap.startsWith('objects.')||cap.startsWith('components.'))return addonObjectCapability55(cap,args,sandbox);if(cap.startsWith('resources.'))return addonResourcesCapability55(cap,args);if(cap.startsWith('scenes.'))return addonScenesCapability55(cap,args);
 if(cap==='log'){if(args.length!==1||typeof args[0]!=='string')throw Error('Ожидается строка лога');log('Аддон '+sandbox.manifest.id+': '+args[0].slice(0,2000));return null}
 if(cap!=='liter.call'||args.length!==2||!LiterAddonContract.identifier(args[0])||!Array.isArray(args[1]))throw Error('Недопустимый запрос Литера');
 const owner=rt,fn=addonRun53.exports.get(args[0]);if(!owner||!fn||!running&& !addonRun53.prepared)throw Error('Функция Литера не экспортирована: '+args[0]);
 let value=owner.callExternal(fn,args[1]);if(owner.isTask(value)){
  while(!value.готово){if(rt!==owner||sandbox.closed)throw Error('Сценарий закрыт');await new Promise(r=>setTimeout(r,8))}
  if(value.состояние==='ошибка')throw Error(value.ошибка);if(value.состояние!=='выполнена')throw Error('Задача Литера отменена');value=value.результат
 }return LiterAddonContract.data(value??null)
}
function runtimeBuiltins53(){startCapabilities67();if(typeof hotResourceUndo62!=='undefined')hotResourceUndo62=null;addonRun53.exports.clear();invalidateAddonHandles55();releaseBindings75();return {...engine.api,...networkApi57(),...gameClockApi63(),...yandexApi63(),...archiveApi67(),...capabilitiesApi67(),...addonRun53.namespaces,экспорт_для_аддона:exportToAddon53,компонент_аддона:gameAddonComponent55,компоненты_аддонов:gameAddonComponents55}}
async function runWithAddons53(){
 if(addonRun53.initializing)return false;stop();const token=++addonRun53.token;addonRun53.initializing=true;
 const game=document.body.classList.contains('game-only'),lock=addonLock53(),used=new Set(),rows=Object.create(null);let stage=false,currentId=null;
 try{await addonClosing55;if(token!==addonRun53.token)throw Error('Запуск отменён');
  validateAddonLock53(lock,new Map(LiterAssets),false);for(let [id,row] of Object.entries(lock)){currentId=id;rows[id]=normalizeAddonRow53(id,row,row.kind==='code'&&row.enabled)}
  const order=LiterAddonContract.ordered(rows).filter(id=>rows[id].kind==='code'&&rows[id].enabled&&rows[id].manifest.entrypoints.runtime);
  for(const id of order){currentId=id;let row=rows[id];namespaceAllowed53(row.manifest.namespace,used);if(!game&&!approveAddon53(id,row,true))throw Error('Аддон не разрешён: '+id)}
  if(!game){workspaceBusy12=true;stage=true;await workspaceStage12('Инициализация аддонов',0,order.length)}
  else {status('Инициализация аддонов');$('overlay').textContent='Загрузка игровых аддонов…'}
  for(let i=0;i<order.length;i++){let id=order[i],row=rows[id];currentId=id;if(token!==addonRun53.token)throw Error('Запуск отменён');
   if(stage)await workspaceStage12('Аддон: '+row.manifest.name,i,order.length);
   let w=new AddonSandbox53(row.manifest,row.sources.runtime,'runtime',addonRuntimeCapability53);w.onClose55=()=>cleanupAddonObjects55(w);addonRun53.workers.set(id,w);await w.ready;await prepareAddon55(w);if(token!==addonRun53.token){w.close();throw Error('Запуск отменён')}
   const ns=Object.create(null);
   for(let c of row.manifest.commands)ns[c.name]=(...args)=>{const owner=rt;if(!owner||w.closed)throw Error('Аддон не готов: '+id);let request=w.request(c.name,LiterAddonContract.args(c,args));return owner.nativeTask(request.promise.then(v=>LiterAddonContract.result(c,v)),request.cancel,id+'.'+c.name)};
   addonRun53.namespaces[row.manifest.namespace]=Object.freeze(ns)
  }
  if(token!==addonRun53.token)throw Error('Запуск отменён');if(stage){workspaceEnd12();workspaceBusy12=false;stage=false}
  addonRun53.initializing=false;addonRun53.prepared=true;run();return running
 }catch(e){if(token===addonRun53.token){closeAddonRuntime53();status('Ошибка аддона');log(e.message,true);$('overlay').textContent=e.message;if(stage){workspaceEnd12();workspaceBusy12=false;stage=false}if(!game)showAddonFailure54(currentId,e.message)}return false}
 finally{if(stage){workspaceEnd12();workspaceBusy12=false}}
}
function addonExportLock53(lock,target){
 if(!lock)return null;const platforms=target==='kit'?['windows','android']:[target==='win'?'windows':target==='yandex'?'web':target],rows=Object.create(null);
 for(const [id,value] of Object.entries(lock)){
  const row=normalizeAddonRow53(id,value,value.kind==='code'&&value.enabled);
  if(row.kind==='resources'){if(platforms.some(p=>row.exports?.[p]!==true))throw Error('Пакет '+id+' запрещает экспорт на выбранную платформу');continue}
  if(!row.enabled||!row.manifest.entrypoints.runtime)continue;
  if(platforms.some(p=>row.exports[p]!==true))throw Error('Аддон '+id+' запрещает экспорт на выбранную платформу');
  if(!document.body.classList.contains('game-only')&&!isAddonApproved53(id,row))throw Error('Подтвердите аддон '+id+' в менеджере перед экспортом');
  const manifest={...row.manifest,entrypoints:{runtime:row.manifest.entrypoints.runtime},tools:[],panels:[],menu:[],inspectors:[],importers:[],exporters:[],profiles:[],lifecycle:row.manifest.lifecycle?.runtime?{runtime:row.manifest.lifecycle.runtime}:{},permissions:row.manifest.permissions.filter(p=>!p.startsWith('editor.'))};
  rows[id]={kind:'code',version:row.version,sha256:row.sha256,exports:row.exports,assets:row.assets,manifest,sources:{runtime:row.sources.runtime},enabled:true}
 }
 // Keep dependency metadata for resource-only packages; no editor code is exported.
 for(const [id,value] of Object.entries(lock))if(value.kind==='resources')rows[id]={kind:'resources',version:value.version,sha256:value.sha256,exports:value.exports,assets:value.assets,...(value.manifest?{manifest:value.manifest}:{})};
 LiterAddonContract.ordered(rows);return Object.keys(rows).length?rows:null
}


function startRuntime28(ast){rt=Liter.runtime(withOperations101(runtimeBuiltins53()),{gameTasks:true,gameBudget:projectExtra10.gameBudget101,sliceStartup:true,validateMember:engine.validateMember,onEvent:addonEventDispatch55,modules:new Map(scripts),filename:filename,onError:(e,scope)=>reportScript09(e,scope),onWarn:s=>log('Предупреждение: '+s),debug:debugEnabled09&&!document.body.classList.contains('game-only')?debugBreakpoint39:null});rt.start(ast);}
var launchScene28=null;
function previewScene28(id){
 launchScene28=findScene28(id);try{run()}finally{launchScene28=null}
}
function run(){if(!addonRun53.prepared&&addonRuntimeRows53().length)return runWithAddons53();const keep=addonRun53.prepared;addonRun53.prepared=false;stop(keep);stoppedObjects103=null;profiler20.reset();logbox.textContent='';try{if(!engine)throw Error('3D-движок недоступен'+(engineInitError?': '+engineInitError:''));let source;
 if(launchScene28){
  syncScript();const prepared=sceneSource28(launchScene28.script);projectLineMap09=prepared.map;source=prepared.text;activeScene28=launchScene28.id;
 }else source=typeof projectSource==='function'?projectSource():code.value;
 const previewLoads=!!launchScene28?.assets?.length;
 const ast=Liter.compile(previewLoads?'':source);engine.reset();applyGameQuality58();resetGameClock63();startRuntime28(ast);
 if(previewLoads){activeScene28='главная';queueScene28(launchScene28.id,null,true)}if(!rt.initializing)engine.render();running=true;if(typeof syncYandexGameplay63==='function')syncYandexGameplay63();last=performance.now();lastStats=last;fps=0;status('Выполняется');$('stop').disabled=false;$('overlay').textContent='Клик — управление мышью · Esc — освободить';log('Запущено: '+filename);scene.focus();raf=requestAnimationFrame(loop)}catch(e){err(e)}}function loop(now){if(!running)return;try{let realFrameMs20=now-last,dt=Math.min(.05,Math.max(.001,realFrameMs20/1000));last=now;if(rt.initializing){
  status('Вычисления при запуске…');rt.continueStartup();engine.resetInput();
  if(!rt.initializing){engine.render();status('Выполняется');last=performance.now()}
  raf=requestAnimationFrame(loop);return
 }if(rt.paused){status('Отладка: пауза');raf=requestAnimationFrame(loop);return}if(gamePaused63()){pausedFrame63();return}dt*=gameClock63.scale;gameClock63.elapsed+=dt;sceneBoundary28();if(rt.initializing){raf=requestAnimationFrame(loop);return}networkFrame57();dispatchYandex63();dispatchGameData66();dispatchCapabilities67();let t0=performance.now();if(typeof pollPad==='function')pollPad();engine.update(dt);let t1=performance.now();for(let k of [...engine.pressed])rt.event(k);for(let k of [...engine.released])rt.event('отпущена:'+k);rt.frame(dt);engine.endInputFrame();let t2=performance.now();engine.render();prof09={physics:engine.metrics().физика_мс,update:t1-t0,script:t2-t1,render:performance.now()-t2,dt};profiler20.record(realFrameMs20,prof09);fps++;if(now-lastStats>=500){$('stats').textContent=`${Math.round(fps*1000/(now-lastStats))} FPS · ${engine.count} объектов · ${engine.mode}`;fps=0;lastStats=now}raf=requestAnimationFrame(loop)}catch(e){err(e)}}
code.addEventListener('input',()=>changed());code.addEventListener('scroll',sync);code.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();code.setRangeText('    ',code.selectionStart,code.selectionEnd,'end');changed()}if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();let line=code.value.slice(0,code.selectionStart).split('\n').at(-1),indent=line.match(/^\s*/)[0];if(/^\s*(если|иначе|пока|повтори|для|попробуй|поймай|класс|функция|кадр|при)\b/u.test(line)||/^\s*(если|иначе|пока|повтори|для|попробуй|поймай|класс|функция|кадр|при)(\s|$)/u.test(line))indent+='    ';code.setRangeText('\n'+indent,code.selectionStart,code.selectionEnd,'end');changed()}});document.addEventListener('keydown',e=>{if($('levelDialog').open||$('assetDialog').open||$('guiDialog').open)return;if(!gameKey74()&&!document.body.classList.contains('game-only')&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run();return}if(!gameKey74()&&!document.body.classList.contains('game-only')&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();return}if(gameKey74()&&(e.ctrlKey||e.metaKey)&&['KeyS','KeyO','KeyF','Enter'].includes(e.code))e.preventDefault();if(!running||rt?.initializing||gamePaused63()||!inputFocused65||engine?.modalOpen||e.target.closest?.('[role=menu],input,textarea,select,[contenteditable=true]')||document.querySelector('dialog:modal')||document.activeElement===code||$('docs').open||$('levelDialog').open||$('assetDialog').open)return;if(e.code==='Escape')engine.api.гуи_отмени_перетаскивание();let k=physicalKey12(e);if(['w','a','s','d',' ','arrowup','arrowdown','arrowleft','arrowright','e','shift'].includes(k)||/^f(?:[1-9]|1[0-2])$/.test(k))e.preventDefault();engine.holdInput(k,'keyboard:'+(e.code||e.key),true)});document.addEventListener('keyup',e=>{if(engine)engine.holdInput(physicalKey12(e),'keyboard:'+(e.code||e.key),false)});window.addEventListener('blur',()=>{inputFocused65=false;engine?.api.гуи_отмени_перетаскивание();engine?.resetInput();touchLook10=null});window.addEventListener('focus',()=>{inputFocused65=true});scene.addEventListener('mousedown',e=>{if(running&&!gamePaused63()&&!engine.menu&&document.pointerLockElement===scene){let k='мышь'+(e.button+1);engine.holdInput(k,'mouse:'+e.button,true)}});document.addEventListener('mouseup',e=>engine?.holdInput('мышь'+(e.button+1),'mouse:'+e.button,false));scene.addEventListener('contextmenu',e=>e.preventDefault());function gameKey74(){
 return running&&!rt?.paused&&(document.pointerLockElement===scene||document.activeElement===scene||document.body.classList.contains('game-only')||$('view').contains(document.activeElement))
}
function lookActive74(){
 return running&&!rt?.initializing&&inputFocused65&&!document.hidden&&!gamePaused63()&&!engine.menu&&!engine.modalOpen&&!rt?.paused
}
let firstLook74=true,lockPending74=false;
function clearLook74(){
 firstLook74=true;touchLook10=null;if(engine)engine.mouse.x=engine.mouse.y=0
}
function lockFailed74(){
 lockPending74=false;if(running&&!engine.menu&&document.pointerLockElement!==scene)$('overlay').textContent='Кликните по сцене, чтобы восстановить управление мышью'
}
scene.addEventListener('click',()=>{if(lookActive74()&&document.pointerLockElement!==scene)restorePointer12(scene)});
document.addEventListener('pointerlockerror',lockFailed74);
document.addEventListener('pointerlockchange',()=>{
 lockPending74=false;clearLook74();
 if(document.pointerLockElement===scene&&!lookActive74()){document.exitPointerLock();return}
 if(!running)return;
 $('overlay').textContent=document.pointerLockElement===scene?'Esc — отпустить мышь':'Клик — управление мышью · Esc — освободить';
 if(document.pointerLockElement!==scene)engine?.resetInput()
});
document.addEventListener('visibilitychange',clearLook74);
document.addEventListener('fullscreenchange',clearLook74);
window.addEventListener('focus',clearLook74);window.addEventListener('blur',clearLook74);
function lockedMotion74(e){
 if(document.pointerLockElement!==scene||!lookActive74()||e.pointerType&&e.pointerType!=='mouse')return;
 // Pointer events include individual deltas on supported Chromium versions.
 // Consume either the samples or the aggregate, never both.
 const samples=e.getCoalescedEvents?.();
 for(const p of samples?.length?samples:[e]){
  engine.lookPacket74(p.movementX,p.movementY,firstLook74);
  if(p.movementX||p.movementY)firstLook74=false
 }
}
document.addEventListener(window.PointerEvent?'pointermove':'mousemove',lockedMotion74);
let touchLook10=null;scene.addEventListener('pointerdown',e=>{if(!running||gamePaused63()||engine.menu||engine.modalOpen||e.pointerType!=='touch'||touchLook10)return;e.preventDefault();scene.focus({preventScroll:true});scene.setPointerCapture(e.pointerId);touchLook10={id:e.pointerId,x:e.clientX,y:e.clientY}},{passive:false});scene.addEventListener('pointermove',e=>{let t=touchLook10;if(!lookActive74()||!t||t.id!==e.pointerId)return;e.preventDefault();let scale=Math.max(.5,Math.min(2,720/Math.max(1,scene.clientHeight)));engine.mouse.x+=(e.clientX-t.x)*scale;engine.mouse.y+=(e.clientY-t.y)*scale;t.x=e.clientX;t.y=e.clientY},{passive:false});for(let n of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(n,e=>{if(touchLook10?.id===e.pointerId)touchLook10=null});window.addEventListener('blur',()=>{touchLook10=null;if(engine){engine.mouse.x=engine.mouse.y=0}});document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();if(!running||gamePaused63())return;b.setPointerCapture(e.pointerId);engine.holdInput(b.dataset.key,'touch:default:'+e.pointerId,true)});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>engine?.holdInput(b.dataset.key,'touch:default:'+e.pointerId,false))});function save(){let a=document.createElement('a'),u=URL.createObjectURL(new Blob([code.value],{type:'text/plain;charset=utf-8'}));a.href=u;a.download=filename.endsWith('.ter')?filename:filename+'.ter';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);saveLocal()}$('run').onclick=run;$('stop').onclick=stop;$('stop').disabled=true;$('clear').onclick=()=>logbox.textContent='';$('save').onclick=save;$('new').onclick=()=>{if(confirm('Создать новый файл? Сохраните текущий код, если он нужен.'))load('# Новая игра\n\n','main.ter')};$('open').onclick=()=>$('file').click();$('file').onchange=async e=>{let f=e.target.files[0];if(f){load(await f.text(),f.name);e.target.value=''}};Object.assign(examples,{"Выбор маршрута":"# Выберите маршрут мышью или стрелками. Расход топлива зависит от погоды.\nменю(да)\nгуи_панель(\"маршрут\", 10, 7, 80, 86, \"#1b2b26\")\nгуи_текст(\"заголовок\", \"Станция 7   /   Путь до лагеря\", 14, 10, 72, 10, \"#e1c073\")\nлес = гуи_переключатель(\"лес\", \"путь\", \"Лес\", 16, 25, 30, 11, да)\nперевал = гуи_переключатель(\"перевал\", \"путь\", \"Перевал\", 50, 25, 30, 11, нет)\nпогода = гуи_список(\"погода\", [\"Ясно\", \"Дождь\", \"Снег\"], 24, 42, 52, 11, 0)\nитог = гуи_текст(\"расход\", \"\", 16, 64, 68, 13, \"#dcffc8\")\nфункция посчитать()\n    цена = 4\n    если перевал.значение\n        цена = 7\n    конец\n    цена += погода.значение * 2\n    итог.текст = \"Топливо  \" + текст(цена) + \" л\"\n    гуи_анимация(\"расход\", \"цвет\", \"#efcb80\", 0)\n    гуи_анимация(\"расход\", \"цвет\", \"#dcffc8\", 0.6, \"out\")\nконец\nпосчитать()\nпри \"гуи:лес:change\"\n    посчитать()\nконец\nпри \"гуи:перевал:change\"\n    посчитать()\nконец\nпри \"гуи:погода:change\"\n    посчитать()\nконец\n","Инвентарь Beta2":"# Минимальный рабочий инвентарь: перетащи предмет в синюю ячейку.\n# Escape отменяет перемещение. Это пример API, не полный LiterCraft.\nменю(да)\nпереносы = 0\nрюкзак = гуи_контейнер(\"рюкзак\", 5, 5, 90, 90)\nпредмет = гуи_панель(\"предмет\", 5, 15, 20, 20, \"красный\")\nпредмет.слой = 2\nячейка = гуи_панель(\"ячейка\", 65, 50, 25, 30, \"синий\")\nподпись = гуи_текст(\"счёт\", \"Перетаскиваний: 0\", 5, 5, 90, 10, \"белый\")\nподпись.ретро = нет\nгуи_родитель(\"предмет\", \"рюкзак\")\nгуи_родитель(\"ячейка\", \"рюкзак\")\nгуи_родитель(\"счёт\", \"рюкзак\")\nгуи_перетаскивание(\"предмет\", да)\nгуи_перетаскивание(\"ячейка\", нет, да)\nпри \"гуи:ячейка:drop\"\n    данные = гуи_событие(\"ячейка\", \"drop\")\n    если данные.источник == \"предмет\"\n        переносы += 1\n        подпись.текст = \"Перетаскиваний: \" + текст(переносы)\n    конец\nконец\n","Персонаж GUI Beta2":"# Настоящая 3D-сцена внутри GUI. Модель поворачивается вслед за мышью.\nменю(да)\nокно = гуи_вид3д(\"персонаж\", 10, 5, 80, 75, 384, 30)\nокно.ввод = да\nгуи_проекция(\"персонаж\", \"ортографическая\", 4)\nсцена = гуи_сцена(\"персонаж\")\nсцена.камера(0, 0.8, 0)\nтело = сцена.куб(\"тело\", 0, 0.5, 4, 0.8, 1.2, 0.4, \"зелёный\")\nголова = сцена.шар(\"голова\", 0, 1.5, 4, 0.32, \"жёлтый\")\nсцена.родитель(голова, тело, 0, 1, 0)\nброня = сцена.куб(\"броня\", 0, 0.6, 3.75, 0.9, 0.8, 0.1, \"синий\")\nсцена.родитель(броня, тело, 0, 0.1, -0.25)\nпереключатель = гуи_флажок(\"экипировка\", \"Показать броню\", 10, 82, 80, 10, да)\nпри \"гуи:персонаж:move\"\n    курсор = гуи_событие(\"персонаж\", \"move\")\n    границы = гуи_границы(\"персонаж\")\n    тело.поворот = (курсор.х / границы.ширина - 0.5) * 120\nконец\nпри \"гуи:экипировка:change\"\n    броня.видимый = переключатель.значение\nконец\n"});let sel=$('examples');sel.append(new Option('Примеры ↓',''));for(let k of Object.keys(examples))sel.append(new Option(k,k));sel.onchange=()=>{if(sel.value&&confirm('Заменить текущий код примером?'))load(examples[sel.value],sel.value+'.ter');sel.value=''};$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('view').requestFullscreen?.()?.catch?.(e=>log(e.message,true))};$('help').onclick=()=>$('docs').showModal();$('close').onclick=()=>$('docs').close();function docs(){let q=$('search').value.toLowerCase();$('commands').replaceChildren();for(let x of engine?.docs||[]){if(!(`${x.n} ${x.s} ${x.d}`.toLowerCase().includes(q)))continue;let d=document.createElement('div'),c=document.createElement('code'),p=document.createElement('p');d.className='docrow';c.textContent=x.s;p.textContent=x.d;d.append(c,p);$('commands').append(d)}}$('search').oninput=docs;docs();try{filename=localStorage.getItem('liter.name')||'архив.ter';code.value=localStorage.getItem('liter.code')??examples['Подземный архив']}catch(e){code.value=examples['Подземный архив']}$('filename').textContent=filename;highlight();
