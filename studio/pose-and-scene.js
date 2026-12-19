'use strict';
// CPU skeletal deformation; bind coordinates in normalized OBJ space.
const axes30=[[1,0,0],[0,1,0],[0,0,1]];
const dot30=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const apply30=(axes,v)=>[0,1,2].map(i=>axes[0][i]*v[0]+axes[1][i]*v[1]+axes[2][i]*v[2]);
function angles30(axes){
 const [x,y,z]=axes, flat=Math.hypot(x[0],x[1]), degrees=180/Math.PI;
 return [flat>1e-9?Math.atan2(y[2],z[2])*degrees:0,
         Math.atan2(-x[2],flat)*degrees,
         (flat>1e-9?Math.atan2(x[1],x[0]):Math.atan2(-y[0],y[1]))*degrees];
}
const prefabFields32=['kind','x','y','z','w','h','d','rot','pitch','roll','solid','color','file','image','heights','splat49','vegetation49','lod49','renderLayer','components47'];
function levelComponentDefaults47(){
 return {material:null,physics:null,light:null,collision:null,tags:[],custom:[]};
}
function validateLevelComponents47(row){
 const q=row.components47;if(q===undefined)return;
 if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).some(k=>!Object.hasOwn(levelComponentDefaults47(),k)))throw Error('Некорректные компоненты объекта '+row.name);
 const range=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
 if(q.material&&(!range(q.material.alpha,0,1)||!range(q.material.emission,0,4)))throw Error('Некорректный материал '+row.name);
 if(q.collision&&(!['коробка','сфера'].includes(q.collision.shape)||typeof q.collision.layer!=='string'||!q.collision.layer.trim()||q.collision.layer.length>160))throw Error('Некорректный коллайдер '+row.name);
 if(q.physics){
  const p=q.physics;
  if(!['динамическое','статическое','кинематическое','триггер'].includes(p.mode)||!['коробка','шар','капсула','цилиндр'].includes(p.shape)||!range(p.mass,.001,100000)||!range(p.friction,0,1)||!range(p.restitution,0,1)||row.kind==='местность')throw Error('Некорректное тело '+row.name);
  if(row.parent&&p.mode==='динамическое')throw Error('Динамическое тело требует корневого объекта: '+row.name);
 }
 if(q.light&&(!/^#[0-9a-f]{6}$/i.test(q.light.color)||!range(q.light.power,0,8)||!range(q.light.radius,.1,1000)))throw Error('Некорректный источник света '+row.name);
 if(!Array.isArray(q.tags)||q.tags.length>64||new Set(q.tags).size!==q.tags.length||!q.tags.every(t=>typeof t==='string'&&t.trim()&&t.length<=128))throw Error('Некорректные теги '+row.name);
 if(!Array.isArray(q.custom)||q.custom.length>16)throw Error('До 16 пользовательских компонентов');
 const names=new Set(),validValue=(v,depth=0)=>{
  if(depth>16)return false;
  if(v===null||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)||typeof v==='string')return true;
  if(!v||typeof v!=='object')return false;
  return Array.isArray(v)?v.every(x=>validValue(x,depth+1)):Object.entries(v).every(([key,x])=>key.length<=160&&validValue(x,depth+1));
 };
 for(const entry of q.custom){
  if(!entry||typeof entry.name!=='string'||!entry.name.trim()||entry.name.length>160||names.has(entry.name)||!entry.data||Array.isArray(entry.data)||typeof entry.data!=='object'||!validValue(entry.data)||JSON.stringify(entry.data).length>65536)throw Error('Некорректный пользовательский компонент '+row.name);
  names.add(entry.name);
 }
}
function levelComponentCommands47(row){
 validateLevelComponents47(row);const q=row.components47;if(!q)return [];
 const name=row.name,commands=[];
 if(q.material)commands.push(['материал',name,row.color,q.material.alpha,q.material.emission,row.image||'']);
 if(q.collision){commands.push(['слой',name,q.collision.layer],['коллайдер',name,q.collision.shape,row.solid])}
 if(q.physics){const p=q.physics;commands.push(['твёрдое_тело',name,p.mode,p.mass,p.shape],['материал_тела',name,p.friction,p.restitution])}
 if(q.light){const l=q.light;commands.push(['свет_объекта',name,l.color,l.power,l.radius])}
 for(const tag of q.tags)commands.push(['тег',name,tag,true]);
 for(const entry of q.custom)commands.push(['компонент',name,entry.name,entry.data]);
 return commands;
}
function literValue47(v){
 if(v===null)return 'пусто';if(typeof v==='boolean')return v?'да':'нет';
 if(Array.isArray(v))return '['+v.map(literValue47).join(', ')+']';
 if(typeof v==='object')return '{'+Object.entries(v).map(([k,value])=>JSON.stringify(k)+': '+literValue47(value)).join(', ')+'}';
 return JSON.stringify(v);
}
function appendComponents47(box,row){
 const q=row.components47||levelComponentDefaults47(),locked=!!row.editorLocked,container=document.createElement('details');
 container.open=true;const summary=document.createElement('summary');summary.textContent='Компоненты';container.append(summary);box.append(container);
 const error=message=>{$('lvMsg').textContent=message};
 const commit=next=>{
  try{validateLevelComponents47({...row,components47:next});history();row.components47=next;refresh()}
  catch(e){error(e.message);props()}
 };
 const modify=(group,key,value)=>{const next=structuredClone(q);next[group][key]=value;commit(next)};
 function createGroup(key,title,defaults){
  const panel=document.createElement('fieldset'),legend=document.createElement('legend'),toggle=document.createElement('input');toggle.type='checkbox';toggle.checked=!!q[key];toggle.disabled=locked;toggle.setAttribute('aria-label',title);
  legend.append(toggle,' '+title);panel.append(legend);container.append(panel);
  toggle.onchange=()=>{const next=structuredClone(q);next[key]=toggle.checked?defaults:null;commit(next)};
  if(!q[key])return null;
  return panel;
 }
 function field(panel,group,key,label,options=null,min=null,max=null,step='.05'){
  const tag=document.createElement('label'),input=document.createElement(options?'select':'input');tag.textContent=label;input.setAttribute('aria-label',label);input.disabled=locked;
  if(options){for(const v of options)input.add(new Option(v,v));input.value=q[group][key]}
  else{input.type=typeof q[group][key]==='number'?'number':key==='color'?'color':'text';input.value=q[group][key];if(input.type==='number'){input.step=step;input.min=min;input.max=max}}
  input.onchange=()=>modify(group,key,input.type==='number'?input.valueAsNumber:input.value);tag.append(input);panel.append(tag);
 }
 const material=createGroup('material','Материал объекта',{alpha:1,emission:0});
 if(material){field(material,'material','alpha','Прозрачность',null,0,1);field(material,'material','emission','Свечение',null,0,4)}
 const collision=createGroup('collision','Коллайдер и физический слой',{shape:'коробка',layer:'основной'});
 if(collision){field(collision,'collision','shape','Форма коллайдера',['коробка','сфера']);field(collision,'collision','layer','Слой столкновений')}
 if(row.kind!=='местность'){
  const physics=createGroup('physics','Физическое тело',{mode:row.parent?'статическое':'динамическое',shape:row.kind==='шар'?'шар':'коробка',mass:1,friction:.5,restitution:.1});
  if(physics){field(physics,'physics','mode','Режим тела',['динамическое','статическое','кинематическое','триггер']);field(physics,'physics','shape','Форма тела',['коробка','шар','капсула','цилиндр']);field(physics,'physics','mass','Масса',null,.001,100000);field(physics,'physics','friction','Трение',null,0,1);field(physics,'physics','restitution','Упругость',null,0,1)}
 }
 const light=createGroup('light','Источник света',{color:'#ffffff',power:2,radius:6});
 if(light){field(light,'light','color','Цвет света');field(light,'light','power','Сила света',null,0,8);field(light,'light','radius','Радиус света',null,.1,1000)}
 const tags=document.createElement('label'),tagInput=document.createElement('input');tags.textContent='Теги через запятую';tagInput.value=q.tags.join(', ');tagInput.disabled=locked;tagInput.setAttribute('aria-label','Теги через запятую');tagInput.onchange=()=>{const next=structuredClone(q);next.tags=[...new Set(tagInput.value.split(',').map(x=>x.trim()).filter(Boolean))];commit(next)};tags.append(tagInput);container.append(tags);
 const customs=document.createElement('fieldset'),title=document.createElement('legend');title.textContent='Пользовательские компоненты';customs.append(title);container.append(customs);
 const typedNames=new Set(typeof registeredAddonInspectors56==='function'?registeredAddonInspectors56().map(d=>d.name):[]);
 for(const [i,entry] of q.custom.entries()){
  if(typedNames.has(entry.name))continue;
  const name=document.createElement('input'),data=document.createElement('textarea'),save=document.createElement('button'),remove=document.createElement('button');
  name.value=entry.name;name.setAttribute('aria-label','Имя компонента '+(i+1));data.value=JSON.stringify(entry.data,null,2);data.rows=3;data.setAttribute('aria-label','Данные компонента '+(i+1));
  save.textContent='Применить компонент';remove.textContent='Удалить компонент';for(const element of [name,data,save,remove])element.disabled=locked;
  save.onclick=()=>{try{const next=structuredClone(q);next.custom[i]={name:name.value.trim(),data:JSON.parse(data.value)};commit(next)}catch(e){error(e.message)}};
  remove.onclick=()=>{const next=structuredClone(q);next.custom.splice(i,1);commit(next)};
  customs.append(name,data,save,remove);
 }
 const add=document.createElement('button');add.textContent='Добавить компонент';add.disabled=locked||q.custom.length>=16;add.onclick=()=>{
  const next=structuredClone(q);let name='Компонент',i=1;while(next.custom.some(c=>c.name===name))name='Компонент '+(++i);next.custom.push({name,data:{}});commit(next)};
 customs.append(add);
 if(typeof appendAddonInspectors56==='function')appendAddonInspectors56(container,row,q,commit,error);
}


