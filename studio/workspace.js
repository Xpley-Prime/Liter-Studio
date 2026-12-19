'use strict';
function literPrompt(title,value=''){const d=$('nameDialog');$('nameTitle').textContent=title;$('nameValue').value=value;return new Promise(resolve=>{d.addEventListener('close',()=>resolve(d.returnValue==='ok'?$('nameValue').value:null),{once:true});d.returnValue='cancel';d.showModal();$('nameValue').select()})}
/* ADDON_EDITOR_BEGIN_53 */

const addonAssetTypes53={'.obj':'model','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.m4a':'audio/mp4','.flac':'audio/flac'};
const addonCrcTable53=Uint32Array.from({length:256},(_,i)=>{let n=i;for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crcAddon53(bytes){let c=0xffffffff;for(let v of bytes)c=addonCrcTable53[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function addonPath53(name){return typeof name==='string'&&name.length>0&&name.length<=200&&!/[\\:\x00-\x1f]/.test(name)&&name.split('/').every(p=>p&&p!=='.'&&p!=='..')}
async function inflateAddon53(bytes,expected){
 if(typeof DecompressionStream!=='function')throw Error('Этот браузер не поддерживает распаковку ZIP');
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let out=new Uint8Array(expected),at=0;
 try{for(;;){let {done,value}=await reader.read();if(done)break;if(at+value.length>expected)throw Error('ZIP превысил объявленный размер');out.set(value,at);at+=value.length}if(at!==expected)throw Error('Некорректный размер записи ZIP');return out}finally{await reader.cancel().catch(()=>{})}
}
function addonBase6453(bytes){let chunks=[];for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));return btoa(chunks.join(''))}
async function inspectBrowserAddon53(bytes){
 const MiB=1024*1024;if(!(bytes instanceof Uint8Array)||bytes.length<22||bytes.length>32*MiB)throw Error('Некорректный архив или больше 32 МБ');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true),decoder=new TextDecoder('utf-8',{fatal:true});let eocd=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){eocd=i;break}
 if(eocd<0||u16(eocd+4)!==0||u16(eocd+6)!==0||u16(eocd+8)!==u16(eocd+10))throw Error('Некорректный или многотомный ZIP');
 const count=u16(eocd+10),size=u32(eocd+12),offset=u32(eocd+16);if(count<1||count>256||offset+size!==eocd)throw Error('Некорректный каталог ZIP или более 256 записей');
 let p=offset,total=0,files=new Map(),names=new Set(),ranges=[];
 for(let i=0;i<count;i++){
  if(p+46>eocd||u32(p)!==0x02014b50)throw Error('Повреждён каталог ZIP');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),raw=u32(p+24),nl=u16(p+28),xl=u16(p+30),cl=u16(p+32),disk=u16(p+34),attributes=u32(p+38),local=u32(p+42),end=p+46+nl+xl+cl;
  if(end>eocd||!nl||disk!==0||(flags&1)||![0,8].includes(method)||compressed>32*MiB||local+30>offset||u32(local)!==0x04034b50)throw Error('Неподдерживаемая запись ZIP');
  const full=decoder.decode(bytes.subarray(p+46,p+46+nl)),directory=full.endsWith('/'),name=directory?full.slice(0,-1):full,type=(attributes>>>16)&0xf000;
  if(!addonPath53(name)||names.has(name.toLowerCase())||type&&type!==(directory?0x4000:0x8000))throw Error('Недопустимый или повторяющийся путь ZIP');names.add(name.toLowerCase());
  const localFlags=u16(local+6),localMethod=u16(local+8),ln=u16(local+26),lx=u16(local+28),dataStart=local+30+ln+lx,dataEnd=dataStart+compressed;
  if(localFlags!==flags||localMethod!==method||dataStart>offset||dataEnd>offset||decoder.decode(bytes.subarray(local+30,local+30+ln))!==full||!(flags&8)&&(u32(local+14)!==crc||u32(local+18)!==compressed||u32(local+22)!==raw))throw Error('Несогласованная локальная запись ZIP');
  if(ranges.some(([a,b])=>local<b&&a<dataEnd))throw Error('Перекрывающиеся записи ZIP');ranges.push([local,dataEnd]);
  if(directory){if(raw!==0||crc!==0||method===0&&compressed!==0||method===8&&compressed>8)throw Error('Некорректный каталог ZIP');if(method===8)await inflateAddon53(bytes.subarray(dataStart,dataEnd),0)}else{
   if(raw>(name==='manifest.json'?65536:20*MiB)||(total+=raw)>32*MiB)throw Error('Превышен лимит распакованных данных');
   let data=method===0?bytes.slice(dataStart,dataEnd):await inflateAddon53(bytes.subarray(dataStart,dataEnd),raw);
   if(data.length!==raw||crcAddon53(data)!==crc)throw Error('Повреждена запись ZIP');files.set(name,data)
  }p=end
 }
 if(p!==eocd||!files.has('manifest.json'))throw Error('Отсутствует manifest.json или повреждён каталог');
 const m=LiterAddonContract.manifest(JSON.parse(decoder.decode(files.get('manifest.json'))),ENGINE_VERSION53),rawSources=Object.create(null);
 for(let [role,e] of Object.entries(m.entrypoints)){if(!files.has(e.path))throw Error('Нет точки входа '+e.path);rawSources[role]={language:e.language,code:decoder.decode(files.get(e.path))}}
 const sources=LiterAddonContract.sources(m,rawSources),assets=[];
 for(let name of m.assets){const data=files.get(name),ext=name.slice(name.lastIndexOf('.')).toLowerCase(),type=addonAssetTypes53[ext],key=m.id+'/'+name;if(!data||!type||key.length>200)throw Error('Некорректный ресурс '+name);assets.push({name:key,kind:type==='model'?'model':type.split('/')[0],data:type==='model'?decoder.decode(data):'data:'+type+';base64,'+addonBase6453(data)})}
 const roles=Object.entries(m.entrypoints);if(!roles.length&&!assets.length)throw Error('Пустой аддон');
 const digest=await crypto.subtle.digest('SHA-256',bytes),sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 return {id:m.id,name:m.name,version:m.version,kind:roles.length?'code':'resources',manifest:m,sources,permissions:m.permissions,entrypoints:roles.map(([r,e])=>r+' — '+e.path),dependencies:m.dependencies,platforms:m.exports,assetNames:m.assets,installable:true,assets,sha256}
}


const addonFailures54=Object.create(null);

function permissionDiff54(oldRow,newRow){let a=new Set(oldRow?.manifest?.permissions||[]),b=new Set(newRow?.manifest?.permissions||[]);return {added:[...b].filter(x=>!a.has(x)),removed:[...a].filter(x=>!b.has(x))}}
function addonBackups54(){return projectExtra10.addonBackups54||Object.create(null)}
function validateAddonBackups54(backups,lock){
 if(!backups||typeof backups!=='object'||Array.isArray(backups)||Object.keys(backups).length>32)throw Error('Некорректные резервные версии аддонов');let bytes=0;
 for(let [id,backup] of Object.entries(backups)){
  if(!Object.hasOwn(lock||{},id)||!backup||!Array.isArray(backup.assets))throw Error('Резервная версия без установленного пакета');
  const row=normalizeAddonRow53(id,backup.row,false);let names=new Set();for(let a of backup.assets){if(!a||!row.assets.includes(a.name)||names.has(a.name)||!['model','image','audio','font'].includes(a.kind)||typeof a.data!=='string'||a.data.length>32*1024*1024)throw Error('Некорректный ресурс резервной версии');names.add(a.name);bytes+=a.data.length}
  if(row.assets.some(n=>!names.has(n)))throw Error('Резервная версия не содержит всех ресурсов');bytes+=JSON.stringify(backup.row).length;if(backup.storage!==undefined)bytes+=validateAddonStorage55({[id]:backup.storage},{[id]:row})
 }if(bytes>48*1024*1024)throw Error('Резервные версии аддонов превышают 48 МБ');return bytes
}
function snapshotAddon54(row,project){let assets=project.assets.filter(a=>row.assets.includes(a.name));if(assets.length!==row.assets.length)throw Error('Не все ресурсы предыдущей версии доступны для отката');const id=row.manifest?.id,store=id?project.addonStorage55?.[id]:null;return {row:JSON.parse(JSON.stringify(row)),assets:JSON.parse(JSON.stringify(assets)),...(store?{storage:JSON.parse(JSON.stringify(store))}:{})}}
async function commitAddonReplacement54(id,row,encoded,backups,restoreStorage=undefined){
 if(workspaceBusy12)throw Error('Загрузка уже выполняется');const owner=projectExtra10,project=pack(),lock=addonLock53(),old=lock[id],owned=new Set(old?.assets||[]);
 let conflict=encoded.find(a=>LiterAssets.has(a.name)&&!owned.has(a.name));if(conflict)throw Error('Имя ресурса уже занято: '+conflict.name);
 const candidate={...lock,[id]:row},assets=project.assets.filter(a=>!owned.has(a.name)).concat(encoded),storage={...(project.addonStorage55||{})};if(restoreStorage!==undefined){if(restoreStorage===null)delete storage[id];else storage[id]=restoreStorage}validateProject10({...project,assets,addonLock:candidate,addonBackups54:backups,addonStorage55:storage});checkNamespaces53(candidate);
 workspaceBusy12=true;let decoded=[];
 try{
  for(let a of encoded){await workspaceStage12('Ресурс аддона: '+a.name,decoded.length,encoded.length);let v=await decodeAsset(a.name,a.kind,a.data);v.texture=a.texture;v.rig=a.rig;v.paintDocument=a.paintDocument;v.materials48=a.materials48;decoded.push(v)}
  if(owner!==projectExtra10)throw Error('Проект изменился во время загрузки аддона');
  stop();await Promise.allSettled([addonClosing55,closeEditorAddons53('Пакеты обновлены')]);for(let n of owned)LiterAssets.delete(n);for(let a of decoded)LiterAssets.set(a.name,a);
  projectExtra10.addonLock=candidate;projectExtra10.addonBackups54=backups;if(restoreStorage!==undefined)projectExtra10.addonStorage55=storage;deleteAddonApproval53(id);if(row.kind==='code'&&row.enabled)approveAddon53(id,row,false);delete addonFailures54[id];
  changed();refreshTree10();assetList();renderAddonManager53()
 }finally{workspaceEnd12();workspaceBusy12=false}
}
async function rollbackAddon54(id){
 const current=addonLock53()[id],backup=addonBackups54()[id];if(!current||!backup)throw Error('Нет резервной версии');
 const target=normalizeAddonRow53(id,backup.row),diff=permissionDiff54(current,target);
 if(!confirm('Вернуть '+id+' с '+current.version+' на '+target.version+'?\nДобавятся: '+(diff.added.join(', ')||'нет')+'\nУдалятся: '+(diff.removed.join(', ')||'нет')))return false;
 stop();await Promise.allSettled([addonClosing55,closeEditorAddons53('Откат версии')]);const backups={...addonBackups54(),[id]:snapshotAddon54(current,pack())};
 await commitAddonReplacement54(id,target,backup.assets,backups,backup.storage??null);addonStatus53('Восстановлена версия '+target.version);return true
}
function dependentClosure54(id,lock){let out=new Set([id]);let changed=true;while(changed){changed=false;for(let [key,row] of Object.entries(lock))if(row.kind==='code'&&row.enabled&&!out.has(key)&&Object.keys(row.manifest?.dependencies||{}).some(d=>out.has(d))){out.add(key);changed=true}}return out}
async function disableBrokenAddon54(id){
 const lock=addonLock53(),affected=dependentClosure54(id,lock);if(!lock[id])throw Error('Сбойный пакет уже удалён');
 const candidate={...lock};for(let key of affected)if(candidate[key]?.kind==='code')candidate[key]={...candidate[key],enabled:false};
 validateAddonLock53(candidate,new Map(LiterAssets),false);if(!confirm('Отключить '+[...affected].join(', ')+'? Исходники и ресурсы останутся в проекте.'))return false;
 stop();await Promise.allSettled([addonClosing55,closeEditorAddons53('Безопасный режим')]);projectExtra10.addonLock=candidate;for(let key of affected)deleteAddonApproval53(key);changed();activateWork11('Аддоны');addonStatus53('Сбойные пакеты отключены. Проект сохранён.');return true
}
function showAddonFailure54(id,message){
 if(document.body.classList.contains('game-only'))return;
 addonFailures54[id||'неизвестный']=message;
 let dialog=$('addonFailure54');if(!dialog){dialog=document.createElement('dialog');dialog.id='addonFailure54';dialog.className='dialog';document.body.append(dialog)}
 dialog.replaceChildren();let h=document.createElement('h2');h.textContent='Не удалось запустить аддон';dialog.append(h);let p=document.createElement('p');p.textContent=(id? id+': ':'')+message;dialog.append(p);let tip=document.createElement('p');tip.textContent='Исходники проекта не изменены. Можно открыть менеджер, откатить обновление или отключить сбойный пакет и его зависимые модули.';dialog.append(tip);
 const button=(label,fn)=>{let b=document.createElement('button');b.textContent=label;b.onclick=async()=>{try{dialog.close();await fn()}catch(e){alert(e.message)}};dialog.append(b)};
 button('Открыть менеджер',()=>activateWork11('Аддоны'));button('Открыть код без запуска',()=>activateWork11('Код',false));if(id&&addonLock53()[id])button('Отключить сбойный и зависимые',()=>disableBrokenAddon54(id));button('Повторить запуск',()=>run());dialog.showModal()
}


function addonStatus53(s){$('addonStatus53').textContent=String(s)}
function packageOwnsAsset53(name){return Object.values(addonLock53()).some(r=>r.assets?.includes(name))}
function openAddonManager53(){stop();renderAddonManager53();$('addonDialog53').showModal()}
function renderAddonManager53(){
 const list=$('addonList53');if(!list)return;list.replaceChildren();let lock=addonLock53();
 $('addonInstall53').disabled=false;$('addonInstall53').title='Установка проверенного ZIP-пакета';
 for(let [id,value] of Object.entries(lock)){
  let row;try{row=normalizeAddonRow53(id,value,false)}catch(e){addonStatus53(e.message);continue}
  const card=document.createElement('section');card.className='addonCard53';let title=document.createElement('b');title.textContent=(row.manifest?.name||id)+' · '+row.version;card.append(title);
  const desc=document.createElement('small');desc.textContent=id+(row.kind==='code'?' · '+(row.enabled?isAddonApproved53(id,row)?'включён':'требует подтверждения':'отключён'):' · ресурсы');card.append(desc);
  if(row.manifest){const p=document.createElement('p');p.textContent='Совместимость: '+(LiterAddonContract.versionOk(ENGINE_VERSION53,row.manifest.engine)?'да':'несовместимая версия движка')+' · Разрешения: '+(row.manifest.permissions.join(', ')||'нет')+' · Зависимости: '+(Object.entries(row.manifest.dependencies).map(([i,r])=>i+' '+r).join(', ')||'нет');card.append(p)}
  if(addonFailures54[id]){let p=document.createElement('p');p.textContent='Последняя ошибка: '+addonFailures54[id];card.append(p)}
  const controls=document.createElement('div');controls.className='line';card.append(controls);
  const button=(label,fn)=>{let b=document.createElement('button');b.textContent=label;b.onclick=async()=>{try{await fn();renderAddonManager53()}catch(e){addonStatus53(e.message)}};controls.append(b);return b};
  if(row.kind==='code'){
   if(!row.enabled||!isAddonApproved53(id,row))button('Включить / разрешить',()=>setAddonEnabled53(id,true));
   if(row.enabled)button('Отключить',()=>setAddonEnabled53(id,false));
   if(row.enabled)for(let tool of row.manifest.tools)button(tool.label,()=>invokeEditorTool53(id,tool.name))
  }
  if(addonBackups54()[id])button('Вернуть '+addonBackups54()[id].row.version,()=>rollbackAddon54(id));button('Удалить пакет',()=>removeAddon53(id));list.append(card)
 }
 if(!list.children.length)list.textContent='Пакеты не установлены.';syncDevVisibility54()
}
function checkNamespaces53(lock){let used=new Set();for(const [id,row] of Object.entries(lock))if(row.kind==='code'&&row.enabled){let m=normalizeAddonRow53(id,row,false).manifest;if(m.entrypoints.runtime)namespaceAllowed53(m.namespace,used)}}
async function setAddonEnabled53(id,enabled){
 const lock=addonLock53(),row=normalizeAddonRow53(id,lock[id],!!enabled);if(row.kind!=='code')throw Error('Ресурсный пакет не исполняет код');
 let current={...row,enabled:!!enabled},candidate={...lock,[id]:current};validateAddonLock53(candidate,new Map(LiterAssets),!!enabled);checkNamespaces53(candidate);
 if(enabled&&!approveAddon53(id,current,true))return false;stop();await Promise.allSettled([addonClosing55,closeEditorAddons53('Состояние аддонов изменено')]);projectExtra10.addonLock=candidate;if(!enabled)addonApprovals53.delete(id);changed();refreshTree10();addonStatus53(enabled?'Аддон включён':'Аддон отключён');return true
}
async function removeAddon53(id){
 const lock=addonLock53(),row=lock[id];if(!row)return false;const candidate={...lock};delete candidate[id];const backups={...addonBackups54()};delete backups[id];const project=pack();project.addonLock=candidate;project.addonBackups54=backups;const storage={...(project.addonStorage55||{})};delete storage[id];project.addonStorage55=storage;project.assets=project.assets.filter(a=>!row.assets.includes(a.name));validateProject10(project);
 if(!confirm('Удалить пакет '+id+' и '+row.assets.length+' принадлежащих ему ресурсов? Ссылки в сценариях нужно будет исправить.'))return false;
 stop();await Promise.allSettled([addonClosing55,closeEditorAddons53('Состояние аддонов изменено')]);for(let name of row.assets)LiterAssets.delete(name);deleteAddonApproval53(id);projectExtra10.addonLock=candidate;projectExtra10.addonBackups54=backups;const remaining={...(projectExtra10.addonStorage55||{})};delete remaining[id];projectExtra10.addonStorage55=remaining;delete addonFailures54[id];assetList();changed();refreshTree10();addonStatus53('Пакет удалён');return true
}
function deleteAddonApproval53(id){approvalOwner53();addonApprovals53.delete(id)}
async function addonEditorCapability53(cap,args,sandbox){if(cap.startsWith('storage.'))return storageCapability55(cap,args,sandbox);if(cap==='log'&&args.length===1&&typeof args[0]==='string'){log('Аддон '+sandbox.manifest.id+': '+args[0].slice(0,2000));return null}throw Error('Capability редактора недоступна')}
async function getEditorAddon53(id,row){
 if(addonEditorOwner53!==projectExtra10){await closeEditorAddons53();addonEditorOwner53=projectExtra10}await editorClosing55;
 let w=addonEditorWorkers53.get(id);if(w&&!w.closed)return w;
 w=new AddonSandbox53(row.manifest,row.sources.editor,'editor',addonEditorCapability53);addonEditorWorkers53.set(id,w);await w.ready;await prepareAddon55(w);return w
}
async function invokeEditorTool53(id,name,extra=null,resultSink=null){
 const owner=projectExtra10,row=normalizeAddonRow53(id,addonLock53()[id]),tool=row.manifest.tools.find(t=>t.name===name);if(!row.enabled||!tool||!row.sources.editor||!approveAddon53(id,row,true))throw Error('Инструмент не разрешён');
 const token={owner,script:activeScript,source:code.value,start:code.selectionStart,end:code.selectionEnd};
 const context={проект:String(projectExtra10.displayName||filename),файл:String(activeScript||filename),выделение:code.value.slice(token.start,Math.min(token.end,token.start+4096)),позиция:token.start,...(extra?LiterAddonContract.data(extra):{})};
 addonStatus53('Выполняется '+tool.label);const w=await getEditorAddon53(id,row),request=w.request(name,[context]),action=await request.promise;
 if(owner!==projectExtra10||activeScript!==token.script||code.value!==token.source||!addonLock53()[id]?.enabled)throw Error('Проект или код изменился во время вызова');
 if(!action||typeof action!=='object'||typeof action.действие!=='string'||typeof action.текст!=='string'||action.текст.length>20000||action.текст.includes('\0'))throw Error('Инструмент вернул неподдерживаемое действие');
 if(action.действие==='сообщение'){addonStatus53(action.текст);resultSink?.(action.текст);return true}
 if(action.действие!=='вставить'||!row.manifest.permissions.includes('editor.code'))throw Error('Нет разрешения на изменение кода');
 if(!confirm('Аддон «'+row.manifest.name+'» предлагает вставить '+action.текст.length+' символов в текущий скрипт.\n'+action.текст.slice(0,400)))return false;
 if(owner!==projectExtra10||activeScript!==token.script||code.value!==token.source)return false;
 code.setRangeText(action.текст,token.start,token.end,'end');changed();activateWork11('Код',false);code.focus();return true
}
function bindAddonManager53(){
 $('addonClose53').onclick=()=>$('addonDialog53').close();$('addonRefresh53').onclick=renderAddonManager53;$('addonInstall53').onclick=()=>$('addonFile53').click();
 $('addonFile53').onchange=async e=>{try{let file=e.target.files[0];if(!file)return;if(file.size>32*1024*1024)throw Error('Архив больше 32 МБ');let bytes=new Uint8Array(await file.arrayBuffer()),addon=await (native10?.inspectAddon?native10.inspectAddon(bytes):inspectBrowserAddon53(bytes));if(await inspectFileAddon26(addon)){await addPackage26(addon);renderAddonManager53();addonStatus53('Установлен '+addon.name)}}catch(err){addonStatus53(err.message)}finally{e.target.value=''}};
}
bindAddonManager53();


function inspectFileAddon26(addon){
 const d=document.createElement('dialog');d.className='dialog';d.id='addonOpen26';
 const title=document.createElement('h2');title.textContent=addon.name;d.append(title);
 const detail=(label,value)=>{const p=document.createElement('p');p.textContent=label+' '+value;d.append(p)};
 detail('Пакет',addon.id+' · '+addon.version);detail('Разрешения:',addon.permissions.join(', ')||'нет');
 if(addon.entrypoints.length)detail('Точки входа:',addon.entrypoints.join(', '));
 if(Object.keys(addon.dependencies).length)detail('Зависимости:',Object.keys(addon.dependencies).join(', '));
 detail('Ресурсы:',addon.assetNames.join(', ')||'нет');detail('SHA-256:',addon.sha256);
 const old=addonLock53()[addon.id];if(old){const diff=permissionDiff54(old,addon);detail('Обновление:',old.version+' → '+addon.version);detail('Добавляемые разрешения:',diff.added.join(', ')||'нет');detail('Удаляемые разрешения:',diff.removed.join(', ')||'нет');detail('Откат:','будет сохранена предыдущая версия с ресурсами.')}if(addon.manifest?.namespace)detail('Пространство имён:',addon.manifest.namespace);if(addon.manifest?.commands?.length)detail('Команды:',addon.manifest.commands.map(c=>c.name).join(', '));if(addon.manifest?.tools?.length)detail('Инструменты:',addon.manifest.tools.map(t=>t.label).join(', '));
 if(addon.installable){const accept=document.createElement('button');accept.textContent=old?'Обновить и разрешить аддон':addon.kind==='code'?'Установить и разрешить аддон':'Добавить ресурсы в проект';accept.onclick=()=>d.close('import');d.append(accept)}
 else detail('Доступен просмотр пакета.','Формат или возможности пакета несовместимы с текущим SDK.');
 const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>d.close('cancel');d.append(close);document.body.append(d);
 return new Promise(resolve=>{d.onclose=()=>{const value=d.returnValue;d.remove();resolve(value==='import')};d.showModal()});
}
async function addPackage26(addon){
 if(!addon.installable||workspaceBusy12)throw Error('Невозможно добавить пакет сейчас');
 stop();await Promise.allSettled([addonClosing55,closeEditorAddons53('Установка пакета')]);const project=pack(),lock=addonLock53(),old=lock[addon.id];
 if(old&&LiterAddonContract.compareVersions(addon.version,old.version)<=0)throw Error('Для обновления нужна более новая версия; прежняя восстанавливается кнопкой отката');
 const row={kind:addon.kind||'resources',version:addon.version,sha256:addon.sha256,exports:addon.platforms,assets:addon.assets.map(a=>a.name),...(addon.manifest?{manifest:addon.manifest}:{}),...(addon.kind==='code'?{sources:addon.sources,enabled:old?.kind==='code'?old.enabled:true}:{})};
 const backups={...addonBackups54()};if(old)backups[addon.id]=snapshotAddon54(old,project);
 await commitAddonReplacement54(addon.id,row,addon.assets,backups);log((old?'Обновлён пакет ':'Добавлен пакет ')+addon.name)
}


let addonDevDraft54=null,addonDevSelected54='manifest',addonDevWorker54=null,addonDevDirty54=false,addonDevBusy54=false;
function devAllowed54(){return !!window.literDesktop?.buildAddon&&!document.body.classList.contains('game-only')&&!!settings10.addonDev}
function devLog54(message){let el=$('addonDevLog54');if(el)el.textContent=(el.textContent+'\n'+String(message)).slice(-12000)}
function devTemplate54(){
 return {manifest:{schemaVersion:1,apiVersion:'1',id:'local.demo',name:'Мой аддон',version:'1.0.0',engine:'>=1.0.0-beta.2 <2.0.0',namespace:'МойАддон',entrypoints:{runtime:{language:'liter',path:'runtime.ter'}},dependencies:{},exports:{web:true,windows:true,android:true},permissions:['runtime.commands'],assets:[],commands:[{name:'плюс',description:'Сумма двух чисел',params:[{name:'а',type:'число'},{name:'б',type:'число',default:1}],returns:'число'}],tools:[]},sources:{runtime:{language:'liter',code:'функция плюс(а,б)\n    верни а+б\nконец\nкоманда_аддона("плюс",плюс)\n'}},assets:[]}
}
function stopDevWorker54(){addonDevWorker54?.close('Предпросмотр остановлен');addonDevWorker54=null}
function syncDevVisibility54(){
 let allowed=devAllowed54();let b=document.querySelector('[data-work10="Разработка аддонов"]');if(b)b.hidden=!allowed;
 let button=$('addonDevLaunch54');if(button)button.hidden=!allowed;
 if(!allowed){stopDevWorker54();if($('addonDevDialog54')?.open)$('addonDevDialog54').close()}
 if(typeof refreshOverflow11==='function')refreshOverflow11();
}
function commitDevFile54(){
 if(!addonDevDraft54)return;let value=$('addonDevCode54').value;
 if(addonDevSelected54==='manifest'){let parsed;try{parsed=JSON.parse(value)}catch(e){throw Error('Manifest JSON: '+e.message)}if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Manifest должен быть словарём');addonDevDraft54.manifest=parsed}
 else if(['runtime','editor'].includes(addonDevSelected54)&&addonDevDraft54.sources[addonDevSelected54])addonDevDraft54.sources[addonDevSelected54].code=value
}
function renderDevTest54(){
 const select=$('addonDevCommand54'),role=$('addonDevRole54').value;let previous=select.value;select.replaceChildren();let list=role==='runtime'?addonDevDraft54.manifest.commands:addonDevDraft54.manifest.tools;
 if(Array.isArray(list))for(let c of list){if(typeof c?.name!=='string')continue;let o=document.createElement('option');o.value=c.name;o.textContent=c.name;select.append(o)}
 if([...select.options].some(o=>o.value===previous))select.value=previous;$('addonDevTest54').disabled=!select.value||!addonDevDraft54.sources[role]||addonDevBusy54
}
function renderDev54(){
 const draft=addonDevDraft54,m=draft.manifest,tree=$('addonDevTree54');tree.replaceChildren();
 for(let [key,id] of [['id','addonDevId54'],['name','addonDevName54'],['version','addonDevVersion54'],['namespace','addonDevNamespace54'],['engine','addonDevEngine54']])$(id).value=typeof m[key]==='string'?m[key]:'';
 for(let [role,id] of [['runtime','addonDevRuntime54'],['editor','addonDevEditor54']])$(id).value=m.entrypoints?.[role]?.language||'';
 const perms=$('addonDevPerms54');perms.replaceChildren();for(let perm of LiterAddonContract.permissions){let l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=Array.isArray(m.permissions)&&m.permissions.includes(perm);c.setAttribute('aria-label',perm);l.append(c,document.createTextNode(perm));perms.append(l);c.onchange=()=>{try{commitDevFile54();let p=new Set(addonDevDraft54.manifest.permissions||[]);if(c.checked)p.add(perm);else p.delete(perm);addonDevDraft54.manifest.permissions=[...p];addonDevDirty54=true;renderDev54()}catch(e){devLog54(e.message);c.checked=!c.checked}}}
 const items=[['manifest','manifest.json'],...Object.entries(draft.sources).map(([role,row])=>[role,m.entrypoints?.[role]?.path||role]),...draft.assets.map(a=>['asset:'+a.path,a.path])];
 if(!items.some(([id])=>id===addonDevSelected54))addonDevSelected54='manifest';
 for(let [id,label] of items){let b=document.createElement('button');b.textContent=label;b.className=id===addonDevSelected54?'chosen':'';b.dataset.file54=id;b.onclick=()=>{try{commitDevFile54();addonDevSelected54=id;renderDev54()}catch(e){devLog54(e.message)}};tree.append(b)}
 const title=items.find(([id])=>id===addonDevSelected54)[1],editor=$('addonDevCode54');$('addonDevFileName54').textContent=title;
 if(addonDevSelected54==='manifest'){editor.value=JSON.stringify(m,null,2);editor.readOnly=false}
 else if(addonDevSelected54.startsWith('asset:')){let a=draft.assets.find(a=>'asset:'+a.path===addonDevSelected54);editor.value=a.path+'\n'+a.kind+' · '+a.data.length+' символов данных';editor.readOnly=true}
 else{editor.value=draft.sources[addonDevSelected54].code;editor.readOnly=false}
 $('addonDevDelAsset54').disabled=!addonDevSelected54.startsWith('asset:');renderDevTest54()
}
function openAddonDev54(){
 if(!devAllowed54())throw Error('Включите режим разработчика аддонов в настройках desktop');
 stop();if(!addonDevDraft54){try{let stored=localStorage.getItem('liter.addonDev54');if(stored){const q=JSON.parse(stored);if(q?.manifest&&q?.sources&&Array.isArray(q.assets))addonDevDraft54=q}}catch{}addonDevDraft54??=devTemplate54()}
 addonDevSelected54='manifest';renderDev54();$('addonDevDialog54').showModal()
}
function changeDevRole54(role,language){
 commitDevFile54();let draft=addonDevDraft54,m=draft.manifest,old=draft.sources[role];
 if(old&&old.language!==language&&!confirm('Сменить язык или удалить файл '+role+'? Текущий текст этой точки входа будет заменён.')){renderDev54();return}
 m.entrypoints??={};m.commands??=[];m.tools??=[];m.permissions??=[];
 if(!language){delete m.entrypoints[role];delete draft.sources[role];if(role==='runtime')m.commands=[];else m.tools=[]}
 else{let ext=language==='liter'?'ter':'js';m.entrypoints[role]={language,path:role+'.'+ext};if(!old||old.language!==language){
   let code;
   if(role==='runtime'){
    if(!m.commands.length)m.commands=[{name:'плюс',description:'Сумма двух чисел',params:[{name:'а',type:'число'},{name:'б',type:'число',default:1}],returns:'число'}];
    if(!m.permissions.includes('runtime.commands'))m.permissions.push('runtime.commands');
    code=language==='liter'?'функция плюс(а,б)\n    верни а+б\nконец\nкоманда_аддона("плюс",плюс)\n':'LiterAddon.command("плюс", (a,b) => a+b);\n'
   }else{
    if(!m.tools.length)m.tools=[{name:'сообщение',label:'Приветствие',description:'Показать сообщение'}];if(!m.permissions.includes('editor.tools'))m.permissions.push('editor.tools');
    code=language==='liter'?'функция сообщение(контекст)\n    верни {"действие":"сообщение","текст":"Привет из аддона"}\nконец\nинструмент_аддона("сообщение",сообщение)\n':'LiterAddon.tool("сообщение", ctx => ({действие:"сообщение",текст:"Привет из аддона"}));\n'
   }draft.sources[role]={language,code}
  }}
 addonDevSelected54=language?role:'manifest';addonDevDirty54=true;stopDevWorker54();renderDev54()
}
function validatedDevDraft54(){commitDevFile54();const d=addonDevDraft54,m=LiterAddonContract.manifest(d.manifest,ENGINE_VERSION53),sources=LiterAddonContract.sources(m,d.sources);return {manifest:m,sources,assets:d.assets.map(a=>({...a}))}}
function devBytes54(raw){if(raw instanceof Uint8Array)return raw;if(raw instanceof ArrayBuffer)return new Uint8Array(raw);if(raw?.type==='Buffer'&&Array.isArray(raw.data))return Uint8Array.from(raw.data);throw Error('Desktop не вернул архив')}
async function buildDevAddon54(install){
 if(!devAllowed54()||addonDevBusy54)return;addonDevBusy54=true;stopDevWorker54();
 try{const draft=validatedDevDraft54();devLog54('Сборка '+draft.manifest.id+' '+draft.manifest.version+'…');const bytes=devBytes54(await window.literDesktop.buildAddon(draft)),addon=await window.literDesktop.inspectAddon(bytes);devLog54('ZIP проверен: '+bytes.length+' байт · SHA-256 '+addon.sha256);
  if(install){if(await inspectFileAddon26(addon)){await addPackage26(addon);devLog54('Пакет установлен в активный проект')}}
  else{let url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'})),a=document.createElement('a');a.href=url;a.download=draft.manifest.id+'-'+draft.manifest.version+'.teraddon';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  addonDevDirty54=false
 }catch(e){devLog54('Ошибка сборки: '+e.message)}finally{addonDevBusy54=false;renderDevTest54()}
}
async function testDevAddon54(){
 if(!devAllowed54()||addonDevBusy54)return;addonDevBusy54=true;stopDevWorker54();try{let d=validatedDevDraft54(),role=$('addonDevRole54').value,name=$('addonDevCommand54').value,raw=JSON.parse($('addonDevArgs54').value),command=d.manifest.commands.find(c=>c.name===name);
  if(!d.sources[role]||!name||!Array.isArray(raw))throw Error('Выберите точку входа и массив аргументов');
  let args=role==='runtime'?LiterAddonContract.args(command,raw):LiterAddonContract.data(raw);
  const w=new AddonSandbox53(d.manifest,d.sources[role],role,async(cap,a,s)=>{if(cap.startsWith('storage.'))return storageCapability55(cap,a,s);if(cap==='log'){devLog54('Worker: '+a[0]);return null}throw Error('В preview нет активного игрового экспорта')});addonDevWorker54=w;await w.ready;await prepareAddon55(w,true);let result=await w.request(name,args).promise;if(role==='runtime')result=LiterAddonContract.result(command,result);
  devLog54('Результат '+name+': '+JSON.stringify(result))
 }catch(e){devLog54('Ошибка теста: '+e.message)}finally{addonDevBusy54=false;renderDevTest54()}
}
function bindDev54(){
 if(!window.literDesktop?.buildAddon||document.body.classList.contains('game-only')){$('addonDevDialog54')?.remove();$('addonDevSetting54')?.remove();$('addonDevLaunch54')?.remove();return}
 $('addonDevClose54').onclick=()=>$('addonDevDialog54').close();$('addonDevDialog54').addEventListener('close',()=>stopDevWorker54());
 $('addonDevNew54').onclick=()=>{if(addonDevDirty54&&!confirm('Начать новый черновик аддона?'))return;stopDevWorker54();addonDevDraft54=devTemplate54();addonDevSelected54='manifest';addonDevDirty54=true;renderDev54()};
 $('addonDevOpen54').onclick=()=>$('addonDevFile54').click();
 $('addonDevFile54').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>32*1024*1024)throw Error('Архив больше 32 МБ');if(addonDevDirty54&&!confirm('Открыть другой пакет вместо текущего черновика?'))return;let a=await window.literDesktop.inspectAddon(new Uint8Array(await f.arrayBuffer()));addonDevDraft54={manifest:a.manifest,sources:a.sources,assets:a.assets.map(v=>({path:v.name.slice(a.id.length+1),kind:v.kind,data:v.data}))};addonDevSelected54='manifest';addonDevDirty54=false;stopDevWorker54();renderDev54();devLog54('Открыт '+a.id)}catch(e){devLog54(e.message)}finally{e.target.value=''}};
 $('addonDevSave54').onclick=()=>{try{commitDevFile54();let data=JSON.stringify(addonDevDraft54);localStorage.setItem('liter.addonDev54',data);addonDevDirty54=false;devLog54('Черновик сохранён в профиле Studio')}catch(e){devLog54('Черновик не сохранён: '+e.message)}};
 $('addonDevBuild54').onclick=()=>buildDevAddon54(false);$('addonDevInstall54').onclick=()=>buildDevAddon54(true);$('addonDevTest54').onclick=testDevAddon54;$('addonDevStop54').onclick=()=>{stopDevWorker54();devLog54('Worker остановлен')};
 $('addonDevCode54').oninput=()=>{addonDevDirty54=true;stopDevWorker54()};
 $('addonDevCode54').onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();let el=e.target;el.setRangeText('    ',el.selectionStart,el.selectionEnd,'end');addonDevDirty54=true}};
 for(let [key,id] of [['id','addonDevId54'],['name','addonDevName54'],['version','addonDevVersion54'],['namespace','addonDevNamespace54'],['engine','addonDevEngine54']])$(id).onchange=e=>{try{commitDevFile54();addonDevDraft54.manifest[key]=e.target.value.trim();addonDevDirty54=true;renderDev54()}catch(err){devLog54(err.message)}};
 $('addonDevRuntime54').onchange=e=>{try{changeDevRole54('runtime',e.target.value)}catch(err){devLog54(err.message)}};
 $('addonDevEditor54').onchange=e=>{try{changeDevRole54('editor',e.target.value)}catch(err){devLog54(err.message)}};
 $('addonDevRole54').onchange=()=>{try{commitDevFile54();renderDevTest54()}catch(err){devLog54(err.message)}};
 $('addonDevAddAsset54').onclick=()=>$('addonDevAssets54').click();
 $('addonDevAssets54').onchange=async e=>{try{commitDevFile54();let staged=[];for(let f of e.target.files){let name=f.name,type=addonAssetTypes53[name.slice(name.lastIndexOf('.')).toLowerCase()];if(!type||!addonPath53(name)||f.size>20*1024*1024||addonDevDraft54.assets.some(a=>a.path===name)||staged.some(a=>a.path===name))throw Error('Некорректный ресурс '+name);
   let data=type==='model'?await f.text():('data:'+type+';base64,'+addonBase6453(new Uint8Array(await f.arrayBuffer())));staged.push({path:name,kind:type==='model'?'model':type.split('/')[0],data})}
   addonDevDraft54.assets.push(...staged);addonDevDraft54.manifest.assets=addonDevDraft54.assets.map(a=>a.path);addonDevDirty54=true;renderDev54()
  }catch(err){devLog54(err.message)}finally{e.target.value=''}};
 $('addonDevDelAsset54').onclick=()=>{if(!addonDevSelected54.startsWith('asset:'))return;let name=addonDevSelected54.slice(6);if(!confirm('Удалить ресурс из черновика '+name+'?'))return;addonDevDraft54.assets=addonDevDraft54.assets.filter(a=>a.path!==name);addonDevDraft54.manifest.assets=addonDevDraft54.assets.map(a=>a.path);addonDevSelected54='manifest';addonDevDirty54=true;renderDev54()};
 $('addonDevLaunch54').onclick=()=>activateWork11('Разработка аддонов');
}
bindDev54();


