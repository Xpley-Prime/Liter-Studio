'use strict';

const touchStickNode65=$('touchStick65');
touchStickNode65.addEventListener('pointerdown',e=>{if(!running||gamePaused63()||!(e.pointerType==='touch'||document.body.classList.contains('force-touch')))return;if(engine.stickStart(e)){e.preventDefault();e.stopPropagation();try{touchStickNode65.setPointerCapture(e.pointerId)}catch{}}},{passive:false});
touchStickNode65.addEventListener('pointermove',e=>{if(running&&!gamePaused63()&&engine.stickMove(e)){e.preventDefault();e.stopPropagation()}},{passive:false});
for(const event of ['pointerup','pointercancel','lostpointercapture'])touchStickNode65.addEventListener(event,e=>{if(engine?.stickEnd(e))e.stopPropagation()});
function physicalKey12(e){const c=e.code||'';if(/^Key[A-Z]$/.test(c))return c.slice(3).toLowerCase();if(/^Digit[0-9]$/.test(c))return c.slice(5);if(c==='Space')return ' ';if(/^(Shift|Control|Alt|Meta)(Left|Right)$/.test(c))return c.replace(/Left|Right/,'').toLowerCase();return c?c.toLowerCase():engine.key(e.key)}
function restorePointer12(canvas){
 if(canvas!==scene||!lookActive74()||matchMedia('(pointer:coarse)').matches||lockPending74)return;
 canvas.focus({preventScroll:true});if(document.pointerLockElement===canvas)return;
 lockPending74=true;
 try{
  if(!canvas.requestPointerLock)return lockFailed74();
  const p=canvas.requestPointerLock();p?.catch?.(lockFailed74)
 }catch{lockFailed74()}
}
let workspaceBusy12=false;
async function workspaceStage12(label,done,total){let d=$('workspaceProgress12');if(!d){d=document.createElement('dialog');d.id='workspaceProgress12';d.innerHTML='<strong>Загрузка рабочего пространства…</strong><p></p><progress></progress>';document.body.append(d);d.addEventListener('cancel',e=>e.preventDefault())}d.querySelector('p').textContent=total?label+' · '+Math.floor(done/total*100)+'%':label;let p=d.querySelector('progress');if(total){p.max=total;p.value=done}else p.removeAttribute('value');if(!d.open)d.showModal();await yieldWorkspace34()}
function workspaceEnd12(){$('workspaceProgress12')?.close()}

const audioTools50=(()=>{
 const validName=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=100;
 const number=(v,min,max,n)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Звук: некорректное поле «'+n+'»');return v};
 const copy=o=>JSON.parse(JSON.stringify(o));
 function validate(p,assets=null){
  if(!p||!validName(p.name)||!Array.isArray(p.tracks)||p.tracks.length<1||p.tracks.length>16||!Array.isArray(p.buses)||p.buses.length<1||p.buses.length>8)throw Error('Звуковой проект: 1–16 дорожек, 1–8 шин');
  number(p.duration,.1,120,'длительность');number(p.master,0,2,'мастер');
  let buses=new Set();for(let b of p.buses){if(!validName(b?.name)||buses.has(b.name))throw Error('Имя шины должно быть уникальным');buses.add(b.name);number(b.gain,0,2,'шина')}
  let count=0,names=new Set();
  for(let t of p.tracks){
   if(!validName(t?.name)||names.has(t.name)||!buses.has(t.bus)||!Array.isArray(t.clips))throw Error('Некорректная дорожка или шина');
   names.add(t.name);number(t.gain,0,2,'громкость');number(t.pan,-1,1,'панорама');number(t.low,-24,24,'НЧ');number(t.mid,-24,24,'СЧ');number(t.high,-24,24,'ВЧ');number(t.reverb,0,1,'реверберация');number(t.room,.1,4,'помещение');
   for(let c of t.clips){if(++count>128||typeof c?.asset!=='string'||!c.asset||c.asset.length>200||assets&&assets.get(c.asset)?.kind!=='audio')throw Error('Неизвестный аудиоресурс или более 128 клипов');
    number(c.start,0,120,'позиция');number(c.from,0,120,'вход');number(c.to,.001,120,'выход');number(c.rate,.25,4,'тон');number(c.repeat,1,64,'повтор');number(c.gain,0,2,'усиление');
    let d=(c.to-c.from)*c.repeat/c.rate;if(c.to<=c.from||!Number.isInteger(c.repeat)||c.start+d>p.duration+1e-6)throw Error('Клип выходит за пределы шкалы либо обрезан неверно');
    number(c.fadeIn,0,d,'нарастание');number(c.fadeOut,0,d,'затухание');if(c.fadeIn+c.fadeOut>d+1e-6)throw Error('Сумма переходов больше длины клипа');
   }
  }return p
 }
 function validateLibrary(list,assets){if(!Array.isArray(list)||list.length>32)throw Error('Допускается до 32 звуковых проектов');let names=new Set();for(let p of list){validate(p,assets);if(names.has(p.name))throw Error('Повторный звуковой проект');names.add(p.name)}return JSON.stringify(list).length}
 const track=(name='Дорожка 1',bus='Мастер')=>({name,bus,gain:1,pan:0,low:0,mid:0,high:0,reverb:0,room:1,clips:[]});
 const project=(name='Новый микс')=>({name,duration:12,master:1,buses:[{name:'Мастер',gain:1}],tracks:[track()]});
 const length=c=>(c.to-c.from)*c.repeat/c.rate;
 function bufferBytes(a){if(!/^data:audio\/[^;]+;base64,/i.test(a.data))throw Error('Требуется встроенный аудиофайл: '+a.name);const b=atob(a.data.slice(a.data.indexOf(',')+1));return Uint8Array.from(b,c=>c.charCodeAt(0)).buffer}
 let decodeContext=null;const cache=new WeakMap();
 async function decode(a){if(!a||a.kind!=='audio')throw Error('Нет исходного звука');if(cache.has(a))return cache.get(a);let promise=(async()=>{decodeContext??=new (window.AudioContext||window.webkitAudioContext)();const b=await decodeContext.decodeAudioData(bufferBytes(a));if(b.duration>120.0001||b.numberOfChannels>8)throw Error('Редактор: максимум 120 секунд и 8 каналов исходного файла');return b})();cache.set(a,promise);try{return await promise}catch(e){cache.delete(a);throw e}}
 function impulse(ctx,seconds,seed=123){const n=Math.max(1,Math.round(ctx.sampleRate*seconds)),b=ctx.createBuffer(2,n,ctx.sampleRate);let state=seed>>>0;for(let ch=0;ch<2;ch++){let a=b.getChannelData(ch);for(let i=0;i<n;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;a[i]=(state/4294967296*2-1)*Math.pow(1-i/n,2.8)}}return b}
 function wav(buffer){
  const n=buffer.length,ch=2,bytes=new Uint8Array(44+n*ch*2),d=new DataView(bytes.buffer),str=(i,s)=>{for(let k=0;k<s.length;k++)bytes[i+k]=s.charCodeAt(k)},sampleRate=buffer.sampleRate;
  str(0,'RIFF');d.setUint32(4,bytes.length-8,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,ch,true);d.setUint32(24,sampleRate,true);d.setUint32(28,sampleRate*ch*2,true);d.setUint16(32,ch*2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,n*ch*2,true);
  const samples=[buffer.getChannelData(0),buffer.getChannelData(Math.min(1,buffer.numberOfChannels-1))];let peak=0,clipped=0;
  for(let i=0;i<n;i++)for(let j=0;j<ch;j++){let x=samples[j][i];peak=Math.max(peak,Math.abs(x));if(Math.abs(x)>1)clipped++;d.setInt16(44+(i*ch+j)*2,Math.round(Math.max(-1,Math.min(1,x))*(x<0?32768:32767)),true)}
  return {blob:new Blob([bytes],{type:'audio/wav'}),peak,clipped}
 }
 function asData(blob){return new Promise((yes,no)=>{let fr=new FileReader();fr.onerror=()=>no(fr.error);fr.onload=()=>yes(fr.result);fr.readAsDataURL(blob)})}
 async function render(p,assets,progress=()=>{}){
  p=validate(copy(p),assets);let files=[...new Set(p.tracks.flatMap(t=>t.clips.map(c=>c.asset)))],buffers=new Map();
  for(const [i,n] of files.entries()){progress('Декодирование '+n,i,files.length+1);buffers.set(n,await decode(assets.get(n)))}
  for(const t of p.tracks)for(const c of t.clips)if(c.to>buffers.get(c.asset).duration+1e-4)throw Error('Обрезка «'+c.asset+'» выходит за пределы исходника');
  progress('Сведение дорожек',files.length,files.length+1);const ctx=new OfflineAudioContext(2,Math.ceil(p.duration*44100),44100),master=ctx.createGain();master.gain.value=p.master;master.connect(ctx.destination);
  const buses=new Map(p.buses.map(b=>{let g=ctx.createGain();g.gain.value=b.gain;g.connect(master);return [b.name,g]}));
  for(const [idx,t] of p.tracks.entries()){
   const input=ctx.createGain(),low=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter(),high=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),gain=ctx.createGain();
   low.type='lowshelf';low.frequency.value=180;low.gain.value=t.low;mid.type='peaking';mid.frequency.value=1200;mid.Q.value=.8;mid.gain.value=t.mid;high.type='highshelf';high.frequency.value=4500;high.gain.value=t.high;pan.pan.value=t.pan;gain.gain.value=t.gain;
   input.connect(low);low.connect(mid);mid.connect(high);high.connect(pan);pan.connect(gain);gain.connect(buses.get(t.bus));
   if(t.reverb>0){let rev=ctx.createConvolver(),wet=ctx.createGain();rev.buffer=impulse(ctx,t.room,123+idx);wet.gain.value=t.reverb;gain.connect(rev);rev.connect(wet);wet.connect(buses.get(t.bus))}
   for(let c of t.clips){
    let source=ctx.createBufferSource(),fade=ctx.createGain(),d=length(c),end=c.start+d;source.buffer=buffers.get(c.asset);source.playbackRate.value=c.rate;
    if(c.repeat>1){source.loop=true;source.loopStart=c.from;source.loopEnd=c.to}
    source.connect(fade);fade.connect(input);fade.gain.setValueAtTime(c.fadeIn?0:c.gain,c.start);if(c.fadeIn)fade.gain.linearRampToValueAtTime(c.gain,c.start+c.fadeIn);
    if(c.fadeOut){fade.gain.setValueAtTime(c.gain,end-c.fadeOut);fade.gain.linearRampToValueAtTime(0,end)}
    source.start(c.start,c.from);source.stop(end)
   }
  }
  const buffer=await ctx.startRendering();progress('Кодирование WAV',files.length+1,files.length+1);return {...wav(buffer),buffer}
 }
 return {validate,validateLibrary,track,project,length,decode,render,asData,copy}
})();



const preview12={audio:null,name:'',volume:1,loop:false,epoch:0,
 async play(asset){let a,epoch;try{if(this.audio&&this.name===asset.name){a=this.audio;epoch=this.epoch}else{this.stop();epoch=this.epoch;this.name=asset.name;a=this.audio=new Audio(asset.data);a.volume=this.volume;a.loop=this.loop;a.onloadedmetadata=a.ontimeupdate=a.onended=()=>this.update();this.update()}await a.play();if(epoch!==this.epoch)a.pause()}catch(e){if(epoch===this.epoch&&this.audio===a){this.stop();log('Предпрослушивание: '+e.message,true)}}},
 pause(){this.audio?.pause();this.update()},
 stop(){this.epoch++;const a=this.audio;this.audio=null;this.name='';if(a){a.pause();a.onloadedmetadata=a.ontimeupdate=a.onended=null;a.removeAttribute('src');a.load()}this.update()},
 update(){let panel=$('audioPreview12');if(!panel)return;panel.querySelector('[data-name]').textContent=this.name||'Нет предпрослушивания';let a=this.audio,t=a?.currentTime||0,d=Number.isFinite(a?.duration)?a.duration:0;panel.querySelector('[data-time]').textContent=t.toFixed(1)+' / '+d.toFixed(1)+' с';let seek=panel.querySelector('[data-seek]');seek.max=d||1;seek.value=t;seek.disabled=!d;updateSoundPreview50()}
};