var residentSceneAssets30=new Map();
function sceneAssetKey30(id,name){return '@сцена/'+id+'/'+name}
function validateSceneAssets30(library,shared){
 const sharedNames=new Set(shared.map(asset=>asset.name));let count=shared.length,bytes=0;
 for(const entry of library||[]){
  if(entry.assets===undefined)continue;
  if(!Array.isArray(entry.assets))throw Error('У сцены должен быть список ресурсов');
  const names=new Set();
  for(const asset of entry.assets){
   if(!asset||typeof asset.name!=='string'||!asset.name.trim()||asset.name.length>200||names.has(asset.name)||!['model','image','audio','font'].includes(asset.kind)||typeof asset.data!=='string'||asset.data.length>32*1024*1024)throw Error('Некорректный ресурс сцены '+entry.name);
   if(sharedNames.has(sceneAssetKey30(entry.id,asset.name)))throw Error('Общий ресурс занимает имя ресурса сцены');
   names.add(asset.name);bytes+=asset.data.length;
   if(asset.materials48!==undefined){if(asset.kind!=='model')throw Error('Материалы сцены допустимы для модели');validateModelMaterials48(asset.materials48,new Map([...shared,...entry.assets].map(a=>[a.name,a])));bytes+=JSON.stringify(asset.materials48).length}
   if(asset.rig&&(asset.rig.events!==undefined||asset.rig.weights!==undefined)){validateRig46(asset.rig);bytes+=JSON.stringify(asset.rig).length}
   if(++count>1000||bytes>96*1024*1024)throw Error('Превышен лимит ресурсов проекта');
  }
 }
 return bytes;
}
async function loadSceneAssets30(request){
 const raw=request.entry.assets||[],loaded=new Map();
 const images=new Set(raw.filter(asset=>asset.kind==='image').map(asset=>asset.name));
 for(const asset of raw){
  request.abort.signal.throwIfAborted();request.resource=asset.name;
  const key=sceneAssetKey30(request.entry.id,asset.name);
  const retained=residentSceneAssets30.get(key);
  const value=retained?.sceneSource30===asset?retained:await decodeAsset(asset.name,asset.kind,asset.data,request.abort.signal);
  request.abort.signal.throwIfAborted();
  value.name=key;value.rig=asset.rig;value.sceneSource30=asset;
  value.texture=images.has(asset.texture)?sceneAssetKey30(request.entry.id,asset.texture):asset.texture;
  value.materials48=asset.materials48?.map(m=>({...m,texture:images.has(m.texture)?sceneAssetKey30(request.entry.id,m.texture):m.texture}));
  loaded.set(key,value);request.loaded++;
 }
 request.resource=null;return loaded;
}
function installSceneAssets30(next,carry){
 function retain(name){
  if(!residentSceneAssets30.has(name)||next.has(name))return;
  const value=residentSceneAssets30.get(name);next.set(name,value);retain(value.texture);for(const slot of value.materials48||[])retain(slot.texture);
 }
 for(const o of carry.keep){retain(o.ресурс);retain(o.изображение)}
 residentSceneAssets30=next;
}
function resourceForActiveScene30(name){
 const key=sceneAssetKey30(activeScene28,String(name));
 if(!residentSceneAssets30.has(key))throw Error('Нет загруженного ресурса сцены: '+name);
 return key;
}

