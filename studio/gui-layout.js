// Structured GUI editing only writes the explicitly managed GUI block.
const viewDefaults84={resolution:256,fps:30,projection:'перспектива',height:4,source:'мир',layer:'',model:'',scale:2,x:0,y:0,z:0,yaw:0,pitch:0,input:false};
function view84(o){
 const v={...viewDefaults84,...o.view};
 for(const [k,min,max] of [['resolution',120,512],['fps',1,60],['height',.1,1000],['scale',.001,10000],['x',-1e7,1e7],['y',-1e7,1e7],['z',-1e7,1e7],['yaw',-36000,36000],['pitch',-90,90]])
  if(!Number.isFinite(v[k])||v[k]<min||v[k]>max)throw Error('Камера '+o.name+': '+k+' от '+min+' до '+max);
 if(!Number.isInteger(v.resolution)||!Number.isInteger(v.fps))throw Error('Разрешение и частота должны быть целыми');
 if(!['перспектива','ортографическая'].includes(v.projection)||!['мир','слой','своя сцена'].includes(v.source)||typeof v.input!=='boolean')throw Error('Неверные параметры камеры');
 if(v.source==='слой'&&(typeof v.layer!=='string'||!v.layer.trim()||v.layer==='*'))throw Error('Укажите имя слоя сцены');
 if(v.source==='своя сцена'&&v.model&&LiterAssets.get(v.model)?.kind!=='model')throw Error('Нет модели: '+v.model);
 return v
}
// Preview and generated Liter share the same ordered calls, including the camera transform.
function cameraCalls84(o,api){
 const v=view84(o),n=JSON.stringify(o.name),lines=[];
 let scene=null,widget;
 function call(name,args,local=false){
  if(api){
   if(local)scene??=api.гуи_сцена(o.name);
   return (local?scene:api)[name](...args)
  }
  lines.push((local?'гуи_сцена('+n+').':'')+name+'('+args.map(a=>JSON.stringify(a)).join(', ')+')')
 }
 widget=call('гуи_вид3д',[o.name,o.x,o.y,o.w,o.h,v.resolution,v.fps]);
 call('гуи_проекция',[o.name,v.projection,v.height]);
 if(v.source!=='своя сцена')call('гуи_слой_сцены',[o.name,v.source==='мир'?'*':v.layer]);
 call('камера',[v.x,v.y,v.z,v.yaw,v.pitch],true);
 if(v.source==='своя сцена'&&v.model)call('модель',['модель',v.model,0,0,4,v.scale,'#ffffff'],true);
 if(api){widget.ввод=v.input;return widget}
 lines.push('гуи('+n+').ввод = '+(v.input?'да':'нет'));return lines.join('\n')
}
function cameraInspector84(o,field){
 const v={...viewDefaults84,...o.view},box=$('guiProps'),group=document.createElement('fieldset');
 const legend=document.createElement('legend');legend.textContent='Камера 3D';group.append(legend);
 function edit(title,k,options){
  const el=field(title,v[k],value=>{
   const next={...v,[k]:k==='input'?value==='да':value};
   if(k==='source'&&value==='слой'&&!next.layer)next.layer='камера';
   if(k==='source'&&value==='своя сцена'&&!next.model)next.model=[...LiterAssets.values()].find(a=>a.kind==='model')?.name||'';
   view84({...o,view:next});o.view=next
  },options);
  if(k==='input')el.value=v.input?'да':'нет';
  if(el.type==='number')el.step='any';
  group.append(el.parentElement)
 }
 edit('Источник камеры','source',['мир','слой','своя сцена']);
 if(v.source==='слой')edit('Имя слоя','layer');
 if(v.source==='своя сцена'){
  edit('Модель камеры','model',['',...[...LiterAssets.values()].filter(a=>a.kind==='model').map(a=>a.name)]);
  if(v.model)edit('Масштаб модели','scale');
 }
 if(v.source!=='своя сцена'||!v.model){
  const hint=document.createElement('p');hint.textContent='Содержимое из кода появится при запуске игры. Для предпросмотра ресурса выберите свою сцену и модель.';group.append(hint)
 }
 edit('Проекция камеры','projection',['перспектива','ортографическая']);
 if(v.projection==='ортографическая')edit('Высота проекции','height');
 for(const [title,key] of [['Камера X','x'],['Камера Y','y'],['Камера Z','z'],['Поворот камеры','yaw'],['Наклон камеры','pitch'],['Разрешение 3D','resolution'],['Частота 3D','fps']])edit(title,key);
 edit('Ввод в 3D','input',['нет','да']);box.prepend(group)
}
function layoutLocked84(o){
 const layout=guiItems.find(parent=>parent.name===o.parent)?.props?.layout;
 return o.world||layout&&layout!=='absolute'
}
function previewNode84(o){
 return [...gp.querySelectorAll('[data-widget]')].find(e=>e.dataset.widget===o.name)
}
function handle84(){
 gp.querySelector('#corner84')?.remove();
 const o=guiItems[guiSel];if(!o||layoutLocked84(o))return;
 const node=previewNode84(o);if(!node||!node.getClientRects().length)return;
 const b=document.createElement('span');b.id='corner84';b.title='Потяните за угол, чтобы изменить размер';
 b.style.cssText='position:absolute;width:14px;height:14px;cursor:nwse-resize;touch-action:none;z-index:2147483647;background:var(--accent);border:1px solid var(--bg);pointer-events:auto';
 gp.append(b);positionCorner84(node)
}
function positionCorner84(node){
 const b=$('corner84');if(!b)return;
 const r=node.getBoundingClientRect(),p=gp.getBoundingClientRect();
 b.style.left=((r.right-p.left)*gp.offsetWidth/p.width-9)+'px';b.style.top=((r.bottom-p.top)*gp.offsetHeight/p.height-9)+'px'
}
function alignButtons84(o,box){
 if(layoutLocked84(o))return;
 const row=document.createElement('div');row.className='lvtools';
 for(const [text,axis,value] of [['Слева','Х',0],['Центр X','Х',.5],['Справа','Х',1],['Сверху','У',0],['Центр Y','У',.5],['Снизу','У',1]]){
  const button=document.createElement('button');button.textContent=text;
  button.onclick=()=>{guiRemember14();o.props??={};o.props['якорь'+axis]=o.props['пивот'+axis]=value;o[axis==='Х'?'x':'y']=0;guiDraw()};
  row.append(button)
 }
 box.prepend(row)
}
function guideStops84(r){
 return [[r.left,r.left+r.width/2,r.right],[r.top,r.top+r.height/2,r.bottom]]
}
function magnetic84(d,axis,delta){
 if(!$('snap84').checked)return delta;
 let nearest=null,distance=6;
 const handles=d.resize?[d.edges[axis][2]]:d.edges[axis];
 for(const p of handles)for(const v of d.stops[axis]){
  const correction=v-p-delta;
  if(Math.abs(correction)<distance){distance=Math.abs(correction);nearest={v,correction}}
 }
 if(!nearest)return delta;
 const line=document.createElement('span'),r=gp.getBoundingClientRect();line.className='guide84';
 line.style.cssText='position:absolute;background:var(--accent);z-index:2147483646;pointer-events:none;';
 if(axis===0)Object.assign(line.style,{width:'1px',height:'100%',top:'0',left:100*(nearest.v-r.left)/r.width+'%'});
 else Object.assign(line.style,{height:'1px',width:'100%',left:'0',top:100*(nearest.v-r.top)/r.height+'%'});
 gp.append(line);return delta+nearest.correction
}
function sizePreview84(){
 const ratio=$('ratio84').value;
 if(!ratio){for(const key of ['width','height','min-height','aspect-ratio','margin'])gp.style.removeProperty(key);return}
 const [x,y]=ratio.split('/').map(Number),container=gp.parentElement;
 const w=Math.min(container.clientWidth-4,Math.max(150,container.clientHeight-4)*x/y);
 if(w<=0)return;
 Object.assign(gp.style,{aspectRatio:ratio,minHeight:'0',width:w+'px',height:(w*y/x)+'px',margin:'auto'})
}
const guiFields14=[
 ['Единицы','единицы',['%','px']],['Layout','layout',['absolute','row','column','grid']],
 ['Якорь X','якорьХ',0],['Якорь Y','якорьУ',0],['Pivot X','пивотХ',0],['Pivot Y','пивотУ',0],
 ['Слой','слой',0],['Прозрачность','прозрачность',1],['Промежуток','промежуток',0],['Отступ','отступ',0],['Столбцы','столбцы',2],
 ['Обрезка','обрезка',true],['Прокрутка','прокрутка',false],['Отключён','отключен',false],['Чёткий ретро-режим','ретро',true],
 ['Пропускать клики','сквозной',false],['Поглощать события','поглощать',true],
 ['Перетаскивание','перетаскивать',false],['Принимает drop','принимать',false]
];
let guiHistory14=[],guiFuture14=[],guiSource14='',guiPreviewEngine14=null;
const guiOldDraw14=guiDraw,guiOldCode14=guiCode,guiOldOpen14=$('guiEditor').onclick,guiOldApply14=$('guiApply').onclick;
function guiSnapshot14(){return JSON.stringify({items:guiItems,sel:guiSel})}
function guiRemember14(){let s=guiSnapshot14();if(guiHistory14.at(-1)!==s)guiHistory14.push(s);if(guiHistory14.length>80)guiHistory14.shift();guiFuture14=[]}
function guiUndo14(redo=false){let from=redo?guiFuture14:guiHistory14,to=redo?guiHistory14:guiFuture14;if(!from.length)return;to.push(guiSnapshot14());let s=JSON.parse(from.pop());guiItems=s.items;guiSel=s.sel;guiDraw()}
function guiValidate14(){let names=new Map();if(guiItems.filter(o=>o.kind==='вид3д').length>4)throw Error('Можно добавить до четырёх 3D-окон');for(let o of guiItems){if(!o.name||names.has(o.name))throw Error('Имена должны быть уникальными');names.set(o.name,o);if(!['текст','кнопка','панель','полоса','картинка','контейнер','поле','флажок','переключатель','слайдер','список','вкладки','вид3д'].includes(o.kind))throw Error('Неизвестный тип GUI');if(o.kind==='вид3д')view84(o);guiControl95(o);for(let [k,v] of Object.entries(o.props||{})){let f=guiFields14.find(f=>f[1]===k);if(!f||(Array.isArray(f[2])?!f[2].includes(v):typeof v!==typeof f[2])||(typeof v==='number'&&!Number.isFinite(v)))throw Error('Некорректное свойство GUI: '+k)}for(let k of ['x','y','w','h','size'])if(!Number.isFinite(o[k])||(['w','h','size'].includes(k)&&o[k]<=0))throw Error('Некорректный размер или координата: '+o.name)}for(const item of guiItems){
 if(item.popupTitle&&item.parent)throw Error('Игровое окно должно оставаться в корне GUI');
 if(item.kind==='вкладки'){
  const labels=item.text.split('\n');if(labels.length>64||labels.some(t=>!t.trim()))throw Error('Введите от 1 до 64 названий вкладок');
 }
 if(item.tabStrip){
  const strip=names.get(item.tabStrip),index=item.tabIndex??0;
  if(strip?.kind!=='вкладки'||!Number.isInteger(index)||index<0||index>=strip.text.split('\n').length)throw Error('Проверьте привязку страницы '+item.name);
 }
}for(let o of guiItems){let seen=new Set([o.name]),p=o.parent;while(p){if(seen.has(p))throw Error('Цикл GUI');if(seen.size>32)throw Error('Иерархия GUI глубже 32');seen.add(p);let q=names.get(p);if(!q||!['панель','контейнер'].includes(q.kind))throw Error('Родитель должен быть контейнером: '+p);p=q.parent}}}
// Form arguments come from one source for the live preview and generated Liter.
function guiControl95(o){
 const xy=[o.x,o.y,o.w,o.h],n=o.name;
 const index=o.initialIndex??0;
 if(o.kind==='поле')return [n,o.text,...xy,!!o.multiline];
 if(o.kind==='флажок')return [n,o.text,...xy,!!o.checked];
 if(o.kind==='переключатель'){
  const group=o.group??'группа';
  if(typeof group!=='string'||!group.trim())throw Error('Введите имя группы');
  return [n,group,o.text,...xy,!!o.checked];
 }
 if(o.kind==='слайдер'){
  const min=o.min??0,max=o.max??1,step=o.step??.01,value=o.initialValue??min;
  if(![min,max,value,step].every(Number.isFinite)||min>=max||step<=0||value<min||value>max)throw Error('Проверьте границы, шаг и начальное значение слайдера');
  return [n,...xy,min,max,value,step];
 }
 if(o.kind==='список'||o.kind==='вкладки'){
  const list=String(o.text??'').split('\n');
  if(list.length>(o.kind==='список'?256:64)||!Number.isInteger(index)||index<0||index>=list.length)throw Error('Проверьте варианты и начальный номер с нуля');
  return [n,list,...xy,index];
 }
 return null;
}
function guiControlFields95(o,box,field){
 if(['слайдер','вкладки','контейнер','панель','полоса','вид3д'].includes(o.kind))box.querySelector('[data-gui-prop="text"]').style.display='none';
 if(o.kind==='поле')field('Многострочный ввод',o.multiline?'да':'нет',v=>o.multiline=v==='да',['нет','да']);
 if(o.kind==='флажок'||o.kind==='переключатель'){
  if(o.kind==='переключатель')field('Группа выбора',o.group??'группа',v=>o.group=v);
  field('Отмечен при запуске',o.checked?'да':'нет',v=>o.checked=v==='да',['нет','да']);
 }
 if(o.kind==='слайдер'){
  for(const [k,name,def] of [['min','Минимум',0],['max','Максимум',1],['step','Шаг значения',.01],['initialValue','Стартовое значение',o.min??0]]){
   const f=field(name,o[k]??def,v=>{
    o[k]=v;
    if(k==='min'||k==='max')o.initialValue=Math.max(o.min??0,Math.min(o.max??1,o.initialValue??o.min??0));
   });f.step='any';
  }
 }
 if(['текст','список'].includes(o.kind)||o.kind==='поле'&&o.multiline){
  const area=document.createElement('textarea'),label=document.createElement('label');
  const title=o.kind==='список'?'Варианты по строкам':'Текст с переносами';
  area.rows=3;area.setAttribute('aria-label',title);area.value=o.text;area.style.width='100%';
  area.onchange=()=>{
   const value=area.value;
   if(o.kind==='список'&&value.split('\n').length>256){area.value=o.text;$('guiMsg').textContent='До 256 вариантов';return}
   guiRemember14();o.text=value;
   if(o.kind==='список'&&(o.initialIndex??0)>=value.split('\n').length)o.initialIndex=0;
   guiDraw();
  };
  label.append(title,area);
  box.querySelector('[data-gui-prop="text"]').replaceWith(label);
 }
 if(o.kind==='список'||o.kind==='вкладки'){
  const options=o.text.split('\n').map((v,i)=>i+' · '+v);
  field('Выбор при запуске',options[o.initialIndex??0],v=>o.initialIndex=options.indexOf(v),options);
 }
}
function guiNine95(o){
 const q=o.nine;
 return [o.name,q.image,...['top','right','bottom','left'].map(k=>q[k]??q.cut??8),q.width??8];
}

