'use strict';
// A controller is an upright, flat-ended cylinder. Clip each triangle to
// its circular footprint and find the vertical interval of that intersection.
const indexByMesh=new WeakMap();
function indexFor(mesh){
 let root=indexByMesh.get(mesh);
 if(root)return root;
 const data=mesh.data;
 function split(ids){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const id of ids)for(let k=0;k<3;k++){
   lo[k]=Math.min(lo[k],data[id+k],data[id+8+k],data[id+16+k]);
   hi[k]=Math.max(hi[k],data[id+k],data[id+8+k],data[id+16+k]);
  }
  const half=hi.map((v,i)=>(v-lo[i])/2),center=lo.map((v,i)=>v+half[i]);
  if(ids.length<=16)return {center,half,ids};
  const k=half.indexOf(Math.max(...half)),mid=ids.length>>1;
  const sum=i=>data[i+k]+data[i+8+k]+data[i+16+k];
  ids.sort((a,b)=>sum(a)-sum(b));
  return {center,half,left:split(ids.slice(0,mid)),right:split(ids.slice(mid))};
 }
 root=split(Array.from({length:data.length/24},(_,i)=>24*i));
 indexByMesh.set(mesh,root);
 return root;
}

function triangle(a,b,c,r,emit){
 if(Math.min(a[0],b[0],c[0])>r||Math.max(a[0],b[0],c[0])< -r||
    Math.min(a[2],b[2],c[2])>r||Math.max(a[2],b[2],c[2])< -r)return;
 let low=Infinity,high=-Infinity;
 function include(y){low=Math.min(low,y);high=Math.max(high,y)}
 // Edge endpoints and edge/circle crossings. This also handles vertical faces.
 function edge(p,q){
  const dx=q[0]-p[0],dz=q[2]-p[2],d=dx*dx+dz*dz;
  if(!d){if(p[0]*p[0]+p[2]*p[2]<=r*r){include(p[1]);include(q[1])}return}
  const cross=p[0]*dz-p[2]*dx,disc=r*r*d-cross*cross;
  if(disc<0)return;
  const m=-(dx*p[0]+dz*p[2]),s=Math.sqrt(disc);
  const t0=Math.max(0,(m-s)/d),t1=Math.min(1,(m+s)/d);
  if(t0>t1)return;
  include(p[1]+(q[1]-p[1])*t0);include(p[1]+(q[1]-p[1])*t1);
 }
 edge(a,b);edge(b,c);edge(c,a);
 const dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1];
 const ex=c[0]-a[0],ez=c[2]-a[2],ey=c[1]-a[1];
 const det=dx*ez-ex*dz;
 let grade=Infinity;
 if(det!==0){
  // A linear height function can also attain its extrema inside the face
  // on the rim along the gradient, or at the centre for a level face.
  const gx=(dy*ez-ey*dz)/det,gz=(ey*dx-dy*ex)/det;
  grade=Math.hypot(gx,gz);
  for(const sign of [-1,1]){
   const u=(grade?sign*r*gx/grade:0)-a[0],v=(grade?sign*r*gz/grade:0)-a[2];
   const s=(u*ez-v*ex)/det,t=(v*dx-u*dz)/det;
   if(s>=-1e-10&&t>=-1e-10&&s+t<=1+1e-10)include(a[1]+s*dy+t*ey);
  }
 }
 if(low<=high)emit(low,high,grade);
}