const addonPanelPrefix56='@panel:';
let addonPanelRows56=new Map(),addonPanelOwner56=null,addonPanelValues56=new Map(),addonExtensionSignature56="",addonConverterSignature56="";
function addonPanelKey56(id,name){return addonPanelPrefix56+id+':'+name}
function syncAddonExtensions56(){
 if(!dockReady11||document.body.classList.contains('game-only'))return;
 if(addonPanelOwner56!==projectExtra10){addonPanelOwner56=projectExtra10;addonPanelValues56.clear();addonExtensionSignature56='';addonConverterSignature56=''}
 let next=new Map(),menus=[],fingerprint=[];
 for(let [id,row] of Object.entries(addonLock53()))if(row.kind==='code'&&row.enabled&&row.sources?.editor&&isAddonApproved53(id,row)){
  let m=row.manifest;fingerprint.push(id+':'+row.sha256+':'+row.version);
  for(let panel of m.panels||[])next.set(addonPanelKey56(id,panel.name),{id,panel,m});
  for(let menu of m.menu||[])menus.push({id,menu,m})
 }
 let signature=JSON.stringify(fingerprint);
 if(signature===addonExtensionSignature56){if($('assetDialog')?.open)refreshAddonConverters56();return}
 addonExtensionSignature56=signature;addonConverterSignature56='';
 let previous=settings10.workspace;
 if(previous?.startsWith(addonPanelPrefix56)&&!next.has(previous))activateWork11('Код',false);
 for(let key of addonPanelRows56.keys())if(!next.has(key)){delete workspaceTools11[key];delete settings10.layouts11?.[key];addonPanelValues56.delete(key)}
 addonPanelRows56=next;
 for(let n of document.querySelectorAll('[data-addon-extension56]'))n.remove();
 let work=$('work10'),overflow=$('workPopup11');
 for(let [key,row] of next){
  workspaceTools11[key]='addonPanel56';
  let label=row.panel.label,title=label+' — '+row.m.name,button=makeButton11(label,title,()=>activateWork11(key));
  button.dataset.work10=key;button.dataset.addonExtension56='';work.append(button);
  if(overflow){let o=makeButton11(label,title,()=>{overflow.hidePopover();activateWork11(key)});o.dataset.overflowWork11=key;o.dataset.addonExtension56='';overflow.append(o)}
 }
 for(let {id,menu,m} of menus){
  let popup=$('menuPopup11'+(['Файл','Правка','Проект','Вид','Справка'].indexOf(menu.location)));if(!popup)continue;
  let b=makeButton11(menu.label,menu.label+' — '+m.name,async()=>{if(popup.matches(':popover-open'))popup.hidePopover();try{await invokeEditorTool53(id,menu.tool,{меню:menu.name},text=>alert(text))}catch(e){alert(e.message)}});
  b.dataset.addonExtension56='';b.dataset.addonMenu56=id+':'+menu.name;popup.append(b)
 }
 refreshOverflow11();refreshAddonConverters56()
}
function addonPanelField56(field,value,change){
 let input;
 if(field.options){input=document.createElement('select');field.options.forEach((v,i)=>input.add(new Option(String(v),String(i))));input.value=String(field.options.indexOf(value));input.onchange=()=>change(field.options[+input.value])}
 else{input=document.createElement('input');input.type=field.type==='логика'?'checkbox':field.type==='число'?'number':'text';
  if(field.type==='логика'){input.checked=!!value;input.onchange=()=>change(input.checked)}
  else if(field.type==='число'){input.min='-1000000';input.max='1000000';input.step='any';input.value=value;input.oninput=()=>{if(input.value!==''&&input.validity.valid)change(Number(input.value))}}
  else{input.maxLength=4096;input.value=value;input.oninput=()=>change(input.value)}
 }
 input.setAttribute('aria-label',field.label);input.dataset.addonField56=field.name;return input
}
function openAddonPanel56(key){
 const row=addonPanelRows56.get(key);if(!row)throw Error('Панель отключена или разрешение отозвано');
 const {panel,m,id}=row,d=$('addonPanel56'),box=$('addonPanelBody56');$('addonPanelHeading56').textContent=panel.label+' — '+m.name;box.replaceChildren();
 let info=document.createElement('p');info.textContent=panel.description;box.append(info);
 let state=addonPanelValues56.get(key)||Object.create(null);
 for(let f of panel.fields)if(!Object.hasOwn(state,f.name)||!LiterAddonContract.typeOk(f.type,state[f.name])||f.options&&!f.options.includes(state[f.name]))state[f.name]=f.default;
 addonPanelValues56.set(key,state);
 let form=document.createElement('div');form.className='addonFields56';box.append(form);
 for(let f of panel.fields){let l=document.createElement('label');l.textContent=f.label;l.append(addonPanelField56(f,state[f.name],v=>state[f.name]=v));form.append(l)}
 let buttons=document.createElement('div');buttons.className='line';box.append(buttons);
 let output=document.createElement('p');output.setAttribute('role','status');output.id='addonPanelOutput56';box.append(output);
 let busy=false;
 for(let action of panel.actions){
  let b=document.createElement('button');b.textContent=action.label;b.dataset.addonAction56=action.name;buttons.append(b);
  b.onclick=async()=>{if(busy)return;try{
   let fields=Object.create(null);for(let f of panel.fields){let input=form.querySelector('[data-addon-field56="'+f.name+'"]');if(!input.validity.valid||f.type==='число'&&input.value==='')throw Error('Проверьте поле '+f.label);fields[f.name]=state[f.name]}
   busy=true;for(let x of buttons.children)x.disabled=true;output.textContent='Выполняется…';
   let shown=false,ok=await invokeEditorTool53(id,action.tool,{панель:panel.name,действие:action.name,поля:fields},text=>{shown=true;output.textContent=text});
   if(!shown)output.textContent=ok?'Выполнено':'Отменено'
  }catch(e){output.textContent=e.message}finally{busy=false;for(let x of buttons.children)x.disabled=false}}
 }
 d.showModal()
}
$('addonPanelClose56').onclick=()=>$('addonPanel56').close();


function registeredAddonInspectors56(){
 let out=[];
 for(let [id,row] of Object.entries(addonLock53()))if(row.kind==='code'&&row.enabled&&isAddonApproved53(id,row)){
  const m=row.manifest;
  for(let def of m.inspectors||[]){let c=m.components.find(c=>c.name===def.component);if(c)out.push({name:m.namespace+'.'+c.name,label:def.label,component:c,id,packageName:m.name})}
 }
 return out
}
function appendAddonInspectors56(container,row,q,commit,report){
 const definitions=registeredAddonInspectors56();if(!definitions.length)return;
 let block=document.createElement('fieldset'),title=document.createElement('legend');title.textContent='Компоненты аддонов';block.append(title);container.append(block);
 for(let def of definitions){
  const {component:c,name,label}=def,entry=q.custom.find(v=>v.name===name),locked=!!row.editorLocked;
  let section=document.createElement('fieldset'),header=document.createElement('legend');header.textContent=label+' · '+def.packageName;section.append(header);section.dataset.addonInspector56=name;block.append(section);
  const summary=document.createElement('p');summary.textContent=c.description;section.append(summary);
  let form=document.createElement('div');form.className='addonFields56';section.append(form);let inputs=[];
  for(let field of c.fields){
   let value=entry&&Object.hasOwn(entry.data,field.name)?entry.data[field.name]:Object.hasOwn(field,'default')?field.default:undefined,input,read;
   if(field.type==='число'){
    input=document.createElement('input');input.type='number';input.step='any';input.value=value===undefined?'':String(value);read=()=>{if(input.value===''||!input.validity.valid||!Number.isFinite(input.valueAsNumber))throw Error('Требуется число '+field.name);return input.valueAsNumber}
   }else if(field.type==='строка'){
    input=document.createElement('input');input.maxLength=4096;input.value=value===undefined?'':String(value);read=()=>input.value
   }else if(field.type==='логика'){
    input=document.createElement('input');input.type='checkbox';input.checked=value===true;read=()=>input.checked
   }else{
    input=document.createElement('textarea');input.rows=2;input.maxLength=65536;input.value=value===undefined?'':JSON.stringify(value);read=()=>JSON.parse(input.value)
   }
   input.disabled=locked;input.setAttribute('aria-label',label+': '+field.name);input.dataset.addonInspectorField56=field.name;let l=document.createElement('label');l.textContent=field.name+' ('+field.type+')';l.append(input);form.append(l);inputs.push([field,read])
  }
  let save=document.createElement('button');save.textContent=entry?'Применить '+label:'Добавить '+label;save.disabled=locked||!entry&&q.custom.length>=16;section.append(save);
  save.onclick=()=>{try{if(!registeredAddonInspectors56().some(d=>d.name===name&&d.id===def.id))throw Error('Аддон больше не разрешён');let values=Object.create(null);for(let [f,read] of inputs)values[f.name]=read();let data=LiterAddonContract.componentData(c,values),next=structuredClone(q),i=next.custom.findIndex(v=>v.name===name);if(i<0)next.custom.push({name,data});else next.custom[i]={name,data};commit(next)}catch(e){report(e.message)}};
  if(entry){let remove=document.createElement('button');remove.textContent='Удалить '+label;remove.disabled=locked;remove.onclick=()=>{const next=structuredClone(q);next.custom=next.custom.filter(v=>v.name!==name);commit(next)};section.append(remove)}
 }
}


function addonConverterRows56(){
 let rows=[];
 for(let [id,row] of Object.entries(addonLock53()))if(row.kind==='code'&&row.enabled&&row.sources?.editor&&isAddonApproved53(id,row)){
  for(let v of row.manifest.importers||[])rows.push({id,mode:'import',def:v,row});
  for(let v of row.manifest.exporters||[])rows.push({id,mode:'export',def:v,row})
 }
 return rows
}
function selectedConverter56(id,mode,name){
 const row=addonConverterRows56().find(r=>r.id===id&&r.mode===mode&&r.def.name===name);
 if(!row)throw Error('Конвертер не разрешён или отключён');return row
}
function converterName56(name){
 if(typeof name!=='string'||!name.trim()||name.length>180||/[/\\:\x00-\x1f]/.test(name)||name==='.'||name==='..'||name.startsWith('@'))throw Error('Недопустимое имя выходного файла');return name
}
function converterSource56(bytes,encoding){
 if(bytes.byteLength>32768)throw Error('Конвертер SDK принимает до 32 КиБ');
 if(encoding==='text')return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 let binary='';for(let p=0;p<bytes.length;p+=8192)binary+=String.fromCharCode(...bytes.subarray(p,p+8192));return btoa(binary)
}
function converterBytes56(data,encoding){
 if(typeof data!=='string'||data.length>49152)throw Error('Результат конвертера превышает лимит');
 let bytes;
 if(encoding==='text')bytes=new TextEncoder().encode(data);
 else{if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data))throw Error('Некорректный base64 конвертера');let raw=atob(data);bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))}
 if(bytes.length>32768)throw Error('Результат конвертера больше 32 КиБ');return bytes
}
function converterAsset56(out,kind){
 if(!out||typeof out!=='object'||Array.isArray(out)||Object.keys(out).some(k=>!['name','kind','data'].includes(k))||out.kind!==kind||typeof out.data!=='string'||out.data.length>49152)throw Error('Импортёр должен вернуть {name,kind,data}');
 const name=converterName56(out.name);if(packageOwnsAsset53(name))throw Error('Нельзя заменить ресурс установленного пакета');
 if(kind==='model'){if(!/\.obj$/i.test(name))throw Error('Модель должна иметь расширение .obj');converterBytes56(out.data,'text')}
 else{
  const allowed={image:/^data:image\/(?:png|jpeg|webp|gif);base64,/i,audio:/^data:audio\/(?:wav|mpeg|mp3|ogg|webm|flac|x-wav);base64,/i,font:/^data:font\/(?:ttf|otf|woff|woff2);base64,/i};
  const match=allowed[kind].exec(out.data);if(!match)throw Error('Некорректный data URL импортёра');converterBytes56(out.data.slice(match[0].length),'base64')
 }
 return {name,kind,data:out.data}
}
async function importByAddon56(id,name,file){
 const {row,def}=selectedConverter56(id,'import',name),owner=projectExtra10;
 if(workspaceBusy12)throw Error('Рабочее пространство занято');if(!file||!file.name.toLowerCase().endsWith(def.extension)||file.size>32768)throw Error('Выберите файл '+def.extension+' до 32 КиБ');
 workspaceBusy12=true;
 try{
  await workspaceStage12('Чтение файла '+file.name,0,3);let data=converterSource56(new Uint8Array(await file.arrayBuffer()),def.encoding);
  await workspaceStage12('Изолированный импортёр '+def.label,1,3);
  let worker=await getEditorAddon53(id,row),request=worker.request('import:'+def.name,[{name:file.name,encoding:def.encoding,data}]),output=converterAsset56(await request.promise,def.kind);
  if(owner!==projectExtra10||addonLock53()[id]!==row||!selectedConverter56(id,'import',name))throw Error('Проект или аддон изменился');
  if(LiterAssets.has(output.name)&&!confirm('Заменить ресурс '+output.name+'?'))return false;
  await workspaceStage12('Проверка ресурса '+output.name,2,3);
  const asset=await decodeAsset(output.name,output.kind,output.data),project=pack(),assets=project.assets.filter(a=>a.name!==asset.name).concat(output);
  validateProject10({...project,assets});if(owner!==projectExtra10||addonLock53()[id]!==row)throw Error('Проект изменился');
  reviseAssets82('Преобразование '+asset.name,[asset]);return true
 }finally{workspaceEnd12();workspaceBusy12=false}
}
async function exportByAddon56(id,name,assetName){
 const {row,def}=selectedConverter56(id,'export',name),owner=projectExtra10,asset=LiterAssets.get(assetName);
 if(!asset||asset.kind!==def.kind||asset.data.length>49152)throw Error('Выберите ресурс нужного типа до 32 КиБ');
 if(workspaceBusy12)throw Error('Рабочее пространство занято');workspaceBusy12=true;
 try{
  if(asset.kind==='model')converterBytes56(asset.data,'text');else{let i=asset.data.indexOf(';base64,');if(i<0)throw Error('Ресурс должен быть base64');converterBytes56(asset.data.slice(i+8),'base64')}
  await workspaceStage12('Изолированный экспортёр '+def.label,0,1);
  let worker=await getEditorAddon53(id,row),req=worker.request('export:'+name,[{name:asset.name,kind:asset.kind,data:asset.data}]),result=await req.promise;
  if(!result||typeof result!=='object'||Array.isArray(result)||Object.keys(result).some(k=>!['name','data'].includes(k)))throw Error('Экспортёр должен вернуть {name,data}');
  const filename=converterName56(result.name),bytes=converterBytes56(result.data,def.encoding);if(!filename.toLowerCase().endsWith(def.extension))throw Error('Неверное расширение экспорта');
  if(owner!==projectExtra10||addonLock53()[id]!==row||LiterAssets.get(assetName)!==asset)throw Error('Ресурс или проект изменился');
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));let link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);return true
 }finally{workspaceEnd12();workspaceBusy12=false}
}
function refreshAddonConverters56(force=false){
 const box=$('addonConverters56');if(!box)return;const rows=addonConverterRows56(),signature=JSON.stringify([rows.map(r=>[r.id,r.mode,r.def.name,r.row.sha256]),[...LiterAssets.values()].map(a=>[a.name,a.kind])]);if(!force&&signature===addonConverterSignature56)return;addonConverterSignature56=signature;box.replaceChildren();box.hidden=!rows.length;if(!rows.length)return;
 let heading=document.createElement('strong');heading.textContent='Конвертеры аддонов (файл до 32 КиБ)';box.append(heading);
 for(let {id,mode,def,row} of rows){
  let wrap=document.createElement('div');wrap.className='line';wrap.dataset.addonConverter56=id+':'+mode+':'+def.name;box.append(wrap);
  let label=document.createElement('span');label.textContent=row.manifest.name+' · '+def.label+' ('+def.extension+')';wrap.append(label);
  let button=document.createElement('button'),status=document.createElement('span');status.setAttribute('role','status');let run=async fn=>{try{button.disabled=true;status.textContent='Выполняется…';let ok=await fn(),text=ok?'Готово':'Отменено';status.textContent=text;let current=box.querySelector('[data-addon-converter56="'+wrap.dataset.addonConverter56+'"] [role=status]');if(current)current.textContent=text}catch(e){status.textContent=e.message;log('Конвертер: '+e.message,true)}finally{button.disabled=false}};
  if(mode==='import'){
   let input=document.createElement('input');input.type='file';input.accept=def.extension;input.hidden=true;input.dataset.addonConverterFile56='';wrap.append(input);button.textContent='Импортировать '+def.label;button.onclick=()=>input.click();
   input.onchange=()=>{let file=input.files[0];input.value='';if(file)run(()=>importByAddon56(id,def.name,file))}
  }else{
   let select=document.createElement('select');select.setAttribute('aria-label','Ресурс для '+def.label);select.add(new Option('Выберите ресурс',''));for(let a of LiterAssets.values())if(a.kind===def.kind)select.add(new Option(a.name,a.name));wrap.append(select);
   button.textContent='Экспортировать '+def.label;button.onclick=()=>run(()=>exportByAddon56(id,def.name,select.value))
  }
  wrap.append(button,status)
 }
}


function exportProfileRows58(){
 let rows=[];for(let [id,row] of Object.entries(addonLock53()))if(row.kind==='code'&&row.enabled&&row.sources?.editor&&isAddonApproved53(id,row))for(let p of row.manifest.profiles||[])rows.push({id,row,profile:p,key:id+':'+p.name});return rows
}
const exportFieldIds58={title:'expTitle58',description:'expDescription58',version:'expVersion58',versionCode:'expCode58',id:'expId58',width:'expWidth58',height:'expHeight58',fullscreen:'expFullscreen58',fixedAspect:'expAspect58',orientation:'expOrientation58',quality:'expQuality58',loadingText:'expLoading58',icon:'expIcon58',iconMode:'expIconMode58',pwa:'expPwa59',target:'expTarget58'};
function writeExportFields58(s){
 let select=$('expIcon58');select.replaceChildren(new Option('Без собственной иконки',''));for(let a of LiterAssets.values())if(a.kind==='image')select.add(new Option(a.name,a.name));
 for(let [key,id] of Object.entries(exportFieldIds58)){let input=$(id);if(input.type==='checkbox')input.checked=s[key];else input.value=s[key]??''}
 updateExportIconPreview58();
}
function updateExportIconPreview58(){let img=$('expIconPreview58');try{let name=$('expIcon58').value,icon=name?exportIcon58({icon:name,iconMode:$('expIconMode58').value}):null;img.hidden=!icon;if(icon)img.src=icon;else img.removeAttribute('src')}catch{img.hidden=true;img.removeAttribute('src')}}
let iconImportEpoch65=0;
async function importExportIcon65(file){
 if(!file)return false;const scope=projectExtra10,epoch=iconImportEpoch65,dialog=$('exportSettingsDialog58'),input=$('expIconImport65'),message=$('expMessage58'),save=$('expSave58'),build=$('expExport58');
 if(!dialog.open||input.disabled)return false;input.disabled=save.disabled=build.disabled=true;message.textContent='Проверка и декодирование иконки…';
 try{
  const converted=await LiterSvgIcon.rasterize(file);if(scope!==projectExtra10||epoch!==iconImportEpoch65||!dialog.open)throw Error('Проект или окно экспорта изменилось; импорт отменён');
  let base=String(file.name).normalize('NFC').replace(/\.(png|svg)$/i,'').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,'_').trim().slice(0,80)||'icon',name=base+'.png';
  for(let i=2;LiterAssets.has(name);i++)name=base+'-'+i+'.png';if(LiterAssets.size>=1000)throw Error('Нет места для нового ресурса');
  message.textContent='Проверка ресурса проекта…';const asset=await decodeAsset(name,'image',converted.data);
  if(scope!==projectExtra10||epoch!==iconImportEpoch65||!dialog.open||LiterAssets.has(name))throw Error('Проект изменился во время импорта; повторите');
  const candidate=pack();validateProject10({...candidate,assets:[...candidate.assets,{name,kind:'image',data:converted.data}]});reviseAssets82('SVG '+name,[asset]);
  const select=$('expIcon58');select.add(new Option(name,name));select.value=name;updateExportIconPreview58();message.textContent=converted.format+' → PNG '+converted.width+'×'+converted.height+': '+name;return true
 }catch(e){if(epoch===iconImportEpoch65)message.textContent='Иконка не импортирована: '+e.message;return false}
 finally{input.disabled=save.disabled=build.disabled=false;input.value=''}
}
function readExportFields58(){
 let s={};for(let [key,id] of Object.entries(exportFieldIds58)){let input=$(id);s[key]=input.type==='checkbox'?input.checked:input.type==='number'?input.valueAsNumber:key==='icon'?(input.value||null):input.value}return LiterExport.settings(s)
}
function persistExportSettings58(s){
 s=LiterExport.settings(s);if(s.icon!==null&&LiterAssets.get(s.icon)?.kind!=='image')throw Error('Нет ресурса иконки');projectExtra10.exportSettings58=s;changed();return s
}
function refreshExportProfiles58(){
 let sel=$('expProfile58'),rows=exportProfileRows58(),old=sel.value;sel.replaceChildren(new Option('Без профиля',''));for(let r of rows)sel.add(new Option(r.profile.label+' — '+r.row.manifest.name+' ('+r.profile.target+')',r.key));if(rows.some(r=>r.key===old))sel.value=old;
 let selected=rows.find(r=>r.key===sel.value);$('expProfileInfo58').textContent=selected?.profile.description||'';$('expApplyProfile58').disabled=!selected
}
async function invokeExportProfile58(key){
 const r=exportProfileRows58().find(r=>r.key===key);if(!r)throw Error('Профиль отключён или не разрешён');const owner=projectExtra10,base=readExportFields58(),before=JSON.stringify(base);
 const resources=[...LiterAssets.values()].slice(0,256).map(a=>({name:a.name,kind:a.kind})),context={настройки:base,платформа:r.profile.target,проект:String(projectExtra10.displayName||filename),ресурсы:resources};
 const w=await getEditorAddon53(r.id,r.row),req=w.request('profile:'+r.profile.name,[context]),patch=await req.promise;
 if(owner!==projectExtra10||addonLock53()[r.id]!==r.row||!r.row.enabled||JSON.stringify(readExportFields58())!==before)throw Error('Проект или параметры изменились во время выполнения');
 const s=LiterExport.profilePatch(patch,base,r.profile.target);if(s.icon!==null&&LiterAssets.get(s.icon)?.kind!=='image')throw Error('Профиль выбрал отсутствующий ресурс иконки');
 let diff=Object.keys(s).filter(k=>s[k]!==base[k]).map(k=>k+': '+String(base[k])+' → '+String(s[k])).join('\n');
 if(!confirm('Применить профиль «'+r.profile.label+'»?\n'+(diff||'Изменений нет')))return false;
 if(owner!==projectExtra10||addonLock53()[r.id]!==r.row)return false;persistExportSettings58(s);writeExportFields58(s);return true
}
function openExportSettings58(){
 stop();iconImportEpoch65++;let d=$('exportSettingsDialog58');writeExportFields58(currentExportSettings58());refreshExportProfiles58();$('expMessage58').textContent='';$('expClose58').onclick=()=>d.close();
 $('expProfile58').onchange=refreshExportProfiles58;$('expIcon58').onchange=updateExportIconPreview58;$('expIconMode58').onchange=updateExportIconPreview58;$('expIconImport65').onchange=e=>importExportIcon65(e.currentTarget.files?.[0]);
 $('expApplyProfile58').onclick=async()=>{let b=$('expApplyProfile58');try{b.disabled=true;$('expMessage58').textContent='Подготовка профиля…';let ok=await invokeExportProfile58($('expProfile58').value);$('expMessage58').textContent=ok?'Профиль сохранён':'Отменено'}catch(e){$('expMessage58').textContent=e.message}finally{refreshExportProfiles58()}};
 $('expSave58').onclick=()=>{try{persistExportSettings58(readExportFields58());$('expMessage58').textContent='Параметры сохранены'}catch(e){$('expMessage58').textContent=e.message}};
 $('expExport58').onclick=async()=>{try{let s=persistExportSettings58(readExportFields58());if(s.target==='yandex'){let saved=await downloadYandex63(s);$('expMessage58').textContent=saved?'ZIP для загрузки в консоль Яндекс Игры готов':'Сохранение отменено';return}if(s.target==='web'){if(s.pwa){let saved=await downloadPwa59(s);$('expMessage58').textContent=saved?'PWA ZIP готов. Распакуйте на HTTPS или localhost.':'Сохранение отменено';return}const html=gameHTML('web',s);if(window.literDesktop?.saveHTML)await window.literDesktop.saveHTML(html);else download(html,'game.html','text/html');$('expMessage58').textContent='HTML подготовлен.'}else{if(!window.literDesktop?.build)throw Error('Для Windows/Android используйте desktop Studio с установленными инструментами.');d.close();$('nativeExport').click();$('buildStatus').textContent='Профиль '+s.target+' применён. Нажмите соответствующую кнопку сборки.'}}catch(e){$('expMessage58').textContent=e.message}};
 d.showModal()
}
$('exportSettings58').onclick=openExportSettings58;if($('capabilities67'))$('capabilities67').onclick=openCapabilityDialog67;if($('budgetSettings101'))$('budgetSettings101').onclick=openBudget101;if($('multiplayerSettings73'))$('multiplayerSettings73').onclick=openMultiplayer73;