let soundDraft50=null,soundOwner50=null,soundSavedName50='',soundTrackIndex50=0,soundClipIndex50=-1,soundCursor50=0,soundUndo50=[],soundRedo50=[],soundDirty50=false,soundBusy50=false,soundRevision50=0,soundDrag50=null,soundWavUrl73=null;
const audioWave50=new WeakMap(),audioWavePending50=new WeakSet();
const soundMessage50=t=>{$('soundMsg50').textContent=t};
function soundLibrary50(){return projectExtra10.audioEdits50||[]}
function storeAudioDraft50(){projectExtra10.audioDraft50={draft:audioTools50.copy(soundDraft50),savedName:soundSavedName50};changed()}
function discardAudioDraft50(){if(projectExtra10.audioDraft50){delete projectExtra10.audioDraft50;changed()}}
function audioReferenced50(name){return [...soundLibrary50(),...(projectExtra10.audioDraft50?[projectExtra10.audioDraft50.draft]:[]),...(soundOwner50===projectExtra10&&soundDraft50?[soundDraft50]:[])].some(p=>p.tracks.some(t=>t.clips.some(c=>c.asset===name)))}
function renameAudio50(old,name){const list=[...soundLibrary50(),...(projectExtra10.audioDraft50?[projectExtra10.audioDraft50.draft]:[]),...(soundOwner50===projectExtra10&&soundDraft50?[soundDraft50,...soundUndo50,...soundRedo50]:[])];for(let p of list)for(let t of p.tracks)for(let c of t.clips)if(c.asset===old)c.asset=name;soundRevision50++}
function soundReset50(value=null,name=''){
 soundDraft50=audioTools50.copy(value||audioTools50.project());soundSavedName50=name;soundTrackIndex50=0;soundClipIndex50=-1;soundCursor50=0;soundUndo50=[];soundRedo50=[];soundDirty50=false;soundRevision50++;refreshSound50()
}
function soundChange50(fn){
 if(!soundDraft50)return false;
 try{let old=audioTools50.copy(soundDraft50),next=audioTools50.copy(soundDraft50);fn(next);audioTools50.validate(next,new Map(LiterAssets));soundUndo50.push(old);if(soundUndo50.length>40)soundUndo50.shift();soundRedo50=[];soundDraft50=next;soundDirty50=true;soundRevision50++;storeAudioDraft50();refreshSound50();return true}catch(e){soundMessage50(e.message);refreshSound50();return false}
}
function soundRefreshAssets50(){
 const el=$('soundAsset50');if(!el)return;let prev=el.value;el.replaceChildren();
 for(let a of LiterAssets.values())if(a.kind==='audio'){let o=document.createElement('option');o.value=a.name;o.textContent=a.name;el.append(o)}
 if([...el.options].some(o=>o.value===prev))el.value=prev;
 $('soundAddClip50').disabled=!el.value||soundBusy50
}
function openSound50(){
 stop();if(soundOwner50!==projectExtra10){clearSoundWav73();soundOwner50=projectExtra10;soundDraft50=null}
 if(!soundDraft50){const draft=projectExtra10.audioDraft50;if(draft){soundReset50(draft.draft,draft.savedName);soundDirty50=true;soundMessage50('Восстановлен несохранённый монтаж.')}else{let first=soundLibrary50()[0];soundReset50(first,first?.name||'')}}else refreshSound50();$('soundLoop50').checked=preview12.loop;$('soundVolume50').value=preview12.volume;
 $('soundDialog50').showModal()
}
function soundWave50(t){
 let a=LiterAssets.get(t);if(!a)return null;let b=audioWave50.get(a);if(b)return b;
 if(!audioWavePending50.has(a)){audioWavePending50.add(a);audioTools50.decode(a).then(buffer=>{audioWave50.set(a,buffer);if(soundDraft50)drawSound50()}).catch(e=>soundMessage50(e.message)).finally(()=>audioWavePending50.delete(a))}return null
}
function drawSound50(){
 if(!soundDraft50)return;let c=$('soundCanvas50'),ctx=c.getContext('2d'),p=soundDraft50,w=c.width,h=32+p.tracks.length*74;if(c.height!==h)c.height=h;
 const x0=120,width=w-x0-15,sec=x=>x0+x/p.duration*width;ctx.fillStyle='#10191b';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#839d9b';ctx.font='12px system-ui';let tick=p.duration>60?10:p.duration>20?5:p.duration>8?2:p.duration>3?1:.5;
 for(let n=0;n<=p.duration+1e-8;n+=tick){let x=sec(n);ctx.strokeStyle='#2a3b3d';ctx.beginPath();ctx.moveTo(x,25);ctx.lineTo(x,h);ctx.stroke();ctx.fillText(n.toFixed(n%1?1:0)+' с',x+2,17)}
 for(const [ti,t] of p.tracks.entries()){
  const y=31+ti*74;ctx.fillStyle=ti===soundTrackIndex50?'#214238':'#1b292c';ctx.fillRect(0,y,117,70);ctx.fillStyle='#d1e4dc';ctx.font='bold 13px system-ui';ctx.fillText(t.name.slice(0,15),7,y+20);ctx.font='11px system-ui';ctx.fillText(t.bus.slice(0,15),7,y+37);ctx.fillText('×'+t.gain.toFixed(2),7,y+53);
  ctx.fillStyle='#253136';ctx.fillRect(x0,y,width,70);
  for(const [ci,clip] of t.clips.entries()){
   const start=soundDrag50?.ti===ti&&soundDrag50?.ci===ci?soundDrag50.next:clip.start,d=audioTools50.length(clip),x=sec(start),cw=Math.max(2,sec(start+d)-x),selected=ti===soundTrackIndex50&&ci===soundClipIndex50;
   ctx.save();ctx.beginPath();ctx.rect(x,y+2,cw,66);ctx.clip();ctx.fillStyle=selected?'#3c7762':'#284c49';ctx.fillRect(x,y+2,cw,66);ctx.fillStyle='#d9f0e3';ctx.font='11px system-ui';ctx.fillText(clip.asset,x+4,y+14);let buffer=soundWave50(clip.asset);
   if(buffer){let a=buffer.getChannelData(0),b=buffer.getChannelData(Math.min(1,buffer.numberOfChannels-1)),mid=y+42,cycle=(clip.to-clip.from)/clip.rate;
    ctx.strokeStyle='#91dfaa';ctx.lineWidth=1;ctx.beginPath();
    for(let i=0;i<cw;i++){let t0=i/cw*d,t1=(i+1)/cw*d,lo=0,hi=0;for(let s=0;s<12;s++){let t=t0+(t1-t0)*(s/12),idx=Math.min(a.length-1,Math.max(0,Math.floor((clip.from+(t%cycle)*clip.rate)*buffer.sampleRate)));lo=Math.min(lo,a[idx],b[idx]);hi=Math.max(hi,a[idx],b[idx])}ctx.moveTo(x+i,mid-hi*21);ctx.lineTo(x+i,mid-lo*21)}ctx.stroke();
   }else{ctx.fillStyle='#b1c4bf';ctx.fillText('Загрузка волны…',x+4,y+41)}
   ctx.strokeStyle='#ffc578';ctx.beginPath();ctx.moveTo(x,y+66);ctx.lineTo(x+cw*clip.fadeIn/d,y+23);ctx.moveTo(x+cw*(1-clip.fadeOut/d),y+23);ctx.lineTo(x+cw,y+66);ctx.stroke();ctx.restore();if(selected){ctx.strokeStyle='#d0ef9a';ctx.lineWidth=2;ctx.strokeRect(x+1,y+3,Math.max(1,cw-2),64);ctx.lineWidth=1}
  }
 }
 ctx.strokeStyle='#f6cb73';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(sec(soundCursor50),19);ctx.lineTo(sec(soundCursor50),h);ctx.stroke()
}
function refreshSound50(){
 if(!soundDraft50)return;
 const p=soundDraft50,sel=$('soundProject50');sel.replaceChildren();let empty=document.createElement('option');empty.value='';empty.textContent='Несохранённый монтаж';sel.append(empty);for(let item of soundLibrary50()){let o=document.createElement('option');o.value=item.name;o.textContent=item.name;sel.append(o)}sel.value=soundSavedName50;
 $('soundName50').value=p.name;$('soundDuration50').value=p.duration;$('soundCursor50').max=p.duration;$('soundCursor50').value=soundCursor50;
 const tr=$('soundTrack50');tr.replaceChildren();soundTrackIndex50=Math.max(0,Math.min(soundTrackIndex50,p.tracks.length-1));for(let [i,t] of p.tracks.entries()){let o=document.createElement('option');o.value=i;o.textContent=t.name;tr.append(o)}tr.value=soundTrackIndex50;
 const t=p.tracks[soundTrackIndex50];if(soundClipIndex50>=t.clips.length)soundClipIndex50=-1;
 $('soundUndo50').disabled=!soundUndo50.length;$('soundRedo50').disabled=!soundRedo50.length;$('soundRemoveTrack50').disabled=p.tracks.length===1;$('soundRemoveClip50').disabled=soundClipIndex50<0;$('soundSplit50').disabled=soundClipIndex50<0;$('soundDelete50').disabled=!soundSavedName50;
 soundRefreshAssets50();
 const box=$('soundInspector50');box.replaceChildren();
 const label=(text,el)=>{let l=document.createElement('label');el.setAttribute('aria-label',text);l.textContent=text+' ';l.append(el);box.append(l);return el};
 const input=(text,value,type,fn,min='',max='',step='any')=>{let el=document.createElement('input');el.type=type;el.value=String(value);if(type==='number'){el.min=min;el.max=max;el.step=step}el.onchange=()=>soundChange50(q=>fn(q,type==='number'?+el.value:el.value.trim()));return label(text,el)};
 const select=(text,values,value,fn)=>{let el=document.createElement('select');for(let v of values){let o=document.createElement('option');o.value=v;o.textContent=v;el.append(o)}el.value=value;const apply=()=>{if(!el.isConnected)return;const next=el.value;if(next!==value)soundChange50(q=>fn(q,next))};el.oninput=el.onchange=apply;return label(text,el)};
 const title=text=>{let b=document.createElement('b');b.textContent=text;box.append(b)};
 const button=(text,fn)=>{let b=document.createElement('button');b.textContent=text;b.onclick=fn;box.append(b);return b};
 title('Микшер');input('Мастер',p.master,'number',(q,v)=>q.master=v,0,2,.05);
 for(let [i,b] of p.buses.entries()){
  input('Шина '+b.name,b.gain,'number',(q,v)=>q.buses[i].gain=v,0,2,.05);
 }
 button('+ Шина',async()=>{let n=await literPrompt('Имя шины','Группа '+(p.buses.length+1));if(n)soundChange50(q=>q.buses.push({name:n.trim(),gain:1}))});
 if(p.buses.length>1)button('− Шина дорожки',()=>{if(t.bus===p.buses[0].name){soundMessage50('Первую шину нельзя удалить');return}if(confirm('Удалить шину «'+t.bus+'» и перевести дорожки на первую?'))soundChange50(q=>{q.buses=q.buses.filter(b=>b.name!==t.bus);for(let k of q.tracks)if(k.bus===t.bus)k.bus=q.buses[0].name})});
 title('Дорожка');const trackIndex=soundTrackIndex50,clipIndex=soundClipIndex50;let set=(k)=>(q,v)=>q.tracks[trackIndex][k]=v;
 input('Имя дорожки',t.name,'text',set('name'));select('Выходная шина',p.buses.map(b=>b.name),t.bus,set('bus'));
 for(let [name,k,min,max,step] of [['Громкость дорожки','gain',0,2,.05],['Панорама','pan',-1,1,.05],['НЧ (дБ)','low',-24,24,1],['СЧ (дБ)','mid',-24,24,1],['ВЧ (дБ)','high',-24,24,1],['Реверберация','reverb',0,1,.05],['Хвост реверберации (с)','room',.1,4,.1]])input(name,t[k],'number',set(k),min,max,step);
 title('Клип');const clip=t.clips[soundClipIndex50];if(!clip){let tip=document.createElement('small');tip.textContent='Выберите клип на шкале или добавьте исходник.';box.append(tip)}else{
  let source=document.createElement('span');source.textContent=clip.asset+' · выход '+audioTools50.length(clip).toFixed(2)+' с';box.append(source);
  const setClip=k=>(q,v)=>q.tracks[trackIndex].clips[clipIndex][k]=v;
  for(let [name,k,min,max,step] of [['Начало на шкале','start',0,p.duration,.01],['Вход исходника','from',0,120,.01],['Выход исходника','to',.001,120,.01],['Повторы','repeat',1,64,1],['Тон / скорость','rate',.25,4,.05],['Громкость клипа','gain',0,2,.05],['Нарастание','fadeIn',0,120,.01],['Затухание','fadeOut',0,120,.01]])input(name,clip[k],'number',setClip(k),min,max,step)
 }
 drawSound50()
}
function soundSelect50(){
 const c=$('soundCanvas50');return event=>{const r=c.getBoundingClientRect(),x=(event.clientX-r.left)*c.width/r.width,y=(event.clientY-r.top)*c.height/r.height,t=Math.max(0,Math.min(soundDraft50.duration,(x-120)/(c.width-135)*soundDraft50.duration)),i=Math.floor((y-31)/74);return {t,i,x,y}}
}
function bindSound50(){
 const $s=$,c=$s('soundCanvas50'),point=soundSelect50();
 $('soundClose50').onclick=()=>$('soundDialog50').close();$('soundDialog50').addEventListener('close',()=>preview12.stop());
 $('soundImport50').onclick=()=>$('assetFiles').click();
 $('soundNew50').onclick=()=>{if(!soundDirty50||confirm('Начать новый монтаж без сохранения текущего?')){discardAudioDraft50();soundReset50()}};
 $('soundProject50').onchange=e=>{const n=e.target.value,item=soundLibrary50().find(a=>a.name===n);if(soundDirty50&&!confirm('Переключить монтаж без сохранения текущего?')){e.target.value=soundSavedName50;return}discardAudioDraft50();soundReset50(item,item?.name||'')};
 $('soundName50').onchange=e=>soundChange50(q=>q.name=e.target.value.trim());$('soundDuration50').onchange=e=>soundChange50(q=>q.duration=+e.target.value);
 $('soundTrack50').onchange=e=>{soundTrackIndex50=+e.target.value;soundClipIndex50=-1;refreshSound50()};
 $('soundAddTrack50').onclick=()=>{let n=1;while(soundDraft50.tracks.some(t=>t.name==='Дорожка '+n))n++;if(soundChange50(q=>q.tracks.push(audioTools50.track('Дорожка '+n,q.buses[0].name)))){soundTrackIndex50=soundDraft50.tracks.length-1;soundClipIndex50=-1;refreshSound50()}};
 $('soundRemoveTrack50').onclick=()=>{if(soundDraft50.tracks.length>1&&(!soundDraft50.tracks[soundTrackIndex50].clips.length||confirm('Удалить дорожку и её клипы?'))){soundChange50(q=>q.tracks.splice(soundTrackIndex50,1));soundClipIndex50=-1;refreshSound50()}};
 $('soundUndo50').onclick=()=>{if(!soundUndo50.length)return;soundRedo50.push(soundDraft50);soundDraft50=soundUndo50.pop();soundDirty50=true;soundRevision50++;storeAudioDraft50();refreshSound50()};
 $('soundRedo50').onclick=()=>{if(!soundRedo50.length)return;soundUndo50.push(soundDraft50);soundDraft50=soundRedo50.pop();soundDirty50=true;soundRevision50++;storeAudioDraft50();refreshSound50()};
 $('soundAsset50').onchange=()=>{$('soundAddClip50').disabled=!$('soundAsset50').value||soundBusy50};
 $('soundAddClip50').onclick=async()=>{let name=$('soundAsset50').value,asset=LiterAssets.get(name),rev=soundRevision50,index=soundTrackIndex50;if(!asset)return;try{let b=await audioTools50.decode(asset);if(soundRevision50!==rev||soundTrackIndex50!==index||soundOwner50!==projectExtra10)return;let start=Math.min(soundCursor50,soundDraft50.duration-.01),to=Math.min(b.duration,soundDraft50.duration-start);if(to<=0)throw Error('Курсор находится за шкалой');let clip={asset:name,start,from:0,to,repeat:1,rate:1,gain:1,fadeIn:0,fadeOut:0};if(soundChange50(q=>q.tracks[index].clips.push(clip))){soundClipIndex50=soundDraft50.tracks[index].clips.length-1;refreshSound50()}}catch(e){soundMessage50(e.message)}};
 $('soundRemoveClip50').onclick=()=>{if(soundClipIndex50<0)return;soundChange50(q=>q.tracks[soundTrackIndex50].clips.splice(soundClipIndex50,1));soundClipIndex50=-1;refreshSound50()};
 $('soundSplit50').onclick=()=>{let c=soundDraft50.tracks[soundTrackIndex50].clips[soundClipIndex50];if(!c)return;let d=audioTools50.length(c),cut=soundCursor50-c.start;if(c.repeat!==1||cut<=.001||cut>=d-.001){soundMessage50('Курсор должен находиться внутри клипа с одним повтором');return}
  if(cut<c.fadeIn||d-cut<c.fadeOut){soundMessage50('Сначала уменьшите переходы: разрез не должен пересекать нарастание или затухание');return}
  if(soundChange50(q=>{let a=q.tracks[soundTrackIndex50].clips,i=soundClipIndex50,at=c.from+cut*c.rate;a.splice(i,1,{...c,to:at,fadeOut:0},{...c,from:at,start:soundCursor50,fadeIn:0})})){soundClipIndex50++;refreshSound50()}
 };
 $('soundCursor50').onchange=e=>{soundCursor50=Math.max(0,Math.min(soundDraft50.duration,+e.target.value||0));drawSound50()};
 c.onpointerdown=e=>{if(!soundDraft50||e.button!==0)return;const a=point(e);soundCursor50=a.t;$('soundCursor50').value=soundCursor50.toFixed(3);if(a.i>=0&&a.i<soundDraft50.tracks.length){soundTrackIndex50=a.i;const clips=soundDraft50.tracks[a.i].clips;let i=clips.findLastIndex(k=>a.t>=k.start&&a.t<=k.start+audioTools50.length(k));soundClipIndex50=i;if(i>=0){soundDrag50={ti:a.i,ci:i,offset:a.t-clips[i].start,next:clips[i].start,orig:clips[i].start,moved:false};c.setPointerCapture(e.pointerId)}refreshSound50()}else drawSound50()};
 c.onpointermove=e=>{if(!soundDrag50)return;let a=point(e),d=soundDrag50,clip=soundDraft50.tracks[d.ti].clips[d.ci],next=Math.max(0,Math.min(soundDraft50.duration-audioTools50.length(clip),a.t-d.offset));if(Math.abs(next-d.orig)>.005)d.moved=true;d.next=next;drawSound50()};
 c.onpointerup=()=>{if(!soundDrag50)return;let d=soundDrag50;soundDrag50=null;if(d.moved)soundChange50(q=>q.tracks[d.ti].clips[d.ci].start=d.next);else drawSound50()};
 c.onpointercancel=()=>{soundDrag50=null;drawSound50()};
 $('soundSave50').onclick=()=>{try{audioTools50.validate(soundDraft50,new Map(LiterAssets));let list=soundLibrary50().filter(x=>x.name!==soundSavedName50);if(list.some(x=>x.name===soundDraft50.name)){soundMessage50('Имя другого монтажа уже занято');return}list.push(audioTools50.copy(soundDraft50));audioTools50.validateLibrary(list,new Map(LiterAssets));projectExtra10.audioEdits50=list;soundSavedName50=soundDraft50.name;soundDirty50=false;delete projectExtra10.audioDraft50;changed();refreshSound50();soundMessage50('Монтаж сохранён в проекте; исходники не изменены.')}catch(e){soundMessage50(e.message)}};
 $('soundDelete50').onclick=()=>{if(!soundSavedName50||!confirm('Удалить монтаж? Исходные и отрендеренные файлы останутся.'))return;projectExtra10.audioEdits50=soundLibrary50().filter(x=>x.name!==soundSavedName50);delete projectExtra10.audioDraft50;changed();soundReset50()};
 $('soundPreview50').onclick=()=>renderSound50('preview');$('soundRender50').onclick=()=>renderSound50('resource');$('soundWav50').onclick=()=>renderSound50('download');$('soundPause50').onclick=()=>preview12.pause();$('soundStop50').onclick=()=>preview12.stop();$('soundVolume50').oninput=e=>{preview12.volume=+e.target.value;if(preview12.audio)preview12.audio.volume=preview12.volume};$('soundLoop50').onchange=e=>{preview12.loop=e.target.checked;if(preview12.audio)preview12.audio.loop=preview12.loop};$('soundSeek50').oninput=e=>{if(preview12.audio&&preview12.name.startsWith('Монтаж:'))preview12.audio.currentTime=+e.target.value};
}
function clearSoundWav73(){if(soundWavUrl73)URL.revokeObjectURL(soundWavUrl73);soundWavUrl73=null;const a=$('soundWavReady50');if(a){a.hidden=true;a.removeAttribute('href');delete a.dataset.auto}}
async function renderSound50(mode){
 if(soundBusy50||!soundDraft50)return;if(mode==='download')clearSoundWav73();soundBusy50=true;let rev=soundRevision50,owner=soundOwner50,p=audioTools50.copy(soundDraft50),assets=new Map(LiterAssets),name=$('soundOutput50').value.trim();
 preview12.stop();let epoch=preview12.epoch,progress=$('soundProgress50');progress.hidden=false;progress.value=0;
 for(let id of ['soundPreview50','soundRender50','soundWav50'])$(id).disabled=true;
 try{
  if(mode!=='preview'&&(!name||!name.toLowerCase().endsWith('.wav')||/[\\/:*?"<>|]/.test(name)||name.length>200))throw Error('Нужно корректное имя файла .wav');
  let result=await audioTools50.render(p,assets,(stage,done,total)=>{soundMessage50(stage+' · '+Math.round(done/Math.max(1,total)*100)+'%');progress.max=total;progress.value=done});
  if(owner!==projectExtra10||rev!==soundRevision50||[...assets].some(([n,a])=>LiterAssets.get(n)!==a))throw Error('Монтаж или ресурсы изменились во время сведения; повторите.');
  if(mode==='preview'){
   let data=await audioTools50.asData(result.blob);if(epoch!==preview12.epoch||owner!==projectExtra10||rev!==soundRevision50)return;
   preview12.loop=$('soundLoop50').checked;await preview12.play({name:'Монтаж: '+p.name,data});if(preview12.audio&&preview12.name==='Монтаж: '+p.name&&soundCursor50>0)preview12.audio.currentTime=Math.min(soundCursor50,p.duration-.001)
  }else if(mode==='resource'){
   let old=LiterAssets.get(name);if(old&&old.kind!=='audio')throw Error('Имя занято другим видом ресурса');if(old&&!confirm('Заменить ресурс «'+name+'»?'))return;
   if(p.tracks.some(t=>t.clips.some(c=>c.asset===name)))throw Error('Готовый файл не может заменить собственный исходник');
   const data=await audioTools50.asData(result.blob);if(owner!==projectExtra10||rev!==soundRevision50||LiterAssets.get(name)!==old)throw Error('Проект изменился во время записи');
   const candidate=pack();candidate.assets=candidate.assets.filter(a=>a.name!==name);candidate.assets.push({name,kind:'audio',data});validateProject10(candidate);
   reviseAssets82('Монтаж '+name,[{name,kind:'audio',data}])
  }else{soundWavUrl73=URL.createObjectURL(result.blob);const a=$('soundWavReady50');a.href=soundWavUrl73;a.download=name;a.hidden=false;a.dataset.auto=navigator.userActivation?.isActive?'yes':'no';if(a.dataset.auto==='yes')a.click()}
  soundMessage50('Готово · '+p.duration.toFixed(2)+' с · 44,1 кГц, stereo PCM · пик '+result.peak.toFixed(3)+(result.clipped?' · отсечено '+result.clipped+' отсчётов':' · без клиппинга'))
 }catch(e){soundMessage50(e.message)}finally{soundBusy50=false;progress.hidden=true;for(let id of ['soundPreview50','soundRender50','soundWav50'])$(id).disabled=false;soundRefreshAssets50()}
}
function updateSoundPreview50(){
 let seek=$('soundSeek50'),time=$('soundTime50');if(!seek||!time)return;let a=preview12.audio&&preview12.name.startsWith('Монтаж:')?preview12.audio:null,d=Number.isFinite(a?.duration)?a.duration:0,t=a?.currentTime||0;seek.max=d||1;seek.value=t;seek.disabled=!d;time.textContent=t.toFixed(2)+' / '+d.toFixed(2)+' с'
}
bindSound50();


const download=(data,name,type='application/json')=>{let u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
function assetList(){let box=$('assetList');box.replaceChildren();for(let a of LiterAssets.values()){let row=document.createElement('div');row.className='assetrow';if(a.kind==='image'){let im=document.createElement('img');im.src=a.data;row.append(im)}let t=document.createElement('span');t.textContent=({model:'OBJ',image:'Текстура',audio:'Аудио',font:'Шрифт'})[a.kind]+' · '+a.name;row.append(t);if(a.kind==='audio'){let b=document.createElement('button');b.textContent='▶';b.onclick=()=>preview12.play(a);row.append(b)}let b=document.createElement('button');b.textContent='Удалить';b.onclick=()=>{if(confirm('Удалить ресурс? Ссылающийся на него код перестанет работать.')){preview12.stop();LiterAssets.delete(a.name);assetList()}};row.append(b)}if(!LiterAssets.size)box.textContent='Ресурсов пока нет.'}
$('assets').onclick=()=>{stop();assetList();if(typeof refreshAddonConverters56==='function')refreshAddonConverters56(true);$('assetDialog').showModal()};$('assetClose').onclick=()=>$('assetDialog').close();$('assetAdd').onclick=()=>$('assetFiles').click();function gltfBytes48(uri){
 if(typeof uri!=='string'||!/^data:[^,]*;base64,/i.test(uri))throw Error('Для glTF нужны встроенные данные или GLB');
 const raw=atob(uri.slice(uri.indexOf(',')+1));if(raw.length>20*1024*1024)throw Error('Буфер glTF больше 20 МБ');
 return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
function matrixProduct48(a,b){
 const out=new Array(16).fill(0);
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];
 return out;
}
const matrixIdentity48=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function gltfMatrix48(node){
 if(node.matrix!==undefined){
  if(!Array.isArray(node.matrix)||node.matrix.length!==16||!node.matrix.every(Number.isFinite))throw Error('Некорректная матрица glTF');
  return node.matrix.slice();
 }
 const t=node.translation||[0,0,0],scale=node.scale||[1,1,1],r=node.rotation||[0,0,0,1];
 if(![t,scale,r].every(v=>Array.isArray(v)&&v.every(Number.isFinite))||t.length!==3||scale.length!==3||r.length!==4||Math.hypot(...r)<1e-8)throw Error('Некорректный TRS glTF');
 const q=qnorm46(r),out=[];
 for(let i=0;i<3;i++){const a=[0,0,0];a[i]=scale[i];out.push(...qrot46(q,a),0)}
 return [...out,...t,1];
}
async function importGLTF48(file){
 const bytes=new Uint8Array(await file.arrayBuffer());let gltf,bin=null;
 if(/\.glb$/i.test(file.name)){
  if(bytes.length<20)throw Error('Повреждённый GLB');
  const h=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||h.getUint32(8,true)!==bytes.length)throw Error('Ожидается GLB версии 2');
  for(let i=12;i<bytes.length;){
   if(i+8>bytes.length)throw Error('Повреждённый блок GLB');const len=h.getUint32(i,true),type=h.getUint32(i+4,true);i+=8;
   if(i+len>bytes.length||len%4)throw Error('Повреждённый размер блока GLB');const chunk=bytes.slice(i,i+len);i+=len;
   if(type===0x4e4f534a){if(gltf)throw Error('Повторный JSON GLB');gltf=JSON.parse(new TextDecoder().decode(chunk).trim())}
   else if(type===0x004e4942){if(bin)throw Error('Повторный BIN GLB');bin=chunk}
  }
 }else gltf=JSON.parse(new TextDecoder().decode(bytes));
 if(!gltf||String(gltf.asset?.version)!=='2.0'||!Array.isArray(gltf.meshes)||gltf.meshes.length>1000)throw Error('Нужна геометрия glTF 2.0');
 if(gltf.extensionsRequired?.length)throw Error('Обязательные расширения glTF не поддерживаются: '+gltf.extensionsRequired.join(', '));
 const buffers=(gltf.buffers||[]).map((buffer,i)=>{
  const b=buffer.uri!==undefined?gltfBytes48(buffer.uri):i===0?bin:null;
  if(!b||!Number.isInteger(buffer.byteLength)||buffer.byteLength<0||b.length<buffer.byteLength)throw Error('Некорректный буфер glTF');return b.subarray(0,buffer.byteLength);
 });
 function region(index,offset,needed){
  const view=gltf.bufferViews?.[index],buffer=view&&buffers[view.buffer],start=(view?.byteOffset||0)+offset;
  if(!view||!buffer||!Number.isInteger(view.byteLength)||!Number.isInteger(start)||offset<0||needed<0||offset+needed>view.byteLength||start+needed>buffer.length)throw Error('Данные glTF за пределами буфера');
  return new DataView(buffer.buffer,buffer.byteOffset+start,needed);
 }
 const components={5120:[1,'getInt8',127],5121:[1,'getUint8',255],5122:[2,'getInt16',32767],5123:[2,'getUint16',65535],5125:[4,'getUint32',4294967295],5126:[4,'getFloat32',1]},sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 const accessorCache=new Map();
 function accessor(index){
  if(accessorCache.has(index))return accessorCache.get(index);
  const a=gltf.accessors?.[index],component=a&&components[a.componentType],size=a&&sizes[a.type];
  if(!a||!component||!size||!Number.isInteger(a.count)||a.count<0||a.count>120000)throw Error('Некорректный accessor glTF');
  const [step,method,max]=component,values=Array.from({length:a.count},()=>new Array(size).fill(0));
  const get=(view,offset)=>{let n=view[method](offset,true);if(a.normalized&&a.componentType!==5126)n=Math.max(-1,n/max);if(!Number.isFinite(n))throw Error('Бесконечные координаты glTF');return n};
  if(a.bufferView!==undefined){
   const stride=gltf.bufferViews?.[a.bufferView]?.byteStride||step*size;
   if(!Number.isInteger(stride)||stride<step*size||stride%step)throw Error('Некорректный шаг accessor glTF');
   const view=region(a.bufferView,a.byteOffset||0,a.count?stride*(a.count-1)+step*size:0);
   for(let i=0;i<a.count;i++)for(let j=0;j<size;j++)values[i][j]=get(view,i*stride+j*step);
  }
  if(a.sparse){
   const sp=a.sparse,ind=components[sp.indices?.componentType];
   if(!Number.isInteger(sp.count)||sp.count<0||sp.count>a.count||!ind||![5121,5123,5125].includes(sp.indices.componentType))throw Error('Некорректный sparse accessor');
   const iv=region(sp.indices.bufferView,sp.indices.byteOffset||0,sp.count*ind[0]),vv=region(sp.values.bufferView,sp.values.byteOffset||0,sp.count*step*size);
   for(let i=0;i<sp.count;i++){
    const pos=iv[ind[1]](i*ind[0],true);if(pos>=a.count)throw Error('Индекс sparse за пределами accessor');
    for(let j=0;j<size;j++)values[pos][j]=get(vv,(i*size+j)*step);
   }
  }
  const decoded={values,type:a.type,componentType:a.componentType};accessorCache.set(index,decoded);return decoded;
 }
 const base=file.name.replace(/\.(gltf|glb)$/i,''),assets=[],slots=[],imageNames=new Map();
 async function imageName(index){
  if(imageNames.has(index))return imageNames.get(index);
  const image=gltf.images?.[index];if(!image)throw Error('Нет изображения glTF');
  let data,mime=image.mimeType;
  if(image.uri!==undefined){
   if(!/^data:image\/(png|jpeg|webp);base64,/i.test(image.uri))throw Error('Изображение glTF должно быть встроенным PNG/JPEG/WebP');
   data=image.uri;mime=data.slice(5,data.indexOf(';'));
  }else{
   if(!['image/png','image/jpeg','image/webp'].includes(mime))throw Error('Неподдерживаемое изображение GLB');
   const v=gltf.bufferViews?.[image.bufferView];if(!v)throw Error('Нет буфера изображения');
   const bytes=region(image.bufferView,0,v.byteLength);data=await dataURL(new Blob([bytes],{type:mime}));
  }
  const ext=mime==='image/jpeg'?'jpg':mime.split('/')[1],name=base+'-image-'+index+'.'+ext;
  assets.push(await decodeAsset(name,'image',data));imageNames.set(index,name);return name;
 }
 for(const [i,material] of (gltf.materials||[]).entries()){
  if(i>=128)throw Error('До 128 материалов');const p=material.pbrMetallicRoughness||{},factor=p.baseColorFactor||[1,1,1,1];
  if(!Array.isArray(factor)||factor.length!==4||!factor.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||factor[3]!==1||material.alphaMode&&material.alphaMode!=='OPAQUE')throw Error('Статический импорт поддерживает непрозрачные материалы');
  const color='#'+factor.slice(0,3).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
  let texture='';if(p.baseColorTexture){if(p.baseColorTexture.texCoord!==undefined&&p.baseColorTexture.texCoord!==0)throw Error('Поддерживается TEXCOORD_0');const t=gltf.textures?.[p.baseColorTexture.index];if(!t)throw Error('Нет текстуры glTF');texture=await imageName(t.source)}
  slots.push({name:'material-'+i,color,texture});
 }
 let vertexCount=0,triangles=0,uvCount=0,normalCount=0;const obj=['# Imported static glTF 2.0'];
 function appendMesh(index,matrix){
  const mesh=gltf.meshes[index];if(!mesh||!Array.isArray(mesh.primitives))throw Error('Нет mesh glTF');
  const c0=matrix.slice(0,3),c1=matrix.slice(4,7),c2=matrix.slice(8,11),x=crossParticle44(c1,c2),y=crossParticle44(c2,c0),z=crossParticle44(c0,c1),det=dot30(c0,x);
  if(Math.abs(det)<1e-12)throw Error('Вырожденная матрица glTF');
  for(const part of mesh.primitives){
   if(part.mode!==undefined&&part.mode!==4||part.extensions)throw Error('Поддерживаются обычные треугольники glTF');
   const pos=accessor(part.attributes?.POSITION),normal=part.attributes?.NORMAL!==undefined?accessor(part.attributes.NORMAL):null,uv=part.attributes?.TEXCOORD_0!==undefined?accessor(part.attributes.TEXCOORD_0):null;
   if(pos.type!=='VEC3'||normal&&(normal.type!=='VEC3'||normal.values.length!==pos.values.length)||uv&&(uv.type!=='VEC2'||uv.values.length!==pos.values.length))throw Error('Некорректные атрибуты mesh');
   const indexData=part.indices===undefined?null:accessor(part.indices);
   if(indexData&&(indexData.type!=='SCALAR'||![5121,5123,5125].includes(indexData.componentType)))throw Error('Некорректный тип индексов glTF');
   const indices=indexData?indexData.values.map(v=>v[0]):pos.values.map((_,i)=>i);
   if(!indices.length||indices.length%3||indices.some(i=>!Number.isInteger(i)||i<0||i>=pos.values.length))throw Error('Некорректные индексы треугольников');
   triangles+=indices.length/3;if(triangles>20000||vertexCount+pos.values.length>60000)throw Error('Лимит модели 20 000 треугольников');
   for(const p of pos.values){const v=[0,1,2].map(i=>matrix[i]*p[0]+matrix[4+i]*p[1]+matrix[8+i]*p[2]+matrix[12+i]);obj.push('v '+v.join(' '))}
   if(uv)for(const [u,v] of uv.values)obj.push('vt '+u+' '+(1-v));
   if(normal)for(const p of normal.values){const n=unit44([0,1,2].map(i=>(x[i]*p[0]+y[i]*p[1]+z[i]*p[2])/det));obj.push('vn '+n.join(' '))}
   const slot=part.material===undefined?null:slots[part.material];if(part.material!==undefined&&!slot)throw Error('Некорректный материал glTF');obj.push('usemtl '+(slot?.name||'__liter_default__'));
   const ref=i=>(vertexCount+i+1)+(uv?'/'+(uvCount+i+1):normal?'/':'')+(normal?'/'+(normalCount+i+1):'');
   for(let i=0;i<indices.length;i+=3){const f=indices.slice(i,i+3);if(det<0)[f[1],f[2]]=[f[2],f[1]];obj.push('f '+f.map(ref).join(' '))}
   vertexCount+=pos.values.length;if(uv)uvCount+=uv.values.length;if(normal)normalCount+=normal.values.length;
  }
 }
 const visited=new Set(),nodes=gltf.nodes||[];
 function walk(index,parent,depth){
  if(depth>128||visited.has(index)||!nodes[index])throw Error('Некорректная иерархия glTF');
  visited.add(index);const n=nodes[index],matrix=matrixProduct48(parent,gltfMatrix48(n));
  if(n.mesh!==undefined)appendMesh(n.mesh,matrix);
  for(const child of n.children||[])walk(child,matrix,depth+1);
 }
 const scene=gltf.scenes?.[gltf.scene??0];
 if(scene){for(const index of scene.nodes||[])walk(index,matrixIdentity48(),0)}
 else if(nodes.length){const child=new Set(nodes.flatMap(n=>n.children||[]));for(let i=0;i<nodes.length;i++)if(!child.has(i))walk(i,matrixIdentity48(),0)}
 else for(let i=0;i<gltf.meshes.length;i++)appendMesh(i,matrixIdentity48());
 if(!triangles)throw Error('Сцена glTF не содержит треугольников');
 const model=await decodeAsset(base+'.obj','model',obj.join('\n')+'\n');model.materials48=slots;
 const warnings=[];if(gltf.skins?.length||gltf.animations?.length)warnings.push('скелет и анимации не импортированы (статический mesh)');if(gltf.meshes.some(m=>m.primitives?.some(p=>p.attributes?.COLOR_0!==undefined)))warnings.push('цвета вершин не импортированы');
 return {assets:[model,...assets],warnings};
}


async function importAssets34(files,sceneEntry=null){
 if(workspaceBusy12)throw Error('Рабочее пространство занято');
 if(sceneEntry&&!sceneEntry.script)throw Error('Для главной сцены используйте общие ресурсы проекта');
 const accepted=[],warnings=[],names=new Set(sceneEntry?(sceneEntry.assets||[]).map(a=>a.name):LiterAssets.keys());
 for(const file of files){
  if(names.has(file.name)&&!confirm('Заменить '+file.name+'?'))continue;
  names.add(file.name);accepted.push(file);
 }
 if(!accepted.length)return;
 workspaceBusy12=true;const project=projectExtra10,staged=new Map();
 try{
  for(const [index,file] of accepted.entries()){
   for(;;){
    try{
     await workspaceStage12('Импорт ресурса: '+file.name,index,accepted.length);
     if(file.size>20*1024*1024)throw Error('Файл больше 20 МБ');
     if(/\.(gltf|glb)$/i.test(file.name)){
      const result=await importGLTF48(file);
      for(const asset of result.assets){
       if(names.has(asset.name)&&!confirm('Заменить '+asset.name+'?'))throw Error('Отменена замена '+asset.name);
      }
      for(const asset of result.assets){names.add(asset.name);staged.set(asset.name,asset)}
      for(const warning of result.warnings)warnings.push(file.name+': '+warning);break;
     }
     const fontType=/\.(ttf|otf|woff2?)$/i.exec(file.name)?.[1].toLowerCase();
     const kind=fontType?'font':/\.obj$/i.test(file.name)?'model':file.type.startsWith('image/')?'image':file.type.startsWith('audio/')||/\.(wav|mp3|ogg|m4a|flac)$/i.test(file.name)?'audio':null;
     if(!kind)throw Error('Формат не поддержан');
     let data=kind==='model'?await file.text():await dataURL(file);
     if(kind==='font')data='data:font/'+fontType+data.slice(data.indexOf(';base64,'));
     if(kind==='audio'&&!data.startsWith('data:audio/'))data=data.replace(/^data:[^;]+/,'data:audio/'+file.name.split('.').at(-1));
     const asset=await decodeAsset(file.name,kind,data);staged.set(asset.name,asset);break;
    }catch(e){if(!await workspaceRetry12(Error(file.name+': '+e.message)))return false}
   }
  }
  await workspaceStage12('Добавление ресурсов в проект',accepted.length,accepted.length);
  if(project!==projectExtra10)throw Error('Открыт другой проект. Повторите импорт.');
  if(sceneEntry){
   if(!sceneEntries28().includes(sceneEntry))throw Error('Сцена изменилась во время импорта');
   const assets=new Map((sceneEntry.assets||[]).map(a=>[a.name,a]));
   for(const {name,kind,data,materials48,texture,rig} of staged.values())assets.set(name,{name,kind,data,materials48,texture,rig});
   const library=sceneEntries28().map(e=>e===sceneEntry?{...e,assets:[...assets.values()]}:e);
   validateProject10({...pack(),sceneLibrary:library});projectExtra10.sceneLibrary=library;
   changed();sceneEditorList28();for(const warning of warnings)log(warning);return true;
  }
  reviseAssets82('Импорт ресурсов ('+staged.size+')',[...staged.values()]);
  log('Импортировано ресурсов: '+staged.size);for(const warning of warnings)log(warning);return true;
 }finally{workspaceEnd12();workspaceBusy12=false}
}
$('assetFiles').onchange=async e=>{
 const input=e.currentTarget,files=Array.from(input.files);input.value='';
 try{await importAssets34(files)}catch(error){alert(error.message)}
};
$('projectSave').onclick=()=>download(JSON.stringify({version:1,name:filename,code:code.value,assets:[...LiterAssets.values()].map(({name,kind,data})=>({name,kind,data}))}),filename.replace(/\.ter$/,'')+'.terproj');$('projectOpen').onclick=()=>$('projectFile').click();$('projectFile').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(!confirm('Заменить текущий код и ресурсы проектом?'))return;let p=JSON.parse(await f.text());if(p.version!==1||typeof p.code!=='string'||!Array.isArray(p.assets))throw Error('Некорректный проект');let m=new Map();for(let a of p.assets)m.set(a.name,await decodeAsset(a.name,a.kind,a.data));stop();await Promise.allSettled([addonClosing55,closeEditorAddons53()]);projectExtra10=Object.fromEntries(Object.entries(p).filter(([k])=>!['version','name','code','active','scripts','controls','assets'].includes(k)));managedId10=null;LiterAssets.clear();for(let [k,v] of m)LiterAssets.set(k,v);load(p.code,String(p.name||'main.ter'));log('Проект открыт: '+f.name)}catch(err){alert(err.message)}finally{e.target.value=''}};
const BEGIN='# >>> ЛИТЕР УРОВЕНЬ',END='# <<< ЛИТЕР УРОВЕНЬ';let lv=[],selected=-1,undo=[],redo=[],zoom=28,ox=0,oz=4,drag=null,mode3=false,preview=null,orbitYaw=37,orbitPitch=30,orbitDist=24,orbitDrag=null;const map=$('lvMap'),ctx=map.getContext('2d');const snap=n=>{let s=+$('lvSnap').value;return Math.round((s?Math.round(n/s)*s:n)*1000)/1000};const clone=o=>JSON.parse(JSON.stringify(o));const history=()=>{undo.push(snapshotLevel32());if(undo.length>60)undo.shift();redo=[]};function unique(n){let a=n,i=1;while(lv.some(o=>o.name===a))a=n+'_'+(++i);return a}
let openedLevel32=null;
function levelBlock32(source){
 return LiterProjectCodec.visualRanges(source).find(b=>b.kind==='level')||null
}
function levelData(){
 const block=levelBlock32(code.value);
 openedLevel32={project:projectExtra10,script:activeScript,name:filename,text:block?.text??null};
 if(!block)return [];
 const line=block.text.split('\n')[1];
 if(!line?.startsWith('# ДАННЫЕ '))throw Error('В блоке уровня отсутствуют данные объектов');
 const rows=JSON.parse(line.slice(9));
 if(!Array.isArray(rows)||rows.length>500)throw Error('Некорректный список объектов уровня');
 for(const row of rows){validateLevelComponents47(row);validateTerrainRecord49(row)}return rows;
}
function mk(o){let q=JSON.stringify,n=q(o.name);if(o.kind==='местность'){let f=`местность(${n}, ${o.x}, ${o.y}, ${o.z}, ${o.w}, ${o.d}, 16, 16, ${q(o.color)})\nсетка_высот(объект(${n}), ${q(o.heights)})\nтвердый(объект(${n}), ${o.solid?'да':'нет'})`;if(o.image)f+=`\nкартинка(объект(${n}), ${q(o.image)})`;if(o.splat49)f+=`\nматериалы_земли(${n}, ${q(o.splat49)})`;if(o.lod49)f+=`\nлод_земли(${n}, ${o.lod49.near}, ${o.lod49.far})`;if(o.vegetation49)f+=`\nрастительность_земли(${n}, ${q(o.vegetation49)})`;return f}let f=o.kind==='модель'?`модель(${n}, ${q(o.file)}, ${o.x}, ${o.y}, ${o.z}, 1, ${q(o.color)})`:o.kind==='шар'?`шар(${n}, ${o.x}, ${o.y}, ${o.z}, ${o.w}, ${q(o.color)})`:o.kind==='цилиндр'?`цилиндр(${n}, ${o.x}, ${o.y}, ${o.z}, ${o.w}, ${o.h}, ${q(o.color)})`:`куб(${n}, ${o.x}, ${o.y}, ${o.z}, ${o.w}, ${o.h}, ${o.d}, ${q(o.color)})`;let r=`${f}\nразмер(объект(${n}), ${o.w}, ${o.h}, ${o.d})\nвращай(объект(${n}), ${o.rot}, ${o.pitch}, ${o.roll})\nтвердый(объект(${n}), ${o.solid?'да':'нет'})`;if(o.image)r+=`\nкартинка(объект(${n}), ${q(o.image)})`;return r}
let levelPrefabs32=[];
const selection=new Set();
let clipboardRows=[];
function selectOnly(index){
 selection.clear();selected=index;
 if(lv[index])selection.add(lv[index]);
}
function chooseRows(index,event){
 const row=lv[index],group=row.editorGroup?lv.filter(o=>o.editorGroup===row.editorGroup):[row];
 if(event.shiftKey&&selected>=0){
  for(const o of lv.slice(Math.min(index,selected),Math.max(index,selected)+1))selection.add(o);
 }else if(event.ctrlKey||event.metaKey){
  const remove=group.every(o=>selection.has(o));
  for(const o of group)if(remove)selection.delete(o);else selection.add(o);
 }else{
  selection.clear();for(const o of group)selection.add(o);
 }
 selected=selection.has(row)?index:lv.indexOf([...selection].at(-1));
}
function selectedTree(){
 const included=new Set(selection),children=new Map();
 for(const row of lv){if(!children.has(row.parent))children.set(row.parent,[]);children.get(row.parent).push(row)}
 for(const row of included)for(const child of children.get(row.name)||[])included.add(child);
 return lv.filter(row=>included.has(row));
}
function pasteRows(rows,keepParent=false){
 if(!rows.length)return;
 if(lv.length+rows.length>500){$('lvMsg').textContent='Лимит визуального уровня — 500 объектов';return}
 const taken=new Set(lv.map(o=>o.name)),names=new Map(),groups=new Map();
 function reserve(base,used){let name=base,i=1;while(used.has(name))name=base+'_'+(++i);used.add(name);return name}
 const usedGroups=new Set(lv.map(o=>o.editorGroup).filter(Boolean));
 for(const o of rows)names.set(o.name,reserve(o.name,taken));
 for(const o of rows)if(o.editorGroup&&!groups.has(o.editorGroup))groups.set(o.editorGroup,reserve(o.editorGroup,usedGroups));
 const copies=rows.map(row=>{
  const o=clone(row);o.name=names.get(row.name);o.parent=names.get(row.parent)||(keepParent?row.parent:'')||'';
  if(o.editorGroup)o.editorGroup=groups.get(o.editorGroup);
  o.x+=1;delete o.prefab;delete o.editorLocked;return o;
 });
 for(const o of copies)if(o.kind==='модель'&&LiterAssets.get(o.file)?.kind!=='model'||o.image&&LiterAssets.get(o.image)?.kind!=='image'){
  $('lvMsg').textContent='В текущем проекте отсутствует ресурс объекта '+o.name;return;
 }
 history();lv.push(...copies);selection.clear();
 for(const o of copies)selection.add(o);selected=lv.indexOf(copies[0]);refresh();
}
function canDeleteSelection(){
 const parents=new Set([...selection].map(o=>o.name));
 return selection.size>0&&![...selection].some(o=>o.editorLocked)&&!lv.some(o=>o.editorLocked&&parents.has(o.parent));
}
function deleteSelection(){
 if(!canDeleteSelection())return;
 history();const removed=new Set([...selection].map(o=>o.name));
 lv=lv.filter(o=>!selection.has(o));for(const o of lv)if(removed.has(o.parent))delete o.parent;
 selectOnly(-1);refresh();
}
$('lvGroup').onclick=async()=>{
 const groupRows=[...selection],name=(await literPrompt('Имя группы','Группа'))?.trim();
 if(!name||groupRows.length<2||groupRows.some(o=>!lv.includes(o)||o.editorLocked))return;
 if(lv.some(o=>o.editorGroup===name&&!groupRows.includes(o))){$('lvMsg').textContent='Группа с таким именем уже существует';return}
 history();for(const o of groupRows)o.editorGroup=name;refresh();
};
$('lvUngroup').onclick=()=>{history();for(const o of selection)delete o.editorGroup;refresh()};
$('lvCopy').onclick=()=>{clipboardRows=clone(selectedTree());$('lvPaste').disabled=!clipboardRows.length};
$('lvPaste').onclick=()=>pasteRows(clipboardRows);
$('levelDialog').addEventListener('keydown',e=>{
 if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.target.closest('input,select,textarea,[contenteditable="true"]'))return;
 const button={KeyC:'lvCopy',KeyV:'lvPaste'}[e.code];
 if(button&&!$(button).disabled){e.preventDefault();e.stopPropagation();$(button).click()}
});