function validateScenes28(library,scriptNames){
 if(library===undefined)return;
 if(!Array.isArray(library)||library.length>128)throw Error('В проекте допускается до 128 отдельных сцен');
 const used=new Set(['главная']),files=new Set();
 for(const entry of library){
  if(!entry||entry.version!==1||!validId10(entry.id)||typeof entry.name!=='string'||!entry.name.trim()||entry.name!==entry.name.trim()||entry.name.length>100||validId10(entry.name)||/[\x00-\x1f]/.test(entry.name)||used.has(entry.name)||used.has(entry.id)||typeof entry.script!=='string'||!entry.script||!scriptNames.has(entry.script)||files.has(entry.script))throw Error('Повреждено имя, ID или ссылка на скрипт сцены');
  used.add(entry.name);used.add(entry.id);files.add(entry.script);
 }
}
function sceneEntries28(){return projectExtra10.sceneLibrary||[]}
function findScene28(key){
 if(key==='главная')return {id:'главная',name:'главная',script:''};
 const entry=sceneEntries28().find(item=>item.id===key||item.name===key);
 if(!entry)throw Error('Нет сцены: '+key);
 return entry;
}
function copySceneData28(value){
 let entries=0,length=0;const parents=new Set();
 function copy(v,depth){
  if(++entries>4096||depth>24||length>262144)throw Error('Превышен лимит данных перехода');
  if(v===null||typeof v==='boolean'||Number.isFinite(v))return v;
  if(typeof v==='string'){length+=v.length;if(length>262144)throw Error('Превышен лимит данных перехода');return v}
  if(typeof v!=='object'||parents.has(v))throw Error('Для перехода нужны числа, строки, логика, массивы или словари без циклов');
  const array=Array.isArray(v);
  if(!array&&Object.getPrototypeOf(v)!==null)throw Error('Передайте словарь данных вместо объекта движка');
  parents.add(v);
  try{
   if(array){if(v.length>4096)throw Error('Слишком большой массив данных');return v.map(item=>copy(item,depth+1))}
   const out=Object.create(null);
   for(const k of Object.keys(v)){
    const d=Object.getOwnPropertyDescriptor(v,k);length+=k.length;
    if(!Object.hasOwn(d,'value')||k.startsWith('__')||k==='constructor'||k==='prototype')throw Error('Недопустимое поле данных сцены');
    out[k]=copy(d.value,depth+1);
   }
   return out;
  }finally{parents.delete(v)}
 }
 return copy(value,0);
}