const pwaCRCTable59=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function pwaCRC59(bytes){let crc=0xffffffff;for(let v of bytes)crc=pwaCRCTable59[(crc^v)&255]^(crc>>>8);return (crc^0xffffffff)>>>0}
function pwaPNG59(settings,size){
 let c=document.createElement('canvas');c.width=c.height=size;let g=c.getContext('2d'),a=settings.icon?LiterAssets.get(settings.icon):null;
 if(a?.kind==='image'&&a.image){let w=a.image.width,h=a.image.height,k=settings.iconMode==='crop'?Math.max(size/w,size/h):Math.min(size/w,size/h);g.imageSmoothingEnabled=true;g.drawImage(a.image,(size-w*k)/2,(size-h*k)/2,w*k,h*k)}
 else{g.fillStyle='#171c24';g.fillRect(0,0,size,size);g.fillStyle='#89b466';g.fillRect(size*.15,size*.78,size*.7,size*.04);g.fillStyle='#e4f2dd';g.font='bold '+Math.round(size*.48)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(Array.from(settings.title.trim())[0]?.toUpperCase()||'И',size/2,size*.47)}
 const source=c.toDataURL('image/png'),binary=atob(source.slice(source.indexOf(',')+1));return Uint8Array.from(binary,v=>v.charCodeAt(0))
}
function pwaClient59(){
 const button=document.getElementById('pwaInstall59');let prompt=null;
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;if(button)button.hidden=false});
 window.addEventListener('appinstalled',()=>{prompt=null;if(button)button.hidden=true});
 if(button)button.onclick=async()=>{if(!prompt)return;let p=prompt;prompt=null;button.hidden=true;try{await p.prompt();await p.userChoice}catch(e){console.warn('PWA install:',e.message)}};
 if('serviceWorker' in navigator&&window.isSecureContext&&['http:','https:'].includes(location.protocol)){
  const announce=()=>navigator.serviceWorker.controller?.postMessage('liter-pwa-version');navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='liter-pwa-version')window.literPwaCache59=e.data.cache});navigator.serviceWorker.addEventListener('controllerchange',announce);announce();
  const check=async()=>{let existing=await navigator.serviceWorker.getRegistration('./');if(existing?.active){window.literPwaStatus59='ready';announce();if(!navigator.onLine)return false}
   let response=await fetch('./build.json',{cache:'no-store'});if(!response.ok)throw Error('Отсутствует build.json');let build=await response.json();if(typeof build.digest!=='string'||!(/^[a-f0-9-]{8,80}$/).test(build.digest))throw Error('Неверная версия PWA');
   let script=new URL('./sw.js',location.href);script.searchParams.set('build',build.digest);if(existing?.active?.scriptURL===script.href)return false;
   await navigator.serviceWorker.register(script.href,{scope:'./',updateViaCache:'none'});await navigator.serviceWorker.ready;window.literPwaStatus59='ready';announce();return true
  };
  const report=e=>{if(!navigator.serviceWorker.controller)window.literPwaStatus59='error';console.warn('PWA:',e.message)};window.literPwaCheckUpdate59=check;check().catch(report);window.addEventListener('online',()=>check().catch(report))
 }else window.literPwaStatus59='unsupported'
}
function pwaWorker59(id,digest){
 const prefix='liter-pwa:'+id+':';
 return [
  "'use strict';",
  "const prefix="+JSON.stringify(prefix)+"+self.registration.scope+':', cacheName=prefix+"+JSON.stringify(digest)+";",
  "const entries=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];",
  "const scope=new URL(self.registration.scope), indexURL=new URL('./index.html',scope).href, staticURLs=new Set(entries.map(n=>new URL(n,scope).href));",
  "self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(entries.map(n=>new Request(new URL(n,scope),{cache:'reload'})))).then(()=>self.skipWaiting())));",
  "self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));",
  "self.addEventListener('message',event=>{if(event.data==='liter-pwa-version')event.source?.postMessage({type:'liter-pwa-version',cache:cacheName})});",
  "self.addEventListener('fetch',event=>{const r=event.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==scope.origin)return;const navigation=r.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===new URL(indexURL).pathname);const exact=u.origin+u.pathname;if(!navigation&&!staticURLs.has(exact))return;const target=navigation?indexURL:exact;event.respondWith(caches.open(cacheName).then(async cache=>{const found=await cache.match(target);return found||fetch(r)}))});"
 ].join('\n')
}
async function pwaFiles59(input){
 const s=LiterExport.settings(input),enc=new TextEncoder();
 if(s.target!=='web')throw Error('PWA доступно только для HTML');
 let html=gameHTML('web',s),head='<link rel="manifest" href="./manifest.webmanifest"><meta name="theme-color" content="#171c24">';
 if(!s.icon)head+='<link rel="icon" type="image/png" href="./icon-192.png">';
 html=html.replace('</head>',head+'</head>');
 const install='<button id="pwaInstall59" hidden style="position:fixed;right:8px;top:8px;z-index:49;padding:8px">Установить приложение</button><script>('+pwaClient59.toString()+')();<'+'/script>';
 const bodyEnd=html.lastIndexOf('</body>');if(bodyEnd<0)throw Error('Нет конца HTML');html=html.slice(0,bodyEnd)+install+html.slice(bodyEnd);
 const icon192=pwaPNG59(s,192),icon512=pwaPNG59(s,512),manifest={name:s.title,short_name:Array.from(s.title).slice(0,16).join(''),description:s.description,start_url:'./index.html',scope:'./',display:s.fullscreen?'fullscreen':'standalone',orientation:s.orientation==='unspecified'?'any':s.orientation,background_color:'#171c24',theme_color:'#171c24',icons:[{src:'./icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'./icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'}]};
 const htmlBytes=enc.encode(html),manifestBytes=enc.encode(JSON.stringify(manifest,null,2));
 let digest;if(crypto.subtle){let hash=await crypto.subtle.digest('SHA-256',htmlBytes);digest=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('').slice(0,24)}else digest=pwaCRC59(htmlBytes).toString(16);
 digest+='-'+pwaCRC59(icon512).toString(16)+'-'+pwaCRC59(manifestBytes).toString(16);
 return [{name:'index.html',bytes:htmlBytes},{name:'manifest.webmanifest',bytes:manifestBytes},{name:'icon-192.png',bytes:icon192},{name:'icon-512.png',bytes:icon512},{name:'sw.js',bytes:enc.encode(pwaWorker59(s.id,digest))},{name:'build.json',bytes:enc.encode(JSON.stringify({digest}))},{name:'README.txt',bytes:enc.encode('Распакуйте каталог целиком на HTTPS-сервер или localhost HTTP. Откройте index.html. После первой успешной загрузки Service Worker обеспечивает автономный запуск. file:// поддерживает игру, но не установку PWA. Для обновления замените все файлы и перезагрузите игру. Не размещайте несколько игр в одной папке.') }]
}
async function zipStore59(files){
 const enc=new TextEncoder(),parts=[],central=[],names=new Set();let offset=0,centralSize=0,totalRaw=0;
 for(let file of files){
  if(!/^[A-Za-z0-9._-]{1,120}$/.test(file.name)||names.has(file.name)||!(file.bytes instanceof Uint8Array))throw Error('Неверный файл архива');names.add(file.name);
  const name=enc.encode(file.name),raw=file.bytes,crc=pwaCRC59(raw),local=new Uint8Array(30),c=new Uint8Array(46),l=new DataView(local.buffer),d=new DataView(c.buffer);if((totalRaw+=raw.length)>128*1024*1024)throw Error('PWA исходники больше 128 МБ');let packed=raw,method=0;if(raw.length>128&&typeof CompressionStream==='function'){try{let stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw')),bytes=new Uint8Array(await new Response(stream).arrayBuffer());if(bytes.length<raw.length){packed=bytes;method=8}}catch{}}
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(8,method,true);l.setUint32(14,crc,true);l.setUint32(18,packed.length,true);l.setUint32(22,raw.length,true);l.setUint16(26,name.length,true);
  d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(10,method,true);d.setUint32(16,crc,true);d.setUint32(20,packed.length,true);d.setUint32(24,raw.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);
  parts.push(local,name,packed);central.push(c,name);offset+=local.length+name.length+packed.length;centralSize+=c.length+name.length;
  if(offset+centralSize+22>128*1024*1024)throw Error('PWA ZIP больше 128 МБ')
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
 return new Blob([...parts,...central,end],{type:'application/zip'})
}
async function downloadPwa59(settings){
 const files=await pwaFiles59(settings),blob=await zipStore59(files),name='Liter-Game-PWA.zip';
 if(window.literDesktop?.saveArchive)return window.literDesktop.saveArchive(new Uint8Array(await blob.arrayBuffer()),name);
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);return true
}


let hotLastResult62=null,hotResourceUndo62=null;
function hotReloadMessage62(message,restart){
 const d=$('hotReloadDialog62');$('hotReloadMessage62').textContent=message;$('hotRestart62').hidden=!restart;$('hotContinue62').onclick=()=>d.close();$('hotRestart62').onclick=()=>{d.close();run()};if(!d.open)d.showModal()
}
function hotCode62(){
 if(!running||!rt){hotLastResult62={ok:false,reason:'Игра не запущена'};hotReloadMessage62('Сначала запустите игру.',false);return hotLastResult62}
 try{
  syncScript();const entry=activeScene28==='главная'?'':sceneEntries28().find(e=>e.id===activeScene28)?.script;if(entry===undefined)throw Error('Не найдена текущая сцена');
  const source=sceneSource28(entry),ast=Liter.compile(source.text),result=rt.hotReload(ast,{modules:new Map(scripts),ignoreModules:['',entry]});hotLastResult62=result;
  if(!result.ok){hotReloadMessage62(result.reason+'\nТекущая игра не изменена. Можно оставить её или явно перезапустить.',true);return result}
  projectLineMap09=source.map;const text='Горячая замена: функций '+result.functions+', кадров '+result.frames+', событий '+result.events+'; активные задачи '+result.activeTasks+' продолжают прежний код.';status(text);log(text);return result
 }catch(e){hotLastResult62={ok:false,requiresRestart:false,reason:e.message};hotReloadMessage62('Ошибка компиляции: '+e.message+'\nТекущая игра продолжает работать без изменений.',false);return hotLastResult62}
}
async function hotResource62(name,file){
 if(!running||!rt)throw Error('Игра не запущена');const runtime=rt,owner=projectExtra10,old=LiterAssets.get(name);
 if(!old||!['image','audio'].includes(old.kind)||packageOwnsAsset53(name))throw Error('Горячая замена только общих изображений/аудио, не принадлежащих аддону');
 if(!file||file.size>20*1024*1024)throw Error('Выберите файл до 20 МБ');
 if(old.kind==='image'&&!file.type.startsWith('image/')&&!/\.(png|jpe?g|webp|gif|svg)$/i.test(file.name))throw Error('Нужно изображение');
 if(old.kind==='audio'&&!file.type.startsWith('audio/')&&!/\.(wav|mp3|ogg|m4a|flac)$/i.test(file.name))throw Error('Нужен аудиофайл');
 if(old.kind==='image'&&old.paintDocument&&!confirm('Заменить изображение и его документ слоёв? Предыдущий ресурс можно вернуть кнопкой отмены.'))return false;
 let data=await dataURL(file);if(old.kind==='audio'&&!data.startsWith('data:audio/'))data=data.replace(/^data:[^;]+/,'data:audio/'+file.name.split('.').at(-1).toLowerCase());
 const staged=await decodeAsset(name,old.kind,data);staged.projectFields60=old.projectFields60;if(old.kind==='audio')await audioTools50.decode(staged);
 if(owner!==projectExtra10||rt!==runtime||!running||LiterAssets.get(name)!==old)throw Error('Проект, сцена или ресурс изменился во время загрузки');
 LiterAssets.set(name,staged);try{engine.render()}catch(e){LiterAssets.set(name,old);try{engine.render()}catch{}throw e}
 hotResourceUndo62={owner,runtime,name,old,current:staged};changed();refreshTree10();log('Горячая замена ресурса: '+name);return true
}
function hotUndoResource62(){
 const u=hotResourceUndo62;if(!u||!running||u.owner!==projectExtra10||u.runtime!==rt||LiterAssets.get(u.name)!==u.current)throw Error('Нет доступной замены для этого запуска');
 LiterAssets.set(u.name,u.old);try{engine.render()}catch(e){LiterAssets.set(u.name,u.current);throw e}hotResourceUndo62=null;changed();refreshTree10();log('Возвращён ресурс '+u.name);return true
}
function openHotAsset62(){
 if(!running||!rt){hotReloadMessage62('Сначала запустите игру.',false);return}
 const d=$('hotAssetDialog62'),sel=$('hotAssetName62');sel.replaceChildren(new Option('Выберите ресурс',''));for(let a of LiterAssets.values())if(['image','audio'].includes(a.kind)&&!packageOwnsAsset53(a.name))sel.add(new Option(a.name,a.name));
 $('hotAssetFile62').value='';$('hotAssetStatus62').textContent='';$('hotAssetClose62').onclick=()=>d.close();
 $('hotAssetApply62').onclick=async()=>{let b=$('hotAssetApply62');try{b.disabled=true;let ok=await hotResource62(sel.value,$('hotAssetFile62').files[0]);$('hotAssetStatus62').textContent=ok?'Ресурс заменён без перезапуска':'Отменено';$('hotAssetUndo62').disabled=!hotResourceUndo62}catch(e){$('hotAssetStatus62').textContent=e.message}finally{b.disabled=false;$('hotAssetFile62').value=''}};
 $('hotAssetUndo62').disabled=!hotResourceUndo62||hotResourceUndo62.owner!==projectExtra10||hotResourceUndo62.runtime!==rt;
 $('hotAssetUndo62').onclick=()=>{try{hotUndoResource62();$('hotAssetStatus62').textContent='Предыдущий ресурс возвращён';$('hotAssetUndo62').disabled=true}catch(e){$('hotAssetStatus62').textContent=e.message}};
 d.showModal()
}
$('hotReload62').onclick=hotCode62;$('hotAsset62').onclick=openHotAsset62;
// F6 alone belongs to the focused game. Emergency Stop must also work
// during sliced startup, a modal HUD or a paused debugger.
window.addEventListener('keydown',e=>{
 if(!running||document.body.classList.contains('game-only')||e.code!=='F6'||!e.ctrlKey||!e.shiftKey||e.altKey||e.metaKey)return;
 e.preventDefault();e.stopImmediatePropagation();stop();code.focus();
},true);
document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.shiftKey&&e.code==='F5'&&!document.body.classList.contains('game-only')){e.preventDefault();e.stopImmediatePropagation();hotCode62()}},true);


/* ADDON_EDITOR_END_53 */
if(window.literDesktop && !document.body.classList.contains('game-only')){
const bridge=window.literDesktop,logBox=$('buildLog'),status=$('buildStatus');let building=false,forceSaveAs=true,nativeDocument35=null;

let handlingFile26=false,fileNotice26=false;
async function receiveFile26(){
 fileNotice26=true;if(handlingFile26)return;
 handlingFile26=true;
 try{
  do{
   fileNotice26=false;
   let item;
   while((item=await bridge.nextFile())){
    let opened=false;
    try{
     if(item.error)throw Error(item.error);
     if(item.kind==='teraddon'){
      if(await inspectFileAddon26(item.addon))await addPackage26(item.addon);
     }else{
      if(workspaceBusy12)throw Error('Завершите загрузку рабочего пространства и повторите открытие.');
      if((dirty10||dockedId11)&&!confirm('Открыть «'+item.name+'»? Несохранённые изменения текущего проекта останутся в черновиках. Изменения в инструментах нужно применить до открытия.'))continue;
      if(managedId10&&dirty10)await saveManaged10();
      const project=item.kind==='terproj'?JSON.parse(item.text):{version:2,name:item.name,code:item.text,assets:[],scripts:[],controls:[]};
      await restoreProject(project);managedId10=null;
      for(const modal of document.querySelectorAll('dialog[open]'))modal.close();
      activateWork11('Код',false);code.focus({preventScroll:true});
      opened=true;nativeDocument35=item.kind==='terproj'?projectExtra10:null;migrationPending60=item.kind==='terproj'&&project.version!==3;forceSaveAs=!nativeDocument35||migrationPending60;
      $('saved').textContent='Открыт '+item.name;
     }
    }catch(error){log(item.name+': '+error.message,true);alert('Не удалось открыть «'+item.name+'». '+error.message)}
    finally{await bridge.finishFile(item.ticket,opened)}
   }
  }while(fileNotice26);
 }finally{handlingFile26=false}
}
if(bridge.onFileAvailable){
 const notify=()=>{if(document.readyState==='complete')receiveFile26().catch(e=>log(e.message,true))};
 bridge.onFileAvailable(notify);window.addEventListener('load',notify,{once:true});
}
const report=e=>{status.textContent=String(e?.message||e);};
function projectData(){syncScript();let p=pack();p.code=scripts.get('')||'';p.scripts=p.scripts.filter(x=>x[0]);return encodeProjectDisk60(p,null,true).text}
$('projectOpen').onclick=async()=>{if(!confirm('Открыть другой проект? Несохранённые изменения могут быть потеряны.'))return;try{let p=await bridge.openProject();if(p){forceSaveAs=true;nativeDocument35=null;const raw=JSON.parse(p.text);await restoreProject(raw);nativeDocument35=projectExtra10;migrationPending60=raw.version!==3;$('saved').textContent='Открыт '+p.name+(migrationPending60?' · миграция в копию v3':'');forceSaveAs=migrationPending60;}}catch(e){alert(e.message)}};
async function saveProject(as=false){const draft=activeDraft35,generation=editGeneration10,identity=projectExtra10;try{if(managedId10&&!as){await saveManaged10();return}let r=await bridge.saveProject({text:projectData(),name:filename.replace(/\.ter$/,'')+(migrationPending60?'-v3':'')+'.terproj',as:as||forceSaveAs||nativeDocument35!==identity});if(r&&identity===projectExtra10){nativeDocument35=identity;forceSaveAs=false;migrationPending60=false;if(generation===editGeneration10){dirty10=false;savedDraft35(draft,generation);$('saved').textContent='Сохранено: '+r.name}}}catch(e){alert(e.message)}}
$('projectSave').onclick=()=>saveProject();window.addEventListener('keydown',e=>{if(!gameKey74()&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveProject(e.shiftKey)}});
// Existing HTML export also uses the system save dialog.
$('exportGame').onclick=async()=>{try{await bridge.saveHTML(gameHTML())}catch(e){alert(e.message)}};
for(let id of ['nativeExport','nativeTools'])$(id).hidden=false;
function busy(v){building=v;for(let id of ['buildWin','buildAndroid','buildKit'])$(id).disabled=v;$('buildCancel').disabled=!v;}
function append(s){logBox.textContent=(logBox.textContent+s).slice(-60000);logBox.scrollTop=logBox.scrollHeight}
bridge.onLog(append);
async function tools(){try{const t=await bridge.tools();append('\n'+t+'\n')}catch(e){report(e)}}
$('nativeExport').onclick=()=>{const c=currentExportSettings58();$('buildName').value=c.title;$('buildId').value=c.id;$('buildOrientation').value=c.orientation;$('buildDialog').showModal();if(!building)status.textContent='Выберите платформу.'};$('nativeTools').onclick=()=>{if(!$('buildDialog').open)$('buildDialog').showModal();tools()};$('buildClose').onclick=()=>$('buildDialog').close();$('buildCancel').onclick=()=>bridge.cancelBuild();
async function build(target){if(building)return;try{let c=currentExportSettings58({target,title:$('buildName').value,id:$('buildId').value,orientation:$('buildOrientation').value}),html=gameHTML(target,c);busy(true);logBox.textContent='';status.textContent='Подготовка сборки…';let r=await bridge.build({target,html,name:c.title,id:c.id,orientation:c.orientation,description:c.description,version:c.version,versionCode:c.versionCode,width:c.width,height:c.height,fullscreen:c.fullscreen,quality:c.quality,iconData:exportIcon58(c)});status.textContent=r?.cancelled?'Отменено':r?.ok?'Готово: '+r.path:'Ошибка: '+(r?.error||'неизвестно');if(r?.ok&&r.sha256)append('\nПроверенный файл: '+(r.size/1048576).toFixed(2)+' МиБ; SHA-256 '+r.sha256+'\n'+(target==='android'?'APK подписан debug-ключом Gradle при штатной сборке; release не создавался.\n':'Windows: portable EXE; цифровая подпись зависит от установленного сертификата.\n'));}catch(e){report(e)}finally{busy(false)}}
$('buildWin').onclick=()=>build('win');$('buildAndroid').onclick=()=>build('android');$('buildKit').onclick=()=>build('kit');
}

// Liter Studio 0.9 editor tools.
// This state must exist before load() is connected, even while later IDE scripts are parsing.
const edits09=new Map();let renameHistory77=null,replay09=false,find09='',complete09=null;
function editKey09(){return activeScript||''}
function resetEdits82(){
 edits09.clear();
 if(document.body.classList.contains('game-only'))return;
 clearAssets82();renameHistory77=null;remember09()
}
function visibleSource82(previous,value){
 return previous?.includes('\r')?LiterProjectCodec.mergeLines(previous,value):value
}
function remember09(){
 if(replay09||document.body.classList.contains('game-only'))return;
 const key=editKey09(),h=edits09.get(key),value=code.value;
 if(!h){
  edits09.set(key,{v:value,raw:visibleSource82(scripts.get(key),value),undo:[],redo:[]});
  return
 }
 if(value===h.v)return;
 h.undo.push(h.raw);
 if(h.undo.length>80)h.undo.shift();
 h.raw=visibleSource82(h.raw,value);h.v=value;h.redo=[]
}
const changedBefore09=changed;changed=function(){changedBefore09();remember09()};remember09();
function undo09(reverse=false){
 if(replayRename77(reverse))return;
 const key=editKey09(),h=edits09.get(key);
 if(!h||h.v!==code.value)return;
 const from=reverse?h.redo:h.undo,to=reverse?h.undo:h.redo;
 if(!from.length)return;
 const pos=code.selectionStart;
 to.push(h.raw);h.raw=from.pop();
 replay09=true;
 try{
  scripts.set(key,h.raw);code.value=h.raw;h.v=code.value;changed();
  code.setSelectionRange(Math.min(pos,h.v.length),Math.min(pos,h.v.length))
 }finally{replay09=false}
}
function findNext09(){if(!find09)return;let s=code.value.toLowerCase(),q=find09.toLowerCase(),i=s.indexOf(q,code.selectionEnd);if(i<0)i=s.indexOf(q);if(i<0){log('Не найдено: '+find09);return}code.focus();code.setSelectionRange(i,i+find09.length);code.scrollTop=Math.max(0,(code.value.slice(0,i).split('\n').length-3)*21)}
function closeComplete09(){complete09?.remove();complete09=null}
function suggest09(){closeComplete09();let end=code.selectionStart,part=code.value.slice(0,end).match(/[\p{L}_][\p{L}\p{N}_]*$/u)?.[0]||'',start=end-part.length;let list=allDocs17().filter(x=>x.n.startsWith(part)).slice(0,18);if(!list.length)return;let p=document.createElement('div');p.id='complete09';complete09=p;for(let x of list){let b=document.createElement('button'),small=document.createElement('small');b.textContent=x.n;small.textContent=x.s;b.append(small);b.onmousedown=e=>e.preventDefault();b.onclick=()=>{code.setRangeText(x.n,start,end,'end');changed();closeComplete09();code.focus()};p.append(b)}code.parentElement.append(p)}
code.addEventListener('input',closeComplete09);
let projectLineMap09=[];
function errorLine09(error){if(error.file&&error.file!==filename)return {n:error.line||Number(String(error.message).match(/^Строка (\d+):/)?.[1]||0),file:error.file};let m=String(error.message).match(/^Строка (\d+):/),n=m?+m[1]:0,source=projectLineMap09[n-1];return {n:source?.line||n,file:source?.file||activeScript||filename}}
function sceneSource28(entry){const map=[];let seen=new Set(),out=[];function add(s,file,stack=[]){s.split('\n').forEach((line,i)=>{let m=line.match(/^\s*подключи\s+(["'])(.*?)\1\s*(?:#.*)?$/);if(!m){out.push(line);map.push({file,line:i+1});return}let n=m[2];if(stack.includes(n))throw Error(file+':'+(i+1)+' — циклическое подключение '+n);if(seen.has(n)){out.push('# подключён '+n);map.push({file,line:i+1});return}if(!scripts.has(n))throw Error(file+':'+(i+1)+' — нет скрипта '+n);seen.add(n);add(scripts.get(n),n,[...stack,n])})}add(scripts.get(entry)??'',entry||filename);return {text:out.join('\n'),map}}
projectSource=function(){syncScript();const source=sceneSource28('');projectLineMap09=source.map;return source.text};
err=function(e){let {n,file}=errorLine09(e);saveFault101(e,'play');stop();status('Ошибка');log('Ошибка — '+file+(n?':'+n:'')+'\n'+String(e.message).replace(/^Строка \d+:\s*/,''),true);if(n){if(file!==filename&&scripts.has(file))switchScript(file);else if(file===filename&&activeScript)switchScript('');let a=code.value.split('\n'),pos=a.slice(0,n-1).join('\n').length+(n>1?1:0);code.focus();code.setSelectionRange(pos,pos+(a[n-1]||'').length);code.scrollTop=Math.max(0,(n-4)*21);status('Ошибка')}};
function revealScriptLine40(issue,inspect=false){const script=issue.file===filename?'':issue.file;if(script&&!scripts.has(script))return;if(activeScript!==script)switchScript(script,inspect);
   const lines=code.value.split('\n'),index=Math.max(0,Math.min(lines.length-1,issue.line-1)),offset=lines.slice(0,index).reduce((n,l)=>n+l.length+1,0);
   code.focus();code.setSelectionRange(offset,offset+lines[index].length);code.scrollTop=Math.max(0,(index-3)*21)}
function projectDiagnostics36(){
 syncScript();
 const checked=new Set(),expanded=new Set(),issues=[],seen=new Set(),cache=new Map();
 function report(issue){
  const key=JSON.stringify([issue.file,issue.line,issue.message]);
  if(!seen.has(key)){seen.add(key);issues.push(issue)}
 }
 function check(entry,moduleMode=false){
  const key=Number(moduleMode)+'/'+entry;if(checked.has(key))return;checked.add(key);
  const file=entry||filename;let input;
  try{input=moduleMode?{text:scripts.get(entry),map:[]}:sceneSource28(entry)}catch(err){report({file,line:1,kind:'подключение',message:err.message});return}
  expanded.add(file);
  for(const {file} of input.map)expanded.add(file);
  let ast;
  try{ast=Liter.compile(input.text,file)}catch(error){const at=input.map[(error.line||1)-1];report({file:at?.file||file,line:at?.line||error.line||1,kind:'синтаксис',message:error.message.replace(/^Строка \d+:\s*/,'')});return}
  const found=LiterIntelligence17.checkTypes(input.text,file,{modules:scripts,cache,ast});
  for(const issue of found){const at=input.map[issue.line-1];report({...issue,file:at?.file||file,line:at?.line||issue.line})}
  const queue=[...ast];
  for(let i=0;i<queue.length;i++){
   const n=queue[i];for(const block of [n.b,n.c,n.cleanup35])if(block)for(const line of block)queue.push(line);
   if(n.w==='импорт'||n.w==='из'){
    const target=LiterIntelligence17.modulePath(n.path,file);
    if(target&&scripts.has(target))check(target,true);else{const at=input.map[n.l-1];report({file:at?.file||file,line:at?.line||n.l,kind:'модуль',message:'Нет модуля '+n.path})}
   }
  }
 }
 check('');for(const scene of sceneEntries28())if(scene.script)check(scene.script);
 if(activeScript&&!expanded.has(activeScript))check(activeScript);
 return issues;
}
$('check09').onclick=()=>{
 const issues=projectDiagnostics36();
 for(const e of logbox.querySelectorAll('[data-diagnostic36]'))e.remove();
 if(!issues.length){log('Синтаксис: ошибок нет. При проверке типов известных выражений конфликтов не найдено.');return}
 for(const issue of issues){
  const row=document.createElement('button');row.type='button';row.className='error';row.dataset.diagnostic36='';row.style.cssText='display:block;text-align:left;font:inherit';
  row.textContent=issue.file+':'+issue.line+' · '+issue.message;
  row.onclick=()=>revealScriptLine40(issue);
  logbox.append(row);
 }
 logbox.scrollTop=logbox.scrollHeight;
};
$('text09').oninput=e=>{engine.api.ретро_текст(+e.target.value);engine.render()};
function stopEvent09(e){e.preventDefault();e.stopImmediatePropagation()}
// Use the same command for the toolbar and the keyboard. Per-editor histories
// stay independent, including the two separate paint and UV documents.
const editorActions89=new Map([
 ['levelDialog',['lvUndo','lvRedo']],['modelDialog',['modelUndo48','modelRedo48']],
 ['guiDialog',['guiUndo14','guiRedo14']],['assetDialog',['assetUndo82','assetRedo82']],
 ['particleDialog44',['effectUndo88','effectRedo88']],['timelineDialog09',['tlUndo89','tlRedo89']],
 ['soundDialog50',['soundUndo50','soundRedo50']],['textureDialog10',['paintUndo10','paintRedo10']]
]);
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||!(e.ctrlKey||e.metaKey)||!['KeyZ','KeyY'].includes(e.code)||
    document.body.classList.contains('game-only')||gameKey74())return;
 if(e.target.closest?.('input,textarea,[contenteditable=true]'))return;
 const target=e.target.closest?.('dialog[open]')||document.querySelector('dialog:modal')||
   (e.target===document.body&&typeof dockedId11==='string'?$(dockedId11):null);
 if(!target?.open)return;
 const pair=target.id==='textureDialog10'&&e.target.id?.startsWith('uv')?['uvUndo43','uvRedo43']:editorActions89.get(target.id);
 if(!pair)return;
 const action=$(pair[e.code==='KeyY'||e.shiftKey?1:0]);
 if(!action||!target.contains(action))return;
 stopEvent09(e);if(!action.disabled)action.click();
},true);
document.addEventListener('keydown',e=>{if(gameKey74()||document.body.classList.contains('game-only'))return;let ctrl=e.ctrlKey||e.metaKey,k=e.code,dialog=document.querySelector('dialog[open]');
 if($('modelDialog').open){if(e.key==='Escape'&&extrusion09){stopEvent09(e);finishExtrude09(false);return}if(e.key==='Escape'&&modelGesture48?.handle){stopEvent09(e);finishModelGesture48(null,true);return}if(k==='KeyE'&&!ctrl&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){stopEvent09(e);beginExtrude09();return}return}
 if(dialog)return
 if(e.key==='Escape'&&complete09){stopEvent09(e);closeComplete09();return}
 if(ctrl&&k==='KeyS'&&!e.shiftKey){stopEvent09(e);$('projectSave').click();return}
 if(ctrl&&k==='KeyO'){stopEvent09(e);$('projectOpen').click();return}
 if((e.key===bindings83().run&&!(running&&(document.activeElement===scene||document.pointerLockElement===scene)))||(ctrl&&e.key==='Enter')){stopEvent09(e);run();return}
 if(e.key===bindings83().stop&&!(running&&(document.activeElement===scene||document.pointerLockElement===scene))){stopEvent09(e);stop();return}
 if(e.key===bindings83().help&&!(running&&(document.activeElement===scene||document.pointerLockElement===scene))){stopEvent09(e);$('help').click();return}
 if(ctrl&&k==='KeyF'){stopEvent09(e);literPrompt('Поиск в коде',find09||code.value.slice(code.selectionStart,code.selectionEnd)).then(v=>{if(v!==null){find09=v;findNext09()}});return}
 if(e.key===bindings83().next&&!(running&&(document.activeElement===scene||document.pointerLockElement===scene))){stopEvent09(e);findNext09();return}
 if(document.activeElement!==code)return;
 if(ctrl&&['KeyZ','KeyY'].includes(k)){stopEvent09(e);undo09(k==='KeyY'||e.shiftKey);return}
 if(ctrl&&k==='Space'){stopEvent09(e);suggest09();return}
 if(ctrl&&k==='KeyD'){stopEvent09(e);let a=code.value.lastIndexOf('\n',code.selectionStart-1)+1,b=code.value.indexOf('\n',code.selectionEnd);if(b<0)b=code.value.length;code.setRangeText('\n'+code.value.slice(a,b),b,b,'end');changed();return}
 if(ctrl&&k==='Slash'){stopEvent09(e);let a=code.value.lastIndexOf('\n',code.selectionStart-1)+1,b=code.value.indexOf('\n',code.selectionEnd);if(b<0)b=code.value.length;let lines=code.value.slice(a,b).split('\n'),all=lines.every(x=>/^\s*#/.test(x));code.setRangeText(lines.map(x=>all?x.replace(/^(\s*)# ?/,'$1'):x.replace(/^(\s*)/,'$1# ')).join('\n'),a,b,'select');changed()}
},true);
let extrusion09=null,modelBack09=[],modelForward09=[],lastMouse09=null;
const savedOpenModel09=openModel;openModel=function(a=null){extrusion09=null;modelBack09=[];modelForward09=[];savedOpenModel09(a)};
$('modeler').onclick=()=>openModel();
function rememberModel48(state){modelBack09.push(state);modelForward09=[];let bytes=0;for(let i=modelBack09.length-1;i>=0;i--){const v=modelBack09[i];bytes+=JSON.stringify(v).length*2;if(bytes>64*1024*1024||modelBack09.length-i>30){modelBack09.splice(0,i+1);break}}}
function pushMesh09(){rememberModel48(modelState48())}
function modelUndo09(redo=false){if(extrusion09)finishExtrude09(false);let a=redo?modelForward09:modelBack09,b=redo?modelBack09:modelForward09;if(!a.length)return;b.push(modelState48());restoreModelState48(a.pop())}
function beginExtrude09(){if(extrusion09||mf<0||$('rigPreview').checked){$('modelInfo').textContent='Выбери грань в обычном режиме';return}let before=modelState48(),face=md.f[mf],p=face.map(i=>md.v[i].slice()),a=p[1].map((x,i)=>x-p[0][i]),b=p[2].map((x,i)=>x-p[0][i]),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n);if(l<1e-8)return;n=n.map(x=>x/l);let idx=md.v.length;$('extrudeDist').value=.01;extrude();extrusion09={before,p,n,idx,start:lastMouse09,d:.01};$('modelInfo').textContent='Двигай мышь, ЛКМ — подтвердить, Esc — отменить';mcanvas.style.cursor='ns-resize';mcanvas.focus()}
function moveExtrude09(e){let q=extrusion09;if(!q)return;if(!q.start)q.start=[e.clientX,e.clientY];let p=projectM(q.p[0]),z=projectM(q.p[0].map((x,i)=>x+q.n[i])),r=mcanvas.getBoundingClientRect(),dx=(z[0]-p[0])*r.width/mcanvas.width,dy=(z[1]-p[1])*r.height/mcanvas.height,den=dx*dx+dy*dy;let d=den>64?((e.clientX-q.start[0])*dx+(e.clientY-q.start[1])*dy)/den:-(e.clientY-q.start[1])/100;q.d=Math.max(-20,Math.min(20,d+.01));for(let i=0;i<3;i++)md.v[q.idx+i]=q.p[i].map((x,j)=>x+q.d*q.n[j]);$('extrudeDist').value=q.d.toFixed(3);modelDraw()}
function finishExtrude09(ok){let q=extrusion09;if(!q)return;extrusion09=null;if(!ok||Math.abs(q.d)<.001){md=q.before.md;mf=q.before.mf;modelSelection48=new Set(q.before.selection||[mf])}else{rememberModel48(q.before)}mcanvas.style.cursor='';modelDraw()}
mcanvas.tabIndex=0;mcanvas.addEventListener('pointermove',e=>{lastMouse09=[e.clientX,e.clientY];if(extrusion09){e.stopImmediatePropagation();moveExtrude09(e)}},true);
mcanvas.addEventListener('pointerdown',e=>{lastMouse09=[e.clientX,e.clientY];if(extrusion09){stopEvent09(e);finishExtrude09(e.button===0);return}if(e.shiftKey&&e.button===0&&mf>=0&&!modelBoxActive48&&$('modelTool48').value==='select'){stopEvent09(e);beginExtrude09()}},true);
mcanvas.addEventListener('contextmenu',e=>{e.preventDefault();if(extrusion09)finishExtrude09(false)});
mcanvas.addEventListener('wheel',e=>{e.preventDefault();$('modelZoom').value=Math.max(1,Math.min(5000,+$('modelZoom').value*Math.exp((e.deltaY<0?.12:-.12)*sensitivity83('zoom83'))));modelDraw()},{passive:false});
$('extrudeMouse').onclick=beginExtrude09;$('extrude').onclick=()=>{if(mf>=0){pushMesh09();extrude()}else $('modelInfo').textContent='Сначала выбери грань'};
for(let id of ['modelCube','metaAdd']){let old=$(id).onclick;$(id).onclick=e=>{pushMesh09();old(e)}}
$('modelDialog').addEventListener('close',()=>{if(extrusion09)finishExtrude09(false)});
// Safe static scene sync; only literal top-level constructors.
const colors09={белый:'#ffffff',черный:'#111111',красный:'#d44242',зеленый:'#60a86b',синий:'#5279d9',желтый:'#e6c45b',серый:'#777777',оранжевый:'#e78a48'};
function color09(v,d='#aab4ae'){if(typeof v!=='string')return d;return /^#[0-9a-f]{6}$/i.test(v)?v:colors09[v.toLowerCase().replace(/ё/g,'е')]||d}
function literal09(a){if(a[0]==='lit')return a[1];if(a[0]==='un'&&['-','+'].includes(a[1])&&a[2][0]==='lit'&&typeof a[2][1]==='number')return a[1]==='-'?-a[2][1]:a[2][1];throw Error('Не литерал')}
function staticCalls09(source,names){let a=[];try{for(let n of Liter.compile(source)){let c=n.a;if(!['expr','set'].includes(n.w)||!c||c[0]!=='call'||c[1][0]!=='var'||!names.includes(c[1][1])||n.w==='set'&&(n.op!=='='||n.target[0]!=='var'))continue;try{let args=c[2].map(literal09);if(typeof args[0]==='string')a.push({kind:c[1][1],args,line:n.l})}catch{}}}catch{}return a}
function levelLiteral09(c){let [name,...a]=c.args,k=c.kind,x=a[0]??0,y=a[1]??0,z=a[2]??0,w=a[3]??1,h=a[4]??w,d=a[5]??w,color=a[6],file='';
 if(k==='модель'){file=a[0];x=a[1]??0;y=a[2]??0;z=a[3]??0;w=h=d=a[4]??1;color=a[5]??'#ffffff'}
 if(k==='пол'){d=a[4]??10;w=a[3]??10;h=.1;y-=.05;color=a[5]??'#777777'}
 if(k==='шар'){h=d=w;color=a[4]}
 if(k==='цилиндр'){h=a[4]??1;d=w;color=a[5]}
 if(![x,y,z,w,h,d].every(Number.isFinite)||Math.min(w,h,d)<=0)return null;return {name,kind:k,x,y,z,w,h,d,rot:0,pitch:0,roll:0,solid:k==='пол'||k==='стена',color:color09(color),file,image:''}}
function replaceConstructor09(line,name,args){let m=line.match(new RegExp('^\\s*(?:[\\p{L}_][\\p{L}\\p{N}_]*\\s*=\\s*)?'+name+'\\s*\\(','u'));if(!m)throw Error('Строка изменилась');let open=m.index+m[0].length-1,depth=0,q='',escaped=false,end=-1;for(let i=open;i<line.length;i++){let c=line[i];if(q){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c===q)q='';continue}if(c==='"'||c==="'"){q=c;continue}if(c==='(')depth++;if(c===')'&&--depth===0){end=i;break}}if(end<0)throw Error('Не удалось найти конец вызова');return line.slice(0,open+1)+args.map(v=>JSON.stringify(v)).join(', ')+line.slice(end)}
let levelSync09=null;
const oldLevelData09=levelData,oldLevelApply09=apply;
levelData=function(){levelSync09=null;const managed=oldLevelData09();if(openedLevel32.text!==null)return managed;let items=[],seen=new Set(),orig=new Map();for(let c of staticCalls09(code.value,['куб','стена','пол','шар','цилиндр','модель'])){let o=levelLiteral09(c);if(!o||seen.has(o.name))continue;seen.add(o.name);items.push(o);orig.set(o.name,{c,o:clone(o)})}if(items.length)levelSync09={source:code.value,orig};return items};
const oldLevelOpen09=$('level').onclick;$('level').onclick=()=>{oldLevelOpen09();if(levelSync09)$('lvMsg').textContent='Из кода: '+lv.length+' объектов. Меняй координаты, размеры и цвет; имена и ручная логика сохраняются.'};
apply=function(){if(!levelSync09)return oldLevelApply09();try{let {source,orig}=levelSync09;if(source!==code.value||openedLevel32.project!==projectExtra10||openedLevel32.script!==activeScript||openedLevel32.name!==filename)throw Error('Код изменился: открой редактор заново');let lines=source.split('\n'),fresh=[];levelCode();for(let [n,v] of orig){let o=lv.find(x=>x.name===n);if(!o)throw Error('Переименование и удаление ручных объектов — в коде');if(o.parent)throw Error('Родитель ручного объекта задаётся в коде');if(JSON.stringify(o)===JSON.stringify(v.o))continue;let {c}=v,k=c.kind;if(['rot','pitch','roll','solid','image'].some(k=>o[k]!==v.o[k]))throw Error('Для ручных объектов поворот, коллизии и текстуры меняются в коде');if(k==='пол'&&o.h!==.1||k==='шар'&&(o.w!==o.h||o.w!==o.d)||k==='цилиндр'&&o.w!==o.d||k==='модель'&&(o.w!==o.h||o.w!==o.d))throw Error('Этот конструктор требует обычных пропорций. Для нестандартного размера используй размер()');let args=k==='модель'?[n,o.file,o.x,o.y,o.z,o.w,o.color]:k==='пол'?[n,o.x,o.y+.05,o.z,o.w,o.d,o.color]:k==='шар'?[n,o.x,o.y,o.z,o.w,o.color]:k==='цилиндр'?[n,o.x,o.y,o.z,o.w,o.h,o.color]:[n,o.x,o.y,o.z,o.w,o.h,o.d,o.color];lines[c.line-1]=replaceConstructor09(lines[c.line-1],k,args)}for(let o of lv)if(!orig.has(o.name))fresh.push(o);if(fresh.some(o=>o.prefab||o.parent||o.kind==='местность'||o.components47||o.renderLayer&&o.renderLayer!=='основной')){
 if(fresh.some(o=>orig.has(o.parent)))throw Error('Родитель ветви должен находиться в визуальном блоке уровня');
 const data=serializedLevel32().filter(o=>!orig.has(o.name));
 lines.push('',BEGIN,'# ДАННЫЕ '+JSON.stringify(data),...fresh.map(o=>mk(o)+(o.renderLayer&&o.renderLayer!=='основной'?'\nслой_рендера('+JSON.stringify(o.name)+', '+JSON.stringify(o.renderLayer)+')':'')),
  ...fresh.filter(o=>o.parent).map(o=>'смени_родителя('+JSON.stringify(o.name)+', '+JSON.stringify(o.parent)+', да)'),...fresh.flatMap(row=>levelComponentCommands47(row).map(([method,...args])=>method+'('+args.map(literValue47).join(', ')+')')),END);
}else if(fresh.length)lines.push('',fresh.map(mk).join('\n\n'));
code.value=lines.join('\n');if(levelPrefabs32.length||projectExtra10.levelPrefabs)projectExtra10.levelPrefabs=clone(levelPrefabs32);changed();$('levelDialog').close();levelSync09=null;return true}catch(e){$('lvMsg').textContent=e.message;return false}};
$('lvApply').onclick=apply;
// Concise guides and searchable API.
wikiArticles['Первая игра']=['Три строки — и можно ходить по 3D-сцене. Нажми F5. WASD — ходьба, мышь — обзор.','пол("земля", 0, 0, 0, 30, 30, "серый")\nигрок(0, 1.7, 0, 5)\nкуб("ящик", 0, 1, 5, 2, 2, 2, "красный")'];
wikiArticles['Взаимодействия']=['Интерактив сам проверяет взгляд, расстояние и препятствия. Ждать не останавливает игру.','игрок(0, 1.7, 0, 4)\nзаписка = куб("записка", 0, 1.7, 1.5, 0.4, 0.4, 0.1, "белый")\nинтерактив(записка, 2, "Прочитать")\nпри взаимодействие(записка)\n    пиши "Не открывай дверь"\n    ждать(2)\n    записка.скрой()\nконец'];
wikiArticles['Горячие клавиши']=['Ctrl+S — проект; Ctrl+O — открыть; Ctrl+Z/Y — отмена/повтор; Ctrl+F и F3 — поиск; Ctrl+D — дублировать строку; Ctrl+/ — комментарий; Ctrl+Space — подсказки; F5/F6 — запуск/стоп в редакторе, Ctrl+Shift+F6 — остановка из игры; F1 — справочник. В моделях: E — выдавить, мышь — глубина, ЛКМ — готово, Esc — отмена.','пиши "Привет!"'];
wikiArticles['Данные и события']=['Для перебирает массив. Локально создаёт переменную текущей области. При событие() и вызови() позволяют связывать скрипты.','очки = 0\nдля число в [1, 2, 3]\n    очки += число\nконец\nпри событие("победа")\n    пиши аргументы[0]\nконец\nвызови("победа", очки)'];
wikiGroups['Взаимодействия и события']='интерактив интерактивность взаимодействие наведение зона вход_в_зону выход_из_зоны ждать ждать_пока ждать_диалог ждать_анимацию ждать_катсцену событие вызови отмени';
wikiGroups['GUI и звук']+=' звук3д стоп_звук3д ретро_текст идет_диалог';
wikiGroups['Камера и управление']+=' взгляд';
wikiArticles['Моделирование и скелет']=['Кликни по грани. Нажми E, двигай мышь, затем ЛКМ. Esc отменяет. Колесо меняет масштаб. Кости и клипы сохраняются в ресурсы.','перс = модель("перс", "model.obj", 0, 1, 5, 2)\nанимация_костей(перс, "idle", да)'];
examples['Не отвечай — взаимодействие']=wikiArticles['Взаимодействия'][1]+'\nфон("#20252b")\nпол("пол", 0, 0, 0, 15, 15, "серый")\n';
$('examples').append(new Option('Не отвечай — взаимодействие','Не отвечай — взаимодействие'));
wikiRender();


// Static GUI declarations are editable without replacing scripts.
let guiSync09=null;
const guiOpen09=$('guiEditor').onclick,guiApply09=$('guiApply').onclick;
function guiLiteral09(c){let [name,...a]=c.args,kind=c.kind.slice(4),hasText=['текст','кнопка','картинка'].includes(kind),text=hasText?a.shift()??'':'',defaults=kind==='текст'?[3,5,40,10,'#ffffff']:kind==='кнопка'?[30,40,40,12,'#405348']:kind==='панель'?[20,20,60,60,'#22282c']:kind==='полоса'?[3,3,30,4,'#6ab46a']:[10,10,35,12,'#ffffff'],[x,y,w,h,color]=defaults.map((v,i)=>a[i]??v);if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return null;return {name,kind,text:String(text),x,y,w,h,color:color09(color),size:18,show:true}}
$('guiEditor').onclick=()=>{guiSync09=null;guiOpen09();if(!$('guiDialog').open||guiBlock82(code.value))return;let orig=new Map();for(let c of staticCalls09(code.value,['гуи_текст','гуи_кнопка','гуи_панель','гуи_полоса','гуи_картинка'])){let o=guiLiteral09(c);if(!o||orig.has(o.name))continue;orig.set(o.name,{c,o:clone(o)});guiItems.push(o)}if(orig.size){guiSync09={source:code.value,orig};guiDraw();$('guiMsg').textContent='GUI из кода: меняй текст, положение, размер и цвет. Динамические свойства остаются в коде.'}};
$('guiApply').onclick=()=>{if(!guiSync09)return guiApply09();try{let {source,orig}=guiSync09;if(source!==code.value)throw Error('Код изменился: открой GUI заново');let lines=source.split('\n'),fresh=[],seen=new Set();for(let o of guiItems){if(!o.name||seen.has(o.name))throw Error('Имена должны быть уникальными');seen.add(o.name);if(o.kind==='картинка'&&LiterAssets.get(o.text)?.kind!=='image')throw Error('Выбери импортированное изображение')}for(let [n,v] of orig){let o=guiItems.find(x=>x.name===n);if(!o)throw Error('Удаление и переименование ручного GUI — в коде');if(JSON.stringify(o)===JSON.stringify(v.o))continue;if(['size','show','image','angle','world','wx','wy','wz','ww','wh'].some(k=>o[k]!==v.o[k]))throw Error('Для ручного GUI дополнительные свойства пока редактируются в коде');let k=v.c.kind,a=[n];if(['текст','кнопка','картинка'].includes(o.kind))a.push(o.text);a.push(o.x,o.y,o.w,o.h);if(o.kind!=='картинка')a.push(o.color);lines[v.c.line-1]=replaceConstructor09(lines[v.c.line-1],k,a)}for(let o of guiItems)if(!orig.has(o.name))fresh.push(o);if(fresh.length){let all=guiItems;try{guiItems=fresh;lines.push('',guiCode())}finally{guiItems=all}}code.value=lines.join('\n');changed();$('guiDialog').close();guiSync09=null}catch(e){$('guiMsg').textContent=e.message}};
function reportScript09(e,scope='event'){saveFault101(e,scope);let {n,file}=errorLine09(e);log((scope==='task'?'Ошибка задачи — ':'Ошибка события — ')+file+(n?':'+n:'')+': '+String(e.message).replace(/^Строка \d+:\s*/,''),true)}
wikiRender=function(){let q=$('search').value.toLowerCase().trim(),box=$('commands'),nav=$('wikiMenu');box.replaceChildren();nav.replaceChildren();let choose=n=>{wikiSelected=n;$('search').value='';wikiRender()},button=(n,parent=nav)=>{let b=document.createElement('button');b.textContent=n;b.className=n===wikiSelected?'chosen':'';b.onclick=()=>choose(n);parent.append(b)},title=(s,p=box)=>{let e=document.createElement('h2');e.textContent=s;p.append(e)},p=(s,parent=box)=>{let e=document.createElement('p');e.textContent=s;parent.append(e)},copy=(s,parent)=>{let b=document.createElement('button');b.textContent='Копировать';b.onclick=async()=>{try{await navigator.clipboard.writeText(s);b.textContent='Скопировано'}catch{let t=document.createElement('textarea');t.value=s;parent.append(t);t.select();document.execCommand('copy');t.remove()}};parent.append(b)};
 const basics=['Первая игра','Синтаксис языка','Взаимодействия','Данные и события','Горячие клавиши'];for(let n of basics)button(n);let more=document.createElement('details'),sum=document.createElement('summary');sum.textContent='Другие уроки';more.append(sum);for(let n of Object.keys(wikiArticles))if(!basics.includes(n))button(n,more);more.open=!!wikiArticles[wikiSelected]&&!basics.includes(wikiSelected);nav.append(more);let d=document.createElement('details'),s=document.createElement('summary');s.textContent='Команды по категориям';d.append(s);for(let n of Object.keys(wikiGroups))button(n,d);button('Все команды',d);d.open=!wikiArticles[wikiSelected];nav.append(d);
 if(!q&&wikiArticles[wikiSelected]){title(wikiSelected);let [text,example]=wikiArticles[wikiSelected];p(text);let pre=document.createElement('pre');pre.textContent=example;box.append(pre);copy(example,box);if(wikiSelected==='Первая игра'){p('Что дальше?');for(let n of ['Синтаксис языка','Взаимодействия','Моделирование и скелет'])button(n,box)}return}
 title(q?'Поиск: '+q:wikiSelected);let group=wikiGroups[wikiSelected]?.split(' '),seen=new Set(),docs=allDocs17().filter(x=>q?(x.n+' '+x.s+' '+x.d).toLowerCase().includes(q):!group||group.includes(x.n));for(let x of docs){if(seen.has(x.n))continue;seen.add(x.n);let row=document.createElement('div'),c=document.createElement('code');row.className='docrow';c.textContent=x.s;row.append(c);p(x.d,row);
 if(x.contract){
  const fields=x.contract.parameters||[];
  if(fields.length){
   const panel=document.createElement('details'),head=document.createElement('summary');head.textContent='Аргументы ('+fields.length+')';panel.append(head);
   const human={number:'число',boolean:'логика',string:'строка',object:'объект',array:'массив',function:'функция',null:'пусто'};
   for(const [i,arg] of fields.entries()){
    const item=document.createElement('div'),detail=[arg.label||arg.name];
    if(arg.type)detail.push(arg.type);
    else if(arg.checkedAs)detail.push('проверка в коде — '+arg.checkedAs);
    else if(arg.hint)detail.push('подсказка — '+arg.hint);
    if(arg.observed?.length)detail.push('в тесте — '+arg.observed.map(k=>human[k]||k).join(' или '));
    if(Object.hasOwn(arg,'default'))detail.push('по умолчанию '+(arg.default===null?'пусто':arg.default===true?'да':arg.default===false?'нет':JSON.stringify(arg.default)));
    if(arg.calculatedDefault)detail.push('по умолчанию '+arg.calculatedDefault);
    item.textContent=(i+1)+'. '+detail.join(' · ');panel.append(item);
   }
   row.append(panel);
  }
  if(!x.contract.returns&&x.contract.observed){
   const observed=x.contract.observed;
   p('В тесте совместимости '+observed.build+' до преобразования в Литер получено '+observed.nativeResult+'. Это один сценарий.',row);
  }
  const tag=document.createElement('small');tag.textContent='API '+x.contract.version+(x.contract.registered?' · регистрация в '+x.contract.registered.join(', '):' · аддон '+(x.contract.addonVersion||''));row.append(tag);
  if(x.contract.example){const demo=document.createElement('pre');demo.textContent=x.contract.example;row.append(demo);copy(x.contract.example,row)}
  else copy(x.n,row);
 }else copy(x.n,row);
 box.append(row)}if(!seen.size)p('Нет команд. Попробуй другое слово.');if(q)for(let [n,a] of Object.entries(wikiArticles))if([n,...a].join(' ').toLowerCase().includes(q))button(n,box)
};$('search').oninput=wikiRender;$('help').onclick=()=>{wikiSelected='Первая игра';$('search').value='';wikiRender();$('docs').showModal()};wikiRender();


wikiGroups['Компоненты и шаблоны']='родитель дочерние предок локальная_позиция компонент компоненты убери_компонент шаблон создать_из_шаблона';
wikiGroups['Сюжет и задания']='реплика пропусти_текст история_диалогов задание прогресс_задания состояние_задания задания задание_готово сюжет';
wikiGroups['Взаимодействия и события']+=' создание уничтожение анимация_конец столкновение разъединение нажатие отпускание достиг';
wikiGroups['Графика, свет, эффекты']+=' свет_объекта';wikiGroups['Камера и управление']+=' ускорение';
wikiArticles['Классы и перечисления']=['Класс создаёт независимый экземпляр. Поля и функции внутри; создай() — конструктор, сам — текущий экземпляр. Перечисление хранит неизменяемые строковые значения.','перечисление Режим = ["сон", "бой"]\nкласс Герой\n    здоровье = 100\n    функция создай(число = 100)\n        сам.здоровье = число\n    конец\n    функция удар(сила)\n        сам.здоровье -= сила\n    конец\nконец\nгерой = Герой(50)\nгерой.удар(10)\nпиши герой.здоровье'];
wikiArticles['Компоненты и шаблоны']=['Создай объект, прикрепи дочерний, сохрани шаблон. Копии независимы. Шаблон живёт в текущем запуске игры, создаётся из кода; обработчики событий и цели NPC не копируются.','ящик = куб("ящик", 0, 1, 5, 1, 1, 1, "серый")\nлампа_модель = шар("шарик", 0, 2, 5, 0.3, "желтый")\nродитель(лампа_модель, ящик, 0, 0.7, 0)\nкомпонент(ящик, "лут", {"монеты": 3})\nшаблон("сундук", ящик)\nвторой = создать_из_шаблона("сундук", 3, 1, 5, "второй")'];
wikiArticles['Сюжет и задания']=['Задание имеет цель и прогресс; сюжет хранит значения между сохранениями. Реплика печатает текст, ответ закрывает окно; Enter или пропусти_текст() показывает весь текст. Старый диалог() не изменён.','задание("ключ", "Найти ключ", 1)\nпри задание_готово("ключ")\n    сюжет("дверь_открыта", да)\n    реплика("Голос", "Ты нашёл ключ.")\nконец\nпрогресс_задания("ключ", 1)'];
examples['Сундуки и задания']=wikiArticles['Компоненты и шаблоны'][1]+'\nпол("пол", 0, 0, 5, 20, 20, "серый")\nигрок(0, 1.7, 0, 4)\nзадание("лут", "Открыть сундук", 1)\nинтерактив(ящик, 3, "Открыть", "e", 0, да)\nпри взаимодействие(ящик)\n    в_инвентарь("монета", компонент(ящик, "лут").монеты)\n    прогресс_задания("лут", 1)\n    реплика("Сундук", "Внутри три монеты.")\nконец\n';
$('examples').append(new Option('Сундуки и задания','Сундуки и задания'));wikiRender();


const profiler20=new LiterFrameProfile20();let debugEnabled09=false,breakpoints09=new Set(),prof09={physics:0,script:0,render:0,dt:0};let dbgTimer09=0;
function debugLocation39(line,file){
 if(file&&file!==filename)return {file,line};
 return projectLineMap09[line-1]||{file:filename,line};
}
function debugBreakpoint39(line,file){
 const where=debugLocation39(line,file),key=where.file+':'+where.line;
 return breakpoints09.has(key)&&(conditions39.get(key)||true);
}
const conditions39=new Map(),watchList39=new Set();
function checkDebugExpression39(field){
 try{Liter.compileWatch(field.value);field.setCustomValidity('');return true}
 catch(err){field.setCustomValidity(err.message);field.reportValidity();return false}
}
$('dbgCondition39').oninput=e=>e.target.setCustomValidity('');
$('dbgConditionApply39').onclick=()=>{
 const field=$('dbgCondition39'),value=field.value.trim(),key=(activeScript||filename)+':'+currentLineFinal09();
 if(value&&!checkDebugExpression39(field))return;
 if(value)conditions39.set(key,value);else conditions39.delete(key);
 breakpoints09.add(key);debugEnabled09=true;$('dbgEnable09').checked=true;refreshDebug09();
};
$('dbgWatch39').oninput=e=>e.target.setCustomValidity('');
$('dbgWatchAdd39').onclick=()=>{
 const input=$('dbgWatch39');if(!checkDebugExpression39(input))return;
 watchList39.add(input.value.trim());input.value='';refreshDebug09();
};
$('dbgWatch39').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('dbgWatchAdd39').click()}};
$('dbgSource40').onclick=()=>{const paused=rt?.debugInfo();if(!paused)return;activateWork11('Код',false);revealScriptLine40(debugLocation39(paused.line,paused.file),true)};
$('profileSort109').onchange=()=>refreshDebug09();
function refreshWatches39(info){
 $('dbgSource40').disabled=!info;
 const active=rt?.debugActivity(),activity=$('dbgActivity40');
 if(active){
  const items=(rows,format)=>rows.length?rows.map(format).join(', '):'—';
  activity.textContent='Задачи: '+items(active.tasks,t=>t.name+' ('+t.state+(t.line?' · '+debugLocation39(t.line,t.file).line:'')+')')+
   '\nСобытия в очереди: '+items(active.events,q=>q.name)+
   '\nТаймеры: '+items(active.timers,t=>t.name+' · '+t.remaining.toFixed(2)+' с'+(t.repeat?' ↻':''));
 }else activity.textContent='';
 const frames=info?.stack||[];
 $('dbgStack39').textContent=frames.length?'Стек вызовов\n'+frames.map(f=>{const at=debugLocation39(f.line,f.file);return f.name+' · '+at.file+':'+at.line}).join('\n'):'';
 const profile=rt?.functionProfile($('profileSort109').value)||[];
 $('dbgFunctions39').textContent=profile.length?'Функции · с учётом вложенных вызовов\n'+profile.slice(0,12).map(r=>{
  const at=debugLocation39(r.line,r.file);return r.name+' · '+at.file+':'+at.line+' · вызовов '+r.calls+' · операций '+r.operations+' · '+r.totalMs.toFixed(2)+' мс';
 }).join('\n'):'';

 const box=$('dbgWatchRows39');
 // Keep the remove buttons stable while values refresh.
 for(const row of Array.from(box.children))if(!watchList39.has(row.dataset.watch))row.remove();
 for(const expression of watchList39){
  let row=Array.from(box.children).find(item=>item.dataset.watch===expression);
  if(!row){
   row=document.createElement('div');row.className='line';row.dataset.watch=expression;
   const value=document.createElement('code'),remove=document.createElement('button');
   remove.textContent='Убрать';remove.setAttribute('aria-label','Убрать наблюдение '+expression);
   remove.onclick=()=>{watchList39.delete(expression);row.remove()};row.append(value,remove);box.append(row);
  }
  const result=info?rt.debugWatch(expression):null;
  row.firstChild.textContent=expression+' = '+(result?(result.ok?display09(result.value):result.error):'ожидание паузы');
 }
}


function currentLineFinal09(){return code.value.slice(0,code.selectionStart).split('\n').length}
function toggleBreak09(){let k=(activeScript||filename)+':'+currentLineFinal09();if(breakpoints09.has(k)){breakpoints09.delete(k);conditions39.delete(k)}else{breakpoints09.add(k);debugEnabled09=true;$('dbgEnable09').checked=true}log((breakpoints09.has(k)?'Точка остановки: ':'Точка снята: ')+k);refreshDebug09()}
function display09(v){if(typeof v==='function')return '[функция]';try{return JSON.stringify(Liter.debugValue(v))?.slice(0,1200)??String(v)}catch{return '[ссылка]'}}
function refreshDebug09(){if(!$('debugDialog09').open&&!document.body.classList.contains('debug11'))return;let d=rt?.debugInfo(),p=prof09,where=d?debugLocation39(d.line,d.file):null;refreshWatches39(d);$('dbgStatus09').textContent=(d?'Пауза: '+where.file+':'+where.line+' · '+d.task+' · '+d.reason+(d.condition?' ('+d.condition+')':'')+(d.message?' — '+d.message:''):running?'Игра выполняется':'Игра остановлена')+' | точки: '+[...breakpoints09].map(k=>k+(conditions39.has(k)?' ['+conditions39.get(k)+']':'')).join(', ')+' | физика '+p.physics.toFixed(2)+' мс; код '+p.script.toFixed(2)+' мс; рендер '+p.render.toFixed(2)+' мс'+(performance.memory?' | JS '+Math.round(performance.memory.usedJSHeapSize/1048576)+' МБ':'');let rows=o=>Object.entries(o||{}).filter(([k,v])=>typeof v!=='function').slice(0,80).map(([k,v])=>k+' = '+display09(v)).join('\n');$('dbgVars09').textContent='Локальные:\n'+rows(d?.locals)+'\n\nГлобальные:\n'+rows(rt?.globals);let all=engine.snapshot(),s=$('dbgObject09'),name=s.value,ns=all.map(o=>o.имя);if(JSON.stringify(ns)!==s.dataset.list){s.replaceChildren(...ns.map(n=>new Option(n,n)));s.dataset.list=JSON.stringify(ns);if(ns.includes(name))s.value=name}let o=all.find(o=>o.имя===s.value);$('dbgInspect09').textContent=o?rows(o)+'\nКомпоненты: '+engine.api.компоненты(o.имя).join(', '):'Нет объектов';$('dbgAudio09').textContent='Источники звука:\n'+display09(engine.api.источники_звука());if(d&&projectLineMap09[d.line-1]?.file===(activeScript||filename)){let n=projectLineMap09[d.line-1].line,a=code.value.split('\n'),pos=a.slice(0,n-1).join('\n').length+(n>1?1:0);if(document.activeElement!==code)code.setSelectionRange(pos,pos+(a[n-1]||'').length)}}
$('debug09').onclick=()=>{$('debugDialog09').show();refreshDebug09();clearInterval(dbgTimer09);dbgTimer09=setInterval(refreshDebug09,250)};$('dbgClose09').onclick=()=>$('debugDialog09').close();$('debugDialog09').addEventListener('close',()=>clearInterval(dbgTimer09));$('dbgEnable09').onchange=e=>debugEnabled09=e.target.checked;$('dbgMark09').onclick=toggleBreak09;$('dbgPause09').onclick=()=>{if(!debugEnabled09)log('Включи отладчик и перезапусти игру');else rt?.debugPause()};function resumeUI09(step){try{rt?.debugContinue(step);refreshDebug09()}catch(e){err(e)}}$('dbgStep09').onclick=()=>resumeUI09('over');$('dbgInto40').onclick=()=>resumeUI09('into');$('dbgOut40').onclick=()=>resumeUI09('out');$('dbgContinue09').onclick=()=>resumeUI09(false);$('dbgApply09').onclick=()=>{try{let o=engine.api.объект($('dbgObject09').value),k=$('dbgProp09').value,v=+$('dbgValue09').value;if(!Number.isFinite(v)||(['ширина','высота','глубина'].includes(k)&&v<=0))throw Error('Некорректное значение');o[k]=k==='прозрачность'?Math.max(0,Math.min(1,v)):v;engine.render();refreshDebug09()}catch(e){log(e.message,true)}};$('dbgBackup09').onclick=()=>{syncScript();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([projectData()],{type:'application/json'}));a.download='liter-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.terproj';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
document.addEventListener('keydown',e=>{if(gameKey74()||document.body.classList.contains('game-only'))return;if(e.key==='F9'){e.preventDefault();e.stopImmediatePropagation();toggleBreak09()}if(['F10','F11'].includes(e.key)&&rt?.paused){e.preventDefault();e.stopImmediatePropagation();resumeUI09(e.key==='F10'?'over':e.shiftKey?'out':'into')}},true);
$('format09').onclick=()=>{let depth=0;code.value=code.value.split('\n').map(l=>{let t=l.trim(),word=t.split(/\s+/)[0];if(['конец','иначе','поймай'].includes(word))depth=Math.max(0,depth-1);let s=t?'    '.repeat(depth)+t:'';if(['если','иначе','пока','повтори','для','функция','класс','попробуй','поймай','при','кадр'].includes(word))depth++;return s}).join('\n');changed()};
// Short guides and runnable demo.
wikiGroups['Графика, свет, эффекты']+=' материал тени постэффекты анимация_текстуры прожектор свет_сила';
wikiGroups['GUI и звук']+=' группа_звука акустика громкость3д тон3д пауза3д источники_звука';
wikiGroups['Компоненты и шаблоны']+=' скрипт убери_скрипт';
wikiGroups['Взаимодействия и события']+=' таймер таймер_событие стоп_таймер ждать_достижение';
wikiGroups['Камера и управление']+=' слой слои_сталкиваются коллайдер физ_материал платформа действие действие_нажато действие_удержано действие_отпущено отпущена третье_лицо';
wikiGroups['Сюжет и задания']+=' ветка_диалога начни_диалог ответ стиль_диалога субтитры';
wikiGroups['Анимации']+=' шкала играй_шкалу пауза_шкалы время_шкалы идет_шкала событие_шкалы';
wikiArticles['Шкалы и катсцены']=['Шкала управляет несколькими свойствами. В редакторе Шкала добавляй ключи и события, затем вставь код. Каждая дорожка начинается с 0. События передаются через при событие_шкалы().','куб("дверь", 0, 1, 5, 2, 2, 0.3, "серый")\nшкала("открыть", [["дверь", "поворот", [[0, 0], [2, 90]], да]], [[1, "звук"]])\nпри событие_шкалы("открыть", "звук")\n    звук(180, 0.2)\nконец\nиграй_шкалу("открыть")'];
wikiArticles['Отладчик']=['Поставь курсор на строку, F9. Запусти игру. На отмеченной строке симуляция приостановится. F10 — следующий оператор, Продолжить — до следующей точки. Обычная функция выполняется одним шагом; события и блоки кадра можно пошагово исполнять. Отладчик показывает переменные, объекты, время физики/скриптов/рендера и источники звука.','очки = 0\nкадр\n    очки += 1\nконец'];
wikiArticles['Акустика']=['Акустика задаёт реверберацию сцены и приглушение за препятствием. Импортируй звук; браузер может потребовать клик для старта.','источник = куб("радио", 0, 1, 4, 0.5, 0.5, 0.5, "серый")\nакустика(1.2, 0.3, да)\nзвук3д("radio.wav", источник, 0.7, 15, да, "окружение")'];
wikiArticles['Скрипты компонентов']=['Функция получает объект и дельту. При копировании шаблона подключённые функции сохраняются. Данные храни в компоненте, чтобы экземпляры не зависели друг от друга.','функция вращение(сам, dt)\n    сам.вращай(30 * dt)\nконец\nящик = куб("ящик", 0, 1, 5, 1, 1, 1, "зеленый")\nскрипт(ящик, "вращение", вращение)\nшаблон("ящик", ящик)\nкопия_ящика = создать_из_шаблона("ящик", 3, 1, 5, "второй")'];
examples['Свет и шкала']='пол("пол", 0, 0, 5, 18, 18, "серый")\nигрок(0, 1.7, -3, 4)\nокружение("белый", 0.25)\nсолнце(-1, 2, -1, "белый", 1)\nтени(0.9)\nпостэффекты(0.25, 0.12, 0.15, 0)\nкуб("столб", 0, 1, 5, 1, 2, 1, "серый")\nтвердый("столб", да)\nшар("шар", 2, 1, 5, 0.8, "желтый")\nматериал("шар", "желтый", 1, 0.6)\nшкала("движение", [["шар", "х", [[0, 2], [2, -2], [4, 2]]]], [], да)\nиграй_шкалу("движение")\n';
$('examples').append(new Option('Свет и шкала','Свет и шкала'));wikiRender();


function wordAt09(){let s=code.value,i=code.selectionStart,a=s.slice(0,i).match(/[\p{L}\p{N}_]+$/u)?.[0]||'',b=s.slice(i).match(/^[\p{L}\p{N}_]+/u)?.[0]||'';return a+b}
$('goto09').onclick=()=>{let name=wordAt09();if(!name)return;syncScript();let sources=[[activeScript||'',code.value],...scripts].filter(([n,s],i,a)=>a.findIndex(q=>q[0]===n)===i),re=new RegExp('^\\s*(?:(?:функция|класс|локально|глобально|перечисление)\\s+)?'+name+'(?:\\s*\\(|\\s*=|\\s*$)','mu');for(let [n,s] of sources){let m=s.match(re);if(!m)continue;if(n!==activeScript)switchScript(n);let i=m.index+m[0].indexOf(name);code.focus();code.setSelectionRange(i,i+name.length);code.scrollTop=Math.max(0,(s.slice(0,i).split('\n').length-3)*21);return}log('Определение не найдено: '+name)};
const suggestBaseFinal09=suggest09;suggest09=function(){let end=code.selectionStart,s=code.value.slice(0,end),m=s.match(/[\p{L}_][\p{L}\p{N}_]*\.([\p{L}\p{N}_]*)$/u);if(!m)return suggestBaseFinal09();closeComplete09();let part=m[1],names=['х','у','з','ширина','высота','глубина','поворот','наклон','крен','цвет','видимый','прозрачность','свечение','скрой','покажи','позиция','двигай','вращай','анимируй','компонент','дочерние','предок'].filter(n=>n.startsWith(part));if(!names.length)return;let p=document.createElement('div');p.id='complete09';complete09=p;for(let n of names){let b=document.createElement('button');b.textContent=n;b.onmousedown=e=>e.preventDefault();b.onclick=()=>{code.setRangeText(n,end-part.length,end,'end');changed();closeComplete09();code.focus()};p.append(b)}code.parentElement.append(p)};
const oldReportFinal09=reportScript09;reportScript09=function(e,scope){oldReportFinal09(e,scope);if(e.literStack?.length)log('Вызовы: '+e.literStack.map(q=>q.name+' (стр. '+q.line+')').join(' → '),true)};
wikiArticles['Третье лицо и свет']=['Игрок сохраняет прежний контроллер. Третье_лицо перемещает активную камеру назад и может привязать модель. Прожектор имеет угол луча. Шкала умеет управлять числовыми свойствами света через имя свет:имя, GUI через гуи:имя.','игрок(0, 1.7, 0, 4)\nтретье_лицо(4, 0.6)\nпрожектор("фонарь", 0, 3, 0, 0, -20, 35, "белый", 3, 15)'];
wikiRender();


// Studio 1.0 foundation: settings, project catalog, texture painter.
let projectExtra10={},managedId10=null,dirty10=false,editGeneration10=0,savePending10=null,projectBusy10=false,treeCollapsed10=false;
const validId10=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const particleDefaults44={форма:'точка',область:[1,1,1],поток:20,всплеск:0,жизнь:2,разброс_жизни:.2,скорость:1,разброс_скорости:.25,направление:[0,1,0],конус:25,гравитация:-.1,сопротивление:.1,размер:.12,вращение:0,разброс_вращения:90,угловая_скорость:20,локально:false,столкновения:false,упругость:.4,цвет:[[0,'#ffffff'],[1,'#999999']],альфа:[[0,1],[1,0]],масштаб:[[0,1],[1,1]],ускорение:[[0,1],[1,1]],текстуры:[],кадры:8,наложение:'обычное',геометрия:'плоскость',лимит:120,зерно:1};
function particleConfig44(input,assets){
 if(input===null||typeof input!=='object'||Array.isArray(input))throw Error('Эффект: словарь параметров');
 const q=structuredClone(particleDefaults44);
 for(const key of Object.keys(input)){if(!Object.hasOwn(q,key))throw Error('Неизвестный параметр эффекта: '+key);q[key]=structuredClone(input[key])}
 const choice=(k,opts)=>{if(!opts.includes(q[k]))throw Error('Некорректный параметр: '+k)};
 const range=(k,min,max,integer=false)=>{const v=q[k];if(!Number.isFinite(v)||v<min||v>max||integer&&!Number.isInteger(v))throw Error(k+': '+min+'–'+max)};
 choice('форма',['точка','коробка','сфера','диск']);choice('геометрия',['плоскость','куб']);choice('наложение',['обычное','сложение']);
 for(const [key,lo,hi,int] of [['поток',0,360],['всплеск',0,360,true],['жизнь',.05,30],['разброс_жизни',0,.9],['скорость',0,100],['разброс_скорости',0,1],['конус',0,180],['гравитация',-100,100],['сопротивление',0,20],['размер',.01,5],['вращение',-360,360],['разброс_вращения',0,360],['угловая_скорость',-720,720],['упругость',0,1],['кадры',.1,60],['лимит',1,360,true],['зерно',0,4294967295,true]])range(key,lo,hi,int);
 for(const k of ['локально','столкновения'])if(typeof q[k]!=='boolean')throw Error('Ожидается да/нет: '+k);
 for(const k of ['область','направление']){
  if(!Array.isArray(q[k])||q[k].length!==3||!q[k].every(v=>Number.isFinite(v)&&Math.abs(v)<=100)||k==='область'&&q[k].some(v=>v<0))throw Error('Ожидаются три координаты: '+k);
 }
 if(Math.hypot(...q.направление)<1e-6)throw Error('Направление не может быть нулевым');
 for(const [k,lo,hi] of [['альфа',0,1],['масштаб',.01,10],['ускорение',0,10],['цвет',0,1]]){
  const values=q[k];
  if(!Array.isArray(values)||values.length<2||values.length>16||values[0]?.[0]!==0||values.at(-1)?.[0]!==1)throw Error(k+': 2–16 ключей, время 0–1');
  for(let i=0;i<values.length;i++){
   const v=values[i];if(!Array.isArray(v)||v.length!==2||!Number.isFinite(v[0])||v[0]<0||v[0]>1||i&&v[0]<=values[i-1][0])throw Error('Некорректное время ключа: '+k);
   if(k==='цвет'){if(typeof v[1]!=='string'||!/^#[0-9a-f]{6}$/i.test(v[1]))throw Error('Цвет: #RRGGBB')}
   else if(!Number.isFinite(v[1])||v[1]<lo||v[1]>hi)throw Error('Значение ключа '+k+': '+lo+'–'+hi);
  }
 }
 if(!Array.isArray(q.текстуры)||q.текстуры.length>32||!q.текстуры.every(n=>typeof n==='string'&&assets.get(n)?.kind==='image'))throw Error('До 32 импортированных кадров текстуры');
 return q;
}
function validateParticleAssets44(entries,assets){
 if(!Array.isArray(entries)||entries.length>128)throw Error('До 128 эффектов частиц проекта');
 const names=new Set();
 for(const entry of entries){
  if(!entry||typeof entry.name!=='string'||!entry.name.trim()||entry.name.length>160||names.has(entry.name))throw Error('Некорректное имя эффекта');
  particleConfig44(entry.config,assets);names.add(entry.name);
 }
}
function sampleParticle44(keys,t){
 let i=1;while(i<keys.length-1&&keys[i][0]<t)i++;
 const [a,b]=keys[i-1],[c,d]=keys[i],u=Math.max(0,Math.min(1,(t-a)/(c-a)));
 return b+(d-b)*u;
}
function random44(e){
 e.seed=(e.seed+0x6D2B79F5)>>>0;let n=e.seed;
 n=Math.imul(n^(n>>>15),n|1);n^=n+Math.imul(n^(n>>>7),n|61);
 return ((n^(n>>>14))>>>0)/4294967296;
}
function unit44(v){const m=Math.hypot(...v)||1;return v.map(x=>x/m)}
function crossParticle44(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}


function validateModelMaterials48(slots,assets){
 if(!Array.isArray(slots)||slots.length>128)throw Error('До 128 материалов модели');const names=new Set();
 for(const m of slots){
  if(!m||typeof m.name!=='string'||!m.name.trim()||m.name.length>160||/[\r\n#]/.test(m.name)||m.name==='__liter_default__'||names.has(m.name)||!/^#[0-9a-f]{6}$/i.test(m.color)||typeof m.texture!=='string'||m.texture&&assets.get(m.texture)?.kind!=='image')throw Error('Некорректный материал модели');
  names.add(m.name);
 }
}
function validateRig46(rig){
 if(!rig||!Array.isArray(rig.bones)||rig.bones.length>128||!rig.clips||typeof rig.clips!=='object'||Array.isArray(rig.clips)||Object.keys(rig.clips).length>128)throw Error('Некорректный скелет');
 const names=new Set();
 for(const [i,b] of rig.bones.entries()){
  if(!b||typeof b.name!=='string'||!b.name||b.name.length>160||names.has(b.name)||!Array.isArray(b.p)||b.p.length!==3||!b.p.every(Number.isFinite)||!Number.isInteger(b.parent)||b.parent<-1||b.parent>=i)throw Error('Некорректная кость');
  names.add(b.name);
 }
 for(const [name,frames] of Object.entries(rig.clips)){
  if(!name||name.length>160||!Array.isArray(frames)||!frames.length||frames.length>20000)throw Error('Некорректный клип');
  const used=new Set();
  for(const f of frames){
   if(!f||!Number.isInteger(f.b)||!rig.bones[f.b]||!Number.isFinite(f.t)||f.t<0||f.t>3600||!Array.isArray(f.a)||f.a.length!==3||!f.a.every(Number.isFinite)||f.p!==undefined&&(!Array.isArray(f.p)||f.p.length!==3||!f.p.every(Number.isFinite)))throw Error('Некорректный ключ');
   const key=f.b+':'+f.t;if(used.has(key))throw Error('Повторный ключ кости');used.add(key);
  }
 }
 if(rig.events!==undefined){
  if(!rig.events||typeof rig.events!=='object'||Array.isArray(rig.events)||Object.keys(rig.events).length>128)throw Error('Некорректные события');
  for(const [name,events] of Object.entries(rig.events))if(!Object.hasOwn(rig.clips,name)||!Array.isArray(events)||events.length>128||!events.every(v=>Array.isArray(v)&&v.length===2&&Number.isFinite(v[0])&&v[0]>=0&&v[0]<=3600&&typeof v[1]==='string'&&v[1]&&v[1].length<=160))throw Error('Некорректное событие');
 }
 if(rig.weights!==undefined){
  if(!Array.isArray(rig.weights)||rig.weights.length>60000)throw Error('Некорректные веса');
  for(const weights of rig.weights){
   if(weights==null)continue;
   if(!Array.isArray(weights)||!weights.length||weights.length>4||new Set(weights.map(v=>v?.[0])).size!==weights.length||!weights.every(v=>Array.isArray(v)&&v.length===2&&Number.isInteger(v[0])&&rig.bones[v[0]]&&Number.isFinite(v[1])&&v[1]>0&&v[1]<=1)||Math.abs(weights.reduce((n,v)=>n+v[1],0)-1)>1e-5)throw Error('Некорректные веса вершины');
  }
 }
}
function validateClips43(clips,assets){
 if(!Array.isArray(clips)||clips.length>256)throw Error('До 256 клипов текстуры');const names=new Set();
 for(const c of clips){
  if(!c||typeof c.name!=='string'||!c.name.trim()||c.name.length>160||names.has(c.name)||!Number.isFinite(c.fps)||c.fps<.1||c.fps>60||typeof c.loop!=='boolean'||!Array.isArray(c.frames)||!c.frames.length||c.frames.length>120||!c.frames.every(f=>assets.get(f)?.kind==='image'))throw Error('Проверьте имя, изображения и скорость клипа');
  names.add(c.name);
 }
}
function validatePaint43(doc){
 if(!doc||doc.version!==1||![doc.w,doc.h].every(n=>Number.isInteger(n)&&n>0&&n<=512)||!['нет','серый','rgb555','дизеринг'].includes(doc.filter)||!Array.isArray(doc.layers)||!doc.layers.length||doc.layers.length>16||!Number.isInteger(doc.active)||doc.active<0||doc.active>=doc.layers.length)throw Error('Некорректные параметры слоёв текстуры');
 if(doc.palette!==undefined&&(!Array.isArray(doc.palette)||doc.palette.length>64||!doc.palette.every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))))throw Error('Некорректная палитра');
 let bytes=0;
 for(const l of doc.layers){
  if(!l||typeof l.name!=='string'||!l.name.trim()||l.name.length>160||typeof l.visible!=='boolean'||!Number.isFinite(l.opacity)||l.opacity<0||l.opacity>1||l.blend!==undefined&&!['source-over','multiply','screen','overlay','lighten','darken','difference'].includes(l.blend)||typeof l.png!=='string'||l.png.length>2*1024*1024||!l.png.startsWith('data:image/png;base64,iVBORw0KGgo'))throw Error('Некорректный слой PNG');
  const h=atob(l.png.slice(22,54));let d=new DataView(Uint8Array.from(h,c=>c.charCodeAt(0)).buffer);
  if(h.slice(12,16)!=='IHDR'||d.getUint32(16)!==doc.w||d.getUint32(20)!==doc.h)throw Error('Некорректный размер слоя PNG');
  bytes+=l.png.length;
 }
 return bytes;
}
function validateProject10(p){if(p?.version===3)p=LiterProjectCodec.decode(p);if(!p||![1,2].includes(p.version)||typeof p.code!=='string'||p.code.length>2000000||!Array.isArray(p.assets)||p.assets.length>1000||!Array.isArray(p.scripts||[])||!Array.isArray(p.controls||[]))throw Error('Некорректный или неподдерживаемый .terproj');validateExportProject58(p);if(p.levelPrefabs!==undefined)checkPrefabLibrary32(p.levelPrefabs);let seen=new Set(),total=p.code.length+JSON.stringify(p.levelPrefabs||[]).length;for(let a of p.assets){if(!a||typeof a.name!=='string'||!a.name||a.name.length>200||seen.has(a.name)||!['model','image','audio','font'].includes(a.kind)||typeof a.data!=='string'||a.data.length>32*1024*1024)throw Error('Некорректный или повторный ресурс');seen.add(a.name);total+=a.data.length;if(a.materials48!==undefined){if(a.kind!=='model')throw Error('Материалы допустимы для модели');validateModelMaterials48(a.materials48,new Map(p.assets.map(v=>[v.name,v])));total+=JSON.stringify(a.materials48).length}if(a.rig&&(a.rig.events!==undefined||a.rig.weights!==undefined)){if(a.kind!=='model')throw Error('Скелет допустим для модели');validateRig46(a.rig);total+=JSON.stringify(a.rig).length}if(a.paintDocument!==undefined){if(a.kind!=='image')throw Error('Слои допустимы только для изображения');total+=validatePaint43(a.paintDocument)}}seen.clear();for(let q of p.scripts||[]){if(!Array.isArray(q)||q.length!==2||typeof q[0]!=='string'||q[0].length>200||typeof q[1]!=='string'||seen.has(q[0]))throw Error('Некорректный или повторный скрипт');seen.add(q[0]);total+=q[1].length}if(p.particleEffects!==undefined){validateParticleAssets44(p.particleEffects,new Map(p.assets.map(a=>[a.name,a])));total+=JSON.stringify(p.particleEffects).length}if(p.addonLock!==undefined)total+=validateAddonLock53(p.addonLock,new Map(p.assets.map(a=>[a.name,a])),false);if(p.addonBackups54!==undefined)total+=validateAddonBackups54(p.addonBackups54,p.addonLock);if(p.addonStorage55!==undefined)total+=validateAddonStorage55(p.addonStorage55,p.addonLock);if(p.multiplayer73!==undefined)LiterMultiplayerSettings.normalize(p.multiplayer73);if(p.capabilities67!==undefined)LiterCapabilities.normalizePolicy(p.capabilities67);if(p.gameDataId66!==undefined&&(typeof p.gameDataId66!=='string'||!LiterGameData.idRe.test(p.gameDataId66)))throw Error('Некорректный ID игровых сохранений');if(p.storageId55!==undefined&&(typeof p.storageId55!=='string'||!/^[a-f0-9-]{36}$/i.test(p.storageId55)))throw Error('Некорректный идентификатор хранилища игры');if(p.audioEdits50!==undefined)total+=audioTools50.validateLibrary(p.audioEdits50,new Map(p.assets.map(a=>[a.name,a])));if(p.audioDraft50!==undefined){if(!p.audioDraft50||typeof p.audioDraft50.savedName!=='string'||p.audioDraft50.savedName&&!p.audioEdits50?.some(a=>a.name===p.audioDraft50.savedName))throw Error('Некорректный черновик аудиомонтажа');audioTools50.validate(p.audioDraft50.draft,new Map(p.assets.map(a=>[a.name,a])));total+=JSON.stringify(p.audioDraft50).length}if(p.textureClips!==undefined){validateClips43(p.textureClips,new Map(p.assets.map(a=>[a.name,a])));total+=JSON.stringify(p.textureClips).length}validateScenes28(p.sceneLibrary,seen);total+=validateSceneAssets30(p.sceneLibrary,p.assets);if(total>96*1024*1024)throw Error('Проект превышает лимит 96 МБ данных');for(let c of p.controls||[]){if(!c||typeof c.key!=='string'||!['x','y','w','h'].every(k=>Number.isFinite(c[k])))throw Error('Некорректное управление')}return p}
const themeData10={Classic:['#121713','#1c241e','#354338','#d2d9d3','#839087','#a5ce8b','#202a22','#354732','#a6d4c3'],Graphite:['#17191c','#22262b','#3b4149','#e0e3e7','#a1a8b2','#aec1d6','#292e34','#414b59','#c5d3e2'],Amber:['#1b1712','#282117','#493c28','#e9ddc9','#ad9980','#e8bd70','#2d2519','#514025','#f0d7a4'],Midnight:['#111726','#1a2235','#35415a','#d7dfee','#8b9bb9','#9db9fb','#202b42','#34456d','#bad6ff'],Paper:['#f5f3ed','#e6e5dc','#a6afa3','#252c25','#546457','#3a692e','#e0e5db','#cadbc6','#254d40']};
const settingDefaults10={theme:'Classic',font:'Consolas',fontSize:13,uiScale:100,autosave:true,focus:true,treeWidth:210,codeWidth:null,workspace:'Код',addonDev:false,orbit83:100,zoom83:100,lite83:false,retro83:true,palette83:null,hotkeys83:null};
let settings10={...settingDefaults10};try{Object.assign(settings10,JSON.parse(localStorage.getItem('liter.studio10.settings')||'{}'))}catch{}
const actions83={run:'Запустить',stop:'Остановить',help:'Справка',next:'Найти далее'};
const defaults83={run:'F5',stop:'F6',help:'F1',next:'F3'},keys83=['F1','F3','F4','F5','F6','F7','F8'];
function bindings83(){
 const h=settings10.hotkeys83;
 if(!h||!Object.keys(actions83).every(k=>keys83.includes(h[k]))||new Set(Object.keys(actions83).map(k=>h[k])).size!==4)return {...defaults83};
 return {...h}
}
function palette83(){
 return themeData10.Classic.map((color,i)=>{const v=settings10.palette83?.[i];return typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:color})
}
function sensitivity83(key){return Math.max(25,Math.min(300,+settings10[key]||100))/100}
function paintKeys83(){
 const bindings=bindings83();for(const key of Object.keys(actions83))if($('key83_'+key))$('key83_'+key).value=bindings[key];
 const hint=document.querySelector('.hint83');if(hint)hint.textContent='Ctrl+S — проект · Ctrl+Space — подсказки · '+bindings.run+' — запуск';
 for(const key of ['run','stop','help'])$(key).title=actions83[key]+' · '+bindings[key];
}
function drawPrefs83(){
 $('customPanel83').hidden=settings10.theme!=='Custom';
 const colors=palette83();$('palette83').replaceChildren();$('hotkeys83').replaceChildren();
 ['Фон','Панели','Границы','Текст','Вторичный текст','Акцент','Панель меню','Выделение','Код'].forEach((label,i)=>{
  const row=document.createElement('label'),input=document.createElement('input');input.type='color';input.value=colors[i];
  input.oninput=()=>{const colors=palette83();colors[i]=input.value;settings10.palette83=colors;applySettings10();saveSettings10()};
  row.append(label,input);$('palette83').append(row)
 });
 for(const [key,name] of Object.entries(actions83)){
  const row=document.createElement('label'),select=document.createElement('select');select.id='key83_'+key;
  for(const k of keys83)select.append(new Option(k,k));
  select.onchange=()=>{
   const h=bindings83(),other=Object.keys(actions83).find(k=>h[k]===select.value);
   if(other)h[other]=h[key];h[key]=select.value;settings10.hotkeys83=h;paintKeys83();saveSettings10()
  };
  row.append(name,select);$('hotkeys83').append(row)
 }
 for(const key of ['orbit83','zoom83']){
  const el=$(key),value=$(key.slice(0,-2)+'Label83');el.value=Math.round(sensitivity83(key)*100);value.value=el.value+'%';
  el.oninput=()=>{settings10[key]=+el.value;value.value=el.value+'%';saveSettings10()}
 }
 for(const key of ['lite83','retro83']){
  const el=$(key);el.checked=!!settings10[key];
  el.onchange=()=>{settings10[key]=el.checked;saveSettings10();if($('modelDialog').open)modelDraw()}
 }
 paintKeys83();$('folderPrefs83').hidden=!native10;
 if(native10)native10.libraryPath().then(path=>$('libraryPath83').textContent=path).catch(e=>$('libraryPath83').textContent=e.message)
}
function saveSettings10(){try{localStorage.setItem('liter.studio10.settings',JSON.stringify(settings10))}catch{}}
// The console and the editor may use different backgrounds, especially
// in a custom palette. Leave the user's saved swatches untouched.
function readableInk93(palette){
 function luminance(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255)
   .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
 }
 const [bg,panel,,text,muted,accent,,,code]=palette;
 const style=document.body.style;
 function ink(key,background,...choices){
  const l=luminance(background);
  const match=choices.find(color=>{
   const value=luminance(color);
   return (Math.max(l,value)+.05)/(Math.min(l,value)+.05)>=4.5;
  });
  style.setProperty(key,match||(l>.179?'#000000':'#ffffff'));
 }
 style.colorScheme=luminance(panel)>.179?'light':'dark';
 ink('--logText93',panel,text);
 ink('--error11',panel,'#ff9797','#a22c2c','#ffe1e1','#550000');
 ink('--kw11',bg,'#c3a2cb','#75458b',text);
 ink('--num11',bg,'#e4bb83','#805511',text);
 ink('--fn11',bg,'#a6d4c3','#23574c',text);
 ink('--str93',bg,accent,text);
 ink('--comment93',bg,muted,text);
 ink('--codeText93',bg,code,text);
 ink('--caret93',bg,text);
}
function applySettings10(){if(document.body.classList.contains('game-only'))return;let b=document.body,vals=settings10.theme==='Custom'?palette83():themeData10[settings10.theme]||themeData10.Classic;readableInk93(vals);paintKeys83();['--bg','--panel','--line','--text','--muted','--accent','--toolbar10','--select10','--code10'].forEach((k,i)=>b.style.setProperty(k,vals[i]));b.style.setProperty('--font10',(['Consolas','Courier New','monospace'].includes(settings10.font)?settings10.font:'Consolas')+',monospace');b.style.setProperty('--fontSize10',Math.max(10,Math.min(25,+settings10.fontSize||13))+'px');b.style.setProperty('--treeW10',(treeCollapsed10?32:Math.max(145,Math.min(360,+settings10.treeWidth||210)))+'px');let layout=document.querySelector('.layout');layout.classList.toggle('sized10',Number.isFinite(settings10.codeWidth));if(Number.isFinite(settings10.codeWidth))b.style.setProperty('--editW10',Math.max(24,Math.min(65,settings10.codeWidth))+'%');b.style.removeProperty('zoom');for(let el of document.querySelectorAll('[data-work10]'))el.classList.toggle('chosen',el.dataset.work10===settings10.workspace);syncDevVisibility54()}
function showSettings10(){drawPrefs83();for(let [k,id] of Object.entries({theme:'theme10',font:'font10',fontSize:'fontSize10',uiScale:'uiScale10',autosave:'autosave10',focus:'focus10'})){let el=$(id);if(el.type==='checkbox')el.checked=!!settings10[k];else el.value=settings10[k]}if($('addonDevMode54'))$('addonDevMode54').checked=!!settings10.addonDev;$('settingsDialog10').showModal()}
$('settings10').onclick=showSettings10;for(let [k,id] of Object.entries({theme:'theme10',font:'font10',fontSize:'fontSize10',uiScale:'uiScale10',autosave:'autosave10',focus:'focus10'}))$(id).oninput=e=>{
 if(k==='theme'&&e.target.value==='Custom'&&!settings10.palette83)settings10.palette83=[...(themeData10[settings10.theme]||themeData10.Classic)];
 settings10[k]=e.target.type==='checkbox'?e.target.checked:['fontSize','uiScale'].includes(k)?+e.target.value:e.target.value;if(k==='theme')drawPrefs83();applySettings10();saveSettings10()};
if($('addonDevMode54'))$('addonDevMode54').onchange=e=>{settings10.addonDev=!!e.target.checked;saveSettings10();syncDevVisibility54()};
$('settingsReset10').onclick=()=>{settings10={...settingDefaults10};treeCollapsed10=false;applySettings10();saveSettings10();$('settingsDialog10').close();showSettings10()};
for(let b of document.querySelectorAll('[data-close10]'))b.onclick=()=>$(b.dataset.close10).close();
function setupMenu10(){let bar=document.querySelector('.toolbar'),groups=[['Файл',['new','open','save','projectOpen','projectSave','exportGame','exportSettings58','capabilities67','budgetSettings101','multiplayerSettings73','nativeExport']],['Правка',['format09','goto09','check09','hotReload62','hotAsset62']],['Проект',['scripts','level','assets','modeler','guiEditor','devices','timeline09','examples']],['Вид',['debug09','nativeTools']],['Справка',['help']]];for(let [name,ids] of groups){let existing=bar.querySelector('details[data-menu10="'+name+'"]');if(existing)continue;let d=document.createElement('details'),s=document.createElement('summary'),box=document.createElement('div');d.className='menu10';d.dataset.menu10=name;s.textContent=name;d.append(s,box);for(let id of ids){let el=$(id);if(el){box.append(el);el.addEventListener('click',()=>d.open=false)}}bar.insertBefore(d,$('settings10'));d.addEventListener('toggle',()=>{if(d.open)for(let q of bar.querySelectorAll('details'))if(q!==d)q.open=false})}let playback=bar.querySelector('.playback');if(playback)bar.append(playback)}
function refreshTree10(){let b=$('treeContent10');if(!b||document.body.classList.contains('game-only'))return;b.replaceChildren();let top=document.createElement('strong');top.textContent=projectExtra10.displayName||filename||'Проект';top.style.padding='6px';b.append(top);for(let n of ['',...scripts.keys()].filter((x,i,a)=>a.indexOf(x)===i)){let el=document.createElement('button');el.textContent=sceneEntries28().find(item=>item.script===n)?.name||n||filename;el.classList.toggle('chosen',n===activeScript);el.onclick=()=>{if(n!==activeScript)switchScript(n);code.focus();refreshTree10()};b.append(el)}for(let [title,kind] of [['Модели','model'],['Текстуры','image'],['Звуки','audio'],['Шрифты','font']]){let d=document.createElement('details'),s=document.createElement('summary');s.textContent=title+' ('+[...LiterAssets.values()].filter(a=>a.kind===kind).length+')';d.append(s);for(let a of LiterAssets.values())if(a.kind===kind){let x=document.createElement('button');x.textContent=a.name;x.onclick=()=>kind==='model'?openModel(a):kind==='image'?openTexture10(a):$('assets').click();d.append(x)}b.append(d)}}
function inspect10(){let b=$('inspectBody10');b.replaceChildren();let objects=stoppedObjects103??engine?.snapshot?.()??[];if(!objects.length){b.textContent='Запусти игру, чтобы увидеть созданные объекты.';return}let select=document.createElement('select'),dl=document.createElement('dl');for(let o of objects)select.add(new Option(o.имя,o.имя));b.append(select,dl);let draw=()=>{let o=objects.find(o=>o.имя===select.value);dl.replaceChildren();for(let k of ['тип','х','у','з','ширина','высота','глубина','поворот','твердый','видимый','ресурс'])if(o&&o[k]!==undefined){let a=document.createElement('dt'),v=document.createElement('dd');a.textContent=k;v.textContent=typeof o[k]==='number'?Number(o[k].toFixed(3)):String(o[k]);dl.append(a,v)}};select.onchange=draw;draw()}
$('inspectRefresh10').onclick=inspect10;
function setupSplits10(){for(let [id,k] of [['splitTree10','treeWidth'],['splitCode10','codeWidth']]){let el=$(id),move=e=>{let rect=document.querySelector('.layout').getBoundingClientRect();settings10[k]=k==='treeWidth'?Math.round((e.clientX-rect.left)/(+settings10.uiScale/100||1)):Math.round(100*(e.clientX-rect.left-settings10.treeWidth-5)/rect.width);applySettings10()};el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.onpointermove=move};el.onpointerup=el.onlostpointercapture=()=>{el.onpointermove=null;saveSettings10()};el.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();settings10[k]=(settings10[k]??(k==='treeWidth'?210:45))+(e.key==='ArrowRight'?1:-1)*(k==='treeWidth'?10:2);applySettings10();saveSettings10()}}}
$('treeToggle10').onclick=()=>{treeCollapsed10=!treeCollapsed10;$('treeContent10').hidden=treeCollapsed10;$('treeToggle10').textContent=treeCollapsed10?'+':'−';applySettings10()};
const changedBase10=changed;changed=function(){changedBase10();if(document.body.classList.contains('game-only'))return;dirty10=true;editGeneration10++;markDraft35();clearTimeout(savePending10);if(managedId10&&settings10.autosave)savePending10=setTimeout(()=>saveManaged10().catch(e=>log('Автосохранение: '+e.message,true)),1200)};
const scriptSwitch10=switchScript;switchScript=function(n,inspect){scriptSwitch10(n,inspect);refreshTree10()};
const stopBase10=stop;stop=function(keepAddons=false){stopBase10(keepAddons);if(!document.body.classList.contains('game-only'))inspect10()};
const runBase10=run;run=function(){const result=runBase10();if(!document.body.classList.contains('game-only')){inspect10();refreshTree10()}return result};
let activeDraft35=null,restoring35=false;
function markDraft35(){
 if(restoring35||document.body.classList.contains('game-only'))return;
 if(!activeDraft35)activeDraft35={id:newId10(),tail:Promise.resolve(),data:new Map(),pending:false,timer:null,writes:0};
 const draft=activeDraft35;draft.pending=true;
 if(!draft.timer&&!draft.writes)draft.timer=setTimeout(()=>flushDraft35().catch(reportDraft35),250);
}
function reportDraft35(error){$('saved').textContent='Не удалось записать черновик';log('Черновик: '+error.message,true)}
function draftRange35(id){return IDBKeyRange.bound([id],[id,[]])}
async function flushDraft35(){
 const draft=activeDraft35;if(!draft)return Promise.resolve();
 clearTimeout(draft.timer);draft.timer=null;if(!draft.pending)return draft.tail;
 draft.pending=false;
 const project=pack(),data=new Map(project.assets.map(a=>[a.name,a.data]));
 project.assets=project.assets.map(({name,kind,texture,rig})=>({name,kind,texture,rig}));
 if(project.sceneLibrary)project.sceneLibrary=project.sceneLibrary.map(entry=>{
  if(!entry.assets)return entry;
  const assets=entry.assets.map(({data:body,...metadata})=>{
   data.set(sceneAssetKey30(entry.id,metadata.name),body);return metadata;
  });
  return {...entry,assets};
 });
 const record={id:draft.id,name:project.displayName||project.name,updated:Date.now(),project:structuredClone(project)};
 draft.writes++;draft.tail=draft.tail.catch(()=>{}).then(()=>catalogTransaction34(['drafts','draftAssets'],'readwrite',t=>{
  const heads=t.objectStore('drafts'),files=t.objectStore('draftAssets'),exists=heads.getKey(draft.id);
  exists.onsuccess=()=>{
   for(const [name,value] of data)if(!exists.result||value!==draft.data.get(name))files.put({draft:draft.id,name,data:value});
   for(const name of draft.data.keys())if(!data.has(name))files.delete([draft.id,name]);
   heads.put(record);
  };
 })).then(()=>{draft.data=data}).catch(error=>{if(activeDraft35===draft)draft.pending=true;throw error}).finally(()=>{draft.writes--});
 const write=draft.tail;
 write.then(()=>{if(activeDraft35===draft&&draft.pending)markDraft35()},()=>{});
 return write;
}
function removeDraft35(id){
 return catalogTransaction34(['drafts','draftAssets'],'readwrite',t=>{
  t.objectStore('drafts').delete(id);t.objectStore('draftAssets').delete(draftRange35(id))
 });
}
function savedDraft35(draft,generation){
 if(!draft||draft!==activeDraft35||generation!==editGeneration10)return;
 clearTimeout(draft.timer);activeDraft35=null;
 draft.tail.catch(()=>{}).then(()=>removeDraft35(draft.id)).catch(reportDraft35);
}
async function listDrafts35(){
 return catalogTransaction34(['drafts'],'readonly',(t,done)=>{
  const rows=[],r=t.objectStore('drafts').index('menu').openKeyCursor(null,'prev');
  r.onsuccess=()=>{const c=r.result;if(!c){done(rows);return}
   if(c.primaryKey!==activeDraft35?.id)rows.push({id:c.primaryKey,updated:c.key[0],name:c.key[1]});
   c.continue();
  };
 });
}
function readDraft35(id){
 return catalogTransaction34(['drafts','draftAssets'],'readonly',(t,done)=>{
  const record=t.objectStore('drafts').get(id),files=t.objectStore('draftAssets').getAll(draftRange35(id));
  done({record,files});
 }).then(({record,files})=>{
  if(!record.result)throw Error('Черновик уже удалён');
  const p=record.result.project,data=new Map(files.result.map(a=>[a.name,a.data]));
  for(const asset of p.assets)asset.data=data.get(asset.name);
  for(const entry of p.sceneLibrary||[])for(const asset of entry.assets||[]){
   if(asset.data===undefined)asset.data=data.get(sceneAssetKey30(entry.id,asset.name));
  }
  validateProject10(p);return p;
 });
}
async function recoverDraft35(id){
 const project=await readDraft35(id);
 if(!await canSwitch10())return;
 const newId=newId10(),name=String(project.displayName||project.name).slice(0,100)+' (черновик)';
 project.projectId=newId;project.gameDataId66=newId;project.displayName=name;
 await restoreProject(project);
 try{await library10.put({id:newId,name,updated:Date.now(),project})}
 catch(error){dirty10=true;markDraft35();throw error}
 managedId10=newId;dirty10=false;
 // The original draft can still belong to another open tab.
 $('projectsDialog10').close();refreshTree10();activateWork11('Код',false);code.focus({preventScroll:true});
}
async function drawDrafts35(){
 const list=$('draftList35'),drafts=await listDrafts35();list.replaceChildren();
 if(!drafts.length)return;
 const heading=document.createElement('h3');heading.textContent='Несохранённые черновики';list.append(heading);
 for(const draft of drafts){
  const row=document.createElement('div'),label=document.createElement('span'),recover=document.createElement('button'),remove=document.createElement('button');
  row.className='projectRow10';label.textContent=draft.name+' · '+new Date(draft.updated).toLocaleString('ru-RU');
  recover.textContent='Открыть черновик';remove.textContent='Удалить черновик';
  recover.onclick=()=>recoverDraft35(draft.id).catch(e=>projectMsg10(e.message));
  remove.onclick=async()=>{if(!confirm('Удалить черновик «'+draft.name+'»?'))return;
   try{await removeDraft35(draft.id);await drawDrafts35()}catch(e){projectMsg10(e.message)}
  };
  row.append(label,recover,remove);list.append(row);
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushDraft35().catch(reportDraft35)});
window.addEventListener('pagehide',()=>flushDraft35().catch(reportDraft35));
window.addEventListener('load',async()=>{
 if(document.body.classList.contains('game-only'))return;
 try{if((await listDrafts35()).length){
  const link=document.createElement('button');link.id='reopenDraft35';link.textContent='Есть черновики';
  link.onclick=()=>activateWork11('Проекты');$('saved').after(link);
 }}catch(error){log('Каталог черновиков: '+error.message,true)}
});
function db10(){
 return new Promise((resolve,reject)=>{
  let blocked=false;const request=indexedDB.open('literStudio10',4);
  request.onupgradeneeded=()=>{
   const db=request.result;
   for(const store of ['projects','backups'])if(!db.objectStoreNames.contains(store))db.createObjectStore(store,{keyPath:'id'});
   if(!db.objectStoreNames.contains('drafts'))db.createObjectStore('drafts',{keyPath:'id'}).createIndex('menu',['updated','name']);
   if(!db.objectStoreNames.contains('draftAssets'))db.createObjectStore('draftAssets',{keyPath:['draft','name']});
   if(!db.objectStoreNames.contains('trash'))db.createObjectStore('trash',{keyPath:'trashId'});
  };
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>db.close();if(blocked)db.close();else resolve(db)};
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>{blocked=true;reject(Error('Закройте другие вкладки со старой версией Studio для обновления каталога.'))};
 });
}
async function catalogTransaction34(stores,mode,operation){
 const db=await db10();
 return new Promise((resolve,reject)=>{
  const transaction=db.transaction(stores,mode,mode==='readwrite'?{durability:'strict'}:undefined);let value;
  transaction.oncomplete=()=>{db.close();resolve(value)};
  transaction.onerror=transaction.onabort=()=>{db.close();reject(transaction.error||Error('Ошибка записи каталога'))};
  operation(transaction,result=>{value=result});
 });
}
function catalogGet34(id,store='projects'){
 return catalogTransaction34([store],'readonly',(t,done)=>{
  const r=t.objectStore(store).get(id);r.onsuccess=()=>done(r.result);
 });
}
function catalogPut34(record){
 return catalogTransaction34(['projects','backups'],'readwrite',t=>{
  const projects=t.objectStore('projects'),backups=t.objectStore('backups'),read=projects.get(record.id);
  read.onsuccess=()=>{if(read.result)backups.put(read.result);projects.put(record)};
 });
}
function catalogList34(){
 return catalogTransaction34(['projects','backups'],'readonly',(t,done)=>{
  const rows=t.objectStore('projects').getAll(),keys=t.objectStore('backups').getAllKeys();
  function read(){
   if(rows.readyState!=='done'||keys.readyState!=='done')return;
   const backed=new Set(keys.result);
   done(rows.result.map(({id,name,updated,project})=>({id,name,updated,version:project.version,hasBackup:backed.has(id),cover:LiterProjectCodec.coverPreview(project.version===3?project.extensions?.cover:project.cover)})));
  }
  rows.onsuccess=keys.onsuccess=read;
 });
}
function catalogDelete34(id){
 return catalogTransaction34(['projects','backups','trash'],'readwrite',(t,done)=>{let projects=t.objectStore('projects'),backups=t.objectStore('backups'),trash=t.objectStore('trash'),r=projects.get(id),b=backups.get(id);function finish(){if(r.readyState!=='done'||b.readyState!=='done')return;if(!r.result){done(false);return}trash.put({trashId:newId10(),id,deletedAt:Date.now(),record:r.result,backup:b.result||null});projects.delete(id);backups.delete(id);done(true)}r.onsuccess=b.onsuccess=finish});
}
function catalogTrashList61(){return catalogTransaction34(['trash'],'readonly',(t,done)=>{let req=t.objectStore('trash').getAll();req.onsuccess=()=>done(req.result.sort((a,b)=>b.deletedAt-a.deletedAt).slice(0,100).map(x=>({trashId:x.trashId,id:x.id,name:x.record.name,deletedAt:x.deletedAt,version:x.record.project.version,cover:LiterProjectCodec.coverPreview(x.record.project.version===3?x.record.project.extensions?.cover:x.record.project.cover)})))})}
function catalogTrashGet61(id){return catalogTransaction34(['trash'],'readonly',(t,done)=>{let req=t.objectStore('trash').get(id);req.onsuccess=()=>{let r=req.result;if(!r){done(null);return}try{done({...r.record,project:LiterProjectCodec.decode(r.record.project)})}catch{try{if(r.backup)done({...r.backup,project:LiterProjectCodec.decode(r.backup.project)});else done(null)}catch{done(null)}}}})}
const native10=window.literDesktop?.libraryList?window.literDesktop:null;
const library10={
 list:()=>native10?native10.libraryList():catalogList34(),
 get:async id=>{let r=await (native10?native10.libraryGet(id):catalogGet34(id));return r?{...r,project:LiterProjectCodec.decode(r.project)}:r},
 backup:async id=>{let r=await (native10?native10.libraryBackup(id):catalogGet34(id,'backups'));return r?{...r,project:LiterProjectCodec.decode(r.project)}:r},
 put:r=>{let project=r.project.version===3?LiterProjectCodec.decode(r.project):r.project;project.displayName=r.name;project.libraryUpdated=r.updated;let result=encodeProjectDisk60(project,r.id);let disk={...r,project:result.file};return native10?native10.libraryPut(disk):catalogPut34(disk)},

 del:id=>native10?native10.libraryDelete(id):catalogDelete34(id),
 trashList:()=>native10?.libraryTrashList?native10.libraryTrashList():catalogTrashList61(),
 trashGet:id=>native10?.libraryTrashGet?native10.libraryTrashGet(id):catalogTrashGet61(id)
};
async function recoverCatalog34(id){
 if(!validId10(id))throw Error('Некорректный ID');
 const backup=await library10.backup(id);
 if(!backup)throw Error('Резервная копия отсутствует');
 validateProject10(backup.project);
 if(!await canSwitch10())return;
 const name=backup.name.slice(0,100)+' (восстановлено)',newId=newId10();
 const project={...backup.project,displayName:name,projectId:newId,gameDataId66:newId};
 await restoreProject(project);
 try{await library10.put({id:newId,name,updated:Date.now(),project});managedId10=newId;rememberProjectIdentity60(project);dirty10=false}
 catch(e){managedId10=null;dirty10=true;throw Error('Копия открыта. Сохраните её как .terproj. '+e.message)}
 $('projectsDialog10').close();refreshTree10();activateWork11('Код',false);code.focus({preventScroll:true});
}
function newId10(){if(crypto.randomUUID)return crypto.randomUUID();return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{let r=crypto.getRandomValues(new Uint8Array(1))[0]&15;return (c==='x'?r:(r&3)|8).toString(16)})}
async function canSwitch10(){if(projectBusy10)throw Error('Дождись завершения сохранения');if(!dirty10)return true;if(managedId10){await saveManaged10();return true}return confirm('Открыть другой проект? Несохранённые изменения могут быть потеряны.')}
async function saveManaged10(){if(!managedId10||projectBusy10)return;projectBusy10=true;let id=managedId10,p=pack(),generation=editGeneration10,draft=activeDraft35,name=String(p.displayName||filename||'Проект');try{validateProject10(p);await library10.put({id,name,updated:Date.now(),project:p});if(id===managedId10){rememberProjectIdentity60(p);dirty10=generation!==editGeneration10;savedDraft35(draft,generation);$('saved').textContent=dirty10?'Изменено':'Сохранено в каталог'}}finally{projectBusy10=false}}
async function catalogOpen10(id){if(!validId10(id))throw Error('Некорректный ID');if(!await canSwitch10())return;let r=await library10.get(id);if(!r)throw Error('Проект не найден');await restoreProject(r.project);managedId10=id;projectExtra10.displayName=r.name;dirty10=false;$('projectsDialog10').close();refreshTree10();activateWork11('Код',false);code.focus({preventScroll:true})}
function projectMsg10(s){$('projectMessage10').textContent=s}
let catalogRows61=[],trashRows61=[],coverTarget61=null;
function catalogCoverThumb61(info,record){
 const image=LiterProjectCodec.coverPreview(record.cover),thumb=document.createElement(image?'img':'div');thumb.className='projectCover61';
 if(image){thumb.src=image;thumb.alt='Обложка '+record.name}else{thumb.textContent=Array.from(String(record.name||'Игра').trim())[0]?.toUpperCase()||'И';thumb.setAttribute('aria-hidden','true')}
 const text=document.createElement('div'),title=document.createElement('strong'),sub=document.createElement('small');title.textContent=record.name;sub.textContent=record.deletedAt?'Удалён · '+new Date(record.deletedAt).toLocaleString('ru-RU'):'v'+record.version+' · '+new Date(record.updated).toLocaleString('ru-RU');text.append(title,sub);info.className='projectInfo61';info.append(thumb,text)
}
async function coverFile61(file){
 if(!file||file.size>8*1024*1024||!file.type.startsWith('image/')&&!/\.(png|jpe?g|webp|gif|svg)$/i.test(file.name))throw Error('Выберите изображение до 8 МБ');
 const data83=/^image\/svg\+xml/i.test(file.type)||/\.svg$/i.test(file.name)?(await LiterSvgIcon.rasterize(file)).data:await dataURL(file);
 const img=await LiterProjectCodec.decodeRaster(data83);
  let canvas=document.createElement('canvas');canvas.width=320;canvas.height=180;let g=canvas.getContext('2d'),scale=Math.max(canvas.width/img.width,canvas.height/img.height);g.fillStyle='#18201a';g.fillRect(0,0,320,180);g.drawImage(img,(320-img.width*scale)/2,(180-img.height*scale)/2,img.width*scale,img.height*scale);let data=canvas.toDataURL('image/png');if(!LiterProjectCodec.coverPreview(data))throw Error('Не удалось подготовить обложку');return data
}
async function updateCatalogCover61(id,data){
 if(managedId10===id&&dirty10)await saveManaged10();const r=await library10.get(id);if(!r)throw Error('Проект не найден');
 if(data===null)delete r.project.cover;else r.project.cover=data;r.updated=Date.now();await library10.put(r);
 if(managedId10===id){if(data===null)delete projectExtra10.cover;else projectExtra10.cover=data;rememberProjectIdentity60(r.project);refreshTree10()}
 await drawCatalog10();projectMsg10(data?'Обложка сохранена':'Обложка удалена')
}
async function restoreTrashCopy61(trashId){
 const row=await library10.trashGet(trashId);if(!row)throw Error('Запись корзины не найдена');const original=LiterProjectCodec.decode(row.project),id=newId10(),name=String(row.name||original.displayName||'Проект').slice(0,100)+' (из корзины)',project={...original,displayName:name,projectId:id,gameDataId66:id};await library10.put({id,name,updated:Date.now(),project});await drawCatalog10();projectMsg10('Восстановлена отдельная копия; запись корзины сохранена.')
}
function renderCatalog61(){
 const b=$('projectList10'),q=$('projectSearch61').value.trim().toLowerCase(),sort=$('projectSort61').value;let list=catalogRows61.filter(r=>!q||String(r.name).toLowerCase().includes(q));
 list.sort((a,b)=>sort==='name'?String(a.name).localeCompare(String(b.name),'ru'):sort==='oldest'?a.updated-b.updated:b.updated-a.updated);b.replaceChildren();
 if(!list.length)b.textContent=catalogRows61.length?'Нет проектов по запросу.':'Каталог пуст. Создай проект или импортируй существующий.';
 for(let r of list){let row=document.createElement('div'),info=document.createElement('div'),actions=document.createElement('div');row.className='projectRow10';row.dataset.projectId61=r.id;actions.className='projectActions61';catalogCoverThumb61(info,r);row.append(info,actions);
  const button=(label,fn)=>{let x=document.createElement('button');x.textContent=label;x.onclick=()=>Promise.resolve(fn()).catch(e=>projectMsg10(e.message));actions.append(x)};
  if(r.hasBackup)button('Восстановить копию',()=>recoverCatalog34(r.id));if(!r.backupOnly){
   button('Открыть',()=>catalogOpen10(r.id));
   button('Переименовать',async()=>{let name=await literPrompt('Имя проекта',r.name);if(!name?.trim())return;if(managedId10===r.id&&dirty10)await saveManaged10();let old=await library10.get(r.id);old.name=name.trim().slice(0,120);old.project.displayName=old.name;old.updated=Date.now();await library10.put(old);if(managedId10===r.id){projectExtra10.displayName=old.name;rememberProjectIdentity60(old.project);refreshTree10()}await drawCatalog10()});
   button('Обложка',()=>{coverTarget61=r.id;$('projectCoverFile61').click()});if(r.cover)button('Снять обложку',()=>updateCatalogCover61(r.id,null));
   button('В корзину',async()=>{if(!confirm('Переместить проект «'+r.name+'» в корзину? Можно восстановить отдельную копию.'))return;if(managedId10===r.id&&dirty10)await saveManaged10();if(managedId10===r.id){clearTimeout(savePending10);managedId10=null}await library10.del(r.id);await drawCatalog10()})
  }b.append(row)
 }
 const bin=$('projectTrashList61');bin.replaceChildren();$('projectTrashSummary61').textContent='Корзина ('+trashRows61.length+')';
 if(!trashRows61.length)bin.textContent='Корзина пуста.';
 for(let r of trashRows61){let row=document.createElement('div'),info=document.createElement('div'),actions=document.createElement('div');row.className='projectRow10';row.dataset.trashId61=r.trashId;actions.className='projectActions61';catalogCoverThumb61(info,r);let button=document.createElement('button');button.textContent='Восстановить копию';button.onclick=()=>restoreTrashCopy61(r.trashId).catch(e=>projectMsg10(e.message));actions.append(button);row.append(info,actions);bin.append(row)}
}
async function drawCatalog10(){await drawDrafts35();const [list,trash]=await Promise.all([library10.list(),library10.trashList()]);catalogRows61=list;trashRows61=trash;$('projectPath10').textContent=native10?await native10.libraryPath():'Проекты хранятся в IndexedDB этого браузера. Для переноса экспортируй .terproj.';renderCatalog61()}
$('projectSearch61').oninput=renderCatalog61;$('projectSort61').onchange=renderCatalog61;
$('projectCoverFile61').onchange=async e=>{let file=e.target.files[0],id=coverTarget61;e.target.value='';coverTarget61=null;if(!file||!id)return;try{let cover=await coverFile61(file);await updateCatalogCover61(id,cover)}catch(error){projectMsg10(error.message)}};
$('projects10').onclick=()=>{projectMsg10('');$('projectsDialog10').showModal();drawCatalog10().catch(e=>projectMsg10(e.message))};
$('projectNew10').onclick=async()=>{try{if(!await canSwitch10())return;let name=await literPrompt('Название нового проекта','Новая игра');if(!name?.trim())return;let p={version:2,name:'main.ter',displayName:name.trim().slice(0,120),code:examples[$('projectExample18').value]??('# '+name.trim()+'\n\n'),active:'',scripts:[],assets:[],controls:[]},id=newId10();await library10.put({id,name:p.displayName,updated:Date.now(),project:p});await restoreProject(p);managedId10=id;dirty10=false;$('projectsDialog10').close();activateWork11('Код',false);code.focus({preventScroll:true})}catch(e){projectMsg10(e.message)}};
$('projectKeep10').onclick=async()=>{try{let name=await literPrompt('Название проекта',projectExtra10.displayName||filename.replace(/\.ter$/,''));if(!name?.trim())return;const generation=editGeneration10,draft=activeDraft35;let p=pack(),id=managedId10||newId10();p.displayName=name.trim().slice(0,120);await library10.put({id,name:p.displayName,updated:Date.now(),project:p});managedId10=id;rememberProjectIdentity60(p);projectExtra10.displayName=p.displayName;dirty10=generation!==editGeneration10;savedDraft35(draft,generation);await drawCatalog10();refreshTree10();projectMsg10('Сохранено.')}catch(e){projectMsg10(e.message)}};
$('projectImport10').onclick=()=>$('projectImportFile10').click();
$('projectImportFile10').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>128*1024*1024)throw Error('Файл больше 128 МБ');let p=validateProject10(JSON.parse(await f.text())),id=newId10(),name=(p.displayName||f.name.replace(/\.terproj$/i,'')).slice(0,120);p.displayName=name;p.gameDataId66=id;await library10.put({id,name,updated:Date.now(),project:p});await drawCatalog10();projectMsg10('Импортирована копия. Исходный файл не изменён.')}catch(err){projectMsg10(err.message)}finally{e.target.value=''}};
if(native10){
 $('projectFolder10').hidden=false;
 async function changeLibrary83(reset){
  if(managedId10&&dirty10)await saveManaged10();
  const result=await (reset?native10.libraryDefault():native10.libraryFolder());
  if(!result)return;
  managedId10=null;$('libraryPath83').textContent=result;await drawCatalog10()
 }
 $('projectFolder10').onclick=()=>changeLibrary83(false).catch(e=>projectMsg10(e.message));
 for(const key of ['folder83','defaultFolder83'])$(key).onclick=()=>changeLibrary83(key==='defaultFolder83').catch(e=>$('libraryPath83').textContent=e.message)
}
const portableSave10=$('projectSave').onclick;$('projectSave').onclick=()=>managedId10?saveManaged10().catch(e=>alert(e.message)):portableSave10();
// Commit a standalone script only after a successful read and confirmation.
// Importing modules into the current project is a separate action in the tree.
async function replaceScript79(source,name,prompt){
 return openExample96({version:2,name,code:source,scripts:[],assets:[],controls:[]},prompt)
}
async function openExample96(project,prompt){
 if(workspaceBusy12||projectBusy10)throw Error('Дождись завершения загрузки или сохранения');
 if(prompt&&!confirm(prompt))return;
 const generation=editGeneration10,identity=projectExtra10;
 if(activeDraft35)await flushDraft35();
 if(generation!==editGeneration10||identity!==projectExtra10||projectBusy10||workspaceBusy12)throw Error('Проект изменился. Повтори открытие.');
 clearTimeout(savePending10);
 await restoreProject(project);
 // A .ter file is not a persisted project. Retain recovery until a project save.
 changed();scriptList();refreshTree10()
}
$('new').onclick=()=>replaceScript79('# Новая игра\n\n','main.ter','Создать новый файл? Сохраните текущий код, если он нужен.').catch(e=>alert(e.message));
$('file').onchange=async e=>{
 const input=e.target,file=input.files[0];input.value='';if(!file)return;
 const generation=editGeneration10,identity=projectExtra10;
 try{
  const source=await file.text();
  if(generation!==editGeneration10||identity!==projectExtra10)throw Error('Проект изменился во время чтения. Открой файл ещё раз.');
  await replaceScript79(source,file.name,dirty10?'Открыть файл вместо текущего проекта? Несохранённые изменения могут быть потеряны.':null)
 }catch(error){alert(error.message)}
};
const lessons96=new Map();
{
 const node=$('lessons96');
 if(node){
  const group=document.createElement('optgroup');group.label='Учебные проекты';
  for(const [i,row] of JSON.parse(node.textContent).entries()){
   const key='@lesson/'+row.file;
   lessons96.set(key,row.project);
   group.append(new Option(String(i+1).padStart(2,'0')+' · '+row.title,key));
  }
  $('examples').options[0].after(group);
  node.remove();
 }
}
$('examples').onchange=async e=>{
 const name=e.target.value;e.target.value='';
 if(lessons96.has(name)){
  try{
   const copy=structuredClone(lessons96.get(name));
   await openExample96(copy,'Открыть учебную копию вместо текущего проекта? Сохраните изменения перед заменой.');
  }catch(error){alert(error.message)}
  return
 }
 if(!name||!Object.hasOwn(examples,name))return;
 try{await replaceScript79(examples[name],name+'.ter','Открыть пример вместо текущего проекта? Сохраните изменения перед заменой.')}catch(error){alert(error.message)}
};
window.addEventListener('beforeunload',e=>{
 if(!document.body.classList.contains('game-only')&&(dirty10||projectBusy10)){e.preventDefault();e.returnValue=''}
});
const paint=$('paint10'),pc10=paint.getContext('2d',{willReadFrequently:true});let paintUndoStack10=[],paintRedoStack10=[],paintDrag10=null;
function bitmap43(width,height,source){
 const cv=document.createElement('canvas');cv.width=width;cv.height=height;
 if(source){const ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(source,0,0,width,height)}
 return cv;
}
let palette43=[];
let layers43=[{name:'Основа',visible:true,opacity:1,bitmap:bitmap43(paint.width,paint.height)}],activeLayer43=0,filter43='нет',rawDirty43=true,editSerial43=0;
function layerCtx43(){return layers43[activeLayer43].bitmap.getContext('2d',{willReadFrequently:true})}
function composePaint43(){
 if(!rawDirty43)return;rawDirty43=false;drawPaintGrid43();
 pc10.clearRect(0,0,paint.width,paint.height);
 for(const layer of layers43)if(layer.visible&&layer.opacity>0){pc10.globalAlpha=layer.opacity;pc10.globalCompositeOperation=layer.blend||'source-over';pc10.drawImage(layer.bitmap,0,0)}
 pc10.globalAlpha=1;pc10.globalCompositeOperation='source-over';
 if(filter43==='нет')return;
 const image=pc10.getImageData(0,0,paint.width,paint.height),p=image.data;
 const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 for(let i=0;i<p.length;i+=4){
  if(filter43==='серый'){const l=Math.round(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2]);p[i]=p[i+1]=p[i+2]=l;continue}
  const pix=i/4,d=filter43==='дизеринг'?(bayer[(Math.floor(pix/paint.width)%4)*4+(pix%paint.width)%4]-7.5)*2:0;
  const levels=filter43==='дизеринг'?7:31;
  for(let c=0;c<3;c++)p[i+c]=Math.max(0,Math.min(levels,Math.round((p[i+c]+d)*levels/255)))*255/levels;
 }
 pc10.putImageData(image,0,0);
}
function layerControls43(){
 const swatches=$('swatches43');swatches.replaceChildren();for(const hex of palette43){
  const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',hex);b.title=hex;
  Object.assign(b.style,{background:hex,width:'1.5em',height:'1.5em'});b.onclick=()=>{$('paintColor10').value=hex};swatches.append(b)
 }
 const select=$('layerList43');select.replaceChildren();
 for(const [index,layer] of layers43.entries())select.add(new Option(layer.name+(layer.visible?'':' · скрыт'),String(index)));
 select.value=String(activeLayer43);const active=layers43[activeLayer43];
 $('layerName43').value=active.name;$('layerOpacity43').value=String(active.opacity);$('layerVisible43').checked=active.visible;$('layerBlend43').value=active.blend||'source-over';
 $('layerRemove43').disabled=layers43.length===1;$('layerUp43').disabled=activeLayer43===layers43.length-1;$('layerDown43').disabled=!activeLayer43;$('paintFilter43').value=filter43;
}
function paintSnapshot10(){return {w:paint.width,h:paint.height,layers:layers43.map(l=>({...l})),active:activeLayer43,filter:filter43,palette:palette43.slice()}}
function rememberSnapshot43(snapshot){
 paintUndoStack10.push(snapshot);paintRedoStack10=[];
 let bytes=0;const seen=new Set();
 for(let i=paintUndoStack10.length-1;i>=0;i--){
  for(const l of paintUndoStack10[i].layers)if(!seen.has(l.bitmap)){seen.add(l.bitmap);bytes+=l.bitmap.width*l.bitmap.height*4}
  if(bytes>48*1024*1024||paintUndoStack10.length-i>40){paintUndoStack10.splice(0,i+1);break}
 }
 rawDirty43=true;
}
function paintRemember10(copyPixels=true){
 editSerial43++;rememberSnapshot43(paintSnapshot10());if(copyPixels){const l=layers43[activeLayer43];l.bitmap=bitmap43(paint.width,paint.height,l.bitmap)}
}
function paintRestore10(s){
 region43=null;displayRegion43();palette43=s.palette?.slice()||[];paint.width=s.w;paint.height=s.h;layers43=s.layers.map(l=>({...l}));activeLayer43=s.active;filter43=s.filter;
 $('paintSize10').value=String(s.w);rawDirty43=true;composePaint43();layerControls43();paintView43();
}
function paintHistory10(redo){
 const a=redo?paintRedoStack10:paintUndoStack10,b=redo?paintUndoStack10:paintRedoStack10;
 if(!a.length)return;editSerial43++;b.push(paintSnapshot10());paintRestore10(a.pop());
}
function changeLayers43(fn){paintRemember10(false);fn();layerControls43();composePaint43();paintView43()}
$('layerAdd43').onclick=()=>{if(layers43.length>=16){$('paintMsg10').textContent='До 16 слоёв на текстуру';return}
 changeLayers43(()=>{activeLayer43=layers43.length;layers43.push({name:'Слой '+(activeLayer43+1),visible:true,opacity:1,bitmap:bitmap43(paint.width,paint.height)})})};