function snapshotLevel32(){return {rows:clone(lv),assets:levelPrefabs32}}
function restoreLevelEdit32(state){lv=state.rows;levelPrefabs32=state.assets;selectOnly(-1);refresh()}
function capturePrefab32(root,name){
 const descendants=new Map();
 for(const row of lv){
  if(!descendants.has(row.parent))descendants.set(row.parent,[]);
  descendants.get(row.parent).push(row);
 }
 const nodes=[],queue=[root];levelRelations31();
 for(let i=0;i<queue.length;i++){
  const row=queue[i],node={name:row.name,parent:row===root?'':row.parent};
  for(const k of prefabFields32)if(row[k]!==undefined)node[k]=clone(row[k]);
  node.x-=root.x;node.y-=root.y;node.z-=root.z;nodes.push(node);
  queue.push(...descendants.get(row.name)||[]);
 }
 return {version:1,id:newId10(),name,nodes};
}
function refreshPrefab32(){
 const select=$('lvPrefabs32'),value=select.value;
 select.replaceChildren(new Option('Префабы проекта',''));
 for(const item of levelPrefabs32)select.add(new Option(item.name,item.id));
 if(levelPrefabs32.some(item=>item.id===value))select.value=value;
 $('lvSpawn32').disabled=!select.value;$('lvCapture32').disabled=selected<0;
}
$('lvPrefabs32').onchange=refreshPrefab32;
$('lvCapture32').onclick=async()=>{
 const root=lv[selected];if(!root)return;
 try{
  const name=(await literPrompt('Имя префаба',root.name))?.trim();if(!name)return;
  const item=capturePrefab32(root,name);
  checkPrefabLibrary32([...levelPrefabs32,item]);history();levelPrefabs32=[...levelPrefabs32,item];refresh();
  $('lvPrefabs32').value=item.id;refreshPrefab32();
 }catch(e){$('lvMsg').textContent=e.message}
};
$('lvSpawn32').onclick=async()=>{
 const asset=levelPrefabs32.find(item=>item.id===$('lvPrefabs32').value);if(!asset)return;
 try{
  const prefix=(await literPrompt('Имя экземпляра',unique(asset.name)))?.trim();if(!prefix)return;
  const origin=[snap(ox),0,snap(oz)],rows=prefabRows32(asset,prefix,origin),taken=new Set(lv.map(o=>o.name));
  if(lv.length+rows.length>500)throw Error('Лимит визуального уровня — 500 объектов');
  if(rows.some(row=>taken.has(row.name)))throw Error('Имя одного из объектов уже занято');
  rows.forEach((row,i)=>{row.prefab={asset:asset.id,node:asset.nodes[i].name,instance:prefix,origin,overrides:{}}});
  history();const index=lv.length;lv.push(...rows);selectOnly(index);refresh();
 }catch(e){$('lvMsg').textContent=e.message}
};
function serializedLevel32(){
 const rows=clone(lv),assets=new Map(levelPrefabs32.map(asset=>[asset.id,asset]));
 for(const row of rows){
  if(!row.prefab)continue;
  const ref=row.prefab,asset=assets.get(ref.asset),base=asset?.nodes.find(n=>n.name===ref.node);
  if(!base){delete row.prefab;continue} // A plain .ter script retains baked geometry without project resources.
  const isRoot=base===asset.nodes[0],prefix=ref.instance;
  const expected={...base,name:isRoot?prefix:prefix+'/'+base.name,parent:isRoot?'':(base.parent===asset.nodes[0].name?prefix:prefix+'/'+base.parent)};
  ['x','y','z'].forEach((k,i)=>expected[k]+=ref.origin[i]);
  ref.overrides={};
  for(const k of ['name','parent',...prefabFields32]){
   if(JSON.stringify(row[k]??null)!==JSON.stringify(expected[k]??null))ref.overrides[k]=row[k]??null;
  }
 }
 return rows;
}
function writeLevelPose(row,pose){
 Object.assign(row,{x:pose.х,y:pose.у,z:pose.з,w:pose.ширина,h:pose.высота,d:pose.глубина,
  rot:pose.поворот,pitch:pose.наклон,roll:pose.крен});
}
let localInspector=false;
function parentSpace(row){
 if(!row.parent||!localInspector)return null;
 const parent=lv.find(o=>o.name===row.parent);
 if(!parent)return null;
 const base=levelPose31(parent),q=localFrom30(levelPose31(row),base);
 return {base,values:{x:q.x,y:q.y,z:q.z,pitch:q.rotation[0],rot:q.rotation[1],roll:q.rotation[2],w:q.scale[0],h:q.scale[1],d:q.scale[2]}};
}
function levelPose31(o){
 return pose30({х:o.x,у:o.y,з:o.z,ширина:o.w,высота:o.h,глубина:o.d,поворот:o.rot,наклон:o.pitch,крен:o.roll});
}
function levelRelations31(){
 const byName=new Map(lv.map(o=>[o.name,o]));
 for(const o of lv){
  const seen=new Set([o]);let parent=o.parent;
  while(parent){
   const object=byName.get(parent);
   if(!object)throw Error('Нет родителя «'+parent+'» для '+o.name);
   if(seen.has(object))throw Error('Цикл в иерархии уровня');
   seen.add(object);parent=object.parent;
  }
 }
}
function cascadeLevel31(root,was){
 const todo=[[root,was]];
 while(todo.length){
  const [parent,old]=todo.pop(),next=levelPose31(parent);
  for(const child of lv)if(child.parent===parent.name&&!child.editorLocked){
   const before=levelPose31(child),after={};
   composeWorld30(after,localFrom30(before,old),next);
   writeLevelPose(child,after);
   todo.push([child,before]);
  }
 }
}
function levelParentField31(box,o){
 if(o.kind==='местность')return;
 const label=document.createElement('label'),el=document.createElement('select');
 label.append('Родитель',el);el.setAttribute('aria-label','Родитель');el.add(new Option('Корень',''));
 const blocked=new Set([o.name]);
 for(let pass=0;pass<lv.length;pass++){const n=blocked.size;for(const item of lv)if(blocked.has(item.parent))blocked.add(item.name);if(blocked.size===n)break}
 for(const candidate of lv)if(!blocked.has(candidate.name)&&candidate.kind!=='местность')el.add(new Option(candidate.name,candidate.name));
 el.value=o.parent??'';el.disabled=!!o.editorLocked;
 el.onchange=()=>{if(el.value&&o.components47?.physics?.mode==='динамическое'){$('lvMsg').textContent='Динамическое тело должно быть корневым';el.value=o.parent||'';return}history();o.parent=el.value;refresh()};
 box.append(label);
}
function levelCode(){let names=new Set();for(let o of lv){if(!o.name||names.has(o.name))throw Error('Имена объектов должны быть уникальными и непустыми');names.add(o.name);if(o.kind==='модель'&&!LiterAssets.has(o.file))throw Error('Выбери OBJ для '+o.name);if(o.image&&!LiterAssets.has(o.image))throw Error('Нет текстуры '+o.image);validateTerrainRecord49(o);if(o.splat49)terrainTools49.material({nx:16,nz:16},o.splat49,n=>LiterAssets.get(n)?.kind==='image');if(o.vegetation49)terrainTools49.plants(o.vegetation49,n=>LiterAssets.get(n)?.kind==='model')}levelRelations31();return [...lv.map(o=>{
 const code=mk(o);
 if(o.renderLayer===undefined||o.renderLayer==='основной')return code;
 if(!validRenderLayer41(o.renderLayer))throw Error('Некорректный слой рендеринга у '+o.name);
 return code+'\nслой_рендера('+JSON.stringify(o.name)+', '+JSON.stringify(o.renderLayer)+')';
}),...lv.filter(o=>o.parent).map(o=>'смени_родителя('+JSON.stringify(o.name)+', '+JSON.stringify(o.parent)+', да)'),...lv.flatMap(row=>levelComponentCommands47(row).map(([method,...args])=>method+'('+args.map(literValue47).join(', ')+')'))].join('\n\n')}
function apply(){try{let body=levelCode(),block=BEGIN+'\n# ДАННЫЕ '+JSON.stringify(serializedLevel32())+'\n'+body+'\n'+END;
 const existing=levelBlock32(code.value);
 if(!openedLevel32||openedLevel32.project!==projectExtra10||openedLevel32.script!==activeScript||openedLevel32.name!==filename||
    openedLevel32.text!==(existing?.text??null))
  throw Error('Скрипт или блок уровня изменился. Снова откройте сцену перед применением.');
 if(existing){
  if(!confirm('Заменить сгенерированный блок уровня? Ручные изменения внутри блока будут заменены.'))return false;
  code.value=code.value.slice(0,existing.start)+block+code.value.slice(existing.end);
 }else code.value=block+'\n\n'+code.value;
 if(levelPrefabs32.length||projectExtra10.levelPrefabs)projectExtra10.levelPrefabs=clone(levelPrefabs32);changed();$('levelDialog').close();return true}catch(e){$('lvMsg').textContent=e.message;return false}}
