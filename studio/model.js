'use strict';
let md={v:[],f:[],bones:[],clips:{},texture:'',name:'model.obj'},mf=-1,ma=35,mb=20,mdrag=null,mpts=[],mfaces=[],ballList=[],modelAsset=null;
const mcanvas=$('modelCanvas'),mc=mcanvas.getContext('2d');
function meshCube(){return {v:[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],f:[[0,3,2],[0,2,1],[4,5,6],[4,6,7],[0,4,7],[0,7,3],[1,2,6],[1,6,5],[0,1,5],[0,5,4],[3,7,6],[3,6,2]]}}
function modelBounds48(vertices){
 if(!vertices.length)return {lo:[0,0,0],hi:[0,0,0],center:[0,0,0],size:[0,0,0],scale:1};
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const v of vertices)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],v[i]);hi[i]=Math.max(hi[i],v[i])}
 const size=hi.map((v,i)=>v-lo[i]);return {lo,hi,size,center:hi.map((v,i)=>(v+lo[i])/2),scale:Math.max(...size)||1};
}
function modelFaceNormal48(face){
 const [a,b,c]=face.map(i=>md.v[i]);return unit44(crossParticle44(b.map((v,i)=>v-a[i]),c.map((v,i)=>v-a[i])));
}
function autoUV48(face,bounds=modelBounds48(md.v)){
 const normal=modelFaceNormal48(face),axis=normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs))),axes=[0,1,2].filter(i=>i!==axis);
 return face.map(i=>axes.map(k=>(md.v[i][k]-bounds.center[k])/bounds.scale+.5));
}
function resetFaceData48(cube=false){
 md.uv=md.f.map(()=>null);md.normals=md.f.map(()=>null);md.polygons=md.f.map((_,i)=>cube?Math.floor(i/2):i);md.faceSlots=md.f.map(()=>null);md.slots??=[];md.weights=[];
}
function modelFrom(a){
 const v=[],f=[],weights=[],uv=[],normals=[],polygons=[],faceSlots=[],m=new Map(),scale=a.model.sourceScale??1,center=a.model.sourceCenter??[0,0,0];
 for(const [index,tr] of a.model.triangles.entries()){
  f.push(tr.p.map((p,i)=>{
   const source=tr.vi?.[i],weight=a.rig?.weights?.[source],key=source!==undefined?'v'+source:p.join(',')+(weight?'@'+JSON.stringify(weight):'');
   if(!m.has(key)){m.set(key,v.length);if(weight)weights[v.length]=clone(weight);v.push(p.map((n,k)=>n*scale+center[k]))}
   return m.get(key);
  }));
  uv.push(tr.uv.map(p=>p.slice()));normals.push(tr.n.map(p=>p.slice()));polygons.push(tr.polygon??index);faceSlots.push(tr.material||null);
 }
 const slots=clone(a.materials48||[]);for(const name of [...new Set(faceSlots.filter(Boolean))])if(!slots.some(m=>m.name===name))slots.push({name,color:'#ffffff',texture:''});
 return {v,f,weights,uv,normals,polygons,faceSlots,slots};
}
function denormalRig48(a){
 const bounds=a?.model,scale=bounds?.sourceScale??1,center=bounds?.sourceCenter??[0,0,0],rig=a?.rig;
 const bones=clone(rig?.bones||[]);for(const bone of bones)bone.p=bone.p.map((v,i)=>v*scale+center[i]);
 const clips=clone(rig?.clips||{});for(const frames of Object.values(clips))for(const f of frames)if(f.p)f.p=f.p.map(v=>v*scale);
 return {bones,clips,events:clone(rig?.events||{})};
}
function modelOBJ(){
 if(md.f.length>20000)throw Error('OBJ: максимум 20 000 треугольников');
 const out=['# Liter Studio mesh (units)',...(md.slots?.length?['mtllib '+$('modelName').value.replace(/\.obj$/i,'')+'.mtl']:[]),...md.v.map(v=>'v '+v.join(' '))],bounds=modelBounds48(md.v);
 for(const [i,face] of md.f.entries()){
  const uv=md.uv?.[i]||autoUV48(face,bounds),normal=md.normals?.[i]||Array.from({length:3},()=>modelFaceNormal48(face));
  out.push('# liter-poly '+(md.polygons?.[i]??i),'usemtl '+(md.faceSlots?.[i]||'__liter_default__'));
  for(const p of uv)out.push('vt '+p.join(' '));for(const p of normal)out.push('vn '+p.join(' '));
  out.push('f '+face.map((index,j)=>(index+1)+'/'+(j-3)+'/'+(j-3)).join(' '));
 }
 return out.join('\n')+'\n';
}


function openModel(a=null){modelAsset=a;let data=a?modelFrom(a):meshCube();md={...data,name:a?.name||'model.obj',texture:a?.texture||'',...denormalRig48(a),weights:data.weights||[]};if(!md.uv)resetFaceData48(true);mf=-1;ballList=[];$('modelName').value=md.name;$('modelTex').replaceChildren(new Option('Без текстуры',''));for(let v of LiterAssets.values())if(v.kind==='image')$('modelTex').append(new Option(v.name,v.name));$('modelTex').value=md.texture;$('modelDialog').showModal();resetModelSelection48();meshInspection48=null;$('modelCheckResult48').textContent='';$('modelCheckSelect48').disabled=true;refreshModelSlots48('');boneRows();modelFit48()}
function projectM(p){
 const basis=modelViewBasis48(),s=modelZoom48();
 return [mcanvas.width/2+pan48[0]+dot30(p,basis[0])*s,mcanvas.height/2+pan48[1]-dot30(p,basis[1])*s,dot30(p,basis[2])];
}
function paintModelTriangle48(points,uv,texture){
 const p=points.map(v=>v.slice(0,2)),u=uv.map(v=>[v[0]*texture.width,(1-v[1])*texture.height]),[a,b,c]=u,[A,B,C]=p;
 const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;if(Math.abs(det)<1e-9)return;
 const X=B[0]-A[0],Y=B[1]-A[1],U=C[0]-A[0],V=C[1]-A[1],m=(X*ey-U*dy)/det,n=(Y*ey-V*dy)/det,k=(U*dx-X*ex)/det,l=(V*dx-Y*ex)/det;
 mc.save();clipTextureTriangle12(mc,p,true);mc.transform(m,n,k,l,A[0]-m*a[0]-k*a[1],A[1]-n*a[0]-l*a[1]);mc.imageSmoothingEnabled=!settings10.retro83;mc.drawImage(texture,0,0);mc.restore();
}
function modelDraw(){
 mc.fillStyle='#101914';mc.fillRect(0,0,mcanvas.width,mcanvas.height);
 const bounds=modelBounds48(md.v),basis=modelViewBasis48(),grid=+$('modelGrid48').value;
 if(grid>0){
  let step=grid,s=modelZoom48();while(step*s<12)step*=2;
  const origin=projectM([0,0,0]),d=step*s;mc.strokeStyle='#26382d';mc.lineWidth=1;mc.beginPath();
  for(let x=((origin[0]%d)+d)%d;x<mcanvas.width;x+=d){mc.moveTo(x,0);mc.lineTo(x,mcanvas.height)}
  for(let y=((origin[1]%d)+d)%d;y<mcanvas.height;y+=d){mc.moveTo(0,y);mc.lineTo(mcanvas.width,y)}mc.stroke();
 }
 let vertices=md.v,faces=md.f,drawUV=md.uv;
 if($('rigPreview').checked&&md.bones.length){try{
  const a={model:parseOBJ(modelOBJ()),rig:rigMetadata46()},triangles=skinPose46(a,rigEditorPose46(a,+$('boneTime').value,$('clipName').value));
  if(triangles){vertices=[];faces=triangles.map(t=>t.p.map(p=>{vertices.push(p.map((v,i)=>v*a.model.sourceScale+a.model.sourceCenter[i]));return vertices.length-1}));drawUV=triangles.map(t=>t.uv)}
 }catch{}}
 const zoom=modelZoom48();mpts=vertices.map(p=>[mcanvas.width/2+pan48[0]+dot30(p,basis[0])*zoom,mcanvas.height/2+pan48[1]-dot30(p,basis[1])*zoom,dot30(p,basis[2])]);
 const slotLookup=new Map((md.slots||[]).map(m=>[m.name,m])),edgeVisibility=$('modelTriEdges48').checked?null:modelEdgesVisible48(),baseTexture=LiterAssets.get($('modelTex').value)?.image,order=faces.map((f,i)=>({f,i,z:f.reduce((n,j)=>n+mpts[j][2],0)/f.length})).sort((a,b)=>a.z-b.z),mode=modelMode48();
 for(const {f,i} of order){
  const points=f.map(j=>mpts[j]),selected=!$('rigPreview').checked&&(mode==='object'||mode==='face'&&(modelSelection48.has(i)||i===mf));
  mc.beginPath();mc.moveTo(...points[0].slice(0,2));for(const p of points.slice(1))mc.lineTo(...p.slice(0,2));mc.closePath();
  const normal=modelFaceNormal48(md.f[i]),shade=.45+.4*Math.abs(dot30(normal,basis[2])),slot=slotLookup.get(md.faceSlots?.[i]),texture=LiterAssets.get(slot?.texture)?.image||baseTexture;
  mc.fillStyle=selected?'#a87f43':slot?.color||`rgb(${Math.round(100*shade+28)} ${Math.round(125*shade+32)} ${Math.round(112*shade+32)})`;mc.fill();
  if(texture&&!(settings10.lite83&&modelGesture48?.moved&&!modelGesture48.handle)){paintModelTriangle48(points,drawUV?.[i]||autoUV48(md.f[i],bounds),texture);if(slot){mc.save();mc.globalCompositeOperation='multiply';mc.fillStyle=slot.color;mc.fill();mc.restore()}if(selected){mc.fillStyle='#daaa4250';mc.fill()}}
  mc.strokeStyle=selected?'#ffe395':'#263830';
  if($('modelTriEdges48').checked||$('rigPreview').checked)mc.stroke();else{
   for(let j=0;j<3;j++)if(edgeVisibility.has(edgeKey48(md.f[i][j],md.f[i][(j+1)%3]))){mc.beginPath();mc.moveTo(...points[j].slice(0,2));mc.lineTo(...points[(j+1)%3].slice(0,2));mc.stroke()}
  }
 }
 if(!$('rigPreview').checked){
  if(mode==='vertex')for(const [i,p] of mpts.entries()){mc.fillStyle=modelSelection48.has(i)?'#ffd678':'#c3d5ca';const size=modelSelection48.has(i)?6:3;mc.fillRect(p[0]-size/2,p[1]-size/2,size,size)}
  if(mode==='edge')for(const key of modelSelection48){const [a,b]=edgePair48(key).map(i=>mpts[i]);if(!a||!b)continue;mc.beginPath();mc.moveTo(a[0],a[1]);mc.lineTo(b[0],b[1]);mc.strokeStyle='#ffd678';mc.lineWidth=3;mc.stroke();mc.lineWidth=1}
 }
 for(const b of md.bones){
  const p=projectM(b.p);
  if(b.parent>=0){const q=projectM(md.bones[b.parent].p);mc.strokeStyle='#dfb65f';mc.lineWidth=1.5;mc.beginPath();mc.moveTo(...q.slice(0,2));mc.lineTo(...p.slice(0,2));mc.stroke()}
  mc.fillStyle='#f6d074';mc.fillRect(p[0]-3,p[1]-3,6,6);mc.fillText(b.name,p[0]+6,p[1]);
 }
 if(!$('rigPreview').checked){
  drawModelGizmo48();
  const g=modelGesture48;if(g?.box&&g.end){const x=Math.min(g.start[0],g.end[0]),y=Math.min(g.start[1],g.end[1]),w=Math.abs(g.end[0]-g.start[0]),h=Math.abs(g.end[1]-g.start[1]);mc.fillStyle='#a3e18d22';mc.fillRect(x,y,w,h);mc.strokeStyle='#a3e18d';mc.setLineDash([4,3]);mc.strokeRect(x,y,w,h);mc.setLineDash([])}
 }
 mc.lineWidth=1;$('modelInfo').textContent=`${md.v.length} вершин / ${md.f.length} треуг. / ${md.bones.length} костей / выделено ${selectedModelVertices48().length} вершин / грань ${mf<0?'—':mf+1}`;
 $('modelBounds48').textContent=bounds.size.map(n=>Number(n.toFixed(4))).join(' × ')+' ед.';mfaces=order;
}