$('layerRemove43').onclick=()=>{if(layers43.length>1)changeLayers43(()=>{layers43.splice(activeLayer43,1);activeLayer43=Math.min(activeLayer43,layers43.length-1)})};
function moveLayer43(n){const to=activeLayer43+n;if(to<0||to>=layers43.length)return;changeLayers43(()=>{[layers43[activeLayer43],layers43[to]]=[layers43[to],layers43[activeLayer43]];activeLayer43=to})}
$('layerUp43').onclick=()=>moveLayer43(1);$('layerDown43').onclick=()=>moveLayer43(-1);
$('layerList43').onchange=()=>{activeLayer43=Number($('layerList43').value);layerControls43()};
$('layerOpacity43').onchange=()=>{const n=$('layerOpacity43').valueAsNumber;if(n>=0&&n<=1)changeLayers43(()=>{layers43[activeLayer43].opacity=n});else layerControls43()};
$('layerBlend43').onchange=()=>changeLayers43(()=>{layers43[activeLayer43].blend=$('layerBlend43').value});
$('layerVisible43').onchange=()=>changeLayers43(()=>{layers43[activeLayer43].visible=$('layerVisible43').checked});
$('layerName43').onchange=()=>{const name=$('layerName43').value.trim();if(name&&name.length<=160)changeLayers43(()=>{layers43[activeLayer43].name=name});else layerControls43()};
$('paintFilter43').onchange=()=>changeLayers43(()=>{filter43=$('paintFilter43').value});
$('addColor43').onclick=()=>{const c=$('paintColor10').value;if(!palette43.includes(c)&&palette43.length<64)changeLayers43(()=>palette43.push(c))};
$('delColor43').onclick=()=>{const i=palette43.indexOf($('paintColor10').value);if(i>=0)changeLayers43(()=>palette43.splice(i,1))};
function serializePaint43(){
 if(!palette43.length&&layers43.length===1&&filter43==='нет'&&layers43[0].visible&&layers43[0].opacity===1&&(!layers43[0].blend||layers43[0].blend==='source-over')&&layers43[0].name==='Основа')return undefined;
 return {version:1,w:paint.width,h:paint.height,filter:filter43,palette:palette43.slice(),active:activeLayer43,layers:layers43.map(({name,visible,opacity,blend,bitmap})=>({name,visible,opacity,blend,png:bitmap.toDataURL('image/png')}))};
}
layerControls43();