function projectPoint(x,z){return [map.width/2+(x-ox)*zoom,map.height/2-(z-oz)*zoom]}
function screenPoint(e){let r=map.getBoundingClientRect();return [(e.clientX-r.left)*map.width/r.width,(e.clientY-r.top)*map.height/r.height]}
function worldPoint(p){return [ox+(p[0]-map.width/2)/zoom,oz-(p[1]-map.height/2)/zoom]}
function preparePreview42(){preview??=makeEngine($('lv3D'),$('lvHud'),()=>{});preview.reset();preview.api.фон('#252d35');preview.api.туман(.012);preview.api.ретро(420,0);
 Liter.runtime(preview.api,{validateMember:preview.validateMember}).start(Liter.compile(levelCode()));
 for(const o of lv){
  if(o.parent)preview.api.смени_родителя(o.name,null,true);
  if(o.editorHidden)preview.api.видимость(o.name,false);
 }
}
function draw(rebuild=true){$('lvToolbox').hidden=!mode3;
 if(mode3){try{if(rebuild||!preview)preparePreview42();let a=orbitYaw*Math.PI/180,b=orbitPitch*Math.PI/180;preview.api.камера(ox+Math.sin(a)*Math.cos(b)*orbitDist,Math.sin(b)*orbitDist,oz-Math.cos(a)*Math.cos(b)*orbitDist,-orbitYaw,-orbitPitch);preview.render();drawHandles42();$('lvMsg').textContent='ЛКМ — вращение · ПКМ/Shift — сдвиг · колесо — масштаб.'}catch(e){$('lvMsg').textContent=e.message}return}gizmo42.replaceChildren();let w=map.width,h=map.height;ctx.fillStyle='#11171d';ctx.fillRect(0,0,w,h);let [xmin,zmax]=worldPoint([0,0]),[xmax,zmin]=worldPoint([w,h]);let step=Math.max(1,Math.ceil(12/zoom));ctx.lineWidth=1;for(let x=Math.floor(xmin/step)*step;x<xmax;x+=step){let [px]=projectPoint(x,0);ctx.strokeStyle=x===0?'#976654':'#29343d';ctx.beginPath();ctx.moveTo(px,0);ctx.lineTo(px,h);ctx.stroke()}for(let z=Math.floor(zmin/step)*step;z<zmax;z+=step){let [,py]=projectPoint(0,z);ctx.strokeStyle=z===0?'#527c77':'#29343d';ctx.beginPath();ctx.moveTo(0,py);ctx.lineTo(w,py);ctx.stroke()}for(let i=0;i<lv.length;i++){let o=lv[i];if(o.editorHidden)continue;let [x,y]=projectPoint(o.x,o.z);ctx.save();ctx.translate(x,y);ctx.rotate(o.rot*Math.PI/180);ctx.fillStyle=o.color+'65';ctx.strokeStyle=selection.has(o)?'#c5f58a':o.color;ctx.lineWidth=selection.has(o)?3:1.5;ctx.beginPath();if(['шар','цилиндр'].includes(o.kind))ctx.ellipse(0,0,Math.max(3,o.w*zoom/2),Math.max(3,o.d*zoom/2),0,0,Math.PI*2);else ctx.rect(-o.w*zoom/2,-o.d*zoom/2,Math.max(4,o.w*zoom),Math.max(4,o.d*zoom));ctx.fill();ctx.stroke();if(o.kind==='местность'){for(let j=0;j<16;j++)for(let k=0;k<16;k++){let a=o.heights[j*17+k],v=Math.max(0,Math.min(1,.5+a*.15));if(o.splat49){const g=editorLandGrid49(o),rgb=[0,0,0];for(let l=0;l<o.splat49.layers.length;l++){const w=terrainTools49.weightAt(g,o.splat49,(k+.5)/16,(j+.5)/16,l),c=terrainTools49.rgb(o.splat49.layers[l].color);for(let n=0;n<3;n++)rgb[n]+=c[n]*w*(.65+.35*v)}ctx.fillStyle='rgb('+rgb.map(Math.round).join(',')+')'}else ctx.fillStyle=`rgba(${Math.round(v*180)},${Math.round(v*220)},${Math.round(v*130)},.6)`;ctx.fillRect((k/16-.5)*o.w*zoom,(.5-(j+1)/16)*o.d*zoom,o.w*zoom/16,o.d*zoom/16)}ctx.strokeStyle='#c5f58a55';ctx.lineWidth=.5;for(let j=0;j<=16;j++){ctx.beginPath();ctx.moveTo((j/16-.5)*o.w*zoom,-o.d*zoom/2);ctx.lineTo((j/16-.5)*o.w*zoom,o.d*zoom/2);ctx.stroke();ctx.beginPath();ctx.moveTo(-o.w*zoom/2,(j/16-.5)*o.d*zoom);ctx.lineTo(o.w*zoom/2,(j/16-.5)*o.d*zoom);ctx.stroke()}drawTerrainDraft49(o)}ctx.restore();ctx.font='12px system-ui';ctx.fillStyle='#e2e8e8';ctx.fillText(o.name,x+5,y-5)}$('lvInfo').textContent='X/Z · '+lv.length+' объектов · '+Math.round(zoom)+' px/м'}
