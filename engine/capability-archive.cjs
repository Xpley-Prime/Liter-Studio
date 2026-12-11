'use strict';
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
const MAX_FILE=2*1024*1024,MAX_ARCHIVE=4*1024*1024,MAX_TOTAL=8*1024*1024,MAX_ENTRIES=128;
const fail=m=>{throw Error('ZIP: '+m)};
function bytes(value){if(value instanceof Uint8Array)return value;if(value instanceof ArrayBuffer)return new Uint8Array(value);throw Error('Ожидаются байты')}
function toBase64(value){let a=bytes(value),s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
function fromBase64(s,limit=MAX_ARCHIVE){
 if(typeof s!=='string'||s.length>Math.ceil(limit/3)*4||s.length%4||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s))throw Error('Некорректный Base64 или превышен лимит');
 const raw=atob(s);if(raw.length>limit)throw Error('Данные превышают лимит');const out=Uint8Array.from(raw,c=>c.charCodeAt(0));if(toBase64(out)!==s)throw Error('Неканонический Base64');return out
}
function pathTree(names){for(const [n,dir] of names){const parts=n.split('/');for(let i=1;i<parts.length;i++){const parent=parts.slice(0,i).join('/');if(names.has(parent)&&!names.get(parent))fail('файл является родительским путём')}}}
function pathName(value,dir=false){
 if(typeof value!=='string'||value.length<1||value.length>200||value!==value.normalize('NFC')||/[\\:\x00-\x1f\x7f]/.test(value)||value.startsWith('/'))fail('недопустимый путь');
 let n=dir&&value.endsWith('/')?value.slice(0,-1):value;
 for(const part of n.split('/'))if(!part||part==='.'||part==='..'||/[. ]$/.test(part)||/[<>|"*?]/.test(part)||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(part))fail('небезопасный путь «'+value+'»');
 if(!dir&&value.endsWith('/'))fail('ожидается файл');return n
}
const crcTable=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcTable[i]=c>>>0}
function crc32(a){let c=0xffffffff;for(const v of a)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function concat(parts,total){let out=new Uint8Array(total),offset=0;for(let p of parts){out.set(p,offset);offset+=p.length}if(offset!==total)fail('размер буфера');return out}
async function streamBytes(stream,limit,signal){
 const reader=stream.getReader(),parts=[];let total=0;
 const abort=()=>reader.cancel(signal?.reason).catch(()=>{});if(signal){signal.throwIfAborted();signal.addEventListener('abort',abort,{once:true})}
 try{while(true){signal?.throwIfAborted();let {value,done}=await reader.read();if(done)break;let chunk=bytes(value);if((total+=chunk.length)>limit){await reader.cancel('limit');fail('распакованные данные превышают лимит')}parts.push(chunk)}signal?.throwIfAborted();return concat(parts,total)}
 finally{signal?.removeEventListener('abort',abort);reader.releaseLock()}
}
async function encodeDeflate(raw,signal){
 if(typeof CompressionStream!=='function'||raw.length<128)return null;
 try{let stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));let result=await streamBytes(stream,raw.length+256,signal);return result.length<raw.length?result:null}catch(error){signal?.throwIfAborted();return null}
}
async function decodeDeflate(raw,size,signal){
 if(typeof DecompressionStream!=='function')fail('платформа не поддерживает DEFLATE');
 let stream;try{stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))}catch{fail('платформа не поддерживает raw DEFLATE')}
 try{return await streamBytes(stream,size,signal)}catch(e){signal?.throwIfAborted();fail('не удалось распаковать DEFLATE: '+e.message)}
}
async function pack(entries,{compress=true,signal}={}){
 if(!Array.isArray(entries)||entries.length>MAX_ENTRIES)fail('до '+MAX_ENTRIES+' файлов');
 let locals=[],central=[],offset=0,centralSize=0,totalRaw=0,names=new Map();
 for(let entry of entries){
  signal?.throwIfAborted();if(!entry||typeof entry!=='object')fail('неверная запись');let n=pathName(entry.name),key=n.toLowerCase();if(names.has(key))fail('повторяющийся путь');names.set(key,false);
  const raw=bytes(entry.bytes);if(raw.length>MAX_FILE||(totalRaw+=raw.length)>MAX_TOTAL)fail('превышен размер файлов');
  const fn=encoder.encode(n),crc=crc32(raw),candidate=compress?await encodeDeflate(raw,signal):null,def=candidate&&raw.length/candidate.length<=1000?candidate:null,packed=def||raw,method=def?8:0;
  const l=new Uint8Array(30),c=new Uint8Array(46),lv=new DataView(l.buffer),cv=new DataView(c.buffer),u16=(v,i,x)=>v.setUint16(i,x,true),u32=(v,i,x)=>v.setUint32(i,x,true);
  u32(lv,0,0x04034b50);u16(lv,4,20);u16(lv,6,0x800);u16(lv,8,method);u16(lv,12,33);u32(lv,14,crc);u32(lv,18,packed.length);u32(lv,22,raw.length);u16(lv,26,fn.length);
  u32(cv,0,0x02014b50);u16(cv,4,0x314);u16(cv,6,20);u16(cv,8,0x800);u16(cv,10,method);u16(cv,14,33);u32(cv,16,crc);u32(cv,20,packed.length);u32(cv,24,raw.length);u16(cv,28,fn.length);u32(cv,38,0x81a40000);u32(cv,42,offset);
  locals.push(l,fn,packed);central.push(c,fn);offset+=l.length+fn.length+packed.length;centralSize+=c.length+fn.length;
  if(offset+centralSize+22>MAX_ARCHIVE)fail('архив больше 4 МиБ')
 }
 pathTree(names);const e=new Uint8Array(22),v=new DataView(e.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
 signal?.throwIfAborted();return concat([...locals,...central,e],offset+centralSize+22)
}
async function unpack(input,{signal}={}){
 const data=bytes(input);if(data.length<22||data.length>MAX_ARCHIVE)fail('неверный размер архива');
 const v=new DataView(data.buffer,data.byteOffset,data.byteLength),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 const check=(i,n,limit=data.length)=>{if(!Number.isSafeInteger(i)||!Number.isSafeInteger(n)||i<0||n<0||i+n>limit)fail('повреждённая позиция записи')};
 let end=-1;
 for(let i=data.length-22;i>=Math.max(0,data.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===data.length){end=i;break}
 if(end<0)fail('не найден центральный каталог');
 if(u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))fail('многотомный архив не поддерживается');
 const count=u16(end+10),csize=u32(end+12),cstart=u32(end+16);if(count>MAX_ENTRIES||cstart+csize!==end)fail('размер центрального каталога');
 check(cstart,csize,end);let cursor=cstart,total=0,seen=new Map(),files=[],ranges=[];
 const decodeName=(b,flags)=>{try{if(!(flags&0x800)&&b.some(x=>x>127))fail('имя должно быть UTF-8 или ASCII');return decoder.decode(b)}catch(e){fail('некорректное имя файла')}};
 for(let j=0;j<count;j++){
  signal?.throwIfAborted();check(cursor,46,end);if(u32(cursor)!==0x02014b50)fail('центральная запись');
  const made=u16(cursor+4),flags=u16(cursor+8),method=u16(cursor+10),crc=u32(cursor+16),packed=u32(cursor+20),size=u32(cursor+24),nlen=u16(cursor+28),extra=u16(cursor+30),comment=u16(cursor+32),disk=u16(cursor+34),attr=u32(cursor+38),offset=u32(cursor+42);
  if(disk||flags&~0x808||![0,8].includes(method)||!nlen||nlen>800||size>MAX_FILE||packed>MAX_ARCHIVE||size===0xffffffff||packed===0xffffffff)fail('зашифрованная / неподдерживаемая запись');
  check(cursor+46,nlen+extra+comment,end);const nameBytes=data.subarray(cursor+46,cursor+46+nlen),rawName=decodeName(nameBytes,flags),dir=rawName.endsWith('/'),name=pathName(rawName,dir),key=name.toLowerCase();
  if(seen.has(key))fail('повторяющийся путь');seen.set(key,dir);const mode=(attr>>>16)&0xf000;
  if(mode===0xa000||((made>>>8)===3&&mode&&mode!==(dir?0x4000:0x8000)))fail('ссылка или специальный файл запрещены');
  if(dir&&(size!==0||packed!==0))fail('некорректный каталог');if(!dir&&(total+=size)>MAX_TOTAL)fail('превышен общий размер файлов');
  if(method===0&&packed!==size||method===8&&size>0&&packed===0||packed>0&&size/packed>1000)fail('недопустимый размер или коэффициент распаковки');
  check(offset,30,cstart);if(u32(offset)!==0x04034b50||u16(offset+6)!==flags||u16(offset+8)!==method)fail('локальная запись не совпадает');
  const ln=u16(offset+26),le=u16(offset+28),dataStart=offset+30+ln+le,dataEnd=dataStart+packed;check(offset+30,ln+le,cstart);check(dataStart,packed,cstart);
  if(ln!==nlen||!nameBytes.every((x,i)=>x===data[offset+30+i]))fail('имя локальной записи не совпадает');
  let rangeEnd=dataEnd;
  if(flags&8){check(dataEnd,12,cstart);let descriptor=dataEnd;if(u32(descriptor)===0x08074b50){descriptor+=4;check(descriptor,12,cstart)}if(u32(descriptor)!==crc||u32(descriptor+4)!==packed||u32(descriptor+8)!==size)fail('повреждённый дескриптор');rangeEnd=descriptor+12}
  else if(u32(offset+14)!==crc||u32(offset+18)!==packed||u32(offset+22)!==size)fail('размер локальной записи не совпадает');
  if(ranges.some(r=>offset<r.end&&rangeEnd>r.start))fail('перекрывающиеся записи');ranges.push({start:offset,end:rangeEnd});
  if(!dir){const raw=method===0?data.slice(dataStart,dataEnd):await decodeDeflate(data.subarray(dataStart,dataEnd),size,signal);if(raw.length!==size||crc32(raw)!==crc)fail('контрольная сумма или размер не совпадают');files.push({name,bytes:raw})}
  cursor+=46+nlen+extra+comment
 }
 if(cursor!==end)fail('лишние данные центрального каталога');pathTree(seen);signal?.throwIfAborted();return files
}
function textToBase64(value){if(typeof value!=='string'||value.length>MAX_FILE)throw Error('Текст больше лимита');const a=encoder.encode(value);if(a.length>MAX_FILE)throw Error('Текст больше 2 МиБ');return toBase64(a)}
function base64ToText(value){return decoder.decode(fromBase64(value,MAX_FILE))}
function hex(a){return [...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function utf8(v,limit=MAX_FILE){if(typeof v!=='string'||v.length>limit)throw Error('Требуется ограниченный текст');let a=encoder.encode(v);if(a.length>limit)throw Error('Текст превышает лимит');return a}
function subtle(){if(!globalThis.crypto?.subtle)throw Error('WebCrypto недоступен на этой платформе');return globalThis.crypto.subtle}
async function sha256(v){return hex(await subtle().digest('SHA-256',utf8(v)))}
async function hmacSha256(key,value){const s=subtle(),raw=utf8(key,65536);if(!raw.length)throw Error('Ключ HMAC пуст');let k=await s.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await s.sign('HMAC',k,utf8(value)))}
function randomBase64(n){if(!Number.isInteger(n)||n<1||n>4096||!globalThis.crypto?.getRandomValues)throw Error('Криптографические байты: 1..4096, WebCrypto');return toBase64(globalThis.crypto.getRandomValues(new Uint8Array(n)))}
module.exports={pack,unpack,pathName,crc32,toBase64,fromBase64,textToBase64,base64ToText,utf8,sha256,hmacSha256,randomBase64,MAX_FILE,MAX_ARCHIVE,MAX_TOTAL,MAX_ENTRIES};
