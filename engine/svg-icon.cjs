'use strict';
const NS='http://www.w3.org/2000/svg',XLINK='http://www.w3.org/1999/xlink',XMLNS='http://www.w3.org/2000/xmlns/';
const maxSvg=256*1024, maxNodes=1500, maxExpanded=5000, maxDepth=40;
const tags=new Set('svg g path rect circle ellipse line polyline polygon defs linearGradient radialGradient stop clipPath mask use text tspan title desc'.split(' '));
const styleAttrs=new Set('fill fill-opacity fill-rule stroke stroke-opacity stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset opacity clip-path clip-rule mask color stop-color stop-opacity font-size font-weight font-family text-anchor dominant-baseline vector-effect shape-rendering'.split(' '));
const numberAttrs=new Set('x y width height rx ry cx cy r x1 x2 y1 y2 fx fy fr dx dy stroke-width stroke-miterlimit stroke-dashoffset font-size'.split(' '));
const opacityAttrs=new Set('opacity fill-opacity stroke-opacity stop-opacity offset'.split(' '));
const colorAttrs=new Set(['fill','stroke','color','stop-color']);
const enumAttrs={ 'fill-rule':/^(nonzero|evenodd)$/, 'clip-rule':/^(nonzero|evenodd)$/, 'stroke-linecap':/^(butt|round|square)$/, 'stroke-linejoin':/^(miter|round|bevel)$/, 'gradientUnits':/^(userSpaceOnUse|objectBoundingBox)$/, 'clipPathUnits':/^(userSpaceOnUse|objectBoundingBox)$/, 'maskUnits':/^(userSpaceOnUse|objectBoundingBox)$/, 'maskContentUnits':/^(userSpaceOnUse|objectBoundingBox)$/, 'spreadMethod':/^(pad|reflect|repeat)$/, 'vector-effect':/^(none|non-scaling-stroke)$/, 'shape-rendering':/^(auto|optimizeSpeed|crispEdges|geometricPrecision)$/, 'text-anchor':/^(start|middle|end)$/, 'dominant-baseline':/^(auto|middle|central|hanging|alphabetic|text-before-edge|text-after-edge)$/, 'font-weight':/^(normal|bold|[1-9]00)$/};
const idRe=/^[A-Za-z_][A-Za-z0-9_.:-]{0,79}$/;
const numberRe=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?:%|px|pt|em|ex|mm|cm|in)?$/;
const fail=m=>{throw Error('SVG: '+m)};
function numeric(v){if(!numberRe.test(v)||Math.abs(parseFloat(v))>1000000||!Number.isFinite(parseFloat(v)))fail('некорректное числовое значение');return v}
function numbers(v,allowed,max=10000){
 if(v.length>max||!allowed.test(v))fail('некорректные координаты');
 let raw=v.match(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/g)||[];
 if(raw.length>10000||raw.some(n=>!Number.isFinite(Number(n))||Math.abs(Number(n))>1000000))fail('слишком сложные координаты');return raw.map(Number)
}
function localUrl(v,refs){let m=/^url\(\s*['"]?#([A-Za-z_][A-Za-z0-9_.:-]{0,79})['"]?\s*\)$/.exec(v);if(!m)return false;refs.push(m[1]);return true}
function valueOf(name,raw,refs){
 const v=String(raw).trim();if(!v||v.length>20000||/[\x00-\x08\x0b\x0c\x0e-\x1f\\]/.test(v))fail('некорректный атрибут '+name);
 if(name==='id'){if(!idRe.test(v))fail('неверный ID');return v}
 if(colorAttrs.has(name)){
  if((name==='fill'||name==='stroke')&&localUrl(v,refs))return v;
  if(/^(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]{1,30}|(?:rgb|rgba|hsl|hsla)\([0-9eE+.,% /-]+\))$/.test(v))return v;
  fail('цвет или ссылка не поддерживаются')
 }
 if(name==='clip-path'||name==='mask'){if(v==='none'||localUrl(v,refs))return v;fail('только локальная ссылка в '+name)}
 if(name==='href'){if(v[0]==='#'&&idRe.test(v.slice(1))){refs.push(v.slice(1));return v}fail('только локальная href-ссылка')}
 if(name==='d'){if(v.length>16000)fail('длинный путь');numbers(v,/^[MmZzLlHhVvCcSsQqTtAa0-9eE+.,\s-]+$/,16000);if((v.match(/[MmZzLlHhVvCcSsQqTtAa]/g)||[]).length>2500)fail('слишком длинный путь');return v}
 if(name==='points'||name==='viewBox'){let n=numbers(v,/^[0-9eE+.,\s-]+$/,16000);if(name==='viewBox'&&(n.length!==4||n[2]<=0||n[3]<=0))fail('неверный viewBox');if(name==='points'&&(n.length<2||n.length%2))fail('неверные точки');return v}
 if(name==='transform'||name==='gradientTransform'){
  const matches=[...v.matchAll(/(?:matrix|translate|scale|rotate|skewX|skewY)\s*\(([0-9eE+.,\s-]+)\)/g)];if(!matches.length||matches.length>32||v.replace(/(?:matrix|translate|scale|rotate|skewX|skewY)\s*\([0-9eE+.,\s-]+\)/g,'').replace(/[\s,]/g,''))fail('неверное преобразование');for(let m of matches)numbers(m[1],/^[0-9eE+.,\s-]+$/,1024);return v
 }
 if(numberAttrs.has(name))return numeric(v);
 if(opacityAttrs.has(name)){numeric(v);const n=parseFloat(v);if(n<0||n>(v.endsWith('%')?100:1)||(!v.endsWith('%')&&/[a-zA-Z]$/.test(v)))fail('неверная прозрачность/смещение');return v}
 if(name==='stroke-dasharray'){if(v==='none')return v;let a=v.split(/[\s,]+/);if(a.length>32)fail('слишком много штрихов');for(const i of a){numeric(i);let d=parseFloat(i);if(d<0||(d>0&&d<.1))fail('слишком мелкий штрих')}return v}
 if(name==='font-family'){if(v.length<=100&&/^[\p{L}\p{N} "'_,.-]+$/u.test(v))return v;fail('некорректное имя шрифта')}
 if(name==='preserveAspectRatio'){if(/^(?:none|x(?:Min|Mid|Max)Y(?:Min|Mid|Max)(?:\s+(?:meet|slice))?)$/.test(v))return v;fail('неверное соотношение сторон')}
 if(enumAttrs[name]?.test(v))return v;
 fail('неподдерживаемый атрибут '+name)
}
function sanitizeSvg(source,doc=globalThis.document){
 if(typeof source!=='string'||new TextEncoder().encode(source).length>maxSvg||/<!DOCTYPE|<!ENTITY|<\?(?!xml\s+version\s*=)/i.test(source))fail('DTD, сущности, инструкции или слишком большой файл');
 const parsed=new DOMParser().parseFromString(source,'image/svg+xml'),original=parsed.documentElement;
 if(!original||original.namespaceURI!==NS||original.localName!=='svg'||parsed.querySelector('parsererror'))fail('неверный XML');
 const clean=doc.implementation.createDocument(NS,'svg',null),root=clean.documentElement,ids=new Map(),refs=new Map();let count=0,textCount=0,pathCommands=0;
 function visit(node,out,depth){
  if(++count>maxNodes||depth>maxDepth)fail('слишком сложное изображение');
  if(node.namespaceURI!==NS||!tags.has(node.localName))fail('неподдерживаемый элемент '+node.localName);
  const links=[];refs.set(out,links);let style=null;
  for(const attr of node.attributes){
   if(attr.namespaceURI===XMLNS){if(!['xmlns','xmlns:xlink'].includes(attr.name)||![NS,XLINK].includes(attr.value))fail('неподдерживаемое пространство имён');continue}
   if(attr.name==='style'&&!attr.namespaceURI){style=attr.value;continue}
   if(attr.namespaceURI&&!(attr.namespaceURI===XLINK&&attr.localName==='href'))fail('неподдерживаемое пространство имён атрибута');
   const n=attr.localName;if(n==='href'&&!['use','linearGradient','radialGradient'].includes(node.localName))fail('href не поддерживается для '+node.localName);
   const val=valueOf(n,attr.value,links);if(n==='d'&&(pathCommands+=(val.match(/[MmZzLlHhVvCcSsQqTtAa]/g)||[]).length)>5000)fail('слишком много команд путей');
   if(n==='id'){if(ids.has(val))fail('повторяющийся ID');ids.set(val,out)}
   out.setAttribute(n,val)
  }
  if(style!==null){if(style.length>4000||/[{}@\\!]/.test(style))fail('неподдерживаемый стиль');for(const rule of style.split(';')){if(!rule.trim())continue;const i=rule.indexOf(':');if(i<1)fail('неверный стиль');const name=rule.slice(0,i).trim();if(!styleAttrs.has(name))fail('неподдерживаемый стиль '+name);out.setAttribute(name,valueOf(name,rule.slice(i+1),links))}}
  for(const child of node.childNodes){
   if(child.nodeType===1){const e=clean.createElementNS(NS,child.localName);visit(child,e,depth+1);out.appendChild(e)}
   else if(child.nodeType===3||child.nodeType===4){let t=child.nodeValue||'';if(t.trim()){if(!['text','tspan','title','desc'].includes(node.localName)||(textCount+=t.length)>1024)fail('неподдерживаемый текст');out.appendChild(clean.createTextNode(t))}}
   else if(child.nodeType!==8)fail('неподдерживаемый XML-узел')
  }
 }
 visit(original,root,0);
 let box;
 if(root.hasAttribute('viewBox'))box=numbers(root.getAttribute('viewBox'),/^[0-9eE+.,\s-]+$/);
 else{let w=root.getAttribute('width'),h=root.getAttribute('height');if(!w||!h||!numberRe.test(w)||!numberRe.test(h)||w.endsWith('%')||h.endsWith('%')||parseFloat(w)<=0||parseFloat(h)<=0||(w.match(/[a-z]+$/i)?.[0]||'px')!==(h.match(/[a-z]+$/i)?.[0]||'px'))fail('нужен viewBox или положительные width/height');box=[0,0,parseFloat(w),parseFloat(h)];root.setAttribute('viewBox',box.join(' '))}
 if(box.length!==4||box[2]<=0||box[3]<=0||box[2]>100000||box[3]>100000)fail('неверный размер');
 const stack=new Set(),memo=new Map();
 function expanded(node){if(stack.has(node))fail('циклическая ссылка');if(memo.has(node))return memo.get(node);stack.add(node);let cost=1;for(const child of node.children){cost+=expanded(child);if(cost>maxExpanded)fail('слишком много развёрнутых элементов')}for(const ref of refs.get(node)||[]){let target=ids.get(ref);if(!target)fail('неизвестная локальная ссылка '+ref);cost+=expanded(target);if(cost>maxExpanded)fail('слишком много развёрнутых ссылок')}stack.delete(node);memo.set(node,cost);return cost}
 expanded(root);const scale=512/Math.max(box[2],box[3]),width=Math.max(1,Math.round(box[2]*scale)),height=Math.max(1,Math.round(box[3]*scale));root.setAttribute('width',String(width));root.setAttribute('height',String(height));
 return {source:new XMLSerializer().serializeToString(clean),width,height,nodes:count}
}
async function rasterize(file,doc=globalThis.document){
 if(!file||typeof file.name!=='string'||!Number.isFinite(file.size)||file.size<=0)throw Error('Не выбран файл иконки');
 let blob,format;
 if(/\.svg$/i.test(file.name)||file.type==='image/svg+xml'){
  if(file.size>maxSvg)fail('файл больше 256 КиБ');let raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());const parsed=sanitizeSvg(raw,doc);blob=new Blob([parsed.source],{type:'image/svg+xml'});format='SVG'
 }else if(/\.png$/i.test(file.name)||file.type==='image/png'){
  if(file.size>8*1024*1024)throw Error('PNG больше 8 МиБ');let b=new Uint8Array(await file.slice(0,33).arrayBuffer());
  if(b.length<33||![137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v)||String.fromCharCode(...b.slice(12,16))!=='IHDR')throw Error('Не PNG');let view=new DataView(b.buffer),w=view.getUint32(16),h=view.getUint32(20);if(w<1||h<1||w>4096||h>4096)throw Error('PNG: размеры 1..4096');blob=file;format='PNG'
 }else throw Error('Поддерживаются PNG и безопасный SVG');
 let url=URL.createObjectURL(blob),img=new Image(),timer;
 try{
  img.src=url;await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Не удалось декодировать иконку за 10 секунд')),10000)})]);
  const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h||w>4096||h>4096)throw Error('Некорректные размеры изображения');
  let ratio=Math.min(1,512/Math.max(w,h)),canvas=doc.createElement('canvas');canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));let g=canvas.getContext('2d');if(!g)throw Error('Не удалось создать холст');g.drawImage(img,0,0,canvas.width,canvas.height);
  return {data:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height,format}
 }finally{clearTimeout(timer);URL.revokeObjectURL(url)}
}
module.exports={sanitizeSvg,rasterize};