function props(){let box=$('lvProps');box.replaceChildren();let o=lv[selected];if(!o){box.textContent='Выбери объект';return}const space=parentSpace(o);
 if(o.parent){
  const label=document.createElement('label'),select=document.createElement('select');
  label.append('Координаты',select);select.setAttribute('aria-label','Координаты');
  select.add(new Option('Мировые','world'));select.add(new Option('Родителя','local'));
  select.value=localInspector?'local':'world';select.onchange=()=>{localInspector=select.value==='local';props()};box.append(label);
 }
 let field=(label,key,type,options)=>{let l=document.createElement('label'),el=document.createElement(options?'select':'input');l.append(label,el);el.setAttribute('aria-label',label);if(options)for(let [v,n] of options)el.append(new Option(n,v));else el.type=type;if(type==='checkbox')el.checked=o[key];else el.value=space&&Object.hasOwn(space.values,key)?Number(space.values[key].toPrecision(12)):o[key]??(key==='renderLayer'?'основной':'');if(type==='number')el.step='0.1';
 el.disabled=!!o.editorLocked&&key!=='editorLocked'&&key!=='editorHidden';
 el.onchange=()=>{let v=type==='checkbox'?el.checked:type==='number'?Number(el.value):el.value;if(type==='number'&&(!Number.isFinite(v)||(['w','h','d'].includes(key)&&v<=0))){props();return}if(key==='name'&&(!v.trim()||lv.some(other=>other!==o&&other.name===v))){$('lvMsg').textContent='Введите уникальное непустое имя';props();return}
 if(key==='renderLayer'){v=v||'основной';if(!validRenderLayer41(v)){$('lvMsg').textContent='Выберите имя слоя. Звёздочка обозначает все слои камеры.';props();return}}
 const old=levelPose31(o);history();
 if(key==='name')for(const child of lv)if(child.parent===o.name)child.parent=v;
 if(space&&Object.hasOwn(space.values,key)){
  const pose={},q={...space.values,[key]:v};
  composeWorld30(pose,{x:q.x,y:q.y,z:q.z,rotation:[q.pitch,q.rot,q.roll],scale:[q.w,q.h,q.d]},space.base);
  writeLevelPose(o,pose);
 }else o[key]=v;
 if(['x','y','z','w','h','d','rot','pitch','roll'].includes(key))cascadeLevel31(o,old);
 refresh()};box.append(l)};field('Имя','name','text');field('Скрыть в редакторе','editorHidden','checkbox');field('Заблокировать','editorLocked','checkbox');field('Слой рендеринга','renderLayer','text');levelParentField31(box,o);for(let [n,k] of [['X','x'],['Y','y'],['Z','z'],['Ширина','w'],['Высота','h'],['Глубина','d'],['Поворот','rot'],['Наклон','pitch'],['Крен','roll']])if(o.kind!=='местность'||!['h','rot','pitch','roll'].includes(k))field(n,k,'number');field('Цвет','color','color');field('Коллизия','solid','checkbox');if(o.kind==='модель')field('OBJ','file','text',[['','Выбрать'],...[...LiterAssets.values()].filter(a=>a.kind==='model').map(a=>[a.name,a.name])]);field('Текстура','image','text',[['','Нет'],...[...LiterAssets.values()].filter(a=>a.kind==='image').map(a=>[a.name,a.name])]);if(o.kind==='местность')terrainInspector49(box,o);appendComponents47(box,o)}
