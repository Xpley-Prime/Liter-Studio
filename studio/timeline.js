const defaultRows42=()=>[{name:'объект',prop:'х',time:0,value:0},{name:'объект',prop:'х',time:3,value:3}];
let tlRows09=defaultRows42(),timelineEntry42=null,timelineSource42=null;
function timelineBlocks42(source){
 LiterProjectCodec.visualRanges(source);
 const marks=[...source.matchAll(/^# (>>>|<<<) ЛИТЕР ШКАЛА ([\w-]+)\r?$/gm)],blocks=[],ids=new Set();
 for(let i=0;i<marks.length;i+=2){
  const start=marks[i],end=marks[i+1];
  if(start[1]!=='>>>'||end?.[1]!=='<<<'||end[2]!==start[2]||ids.has(start[2]))throw Error('Повреждены границы блока шкалы');
  ids.add(start[2]);const last=end.index+end[0].length,text=source.slice(start.index,last),line=text.split('\n')[1],prefix='# ДАННЫЕ ШКАЛЫ ';
  if(!line?.startsWith(prefix))throw Error('В блоке шкалы нет данных');
  const data=JSON.parse(line.slice(prefix.length));
  if(data.version!==1||!Array.isArray(data.rows)||data.rows.length>512||!data.rows.every(r=>r&&typeof r.name==='string'&&typeof r.prop==='string'&&Number.isFinite(r.time)))throw Error('Неверные данные шкалы');
  blocks.push({id:start[2],at:start.index,last,text,data});
 }
 return blocks;
}
const draftsTimeline42=new WeakMap();
let timelineHistory89=null;
// Selection is editor state only. The clipboard cannot outlive its project.
let tlSelection94=new Set(),tlClipboard94=null,tlDrag94=null;
const tlIsClip94=r=>['вложенная','аудио','переход'].includes(r.prop);
const tlEnd94=r=>r.time+(tlIsClip94(r)?r.value:0);
const tlRound94=n=>Math.round(n*1e9)/1e9;
function tlSnap94(n){
 const fps=Number($('tlGrid94').value);
 return tlRound94(fps?Math.round(n*fps)/fps:Math.round(n*100)/100);
}
function tlCursor94(t){
 const end=Number($('tlSeek09').max);
 t=Math.min(end,Math.max(0,t));
 $('tlSeek09').value=t;
 $('tlClock94').textContent=t.toFixed(3)+' с';
 $('tlSeek09').setAttribute('aria-valuetext',$('tlClock94').textContent);
 const line=$('tlBar09').querySelector('i');if(line)line.style.left=(100*t/end)+'%';
}
function tlRefresh94(){
 const rows=$('tlRows09').rows,marks=$('tlBar09').querySelectorAll('.keymark');
 tlRows09.forEach((r,i)=>{
  const selected=tlSelection94.has(r);
  rows[i]?.classList.toggle('picked94',selected);
  if(marks[i])marks[i].setAttribute('aria-pressed',String(selected));
 });
 $('tlCount94').textContent='Выбрано '+tlSelection94.size;
 for(const id of ['tlCopy94','tlDelete94','tlLeft94','tlRight94'])$(id).disabled=!tlSelection94.size;
 $('tlPaste94').disabled=tlClipboard94?.project!==projectExtra10;
 $('tlSplit94').disabled=tlSelection94.size!==1||!['аудио','вложенная'].includes([...tlSelection94][0]?.prop);
}
function tlSelect94(r,extend){
 if(!extend)tlSelection94.clear();
 if(extend&&tlSelection94.has(r))tlSelection94.delete(r);else tlSelection94.add(r);
 tlRefresh94();
}
function tlCheckPositions94(rows){
 const tracks=new Map(),cameras=[];
 if(rows.filter(r=>r.prop==='вложенная').length>32||rows.filter(r=>r.prop==='переход').length>32||rows.filter(r=>r.prop==='аудио'||r.prop==='вложенная').length>64)throw Error('До 32 вложенных, 32 камерных и 64 звуковых и вложенных клипов в сумме');
 for(const r of rows){
  if(tlIsClip94(r)){if(r.prop==='переход')cameras.push(r);continue}
  if(r.prop==='событие')continue;
  const id=JSON.stringify([r.name,r.prop]);
  if(!tracks.has(id))tracks.set(id,new Set());
  const times=tracks.get(id);
  if(times.has(r.time))throw Error('Ключ на этом месте уже есть. Выберите другое время.');
  times.add(r.time);
 }
 cameras.sort((a,b)=>a.time-b.time);
 if(cameras.some((r,i)=>i&&r.time<tlEnd94(cameras[i-1])-1e-9))throw Error('Переходы камер пересекаются');
}
function tlPlace94(rows){
 if(rows.length>512)throw Error('До 512 строк в редакторе шкалы');
 const end=Number($('tlDuration09').value);
 if(rows.some(r=>r.time<0||tlEnd94(r)>end+1e-9))throw Error('Для вставки увеличьте длительность шкалы или переместите курсор');
 tlCheckPositions94(rows);
 tlRows09=rows;tlDraw09();
}
function tlShift94(delta){
 const selected=[...tlSelection94];
 if(!selected.length)return 0;
 const limit=Number($('tlDuration09').value)-Math.max(...selected.map(tlEnd94));
 return tlRound94(Math.max(-Math.min(...selected.map(r=>r.time)),Math.min(limit,delta)));
}
function tlMove94(delta){
 delta=tlShift94(delta);
 if(!delta)return;
 const moved=tlRows09.map(r=>tlSelection94.has(r)?{...r,time:tlRound94(r.time+delta)}:r);
 tlCheckPositions94(moved);
 for(const r of tlSelection94){
  if(!tlIsClip94(r)&&r.prop!=='событие'&&r.time===0&&!moved.some(x=>x.name===r.name&&x.prop===r.prop&&x.time===0))throw Error('Первый ключ дорожки должен остаться на нуле');
 }
 tlSelection94=new Set(moved.filter((r,i)=>tlSelection94.has(tlRows09[i])));
 tlRows09=moved;tlDraw09();
}
function tlBindMark94(mark,r,duration){
 const bar=$('tlBar09');
 mark.tabIndex=0;mark.setAttribute('role','button');mark.setAttribute('aria-label',mark.title);
 mark.onkeydown=e=>{
  if(e.key===' '||e.key==='Enter'){e.preventDefault();tlSelect94(r,e.ctrlKey||e.shiftKey||e.metaKey)}
 };
 mark.onpointerdown=e=>{
  if(e.button!==0||tlDrag94)return;
  e.preventDefault();mark.focus({preventScroll:true});
  if(e.ctrlKey||e.shiftKey||e.metaKey){tlSelect94(r,true);return}
  const wasSelected=tlSelection94.has(r);
  if(!wasSelected)tlSelect94(r,false);
  const width=bar.getBoundingClientRect().width,marks=bar.querySelectorAll('.keymark');
  let delta=0,dragged=false;
  const start=e.clientX,id=e.pointerId;
  mark.setPointerCapture(id);
  function finish(cancel){
   if(tlDrag94?.mark!==mark)return;
   tlDrag94=null;
   mark.onlostpointercapture=mark.onpointermove=mark.onpointerup=mark.onpointercancel=null;
   if(mark.hasPointerCapture(id))mark.releasePointerCapture(id);
   if(cancel||dragged&&!delta){tlDraw09();return}
   if(!dragged){tlSelect94(r,false);tlCursor94(r.time);return}
   try{tlMove94(delta);$('tlMsg09').textContent='Сдвиг на '+delta+' с'}
   catch(error){tlDraw09();$('tlMsg09').textContent=error.message}
  }
  tlDrag94={mark,cancel:()=>finish(true)};
  mark.onpointermove=ev=>{
   if(ev.pointerId!==id||(!dragged&&Math.abs(ev.clientX-start)<2))return;
   dragged=true;
   delta=tlShift94(tlSnap94(r.time+(ev.clientX-start)/Math.max(1,width)*duration)-r.time);
   tlRows09.forEach((row,i)=>{
    if(tlSelection94.has(row))marks[i].style.left=(100*(row.time+delta)/duration)+'%';
   });
  };
  mark.onpointerup=ev=>{if(ev.pointerId===id)finish(false)};
  mark.onpointercancel=mark.onlostpointercapture=ev=>{if(ev.pointerId===id)finish(true)};
 };
}
function tlSplit94(){
 const [r]=tlSelection94,t=+$('tlSeek09').value;
 if(!r||tlSelection94.size!==1||!['аудио','вложенная'].includes(r.prop)||t<=r.time||t>=tlEnd94(r))throw Error('Установите курсор внутри выбранного клипа');
 const left={...r,value:tlRound94(t-r.time)};
 const right={...r,time:t,value:tlRound94(tlEnd94(r)-t),offset:tlRound94((r.offset??0)+left.value*(r.prop==='вложенная'?(r.speed??1):1))};
 const next=tlRows09.flatMap(row=>row===r?[left,right]:[row]);
 tlPlace94(next);tlSelection94=new Set([right]);tlRefresh94();
}
$('tlSplit94').onclick=()=>tlTry09(tlSplit94);
$('tlCopy94').onclick=()=>{
 const rows=tlRows09.filter(r=>tlSelection94.has(r));
 if(!rows.length)return;
 tlClipboard94={project:projectExtra10,rows:structuredClone(rows)};
 $('tlMsg09').textContent='Скопировано '+rows.length+'. Установите курсор для вставки.';tlRefresh94();
};
$('tlPaste94').onclick=()=>tlTry09(()=>{
 if(tlClipboard94?.project!==projectExtra10)return;
 const added=structuredClone(tlClipboard94.rows),delta=+$('tlSeek09').value-Math.min(...added.map(r=>r.time));
 for(const r of added)r.time=tlRound94(r.time+delta);
 tlPlace94([...tlRows09,...added]);tlSelection94=new Set(added);tlRefresh94();
});
$('tlDelete94').onclick=()=>{tlRows09=tlRows09.filter(r=>!tlSelection94.has(r));tlSelection94.clear();tlDraw09()};
for(const [id,direction] of [['tlLeft94',-1],['tlRight94',1]])$(id).onclick=()=>tlTry09(()=>tlMove94(direction/(+$('tlGrid94').value||100)));
$('tlGrid94').onchange=()=>tlCursor94(tlSnap94(+$('tlSeek09').value));
$('timelineDialog09').addEventListener('keydown',e=>{
 if(e.key==='Escape'&&tlDrag94){e.preventDefault();tlDrag94.cancel();return}
 if(e.target.closest('input,select,textarea,[contenteditable=true]')||tlDrag94)return;
 const id=e.ctrlKey||e.metaKey?({KeyC:'tlCopy94',KeyV:'tlPaste94'})[e.code]:({Delete:'tlDelete94',ArrowLeft:'tlLeft94',ArrowRight:'tlRight94'})[e.key];
 if(id&&!$(id).disabled){e.preventDefault();e.stopPropagation();$(id).click()}
});
window.addEventListener('blur',()=>tlDrag94?.cancel());
$('timelineDialog09').addEventListener('close',()=>tlDrag94?.cancel());
function tlCheckTree94(){
 const blocks=timelineBlocks42(code.value),current=currentTimeline42();
 const index=blocks.findIndex(b=>b.id===timelineEntry42?.id);
 const old=blocks[index]?.data;
 if(old&&old.name!==current.name&&blocks.some(b=>b.id!==timelineEntry42?.id&&b.data.rows.some(r=>r.prop==='вложенная'&&r.name===old.name)))throw Error('Шкала используется в другом монтаже. Сначала измените ссылки на неё.');
 const entries=blocks.map(b=>b.data);
 if(index<0)entries.push(current);else entries[index]=current;
 const byName=new Map(entries.map((item,i)=>[item.name,{item,i}]));
 if(byName.size!==entries.length)throw Error('Имя шкалы уже занято');
 function check(q,rate,seen,budget){
  if(seen.has(q.name)||seen.size>4)throw Error('Шкалы: максимум 4 уровня без циклов');
  if(rate<.1-1e-9||rate>4+1e-9)throw Error('Суммарная скорость вложенной шкалы 0.1–4');
  const path=new Set(seen).add(q.name);
  for(const row of q.rows){
   if(row.prop!=='вложенная'&&row.prop!=='аудио')continue;
   if(++budget.used>64)throw Error('До 64 аудио и вложенных клипов на дерево шкалы');
   if(row.prop!=='вложенная')continue;
   const child=byName.get(row.name);
   // A hand-written definition may live in another script or module.
   if(!child)continue;
   if(child.i>=byName.get(q.name).i)throw Error('Шкалу «'+row.name+'» нужно определить до «'+q.name+'»');
   if((row.offset??0)+row.value*(row.speed??1)>child.item.duration+1e-7)throw Error('Клип выходит за границы шкалы «'+row.name+'»');
   check(child.item,rate*(row.speed??1),path,budget);
  }
 }
 for(const data of entries)check(data,data.speed??1,new Set(),{used:0});
}
const tlPresets94={
 объект:['','объект',['х','у','з','поворот','наклон','крен','ширина','высота','глубина','прозрачность']],
 свет:['свет:','лампа',['сила','радиус','х','у','з']],
 интерфейс:['гуи:','панель',['прозрачность','х','у','ширина','высота','размер','значение']],
 камера:['','камера',['обзор','х','у','з','поворот','наклон']],
 кости:['кости:','модель',['фаза','вес']]
};
function tlPreset94(){
 const [,name,props]=tlPresets94[$('tlKind94').value];
 $('tlObject94').value=name;$('tlProperty94').replaceChildren(...props.map(p=>new Option(p,p)));
 $('tlBoneLayer94').hidden=$('tlKind94').value!=='кости';
 tlPresetValues94();
}
function tlPresetValues94(){
 const key=$('tlProperty94').value;
 const [start,end]=key==='обзор'?[60,85]:['высота','глубина','ширина'].includes(key)?[1,2]:key==='размер'?[14,26]:[0,1];
 $('tlStart94').value=start;$('tlEnd94').value=end;
}
$('tlKind94').onchange=tlPreset94;$('tlProperty94').onchange=tlPresetValues94;
$('tlTrack94').onclick=()=>tlTry09(()=>{
 const kind=$('tlKind94').value,name=tlPresets94[kind][0]+$('tlObject94').value.trim();
 let prop=$('tlProperty94').value;
 const layer=$('tlBoneLayer94').value.trim();
 if(!$('tlObject94').value.trim()||kind==='кости'&&!layer)throw Error('Задайте имя цели и слоя');
 if(kind==='кости')prop+=':'+layer;
 const end=$('tlDuration09').valueAsNumber;
 const pair=['tlStart94','tlEnd94'].map((id,i)=>({name,prop,time:i?end:0,value:$(id).valueAsNumber,curve:'плавно'}));
 if(!(end>0)||pair.some(r=>!Number.isFinite(r.value)||kind==='кости'&&(r.value<0||r.value>1)))throw Error('Проверьте значения ключей и длительность');
 tlPlace94([...tlRows09,...pair]);tlSelection94=new Set(pair);tlRefresh94();
});
tlPreset94();

function timelineButtons89(){
 $('tlUndo89').disabled=!timelineHistory89?.back.length;
 $('tlRedo89').disabled=!timelineHistory89?.forward.length;
}
function timelineCapture89(){
 if(!timelineSource42||timelineSource42.project!==projectExtra10)return;
 const text=JSON.stringify(currentTimeline42());
 if(!timelineHistory89)timelineHistory89={back:[],forward:[],last:text};
 else if(text!==timelineHistory89.last){
  const h=timelineHistory89;
  h.back.push(h.last);h.last=text;h.forward.length=0;
  let bytes=0;
  for(let i=h.back.length-1;i>=0;i--){
   bytes+=2*h.back[i].length;
   if(bytes>8*1024*1024||h.back.length-i>64){h.back.splice(0,i+1);break}
  }
 }
 timelineButtons89();
}
function timelineSet89(data){
 $('tlName09').value=data.name;$('tlDuration09').value=data.duration;$('tlSpeed42').value=data.speed;
 $('tlLoop09').checked=data.loop;$('tlAuto47').checked=data.auto;tlRows09=data.rows;
}
function timelineReplay89(redo){
 if(!timelineHistory89||timelineSource42?.project!==projectExtra10)return;
 const h=timelineHistory89,from=redo?h.forward:h.back,to=redo?h.back:h.forward;
 if(!from.length)return;
 to.push(h.last);h.last=from.pop();timelineSet89(JSON.parse(h.last));tlDraw09();
}
$('tlUndo89').onclick=()=>timelineReplay89(false);
$('tlRedo89').onclick=()=>timelineReplay89(true);
for(const id of ['tlSpeed42','tlName09','tlLoop09','tlAuto47'])$(id).addEventListener('change',timelineCapture89);

$('tlExport89').onclick=()=>tlTry09(()=>{
 tlData09();
 const data=currentTimeline42();
 download(JSON.stringify({format:'liter-timeline',data},null,2),data.name.replace(/[\\/:*?"<>|]/g,'_')+'.timeline.json','application/json');
});
$('tlImport89').onclick=()=>$('tlFile89').click();
$('tlFile89').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const scope=timelineSource42,before=JSON.stringify(currentTimeline42());
 try{
  if(file.size>2*1024*1024)throw Error('До 2 МиБ на шкалу');
  const {format,data}=JSON.parse(await file.text());
  if(!scope||scope!==timelineSource42||scope.project!==projectExtra10||before!==JSON.stringify(currentTimeline42()))return;
  if(format!=='liter-timeline'||data?.version!==1||typeof data.name!=='string'||!Number.isFinite(data.duration)||!Number.isFinite(data.speed)||
    typeof data.auto!=='boolean'||typeof data.loop!=='boolean'||!Array.isArray(data.rows)||data.rows.length>512||
    data.rows.some(r=>!r||typeof r.name!=='string'||typeof r.prop!=='string'||!r.prop||!Number.isFinite(r.time)||
     r.curve!=null&&!Array.isArray(r.curve)&&!['плавно','линейно','ступень'].includes(r.curve)))throw Error('Неверные данные шкалы');
  // Use the same clip/duration checks as playback before showing imported rows.
  try{timelineSet89(data);tlData09()}catch(error){timelineSet89(JSON.parse(before));tlDraw09();throw error}
  tlDraw09();$('tlMsg09').textContent='Шкала загружена в редактор. Для записи вставьте её в код.';
 }catch(error){if(scope===timelineSource42)$('tlMsg09').textContent='Ошибка импорта: '+error.message}
};
function currentTimeline42(){
 return {version:1,name:$('tlName09').value,duration:Number($('tlDuration09').value),speed:Number($('tlSpeed42').value),loop:$('tlLoop09').checked,auto:$('tlAuto47').checked,rows:tlRows09};
}
function keepTimelineDraft42(){
 if(!timelineSource42)return;
 const {project,key}=timelineSource42;
 if(!draftsTimeline42.has(project))draftsTimeline42.set(project,new Map());
 draftsTimeline42.get(project).set(key,{data:structuredClone(currentTimeline42()),text:timelineEntry42?.text});
}
function openTimeline42(id){
 keepTimelineDraft42();

 const blocks=timelineBlocks42(code.value),select=$('tlSaved42');select.replaceChildren(new Option('Новая шкала',''));
 for(const block of blocks)select.add(new Option(block.data.name,block.id));
 timelineEntry42=blocks.find(b=>b.id===id)||(id===undefined?blocks[0]:null);
 const key=JSON.stringify([filename,activeScript,timelineEntry42?.id||'']);
 timelineSource42={project:projectExtra10,script:activeScript,name:filename,key};
 const draft=draftsTimeline42.get(projectExtra10)?.get(key);
 const data=draft&&draft.text===timelineEntry42?.text?draft.data:timelineEntry42?.data;
 select.value=timelineEntry42?.id||'';$('tlName09').value=data?.name??'сцена';
 $('tlDuration09').value=data?.duration??3;$('tlSpeed42').value=data?.speed??1;$('tlLoop09').checked=data?.loop??false;$('tlAuto47').checked=data?.auto??true;
 tlSelection94.clear();if(tlClipboard94?.project!==projectExtra10)tlClipboard94=null;
 timelineHistory89=null;$('tlSeek09').value=0;tlRows09=structuredClone(data?.rows??defaultRows42());tlDraw09();
}
function tlDraw09(){
 tlSelection94=new Set([...tlSelection94].filter(r=>tlRows09.includes(r)));
 timelineCapture89();
 const root=$('tlRows09'),bar=$('tlBar09'),duration=Math.max(.1,+$('tlDuration09').value||3);
 root.replaceChildren();bar.replaceChildren();$('tlLaneLabels47').replaceChildren();$('tlSeek09').max=duration;
 const names=[],laneOf=r=>{
  const name=r.prop==='событие'?'События':r.prop==='аудио'?'Звук · '+r.name:r.prop==='вложенная'?'Шкала · '+r.name:r.prop==='переход'?'Камеры':r.name+' · '+r.prop;
  let index=names.indexOf(name);if(index<0){index=names.length;names.push(name);const label=document.createElement('div');label.textContent=name;label.title=name;$('tlLaneLabels47').append(label);
   const lane=document.createElement('div');lane.className='tlLane47';lane.style.top=index*26+'px';bar.append(lane)}
  return index;
 };
 for(const [i,r] of tlRows09.entries()){
  const tr=document.createElement('tr'),isAudio=r.prop==='аудио',isEvent=r.prop==='событие',isNested=r.prop==='вложенная',isCamera=r.prop==='переход';
  for(const key of ['name','prop','time','value']){
   const td=document.createElement('td'),input=document.createElement(isAudio&&key==='name'?'select':'input');
   if(input.tagName==='SELECT'){
    const files=[...LiterAssets.values()].filter(a=>a.kind==='audio').map(a=>a.name);
    if(!files.includes(r.name))files.unshift(r.name);for(const f of files)input.add(new Option(f||'Выбрать звук',f));
   }else if(key==='time'||key==='value'&&!isEvent){input.type='number';input.step='any'}
   input.value=r[key];input.setAttribute('aria-label',({name:'Цель',prop:'Свойство',time:'Секунда',value:isAudio||isNested||isCamera?'Длина клипа':'Значение'})[key]);
   if((isAudio||isNested||isCamera)&&key==='prop'||isEvent&&key==='value')input.disabled=true;
   input.onchange=()=>{r[key]=input.type==='number'?Number(input.value):input.value;tlDraw09()};td.append(input);tr.append(td);
  }
  const options=document.createElement('td');
  if(isAudio){
   for(const [key,label,initial] of [['gain','Громкость',1],['offset','От начала файла, с',0]]){
    const l=document.createElement('label'),input=document.createElement('input');input.type='number';input.step='.05';input.min='0';if(key==='gain')input.max='1';input.value=r[key]??initial;
    l.append(label,input);input.onchange=()=>{r[key]=Number(input.value)};options.append(l);
   }
  }else if(isNested||isCamera){
   const fields=isCamera?[['from','Из камеры','игрок']]:[['offset','Смещение, с',0],['speed','Скорость',1]];
   for(const [key,label,initial] of fields){
    const l=document.createElement('label'),input=document.createElement('input');input.setAttribute('aria-label',label);
    if(key!=='from'){input.type='number';input.step='.05'}
    input.value=r[key]??initial;l.append(label,input);input.onchange=()=>{r[key]=key==='from'?input.value:input.valueAsNumber};options.append(l);
   }
  }else if(!isEvent){
   const curve=document.createElement('select');curve.setAttribute('aria-label','Исходящая кривая');
   for(const [value,label] of [['плавно','Плавно'],['линейно','Линейно'],['ступень','Ступень'],['bezier','Безье']])curve.add(new Option(label,value));
   curve.value=Array.isArray(r.curve)?'bezier':r.curve||'плавно';
   curve.onchange=()=>{r.curve=curve.value==='bezier'?[.25,.1,.25,1]:curve.value;tlDraw09()};options.append(curve);
   if(Array.isArray(r.curve))for(let j=0;j<4;j++){
    const label=['x1','y1','x2','y2'][j],input=document.createElement('input');input.type='number';input.step='.05';input.setAttribute('aria-label',label);input.title=label;
    input.value=r.curve[j];input.style.width='4em';input.onchange=()=>{r.curve[j]=Number(input.value)};options.append(input);
   }
  }
  tr.addEventListener('change',timelineCapture89);tr.append(options);const td=document.createElement('td'),del=document.createElement('button');del.textContent='Удалить';
  del.onclick=()=>{tlRows09.splice(i,1);tlDraw09()};td.append(del);tr.append(td);root.append(tr);
  const mark=document.createElement('span');mark.className='keymark';mark.title=r.name+' / '+r.prop+' / '+r.time;
  const lane=laneOf(r),clip=isAudio||isNested||isCamera;
  mark.style.top=(lane*26+8)+'px';mark.style.left=Math.max(0,Math.min(100,r.time/duration*100))+'%';
  if(clip){mark.classList.add('timelineClip47');if(isAudio)mark.classList.add('timelineAudio47');if(isCamera)mark.classList.add('timelineCamera47');mark.style.width=Math.max(.5,Math.min(100,r.value/duration*100))+'%';mark.style.top=(lane*26+7)+'px'}
  mark.style.cursor='ew-resize';mark.style.touchAction='none';
  tlBindMark94(mark,r,duration);bar.append(mark);
 }
 bar.style.height=Math.max(26,names.length*26)+'px';
 const line=document.createElement('i');line.style.left=(+$('tlSeek09').value/duration*100)+'%';bar.append(line);
 tlCursor94(+$('tlSeek09').value);tlRefresh94();
 bar.onpointerdown=e=>{
  if(e.target!==bar||e.button!==0||tlDrag94)return;
  const r=bar.getBoundingClientRect();
  const scrub=ev=>{if(ev.pointerId===e.pointerId)tlCursor94(tlSnap94((ev.clientX-r.left)/r.width*duration))};
  bar.setPointerCapture(e.pointerId);scrub(e);bar.onpointermove=scrub;
  bar.onlostpointercapture=()=>{bar.onpointermove=null};
 };
}
function tlData09(){
 const m=new Map(),events=[],clips=[],nested=[],cameras=[],duration=+$('tlDuration09').value,speed=+$('tlSpeed42').value;
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(speed)||speed<.1||speed>4||!$('tlName09').value.trim())throw Error('Проверьте имя, длительность и скорость');
 if(tlRows09.length>512)throw Error('До 512 строк в редакторе шкалы');
 for(const r of tlRows09){
  if(!r.name.trim()||!r.prop.trim()||!Number.isFinite(r.time)||r.time<0||r.time>duration)throw Error('Имя и время в пределах шкалы');
  if(r.prop==='событие'){events.push([r.time,r.name]);continue}
  if(!Number.isFinite(r.value))throw Error('Значение ключа должно быть числом');
  if(r.prop==='аудио'){
   const gain=r.gain??1,offset=r.offset??0;
   if(LiterAssets.get(r.name)?.kind!=='audio'||r.value<=0||r.time+r.value>duration+1e-9||!Number.isFinite(gain)||gain<0||gain>1||!Number.isFinite(offset)||offset<0)throw Error('Проверьте звук, длину, громкость и смещение клипа');
   clips.push([r.time,r.name,r.value,gain,offset]);continue;
  }
  if(r.prop==='вложенная'){
   const offset=r.offset??0,speed=r.speed??1;
   if(r.value<=0||r.time+r.value>duration+1e-9||!Number.isFinite(offset)||offset<0||!Number.isFinite(speed)||speed<.1||speed>4||r.name===$('tlName09').value)throw Error('Проверьте параметры вложенной шкалы');
   nested.push([r.time,r.name,r.value,offset,speed]);continue;
  }
  if(r.prop==='переход'){
   if(r.value<=0||r.value>30||r.time+r.value>duration+1e-9||typeof r.from!=='string'||!r.from)throw Error('Проверьте камеры и длину перехода');
   cameras.push([r.time,r.from,r.name,r.value]);continue;
  }
  if(r.name.startsWith('кости:')&&(!/^(фаза|вес):.+/.test(r.prop)||r.value<0||r.value>1))throw Error('Дорожка скелета требует слой и фазу или вес от 0 до 1');
  const k=JSON.stringify([r.name,r.prop]);if(!m.has(k))m.set(k,[]);
  if(Array.isArray(r.curve)&&!(r.curve.length===4&&r.curve.every(Number.isFinite)&&[0,2].every(i=>r.curve[i]>=0&&r.curve[i]<=1)))throw Error('Координаты времени Безье должны быть в пределах 0–1');
  m.get(k).push(r.curve?[r.time,r.value,r.curve]:[r.time,r.value]);
 }
 const tracks=[...m].map(([k,keys])=>{keys.sort((a,b)=>a[0]-b[0]);
  if(keys.length<2||keys[0][0]!==0||keys.some((key,i)=>i&&key[0]===keys[i-1][0]))throw Error('Каждая дорожка: два ключа, начиная с 0, без повторного времени');
  return [...JSON.parse(k),keys,true];
 });
 if(tracks.length>64||events.length>128||clips.length>64||nested.length>32||cameras.length>32||tracks.some(t=>t[2].length>256))throw Error('Превышен лимит дорожек, событий, клипов или ключей');
 tlCheckPositions94(tlRows09);
 if(!tracks.length&&!events.length&&!clips.length&&!nested.length&&!cameras.length)throw Error('Шкала пуста');
 return [$('tlName09').value,tracks,events,$('tlLoop09').checked,clips,duration,nested,cameras];
}
function tlCode09(){
 const a=tlData09(),literal=v=>Array.isArray(v)?'['+v.map(literal).join(', ')+']':typeof v==='boolean'?(v?'да':'нет'):JSON.stringify(v);
 return 'шкала('+a.map(literal).join(', ')+')\nскорость_шкалы('+literal(a[0])+', '+Number($('tlSpeed42').value)+')'+($('tlAuto47').checked?'\nиграй_шкалу('+literal(a[0])+')':'');
}
function saveTimeline42(){
 tlCheckTree94();
 const generated=tlCode09(),blocks=timelineBlocks42(code.value),old=blocks.find(b=>b.id===timelineEntry42?.id);
 if(timelineSource42?.project!==projectExtra10||timelineSource42.script!==activeScript||timelineSource42.name!==filename||old?.text!==timelineEntry42?.text)throw Error('Скрипт или блок шкалы изменился. Откройте шкалу заново.');
 const name=$('tlName09').value;
 if(blocks.some(b=>b.id!==old?.id&&b.data.name===name))throw Error('Имя шкалы уже занято');
 const id=old?.id||newId10(),data=currentTimeline42();
 const block='# >>> ЛИТЕР ШКАЛА '+id+'\n# ДАННЫЕ ШКАЛЫ '+JSON.stringify(data)+'\n'+generated+'\n# <<< ЛИТЕР ШКАЛА '+id;
 code.value=old?code.value.slice(0,old.at)+block+code.value.slice(old.last):code.value+'\n\n'+block+'\n';draftsTimeline42.get(projectExtra10)?.delete(timelineSource42.key);timelineSource42=null;changed();$('timelineDialog09').close();
}

function tlTry09(fn){try{fn();$('tlMsg09').textContent='Готово'}catch(e){$('tlMsg09').textContent=e.message}}
$('timeline09').onclick=()=>{if(!$('timelineDialog09').open)$('timelineDialog09').showModal();tlTry09(()=>openTimeline42())};$('tlClose09').onclick=()=>$('timelineDialog09').close();$('tlAdd09').onclick=()=>{let o=tlRows09.at(-1);tlRows09.push({name:o?.name||'объект',prop:['событие','аудио','вложенная','переход'].includes(o?.prop)?'х':o?.prop||'х',time:+$('tlSeek09').value,value:0});tlDraw09()};$('tlEvent09').onclick=()=>{tlRows09.push({name:'звук',prop:'событие',time:+$('tlSeek09').value,value:''});tlDraw09()};$('tlAudio42').onclick=()=>{const name=[...LiterAssets.values()].find(a=>a.kind==='audio')?.name;if(!name){$('tlMsg09').textContent='Сначала импортируйте аудиофайл в проект';return}const time=+$('tlSeek09').value;tlRows09.push({name,prop:'аудио',time,value:Math.min(1,Math.max(.01,+$('tlDuration09').value-time)),gain:1,offset:0});tlDraw09()};
$('tlNested47').onclick=()=>{const time=+$('tlSeek09').value;tlRows09.push({name:'дочерняя',prop:'вложенная',time,value:Math.max(.01,Math.min(1,+$('tlDuration09').value-time)),offset:0,speed:1});tlDraw09()};
$('tlCamera47').onclick=()=>{const time=+$('tlSeek09').value;tlRows09.push({name:'камера_2',prop:'переход',time,value:Math.max(.01,Math.min(1,+$('tlDuration09').value-time)),from:'игрок'});tlDraw09()};
$('tlBones47').onclick=()=>{const end=+$('tlDuration09').value;tlRows09.push({name:'кости:модель',prop:'фаза:основной',time:0,value:0},{name:'кости:модель',prop:'фаза:основной',time:end,value:1});tlDraw09()};
$('tlSaved42').onchange=()=>tlTry09(()=>openTimeline42($('tlSaved42').value));$('tlDuration09').onchange=tlDraw09;$('tlSeek09').oninput=e=>tlCursor94(tlSnap94(+e.target.value));$('tlInsert09').onclick=()=>tlTry09(saveTimeline42);$('tlPreview09').onclick=()=>tlTry09(()=>{if(!running)throw Error('Сначала запусти игру');let a=tlData09();engine.api.шкала(...a);engine.api.время_шкалы(a[0],+$('tlSeek09').value);engine.render()});$('tlPlay09').onclick=()=>tlTry09(()=>{if(!running)throw Error('Сначала запусти игру');let a=tlData09();engine.api.шкала(...a);engine.api.скорость_шкалы(a[0],Number($('tlSpeed42').value));engine.api.играй_шкалу(a[0]);$('timelineDialog09').close()});
