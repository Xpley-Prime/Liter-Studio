import {Box, Sphere, Cylinder, ConvexPolyhedron, Vec3, Quaternion} from 'cannon-es';

function triple(values,positive=false){
  if(!Array.isArray(values)||values.length!==3||values.some(n=>!Number.isFinite(n)||(positive&&n<=0)))
    throw Error(positive?'Размер требует три положительных числа':'Ожидаются три конечных числа');
  return values.slice();
}
function convexPart(mesh,scale){
  const points=[],seen=new Set();
  for(let i=0;i<mesh.data.length;i+=8){
    const xyz=triple([mesh.data[i]*scale[0],mesh.data[i+1]*scale[1],mesh.data[i+2]*scale[2]]);
    const key=xyz.join(',');
    if(!seen.has(key)){points.push(new Vec3(...xyz));seen.add(key)}
    if(points.length>512)throw Error('Для выпуклой оболочки используйте модель до 512 разных вершин');
  }
  const flat=()=>{throw Error('Оболочка требует четыре некомпланарные точки')};
  if(points.length<4)flat();
  const a=points[0],farthest=metric=>points.reduce((best,p)=>metric(p)>metric(best)?p:best,a);
  const b=farthest(p=>p.distanceSquared(a)), edge=b.vsub(a);edge.normalize();
  const c=farthest(p=>edge.cross(p.vsub(a)).lengthSquared());
  const normal=edge.cross(c.vsub(a));const eps=a.distanceTo(b)*1e-8;
  if(normal.normalize()<=eps)flat();
  const d=farthest(p=>Math.abs(normal.dot(p.vsub(a))));
  if(Math.abs(normal.dot(d.vsub(a)))<=eps)flat();
  const center=new Vec3((a.x+b.x+c.x+d.x)/4,(a.y+b.y+c.y+d.y)/4,(a.z+b.z+c.z+d.z)/4);
  const vertices=points.map(p=>p.vsub(center));
  function face(i,j,k){
    const n=vertices[j].vsub(vertices[i]).cross(vertices[k].vsub(vertices[i]));
    if(n.normalize()===0)return null;
    if(n.dot(vertices[i])<0){[j,k]=[k,j];n.negate(n)}
    return {indices:[i,j,k],normal:n,plane:n.dot(vertices[i])};
  }
  const [i,j,k,l]=[a,b,c,d].map(v=>points.indexOf(v));
  let faces=[face(i,j,k),face(i,k,l),face(i,j,l),face(j,k,l)];
  for(let v=0;v<vertices.length;v++){
    const horizon=new Map(),keep=[];
    for(const f of faces){
      if(f.normal.dot(vertices[v])-f.plane<=eps){keep.push(f);continue}
      for(let s=0;s<3;s++){
        const m=f.indices[s],n=f.indices[(s+1)%3],key=Math.min(m,n)+','+Math.max(m,n);
        if(horizon.has(key))horizon.delete(key);else horizon.set(key,[m,n]);
      }
    }
    for(const [m,n] of horizon.values()){const f=face(m,n,v);if(f)keep.push(f)}
    faces=keep;
  }
  const used=[...new Set(faces.flatMap(f=>f.indices))],indices=new Map(used.map((v,i)=>[v,i]));
  const shape=new ConvexPolyhedron({vertices:used.map(i=>vertices[i]),faces:faces.map(f=>f.indices.map(i=>indices.get(i)))});
  return {shape,offset:center,rotation:new Quaternion()};
}
export function buildParts(o,spec,mesh){
  const size=triple([o.ширина,o.высота,o.глубина],true);
  if(spec==='оболочка'){
    if(o.тип!=='модель')throw Error('Выпуклая оболочка требует объект модели');
    return [convexPart(mesh(o),size)];
  }
  const definitions=Array.isArray(spec)?spec:[{форма:spec}];
  if(!definitions.length||definitions.length>16)throw Error('Составной коллайдер: 1–16 частей');
  const parts=[];
  for(const def of definitions){
    if(!def||typeof def!=='object')throw Error('Нужны параметры части коллайдера');
    const [w,h,d]=triple(def.размер??[1,1,1],true).map((x,k)=>x*size[k]);
    const offset=new Vec3(...triple(def.смещение??[0,0,0]).map((x,k)=>x*size[k]));
    const angles=triple(def.поворот??[0,0,0]).map(v=>v*Math.PI/180);
    const rotation=new Quaternion().setFromEuler(...angles,'ZYX');
    const push=(shape,y=0)=>parts.push({shape,rotation,offset:rotation.vmult(new Vec3(0,y,0)).vadd(offset)});
    switch(def.форма){
      case 'шар':push(new Sphere(Math.max(w,h,d)/2));break;
      case 'коробка':push(new Box(new Vec3(w/2,h/2,d/2)));break;
      case 'цилиндр':push(new Cylinder(Math.min(w,d)/2,Math.min(w,d)/2,h,16));break;
      case 'капсула':{
        const r=Math.min(w,h,d)/2,shaft=h-2*r;
        if(shaft>0){push(new Cylinder(r,r,shaft,16));push(new Sphere(r),shaft/2);push(new Sphere(r),-shaft/2)}
        else push(new Sphere(r));
        break;
      }
      default:throw Error('Неизвестная форма коллайдера');
    }
  }
  return parts;
}