function refresh(){refreshPrefab32();let list=$('lvList'),focused=list.contains(document.activeElement)?document.activeElement.dataset.levelName:null;list.replaceChildren();lv.forEach((o,i)=>{let b=document.createElement('button');b.textContent=o.parent?o.parent+' / '+o.name:o.name;if(o.editorHidden)b.textContent+=' · скрыт';if(o.editorLocked)b.textContent+=' · заблокирован';if(o.editorGroup)b.textContent+=' · '+o.editorGroup;b.dataset.levelName=o.name;b.className=selection.has(o)?'chosen':'';b.setAttribute('aria-pressed',String(selection.has(o)));b.onclick=e=>{chooseRows(i,e);refresh()};list.append(b);if(o.name===focused)b.focus({preventScroll:true})});props();draw();$('lvUndo').disabled=!undo.length;$('lvRedo').disabled=!redo.length;$('lvDup').disabled=selected<0;$('lvDel').disabled=!canDeleteSelection();
 const locked=[...selection].some(o=>o.editorLocked);
 $('lvGroup').disabled=selection.size<2||locked;$('lvUngroup').disabled=locked||![...selection].some(o=>o.editorGroup);
 $('lvDrop').disabled=!selection.size||locked;$('lvCopy').disabled=!selection.size;$('lvPaste').disabled=!clipboardRows.length;
 $('lvClear').disabled=lv.some(o=>o.editorLocked)}
$('level').onclick=()=>{stop();try{lv=levelData();levelRelations31();routeDraft49=null;$('lvBrush').value='0';levelPrefabs32=clone(projectExtra10.levelPrefabs||[]);checkPrefabLibrary32(levelPrefabs32);selectOnly(-1);undo=[];redo=[];mode3=false;map.hidden=false;$('lv3D').hidden=true;$('lvMode').textContent='3D вид';$('lvMsg').textContent='Код уровня добавляется отдельным блоком в начало файла.';$('levelDialog').showModal();refresh()}catch(e){alert('Не удалось прочитать уровень: '+e.message)}};$('levelClose').onclick=()=>{if(!undo.length||confirm('Закрыть без применения изменений?'))$('levelDialog').close()};$('levelDialog').addEventListener('cancel',e=>{if(undo.length&&!confirm('Закрыть без применения изменений?'))e.preventDefault()});$('lvAdd').onclick=()=>{if(lv.length>=500)return;history();let k=$('lvType').value, floor=k==='пол',wall=k==='стена',land=k==='местность';lv.push({name:unique(k),kind:k,x:snap(ox),y:land?0:floor?-.05:wall?1.5:.5,z:snap(oz),w:land?20:floor?10:wall?4:1,h:floor?.1:wall?3:1,d:land?20:floor?10:wall?.3:1,rot:0,pitch:0,roll:0,solid:land||floor||wall,heights:land?Array(289).fill(0):undefined,color:land?'#697755':floor?'#777777':'#aab4ae',file:k==='модель'?[...LiterAssets.values()].find(a=>a.kind==='model')?.name||'':'',image:''});selectOnly(lv.length-1);refresh()};$('lvDel').onclick=deleteSelection;$('lvDup').onclick=()=>pasteRows(selectedTree(),true);$('lvClear').onclick=()=>{if(confirm('Удалить все объекты визуального уровня?')){history();lv=[];selectOnly(-1);refresh()}};$('lvUndo').onclick=()=>{if(!undo.length)return;redo.push(snapshotLevel32());restoreLevelEdit32(undo.pop())};$('lvRedo').onclick=()=>{if(!redo.length)return;undo.push(snapshotLevel32());restoreLevelEdit32(redo.pop())};$('lvMode').onclick=()=>{mode3=!mode3;map.hidden=mode3;$('lv3D').hidden=!mode3;$('lvMode').textContent=mode3?'План сверху':'3D вид';draw()};$('lvPlus').onclick=()=>{if(mode3)orbitDist=Math.max(2,orbitDist/1.25);else zoom=Math.min(150,zoom*1.25);draw()};$('lvMinus').onclick=()=>{if(mode3)orbitDist=Math.min(180,orbitDist*1.25);else zoom=Math.max(4,zoom/1.25);draw()};$('lvCenter').onclick=()=>{ox=lv[selected]?.x||0;oz=lv[selected]?.z||4;draw()};$('lvApply').onclick=apply;$('lvPlay').onclick=()=>{if(apply()){const entry=sceneEntries28().find(item=>item.script===activeScript);if(entry)previewScene28(entry.id);else run()}};

