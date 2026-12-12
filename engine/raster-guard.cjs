'use strict';
// Bound both sides and area before asking the browser to allocate the decoded frame.
function dimensions(w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1)throw Error('Повреждён заголовок изображения');
 if(w>8192||h>8192||w*h>33554432)throw Error('Изображение слишком большое');
 return {width:w,height:h};
}
function rasterHeader(data){
 const head=/^data:image\/[a-z0-9.+-]+(?:;charset=[a-z0-9-]+)?;base64,/i.exec(data);
 if(!head||data.length>32*1024*1024)throw Error('Некорректные данные изображения');
 // Do not decode a whole multi-megabyte data URL just to read its size.
 const start=head[0].length;
 let bytes;
 function read(n){
  try{bytes=atob(data.slice(start,start+n))}catch{throw Error('Повреждены данные изображения')}
 }
 read(128);
 const invalid=()=>{throw Error('Повреждён или не поддерживается заголовок изображения')};
 const at=i=>{if(i>=bytes.length)invalid();return bytes.charCodeAt(i)};
 const be=i=>256*at(i)+at(i+1),le=i=>at(i)+256*at(i+1);
 const big=i=>be(i)*65536+be(i+2),little=i=>le(i)+le(i+2)*65536;
 if(bytes.startsWith('\x89PNG\r\n\x1a\n')){
  if(big(8)!==13||bytes.slice(12,16)!=='IHDR')invalid();
  return dimensions(big(16),big(20));
 }
 if(/^GIF8[79]a/.test(bytes))return dimensions(le(6),le(8));
 if(bytes.startsWith('BM')){
  if(little(14)===12)return dimensions(le(18),le(20));
  return dimensions(little(18),Math.abs(little(22)|0));
 }
 if(bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP'){
  switch(bytes.slice(12,16)){
   case 'VP8X':return dimensions(le(24)+65536*at(26)+1,le(27)+65536*at(29)+1);
   case 'VP8L':if(at(20)!==47)invalid();return dimensions(1+(le(21)&16383),1+((little(21)>>>14)&16383));
   case 'VP8 ':return dimensions(le(26)&16383,le(28)&16383);
  }
  invalid();
 }
 if(bytes.startsWith('\xff\xd8')){
  read(2*1024*1024);
  let p=2;
  while(p<bytes.length){
   if(at(p++)!==255)invalid();
   while(at(p)===255)p++;
   const marker=at(p++);
   if(marker===1||marker>=208&&marker<=215)continue;
   if(marker===218||marker===217)invalid();
   const length=be(p);
   if(length<2||p+length>bytes.length)invalid();
   if(marker>=192&&marker<=207&&![196,200,204].includes(marker)){
    if(length<8)invalid();return dimensions(be(p+5),be(p+3));
   }
   p+=length;
  }
 }
 if(bytes.slice(4,8)==='ftyp'&&/avif|avis/.test(bytes.slice(8,48))){
  read(2*1024*1024);let largest=null,steps=0;
  function boxes(p,end,depth){
   while(p+8<=end){
    if(++steps>16384)invalid();
    const length=big(p),kind=bytes.slice(p+4,p+8);
    if(length<8||length>end-p)break;
    if(kind==='ispe'&&length>=20){
     const d=dimensions(big(p+12),big(p+16));
     if(!largest||largest.width*largest.height<d.width*d.height)largest=d;
    }else if(depth<3&&['meta','iprp','ipco'].includes(kind))boxes(p+(kind==='meta'?12:8),p+length,depth+1);
    p+=length;
   }
  }
  boxes(0,bytes.length,0);if(largest)return largest;
 }
 if(bytes.startsWith('\x00\x00\x01\x00')&&le(4)>0&&le(4)<=256){
  read(8192);let width=0,height=0;
  for(let n=0;n<le(4);n++){
   width=Math.max(width,at(6+n*16)||256);height=Math.max(height,at(7+n*16)||256);
  }
  return dimensions(width,height);
 }
 invalid();
}
async function decodeRaster(data,signal){
 signal?.throwIfAborted();rasterHeader(data);
 const img=new Image();let timer,cancel;
 try{
  const stop=new Promise((_,reject)=>{
   cancel=()=>reject(signal.reason);
   signal?.addEventListener('abort',cancel,{once:true});
   timer=setTimeout(()=>reject(Error('Превышено время декодирования изображения')),15000);
  });
  img.src=data;
  await Promise.race([img.decode(),stop]);
  signal?.throwIfAborted();dimensions(img.naturalWidth,img.naturalHeight);return img;
 }catch(error){img.removeAttribute('src');throw error}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
module.exports={rasterHeader,decodeRaster};