function paintPoint10(e){
 const r=paint.getBoundingClientRect(),w=paint.clientWidth,h=paint.clientHeight;
 const scale=Math.min(w/paint.width,h/paint.height);
 const x=(e.clientX-r.left-paint.clientLeft-(w-paint.width*scale)/2)/scale;
 const y=(e.clientY-r.top-paint.clientTop-(h-paint.height*scale)/2)/scale;
 return [Math.max(0,Math.min(paint.width-1,Math.floor(x))),Math.max(0,Math.min(paint.height-1,Math.floor(y)))];
}
function paintPixel10(x,y){
 const brush=layerCtx43();rawDirty43=true;
 const size=Math.max(1,Math.min(16,Number($('paintBrush10').value)||1)),p=Math.floor(size/2),wrap=$('paintTile43').checked;
 const xs=[x-p],ys=[y-p];
 if(wrap){if(x-p<0)xs.push(x-p+paint.width);if(x-p+size>paint.width)xs.push(x-p-paint.width);if(y-p<0)ys.push(y-p+paint.height);if(y-p+size>paint.height)ys.push(y-p-paint.height)}
 brush.fillStyle=$('paintColor10').value;for(const ix of xs)for(const iy of ys){
  if($('paintTool10').value==='erase')brush.clearRect(ix,iy,size,size);else brush.fillRect(ix,iy,size,size);
 }
 paintView43();
}
function paintFill10(x,y){const brush=layerCtx43();rawDirty43=true;let image=brush.getImageData(0,0,paint.width,paint.height),a=image.data,w=paint.width,h=paint.height,n=(y*w+x)*4,old=Array.from(a.slice(n,n+4)),c=$('paintColor10').value,rgb=[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16),255];if(old.every((v,i)=>v===rgb[i]))return;let stack=[y*w+x],seen=new Uint8Array(w*h),wrap=$('paintTile43').checked;while(stack.length){let i=stack.pop();if(seen[i])continue;seen[i]=1;let p=i*4;if(!old.every((v,j)=>a[p+j]===v))continue;a.set(rgb,p);let xx=i%w,yy=Math.floor(i/w);if(xx>0)stack.push(i-1);else if(wrap)stack.push(i+w-1);if(xx<w-1)stack.push(i+1);else if(wrap)stack.push(i-w+1);if(yy>0)stack.push(i-w);else if(wrap)stack.push(i+(h-1)*w);if(yy<h-1)stack.push(i+w);else if(wrap)stack.push(xx)}brush.putImageData(image,0,0);composePaint43();paintView43()}
let region43=null,regionGesture43=null,regionClip43=null;
function area43(x,y,w,h){
 const left=Math.max(0,x),top=Math.max(0,y),right=Math.min(paint.width,x+w),bottom=Math.min(paint.height,y+h);
 return right>left&&bottom>top?{x:left,y:top,w:right-left,h:bottom-top}:null;
}
function displayRegion43(){
 const mark=$('paintRegion43');if(!region43){mark.hidden=true;return}
 const r=region43,scale=Math.min(paint.clientWidth/paint.width,paint.clientHeight/paint.height);
 Object.assign(mark.style,{left:(paint.offsetLeft+paint.clientLeft+(paint.clientWidth-paint.width*scale)/2+r.x*scale)+'px',top:(paint.offsetTop+paint.clientTop+(paint.clientHeight-paint.height*scale)/2+r.y*scale)+'px',width:r.w*scale+'px',height:r.h*scale+'px'});mark.hidden=false;
}
function pixelsRegion43(r){
 const c=bitmap43(r.w,r.h);c.getContext('2d').drawImage(layers43[activeLayer43].bitmap,r.x,r.y,r.w,r.h,0,0,r.w,r.h);return c;
}
function updateRegion43(action){
 if(action==='paste'&&!regionClip43||action!=='paste'&&!region43)return;
 const r=region43||{x:0,y:0};
 if(action==='copy'){regionClip43=pixelsRegion43(r);return}
 const source=action==='paste'?regionClip43:pixelsRegion43(r);
 paintRemember10();const ctx=layerCtx43();ctx.save();ctx.imageSmoothingEnabled=false;
 if(action!=='paste')ctx.clearRect(r.x,r.y,r.w,r.h);
 ctx.translate(r.x,r.y);let w=source.width,h=source.height;
 if(action==='turn'){ctx.translate(h,0);ctx.rotate(Math.PI/2);[w,h]=[h,w]}
 if(action==='flipX'){ctx.translate(w,0);ctx.scale(-1,1)}if(action==='flipY'){ctx.translate(0,h);ctx.scale(1,-1)}
 ctx.drawImage(source,0,0);ctx.restore();region43=area43(r.x,r.y,w,h);displayRegion43();composePaint43();paintView43();
}
for(const b of document.querySelectorAll('[data-region43]'))b.onclick=()=>updateRegion43(b.dataset.region43);
function shape43(tool,x0,y0,x1,y1){
 const line=(x,y,X,Y)=>{const steps=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
  for(let i=0;i<=steps;i++)paintPixel10(Math.round(x+(X-x)*i/steps),Math.round(y+(Y-y)*i/steps))};
 if(tool==='line'){line(x0,y0,x1,y1);return}
 if(tool==='rect'){line(x0,y0,x1,y0);line(x1,y0,x1,y1);line(x1,y1,x0,y1);line(x0,y1,x0,y0);return}
 const rx=Math.abs(x1-x0)/2,ry=Math.abs(y1-y0)/2,cx=(x0+x1)/2,cy=(y0+y1)/2;
 if(rx===0||ry===0){line(x0,y0,x1,y1);return}
 const steps=Math.ceil(2*Math.PI*Math.max(rx,ry));let last=[Math.round(cx+rx),Math.round(cy)];
 for(let i=1;i<=steps;i++){const a=i*2*Math.PI/steps,next=[Math.round(cx+rx*Math.cos(a)),Math.round(cy+ry*Math.sin(a))];line(...last,...next);last=next}
}
function renderRegionGesture43(x,y){
 const g=regionGesture43;
 if(g.tool==='select'){region43=area43(Math.min(x,g.x),Math.min(y,g.y),Math.abs(x-g.x)+1,Math.abs(y-g.y)+1);displayRegion43();return}
 const ctx=layerCtx43();ctx.clearRect(0,0,paint.width,paint.height);ctx.drawImage(g.original,0,0);rawDirty43=true;
 if(g.tool==='move'){
  const r=g.region,xx=Math.max(0,Math.min(paint.width-r.w,r.x+x-g.x)),yy=Math.max(0,Math.min(paint.height-r.h,r.y+y-g.y));
  ctx.clearRect(r.x,r.y,r.w,r.h);ctx.drawImage(g.pixels,xx,yy);region43=area43(xx,yy,r.w,r.h);displayRegion43();
 }else shape43(g.tool,g.x,g.y,x,y);
 composePaint43();paintView43();
}
function beginRegion43(e,x,y,tool){
 if(tool==='move'&&(!region43||x<region43.x||y<region43.y||x>=region43.x+region43.w||y>=region43.y+region43.h))return;
 const g={id:e.pointerId,tool,x,y,region:region43};
 if(tool!=='select'){
  if(tool==='move')g.pixels=pixelsRegion43(region43);
  g.original=layers43[activeLayer43].bitmap;g.before=paintSnapshot10();
  layers43[activeLayer43].bitmap=bitmap43(paint.width,paint.height,g.original);editSerial43++;
 }
 regionGesture43=g;paint.setPointerCapture(e.pointerId);renderRegionGesture43(x,y);
}
function endRegion43(cancel){
 const g=regionGesture43;if(!g)return;regionGesture43=null;
 if(cancel){if(g.before)paintRestore10(g.before);region43=g.region}
 else if(g.before)rememberSnapshot43(g.before);
 displayRegion43();composePaint43();paintView43();
}
function drawPaintGrid43(){
 const g=$('paintGrid43'),sc=Math.min(paint.clientWidth/paint.width,paint.clientHeight/paint.height);
 g.hidden=!$('pxGrid43').checked||sc<3;if(g.hidden)return;
 Object.assign(g.style,{left:(paint.offsetLeft+paint.clientLeft+(paint.clientWidth-sc*paint.width)/2)+'px',top:(paint.offsetTop+paint.clientTop+(paint.clientHeight-sc*paint.height)/2)+'px',width:(sc*paint.width)+'px',height:(sc*paint.height)+'px',backgroundImage:'linear-gradient(to right,#5558 1px,transparent 1px),linear-gradient(to bottom,#5558 1px,transparent 1px)',backgroundSize:sc+'px '+sc+'px'});
}
$('pxGrid43').onchange=drawPaintGrid43;new ResizeObserver(()=>{displayRegion43();drawPaintGrid43()}).observe(paint);


