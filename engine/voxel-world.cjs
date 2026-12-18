'use strict';
const COORD=4096,MAX_BATCH=65536,MAX_MATERIALS=256,MAX_TRIANGLES=20000,MAX_CHUNKS=256;
const fail=m=>{throw Error('Воксели: '+m)},finite=v=>typeof v==='number'&&Number.isFinite(v),plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
function coords(x,y,z){const a=[x,y,z];if(!a.every(v=>Number.isInteger(v)&&v>=-COORD&&v<COORD))fail('координаты ячейки — целые -4096..4095');return a}
function idValue(id){if(!Number.isInteger(id)||id<0||id>65535)fail('ID блока 0..65535');return id}
const key3=(x,y,z)=>x+','+y+','+z,key2=(x,z)=>x+','+z,decodeKey=k=>k.split(',').map(Number);
function range(value,min,max,label){if(!finite(value)||value<min||value>max)fail(label);return value}
function material(raw){
 if(!plain(raw))fail('описание блока должно быть словарём');const allowed=['id','цвет','текстура','твёрдый'];for(const k of Object.keys(raw))if(!allowed.includes(k))fail('неизвестное поле блока '+k);
 let id=idValue(raw.id),color=raw.цвет??'#aab4ae',texture=raw.текстура??null,solid=raw.твёрдый??true;
 if(id===0||typeof color!=='string'||!color.trim()||color.length>50||texture!==null&&(typeof texture!=='string'||!texture||texture.length>200)||typeof solid!=='boolean')fail('некорректное описание блока');
 return {id,цвет:color,текстура:texture,твёрдый:solid}
}
class World{
 constructor({chunkSize=16,blockSize=1,origin=[0,0,0],maxChunks=MAX_CHUNKS}={}){
  if(![8,16].includes(chunkSize)||!Number.isInteger(maxChunks)||maxChunks<1||maxChunks>MAX_CHUNKS||!Array.isArray(origin)||origin.length!==3||!origin.every(v=>finite(v)&&Math.abs(v)<=1000000))fail('чанк 8/16, до 256 чанков и конечный origin');
  this.n=chunkSize;this.blockSize=range(blockSize,.1,10,'размер блока 0.1..10');this.origin=origin.slice();this.maxChunks=maxChunks;
  this.chunks=new Map();this.columns=new Map();this.palette=new Map([[1,material({id:1})]]);this.dirty=new Set();this.changes=new Map();this.changeOverflow=false;this.cells=0;this.revision=0
 }
 locate(x,y,z){let n=this.n,c=[Math.floor(x/n),Math.floor(y/n),Math.floor(z/n)],l=[x-c[0]*n,y-c[1]*n,z-c[2]*n];return {c,l,key:key3(...c),index:l[0]+n*(l[1]+n*l[2])}}
 validId(id){idValue(id);if(id!==0&&!this.palette.has(id))fail('ID блока не зарегистрирован: '+id);return id}
 define(id,color='#aab4ae',texture=null,solid=true){
  let m=material({id,цвет:color,текстура:texture,твёрдый:solid});if(!this.palette.has(id)&&this.palette.size>=MAX_MATERIALS)fail('до 256 типов блоков');
  this.palette.set(id,m);for(let [k,c] of this.chunks)if(c.data.includes(id))this.dirty.add(k);this.revision++;return {...m}
 }
 get(x,y,z){coords(x,y,z);return this.getRaw(x,y,z)}
 getRaw(x,y,z){if(x< -COORD||x>=COORD||y< -COORD||y>=COORD||z< -COORD||z>=COORD)return 0;let l=this.locate(x,y,z);return this.chunks.get(l.key)?.data[l.index]||0}
 solid(id){return this.palette.get(id)?.твёрдый===true}
 addChunk(l){if(this.chunks.size>=this.maxChunks)fail('лимит чанков');let c={coord:l.c.slice(),data:new Uint16Array(this.n**3),count:0,revision:0};this.chunks.set(l.key,c);let k=key2(l.c[0],l.c[2]),ys=this.columns.get(k);if(!ys)this.columns.set(k,ys=new Set());ys.add(l.c[1]);return c}
 dropChunk(k,c){this.chunks.delete(k);let column=key2(c.coord[0],c.coord[2]),ys=this.columns.get(column);ys?.delete(c.coord[1]);if(!ys?.size)this.columns.delete(column)}
 touch(l){this.stream?.invalidate(l.key);this.dirty.add(l.key);for(let d=0;d<3;d++){if(l.l[d]===0){let r=l.c.slice();r[d]--;let key=key3(...r);if(this.chunks.has(key))this.dirty.add(key)}if(l.l[d]===this.n-1){let r=l.c.slice();r[d]++;let key=key3(...r);if(this.chunks.has(key))this.dirty.add(key)}}}
 record(x,y,z,id){if(this.changeOverflow)return;let key=key3(x,y,z);if(!this.changes.has(key)&&this.changes.size>=MAX_BATCH){this.changes.clear();this.changeOverflow=true;return}this.changes.set(key,[x,y,z,id])}
 set(x,y,z,id){coords(x,y,z);this.validId(id);return this.setRaw(x,y,z,id)}
 setRaw(x,y,z,id){
  let l=this.locate(x,y,z),c=this.chunks.get(l.key),old=c?.data[l.index]||0;if(old===id)return false;if(!c){if(id===0)return false;c=this.addChunk(l)}
  if(!old&&id){c.count++;this.cells++}else if(old&&!id){c.count--;this.cells--}
  c.data[l.index]=id;c.revision++;this.revision++;this.touch(l);this.record(x,y,z,id);if(!c.count)this.dropChunk(l.key,c);return true
 }
 batch(edits){
  if(!Array.isArray(edits)||edits.length>MAX_BATCH)fail('до 65536 изменений за пакет');const unique=new Map(),counts=new Map();
  for(let e of edits){if(!Array.isArray(e)||e.length!==4)fail('изменение [x,y,z,id]');let [x,y,z,id]=e;coords(x,y,z);this.validId(id);unique.set(key3(x,y,z),e.slice())}
  for(let e of unique.values()){let [x,y,z,id]=e,l=this.locate(x,y,z),old=this.getRaw(x,y,z),count=counts.has(l.key)?counts.get(l.key):(this.chunks.get(l.key)?.count||0);counts.set(l.key,count+Number(id!==0)-Number(old!==0))}
  let final=this.chunks.size;for(let [key,n] of counts){if(n>0&&!this.chunks.has(key))final++;if(n===0&&this.chunks.has(key))final--}if(final>this.maxChunks)fail('пакет превысит лимит чанков');
  let changed=0;for(let e of unique.values())if(!e[3]&&this.setRaw(...e))changed++;for(let e of unique.values())if(e[3]&&this.setRaw(...e))changed++;return changed
 }
 fill(x1,y1,z1,x2,y2,z2,id){
  coords(x1,y1,z1);coords(x2,y2,z2);this.validId(id);let lo=[Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2)],hi=[Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2)];if(lo.reduce((p,v,i)=>p*(hi[i]-v+1),1)>MAX_BATCH)fail('до 65536 ячеек за заполнение');
  let edits=[];for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++)edits.push([x,y,z,id]);return this.batch(edits)
 }
 takeDirty(limit=4){if(!Number.isInteger(limit)||limit<1||limit>MAX_CHUNKS)fail('лимит обновления 1..256');let out=[];for(let key of this.dirty){out.push(key);this.dirty.delete(key);if(out.length>=limit)break}return out}
 mark(key){this.dirty.add(key)}
 mesh(key){
  let c=this.chunks.get(key);if(!c)return {key,coord:decodeKey(key),pieces:[],faces:0,quads:0,triangles:0};
  const n=this.n,base=c.coord.map(v=>v*n),stride=[1,n,n*n],pieces=[],mask=new Uint16Array(n*n);let tris=[],faces=0,quads=0,triangleCount=0;
  const point=p=>p.map(v=>v/n-.5),tri=(a,b,d,normal,uv,mat)=>{tris.push({p:[point(a),point(b),point(d)],n:[normal.slice(),normal.slice(),normal.slice()],uv,material:'v'+mat});triangleCount++;if(tris.length>=MAX_TRIANGLES){pieces.push(tris);tris=[]}};
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
   let u=(axis+1)%3,v=(axis+2)%3,normal=[0,0,0];normal[axis]=sign;
   for(let layer=0;layer<n;layer++){
    mask.fill(0);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const index=layer*stride[axis]+i*stride[u]+j*stride[v],id=c.data[index];if(!id)continue;let neighbor;if(layer+sign>=0&&layer+sign<n)neighbor=c.data[index+sign*stride[axis]];else{let world=base.slice();world[axis]+=layer+sign;world[u]+=i;world[v]+=j;neighbor=this.getRaw(...world)}if(!neighbor){mask[i+n*j]=id;faces++}}
    for(let j=0;j<n;j++)for(let i=0;i<n;){let id=mask[i+n*j];if(!id){i++;continue}let w=1,h=1,merge=!this.palette.get(id)?.текстура;
     if(merge){while(i+w<n&&mask[i+w+n*j]===id)w++;outer:while(j+h<n){for(let k=0;k<w;k++)if(mask[i+k+n*(j+h)]!==id)break outer;h++}}
     for(let y=0;y<h;y++)for(let x=0;x<w;x++)mask[i+x+n*(j+y)]=0;
     let a=[0,0,0];a[axis]=layer+(sign>0?1:0);a[u]=i;a[v]=j;let b=a.slice(),d=a.slice(),e=a.slice();b[u]+=w;d[u]+=w;d[v]+=h;e[v]+=h;
     const q=sign>0?[a,b,d,e]:[a,e,d,b];tri(q[0],q[1],q[2],normal,[[0,0],[1,0],[1,1]],id);tri(q[0],q[2],q[3],normal,[[0,0],[1,1],[0,1]],id);quads++;i+=w
    }
   }
  }
  if(tris.length)pieces.push(tris);return {key,coord:c.coord.slice(),pieces,faces,quads,triangles:triangleCount}
 }
 changed(clear=false){if(typeof clear!=='boolean')fail('флаг очистки да/нет');if(this.changeOverflow)fail('слишком много изменений, используйте полный снимок');let rows=[...this.changes.values()].map(x=>x.slice());if(clear)this.changes.clear();return rows}
 clearChanges(){this.changes.clear();this.changeOverflow=false;return true}
 validChunk(coord){if(!Array.isArray(coord)||coord.length!==3||!coord.every(k=>Number.isInteger(k)&&k*this.n>=-COORD&&(k+1)*this.n<=COORD))fail('неверные координаты чанка');return coord}
 chunkSnapshot(cx,cy,cz){let coord=this.validChunk([cx,cy,cz]),c=this.chunks.get(key3(...coord));if(!c)return null;let runs=[],last=c.data[0],count=1;for(let i=1;i<c.data.length;i++){let id=c.data[i];if(id===last)count++;else{runs.push(count,last);count=1;last=id}}runs.push(count,last);return {coord:c.coord.slice(),runs}}
 touchChunk(coord){let key=key3(...coord);this.stream?.invalidate(key);this.dirty.add(key);for(let d=0;d<3;d++)for(let sign of [-1,1]){let c=coord.slice();c[d]+=sign;let k=key3(...c);if(this.chunks.has(k))this.dirty.add(k)}}
 applyChunk(row){return this.installChunk(this.decodeChunk(row))}
 decodeChunk(row){
  if(!plain(row)||Object.keys(row).some(k=>!['coord','runs'].includes(k))||!Array.isArray(row.coord)||!Array.isArray(row.runs)||row.runs.length<2||row.runs.length%2||row.runs.length>2*this.n**3)fail('неверный чанк');
  let coord=this.validChunk(row.coord.slice()),key=key3(...coord),data=new Uint16Array(this.n**3),index=0,count=0;
  for(let i=0;i<row.runs.length;i+=2){let n=row.runs[i],id=this.validId(row.runs[i+1]);if(!Number.isInteger(n)||n<1||index+n>data.length)fail('неверный RLE');data.fill(id,index,index+n);index+=n;if(id)count+=n}
  if(index!==data.length)fail('неполный RLE');
  return {coord,key,data,count}
 }
 installChunk({coord,key,data,count}){
  let old=this.chunks.get(key);if(count&&!old&&this.chunks.size>=this.maxChunks)fail('лимит чанков');
  this.stream?.invalidate(key);if(!count){if(old){this.cells-=old.count;this.dropChunk(key,old);this.touchChunk(coord);this.revision++}return false}
  if(!old)old=this.addChunk({key,c:coord});this.cells+=count-old.count;old.data=data;old.count=count;old.revision++;this.revision++;this.touchChunk(coord);return true
 }
 unload(cx,cy,cz){let row=this.chunkSnapshot(cx,cy,cz);if(!row){this.stream?.invalidate(key3(cx,cy,cz));return null}let key=key3(...row.coord),c=this.chunks.get(key);this.cells-=c.count;this.dropChunk(key,c);this.revision++;this.touchChunk(row.coord);return row}
 snapshot(){
  const chunks=[];for(let c of this.chunks.values())chunks.push(this.chunkSnapshot(...c.coord))
  chunks.sort((a,b)=>a.coord[0]-b.coord[0]||a.coord[1]-b.coord[1]||a.coord[2]-b.coord[2]);return {version:1,chunkSize:this.n,blockSize:this.blockSize,origin:this.origin.slice(),maxChunks:this.maxChunks,palette:[...this.palette.values()].map(v=>({...v})).sort((a,b)=>a.id-b.id),chunks}
 }
 static restore(raw){
  if(!plain(raw)||raw.version!==1||Object.keys(raw).some(k=>!['version','chunkSize','blockSize','origin','maxChunks','palette','chunks'].includes(k))||!Array.isArray(raw.palette)||raw.palette.length<1||raw.palette.length>MAX_MATERIALS||!Array.isArray(raw.chunks))fail('неверный снимок мира');
  let w=new World(raw);w.palette.clear();for(let x of raw.palette){let m=material(x);if(w.palette.has(m.id))fail('повтор материала');w.palette.set(m.id,m)}if(raw.chunks.length>w.maxChunks)fail('слишком много чанков');
  for(let row of raw.chunks){
   if(!plain(row)||!Array.isArray(row.coord))fail('неверный чанк');let coord=w.validChunk(row.coord),key=key3(...coord);if(w.chunks.has(key))fail('повтор чанка');if(!w.applyChunk(row))fail('пустой чанк в снимке')
  }
  return w
 }
 worldCell(x,y,z){const a=[x,y,z];if(!a.every(finite))fail('неверные мировые координаты');return a.map((v,i)=>Math.floor((v-this.origin[i])/this.blockSize))}
 center(coord){return coord.map((v,i)=>this.origin[i]+(v+.5)*this.blockSize)}
 ray(origin,direction,max=12){
  if(!Array.isArray(origin)||origin.length!==3||!origin.every(finite)||!Array.isArray(direction)||direction.length!==3||!direction.every(finite)||!finite(max)||max<=0||max>1000)fail('луч: координаты, направление, дальность 0..1000');
  let len=Math.hypot(...direction);if(len<1e-9)fail('нулевое направление');let d=direction.map(v=>v/len),cell=this.worldCell(...origin),step=d.map(v=>Math.sign(v)),tMax=d.map((v,i)=>v===0?Infinity:(this.origin[i]+(cell[i]+(v>0?1:0))*this.blockSize-origin[i])/v),tDelta=d.map(v=>v===0?Infinity:this.blockSize/Math.abs(v)),t=0,normal=[0,0,0];
  for(let i=0;i<40000&&t<=max;i++){let id=this.getRaw(...cell);if(id)return {x:cell[0],y:cell[1],z:cell[2],id,normal:normal.slice(),distance:t,point:origin.map((v,k)=>v+d[k]*t)};let axis=tMax.indexOf(Math.min(...tMax));t=Math.max(0,tMax[axis]);cell[axis]+=step[axis];tMax[axis]+=tDelta[axis];normal=[0,0,0];normal[axis]=-step[axis]}
  return null
 }
 intersectsCylinder(x,top,z,r,h){
  if(![x,top,z,r,h].every(finite)||r<0||h<0)fail('неверный коллайдер');const lo=this.worldCell(x-r,top-h+1e-6,z-r),hi=this.worldCell(x+r,top-1e-6,z+r),s=this.blockSize;
  for(let i=0;i<3;i++){lo[i]=Math.max(-COORD,lo[i]);hi[i]=Math.min(COORD-1,hi[i]);if(lo[i]>hi[i])return false}
  let count=lo.reduce((p,v,i)=>p*Math.max(0,hi[i]-v+1),1),hit=(cx,cy,cz,id)=>{if(!this.solid(id))return false;let bx=this.origin[0]+cx*s,bz=this.origin[2]+cz*s,dx=x-Math.max(bx,Math.min(bx+s,x)),dz=z-Math.max(bz,Math.min(bz+s,z));return dx*dx+dz*dz<r*r+1e-10};
  if(count<=65536){for(let cz=lo[2];cz<=hi[2];cz++)for(let cy=lo[1];cy<=hi[1];cy++)for(let cx=lo[0];cx<=hi[0];cx++)if(hit(cx,cy,cz,this.getRaw(cx,cy,cz)))return true}
  else{for(const c of this.chunks.values()){let b=c.coord.map(v=>v*this.n),low=lo.map((v,i)=>Math.max(v,b[i])),high=hi.map((v,i)=>Math.min(v,b[i]+this.n-1));if(low.some((v,i)=>v>high[i]))continue;for(let cz=low[2];cz<=high[2];cz++)for(let cy=low[1];cy<=high[1];cy++)for(let cx=low[0];cx<=high[0];cx++)if(hit(cx,cy,cz,c.data[(cx-b[0])+this.n*((cy-b[1])+this.n*(cz-b[2]))]))return true}}
  return false
 }
 ground(x,z,top=Infinity){
  if(!finite(x)||!finite(z)||!(finite(top)||top===Infinity))return -Infinity;let [cx,,cz]=this.worldCell(x,this.origin[1],z);if(cx< -COORD||cx>=COORD||cz< -COORD||cz>=COORD)return -Infinity;let l=this.locate(cx,0,cz),ys=this.columns.get(key2(l.c[0],l.c[2]));if(!ys)return -Infinity;
  for(let cy of [...ys].sort((a,b)=>b-a)){let c=this.chunks.get(key3(l.c[0],cy,l.c[2]));let maxLocal=top===Infinity?this.n-1:Math.min(this.n-1,Math.floor((top-this.origin[1])/this.blockSize)-1-cy*this.n);for(let y=maxLocal;y>=0;y--){let id=c.data[l.l[0]+this.n*(y+this.n*l.l[2])];if(this.solid(id))return this.origin[1]+(cy*this.n+y+1)*this.blockSize}}
  return -Infinity
 }
 stats(){return {cells:this.cells,chunks:this.chunks.size,pending:this.dirty.size,revision:this.revision,maxChunks:this.maxChunks,chunkSize:this.n}}
}
// A world owns at most eight outstanding tickets. Delayed results are
// identified by number rather than coordinates (leave, return, late reply).
let serial106=0;
class ChunkStream {
 constructor(world){
  this.world=world;this.targets=new Map();this.pending=new Map();this.empty=new Set();
  this.cancelled=0;this.applied=0;this.error='';this.budget=1;
 }
 plan(list,budget=1){
  if(!Array.isArray(list)||list.length>this.world.maxChunks||!Number.isInteger(budget)||budget<1||budget>2)
   fail('список координат в пределах ёмкости мира и порция 1 или 2');
  const next=new Map();
  for(const row of list){
   const coord=this.world.validChunk(row).slice(),key=key3(...coord);
   if(next.has(key))fail('повтор координат в плане');
   next.set(key,coord);
  }
  for(const key of this.pending.keys())if(!next.has(key))this.invalidate(key);
  for(const key of this.empty)if(!next.has(key))this.empty.delete(key);
  this.targets=next;this.budget=budget;this.error='';
  return next.size;
 }
 invalidate(key){
  if(this.pending.delete(key))this.cancelled++;
  this.empty.delete(key);
 }
 distance(coord,eye){
  const w=this.world,s=w.n*w.blockSize;
  let d=0;
  for(let i=0;i<3;i++){
   const x=(eye[i]-w.origin[i])/s-coord[i];
   d+=Math.max(0,-x,x-1)**2;
  }
  return d;
 }
 next(eye){
  let key=null,dist=Infinity;
  for(const [k,c] of this.targets){
   if(this.world.chunks.has(k)||this.pending.has(k)||this.empty.has(k))continue;
   const d=this.distance(c,eye);
   if(d<dist){dist=d;key=k}
  }
  if(key===null)return null;
  if(this.pending.size>=8){
   let far=null;
   for(const [k,t] of this.pending){
    if(t.data)continue;
    const d=this.distance(this.targets.get(k),eye);
    if(d>dist){far=k;dist=d}
   }
   if(far===null)return null;
   this.invalidate(far);
  }
  const id=++serial106;
  this.pending.set(key,{id,data:null});
  return {номер:id,координаты:this.targets.get(key).slice(),размер:this.world.n};
 }
 submit(id,runs){
  for(const [k,t] of this.pending){
   if(t.id!==id||t.data&&runs!==null)continue;
   if(runs===null){this.invalidate(k);return true}
   t.data=this.world.decodeChunk({coord:this.targets.get(k),runs});
   return true;
  }
  return false;
 }
 step(eye,budget){
  const ready=[...this.pending].filter(([,t])=>t.data);
  ready.sort((a,b)=>this.distance(a[1].data.coord,eye)-this.distance(b[1].data.coord,eye));
  for(const [k,t] of ready.slice(0,Math.min(this.budget,budget))){
   if(t.data.count&&this.world.chunks.size>=this.world.maxChunks){
    this.error='Освободите ненужные чанки для продолжения потока';break;
   }
   this.pending.delete(k);
   if(t.data.count)this.world.installChunk(t.data);
   else this.empty.add(k);
   this.error='';this.applied++;
  }
 }
 protects(coord,body){
  if(!body)return false;
  const w=this.world,s=w.n*w.blockSize;
  return coord.every((x,i)=>{
   const a=w.origin[i]+s*x;
   return body[i]<=a+s+1e-6&&body[i+3]>=a-1e-6;
  });
 }
 stats(body){
  let waiting=0,ready=0;
  for(const t of this.pending.values())if(t.data)ready++;
  for(const k of this.targets.keys())if(!this.pending.has(k)&&!this.world.chunks.has(k)&&!this.empty.has(k))waiting++;
  const release=[];
  for(const [k,c] of this.world.chunks)if(!this.targets.has(k)&&!this.protects(c.coord,body))release.push(c.coord.slice());
  return {ожидают:waiting,выданы:this.pending.size-ready,готовы:ready,применено:this.applied,отменено:this.cancelled,выгружаемые:release,ошибка:this.error};
 }
}
module.exports={World,ChunkStream,MAX_CHUNKS,MAX_BATCH,MAX_TRIANGLES};