const terrainBrushModes49={1:'поднять','-1':'опустить',2:'ровнять',3:'сгладить'};
let routeDraft49=null;
const editorLandGrid49=o=>({x:o.x,z:o.z,w:o.w,d:o.d,nx:16,nz:16,h:o.heights});
function terrainInspector49(box,o){
 const g=()=>editorLandGrid49(o),msg=t=>$('lvMsg').textContent=t;
 const section=document.createElement('details');section.open=true;const title=document.createElement('summary');title.textContent='Ландшафт · кисти, слои и маршруты';section.append(title);box.append(section);
 const label=(text,element)=>{let l=document.createElement('label');l.textContent=text+' ';element.setAttribute('aria-label',text);l.append(element);section.append(l);return element};
 const input=(text,value,type='number',min='',max='',step='any')=>{let el=document.createElement('input');el.type=type;el.value=String(value);if(type==='number'){el.min=min;el.max=max;el.step=step}return label(text,el)};
 const select=(text,items,value)=>{let el=document.createElement('select');for(const [v,name] of items){let opt=document.createElement('option');opt.value=v;opt.textContent=name;el.append(opt)}el.value=value;return label(text,el)};
 const action=(text,fn)=>{let b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>{try{fn()}catch(e){msg(e.message)}};section.append(b);return b};
 const update=fn=>{history();fn();refresh()};
 const heading=text=>{let b=document.createElement('b');b.textContent=text;section.append(b)};
 heading('Генерация по seed');
 const seed=input('Seed ландшафта',123,'number','','','1'),amp=input('Амплитуда рельефа',3,'number',0,10000),freq=input('Частота рельефа',.09,'number',.001,100),octaves=input('Октавы рельефа',4,'number',1,8,1);
 action('Генерировать высоты',()=>{const h=terrainTools49.generate(g(),+seed.value,+amp.value,+freq.value,+octaves.value);update(()=>o.heights=h)});
 action('Выровнять всю сетку',()=>update(()=>o.heights=Array(289).fill(0)));
 heading('Смешиваемые материалы');
 const layers=o.splat49?.layers||[{color:o.color,texture:o.image||'',repeat:1},{color:'#b89860',texture:'',repeat:1}],count=select('Количество слоёв',[[1,'1'],[2,'2'],[3,'3'],[4,'4']],layers.length);
 const layerFields=document.createElement('div');section.append(layerFields);let controls=[];
 function createLayers(){
  const previous=controls.map(r=>({color:r.color.value,texture:r.texture.value,repeat:+r.repeat.value}));controls=[];layerFields.replaceChildren();
  for(let i=0;i<+count.value;i++){
   let item=previous[i]||layers[i]||{color:['#667a4b','#b89860','#a8a7a0','#586e84'][i],texture:'',repeat:1};
   let color=document.createElement('input');color.type='color';color.value=item.color;
   let texture=document.createElement('select');for(let n of ['',...[...LiterAssets.values()].filter(a=>a.kind==='image').map(a=>a.name)]){let opt=document.createElement('option');opt.value=n;opt.textContent=n||'Без текстуры';texture.append(opt)}texture.value=item.texture;
   let repeat=document.createElement('input');repeat.type='number';repeat.min='.125';repeat.max='64';repeat.step='.125';repeat.value=item.repeat;
   for(const [text,el] of [['Цвет слоя '+i,color],['Текстура слоя '+i,texture],['Повтор слоя '+i,repeat]]){let l=document.createElement('label');l.textContent=text+' ';el.setAttribute('aria-label',text);l.append(el);layerFields.append(l)}
   controls.push({color,texture,repeat});
  }
 }
 count.onchange=createLayers;createLayers();
 const resolution=select('Карта материалов',[[32,'32'],[64,'64'],[128,'128'],[256,'256'],[512,'512']],o.splat49?.resolution||128);
 action('Применить слои',()=>{const old=o.splat49,k=+count.value,weights=old?Array.from({length:289*k},(_,i)=>{let row=Math.floor(i/k),idx=i%k,prior=old.weights.slice(row*old.layers.length,(row+1)*old.layers.length),total=prior.slice(0,k).reduce((s,v)=>s+v,0);return total>0?(prior[idx]||0)/total:idx===0?1:0}):undefined;
  const value=terrainTools49.material(g(),{layers:controls.map(r=>({color:r.color.value,texture:r.texture.value,repeat:+r.repeat.value})),weights,resolution:+resolution.value},n=>LiterAssets.get(n)?.kind==='image');update(()=>{o.splat49=value})});
 action('Удалить карту материалов',()=>update(()=>delete o.splat49));
 heading('Расстановка растительности');
 let vegetation=o.vegetation49||{},floraType=select('Тип растительности',[['цилиндр','Цилиндр'],['куб','Куб'],['шар','Шар'],['модель','Ресурс модели']],vegetation.type||'цилиндр'),
 floraModel=select('Модель растительности',[['','Нет'],...[...LiterAssets.values()].filter(a=>a.kind==='model').map(a=>[a.name,a.name])],vegetation.model||''),
 floraSeed=input('Seed растительности',vegetation.seed??23,'number','','','1'),floraCount=input('Количество растений',vegetation.count??32,'number',0,512,1),floraColor=input('Цвет растительности',vegetation.color||'#387344','color'),
 floraW=input('Ширина растения',vegetation.width??.35,'number',.001),floraH=input('Высота растения',vegetation.height??1.1,'number',.001),floraD=input('Глубина растения',vegetation.depth??.35,'number',.001),floraSpread=input('Разброс размера',vegetation.variation??.4,'number',0,.95);
 action('Расставить растения',()=>{const value={seed:+floraSeed.value,count:+floraCount.value,type:floraType.value,model:floraModel.value,color:floraColor.value,width:+floraW.value,height:+floraH.value,depth:+floraD.value,variation:+floraSpread.value};const normalized=terrainTools49.plants(value,n=>LiterAssets.get(n)?.kind==='model');update(()=>o.vegetation49=normalized)});
 action('Удалить растения',()=>update(()=>delete o.vegetation49));
 heading('Детализация');
 const near=input('LOD ближняя дистанция',o.lod49?.near??30,'number',0),far=input('LOD дальняя дистанция',o.lod49?.far??60,'number',0);
 action('Применить LOD',()=>{let a=+near.value,b=+far.value;if(!Number.isFinite(a)||!Number.isFinite(b)||!(a===0&&b===0)&&!(a>0&&b>a))throw Error('LOD: 0 < близко < далеко или 0,0');update(()=>{if(a===0)delete o.lod49;else o.lod49={near:a,far:b}})});
 heading('Дорога или русло');
 const routeType=select('Вид маршрута',[['road','Дорога'],['river','Река']],routeDraft49?.owner===o?routeDraft49.kind:'road'),routeWidth=input('Ширина маршрута',routeDraft49?.owner===o?routeDraft49.width:4,'number',.1),routeHeight=input('Уровень дороги / воды',routeDraft49?.owner===o?routeDraft49.height:0,'number'),routeDepth=input('Глубина русла',routeDraft49?.owner===o?routeDraft49.depth:1,'number',.05),routeColor=input('Цвет воды',routeDraft49?.owner===o?routeDraft49.color:'#447eaa','color');
 let points=document.createElement('textarea');points.rows=3;points.placeholder='[[X,Z],[X,Z],...]';points.value=JSON.stringify(routeDraft49?.owner===o?routeDraft49.points:[]);label('Точки маршрута (X,Z)',points);
 function config(){const list=JSON.parse(points.value),p={owner:o,points:list,kind:routeType.value,width:+routeWidth.value,height:+routeHeight.value,depth:+routeDepth.value,color:routeColor.value};if(!Array.isArray(list)||list.length>128||list.some(v=>!Array.isArray(v)||v.length!==2||v.some(x=>typeof x!=='number'||!Number.isFinite(x))))throw Error('Нужен массив точек [X,Z]');if(![p.width,p.height,p.depth].every(Number.isFinite)||p.width<=0||p.width>10000||p.depth<=0)throw Error('Проверьте ширину, уровень и глубину');return p}
 function sync(){try{routeDraft49=config();draw(false)}catch(e){msg(e.message)}}
 for(let field of [routeType,routeWidth,routeHeight,routeDepth,routeColor,points])field.onchange=sync;
 action('Рисовать маршрут на плане',()=>{routeDraft49=config();$('lvBrush').value='5';if(mode3)$('lvMode').click();draw(false);msg('Щёлкайте по рельефу; затем примените маршрут.')});
 action('Очистить точки маршрута',()=>{routeDraft49=null;points.value='[]';draw(false)});
 action('Применить маршрут',()=>{
  const p=config(),land=g(),kind=p.kind,pts=p.points.map(([x,z])=>[x,z,p.height-(kind==='river'?p.depth:0)]);
  if(p.points.some(([x,z])=>Math.abs(x-o.x)>o.w/2||Math.abs(z-o.z)>o.d/2))throw Error('Все точки должны лежать на выбранном рельефе');
  const heights=terrainTools49.route(land,pts,p.width,kind==='river'?'жёсткий':$('lvFalloff49').value);
  let material=o.splat49,water=[];if(kind==='road'&&material){let layer=Number($('lvLayer49').value);if(layer>=material.layers.length)throw Error('Выберите существующий слой дороги');for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i],n=Math.min(128,Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/Math.max(.2,p.width/3))));for(let k=0;k<=n;k++)material=terrainTools49.paint(land,material,a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,layer,p.width/2,1,'жёсткий')}}
  if(kind==='river'){
   if(lv.length+pts.length*2-1>500)throw Error('Маршрут превысит вместимость визуального уровня');
   const w=p.width*.7,y=o.y+p.height-.025,createWater=(kind,x,z,width,depth,rot)=>({name:'',kind,x,y,z,w:width,h:.05,d:depth,rot,pitch:0,roll:0,solid:false,color:p.color,image:'',renderLayer:o.renderLayer||'основной'});
   for(let i=1;i<pts.length;i++){let [x,z]=pts[i-1],[u,v]=pts[i],d=Math.hypot(u-x,v-z);water.push(createWater('куб',(x+u)/2,(z+v)/2,w,d,Math.atan2(u-x,v-z)*180/Math.PI))}
   for(const [x,z] of pts)water.push(createWater('цилиндр',x,z,w,w,0));
  }
  history();o.heights=heights;if(material)o.splat49=material;for(let row of water){row.name=unique(o.name+'_вода');lv.push(row)}routeDraft49=null;$('lvBrush').value='0';refresh();msg(kind==='river'?'Русло вырезано; поверхность воды — отдельные объекты без коллизии.':'Профиль дороги применён.');
 });
 let help=document.createElement('small');help.textContent='Рельеф — карта высот. Пещеры и навесы создаются отдельными моделями и коллайдерами; вода не добавляет физику плавания.';section.append(help);
}
function drawTerrainDraft49(o){
 if(!routeDraft49||routeDraft49.owner!==o||!routeDraft49.points.length)return;
 ctx.save();ctx.strokeStyle='#f4db82';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.beginPath();
 for(let [i,p] of routeDraft49.points.entries()){let x=(p[0]-o.x)*zoom,z=(o.z-p[1])*zoom;if(i)ctx.lineTo(x,z);else ctx.moveTo(x,z)}ctx.stroke();ctx.setLineDash([]);
 for(let p of routeDraft49.points){ctx.beginPath();ctx.arc((p[0]-o.x)*zoom,(o.z-p[1])*zoom,4,0,Math.PI*2);ctx.fillStyle='#f4db82';ctx.fill()}ctx.restore()
}


function paintLand(o,x,z){try{let r=Math.max(.5,Math.min(30,+$('lvRadius').value||3)),mode=+$('lvBrush').value,a=+$('lvStrength49').value,h=+$('lvTarget49').value,f=$('lvFalloff49').value,g=editorLandGrid49(o);if(mode===4){if(!o.splat49)throw Error('Сначала примените слои материалов');o.splat49=terrainTools49.paint(g,o.splat49,x,z,+$('lvLayer49').value,r,a,f)}else o.heights=terrainTools49.brush(g,x,z,terrainBrushModes49[mode],r,a,h,f);draw()}catch(e){$('lvMsg').textContent=e.message}}