paint.onpointerdown=e=>{e.preventDefault();let [x,y]=paintPoint10(e),tool=$('paintTool10').value;if(['line','rect','ellipse','select','move'].includes(tool)){beginRegion43(e,x,y,tool);return}if(tool==='pick'){let q=pc10.getImageData(x,y,1,1).data;$('paintColor10').value='#'+Array.from(q.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');return}paintRemember10();if(tool==='fill'){paintFill10(x,y);return}paint.setPointerCapture(e.pointerId);paintDrag10={id:e.pointerId,x,y};paintPixel10(x,y)};
paint.onpointermove=e=>{if(regionGesture43?.id===e.pointerId){renderRegionGesture43(...paintPoint10(e));return}if(paintDrag10?.id!==e.pointerId)return;let [x,y]=paintPoint10(e),dx=x-paintDrag10.x,dy=y-paintDrag10.y,n=Math.max(Math.abs(dx),Math.abs(dy),1);for(let i=1;i<=n;i++)paintPixel10(Math.round(paintDrag10.x+dx*i/n),Math.round(paintDrag10.y+dy*i/n));Object.assign(paintDrag10,{x,y})};paint.onpointerup=e=>{if(regionGesture43?.id===e.pointerId)endRegion43(false);paintDrag10=null;composePaint43()};
paint.onpointercancel=paint.onlostpointercapture=e=>{if(regionGesture43?.id===e.pointerId)endRegion43(true);paintDrag10=null;composePaint43()};
$('paintNew10').onclick=()=>{paintRemember10();const size=Number($('paintSize10').value)||64;paintRestore10({w:size,h:size,layers:[{name:'Основа',visible:true,opacity:1,bitmap:bitmap43(size,size)}],active:0,filter:'нет'});$('paintMsg10').textContent='Новый прозрачный холст'};
$('paintUndo10').onclick=()=>paintHistory10(false);$('paintRedo10').onclick=()=>paintHistory10(true);
async function loadPaint10(a){
 if(!a||a.kind!=='image')throw Error('Выбери текстуру');
 const ticket=++editSerial43,project=projectExtra10,doc=a.paintDocument;
 const factor=Math.min(1,512/Math.max(a.image.width,a.image.height)),w=Math.max(1,Math.round(a.image.width*factor)),h=Math.max(1,Math.round(a.image.height*factor));
 let layers=[{name:'Основа',visible:true,opacity:1,bitmap:bitmap43(w,h,a.image)}];
 if(doc){
  validatePaint43(doc);if(doc.w!==w||doc.h!==h)throw Error('Размер слоёв отличается от PNG');
  layers=await Promise.all(doc.layers.map(async layer=>{const image=await LiterProjectCodec.decodeRaster(layer.png);return {name:layer.name,visible:layer.visible,opacity:layer.opacity,blend:layer.blend,bitmap:bitmap43(w,h,image)}}));
 }
 if(ticket!==editSerial43||project!==projectExtra10)return;
 paintRemember10(false);paintRestore10({w,h,layers,active:doc?.active??0,filter:doc?.filter??'нет',palette:doc?.palette});$('paintName10').value=a.name;
}
const uvCanvas43=$('uvModel43'),atlas43=$('uvAtlas43'),tiles43=$('uvTiles43');
let uvEngine43=null,modelSource43=null,modelDraft43=null,islands43=[],faces43=[],chart43=-1,uvYaw43=0,uvPitch43=0,uvGesture43=null,uvPending43=0;
let uvChanged43=false,uvUndo43=[],uvRedo43=[],uvSerial43=0;
const frame43={image:paint,revision:0};
function readFaces43(source){
 const faces=[];let vertexCount=0;
 for(const line of source.split(/\r?\n/)){
  const [kind,...parts]=line.split('#',1)[0].trim().split(/\s+/);
  if(kind==='v')vertexCount++;
  if(kind==='f'){
   const corners=parts.map(p=>{const n=Number(p.split('/')[0]);return n<0?vertexCount+n+1:n});
   for(let i=1;i+1<corners.length;i++)faces.push([corners[0],corners[i],corners[i+1]]);
  }
 }
 return faces;
}
function charts43(faces,triangles){
 const parents=faces.map((_,i)=>i),edges=new Map();
 function root(i){while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i}
 for(let i=0;i<faces.length;i++){
  const corners=faces[i].map((p,j)=>p+'@'+triangles[i].uv[j].join(','));
  for(let j=0;j<3;j++){
   const key=[corners[j],corners[(j+1)%3]].sort().join('|');
   if(edges.has(key))parents[root(i)]=root(edges.get(key));else edges.set(key,i);
  }
 }
 const groups=new Map();for(let i=0;i<faces.length;i++){const k=root(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)}
 return [...groups.values()];
}
function emitOBJ43(source,triangles){
 let index=0;
 return source.split(/\r?\n/).map(line=>{
  const [kind,...corners]=line.split('#',1)[0].trim().split(/\s+/);
  if(kind!=='f')return line;
  const out=[];
  for(let i=1;i+1<corners.length;i++){
   const uv=triangles[index++].uv;
   for(const p of uv)out.push('vt '+p.join(' '));
   const face=[corners[0],corners[i],corners[i+1]].map((corner,j)=>{const [v,,n]=corner.split('/');return v+'/'+(j-3)+(n?'/'+n:'')});
   out.push('f '+face.join(' '));
  }
  return out.join('\n');
 }).join('\n');
}
function drawAtlas43(){
 const ctx=atlas43.getContext('2d'),w=atlas43.width,h=atlas43.height;
 ctx.clearRect(0,0,w,h);ctx.drawImage(paint,0,0,w,h);
 if(!modelDraft43)return;
 for(let k=0;k<islands43.length;k++){
  ctx.beginPath();for(const id of islands43[k]){
   const uv=modelDraft43.model.triangles[id].uv;ctx.moveTo(uv[0][0]*w,(1-uv[0][1])*h);
   for(let j=1;j<3;j++)ctx.lineTo(uv[j][0]*w,(1-uv[j][1])*h);ctx.closePath();
  }
  ctx.strokeStyle=k===chart43?'#b8f48e':'#67b3d5';ctx.lineWidth=k===chart43?2:1;ctx.stroke();
 }
}
function paintView43(){
 if(uvPending43)return;
 uvPending43=requestAnimationFrame(()=>{
  uvPending43=0;composePaint43();
  if(!uvCanvas43.isConnected||!$('textureDialog10').open)return;
  if(uvEngine43&&modelDraft43){frame43.revision++;uvEngine43.render();drawAtlas43()}
  if($('paintTile43').checked){const factor=96/Math.max(paint.width,paint.height),tw=Math.max(1,Math.round(paint.width*factor)),th=Math.max(1,Math.round(paint.height*factor));tiles43.width=tw*3;tiles43.height=th*3;const ctx=tiles43.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,tiles43.width,tiles43.height);
   for(let j=0;j<3;j++)for(let i=0;i<3;i++)ctx.drawImage(paint,0,0,paint.width,paint.height,i*tw,j*th,tw,th)}
 });
}
function chooseChart43(k){
 if(k<0||k>=islands43.length)return;chart43=k;$('uvChart43').value=String(k+1);drawAtlas43();
}
function loadModel43(){
 const source=LiterAssets.get($('uvAsset43').value);
 if(uvChanged43&&!confirm('Отменить несохранённые изменения UV?')){$('uvAsset43').value=modelSource43.name;return}
 uvSerial43++;uvChanged43=false;modelSource43=source?.kind==='model'?source:null;uvUndo43=[];uvRedo43=[];
 $('uvWork43').hidden=!modelSource43;modelDraft43=null;
 if(!modelSource43){uvEngine43?.dispose();uvEngine43=null;return}
 faces43=readFaces43(source.data);
 modelDraft43={...source,model:{...source.model,triangles:source.model.triangles.map(tr=>({...tr,uv:tr.uv.map(p=>p.slice())}))}};
 islands43=charts43(faces43,modelDraft43.model.triangles);chart43=0;$('uvChart43').max=String(islands43.length);$('uvChart43').value='1';
 $('uvCount43').textContent='из '+islands43.length;$('uvName43').value=source.name.replace(/\.obj$/i,'')+'-uv.obj';
 startUV43();
}
function startUV43(){
 const source=modelSource43;uvEngine43??=makeEngine(uvCanvas43,$('uvHud43'),message=>{$('paintMsg10').textContent=message},{viewport:true,editorAsset43:name=>name===modelDraft43?.name?modelDraft43:null,editorFrame43:frame43});
 uvEngine43.reset();uvEngine43.api.ретро(320,0);uvEngine43.api.фон('#26302a');uvEngine43.api.туман(0);uvEngine43.api.свет(0);
 uvEngine43.api.модель('образец',source.name,0,0,0,2);
 uvYaw43=uvPitch43=0;orbitUV43();paintView43();
}
function orbitUV43(){
 if(!uvEngine43)return;
 const a=uvYaw43*Math.PI/180,b=uvPitch43*Math.PI/180,r=2.8;
 uvEngine43.api.камера(r*Math.sin(a)*Math.cos(b),r*Math.sin(b),-r*Math.cos(a)*Math.cos(b),-uvYaw43,-uvPitch43);
 paintView43();
}
function editedUV43(){
 uvSerial43++;modelDraft43={...modelDraft43};uvChanged43=true;paintView43();
}
function transformChart43(){
 const ids=islands43[chart43];if(!ids)return;
 const [du,dv,degrees,su,sv]=['uvU43','uvV43','uvAngle43','uvSU43','uvSV43'].map(id=>$(id).valueAsNumber);
 if(![du,dv,degrees,su,sv].every(Number.isFinite)||!su||!sv){$('paintMsg10').textContent='Проверьте смещение, угол и ненулевой масштаб';return}
 const triangles=modelDraft43.model.triangles,old=ids.map(i=>triangles[i].uv);
 let minU=Infinity,minV=Infinity,maxU=-Infinity,maxV=-Infinity;
 for(const uv of old)for(const [u,v] of uv){minU=Math.min(minU,u);minV=Math.min(minV,v);maxU=Math.max(maxU,u);maxV=Math.max(maxV,v)}
 const cu=(maxU+minU)/2,cv=(maxV+minV)/2,a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const next=old.map(uv=>uv.map(([u,v])=>{const x=(u-cu)*su,y=(v-cv)*sv;return [cu+du+x*c-y*s,cv+dv+x*s+y*c]}));
 if(!next.every(uv=>uv.every(p=>p.every(Number.isFinite)))){$('paintMsg10').textContent='Координаты UV вне диапазона';return}
 uvUndo43.push({ids,old,next});if(uvUndo43.length>16)uvUndo43.shift();uvRedo43=[];
 ids.forEach((id,i)=>{triangles[id].uv=next[i]});editedUV43();
}
function chartHistory43(redo){
 const from=redo?uvRedo43:uvUndo43,to=redo?uvUndo43:uvRedo43,q=from.pop();if(!q)return;
 q.ids.forEach((id,i)=>{modelDraft43.model.triangles[id].uv=(redo?q.next:q.old)[i]});to.push(q);editedUV43();
}
function brushUV43(x,y,last){
 const r=uvCanvas43.getBoundingClientRect();
 if(x<r.left||x>=r.right||y<r.top||y>=r.bottom)return null;
 const hit=uvEngine43.api.луч_экрана((x-r.left)/r.width*100,(y-r.top)/r.height*100,20,{твердые:false});
 if(!hit)return null;
 if($('uvMode43').value==='island'){chooseChart43(islands43.findIndex(ids=>ids.includes(hit.треугольник)));return null}
 const px=Math.max(0,Math.min(paint.width-1,Math.floor(hit.uv[0]*paint.width))),py=Math.max(0,Math.min(paint.height-1,Math.floor((1-hit.uv[1])*paint.height)));
 const tool=$('paintTool10').value;
 if(tool==='pick'){const p=pc10.getImageData(px,py,1,1).data;$('paintColor10').value='#'+[...p.slice(0,3)].map(c=>c.toString(16).padStart(2,'0')).join('');return null}
 if(!['brush','erase','fill'].includes(tool)){$('paintMsg10').textContent='Для работы на модели выберите кисть, ластик, заливку или пипетку';return null}
 if(!uvGesture43.wrote){paintRemember10();uvGesture43.wrote=true}
 if(tool==='fill'){paintFill10(px,py);return null}
 const [ax,ay]=last?.face===hit.треугольник?[last.x,last.y]:[px,py],n=Math.max(1,Math.abs(px-ax),Math.abs(py-ay));
 for(let i=1;i<=n;i++)paintPixel10(Math.round(ax+(px-ax)*i/n),Math.round(ay+(py-ay)*i/n));
 return {face:hit.треугольник,x:px,y:py};
}
uvCanvas43.onpointerdown=e=>{
 if(!modelDraft43||uvGesture43)return;e.preventDefault();uvCanvas43.setPointerCapture(e.pointerId);
 uvGesture43={id:e.pointerId,orbit:e.button!==0||e.shiftKey,x:e.clientX,y:e.clientY,last:null,wrote:false};
 if(!uvGesture43.orbit)uvGesture43.last=brushUV43(e.clientX,e.clientY,null);paintView43();
};
uvCanvas43.onpointermove=e=>{
 const g=uvGesture43;if(!g||e.pointerId!==g.id)return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(g.orbit){uvYaw43+=dx*.5;uvPitch43=Math.max(-85,Math.min(85,uvPitch43+dy*.5));orbitUV43()}
 else if($('uvMode43').value==='paint'&&!['fill','pick'].includes($('paintTool10').value)){
  const steps=Math.max(1,Math.min(48,Math.ceil(Math.hypot(dx,dy)/3)));
  for(let i=1;i<=steps;i++)g.last=brushUV43(g.x+dx*i/steps,g.y+dy*i/steps,g.last);paintView43();
 }
 g.x=e.clientX;g.y=e.clientY;
};
uvCanvas43.onpointerup=uvCanvas43.onpointercancel=uvCanvas43.onlostpointercapture=()=>{uvGesture43=null;composePaint43()};
uvCanvas43.oncontextmenu=e=>e.preventDefault();
atlas43.onclick=e=>{
 if(!modelDraft43)return;
 const box=atlas43.getBoundingClientRect(),p=[(e.clientX-box.left)/box.width,1-(e.clientY-box.top)/box.height];
 const side=(a,b)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 for(let i=0;i<islands43.length;i++)for(const id of islands43[i]){
  const v=modelDraft43.model.triangles[id].uv,edges=v.map((a,j)=>side(a,v[(j+1)%3]));
  if(Math.max(...edges)-Math.min(...edges)>1e-10&&(edges.every(n=>n>=0)||edges.every(n=>n<=0))){chooseChart43(i);return}
 }
};
$('uvAsset43').onchange=loadModel43;$('uvChart43').onchange=()=>chooseChart43($('uvChart43').valueAsNumber-1);
$('uvApply43').onclick=transformChart43;$('uvUndo43').onclick=()=>chartHistory43(false);$('uvRedo43').onclick=()=>chartHistory43(true);
$('paintTile43').onchange=()=>{tiles43.hidden=!$('paintTile43').checked;paintView43()};
$('uvSave43').onclick=async()=>{
 try{
  if(!modelSource43||!modelDraft43)return;
  let name=$('uvName43').value.trim(),texture=$('paintName10').value.trim();if(!name||!texture)throw Error('Нужны имена модели и текстуры');
  if(!name.toLowerCase().endsWith('.obj'))name+='.obj';if(!texture.toLowerCase().endsWith('.png'))texture+='.png';
  const previousModel=LiterAssets.get(name),previousTexture=LiterAssets.get(texture);
  if((previousModel||previousTexture)&&!confirm('Сохранить модель и текстуру с заменой существующих одноимённых ресурсов?'))return;
  composePaint43();const paintTicket=editSerial43,uvTicket=uvSerial43,paintDocument=serializePaint43(),source=modelSource43,project=projectExtra10,geometry=emitOBJ43(source.data,modelDraft43.model.triangles);
  const [model,img]=await Promise.all([decodeAsset(name,'model',geometry),decodeAsset(texture,'image',paint.toDataURL('image/png'))]);
  if(paintTicket!==editSerial43||uvTicket!==uvSerial43||project!==projectExtra10||modelSource43!==source||LiterAssets.get(name)!==previousModel||LiterAssets.get(texture)!==previousTexture)throw Error('Проект или ресурсы изменились во время сохранения');
  if(source.rig)model.rig=structuredClone(source.rig);if(source.materials48)model.materials48=structuredClone(source.materials48);img.paintDocument=paintDocument;model.texture=texture;reviseAssets82('Роспись '+name,[model,img]);
  uvChanged43=false;refreshClips43();$('paintMsg10').textContent='Сохранены '+name+' и '+texture;
 }catch(e){$('paintMsg10').textContent=e.message}
};
function refreshUVAssets43(){
 const select=$('uvAsset43'),same=modelSource43&&LiterAssets.get(modelSource43.name)===modelSource43;
 select.replaceChildren(new Option('Без модели',''));for(const a of LiterAssets.values())if(a.kind==='model')select.add(new Option(a.name,a.name));
 if(same){select.value=modelSource43.name;if(!uvEngine43)startUV43()}else{uvChanged43=false;select.value='';loadModel43()}
 paintView43();
}
$('textureDialog10').addEventListener('close',()=>{if(uvEngine43){uvEngine43.dispose();uvEngine43=null}});


let clipEditor43={frames:[]},clipRun43=0,clipProject43=null;
function stopClip43(){
 cancelAnimationFrame(clipRun43);clipRun43=0;$('clipPlay43').textContent='Предпросмотр';
}
function paintClipFrame43(index){
 const a=LiterAssets.get(clipEditor43.frames[index]),canvas=$('clipPreview43'),ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);if(a?.image){const k=Math.min(canvas.width/a.image.width,canvas.height/a.image.height),w=a.image.width*k,h=a.image.height*k;
 ctx.imageSmoothingEnabled=false;ctx.drawImage(a.image,(canvas.width-w)/2,(canvas.height-h)/2,w,h)}
}
function clipFrames43(index=0){
 stopClip43();const list=$('clipFrames43');list.replaceChildren();
 clipEditor43.frames.forEach((name,i)=>list.add(new Option((i+1)+'. '+name,String(i))));
 list.selectedIndex=Math.min(Math.max(index,0),list.options.length-1);paintClipFrame43(list.selectedIndex);
}
function selectClip43(name){
 const entry=projectExtra10.textureClips?.find(c=>c.name===name);
 clipEditor43={name:entry?.name||'',frames:entry?.frames.slice()||[]};$('clipName43').value=clipEditor43.name||'Анимация';$('clipFPS43').value=entry?.fps??8;$('clipLoop43').checked=entry?.loop??true;
 clipFrames43();
}
function refreshClips43(name){
 const select=$('clipList43');select.replaceChildren(new Option('Новый клип',''));
 for(const entry of projectExtra10.textureClips||[])select.add(new Option(entry.name,entry.name));
 const same=clipProject43===projectExtra10;clipProject43=projectExtra10;select.value=name??(same?clipEditor43.name||'':'');
 if(name!==undefined||!same)selectClip43(select.value);
 const files=$('clipImage43'),previous=files.value;files.replaceChildren();
 for(const a of LiterAssets.values())if(a.kind==='image')files.add(new Option(a.name,a.name));if(LiterAssets.get(previous)?.kind==='image')files.value=previous;
}
$('clipList43').onchange=()=>selectClip43($('clipList43').value);
$('clipFrames43').onchange=()=>{stopClip43();paintClipFrame43($('clipFrames43').selectedIndex)};
$('clipAdd43').onclick=()=>{const file=$('clipImage43').value;if(file&&clipEditor43.frames.length<120){clipEditor43.frames.push(file);clipFrames43(clipEditor43.frames.length-1)}};
$('clipRemove43').onclick=()=>{const i=$('clipFrames43').selectedIndex;if(i>=0){clipEditor43.frames.splice(i,1);clipFrames43(i)}};
function reorderClip43(d){const i=$('clipFrames43').selectedIndex,j=i+d,a=clipEditor43.frames;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];clipFrames43(j)}
$('clipPrev43').onclick=()=>reorderClip43(-1);$('clipNext43').onclick=()=>reorderClip43(1);
$('clipPlay43').onclick=()=>{
 if(clipRun43){stopClip43();return}
 const fps=$('clipFPS43').valueAsNumber,total=clipEditor43.frames.length;if(!total||!(fps>=.1&&fps<=60))return;
 const start=performance.now();let previous=-1;$('clipPlay43').textContent='Остановить';
 function tick(t){if(!$('textureDialog10').open||clipProject43!==projectExtra10){stopClip43();return}
  const n=Math.floor((t-start)*fps/1000),i=$('clipLoop43').checked?n%total:Math.min(n,total-1);
  if(i!==previous){$('clipFrames43').selectedIndex=i;paintClipFrame43(i);previous=i}
  if(n>=total&&!$('clipLoop43').checked)stopClip43();else clipRun43=requestAnimationFrame(tick);
 }
 clipRun43=requestAnimationFrame(tick);
};
$('clipSave43').onclick=()=>{
 try{
  const name=$('clipName43').value.trim(),existing=projectExtra10.textureClips||[];
  if(existing.some(c=>c.name===name&&name!==clipEditor43.name))throw Error('Имя клипа занято');
  const next=existing.filter(c=>c.name!==clipEditor43.name).concat({name,fps:$('clipFPS43').valueAsNumber,loop:$('clipLoop43').checked,frames:clipEditor43.frames.slice()});
  validateClips43(next,LiterAssets);projectExtra10.textureClips=next;changed();refreshClips43(name);$('paintMsg10').textContent='Клип сохранён: '+name;
 }catch(e){$('paintMsg10').textContent=e.message}
};
$('textureDialog10').addEventListener('close',stopClip43);


