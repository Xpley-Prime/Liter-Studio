'use strict';
const scripts=new Map(),controls=[];let activeScript='';
let migrationPending60=false;
function ensureGameDataId66(owner=projectExtra10,mark=true){
 if(!LiterGameData.idRe.test(owner.gameDataId66||'')){owner.gameDataId66=LiterGameData.idRe.test(owner.projectIdentity60?.projectId||'')?owner.projectIdentity60.projectId:LiterGameData.idRe.test(owner.projectId||'')?owner.projectId:newId10();if(mark&&owner===projectExtra10&&!document.body.classList.contains('game-only'))changed()}
 return owner.gameDataId66
}
function gameStore66(){return new LiterGameData.GameStore(window.localStorage,ensureGameDataId66())}
function encodeProjectDisk60(project,projectId=null,retain=false){
 if(projectId&&project.projectIdentity60?.projectId&&project.projectIdentity60.projectId!==projectId)project.gameDataId66=projectId;
 if(!project.gameDataId66&&projectId)project.gameDataId66=projectId;
 ensureGameDataId66(project,false);
 const result=LiterProjectCodec.encode(project,{projectId});project.projectIdentity60=result.identity;project.projectId=result.identity.projectId;
 if(retain){projectExtra10.projectIdentity60=result.identity;projectExtra10.projectId=result.identity.projectId;projectExtra10.gameDataId66=project.gameDataId66}return result
}
function rememberProjectIdentity60(project){if(project.projectIdentity60){projectExtra10.projectIdentity60=project.projectIdentity60;projectExtra10.projectId=project.projectIdentity60.projectId;if(project.gameDataId66)projectExtra10.gameDataId66=project.gameDataId66}}
function projectAssetExtensions60(asset){return Object.fromEntries(Object.entries(asset).filter(([key])=>!['name','kind','data','texture','rig','paintDocument','materials48'].includes(key)))}
const packAsset82=({name,kind,data,texture,rig,paintDocument,materials48,projectFields60})=>({...projectFields60,name,kind,data,texture,rig,paintDocument,materials48});
function pack(){syncScript();return {...projectExtra10,version:2,name:filename,code:scripts.get('')??code.value,active:activeScript,scripts:[...scripts].filter(x=>x[0]),controls:controls.slice(),assets:[...LiterAssets.values()].map(packAsset82)}}
function expanded(main,seen=new Set(),stack=[]){return main.split('\n').map(line=>{let m=line.match(/^\s*подключи\s+(["'])(.*?)\1\s*(?:#.*)?$/);if(!m)return line;let n=m[2];if(stack.includes(n))throw Error('Циклическое подключение: '+[...stack,n].join(' → '));if(seen.has(n))return '';if(!scripts.has(n))throw Error('Нет скрипта: '+n);seen.add(n);return '# '+n+'\n'+expanded(scripts.get(n),seen,[...stack,n])}).join('\n')}
function projectSource(){syncScript();return expanded(activeScript?(scripts.get('')??''):code.value)}
const originalSaveLocal=saveLocal;saveLocal=function(){if(activeScript){syncScript();try{localStorage.setItem('liter.code',scripts.get('')||'');localStorage.setItem('liter.name',filename);$('saved').textContent='Сохраните .terproj для всех скриптов'}catch(e){} }else originalSaveLocal()};
function syncScript(){
 const key=activeScript||'';
 scripts.set(key,LiterProjectCodec.mergeLines(scripts.get(key),code.value))
}
function switchScript(n,inspect=false){unfold77(false);const browsing=inspect&&rt?.paused;if(!browsing)stop();syncScript();activeScript=n;code.value=scripts.get(n)||'';$('filename').textContent=n||filename;highlight();scriptList()}
function scriptList(){sceneEditorList28();let b=$('scriptList');b.replaceChildren();for(let n of ['',...Array.from(scripts.keys()).filter(Boolean)]){let r=document.createElement('button');r.textContent=sceneEntries28().find(item=>item.script===n)?.name||n||'main.ter';r.className=n===activeScript?'chosen':'';r.onclick=()=>{switchScript(n);$('scriptDialog').close()};b.append(r)}}
$('scripts').onclick=()=>{syncScript();scriptList();$('scriptDialog').showModal()};$('scriptClose').onclick=()=>$('scriptDialog').close();$('scriptNew').onclick=async()=>{let n=await literPrompt('Имя нового скрипта','логика.ter');if(!n)return;if(!n.endsWith('.ter'))n+='.ter';if(scripts.has(n)||n==='main.ter')return alert('Имя занято');scripts.set(n,'# '+n+'\n');switchScript(n);changed()};$('scriptImport').onclick=()=>$('scriptFiles').click();$('scriptFiles').onchange=async e=>{const files=Array.from(e.target.files),identity=projectExtra10;e.target.value='';
 try{
  const staged=await Promise.all(files.filter(f=>!scripts.has(f.name)).map(async f=>[f.name,await f.text()]));
  if(projectExtra10!==identity||workspaceBusy12)throw Error('Проект сменился во время импорта');
  let added=false;
  for(const [name,text] of staged)if(!scripts.has(name)){scripts.set(name,text);added=true}
  if(added){changed();scriptList();refreshTree10()}
 }catch(error){alert(error.message)}};function sceneEditorList28(){
 const select=$('projectScenes28'),old=select.value;
 select.replaceChildren(new Option('Главная сцена','главная'));
 for(const entry of sceneEntries28())select.add(new Option(entry.name,entry.id));
 select.value=sceneEntries28().some(item=>item.id===old)?old:'главная';
 for(const id of ['renameScene28','deleteScene28'])$(id).disabled=select.value==='главная';
 const entry=findScene28(select.value),resources=$('sceneAsset30'),prior=resources.value;
 $('sceneAssets30').hidden=!entry.script;resources.replaceChildren();
 for(const asset of entry.assets||[])resources.add(new Option(asset.name,asset.name));
 if(entry.assets?.some(a=>a.name===prior))resources.value=prior;
 $('sceneRemove30').disabled=!resources.options.length;
}
function editScene28(entry){switchScript(entry.script);scriptList();refreshTree10();$('scriptDialog').close();code.focus()}
async function nameScene28(copy){
 syncScript();const base=findScene28($('projectScenes28').value);
 const name=(await literPrompt(copy?'Имя копии сцены':'Имя новой сцены',copy?base.name+' — копия':'Новая сцена'))?.trim();
 if(!name)return;
 try{
  const id=crypto.randomUUID(),script='scene-'+id+'.ter';
  const entry={version:1,id,name,script,...(copy&&base.assets?{assets:structuredClone(base.assets)}:{})},all=[...sceneEntries28(),entry];
  validateScenes28(all,new Set([...scripts.keys(),script]));
  scripts.set(script,copy?scripts.get(base.script)??code.value:'# '+name+'\n');
  projectExtra10.sceneLibrary=all;editScene28(entry);
 }catch(error){alert(error.message)}
}
$('projectScenes28').onchange=sceneEditorList28;
$('sceneImport30').onclick=()=>$('sceneFiles30').click();
$('sceneFiles30').onchange=async e=>{
 const files=Array.from(e.target.files);e.target.value='';
 try{await importAssets34(files,findScene28($('projectScenes28').value))}catch(error){alert(error.message)}
};
$('sceneRemove30').onclick=()=>{
 const entry=findScene28($('projectScenes28').value),name=$('sceneAsset30').value;
 if(!name||!confirm('Убрать ресурс «'+name+'» из сцены «'+entry.name+'»?'))return;
 projectExtra10.sceneLibrary=sceneEntries28().map(s=>s===entry?{...s,assets:s.assets.filter(a=>a.name!==name)}:s);
 changed();sceneEditorList28();
};
$('playScene28').onclick=()=>{const id=$('projectScenes28').value;$('scriptDialog').close();previewScene28(id)};
$('newScene28').onclick=()=>nameScene28(false);
$('copyScene28').onclick=()=>nameScene28(true);
$('editScene28').onclick=()=>editScene28(findScene28($('projectScenes28').value));
$('renameScene28').onclick=async()=>{
 const entry=findScene28($('projectScenes28').value);if(!entry.script)return;
 const name=(await literPrompt('Новое имя сцены',entry.name))?.trim();if(!name)return;
 const all=sceneEntries28().map(item=>item===entry?{...item,name}:item);
 try{validateScenes28(all,new Set(scripts.keys()));projectExtra10.sceneLibrary=all;changed();scriptList();refreshTree10()}catch(error){alert(error.message)}
};
function deleteScene28(entry){
 if(!entry.script||!confirm('Удалить сцену «'+entry.name+'» и её скрипт?'))return;
 if(activeScript===entry.script)switchScript('');
 projectExtra10.sceneLibrary=sceneEntries28().filter(item=>item.id!==entry.id);
 scripts.delete(entry.script);edits09.delete(entry.script);changed();scriptList();refreshTree10();
}
$('deleteScene28').onclick=()=>deleteScene28(findScene28($('projectScenes28').value));

$('scriptDelete').onclick=()=>{const entry=sceneEntries28().find(item=>item.script===activeScript);if(entry)return deleteScene28(entry);if(activeScript&&confirm('Удалить '+activeScript+'?')){let n=activeScript;switchScript('');scripts.delete(n);edits09.delete(n);changed();scriptList();refreshTree10()}};
// History retains decoded objects only while their project is active.
// Track changes as one group so a mesh and its texture are never split.
const assetPast82=[],assetFuture82=[];
function assetButtons82(){
 for(const [id,stack] of [['assetUndo82',assetPast82],['assetRedo82',assetFuture82]]){
  const button=$(id),last=stack.at(-1);button.disabled=!last;button.title=last?.label||'';
 }
}
function clearAssets82(){assetPast82.length=assetFuture82.length=0;assetButtons82()}
function assetState82(names){
 const entries=new Map(),ids={},order=[...LiterAssets.keys()];
 for(const name of names){
  const a=LiterAssets.get(name);
  entries.set(name,{a,stamp:a&&JSON.stringify([a.texture,a.rig,a.paintDocument,a.materials48])});
 }
 for(const [key,value] of Object.entries(projectExtra10.projectIdentity60?.ids||{})){
  const [kind,scope,name]=JSON.parse(key);
  if(scope==='shared'&&entries.has(name)&&['asset','material','rig','paint','skeletalClip'].includes(kind))ids[key]=value;
 }
 return {entries,order,ids};
}
function applyAssets82(next,restore){
 const candidate=new Map(LiterAssets),project=pack();
 for(const [name,a] of next){
  if(packageOwnsAsset53(name))throw Error('Ресурс принадлежит аддону: '+name);
  if(a){if(a.name!==name)throw Error('Ресурс переименован');candidate.set(name,a)}else candidate.delete(name);
 }
 function requireAsset(name,kind,owner){
  if(name&&next.has(name)&&(!candidate.has(name)||kind&&candidate.get(name).kind!==kind))throw Error('Ресурс «'+name+'» нужен для '+owner);
 }
 for(const a of candidate.values())if(a.kind==='model'){
  requireAsset(a.texture,'image',a.name);
  for(const m of a.materials48||[])requireAsset(m.texture,'image',a.name);
 }
 for(const clip of project.textureClips||[])for(const frame of clip.frames)requireAsset(frame,'image',clip.name);
 for(const effect of project.particleEffects||[])for(const frame of effect.config.текстуры||[])requireAsset(frame,'image',effect.name);
 for(const c of project.controls)requireAsset(c.image,'image','кнопки управления');
 if([...next.values()].some(a=>!a)){
  for(const [key,text] of [['',project.code],...project.scripts]){
   for(const block of timelineBlocks42(text)){
    for(const row of block.data.rows)if(row.prop==='аудио')requireAsset(row.name,'audio','шкалы '+block.data.name+' в '+(key||filename));
   }
  }
 }
 for(const prefab of project.levelPrefabs||[])for(const row of prefab.nodes){
  requireAsset(row.image,'image',prefab.name);requireAsset(row.file,null,prefab.name);
 }
 requireAsset(project.exportSettings58?.icon,'image','значка игры');
 project.assets=[...candidate.values()].map(packAsset82);validateProject10(project);
 if(next.has(preview12.name))preview12.stop();
 if(restore){
  const ids=projectExtra10.projectIdentity60?.ids;
  if(ids){for(const key of Object.keys(assetState82(next.keys()).ids))delete ids[key];Object.assign(ids,restore.ids)}
  LiterAssets.clear();
  for(const name of restore.order)if(candidate.has(name))LiterAssets.set(name,candidate.get(name));
  for(const [name,a] of candidate)if(!LiterAssets.has(name))LiterAssets.set(name,a);
 }else for(const [name,a] of next)a?LiterAssets.set(name,a):LiterAssets.delete(name);
}
function reviseAssets82(label,assets,remove=[]){
 const next=new Map(assets.map(a=>[a.name,a]));for(const name of remove)next.set(name,null);
 if(!next.size)return;
 const before=assetState82(next.keys());
 applyAssets82(next);
 const after=assetState82(next.keys());let cost=0;
 for(const {a,stamp} of [...before.entries.values(),...after.entries.values()])if(a)
  cost+=2*(a.data.length+stamp.length)+(a.kind==='image'?4*(a.image?.width||512)*(a.image?.height||512):0);
 recordAsset88({before,after,label,cost});
}
function recordAsset88(step){
 assetFuture82.length=0;assetPast82.push(step);
 let total=0;for(let i=assetPast82.length-1;i>=0;i--){
  total+=assetPast82[i].cost;if(i<assetPast82.length-16||total>64*1024*1024){assetPast82.splice(0,i+1);break}
 }
 if(!assetPast82.length)log('Операция превышает бюджет истории ресурсов. Отмена недоступна.');
 changed();assetButtons82();refreshTree10();assetList();
}
function replayAssets82(from,to,undo){
 const step=from.at(-1);if(!step)return;
 try{
  if(step.rename){
   applyRename88(step,undo);to.push(from.pop());changed();assetButtons82();refreshTree10();assetList();return;
  }
  const source=undo?'after':'before',target=step[undo?'before':'after'];
  const now=assetState82(target.entries.keys());
  for(const [name,{a,stamp}] of step[source].entries){
   const check=now.entries.get(name);
   if(check.a!==a||check.stamp!==stamp)throw Error('Ресурс изменён в другом редакторе: '+name);
  }
  applyAssets82(new Map([...target.entries].map(([name,item])=>[name,item.a])),target);
  step[source]=now;to.push(from.pop());changed();assetButtons82();refreshTree10();assetList();
 }catch(e){alert(e.message)}
}
$('assetUndo82').onclick=()=>replayAssets82(assetPast82,assetFuture82,true);
$('assetRedo82').onclick=()=>replayAssets82(assetFuture82,assetPast82,false);
function rewriteAssets88(p,old,name){
 const replace=(o,k)=>{if(o?.[k]===old)o[k]=name};
 function model(a){
  replace(a,'texture');
  for(const m of a.materials48||[])replace(m,'texture');
 }
 for(const a of p.assets){
  replace(a,'name');model(a);
 }
 for(const c of p.controls)replace(c,'image');
 for(const clip of p.textureClips||[])clip.frames=clip.frames.map(f=>f===old?name:f);
 for(const effect of p.particleEffects||[])replaceEffect88(effect.config,old,name);
 for(const prefab of p.levelPrefabs||[])for(const row of prefab.nodes){
  replace(row,'file');replace(row,'image');
 }
 replace(p.exportSettings58,'icon');
 for(const mix of [...(p.audioEdits50||[]),p.audioDraft50?.draft]){
  for(const track of mix?.tracks||[])for(const clip of track.clips)replace(clip,'asset');
 }
 for(const scene of p.sceneLibrary||[]){
  if(scene.assets?.some(a=>a.name===old))continue;
  if(scene.assets?.some(a=>a.name===name))throw Error('Имя занято ресурсом сцены '+scene.name);
  for(const a of scene.assets||[])model(a);
  if(typeof scene.script==='string')scene.script=LiterProjectCodec.renameLiteral(scene.script,old,name);
 }
}
function replaceEffect88(config,old,name){
 if(config?.текстуры)config.текстуры=config.текстуры.map(f=>f===old?name:f);
}
function applyRename88(step,undo){
 syncScript();
 const old=undo?step.next:step.old,name=undo?step.old:step.next;
 const a=LiterAssets.get(old);
 if(!a||a!==step.asset||LiterAssets.has(name)||packageOwnsAsset53(old)||packageOwnsAsset53(name))
  throw Error('Ресурс изменён или имя занято: '+old);
 const planned=new Map();
 for(const [key,before,after] of step.changes){
  if(scripts.get(key)!==(undo?after:before))throw Error('Скрипт изменён после переименования: '+(key||filename));
  planned.set(key,undo?before:after);
 }
 // Stage and validate all serializable references before touching live handles.
 const project=pack(),draft=structuredClone(project);
 rewriteAssets88(draft,old,name);
 draft.code=planned.get('')??draft.code;
 draft.scripts=draft.scripts.map(([k,v])=>[k,planned.get(k)??v]);
 validateProject10(draft);
 if(preview12.name===old)preview12.stop();
 rewriteAssets88({...project,assets:[...LiterAssets.values()]},old,name);
 renameAudio50(old,name);
 if(effectProject44===projectExtra10){
  replaceEffect88(effectDraft44,old,name);
  for(const state of [...effectUndo88,...effectRedo88,effectLast88])replaceEffect88(state?.config,old,name);
  effectEditorFields44();
 }
 LiterProjectCodec.renameIdentity(projectExtra10.projectIdentity60,'asset','shared',old,name);
 const entries=[...LiterAssets.values()];
 LiterAssets.clear();for(const asset of entries)LiterAssets.set(asset.name,asset);
 for(const [key,value] of planned){
  scripts.set(key,value);
  if(key===(activeScript||''))code.value=value;
  // A text-only undo must never revert just the filename in one script.
  const history=edits09.get(key);
  if(history){
   history.raw=value;history.v=value.replace(/\r\n?/g,'\n');
   for(const stack of [history.undo,history.redo])for(let i=0;i<stack.length;i++)
    stack[i]=LiterProjectCodec.renameLiteral(stack[i],old,name);
  }
 }
 if(effectProject44===projectExtra10)refreshParticleLibrary44();
 renameHistory77=null;
}
function renameAsset(a,n){
 n=n.trim();if(!n||n===a.name)return;
 if(n.length>200||/[\u0000-\u001f\\/:*?"<>|]/.test(n)||/[. ]$/.test(n))throw Error('Некорректное имя файла');
 if(LiterAssets.has(n))throw Error('Имя занято');
 if(packageOwnsAsset53(a.name))throw Error('Ресурс принадлежит аддону');
 syncScript();
 const old=a.name,changes=[];
 let cost=0;
 for(const [key,v] of scripts){
  const next=LiterProjectCodec.renameLiteral(v,old,n);
  if(next!==v){changes.push([key,v,next]);cost+=2*(v.length+next.length)}
 }
 const step={rename:true,label:'Переименование '+old+' → '+n,asset:a,old,next:n,changes,cost};
 applyRename88(step,false);recordAsset88(step);
}
const assetGlyphs114={
 model:['Модель','M12 2 21 7 12 12 3 7ZM3 7V17L12 22 21 17V7M12 12V22'],
 audio:['Звук','M3 11V13M7 6V18M11 3V21M15 8V16M19 5V19M23 11V13'],
 font:['Шрифт','M2 19 8 4 14 19M4 14H12M16 11C23 8 22 14 22 19M22 14C12 12 15 23 22 18'],
 image:['Изображение','M3 4H21V20H3ZM3 17 10 10 14 14 17 11 21 15M16 8H16.1'],
 broken:['Миниатюра недоступна','M4 4H20V20H4ZM12 8V13M12 16V16.2']
};
function assetIcon114(a){
 const glyph=kind=>{
  const [title,path]=assetGlyphs114[kind]||assetGlyphs114.broken;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const line=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('role','img');
  svg.setAttribute('aria-label',title+' · '+a.name);
  svg.setAttribute('class','assetIcon114');svg.dataset.kind=kind;
  line.setAttribute('d',path);svg.append(line);return svg
 };
 if(a.kind!=='image')return glyph(a.kind);
 try{
  const src=retroImage(a);
  if(!src.startsWith('data:image/png;base64,'))return glyph('broken');
  const img=document.createElement('img');
  img.alt='Изображение · '+a.name;
  img.addEventListener('error',()=>img.replaceWith(glyph('broken')),{once:true});
  img.src=src;return img
 }catch{return glyph('broken')}
}
function assetTextureOptions114(select,model){
 select.append(new Option('Без текстуры',''));
 let found=!model.texture;
 for(const asset of LiterAssets.values())if(asset.kind==='image'){
  select.append(new Option(asset.name,asset.name));
  if(asset.name===model.texture)found=true;
 }
 if(!found){
  const missing=new Option('Нет файла · '+model.texture,model.texture);
  missing.disabled=true;select.append(missing);
 }
 select.value=model.texture||'';
 select.setAttribute('aria-label','Текстура · '+model.name);
}
assetList=function(){let box=$('assetList');box.replaceChildren();let q=($('assetSearch')?.value||'').toLowerCase(),kind=$('assetKind')?.value||'';for(let a of LiterAssets.values()){if((kind&&a.kind!==kind)||!a.name.toLowerCase().includes(q))continue;let row=document.createElement('div');row.className='assetrow';row.append(assetIcon114(a));let t=document.createElement('span');t.textContent=({model:'OBJ',image:'IMG',audio:'SND',font:'Шрифт'})[a.kind]+' / '+a.name;row.append(t);let btn=(title,fn)=>{let b=document.createElement('button');b.textContent=title;b.onclick=fn;row.append(b)};btn('Имя',async()=>{let n=await literPrompt('Новое имя',a.name);if(n)try{renameAsset(a,n)}catch(e){alert(e.message)}});if(a.kind==='model'){let sel=document.createElement('select');assetTextureOptions114(sel,a);sel.onchange=()=>{try{reviseAssets82('Текстура '+a.name,[{...a,texture:sel.value}])}catch(e){sel.value=a.texture||'';alert(e.message)}};row.append(sel);btn('Модель',()=>{$('assetDialog').close();openModel(a)})}if(a.kind==='audio'){btn('▶',()=>preview12.play(a));btn('Монтаж',()=>{$('assetDialog').close();activateWork11('Звук');$('soundAsset50').value=a.name})}btn('↓',()=>{if(a.kind==='model')download(a.data,a.name,'text/plain');else{let b=document.createElement('a');b.href=a.data;b.download=a.name;b.click()}});btn('×',()=>{if(packageOwnsAsset53(a.name)){alert('Ресурс принадлежит аддону. Удалите пакет в менеджере.');return}if(a.kind==='audio'&&audioReferenced50(a.name)){alert('Ресурс используется в монтаже. Сначала удалите его клипы.');return}if(confirm('Удалить '+a.name+'? Проверьте ссылки в коде.'))try{reviseAssets82('Удаление '+a.name,[],[a.name])}catch(e){alert(e.message)}});box.append(row)}if(!box.children.length)box.textContent='Нет подходящих ресурсов.';$('assetCount').textContent=LiterAssets.size+' ресурсов';soundRefreshAssets50();};
if(!document.body.classList.contains('game-only')){let panel=document.createElement('div');panel.id='audioPreview12';panel.style.cssText='display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:6px;border-bottom:1px solid var(--line)';panel.innerHTML='<span data-name>Нет предпрослушивания</span><button data-pause>Пауза</button><button data-stop>Стоп</button><input data-seek aria-label="Позиция звука" type="range" min="0" max="1" step="0.01" disabled><span data-time>0 / 0 с</span><label>Громкость редактора <input data-volume aria-label="Громкость предпрослушивания" type="range" min="0" max="1" step="0.01" value="1"></label><label><input data-loop type="checkbox">Повтор</label><button data-all>Остановить все звуки</button>';$('assetList').before(panel);panel.querySelector('[data-pause]').onclick=()=>preview12.pause();panel.querySelector('[data-stop]').onclick=()=>preview12.stop();panel.querySelector('[data-all]').onclick=()=>{preview12.stop();engine?.stopAudio()};panel.querySelector('[data-seek]').oninput=e=>{if(preview12.audio)preview12.audio.currentTime=+e.target.value};panel.querySelector('[data-volume]').oninput=e=>{preview12.volume=+e.target.value;if(preview12.audio)preview12.audio.volume=preview12.volume};panel.querySelector('[data-loop]').onchange=e=>{preview12.loop=e.target.checked;if(preview12.audio)preview12.audio.loop=preview12.loop};$('assetDialog').addEventListener('close',()=>preview12.stop());window.addEventListener('pagehide',()=>preview12.stop())}

$('assetSearch').oninput=assetList;$('assetKind').onchange=assetList;
$('projectSave').onclick=()=>{syncScript();let p=pack();p.code=scripts.get('')||'';p.scripts=p.scripts.filter(x=>x[0]);download(encodeProjectDisk60(p,null,true).text,filename.replace(/\.ter$/,'')+(migrationPending60?'-v3':'')+'.terproj');migrationPending60=false};
async function restoreProject(p){await workspaceStage12('Проверка формата проекта',0,1);p=validateProject10(p);await workspaceStage12('Проверка проекта',0,p.assets.length);let m=new Map();for(let a of p.assets){await workspaceStage12('Загрузка ресурса: '+a.name,m.size,p.assets.length);let v=await decodeAsset(a.name,a.kind,a.data);v.texture=a.texture;v.rig=a.rig;v.paintDocument=a.paintDocument;v.materials48=a.materials48;v.projectFields60=projectAssetExtensions60(a);m.set(v.name,v)}await workspaceStage12('Создание рабочего пространства',p.assets.length,p.assets.length);stop();await Promise.allSettled([addonClosing55,closeEditorAddons53()]);projectExtra10=Object.fromEntries(Object.entries(p).filter(([k])=>!['version','name','code','active','scripts','controls','assets'].includes(k)));migrationPending60=false;managedId10=null;LiterAssets.clear();for(let [k,v] of m)LiterAssets.set(k,v);scripts.clear();for(let [k,v] of p.scripts||[])if(k&&typeof v==='string')scripts.set(k,v);activeScript='';controls.splice(0,controls.length,...(p.controls||[]));load(p.code,String(p.name||'main.ter'));scripts.set('',p.code);applyControls();if(p.active&&scripts.has(p.active)&&!document.body.classList.contains('game-only'))switchScript(p.active);refreshTree10();dirty10=false;for(let warning of p.projectMigrationWarnings60||[])log('Миграция: '+warning)}
$('projectFile').onchange=async e=>{try{let f=e.target.files[0];if(f&&confirm('Заменить проект?')){if(f.size>128*1024*1024)throw Error('Проект больше 128 МБ');let raw=JSON.parse(await f.text());await restoreProject(raw);migrationPending60=raw.version!==3}}catch(err){alert(err.message)}finally{e.target.value=''}};
function controlRows(){let b=$('controlList');b.replaceChildren();controls.forEach((c,i)=>{let r=document.createElement('div');r.className='assetrow';for(let [k,type] of [['key','text'],['x','number'],['y','number'],['w','number'],['h','number'],['pad','number']]){let l=document.createElement('label'),e=document.createElement('input');e.type=type;e.value=c[k]??'';e.style.width=type==='number'?'65px':'90px';l.append(k+' ',e);e.onchange=()=>c[k]=type==='number'?+e.value:e.value;r.append(l)}let s=document.createElement('select');s.append(new Option('Без изображения',''));for(let a of LiterAssets.values())if(a.kind==='image')s.append(new Option(a.name,a.name));s.value=c.image||'';s.onchange=()=>c.image=s.value;r.append(s);let d=document.createElement('button');d.textContent='×';d.onclick=()=>{controls.splice(i,1);controlRows()};r.append(d);b.append(r)})}
function applyControls(){engine?.releaseInputPrefix('touch:custom:');let b=$('customControls');b.replaceChildren();document.querySelector('.mobile').classList.toggle('customized',controls.length>0);for(let c of controls){let a=LiterAssets.get(c.image),e=document.createElement('button');e.textContent=a?'':c.key;e.setAttribute('aria-label',c.key);e.style.cssText=`left:${c.x}%;top:${c.y}%;width:${c.w}%;height:${c.h}%;`+(a?`background:transparent center/contain no-repeat url("${retroImage(a)}");border:none;`:'');e.onpointerdown=v=>{v.preventDefault();e.setPointerCapture(v.pointerId);if(running&&!gamePaused63())engine.holdInput(c.key,'touch:custom:'+v.pointerId,true)};e.onpointerup=e.onpointercancel=e.onlostpointercapture=v=>engine?.holdInput(c.key,'touch:custom:'+v.pointerId,false);b.append(e)}}
$('devices').onclick=()=>{controlRows();$('deviceDialog').showModal()};$('controlAdd').onclick=()=>{controls.push({key:'w',x:10,y:70,w:12,h:15,pad:-1,image:''});controlRows()};$('controlApply').onclick=()=>{applyControls();$('deviceDialog').close()};$('touchToggle').onchange=e=>document.body.classList.toggle('force-touch',e.target.checked);
let inputFocused65=true,padEpoch65=-1,padNeutral65=false;const padHeld=new Map();
function pollPad(){
 if(!inputFocused65)return;
 if(padEpoch65!==engine.inputEpoch){padEpoch65=engine.inputEpoch;padHeld.clear();padNeutral65=true}
 let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false).slice(0,4)}catch{}
 let next=new Map(),lookX=0,lookY=0;
 for(const p of pads){
  const source='pad:'+p.index,axis=i=>Number.isFinite(p.axes?.[i])?Math.max(-1,Math.min(1,p.axes[i])):0;
  const add=(name,down)=>{if(down){const k=engine.key(name);next.set(source+'|'+k,{k,source})}};
  add('w',axis(1)<-.25);add('s',axis(1)>.25);add('a',axis(0)<-.25);add('d',axis(0)>.25);
  lookX+=Math.abs(axis(2))>.2?axis(2)*8:0;lookY+=Math.abs(axis(3))>.2?axis(3)*8:0;
  for(const [i,k] of [[0,' '],[2,'e'],[7,'мышь1'],[3,'r']])add(k,p.buttons?.[i]?.pressed);
  for(const c of controls)if(c.pad>=0)add(c.key,p.buttons?.[c.pad]?.pressed)
 }
 if(padNeutral65){if(next.size||lookX||lookY)return;padNeutral65=false}
 for(const [id,{k,source}] of padHeld)if(!next.has(id))engine.holdInput(k,source,false);
 for(const [id,v] of next)engine.holdInput(v.k,v.source,true);
 padHeld.clear();for(const [id,v] of next)padHeld.set(id,v);
 engine.mouse.x+=Math.max(-16,Math.min(16,lookX));engine.mouse.y+=Math.max(-16,Math.min(16,lookY))
}
function currentExportSettings58(raw=null){
 let base={...LiterExport.defaults,title:String(projectExtra10.displayName||filename||'Моя игра').replace(/\.ter$/i,'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,60)||'Моя игра'};
 const settings=LiterExport.settings(projectExtra10.exportSettings58||{},base);return raw?LiterExport.settings(raw,settings):settings
}
function validateExportProject58(p){
 if(p.exportSettings58===undefined)return;const s=LiterExport.settings(p.exportSettings58);if(s.icon!==null&&!p.assets.some(a=>a.name===s.icon&&a.kind==='image'))throw Error('Нет изображения иконки экспорта '+s.icon)
}
function exportIcon58(settings){
 if(settings.icon===null)return null;const a=LiterAssets.get(settings.icon);if(!a||a.kind!=='image'||!a.image)throw Error('Нет изображения иконки экспорта '+settings.icon);
 let c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d'),w=a.image.width,h=a.image.height,scale=settings.iconMode==='crop'?Math.max(256/w,256/h):Math.min(256/w,256/h);g.imageSmoothingEnabled=true;g.drawImage(a.image,(256-w*scale)/2,(256-h*scale)/2,w*scale,h*scale);return c.toDataURL('image/png')
}
function applyExportEnvelope58(h,s,icon){
 let head=h.querySelector('head'),body=h.querySelector('body'),title=head.querySelector('title')||document.createElement('title');title.textContent=s.title;if(!title.parentNode)head.append(title);
 const meta=(name,content)=>{let e=head.querySelector('meta[name="'+name+'"]')||document.createElement('meta');e.setAttribute('name',name);e.setAttribute('content',content);if(!e.parentNode)head.append(e)};
 meta('description',s.description);meta('application-name',s.title);meta('liter-game-version',s.version);meta('liter-game-orientation',s.orientation);
 if(icon){for(let e of head.querySelectorAll('link[rel~="icon"]'))e.remove();let link=document.createElement('link');link.rel='icon';link.type='image/png';link.href=icon;head.append(link)}
 let load=document.createElement('div');load.id='exportLoading58';load.setAttribute('role','status');load.textContent=s.loadingText;body.append(load);
 let style=document.createElement('style');style.textContent='#exportLoading58{position:fixed;z-index:50;inset:0;display:grid;place-items:center;text-align:center;background:#171c24;color:#e5f2dd;font:18px sans-serif;padding:16px}#exportLoading58[hidden]{display:none!important}';
 if(s.fixedAspect){let ratio=s.width/s.height;style.textContent+='body.game-only #sceneDock11{align-items:center;justify-content:center;background:#000}body.game-only #view{flex:none;width:min(100vw,calc(100dvh * '+ratio+'));height:min(100dvh,calc(100vw / '+ratio+'));margin:auto}'}
 head.append(style)
}
function applyGameQuality58(){
 if(!document.body.classList.contains('game-only'))return;const settings=projectExtra10.exportSettings58;if(!settings)return;let s=LiterExport.settings(settings),width={low:240,standard:320,high:640}[s.quality];engine.api.ретро(width,1);if(s.quality==='low')engine.api.тени(0)
}


function gameHTML(target='web',override=null){syncScript();ensureGameDataId66();let p=pack(),exportSettings=currentExportSettings58({...override,target});p.exportSettings58=exportSettings;const icon=exportIcon58(exportSettings);if(Object.values(p.addonLock||{}).some(r=>r.kind==='code'&&r.enabled&&r.manifest?.storage))p.storageId55=storageId55();delete p.addonStorage55;delete p.addonBackups54;delete p.projectIdentity60;delete p.projectMigrationWarnings60;delete p.legacyProjectId60;delete p.audioEdits50;delete p.audioDraft50;for(const asset of p.assets)delete asset.paintDocument;
 const addonExport=addonExportLock53(p.addonLock,target);if(addonExport)p.addonLock=addonExport;else delete p.addonLock;
 p.code=sceneSource28('').text;p.active='';for(let k of ['displayName','projectId','libraryUpdated','cover'])delete p[k];let h=gameShellTemplate11.cloneNode(true);for(let id of ['addonDialog53','addonDevDialog54','addonDevSetting54','addonPanel56','addonConverters56','exportSettingsDialog58','exportSettings58','capabilityDialog67','capabilities67','budgetSettings101','budgetDialog101','faultDialog101','multiplayerDialog73','multiplayerSettings73','hotReloadDialog62','hotAssetDialog62','hotReload62','hotAsset62'])h.querySelector('#'+id)?.remove();for(let script of h.querySelectorAll('script')){let source=script.textContent,a=source.indexOf('\n/* ADDON_EDITOR_BEGIN_53 */'),b=source.indexOf('\n/* ADDON_EDITOR_END_53 */',a);if(a>=0&&b>a)script.textContent=source.slice(0,a)+'\nfunction packageOwnsAsset53(){return false}\nfunction devAllowed54(){return false}\nfunction validateAddonBackups54(){throw Error(\"Резервные версии аддонов запрещены в игре\")}\nfunction openAddonManager53(){throw Error(\"Менеджер аддонов недоступен в игре\")}\n'+source.slice(b+'\n/* ADDON_EDITOR_END_53 */'.length)}for(let e of h.querySelectorAll('dialog'))e.removeAttribute('open');for(let id of ['highlight','nums','log','assetList','scriptList','controlList','customControls','guiPreview','guiList','guiProps','lvList','lvProps','commands'])h.querySelector('#'+id)?.replaceChildren();h.querySelectorAll('[data-widget],[data-liter-post]').forEach(e=>e.remove());h.querySelectorAll('[data-private10]').forEach(e=>e.replaceChildren());h.querySelector('#projectPath10').textContent='';h.querySelector('#projectMessage10').textContent='';h.querySelector('#projectList10').replaceChildren();h.querySelector('#projectTrashList61')?.replaceChildren();h.querySelector('#draftList35').replaceChildren();h.querySelector('#reopenDraft35')?.remove();h.querySelector('body').classList.add('game-only');h.querySelector('body').removeAttribute('style');h.querySelectorAll('.menu10,[popover]').forEach(e=>e.removeAttribute('open'));h.querySelector('#studioShell11')?.removeAttribute('style');h.querySelector('#studioShell11')?.classList.remove('max11');h.querySelectorAll('[data-private11]').forEach(e=>e.replaceChildren());h.querySelectorAll('[data-panel11]').forEach(e=>e.removeAttribute('hidden'));h.querySelector('#editorDock11')?.removeAttribute('hidden');h.querySelector('#view')?.removeAttribute('hidden');for(let id of ['dbgVars09','dbgInspect09','dbgAudio09','dbgStatus09','problems11','dbgObject09','projectTitle11'])h.querySelector('#'+id)?.replaceChildren();h.querySelector('body').classList.remove('debug11');h.querySelector('#hud')?.replaceChildren();h.querySelector('#code').textContent='';for(let id of ['nativeExport','nativeTools'])h.querySelector('#'+id)?.setAttribute('hidden','');h.querySelector('#examples').replaceChildren();applyExportEnvelope58(h,exportSettings,icon);if(target==='yandex')appendYandexEnvelope63(h);let payload=JSON.stringify(p).replace(/</g,'\\u003c');let startup=`<script>addEventListener('DOMContentLoaded',async()=>{let loading=document.getElementById('exportLoading58');try{if(isYandexExport63())await initYandex63();await restoreProject(${payload});document.body.classList.add('game-only');if(loading)loading.hidden=true;document.getElementById('gameStart').hidden=false;yandexReady63();document.getElementById('gameStart').onclick=async()=>{document.getElementById('gameStart').hidden=true;if(projectExtra10.exportSettings58?.fullscreen&&!document.fullscreenElement)try{await document.documentElement.requestFullscreen()}catch{};await run();if(!running){document.body.classList.remove('game-only');alert('Ошибка запуска: '+document.getElementById('log').textContent)}}}catch(e){if(loading){loading.hidden=false;loading.textContent='Ошибка загрузки: '+e.message}alert(e.message)}})<\/script>`; // use original script texts, not mutated UI state
let clean='<!doctype html>'+h.outerHTML;let end=clean.lastIndexOf('</body>');clean=clean.slice(0,end)+startup+clean.slice(end);return clean}
function exportGame(){download(gameHTML(),'game.html','text/html')}
$('exportGame').onclick=()=>{try{exportGame()}catch(e){alert(e.message)}};