map.onpointerdown=e=>{let [x,z]=worldPoint(screenPoint(e));if(e.button===0&&!e.shiftKey&&+$('lvBrush').value===5){let o=lv[selected];if(!o||o.kind!=='местность'||o.editorLocked||o.editorHidden||Math.abs(x-o.x)>o.w/2||Math.abs(z-o.z)>o.d/2){$('lvMsg').textContent='Выберите доступный рельеф и щёлкните внутри него';return}if(routeDraft49?.owner!==o)routeDraft49={owner:o,points:[],kind:'road',width:4,height:0,depth:1,color:'#447eaa'};if(routeDraft49.points.length>=128){$('lvMsg').textContent='До 128 точек в маршруте';return}routeDraft49.points.push([snap(x),snap(z)]);props();draw(false);return}if(e.button===0&&!e.shiftKey&&+$('lvBrush').value){let i=lv.findLastIndex(o=>!o.editorHidden&&!o.editorLocked&&o.kind==='местность'&&Math.abs(x-o.x)<=o.w/2&&Math.abs(z-o.z)<=o.d/2);if(i>=0){selectOnly(i);drag={brush:true,i,old:snapshotLevel32(),moved:true,x,z};map.setPointerCapture(e.pointerId);paintLand(lv[i],x,z);return}}let i=lv.findLastIndex(o=>{if(o.editorHidden||o.editorLocked)return false;let a=o.rot*Math.PI/180,dx=x-o.x,dz=z-o.z;return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<=Math.max(o.w/2,.2)&&Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<=Math.max(o.d/2,.2)});if(i>=0&&e.button===0&&!e.shiftKey){
 const o=lv[i];if(e.ctrlKey||e.metaKey){chooseRows(i,e);refresh();return}
 if(!selection.has(o))chooseRows(i,e);else selected=i;
 if([...selection].some(row=>row.editorLocked)){refresh();return}
 const byName=new Map(lv.map(row=>[row.name,row]));
 const roots=[...selection].filter(row=>{
  for(let p=byName.get(row.parent);p&&!p.editorLocked;p=byName.get(p.parent))if(selection.has(p))return false;
  return true;
 });
 drag={roots,anchor:o,dx:o.x-x,dz:o.z-z,old:snapshotLevel32(),moved:false};refresh()
}else{drag={pan:true,x,z,ox,oz,point:screenPoint(e)}}map.setPointerCapture(e.pointerId)};map.onpointermove=e=>{if(!drag)return;if(drag.brush){let [x,z]=worldPoint(screenPoint(e));if(Math.hypot(x-drag.x,z-drag.z)>.2){paintLand(lv[drag.i],x,z);drag.x=x;drag.z=z}return}if(drag.pan){let p=screenPoint(e);ox=drag.ox-(p[0]-drag.point[0])/zoom;oz=drag.oz+(p[1]-drag.point[1])/zoom}else{let [x,z]=worldPoint(screenPoint(e));const dx=snap(x+drag.dx)-drag.anchor.x,dz=snap(z+drag.dz)-drag.anchor.z;
 if(dx||dz){for(const o of drag.roots){const old=levelPose31(o);o.x+=dx;o.z+=dz;cascadeLevel31(o,old)}drag.moved=true}}draw()};map.onpointerup=map.onpointercancel=()=>{if(drag?.moved){undo.push(drag.old);if(undo.length>60)undo.shift();redo=[]}drag=null;refresh()};map.oncontextmenu=e=>e.preventDefault();map.onwheel=e=>{e.preventDefault();zoom=Math.max(4,Math.min(150,zoom*Math.exp(-e.deltaY*.001)));draw()};

$('lvDrop').onclick=()=>{
 try{
  if(!selection.size||[...selection].some(o=>o.editorLocked))return;
  preparePreview42();
  const tree=selectedTree(),ignored=tree.map(o=>o.name),byName=new Map(lv.map(o=>[o.name,o]));
  const direction=$('lvSnapDir').value,k='XYZ'.indexOf(direction[1]),axis=[0,0,0];axis[k]=direction[0]==='-'?-1:1;
  let travel=Infinity;
  for(const row of tree){
   let movable=false;
   for(let o=row;o&&!o.editorLocked;o=byName.get(o.parent))if(selection.has(o)){movable=true;break}
   if(!movable)continue;
   const extent=preview.leadingCoordinate42(preview.api.объект(row.name),axis);
   const origin=plus42([row.x,row.y,row.z],axis,extent-.0001);
   const hit=preview.api.луч_точный(origin,axis,1000000,{твердые:false,игнорировать:ignored});
   if(hit)travel=Math.min(travel,Math.max(0,hit.расстояние-.0001));
  }
  if(Number.isFinite(travel)&&travel>.0001){
   history();for(const o of rootRows42()){const old=levelPose31(o);[o.x,o.y,o.z]=plus42(old.position,axis,travel);cascadeLevel31(o,old)}
  }
  refresh();$('lvMsg').textContent=Number.isFinite(travel)?'Расстояние до поверхности: '+Number(travel.toFixed(4)):'В выбранном направлении нет поверхности';
 }catch(e){$('lvMsg').textContent=e.message}
};
const gizmo42=$('lvHandles'),orbit42=$('lv3D');
const colors42=['#ff7870','#95df74','#70bfff'];
let handleDrag42=null;
function cameraFrame42(){
 const c=preview.api.глаз(),a=c.поворот*Math.PI/180,b=c.наклон*Math.PI/180;
 const right=[Math.cos(a),0,-Math.sin(a)],up=[-Math.sin(a)*Math.sin(b),Math.cos(b),-Math.cos(a)*Math.sin(b)];
 const forward=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];
 const w=orbit42.clientWidth,h=orbit42.clientHeight,f=h/(2*Math.tan(c.обзор*Math.PI/360));
 return {right,up,forward,w,h,f,eye:[c.х,c.у,c.з]};
}
const diff42=(a,b)=>a.map((v,i)=>v-b[i]);
const plus42=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
const cross42=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function project42(frame,point){
 const v=diff42(point,frame.eye),z=dot30(v,frame.forward);
 return z>.06?[frame.w/2+frame.f*dot30(v,frame.right)/z,frame.h/2-frame.f*dot30(v,frame.up)/z]:null;
}
function gesture42(e,h){
 const rect=orbit42.getBoundingClientRect(),f=h.frame;
 const ray=LiterSpatial18.unit(plus42(plus42(f.forward,f.right,(e.clientX-rect.left-f.w/2)/f.f),f.up,(f.h/2-e.clientY+rect.top)/f.f));
 const w=diff42(f.eye,h.pivot),angle=dot30(ray,h.axis);
 if(h.mode==='rotate'){
  if(Math.abs(angle)<.0001)return null;
  const p=plus42(w,ray,-dot30(w,h.axis)/angle);
  return Math.hypot(...p)>.0001?LiterSpatial18.unit(p):null;
 }
 const denominator=1-angle*angle;
 return denominator>.0001?(dot30(h.axis,w)-angle*dot30(ray,w))/denominator:null;
}
function rootRows42(){
 const byName=new Map(lv.map(row=>[row.name,row]));
 return [...selection].filter(row=>{
  for(let p=byName.get(row.parent);p&&!p.editorLocked;p=byName.get(p.parent))if(selection.has(p))return false;
  return true;
 });
}
function rotate42(v,axis,r){
 const c=Math.cos(r),s=Math.sin(r);
 return plus42(plus42(v.map(n=>n*c),cross42(axis,v),s),axis,(1-c)*dot30(axis,v));
}
function localNode42(tag,attrs){
 const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [k,value] of Object.entries(attrs))node.setAttribute(k,value);
 return node;
}
function drawHandles42(){
 gizmo42.replaceChildren();
 const row=lv[selected];
 if(!mode3||!row||row.editorHidden||[...selection].some(o=>o.editorLocked))return;
 const frame=cameraFrame42(),pose=levelPose31(row),pivot=handleDrag42?.pivot??pose.position;
 const axes=handleDrag42?.axes??($('lvAxes').value==='local'?pose.axes:axes30);
 const mode=$('lvTool').value,origin=project42(frame,pivot);
 if(!origin||!frame.h||mode!=='move'&&[...selection].some(o=>o.kind==='местность'))return;
 const size=dot30(diff42(pivot,frame.eye),frame.forward)*Math.min(65,frame.h*.18)/frame.f;
 Object.assign(gizmo42.style,{left:orbit42.offsetLeft+'px',top:orbit42.offsetTop+'px',width:frame.w+'px',height:frame.h+'px'});
 for(let k=0;k<3;k++){
  const axis=axes[k],label='XYZ'[k],points=[];
  if(mode==='rotate'){
   const a=axes[(k+1)%3],b=axes[(k+2)%3];
   for(let j=0;j<=64;j++){const r=j*Math.PI/32;points.push(project42(frame,plus42(plus42(pivot,a,Math.cos(r)*size),b,Math.sin(r)*size)))}
  }else points.push(project42(frame,plus42(pivot,axis,size*.16)),project42(frame,plus42(pivot,axis,size)));
  if(points.some(p=>!p))continue;
  const end=points.at(-1),path=points.map(p=>p.join(',')).join(' ');
  const line=localNode42('polyline',{points:path,fill:'none',stroke:colors42[k],'stroke-width':2});
  const hit=localNode42('polyline',{points:path,fill:'none',stroke:'transparent','stroke-width':13,'pointer-events':'stroke','data-axis':label});
  hit.style.cursor='grab';
  hit.onpointerdown=e=>{
   if(e.button!==0||handleDrag42)return;
   const h={frame,axis,axes,pivot,size,mode,k,id:e.pointerId},start=gesture42(e,h);
   if(start===null)return;
   e.preventDefault();h.start=start;h.undo=snapshotLevel32();h.roots=rootRows42().map(row=>({row,pose:levelPose31(row)}));
   h.before=new Map(selectedTree().map(o=>[o,{x:o.x,y:o.y,z:o.z,pitch:o.pitch,rot:o.rot,roll:o.roll,w:o.w,h:o.h,d:o.d}]));
   handleDrag42=h;gizmo42.setPointerCapture(e.pointerId);
  };
  gizmo42.append(line);
  if(mode!=='rotate'){
   gizmo42.append(mode==='scale'?localNode42('rect',{x:end[0]-3,y:end[1]-3,width:7,height:7,fill:colors42[k]}):localNode42('circle',{cx:end[0],cy:end[1],r:4,fill:colors42[k]}));
   const text=localNode42('text',{x:end[0]+5,y:end[1]-4,fill:colors42[k],'font-size':12});text.textContent=label;gizmo42.append(text);
  }
  gizmo42.append(hit);
 }
}
function setPose42(row,position,axes,scale){
 const [pitch,rot,roll]=angles30(axes);
 Object.assign(row,{x:position[0],y:position[1],z:position[2],pitch,rot,roll,w:scale[0],h:scale[1],d:scale[2]});
}
gizmo42.onpointermove=e=>{
 const h=handleDrag42;if(!h||h.id!==e.pointerId)return;
 const value=gesture42(e,h);if(value===null)return;
 const turn=h.mode==='rotate'?Math.atan2(dot30(h.axis,cross42(h.start,value)),dot30(h.start,value)):0;
 const amount=h.mode==='move'?snap(value-h.start):0;
 const factor=h.mode==='scale'?Math.max(.01,1+(value-h.start)/h.size):1;
 if(!h.moved&&Math.abs(turn)+Math.abs(amount)+Math.abs(factor-1)<1e-8)return;
 const stretch=v=>plus42(v,h.axis,(factor-1)*dot30(v,h.axis));
 for(const {row,pose} of h.roots){
  const old=levelPose31(row),offset=diff42(pose.position,h.pivot);
  if(h.mode==='move'){
   [row.x,row.y,row.z]=plus42(pose.position,h.axis,amount);
  }else if(h.mode==='rotate'){
   setPose42(row,plus42(h.pivot,rotate42(offset,h.axis,turn)),pose.axes.map(a=>rotate42(a,h.axis,turn)),pose.scale);
  }else{
   setPose42(row,plus42(h.pivot,stretch(offset)),pose.axes,pose.scale.map((n,i)=>n*Math.hypot(...stretch(pose.axes[i]))));
  }
  cascadeLevel31(row,old);
 }
 h.moved=true;
 for(const o of h.before.keys()){
  const entity=preview.api.объект(o.name);
  Object.assign(entity,{х:o.x,у:o.y,з:o.z,ширина:o.w,высота:o.h,глубина:o.d,наклон:o.pitch,поворот:o.rot,крен:o.roll});
 }
 draw(false);
};
function finishHandle42(cancel){
 const h=handleDrag42;if(!h)return;handleDrag42=null;
 if(gizmo42.hasPointerCapture(h.id))gizmo42.releasePointerCapture(h.id);
 if(h.moved){
  if(cancel){for(const [row,pose] of h.before)Object.assign(row,pose)}
  else{undo.push(h.undo);if(undo.length>60)undo.shift();redo=[]}
 }
 refresh();
}
gizmo42.onpointerup=e=>{if(handleDrag42?.id===e.pointerId)finishHandle42(false)};
gizmo42.onlostpointercapture=gizmo42.onpointercancel=e=>{if(handleDrag42?.id===e.pointerId)finishHandle42(true)};
window.addEventListener('keydown',e=>{if(handleDrag42&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finishHandle42(true)}},true);
$('lvTool').onchange=$('lvAxes').onchange=drawHandles42;
new ResizeObserver(()=>{if(mode3&&preview&&orbit42.clientWidth&&!handleDrag42)draw(false)}).observe(orbit42);

const orbitCanvas=$('lv3D');orbitCanvas.onpointerdown=e=>{orbitDrag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false,pan:e.button===2||e.shiftKey};orbitCanvas.setPointerCapture(e.pointerId)};orbitCanvas.onpointermove=e=>{if(!orbitDrag)return;if(!orbitDrag.moved&&Math.hypot(e.clientX-orbitDrag.startX,e.clientY-orbitDrag.startY)<3)return;orbitDrag.moved=true;let dx=e.clientX-orbitDrag.x,dy=e.clientY-orbitDrag.y;orbitDrag.x=e.clientX;orbitDrag.y=e.clientY;if(orbitDrag.pan){let a=orbitYaw*Math.PI/180;ox-=dx*orbitDist*.002*Math.cos(a)+dy*orbitDist*.002*Math.sin(a);oz-=dx*orbitDist*.002*Math.sin(a)-dy*orbitDist*.002*Math.cos(a)}else{orbitYaw+=dx*.4;orbitPitch=Math.max(-80,Math.min(80,orbitPitch+dy*.35))}draw(false)};orbitCanvas.onpointerup=e=>{
 const click=orbitDrag&&!orbitDrag.pan&&!orbitDrag.moved&&e.button===0;orbitDrag=null;if(!click)return;
 const rect=orbitCanvas.getBoundingClientRect(),hit=preview.api.луч_экрана((e.clientX-rect.left)*100/rect.width,(e.clientY-rect.top)*100/rect.height,1e6,{твердые:false});
 const index=lv.findIndex(o=>o.name===hit?.имя);if(index>=0)chooseRows(index,e);else if(!e.ctrlKey&&!e.metaKey)selectOnly(-1);refresh()
};orbitCanvas.onpointercancel=()=>orbitDrag=null;orbitCanvas.oncontextmenu=e=>e.preventDefault();orbitCanvas.onwheel=e=>{e.preventDefault();orbitDist=Math.max(2,Math.min(180,orbitDist*Math.exp(e.deltaY*.001)));draw(false)};
