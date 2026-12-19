// Geometry queries share rendered mesh data; no renderer or physics state mutation.
/* LITER_FOOTPRINT_BEGIN */
/* LITER_FOOTPRINT_END */
const LiterSpatial18=(()=>{
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{let length=Math.hypot(...a);if(!length)throw Error('Направление луча не должно быть нулевым');return a.map(v=>v/length)},boundsCache=new WeakMap();
 function basis(o){let angles=[o.наклон||0,o.поворот||0,o.крен||0].map(v=>v*Math.PI/180);return [[1,0,0],[0,1,0],[0,0,1]].map(v=>{let [x,y,z]=v,[a,b,c]=angles;[y,z]=[Math.cos(a)*y-Math.sin(a)*z,Math.sin(a)*y+Math.cos(a)*z];[x,z]=[Math.cos(b)*x+Math.sin(b)*z,-Math.sin(b)*x+Math.cos(b)*z];return [Math.cos(c)*x-Math.sin(c)*y,Math.sin(c)*x+Math.cos(c)*y,z]})}
 function bounds(mesh){let cached=boundsCache.get(mesh);if(cached)return cached;let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],a=mesh.data;for(let i=0;i<a.length;i+=8)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a[i+k]);hi[k]=Math.max(hi[k],a[i+k])}cached={lo,hi};boundsCache.set(mesh,cached);return cached}
 function slab(origin,dir,lo,hi,max){let near=0,far=max;for(let k=0;k<3;k++){if(Math.abs(dir[k])<1e-14){if(origin[k]<lo[k]||origin[k]>hi[k])return false;continue}let a=(lo[k]-origin[k])/dir[k],b=(hi[k]-origin[k])/dir[k];near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));if(near>far)return false}return true}
 function ray(origin,direction,max,o,mesh){let axes=basis(o),scale=[o.ширина,o.высота,o.глубина],offset=sub(origin,[o.х,o.у,o.з]),local=axes.map((a,i)=>dot(offset,a)/scale[i]),dir=axes.map((a,i)=>dot(direction,a)/scale[i]),b=bounds(mesh);if(!slab(local,dir,b.lo,b.hi,max))return null;let best=null,data=mesh.data;for(let i=0;i<data.length;i+=24){let a=data.slice(i,i+3),e1=sub(data.slice(i+8,i+11),a),e2=sub(data.slice(i+16,i+19),a),p=cross(dir,e2),det=dot(e1,p);if(Math.abs(det)<1e-12)continue;let t=sub(local,a),u=dot(t,p)/det;if(u< -1e-8||u>1+1e-8)continue;let q=cross(t,e1),v=dot(dir,q)/det;if(v< -1e-8||u+v>1+1e-8)continue;let distance=dot(e2,q)/det;if(distance< -1e-8||distance>max+1e-8||best&&distance>=best.distance)continue;distance=Math.max(0,distance);let normal=cross(e1,e2);if(dot(normal,data.slice(i+3,i+6))<0)normal=normal.map(v=>-v);normal=unit([0,1,2].map(k=>axes.reduce((sum,a,j)=>sum+a[k]*normal[j]/scale[j],0)));best={distance,point:origin.map((v,k)=>v+direction[k]*distance),normal,triangle:i/24,uv:[6,7].map(k=>data[i+k]*(1-u-v)+data[i+8+k]*u+data[i+16+k]*v)}}return best}
 function obb(o,mesh){let b=bounds(mesh),scale=[o.ширина,o.высота,o.глубина],axes=basis(o),local=b.lo.map((v,i)=>(v+b.hi[i])/2*scale[i]);return {axes,center:[o.х,o.у,o.з].map((v,i)=>v+axes.reduce((sum,a,j)=>sum+a[i]*local[j],0)),half:b.lo.map((v,i)=>(b.hi[i]-v)*scale[i]/2)}}
 function sphere(center,radius,box){let delta=sub(center,box.center),closest=box.center.slice();for(let i=0;i<3;i++){let d=Math.max(-box.half[i],Math.min(box.half[i],dot(delta,box.axes[i])));for(let k=0;k<3;k++)closest[k]+=box.axes[i][k]*d}return Math.hypot(...sub(center,closest))<=radius+1e-8}
 function overlap(a,b){let delta=sub(b.center,a.center),axes=[...a.axes,...b.axes];for(let x of a.axes)for(let y of b.axes)axes.push(cross(x,y));for(let axis of axes){if(dot(axis,axis)<1e-16)continue;let extent=box=>box.axes.reduce((s,v,i)=>s+box.half[i]*Math.abs(dot(v,axis)),0);if(Math.abs(dot(delta,axis))>extent(a)+extent(b)+1e-8)return false}return true}
 // Test a box or a sphere centred at the origin. Work after non-uniform
 // scaling, in the query's axes, so a sphere stays a sphere.
 function triangleBox(a,b,c,half){
  const eps=1e-8;
  for(let i=0;i<3;i++){
   if(Math.min(a[i],b[i],c[i])>half[i]+eps||Math.max(a[i],b[i],c[i])< -half[i]-eps)return false;
  }
  function separated(axis){
   const h=Math.abs(axis[0])*half[0]+Math.abs(axis[1])*half[1]+Math.abs(axis[2])*half[2]+eps*Math.hypot(...axis);
   const p=dot(a,axis),q=dot(b,axis),r=dot(c,axis);
   return Math.min(p,q,r)>h||Math.max(p,q,r)< -h;
  }
  const ab=sub(b,a),bc=sub(c,b);
  if(separated(cross(ab,bc)))return false;
  for(const [x,y,z] of [ab,bc,sub(a,c)]){
   if(separated([0,z,-y])||separated([-z,0,x])||separated([y,-x,0]))return false;
  }
  return true;
 }
 function triangleSphere(a,b,c,radius){
  const limit=(radius+1e-8)**2;
  const ab=sub(b,a),bc=sub(c,b),ca=sub(a,c),n=cross(ab,bc),nn=dot(n,n);
  function close(p,d){
   const dd=dot(d,d),t=dd?Math.max(0,Math.min(1,-dot(p,d)/dd)):0;
   return (p[0]+t*d[0])**2+(p[1]+t*d[1])**2+(p[2]+t*d[2])**2<=limit;
  }
  if(close(a,ab)||close(b,bc)||close(c,ca))return true;
  if(!nn||dot(a,n)**2>limit*nn)return false;
  // The orthogonal projection must lie on the inner side of all edges.
  return dot(cross(a,b),n)>=0&&dot(cross(b,c),n)>=0&&dot(cross(c,a),n)>=0;
 }
 function crossesX(a,b,c){
  // Half-open rule in the YZ projection. Two triangles sharing an edge
  // count it once, independent of vertex winding and UV seams.
  const side=(p,q)=>p[1]*q[2]-p[2]*q[1];
  let d=side(a,b)+side(b,c)+side(c,a);
  if(!d)return false;
  if(d<0){[b,c]=[c,b];d=-d}
  function inside(p,q,w){return w>0||w===0&&(q[2]>p[2]||q[2]===p[2]&&q[1]<p[1])}
  const wa=side(b,c),wb=side(c,a),wc=side(a,b);
  return inside(b,c,wa)&&inside(c,a,wb)&&inside(a,b,wc)&&a[0]*wa+b[0]*wb+c[0]*wc>0;
 }
 function contact(o,mesh,center,extent,solid){
  const axes=basis(o),scale=[o.ширина,o.высота,o.глубина],offset=sub([o.х,o.у,o.з],center);
  const data=mesh.data,isSphere=typeof extent==='number';
  function vertex(i){
   const x=data[i]*scale[0],y=data[i+1]*scale[1],z=data[i+2]*scale[2];
   return offset.map((v,k)=>v+axes[0][k]*x+axes[1][k]*y+axes[2][k]*z);
  }
  let inside=false;
  for(let i=0;i+23<data.length;i+=24){
   const a=vertex(i),b=vertex(i+8),c=vertex(i+16);
   if(isSphere?triangleSphere(a,b,c,extent):triangleBox(a,b,c,extent))return true;
   if(solid&&crossesX(a,b,c))inside=!inside;
  }
  return inside;
 }
 // Camera clearance. Sweep an enclosing ball continuously. The slab test
 // expands each local box axis conservatively (square corners). Mesh mode
 // then tests the faces and rounded edges of each triangle.
 function cameraBox(origin,dir,limit,radius,box){
  const offset=sub(origin,box.center);
  let enter=0,exit=limit,penetration=Infinity,push=null;
  for(let i=0;i<3;i++){
   const axis=box.axes[i],h=box.half[i]+radius,p=dot(offset,axis),v=dot(dir,axis);
   if(h-Math.abs(p)<penetration){
    penetration=h-Math.abs(p);
    push=axis.map(q=>q*(p<0?-1:1)*(penetration+.0001));
   }
   if(Math.abs(v)<1e-10){if(Math.abs(p)>h)return null;continue}
   const a=(-h-p)/v,b=(h-p)/v;
   enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
   if(enter>exit)return null;
  }
  return {distance:enter,push:penetration>0?push:null};
 }
 function cameraMesh(o,mesh,origin,dir,limit,radius){
  const axes=basis(o),offset=sub([o.х,o.у,o.з],origin),data=mesh.data;
  const r2=radius*radius;
  let best=limit,found=false;
  function vertex(i){
   const x=data[i]*o.ширина,y=data[i+1]*o.высота,z=data[i+2]*o.глубина;
   return offset.map((p,j)=>p+x*axes[0][j]+y*axes[1][j]+z*axes[2][j]);
  }
  function hit(t){if(t>=0&&t<=best){found=true;best=t}}
  function edge(a,b){
   const d=sub(b,a),dd=dot(d,d),da=dot(d,a),dv=dot(d,dir),av=dot(a,dir),aa=dot(a,a)-r2;
   const disk=av*av-aa;
   if(disk>=0)hit(av-Math.sqrt(disk));
   if(dd<1e-16)return;
   const A=1-dv*dv/dd,B=av-dv*da/dd,C=aa-da*da/dd,D=B*B-A*C;
   if(A<=1e-14||D<0)return;
   const t=(B-Math.sqrt(D))/A,s=t*dv-da;
   if(s>=0&&s<=dd)hit(t);
  }
  for(let i=0;i+23<data.length;i+=24){
   const a=vertex(i),b=vertex(i+8),c=vertex(i+16);
   if(triangleSphere(a,b,c,radius))return {distance:0};
   const n=cross(sub(b,a),sub(c,a)),v=dot(dir,n);
   if(Math.abs(v)>1e-14){
    const t=(dot(a,n)-Math.sign(v)*radius*Math.sqrt(dot(n,n)))/v;
    if(t>=0&&t<=best){
     const shift=dir.map(q=>q*t);
     if(triangleSphere(sub(a,shift),sub(b,shift),sub(c,shift),radius))hit(t);
    }
   }
   edge(a,b);edge(b,c);edge(c,a);
  }
  return found?{distance:best}:null;
 }

 return {ray,unit,basis,obb,sphere,overlap,contact,cameraBox,cameraMesh};
})();

