'use strict';
const LiterAssets=new Map();
function* objGeometry34(text){
 const vertices=[],uv=[],normals=[],faces=[],triangles=[];
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 const lookup=(key,rows)=>{const n=Number(key);return rows[n<0?rows.length+n:n-1]};
 let cursor=0,lines=0,polygonId=0,authoredPolygon=null,currentMaterial=null;
 while(cursor<text.length){
  let end=text.indexOf('\n',cursor);if(end<0)end=text.length;
  if(end-cursor>1048576)throw Error('OBJ: слишком длинная строка');
  const raw=text.slice(cursor,end),annotation=raw.match(/^\s*#\s*liter-poly\s+(\d+)\s*$/);
  if(annotation&&Number(annotation[1])<=1000000000)authoredPolygon=Number(annotation[1]);
  const line=raw.split('#',1)[0].trim();
  cursor=end+1;
  if(++lines%256===0)yield;
  if(!line)continue;
  const [kind,...values]=line.split(/\s+/,20004);
  if(values.length>20002)throw Error('OBJ: слишком много элементов в строке');
  if(kind==='v'||kind==='vt'||kind==='vn'){
   if(vertices.length+uv.length+normals.length>=240000)throw Error('OBJ: слишком много записей координат');
   const count=kind==='vt'?2:3,point=values.slice(0,count).map(Number);
   if(point.length!==count||!point.every(v=>Number.isFinite(v)&&Math.abs(v)<=3.4e38))throw Error('Некорректные координаты OBJ');
   if(kind==='v'){
    vertices.push(point);
    for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],point[i]);hi[i]=Math.max(hi[i],point[i])}
   }else if(kind==='vt')uv.push(point);else normals.push(point);
  }else if(kind==='usemtl'){const name=values.join(' ');currentMaterial=name&&name!=='__liter_default__'?name.slice(0,160):null}
  else if(kind==='f'){
   if(values.length<3)throw Error('OBJ: грань должна содержать хотя бы три вершины');
   if(values.length-2>20000-faces.length)throw Error('OBJ: максимум 20 000 треугольников');
   const polygon=values.map(value=>{
    if(value.length>96||! /^-?\d+(?:\/(?:-?\d+)?(?:\/(?:-?\d+)?)?)?$/.test(value))throw Error('Неверный индекс OBJ');
    const [p,t,n]=value.split('/'),point=lookup(p,vertices);
    if(t&&!lookup(t,uv)||n&&!lookup(n,normals))throw Error('Неверный индекс текстуры или нормали OBJ');
    if(!point)throw Error('Неверный индекс вершины OBJ');
    return {p:point,vi:Number(p)<0?vertices.length+Number(p):Number(p)-1,t:lookup(t,uv)||[0,0],n:lookup(n,normals)};
   });
   for(let i=1;i<polygon.length-1;i++){const triangle=[polygon[0],polygon[i],polygon[i+1]];triangle.polygon=authoredPolygon??polygonId;triangle.material=currentMaterial;faces.push(triangle)}authoredPolygon=null;polygonId++;
  }
 }
 if(!faces.length)throw Error('OBJ не содержит граней');
 const size=hi.map((x,i)=>x-lo[i]),scale=Math.max(...size)||1;
 for(let k=0;k<faces.length;k++){
  if(k&&k%128===0)yield;
  const face=faces[k],p=face.map(v=>v.p.map((x,i)=>(x-(lo[i]+hi[i])/2)/scale));
  const a=p[1].map((x,i)=>x-p[0][i]),b=p[2].map((x,i)=>x-p[0][i]);
  const normal=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=Math.hypot(...normal)||1;
  triangles.push({p,vi:face.map(v=>v.vi),polygon:face.polygon,material:face.material,n:face.map(v=>v.n||normal.map(x=>x/length)),uv:face.map(v=>v.t)});
 }
 return {size:size.map(x=>Math.max(.001,x/scale)),sourceScale:scale,sourceSize:size.slice(),sourceCenter:lo.map((v,i)=>(v+hi[i])/2),triangles};
}
function parseOBJ(text){
 const iterator=objGeometry34(text);let result;
 do{result=iterator.next()}while(!result.done);
 return result.value;
}
function yieldWorkspace34(){
 return new Promise(resolve=>setTimeout(resolve,0));
}
async function decodeOBJ34(text,signal){
 const iterator=objGeometry34(text);let start=performance.now();
 for(;;){
  signal?.throwIfAborted();const result=iterator.next();if(result.done)return result.value;
  if(performance.now()-start>=8){await yieldWorkspace34();start=performance.now()}
 }
}
function dataURL(f){return new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)})}
let nextFont31=0,guiElementId32=0;
async function decodeFont31(name,data,signal){
 const header=/^data:font\/(ttf|otf|woff2?);base64,/i.exec(data);
 if(!header)throw Error('Ожидается файл шрифта TTF, OTF, WOFF или WOFF2');
 const bytes=Uint8Array.from(atob(data.slice(header[0].length)),c=>c.charCodeAt(0));
 const face=new FontFace('LiterFont_'+(++nextFont31),bytes);
 await face.load();signal?.throwIfAborted();
 return {name,kind:'font',data,face,users:0};
}
async function decodeAsset(name,kind,data,signal){signal?.throwIfAborted();if(typeof name!=='string'||!name||name.length>200||typeof data!=='string'||data.length>32*1024*1024)throw Error('Неверный ресурс');if(kind==='font')return decodeFont31(name,data,signal);if(kind==='model')return {name,kind,data,model:await decodeOBJ34(data,signal)};if(!['image','audio'].includes(kind)||!data.slice(0,12).toLowerCase().startsWith('data:'+kind+'/'))throw Error('Неверный тип ресурса');if(kind==='image'){if(/^data:image\/svg\+xml(?:[;,])/i.test(data)){if(data.length>1600000)throw Error('SVG: ресурс слишком большой');const i=data.indexOf(','),head=data.slice(0,i),payload=data.slice(i+1);if(i<0||!/^data:image\/svg\+xml(?:;charset=utf-8)?(?:;base64)?$/i.test(head))throw Error('SVG: неподдерживаемый data URL');let bytes;if(/;base64$/i.test(head))bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));else bytes=new TextEncoder().encode(decodeURIComponent(payload));signal?.throwIfAborted();const converted=await LiterSvgIcon.rasterize(new File([bytes],name.endsWith('.svg')?name:name+'.svg',{type:'image/svg+xml'}));data=converted.data;signal?.throwIfAborted()}const img=await LiterProjectCodec.decodeRaster(data,signal);let c=document.createElement('canvas');let s=Math.min(1,512/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));let x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);return {name,kind,data,image:c}}return {name,kind,data}}
function retroImage(a){if(a.retro)return a.retro;let c=document.createElement('canvas'),s=Math.min(1,96/Math.max(a.image.width,a.image.height));c.width=Math.max(1,Math.round(a.image.width*s));c.height=Math.max(1,Math.round(a.image.height*s));let x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(a.image,0,0,c.width,c.height);let d=x.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4)for(let k=0;k<3;k++)d.data[i+k]=Math.round(d.data[i+k]/8)*8;x.putImageData(d,0,0);return a.retro=c.toDataURL()}