function extrude(){if(mf<0)return alert('Выбери грань');let f=md.f[mf],p=f.map(i=>md.v[i]),a=p[1].map((x,i)=>x-p[0][i]),b=p[2].map((x,i)=>x-p[0][i]),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n)||1,d=+$('extrudeDist').value,q=p.map(v=>{md.v.push(v.map((x,i)=>x+d*n[i]/l));return md.v.length-1});md.f[mf]=q;md.normals[mf]=null;for(let i=0;i<3;i++){let j=(i+1)%3;const n=md.f.length;md.f.push([f[i],f[j],q[j]],[f[i],q[j],q[i]]);md.uv[n]=md.uv[n+1]=null;md.normals[n]=md.normals[n+1]=null;md.faceSlots[n]=md.faceSlots[n+1]=md.faceSlots[mf]||null;md.polygons[n]=md.polygons[n+1]=Math.max(0,...md.polygons)+1}modelDraw()}
function metaMesh(){if(!ballList.length)return alert('Добавь метасферу');let lo=[0,1,2].map(i=>Math.min(...ballList.map(b=>b[i]-b[3]*1.8))),hi=[0,1,2].map(i=>Math.max(...ballList.map(b=>b[i]+b[3]*1.8))),N=17,pts=[],vals=[],id=(x,y,z)=>x+(N+1)*(y+(N+1)*z);for(let z=0;z<=N;z++)for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){let p=[x,y,z].map((v,i)=>lo[i]+(hi[i]-lo[i])*v/N);pts.push(p);vals.push(ballList.reduce((s,b)=>s+b[3]**2/(.0001+p.reduce((r,v,i)=>r+(v-b[i])**2,0)),0)-1.6)}let v=[],f=[],cache=new Map(),edge=(a,b)=>{let key=[Math.min(a,b),Math.max(a,b)].join(':');if(cache.has(key))return cache.get(key);let t=vals[a]/(vals[a]-vals[b]),p=pts[a].map((x,i)=>x+(pts[b][i]-x)*t);v.push(p);cache.set(key,v.length-1);return v.length-1};function tri(a,b,c,inside){let p=v[a],q=v[b],r=v[c],u=q.map((x,i)=>x-p[i]),w=r.map((x,i)=>x-p[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(n.reduce((s,x,i)=>s+x*(inside[i]-p[i]),0)>0)f.push([a,c,b]);else f.push([a,b,c])}for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){let c=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]].map(p=>id(x+p[0],y+p[1],z+p[2]));for(let t of [[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]]){let a=t.map(i=>c[i]),ins=a.filter(i=>vals[i]>=0),outs=a.filter(i=>vals[i]<0);if(ins.length===1){let e=outs.map(j=>edge(ins[0],j));tri(...e,pts[ins[0]])}else if(ins.length===3){let e=ins.map(j=>edge(outs[0],j));tri(...e,pts[ins[0]])}else if(ins.length===2){let [a,b]=ins,[c,d]=outs,p=edge(a,c),q=edge(a,d),r=edge(b,c),s=edge(b,d);tri(p,q,s,pts[a]);tri(p,s,r,pts[a])}}}if(!f.length)return alert('Нет поверхности');md.v=v;md.f=f;resetFaceData48();resetModelSelection48();inspectWeights46();modelFit48()}
function boneRows(){let b=$('boneSelect');let old=b.value;b.replaceChildren();md.bones.forEach((v,i)=>b.append(new Option(v.name,i)));b.value=old||'0';$('boneParent').replaceChildren(new Option('Нет родителя',-1));md.bones.forEach((v,i)=>$('boneParent').append(new Option(v.name,i)));refreshRigClip46();inspectWeights46();modelDraw()}
$('modeler').onclick=()=>openModel();$('modelClose').onclick=()=>$('modelDialog').close();$('modelCube').onclick=()=>{Object.assign(md,meshCube());resetFaceData48(true);resetModelSelection48();modelFit48()};$('extrude').onclick=extrude;$('modelTex').onchange=()=>{pushMesh09();md.texture=$('modelTex').value;modelDraw()};$('modelZoom').oninput=$('rigPreview').onchange=$('boneTime').oninput=modelDraw;$('metaAdd').onclick=()=>{let a=['mx','my','mz','mr'].map(k=>+$(k).value);a[3]=Math.max(.05,a[3]);ballList.push(a);$('metaCount').textContent=ballList.length+' сфер';metaMesh()};$('metaClear').onclick=()=>{pushMesh09();ballList=[];$('metaCount').textContent='0 сфер'};$('boneAdd').onclick=()=>{let n=$('boneName').value.trim();if(!n||md.bones.some(b=>b.name===n))return alert('Уникальное имя кости');if(md.bones.length>=128)return alert('До 128 костей');pushMesh09();md.bones.push({name:n,p:['bx','by','bz'].map(k=>+$(k).value),parent:+$('boneParent').value});boneRows()};$('keyAdd').onclick=()=>{if(!md.bones.length)return alert('Создай кость');let n=$('clipName').value.trim()||'idle',b=+$('boneSelect').value,t=Math.max(0,+$('boneTime').value),a=['rx','ry','rz'].map(k=>+$(k).value);pushMesh09();if(!Object.hasOwn(md.clips,n))Object.defineProperty(md.clips,n,{value:[],writable:true,enumerable:true,configurable:true});
 md.clips[n]=md.clips[n].filter(f=>f.b!==b||f.t!==t);md.clips[n].push({b,t,a,p:['rtx46','rty46','rtz46'].map(k=>+$(k).value)});refreshRigClip46();modelDraw()};$('modelSave').onclick=async()=>{try{let n=$('modelName').value.trim();if(!n.endsWith('.obj'))n+='.obj';if(LiterAssets.has(n)&&LiterAssets.get(n)!==modelAsset&&!confirm('Заменить ресурс?'))return;let a=await decodeAsset(n,'model',modelOBJ());a.texture=$('modelTex').value;a.rig=clone(rigMetadata46());validateRig46(a.rig);a.materials48=clone(md.slots||[]);validateModelMaterials48(a.materials48, LiterAssets);reviseAssets82('Модель '+n,[a]);modelAsset=a;$('modelName').value=n;log('Модель сохранена: '+n);$('modelInfo').textContent+=' / сохранено'}catch(e){alert(e.message)}};$('modelExport').onclick=()=>download(modelOBJ(),$('modelName').value,'text/plain');