function guiSurface95(o,call){
 if(o.image)call('гуи_текстура',o.name,o.image);
 if(o.angle)call('гуи_угол',o.name,0,o.angle,0);
 if(o.world)call('гуи_в_мире',o.name,o.wx||0,o.wy||0,o.wz||5,o.ww||1,o.wh||.5);
}
function guiConstruct14(o){
 if(o.kind==='вид3д')return cameraCalls84(o);
 const args=guiControl95(o)??(o.kind==='контейнер'?[o.name,o.x,o.y,o.w,o.h]:null);
 if(!args)return null;
 return 'гуи_'+o.kind+'('+args.map(v=>typeof v==='boolean'?(v?'да':'нет'):JSON.stringify(v)).join(', ')+')';
}
guiCode=function(){guiValidate14();let all=guiItems;try{let constructors=all.map(o=>{let s=guiConstruct14(o);if(s){const calls=[];guiSurface95(o,(name,...args)=>calls.push(name+'('+args.map(v=>JSON.stringify(v)).join(', ')+')'));if(calls.length)s+='\n'+calls.join('\n');s+=`\nгуи(${JSON.stringify(o.name)}).размер = ${o.size}\nгуи(${JSON.stringify(o.name)}).видимый = ${o.show?'да':'нет'}\nгуи(${JSON.stringify(o.name)}).цвет = ${JSON.stringify(o.color)}`;}if(!s){guiItems=[o];s=guiOldCode14()}const n=JSON.stringify(o.name),v=x=>typeof x==='boolean'?(x?'да':'нет'):JSON.stringify(x);let props={х:o.x,у:o.y,ширина:o.w,высота:o.h,...o.props};for(let [k,x] of Object.entries(props))s+=`\nгуи(${n}).${k} = ${v(x)}`;return s});for(let o of all)if(o.parent)constructors.push(`гуи_родитель(${JSON.stringify(o.name)}, ${JSON.stringify(o.parent)})`);return constructors.join('\n\n')}finally{guiItems=all}};
function guiDispose14(){guiPreviewEngine14?.dispose();guiPreviewEngine14=null}
function guiRender14(){guiValidate14();sizePreview84();guiDispose14();gp.replaceChildren();let c=document.createElement('canvas'),h=document.createElement('div');c.width=320;c.height=200;c.style.cssText='width:100%;height:100%;pointer-events:none';gp.append(c,h);guiPreviewEngine14=makeEngine(c,h,()=>{},{transparent:true});let a=guiPreviewEngine14.api;
 for(let o of guiItems){let xy=[o.x,o.y,o.w,o.h],w;if(o.kind==='вид3д')w=cameraCalls84(o,a);else if(o.kind==='контейнер')w=a.гуи_контейнер(o.name,...xy);else if(guiControl95(o))w=a['гуи_'+o.kind](...guiControl95(o));else if(['панель','полоса'].includes(o.kind))w=a['гуи_'+o.kind](o.name,...xy,o.color);else w=a['гуи_'+o.kind](o.name,o.text,...xy,o.color);Object.assign(w,{х:o.x,у:o.y,ширина:o.w,высота:o.h,размер:o.size,видимый:o.show,цвет:o.color,...o.props});guiSurface95(o,(name,...args)=>a[name](...args))}
 for(let o of guiItems)if(o.parent)a.гуи_родитель(o.name,o.parent);guiPreviewEngine14.render();for(let e of gp.querySelectorAll('[data-widget]')){e.style.outline=e.dataset.widget===guiItems[guiSel]?.name?'2px solid #c5f58a':'1px dashed #ffffff55';e.style.pointerEvents='auto'}
}
guiDraw=function(){guiOldDraw14();if(guiSync09)return;try{guiRender14();$('guiMsg').textContent='Предпросмотр использует игровой GUI. Изменения сохраняются в блок GUI.'}catch(e){$('guiMsg').textContent=e.message}
 for(let [i,b] of [...$('guiList').children].entries()){let depth=0,p=guiItems[i].parent,seen=new Set();while(p&&!seen.has(p)){seen.add(p);depth++;p=guiItems.find(o=>o.name===p)?.parent}b.style.paddingLeft=(8+depth*12)+'px';b.title=guiItems[i].kind+(guiItems[i].parent?' / '+guiItems[i].parent:'')}let o=guiItems[guiSel];if(!o)return;let box=$('guiProps'),oldName=o.name;for(let e of box.querySelectorAll('input,select')){let change=e.onchange;e.onchange=()=>{guiRemember14();change?.();if(o.name!==oldName){for(let q of guiItems){if(q.parent===oldName)q.parent=o.name;if(q.tabStrip===oldName)q.tabStrip=o.name}guiDraw()}}}
 // Coordinate editing must allow negative offsets and pixel dimensions above 100.
 for(let [i,k] of [[2,'x'],[3,'y'],[4,'w'],[5,'h']]){let label=box.children[i],e=label?.querySelector('input');if(!e)continue;label.firstChild.textContent=({x:'X',y:'Y',w:'Ширина',h:'Высота'})[k];e.onchange=()=>{let n=Number(e.value);if(!Number.isFinite(n)||(['w','h'].includes(k)&&n<=0)){e.value=o[k];return}guiRemember14();o[k]=n;guiDraw()}}
 let parent=document.createElement('select');parent.setAttribute('aria-label','Родитель');parent.add(new Option('Корень',''));for(let q of guiItems)if(q!==o&&['панель','контейнер'].includes(q.kind))parent.add(new Option(q.name,q.name));parent.value=o.parent||'';parent.onchange=()=>{let previous=o.parent;o.parent=parent.value;try{guiValidate14();o.parent=previous;guiRemember14();o.parent=parent.value;guiDraw()}catch(e){o.parent=previous;parent.value=previous||'';$('guiMsg').textContent=e.message}};let label=document.createElement('label');label.append('Родитель',parent);box.append(label);
 for(let [title,key,def] of guiFields14){let label=document.createElement('label'),e=document.createElement(Array.isArray(def)?'select':'input');e.setAttribute('aria-label',title);let value=o.props?.[key]??(Array.isArray(def)?def[0]:def);if(Array.isArray(def)){for(let v of def)e.add(new Option(v,v));e.value=value}else if(typeof def==='boolean'){e.type='checkbox';e.checked=value}else{e.type='number';e.step='any';e.value=value}e.onchange=()=>{let v=Array.isArray(def)?e.value:typeof def==='boolean'?e.checked:Number(e.value);if(typeof v==='number'&&!Number.isFinite(v))return;if(['якорьХ','якорьУ','пивотХ','пивотУ','прозрачность'].includes(key))v=Math.max(0,Math.min(1,v));if(['отступ','промежуток'].includes(key))v=Math.max(0,v);if(key==='столбцы')v=Math.max(1,Math.min(32,Math.round(v)));guiRemember14();(o.props??={})[key]=v;guiDraw()};label.append(title,e);box.append(label)}
};
if(!document.body.classList.contains('game-only')){
 for(let k of ['контейнер','поле','флажок','переключатель','слайдер','список','вкладки'])$('guiType').add(new Option(k,k));
 for(let [id,title,action] of [['guiUndo14','Отменить',()=>guiUndo14()],['guiRedo14','Повторить',()=>guiUndo14(true)]]){let b=document.createElement('button');b.id=id;b.textContent=title;b.onclick=action;$('guiAdd').parentElement.append(b)}
 $('guiEditor').onclick=()=>{guiHistory14=[];guiFuture14=[];guiSource14=code.value;guiOrigin82={project:projectExtra10,script:activeScript,name:filename};guiOldOpen14()};
 $('guiType').add(new Option('Камера 3D','вид3д'));
 $('ratio84').onchange=()=>{sizePreview84();guiDraw()};
 new ResizeObserver(()=>{if($('guiDialog').open&&!guiSync09){sizePreview84();guiPreviewEngine14?.render();handle84()}}).observe(gp.parentElement);
 let add=$('guiAdd').onclick;$('guiAdd').onclick=()=>{
  if($('guiType').value==='вид3д'&&guiItems.filter(q=>q.kind==='вид3д').length>=4){$('guiMsg').textContent='Можно добавить до четырёх 3D-окон';return}
  guiRemember14();add()
 };
 let del=$('guiDel').onclick;$('guiDel').onclick=()=>{if(guiSync09)return del();if(guiSel<0)return;guiRemember14();let names=new Set([guiItems[guiSel].name]);for(let i=0;i<guiItems.length;i++)for(let o of guiItems)if(names.has(o.parent))names.add(o.name);guiItems=guiItems.filter(o=>!names.has(o.name));for(const o of guiItems)if(names.has(o.tabStrip)){delete o.tabStrip;delete o.tabIndex}guiSel=-1;guiDraw()};
 $('guiApply').onclick=()=>{try{
  if(guiOrigin82?.project!==projectExtra10||guiOrigin82.script!==activeScript||guiOrigin82.name!==filename||code.value!==guiSource14)
   throw Error('Код изменился или открыт другой скрипт. Закрой и открой GUI заново.');
  if(guiSync09)return guiOldApply14();
  guiValidate14();guiOldApply14()}catch(e){$('guiMsg').textContent=e.message}};
 $('guiDialog').addEventListener('close',guiDispose14);
 gp.style.touchAction='none';
 gp.addEventListener('pointerdown',e=>{
  if(guiSync09||guiDrag||e.button!==0)return;
  const resize=e.target.id==='corner84',node=resize&&guiItems[guiSel]?previewNode84(guiItems[guiSel]):e.target.closest('[data-widget]');if(!node)return;
  const i=guiItems.findIndex(o=>o.name===node.dataset.widget);if(i<0)return;
  e.preventDefault();e.stopImmediatePropagation();guiSel=i;
  const o=guiItems[i];if(layoutLocked84(o)){guiDraw();return}
  const parent=node.parentElement,r=parent.getBoundingClientRect(),stops=guideStops84(r);
  for(const other of parent.children)if(other!==node&&other.hasAttribute('data-widget')&&other.getClientRects().length){
   const edges=guideStops84(other.getBoundingClientRect());stops[0].push(...edges[0]);stops[1].push(...edges[1])
  }
  const px=o.props?.единицы==='px';
  guiDrag={id:e.pointerId,i,node,resize,stops,edges:guideStops84(node.getBoundingClientRect()),x:e.clientX,y:e.clientY,
   ox:o.x,oy:o.y,ow:o.w,oh:o.h,sx:(px?parent.offsetWidth:100)/Math.max(1,r.width),sy:(px?parent.offsetHeight:100)/Math.max(1,r.height)};
  gp.setPointerCapture(e.pointerId)
 },true);
 const move=gp.onpointermove,end=gp.onpointerup;
 gp.onpointermove=e=>{
  if(guiSync09)return move(e);
  const d=guiDrag;if(!d||d.id!==e.pointerId)return;
  if(!d.started){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<2)return;guiRemember14();d.started=true}
  gp.querySelectorAll('.guide84').forEach(line=>line.remove());
  const o=guiItems[d.i],round=v=>Math.round(v*100)/100;
  const dx=magnetic84(d,0,e.clientX-d.x)*d.sx,dy=magnetic84(d,1,e.clientY-d.y)*d.sy;
  if(d.resize){
   o.w=Math.max(.1,round(d.ow+dx));o.h=Math.max(.1,round(d.oh+dy));
   o.x=round(d.ox+(o.w-d.ow)*(o.props?.пивотХ||0));o.y=round(d.oy+(o.h-d.oh)*(o.props?.пивотУ||0))
  }else{o.x=round(d.ox+dx);o.y=round(d.oy+dy)}
  const w=guiPreviewEngine14?.api.гуи(o.name);
  if(w){Object.assign(w,{х:o.x,у:o.y,ширина:o.w,высота:o.h});guiPreviewEngine14.render();positionCorner84(d.node)}
 };
 function finish84(e,cancel){
  if(guiSync09)return end(e);
  const d=guiDrag;if(!d||d.id!==e.pointerId)return;
  if(cancel)Object.assign(guiItems[d.i],{x:d.ox,y:d.oy,w:d.ow,h:d.oh});
  guiDrag=null;guiDraw()
 }
 gp.onpointerup=e=>finish84(e,false);gp.onpointercancel=gp.onlostpointercapture=e=>finish84(e,true);
}