const particlePresets44={
 'Дым':{форма:'диск',область:[.5,0,.5],поток:28,жизнь:3,скорость:.55,конус:15,гравитация:-.15,сопротивление:.3,размер:.18,цвет:[[0,'#8a8987'],[1,'#393c3e']],масштаб:[[0,.7],[1,3]],альфа:[[0,.55],[.5,.35],[1,0]]},
 'Искры':{поток:0,всплеск:45,жизнь:1.5,скорость:4,конус:70,гравитация:4,сопротивление:.15,столкновения:true,размер:.065,наложение:'сложение',цвет:[[0,'#fff0ad'],[.6,'#ff8230'],[1,'#b62222']],масштаб:[[0,1],[1,.25]]},
 'Магия':{форма:'сфера',область:[1,1,1],поток:36,жизнь:2,скорость:1,конус:180,гравитация:-.1,локально:true,наложение:'сложение',цвет:[[0,'#c2a0ff'],[1,'#4a52d8']],масштаб:[[0,.25],[.45,1.5],[1,.1]]},
 'Огонь':{форма:'диск',область:[.5,0,.5],поток:65,жизнь:1.2,скорость:1.2,конус:20,гравитация:-.4,размер:.25,наложение:'сложение',цвет:[[0,'#fff2a0'],[.5,'#f87516'],[1,'#cf1810']],масштаб:[[0,1],[1,.25]]},
 'Дождь':{форма:'коробка',область:[4,0,4],поток:80,жизнь:1.5,скорость:5,направление:[0,-1,0],конус:5,гравитация:3,размер:.035,цвет:[[0,'#a3cbe8'],[1,'#779bc2']],столкновения:true,упругость:0},
 'Снег':{форма:'коробка',область:[4,0,4],поток:32,жизнь:5,скорость:.5,направление:[0,-1,0],конус:35,гравитация:.15,размер:.085,цвет:[[0,'#ffffff'],[1,'#c2dbe2']],альфа:[[0,1],[.9,1],[1,0]]},
 'Пыль':{форма:'диск',область:[2,0,2],поток:18,жизнь:1.7,скорость:.5,конус:80,гравитация:.2,размер:.14,цвет:[[0,'#a59572'],[1,'#66604f']],масштаб:[[0,.7],[1,1.8]],альфа:[[0,.6],[1,0]]},
 'Взрыв':{форма:'сфера',область:[.2,.2,.2],поток:0,всплеск:100,жизнь:1.3,скорость:6,конус:180,гравитация:2,размер:.14,наложение:'сложение',цвет:[[0,'#ffffff'],[.5,'#ff7425'],[1,'#6c342b']],масштаб:[[0,.5],[.4,1.7],[1,.2]]}
};
let effectDraft44=structuredClone(particleDefaults44),effectProject44=null,effectPreview44=null,previewTick44=0,previewPlaying44=false,previewDirty44=false,previewTime44=0,previewCarry44=0,previewName44='';
const effectFields44=$('effectFields44'),effectCurves44=$('effectCurves44');
let effectPreviewCanvas44=$('effectCanvas44'),fallback85=false;
function releasePreview85(){
 cancelAnimationFrame(previewTick44);previewTick44=0;
 const old=effectPreview44,canvas=effectPreviewCanvas44;
 effectPreview44=null;
 // dispose() deliberately loses WebGL. A canvas retains that context for its lifetime.
 // Replace the surface before disposal and detach the old engine's overlay too.
 const next=canvas.cloneNode(false);next.width=320;next.height=240;
 effectPreviewCanvas44=next;
 canvas.parentElement.replaceChildren(next,$('effectHud44'));
 $('effectStats44').textContent='';$('previewMode85').textContent='';
 old?.dispose()
}
function recoverPreview85(canvas,error){
 if(canvas!==effectPreviewCanvas44||!$('particleDialog44').open)return;
 const paused=!previewPlaying44;
 releasePreview85();
 if(fallback85||$('previewDevice85').value==='cpu'){
  $('effectMessage44').textContent='Предпросмотр недоступен. Нажмите «Перезапустить». '+(error?.message||'Потерян контекст Canvas');
  return
 }
 fallback85=true;restartEffectPreview44();if(paused&&effectPreview44)pausePreview44()
}
function startPreview85(){
 const canvas=effectPreviewCanvas44;
 const lost=e=>{if(canvas===effectPreviewCanvas44){e.preventDefault();recoverPreview85(canvas)}};
 canvas.addEventListener('webglcontextlost',lost,{once:true});
 canvas.addEventListener('contextlost',lost,{once:true});
 const cpu=fallback85||$('previewDevice85').value==='cpu';
 const engine=makeEngine(canvas,$('effectHud44'),message=>{$('effectMessage44').textContent=message},
  {viewport:true,forceCPU:cpu,softwareSurface85:cpu,targetSize41:{width:320,height:240}});
 $('previewMode85').textContent=engine.metrics().режим+(fallback85?' · резерв':'');
 return engine
}
const fieldLabels44={форма:'Форма',геометрия:'Геометрия',область:'Размер области X/Y/Z',поток:'Частиц/сек',всплеск:'Всплеск при запуске',жизнь:'Время жизни, с',разброс_жизни:'Разброс жизни',скорость:'Скорость',разброс_скорости:'Разброс скорости',направление:'Направление X/Y/Z',конус:'Конус, °',гравитация:'Гравитация',сопротивление:'Сопротивление',размер:'Размер',вращение:'Вращение, °',разброс_вращения:'Разброс вращения',угловая_скорость:'Вращение, °/с',локально:'Локальное пространство',столкновения:'Столкновения',упругость:'Упругость',кадры:'Кадров/сек',наложение:'Наложение',лимит:'Бюджет источника',зерно:'Зерно случайности'};
let effectUndo88=[],effectRedo88=[],effectLast88=null,effectImportSeq113=0;
function effectButtons88(){
 $('effectUndo88').disabled=!effectUndo88.length;
 $('effectRedo88').disabled=!effectRedo88.length;
}
function effectState88(){
 return {config:structuredClone(effectDraft44),preset:$('effectPreset44').value};
}
function resetEffectHistory88(){
 effectUndo88=[];effectRedo88=[];effectLast88=effectState88();effectButtons88();
}
function editEffect88(){
 const next=effectState88();
 if(effectLast88&&JSON.stringify(next)!==JSON.stringify(effectLast88)){
  effectUndo88.push(effectLast88);
  if(effectUndo88.length>64)effectUndo88.shift();
  effectRedo88=[];
 }
 effectLast88=next;effectButtons88();
}
function replayEffect88(redo){
 const from=redo?effectRedo88:effectUndo88,to=redo?effectUndo88:effectRedo88;
 if(!from.length)return;
 const target=from.at(-1),absent=target.config.текстуры.find(f=>!LiterAssets.has(f));
 if(absent){$('effectMessage44').textContent='Верните текстуру в ресурсы: '+absent;return}
 to.push(effectState88());effectLast88=from.pop();effectDraft44=structuredClone(effectLast88.config);
 $('effectPreset44').value=effectLast88.preset;
 effectEditorFields44();effectButtons88();dirtyEffect44(false);
}
$('effectUndo88').onclick=()=>replayEffect88(false);
$('effectRedo88').onclick=()=>replayEffect88(true);