class LiterFrameProfile20{
 constructor(capacity=600){if(!Number.isInteger(capacity)||capacity<100||capacity>3600)throw Error('Окно профиля: 100–3600 кадров');this.capacity=capacity;this.reset()}
 reset(){this.frames=[];this.index=0;this.total=0;this.latest=null}
 record(frameMs,phases={}){if(!Number.isFinite(frameMs)||frameMs<=0)return;const sample={frameMs,physics:Math.max(0,phases.physics||0),script:Math.max(0,phases.script||0),render:Math.max(0,phases.render||0),update:Math.max(0,phases.update||0)};if(this.frames.length<this.capacity)this.frames.push(sample);else this.frames[this.index]=sample;this.index=(this.index+1)%this.capacity;this.total++;this.latest=sample}
 snapshot(){let n=this.frames.length;if(!n)return {samples:0,total:this.total,fps:null,frameMs:null,averageMs:null,low1:null};let sum=this.frames.reduce((a,f)=>a+f.frameMs,0),slow=[...this.frames].sort((a,b)=>b.frameMs-a.frameMs).slice(0,Math.ceil(n*.01)),mean=k=>this.frames.reduce((a,f)=>a+f[k],0)/n;return {samples:n,total:this.total,fps:1000*n/sum,frameMs:this.latest.frameMs,averageMs:sum/n,low1:n>=100?1000/(slow.reduce((a,f)=>a+f.frameMs,0)/slow.length):null,physicsMs:mean('physics'),scriptMs:mean('script'),renderMs:mean('render'),updateMs:mean('update')}}
}