// An OBJ alone cannot represent skinning, animation clips or material slots.
function modelBundle89(){
 const name=$('modelName').value.trim()||'model.obj';
 const asset={name:name.endsWith('.obj')?name:name+'.obj',data:modelOBJ(),texture:$('modelTex').value,
  rig:rigMetadata46(),materials48:md.slots||[]};
 validateRig46(asset.rig);validateModelMaterials48(asset.materials48,LiterAssets);
 return JSON.stringify({format:'liter-model',version:1,asset});
}
$('modelExport89').onclick=()=>{
 try{
  const data=modelBundle89();
  if(new Blob([data]).size>32*1024*1024)throw Error('Размер файла модели превышает 32 МиБ');
  download(data,($('modelName').value.trim()||'model').replace(/[\\/:*?"<>|]/g,'_')+'.model.json','application/json');
 }catch(e){$('modelInfo').textContent=e.message}
};
$('modelImport89').onclick=()=>$('modelFile89').click();
$('modelFile89').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const owner=projectExtra10,token=md;
 try{
  if(file.size>32*1024*1024)throw Error('До 32 МиБ на модель');
  const start=JSON.stringify(modelState48()),{format,version,asset:a}=JSON.parse(await file.text());
  if(format!=='liter-model'||version!==1||typeof a?.name!=='string'||a.name.length>200||
   !/^[^\\/:*?"<>|\x00-\x1f]+\.obj$/i.test(a.name)||typeof a.data!=='string'||typeof a.texture!=='string')throw Error('Неверный формат модели');
  validateRig46(a.rig);validateModelMaterials48(a.materials48,LiterAssets);
  if(a.texture&&LiterAssets.get(a.texture)?.kind!=='image')throw Error('Сначала импортируйте текстуру '+a.texture);
  const loaded=await decodeAsset(a.name,'model',a.data);
  if(owner!==projectExtra10||token!==md||!$('modelDialog').open)return;
  if(start!==JSON.stringify(modelState48()))throw Error('Модель уже изменена. Повторите импорт.');
  loaded.rig=a.rig;loaded.materials48=a.materials48;
  const data=modelFrom(loaded),pose=denormalRig48(loaded);
  if(data.slots.length>128)throw Error('До 128 материалов модели');
  const before=modelState48();
  try{
   md={...data,...pose,name:a.name,texture:a.texture};
   mf=-1;ballList=[];$('metaCount').textContent='0 сфер';
   $('modelName').value=a.name;$('modelTex').value=a.texture;
   resetModelSelection48();refreshModelSlots48('');boneRows();modelFit48();
   $('modelCheckResult48').textContent='';$('modelCheckSelect48').disabled=true;meshInspection48=null;
   rememberModel48(before);modelAsset=null;
   $('modelInfo').textContent+=' / Импортировано в редактор. Сохраните модель в проект.';
  }catch(error){restoreModelState48(before);throw error}
 }catch(error){if(owner===projectExtra10)$('modelInfo').textContent='Ошибка импорта: '+error.message}
};
function rigMetadata46(){
 const bounds=modelBounds48(md.v),bones=clone(md.bones),clips=clone(md.clips);
 for(const bone of bones)bone.p=bone.p.map((v,i)=>(v-bounds.center[i])/bounds.scale);
 for(const frames of Object.values(clips))for(const f of frames)if(f.p)f.p=f.p.map(v=>v/bounds.scale);
 return {bones,clips,events:md.events||{},weights:md.weights||[]};
}
function refreshRigClip46(){
 const select=$('rigBlendClip46'),old=select.value;select.replaceChildren(new Option('Без смешивания',''));
 for(const key of Object.keys(md.clips))select.add(new Option(key,key));
 if(Object.hasOwn(md.clips,old))select.value=old;
 const name=$('clipName').value.trim()||'idle',box=$('rigEventList46');box.replaceChildren();
 for(const [i,[t,event]] of (md.events?.[name]||[]).entries())box.add(new Option(t+' с · '+event,String(i)));
 $('keyCount').textContent=(md.clips[name]?.length||0)+' ключей';
}
function rigEditorPose46(a,time,name){
 const first=clipData46(a,name),phase=Math.min(1,Math.max(0,time/first.duration));
 const pose=sampleClip46(a,name,phase,false),second=$('rigBlendClip46').value,w=+$('rigBlendWeight46').value;
 if(second&&Object.hasOwn(a.rig.clips,second)&&w>0){
  const another=sampleClip46(a,second,phase,false);
  return pose.map((b,i)=>blendBone46(b,another[i],w));
 }
 return pose;
}
function editorWeights46(index){
 const current=md.weights?.[index];if(current?.length)return current.map(v=>v.slice());
 const position=md.v[index];if(!position||!md.bones.length)return [];
 const weights=md.bones.map((b,i)=>[i,1/Math.pow(.025+Math.hypot(...position.map((v,k)=>v-b.p[k])),4)]).sort((a,b)=>b[1]-a[1]).slice(0,2);
 const sum=weights.reduce((n,v)=>n+v[1],0);return weights.map(([i,w])=>[i,w/sum]);
}
function inspectWeights46(){
 const index=$('rigVertex46').valueAsNumber-1,weights=editorWeights46(index);
 $('rigWeights46').textContent=weights.length?weights.map(([i,w])=>(md.bones[i]?.name||i)+': '+Number(w.toFixed(3))).join(' · '):'Укажите вершину и кость';
 $('rigVertex46').max=String(md.v.length);
}
function applyRigWeight46(indices){
 const bone=Number($('boneSelect').value),w=$('rigWeight46').valueAsNumber;
 if(!md.bones[bone]||!Number.isFinite(w)||w<0||w>1){$('modelInfo').textContent='Укажите кость и вес 0–1';return}
 if(!indices.some(i=>md.v[i]))return;pushMesh09();md.weights??=[];
 for(const index of indices){
  if(!md.v[index])continue;
  let rest=editorWeights46(index).filter(([i])=>i!==bone).sort((a,b)=>b[1]-a[1]).slice(0,w>0?3:4);
  if(!rest.length&&w<1){
   const another=md.bones.findIndex((_,i)=>i!==bone);if(another>=0)rest=[[another,1]];
  }
  const norm=rest.reduce((n,x)=>n+x[1],0),result=norm?rest.map(([i,v])=>[i,v*(1-w)/norm]):[];
  if(w>0||!norm)result.push([bone,norm?w:1]);
  md.weights[index]=result.filter(x=>x[1]>1e-8);
 }
 inspectWeights46();modelDraw();
}
$('rigVertex46').onchange=inspectWeights46;
$('rigWeightApply46').onclick=()=>applyRigWeight46([$('rigVertex46').valueAsNumber-1]);
$('rigWeightFace46').onclick=()=>{if(mf>=0&&md.f[mf])applyRigWeight46(md.f[mf]);else $('modelInfo').textContent='Выберите грань'};
$('rigWeightAuto46').onclick=()=>{const i=$('rigVertex46').valueAsNumber-1;if(md.weights?.[i]&&md.v[i]){pushMesh09();delete md.weights[i]}inspectWeights46();modelDraw()};
$('rigBlendClip46').onchange=$('rigBlendWeight46').oninput=modelDraw;
$('clipName').onchange=()=>{refreshRigClip46();modelDraw()};
$('rigEventAdd46').onclick=()=>{
 const name=$('clipName').value.trim()||'idle',event=$('rigEventName46').value.trim(),time=$('boneTime').valueAsNumber;
 if(!md.clips[name]?.length||!event||event.length>160||!Number.isFinite(time)||time<0){$('modelInfo').textContent='Сначала создайте клип и укажите время и имя события';return}
 md.events??={};const list=Object.hasOwn(md.events,name)?md.events[name]:[];
 if(list.length>=128){$('modelInfo').textContent='До 128 событий в клипе';return}
 if(!list.some(v=>v[0]===time&&v[1]===event)){pushMesh09();Object.defineProperty(md.events,name,{value:list.concat([[time,event]]).sort((a,b)=>a[0]-b[0]),writable:true,enumerable:true,configurable:true})}
 refreshRigClip46();
};
$('rigEventRemove46').onclick=()=>{const name=$('clipName').value.trim()||'idle',i=$('rigEventList46').selectedIndex;if(i>=0&&md.events?.[name]){pushMesh09();md.events[name].splice(i,1);refreshRigClip46()}};


let modelSelection48=new Set(),pan48=[0,0],modelGesture48=null,modelBoxActive48=false;
const modelMode48=()=>$('modelMode48').value;
const edgeKey48=(a,b)=>a<b?a+':'+b:b+':'+a;
const edgePair48=key=>key.split(':').map(Number);
const modelZoom48=()=>+$('modelZoom').value;
const modelSub48=(a,b)=>a.map((v,i)=>v-b[i]);
const modelAdd48=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k);
function modelViewBasis48(){
 const a=ma*Math.PI/180,b=mb*Math.PI/180;
 return [[Math.cos(a),0,-Math.sin(a)],[-Math.sin(a)*Math.sin(b),Math.cos(b),-Math.cos(a)*Math.sin(b)],[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)]];
}
function selectedModelVertices48(){
 if(modelMode48()==='object')return md.v.map((_,i)=>i);
 if(modelMode48()==='vertex')return [...modelSelection48].filter(i=>md.v[i]);
 if(modelMode48()==='edge')return [...new Set([...modelSelection48].flatMap(edgePair48))].filter(i=>md.v[i]);
 return [...new Set((modelSelection48.size?[...modelSelection48]:mf>=0?[mf]:[]).flatMap(i=>md.f[i]||[]))];
}
function selectedModelFaces48(){
 if(modelMode48()==='object')return md.f.map((_,i)=>i);
 if(modelMode48()==='face')return (modelSelection48.size?[...modelSelection48]:mf>=0?[mf]:[]).filter(i=>md.f[i]);
 const vertices=new Set(selectedModelVertices48());
 return md.f.flatMap((f,i)=>f.every(v=>vertices.has(v))?[i]:[]);
}
function resetModelSelection48(){
 modelSelection48.clear();mf=-1;modelGesture48=null;modelBoxActive48=false;
 $('modelBox48').setAttribute('aria-pressed','false');
}
function modelState48(){return {draftName:$('modelName').value,md:clone(md),mf,selection:[...modelSelection48],mode:modelMode48(),balls:clone(ballList)}}
function restoreModelState48(s){
 if(s.draftName!==undefined)$('modelName').value=s.draftName;
 md=s.md;mf=s.mf;ballList=s.balls||[];$('metaCount').textContent=ballList.length+' сфер';$('modelTex').value=md.texture||'';refreshModelSlots48();modelSelection48=new Set(s.selection|| (mf>=0?[mf]:[]));if(s.mode)$('modelMode48').value=s.mode;
 boneRows();modelDraw();
}
function setModelSelection48(key,add=false){
 if(!add)modelSelection48.clear();
 if(key!==undefined&&key!==null){if(add&&modelSelection48.has(key))modelSelection48.delete(key);else modelSelection48.add(key)}
 mf=modelMode48()==='face'?[...modelSelection48].at(-1)??-1:-1;
 modelDraw();
}
function modelPoint48(e){
 const r=mcanvas.getBoundingClientRect();return [(e.clientX-r.left)*mcanvas.width/r.width,(e.clientY-r.top)*mcanvas.height/r.height];
}
function edgeList48(){
 const edges=new Map();
 for(const [i,f] of md.f.entries())for(let j=0;j<3;j++){
  const key=edgeKey48(f[j],f[(j+1)%3]);if(!edges.has(key))edges.set(key,[]);edges.get(key).push(i);
 }
 return edges;
}
function closestSegment48(p,a,b){
 const d=modelSub48(b,a),len=d.reduce((s,v)=>s+v*v,0),t=len?Math.max(0,Math.min(1,d.reduce((s,v,i)=>s+v*(p[i]-a[i]),0)/len)):0;
 return modelAdd48(a,d,t);
}
function hitModelElement48(point){
 const mode=modelMode48(),distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 if(mode==='object')return 0;
 if(mode==='vertex'){
  let best=null,min=10,depth=-Infinity;
  for(const [i,p] of mpts.entries()){const d=distance(p,point);if(d<min-1e-6||Math.abs(d-min)<1e-6&&p[2]>depth){best=i;min=d;depth=p[2]}}
  return best;
 }
 if(mode==='edge'){
  let best=null,min=8,depth=-Infinity;
  for(const key of modelEdgesVisible48().keys()){
   const [a,b]=edgePair48(key).map(i=>mpts[i]),p=closestSegment48(point,a.slice(0,2),b.slice(0,2)),d=distance(p,point),z=(a[2]+b[2])/2;
   if(d<min-1e-6||Math.abs(d-min)<1e-6&&z>depth){best=key;min=d;depth=z}
  }
  return best;
 }
 let best=null;
 for(const {f,i} of mfaces){
  const [a,b,c]=f.map(j=>mpts[j]),side=(p,q)=>(q[0]-p[0])*(point[1]-p[1])-(q[1]-p[1])*(point[0]-p[0]),s=[side(a,b),side(b,c),side(c,a)];
  const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(Math.abs(area)>1e-6&&(s.every(v=>v>=0)||s.every(v=>v<=0)))best=i;
 }
 return best;
}
function boxSelect48(a,b,add){
 const lo=a.map((v,i)=>Math.min(v,b[i])),hi=a.map((v,i)=>Math.max(v,b[i])),inside=p=>p[0]>=lo[0]&&p[0]<=hi[0]&&p[1]>=lo[1]&&p[1]<=hi[1];
 if(!add)modelSelection48.clear();
 if(modelMode48()==='vertex'){mpts.forEach((p,i)=>{if(inside(p))modelSelection48.add(i)})}
 else if(modelMode48()==='edge'){for(const key of modelEdgesVisible48().keys())if(edgePair48(key).every(i=>inside(mpts[i])))modelSelection48.add(key)}
 else if(modelMode48()==='face'){md.f.forEach((f,i)=>{if(f.every(j=>inside(mpts[j])))modelSelection48.add(i)})}
 mf=modelMode48()==='face'?[...modelSelection48].at(-1)??-1:-1;
}
function modelPivot48(indices=selectedModelVertices48()){
 if($('modelPivot48').value==='origin')return [0,0,0];
 if(!indices.length)return [0,0,0];
 return [0,1,2].map(k=>indices.reduce((n,i)=>n+md.v[i][k],0)/indices.length);
}
function modelAxesBasis48(){
 const axes=[[1,0,0],[0,1,0],[0,0,1]];
 if($('modelAxes48').value!=='local'||modelMode48()==='object')return axes;
 let face,edge;
 if(modelMode48()==='face')face=md.f[[...modelSelection48].at(-1)];
 else if(modelMode48()==='edge'){
  edge=edgePair48([...modelSelection48].at(-1)||'');if(edge.length===2)face=md.f.find(f=>edge.every(i=>f.includes(i)));
 }else{const i=[...modelSelection48].at(-1);face=md.f.find(f=>f.includes(i))}
 if(!face)return axes;
 const n=modelFaceNormal48(face),pair=edge?.length===2?edge:face.slice(0,2),u=unit44(modelSub48(md.v[pair[1]],md.v[pair[0]])),v=unit44(crossParticle44(n,u));
 return Math.hypot(...v)>1e-6?[u,v,n]:axes;
}
function modelTransformVertices48(indices,axis,value,mode,pivot,source=md.v.map(p=>p.slice())){
 const affected=new Set(indices),chosen=new Set(indices),symmetry=$('modelSymmetry48').checked;
 function transform(p){
  if(mode==='move')return modelAdd48(p,axis,value);
  const offset=modelSub48(p,pivot);
  if(mode==='scale')return modelAdd48(pivot,modelAdd48(offset,axis,(value-1)*dot30(offset,axis)));
  return modelAdd48(pivot,rotate42(offset,axis,value*Math.PI/180));
 }
 for(const i of indices)md.v[i]=transform(source[i]);
 if(symmetry){
  const bounds=modelBounds48(source),eps=Math.max(1e-8,bounds.scale*1e-6),index=new Map(),key=p=>p.map(v=>Math.round(v/eps)).join(':');
  source.forEach((p,i)=>{const k=key(p);if(!index.has(k))index.set(k,[]);index.get(k).push(i)});
  for(const i of indices){
   const p=source[i];
   if(Math.abs(p[0])<eps){md.v[i][0]=0;continue}
   const mirror=[-p[0],p[1],p[2]],other=index.get(key(mirror))?.find(j=>j!==i);
   if(other!==undefined&&(!chosen.has(other)||p[0]>0)){md.v[other]=[-md.v[i][0],md.v[i][1],md.v[i][2]];affected.add(other)}
  }
 }
 for(const [i,f] of md.f.entries())if(f.some(v=>affected.has(v))&&(mode!=='move'||!f.every(v=>affected.has(v))))md.normals[i]=null;
}
function modelGizmo48(){
 const indices=selectedModelVertices48(),mode=$('modelTool48').value;
 if(!indices.length||mode==='select'||$('rigPreview').checked)return [];
 const pivot=modelPivot48(indices),axes=modelAxesBasis48(),center=projectM(pivot),size=64/modelZoom48(),colors=['#ff7575','#8be17a','#72b8ff'];
 return axes.map((axis,i)=>{
  const a=axes[(i+1)%3],b=axes[(i+2)%3],points=[];
  if(mode==='rotate'){for(let j=0;j<=48;j++){const t=j*Math.PI/24;points.push(projectM(modelAdd48(modelAdd48(pivot,a,Math.cos(t)*size),b,Math.sin(t)*size)))}}
  else{points.push(projectM(modelAdd48(pivot,axis,size*.16)),projectM(modelAdd48(pivot,axis,size)))}
  return {i,axis,pivot,center,mode,points,a,b,size,color:colors[i],indices};
 });
}
function drawModelGizmo48(){
 for(const h of modelGizmo48()){
  mc.beginPath();mc.moveTo(h.points[0][0],h.points[0][1]);for(const p of h.points.slice(1))mc.lineTo(p[0],p[1]);
  mc.strokeStyle=h.color;mc.lineWidth=2;mc.stroke();
  if(h.mode!=='rotate'){const p=h.points.at(-1);mc.fillStyle=h.color;mc.fillRect(p[0]-3,p[1]-3,6,6);mc.fillText('XYZ'[h.i],p[0]+6,p[1]-5)}
 }
 mc.lineWidth=1;
}
function gizmoHit48(point){
 let best=null,min=10;
 for(const h of modelGizmo48())for(let i=1;i<h.points.length;i++){
  const a=h.points[i-1].slice(0,2),b=h.points[i].slice(0,2),p=closestSegment48(point,a,b),d=Math.hypot(...modelSub48(p,point));if(d<min){min=d;best=h}
 }
 return best;
}
function gizmoAngle48(h,point){
 const center=h.center.slice(0,2),a=modelSub48(projectM(modelAdd48(h.pivot,h.a,h.size)).slice(0,2),center),b=modelSub48(projectM(modelAdd48(h.pivot,h.b,h.size)).slice(0,2),center),p=modelSub48(point,center),det=a[0]*b[1]-a[1]*b[0];
 if(Math.abs(det)<1e-3)return null;
 return Math.atan2((a[0]*p[1]-a[1]*p[0])/det,(p[0]*b[1]-p[1]*b[0])/det);
}
function beginModelGesture48(e){
 const point=modelPoint48(e);mcanvas.setPointerCapture(e.pointerId);
 const gesture={id:e.pointerId,start:point,a:ma,b:mb,pan:pan48.slice(),moved:false,ctrl:e.ctrlKey||e.metaKey,right:e.button!==0,shift:e.shiftKey};
 if(e.button===0&&!$('rigPreview').checked&&!modelBoxActive48){
  const h=gizmoHit48(point);
  if(h){gesture.handle=h;gesture.before=modelState48();gesture.angle=h.mode==='rotate'?gizmoAngle48(h,point):null}
 }
 gesture.box=e.button===0&&modelBoxActive48;modelGesture48=gesture;
}
function moveModelGesture48(e){
 const g=modelGesture48;if(!g||g.id!==e.pointerId)return;const point=modelPoint48(e),delta=modelSub48(point,g.start);
 if(Math.hypot(...delta)>3)g.moved=true;
 if(g.handle){
  const h=g.handle;let value=0;
  if(h.mode==='rotate'){const angle=gizmoAngle48(h,point);if(angle===null||g.angle===null)return;value=((angle-g.angle+Math.PI*3)%(Math.PI*2)-Math.PI)*180/Math.PI}
  else{const projected=modelSub48(projectM(modelAdd48(h.pivot,h.axis)).slice(0,2),h.center.slice(0,2)),len=dot30([projected[0],projected[1],0],[projected[0],projected[1],0]);if(len<1e-6)return;
   value=(delta[0]*projected[0]+delta[1]*projected[1])/len;if(h.mode==='move'){const step=+$('modelGrid48').value;if(step>0)value=Math.round(value/step)*step}else value=Math.max(.001,1+value/h.size);
  }
  md.v=g.before.md.v.map(p=>p.slice());md.normals=clone(g.before.md.normals);
  modelTransformVertices48(h.indices,h.axis,value,h.mode,h.pivot,g.before.md.v);modelDraw();return;
 }
 if(g.box){g.end=point;modelDraw();return}
 if(!g.moved)return;
 if(g.right&&g.shift||e.buttons===4){pan48=[g.pan[0]+delta[0],g.pan[1]+delta[1]]}
 else{const speed=.45*sensitivity83('orbit83');ma=g.a+delta[0]*speed;mb=Math.max(-90,Math.min(90,g.b+delta[1]*speed));$('modelView48').value='orbit'}
 modelDraw();
}
function finishModelGesture48(e,cancel=false){
 const g=modelGesture48;if(!g||e&&g.id!==e.pointerId)return;modelGesture48=null;
 if(g.handle){
  if(cancel){restoreModelState48(g.before);return}
  if(g.moved)rememberModel48(g.before)
  else restoreModelState48(g.before);
 }else if(!cancel&&g.box){boxSelect48(g.start,g.end||g.start,g.ctrl)}
 else if(!cancel&&!g.right&&!g.moved&&!$('rigPreview').checked)setModelSelection48(hitModelElement48(modelPoint48(e)),g.ctrl);
 modelDraw();
}
function modelFit48(){
 const bounds=modelBounds48(md.v),basis=modelViewBasis48();$('modelZoom').value=String(Math.max(1,Math.min(5000,Math.min(mcanvas.width,mcanvas.height)*.65/bounds.scale)));
 const s=modelZoom48();pan48=[-dot30(bounds.center,basis[0])*s,dot30(bounds.center,basis[1])*s];modelDraw();
}
$('modelMode48').onchange=()=>{resetModelSelection48();modelDraw()};
$('modelTool48').onchange=()=>{const mode=$('modelTool48').value;$('modelValue48').value=mode==='rotate'?'15':mode==='scale'?'1.2':'.1';modelDraw()};
$('modelAxes48').onchange=$('modelPivot48').onchange=$('modelGrid48').onchange=modelDraw;
$('modelFit48').onclick=modelFit48;
$('modelView48').onchange=()=>{
 const views={front:[0,0],back:[180,0],left:[90,0],right:[-90,0],top:[0,90],bottom:[0,-90]},view=views[$('modelView48').value];
 if(view)[ma,mb]=view;else [ma,mb]=[35,20];modelFit48();
};
$('modelBox48').onclick=()=>{modelBoxActive48=!modelBoxActive48;$('modelBox48').setAttribute('aria-pressed',String(modelBoxActive48));modelDraw()};
$('modelTransformApply48').onclick=()=>{
 const indices=selectedModelVertices48(),mode=$('modelTool48').value,value=$('modelValue48').valueAsNumber,axis=modelAxesBasis48()[+$('modelAxis48').value];
 if(!indices.length||mode==='select'||!Number.isFinite(value)||mode==='scale'&&value<=0){$('modelInfo').textContent='Выберите элементы, операцию и значение';return}
 pushMesh09();modelTransformVertices48(indices,axis,value,mode,modelPivot48(indices));modelDraw();
};
$('modelUndo48').onclick=()=>modelUndo09(false);$('modelRedo48').onclick=()=>modelUndo09(true);
mcanvas.onpointerdown=beginModelGesture48;mcanvas.onpointermove=moveModelGesture48;
mcanvas.onpointerup=e=>finishModelGesture48(e);mcanvas.onpointercancel=e=>finishModelGesture48(e,true);
mcanvas.onlostpointercapture=e=>{if(modelGesture48)finishModelGesture48(e,true)};


function topoMessage48(message){$('modelInfo').textContent=message}
function topology48(action){
 if($('rigPreview').checked){topoMessage48('Отключите предпросмотр скелета');return}
 const before=modelState48();
 try{
  action();
  if(md.f.length>20000)throw Error('Лимит 20 000 треугольников');
  if(md.v.length>60000||md.v.some(p=>!p.every(Number.isFinite)))throw Error('Некорректное число вершин');
  rememberModel48(before);inspectWeights46();modelDraw();
 }catch(error){restoreModelState48(before);topoMessage48(error.message)}
}
function newVertex48(p,weights){
 const index=md.v.length;md.v.push(p);
 if(weights?.length)md.weights[index]=clone(weights);
 return index;
}
function blendWeights48(indices,coefficients){
 const sums=new Map();
 for(const [j,i] of indices.entries())for(const [bone,w] of editorWeights46(i))sums.set(bone,(sums.get(bone)||0)+w*coefficients[j]);
 const list=[...sums].filter(x=>x[1]>1e-8).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=list.reduce((n,v)=>n+v[1],0);
 return sum?list.map(([b,w])=>[b,w/sum]):[];
}
function interpolate48(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function nextPolygon48(){return md.polygons.reduce((n,v)=>Math.max(n,v+1),0)}
function putFace48(index,f,uv=null,normals=null,poly=index,slot=md.faceSlots[index]??null){
 md.f[index]=f;md.uv[index]=uv;md.normals[index]=normals;md.polygons[index]=poly;md.faceSlots[index]=slot;
}
function appendFace48(f,uv=null,normals=null,poly=nextPolygon48(),slot=null){
 const index=md.f.length;putFace48(index,f,uv,normals,poly,slot);return index;
}
function compactModel48(){
 const used=new Set(md.f.flat()),map=new Map(),vertices=[],weights=[];
 for(const [i,v] of md.v.entries())if(used.has(i)){map.set(i,vertices.length);if(md.weights[i])weights[vertices.length]=md.weights[i];vertices.push(v)}
 md.v=vertices;md.weights=weights;md.f=md.f.map(f=>f.map(i=>map.get(i)));
 if(modelMode48()==='vertex')modelSelection48=new Set([...modelSelection48].filter(i=>map.has(i)).map(i=>map.get(i)));
 if(modelMode48()==='edge')modelSelection48=new Set([...modelSelection48].map(edgePair48).filter(p=>p.every(i=>map.has(i))).map(p=>edgeKey48(map.get(p[0]),map.get(p[1]))));
}
function filterFaces48(keep){
 const f=[],uv=[],normals=[],polygons=[],slots=[],map=new Map();
 for(const [i,face] of md.f.entries())if(keep(face,i)){map.set(i,f.length);f.push(face);uv.push(md.uv[i]);normals.push(md.normals[i]);polygons.push(md.polygons[i]);slots.push(md.faceSlots[i])}
 md.f=f;md.uv=uv;md.normals=normals;md.polygons=polygons;md.faceSlots=slots;
 if(modelMode48()==='face'){modelSelection48=new Set([...modelSelection48].filter(i=>map.has(i)).map(i=>map.get(i)));mf=[...modelSelection48].at(-1)??-1}
}
function splitExistingEdge48(key,mid,t,skip=new Set()){
 const [a,b]=edgePair48(key),limit=md.f.length,bounds=modelBounds48(md.v);
 for(let i=0;i<limit;i++){
  if(skip.has(i))continue;
  const f=md.f[i],j=f.findIndex((v,k)=>edgeKey48(v,f[(k+1)%3])===key);if(j<0)continue;
  const x=f[j],y=f[(j+1)%3],z=f[(j+2)%3],ratio=x===a?t:1-t,uv=md.uv[i]||autoUV48(f,bounds),normal=md.normals[i];
  const u=uv[j],v=uv[(j+1)%3],w=uv[(j+2)%3],middle=interpolate48(u,v,ratio),poly=md.polygons[i];
  const nm=normal?unit44(interpolate48(normal[j],normal[(j+1)%3],ratio)):null;
  putFace48(i,[x,mid,z],[u,middle,w],normal?[normal[j],nm,normal[(j+2)%3]]:null,poly);
  appendFace48([mid,y,z],[middle,v,w],normal?[nm,normal[(j+1)%3],normal[(j+2)%3]]:null,poly,md.faceSlots[i]);
 }
}
function edgeCut48(key,t,skip){
 const [a,b]=edgePair48(key),p=interpolate48(md.v[a],md.v[b],t),index=newVertex48(p,blendWeights48([a,b],[1-t,t]));
 splitExistingEdge48(key,index,t,skip);return index;
}
function selectedEdges48(){
 if(modelMode48()==='edge')return [...modelSelection48];
 const vertices=new Set(selectedModelVertices48());return [...edgeList48().keys()].filter(k=>edgePair48(k).every(i=>vertices.has(i)));
}
function extrudeRegion48(distance){
 const faces=selectedModelFaces48();if(!faces.length)throw Error('Выберите грани');
 if(!Number.isFinite(distance)||Math.abs(distance)<1e-7)throw Error('Ненулевая длина Extrude');
 const edges=new Map(),sums=new Map(),bounds=modelBounds48(md.v);
 for(const i of faces){
  const f=md.f[i],n=modelFaceNormal48(f);
  for(let j=0;j<3;j++){
   const a=f[j],b=f[(j+1)%3],key=edgeKey48(a,b);if(!edges.has(key))edges.set(key,[]);edges.get(key).push([a,b]);
   sums.set(a,modelAdd48(sums.get(a)||[0,0,0],n));
  }
 }
 const boundary=[...edges.values()].filter(v=>v.length===1).map(v=>v[0]);if(!boundary.length)throw Error('Extrude требует границу выделенной области');
 const copies=new Map();for(const [i,n] of sums)copies.set(i,newVertex48(modelAdd48(md.v[i],unit44(n),distance),md.weights[i]));
 for(const i of faces){const f=md.f[i];putFace48(i,f.map(v=>copies.get(v)),md.uv[i]||autoUV48(f,bounds),md.normals[i],md.polygons[i])}
 let poly=nextPolygon48();for(const [a,b] of boundary){const A=copies.get(a),B=copies.get(b);appendFace48([a,b,B],[[0,0],[1,0],[1,1]],null,poly);appendFace48([a,B,A],[[0,0],[1,1],[0,1]],null,poly++)}
 compactModel48();
}
function insetFaces48(fraction){
 const faces=selectedModelFaces48();if(!faces.length)throw Error('Выберите грани');if(!(fraction>0&&fraction<1))throw Error('Inset: доля 0–1');
 const bounds=modelBounds48(md.v);let poly=nextPolygon48();
 for(const i of faces){
  const f=md.f[i],uv=md.uv[i]||autoUV48(f,bounds),center=[0,1,2].map(k=>f.reduce((n,j)=>n+md.v[j][k],0)/3),uc=[0,1].map(k=>uv.reduce((n,p)=>n+p[k],0)/3);
  const inner=f.map((j,k)=>newVertex48(interpolate48(md.v[j],center,fraction),blendWeights48(f,f.map((_,q)=>q===k?1-fraction+fraction/3:fraction/3))));
  const innerUV=uv.map(p=>interpolate48(p,uc,fraction));
  putFace48(i,inner,innerUV,null,poly++);
  for(let j=0;j<3;j++){const k=(j+1)%3;appendFace48([f[j],f[k],inner[k]],[uv[j],uv[k],innerUV[k]],null,poly);appendFace48([f[j],inner[k],inner[j]],[uv[j],innerUV[k],innerUV[j]],null,poly++)}
 }
}
function bevelEdge48(key,fraction){
 const incident=edgeList48().get(key)||[];if(incident.length!==2)throw Error('Bevel: выберите внутреннее ребро с двумя гранями');
 if(!(fraction>0&&fraction<.5))throw Error('Bevel: доля 0–0.5');
 if(Math.abs(dot30(modelFaceNormal48(md.f[incident[0]]),modelFaceNormal48(md.f[incident[1]]))-1)<1e-6)throw Error('Bevel: ребро должно иметь угол');
 const [a,b]=edgePair48(key),f0=md.f[incident[0]],j=f0.findIndex((v,k)=>edgeKey48(v,f0[(k+1)%3])===key),A=f0[j],B=f0[(j+1)%3],C=f0[(j+2)%3],f1=md.f[incident[1]],k=f1.indexOf(B);
 if(f1[(k+1)%3]!==A)throw Error('Нормали соседних граней должны быть согласованы');
 const D=f1[(k+2)%3];if(C===D)throw Error('Bevel: повторяющаяся грань');
 const skip=new Set(incident),bounds=modelBounds48(md.v);
 const cuts=[[A,C],[B,C],[A,D],[B,D]].map(([x,y])=>{
  const edge=edgeKey48(x,y),[first]=edgePair48(edge),t=first===x?fraction:1-fraction;
  return edgeCut48(edge,t,skip);
 });
 const [a1,b1,a2,b2]=cuts,u0=md.uv[incident[0]]||autoUV48(f0,bounds),u1=md.uv[incident[1]]||autoUV48(f1,bounds),ua=u0[j],ub=u0[(j+1)%3],uc=u0[(j+2)%3],ud=u1[(k+2)%3];
 let poly=nextPolygon48();
 putFace48(incident[0],[a1,b1,C],[interpolate48(ua,uc,fraction),interpolate48(ub,uc,fraction),uc],null,poly++);
 putFace48(incident[1],[b2,a2,D],[interpolate48(u1[k],ud,fraction),interpolate48(u1[(k+1)%3],ud,fraction),ud],null,poly++);
 // End caps close the wedge; splitting the four surrounding edges also updates adjacent faces.
 appendFace48([a1,a2,b2],[[0,0],[0,1],[1,1]],null,poly);appendFace48([a1,b2,b1],[[0,0],[1,1],[1,0]],null,poly++);
 appendFace48([A,a2,a1],null,null,poly++);appendFace48([B,b1,b2],null,null,poly++);
 return edgeKey48(a1,b1);
}
function quadGroups48(){
 const groups=new Map(),edges=new Map(),bounds=modelBounds48(md.v);
 for(const [i,p] of md.polygons.entries()){if(!groups.has(p))groups.set(p,[]);groups.get(p).push(i)}
 const result=[];
 for(const [id,faces] of groups){
  if(faces.length!==2||md.faceSlots[faces[0]]!==md.faceSlots[faces[1]])continue;const boundary=new Map(),uv=new Map();let valid=true;
  for(const i of faces){
   const f=md.f[i],t=md.uv[i]||autoUV48(f,bounds);
   for(let j=0;j<3;j++){
    const a=f[j],b=f[(j+1)%3],key=edgeKey48(a,b);
    if(boundary.has(key))boundary.delete(key);else boundary.set(key,[a,b]);
    if(uv.has(a)&&Math.hypot(...modelSub48(uv.get(a),t[j]))>1e-6)valid=false;else uv.set(a,t[j]);
   }
  }
  if(!valid||boundary.size!==4)continue;
  const first=[...boundary.values()][0],v=[first[0],first[1]],next=new Map([...boundary.values()]);
  while(v.length<4){const n=next.get(v.at(-1));if(n===undefined||v.includes(n))break;v.push(n)}
  if(v.length!==4||next.get(v[3])!==v[0])continue;
  const q={id,faces,v,uv,slot:md.faceSlots[faces[0]]};result.push(q);
  for(let i=0;i<4;i++){const key=edgeKey48(v[i],v[(i+1)%4]);if(!edges.has(key))edges.set(key,[]);edges.get(key).push(q)}
 }
 return {result,edges};
}
function loopCut48(start){
 const {edges}=quadGroups48();if(!edges.has(start))throw Error('Loop Cut: выберите внешнее ребро полосы четырёхугольников');
 const queue=[start],crossed=new Set(),ring=new Map();
 while(queue.length){
  const key=queue.shift();if(crossed.has(key))continue;crossed.add(key);
  for(const q of edges.get(key)||[]){
   const side=q.v.findIndex((v,i)=>edgeKey48(v,q.v[(i+1)%4])===key),opposite=edgeKey48(q.v[(side+2)%4],q.v[(side+3)%4]);
   if(ring.has(q)){const old=ring.get(q);if(side%2!==old%2)throw Error('Полоса пересекает саму себя');continue}
   ring.set(q,side);queue.push(opposite);
  }
 }
 const skip=new Set([...ring.keys()].flatMap(q=>q.faces)),mid=new Map();
 for(const key of crossed)mid.set(key,edgeCut48(key,.5,skip));
 let poly=nextPolygon48();const cut=new Set();
 for(const [q,side] of ring){
  const v=[0,1,2,3].map(j=>q.v[(side+j)%4]),u=v.map(i=>q.uv.get(i)),a=mid.get(edgeKey48(v[0],v[1])),b=mid.get(edgeKey48(v[2],v[3])),ua=interpolate48(u[0],u[1],.5),ub=interpolate48(u[2],u[3],.5);
  putFace48(q.faces[0],[v[0],a,b],[u[0],ua,ub],null,poly);putFace48(q.faces[1],[v[0],b,v[3]],[u[0],ub,u[3]],null,poly++);
  appendFace48([a,v[1],v[2]],[ua,u[1],u[2]],null,poly,q.slot);appendFace48([a,v[2],b],[ua,u[2],ub],null,poly++,q.slot);
  cut.add(edgeKey48(a,b));
 }
 $('modelMode48').value='edge';modelSelection48=cut;mf=-1;
}
function mergeClusters48(clusters){
 const replacement=new Map();
 for(const ids of clusters){
  if(ids.length<2)continue;const first=ids[0],point=[0,1,2].map(k=>ids.reduce((n,i)=>n+md.v[i][k],0)/ids.length),weights=blendWeights48(ids,ids.map(()=>1/ids.length));
  md.v[first]=point;md.weights[first]=weights.length?weights:undefined;
  for(const i of ids)replacement.set(i,first);
 }
 const seen=new Set(),changed=new Set(replacement.values());
 md.f=md.f.map(f=>f.map(i=>replacement.get(i)??i));
 filterFaces48((f,i)=>{if(new Set(f).size<3)return false;const key=[...f].sort((a,b)=>a-b).join(':');if(seen.has(key))return false;seen.add(key);if(f.some(v=>changed.has(v)))md.normals[i]=null;return true});
 $('modelMode48').value='vertex';modelSelection48=new Set([...replacement.values()]);mf=-1;compactModel48();
}
function weld48(indices,distance){
 if(!(distance>0&&Number.isFinite(distance)))throw Error('Weld: положительное расстояние');
 const cells=new Map(),parent=new Map(indices.map(i=>[i,i]));
 function root(i){while(parent.get(i)!==i){parent.set(i,parent.get(parent.get(i)));i=parent.get(i)}return i}
 for(const i of indices){
  const p=md.v[i],c=p.map(v=>Math.floor(v/distance));
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
   const key=[c[0]+x,c[1]+y,c[2]+z].join(':');for(const j of cells.get(key)||[])if(Math.hypot(...modelSub48(p,md.v[j]))<=distance)parent.set(root(i),root(j));
  }
  const key=c.join(':');if(!cells.has(key))cells.set(key,[]);cells.get(key).push(i);
 }
 const groups=new Map();for(const i of indices){const r=root(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(i)}
 mergeClusters48([...groups.values()]);
}
function detachFaces48(){
 const faces=selectedModelFaces48();if(!faces.length)throw Error('Выберите грани');const chosen=new Set(faces),outside=new Set(md.f.flatMap((f,i)=>chosen.has(i)?[]:f)),copies=new Map();
 for(const i of faces)md.f[i]=md.f[i].map(v=>{if(!outside.has(v))return v;if(!copies.has(v))copies.set(v,newVertex48(md.v[v].slice(),md.weights[v]));return copies.get(v)});
}
function deleteElements48(){
 const mode=modelMode48(),vertices=new Set(selectedModelVertices48()),faces=new Set(selectedModelFaces48()),edges=new Set(selectedEdges48());
 if(mode==='vertex')filterFaces48(f=>!f.some(v=>vertices.has(v)));
 else if(mode==='edge')filterFaces48(f=>!f.some((v,i)=>edges.has(edgeKey48(v,f[(i+1)%3]))));
 else filterFaces48((f,i)=>!faces.has(i));
 compactModel48();resetModelSelection48();
}
function mirrorFaces48(){
 const faces=selectedModelFaces48();if(!faces.length)throw Error('Выберите половину модели');const copies=new Map();let poly=nextPolygon48(),groups=new Map();
 for(const i of faces){
  const f=md.f[i];if(f.every(j=>Math.abs(md.v[j][0])<1e-8))continue;const v=f.map(j=>{if(Math.abs(md.v[j][0])<1e-8)return j;if(!copies.has(j))copies.set(j,newVertex48([-md.v[j][0],md.v[j][1],md.v[j][2]],md.weights[j]));return copies.get(j)});
  if(!groups.has(md.polygons[i]))groups.set(md.polygons[i],poly++);
  appendFace48([v[0],v[2],v[1]],md.uv[i]?[md.uv[i][0],md.uv[i][2],md.uv[i][1]]:null,md.normals[i]?[0,2,1].map(j=>[-md.normals[i][j][0],md.normals[i][j][1],md.normals[i][j][2]]):null,groups.get(md.polygons[i]),md.faceSlots[i]);
 }
}
function normals48(mode){
 const chosen=selectedModelFaces48();if(!chosen.length)throw Error('Выберите грани');const sums=new Map();
 if(mode==='smooth')for(const f of md.f){const n=modelFaceNormal48(f);for(const i of f)sums.set(i,modelAdd48(sums.get(i)||[0,0,0],n))}
 for(const i of chosen){
  if(mode==='invert'){md.f[i]=[md.f[i][0],md.f[i][2],md.f[i][1]];if(md.uv[i])md.uv[i]=[md.uv[i][0],md.uv[i][2],md.uv[i][1]];md.normals[i]=null}
  else if(mode==='smooth')md.normals[i]=md.f[i].map(v=>unit44(sums.get(v)));else md.normals[i]=null;
 }
}
function closestTriangle48(p,a,b,c){
 const ab=modelSub48(b,a),ac=modelSub48(c,a),ap=modelSub48(p,a),d1=dot30(ab,ap),d2=dot30(ac,ap);if(d1<=0&&d2<=0)return a;
 const bp=modelSub48(p,b),d3=dot30(ab,bp),d4=dot30(ac,bp);if(d3>=0&&d4<=d3)return b;
 const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return modelAdd48(a,ab,d1/(d1-d3));
 const cp=modelSub48(p,c),d5=dot30(ab,cp),d6=dot30(ac,cp);if(d6>=0&&d5<=d6)return c;
 const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return modelAdd48(a,ac,d2/(d2-d6));
 const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0)return modelAdd48(b,modelSub48(c,b),(d4-d3)/((d4-d3)+(d5-d6)));
 const den=va+vb+vc;if(Math.abs(den)<1e-12)return closestSegment48(p,a,b);
 return modelAdd48(modelAdd48(a,ab,vb/den),ac,vc/den);
}
function snapModel48(kind){
 const indices=selectedModelVertices48();if(!indices.length)throw Error('Выберите элементы');const set=new Set(indices),pivot=modelPivot48(indices);
 let target=null,distance=Infinity;const offer=p=>{const d=Math.hypot(...modelSub48(p,pivot));if(d<distance){distance=d;target=p}};
 if(kind==='grid'){const step=+$('modelGrid48').value;if(!(step>0))throw Error('Укажите шаг сетки');target=pivot.map(v=>Math.round(v/step)*step)}
 if(kind==='vertex')md.v.forEach((p,i)=>{if(!set.has(i))offer(p)});
 if(kind==='edge')for(const key of edgeList48().keys()){const pair=edgePair48(key);if(pair.every(i=>!set.has(i)))offer(closestSegment48(pivot,...pair.map(i=>md.v[i])))}
 if(kind==='face')for(const face of md.f)if(face.every(i=>!set.has(i)))offer(closestTriangle48(pivot,...face.map(i=>md.v[i])));
 if(!target)throw Error('Нет подходящей геометрии для привязки');
 const delta=modelSub48(target,pivot);for(const i of indices)md.v[i]=modelAdd48(md.v[i],delta);
 for(const [i,f] of md.f.entries())if(f.some(v=>set.has(v))&&!f.every(v=>set.has(v)))md.normals[i]=null;
}
function exactDimension48(){
 const axis=+$('modelAxis48').value,indices=selectedModelVertices48(),size=$('modelDimension48').valueAsNumber;
 if(!indices.length||!(size>0))throw Error('Выберите элементы и длину');
 const bounds=modelBounds48(indices.map(i=>md.v[i]));if(bounds.size[axis]<1e-9)throw Error('Размер по оси равен нулю');
 modelTransformVertices48(indices,[[1,0,0],[0,1,0],[0,0,1]][axis],size/bounds.size[axis],'scale',modelPivot48(indices));
}
$('modelTopo48').onchange=()=>{
 const defaults={inset:.2,bevel:.12,splitEdge:.5,weld:.001,extrude:.2};
 if(Object.hasOwn(defaults,$('modelTopo48').value))$('modelTopoValue48').value=String(defaults[$('modelTopo48').value]);
};
$('modelTopoApply48').onclick=()=>topology48(()=>{
 const value=$('modelTopoValue48').valueAsNumber,action=$('modelTopo48').value;
 if(action==='extrude')extrudeRegion48(value);
 else if(action==='inset')insetFaces48(value);
 else if(action==='bevel'){const edges=selectedEdges48();if(edges.length!==1)throw Error('Выберите одно ребро');const key=bevelEdge48(edges[0],value);$('modelMode48').value='edge';modelSelection48=new Set([key]);mf=-1}
 else if(action==='loop'){const edges=selectedEdges48();if(edges.length!==1)throw Error('Выберите одно ребро');loopCut48(edges[0])}
 else if(action==='splitEdge'){const edges=selectedEdges48();if(!edges.length||!(value>0&&value<1))throw Error('Выберите рёбра и долю 0–1');const vertices=edges.map(key=>edgeCut48(key,value));$('modelMode48').value='vertex';modelSelection48=new Set(vertices);mf=-1}
 else if(action==='subdivide')subdivideFaces48();else if(action==='dissolve')dissolveEdge48();
 else if(action==='merge'){const vertices=selectedModelVertices48();if(vertices.length<2)throw Error('Не менее двух вершин');mergeClusters48([vertices])}
 else if(action==='weld'){const vertices=selectedModelVertices48();if(vertices.length<2)throw Error('Не менее двух вершин');weld48(vertices,value)}
 else if(action==='split')detachFaces48();
 else if(action==='delete')deleteElements48();
 else if(action==='mirror')mirrorFaces48();
});
$('modelSnapApply48').onclick=()=>topology48(()=>snapModel48($('modelSnap48').value));
$('modelDimensionApply48').onclick=()=>topology48(exactDimension48);
$('modelOrigin48').onclick=()=>topology48(()=>{
 const indices=selectedModelVertices48();if(!indices.length)throw Error('Выберите опорные элементы');
 const center=[0,1,2].map(k=>indices.reduce((n,i)=>n+md.v[i][k],0)/indices.length);
 md.v=md.v.map(v=>modelSub48(v,center));for(const b of md.bones)b.p=modelSub48(b.p,center);
});
$('modelNormalsApply48').onclick=()=>topology48(()=>normals48($('modelNormals48').value));


function subdivideFaces48(){
 const faces=selectedModelFaces48();if(!faces.length)throw Error('Выберите грани');
 const skip=new Set(faces),edges=new Set(),bounds=modelBounds48(md.v),mid=new Map();
 for(const i of faces){const f=md.f[i];for(let j=0;j<3;j++)edges.add(edgeKey48(f[j],f[(j+1)%3]))}
 for(const key of edges)mid.set(key,edgeCut48(key,.5,skip));
 let poly=nextPolygon48();const result=[];
 for(const i of faces){
  const f=md.f[i],uv=md.uv[i]||autoUV48(f,bounds),[a,b,c]=f,[u,v,w]=uv,ab=mid.get(edgeKey48(a,b)),bc=mid.get(edgeKey48(b,c)),ca=mid.get(edgeKey48(c,a)),U=interpolate48(u,v,.5),V=interpolate48(v,w,.5),W=interpolate48(w,u,.5),slot=md.faceSlots[i];
  putFace48(i,[a,ab,ca],[u,U,W],null,poly++,slot);result.push(i);
  result.push(appendFace48([ab,b,bc],[U,v,V],null,poly++,slot),appendFace48([ca,bc,c],[W,V,w],null,poly++,slot),appendFace48([ab,bc,ca],[U,V,W],null,poly++,slot));
 }
 $('modelMode48').value='face';modelSelection48=new Set(result);mf=result.at(-1);
}
function dissolveEdge48(){
 const keys=selectedEdges48();if(keys.length!==1)throw Error('Выберите одно ребро');
 const key=keys[0],incident=edgeList48().get(key)||[];if(incident.length!==2)throw Error('Растворение требует двух граней');
 const [a,b]=incident;if(dot30(modelFaceNormal48(md.f[a]),modelFaceNormal48(md.f[b]))<.999999||md.faceSlots[a]!==md.faceSlots[b])throw Error('Грани должны быть копланарны с одинаковым материалом');
 const oldA=md.polygons[a],oldB=md.polygons[b],next=nextPolygon48();
 md.polygons[a]=md.polygons[b]=next;
 const group=quadGroups48().result.find(q=>q.id===next);
 if(!group){md.polygons[a]=oldA;md.polygons[b]=oldB;throw Error('Нужен четырёхугольник без разрыва UV')}
 $('modelTriEdges48').checked=false;resetModelSelection48();
}
function modelEdgesVisible48(){
 const all=edgeList48();if($('modelTriEdges48').checked)return all;
 for(const [key,faces] of all)if(faces.length===2&&md.polygons[faces[0]]===md.polygons[faces[1]])all.delete(key);
 return all;
}
function appendPrimitive48(kind){
 const vertices=[],faces=[],quads=[],add=(p)=>{vertices.push(p);return vertices.length-1};
 function tri(a,b,c){faces.push([a,b,c]);quads.push(null)}
 function quad(a,b,c,d){const group=faces.length;faces.push([a,b,c],[a,c,d]);quads.push(group,group)}
 if(kind==='cube'){
  const q=meshCube();vertices.push(...q.v);faces.push(...q.f);for(let i=0;i<q.f.length;i++)quads.push(Math.floor(i/2));
 }else if(kind==='plane'){
  for(const p of [[-.5,0,-.5],[-.5,0,.5],[.5,0,.5],[.5,0,-.5]])add(p);quad(0,1,2,3);
 }else if(kind==='sphere'){
  const rings=6,segments=12,top=add([0,.5,0]),bottom=add([0,-.5,0]),ids=[];
  for(let j=1;j<rings;j++){
   const q=[];for(let i=0;i<segments;i++){const p=j*Math.PI/rings,a=i*2*Math.PI/segments;q.push(add([.5*Math.sin(p)*Math.cos(a),.5*Math.cos(p),.5*Math.sin(p)*Math.sin(a)]))}ids.push(q);
  }
  for(let i=0;i<segments;i++){
   const next=(i+1)%segments;tri(top,ids[0][next],ids[0][i]);
   for(let j=0;j<ids.length-1;j++)quad(ids[j][i],ids[j][next],ids[j+1][next],ids[j+1][i]);
   tri(bottom,ids.at(-1)[i],ids.at(-1)[next]);
  }
 }else{
  const segments=12,low=[],high=[],center=add([0,-.5,0]),top=kind==='cone'?add([0,.5,0]):null,cap=kind==='cylinder'?add([0,.5,0]):null;
  for(let i=0;i<segments;i++){const a=i*2*Math.PI/segments;low.push(add([.5*Math.cos(a),-.5,.5*Math.sin(a)]));if(kind==='cylinder')high.push(add([.5*Math.cos(a),.5,.5*Math.sin(a)]))}
  for(let i=0;i<segments;i++){const j=(i+1)%segments;tri(center,low[i],low[j]);if(kind==='cone')tri(low[i],top,low[j]);else{quad(low[i],high[i],high[j],low[j]);tri(cap,high[j],high[i])}}
 }
 const offset=md.v.length,poly=nextPolygon48(),map=new Map(),chosen=new Set();
 for(const p of vertices)chosen.add(newVertex48(p));
 let id=poly;for(const [i,f] of faces.entries()){
  let group=quads[i];if(group===null)group=Symbol();if(!map.has(group))map.set(group,id++);
  appendFace48(f.map(v=>v+offset),null,null,map.get(group));
 }
 $('modelMode48').value='vertex';modelSelection48=chosen;mf=-1;modelFit48();
}
$('modelTriEdges48').onchange=modelDraw;
$('modelPrimitiveAdd48').onclick=()=>topology48(()=>appendPrimitive48($('modelPrimitive48').value));


function refreshModelSlots48(preferred=$('modelSlot48').value){
 const select=$('modelSlot48');select.replaceChildren(new Option('Материал объекта',''));
 for(const slot of md.slots||[])select.add(new Option(slot.name,slot.name));
 if([...select.options].some(o=>o.value===preferred))select.value=preferred;
 const files=$('modelSlotTexture48');files.replaceChildren(new Option('Без своей текстуры',''));
 for(const a of LiterAssets.values())if(a.kind==='image')files.add(new Option(a.name,a.name));
 const slot=(md.slots||[]).find(m=>m.name===select.value);
 $('modelSlotName48').value=slot?.name||'';$('modelSlotColor48').value=slot?.color||'#ffffff';files.value=slot?.texture||'';
 $('modelSlotRemove48').disabled=!slot;
}
$('modelSlot48').onchange=()=>refreshModelSlots48();
$('modelSlotSave48').onclick=()=>{
 const old=$('modelSlot48').value,name=$('modelSlotName48').value.trim(),entry={name,color:$('modelSlotColor48').value,texture:$('modelSlotTexture48').value};
 try{
  const current=md.slots||[],other=current.filter(m=>m.name!==old),next=[...other,entry];validateModelMaterials48(next,LiterAssets);
  pushMesh09();md.slots=next;if(old&&old!==name)md.faceSlots=md.faceSlots.map(s=>s===old?name:s);refreshModelSlots48(name);modelDraw();
 }catch(e){topoMessage48(e.message)}
};
$('modelSlotRemove48').onclick=()=>{
 const old=$('modelSlot48').value;if(!old)return;pushMesh09();md.slots=md.slots.filter(m=>m.name!==old);md.faceSlots=md.faceSlots.map(s=>s===old?null:s);refreshModelSlots48('');modelDraw();
};
$('modelSlotAssign48').onclick=()=>{
 const faces=selectedModelFaces48();if(!faces.length){topoMessage48('Выберите грани');return}
 const name=$('modelSlot48').value||null;pushMesh09();for(const i of faces)md.faceSlots[i]=name;modelDraw();
};
$('modelSlotFaces48').onclick=()=>{
 $('modelMode48').value='face';modelSelection48=new Set(md.f.flatMap((_,i)=>(md.faceSlots[i]||null)===($('modelSlot48').value||null)?[i]:[]));mf=[...modelSelection48].at(-1)??-1;modelDraw();
};
$('modelMTL48').onclick=()=>{
 const rows=[];for(const slot of md.slots||[]){rows.push('newmtl '+slot.name,'Kd '+[1,3,5].map(i=>parseInt(slot.color.slice(i,i+2),16)/255).join(' '));if(slot.texture)rows.push('map_Kd '+slot.texture);rows.push('')}
 download(rows.join('\n'),$('modelName').value.replace(/\.obj$/i,'')+'.mtl','text/plain');
};


function triangleIntersects48(a,b,eps){
 function segmentTriangle(p,q,t){
  const d=modelSub48(q,p),u=modelSub48(t[1],t[0]),v=modelSub48(t[2],t[0]),h=crossParticle44(d,v),det=dot30(u,h);
  if(Math.abs(det)<eps*eps)return false;
  const s=modelSub48(p,t[0]),x=dot30(s,h)/det,k=crossParticle44(s,u),y=dot30(d,k)/det,z=dot30(v,k)/det;
  if(x< -eps||y< -eps||x+y>1+eps||z< -eps||z>1+eps)return false;
  return z>eps&&z<1-eps||x>eps&&y>eps&&x+y<1-eps;
 }
 const n=crossParticle44(modelSub48(a[1],a[0]),modelSub48(a[2],a[0])),m=crossParticle44(modelSub48(b[1],b[0]),modelSub48(b[2],b[0]));
 const nl=Math.hypot(...n),ml=Math.hypot(...m);if(nl<eps*eps||ml<eps*eps)return false;
 const normal=n.map(v=>v/nl),other=m.map(v=>v/ml);
 if(Math.hypot(...crossParticle44(normal,other))<eps&&Math.abs(dot30(normal,modelSub48(b[0],a[0])))<eps){
  const axis=normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs))),axes=[0,1,2].filter(i=>i!==axis),project=t=>t.map(p=>axes.map(i=>p[i])),A=project(a),B=project(b);
  const orient=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const inside=(p,t)=>{const values=t.map((v,i)=>orient(v,t[(i+1)%3],p));return values.every(v=>v>eps*eps)||values.every(v=>v< -eps*eps)};
  const center=t=>t[0].map((_,i)=>(t[0][i]+t[1][i]+t[2][i])/3);
  if(A.some(p=>inside(p,B))||B.some(p=>inside(p,A))||inside(center(A),B)||inside(center(B),A))return true;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const p=A[i],q=A[(i+1)%3],r=B[j],s=B[(j+1)%3];
   if(orient(p,q,r)*orient(p,q,s)<-eps*eps&&orient(r,s,p)*orient(r,s,q)<-eps*eps)return true;
  }
  return false;
 }
 return a.some((p,i)=>segmentTriangle(p,a[(i+1)%3],b))||b.some((p,i)=>segmentTriangle(p,b[(i+1)%3],a));
}
let meshInspection48=null,meshCheckTicket48=0;
function modelSignature48(){return JSON.stringify([md.v,md.f])}
async function inspectModel48(){
 const ticket=++meshCheckTicket48,signature=modelSignature48(),vertices=clone(md.v),faces=clone(md.f),bounds=modelBounds48(vertices),eps=Math.max(1e-8,bounds.scale*1e-8),edgeCounts=new Map(),used=new Set(),boxes=[];
 let degenerate=0,tests=0,intersections=0,partial=false;const found=new Set();
 $('modelCheck48').disabled=true;$('modelCheckResult48').textContent='Проверка геометрии…';
 try{
  for(const [i,f] of faces.entries()){
   f.forEach(v=>used.add(v));for(let j=0;j<3;j++){const key=edgeKey48(f[j],f[(j+1)%3]);edgeCounts.set(key,(edgeCounts.get(key)||0)+1)}
   const t=f.map(v=>vertices[v]),cross=crossParticle44(modelSub48(t[1],t[0]),modelSub48(t[2],t[0]));
   if(Math.hypot(...cross)<eps*eps){degenerate++;continue}
   boxes.push({i,t,min:[0,1,2].map(k=>Math.min(...t.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...t.map(p=>p[k])))});
  }
  boxes.sort((a,b)=>a.min[0]-b.min[0]);let active=[],last=performance.now();
  outer:for(const box of boxes){
   active=active.filter(b=>b.max[0]>=box.min[0]-eps);
   for(const other of active){
    if(++tests>2000000){partial=true;break outer}
    if(tests%1024===0&&performance.now()-last>12){await new Promise(requestAnimationFrame);last=performance.now();if(ticket!==meshCheckTicket48||!$('modelDialog').open)return}
    if(box.min[1]>other.max[1]+eps||other.min[1]>box.max[1]+eps||box.min[2]>other.max[2]+eps||other.min[2]>box.max[2]+eps)continue;
    if(triangleIntersects48(box.t,other.t,eps)){intersections++;if(found.size<512){found.add(box.i);found.add(other.i)}}
    if(performance.now()-last>12){await new Promise(requestAnimationFrame);last=performance.now();if(ticket!==meshCheckTicket48||!$('modelDialog').open)return}
   }
   active.push(box);
  }
  if(signature!==modelSignature48()){$('modelCheckResult48').textContent='Сетка изменилась, повторите проверку';return}
  const counts=[...edgeCounts.values()],report={orphans:vertices.length-used.size,open:counts.filter(n=>n===1).length,nonmanifold:counts.filter(n=>n>2).length,degenerate,intersections,partial};
  meshInspection48={signature,faces:[...found],report};
  $('modelCheckResult48').textContent='Свободные вершины: '+report.orphans+' · границы: '+report.open+' · ребро с >2 гранями: '+report.nonmanifold+' · вырожденные грани: '+degenerate+' · пересечения: '+intersections+(partial?' (первые 2 млн кандидатов; частично)':'');
  $('modelCheckSelect48').disabled=!found.size;
 }finally{if(ticket===meshCheckTicket48)$('modelCheck48').disabled=false}
}
$('modelCheck48').onclick=inspectModel48;
$('modelCheckSelect48').onclick=()=>{
 if(!meshInspection48||meshInspection48.signature!==modelSignature48()){topoMessage48('Повторите проверку после изменений');return}
 $('modelMode48').value='face';modelSelection48=new Set(meshInspection48.faces);mf=[...modelSelection48].at(-1)??-1;modelDraw();
};
$('modelDialog').addEventListener('close',()=>{meshCheckTicket48++;$('modelCheck48').disabled=false});