function sample(o,shape,mesh,basis,x,z,r,ceiling=Infinity,feet=Infinity,head=-Infinity){
 const ox=o.х-x,oz=o.з-z,oy=o.у;
 const w=o.ширина,h=o.высота,d=o.глубина;
 const hit={floor:-Infinity,grade:Infinity,blocked:false,roof:Infinity};
 function emit(lo,hi,grade){
  if(lo<head-1e-9&&hi>feet+1e-9)hit.blocked=true;
  if(lo>=head-1e-9)hit.roof=Math.min(hit.roof,lo);
  if(hi<=ceiling && (hi>hit.floor+1e-9||Math.abs(hi-hit.floor)<=1e-9&&grade<hit.grade)){
   hit.floor=hi;hit.grade=grade;
  }
 }
 if(shape==='сфера'){
  // Historical name for a round horizontal footprint with a fixed height.
  if(Math.hypot(ox,oz)<Math.max(w,d)/2+r)emit(oy-h/2,oy+h/2,0);
  return hit;
 }
 if(!mesh&&!o.наклон&&!o.крен){
  const yaw=(o.поворот||0)*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const dx=Math.abs(ox*c-oz*s)-w/2,dz=Math.abs(ox*s+oz*c)-d/2;
  if((dx<=0&&dz<=0)||Math.max(dx,0)**2+Math.max(dz,0)**2<r*r)emit(oy-h/2,oy+h/2,0);
  return hit;
 }
 const [a,b,c]=basis(o).map((axis,i)=>axis.map(v=>v*[w,h,d][i]));
 function point(u,v,t){return [ox+a[0]*u+b[0]*v+c[0]*t,oy+a[1]*u+b[1]*v+c[1]*t,oz+a[2]*u+b[2]*v+c[2]*t]}
 if(mesh){
  const data=mesh.data;
  const vertex=i=>point(data[i],data[i+1],data[i+2]);
  function visit(node){
   const center=point(...node.center),[u,v,t]=node.half;
   for(const k of [0,2])if(Math.abs(center[k])>r+Math.abs(a[k])*u+Math.abs(b[k])*v+Math.abs(c[k])*t+1e-8)return;
   if(node.ids){for(const i of node.ids)triangle(vertex(i),vertex(i+8),vertex(i+16),r,emit)}
   else {visit(node.left);visit(node.right)}
  }
  visit(indexFor(mesh));
 }else{
  // A convex box has a single continuous solid interval, unlike a mesh.
  const p=Array.from({length:8},(_,i)=>point((i&1)-.5,((i>>1)&1)-.5,(i>>2)-.5));
  let bottom=Infinity,top=-Infinity,grade=Infinity;
  function collect(lo,hi,g){
   bottom=Math.min(lo,bottom);
   if(hi>top+1e-9)grade=g;
   else if(hi>=top-1e-9)grade=Math.min(grade,g);
   top=Math.max(hi,top);
  }
  for(const k of [1,2,4]){
   const u=k===1?2:1,v=7^u^k;
   for(const i of [0,k]){
    triangle(p[i],p[i|u],p[i|v],r,collect);
    triangle(p[i|u|v],p[i|u],p[i|v],r,collect);
   }
  }
  if(bottom<=top)emit(bottom,top,grade);
 }
 return hit;
}
// Continuous separating-axis test with fixed orientations. Return a translation
// of A towards B on a sweep, or the minimum translation out of B on overlap.
function boxContact(a,b,direction=null,limit=0){
 const dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];
 const axes=[...a.axes,...b.axes],delta=b.center.map((v,k)=>v-a.center[k]);
 for(const x of a.axes)for(const y of b.axes)axes.push([
  x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]);
 let depth=Infinity,normal=null,enter=-Infinity,exit=Infinity,first=null;
 for(const raw of axes){
  const length=Math.hypot(...raw);if(length<1e-10)continue;
  const axis=raw.map(x=>x/length);
  const radius=o=>o.axes.reduce((s,v,i)=>s+o.half[i]*Math.abs(dot(v,axis)),0);
  const extent=radius(a)+radius(b),center=dot(delta,axis);
  const gap=extent-Math.abs(center);
  if(gap<depth){depth=gap;normal=axis.map(v=>center>0?-v:v)}
  const speed=direction?dot(direction,axis):0;
  if(Math.abs(speed)<1e-12){if(gap< -1e-9)return null;continue}
  const t0=(center-extent)/speed,t1=(center+extent)/speed;
  if(Math.min(t0,t1)>enter){
   enter=Math.min(t0,t1);
   first=axis.map(v=>speed>0?-v:v);
  }
  exit=Math.min(exit,Math.max(t0,t1));
  if(exit<enter-1e-9)return null;
 }
 if(depth>=-1e-9){
  depth=Math.max(depth,0);
  return {нормаль:normal,глубина:depth,расстояние:0,смещение:normal.map(v=>v*depth)};
 }
 if(!direction||enter<0||enter>limit||exit<0)return null;
 return {нормаль:first,глубина:0,расстояние:enter,смещение:direction.map(v=>v*enter)};
}

// Tight world extents of the actual vertices; transforming the 8 corners
// of a local bounding box instead would overestimate a rotated triangle.
function dimensions(o,mesh,box){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 const base=[o.х,o.у,o.з],data=mesh.data;
 for(let i=0;i<data.length;i+=8){
  const x=data[i]*o.ширина,y=data[i+1]*o.высота,z=data[i+2]*o.глубина;
  for(let k=0;k<3;k++){
   const v=base[k]+box.axes[0][k]*x+box.axes[1][k]*y+box.axes[2][k]*z;
   lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);
  }
 }
 if(!Number.isFinite(lo[0]))throw Error('Пустая сетка');
 return {начало:base,центр:box.center,локальные:box.half.map(v=>v*2),минимум:lo,максимум:hi,мировые:hi.map((v,k)=>v-lo[k])};
}
module.exports={sample,boxContact,dimensions};