// Conservative XZ broad phase. Exact narrow-phase tests remain unchanged.
class LiterGrid22{
 constructor(size=4){this.size=size;this.cells=new Map();this.records=new Map();this.dirty=new Set();this.overflow=new Set();this.serial=0;this.lastCandidates=0}
 // Pool leases intercept spatial writes themselves. A retired record never
 // keeps its previous object alive. Preserve fresh ordering on each checkout.
 trackLease(o,record){
  record.serial=++this.serial;
  this.records.set(o,record);this.dirty.add(o);
 }
 track(o){if(this.records.has(o))return o;this.records.set(o,{keys:[],serial:++this.serial});for(let key of ['х','з','ширина','высота','глубина','тип']){let value=o[key];Object.defineProperty(o,key,{enumerable:true,configurable:true,get:()=>value,set:next=>{if(next!==value){value=next;if(this.records.has(o))this.dirty.add(o)}}})}this.dirty.add(o);return o}
 detach(o,record){for(let key of record.keys){let cell=this.cells.get(key);cell?.delete(o);if(cell?.size===0)this.cells.delete(key)}record.keys.length=0;this.overflow.delete(o)}
 remove(o){let record=this.records.get(o);if(!record)return;this.detach(o,record);this.records.delete(o);this.dirty.delete(o)}
 clear(){this.cells.clear();this.records.clear();this.dirty.clear();this.overflow.clear();this.serial=0;this.lastCandidates=0}
 configure(size){if(!Number.isFinite(size)||size<.25||size>64)throw Error('Размер ячейки индекса: 0.25–64');if(size===this.size)return;this.size=size;this.cells.clear();this.overflow.clear();for(let [o,r] of this.records){r.keys=[];this.dirty.add(o)}}
 flush(){for(let o of this.dirty){let r=this.records.get(o);if(!r)continue;this.detach(o,r);let radius=Math.hypot(o.ширина,o.высота,o.глубина)/2,x=o.х,z=o.з;if(o.тип==='модель'||o.тип==='местность'||![radius,x,z].every(Number.isFinite)||radius<0){this.overflow.add(o);continue}let loX=Math.floor((x-radius)/this.size),hiX=Math.floor((x+radius)/this.size),loZ=Math.floor((z-radius)/this.size),hiZ=Math.floor((z+radius)/this.size);if(![loX,hiX,loZ,hiZ].every(Number.isSafeInteger)||(hiX-loX+1)*(hiZ-loZ+1)>256){this.overflow.add(o);continue}for(let a=loX;a<=hiX;a++)for(let b=loZ;b<=hiZ;b++){let key=a+','+b,cell=this.cells.get(key);if(!cell){cell=new Set();this.cells.set(key,cell)}cell.add(o);r.keys.push(key)}}this.dirty.clear()}
 // Visit only the Z interval crossed in each X column, preserving ties on
 // cell boundaries and stable scene order. Oversized records stay eligible.
 segment(x0,z0,x1,z1,radius=0){
  const size=this.size;
  if(x0>x1){[x0,x1]=[x1,x0];[z0,z1]=[z1,z0]}
  const dx=x1-x0,dz=z1-z0;
  const pad=radius+1e-7+8*Number.EPSILON*Math.max(Math.abs(x0),Math.abs(x1),Math.abs(z0),Math.abs(z1));
  const lo=Math.floor((x0-pad)/size),hi=Math.floor((x1+pad)/size);
  if(![lo,hi].every(Number.isSafeInteger)||hi-lo>=4096||hi-lo<=1||Math.abs(dz)<size)
   return this.query(x0-pad,Math.min(z0,z1)-pad,x1+pad,Math.max(z0,z1)+pad);
  this.flush();
  const found=new Set(this.overflow);
  let cells=0;
  for(let ix=lo;ix<=hi;ix++){
   const ta=dx?Math.max(0,(ix*size-pad-x0)/dx):0;
   const tb=dx?Math.min(1,((ix+1)*size+pad-x0)/dx):1;
   const za=z0+dz*ta,zb=z0+dz*tb;
   const a=Math.floor((Math.min(za,zb)-pad)/size),b=Math.floor((Math.max(za,zb)+pad)/size);
   cells+=b-a+1;
   if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||cells>4096){
    this.lastCandidates=this.records.size;return [...this.records.keys()];
   }
   for(let iz=a;iz<=b;iz++){
    const cell=this.cells.get(ix+','+iz);
    if(cell)for(const obj of cell)found.add(obj);
   }
  }
  this.lastCandidates=found.size;
  return [...found].sort((a,b)=>this.records.get(a).serial-this.records.get(b).serial);
 }
 query(x0,z0,x1,z1){this.flush();if(x0>x1)[x0,x1]=[x1,x0];if(z0>z1)[z0,z1]=[z1,z0];let loX=Math.floor(x0/this.size),hiX=Math.floor(x1/this.size),loZ=Math.floor(z0/this.size),hiZ=Math.floor(z1/this.size);if(![loX,hiX,loZ,hiZ].every(Number.isSafeInteger)||(hiX-loX+1)*(hiZ-loZ+1)>4096){this.lastCandidates=this.records.size;return [...this.records.keys()]}let found=new Set(this.overflow);for(let a=loX;a<=hiX;a++)for(let b=loZ;b<=hiZ;b++)for(let o of this.cells.get(a+','+b)||[])found.add(o);this.lastCandidates=found.size;return [...found].sort((a,b)=>this.records.get(a).serial-this.records.get(b).serial)}
}