$('effectExport88').onclick=()=>{
 try{
  const config=particleConfig44(effectDraft44,LiterAssets);
  const name=$('effectName44').value.trim()||'Эффект';
  download(JSON.stringify({format:'liter-particles',version:1,name,config},null,2),name.replace(/[\\/:*?"<>|]/g,'_')+'.particles.json','application/json');
 }catch(e){$('effectMessage44').textContent=e.message}
};
$('effectImport88').onclick=()=>$('effectFile88').click();
$('effectFile88').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const owner=projectExtra10,token=effectLast88,seq=++effectImportSeq113;
 const current=()=>owner===projectExtra10&&token===effectLast88&&seq===effectImportSeq113&&$('particleDialog44').open;
 try{
  if(file.size>256*1024)throw Error('Максимальный размер файла эффекта — 256 КиБ');
  const data=JSON.parse(await file.text());
  if(!current())return;
  if(data?.format!=='liter-particles'||data.version!==1||!data.config||typeof data.config!=='object'||Array.isArray(data.config))throw Error('Неверный формат эффекта');
  const config=particleConfig44(data.config,LiterAssets);
  validateParticleAssets44([{name:'Импорт',config}],LiterAssets);
  effectDraft44=config;$('effectPreset44').value='';effectEditorFields44();dirtyEffect44();
  $('effectMessage44').textContent='Параметры загружены в текущий эффект. Для записи нажмите «Сохранить эффект».';
 }catch(e){if(current())$('effectMessage44').textContent='Ошибка импорта: '+e.message}
};
function dirtyEffect44(record=true){if(record)editEffect88();previewDirty44=true;scheduleEffect44();$('effectMessage44').textContent='Изменения ещё не сохранены'}
function effectControl44(key,value,change){
 const label=document.createElement('label');label.textContent=fieldLabels44[key]||key;
 const options={форма:['точка','коробка','сфера','диск'],геометрия:['плоскость','куб'],наложение:['обычное','сложение']}[key];
 if(Array.isArray(value)){
  const group=document.createElement('span');group.className='effectTriple44';
  value.forEach((n,i)=>{const input=document.createElement('input');input.type='number';input.step='any';input.value=n;input.setAttribute('aria-label',key+' '+['X','Y','Z'][i]);input.onchange=()=>{const copy=effectDraft44[key].slice();copy[i]=input.valueAsNumber;change(copy)};group.append(input)});label.append(group);return label;
 }
 const input=document.createElement(options?'select':'input');
 if(options){for(const v of options)input.add(new Option(v,v));input.value=value}
 else if(typeof value==='boolean'){input.type='checkbox';input.checked=value}
 else{input.type='number';input.step='any';input.value=value}
 input.setAttribute('aria-label',key);input.onchange=()=>change(typeof value==='boolean'?input.checked:options?input.value:input.valueAsNumber);label.append(input);return label;
}
function effectEditorFields44(){
 effectFields44.replaceChildren();effectCurves44.replaceChildren();
 for(const [key,value] of Object.entries(effectDraft44))if(!['цвет','альфа','масштаб','ускорение','текстуры'].includes(key))effectFields44.append(effectControl44(key,value,next=>{effectDraft44[key]=next;dirtyEffect44()}));
 for(const key of ['цвет','альфа','масштаб','ускорение']){
  const box=document.createElement('fieldset'),title=document.createElement('legend');title.textContent=key;box.append(title);
  effectDraft44[key].forEach(([t,v],i)=>{
   const row=document.createElement('div');row.className='effectCurve44';const time=document.createElement('input'),value=document.createElement('input'),remove=document.createElement('button');
   time.type='number';time.min='0';time.max='1';time.step='.05';time.value=t;time.disabled=i===0||i===effectDraft44[key].length-1;time.setAttribute('aria-label',key+' время '+i);
   value.type=key==='цвет'?'color':'number';value.step='any';value.value=v;value.setAttribute('aria-label',key+' значение '+i);
   time.onchange=()=>{effectDraft44[key][i][0]=time.valueAsNumber;dirtyEffect44()};value.onchange=()=>{effectDraft44[key][i][1]=key==='цвет'?value.value:value.valueAsNumber;dirtyEffect44()};
   remove.textContent='−';remove.disabled=time.disabled;remove.onclick=()=>{effectDraft44[key].splice(i,1);dirtyEffect44();effectEditorFields44()};row.append(time,value,remove);box.append(row);
  });
  const add=document.createElement('button');add.textContent='+ Ключ';add.disabled=effectDraft44[key].length>=16;
  add.onclick=()=>{const values=effectDraft44[key];let i=0;for(let j=1;j<values.length-1;j++)if(values[j+1][0]-values[j][0]>values[i+1][0]-values[i][0])i=j;values.splice(i+1,0,[(values[i][0]+values[i+1][0])/2,values[i][1]]);dirtyEffect44();effectEditorFields44()};box.append(add);effectCurves44.append(box);
 }
 const image=$('effectTextures44');image.replaceChildren();
 effectDraft44.текстуры.forEach((name,i)=>image.add(new Option((i+1)+'. '+name,String(i))));image.selectedIndex=0;
}
function loadParticleEditor44(name){
 const entry=projectExtra10.particleEffects?.find(r=>r.name===name);
 previewName44=entry?.name||'';effectDraft44=particleConfig44(entry?.config||particlePresets44.Дым,LiterAssets);$('effectName44').value=entry?.name||'Новый эффект';$('effectPreset44').value=entry?'':'Дым';effectEditorFields44();previewDirty44=true;resetEffectHistory88();
}
function refreshParticleLibrary44(name){
 const select=$('effectLibrary44');select.replaceChildren(new Option('Новый эффект',''));
 for(const entry of projectExtra10.particleEffects||[])select.add(new Option(entry.name,entry.name));
 select.value=name??previewName44;
 const files=$('effectImage44');files.replaceChildren();
 for(const a of LiterAssets.values())if(a.kind==='image')files.add(new Option(a.name,a.name));
}
function pausePreview44(pause=true){
 previewPlaying44=!pause;$('effectPlay44').textContent=pause?'Продолжить':'Пауза';
}
function restartEffectPreview44(automatic=false){
 try{
  const q=particleConfig44(effectDraft44,LiterAssets);
  if(!effectPreview44)try{effectPreview44=startPreview85()}catch(error){recoverPreview85(effectPreviewCanvas44,error);return}
  effectPreview44.reset();let a=+ $('effectOrbit44').value*Math.PI/180;
  effectPreview44.api.камера(Math.sin(a)*6,3,-Math.cos(a)*6,-a*180/Math.PI,-15);effectPreview44.api.фон('#1c2420');effectPreview44.api.свет(0);effectPreview44.api.туман(0);effectPreview44.api.ретро(320,0);
  const floor=effectPreview44.api.куб('пол',0,-.1,0,6,.2,6,'#3c4a42');effectPreview44.api.твердый(floor,true);
  const parent=effectPreview44.api.куб('центр',0,.3,0,.1,.1,.1,'#808a88');effectPreview44.api.видимость(parent,false);
  const height=['Дождь','Снег'].includes($('effectPreset44').value)?3:.3;
  effectPreview44.api.эффект_частиц('preview',q,0,height,0,parent);effectPreview44.render();
  previewDirty44=false;previewTime44=0;previewCarry44=0;pausePreview44(false);
  // A queued redraw must not overwrite an import error or unsaved-state notice.
  if(automatic!==true)$('effectMessage44').textContent='Предпросмотр запущен';
  scheduleEffect44();
 }catch(e){$('effectMessage44').textContent=e.message||'Ошибка предпросмотра';previewDirty44=false;cancelAnimationFrame(previewTick44);previewTick44=0}
}
function scheduleEffect44(){
 if(previewTick44||!$('particleDialog44').open)return;
 previewTick44=requestAnimationFrame(effectTick44);
}
function effectTick44(time){
 previewTick44=0;if(!$('particleDialog44').open||!effectPreview44)return;
 if(previewDirty44){restartEffectPreview44(true);return}
 let dt=previewTime44?Math.min(.1,(time-previewTime44)/1000):0;previewTime44=time;
 if(previewPlaying44){
  previewCarry44+=dt;
  while(previewCarry44>=1/60-1e-10){previewCarry44-=1/60;effectPreview44.update(1/60)}
 }
 try{effectPreview44.render()}catch(error){recoverPreview85(effectPreviewCanvas44,error);return}
 const state=effectPreview44.api.состояние_эффекта('preview');
 $('effectStats44').textContent=state.живые+' живых / '+state.создано+' создано · '+state.столкновения+' контактов · '+state.пропущено+' пропущено';
 scheduleEffect44();
}
function openParticles44(){
 if(effectProject44!==projectExtra10){effectProject44=projectExtra10;loadParticleEditor44('')}
 refreshParticleLibrary44();$('particleDialog44').showModal();
 if(!effectPreview44)fallback85=false;
 restartEffectPreview44();
}
$('particles44').onclick=openParticles44;
$('effectLibrary44').onchange=()=>{loadParticleEditor44($('effectLibrary44').value);restartEffectPreview44()};
$('effectPreset44').onchange=()=>{effectDraft44=particleConfig44(particlePresets44[$('effectPreset44').value]||{},LiterAssets);effectEditorFields44();dirtyEffect44()};
$('effectPlay44').onclick=()=>{pausePreview44(previewPlaying44);previewTime44=0;scheduleEffect44()};
$('effectRestart44').onclick=restartEffectPreview44;
$('effectOrbit44').oninput=()=>{if(effectPreview44){let a=+$('effectOrbit44').value*Math.PI/180;effectPreview44.api.камера(Math.sin(a)*6,3,-Math.cos(a)*6,-a*180/Math.PI,-15);effectPreview44.render()}};
$('effectBurst44').onclick=()=>{if(effectPreview44)effectPreview44.api.всплеск_эффекта('preview',Math.max(1,effectDraft44.всплеск))};
$('effectAddFrame44').onclick=()=>{const file=$('effectImage44').value;if(file&&effectDraft44.текстуры.length<32){effectDraft44.текстуры.push(file);dirtyEffect44();effectEditorFields44()}};
$('effectRemoveFrame44').onclick=()=>{const i=$('effectTextures44').selectedIndex;if(i>=0){effectDraft44.текстуры.splice(i,1);dirtyEffect44();effectEditorFields44()}};
$('effectSave44').onclick=()=>{
 try{
  const name=$('effectName44').value.trim(),old=projectExtra10.particleEffects||[];
  if(!name||name.length>160||old.some(e=>e.name===name&&e.name!==previewName44))throw Error('Введите уникальное имя');
  const q=particleConfig44(effectDraft44,LiterAssets),next=old.filter(e=>e.name!==previewName44).concat({name,config:q});validateParticleAssets44(next,LiterAssets);
  projectExtra10.particleEffects=next;previewName44=name;changed();refreshParticleLibrary44(name);$('effectMessage44').textContent='Сохранён эффект '+name;
 }catch(e){$('effectMessage44').textContent=e.message}
};
$('particleDialog44').addEventListener('close',()=>{if(!$('particleDialog44').open)releasePreview85()});
$('previewDevice85').onchange=()=>{releasePreview85();fallback85=false;restartEffectPreview44()};
for(const name of Object.keys(particlePresets44))$('effectPreset44').add(new Option(name,name));


const paintWorkspaces43=new WeakMap();let paintProject43=null;
function switchPaintProject43(){
 if(paintProject43===projectExtra10)return;
 if(paintProject43)paintWorkspaces43.set(paintProject43,{doc:paintSnapshot10(),undo:paintUndoStack10,redo:paintRedoStack10,name:$('paintName10').value});
 paintProject43=projectExtra10;const draft=paintWorkspaces43.get(paintProject43);editSerial43++;
 paintUndoStack10=draft?.undo||[];paintRedoStack10=draft?.redo||[];
 paintRestore10(draft?.doc||{w:64,h:64,layers:[{name:'Основа',visible:true,opacity:1,bitmap:bitmap43(64,64)}],active:0,filter:'нет'});
 $('paintName10').value=draft?.name||'texture.png';
}
function openTexture10(a=null){switchPaintProject43();let s=$('paintAsset10');s.replaceChildren(new Option('Выбери текстуру',''));for(let v of LiterAssets.values())if(v.kind==='image')s.add(new Option(v.name,v.name));if(a){s.value=a.name;loadPaint10(a).catch(e=>{$('paintMsg10').textContent=e.message})}$('textureDialog10').showModal();refreshUVAssets43();refreshClips43()}
$('texture10').onclick=()=>openTexture10();$('paintLoad10').onclick=async()=>{try{await loadPaint10(LiterAssets.get($('paintAsset10').value))}catch(e){$('paintMsg10').textContent=e.message}};
$('paintSave10').onclick=async()=>{try{let n=$('paintName10').value.trim();if(!n)throw Error('Введите имя');if(!n.endsWith('.png'))n+='.png';if(LiterAssets.has(n)&&!confirm('Заменить ресурс '+n+'?'))return;composePaint43();const doc=serializePaint43(),serial=editSerial43,project=projectExtra10,previous=LiterAssets.get(n),image=await decodeAsset(n,'image',paint.toDataURL('image/png'));if(serial!==editSerial43||project!==projectExtra10||previous!==LiterAssets.get(n))throw Error('Холст или проект изменился во время сохранения');image.paintDocument=doc;reviseAssets82('Рисунок '+n,[image]);refreshClips43();$('paintMsg10').textContent='Ресурс '+n+' сохранён. Используй его в картинка() или GUI.'}catch(e){$('paintMsg10').textContent=e.message}};
$('paintExport10').onclick=()=>{composePaint43();let a=document.createElement('a');a.href=paint.toDataURL('image/png');a.download=$('paintName10').value.trim()||'texture.png';a.click()};

wikiArticles['Типы и векторы']=['Типизация необязательная: число, строка, логика, массив, словарь, объект, любой, вектор2/3. Знак ? разрешает пусто. Типизированные параметры поддерживают defaults. Векторы неизменяемы, длина доступна как свойство.','число здоровье = 100\nздоровье--\nвектор3 скорость = вектор3(3, 4, 0)\nпиши скорость.длина\nпиши нормализуй(скорость).длина'];
for(let n of ['вектор2','вектор3','нормализуй','скалярное','векторное','выбросить'])functions.add(n);
if(!document.body.classList.contains('game-only')){let left=document.querySelector('.left'),con=document.querySelector('.console');if(con.parentElement!==left)left.append(con);$('run').onclick=run;$('stop').onclick=stop;applySettings10();refreshTree10();inspect10();$('codeWork10').onclick=()=>code.focus();/* workspace activation is installed by the dock controller */if(settings10.focus)requestAnimationFrame(()=>{if(!document.querySelector('dialog[open]'))code.focus({preventScroll:true})});document.addEventListener('pointerdown',e=>{if(!e.target.closest('.menu10'))for(let d of document.querySelectorAll('.menu10[open]'))d.open=false});document.addEventListener('focusin',()=>{if(document.activeElement===code){code.readOnly=false;code.disabled=false}})}
wikiRender();


// Studio Classic dock controller. Tool IDs and original runtime are retained.
const dockDefaults11={left:210,right:38,console:155,scene:58,swap:false,reverseRight:false,hidden:[],max:null};
let dockReady11=false,openFilesState11=[''],activeBottom11='log',dragPanel11=null,layoutSave11=null,dockedId11=null,dockIntent11=null;const dockHome11=new Map();const workspaceTools11={'Проекты':'projectsDialog10','Сцена':'levelDialog','Модели':'modelDialog','Текстуры':'textureDialog10','Ландшафт':'levelDialog','GUI':'guiDialog','Анимации':'timelineDialog09','Частицы':'particleDialog44','Звук':'soundDialog50','Аддоны':'addonDialog53','Разработка аддонов':'addonDevDialog54','Ресурсы':'assetDialog','Устройства':'deviceDialog','@addonPanel56':'addonPanel56'};
const el11=(tag,id,cls,text)=>{let e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(text)e.textContent=text;return e};
function makeButton11(text,title,fn){let b=el11('button','','',text);b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=fn;return b}
function dockState11(){settings10.layouts11??={};let k=settings10.workspace||'Код',s=settings10.layouts11[k];if(!s||typeof s!=='object')s=settings10.layouts11[k]={...dockDefaults11,hidden:[]};if(!Array.isArray(s.hidden))s.hidden=[];return s}
function saveDock11(){clearTimeout(layoutSave11);layoutSave11=setTimeout(()=>{layoutSave11=null;saveSettings10()},80)}
window.addEventListener('pagehide',()=>{if(layoutSave11){clearTimeout(layoutSave11);layoutSave11=null;saveSettings10()}});
function panelMax11(id){let s=dockState11();s.max=s.max===id?null:id;applyDock11();saveDock11()}
function panelHide11(id){let s=dockState11();s.hidden=s.hidden.includes(id)?s.hidden.filter(x=>x!==id):[...s.hidden,id];if(s.max===id)s.max=null;applyDock11();saveDock11()}
function panelShow11(id){let s=dockState11();s.hidden=s.hidden.filter(x=>x!==id);applyDock11();saveDock11()}
function applyDock11(){if(!dockReady11||document.body.classList.contains('game-only'))return;let s=dockState11(),shell=$('studioShell11'),layout=shell.querySelector('.layout'),scale=Math.max(.85,Math.min(1.5,(+settings10.uiScale||100)/100));document.body.style.setProperty('--ui11',scale);let w=innerWidth/scale,ht=innerHeight/scale-95;let hidden=new Set(s.hidden),treeHidden=hidden.has('tree10'),rightHidden=hidden.has('sceneDock11')&&hidden.has('inspector10'),centerHidden=hidden.has('editorDock11')&&hidden.has('consoleDock11');if(centerHidden){hidden.delete('editorDock11');centerHidden=false}let tw=treeHidden?30:Math.max(145,Math.min(w*.28,+s.left||210)),rw=rightHidden?30:Math.max(Math.min(200,w*.29),Math.min(w*.57,w*(+s.right||38)/100));if(w<1100){if(+s.left===dockDefaults11.left)tw=treeHidden?30:Math.min(tw,Math.max(145,Math.round(w*.18)));if(+s.right===dockDefaults11.right)rw=Math.min(rw,w*(w<950?.34:.36))}if(w<760){tw=treeHidden?30:Math.min(tw,Math.max(100,w*.23));rw=Math.min(rw,w*.34)}if(w-tw-rw-10<190)rw=Math.max(30,w-tw-200);let left=s.swap?rw:tw,right=s.swap?tw:rw;layout.style.setProperty('--left11',left+'px');layout.style.setProperty('--right11',right+'px');layout.style.setProperty('--console11',(hidden.has('consoleDock11')?30:Math.min(Math.max(75,+s.console||155),Math.max(75,ht*.6)))+'px');layout.style.setProperty('--scene11',(hidden.has('sceneDock11')?30:hidden.has('inspector10')?Math.max(30,ht-35):Math.min(Math.max(70,ht*(+s.scene||58)/100),Math.max(70,ht-100)))+'px');layout.classList.toggle('swap11',!!s.swap);layout.classList.toggle('focus11',!!s.max);shell.classList.toggle('compact11',w<1100);shell.classList.toggle('tiny11',w<680);for(let e of layout.querySelectorAll('.focusTarget11,.focusParent11'))e.classList.remove('focusTarget11','focusParent11');
 for(let id of ['tree10','editorDock11','consoleDock11','sceneDock11','inspector10']){let e=$(id);if(!e)continue;e.classList.toggle('collapsed11',hidden.has(id));for(let n of e.querySelectorAll(':scope > [data-dockbody11]'))n.hidden=(hidden.has(id)&&s.max!==id)||(id==='editorDock11'&&n.id!==(settings10.workspace==='Отладка'?'debugDock11':workspaceTools11[settings10.workspace]&&dockedId11?'toolDock11':'editorBody11'))||(id==='consoleDock11'&&(n.id==='log')!==(activeBottom11==='log'));for(let b of e.querySelectorAll('[data-hide11]'))b.textContent=hidden.has(id)?'+':'−';for(let m of e.querySelectorAll('[data-max11]'))m.textContent=s.max===id?'▣':'□'}let t=$('treeContent10');t.hidden=treeHidden&&s.max!=='tree10';let l=layout.querySelector('.left'),r=layout.querySelector('.right');l.style.gridTemplateRows=hidden.has('editorDock11')?'30px 5px minmax(0,1fr)':'minmax(0,1fr) 5px var(--console11)';r.classList.toggle('reverse11',!!s.reverseRight);r.style.gridTemplateRows=s.reverseRight?'minmax(0,1fr) 5px minmax(0,var(--scene11))':'minmax(0,var(--scene11)) 5px minmax(0,1fr)';
 if(s.max&&$(s.max)){let e=$(s.max);e.classList.add('focusTarget11');if(e.parentElement===l||e.parentElement===r)e.parentElement.classList.add('focusParent11')}for(let b of document.querySelectorAll('[data-work10]')){let yes=b.dataset.work10===settings10.workspace;b.classList.toggle('chosen',yes);b.setAttribute('aria-selected',String(yes))}refreshOverflow11();requestAnimationFrame(()=>{try{engine.render()}catch{}})}
function dockHeader11(e,id,label,existing=null){let bar=existing||el11('div','','head11'),tools=el11('span','','dockTools11');if(!existing)bar.append(el11('span','','',label));let hide=makeButton11('−','Свернуть / развернуть '+label,()=>panelHide11(id));hide.dataset.hide11=id;let max=makeButton11('□','Развернуть / восстановить '+label,()=>panelMax11(id));max.dataset.max11=id;tools.append(hide,max);bar.append(tools);if(!existing)e.prepend(bar);return bar}
function initMenu11(){let top=document.querySelector('.top'),bar=top.querySelector('.toolbar'),settings=$('settings10'),groups=[['Файл',['new','open','save','projectOpen','projectSave','exportGame','exportSettings58','capabilities67','budgetSettings101','multiplayerSettings73','nativeExport']],['Правка',['format09','goto09','check09','hotReload62','hotAsset62']],['Проект',['scripts','level','assets','modeler','guiEditor','devices','timeline09','examples']],['Вид',['debug09','nativeTools']],['Справка',['help']]];for(let [n,ids] of groups){let b=makeButton11(n,'Меню '+n,()=>{});b.className='menuBtn11';b.dataset.menu11=n;let popup=el11('div','menuPopup11'+groups.findIndex(x=>x[0]===n),'menuPopup11');popup.setAttribute('popover','auto');popup.setAttribute('role','menu');document.body.append(popup);b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','false');b.onclick=()=>{if(popup.matches(':popover-open')){popup.hidePopover();return}for(let p of document.querySelectorAll('.menuPopup11:popover-open'))p.hidePopover();let r=b.getBoundingClientRect();if(!r.width&&$('menuMore11'))r=$('menuMore11').getBoundingClientRect();popup.style.left=Math.max(4,Math.min(r.left,innerWidth-190))+'px';popup.style.top=r.bottom+'px';popup.showPopover();let a=popup.getBoundingClientRect();if(a.right>innerWidth-4)popup.style.left=Math.max(4,innerWidth-a.width-4)+'px'};popup.addEventListener('toggle',()=>b.setAttribute('aria-expanded',String(popup.matches(':popover-open'))));for(let id of ids){let e=$(id);if(e){popup.append(e);if(e.tagName==='SELECT')e.addEventListener('change',()=>{if(popup.matches(':popover-open'))popup.hidePopover()});else e.addEventListener('click',()=>{if(popup.matches(':popover-open'))popup.hidePopover()},{capture:true})}}if(n==='Вид'){for(let [id,label] of [['tree10','Дерево проекта'],['editorDock11','Редактор'],['consoleDock11','Консоль'],['sceneDock11','Игровая сцена'],['inspector10','Инспектор']])popup.append(makeButton11(label,'Показать / скрыть '+label,()=>{panelHide11(id);popup.hidePopover()}));popup.append(makeButton11('Поменять сцену и инспектор','Поменять сцену и инспектор',()=>{dockState11().reverseRight=!dockState11().reverseRight;applyDock11();saveDock11();popup.hidePopover()}),makeButton11('Поменять боковые панели','Поменять боковые панели',()=>{dockState11().swap=!dockState11().swap;applyDock11();saveDock11();popup.hidePopover()}),makeButton11('Сбросить компоновку','Сбросить текущую компоновку',()=>{settings10.layouts11[settings10.workspace]={...dockDefaults11,hidden:[]};applyDock11();saveDock11();popup.hidePopover()}))}bar.append(b)}let more=el11('select','menuMore11','');more.setAttribute('aria-label','Главное меню');more.add(new Option('Меню',''));for(let [n] of groups)more.add(new Option(n,n));more.onchange=()=>{let b=[...bar.querySelectorAll('.menuBtn11')].find(x=>x.dataset.menu11===more.value);more.value='';b?.click()};top.append(more,el11('span','','topFill11'),el11('span','projectTitle11',''),settings);top.querySelector('.brand').append(el11('span','compactVersion11','','1.0 β2 dev.'+ENGINE_VERSION53.split('.').at(-1)));for(let p of bar.querySelectorAll('.toolgroup'))if(!p.classList.contains('playback'))p.remove();let work=$('work10'),row=el11('div','','workRow11'),play=bar.querySelector('.playback');work.before(row);row.append(work,play);$('run').textContent='▶ Пуск';$('stop').textContent='■';$('stop').title='Остановить игру';$('stop').setAttribute('aria-label','Остановить игру');let order=['Проекты','Сцена','Код','Модели','Текстуры','Ландшафт','Частицы','GUI','Анимации','Звук','Аддоны','Разработка аддонов','Ресурсы','Устройства','Отладка'];let existing=[...work.querySelectorAll('button')];for(let name of order){if((name==='Аддоны'||name==='Разработка аддонов')&&document.body.classList.contains('game-only')||name==='Разработка аддонов'&&!window.literDesktop?.buildAddon)continue;let b=existing.find(x=>x.dataset.work10===name);if(!b){b=makeButton11(name,name,()=>{});b.dataset.work10=name}if(name==='Разработка аддонов')b.hidden=!devAllowed54();if(name==='Частицы')b.title='Создать или изменить эффект частиц';work.append(b)}for(let b of work.querySelectorAll('button'))b.onclick=()=>activateWork11(b.dataset.work10);let overflow=makeButton11('⋯','Все рабочие пространства',()=>{let pop=$('workPopup11');if(pop.matches(':popover-open')){pop.hidePopover();return}let r=overflow.getBoundingClientRect();pop.style.left=Math.max(4,Math.min(innerWidth-200,r.left))+'px';pop.style.top=r.bottom+'px';pop.showPopover();let a=pop.getBoundingClientRect();if(a.right>innerWidth-4)pop.style.left=Math.max(4,innerWidth-a.width-4)+'px'});overflow.id='workMore11';overflow.hidden=true;row.insertBefore(overflow,play);let pop=el11('div','workPopup11','menuPopup11');pop.setAttribute('popover','auto');pop.setAttribute('role','menu');document.body.append(pop);for(let b of work.querySelectorAll('button')){let item=makeButton11(b.dataset.work10,b.title||b.dataset.work10,()=>{pop.hidePopover();activateWork11(b.dataset.work10)});item.disabled=b.disabled;item.dataset.overflowWork11=b.dataset.work10;pop.append(item)}}
function refreshOverflow11(){let work=$('work10'),more=$('workMore11');if(!work||!more)return;let allowed=typeof devAllowed54==='function'&&devAllowed54(),all=[...work.querySelectorAll('[data-work10]')].filter(b=>{if(b.dataset.work10==='Разработка аддонов'&&!allowed){b.hidden=true;return false}return true});for(let b of $('workPopup11')?.querySelectorAll('[data-overflow-work11]')||[])if(b.dataset.overflowWork11==='Разработка аддонов')b.hidden=!allowed;for(let b of all)b.hidden=false;more.hidden=true;let total=all.reduce((s,b)=>s+b.offsetWidth+1,0);if(total<=work.clientWidth)return;more.hidden=false;let space=work.clientWidth,selected=all.find(b=>b.dataset.work10===settings10.workspace);let keep=new Set();if(selected){keep.add(selected);space-=selected.offsetWidth+1}for(let b of all)if(b!==selected&&b.offsetWidth+1<=space){keep.add(b);space-=b.offsetWidth+1}for(let b of all)b.hidden=!keep.has(b);for(let b of $('workPopup11').querySelectorAll('[data-overflow-work11]'))b.classList.toggle('chosen',b.dataset.overflowWork11===settings10.workspace)}
function drawTabs11(){if(!dockReady11)return;let list=$('openFiles11');if(!list)return;let available=new Set(['',...scripts.keys()]);openFilesState11=openFilesState11.filter(n=>available.has(n));if(!openFilesState11.includes(activeScript))openFilesState11.push(activeScript);if(!openFilesState11.length)openFilesState11=[''];list.replaceChildren();for(let n of openFilesState11){let t=el11('div','','fileTab11'+(n===activeScript?' active11':'')),b=makeButton11(n||filename,n||filename,()=>{if(n!==activeScript)switchScript(n);activateWork11('Код',false)}),x=makeButton11('×','Закрыть вкладку '+(n||filename),()=>{if(openFilesState11.length===1)return;let i=openFilesState11.indexOf(n);openFilesState11.splice(i,1);if(n===activeScript)switchScript(openFilesState11[Math.max(0,i-1)]);drawTabs11()});b.setAttribute('aria-selected',String(n===activeScript));t.append(b,x);list.append(t)}$('projectTitle11').textContent=projectExtra10.displayName||filename}
function setBottom11(name){activeBottom11=name;if($('bottomSelect11'))$('bottomSelect11').value=name;for(let b of document.querySelectorAll('[data-bottom11]'))b.setAttribute('aria-selected',String(b.dataset.bottom11===name));$('log').hidden=name!=='log';$('problems11').hidden=name!=='problems';if(name==='problems'){let all=[...$('log').querySelectorAll('.error')];$('problems11').textContent=all.length?all.map(x=>x.textContent).join('\n'):'Ошибок нет. Нажми «Проверить код» для проверки синтаксиса и типов.'}}

function undock11(id=dockedId11,goCode=false){if(!id)return;let d=$(id),marker=dockHome11.get(id);if(dockedId11===id)dockedId11=null;if(d.open)d.close();d.classList.remove('docked11');if(marker?.parentNode)marker.after(d);if(goCode)activateWork11('Код',false)}
function installDockTools11(){for(let id of new Set(Object.values(workspaceTools11))){let d=$(id);if(!d)continue;let marker=document.createComment('dock-home:'+id);d.before(marker);dockHome11.set(id,marker);const nativeShow=d.showModal.bind(d);d.showModal=function(){if(dockIntent11===id){if(d.open)d.close();$('toolDock11').append(d);d.classList.add('docked11');dockedId11=id;d.show();return}if(dockedId11===id)undock11(id,true);if(!d.open)nativeShow()};d.addEventListener('close',()=>{if(dockedId11===id&&!d.open)undock11(id,true)})}
document.addEventListener('keydown',e=>{if(!gameKey74()&&e.key==='Escape'&&dockedId11&&!document.querySelector('dialog:modal')){e.preventDefault();e.stopImmediatePropagation();undock11(dockedId11,true)}},true)}
function activateWork11(name,open=true){if(!dockReady11)return;if(name?.startsWith('@panel:')&&!workspaceTools11[name])name='Код';if(name==='Разработка аддонов'&&!devAllowed54())name='Код';if(name!==settings10.workspace)preview12.stop();let previous=settings10.workspace,id=workspaceTools11[name];if(dockedId11&&(!id||previous!==name||open))undock11(dockedId11,false);settings10.workspace=name;let isDebug=name==='Отладка',isTool=!!id;document.body.classList.toggle('debug11',isDebug);$('debugDock11').hidden=!isDebug;$('editorBody11').hidden=isDebug||isTool;$('fileStrip11').hidden=isDebug||isTool;$('debugHead11').hidden=!isDebug;$('toolHead11').hidden=!isTool;$('toolDock11').hidden=!isTool;$('toolTitle11').textContent=(name.startsWith('@panel:')?(addonPanelRows56.get(name)?.panel.label||'Панель аддона'):name).toUpperCase();if(previous==='Отладка'&&!isDebug)clearInterval(dbgTimer09);if(isDebug){panelShow11('editorDock11');clearInterval(dbgTimer09);refreshDebug09();dbgTimer09=setInterval(refreshDebug09,250)}if(isTool&&open){panelShow11('editorDock11');dockIntent11=id;try{let b=[...$('work10').querySelectorAll('button')].find(x=>x.dataset.work10===name);if(name.startsWith('@panel:'))openAddonPanel56(name);else if(name==='Ландшафт'){$('level').click();$('lvType').value='местность'}else if(name==='Звук')openSound50();else if(name==='Аддоны')openAddonManager53();else if(name==='Разработка аддонов')openAddonDev54();else if(name==='Проекты'){$('projects10').onclickCatalog11()}else if(name==='Текстуры')openTexture10();else if(name==='Частицы')openParticles44();else if(b?.dataset.target10)$(b.dataset.target10).click();if(!dockedId11)throw Error('Редактор не открылся')}catch(e){log('Рабочее пространство: '+e.message,true);settings10.workspace='Код';$('toolHead11').hidden=true;$('toolDock11').hidden=true;$('fileStrip11').hidden=false;$('editorBody11').hidden=false}finally{dockIntent11=null}}
if(name==='Код'&&open)code.focus();applyDock11();saveSettings10()}
function bindSplitter11(id,k){let e=$(id);const move=ev=>{let s=dockState11(),r=document.querySelector('.layout').getBoundingClientRect(),scale=+getComputedStyle(document.body).getPropertyValue('--ui11')||1;if(k==='left'||k==='right'){let px=(k==='left'?(ev.clientX-r.left):(r.right-ev.clientX))/scale;if((k==='left')!==!!s.swap)s.left=Math.max(100,px);else s.right=Math.max(15,100*px/(r.width/scale))}else if(k==='console')s.console=Math.max(30,(r.bottom-ev.clientY)/scale);else s.scene=Math.max(15,100*(s.reverseRight?r.bottom-ev.clientY:ev.clientY-r.top)/r.height);applyDock11()};e.onpointerdown=ev=>{ev.preventDefault();e.setPointerCapture(ev.pointerId);e.onpointermove=move};e.onpointerup=e.onlostpointercapture=()=>{e.onpointermove=null;saveDock11()};e.onkeydown=ev=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key))return;ev.preventDefault();let s=dockState11(),d=['ArrowRight','ArrowDown'].includes(ev.key)?1:-1;let field=k==='left'?(s.swap?'right':'left'):k==='right'?(s.swap?'left':'right'):k;let rect=document.querySelector('.layout').getBoundingClientRect(),z=+getComputedStyle(document.body).getPropertyValue('--ui11')||1,cur=field==='left'?$('tree10').getBoundingClientRect().width/z:field==='right'?100*document.querySelector('.right').getBoundingClientRect().width/rect.width:field==='console'?$('consoleDock11').getBoundingClientRect().height/z:100*$('sceneDock11').getBoundingClientRect().height/rect.height;s[field]=cur+d*(field==='right'||field==='scene'?2:10)*(k==='right'||k==='console'||k==='scene'&&s.reverseRight?-1:1);applyDock11();saveDock11()}}
function setupDock11(){let body=document.body;if(body.classList.contains('game-only'))return;let top=document.querySelector('.top'),work=$('work10'),layout=document.querySelector('.layout'),left=layout.querySelector('.left'),right=layout.querySelector('.right'),shell=el11('div','studioShell11','');body.prepend(shell);shell.append(top,work,layout);initMenu11();let tree=$('tree10'),treeHead=tree.querySelector('.bar10');treeHead.textContent='';treeHead.append(el11('span','','','ПРОЕКТ'));dockHeader11(tree,'tree10','Проект',treeHead);treeHead.querySelector('[data-hide11]').id='treeToggle10';let oldTabs=left.querySelector('.tabs'),filenameNode=$('filename'),ed=left.querySelector('.editor'),status=left.querySelector('.status'),con=left.querySelector('.console')||right.querySelector('.console'),oldConTabs=con.querySelector('.tabs'),state=$('state'),clear=$('clear'),log=$('log');let editor=el11('section','editorDock11',''),strip=el11('div','fileStrip11','tabs'),files=el11('div','openFiles11','');files.dataset.private11='';strip.append(filenameNode,files);dockHeader11(editor,'editorDock11','Код',strip);editor.append(strip);let edBody=el11('div','editorBody11','');edBody.style.cssText='display:flex;flex:1;min-height:0;min-width:0;overflow:hidden';edBody.dataset.dockbody11='';edBody.append(ed);editor.append(edBody);let debugHead=el11('div','debugHead11','head11');debugHead.append(el11('span','','','ОТЛАДЧИК'));dockHeader11(editor,'editorDock11','Отладчик',debugHead);debugHead.hidden=true;editor.append(debugHead);let debug=el11('div','debugDock11','');debug.dataset.dockbody11='';debug.hidden=true;let dd=$('debugDialog09');while(dd.children.length>1)debug.append(dd.children[1]);let close=$('dbgClose09');debugHead.append(close);close.textContent='К коду';close.onclick=()=>activateWork11('Код',false);editor.append(debug);let toolHead=el11('div','toolHead11','head11'),toolTitle=el11('span','toolTitle11','','ИНСТРУМЕНТ'),back=makeButton11('К коду','Вернуться к коду',()=>activateWork11('Код'));toolHead.append(toolTitle,back);dockHeader11(editor,'editorDock11','Инструмент',toolHead);toolHead.hidden=true;let toolDock=el11('div','toolDock11','');toolDock.dataset.dockbody11='';toolDock.hidden=true;editor.append(toolHead,toolDock);
 con.id='consoleDock11';oldConTabs.replaceChildren();let bottomTabs=el11('nav','bottomTabs11','');for(let [n,title] of [['log','КОНСОЛЬ'],['problems','ПРОБЛЕМЫ'],['debug','ОТЛАДЧИК']]){let b=makeButton11(title,title,()=>n==='debug'?activateWork11('Отладка'):setBottom11(n));b.dataset.bottom11=n;bottomTabs.append(b)}let bottomSelect=el11('select','bottomSelect11','');bottomSelect.setAttribute('aria-label','Панель вывода');for(let [n,label] of [['log','Консоль'],['problems','Проблемы'],['debug','Отладчик']])bottomSelect.add(new Option(label,n));bottomSelect.onchange=()=>bottomSelect.value==='debug'?activateWork11('Отладка'):setBottom11(bottomSelect.value);clear.title='Очистить консоль';clear.setAttribute('aria-label','Очистить консоль');clear.replaceChildren(el11('span','','clearLabel11','Очистить'),el11('span','','clearCompact11','×'));oldConTabs.append(bottomTabs,bottomSelect,clear);dockHeader11(con,'consoleDock11','Консоль',oldConTabs);log.dataset.dockbody11='';let problems=el11('pre','problems11','');problems.dataset.dockbody11='';problems.hidden=true;con.append(problems);
 let splitH=el11('div','splitConsole11','split10 hsplit11');splitH.tabIndex=0;splitH.setAttribute('role','separator');splitH.setAttribute('aria-label','Высота консоли');left.replaceChildren(editor,splitH,con);
 let oldScene=right.querySelector('.tabs'),view=$('view'),scenePanel=el11('section','sceneDock11',''),sceneHead=el11('div','','head11');sceneHead.append(el11('span','','','ИГРОВАЯ СЦЕНА'));let full=$('full');full.textContent='⛶';sceneHead.append(full);dockHeader11(scenePanel,'sceneDock11','Игровая сцена',sceneHead);let meta=el11('div','sceneMeta11','');meta.dataset.dockbody11='';meta.append($('stats'),$('text09Setting'));view.dataset.dockbody11='';scenePanel.append(sceneHead,view,meta);let ins=$('inspector10'),ih=ins.querySelector('.bar10'),refresh=$('inspectRefresh10');ih.replaceChildren(el11('span','','','ИНСПЕКТОР'),refresh);dockHeader11(ins,'inspector10','Инспектор',ih);$('inspectBody10').dataset.dockbody11='';let sh=el11('div','splitScene11','split10 hsplit11');sh.tabIndex=0;sh.setAttribute('role','separator');sh.setAttribute('aria-label','Высота игровой сцены');right.replaceChildren(scenePanel,sh,ins);
 let footer=el11('footer','status11',''),a=el11('div'),b=el11('div');a.append(state,$('lines')||status.querySelector('#lines'),$('saved')||status.querySelector('#saved'));b.append(el11('span','','','UTF-8'),el11('span','','','Liter 1.0'),el11('span','','',window.literDesktop?'Windows':'HTML'));footer.append(a,b);shell.append(footer);
 for(let [id,k] of [['splitTree10','left'],['splitCode10','right'],['splitConsole11','console'],['splitScene11','scene']])bindSplitter11(id,k);
 for(let [header,side] of [[treeHead,'tree'],[sceneHead,'scene'],[ih,'inspector']]){header.draggable=true;header.ondragstart=e=>{dragPanel11=side;e.dataTransfer.setData('text/plain',side)};header.ondragover=e=>{if(dragPanel11&&dragPanel11!==side){e.preventDefault();header.classList.add('dragTarget11')}};header.ondragleave=()=>header.classList.remove('dragTarget11');header.ondrop=e=>{e.preventDefault();header.classList.remove('dragTarget11');if(dragPanel11&&dragPanel11!==side){let s=dockState11();if(dragPanel11==='tree'||side==='tree')s.swap=!s.swap;else s.reverseRight=!s.reverseRight;applyDock11();saveDock11()}dragPanel11=null};header.ondragend=()=>{dragPanel11=null;header.classList.remove('dragTarget11')}}
 let proj=$('projects10');proj.onclickCatalog11=oldProjects11;$('debug09').onclick=()=>activateWork11('Отладка');$('codeWork10').onclick=()=>activateWork11('Код');$('texture10').onclick=()=>activateWork11('Текстуры');
 installDockTools11();
 dockReady11=true;setBottom11('log');drawTabs11();let initial=settings10.workspace||'Код';activateWork11(initial,!!workspaceTools11[initial]);window.addEventListener('resize',applyDock11);
}
const gameShellTemplate11=document.documentElement.cloneNode(true);
const oldProjects11=$('projects10').onclick;
const oldSettingsApply11=applySettings10;applySettings10=function(){oldSettingsApply11();if(dockReady11){applyDock11();drawTabs11()}};
const oldTree11=refreshTree10;refreshTree10=function(){oldTree11();drawTabs11();if(typeof syncAddonExtensions56==='function')syncAddonExtensions56()};
const oldSwitch11=switchScript;switchScript=function(n,inspect){oldSwitch11(n,inspect);remember09();if(!openFilesState11.includes(n))openFilesState11.push(n);drawTabs11()};
const oldLoad11=load;load=function(s,n){if(!restoring35&&activeDraft35){flushDraft35().catch(reportDraft35);activeDraft35=null}oldLoad11(s,n);resetEdits82();if(dockReady11)drawTabs11()};
async function workspaceRetry12(error){workspaceEnd12();let d=$('workspaceError12');if(!d){d=document.createElement('dialog');d.id='workspaceError12';d.innerHTML='<strong>Не удалось загрузить рабочее пространство</strong><p></p><button data-retry>Повторить загрузку</button><button data-cancel>Отмена</button>';document.body.append(d)}d.querySelector('p').textContent=error.message;return new Promise(resolve=>{let done=value=>{d.close();d.oncancel=null;resolve(value)};d.querySelector('[data-retry]').onclick=()=>done(true);d.querySelector('[data-cancel]').onclick=()=>done(false);d.oncancel=e=>{e.preventDefault();done(false)};d.showModal()})}
const oldRestore11=restoreProject;restoreProject=async function(p){if(workspaceBusy12)throw Error('Рабочее пространство уже загружается');workspaceBusy12=true;try{await flushDraft35();restoring35=true;for(;;){try{await oldRestore11(p);resetEdits82();activeDraft35=null;openFilesState11=[''];drawTabs11();workspaceEnd12();
 if(dockReady11&&!document.body.classList.contains('game-only')&&!document.querySelector('dialog:modal')){
  activateWork11('Код',false);code.focus({preventScroll:true})
 }
 return}catch(e){if(!await workspaceRetry12(e))throw e}}}finally{workspaceEnd12();workspaceBusy12=false;restoring35=false}};
const oldLog11=log;log=function(s,e=false){oldLog11(s,e);if(dockReady11&&e&&activeBottom11==='problems')setBottom11('problems')};
inspect10=function(){let b=$('inspectBody10'),objects=stoppedObjects103??engine?.snapshot?.()??[],previous=b.querySelector('select')?.value;b.replaceChildren();if(!objects.length){b.textContent='Запусти игру, чтобы увидеть созданные объекты.';return}let sel=el11('select'),fields=el11('div');for(let o of objects)sel.add(new Option(o.имя,o.имя));if(objects.some(o=>o.имя===previous))sel.value=previous;let row=(label,node)=>{let r=el11('div','','field11');r.append(el11('span','','',label),node);fields.append(r)};let root=el11('div','','field11');root.append(el11('span','','','Объект'),sel);b.append(root,fields);function draw(){fields.replaceChildren();let o=objects.find(x=>x.имя===sel.value);if(!o)return;let msg=el11('div','','inspectHint11',stoppedObjects103?'Игра остановлена. Последний кадр доступен для просмотра.':'Изменения действуют до следующего запуска.');fields.append(msg);let number=(key,caption)=>{let inp=el11('input');inp.type='number';inp.step='.1';inp.readOnly=!!stoppedObjects103;inp.value=Number(o[key]||0).toFixed(2);inp.title=caption;inp.setAttribute('aria-label',caption);inp.onchange=()=>{let value=+inp.value;if(!Number.isFinite(value))return;try{let live=engine.api.объект(o.имя);live[key]=value;o[key]=value;engine.render()}catch(e){inp.value=o[key];log(e.message,true)}};return inp};for(let [label,keys] of [['Позиция',['х','у','з']],['Размер',['ширина','высота','глубина']],['Поворот',['поворот','наклон','крен']]]){let x=el11('div','','xyz11');keys.forEach((k,i)=>x.append(number(k,label+' '+['X','Y','Z'][i])));row(label,x)}for(let [title,keys] of [['Материал',['цвет','прозрачность','свечение','ресурс']],['Компоненты',['тип','твердый','видимый']]]){let d=el11('details'),s=el11('summary','','',title);d.append(s);for(let k of keys)if(o[k]!==undefined)d.append(el11('p','','',k+': '+String(o[k])));if(title==='Компоненты')try{d.append(el11('p','','',o.components103??engine.api.компоненты(o.имя).join(', ')))}catch{}fields.append(d)}}sel.onchange=draw;draw();b.append(makeButton11('Редактировать уровень','Открыть редактор уровня для сохранения изменений в код',()=>activateWork11('Сцена')))};
$('inspectRefresh10').onclick=()=>inspect10();
if(!document.body.classList.contains('game-only')){setupDock11();applySettings10();refreshTree10();inspect10();if(settings10.focus&&settings10.workspace==='Код')requestAnimationFrame(()=>code.focus({preventScroll:true}))}