var activeScene28='главная', pendingScene28=null,sceneData28=null;
function releaseSceneWorker28(request){
 if(request.workerTimer!=null){clearTimeout(request.workerTimer);request.workerTimer=null}
 const worker=request.worker;
 if(worker){
  request.worker=null;
  worker.onmessage=worker.onerror=null;
  if(request.decodeFailure)worker.removeEventListener('messageerror',request.decodeFailure);
  request.decodeFailure=null;
  worker.terminate();
 }
 if(request.url){URL.revokeObjectURL(request.url);request.url=null}
}
// Invalidate the request before aborting: callbacks may run during abort.
// Keep the active runtime, transition data and resident resources until commit.
function discardSceneRequest112(includePreview=false){
 const request=pendingScene28;
 if(!request||(!includePreview&&request.preview))return false;
 pendingScene28=null;
 request.abort.abort();releaseSceneWorker28(request);
 return true;
}
function cancelScene28(){
 discardSceneRequest112(true);
 if(residentSceneAssets30.size){residentSceneAssets30.clear();engine?.reset()}
 pendingScene28=null;activeScene28='главная';sceneData28=null;
}
function queueScene28(key,data=null,preview=false){
 const entry=findScene28(String(key));
 if(!rt||pendingScene28)return false;
 const source=sceneSource28(entry.script),request={entry,source,preview,data:copySceneData28(data),abort:new AbortController(),loaded:0,resource:null,ready:false,worker:null,url:null};
 pendingScene28=request;
 try{
  const compiler=document.getElementById('literCompiler28').textContent;
  const handler="self.onmessage=({data})=>{try{self.postMessage({ast:Liter.compile(data)})}catch(e){self.postMessage({error:String(e.message)})}}";
  request.url=URL.createObjectURL(new Blob([compiler,'\n',handler],{type:'text/javascript'}));
  const worker=request.worker=new Worker(request.url);
  const finish=result=>{
   if(pendingScene28!==request||request.ready)return;
   Object.assign(request,result);
   request.ready=!!request.error||!!request.ast&&!!request.assets;
   if(result.error){request.abort.abort();releaseSceneWorker28(request)}
  };
  const decodeFailure=()=>finish({error:'Не удалось получить результат компиляции сцены'});
  request.decodeFailure=decodeFailure;
  worker.addEventListener('messageerror',decodeFailure);
  worker.onmessage=event=>{
   if(request.worker!==worker)return;
   releaseSceneWorker28(request);
   const payload=event.data;
   if(payload?.error)finish({error:String(payload.error)});
   else if(payload?.ast)finish({ast:payload.ast});
   else decodeFailure();
  };
  // Only measure compilation. Asset loading can continue after termination.
  request.workerTimer=setTimeout(()=>{
   if(request.worker===worker)finish({error:'Компиляция сцены превысила 30 секунд'});
  },30000);
  worker.onerror=event=>{event.preventDefault();finish({error:event.message||'Ошибка загрузки сцены'})};
  worker.postMessage(source.text);
  loadSceneAssets30(request).then(assets=>finish({assets}),error=>finish({error:(request.resource||request.entry.name)+': '+error.message}));
 }catch(error){if(pendingScene28===request)discardSceneRequest112(true);throw error}
 return true;
}
function sceneBoundary28(){
 const request=pendingScene28;if(!request?.ready)return;
 pendingScene28=null;
 if(request.error){
  const index=Number(request.error.match(/^Строка (\d+):/)?.[1]);
  const origin=request.source.map[index-1];
  const message=(origin?origin.file+':'+origin.line+': ':'')+request.error;
  log(message,true);
  if(request.preview){stop();status('Ошибка загрузки сцены');code.focus();return}
  rt.globals.вызови('ошибка_сцены',request.entry.name,message);return;
 }
 let carry;
 try{carry=engine.preparePersistent29()}catch(error){
  log(error.message,true);rt.globals.вызови('ошибка_сцены',request.entry.name,error.message);return;
 }
 rt.dispose(err=>log((err.file||'')+' '+err.message,true));engine.stopAudio();engine.reset(carry);applyGameQuality58();installSceneAssets30(request.assets,carry);
 activeScene28=request.entry.id;sceneData28=request.data;projectLineMap09=request.source.map;
 startRuntime28(request.ast);
}