class LiterPhysicsClock23{
 constructor(){this.configure(0,16)}
 configure(step=0,max=16){if(!Number.isFinite(step)||(step!==0&&(step<.001||step>1/15)))throw Error('Шаг физики: 0 либо 0.001–0.0666667 секунды');if(!Number.isInteger(max)||max<1||max>240)throw Error('Максимум шагов физики: целое 1–240');this.step=step;this.max=max;this.accumulator=0;this.dropped=0;this.steps=0;return step}
 advance(dt,simulate){if(!Number.isFinite(dt)||dt<0)throw Error('Интервал физики должен быть конечным и неотрицательным');if(!this.step){let count=Math.max(1,Math.ceil(dt/.0125));for(let i=0;i<count;i++){simulate(dt/count);this.steps++}return count}this.accumulator+=dt;let available=Math.floor((this.accumulator+this.step*1e-9)/this.step),count=Math.min(available,this.max);for(let i=0;i<count;i++){simulate(this.step);this.steps++}this.accumulator=Math.max(0,this.accumulator-available*this.step);this.dropped+=(available-count)*this.step;return count}
}
if(typeof module!=='undefined'&&typeof document==='undefined')module.exports={LiterSpatial18,LiterFrameProfile20,LiterGrid22,LiterPhysicsClock23};