function validRenderLayer41(name){return typeof name==='string'&&!!name.trim()&&name!=='*'}
function checkPrefabLibrary32(assets){
 if(!Array.isArray(assets)||assets.length>128)throw Error('В проекте допускается до 128 префабов');
 const ids=new Set(),names=new Set();let count=0;
 for(const asset of assets){
  if(!asset||asset.version!==1||!validId10(asset.id)||ids.has(asset.id)||typeof asset.name!=='string'||!asset.name.trim()||asset.name.length>160||names.has(asset.name))throw Error('Некорректное имя или идентификатор префаба');
  ids.add(asset.id);names.add(asset.name);
  if(!Array.isArray(asset.nodes)||!asset.nodes.length||asset.nodes.length>500||(count+=asset.nodes.length)>5000)throw Error('Превышен лимит узлов префаба');
  const seen=new Set();
  for(const [index,row] of asset.nodes.entries()){
   if(!row||typeof row.name!=='string'||!row.name.trim()||row.name.length>200||seen.has(row.name)||(index===0?!!row.parent:!seen.has(row.parent)))throw Error('Повреждена иерархия префаба');
   seen.add(row.name);
   validateLevelComponents47(row);if(row.renderLayer!==undefined&&!validRenderLayer41(row.renderLayer))throw Error('Некорректный слой рендеринга в префабе '+asset.name);
   if(!['куб','шар','цилиндр','стена','пол','модель','местность'].includes(row.kind)||!['x','y','z','w','h','d','rot','pitch','roll'].every(k=>Number.isFinite(row[k]))||['w','h','d'].some(k=>row[k]<=0)||typeof row.solid!=='boolean'||!/^#[0-9a-f]{6}$/i.test(row.color))throw Error('Некорректные свойства в префабе '+asset.name);
   if(['file','image'].some(k=>typeof row[k]!=='string'||row[k].length>200)||(row.kind==='модель'&&!row.file))throw Error('Некорректная ссылка на ресурс префаба');
   validateTerrainRecord49(row);
  }
 }
}
function prefabRows32(asset,instance,origin){
 if(typeof instance!=='string'||!instance.trim()||instance.length>160||!origin.every(Number.isFinite))throw Error('Укажите имя и числовые координаты экземпляра');
 const root=asset.nodes[0].name;
 const label=key=>key===root?instance:instance+'/'+key;
 return asset.nodes.map(node=>{
  const row=JSON.parse(JSON.stringify(node));row.name=label(node.name);row.parent=node.parent?label(node.parent):'';
  [row.x,row.y,row.z]=origin.map((n,i)=>n+[node.x,node.y,node.z][i]);
  if(row.kind==='модель'&&LiterAssets.get(row.file)?.kind!=='model')throw Error('Нет модели '+row.file);
  if(row.image&&LiterAssets.get(row.image)?.kind!=='image')throw Error('Нет текстуры '+row.image);
  return row;
 });
}
function pose30(o){return {position:[o.х,o.у,o.з],axes:LiterSpatial18.basis(o),scale:[o.ширина??1,o.высота??1,o.глубина??1]}}
function localFrom30(world,base){
 const relative=world.position.map((v,i)=>v-base.position[i]);
 const pos=base.axes.map((v,i)=>dot30(v,relative)/base.scale[i]);
 const rotation=angles30(world.axes.map(axis=>base.axes.map(v=>dot30(axis,v))));
 return {x:pos[0],y:pos[1],z:pos[2],rotation,scale:world.scale.map((v,i)=>v/base.scale[i])};
}
function composeWorld30(o,q,base){
 const offset=apply30(base.axes,[q.x,q.y,q.z].map((v,i)=>v*base.scale[i]));
 [o.х,o.у,o.з]=base.position.map((v,i)=>v+offset[i]);
 const [pitch,yaw,roll]=q.rotation;
 const local=LiterSpatial18.basis({наклон:pitch,поворот:yaw,крен:roll});
 [o.наклон,o.поворот,o.крен]=angles30(local.map(axis=>apply30(base.axes,axis)));
 [o.ширина,o.высота,o.глубина]=base.scale.map((v,i)=>v*q.scale[i]);
}

function rigTransforms30(asset,time,clip,loop=true){const rig=asset.rig;if(!rig?.bones?.length)return null;let bones=rig.bones,frames=rig.clips?.[clip]||[],duration=Math.max(0,...frames.map(f=>f.t)),t=duration?(loop?((time%duration)+duration)%duration:Math.min(duration,time)):0;let matrices=[];const rot=(p,a)=>{let [x,y,z]=p;for(let i=0;i<3;i++){let c=Math.cos(a[i]*Math.PI/180),s=Math.sin(a[i]*Math.PI/180);if(i===0)[y,z]=[y*c-z*s,y*s+z*c];if(i===1)[x,z]=[x*c+z*s,-x*s+z*c];if(i===2)[x,y]=[x*c-y*s,x*s+y*c]}return [x,y,z]};for(let i=0;i<bones.length;i++){let b=bones[i],ks=frames.filter(f=>f.b===i).sort((a,b)=>a.t-b.t),a=[0,0,0];if(ks.length){let l=ks[0],r=ks.at(-1);for(let j=1;j<ks.length;j++)if(ks[j].t>=t){l=ks[j-1];r=ks[j];break}let u=r.t===l.t?0:Math.max(0,Math.min(1,(t-l.t)/(r.t-l.t)));a=l.a.map((v,k)=>v+(r.a[k]-v)*u)}let parent=matrices[b.parent];matrices.push((p,normal=false)=>{let v=normal?rot(p,a):rot(p.map((x,k)=>x-b.p[k]),a).map((x,k)=>x+b.p[k]);return parent?parent(v,normal):v})}return matrices}
function rigPose(asset,time,clip,loop=true){const matrices=rigTransforms30(asset,time,clip,loop);return matrices?weightedSkin46(asset,matrices):null}
const rigIdentity46=()=>({q:[0,0,0,1],p:[0,0,0]});
const qmul46=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qinv46=q=>[-q[0],-q[1],-q[2],q[3]];
const qnorm46=q=>{const length=Math.hypot(...q)||1;return q.map(v=>v/length)};
function qangles46(a){
 const [x,y,z]=a.map(v=>v*Math.PI/360);
 return qmul46(qmul46([0,0,Math.sin(z),Math.cos(z)],[0,Math.sin(y),0,Math.cos(y)]),[Math.sin(x),0,0,Math.cos(x)]);
}
function qrot46(q,v){return qmul46(qmul46(q,[...v,0]),qinv46(q)).slice(0,3)}
function qblend46(a,b,w){
 const d=a.reduce((n,v,i)=>n+v*b[i],0);if(d<0)b=b.map(v=>-v);
 const dot=Math.min(1,Math.abs(d));if(dot>.9995)return qnorm46(a.map((v,i)=>v+(b[i]-v)*w));
 const angle=Math.acos(dot),den=Math.sin(angle);
 return a.map((v,i)=>(v*Math.sin(angle*(1-w))+b[i]*Math.sin(angle*w))/den);
}
function blendBone46(a,b,w){return {q:qblend46(a.q,b.q,w),p:a.p.map((v,i)=>v+(b.p[i]-v)*w)}}
const rigClipCache46=new WeakMap();
function clipData46(asset,name){
 let cache=rigClipCache46.get(asset);if(!cache){cache=new Map();rigClipCache46.set(asset,cache)}
 if(cache.has(name))return cache.get(name);
 const rig=asset.rig,frames=Object.hasOwn(rig.clips||{},name)?rig.clips[name]:null;if(!Array.isArray(frames)||!frames.length)throw Error('Нет клипа: '+name);
 const bones=rig.bones.map(()=>[]);let duration=0;
 for(const f of frames){
  if(!Number.isInteger(f.b)||!bones[f.b]||!Number.isFinite(f.t)||f.t<0||!Array.isArray(f.a)||f.a.length!==3||!f.a.every(Number.isFinite)||f.p!==undefined&&(!Array.isArray(f.p)||f.p.length!==3||!f.p.every(Number.isFinite)))throw Error('Некорректный ключ клипа');
  bones[f.b].push({t:f.t,q:qangles46(f.a),p:f.p?.slice()||[0,0,0]});duration=Math.max(duration,f.t);
 }
 const events=(rig.events?.[name]||[]).map(([t,event])=>{if(!Number.isFinite(t)||t<0||typeof event!=='string'||!event)throw Error('Некорректное событие клипа');duration=Math.max(duration,t);return [t,event]}).sort((a,b)=>a[0]-b[0]);
 for(const track of bones)track.sort((a,b)=>a.t-b.t);
 const result={bones,duration:Math.max(.0001,duration),events};cache.set(name,result);return result;
}
function trackBone46(keys,t){
 if(!keys.length)return rigIdentity46();
 if(t<=keys[0].t)return {q:keys[0].q.slice(),p:keys[0].p.slice()};
 if(t>=keys.at(-1).t){const a=keys.at(-1);return {q:a.q.slice(),p:a.p.slice()}}
 let i=1;while(keys[i].t<t)i++;
 return blendBone46(keys[i-1],keys[i],(t-keys[i-1].t)/(keys[i].t-keys[i-1].t));
}
function cycle46(t,loop){return loop?((t%1)+1)%1:Math.max(0,Math.min(1,t))}
function sampleClip46(asset,name,phase,loop){
 const clip=clipData46(asset,name),time=cycle46(phase,loop)*clip.duration;
 return clip.bones.map(keys=>trackBone46(keys,time));
}
function rootDelta46(asset,name,from,to,loop){
 const clip=clipData46(asset,name),track=clip.bones[0],a=trackBone46(track,0).p,b=trackBone46(track,clip.duration).p;
 const at=p=>{const v=trackBone46(track,cycle46(p,loop)*clip.duration).p,n=loop?Math.floor(p):0;return v.map((x,i)=>x+(b[i]-a[i])*n)};
 const start=at(from),finish=at(to);return finish.map((v,i)=>v-start[i]);
}
function rigMatrices46(asset,pose){
 const matrices=[];
 for(const [i,b] of asset.rig.bones.entries()){
  const a=pose[i]||rigIdentity46(),parent=matrices[b.parent],q=parent?qmul46(parent.q,a.q):a.q;
  const pivot=qrot46(a.q,b.p),local=b.p.map((v,k)=>v+a.p[k]-pivot[k]),d=parent?parent(local):local;
  const f=(v,normal=false)=>{const r=qrot46(q,v);return normal?r:r.map((x,k)=>x+d[k])};
  f.q=q;matrices.push(f);
 }
 return matrices;
}
function qbetween46(a,b){
 const al=Math.hypot(...a),bl=Math.hypot(...b);if(al<1e-8||bl<1e-8)return [0,0,0,1];
 a=a.map(v=>v/al);b=b.map(v=>v/bl);
 const d=dot30(a,b),cross=crossParticle44(a,b);
 if(d<-.9999){const k=unit44(crossParticle44(a,Math.abs(a[0])>.9?[0,1,0]:[1,0,0]));return [...k,0]}
 return qnorm46([...cross,1+d]);
}
function ikPose46(asset,pose,chains){
 const bones=asset.rig.bones;
 for(const chain of chains){
  if(!chain.weight)continue;
  const before=pose.map(b=>({q:b.q.slice(),p:b.p.slice()})),target=chain.target;let matrices=rigMatrices46(asset,pose);
  for(let n=0;n<8;n++){
   const end=matrices[chain.tip](bones[chain.tip].p);if(Math.hypot(...end.map((v,i)=>v-target[i]))<.0005)break;
   for(let j=bones[chain.tip].parent;j>=0;j=bones[j].parent){
    const origin=matrices[j](bones[j].p),tip=matrices[chain.tip](bones[chain.tip].p);
    const delta=qbetween46(tip.map((v,i)=>v-origin[i]),target.map((v,i)=>v-origin[i])),parent=matrices[bones[j].parent];
    const local=parent?qmul46(qmul46(qinv46(parent.q),delta),parent.q):delta;
    pose[j].q=qnorm46(qmul46(local,pose[j].q));matrices=rigMatrices46(asset,pose);
    if(j===chain.root)break;
   }
  }
  for(let j=bones[chain.tip].parent;j>=0;j=bones[j].parent){pose[j].q=qblend46(before[j].q,pose[j].q,chain.weight);if(j===chain.root)break}
 }
 return pose;
}
const skinCache46=new WeakMap();
function weightedSkin46(asset,matrices){
 let weights=skinCache46.get(asset);
 if(!weights){weights=new Map();skinCache46.set(asset,weights)}
 const bones=asset.rig.bones;
 function skin(p,n,index){
  const key=index!==undefined?'v'+index:p.join(',');let ws=weights.get(key);
  if(!ws){
   const explicit=asset.rig.weights?.[index];
   if(Array.isArray(explicit)&&explicit.length&&explicit.every(w=>Array.isArray(w)&&bones[w[0]]&&Number.isFinite(w[1])&&w[1]>0))ws=explicit.map(([i,w])=>({i,w}));
   else ws=bones.map((b,i)=>({i,w:1/Math.pow(.025+Math.hypot(...p.map((v,k)=>v-b.p[k])),4)})).sort((a,b)=>b.w-a.w).slice(0,2);
   const sum=ws.reduce((a,b)=>a+b.w,0);ws=ws.map(({i,w})=>({i,w:w/sum}));weights.set(key,ws);
  }
  const P=[0,0,0],N=[0,0,0];
  for(const {i,w} of ws){const v=matrices[i](p),m=matrices[i](n,true);for(let k=0;k<3;k++){P[k]+=v[k]*w;N[k]+=m[k]*w}}
  const len=Math.hypot(...N)||1;return [P,N.map(x=>x/len)];
 }
 return asset.model.triangles.map(tr=>{const v=tr.p.map((p,i)=>skin(p,tr.n[i],tr.vi?.[i]));return {p:v.map(x=>x[0]),n:v.map(x=>x[1]),uv:tr.uv,material:tr.material}});
}
function skinPose46(asset,pose){return weightedSkin46(asset,rigMatrices46(asset,pose))}
