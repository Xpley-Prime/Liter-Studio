'use strict';
// Canvas antialiases each triangle clip separately. Offset opaque clip edges
// by 0.75 physical pixels while retaining the original affine UV transform.
// Translucent faces keep exact bounds to avoid doubled alpha at shared edges.
function clipTextureTriangle12(ctx,p,opaque){
 let area=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]);
 if(opaque&&Math.abs(area)>1e-6){let sign=Math.sign(area),ns=p.map((v,i)=>{let q=p[(i+1)%3],dx=q[0]-v[0],dy=q[1]-v[1],l=Math.hypot(dx,dy)||1;return [sign*dy/l,-sign*dx/l]});p=p.map((v,i)=>{let a=ns[(i+2)%3],b=ns[i],d=Math.max(.01,1+a[0]*b[0]+a[1]*b[1]);return [v[0]+.75*(a[0]+b[0])/d,v[1]+.75*(a[1]+b[1])/d]})}
 ctx.beginPath();ctx.moveTo(...p[0]);ctx.lineTo(...p[1]);ctx.lineTo(...p[2]);ctx.closePath();ctx.clip();
}
class LiterGpuTimer37 {
 constructor(gl) {
  this.gl=gl;
  this.ext=null;
  this.pending=[];
  this.enabled=false;
  this.status='выключен';
  this.renderer=null;
  this.clearSample();
 }
 clearSample() { this.ms=null; this.sample=0; }
 discard() {
  for(const query of this.pending) this.ext.deleteQueryEXT(query);
  this.pending.length=0;
  this.clearSample();
 }
 configure(enable) {
  if(enable && this.enabled) return true;
  this.discard();
  this.enabled=false;
  this.ext=null;
  this.status='выключен';
  if(!enable) return false;
  const gl=this.gl;
  if(!gl || gl.isContextLost()) { this.status='нет контекста WebGL'; return false; }
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  this.renderer=debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null;
  if(!this.renderer || /swiftshader|llvmpipe|softpipe|software|warp\b|basic render|lavapipe/i.test(this.renderer) ||
     !/nvidia|geforce|quadro|radeon|\bamd\b|intel|apple|adreno|mali|powervr|videocore|tegra|qualcomm/i.test(this.renderer)) {
   this.status='аппаратный адаптер не подтверждён'; return false;
  }
  const ext=gl.getExtension('EXT_disjoint_timer_query');
  if(!ext || !ext.getQueryEXT(ext.TIME_ELAPSED_EXT,ext.QUERY_COUNTER_BITS_EXT)) {
   this.status='аппаратный таймер недоступен'; return false;
  }
  this.ext=ext;
  this.enabled=true;
  this.status='ожидание результата';
  return true;
 }
 begin() {
  if(!this.enabled) return null;
  const gl=this.gl,ext=this.ext;
  if(gl.isContextLost()) { this.configure(false); this.status='контекст потерян'; return null; }
  // A disjoint interval invalidates every queued result, including ones already available.
  if(gl.getParameter(ext.GPU_DISJOINT_EXT)) { this.discard(); this.status='сброс аппаратного таймера'; return null; }
  while(this.pending.length && ext.getQueryObjectEXT(this.pending[0],ext.QUERY_RESULT_AVAILABLE_EXT)) {
   const query=this.pending.shift();
   const ns=ext.getQueryObjectEXT(query,ext.QUERY_RESULT_EXT);
   ext.deleteQueryEXT(query);
   if(Number.isFinite(ns) && ns>0) { this.ms=ns/1e6; this.sample++; this.status='измерен'; }
  }
  if(this.pending.length>=8 || ext.getQueryEXT(ext.TIME_ELAPSED_EXT,ext.CURRENT_QUERY_EXT)) return null;
  const query=ext.createQueryEXT();
  if(query) ext.beginQueryEXT(ext.TIME_ELAPSED_EXT,query);
  return query;
 }
 end(query) {
  if(!query) return;
  if(this.gl.isContextLost()) { this.ext.deleteQueryEXT(query); this.configure(false); this.status='контекст потерян'; return; }
  this.ext.endQueryEXT(this.ext.TIME_ELAPSED_EXT);
  this.pending.push(query);
 }
 snapshot() {
  return {включён:this.enabled,состояние:this.status,адаптер:this.renderer,мс:this.ms,образец:this.sample};
 }
}


// Heightfield algorithms shared by the visual editor and the public runtime.
const terrainTools49=(()=>{
 const finite=(v,n)=>{if(typeof v!=='number'||!Number.isFinite(v))throw Error('Некорректное число: '+n);return v};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
 function lattice(seed,x,z){let h=(seed|0)^Math.imul(x|0,0x9e3779b1)^Math.imul(z|0,0x85ebca77);h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967295}
 function noise(seed,x,z){let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(lattice(seed,i,j),lattice(seed,i+1,j),u),mix(lattice(seed,i,j+1),lattice(seed,i+1,j+1),u),v)*2-1}
 function point(g,i,j){return [g.x+(i/g.nx-.5)*g.w,g.z+(j/g.nz-.5)*g.d]}
 function generate(g,seed=0,amp=2,freq=.08,octaves=4){
  finite(seed,'seed');finite(amp,'амплитуда');finite(freq,'частота');finite(octaves,'октавы');
  if(freq<=0||freq>100||octaves<1||octaves>8||!Number.isInteger(octaves)||Math.abs(amp)>10000)throw Error('Недопустимые параметры генерации рельефа');
  return g.h.map((_,idx)=>{const [x,z]=point(g,idx%(g.nx+1),Math.floor(idx/(g.nx+1)));let h=0,scale=1,n=0;for(let q=0;q<octaves;q++){h+=scale*noise(seed+q*104729,x*freq*(2**q),z*freq*(2**q));n+=scale;scale*=.5}return h*amp/n})
 }
 function influence(distance,r,falloff){if(distance>=r)return 0;let t=1-distance/r;return falloff==='жёсткий'?1:falloff==='линейный'?t:t*t*(3-2*t)}
 function checkBrush(x,z,r,strength,falloff){[x,z,r,strength].forEach((v,i)=>finite(v,['х','з','радиус','сила'][i]));if(r<=0||r>10000||strength<0||strength>1000||!['плавный','линейный','жёсткий'].includes(falloff))throw Error('Некорректные параметры кисти')}
 function brush(g,x,z,mode,r=3,strength=.35,target=0,falloff='плавный'){
  checkBrush(x,z,r,strength,falloff);finite(target,'уровень');if(!['поднять','опустить','ровнять','сгладить'].includes(mode))throw Error('Неизвестная кисть рельефа');
  const {nx,nz,h}=g,result=h.slice();
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const idx=j*(nx+1)+i,[px,pz]=point(g,i,j),w=influence(Math.hypot(px-x,pz-z),r,falloff);if(!w)continue;
   let a=h[idx];if(mode==='поднять'||mode==='опустить')result[idx]=a+(mode==='поднять'?1:-1)*strength*w;
   else{let b=target;if(mode==='сгладить'){let sum=0,n=0;for(let y=Math.max(0,j-1);y<=Math.min(nz,j+1);y++)for(let q=Math.max(0,i-1);q<=Math.min(nx,i+1);q++){sum+=h[y*(nx+1)+q];n++}b=sum/n}result[idx]=mix(a,b,clamp(strength*w,0,1))}
  }return result
 }
 const rgb=c=>{if(typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))throw Error('Цвет слоя должен быть #RRGGBB');return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))};
 function material(g,cfg,exists=null){
  if(!cfg||!Array.isArray(cfg.layers)||cfg.layers.length<1||cfg.layers.length>4)throw Error('Нужно от одного до четырёх слоёв земли');
  const layers=cfg.layers.map(l=>{if(!l||typeof l!=='object')throw Error('Некорректный слой земли');rgb(l.color);let texture=l.texture??'',repeat=l.repeat??1;finite(repeat,'повтор');if(typeof texture!=='string'||repeat<.125||repeat>64||texture&&exists&&!exists(texture))throw Error('Некорректная текстура слоя земли');return {color:l.color,texture,repeat}});
  const resolution=cfg.resolution??128;if(![32,64,128,256,512].includes(resolution))throw Error('Размер карты материалов: 32, 64, 128, 256 или 512');
  const count=(g.nx+1)*(g.nz+1),k=layers.length,weights=cfg.weights===undefined?Array.from({length:count*k},(_,i)=>i%k?0:1):cfg.weights;
  if(!Array.isArray(weights)||weights.length!==count*k)throw Error('Некорректный размер карты весов');
  let normalized=[];for(let i=0;i<count;i++){let a=weights.slice(i*k,(i+1)*k);if(a.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0||x>1)||a.every(x=>x===0))throw Error('Веса слоя должны быть от 0 до 1, хотя бы один ненулевой');let sum=a.reduce((s,x)=>s+x,0);normalized.push(...a.map(x=>x/sum))}
  return {layers,weights:normalized,resolution}
 }
 function paint(g,cfg,x,z,layer,r=3,strength=.35,falloff='плавный'){
  checkBrush(x,z,r,strength,falloff);const k=cfg.layers.length;if(!Number.isInteger(layer)||layer<0||layer>=k)throw Error('Слой вне карты материалов');
  let weights=cfg.weights.slice();
  for(let i=0;i<g.h.length;i++){const [px,pz]=point(g,i%(g.nx+1),Math.floor(i/(g.nx+1))),w=clamp(strength*influence(Math.hypot(px-x,pz-z),r,falloff),0,1);if(!w)continue;for(let j=0;j<k;j++)weights[i*k+j]=mix(weights[i*k+j],j===layer?1:0,w)}
  return {...cfg,weights}
 }
 function weightAt(g,cfg,u,v,l){const x=clamp(u,0,1)*g.nx,z=clamp(v,0,1)*g.nz,i=Math.min(g.nx-1,Math.floor(x)),j=Math.min(g.nz-1,Math.floor(z)),n=cfg.layers.length,w=(a,b)=>cfg.weights[(b*(g.nx+1)+a)*n+l];return mix(mix(w(i,j),w(i+1,j),x-i),mix(w(i,j+1),w(i+1,j+1),x-i),z-j)}
 function route(g,points,width,falloff='плавный'){
  if(!Array.isArray(points)||points.length<2||points.length>128||points.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>typeof v!=='number'||!Number.isFinite(v))))throw Error('Маршрут: от 2 до 128 точек [X, Z, высота]');
  finite(width,'ширина');if(width<=0||width>10000||!['плавный','линейный','жёсткий'].includes(falloff))throw Error('Некорректная ширина маршрута');
  if(points.some((p,i)=>i&&Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])<1e-6))throw Error('Совпадающие соседние точки маршрута');
  return g.h.map((old,i)=>{const [x,z]=point(g,i%(g.nx+1),Math.floor(i/(g.nx+1)));let best=Infinity,h=old;for(let j=1;j<points.length;j++){let a=points[j-1],b=points[j],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<best){best=d;h=mix(a[2],b[2],t)}}return mix(old,h,influence(best,width/2,falloff))})
 }
 function plants(cfg,exists=null){
  if(!cfg||typeof cfg!=='object')throw Error('Нужны настройки растительности');
  let {seed=0,count=32,type='цилиндр',model='',color='#387344',width=.35,height=1.1,depth=width,variation=.4,margin=.05}=cfg;
  if(![seed,count,width,height,depth,variation,margin].every(v=>typeof v==='number'&&Number.isFinite(v))||!Number.isInteger(count)||count<0||count>512||Math.min(width,height,depth)<=0||variation<0||variation>.95||margin<0||margin>=.5||!['куб','шар','цилиндр','модель'].includes(type)||type==='модель'&&(typeof model!=='string'||!model||exists&&!exists(model)))throw Error('Некорректная растительность (0–512 экземпляров)');
  rgb(color);return {seed,count,type,model,color,width,height,depth,variation,margin}
 }
 return {point,generate,brush,material,paint,weightAt,rgb,route,lattice,plants}
})();
function validateTerrainRecord49(row){
 if(row.kind!=='местность')return;
 if(!Array.isArray(row.heights)||row.heights.length!==289||!row.heights.every(Number.isFinite))throw Error('Некорректная карта высот');
 if(row.splat49)terrainTools49.material({nx:16,nz:16},row.splat49);
 if(row.vegetation49)terrainTools49.plants(row.vegetation49);
 if(row.lod49&&(!Number.isFinite(row.lod49.near)||!Number.isFinite(row.lod49.far)||row.lod49.near<=0||row.lod49.far<=row.lod49.near))throw Error('Некорректные дистанции LOD')
}



function makeEngine(canvas, hud, log, options={}){
const realGL=options.forceCPU?null:canvas.getContext('webgl',{antialias:false,alpha:!!options.transparent});const gpuTimer37=new LiterGpuTimer37(realGL);const cpu=realGL?null:canvas.getContext('2d',{alpha:!!options.transparent,willReadFrequently:!!options.softwareSurface85});if(!realGL&&!cpu)throw Error('Canvas недоступен');const gl=realGL||new Proxy({}, {get:(o,k)=>k==='getShaderParameter'||k==='getProgramParameter'?()=>true:k==='getAttribLocation'?()=>0:()=>null});
// Keep the vertex path for devices without room for fragment lamp uniforms.
const fragmentLamps76=gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)>=48;
const normalVarying76='varying mediump vec3 lampNormal76;';
const lampUniforms76='uniform vec4 lampPos[4]; uniform vec3 lampColor[4]; uniform vec4 lampCone[4];';
const lampLoop76='for(int i=0;i<4;i++){vec3 delta=lampPos[i].xyz-world;float r=lampPos[i].w;if(r<=0.)continue;float d=length(delta);float fall=max(0.,1.-d/max(r,.001));float cone=lampCone[i].w<-1.?1.:smoothstep(lampCone[i].w,min(1.,lampCone[i].w+.08),dot(-delta/max(d,.001),lampCone[i].xyz));lit+=lampColor[i]*cone*fall*fall*max(0.,dot(norm,delta/max(d,.001)));}';
const vs=`attribute vec3 iPos,iScale,iRot;attribute vec4 iColor; uniform float instanced; uniform vec3 color; varying mediump vec4 vertexColor; attribute vec3 p,n; attribute vec2 uv; uniform vec3 pos,scale,rot,cam; uniform vec2 angle,res; uniform float fov,jitter,planarActive; uniform vec3 planarRight,planarUp,planarForward; uniform vec4 planarScale; uniform vec2 planarDepth; varying mediump vec2 tex; varying mediump float shade,dist; varying mediump vec3 lit; varying mediump vec3 worldP; varying mediump float sunTerm; uniform float customLight; uniform vec3 ambient; uniform mediump vec3 sunDir, sunColor; uniform float ortho; ${fragmentLamps76?normalVarying76:lampUniforms76} vec3 rotate(vec3 v,vec3 r){float c=cos(r.x),s=sin(r.x);v.yz=mat2(c,s,-s,c)*v.yz;c=cos(r.y);s=sin(r.y);v.xz=mat2(c,-s,s,c)*v.xz;c=cos(r.z);s=sin(r.z);v.xy=mat2(c,s,-s,c)*v.xy;return v;}void main(){vec3 drawPos=mix(pos,iPos,instanced),drawScale=mix(scale,iScale,instanced),drawRot=mix(rot,iRot,instanced);vertexColor=mix(vec4(color,1.),iColor,instanced);vec3 world=rotate(p*drawScale,drawRot)+drawPos;worldP=world;vec3 d=world-cam;float c=cos(angle.x),s=sin(angle.x);d.xz=mat2(c,s,-s,c)*d.xz;c=cos(angle.y);s=sin(angle.y);d.yz=mat2(c,s,-s,c)*d.yz;if(planarActive>.5){vec3 v=worldP-cam;d=vec3(dot(v,planarRight),dot(v,planarUp),dot(v,planarForward));}float z=d.z;float k=ortho>0.?2./ortho:1.0/tan(fov*.5);vec2 xy=vec2(d.x*k*res.y/res.x,d.y*k);float depth=ortho>0.?1.:z;if(z>.1&&jitter>0.)xy=floor(xy/depth*res/jitter+.5)*jitter/res*depth;gl_Position=ortho>0.?vec4(xy,2.*(z-.05)/119.95-1.,1.):vec4(xy,1.001*z-.10005,z);if(planarActive>.5)gl_Position=vec4(planarScale.xy*d.xy+planarScale.zw*z,planarDepth.x*z+planarDepth.y,z);tex=uv;dist=z;vec3 norm=normalize(rotate(n/drawScale,drawRot));shade=.38+.62*max(0.,dot(norm,normalize(vec3(-.4,.9,-.6))));sunTerm=max(0.,dot(norm,sunDir));lit=ambient+sunColor*sunTerm;${fragmentLamps76?'lampNormal76=norm;':lampLoop76}}`;
const fs=`precision mediump float;${fragmentLamps76?normalVarying76+lampUniforms76:""}varying mediump vec4 vertexColor;uniform vec3 fogcolor;uniform float fog,pattern,light,alpha,hasImage;uniform sampler2D image;varying mediump vec2 tex;varying mediump float shade,dist;varying mediump vec3 lit;varying mediump vec3 worldP;varying mediump float sunTerm;uniform float customLight,emission,shadowStrength;uniform vec3 sunDir,sunColor;uniform vec4 shadowCenter[6],shadowHalf[6];float blocked(){if(shadowStrength<.001)return 0.;vec3 ray=sunDir;vec3 p=worldP+ray*.035;for(int i=0;i<6;i++){vec4 h=shadowHalf[i];if(h.w<.5)continue;vec4 c=shadowCenter[i];vec3 a=p-c.xyz;float co=cos(c.w),si=sin(c.w);a.xz=mat2(co,si,-si,co)*a.xz;vec3 d=ray;d.xz=mat2(co,si,-si,co)*d.xz;vec3 inv=1./(d+vec3(d.x>=0.?.00001:-.00001,d.y>=0.?.00001:-.00001,d.z>=0.?.00001:-.00001));vec3 t1=(-h.xyz-a)*inv,t2=(h.xyz-a)*inv;vec3 lo=min(t1,t2),hi=max(t1,t2);float hitNear=max(max(lo.x,lo.y),lo.z),hitFar=min(min(hi.x,hi.y),hi.z);if(hitFar>=max(.001,hitNear)&&hitNear<80.)return shadowStrength;}return 0.;}void main(){vec2 t=floor(tex*32.);float g=1.;if(pattern>.5&&pattern<1.5)g=mix(.55,1.,mod(floor(t.x/8.)+floor(t.y/8.),2.));if(pattern>1.5&&pattern<2.5){float y=floor(t.y/6.);float x=mod(t.x+mod(y,2.)*5.,10.);g=(x<1.||mod(t.y,6.)<1.)?.48:.93;}if(pattern>2.5)g=.72+.28*fract(sin(dot(t,vec2(12.9898,78.233)))*43758.5453);vec4 im=hasImage>.5?texture2D(image,clamp(tex,0.,1.)):vec4(1.);vec3 lighting76=lit;
${fragmentLamps76?'if(lampPos[0].w>0.){vec3 norm=normalize(lampNormal76);vec3 world=worldP;'+lampLoop76.replace('lit+=','lighting76+=')+'}':''}
vec3 c=vertexColor.rgb*im.rgb*g*(mix(vec3(mix(1.,shade,light)),max(vec3(0.),lighting76-sunColor*sunTerm*blocked()),customLight)+vec3(emission));c=mix(c,fogcolor,clamp(1.-exp(-max(0.,dist)*fog),0.,1.));c=floor(c*31.+.5)/31.;float opacity98=alpha*im.a*vertexColor.a;if(opacity98<.005)discard;gl_FragColor=vec4(c,opacity98);}`;
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}let prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);const u={};for(let k of 'instanced ortho planarActive planarRight planarUp planarForward planarScale planarDepth pos scale rot cam angle res fov jitter color fogcolor fog pattern light alpha hasImage image customLight ambient sunDir sunColor emission shadowStrength'.split(' '))u[k]=gl.getUniformLocation(prog,k);u.shadowCenter=gl.getUniformLocation(prog,'shadowCenter[0]');u.shadowHalf=gl.getUniformLocation(prog,'shadowHalf[0]');u.lampPos=gl.getUniformLocation(prog,'lampPos[0]');u.lampColor=gl.getUniformLocation(prog,'lampColor[0]');u.lampCone=gl.getUniformLocation(prog,'lampCone[0]');const at=['p','n','uv'].map(k=>gl.getAttribLocation(prog,k));
const instancing21=realGL?.getExtension('ANGLE_instanced_arrays')||null,instanceAttributes21=['iPos','iScale','iRot','iColor'].map(k=>gl.getAttribLocation(prog,k)),instanceBuffer21=instancing21?gl.createBuffer():null;
let droppedContinuousSeconds26=0;let instanceEnabled21=true,sceneCapacity21=1200,indexEnabled22=true;const rigid=new LiterRigid.Simulation((a,b)=>layerMatch09(a,b),(phase,a,b)=>pressed.add('триггер:'+phase+':'+a.имя+':'+b.имя),mesh18);
const grid22=new LiterGrid22(),physicsClock23=new LiterPhysicsClock23();function candidates22(x0,z0,x1,z1){if(indexEnabled22)return grid22.query(x0,z0,x1,z1);grid22.lastCandidates=objects.size;return objects.values()}
function eligibleInstance21(o){return instanceEnabled21&&instancing21&&belongsToRender41(o)&&!screen41(o)&&!o.ресурс&&['куб','шар','цилиндр'].includes(o.тип)&&!o.изображение&&!o.текстура&&o.прозрачность===1&&!lights.size&&!shadowPower09&&!(o.свечение??materials09.get(o)?.emission??0)}
function drawInstances21(list,m,draw,emission=0){list=list.filter(o=>renderCandidate69(o,m));if(list.length<4){for(let o of list)draw(o,true,m);return}let data=new Float32Array(list.length*13);for(let [i,o] of list.entries()){data.set([o.х,o.у,o.з,Math.max(.001,o.ширина),Math.max(.001,o.высота),Math.max(.001,o.глубина),rad(o.наклон),rad(o.поворот),rad(o.крен),...color(o.цвет),clamp(o.прозрачность,0,1)],i*13)}gl.uniform1f(u.instanced,1);gl.uniform1f(u.pattern,0);gl.uniform1f(u.emission,emission);gl.uniform1f(u.shadowStrength,0);gl.uniform1f(u.alpha,1);gl.uniform1f(u.hasImage,0);gl.uniform4fv(u.lampPos,new Float32Array(16));gl.uniform3fv(u.lampColor,new Float32Array(12));gl.uniform4fv(u.lampCone,new Float32Array(16));gl.bindBuffer(gl.ARRAY_BUFFER,m.b);at.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,i===2?2:3,gl.FLOAT,false,32,i*12)});gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer21);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);instanceAttributes21.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,i===3?4:3,gl.FLOAT,false,52,i*12);instancing21.vertexAttribDivisorANGLE(v,1)});try{instancing21.drawArraysInstancedANGLE(gl.TRIANGLES,0,m.count,list.length);renderCounts20.drawCalls++;renderCounts20.instances+=list.length}finally{for(let v of instanceAttributes21){instancing21.vertexAttribDivisorANGLE(v,0);gl.disableVertexAttribArray(v)}gl.uniform1f(u.instanced,0)}}

function mesh(build,previous=null){let a=[];const tri=(p,q,r,n,uv=[[0,0],[1,0],[1,1]])=>{[p,q,r].forEach((v,i)=>a.push(...v,...(Array.isArray(n[0])?n[i]:n),...uv[i]))};const quad=(a,b,c,d,n)=>{tri(a,b,c,n);tri(a,c,d,n,[[0,0],[1,1],[0,1]])};build(tri,quad);let b=previous?.b||gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
 const data=new Float32Array(a);
 if(previous?.b&&previous.count===a.length/8)gl.bufferSubData(gl.ARRAY_BUFFER,0,data);
 else gl.bufferData(gl.ARRAY_BUFFER,data,previous?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
 return {b,count:a.length/8,data:a}}
const billboard44=mesh((t,q)=>q([-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0],[0,0,-1]));
const tintedParticles44=new Map();
function textureParticle44(image,color){
 const key=color.map(v=>Math.round(Math.max(0,Math.min(1,v))*15)).join(',');
 if(!tintedParticles44.has(image))tintedParticles44.set(image,new Map());
 const variants=tintedParticles44.get(image);if(variants.has(key))return variants.get(key);
 const canvas=document.createElement('canvas'),w=Math.max(1,Math.min(64,image.width)),h=Math.max(1,Math.min(64,image.height));
 canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,w,h);
 const data=ctx.getImageData(0,0,w,h),rgb=key.split(',').map(Number);
 for(let i=0;i<data.data.length;i+=4)for(let k=0;k<3;k++)data.data[i+k]=data.data[i+k]*rgb[k]/15;
 ctx.putImageData(data,0,0);
 if(variants.size>=32)variants.delete(variants.keys().next().value);
 if(tintedParticles44.size>16)tintedParticles44.delete(tintedParticles44.keys().next().value);
 variants.set(key,canvas);return canvas;
}
function particleView44(o){
 if(o.тип!=='частица')return o;
 const yaw=rad(cam.поворот),pitch=rad(cam.наклон),a=rad(o.spin44),c=Math.cos(a),s=Math.sin(a);
 const right=[Math.cos(yaw),0,-Math.sin(yaw)],up=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)],forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
 const axes=[right.map((v,i)=>v*c+up[i]*s),up.map((v,i)=>v*c-right[i]*s),forward];
 const [наклон,поворот,крен]=angles30(axes);return {...o,наклон,поворот,крен};
}
const cube=mesh((t,_q)=>{const q=(a,b,c,d,n)=>{let l=n[1]?0:1,r=1-l;t(a,b,c,n,[[l,0],[r,0],[r,1]]);t(a,c,d,n,[[l,0],[r,1],[l,1]])};let l=-.5,h=.5;q([l,l,h],[h,l,h],[h,h,h],[l,h,h],[0,0,1]);q([h,l,l],[l,l,l],[l,h,l],[h,h,l],[0,0,-1]);q([l,l,l],[l,l,h],[l,h,h],[l,h,l],[-1,0,0]);q([h,l,h],[h,l,l],[h,h,l],[h,h,h],[1,0,0]);q([l,h,h],[h,h,h],[h,h,l],[l,h,l],[0,1,0]);q([l,l,l],[h,l,l],[h,l,h],[l,l,h],[0,-1,0])});
const sphere=mesh((t)=>{const v=(i,j)=>{let a=i*Math.PI/8,b=j*Math.PI/6;return [.5*Math.sin(b)*Math.cos(a),.5*Math.cos(b),.5*Math.sin(b)*Math.sin(a)]};for(let i=0;i<16;i++)for(let j=0;j<6;j++){let a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);t(a,b,c,[a,b,c]);t(a,c,d,[a,c,d])}});
const cylinder=mesh((t,q)=>{for(let i=0;i<12;i++){let a=i*Math.PI/6,b=(i+1)*Math.PI/6,x=.5*Math.cos(a),z=.5*Math.sin(a),xx=.5*Math.cos(b),zz=.5*Math.sin(b);q([x,-.5,z],[xx,-.5,zz],[xx,.5,zz],[x,.5,z],[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]);t([0,.5,0],[x,.5,z],[xx,.5,zz],[0,1,0]);t([0,-.5,0],[xx,-.5,zz],[x,-.5,z],[0,-1,0])}});
const whiteTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,whiteTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
let physicsMs20=0,renderCounts20={objects:0,visible:0,triangles:0,drawCalls:0,cpuTriangles:0,instances:0,culled:0,submittedTriangles:0,lightTests:0};const synth20=new Set();function stopSynth20(){for(let o of synth20){try{o.stop()}catch{}o.disconnect()}synth20.clear()}
const engineHandles70=new WeakSet();let frustumEnabled69=true;const voxelWorlds68=new Map(),voxelAssets68=new Map();const importedMeshes=new Map(), importedTextures=new Map(), playing=new Set();let objects=new Map(),cam,world,input65=new LiterInput.InputState(k=>key(k)),stick65={enabled:false,cx:18,cy:78,size:24,dead:.15,id:null,x:0,y:0,rawX:0,rawY:0},keys=input65.keys,pressed=input65.pressed,released=input65.released,mouse={x:0,y:0},elapsed=0,player=null,audio=null,labels=new Map(),counter=0;const rad=x=>x*Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=x=>{if(typeof x!=='number'||!Number.isFinite(x))throw Error('Ожидалось конечное число');return x};const color=x=>{let s=String(x);if(/^#[0-9a-f]{6}$/i.test(s))return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);s=s.toLowerCase().replace(/ё/g,'е');let c={'белый':'#ffffff','черный':'#111111','красный':'#d44242','зеленый':'#60a86b','синий':'#5279d9','желтый':'#e6c45b','серый':'#777777','оранжевый':'#e78a48'}[s];if(c)return color(c);throw Error('Цвет: #RRGGBB или русское название')};const obj=x=>{let o=typeof x==='string'?objects.get(x):x;if(!o||objects.get(o.имя)!==o)throw Error(typeof x==='string'?'Нет объекта «'+x+'»':'Ссылка на объект недействительна или объект удалён');return o};
const renderGroups41=new Map(),renderMembership41=new WeakMap();
function assignRenderLayer41(o,name){
 const old=renderMembership41.get(o);
 if(old){const members=renderGroups41.get(old);members?.delete(o);if(!members?.size)renderGroups41.delete(old)}
 if(name==='основной'){renderMembership41.delete(o);return name}
 let group=renderGroups41.get(name);
 if(!group){group=new Set();renderGroups41.set(name,group)}
 group.add(o);renderMembership41.set(o,name);return name;
}
function shareLayer41(name){
 const all=name==='*',base=name==='основной';
 const belongs=o=>objects.get(o.имя)===o&&(all||(renderMembership41.get(o)||'основной')===name);
 return {name,belongs,base:o=>surfaces41.get(o)?.base||null,target:o=>surfaces41.get(o),asset:resolveAsset30,rig:o=>rigAnims.get(o),time:()=>elapsed,
  count:()=>all?objects.size:base?objects.size-Array.from(renderGroups41.values()).reduce((n,s)=>n+s.size,0):renderGroups41.get(name)?.size||0,
  *objects(){
   if(all){yield* objects.values();yield* particles}
   else if(base){for(const o of objects.values())if(!renderMembership41.has(o))yield o}
   else {const members=renderGroups41.get(name);if(members)yield* members}
  }
 };
}
function belongsToRender41(o){return options.source41?options.source41.belongs(o):objects.get(o.имя)===o}
function renderObjects41(){return options.source41?options.source41.objects():[...objects.values(),...particles]}
let borrowedAssets41=null;
function pruneWorldView41(source,assets){
 for(const cache of [rigMeshes,terrainCache,terrainLods49]){
  for(const [o,mesh] of cache)if(objects.get(o.имя)!==o&&(!source||!source.belongs(o))){freeMesh48(mesh);cache.delete(o)}
 }
 for(const [o,t] of terrainFrames49)if(!source?.belongs(o)&&objects.get(o.имя)!==o){dropFrame41(t.frame);terrainFrames49.delete(o)}
 for(const [name,mesh] of importedMeshes)if(!assets?.has(name)){freeMesh48(mesh);importedMeshes.delete(name)}
 for(const [name,texture] of importedTextures)if(!assets?.has(name)){gl.deleteTexture(texture.tex);importedTextures.delete(name)}
}
function worldView41(source){
 if(options.source41===source)return;
 pruneWorldView41(null,null);options.source41=source;
}


const terrainCache=new Map(),terrainLods49=new Map(),terrainFrames49=new Map(),landPlants49=new Map(),lights=new Map(),tracks=new Map(),emitters=new Map(),particles=[];let ambient=null,sun=null,flash=null;
const persistent29=new WeakSet();
function preparePersistent29(){
 const keep=new Set([...objects.values()].filter(o=>persistent29.has(o)));
 const savedPlayer=player&&persistent29.has(cam)?{camera:cam,controller:player}:null;
 const carry={keep,player:savedPlayer,maps:[],links:[],springs:[],platforms:[],lamps:[]};
 if(!keep.size&&!savedPlayer)return carry;
 // Prevent an old scene's callbacks or discarded entities from surviving inside user fields.
 const visited=new Set(),pending=[];
 const retained=value=>keep.has(value)||!!savedPlayer&&value===cam;
 for(const o of savedPlayer?[cam,...keep]:keep){
  for(const field of Object.values(o))pending.push(field);
  for(const component of components092.get(o)?.values()||[])pending.push(component);
 }
 while(pending.length){
  const value=pending.pop();
  if(typeof value==='function')throw Error('Постоянный объект содержит функцию прежней сцены');
  if(value===null||typeof value!=='object'||visited.has(value))continue;
  visited.add(value);
  if(retained(value))continue;
  if(value===cam||objects.get(value.имя)===value)throw Error('Постоянный объект ссылается на объект прежней сцены');
  const proto=Object.getPrototypeOf(value);
  if(!Array.isArray(value)&&proto!==null&&proto!==Object.prototype)throw Error('В постоянном объекте допускаются данные игры');
  for(const name of Object.keys(value)){
   const field=Object.getOwnPropertyDescriptor(value,name);
   if(!Object.hasOwn(field,'value'))throw Error('Постоянный объект содержит ссылку на сеанс исполнения');
   pending.push(field.value);
  }
 }
 for(const map of [components092,materials09,colliders09,layers09,bodies]){
  const saved=[];
  for(const o of keep)if(map.has(o))saved.push([o,map.get(o)]);
  carry.maps.push([map,saved]);
 }
 carry.links=[...links].filter(([o,q])=>retained(o)&&retained(q.b));
 carry.springs=[...springs24].filter(([,q])=>keep.has(q.a)&&keep.has(q.b));
 carry.platforms=[...platforms09].filter(o=>keep.has(o));
 for(const [name,link] of lampLinks092)if(keep.has(link.o)&&lights.has(name))carry.lamps.push([name,link,lights.get(name)]);
 return carry;
}
function restorePersistent29(carry){
 if(!carry)return;
 if(carry.player){
  cam=carry.player.camera;player=carry.player.controller;player.ground=false;
  if(player.traversal)player.traversal.area='воздух';
 }
 sceneCapacity21=Math.max(sceneCapacity21,carry.keep.size);
 for(const o of carry.keep){grid22.track(o);objects.set(o.имя,o);const layer=renderMembership41.get(o);if(layer)assignRenderLayer41(o,layer)}
 for(const [map,items] of carry.maps)for(const [o,value] of items)map.set(o,value);
 for(const [o,link] of carry.links)links.set(o,link);
 for(const [id,spring] of carry.springs)springs24.set(id,spring);
 for(const o of carry.platforms)platforms09.add(o);
 for(const [name,link,lamp] of carry.lamps){lampLinks092.set(name,link);lights.set(name,lamp)}
}

function reset(carry){for(const n of [...renderTargets41.keys()])freeTarget41(n);resetVoxelWorlds68();resetPools68();for(const frame of [...dynamicTextures41.keys()])dropFrame41(frame);renderGroups41.clear();gpuTimer37.configure(false);rigid.reset(carry?.keep);droppedContinuousSeconds26=0;springs24.clear();physicsClock23.configure(0,16);grid22.clear();grid22.configure(4);indexEnabled22=true;sceneCapacity21=1200;instanceEnabled21=true;frustumEnabled69=true;stopSynth20();physicsMs20=0;renderCounts20={objects:0,visible:0,triangles:0,drawCalls:0,cpuTriangles:0,instances:0,culled:0,submittedTriangles:0,lightTests:0};reset09(!!carry);if(!carry){gameData66.reset();legacyImportCount66=0}for(let m of rigMeshes.values())freeMesh48(m);rigMeshes.clear();rigAnims.clear();resetExtra();resetGameplay();for(let m of terrainCache.values())gl?.deleteBuffer(m.b);terrainCache.clear();for(const m of terrainLods49.values())freeMesh48(m);terrainLods49.clear();terrainFrames49.clear();landPlants49.clear();lights.clear();tracks.clear();emitters.clear();particleGroups44.clear();particlePool44.length=0;simplePool98.length=0;particleCapacity98=360;tintedParticles44.clear();particles.length=0;ambient=null;sun=null;flash=null;canvas.style.filter="";for(const q of timelines09.values())detachTimeline47(q);cameraTransition47=null;for(let a of [...playing])retireLegacy51(a);objects.clear();labels.clear();input65.reset();Object.assign(stick65,{enabled:false,cx:18,cy:78,size:24,dead:.15});resetStick65();mouse.x=mouse.y=0;counter=0;elapsed=0;player=null;cam={х:0,у:1.6,з:-5,поворот:0,наклон:0,обзор:75};engineHandles70.add(cam);world={фон:'#171c24',туман:.055,свет:1,пиксели:320,дрожь:1};hud.replaceChildren();restorePersistent29(carry)}
function create(type,name,x=0,y=0,z=0,w=1,h=w,d=w,c='#aab4ae'){if(objects.size>=sceneCapacity21)throw Error('Лимит объектов сцены: '+sceneCapacity21);name=String(name);if(objects.has(name))throw Error('Имя уже занято: '+name);let o={имя:name,тип:type,х:num(x),у:num(y),з:num(z),ширина:Math.max(.001,num(w)),высота:Math.max(.001,num(h)),глубина:Math.max(.001,num(d)),цвет:c,поворот:0,наклон:0,крен:0,текстура:0,твердый:false,видимый:true,прозрачность:1};color(c);grid22.track(o);engineHandles70.add(o);objects.set(name,o);pressed.add('создание:'+name);return o}
function supportSlice87(o,x,z,r,ceiling,feet,head){
 const shape=colliders09.get(o);
 const mesh=shape==='сетка'||o.тип==='модель'&&shape!=='сфера'?getMesh(o):null;
 if(mesh&&shape!=='сетка'){
  const box=LiterSpatial18.obb(o,mesh);
  o={х:box.center[0],у:box.center[1],з:box.center[2],ширина:box.half[0]*2,высота:box.half[1]*2,глубина:box.half[2]*2,поворот:o.поворот,наклон:o.наклон,крен:o.крен};
 }
 return LiterFootprint.sample(o,shape,shape==='сетка'?mesh:null,LiterSpatial18.basis,x,z,r,ceiling,feet,head);
}
function roof87(x,z,r,head,limit){
 for(const o of candidates22(x-r,z-r,x+r,z+r)){
  if(!o.твердый||o.тип==='местность'||!layerMatch09(cam,o))continue;
  const slice=supportSlice87(o,x,z,r,-Infinity,head,head);
  limit=Math.min(limit,slice.roof);
 }
 return limit;
}
function coll(x,y,z,r,h,ignore,pairMode=false,nearby=null){for(let o of nearby??candidates22(x-r,z-r,x+r,z+r))if(o!==ignore&&!(pairMode&&bodies.get(o)?.контакт)&&o.тип!=='местность'&&o.твердый&&layerMatch09(ignore||cam,o)&&supportSlice87(o,x,z,r,-Infinity,y-h,y).blocked)return true;for(const r68 of voxelWorlds68.values())if(r68.world.intersectsCylinder(x,y,z,r,h))return true;return false}
function resolveAsset30(name){if(options.editorAsset43){const resource=options.editorAsset43(name);if(resource)return resource}return voxelAssets68.get(name)||(options.source41?options.source41.asset(name):residentSceneAssets30.get(name)||LiterAssets.get(name))}
function asset(n,k){let a=resolveAsset30(String(n));if(!a||a.kind!==k)throw Error('Нет ресурса «'+n+'» ('+k+')');return a}
const rigMeshes=new Map(),rigAnims=new Map();
function animatorAsset46(o){
 if(!o.ресурс)throw Error('Animator требует модель OBJ');
 const a=asset(o.ресурс,'model');if(!a.rig?.bones?.length)throw Error('В модели нет скелета');
 return a;
}
function boneIndex46(asset,name){
 const index=typeof name==='number'?name:asset.rig.bones.findIndex(b=>b.name===name);
 if(!Number.isInteger(index)||!asset.rig.bones[index])throw Error('Нет кости «'+name+'»');return index;
}
function ensureAnimator46(value){
 const o=obj(value),asset=animatorAsset46(o),old=rigAnims.get(o);
 if(old?.modern46)return {o,asset,anim:old};
 if(asset.rig.bones.length>128||asset.rig.bones.some((b,i)=>!b||typeof b.name!=='string'||!Array.isArray(b.p)||b.p.length!==3||!b.p.every(Number.isFinite)||!Number.isInteger(b.parent)||b.parent<-1||b.parent>=i))throw Error('Некорректная структура скелета');
 const anim={modern46:true,rev:0,layers:[],states:[],transitions:[],params:[],state:null,manual:[],ik:[],root:false,pose:asset.rig.bones.map(rigIdentity46)};
 if(old){
  const clip=clipData46(asset,old.clip);anim.pose=sampleClip46(asset,old.clip,(elapsed-old.start)/clip.duration,old.loop);
  anim.layers.push({name:'основной',definition:old.clip,loop:old.loop,speed:1,phase:(elapsed-old.start)/clip.duration,weight:1,mask:null,first:false,fade:null});
 }
 rigAnims.set(o,anim);return {o,asset,anim};
}
function animParam46(anim,key){return anim.params.find(p=>p[0]===key)?.[1]??0}
function definition46(asset,value){
 if(typeof value==='string'){clipData46(asset,value);return value}
 if(!value||typeof value.параметр!=='string'||!value.параметр||!Array.isArray(value.узлы)||value.узлы.length<2||value.узлы.length>16)throw Error('Blend Tree: {параметр, узлы: [[значение, клип], ...]}');
 const nodes=value.узлы.map(n=>{if(!Array.isArray(n)||n.length!==2||!Number.isFinite(n[0])||typeof n[1]!=='string')throw Error('Некорректный узел Blend Tree');clipData46(asset,n[1]);return n.slice()}).sort((a,b)=>a[0]-b[0]);
 if(nodes.some((n,i)=>i&&n[0]===nodes[i-1][0]))throw Error('Узлы Blend Tree должны различаться');
 return {параметр:value.параметр,узлы:nodes};
}
function layerClips46(anim,definition){
 if(typeof definition==='string')return [[definition,1]];
 const nodes=definition.узлы,p=animParam46(anim,definition.параметр);
 if(typeof p!=='number'||!Number.isFinite(p))throw Error('Параметр Blend Tree должен быть числом');
 if(p<=nodes[0][0])return [[nodes[0][1],1]];if(p>=nodes.at(-1)[0])return [[nodes.at(-1)[1],1]];
 let i=1;while(nodes[i][0]<p)i++;const [lo,a]=nodes[i-1],[hi,b]=nodes[i],w=(p-lo)/(hi-lo);
 return [[a,1-w],[b,w]];
}
function layerDuration46(asset,clips){return clips.reduce((n,[clip,w])=>n+clipData46(asset,clip).duration*w,0)}
function layerPose46(asset,anim,layer){
 const clips=layerClips46(anim,layer.definition),first=sampleClip46(asset,clips[0][0],layer.phase,layer.loop);
 if(clips.length===1)return first;
 const second=sampleClip46(asset,clips[1][0],layer.phase,layer.loop);
 return first.map((bone,i)=>blendBone46(bone,second[i],clips[1][1]));
}
function emitClipEvents46(o,clip,from,to,loop,first){
 for(const [time,name] of clip.events){
  const key=time/clip.duration;
  let crossed;
  if(to>=from)crossed=loop?Math.floor(to-key+1e-9)>Math.floor(from-key+1e-9):key>from&&key<=to;
  else crossed=loop?Math.ceil(to-key-1e-9)<Math.ceil(from-key-1e-9):key<from&&key>=to;
  if(crossed||first&&Math.abs(key-cycle46(from,false))<1e-8)pressed.add('кости:'+o.имя+':'+name);
 }
}
function advanceLayer46(o,asset,anim,layer,dt,events=true){
 const clips=layerClips46(anim,layer.definition),duration=layerDuration46(asset,clips),from=layer.phase;
 const to=layer.speed?from+dt*layer.speed/duration:from;layer.phase=layer.loop?to:Math.max(0,Math.min(1,to));
 const delta=[0,0,0];
 for(const [name,w] of clips)if(w>0){
  if(events)emitClipEvents46(o,clipData46(asset,name),from,layer.phase,layer.loop,layer.first);
  const diff=rootDelta46(asset,name,from,layer.phase,layer.loop);for(let k=0;k<3;k++)delta[k]+=diff[k]*w;
 }
 if(events)layer.first=false;
 const pose=layerPose46(asset,anim,layer);
 if(layer.fade){
  const fade=layer.fade;fade.elapsed+=Math.abs(dt);
  const w=Math.min(1,fade.elapsed/fade.duration);
  let previous=fade.pose,oldDelta=[0,0,0];
  if(fade.from){const old=advanceLayer46(o,asset,anim,fade.from,dt,false);previous=old.pose;oldDelta=old.delta}
  for(let i=0;i<pose.length;i++)pose[i]=blendBone46(previous[i],pose[i],w);
  for(let i=0;i<3;i++)delta[i]=oldDelta[i]*(1-w)+delta[i]*w;
  if(w===1)layer.fade=null;
 }
 return {pose,delta};
}
function validateAnimNumber46(n,lo,hi,message){if(!Number.isFinite(n)||n<lo||n>hi)throw Error(message);return n}
function setAnimatorLayer46(ctx,name,definition,weight=1,mask=null,loop=true,speed=1,fade=0){
 const {asset,anim}=ctx;
 if(typeof name!=='string'||!name.trim()||name.length>160)throw Error('Некорректное имя слоя');
 if(anim.layers.length>=8&&!anim.layers.some(x=>x.name===name))throw Error('До 8 слоёв Animator');
 definition=definition46(asset,definition);if(typeof definition!=='string'&&typeof animParam46(anim,definition.параметр)!=='number')throw Error('Параметр Blend Tree должен быть числом');validateAnimNumber46(weight,0,1,'Вес 0–1');validateAnimNumber46(speed,-4,4,'Скорость от -4 до 4');validateAnimNumber46(fade,0,20,'Переход 0–20 секунд');
 if(mask!==null&&(!Array.isArray(mask)||!mask.length))throw Error('Маска — массив имён костей');
 const indexes=mask===null?null:[...new Set(mask.map(n=>boneIndex46(asset,n)))];
 const i=anim.layers.findIndex(x=>x.name===name),old=anim.layers[i];
 const layer={name,definition,weight,mask:indexes,loop:!!loop,speed,phase:speed<0?(loop?1-1e-10:1):0,first:true,fade:null};
 if(old&&fade>0){
  layer.fade={elapsed:0,duration:fade};
  if(old.fade)layer.fade.pose=anim.pose.map(b=>({q:b.q.slice(),p:b.p.slice()}));
  else layer.fade.from={...copy092(old),fade:null,first:false};
 }
 if(i>=0)anim.layers[i]=layer;else if(name==='основной')anim.layers.unshift(layer);else anim.layers.push(layer);
 return layer;
}
function selectAnimatorState46(ctx,name,fade=0){
 const state=ctx.anim.states.find(s=>s.name===name);if(!state)throw Error('Нет состояния Animator: '+name);
 setAnimatorLayer46(ctx,'основной',state.definition,1,null,state.loop,state.speed,fade);ctx.anim.state=name;
}
function testCondition46(value,operator,expected){
 if(operator==='==')return value===expected;if(operator==='!=')return value!==expected;
 if(typeof value!=='number'||typeof expected!=='number')return false;
 if(operator==='>')return value>expected;if(operator==='>=')return value>=expected;if(operator==='<')return value<expected;return value<=expected;
}
function updateAnimator46(o,asset,anim,dt,emit=true){
 if(emit){
  const transition=anim.transitions.find(t=>(t.from===anim.state||t.from==='*')&&t.to!==anim.state&&testCondition46(animParam46(anim,t.param),t.operator,t.value));
  if(transition)selectAnimatorState46({o,asset,anim},transition.to,transition.fade);
 }
 let pose=asset.rig.bones.map(rigIdentity46),rootDelta=[0,0,0];
 for(const layer of anim.layers){
  const result=advanceLayer46(o,asset,anim,layer,dt,emit&&layer.weight>0);
  for(let i=0;i<pose.length;i++)if(layer.mask===null||layer.mask.includes(i))pose[i]=blendBone46(pose[i],result.pose[i],layer.weight);
  if(layer.name==='основной')rootDelta=result.delta.map(v=>v*layer.weight);
 }
 if(anim.root){
  const frame=pose30(o),offset=apply30(frame.axes,rootDelta.map((v,i)=>v*frame.scale[i]));
  if(!links.has(o)){api.двигай(o,...offset);pose[0].p=[0,0,0]}else anim.root=false;
 }
 for(const mod of anim.manual){
  pose[mod.b].q=qblend46(pose[mod.b].q,qangles46(mod.a),mod.weight);
  if(mod.p)pose[mod.b].p=pose[mod.b].p.map((v,i)=>v+(mod.p[i]-v)*mod.weight);
 }
 const chains=anim.ik.map(c=>{
  if(!c.world)return c;const f=pose30(o),delta=c.target.map((v,i)=>v-f.position[i]);
  return {...c,target:f.axes.map((v,i)=>dot30(v,delta)/f.scale[i])};
 });
 if(chains.length)ikPose46(asset,pose,chains);
 const unchanged=anim.pose.length===pose.length&&pose.every((b,i)=>b.q.every((v,k)=>Math.abs(v-anim.pose[i].q[k])<1e-8)&&b.p.every((v,k)=>Math.abs(v-anim.pose[i].p[k])<1e-8));
 if(!unchanged){anim.pose=pose;anim.rev++}

}
function tickAnimators46(dt){
 for(const [o,a] of rigAnims){
  if(!aliveEntity(o)){rigAnims.delete(o);continue}
  if(a.modern46){try{updateAnimator46(o,animatorAsset46(o),a,dt)}catch(error){log('Animator '+o.имя+': '+error.message);api.стоп_костей(o)}}
 }
}
function animatorLayer46(ctx,name){
 const layer=ctx.anim.layers.find(x=>x.name===name);if(!layer)throw Error('Нет слоя Animator: '+name);return layer;
}



function freeMesh48(mesh){if(!mesh)return;gl.deleteBuffer(mesh.b);if(mesh.indexBuffer)gl.deleteBuffer(mesh.indexBuffer)}
function meshSlots48(mesh,asset,triangles,previous=null){
 if(previous?.asset===asset&&previous.count===mesh.count){
  mesh.faceSlots=previous.faceSlots;mesh.ranges=previous.ranges;mesh.indexBuffer=previous.indexBuffer;return mesh;
 }
 const slots=new Map((asset.materials48||[]).map(m=>[m.name,m]));mesh.faceSlots=triangles.map(tr=>slots.get(tr.material)||null);
 const groups=new Map();for(const [i,slot] of mesh.faceSlots.entries()){
  if(!groups.has(slot))groups.set(slot,[]);groups.get(slot).push(i*3,i*3+1,i*3+2);
 }
 if(previous?.indexBuffer)gl.deleteBuffer(previous.indexBuffer);
 if(groups.size<=1){mesh.ranges=[{first:0,count:mesh.count,slot:mesh.faceSlots[0]||null}];return mesh}
 const indices=new Uint16Array(mesh.count),ranges=[];let first=0;
 for(const [slot,values] of groups){indices.set(values,first);ranges.push({first,count:values.length,slot});first+=values.length}
 mesh.indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);mesh.ranges=ranges;return mesh;
}
function getMesh(o){if(o.тип==='частица'||o.тип==='экран45')return billboard44;if(o.тип==='местность')return terrainMesh(o);if(o.ресурс){borrowedAssets41?.add(o.ресурс);let a=asset(o.ресурс,'model'),anim=options.source41?options.source41.rig(o):rigAnims.get(o);if(anim&&a.rig){let t=anim.modern46?anim.rev:Math.floor(((options.source41?options.source41.time():elapsed)-anim.start)*24)/24,m=rigMeshes.get(o);if(!m||m.t!==t||m.anim!==anim||m.asset!==a){let tris=anim.modern46?skinPose46(a,anim.pose):rigPose(a,t,anim.clip,anim.loop);m=meshSlots48(mesh(t=>{for(let v of tris)t(...v.p,v.n,v.uv)},m),a,tris,m);m.t=t;m.anim=anim;m.asset=a;rigMeshes.set(o,m)}return m}const prior=rigMeshes.get(o);if(prior){freeMesh48(prior);rigMeshes.delete(o)}let m=importedMeshes.get(a.name);if(!m||m.asset!==a){if(m)freeMesh48(m);m=meshSlots48(mesh(t=>{for(let v of a.model.triangles)t(...v.p,v.n,v.uv)}),a,a.model.triangles);m.asset=a;importedMeshes.set(a.name,m)}return m}return o.тип==='шар'?sphere:o.тип==='цилиндр'?cylinder:cube}
function getTexture(n){borrowedAssets41?.add(n);let a=asset(n,'image'),t=importedTextures.get(n);if(!t||t.asset!==a){if(t)gl.deleteTexture(t.tex);let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a.image);for(let p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);t={asset:a,tex};importedTextures.set(n,t)}return t.tex}
const api={},docs=[];function add(n,s,d,fn){api[n]=fn;docs.push({n,s,d,...(['куб','шар','цилиндр','пол','стена','модель','модель_в_единицах','копия','плоский_экран'].includes(n)?{resultMembers:['имя','тип','х','у','з','ширина','высота','глубина','цвет','поворот','наклон','крен','текстура','твердый','видимый','прозрачность']}:{}),assetArguments:({модель:{1:'model'},картинка:{1:'image'},гуи_картинка:{1:'image'},аудио:{0:'audio'},стоп_аудио:{0:'audio'}})[n]})}
add('куб','куб(имя, х, у, з, ширина, высота, глубина, цвет)','Создать параллелепипед; возвращает объект.',(...a)=>create('куб',...a));add('шар','шар(имя, х, у, з, диаметр, цвет)','Создать низкополигональный шар.',(n,x,y,z,d=1,c='#aab4ae')=>create('шар',n,x,y,z,d,d,d,c));add('цилиндр','цилиндр(имя, х, у, з, диаметр, высота, цвет)','Создать цилиндр.',(n,x,y,z,d=1,h=1,c='#aab4ae')=>create('цилиндр',n,x,y,z,d,h,d,c));add('пол','пол(имя, х, у, з, ширина, глубина, цвет)','Плоскость с коллизией.',(n,x,y,z,w=10,d=10,c='#777777')=>{let o=create('куб',n,x,y-.05,z,w,.1,d,c);o.твердый=true;return o});add('стена','стена(имя, х, у, з, ширина, высота, глубина, цвет)','Твердый куб.',(...a)=>{let o=create('куб',...a);o.твердый=true;return o});add('объект','объект(имя)','Получить объект или камеру по имени или ссылке.',entity);add('есть','есть(имя)','Существует ли объект.',n=>typeof n==='string'?objects.has(n)||cameras.has(n)||n==='камера'||n==='игрок':!!n&&aliveEntity(n));add('удали','удали(объект)','Удалить объект.',o=>{o=obj(o);if(poolActive68.has(o))return releasePoolObject68(o);for(const q of audio09)if(q.o===o)disposeSound09(q);clearPlants49(o);freeTerrain49(o);let m=terrainCache.get(o);if(m)gl?.deleteBuffer(m.b);terrainCache.delete(o);tracks.delete(o);remove092(o);rigid.remove(o);grid22.remove(o);for(const [id,spring] of springs24)if(spring.a===o||spring.b===o)springs24.delete(id);bindSurface41(o,null);assignRenderLayer41(o,'основной');return objects.delete(o.имя)});add('копия','копия(объект, имя)','Клонировать объект.',(o,n)=>{o=obj(o);let c=create(o.тип,n,o.х,o.у,o.з,o.ширина,o.высота,o.глубина,o.цвет);Object.assign(c,o,{имя:String(n)});if(o.тип==='местность'){c.вершины=o.вершины.slice();if(o.splat49)c.splat49=JSON.parse(JSON.stringify(o.splat49));if(o.lod49)c.lod49={...o.lod49}}const layer=renderMembership41.get(o);if(layer)assignRenderLayer41(c,layer);const camera=surfaces41.get(o);if(camera&&!camera.planar45)bindSurface41(c,camera);return c});add('позиция','позиция(объект, х, у, з)','Установить координаты.',(o,x,y,z)=>{o=entity(o);Object.assign(o,{х:num(x?.__вектор10===3?x.х:x),у:num(x?.__вектор10===3?x.у:y),з:num(x?.__вектор10===3?x.з:z)});refreshPlants49(o);return o});add('двигай','двигай(объект, х, у, з)','Сместить объект.',(o,x,y,z)=>{o=entity(o);o.х+=num(x?.__вектор10===3?x.х:x);o.у+=num(x?.__вектор10===3?x.у:y);o.з+=num(x?.__вектор10===3?x.з:z);refreshPlants49(o)});add('вращай','вращай(объект, угол, наклон, крен)','Добавить углы в градусах.',(o,a=0,b=0,c=0)=>{o=obj(o);o.поворот+=num(a);o.наклон+=num(b);o.крен+=num(c)});add('размер','размер(объект, ширина, высота, глубина)','Размер объекта.',(o,x,y=x,z=x)=>{o=obj(o);Object.assign(o,{ширина:Math.max(.001,num(x)),высота:Math.max(.001,num(y)),глубина:Math.max(.001,num(z))});refreshPlants49(o);return o});add('крась','крась(объект, цвет)','Изменить цвет.',(o,c)=>{color(c);obj(o).цвет=c});add('текстура','текстура(объект, вид)','0/гладкая, 1/клетка, 2/кирпич, 3/шум.',(o,k)=>obj(o).текстура=({'гладкая':0,'клетка':1,'кирпич':2,'шум':3})[k]??clamp(num(k),0,3));add('твердый','твердый(объект, да/нет)','Включить коллизию.',(o,v=true)=>obj(o).твердый=!!v);add('видимость','видимость(объект, да/нет)','Скрыть или показать.',(o,v)=>obj(o).видимый=!!v);add('расстояние','расстояние(а, б)','Расстояние между объектами или камерой.',(a,b)=>{a=entity(a);b=entity(b);return Math.hypot(a.х-b.х,a.у-b.у,a.з-b.з)});add('касание','касание(а, б)','Пересечение невращенных габаритов.',(a,b)=>{a=obj(a);b=obj(b);return Math.abs(a.х-b.х)<=(a.ширина+b.ширина)/2&&Math.abs(a.у-b.у)<=(a.высота+b.высота)/2&&Math.abs(a.з-b.з)<=(a.глубина+b.глубина)/2});
add('модель','модель(имя, файл, х, у, з, размер, цвет)','Импорт OBJ; размер — масштаб нормализованной модели.',(n,f,x=0,y=0,z=0,s=1,c='#ffffff')=>{let a=asset(f,'model'),o=create('модель',n,x,y,z,s,s,s,c);o.ресурс=a.name;if(a.texture&&resolveAsset30(a.texture)?.kind==='image')o.изображение=a.texture;return o});add('модель_в_единицах','модель_в_единицах(имя, файл, х, у, з, масштаб?, цвет?)','Создать модель с исходным размером OBJ/glTF в мировых единицах. Положение — центр габаритов.',(n,f,x=0,y=0,z=0,scale=1,c='#ffffff')=>{
 const a=asset(f,'model');scale=num(scale);if(scale<=0)throw Error('Положительный масштаб модели');return api.модель(n,f,x,y,z,(a.model.sourceScale??1)*scale,c);
});add('размеры_модели','размеры_модели(файл)','Авторские габариты, центр и максимальный размер исходной модели.',f=>{const a=asset(f,'model').model;return {размеры:(a.sourceSize||a.size).slice(),центр:(a.sourceCenter||[0,0,0]).slice(),длина:a.sourceScale??1}});add('картинка','картинка(объект, файл)','Применить импортированную текстуру.',(o,f)=>{asset(f,'image');obj(o).изображение=String(f)});add('аудио','аудио(файл, громкость, повтор)','Воспроизвести импортированный звук.',(f,v=1,loop=false)=>{let data=asset(f,'audio').data,base=clamp(num(v),0,1);admitSounds51(1,0);let a=effectMedia116(data,loop);a.literAssetName62=String(f);routeLegacy51(a,'музыка',base);a.loop=!!loop;playing.add(a);a.onended=()=>retireLegacy51(a);if(!pauseNewMedia63(a))a.play().catch(e=>{retireLegacy51(a);log('Аудио: '+e.message)});return String(f)});add('стоп_аудио','стоп_аудио(файл)','Остановить звук (без имени — все).',(f)=>{for(let a of [...playing])if(f===undefined||a.literAssetName62===String(f))retireLegacy51(a);for(let q of [...voices51.values()])if(!q.o&&(f===undefined||q.f===String(f)))releaseVoice51(q)});
add('камера','камера(х, у, з, поворот, наклон)','Положение камеры.',(x,y,z,a=0,b=0)=>Object.assign(cam,{х:num(x),у:num(y),з:num(z),поворот:num(a),наклон:num(b)}));add('глаз','глаз()','Объект с координатами и углами камеры.',()=>cam);add('обзор','обзор(градусы)','Поле зрения 30–120°.',x=>cam.обзор=clamp(num(x),30,120));add('игрок','игрок(х, у, з, скорость)','Включить FPS-контроллер, мышь, WASD, пробел.',(x=0,y=1.7,z=0,s=4)=>{Object.assign(cam,{х:x,у:y,з:z});player={speed:num(s),v:0,ground:false,h:1.6,r:.28};return cam});add('фон','фон(цвет)','Цвет фона и тумана.',c=>{color(c);world.фон=c});add('туман','туман(плотность)','0 — выкл.; 0.05 — обычный.',x=>world.туман=clamp(num(x),0,3));add('свет','свет(сила)','0 — без теней граней; 1 — направленный свет.',x=>world.свет=clamp(num(x),0,1));add('ретро','ретро(ширина, дрожь)','Разрешение 120–1280, дрожание вершин 0–8.',(w=320,j=1)=>{world.пиксели=clamp(Math.round(num(w)),120,1280);world.дрожь=clamp(num(j),0,8)});
const key=k=>({'вверх':'arrowup','вниз':'arrowdown','влево':'arrowleft','вправо':'arrowright','пробел':' ','шифт':'shift','ввод':'enter','ц':'w','ф':'a','ы':'s','в':'d','у':'e'})[String(k).toLowerCase()]??String(k).toLowerCase();add('клавиша','клавиша("w")','Удерживается ли клавиша.',k=>keys.has(key(k)));add('нажата','нажата("e")','Первое нажатие в текущем кадре (не автоповтор).',k=>pressed.has(key(k)));add('отпущена','отпущена("e")','Последний физический источник клавиши отпущен в текущем кадре.',k=>released.has(key(k)));add('время','время()','Секунды с запуска.',()=>elapsed);add('надпись','надпись(имя, текст, х, у, размер, цвет)','Текст интерфейса в процентах от экрана.',(n,t,x=3,y=5,s=18,c='#ffffff')=>{labels.set(String(n),{t:String(t),x,y,s,c});});add('убери_надпись','убери_надпись(имя)','Удалить текст.',n=>labels.delete(String(n)));add('звук','звук(частота, секунды, громкость)','Синтезированный звук (после действия мышью).',(f=440,d=.15,v=.2)=>{try{admitSounds51(1,0);audio??=new (window.AudioContext||window.webkitAudioContext)();if(simulationPaused63)audio.suspend().catch(()=>{});else audio.resume().catch(()=>{});let o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=clamp(num(f),20,12000);g.gain.value=clamp(num(v),0,.5);o.connect(g);g.connect(ensureBus51('эффекты').node);synth20.add(o);o.onended=()=>{synth20.delete(o);o.disconnect();g.disconnect()};o.start();g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+Math.max(.02,Math.min(5,d)));o.stop(audio.currentTime+Math.max(.02,Math.min(5,d)))}catch(e){log('Звук: '+e.message)}});
add('пиши','пиши(значение) / пиши значение','Вывод в консоль.',(...x)=>log(x.map(v=>typeof v==='object'?JSON.stringify(v):String(v)).join(' ')));add('случай','случай(мин, макс)','Случайное целое включительно.',(a=0,b=1)=>Math.floor(Math.random()*(Math.floor(b)-Math.ceil(a)+1))+Math.ceil(a));add('случайное','случайное()','Число от 0 до 1.',Math.random);for(let [n,f] of Object.entries({'синус':x=>Math.sin(rad(x)),'косинус':x=>Math.cos(rad(x)),'корень':Math.sqrt,'модуль':Math.abs,'округли':Math.round,'вниз':Math.floor,'вверх':Math.ceil,'мин':Math.min,'макс':Math.max,'степень':Math.pow,'ограничь':clamp}))add(n,n+'(...)','Математическая функция; углы в градусах.',f);add('длина','длина(массив или текст)','Количество элементов.',x=>x.length);add('добавь','добавь(массив, значение)','Добавить элемент.',(a,x)=>{if(!Array.isArray(a))throw Error('Нужен массив');if(a.length>=100000)throw Error('Массив слишком большой');return a.push(x)});add('вынь','вынь(массив)','Удалить последний элемент.',a=>{if(!Array.isArray(a))throw Error('Нужен массив');return a.pop()??null});add('текст','текст(значение)','Преобразование в строку.',String);add('число','число(значение)','Преобразование в число.',x=>num(Number(x)));
// Литер 0.4: рельеф, свет, анимация и эффекты.
function terrainMesh(o,stride=1){let cache=stride===1?terrainCache:terrainLods49,old=cache.get(o);if(old&&old.rev===o.ревизия&&old.w===o.ширина&&old.d===o.глубина&&old.stride===stride)return old;if(old)freeMesh48(old);let nx=o.столбцы,nz=o.ряды;const point=(i,j)=>[i/nx-.5,o.вершины[j*(nx+1)+i],j/nz-.5];let m=mesh(t=>{function face(a,b,c){let u=b.map((v,i)=>(v-a[i])*[o.ширина,1,o.глубина][i]),v=c.map((v,i)=>(v-a[i])*[o.ширина,1,o.глубина][i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;n=n.map((x,i)=>x/l*[o.ширина,1,o.глубина][i]);t(a,b,c,n,[a,b,c].map(p=>[p[0]+.5,p[2]+.5]))}for(let j=0;j<nz;j+=stride)for(let i=0;i<nx;i+=stride){
 let x=Math.min(nx,i+stride),z=Math.min(nz,j+stride),a=point(i,j),b=point(x,j),c=point(x,z),d=point(i,z),ring=[a];
 if(i===0)for(let k=j+1;k<z;k++)ring.push(point(i,k));ring.push(d);
 if(z===nz)for(let k=i+1;k<x;k++)ring.push(point(k,z));ring.push(c);
 if(x===nx)for(let k=z-1;k>j;k--)ring.push(point(x,k));ring.push(b);
 if(j===0)for(let k=x-1;k>i;k--)ring.push(point(k,j));
 if(ring.length===4){face(a,d,c);face(a,c,b)}
 else{const u=(i+x)/2,v=(j+z)/2,I=Math.floor(u),J=Math.floor(v),du=u-I,dv=v-J,A=point(I,J)[1],B=point(Math.min(nx,I+1),J)[1],C=point(Math.min(nx,I+1),Math.min(nz,J+1))[1],D=point(I,Math.min(nz,J+1))[1],h=du>dv?A+(B-A)*du+(C-B)*dv:A+(D-A)*dv+(C-D)*du,mid=[u/nx-.5,h,v/nz-.5];for(let k=0;k<ring.length;k++)face(mid,ring[k],ring[(k+1)%ring.length])}
 }});Object.assign(m,{rev:o.ревизия,w:o.ширина,d:o.глубина,stride});cache.set(o,m);return m}

function landGrid49(o){return {x:o.х,z:o.з,w:o.ширина,d:o.глубина,nx:o.столбцы,nz:o.ряды,h:o.вершины}}
function terrainFrame49(o){
 if(!o.splat49)return null;
 const cfg=o.splat49,size=cfg.resolution,g=landGrid49(o),images=cfg.layers.map(l=>l.texture?asset(l.texture,'image'):null);
 let cached=terrainFrames49.get(o);
 if(cached&&cached.cfg===cfg&&cached.images.every((a,i)=>a===images[i]))return cached.frame;
 const canvas=cached?.frame.image||document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),data=ctx.createImageData(size,size),colors=cfg.layers.map(l=>terrainTools49.rgb(l.color)),pixels=images.map(a=>{
  if(!a)return null;const c=document.createElement('canvas');c.width=Math.min(512,a.image.width);c.height=Math.min(512,a.image.height);const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(a.image,0,0,c.width,c.height);return {data:x.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height}
 });
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  let u=i/(size-1),v=1-j/(size-1),idx=(j*size+i)*4,r=0,gc=0,b=0;
  for(let k=0;k<cfg.layers.length;k++){
   const w=terrainTools49.weightAt(g,cfg,u,v,k),c=colors[k],p=pixels[k],rep=cfg.layers[k].repeat;
   let tr=255,tg=255,tb=255;if(p){let x=Math.floor((u*rep%1)*p.w),y=Math.floor(((1-v)*rep%1)*p.h),idx=(y*p.w+x)*4,a=p.data[idx+3]/255;tr=255+(p.data[idx]-255)*a;tg=255+(p.data[idx+1]-255)*a;tb=255+(p.data[idx+2]-255)*a}
   r+=w*c[0]*tr/255;gc+=w*c[1]*tg/255;b+=w*c[2]*tb/255;
  }
  data.data[idx]=r;data.data[idx+1]=gc;data.data[idx+2]=b;data.data[idx+3]=255;
 }ctx.putImageData(data,0,0);
 const frame=cached?.frame||{image:canvas,revision:0};frame.revision++;terrainFrames49.set(o,{cfg,images,frame});return frame
}
function freeTerrain49(o){
 let lod=terrainLods49.get(o);if(lod)freeMesh48(lod);terrainLods49.delete(o);
 let tex=terrainFrames49.get(o);if(tex)dropFrame41(tex.frame);terrainFrames49.delete(o);
}
function landUpdate49(o,h){o.вершины=h;o.ревизия++;refreshPlants49(o)}
function landLOD49(o){
 const p=o.lod49;if(!p)return 1;
 const distance=Math.hypot(Math.max(0,Math.abs(cam.х-o.х)-o.ширина/2),Math.max(0,Math.abs(cam.з-o.з)-o.глубина/2));
 return distance>=p.far?4:distance>=p.near?2:1
}
function renderMesh49(o){return o.тип==='местность'?terrainMesh(o,landLOD49(o)):getMesh(o)}
function refreshPlants49(o){
 for(const row of landPlants49.get(o)||[]){const p=row.object;if(objects.get(p.имя)!==p)continue;const x=o.х+row.u*o.ширина,z=o.з+row.v*o.глубина;p.х=x;p.з=z;p.у=heightAt(o,x,z)+p.высота/2;grid22.track(p)}
}
function clearPlants49(o){for(const row of landPlants49.get(o)||[])if(objects.get(row.object.имя)===row.object)api.удали(row.object);landPlants49.delete(o)}
function vegetation49(o,cfg){
 const {seed,count,type,model,color,width,height,depth,variation,margin}=terrainTools49.plants(cfg,n=>resolveAsset30(n)?.kind==='model');
 const prior=landPlants49.get(o)||[],old=new Set(prior.map(p=>p.object));if(objects.size-prior.filter(p=>objects.get(p.object.имя)===p.object).length+count>sceneCapacity21)throw Error('Растительность превысит вместимость сцены');
 let names=Array.from({length:count},(_,i)=>'@растения:'+o.имя+':'+i);if(names.some(n=>objects.has(n)&&!old.has(objects.get(n))))throw Error('Имя экземпляра растительности занято');
 clearPlants49(o);let rows=[];
 for(let i=0;i<count;i++){
  let rand=q=>terrainTools49.lattice(seed,i,q),u=(rand(1)-.5)*(1-2*margin),v=(rand(2)-.5)*(1-2*margin),s=1+(rand(3)*2-1)*variation,x=o.х+u*o.ширина,z=o.з+v*o.глубина,y=heightAt(o,x,z)+height*s/2,p=type==='модель'?api.модель(names[i],model,x,y,z,Math.max(width,height,depth)*s,color):create(type,names[i],x,y,z,width*s,height*s,depth*s,color);
  p.ширина=width*s;p.высота=height*s;p.глубина=depth*s;p.поворот=rand(4)*360;p.твердый=false;grid22.track(p);rows.push({object:p,u,v})
 }landPlants49.set(o,rows);return rows.map(p=>p.object)
}

add('генерируй_рельеф','генерируй_рельеф(земля, seed, амплитуда, частота, октавы)','Детерминированные высоты по мировым координатам; общие края соседних сеток совпадают.',(o,seed=0,a=2,f=.08,n=4)=>{o=terrain(o);landUpdate49(o,terrainTools49.generate(landGrid49(o),seed,a,f,n));return o});
add('кисть_ландшафта','кисть_ландшафта(земля, х, з, режим, радиус, сила, уровень, спад)','Поднять, опустить, ровнять или сгладить. Спад: плавный, линейный, жёсткий. Высоты локальные, координаты мировые.',(o,x,z,mode,r=3,s=.35,h=0,falloff='плавный')=>{o=terrain(o);landUpdate49(o,terrainTools49.brush(landGrid49(o),x,z,mode,r,s,h,falloff));return o});
add('материалы_земли','материалы_земли(земля, настройки)','До четырёх смешиваемых слоёв: layers [{color,texture,repeat}], weights по вершинам, resolution 32–512. Пусто снимает карту.',(o,cfg)=>{o=terrain(o);if(cfg===null){delete o.splat49;freeTerrain49(o);return o}o.splat49=terrainTools49.material(landGrid49(o),cfg,n=>resolveAsset30(n)?.kind==='image');return o});
add('слой_земли','слой_земли(земля, х, з, слой, радиус, сила, спад)','Кисть весов слоя (индекс от нуля), смешивание нормированных весов.',(o,x,z,l,r=3,s=.35,f='плавный')=>{o=terrain(o);if(!o.splat49)throw Error('Сначала материалы_земли');o.splat49=terrainTools49.paint(landGrid49(o),o.splat49,x,z,l,r,s,f);return o});
add('веса_земли','веса_земли(земля, х, з)','Веса материалов в мировой точке или пусто вне рельефа.',(o,x,z)=>{o=terrain(o);let u=(num(x)-o.х)/o.ширина+.5,v=(num(z)-o.з)/o.глубина+.5;return o.splat49&&u>=0&&u<=1&&v>=0&&v<=1?o.splat49.layers.map((_,l)=>terrainTools49.weightAt(landGrid49(o),o.splat49,u,v,l)):null});
add('маршрут_земли','маршрут_земли(земля, точки, ширина, спад)','Профиль дороги или канала по точкам [X,Z,локальная высота]. Изменяет высоты и коллизию.',(o,p,w=3,f='плавный')=>{o=terrain(o);landUpdate49(o,terrainTools49.route(landGrid49(o),p,w,f));return o});
add('растительность_земли','растительность_земли(земля, настройки)','Детерминированная расстановка до 512 отдельных примитивов/моделей; count:0 удаляет. Возвращает массив объектов.',(o,cfg)=>vegetation49(terrain(o),cfg));
add('лод_земли','лод_земли(земля, близко, далеко)','Расстояния до границы рельефа для шагов 2/4 при отрисовке, коллизия остаётся точной. 0,0 отключает.',(o,a=30,b=60)=>{o=terrain(o);a=num(a);b=num(b);if(a===0&&b===0){delete o.lod49;freeTerrain49(o);return o}if(a<=0||b<=a)throw Error('Дистанции LOD: 0 < близко < далеко');o.lod49={near:a,far:b};return o});


function terrain(o){o=obj(o);if(o.тип!=='местность')throw Error('Нужна местность');return o}
function vertex(o,i,j){if(!Number.isInteger(i)||!Number.isInteger(j)||i<0||j<0||i>o.столбцы||j>o.ряды)throw Error('Вершина вне сетки');return j*(o.столбцы+1)+i}
function heightAt(o,x,z){let a=(x-o.х)/o.ширина+.5,b=(z-o.з)/o.глубина+.5;if(a<0||a>1||b<0||b>1)return null;let nx=o.столбцы,nz=o.ряды,i=Math.min(nx-1,Math.floor(a*nx)),j=Math.min(nz-1,Math.floor(b*nz)),u=a*nx-i,v=b*nz-j,H=(i,j)=>o.вершины[j*(nx+1)+i],A=H(i,j),B=H(i+1,j),C=H(i+1,j+1),D=H(i,j+1);return o.у+o.высота*(u>v?A+(B-A)*u+(C-B)*v:A+(D-A)*v+(C-D)*u)}
function groundAt(x,z,top=Infinity,voxelTop=top){let y=-Infinity;for(let o of candidates22(x,z,x,z))if(o.тип==='местность'&&o.твердый){let h=heightAt(o,x,z);if(h!==null&&h<=top)y=Math.max(y,h)}for(let o of platforms09){if(aliveEntity(o)&&o.твердый&&layerMatch09(cam,o))y=Math.max(y,supportSlice87(o,x,z,0,top).floor)}for(const r68 of voxelWorlds68.values())y=Math.max(y,r68.world.ground(x,z,voxelTop));return y}
add('местность','местность(имя, х, у, з, ширина, глубина, столбцы, ряды, цвет)','Сетка рельефа (до 64 × 64 ячеек). Вершины начинаются с 0. Не вращать рельеф с коллизией.',(n,x=0,y=0,z=0,w=20,d=20,nx=16,nz=16,c='#68775a')=>{nx=clamp(Math.round(num(nx)),1,64);nz=clamp(Math.round(num(nz)),1,64);let o=create('местность',n,x,y,z,w,1,d,c);Object.assign(o,{столбцы:nx,ряды:nz,вершины:Array((nx+1)*(nz+1)).fill(0),ревизия:0,твердый:true});return o});
add('вершина','вершина(земля, столбец, ряд, высота)','Установить высоту отдельной вершины.',(o,i,j,h)=>{o=terrain(o);o.вершины[vertex(o,i,j)]=num(h);o.ревизия++;refreshPlants49(o)});
add('сетка_высот','сетка_высот(земля, массив)','Загрузить все высоты по рядам, от 0 до конца.',(o,h)=>{o=terrain(o);if(!Array.isArray(h)||h.length!==o.вершины.length)throw Error('Неверное число высот');landUpdate49(o,h.map(num))});
add('высота_вершины','высота_вершины(земля, столбец, ряд)','Получить высоту вершины.',(o,i,j)=>{o=terrain(o);return o.вершины[vertex(o,i,j)]});
add('высота_земли','высота_земли(земля, х, з)','Высота поверхности в мировой точке; пусто за границей.',(o,x,z)=>heightAt(terrain(o),num(x),num(z)));
add('рельеф','рельеф(земля, амплитуда, частота)','Заполнить сетку плавными волнами.',(o,a=2,f=1)=>{o=terrain(o);for(let j=0;j<=o.ряды;j++)for(let i=0;i<=o.столбцы;i++)o.вершины[vertex(o,i,j)]=num(a)*Math.sin(i/o.столбцы*Math.PI*2*num(f))*Math.cos(j/o.ряды*Math.PI*2*f);o.ревизия++;refreshPlants49(o)});
add('кисть','кисть(земля, х, з, радиус, сила)','Поднять/опустить вершины вокруг мировой точки с плавным спадом.',(o,x,z,r=3,a=1)=>{o=terrain(o);r=Math.max(.001,num(r));for(let j=0;j<=o.ряды;j++)for(let i=0;i<=o.столбцы;i++){let d=Math.hypot(o.х+(i/o.столбцы-.5)*o.ширина-x,o.з+(j/o.ряды-.5)*o.глубина-z);if(d<r)o.вершины[vertex(o,i,j)]+=num(a)*(1-d/r)}o.ревизия++;refreshPlants49(o)});
function vec(x,y,z){let l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]}
function custom(){return ambient!==null||sun!==null||lights.size>0}
// Bucket by light influence, not by centre. Expand by four scene units so
// a small object's bounding sphere can use just one bucket. Larger objects
// take the original full pass. Preserve scene order on equal light scores.
function lightIndex98(){
 const all=Array.from(lights.values(),(l,index)=>{
  const rgb=lightColor09(l);return {l,rgb,power:Math.max(...rgb),index};
 });
 if(all.length<24)return ()=>all;
 const grid=new Map(),big=[],empty=[],cell=x=>Math.floor(x/16);
 for(const item of all){
  if(!item.power)continue;
  const {х:x,з:z,радиус:r}=item.l,extent=r+4;
  const x0=cell(x-extent),x1=cell(x+extent),z0=cell(z-extent),z1=cell(z+extent);
  if(![x0,x1,z0,z1].every(Number.isSafeInteger)||r<=0||(x1-x0+1)*(z1-z0+1)>64){big.push(item);continue}
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
   const k=i+','+j;
   let bucket=grid.get(k);
   if(!bucket){bucket=[];grid.set(k,bucket)}
   bucket.push(item);
  }
 }
 const merged=new Map();
 return (x,z,r=0)=>{
  if(!(r<=4))return all;
  const k=cell(x)+','+cell(z),local=grid.get(k);
  if(!local)return big.length?big:empty;
  if(!big.length)return local;
  if(!merged.has(k))merged.set(k,[...local,...big].sort((a,b)=>a.index-b.index));
  return merged.get(k);
 };
}
function lightAt(p,n,index){n=vec(...n);let c=(ambient||[.25,.25,.25]).slice();if(sun){let q=Math.max(0,n.reduce((a,v,i)=>a+v*sun.dir[i],0));c=c.map((v,i)=>v+sun.c[i]*q)}for(const {l,rgb} of index(p[0],p[2])){renderCounts20.lightTests++;let d=[l.х-p[0],l.у-p[1],l.з-p[2]],dist=Math.hypot(...d),q=Math.max(0,1-dist/l.радиус)**2*Math.max(0,n.reduce((a,v,i)=>a+v*d[i]/Math.max(.001,dist),0));if(l.cone){let dot=d.reduce((s,v,i)=>s-v*l.cone[i]/Math.max(.001,dist),0),u=clamp((dot-l.cone[3])/Math.max(.001,Math.min(1,l.cone[3]+.08)-l.cone[3]),0,1);q*=u*u*(3-2*u)}c=c.map((v,i)=>v+rgb[i]*q)}return c}
add('окружение','окружение(цвет, сила)','Рассеянный свет всей сцены.',(c='#ffffff',a=.3)=>ambient=color(c).map(v=>v*clamp(num(a),0,4)));
add('солнце','солнце(х, у, з, цвет, сила)','Направление к источнику, цвет и сила направленного света.',(x=-1,y=2,z=-1,c='#ffffff',a=1)=>sun={dir:vec(num(x),num(y),num(z)),c:color(c).map(v=>v*clamp(num(a),0,8))});
add('лампа','лампа(имя, х, у, з, цвет, сила, радиус)','Точечный свет с затуханием. До 256 источников в сцене. WebGL выбирает 4 наиболее значимых на объект.',(n,x,y,z,c='#ffb060',a=2,r=8)=>{n=String(n);if(!lights.has(n)&&lights.size>=256)throw Error('До 256 ламп');let l={имя:n,х:num(x),у:num(y),з:num(z),радиус:Math.max(.01,num(r)),c:color(c).map(v=>v*clamp(num(a),0,8)),цвет:c,сила:clamp(num(a),0,8)};lights.set(n,l);return l});
add('убери_свет','убери_свет(имя)','Удалить точечный источник.',n=>lights.delete(String(n)));
const animProps=new Set(['х','у','з','поворот','наклон','крен','ширина','высота','глубина','прозрачность']);
add('анимация','анимация(объект, свойство, ключи, цикл, плавно)','Ключи: [[секунда, значение], ...]. С нуля; линейно или плавно.',(o,k,keys,loop=false,smooth=true)=>{o=obj(o);if(!animProps.has(k))throw Error('Неизвестное свойство анимации');if(!Array.isArray(keys)||keys.length<2||keys.length>256)throw Error('Нужно 2–256 ключей');keys=keys.map(v=>{if(!Array.isArray(v)||v.length!==2)throw Error('Ключ: [секунда, значение]');return [num(v[0]),num(v[1])]});if(keys[0][0]!==0||keys.some((v,i)=>i&&v[0]<=keys[i-1][0]))throw Error('Время ключей должно расти от нуля');let a=tracks.get(o)||new Map();a.set(k,{keys,loop,smooth,start:elapsed});tracks.set(o,a);o[k]=keys[0][1]});
add('анимируй','анимируй(объект, свойство, цель, секунды)','Плавно изменить свойство от текущего значения.',(o,k,v,t=1)=>{o=obj(o);api.анимация(o,k,[[0,o[k]],[Math.max(.01,num(t)),num(v)]],false,true)});
add('стоп_анимация','стоп_анимация(объект, свойство)','Остановить один канал или все каналы.',(o,k)=>{o=obj(o);if(k===undefined)tracks.delete(o);else tracks.get(o)?.delete(k)});
let particleCapacity98=360;
const particleGroups44=new Map(),particlePool44=[],simplePool98=[];
add('ёмкость_частиц','ёмкость_частиц(число?)','Общий предел живых частиц 1…5000, по умолчанию 360. При уменьшении не удаляет живые частицы, возвращает текущий предел. Ограничения отдельного эффекта сохраняются.',n=>{
 if(n===undefined)return particleCapacity98;
 n=num(n);if(!Number.isInteger(n)||n<1||n>5000||n<particles.length)throw Error('Нужен целый лимит 1…5000 не меньше числа живых частиц');
 particleCapacity98=n;
 for(const pool of [simplePool98,particlePool44])if(pool.length>n)pool.length=n;
 return n;
});
function removeEffect98(effect){
 let write=0;
 for(const p of particles){if(p.effect44===effect)recycleParticle44(p);else particles[write++]=p}
 particles.length=write;
}
function recycleParticle44(p){if(p.effect44){p.effect44.live--;p.effect44=null;
 if(particlePool44.length<particleCapacity98)particlePool44.push(p)}
 else if(simplePool98.length<particleCapacity98)simplePool98.push(p);}
function particleEmitter44(name,definition,x,y,z,parent=null){
 const entry=typeof definition==='string'?(projectExtra10.particleEffects||[]).find(r=>r.name===definition)?.config:definition;
 if(!entry)throw Error('Нет эффекта «'+definition+'»');
 const q=particleConfig44(entry,{get:resolveAsset30});
 const origin=[num(x),num(y),num(z)],attachment=parent===null?null:obj(parent),previous=particleGroups44.get(name);
 if(!previous&&particleGroups44.size>=24)throw Error('До 24 расширенных источников частиц');
 if(previous){previous.active=false;removeEffect98(previous);}
 const axis=unit44(q.направление),a=unit44(crossParticle44(Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],axis)),b=crossParticle44(axis,a);
 const effect={q,axis,a,b,seed:q.зерно,name,origin,parent:attachment,carry:0,total:0,live:0,active:true,collisions:0,clipped:0,color:q.цвет.map(([t,s])=>[t,[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))])};
 particleGroups44.set(name,effect);spawnParticles44(effect,q.всплеск);return name;
}
function effectPose44(e){
 if(e.parent&&objects.get(e.parent.имя)!==e.parent){
  e.active=false;const last=e.pose44||{origin:[e.parent.х,e.parent.у,e.parent.з],axes:LiterSpatial18.basis(e.parent)};
  for(const p of particles)if(p.effect44===e&&p.local44){p.position44=particleWorld44(p.position44,last);p.velocity44=apply30(last.axes,p.velocity44);p.local44=false}
  e.parent=null;
 }
 const o=e.parent;
 return o?{origin:[o.х,o.у,o.з],axes:LiterSpatial18.basis(o)}:{origin:[0,0,0],axes:[[1,0,0],[0,1,0],[0,0,1]]};
}
function particleWorld44(v,pose){const d=apply30(pose.axes,v);return d.map((n,i)=>n+pose.origin[i])}
function spawnParticles44(e,count){
 const q=e.q,pose=effectPose44(e),rng=()=>random44(e),cap=Math.min(q.лимит-e.live,particleCapacity98-particles.length);
 const amount=Math.max(0,Math.min(cap,count));e.clipped+=count-amount;
 for(let i=0;i<amount;i++){
  let p=[0,0,0];
  if(q.форма==='коробка')p=q.область.map(v=>(rng()-.5)*v);
  if(q.форма==='сфера'){
   const z=rng()*2-1,angle=rng()*Math.PI*2,r=Math.cbrt(rng())*.5,s=Math.sqrt(1-z*z);
   p=[Math.cos(angle)*s*r,z*r,Math.sin(angle)*s*r].map((n,k)=>n*q.область[k]);
  }else if(q.форма==='диск'){
   const angle=rng()*Math.PI*2,r=Math.sqrt(rng())*.5;p=[Math.cos(angle)*r*q.область[0],0,Math.sin(angle)*r*q.область[2]];
  }
  p=p.map((v,k)=>v+e.origin[k]);
  const cos=1-rng()*(1-Math.cos(rad(q.конус))),sin=Math.sqrt(Math.max(0,1-cos*cos)),a=rng()*Math.PI*2;
  const speed=q.скорость*(1+(rng()*2-1)*q.разброс_скорости),v=e.axis.map((n,k)=>(n*cos+e.a[k]*sin*Math.cos(a)+e.b[k]*sin*Math.sin(a))*speed);
  const life=Math.max(.05,q.жизнь*(1+(rng()*2-1)*q.разброс_жизни));
  const part=particlePool44.pop()||{},local=q.локально&&e.parent!==null;
  Object.assign(part,{имя:'',тип:q.геометрия==='плоскость'?'частица':'куб',х:0,у:0,з:0,ширина:q.размер,высота:q.размер,глубина:q.размер,цвет:q.цвет[0][1],поворот:0,наклон:0,крен:0,текстура:0,видимый:true,прозрачность:1,life,max:life,effect44:e,position44:local?p:particleWorld44(p,pose),velocity44:local?v:apply30(pose.axes,v),local44:local,spin44:q.вращение+(rng()*2-1)*q.разброс_вращения,blend44:q.наложение==='сложение',particleTexture44:q.текстуры.length>0,изображение:q.текстуры[0]||'',свечение:1});
  updateAppearance44(part,0,pose);particles.push(part);e.live++;e.total++;
 }
}
function updateAppearance44(p,t,pose){
 const e=p.effect44,q=e.q,pos=p.local44?particleWorld44(p.position44,pose):p.position44;
 [p.х,p.у,p.з]=pos;p.ширина=p.высота=p.глубина=q.размер*sampleParticle44(q.масштаб,t);p.прозрачность=sampleParticle44(q.альфа,t);
 let j=1;while(j<e.color.length-1&&e.color[j][0]<t)j++;
 const [a,ca]=e.color[j-1],[b,cb]=e.color[j],w=(t-a)/(b-a);
 p.цвет='#'+ca.map((v,k)=>Math.round(v+(cb[k]-v)*w).toString(16).padStart(2,'0')).join('');
 if(q.текстуры.length)p.изображение=q.текстуры[Math.floor((1-p.life/p.max)*p.max*q.кадры)%q.текстуры.length];
 p.поворот=0;p.наклон=0;p.крен=p.spin44;
}
function tickParticle44(p,dt,pose){
 const e=p.effect44,q=e.q,t=1-p.life/p.max,velocity=p.velocity44,pos=p.position44,oldWorld=[p.х,p.у,p.з];
 const damping=Math.exp(-q.сопротивление*dt);
 for(let i=0;i<3;i++)velocity[i]*=damping;
 velocity[1]-=q.гравитация*dt;
 const speed=sampleParticle44(q.ускорение,t);
 for(let i=0;i<3;i++)pos[i]+=velocity[i]*speed*dt;
 if(q.столкновения){
  const next=p.local44?particleWorld44(pos,pose):pos;
  const shift=next.map((v,i)=>v-oldWorld[i]),length=Math.hypot(...shift);
  if(length>1e-6){
   const hit=api.луч_точный(oldWorld,shift,length,{игнорировать:e.parent?[e.parent]:[]});
   if(hit){
    const normal=[hit.нормаль.х,hit.нормаль.у,hit.нормаль.з],dir=unit44(shift);if(dot30(normal,dir)>0)for(let i=0;i<3;i++)normal[i]*=-1;
    const point=[hit.точка.х,hit.точка.у,hit.точка.з].map((v,k)=>v+normal[k]*.001),worldVelocity=p.local44?apply30(pose.axes,velocity):velocity;
    const reflected=worldVelocity.map((v,k)=>v-(1+q.упругость)*Math.min(0,dot30(worldVelocity,normal))*normal[k]);
    const current=point.map((v,k)=>v-pose.origin[k]);p.position44=p.local44?pose.axes.map(a=>dot30(a,current)):point;
    p.velocity44=p.local44?pose.axes.map(a=>dot30(a,reflected)):reflected;e.collisions++;
   }
  }
 }
 p.spin44+=q.угловая_скорость*dt;updateAppearance44(p,t,pose);
}
function updateParticleGroups44(dt){
 for(const e of particleGroups44.values()){
  const pose=effectPose44(e);
  if(e.active){e.carry+=dt*e.q.поток;const n=Math.floor(e.carry);e.carry-=n;spawnParticles44(e,n)}
  e.pose44=pose;
 }
}
add('эффект_частиц','эффект_частиц(имя, ресурс_или_словарь, х, у, з, родитель?)','Запустить расширенный эффект; координаты относительно родителя при его наличии. Словарь параметров соответствует редактору частиц.',(n,q,x=0,y=0,z=0,parent=null)=>particleEmitter44(String(n),q,x,y,z,parent));
add('всплеск_эффекта','всплеск_эффекта(имя, количество)','Дополнительный выброс существующего источника в пределах общего бюджета и лимита эффекта.',(name,n)=>{const e=particleGroups44.get(String(name));if(!e)throw Error('Нет источника');spawnParticles44(e,Math.round(clamp(num(n),0,360)))});
add('снимок_эффекта','снимок_эффекта(имя)','Снимок живых частиц: мировые координаты, размер, цвет, прозрачность, оставшееся время.',name=>{
 const e=particleGroups44.get(String(name));if(!e)throw Error('Нет источника');
 return particles.filter(p=>p.effect44===e).map(p=>({позиция:[p.х,p.у,p.з],размер:p.ширина,цвет:p.цвет,альфа:p.прозрачность,жизнь:p.life,текстура:p.изображение||null}));
});
add('состояние_эффекта','состояние_эффекта(имя)','Статистика источника: активен, живые, создано, столкновения, пропущено.',name=>{const e=particleGroups44.get(String(name));if(!e)throw Error('Нет источника');return {активен:e.active,живые:e.live,создано:e.total,столкновения:e.collisions,пропущено:e.clipped}});
add('удалить_эффект','удалить_эффект(имя)','Удалить источник и его частицы немедленно.',name=>{name=String(name);const e=particleGroups44.get(name);if(!e)return false;removeEffect98(e);return particleGroups44.delete(name)});
add('пауза_эффекта','пауза_эффекта(имя, да/нет)','Остановить/продолжить эмиссию; уже созданные частицы продолжают жизнь.',(n,v=true)=>{const e=particleGroups44.get(String(n));if(!e)throw Error('Нет источника');e.active=!v});


function spawn(e,n){for(let i=0;i<n&&particles.length<particleCapacity98;i++){let a=Math.random()*Math.PI*2,r=Math.random()*e.speed,life=e.life*(.7+Math.random()*.6),sz=e.size;const part=simplePool98.pop()||{simpleParticle98:true};Object.assign(part,{имя:'',тип:'куб',х:e.х,у:e.у,з:e.з,ширина:sz,высота:sz,глубина:sz,цвет:e.color,поворот:Math.random()*180,наклон:0,крен:0,текстура:0,видимый:true,прозрачность:1,life,max:life,vx:Math.cos(a)*r,vy:e.speed*(.4+Math.random()),vz:Math.sin(a)*r,gravity:e.gravity});particles.push(part)}}
function emitter(x,y,z,c,speed,life,size,g){color(c);return {х:num(x),у:num(y),з:num(z),color:c,speed:Math.max(0,num(speed)),life:clamp(num(life),.05,30),size:clamp(num(size),.01,5),gravity:num(g)}}
add('частицы','частицы(имя, х, у, з, цвет, в_секунду, скорость, жизнь, размер, гравитация)','Постоянный источник частиц. Гравитация отрицательная — вверх.',(n,x,y,z,c='#ffaa44',rate=20,speed=1,life=1,size=.08,g=1)=>{n=String(n);if(!emitters.has(n)&&emitters.size>=24)throw Error('До 24 источников частиц');let e=Object.assign(emitter(x,y,z,c,speed,life,size,g),{rate:clamp(num(rate),0,120),carry:0});emitters.set(n,e);return e});
add('всплеск','всплеск(х, у, з, цвет, количество, скорость, жизнь, размер, гравитация)','Одноразовый выброс в пределах текущей ёмкости частиц.',(x,y,z,c='#ffaa44',n=30,speed=2,life=1,size=.08,g=3)=>spawn(emitter(x,y,z,c,speed,life,size,g),clamp(Math.round(num(n)),0,particleCapacity98)));
add('стоп_частицы','стоп_частицы(имя)','Остановить источник; существующие частицы исчезнут сами.',n=>{const name=String(n),e=particleGroups44.get(name);if(e)e.active=false;return emitters.delete(name)||!!e});
add('вспышка','вспышка(цвет, секунды, сила)','Цветная экранная вспышка с затуханием.',(c='#ffffff',t=.5,a=.8)=>{color(c);flash={c,t:Math.max(.01,num(t)),start:elapsed,a:clamp(num(a),0,1)}});
add('экран','экран(яркость, контраст, насыщенность)','Экранные эффекты: 1 — обычное значение.',(b=1,c=1,s=1)=>canvas.style.filter=`brightness(${clamp(num(b),0,4)}) contrast(${clamp(num(c),0,4)}) saturate(${clamp(num(s),0,4)})`);
function effects(dt){for(let [o,map] of tracks){if(objects.get(o.имя)!==o){tracks.delete(o);continue}for(let [k,a] of map){let ks=a.keys,end=ks.at(-1)[0],t=elapsed-a.start;if(a.loop)t%=end;else if(t>=end){o[k]=ks.at(-1)[1];map.delete(k);continue}let i=1;while(i<ks.length-1&&ks[i][0]<t)i++;let [x,y]=ks[i-1],[X,Y]=ks[i],u=clamp((t-x)/(X-x),0,1);if(a.smooth)u=u*u*(3-2*u);o[k]=y+(Y-y)*u}if(!map.size){tracks.delete(o);pressed.add('анимация_конец:'+o.имя)}}for(let e of emitters.values()){e.carry+=e.rate*dt;let n=Math.floor(e.carry);e.carry-=n;spawn(e,n)}updateParticleGroups44(dt);
 let write=0;
 for(const p of particles){
  p.life-=dt;
  if(p.life<=0){recycleParticle44(p);continue}
  particles[write++]=p;
  if(p.effect44){tickParticle44(p,dt,p.effect44.pose44);continue}p.х+=p.vx*dt;p.у+=p.vy*dt;p.з+=p.vz*dt;p.vy-=p.gravity*dt;p.прозрачность=clamp(p.life/p.max,0,1)}
 particles.length=write;
}
// Shared by the CPU and WebGL walks of one camera. Refresh after target
// resize and camera effects. Never share between viewports or frames.
let view92;
function prepareView92(){
 const a=rad(cam.поворот||0),b=rad(cam.наклон||0),h=Math.tan(rad(cam.обзор)/2);
 const aspect=canvas.width/Math.max(1,canvas.height),w=h*aspect;
 const half=cull&&!options.projection45?Math.atan(h*Math.hypot(1,canvas.clientWidth/Math.max(1,canvas.clientHeight))):0;
 view92={ca:Math.cos(a),sa:Math.sin(a),cb:Math.cos(b),sb:Math.sin(b),aspect,w,h,half,rw:Math.hypot(1,w),rh:Math.hypot(1,h)};
}
function frustum20(o,m){if(options.projection45)return visible(o);let box=LiterSpatial18.obb(o,m),r=Math.hypot(...box.half)+.02,dx=box.center[0]-cam.х,dy=box.center[1]-cam.у,dz=box.center[2]-cam.з;
 const {ca,sa,cb,sb,aspect,h,w,rw,rh}=view92;
 const x=dx*ca-dz*sa,z0=dx*sa+dz*ca,y=dy*cb-z0*sb,z=dy*sb+z0*cb;
 if(z+r<.05||z-r>(cpu||options.ortho?120:100.05))return false;if(options.ortho)return Math.abs(x)<=options.ortho*aspect/2+r&&Math.abs(y)<=options.ortho/2+r;return Math.abs(x)<=z*w+r*rw&&Math.abs(y)<=z*h+r*rh}
function renderCandidate69(o,m){renderCounts20.triangles+=m.count/3;const inView=frustum20(o,m);if(belongsToRender41(o)){renderCounts20.objects++;if(inView)renderCounts20.visible++}if(frustumEnabled69&&!inView){renderCounts20.culled++;return false}renderCounts20.submittedTriangles+=m.count/3;return true}
function renderCPU(w,h){const pointLights=lightIndex98();let bg=color(world.фон);const rgb=c=>`rgb(${c.map(v=>Math.round(clamp(v,0,1)*255)).join(',')})`;cpu.fillStyle=rgb(bg);if(options.transparent)cpu.clearRect(0,0,w,h);else cpu.fillRect(0,0,w,h);let ca=rad(cam.поворот),cb=rad(cam.наклон),cs=Math.cos(ca),sn=Math.sin(ca),cp=Math.cos(cb),sp=Math.sin(cb),f=h/(2*Math.tan(rad(cam.обзор)/2)),faces=[];function rotate(v,a,b,c){let [x,y,z]=v,co=Math.cos(a),si=Math.sin(a);[y,z]=[co*y-si*z,si*y+co*z];co=Math.cos(b);si=Math.sin(b);[x,z]=[co*x+si*z,-si*x+co*z];co=Math.cos(c);si=Math.sin(c);[x,y]=[co*x-si*y,si*x+co*y];return [x,y,z]}function view(v,o){let [x,y,z]=rotate([v[0]*o.ширина,v[1]*o.высота,v[2]*o.глубина],rad(o.наклон),rad(o.поворот),rad(o.крен));x+=o.х-cam.х;y+=o.у-cam.у;z+=o.з-cam.з;if(options.projection45){const v=[x,y,z],p=options.projection45;return [dot30(v,p.right),dot30(v,p.up),dot30(v,p.forward)]}
 [x,z]=[cs*x-sn*z,sn*x+cs*z];[y,z]=[cp*y-sp*z,sp*y+cp*z];return [x,y,z]}function clip(v){let q=[],near=options.projection45?.near??.06;for(let i=0;i<v.length;i++){let a=v[i],b=v[(i+1)%v.length],aa=a[2]>=near,bb=b[2]>=near;if(aa)q.push(a);if(aa!==bb){let t=(near-a[2])/(b[2]-a[2]);q.push(a.map((x,j)=>x+(b[j]-x)*t))}}return q}function project(v){if(options.projection45){const s=options.projection45.scale;return [(1+s[0]*v[0]/v[2]+s[2])*w/2,(1-s[1]*v[1]/v[2]-s[3])*h/2]}let j=Math.max(1,world.дрожь);let scale=options.ortho?h/options.ortho:f/v[2];let x=w/2+v[0]*scale,y=h/2-v[1]*scale;return world.дрожь?[Math.round(x/j)*j,Math.round(y/j)*j]:[x,y]}
for(let o of renderObjects41()){if(!visible(o))continue;o=particleView44(o);let m=renderMesh49(o);if(!renderCandidate69(o,m))continue;let base=color(o.splat49?'#ffffff':o.цвет),a=m.data,frame=screen41(o),baseImage=frame?.image||(o.изображение?asset(o.изображение,"image").image:null),shadowList=shadowPower09&&sun?shadowBlockers09(o):[];for(let i=0;i<a.length;i+=24){const slot=m.faceSlots?.[i/24],faceBase=slot?color(slot.color).map((v,k)=>v*base[k]):base,img=!frame&&slot?.texture?asset(slot.texture,'image').image:baseImage;let vs=[0,8,16].map(k=>a.slice(i+k,i+k+3));let n=rotate(a.slice(i+3,i+6).map((v,k)=>v/[o.ширина,o.высота,o.глубина][k]),rad(o.наклон),rad(o.поворот),rad(o.крен)),shade=.38+.62*Math.max(0,(-.4*n[0]+.9*n[1]-.6*n[2])/(Math.hypot(...n)*1.153||1));let light=1+(shade-1)*world.свет;let mid=rotate(vs[0].map((v,k)=>(v+vs[1][k]+vs[2][k])/3*[o.ширина,o.высота,o.глубина][k]),rad(o.наклон),rad(o.поворот),rad(o.крен)).map((v,k)=>v+[o.х,o.у,o.з][k]);let lighting=custom()?lightAt(mid,n,pointLights):[light,light,light];let mat=materials09.get(o),shadow=sun&&shadowPower09?shadowCPU09(o,mid,shadowList)*Math.max(0,vec(...n).reduce((s,v,i)=>s+v*sun.dir[i],0)):0;lighting=lighting.map((v,k)=>Math.max(0,v-(sun?.c[k]||0)*shadow)+(o.свечение??mat?.emission??0));let extent=Math.max(o.ширина,o.высота,o.глубина);let sub=m===cube?Math.min(12,Math.max(1,Math.ceil(extent/2),(o.текстура||img)?4:1)):1;let uv=[0,8,16].map(k=>a.slice(i+k+6,i+k+8));const mix=(u,v)=>[...vs[0].map((p,k)=>p+(vs[1][k]-p)*u+(vs[2][k]-p)*v),...uv[0].map((p,k)=>p+(uv[1][k]-p)*u+(uv[2][k]-p)*v)];function face(p,q,r,g){let pp=clip([p,q,r].map(v=>[...view(v,o),v[3],v[4]]));if(pp.length<3)return;let z=pp.reduce((s,v)=>s+v[2],0)/pp.length;if(z>(options.projection45?.far??120))return;let fz=1-Math.exp(-z*world.туман),c=faceBase.map((v,k)=>v*lighting[k]*g*(1-fz)+bg[k]*fz);renderCounts20.cpuTriangles+=pp.length-2;faces.push({p:pp.map(project),uv:pp.map(v=>[v[3],v[4]]),img:o.effect44&&img?textureParticle44(img,c):img,particle:!!o.effect44,blend:o.blend44,light:light*g*(1-fz),z,c:rgb(c),a:clamp(o.прозрачность,0,1)})}for(let u=0;u<sub;u++)for(let v=0;v<sub-u;v++){let g=o.текстура===1?(u+v)%2?.6:1:o.текстура===2?(u%3===0?.55:.95):o.текстура===3?.75+.25*((u*17+v*13+i)%11)/10:1;face(mix(u/sub,v/sub),mix((u+1)/sub,v/sub),mix(u/sub,(v+1)/sub),g);if(u+v<sub-1)face(mix((u+1)/sub,v/sub),mix((u+1)/sub,(v+1)/sub),mix(u/sub,(v+1)/sub),g)}}}faces.sort((a,b)=>b.z-a.z);for(let t of faces){cpu.globalCompositeOperation=t.blend?'lighter':'source-over';cpu.globalAlpha=t.a;cpu.fillStyle=t.c;cpu.strokeStyle=t.c;cpu.lineWidth=.5;cpu.beginPath();cpu.moveTo(...t.p[0]);for(let p of t.p.slice(1))cpu.lineTo(...p);cpu.closePath();if(!t.img)cpu.fill();if(t.img){for(let j=1;j<t.p.length-1;j++){let p=[t.p[0],t.p[j],t.p[j+1]],u=[t.uv[0],t.uv[j],t.uv[j+1]].map(v=>[v[0]*t.img.width,(1-v[1])*t.img.height]);let [a,b,c]=u,[A,B,C]=p,dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;if(Math.abs(det)<1e-8)continue;let X=B[0]-A[0],Y=B[1]-A[1],U=C[0]-A[0],V=C[1]-A[1],m=(X*ey-U*dy)/det,n=(Y*ey-V*dy)/det,k=(U*dx-X*ex)/det,l=(V*dx-Y*ex)/det;cpu.save();clipTextureTriangle12(cpu,[A,B,C],t.a===1);cpu.transform(m,n,k,l,A[0]-m*a[0]-k*a[1],A[1]-n*a[0]-l*a[1]);cpu.imageSmoothingEnabled=false;cpu.drawImage(t.img,0,0);cpu.restore();if(t.particle)continue;cpu.save();clipTextureTriangle12(cpu,[A,B,C],t.a===1);cpu.globalCompositeOperation="multiply";cpu.fillStyle=t.c;cpu.fillRect(0,0,w,h);cpu.restore()}}else if(t.a===1&&!t.particle)cpu.stroke()}cpu.globalAlpha=1;cpu.globalCompositeOperation='source-over'}
function renderBase(){
 if(!gpuTimer37.enabled) return drawBase37();
 const query=gpuTimer37.begin();
 try { return drawBase37(); } finally { gpuTimer37.end(query); }
}
function drawBase37(){
 if(!options.source41)return drawScene41();
 borrowedAssets41=new Set();
 try{return drawScene41()}finally{pruneWorldView41(options.source41,borrowedAssets41);borrowedAssets41=null}
}
function drawScene41(){renderCounts20={objects:0,visible:0,triangles:0,drawCalls:0,cpuTriangles:0,instances:0,culled:0,submittedTriangles:0,lightTests:0};let w=options.targetSize41?.width||world.пиксели,h=options.targetSize41?.height||Math.max(1,Math.round(w*canvas.clientHeight/Math.max(1,canvas.clientWidth)));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}prepareView92();if(cpu){renderCPU(w,h)}else{gl.viewport(0,0,w,h);let c=color(world.фон);if(options.transparent)gl.clearColor(0,0,0,0);else gl.clearColor(...c,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.uniform3f(u.cam,cam.х,cam.у,cam.з);gl.uniform2f(u.angle,rad(cam.поворот),rad(cam.наклон));gl.uniform2f(u.res,w,h);gl.uniform1f(u.fov,rad(cam.обзор));gl.uniform1f(u.ortho,options.ortho||0);const projection=options.projection45;gl.uniform1f(u.planarActive,projection?1:0);
 if(projection){gl.uniform3fv(u.planarRight,projection.right);gl.uniform3fv(u.planarUp,projection.up);gl.uniform3fv(u.planarForward,projection.forward);gl.uniform4fv(u.planarScale,projection.scale);gl.uniform2fv(u.planarDepth,projection.depth)}
 gl.uniform1f(u.jitter,world.дрожь);gl.uniform3fv(u.fogcolor,c);gl.uniform1f(u.fog,world.туман);gl.uniform1f(u.light,world.свет);gl.uniform1f(u.customLight,custom()?1:0);gl.uniform3fv(u.ambient,ambient||[.25,.25,.25]);gl.uniform3fv(u.sunDir,sun?.dir||[0,1,0]);gl.uniform3fv(u.sunColor,sun?.c||[0,0,0]);const lightList76=lightIndex98();
 function draw(o,prepared=false,preparedMesh=null){if(o.effect44)o=particleView44(o);let m=preparedMesh||renderMesh49(o);if(!prepared&&!renderCandidate69(o,m))return;let lp=[],lc=[],cones=[];let sc=[],sh=[];if(sun&&shadowPower09)for(let b of shadowBlockers09(o)){sc.push(b.х,b.у,b.з,rad(b.поворот||0));sh.push(b.ширина/2,b.высота/2,b.глубина/2,1)}while(sc.length<24){sc.push(0,0,0,0);sh.push(0,0,0,0)}gl.uniform4fv(u.shadowCenter,sc);gl.uniform4fv(u.shadowHalf,sh);gl.uniform1f(u.shadowStrength,sun?shadowPower09:0);gl.uniform1f(u.emission,o.свечение??materials09.get(o)?.emission??0);for(let {l,rgb} of nearestLights092(o,lightList76(o.х,o.з,Math.hypot(o.ширина,o.высота,o.глубина)/2))){lp.push(l.х,l.у,l.з,l.радиус);lc.push(...rgb);cones.push(...(l.cone||[0,0,1,-2]))}while(lp.length<16){lp.push(0,0,0,0);lc.push(0,0,0);cones.push(0,0,1,-2)}gl.uniform4fv(u.lampPos,lp);gl.uniform3fv(u.lampColor,lc);gl.uniform4fv(u.lampCone,cones);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);at.forEach((v,i)=>{gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,i===2?2:3,gl.FLOAT,false,32,i*12)});gl.uniform3f(u.pos,o.х,o.у,o.з);gl.uniform3f(u.scale,Math.max(.001,o.ширина),Math.max(.001,o.высота),Math.max(.001,o.глубина));gl.uniform3f(u.rot,rad(o.наклон),rad(o.поворот),rad(o.крен));gl.uniform1f(u.pattern,o.текстура);const frame41=screen41(o),baseColor=color(o.splat49?'#ffffff':o.цвет);
 gl.uniform1f(u.alpha,clamp(o.прозрачность,0,1));
 for(const range of m.ranges||[{first:0,count:m.count,slot:null}]){
  const slot=range.slot,texture=slot?.texture||o.изображение,tint=slot?color(slot.color).map((v,i)=>v*baseColor[i]):baseColor;
  gl.uniform3fv(u.color,tint);gl.uniform1f(u.hasImage,frame41||texture?1:0);gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,frame41?textureFrame41(frame41):texture?getTexture(texture):whiteTexture);gl.uniform1i(u.image,0);
  if(m.indexBuffer){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.indexBuffer);gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.first*2)}
  else gl.drawArrays(gl.TRIANGLES,range.first,range.count);renderCounts20.drawCalls++;
 }}gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(u.instanced,0);let transparent=[],batch21=[],batchMesh21=null;const flush21=()=>{if(batch21.length)drawInstances21(batch21,batchMesh21,draw);batch21=[];batchMesh21=null};for(let o of renderObjects41()){if(o.прозрачность<1||o.effect44){transparent.push(o);continue}if(!visible(o))continue;if(eligibleInstance21(o)){let m=getMesh(o);if(batchMesh21&&m!==batchMesh21)flush21();batchMesh21=m;batch21.push(o)}else{flush21();draw(o)}}flush21();gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);if(transparent.length>1){
 // Match the depth used by the projection and the CPU renderer. Distance
 // to an object's centre changes when it moves parallel to the screen.
 const yaw=rad(cam.поворот),pitch=rad(cam.наклон),cp=Math.cos(pitch);
 const [fx,fy,fz]=projection?.forward||[Math.sin(yaw)*cp,Math.sin(pitch),Math.cos(yaw)*cp];
 transparent.sort((a,b)=>(b.х-a.х)*fx+(b.у-a.у)*fy+(b.з-a.з)*fz);
}
// Only adjacent particles in the sorted stream can share a draw. Flush on
// blend mode, mesh, emission or a textured / individually lit neighbour.
let run98=[],mesh98=null,add98=false,emission98=0;
function flush98(){
 if(!run98.length)return;
 gl.blendFunc(gl.SRC_ALPHA,add98?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
 drawInstances21(run98,mesh98,draw,emission98);
 run98=[];
}
for(let o of transparent){
 if(!visible(o))continue;
 if(instanceEnabled21&&instancing21&&!lights.size&&!(sun&&shadowPower09)&&
    (o.effect44||o.simpleParticle98)&&!o.изображение&&!o.текстура){
  const item=o.effect44?particleView44(o):o,mesh=renderMesh49(item);
  if(!mesh.indexBuffer){
   const add=!!o.blend44,emission=o.свечение??0;
   if(mesh98!==mesh||add98!==add||emission98!==emission)flush98();
   mesh98=mesh;add98=add;emission98=emission;
   run98.push(item);continue;
  }
 }
 flush98();gl.blendFunc(gl.SRC_ALPHA,o.blend44?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);draw(o);
}
flush98();
gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);}hud.replaceChildren();if(flash){let a=1-(elapsed-flash.start)/flash.t;if(a>0){let e=document.createElement("div");e.style.cssText=`position:absolute;inset:0;background:rgb(${color(flash.c).map(v=>Math.round(v*255)).join(",")});opacity:${a*flash.a};pointer-events:none`;hud.append(e)}else flash=null}for(let l of labels.values()){let e=document.createElement('span');e.textContent=l.t;e.style.cssText=`position:absolute;left:${clamp(+l.x,0,100)}%;top:${clamp(+l.y,0,100)}%;font-size:${clamp(+l.s,8,90)}px;color:${/^#[0-9a-f]{6}$/i.test(l.c)?l.c:'#ffffff'};white-space:pre-wrap;text-shadow:1px 2px #000;`;hud.append(e)}}
const movementAreas29=new WeakMap();
function playerFloor29(x,z,ceiling,p,floor=groundAt(x,z,ceiling),contact=null) {
 // Test the footprint at the current feet, not the legacy terrain step
 // allowance. Otherwise a low ledge can pull the player up from below.
 for(const o of candidates22(x-p.r,z-p.r,x+p.r,z+p.r)){
  if(!o.твердый||o.тип==='местность'||!layerMatch09(cam,o))continue;
  const slice=supportSlice87(o,x,z,p.r,ceiling);
  if(slice.floor>floor){
   floor=slice.floor;
   if(contact)contact.grade=slice.grade;
  }else if(contact&&slice.floor===floor)contact.grade=Math.min(contact.grade,slice.grade);
 }
 return floor;
}
function movementArea29(p){
 const torso=cam.у-p.h*.5;
 let water=null;
 for(const o of candidates22(cam.х,cam.з,cam.х,cam.з)){
  const mode=movementAreas29.get(o);
  if(!mode||Math.abs(torso-o.у)>o.высота/2||!horizontal092(o,cam.х,cam.з,0)||!layerMatch09(cam,o))continue;
  if(mode==='лестница')return mode;
  water=mode;
 }
 return water;
}
function posture29(p){
 const cfg=p.traversal;
 const wanted=cfg.pose==='присед'||(cfg.pose==='авто'&&!movementArea29(p)&&actionDown09('присесть'));
 const height=wanted?cfg.low:cfg.standing;
 if(p.h!==height){
  const feet=cam.у-p.h;
  if(height<p.h||!coll(cam.х,feet+height,cam.з,p.r,height-1e-7)){
   cam.у=feet+height;p.h=height;
  }
 }
 cfg.crouched=p.h<cfg.standing;
 cfg.area=movementArea29(p);
}
function walk29(p,x,z){
 const feet=cam.у-p.h,step=p.ground?(p.step??.45):0;
 const contact={grade:Infinity},floor=playerFloor29(x,z,feet+step+1e-7,p,undefined,contact);
 let rise=Math.max(0,floor-feet);
 if(p.ground&&!p.traversal.area){
  if(Number.isFinite(contact.grade)&&contact.grade>1e-8){
   if(rise>1e-7&&contact.grade>Math.tan(rad(p.traversal.slope))+1e-7)return;
   if(floor<feet&&feet-floor<=step+1e-7)rise=floor-feet;
  }
  for(const terrain of candidates22(x,z,x,z)){
   if(terrain.тип!=='местность'||!terrain.твердый)continue;
   const h=heightAt(terrain,x,z),prev=heightAt(terrain,cam.х,cam.з);
   if(h===null||prev===null||Math.abs(h-floor)>1e-6||Math.abs(prev-feet)>1e-5)continue;
   const limit=Math.tan(rad(p.traversal.slope));
   // Each terrain cell consists of two planar triangles. Use the actual face
   // gradients, so diagonal slopes obey the same angle limit as axial slopes.
   const nx=terrain.столбцы,nz=terrain.ряды;
   const tx=((x-terrain.х)/terrain.ширина+.5)*nx,tz=((z-terrain.з)/terrain.глубина+.5)*nz;
   const i=Math.min(nx-1,Math.floor(tx)),j=Math.min(nz-1,Math.floor(tz)),at=(a,b)=>terrain.вершины[b*(nx+1)+a]*terrain.высота;
   const A=at(i,j),B=at(i+1,j),C=at(i+1,j+1),D=at(i,j+1),upper=tx-i>tz-j;
   const grade=Math.hypot((upper?B-A:C-D)*nx/terrain.ширина,(upper?C-B:D-A)*nz/terrain.глубина);
   if(h>prev+1e-7&&grade>limit+1e-7)return;
   if(h<prev&&grade<=limit+1e-7&&feet-floor<=step+1e-7)rise=floor-feet;
  }
 }
 // Heightfields do not participate in the box collider test.
 for(const o of candidates22(x,z,x,z))if(o.тип==='местность'&&o.твердый){
  const h=heightAt(o,x,z);if(h!==null&&h>feet+step+1e-7)return;
 }
 const head=cam.у+rise;
 if(!coll(x,head,z,p.r,p.h-1e-7)){
  cam.х=x;cam.з=z;cam.у=head;
 }
}
function verticalArea29(p,dt,forward){
 const cfg=p.traversal,ladder=cfg.area==='лестница';
 const up=actionDown09('подъём'),down=actionDown09('спуск');
 const command=up||down?Number(up)-Number(down):(ladder?forward:0);
 const speed=command*(ladder?cfg.climb:cfg.swim);
 const fraction=ladder?1:1-Math.exp(-8*dt);
 p.v+=(speed-p.v)*fraction;p.ground=false;
 const dy=p.v*dt,n=Math.max(1,Math.ceil(Math.abs(dy)/.1));
 for(let i=0;i<n;i++){
  const next=cam.у+dy/n;
  if(coll(cam.х,next,cam.з,p.r,p.h-1e-7)||next-p.h<groundAt(cam.х,cam.з,cam.у)){
   p.v=0;break;
  }
  cam.у=next;
 }
}
add('проходимость','проходимость(высота приседа, скорость приседа, угол склона, скорость плавания, скорость лазания)','Настроить расширенный контроллер игрока. Ступень задаётся командой движение.',(low=.9,factor=.5,slope=45,swim=2,climb=2)=>{
 if(!player)throw Error('Сначала создайте игрока');
 const standing=player.traversal?.standing??player.h;
 [low,factor,slope,swim,climb]=[low,factor,slope,swim,climb].map(num);
 if(low<=0||low>standing||factor<=0||factor>1||slope<0||slope>=90||swim<=0||swim>100||climb<=0||climb>100)throw Error('Недопустимые параметры проходимости');
 player.traversal={low,factor,slope,swim,climb,standing,pose:'авто',area:null,crouched:player.h<standing};
});
add('поза_игрока','поза_игрока(режим)','Задать авто, стоя или присед. Встать под препятствием можно только после выхода.',(mode='авто')=>{
 if(!player?.traversal)throw Error('Сначала настройте проходимость');
 if(!['авто','стоя','присед'].includes(mode))throw Error('Режим позы: авто, стоя, присед');
 player.traversal.pose=mode;posture29(player);return player.traversal.crouched?'присед':'стоя';
});
add('область_движения','область_движения(зона, режим)','Назначить созданной зоне режим вода, лестница или нет.',(zone,mode)=>{
 zone=obj(zone);if(!zones09.has(zone))throw Error('Нужна зона игрока');
 if(!['вода','лестница','нет'].includes(mode))throw Error('Режим области: вода, лестница, нет');
 if(mode==='нет')movementAreas29.delete(zone);else movementAreas29.set(zone,mode);return zone;
});
add('состояние_игрока','состояние_игрока()','Высота, радиус, положение стоп, поза, среда и вертикальная скорость.',()=>{
 if(!player)throw Error('Сначала создайте игрока');
 return {высота:player.h,радиус:player.r,стопы:cam.у-player.h,присел:!!player.traversal?.crouched,
  среда:player.traversal?.area??(player.ground?'земля':'воздух'),на_земле:player.ground,вертикальная_скорость:player.v};
});
// The cap limits work, never the denominator of a displacement. Keep the
// existing sampling for ordinary motion. For a spike, stride stays at most
// one radius. At 100 speed x 10 sprint x .25 s even r=.05 fits 5000 steps.
function horizontal105(p,dx,dz,walk){
 const travel=Math.hypot(dx,dz);
 if(!Number.isFinite(travel))throw Error('Неверное перемещение игрока');
 const stride=Math.min(p.r,Math.max(.05,p.r/2,travel/2048));
 const steps=Math.max(1,Math.ceil(travel/stride));
 const sx=dx/steps,sz=dz/steps;
 for(let i=0;i<Math.min(steps,5000);i++){
  const x=cam.х,z=cam.з,y=cam.у;
  if(sx||!i)walk(cam.х+sx,cam.з);
  if(sz||!i)walk(cam.х,cam.з+sz);
  if(cam.х===x&&cam.з===z&&cam.у===y)break;
 }
}
function updatePlayer(dt){elapsed+=dt;let platform=support09();effects(dt);carry09(platform);extraUpdate(dt);if(!player||menu||modalInput33()||cut||player.disabled||links.has(cam)){mouse.x=mouse.y=0;return;}let playerStart20=performance.now(),p=player;if(p.traversal)posture29(p);cam.поворот+=mouse.x*(p.sense??.15);cam.наклон=clamp(cam.наклон-mouse.y*(p.sense??.15),-85,85);mouse.x=mouse.y=0;let a=rad(cam.поворот),f=actionStrength65('вперед')-actionStrength65('назад'),s=actionStrength65('вправо')-actionStrength65('влево'),m=Math.max(1,Math.hypot(f,s)),v=dt*(p.traversal?.area==='вода'?p.traversal.swim:p.traversal?.crouched?p.speed*p.traversal.factor:p.speed*(actionDown09('бег')?(p.run??1.6):1)),dx=(Math.sin(a)*f+Math.cos(a)*s)*v/m,dz=(Math.cos(a)*f-Math.sin(a)*s)*v/m;if(p.accel){let tx=dx/dt,tz=dz/dt,k=1-Math.exp(-dt*(f||s?p.accel:p.brake));p.vx=(p.vx||0)+(tx-(p.vx||0))*k;p.vz=(p.vz||0)+(tz-(p.vz||0))*k;dx=p.vx*dt;dz=p.vz*dt}function walk(x,z){let feet=cam.у-p.h,floor=groundAt(x,z,Infinity,feet+(p.step??.45));if(floor>feet+(p.step??.45))return false;if(p.ground){
 const contact={grade:Infinity},support=playerFloor29(x,z,feet+(p.step??.45)+1e-7,p,floor,contact);
 if(contact.grade>1e-8&&Number.isFinite(contact.grade))floor=support;
}
let y=Math.max(cam.у,floor+p.h);if(coll(x,y,z,p.r,p.h-1e-7))return false;cam.х=x;cam.з=z;if(p.ground&&floor>feet){cam.у=y}return true}if(p.traversal){
 horizontal105(p,dx,dz,(x,z)=>walk29(p,x,z));
 p.traversal.area=movementArea29(p);
 if(p.traversal.area){verticalArea29(p,dt,f);physicsMs20+=performance.now()-playerStart20;return}
}else{
 horizontal105(p,dx,dz,walk);
}if(actionDown09('прыжок',true)&&p.ground){p.v=p.jump??5;p.ground=false}p.v-=(p.gravity??12)*dt;let dy=p.v*dt;const feet=cam.у-p.h;
 let floor=-Infinity;
 if(dy<=0){
  // Sweep from the current feet to their predicted height. Snap to the
  // highest crossed top even when the new position is below a thin slab.
  const ceiling=feet+1e-6;
  const base=groundAt(cam.х,cam.з,p.traversal?ceiling:feet+(p.step??.45)+.01);
  floor=playerFloor29(cam.х,cam.з,ceiling,p,base)
 }
 if(dy>0){
  const next=roof87(cam.х,cam.з,p.r,cam.у,cam.у+dy);
  if(next<cam.у+dy){dy=Math.max(0,next-cam.у);p.v=0}
 }
 if(dy<=0&&feet+dy<=floor){cam.у=floor+p.h;p.ground=true;p.v=0}else if(!coll(cam.х,cam.у+dy,cam.з,p.r,p.h)){cam.у+=dy;p.ground=false}else{if(dy<0)p.ground=true;p.v=0}if(cam.у<-40){cam.у=3;p.v=0}physicsMs20+=performance.now()-playerStart20;}
// Литер 0.5 — игровые системы. Встраивается в область makeEngine.
const widgets=new Map(),bodies=new Map(),agents=new Map(),chunks=new Map(),inventory=new Map(),rules=[];let seed=12345,rng=seed,stream=null,cull=false,range=110,menu=false,bob={a:0,f:9},shake=null,uiLayer=null,uiDirty=true,dialogue=null;
function resetExtra(){navSchedule87=null;nav97.reset();for(const name of widgetEffects34.keys())clearEffect34(name);effectDefs34=null;frameEffects34.clear();resetWindows33();hideTooltip32();guiNodes32.clear();releaseFonts31();frameFonts31.clear();guiQueue15.length=0;guiAnimations15.clear();guiResolution15=null;guiScale15=1;for(let n of [...guiViewports12.keys()])disposeViewport12(n);guiCancel12();guiQueue15.length=0;guiEvents12.clear();widgets.clear();bodies.clear();agents.clear();chunks.clear();inventory.clear();rules.length=0;seed=rng=12345;stream=null;cull=false;range=110;menu=false;bob={a:0,f:9};shake=null;dialogue=null;uiLayer?.remove();uiLayer=null;uiDirty=true}
function rnd(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296}function hash(x,z,i=0){let a=(Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(i,1274126177)^seed)>>>0;a=Math.imul(a^(a>>>13),1274126177)>>>0;return ((a^(a>>>16))>>>0)/4294967296}
function noise(x,z){let a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;u=u*u*(3-2*u);v=v*v*(3-2*v);let h=(x,z)=>hash(x,z)*2-1;return (h(a,b)*(1-u)+h(a+1,b)*u)*(1-v)+(h(a,b+1)*(1-u)+h(a+1,b+1)*u)*v}
add('сид','сид(число)','Задать сид случайных чисел и новых чанков.',n=>{if(stream&&chunks.size)throw Error('Сид задаётся до генерации мира');seed=rng=num(n)>>>0});api.случайное=rnd;api.случай=(a=0,b=1)=>{a=Math.ceil(num(a));b=Math.floor(num(b));if(a>b)throw Error('Неверный диапазон');return a+Math.floor(rnd()*(b-a+1))};add('шум','шум(х, з)','Плавный детерминированный шум от -1 до 1.',(x,z)=>noise(num(x),num(z)));
function dropChunk(key){for(let n of chunks.get(key)||[])if(objects.has(n))api.удали(n);chunks.delete(key)}
function streaming(){if(!stream)return;let {size,r,amp,f,c}=stream,cx=Math.floor(cam.х/size),cz=Math.floor(cam.з/size),wanted=new Set();for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)wanted.add(`${cx+i},${cz+j}`);for(let k of chunks.keys())if(!wanted.has(k))dropChunk(k);for(let k of wanted){if(chunks.has(k))continue;let [x,z]=k.split(',').map(Number),names=[],name='@земля:'+k,o=api.местность(name,(x+.5)*size,0,(z+.5)*size,size,size,8,8,c);names.push(name);for(let j=0;j<=8;j++)for(let i=0;i<=8;i++)o.вершины[j*9+i]=amp*noise((x+i/8)*size*f,(z+j/8)*size*f);o.ревизия++;o.lod49={near:size,far:size*2};for(let [idx,q] of rules.entries())for(let j=0;j<q.n;j++){let px=(x+.08+.84*hash(x,z,idx*100+j*2+1))*size,pz=(z+.08+.84*hash(x,z,idx*100+j*2+2))*size,y=heightAt(o,px,pz),n='@объект:'+k+':'+idx+':'+j,p=create(q.type,n,px,y+q.h/2,pz,q.w,q.h,q.w,q.c);p.твердый=q.solid;names.push(n)}chunks.set(k,names)}}
add('бесконечный_мир','бесконечный_мир(размер_чанка, радиус, амплитуда, частота, цвет)','Генерация вокруг камеры, выгрузка дальних чанков. Радиус 1–3.',(s=20,r=1,a=2,f=.05,c='#637550')=>{color(c);for(let k of chunks.keys())dropChunk(k);stream={size:clamp(num(s),8,80),r:clamp(Math.round(num(r)),1,3),amp:clamp(num(a),0,15),f:clamp(num(f),.001,1),c};streaming()});
add('генерация_объектов','генерация_объектов(тип, количество, ширина, высота, цвет, коллизия)','На каждом чанке: куб, шар или цилиндр. Вызывать до бесконечный_мир.',(t='куб',n=2,w=1,h=2,c='#6b7957',solid=true)=>{if(stream)throw Error('Правила задаются до бесконечного мира');if(!['куб','шар','цилиндр'].includes(t))throw Error('Неизвестный тип');n=clamp(Math.round(num(n)),0,10);if(rules.reduce((s,q)=>s+q.n,0)+n>15)throw Error('До 15 объектов на чанк');color(c);rules.push({type:t,n,w:clamp(num(w),.05,10),h:clamp(num(h),.05,15),c,solid:!!solid})});add('чанки','чанки()','Количество загруженных чанков.',()=>chunks.size);add('оптимизация','оптимизация(отсечение, дальность)','Не рисовать объекты вне конуса камеры и за дальностью. Логика сохраняется.',(on=true,d=100)=>{cull=!!on;range=clamp(num(d),5,120)});
function visible(o){if(options.projection45?.skip.has(o))return false;if(!o.видимый||options.nesting41===0&&options.source41?.base(o)||masks.get(o)?.get(activeCamera)===false)return false;if(options.projection45){
 const p=options.projection45,v=[o.х-p.eye[0],o.у-p.eye[1],o.з-p.eye[2]],d=dot30(v,p.forward);
 const r=Math.hypot(o.ширина,o.высота,o.глубина)/2;
 return o.тип==='местность'||d+r>=p.near&&d-r<=p.far;
 }if(!cull)return true;let x=o.х-cam.х,y=o.у-cam.у,z=o.з-cam.з,r=Math.hypot(o.ширина,o.высота,o.глубина)/2;if(o.тип==='местность')r+=Math.max(...o.вершины.map(Math.abs));let d=Math.hypot(x,y,z);if(d-r>range)return false;if(d<=r)return true;const {sa,ca,sb,cb,half}=view92,dot=x*sa*cb+y*sb+z*ca*cb;return Math.acos(clamp(dot/d,-1,1))<=half+Math.asin(clamp(r/d,0,1))}
add('качание','качание(амплитуда, частота)','Покачивание камеры при ходьбе; не влияет на физику.',(a=.045,f=10)=>{bob={a:clamp(num(a),0,1),f:clamp(num(f),0,40)}});add('тряска','тряска(сила, секунды)','Временная тряска камеры.',(a=.15,t=.5)=>shake={a:clamp(num(a),0,3),start:elapsed,t:clamp(num(t),.01,30)});
function viewFX(draw){let y=cam.у,x=cam.х,p=cam.поворот;if(player&&player.ground&&!menu&&!modalInput33()&&['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].some(k=>keys.has(k)))cam.у+=Math.sin(elapsed*bob.f)*bob.a;if(shake){let s=1-(elapsed-shake.start)/shake.t;if(s>0){cam.х+=Math.sin(elapsed*97)*shake.a*s;cam.у+=Math.cos(elapsed*83)*shake.a*s;cam.поворот+=Math.sin(elapsed*67)*shake.a*5*s}else shake=null}
 const z=cam.з;
 try{
  if(player&&!player.disabled&&!cut&&!links.has(cam)){
   const target=[cam.х,cam.у,z];
   cam.х=x;cam.у=y;
   [cam.х,cam.у,cam.з]=guardedEye102(target,eyeRadius102(),null);
  }
  draw();
 }finally{cam.х=x;cam.у=y;cam.з=z;cam.поворот=p}}
function widget(n,t,x,y,w,h,kind,c){n=String(n);let o={имя:n,тип:kind,текст:String(t),х:clamp(num(x),0,100),у:clamp(num(y),0,100),ширина:clamp(num(w),1,100),высота:clamp(num(h),1,100),цвет:String(c),видимый:true,значение:1,размер:18,родитель:'',единицы:'%',layout:'absolute',якорьХ:0,якорьУ:0,пивотХ:0,пивотУ:0,слой:0,прозрачность:1,прокрутка:false,обрезка:true,сквозной:false,отключен:false,ввод:false,перетаскивать:false,принимать:false,поглощать:true,ретро:true,фильтр:'nearest',промежуток:0,отступ:0,столбцы:2};color(c);widgets.set(n,o);uiDirty=true;return o}
add('гуи_текст','гуи_текст(имя, текст, х, у, ширина, высота, цвет)','Текст в процентах экрана.',(n,t,x=3,y=5,w=40,h=10,c='#ffffff')=>widget(n,t,x,y,w,h,'текст',c));add('гуи_кнопка','гуи_кнопка(имя, текст, х, у, ширина, высота, цвет)','Кнопка; событие при "гуи:имя".',(n,t,x=30,y=40,w=40,h=12,c='#405348')=>widget(n,t,x,y,w,h,'кнопка',c));add('гуи_панель','гуи_панель(имя, х, у, ширина, высота, цвет)','Цветная панель.',(n,x=20,y=20,w=60,h=60,c='#22282c')=>widget(n,'',x,y,w,h,'панель',c));add('гуи_полоса','гуи_полоса(имя, х, у, ширина, высота, цвет)','Полоса заполнения, свойство значение от 0 до 1.',(n,x=3,y=3,w=30,h=4,c='#6ab46a')=>widget(n,'',x,y,w,h,'полоса',c));add('гуи_картинка','гуи_картинка(имя, файл, х, у, ширина, высота)','Картинка из ресурсов.',(n,f,x=10,y=10,w=30,h=30)=>{asset(f,'image');return widget(n,f,x,y,w,h,'картинка','#ffffff')});add('гуи','гуи(имя)','Получить виджет для изменения его свойств.',n=>{let o=widgets.get(String(n));if(!o)throw Error('Нет GUI: '+n);return o});add('гуи_удали','гуи_удали(имя)','Удалить виджет.',n=>{n=String(n);let remove=new Set([n]);for(let changed=true;changed;){changed=false;for(let [k,o] of widgets)if(remove.has(o.родитель)&&!remove.has(k)){remove.add(k);changed=true}}for(const [id,g] of guiGestures19)if(remove.has(g.name)||(id===guiDrag12?.id&&remove.has(guiDrag12.name)))cancelPointer91(id,'removed');for(const o of widgets.values())if(remove.has(o.вкладки)){delete o.вкладки;delete o.страница}for(let k of remove){disposeViewport12(k);widgets.delete(k);for(let event of guiEvents12.keys())if(event===k||event.startsWith(k+':'))guiEvents12.delete(event)}uiDirty=true});add('меню','меню(да/нет)','Освободить мышь и остановить управление игроком (не игровую логику).',v=>{menu=!!v;input65.reset();resetStick65();mouse.x=mouse.y=0;if(menu&&document.pointerLockElement===canvas)document.exitPointerLock();if(!menu&&!modalInput33())restorePointer12(canvas)});
// Beta2 GUI hierarchy and pointer events. Widget state stays in the public model.
const guiViewports12=new Map();
function viewAPI41(child,valid){
 const api=Object.create(null);
 const allowed='куб стена пол шар цилиндр модель модель_в_единицах размеры_модели плоский_экран картинка объект есть удали позиция вращай размер камера глаз обзор фон свет солнце лампа прожектор материал тени анимация_костей стоп_кости слой_аниматора переход_костей вес_аниматора скорость_аниматора время_аниматора удалить_слой параметр_аниматора состояние_аниматора условие_перехода запусти_состояние текущее_состояние поза_кости ик_кости корневое_движение событие_костей родитель локальная_позиция'.split(' ');
 for(const key of allowed)if(typeof child.api[key]==='function')api[key]=(...args)=>{if(!valid())throw Error('3D viewport уже удалён');return child.api[key](...args)};
 return api;
}
const renderTargets41=new Map(),surfaces41=new Map(),dynamicTextures41=new Map();
function bindSurface41(o,t){
 const previous=surfaces41.get(o);if(previous===t)return;
 if(previous)previous.users--;
 if(t){surfaces41.set(o,t);t.users++;t.last=null}else surfaces41.delete(o);
}
function screen41(o){
 if(options.editorFrame43)return options.editorFrame43;
 const target=surfaces41.get(o);
 if(target)return target.depth?target.display:target.base;
 return options.nested45?.get(options.source41?.target(o))||options.source41?.base(o)||terrainFrame49(o)||null;
}
function textureFrame41(frame){
 let entry=dynamicTextures41.get(frame);
 if(!entry){
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
  for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  entry={texture,revision:-1};dynamicTextures41.set(frame,entry);
 }
 if(entry.revision!==frame.revision){
  gl.bindTexture(gl.TEXTURE_2D,entry.texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,frame.image);entry.revision=frame.revision;
 }
 return entry.texture;
}
function dropFrame41(frame){
 const entry=dynamicTextures41.get(frame);
 if(entry){gl.deleteTexture(entry.texture);dynamicTextures41.delete(frame)}
}
function freeTarget41(name){
 const target=renderTargets41.get(name);if(!target)return false;
 renderTargets41.delete(name);clearNested45(target);
 for(const [o,bound] of surfaces41)if(bound===target)surfaces41.delete(o);
 dropTargetFrames41(target);
 target.engine.dispose();
 return true;
}
function makeFrame41(width,height){
 const image=document.createElement('canvas');image.width=width;image.height=height;
 const ctx=image.getContext('2d');if(!ctx)throw Error('Не удалось создать буфер камеры');
 return {image,ctx,revision:0};
}
function captureTarget41(t,frame,depth){
 t.config.nesting41=depth;t.engine.render();
 frame.ctx.clearRect(0,0,frame.image.width,frame.image.height);frame.ctx.drawImage(t.canvas,0,0);
 frame.revision++;
}
function planarProjection45(target,observer){
 const entrance=target.planar45.entrance,exit=target.planar45.exit;
 if(objects.get(entrance.имя)!==entrance||exit&&objects.get(exit.имя)!==exit)return null;
 const eye=[observer.х,observer.у,observer.з],origin=[entrance.х,entrance.у,entrance.з],axes=LiterSpatial18.basis(entrance),delta=eye.map((v,i)=>v-origin[i]),local=axes.map(a=>dot30(a,delta));
 if(local[2]>=-.015)return null;
 const plane=exit||entrance,position=[plane.х,plane.у,plane.з],basis=LiterSpatial18.basis(plane);
 const width=plane.ширина,height=plane.высота;
 let virtualLocal=exit?[-local[0]*width/entrance.ширина,local[1]*height/entrance.высота,-local[2]]:[local[0],local[1],-local[2]];
 const virtualEye=apply30(basis,virtualLocal).map((v,i)=>v+position[i]);
 const right=exit?basis[0].map(v=>-v):basis[0],up=basis[1],forward=basis[2].map(v=>-v);
 const d=-local[2],offset=position.map((v,i)=>v-virtualEye[i]),cx=dot30(offset,right),cy=dot30(offset,up),near=d+.001,far=d+120;
 return {eye:virtualEye,right,up,forward,scale:[2*d/width,2*d/height,-2*cx/width,-2*cy/height],depth:[(far+near)/(far-near),-2*far*near/(far-near)],near,far,skip:new Set([entrance,plane])};
}
function captureProjection45(t,frame,depth,projection,nested=null){
 if(t.planar45&&!projection){
  frame.ctx.fillStyle='#080a0c';frame.ctx.fillRect(0,0,frame.image.width,frame.image.height);frame.revision++;return;
 }
 const prev=t.config.projection45,priorNested=t.config.nested45,camera=t.engine.api.глаз(),old=[camera.х,camera.у,camera.з,camera.поворот,camera.наклон];
 t.config.projection45=projection;t.config.nested45=nested;
 try{
  if(projection){
   const f=projection.forward;
   t.engine.api.камера(...projection.eye,Math.atan2(f[0],f[2])*180/Math.PI,Math.asin(Math.max(-1,Math.min(1,f[1])))*180/Math.PI);
   t.engine.lighting45(world,ambient,sun,lights);
  }
  captureTarget41(t,frame,depth);
 }finally{
  t.config.projection45=prev;t.config.nested45=priorNested;
  if(projection)t.engine.api.камера(...old);
 }
}
function targetObserver45(t,projection){
 if(projection)return {х:projection.eye[0],у:projection.eye[1],з:projection.eye[2]};
 return t.engine.api.глаз();
}
function releaseFrame45(frame){
 dropFrame41(frame);for(const other of renderTargets41.values())other.engine.dropFrame41(frame);
 for(const view of guiViewports12.values())view.engine.dropFrame41(frame);
 frame.image.width=1;frame.image.height=1;
}
function clearNested45(t){
 for(const f of t.nested45.values())releaseFrame45(f);t.nested45.clear();
 for(const other of renderTargets41.values())if(other.nested45.has(t)){
  releaseFrame45(other.nested45.get(t));other.nested45.delete(t);
 }
}
function nestedProjection45(outer,projection){
 const images=new Map(),observer=targetObserver45(outer,projection);
 for(const t of renderTargets41.values()){
  if(t===outer||!t.planar45||!t.users)continue;
  const width=t.base.image.width,height=t.base.image.height;
  let frame=outer.nested45.get(t);
  if(!frame||frame.image.width!==width||frame.image.height!==height){
   if(frame)releaseFrame45(frame);frame=makeFrame41(width,height);outer.nested45.set(t,frame);
  }
  captureProjection45(t,frame,0,planarProjection45(t,observer));images.set(t,frame);
 }
 return images;
}
add('плоский_экран','плоский_экран(имя, х, у, з, ширина, высота, цвет?)','Двусторонняя плоскость с UV 0–1; лицевая сторона смотрит вдоль локальной -Z.',(n,x=0,y=0,z=0,w=1,h=1,c='#ffffff')=>create('экран45',n,x,y,z,w,h,.001,c));
function planarTarget45(n,entrance,exit,width,height,fps,depth,layer){
 if(options.viewport)throw Error('Вторичная сцена не создаёт плоские цели');
 const a=obj(entrance),b=exit===null?null:obj(exit);
 if(a.тип!=='экран45'||b&&b.тип!=='экран45'||a===b)throw Error('Зеркало и портал требуют разные плоские экраны');
 if(surfaces41.has(a)&&surfaces41.get(a).name!==String(n))throw Error('Отсоедините прежнюю камеру от экрана');
 if(layer===null)throw Error('Выберите слой мира или *');
 const key=String(n);api.цель_рендера(key,width,height,fps,layer,depth);
 const t=renderTargets41.get(key);t.planar45={entrance:a,exit:b};
 for(const [o,bound] of surfaces41)if(bound===t&&o!==a)bindSurface41(o,null);
 bindSurface41(a,t);return key;
}
add('зеркало','зеркало(имя, экран, ширина?, высота?, fps?, вложенность?, слой?)','Плоское отражение относительно активной камеры с отсечением за плоскостью, вложенность 0 или 1.',(n,o,w=256,h=256,fps=20,depth=0,layer='*')=>planarTarget45(n,o,null,w,h,fps,depth,layer));
add('портал','портал(имя, вход, выход, ширина?, высота?, fps?, вложенность?, слой?)','Изображение пространства за выходом с перспективой наблюдателя, без телепортации. Вложенность 0 или 1.',(n,a,b,w=256,h=256,fps=20,depth=0,layer='*')=>planarTarget45(n,a,b,w,h,fps,depth,layer));


function updateTargets41(){
 if(!renderTargets41.size)return;
 const now=performance.now(),due=[],observer=cameraBy(activeCamera);
 for(const t of [...renderTargets41.values()]){
  if(t.planar45&&(objects.get(t.planar45.entrance.имя)!==t.planar45.entrance||t.planar45.exit&&objects.get(t.planar45.exit.имя)!==t.planar45.exit)){freeTarget41(t.name);continue}
  if(!t.users||t.last!==null&&now-t.last<1000/t.fps)continue;
  t.engine.update(t.last===null?0:Math.min(.05,(now-t.last)/1000));t.last=now;t.frames++;
  const projection=t.planar45?planarProjection45(t,observer):null;
  captureProjection45(t,t.base,0,projection);if(t.depth)due.push([t,projection]);
 }
 for(const [t,projection] of due){
  const nested=t.planar45&&!projection?null:nestedProjection45(t,projection);
  captureProjection45(t,t.display,1,projection,nested);
 }
}
add('цель_рендера','цель_рендера(имя, ширина, высота, fps, слой, вложенность)','Создать внеэкранную камеру. Размеры 120–512, частота 1–60, до 4 камер. Слой * показывает мир, пусто создаёт собственную сцену. Вложенность 0 исключает экраны, 1 показывает их прямое изображение.',(name,width=256,height=256,fps=15,layer='*',depth=0)=>{
 if(options.viewport)throw Error('Вторичная камера не создаёт цели рендера');
 name=String(name);if(!name||!renderTargets41.has(name)&&renderTargets41.size>=4)throw Error('Нужно имя; до 4 целей рендера');
 if(layer!==null&&(typeof layer!=='string'||!layer.trim()))throw Error('Нужно имя слоя или пусто');
 if(depth!==0&&depth!==1)throw Error('Вложенность цели: 0 или 1');
 width=Math.round(clamp(num(width),120,512));height=Math.round(clamp(num(height),120,512));fps=clamp(num(fps),1,60);
 const canvas=document.createElement('canvas'),hud=document.createElement('div');
 const host=document.createElement('div');host.append(canvas,hud);
 const base=makeFrame41(width,height),display=depth?makeFrame41(width,height):base;
 const config={viewport:true,transparent:false,targetSize41:{width,height},nesting41:0};
 const child=makeEngine(canvas,hud,log,config);
 const t={name,canvas,engine:child,config,base,display,nested45:new Map(),last:null,users:0,frames:0,depth,fps,api:null};
 try{
  child.api.ретро(width,0);child.api.туман(0);if(layer!==null)child.worldView41(shareLayer41(layer));
  t.api=viewAPI41(child,()=>renderTargets41.get(name)===t);
  t.api.проекция=(type,size=10)=>{if(renderTargets41.get(name)!==t)throw Error('Камера удалена');if(!['перспектива','ортографическая'].includes(type))throw Error('Неизвестная проекция');config.ortho=type==='ортографическая'?clamp(num(size),.1,1000):0;t.last=null};
 }catch(error){child.dispose();throw error}
 const previous=renderTargets41.get(name),attached=previous?[...surfaces41].filter(([,target])=>target===previous).map(([o])=>o):[];
 freeTarget41(name);renderTargets41.set(name,t);for(const o of attached)bindSurface41(o,t);return t.api;
});
add('поверхность_камеры','поверхность_камеры(объект, цель или пусто)','Показывать изображение внеэкранной камеры на UV модели. Пусто возвращает материал объекта.',(value,name)=>{
 const o=obj(value),t=name===null?null:renderTargets41.get(String(name));if(name!==null&&!t)throw Error('Нет цели рендера: '+name);
 if(t?.planar45&&t.planar45.entrance!==o)throw Error('Плоская цель привязана к своему экрану');
 bindSurface41(o,t);
});
add('удалить_цель_рендера','удалить_цель_рендера(имя)','Удалить камеру, освободить её буферы и вернуть поверхностям их материал.',name=>freeTarget41(String(name)));


function dropTargetFrames41(target){
 for(const frame of new Set([target.base,target.display])){
  dropFrame41(frame);
  for(const other of renderTargets41.values())other.engine.dropFrame41(frame);
  for(const view of guiViewports12.values())view.engine.dropFrame41(frame);
  frame.image.width=1;frame.image.height=1;
 }
}
add('размер_цели_рендера','размер_цели_рендера(имя, ширина, высота, fps?)','Изменить разрешение и при необходимости частоту существующей камеры, сохраняя сцену, проекцию и привязки. Размеры 120–512, частота 1–60.',(name,width,height,fps)=>{
 const t=renderTargets41.get(String(name));if(!t)throw Error('Нет цели рендера: '+name);
 width=Math.round(clamp(num(width),120,512));height=Math.round(clamp(num(height),120,512));fps=fps===undefined?t.fps:clamp(num(fps),1,60);
 const size=t.config.targetSize41;
 if(size.width!==width||size.height!==height){
  const base=makeFrame41(width,height),display=t.depth?makeFrame41(width,height):base;
  clearNested45(t);dropTargetFrames41(t);t.base=base;t.display=display;t.config.targetSize41={width,height};
 }
 t.fps=fps;t.last=null;
});
add('статистика_цели_рендера','статистика_цели_рендера(имя)','Возвращает ширину, высоту, лимит кадров в секунду, число обновлений, поверхностей и глубину вложенности.',name=>{
 const t=renderTargets41.get(String(name));if(!t)throw Error('Нет цели рендера: '+name);
 return {ширина:t.config.targetSize41.width,высота:t.config.targetSize41.height,частота:t.fps,кадры:t.frames,поверхности:t.users,вложенность:t.depth};
});


function disposeViewport12(n){let v=guiViewports12.get(n);if(!v)return;guiViewports12.delete(n);v.engine.dispose();v.root.remove()}
add('гуи_вид3д','гуи_вид3д(имя, х, у, ширина, высота, разрешение, fps)','Независимая прозрачная 3D-сцена в GUI; до 4 областей, разрешение 120–512, fps 1–60. Без вложенных viewport.',(n,x=0,y=0,w=30,h=30,res=256,fps=30)=>{
 if(options.viewport)throw Error('Вложенные 3D viewport запрещены');n=String(n);if(!guiViewports12.has(n)&&guiViewports12.size>=4)throw Error('До 4 GUI viewport');res=Math.round(clamp(num(res),120,512));fps=clamp(num(fps),1,60);disposeViewport12(n);
 let o=widget(n,'',x,y,w,h,'вид3д','#ffffff'),root=document.createElement('div'),c=document.createElement('canvas'),layer=document.createElement('div');root.style.cssText='position:absolute;inset:0;pointer-events:none';c.style.cssText='width:100%;height:100%;display:block';layer.style.cssText='position:absolute;inset:0;pointer-events:none';root.append(c,layer);let config={viewport:true,transparent:true};let child=makeEngine(c,layer,log,config);child.api.ретро(res,0);child.api.туман(0);o.частота=fps;o.разрешение=res;const v={root,canvas:c,engine:child,config,last:0,api:Object.create(null)};
 v.api=viewAPI41(child,()=>guiViewports12.get(n)===v);
 guiViewports12.set(n,v);return o;
});
add('гуи_сцена','гуи_сцена(имя)','Ограниченный API независимой сцены viewport: модели, объекты, камеры, свет и скелетные анимации.',n=>{let v=guiViewports12.get(String(n));if(!v)throw Error('Нет 3D viewport: '+n);return v.api});
add('гуи_слой_сцены','гуи_слой_сцены(вид, слой?)','Подключить живой слой мира к камере GUI. Звёздочка показывает весь мир с частицами. Пусто возвращает собственную сцену окна. Без второго аргумента возвращает выбранный слой.',(n,name)=>{
 const view=guiViewports12.get(String(n));if(!view)throw Error('Нет 3D viewport: '+n);
 if(name===undefined)return view.config.source41?.name??null;
 if(name!==null&&(typeof name!=='string'||!name.trim()))throw Error('Нужно имя слоя или пусто');
 if((view.config.source41?.name??null)!==name){view.engine.worldView41(name===null?null:shareLayer41(name));view.last=0}
 return name;
});
add('гуи_статистика_вида','гуи_статистика_вида(вид)','Счётчики выбранной камеры GUI. Объекты и видимые относятся к её источнику, draw_calls и треугольники — к последнему отрисованному кадру.',n=>{const v=guiViewports12.get(String(n));if(!v)throw Error('Нет 3D viewport: '+n);let m=v.engine.metrics();return {слой:v.config.source41?.name??null,режим:m.режим,объекты:m.объекты,видимые:m.видимые,треугольники:m.треугольники,draw_calls:m.draw_calls}});
add('гуи_проекция','гуи_проекция(имя, тип, высота)','Проекция viewport: перспектива или ортографическая; высота ортографического кадра 0.1–1000 мировых единиц.',(n,type='перспектива',size=5)=>{let v=guiViewports12.get(String(n));if(!v)throw Error('Нет 3D viewport: '+n);if(!['перспектива','ортографическая'].includes(type))throw Error('Неизвестная проекция');v.config.ortho=type==='ортографическая'?clamp(num(size),.1,1000):0;v.last=0});
function renderViewports12(){const now=performance.now();for(let [n,v] of guiViewports12){let o=widgets.get(n),e=guiNode12(n);if(!o||o.тип!=='вид3д'){disposeViewport12(n);continue}if(!e)continue;if(v.root.parentElement!==e)e.append(v.root);if(!o.видимый||!e.getClientRects().length)continue;let fps=clamp(num(o.частота),1,60);if(now-v.last<1000/fps)continue;v.engine.api.ретро(clamp(num(o.разрешение),120,512),0);v.engine.update(v.last?Math.min(.05,(now-v.last)/1000):0);v.engine.render();v.last=now}}

add('гуи_поле','гуи_поле(имя, текст, х, у, ширина, высота, многострочное)','Текстовое поле. Свойство текст обновляется при вводе; событие гуи:имя:change.',(n,t='',x=0,y=0,w=30,h=10,multi=false)=>{let o=widget(n,t,x,y,w,h,'поле','#ffffff');o.многострочное=!!multi;o.ввод=true;return o});
add('гуи_флажок','гуи_флажок(имя, текст, х, у, ширина, высота, значение)','Флажок; значение — логическое, событие change.',(n,t='',x=0,y=0,w=30,h=10,value=false)=>{let o=widget(n,t,x,y,w,h,'флажок','#ffffff');o.значение=!!value;o.ввод=true;return o});
add('гуи_слайдер','гуи_слайдер(имя, х, у, ширина, высота, минимум, максимум, значение, шаг)','Числовой слайдер; событие change, значение ограничено диапазоном.',(n,x=0,y=0,w=30,h=10,min=0,max=1,value=0,step=.01)=>{min=num(min);max=num(max);step=num(step);if(max<=min||step<=0)throw Error('Некорректный диапазон слайдера');let o=widget(n,'',x,y,w,h,'слайдер','#ffffff');Object.assign(o,{минимум:min,максимум:max,шаг:step,значение:clamp(num(value),min,max),ввод:true});return o});
add('гуи_список','гуи_список(имя, варианты, х, у, ширина, высота, индекс)','Выпадающий список строк; значение — индекс с нуля, событие change.',(n,items,x=0,y=0,w=30,h=10,index=0)=>{if(!Array.isArray(items)||!items.length||items.length>256||items.some(s=>typeof s!=='string'))throw Error('Список: от 1 до 256 строк');let o=widget(n,'',x,y,w,h,'список','#ffffff');o.варианты=items.slice();o.значение=clamp(Math.trunc(num(index)),0,items.length-1);o.ввод=true;return o});
const effectLimits34={пикселизация:16,квантизация:1,дрожание:8,шум:1,аберрация:8,мерцание:1,элт:1,альфа:1};
const frameEffects34=new Map(),widgetEffects34=new Map(),effectTiles34=new Map();let effectDefs34=null;
function inheritedEffects34(o){
 const values={};
 for(let p=o,depth=0;p;p=widgets.get(p.родитель)){
  if(++depth>widgets.size)throw Error('Цикл родителей GUI');
  if(p.эффекты)for(const [k,v] of Object.entries(p.эффекты))if(!(k in values)&&v!=null)values[k]=v;
 }
 return values;
}
function frameEffect34(o){
 if(!frameEffects34.has(o))frameEffects34.set(o,inheritedEffects34(o));
 return frameEffects34.get(o);
}
function guiImage34(asset,o,v){
 if(o.ретро===false||v.пикселизация!==undefined)return asset.data;
 if(v.квантизация===undefined)return retroImage(asset);
 if(!asset.guiPixels34){
  const src=asset.image,c=document.createElement('canvas'),scale=Math.min(1,96/Math.max(src.width,src.height));
  c.width=Math.max(1,Math.round(src.width*scale));c.height=Math.max(1,Math.round(src.height*scale));
  const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(src,0,0,c.width,c.height);asset.guiPixels34=c.toDataURL();
 }
 return asset.guiPixels34;
}
function checkedEffect34(name,value){
 if(!Object.hasOwn(effectLimits34,name))throw Error('Неизвестный эффект GUI: '+name);
 if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>effectLimits34[name])throw Error('Эффект '+name+' ожидает число от 0 до '+effectLimits34[name]);
 return value;
}
add('гуи_эффекты','гуи_эффекты(имя, свойства)','Пикселизация 0–16, дрожание и аберрация 0–8 пикселей. Квантизация, шум, мерцание, элт и альфа 0–1. Пусто возвращает наследование свойства.',(name,props)=>{
 const o=guiGet12(name),next={...o.эффекты};
 if(!props||typeof props!=='object'||Array.isArray(props))throw Error('Ожидается словарь эффектов');
 for(const [key,v] of Object.entries(props)){
  if(v===null&&Object.hasOwn(effectLimits34,key))delete next[key];
  else next[key]=checkedEffect34(key,v);
 }
 for(const key of Object.keys(props))guiAnimations15.delete(String(name)+'\0fx:'+key);
 o.эффекты=next;
});
function svgNode34(parent,name,attrs={}){
 const node=document.createElementNS('http://www.w3.org/2000/svg',name);
 for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));
 parent.append(node);return node;
}
function tile34(size,scan){
 const key=size+':'+scan;if(effectTiles34.has(key))return effectTiles34.get(key);
 const c=document.createElement('canvas');c.width=scan?1:size;c.height=size;
 const ctx=c.getContext('2d'),data=ctx.createImageData(c.width,c.height);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const i=4*(y*c.width+x);
  if(scan)data.data.set([0,0,0,y===size-1?255:0],i);
  else data.data.set([128+Math.round(127*((size-1)/2-x)/size),128+Math.round(127*((size-1)/2-y)/size),0,255],i);
 }
 ctx.putImageData(data,0,0);const url=c.toDataURL();effectTiles34.set(key,url);return url;
}
function addTile34(filter,size,scan){
 const source=svgNode34(filter,'feImage',{href:tile34(size,scan),x:0,y:0,width:scan?1:size,height:size,preserveAspectRatio:'none',result:'tile'});
 source.setAttributeNS('http://www.w3.org/1999/xlink','href',tile34(size,scan));
 svgNode34(filter,'feTile',{in:'tile',result:'pattern'});
}
function filterGraph34(filter,v){
 filter.replaceChildren();let input='SourceGraphic';const live={};
 function stage(tag,attrs){const result='stage'+filter.children.length;const n=svgNode34(filter,tag,{in:input,...attrs,result});input=result;return n}
 const block=Math.round(v.пикселизация||0);
 if(block>=2){addTile34(filter,block,false);stage('feDisplacementMap',{in2:'pattern',scale:2*block,xChannelSelector:'R',yChannelSelector:'G'})}
 if(v.квантизация){const count=Math.max(2,Math.round(2+30*(1-v.квантизация)));const table=Array.from({length:count},(_,i)=>i/(count-1)).join(' ');const f=stage('feComponentTransfer',{});for(const k of ['R','G','B'])svgNode34(f,'feFunc'+k,{type:'discrete',tableValues:table})}
 if(v.аберрация){
  const base=input;
  const red='1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0';
  const cyan='0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0';
  stage('feColorMatrix',{values:red});live.red=stage('feOffset',{});const separated=input;
  stage('feColorMatrix',{in:base,values:cyan});live.cyan=stage('feOffset',{});
  stage('feComposite',{in2:separated,operator:'arithmetic',k2:1,k3:1});
 }
 if(v.шум){
  const base=input;
  live.noise=svgNode34(filter,'feTurbulence',{type:'fractalNoise',baseFrequency:.55,numOctaves:1,seed:1,result:'noise'});
  const f=stage('feComponentTransfer',{in:'noise'});live.noiseAlpha=svgNode34(f,'feFuncA',{type:'linear',slope:0});
  stage('feComposite',{in2:base,operator:'atop'});
 }
 if(v.элт){
  const base=input;addTile34(filter,3,true);const f=stage('feComponentTransfer',{in:'pattern'});
  live.scanAlpha=svgNode34(f,'feFuncA',{type:'linear'});stage('feComposite',{in2:base,operator:'atop'});
 }
 if(v.дрожание)live.offset=stage('feOffset',{});
 if(v.мерцание||v.альфа!==undefined)live.alpha=svgNode34(stage('feComponentTransfer',{}),'feFuncA',{type:'linear',slope:v.альфа??1});
 return live;
}
function clearEffect34(name){
 const fx=widgetEffects34.get(name);if(!fx)return;
 fx.target.style.filter='';fx.filter.remove();fx.skin?.remove();widgetEffects34.delete(name);
}
function renderEffects34(name,e,o,v){
 const active=Object.entries(v).some(([k,x])=>k==='альфа'?x!==1:x>0);
 if(!active){clearEffect34(name);return}
 let fx=widgetEffects34.get(name);
 if(fx?.node!==e){clearEffect34(name);fx=null}
 if(!fx){
  if(!effectDefs34){const svg=svgNode34(uiLayer,'svg',{width:0,height:0,'aria-hidden':true});svg.style.cssText='position:absolute;pointer-events:none';effectDefs34=svgNode34(svg,'defs')}
  const id='liter-fx-'+(++guiElementId32);
  const filter=svgNode34(effectDefs34,'filter',{id,x:'-10%',y:'-10%',width:'120%',height:'120%','color-interpolation-filters':'sRGB'});
  let skin=null;if(o.тип==='панель'){skin=document.createElement('div');e.prepend(skin)}
  fx={filter,id,skin,node:e,target:skin||e};widgetEffects34.set(name,fx);
 }
 if(fx.skin){
  const style=e.style,skin=fx.skin.style;
  skin.cssText='position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit';
  e.style.isolation='isolate';skin.background=style.background;skin.boxShadow=style.boxShadow;
  skin.border=style.border;skin.borderImage=style.borderImage;
  style.background='transparent';style.boxShadow='none';style.borderColor='transparent';style.borderImage='none';
 }
 fx.target.style.filter='url(#'+fx.id+')';
 const signature=Object.keys(effectLimits34).map(k=>v[k]??'').join('|');
 if(fx.signature!==signature){
  const graph=[Math.round(v.пикселизация||0),v.квантизация?Math.round(2+30*(1-v.квантизация)):0,!!v.аберрация,!!v.шум,!!v.элт,!!v.дрожание,!!v.мерцание||v.альфа!==undefined].join('|');
  if(fx.graph!==graph){fx.live=filterGraph34(fx.filter,v);fx.graph=graph}
  const live=fx.live;
  if(live.red){live.red.setAttribute('dx',v.аберрация);live.cyan.setAttribute('dx',-v.аберрация)}
  if(live.noiseAlpha)live.noiseAlpha.setAttribute('intercept',v.шум*.65);
  if(live.scanAlpha)live.scanAlpha.setAttribute('slope',v.элт*.7);
  fx.signature=signature;fx.tick=-1;
 }
 const tick=Math.floor(elapsed*12);if(tick===fx.tick)return;fx.tick=tick;
 const phase=Math.sin(tick*2.4+name.length),live=fx.live;
 if(live.offset){live.offset.setAttribute('dx',Math.round(phase*v.дрожание));live.offset.setAttribute('dy',Math.round(Math.cos(tick*1.7)*v.дрожание*.5))}
 if(live.alpha)live.alpha.setAttribute('slope',(v.альфа??1)*(1-(v.мерцание||0)*(.5+.5*phase)));
 if(live.noise)live.noise.setAttribute('seed',String(1+tick%29));
}

let contextMenu33=null,floatingRoot33=null;
function floatingLayer33(){
 if(!floatingRoot33){
  floatingRoot33=document.createElement('div');
  floatingRoot33.style.cssText='position:absolute;inset:0;z-index:2147483647;pointer-events:none';
  uiLayer.append(floatingRoot33);
 }
 return floatingRoot33;
}
function stopTransientUI33(){
 const opened=windowStack33.length>0;restoreLock33=false;
 closeContext33(false);hideTooltip32();
 for(const win of [...windowStack33].reverse())closeWindow33(win,'остановка');
 focusAfterWindow33=null;if(opened)renderUI();
}
function closeContext33(restore=true){
 const menu=contextMenu33;if(!menu)return false;
 contextMenu33=null;menu.node.remove();menu.owner.removeAttribute('aria-expanded');
 if(restore&&menu.owner.isConnected){
  const target=menu.focus?.isConnected?menu.focus:menu.owner;
  target.focus({preventScroll:true});
 }
 return true;
}
function openContext33(owner,clientX,clientY){
 const widget=widgets.get(owner.dataset.widget),items=widget?.пунктыМеню;
 if(!items?.length||widget.отключен||widget.сквозной||!owner.getClientRects().length)return false;
 closeContext33(false);hideTooltip32();
 const node=document.createElement('div'),focus=owner.contains(document.activeElement)?document.activeElement:owner;
 contextMenu33={owner,node,focus};node.setAttribute('role','menu');node.setAttribute('aria-label',widget.имя);
 owner.setAttribute('aria-expanded','true');
 node.style.cssText='position:absolute;pointer-events:auto;z-index:2147483647;display:grid;min-width:min(10em,100%);max-width:100%;max-height:100%;overflow:auto;background:#17251e;border:1px solid #87977c;padding:3px;box-sizing:border-box';
 for(const [i,title] of items.entries()){
  const option=document.createElement('button');option.type='button';option.setAttribute('role','menuitem');option.tabIndex=-1;option.textContent=title;
  option.style.cssText='text-align:left;white-space:normal;overflow-wrap:anywhere';
  option.onclick=ev=>{ev.stopPropagation();closeContext33();guiEmit12(widget.имя,'select',ev,{значение:i,текст:title})};
  node.append(option);
 }
 node.oncontextmenu=ev=>{ev.preventDefault();ev.stopPropagation()};
 node.onkeydown=ev=>{
  const index=[...node.children].indexOf(document.activeElement),count=items.length;
  if(ev.key==='Escape'||ev.key==='Tab'){if(ev.key==='Escape')ev.preventDefault();ev.stopPropagation();closeContext33();return}
  const next={ArrowDown:(index+1)%count,ArrowUp:(index+count-1)%count,Home:0,End:count-1}[ev.key];
  if(next!==undefined){ev.preventDefault();ev.stopPropagation();node.children[next].focus()}
 };
 floatingLayer33().append(node);const root=uiLayer.getBoundingClientRect();
 node.style.left=clamp((clientX-root.left)*uiLayer.clientWidth/root.width,0,Math.max(0,uiLayer.clientWidth-node.offsetWidth))+'px';
 node.style.top=clamp((clientY-root.top)*uiLayer.clientHeight/root.height,0,Math.max(0,uiLayer.clientHeight-node.offsetHeight))+'px';
 node.firstElementChild.focus({preventScroll:true});return true;
}
add('гуи_контекст','гуи_контекст(имя, пункты)','Контекстное меню элемента. От 0 до 64 подписей, пустой массив отключает меню. Событие select содержит индекс и текст.',(name,items)=>{
 const widget=guiGet12(name);
 if(!Array.isArray(items)||items.length>64||items.some(i=>typeof i!=='string'||!i.trim()||i.length>256))throw Error('Контекстное меню: до 64 непустых подписей по 256 символов');
 if(contextMenu33?.owner.dataset.widget===widget.имя)closeContext33();
 widget.пунктыМеню=items.slice();return widget;
});
add('гуи_открыть_контекст','гуи_открыть_контекст(имя)','Открыть контекстное меню у элемента, например по кнопке на сенсорном экране. Возвращает да, если меню открыто.',name=>{
 const widget=guiGet12(name),node=guiNode12(widget.имя);if(!node)return false;
 const rect=node.getBoundingClientRect();return openContext33(node,rect.left,rect.bottom);
});
function bindContext33(node){
 if(node.dataset.context33)return;node.dataset.context33='1';
 node.addEventListener('contextmenu',ev=>{if(openContext33(node,ev.clientX,ev.clientY)){ev.preventDefault();ev.stopPropagation()}});
 node.addEventListener('keydown',ev=>{
  if(ev.key!=='ContextMenu'&&!(ev.shiftKey&&ev.key==='F10'))return;
  const r=node.getBoundingClientRect();if(openContext33(node,r.left,r.bottom)){ev.preventDefault();ev.stopPropagation()}
 });
}

const windows33=new Map(),windowStack33=[];
function closeWindow33(win,reason='код'){
 if(!win.open)return false;
 const top=windowStack33.at(-1)===win;
 win.open=false;const index=windowStack33.indexOf(win);if(index>=0)windowStack33.splice(index,1);
 if(contextMenu33&&win.host?.contains(contextMenu33.owner))closeContext33(false);
 if(top)focusAfterWindow33=win.opener;
 win.opener=null;
 if(win.modal&&!modalInput33()&&restoreLock33){restoreLock33=false;if(!menu){focusAfterWindow33=null;restorePointer12(canvas)}}
 guiEmit12(win.o.имя,'close',{}, {причина:reason});return true;
}
let focusAfterWindow33=null,restoreLock33=false;
function modalInput33(){return windowStack33.some(win=>win.modal)}
function showWindow33(win){
 if(win.open)return false;
 if(win.o.отключен)throw Error('Окно отключено');
 win.o.видимый=true;
 if(win.modal&&!modalInput33()){
  guiCancel12('modal');
  restoreLock33=document.pointerLockElement===canvas;
  if(restoreLock33)document.exitPointerLock();
  input65.reset();resetStick65();mouse.x=mouse.y=0;
 }
 win.opener=document.activeElement;win.open=true;win.focus=true;windowStack33.push(win);
 guiEmit12(win.o.имя,'open',{});return true;
}
function resetWindows33(){
 closeContext33(false);focusAfterWindow33=null;restoreLock33=false;
 for(const win of windows33.values())win.host?.remove();
 windowStack33.length=0;windows33.clear();floatingRoot33?.remove();floatingRoot33=null;
}
add('гуи_окно','гуи_окно(контейнер, заголовок, модальное, открыто)','Превратить корневой контейнер в игровое окно. Модальное окно блокирует нижние игровые элементы.',(name,title,modal=true,open=false)=>{
 const o=guiGet12(name);
 if(o.тип!=='панель'||o.родитель)throw Error('Игровое окно требует корневой контейнер');
 if(typeof title!=='string'||!title.trim()||title.length>256)throw Error('Окну нужен заголовок до 256 символов');
 let win=windows33.get(o.имя);
 if(win&&win.o!==o){win.host?.remove();const i=windowStack33.indexOf(win);if(i>=0)windowStack33.splice(i,1);win=null}
 if(!win){win={o,open:false};windows33.set(o.имя,win)}
 win.title=title;win.modal=!!modal;
 if(open)showWindow33(win);else closeWindow33(win);
 return o;
});
add('гуи_показать_окно','гуи_показать_окно(имя, открыто)','Прочитать состояние окна. Передайте да для открытия или нет для закрытия.',(name,open)=>{
 const win=windows33.get(String(name));if(!win||win.o!==widgets.get(String(name)))throw Error('Нет игрового окна: '+name);
 if(open!==undefined){if(open)showWindow33(win);else closeWindow33(win)}
 return win.open;
});
function windowHost33(win){
 if(!win.host){
  win.host=document.createElement('div');win.host.style.cssText='position:absolute;inset:0;pointer-events:none';
  win.host.addEventListener('keydown',windowKey33);floatingLayer33().append(win.host);
 }
 return win.host;
}
function refreshWindows33(){
 if(!windows33.size)return;
 for(const [name,win] of windows33){
  if(widgets.get(name)!==win.o){
   if(win.open)closeWindow33(win,'удаление');
   win.host?.remove();windows33.delete(name);continue;
  }
  if(win.open&&(!win.o.видимый||win.o.отключен))closeWindow33(win,'скрыто');
 }
 const modal=windowStack33.findLast(win=>win.modal),modalIndex=windowStack33.indexOf(modal);
 if(modal){
  for(const [name,widget] of widgets){
   if(!widget.родитель&&!windows33.has(name))guiNode12(name).inert=true;
  }
 }
 for(const [name,win] of windows33){
  const e=guiNode12(name);if(!e)continue;
  const host=windowHost33(win);host.hidden=!win.open;
  e.setAttribute('role','dialog');e.setAttribute('aria-label',win.title);e.tabIndex=-1;
  if(!win.open){e.inert=true;continue}
  const index=windowStack33.indexOf(win);host.style.zIndex=String(2147400000+index);
  host.style.pointerEvents=win.modal?'auto':'none';host.style.background=win.modal?'rgba(0,0,0,.48)':'transparent';
  host.inert=!!modal&&index<modalIndex;e.inert=host.inert||!!win.o.отключен;e.style.pointerEvents='auto';
  if(win.modal)e.setAttribute('aria-modal','true');else e.removeAttribute('aria-modal');
  if(win.focus&&!e.inert){win.focus=false;focusAfterWindow33=[...e.querySelectorAll('input,button,select,textarea,[tabindex]')].find(c=>!c.disabled&&c.tabIndex>=0&&c.getClientRects().length&&!c.closest('[inert]'))||e}
 }
 if(focusAfterWindow33){const target=focusAfterWindow33;focusAfterWindow33=null;if(target.isConnected&&!target.closest('[inert],[hidden]'))target.focus({preventScroll:true})}
}
function windowKey33(ev){
 const top=windowStack33.at(-1),node=top&&guiNode12(top.o.имя);
 if(!node||contextMenu33||!node.contains(ev.target))return;
 if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();closeWindow33(top,'escape');renderUI();return}
 if(ev.key!=='Tab'||!top.modal)return;
 const items=[...node.querySelectorAll('button,input,select,textarea,[tabindex]')].filter(e=>e.tabIndex>=0&&!e.disabled&&!e.closest('[inert]')&&e.getClientRects().length);
 if(!items.length){ev.preventDefault();node.focus();return}
 const i=items.indexOf(document.activeElement);
 if((ev.shiftKey&&i<=0)||(!ev.shiftKey&&i===items.length-1)){ev.preventDefault();items[ev.shiftKey?items.length-1:0].focus()}
}

let tooltip32=null;
function hideTooltip32(){
 if(!tooltip32)return;
 clearTimeout(tooltip32.timer);tooltip32.node?.remove();
 if(tooltip32.owner.getAttribute('aria-describedby')===tooltip32.node?.id)tooltip32.owner.removeAttribute('aria-describedby');
 tooltip32=null;
}
function placeTooltip32(){
 if(!tooltip32)return;
 const {owner,node}=tooltip32,widget=widgets.get(owner.dataset.widget);
 if(!widget?.подсказка||widget.отключен||!owner.getClientRects().length||!uiLayer?.contains(owner)){hideTooltip32();return}
 if(!node)return;
 if(node.textContent!==widget.подсказка)node.textContent=widget.подсказка;
 const root=uiLayer.getBoundingClientRect(),box=owner.getBoundingClientRect(),scaleX=uiLayer.clientWidth/root.width,scaleY=uiLayer.clientHeight/root.height;
 const x=clamp((box.left-root.left)*scaleX,0,Math.max(0,uiLayer.clientWidth-node.offsetWidth));
 const below=(box.bottom-root.top)*scaleY+4,above=(box.top-root.top)*scaleY-node.offsetHeight-4;
 node.style.left=x+'px';node.style.top=clamp(below+node.offsetHeight<=uiLayer.clientHeight?below:above,0,Math.max(0,uiLayer.clientHeight-node.offsetHeight))+'px';
}
function startTooltip32(owner,ev){
 const widget=widgets.get(owner.dataset.widget);if(!widget?.подсказка||widget.отключен||widget.сквозной)return;
 if(tooltip32?.owner===owner&&tooltip32.mode===ev.type)return;
 hideTooltip32();const tip=tooltip32={owner,x:ev.clientX,y:ev.clientY,mode:ev.type,touch:ev.pointerType==='touch'};
 tip.timer=setTimeout(()=>{
  if(tooltip32!==tip||!uiLayer)return;
  const node=tip.node=document.createElement('div');node.id='liter-tip-'+(++guiElementId32);
  node.setAttribute('role','tooltip');node.style.cssText='position:absolute;z-index:2147483647;pointer-events:none;color:#edf4df;background:#17251e;border:1px solid #87977c;padding:4px 7px;box-sizing:border-box;max-width:100%;max-height:100%;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;font:14px monospace';
  floatingLayer33().append(node);owner.setAttribute('aria-describedby',node.id);placeTooltip32();
 },1000*(widget.задержкаПодсказки??0.35));
}
function bindTooltip32(e){
 if(e.dataset.tooltip32)return;e.dataset.tooltip32='1';
 e.addEventListener('pointerenter',ev=>{if(ev.pointerType!=='touch')startTooltip32(e,ev)});
 e.addEventListener('focusin',ev=>{if(!tooltip32?.touch)startTooltip32(e,ev)});
 e.addEventListener('pointerdown',ev=>{if(ev.pointerType==='touch')startTooltip32(e,ev);else if(tooltip32?.owner===e)hideTooltip32()});
 e.addEventListener('pointermove',ev=>{const tip=tooltip32;if(tip?.touch&&tip.owner===e&&Math.hypot(ev.clientX-tip.x,ev.clientY-tip.y)>8)hideTooltip32()});
 for(const type of ['pointerleave','pointercancel','focusout','pointerup'])e.addEventListener(type,ev=>{
  if(tooltip32?.owner===e&&(type!=='pointerup'||ev.pointerType==='touch'))hideTooltip32();
 });
}
add('гуи_подсказка','гуи_подсказка(имя, текст, задержка)','Показать подсказку при наведении, фокусе или удержании пальцем. Задержка в секундах от 0 до 10, пустой текст отключает подсказку.',(name,text,delay=0.35)=>{
 const o=guiGet12(name);if(typeof text!=='string'||text.length>4096||!Number.isFinite(delay)||delay<0||delay>10)throw Error('Проверьте текст и задержку подсказки');
 o.подсказка=text;o.задержкаПодсказки=delay;if(!text&&tooltip32?.owner.dataset.widget===o.имя)hideTooltip32();return o;
});

function tabStrip32(name){
 const strip=guiGet12(name);
 if(strip.тип!=='вкладки')throw Error('Ожидается панель вкладок: '+name);
 return strip;
}
function tabIndex32(value,count){
 if(!Number.isInteger(value)||value<0||value>=count)throw Error('Индекс вкладки вне диапазона');
 return value;
}
add('гуи_вкладки','гуи_вкладки(имя, названия, х, у, ширина, высота, индекс)','Панель вкладок. От 1 до 64 названий, индекс с нуля.',(name,titles,x=0,y=0,w=80,h=10,index=0)=>{
 if(!Array.isArray(titles)||!titles.length||titles.length>64||titles.some(t=>typeof t!=='string'||!t.trim()))throw Error('Вкладки: от 1 до 64 непустых названий');
 tabIndex32(index,titles.length);
 const o=widget(name,'',x,y,w,h,'вкладки','белый');
 o.варианты=titles.slice();o.значение=index;o.ввод=true;
 return o;
});
function chooseTab32(strip,index,event={}){
 tabIndex32(index,strip.варианты.length);
 if(strip.значение!==index){
  strip.значение=index;
  guiEmit12(strip.имя,'change',event,{значение:index,текст:strip.варианты[index]});
 }
 return index;
}
add('гуи_вкладка','гуи_вкладка(имя, индекс)','Прочитать или переключить вкладку. При смене публикуется одно событие change.',(name,index)=>{
 const strip=tabStrip32(name);
 return index===undefined?strip.значение:chooseTab32(strip,index);
});
add('гуи_страница','гуи_страница(контейнер, вкладки, индекс)','Показывать контейнер и его содержимое при выборе вкладки. Пустое имя панели снимает привязку.',(name,stripName='',index=0)=>{
 const page=guiGet12(name);if(page.тип!=='панель')throw Error('Страница должна быть контейнером или панелью');
 if(!stripName){delete page.вкладки;delete page.страница;return}
 const strip=tabStrip32(stripName);tabIndex32(index,strip.варианты.length);
 for(let ancestor=strip,depth=0;ancestor;ancestor=widgets.get(ancestor.родитель)){
  if(ancestor===page||++depth>widgets.size)throw Error('Панель вкладок находится внутри управляемой страницы');
 }
 page.вкладки=strip.имя;page.страница=index;
});
function renderTabs32(e,strip){
 let bar=e.querySelector(':scope > [role="tablist"]');
 if(!bar){
  bar=document.createElement('div');bar.setAttribute('role','tablist');bar.setAttribute('aria-label',strip.имя);
  bar.style.cssText='display:flex;align-items:stretch;width:100%;height:100%;overflow:auto';e.append(bar);
  bar.addEventListener('click',ev=>{
   const tab=ev.target.closest('[role="tab"]'),current=widgets.get(e.dataset.widget);
   if(!tab||current?.тип!=='вкладки'||current.отключен)return;
   chooseTab32(current,Number(tab.dataset.index),ev);renderUI();
  });
  bar.addEventListener('keydown',ev=>{
   const current=widgets.get(e.dataset.widget);if(current?.тип!=='вкладки'||current.отключен)return;
   const count=current.варианты.length,i=current.значение;
   const next={ArrowRight:(i+1)%count,ArrowLeft:(i+count-1)%count,Home:0,End:count-1}[ev.key];
   if(next===undefined)return;ev.preventDefault();ev.stopPropagation();chooseTab32(current,next,ev);renderUI();bar.children[next].focus();
  });
 }
 while(bar.children.length>strip.варианты.length)bar.lastElementChild.remove();
 for(const [i,title] of strip.варианты.entries()){
  let tab=bar.children[i];
  if(!tab){
   tab=document.createElement('button');tab.type='button';tab.setAttribute('role','tab');tab.dataset.index=i;
   tab.id='liter-tab-'+(++guiElementId32);tab.style.cssText='flex:1;min-width:0;font:inherit;overflow:hidden';bar.append(tab);
  }
  if(tab.textContent!==title)tab.textContent=title;
  const active=i===strip.значение;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
  tab.style.borderBottom=active?'3px solid currentColor':'';tab.disabled=!!strip.отключен;

 }
}
function applyPages32(){
 const controls=new Map();
 for(const [name,page] of widgets){
  if(!page.вкладки){
   const old=guiNode12(name);
   if(old?.getAttribute('role')==='tabpanel'){old.removeAttribute('role');old.removeAttribute('aria-labelledby')}
   continue;
  }
  const e=guiNode12(name),strip=widgets.get(page.вкладки),tab=guiNode12(page.вкладки)?.querySelector('[role="tab"][data-index="'+page.страница+'"]');
  if(!e)continue;
  if(strip?.тип!=='вкладки'||strip.значение!==page.страница)e.style.display='none';
  e.setAttribute('role','tabpanel');
  if(!tab)e.removeAttribute('aria-labelledby');
  if(tab){
   if(!e.id)e.id='liter-page-'+(++guiElementId32);
   e.setAttribute('aria-labelledby',tab.id);
   if(!controls.has(tab))controls.set(tab,[]);controls.get(tab).push(e.id);
  }
 }
 for(const [name,strip] of widgets)if(strip.тип==='вкладки'){
  const tabs=guiNode12(name)?.querySelector('[role="tablist"]')?.children||[];
  for(const tab of tabs){
   const ids=controls.get(tab)?.join(' ');
   if(ids&&ids!==tab.getAttribute('aria-controls'))tab.setAttribute('aria-controls',ids);
   if(!ids&&tab.hasAttribute('aria-controls'))tab.removeAttribute('aria-controls');
  }
 }
}

// Native radio grouping is scoped to one engine, even with multiple live previews.
let nextControlId95=0;
const radioScope95='liter-'+(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2))+'-';
add('гуи_переключатель','гуи_переключатель(имя, группа, текст, х, у, ширина, высота, значение)','Один выбор в группе. При выборе значение других переключателей группы сбрасывается. Событие гуи:имя:change получает выбранный переключатель.',(n,group,t='',x=0,y=0,w=30,h=10,value=false)=>{
 if(typeof group!=='string'||!group.trim())throw Error('Переключателю нужно имя группы');
 const o=widget(n,t,x,y,w,h,'переключатель','#ffffff');
 let checked=false;
 o.ввод=true;
 function choose(v){
  checked=!!v;
  if(checked&&widgets.get(o.имя)===o)for(const other of widgets.values()){
   if(other!==o&&other.тип==='переключатель'&&other.группа===group&&other.значение)other.значение=false;
  }
 }
 Object.defineProperties(o,{
  группа:{enumerable:true,get:()=>group,set(next){
   if(typeof next!=='string'||!next.trim())throw Error('Переключателю нужно имя группы');
   group=next;choose(checked);
  }},
  значение:{enumerable:true,get:()=>checked,set:choose}
 });
 choose(value);return o;
});
function renderControl12(e,o){
 if(o.тип==='вкладки')return renderTabs32(e,o);
 const radio=o.тип==='переключатель',check=radio||o.тип==='флажок';
 if(!check&&!['поле','слайдер','список'].includes(o.тип))return;
 const kind=o.тип==='поле'&&o.многострочное?'textarea':o.тип;
 let c=e.querySelector('[data-control12]');
 if(c&&c.dataset.control12!==kind){c.remove();e.querySelector('[data-label12]')?.remove();c=null}
 if(!c){
  c=document.createElement(kind==='textarea'?'textarea':kind==='список'?'select':'input');
  c.dataset.control12=kind;
  if(check)c.type=radio?'radio':'checkbox';
  if(kind==='слайдер')c.type='range';
  c.style.cssText='max-width:100%;max-height:100%;box-sizing:border-box;font:inherit;margin:0';
  if(check){
   c.style.width='auto';c.style.flex='0 0 auto';c.style.marginRight='6px';
   c.id=radioScope95+(++nextControlId95);
   const label=document.createElement('label');
   label.dataset.label12='';label.htmlFor=c.id;label.style.cursor='pointer';
   e.append(c,label);
  }else{c.style.width='100%';c.style.height='100%';e.append(c)}
  c.addEventListener('input',ev=>{
   const current=widgets.get(o.имя);
   if(!current||current.отключен||current.сквозной||current.тип!==o.тип)return;
   if(current.тип==='поле')current.текст=c.value;
   else if(check)current.значение=c.checked;
   else current.значение=+c.value;
   guiEmit12(current.имя,'change',ev,{текст:current.текст,значение:current.значение,...(radio?{группа:current.группа}:{})});
  });
 }
 c.disabled=!!(o.отключен||o.сквозной);
 c.style.pointerEvents=c.disabled?'none':'auto';
 c.setAttribute('aria-label',o.текст||o.имя);
 if(o.тип==='поле'){if(c.value!==o.текст)c.value=o.текст}
 else if(check){
  if(radio&&c.name!==radioScope95+o.группа)c.name=radioScope95+o.группа;
  c.checked=!!o.значение;
  const label=e.querySelector('[data-label12]');
  if(label.textContent!==o.текст)label.textContent=o.текст;
 }else if(o.тип==='слайдер'){
  c.min=o.минимум;c.max=o.максимум;c.step=o.шаг;
  c.value=clamp(num(o.значение),num(o.минимум),num(o.максимум));
 }else{
  if(!Array.isArray(o.варианты)||o.варианты.length>256)throw Error('Некорректные варианты GUI');
  const sig=JSON.stringify(o.варианты);
  if(c.dataset.options!==sig){c.replaceChildren(...o.варианты.map((v,i)=>new Option(String(v),String(i))));c.dataset.options=sig}
  c.value=String(o.значение);
 }
}

add('содержит_ключ','содержит_ключ(словарь, ключ)','Проверить собственный ключ словаря, не обращаясь к прототипу.',(o,k)=>{if(!o||typeof o!=='object'||Array.isArray(o))throw Error('Ожидается словарь');return Object.hasOwn(o,String(k))});
add('ключи','ключи(словарь)','Массив собственных ключей словаря.',o=>{if(!o||typeof o!=='object'||Array.isArray(o))throw Error('Ожидается словарь');return Object.keys(o)});
add('значения','значения(словарь)','Массив значений собственных ключей словаря.',o=>{if(!o||typeof o!=='object'||Array.isArray(o))throw Error('Ожидается словарь');return Object.values(o)});
const guiQueue15=[],guiAnimations15=new Map();let guiResolution15=null,guiScale15=1;
const guiNodes32=new Map();
const guiFonts31=new Set(),frameFonts31=new Set();
function releaseFonts31(keep){
 for(const font of guiFonts31)if(!keep?.has(font)){
  guiFonts31.delete(font);
  if(--font.users===0)document.fonts.delete(font.face);
 }
}
function widgetStyle31(e,o){
 const state=o.отключен?'disabled':e.matches(':active')?'pressed':e.matches(':focus-within')?'focused':e.matches(':hover')?'hover':'normal';
 return {state,style:{...o.стили?.normal,...o.стили?.[state]}};
}
function widgetFont31(e,o){
 let current=o,node=e,depth=0;
 while(current){
  if(++depth>widgets.size)throw Error('Цикл родителей GUI');
  const name=current.стили&&(node?widgetStyle31(node,current).style.шрифт:current.стили.normal?.шрифт);
  if(name){
   const font=asset(name,'font');frameFonts31.add(font);
   if(!guiFonts31.has(font)){
    if(font.users++===0)document.fonts.add(font.face);
    guiFonts31.add(font);
   }
   return font.face.family+', monospace';
  }
  current=widgets.get(current.родитель);node=current?.стили?guiNode12(current.имя):null;
 }
 return '';
}
const guiStyleKeys15={фон:'color',цвет:'color',рамка:'number',цвет_рамки:'color',радиус:'number',тень:'number',цвет_тени:'color',прозрачность:'number',размер:'number',шрифт:'font'};
add('гуи_события','гуи_события()','Забрать накопленные GUI-события в порядке поступления (до 1024). Очередь очищается; старые при-обработчики продолжают работать.',()=>guiQueue15.splice(0));
add('гуи_оформление','гуи_оформление(имя, свойства, состояние)','Оформление normal/hover/pressed/focused/disabled. Свойства: фон, цвет, рамка, цвет_рамки, радиус, тень, цвет_тени, прозрачность, размер, шрифт (имя ресурса).',(n,props,state='normal')=>{let o=guiGet12(n);if(!['normal','hover','pressed','focused','disabled'].includes(state))throw Error('Неизвестное состояние GUI');if(!props||Array.isArray(props)||typeof props!=='object')throw Error('Ожидается словарь оформления');let result={};for(let [k,v] of Object.entries(props)){let type=guiStyleKeys15[k];if(!type)throw Error('Неизвестное свойство оформления: '+k);if(type==='number'){v=num(v);if(v<0)throw Error('Отрицательное значение оформления');if(k==='прозрачность'&&v>1)throw Error('Прозрачность от 0 до 1')}else if(type==='font'){v=String(v);if(v)asset(v,'font')}else{color(v);v=String(v)}result[k]=v}(o.стили??={})[state]=result});
add('гуи_пропорции','гуи_пропорции(имя, отношение)','Сохранять ширина/высота элемента, рассчитывая высоту по ширине; 0 отключает.',(n,ratio=1)=>{ratio=num(ratio);if(ratio<0||ratio>1000)throw Error('Отношение от 0 до 1000');guiGet12(n).пропорции=ratio});
add('гуи_экран','гуи_экран(ширина, высота)','Базовое разрешение GUI, масштабируется целиком с сохранением пропорций. 0,0 возвращает адаптивную область.',(w=0,h=0)=>{w=num(w);h=num(h);if(w===0&&h===0){guiResolution15=null;return}if(w<1||h<1||w>8192||h>8192)throw Error('Размер GUI от 1 до 8192');guiResolution15=[w,h]});
add('гуи_маска','гуи_маска(имя, тип, отступ)','Обрезка элемента и детей: нет, круг, эллипс, прямоугольник; отступ в процентах 0–49.',(n,type='нет',inset=0)=>{if(!['нет','круг','эллипс','прямоугольник'].includes(type))throw Error('Неизвестная маска');inset=num(inset);if(inset<0||inset>49)throw Error('Отступ маски от 0 до 49');guiGet12(n).маска={тип:type,отступ:inset}});
add('гуи_девять','гуи_девять(имя, изображение, верх, право, низ, лево, ширина)','Nine-slice рамка из изображения; срезы в пикселях исходника, ширина рамки в CSS-пикселях. Пустое изображение отключает.',(n,image='',top=8,right=8,bottom=8,left=8,width=8)=>{let o=guiGet12(n);if(!image){o.девять=null;return}let im=asset(image,'image').image,values=[top,right,bottom,left,width].map(num);if(values.some(x=>x<0)||values[0]+values[2]>im.height||values[3]+values[1]>im.width)throw Error('Некорректные срезы nine-slice');o.девять={изображение:String(image),срезы:values.slice(0,4),ширина:values[4]}});
add('гуи_анимация','гуи_анимация(имя, свойство, цель, секунды, кривая)','Анимировать координаты, размеры, якоря, pivot, отступы, прозрачность, значение полосы или слайдера, рамку, радиус, тень и цвета обычного стиля. Кривые linear, smooth, in, out. 0 секунд задаёт сразу.',(n,prop,target,seconds=1,ease='linear')=>{
 const o=guiGet12(n);
 const tint=['фон','цвет','цвет_рамки','цвет_тени'].includes(prop),style=tint||['рамка','радиус','тень'].includes(prop);
 if(!style&&!['х','у','ширина','высота','размер','прозрачность','якорьХ','якорьУ','пивотХ','пивотУ','промежуток','отступ'].includes(prop)&&!(prop==='значение'&&['полоса','слайдер'].includes(o.тип)))throw Error('Свойство не поддерживает анимацию');
 seconds=num(seconds);
 if(seconds<0||!['linear','smooth','in','out'].includes(ease))throw Error('Некорректная анимация');
 const normal=o.стили?.normal;
 let from;
 if(tint){
  const fallback=prop==='цвет_тени'?'чёрный':prop==='цвет_рамки'?'белый':prop==='цвет'&&o.тип!=='текст'?'белый':o.цвет;
  from=color(normal?.[prop]??fallback);target=color(target);
 }else{
  target=num(target);
  if(['ширина','высота','размер'].includes(prop)&&target<=0)throw Error('Размер должен быть положительным');
  if(style&&target<0)throw Error('Отрицательное значение оформления');
  if(prop==='значение')target=clamp(target,o.минимум??0,o.максимум??1);
  from=num(style?normal?.[prop]??0:o[prop]);
 }
 const key=String(n)+'\0'+prop;
 const anim={o,prop,from,to:target,time:0,duration:seconds,ease,tint,style};
 guiAnimations15.delete(key);
 if(!seconds){guiSample95(anim,1);return}
 guiAnimations15.set(key,anim);
});
function guiSample95(a,v){
 const target=a.effect?(a.o.эффекты??={}):a.style?((a.o.стили??={}).normal??={}):a.o;
 if(a.tint){
  target[a.prop]='#'+a.from.map((start,i)=>Math.round(255*clamp(start+(a.to[i]-start)*v,0,1)).toString(16).padStart(2,'0')).join('');
 }else target[a.prop]=a.from+(a.to-a.from)*v;
}
add('гуи_анимация_эффекта','гуи_анимация_эффекта(имя, эффект, цель, секунды, кривая)','Плавно изменить эффект. Начало берётся из текущего или унаследованного значения. Кривые linear, smooth, in и out.',(name,prop,target,seconds=1,ease='linear')=>{
 const o=guiGet12(name);checkedEffect34(prop,target);
 if(!Number.isFinite(seconds)||seconds<0||!['linear','smooth','in','out'].includes(ease))throw Error('Некорректная анимация эффекта');
 const key=String(name)+'\0fx:'+prop,from=inheritedEffects34(o)[prop]??(prop==='альфа'?1:0);
 guiAnimations15.delete(key);
 if(seconds===0){(o.эффекты??={})[prop]=target;return}
 guiAnimations15.set(key,{o,prop,from,to:target,duration:seconds,time:0,ease,effect:true});
});
function guiTick15(dt){for(let [k,a] of guiAnimations15){if(widgets.get(a.o.имя)!==a.o){guiAnimations15.delete(k);continue}a.time+=dt;let t=Math.min(1,a.time/a.duration),v=a.ease==='smooth'?t*t*(3-2*t):a.ease==='in'?t*t:a.ease==='out'?1-(1-t)**2:t;guiSample95(a,v);if(t>=1){guiAnimations15.delete(k);guiEmit12(a.o.имя,'animationend',{}, {свойство:a.prop})}}}
function guiStyles15(e,o){const rgb=v=>'rgb('+color(v).map(x=>Math.round(x*255)).join(',')+')';const {state,style:s}=widgetStyle31(e,o);e.dataset.state=state;
 const family=widgetFont31(e,o);e.style.fontFamily=family;
 if(o.пропорции){e.style.height='auto';e.style.aspectRatio=String(o.пропорции)}
 for(let [k,v] of Object.entries(s)){if(k==='фон')e.style.backgroundColor=rgb(v);if(k==='цвет')e.style.color=rgb(v);if(k==='прозрачность')e.style.opacity=v;if(k==='размер')e.style.fontSize=v+'px'}
 if(s.рамка!==undefined){e.style.borderStyle='solid';e.style.borderWidth=s.рамка+'px';e.style.borderColor=rgb(s.цвет_рамки||'белый')}if(s.радиус!==undefined)e.style.setProperty('border-radius',s.радиус+'px','important');if(s.тень)e.style.boxShadow='0 0 '+s.тень+'px '+rgb(s.цвет_тени||'чёрный');
 let m=o.маска;if(m&&m.тип!=='нет'){let r=50-m.отступ;e.style.clipPath=m.тип==='круг'?`circle(${r}% at 50% 50%)`:m.тип==='эллипс'?`ellipse(${r}% ${r}% at 50% 50%)`:`inset(${m.отступ}%)`}
 if(o.девять){let a=asset(o.девять.изображение,'image');e.style.borderStyle='solid';e.style.borderWidth=o.девять.ширина+'px';e.style.borderImageSource='url("'+a.data+'")';e.style.borderImageSlice=o.девять.срезы.join(' ')+' fill';e.style.borderImageRepeat='stretch'}
}
function guiScreen15(){if(!uiLayer)return;let r=hud.parentElement.getBoundingClientRect();guiScale15=1;if(guiResolution15){let [w,h]=guiResolution15;guiScale15=Math.min(r.width/w,r.height/h);Object.assign(uiLayer.style,{inset:'auto',left:(r.width-w*guiScale15)/2+'px',top:(r.height-h*guiScale15)/2+'px',width:w+'px',height:h+'px',transform:`scale(${guiScale15})`,transformOrigin:'0 0'})}else Object.assign(uiLayer.style,{inset:'0',width:'',height:'',transform:''})}

const guiEvents12=new Map();let guiDrag12=null;const guiGestures19=new Map(),guiUps91=new WeakSet(),guiListeners19=new AbortController();
window.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&tooltip32)hideTooltip32()},{signal:guiListeners19.signal});
window.addEventListener('pointerdown',ev=>{if(contextMenu33&&!contextMenu33.node.contains(ev.target))closeContext33(false)},{capture:true,signal:guiListeners19.signal});
window.addEventListener('blur',()=>closeContext33(false),{signal:guiListeners19.signal});
window.addEventListener('blur',hideTooltip32,{signal:guiListeners19.signal});
window.addEventListener('pointerup',ev=>{let gesture=guiGestures19.get(ev.pointerId);if(!gesture)return;let target=ev.target?.closest?.('[data-widget]');if(target&&uiLayer?.contains(target))return;gesture.last=ev;cancelPointer91(ev.pointerId,'outside')},{capture:true,signal:guiListeners19.signal});
window.addEventListener('blur',()=>guiCancel12('blur'),{signal:guiListeners19.signal});
function guiGet12(n){let o=widgets.get(String(n));if(!o)throw Error('Нет GUI: '+n);return o}
function guiNode12(n){return guiNodes32.get(String(n))}
function guiEmit12(n,type,ev,extra={}){let e=guiNode12(n),r=e?.getBoundingClientRect()||{left:0,top:0};let data={тип:type,имя:n,х:(ev.clientX??r.left)-r.left,у:(ev.clientY??r.top)-r.top,экран_х:ev.clientX??0,экран_у:ev.clientY??0,кнопка:ev.button??0,кнопки:ev.buttons??0,shift:!!ev.shiftKey,ctrl:!!ev.ctrlKey,alt:!!ev.altKey,указатель:ev.pointerId||0,тип_указателя:ev.pointerType||'mouse',...extra};if(guiQueue15.length>=1024)guiQueue15.shift();guiQueue15.push({...data});guiEvents12.set(n+':'+type,data);guiEvents12.set(n,data);pressed.add('гуи:'+n+':'+type)}
add('гуи_контейнер','гуи_контейнер(имя, х, у, ширина, высота, layout)','Контейнер: absolute, row, column или grid. Координаты в процентах.',(n,x=0,y=0,w=100,h=100,layout='absolute')=>{if(!['absolute','row','column','grid'].includes(layout))throw Error('Неизвестный layout');let o=widget(n,'',x,y,w,h,'панель','#22282c');o.layout=layout;o.промежуток=0;o.отступ=0;o.столбцы=2;return o});
add('гуи_родитель','гуи_родитель(имя, родитель)','Назначить контейнер; пустая строка — корень. Циклы запрещены.',(n,parent='')=>{let o=guiGet12(n);parent=String(parent);if(parent){if(windows33.get(o.имя)?.o===o)throw Error('Игровое окно должно оставаться в корне GUI');let p=guiGet12(parent);if(p.тип!=='панель')throw Error('Родитель GUI должен быть контейнером или панелью');let depth=0;for(let q=p;q;q=q.родитель?guiGet12(q.родитель):null){if(q===o)throw Error('Цикл GUI');if(++depth>32)throw Error('Иерархия GUI глубже 32')}}o.родитель=parent;return o});
add('гуи_единицы','гуи_единицы(имя, единицы)','Единицы позиции и размера: px или %. Значения не пересчитываются.',(n,unit='%')=>{if(!['px','%'].includes(unit))throw Error('Единицы GUI: px или %');guiGet12(n).единицы=unit});
add('гуи_якорь','гуи_якорь(имя, х, у, pivot_х, pivot_у)','Якорь и pivot от 0 до 1; х/у виджета становятся смещением от якоря.',(n,x=0,y=0,px=0,py=0)=>{Object.assign(guiGet12(n),{якорьХ:clamp(num(x),0,1),якорьУ:clamp(num(y),0,1),пивотХ:clamp(num(px),0,1),пивотУ:clamp(num(py),0,1)})});
add('гуи_перетаскивание','гуи_перетаскивание(имя, включено, принимает)','Разрешить перемещение и/или приём drop. События: dragstart, drag, dragend, dragenter, dragleave, drop, cancel.',(n,on=true,accept=false)=>{Object.assign(guiGet12(n),{перетаскивать:!!on,принимать:!!accept})});
add('гуи_касание','гуи_касание(имя, режим)','Поведение сенсорного ввода: auto, none, pan-x, pan-y. none разрешает собственные жесты без прокрутки браузером.',(n,mode='auto')=>{if(!['auto','none','pan-x','pan-y'].includes(mode))throw Error('Неизвестный режим касания');guiGet12(n).касание=mode});
add('гуи_событие','гуи_событие(имя, тип)','Последнее событие виджета или выбранного типа; координаты в CSS-пикселях, кнопки и модификаторы. Пусто, если события не было.',(n,type='')=>guiEvents12.get(String(n)+(type?':'+String(type):''))||null);
add('гуи_границы','гуи_границы(имя)','Фактические экранные границы после рендера в CSS-пикселях.',n=>{guiGet12(n);let r=guiNode12(n)?.getBoundingClientRect();return r?{х:r.left,у:r.top,ширина:r.width,высота:r.height}:null});
function cancelPointer91(id,reason){
 const gesture=guiGestures19.get(id);
 guiGestures19.delete(id);
 if(guiDrag12?.id!==id){
  if(gesture&&widgets.has(gesture.name))guiEmit12(gesture.name,'cancel',gesture.last,{причина:reason});
  return;
 }
 const d=guiDrag12;guiDrag12=null;
 const o=widgets.get(d.name);
 if(d.target&&widgets.has(d.target))guiEmit12(d.target,'dragleave',d.last,{источник:d.name});
 if(o){o.х=d.x;o.у=d.y;guiEmit12(d.name,'cancel',d.last,{причина:reason})}
 if(d.node.hasPointerCapture(d.id))d.node.releasePointerCapture(d.id);
}
function guiCancel12(reason='cancel'){
 for(const id of guiGestures19.keys())cancelPointer91(id,reason);
 if(guiDrag12)cancelPointer91(guiDrag12.id,reason);
}
// Ignore the entire moving subtree. A label inside a slot may handle
// ordinary clicks while the slot itself accepts drops.
function dropTarget91(d,ev){
 const first=document.elementsFromPoint(ev.clientX,ev.clientY).find(el=>!d.node.contains(el));
 let node=first?.closest('[data-widget]');
 while(node&&uiLayer?.contains(node)){
  const name=node.dataset.widget,o=widgets.get(name);
  if(!o||o.отключен||!o.видимый)return null;
  if(o.принимать&&!o.сквозной)return name;
  node=node.parentElement?.closest('[data-widget]');
 }
 return null;
}
function updateDrop91(d,ev){
 const target=dropTarget91(d,ev);
 if(target===d.target)return;
 if(d.target&&widgets.has(d.target))guiEmit12(d.target,'dragleave',ev,{источник:d.name});
 if(target)guiEmit12(target,'dragenter',ev,{источник:d.name});
 d.target=target;
}
add('гуи_отмени_перетаскивание','гуи_отмени_перетаскивание(причина?)','Отменить drag и вернуть исходное положение.',guiCancel12);
function guiBind12(e,n){if(e.dataset.pointer12)return;e.dataset.pointer12='1';
 const stop=ev=>{if(guiGet12(n).поглощать!==false)ev.stopPropagation()};
 e.addEventListener('pointerdown',ev=>{let o=guiGet12(n);if(o.отключен)return;stop(ev);if(!guiGestures19.has(ev.pointerId))guiGestures19.set(ev.pointerId,{name:n,last:ev,hover:n});guiEmit12(n,'down',ev);if(!o.перетаскивать||ev.button!==0||guiDrag12)return;ev.preventDefault();e.setPointerCapture(ev.pointerId);guiDrag12={name:n,node:e,id:ev.pointerId,x:o.х,y:o.у,sx:ev.clientX,sy:ev.clientY,last:ev,target:null};guiEmit12(n,'dragstart',ev)});
 e.addEventListener('pointermove',ev=>{let o=guiGet12(n);let gesture=guiGestures19.get(ev.pointerId);if(gesture){gesture.last=ev;if(ev.pointerType==='touch'&&guiDrag12?.id!==ev.pointerId){let hit=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-widget]'),target=hit&&uiLayer?.contains(hit)?hit.dataset.widget:null;if(target!==gesture.hover){if(gesture.hover)guiEmit12(gesture.hover,'leave',ev);if(target)guiEmit12(target,'enter',ev);gesture.hover=target}}}guiEmit12(n,'move',ev);let d=guiDrag12;if(!d||d.name!==n||d.id!==ev.pointerId)return;stop(ev);d.last=ev;let r=e.parentElement.getBoundingClientRect(),unit=o.единицы||'%';o.х=d.x+(ev.clientX-d.sx)*(unit==='px'?1/guiScale15:100/Math.max(1,r.width));o.у=d.y+(ev.clientY-d.sy)*(unit==='px'?1/guiScale15:100/Math.max(1,r.height));updateDrop91(d,ev);guiEmit12(n,'drag',ev)});
 e.addEventListener('pointerup',ev=>{
  stop(ev);
  // A cancelled gesture may still receive a physical release. Preserve
  // bubbling to parents for legitimate releases from a child control.
  if(!guiGestures19.delete(ev.pointerId)&&!guiUps91.has(ev))return;
  guiUps91.add(ev);
  if(ev.pointerType==='touch'&&guiDrag12?.id!==ev.pointerId){let hit=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-widget]'),target=hit&&uiLayer?.contains(hit)?hit.dataset.widget:null;guiEmit12(target||n,target?'up':'cancel',ev)}else guiEmit12(n,'up',ev);let d=guiDrag12;if(!d||d.name!==n||d.id!==ev.pointerId)return;if(d.last.clientX!==d.sx||d.last.clientY!==d.sy||d.target)updateDrop91(d,ev);guiDrag12=null;if(d.target)guiEmit12(d.target,'drop',ev,{источник:n});guiEmit12(n,'dragend',ev,{цель:d.target||''});try{e.releasePointerCapture(ev.pointerId)}catch{}});
 for(let type of ['pointercancel','lostpointercapture'])e.addEventListener(type,ev=>{
  if(guiGestures19.has(ev.pointerId)||guiDrag12?.id===ev.pointerId)cancelPointer91(ev.pointerId,type);
 });
 for(let [dom,type] of [['pointerenter','enter'],['pointerleave','leave'],['dblclick','double'],['contextmenu','context']])e.addEventListener(dom,ev=>{stop(ev);if(dom==='contextmenu')ev.preventDefault();guiEmit12(n,type,ev)});
 e.addEventListener('wheel',ev=>{stop(ev);if(guiGet12(n).поглощать!==false)ev.preventDefault();guiEmit12(n,'wheel',ev,{дельтаХ:ev.deltaX,дельтаУ:ev.deltaY,режим:ev.deltaMode})},{passive:false});
}
function renderUI(){frameEffects34.clear();for(const name of widgetEffects34.keys())if(!widgets.has(name))clearEffect34(name);frameFonts31.clear();renderUIBase12();guiScreen15();for(let [n,o] of widgets){let e=guiNode12(n);if(!e)continue;const win=windows33.get(n);let parent=win?.o===o?windowHost33(win):o.родитель?guiNode12(o.родитель):uiLayer;if(parent&&e.parentElement!==parent)parent.insertBefore(e,parent===uiLayer?floatingRoot33:null);let unit=o.единицы||'%',flow=o.родитель&&widgets.get(o.родитель)?.layout&&widgets.get(o.родитель).layout!=='absolute';if(!o.мир){e.style.position=flow?'relative':'absolute';e.style.left=flow?'auto':`calc(${(o.якорьХ||0)*100}% + ${o.х}${unit})`;e.style.top=flow?'auto':`calc(${(o.якорьУ||0)*100}% + ${o.у}${unit})`;e.style.width=o.ширина+unit;e.style.height=o.высота+unit;}e.inert=!!o.отключен;e.style.flexShrink='0';if(o.пивотХ||o.пивотУ)e.style.transform=`translate(${-(o.пивотХ||0)*100}%,${-(o.пивотУ||0)*100}%)`;e.style.zIndex=String(Math.trunc(o.слой||0));e.style.opacity=String(clamp(o.прозрачность??1,0,1));e.style.overflow=o.прокрутка?'auto':o.обрезка===false?'visible':'hidden';e.style.pointerEvents=o.отключен||o.сквозной?'none':o.перетаскивать||o.принимать||o.ввод||o.подсказка||o.пунктыМеню?.length||o.тип==='кнопка'||o.прокрутка?'auto':'none';e.style.touchAction=o.перетаскивать?'none':o.касание||'auto';e.setAttribute('aria-disabled',String(!!o.отключен));if(o.layout&&o.layout!=='absolute'){e.style.display=o.видимый?(o.layout==='grid'?'grid':'flex'):'none';e.style.flexDirection=o.layout==='column'?'column':'row';e.style.alignItems='start';e.style.justifyContent='start';e.style.gap=Math.max(0,+o.промежуток||0)+'px';e.style.padding=Math.max(0,+o.отступ||0)+'px';e.style.gridTemplateColumns=`repeat(${Math.max(1,Math.min(32,Math.trunc(o.столбцы||2)))},minmax(0,1fr))`}
 if(o.ретро===false){if(o.тип==='картинка'||o.изображение)e.style.backgroundImage='url("'+asset(o.изображение||o.текст,'image').data+'")';if(o.тип==='текст'||o.тип==='кнопка')e.style.fontSize=o.размер+'px'}e.style.imageRendering=o.фильтр==='linear'?'auto':'pixelated';renderControl12(e,o);guiStyles15(e,o);let effects=frameEffect34(o);
 if((o.тип==='картинка'||o.изображение)&&o.ретро!==false&&effects.пикселизация!==undefined&&effects.квантизация===undefined)effects={...effects,квантизация:0.001};
 renderEffects34(n,e,o,effects);guiBind12(e,n);
 if(o.пунктыМеню?.length){bindContext33(e);e.setAttribute('aria-haspopup','menu')}else if(e.hasAttribute('aria-haspopup'))e.removeAttribute('aria-haspopup');
 if(o.подсказка||o.пунктыМеню?.length){if(o.подсказка)bindTooltip32(e);if(!o.сквозной&&e.tagName!=='BUTTON'&&!e.querySelector('input,select,textarea,button')){e.tabIndex=0;e.dataset.tipFocus32='1'}}
 if(((!o.подсказка&&!o.пунктыМеню?.length)||o.сквозной)&&e.dataset.tipFocus32){e.removeAttribute('tabindex');delete e.dataset.tipFocus32}
 }applyPages32();refreshWindows33();paintLabels111();placeTooltip32();
 if(contextMenu33&&(!uiLayer.contains(contextMenu33.owner)||!contextMenu33.owner.getClientRects().length||contextMenu33.owner.closest('[inert]')))closeContext33(false);releaseFonts31(frameFonts31);renderViewports12();
}

function renderUIBase12(){if(!uiLayer){uiLayer=document.createElement('div');uiLayer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3';hud.parentElement.append(uiLayer)}for(const [name,node] of guiNodes32){
 if(!widgets.has(name)||node.dataset.kind!==widgets.get(name).тип){node.remove();guiNodes32.delete(name)}
}for(let [n,o] of widgets){let e=guiNodes32.get(n);if(!e){e=document.createElement(o.тип==='кнопка'?'button':'div');e.dataset.widget=n;guiNodes32.set(n,e);e.addEventListener('click',ev=>{ev.stopPropagation();pressed.add(n.startsWith('@answer')?'диалог:'+n.slice(7):'гуи:'+n)});uiLayer.insertBefore(e,floatingRoot33)}let css=`position:absolute;left:${o.х}%;top:${o.у}%;width:${o.ширина}%;height:${o.высота}%;display:${o.видимый?'flex':'none'};align-items:center;justify-content:center;white-space:pre-wrap;overflow:hidden;font-size:${o.размер}px;`;let c='rgb('+color(o.цвет).map(v=>Math.round(v*255)).join(',')+')';e.style.cssText=css+(o.тип==='кнопка'?`pointer-events:auto;background:${c};color:white;cursor:pointer;`:o.тип==='панель'?`background:${c};`:o.тип==='полоса'?`background:linear-gradient(to right,${c} ${clamp(o.значение,0,1)*100}%,#222 ${clamp(o.значение,0,1)*100}%);`:o.тип==='картинка'?`background:center/contain no-repeat url("${asset(o.текст,'image').data}");`:`color:${c};text-shadow:1px 2px #000;`);e.dataset.kind=o.тип;e.className='retro-widget';if(o.мир){let [x,y,z,w,h]=o.мир,dx=x-cam.х,dy=y-cam.у,dz=z-cam.з,a=rad(cam.поворот),b=rad(cam.наклон),X=dx*Math.cos(a)-dz*Math.sin(a),Z=dx*Math.sin(a)+dz*Math.cos(a),Y=dy*Math.cos(b)-Z*Math.sin(b),D=dy*Math.sin(b)+Z*Math.cos(b),f=canvas.clientHeight/(2*Math.tan(rad(cam.обзор)/2));if(D<=.1)e.style.display='none';else{e.style.left=(canvas.clientWidth/2+X*f/D-w*f/D/2)+'px';e.style.top=(canvas.clientHeight/2-Y*f/D-h*f/D/2)+'px';e.style.width=w*f/D+'px';e.style.height=h*f/D+'px'}}if(o.тип==='картинка'||o.изображение){let im=asset(o.изображение||o.текст,'image');e.style.backgroundImage='url("'+guiImage34(im,o,frameEffect34(o))+'")';e.style.backgroundSize='100% 100%';e.style.backgroundRepeat='no-repeat'}if(o.угол)e.style.transform='perspective(500px) rotateX('+o.угол[0]+'deg) rotateY('+o.угол[1]+'deg) rotateZ('+o.угол[2]+'deg)';if(o.тип==='кнопка'||o.тип==='текст'){
 // Smooth labels are DOM text. Building a pixel surface first discarded it
 // immediately, even for an unchanged status line in a paused scene.
 if(o.ретро===false){
  const text=String(o.текст);
  if(e.firstElementChild||e.textContent!==text)e.textContent=text;
  if(e.dataset.sig)delete e.dataset.sig;
  if(e.getAttribute('aria-label')!==text)e.setAttribute('aria-label',text);
  continue;
 }
}}}
// Read final logical boxes after parenting, layout, styling and window visibility.
// Keep reads together: replacing a canvas must not force layout per label.
function paintLabels111(){
 const pending=[];
 for(const [name,o] of widgets){
  if(o.ретро===false||!o.видимый||(o.тип!=='текст'&&o.тип!=='кнопка'))continue;
  const e=guiNode12(name),w=e.clientWidth,h=e.clientHeight;
  if(!w||!h)continue;
  const density=frameEffect34(o).пикселизация===undefined?textFX09:0;
  const width=clamp(Math.round(w/(1+density)),1,1024),height=clamp(Math.round(h/(1+density)),1,768);
  const family=e.style.fontFamily||'monospace',size=parseFloat(e.style.fontSize)||o.размер;
  const ink=e.style.color,text=String(o.текст);
  const sig=[width,height,size,ink,density,family,text].join('|');
  if(e.dataset.sig!==sig||e.firstElementChild?.tagName!=='CANVAS'){
   pending.push({e,width,height,size,ink,density,family,text,sig});
  }
 }
 for(const {e,width,height,size,ink,density,family,text,sig} of pending){
  const current=e.firstElementChild;
 const cc=current?.tagName==='CANVAS'?current:document.createElement('canvas');
 const resized=cc.width!==width||cc.height!==height;
 if(cc.width!==width)cc.width=width;
 if(cc.height!==height)cc.height=height;
 let ctx=cc.getContext('2d');
 if(!resized&&cc===current){
  if(typeof ctx.reset==='function')ctx.reset();else cc.width=width;
 }
 ctx.font='bold '+Math.max(5,Math.round(size/(1+density)))+'px '+family;ctx.fillStyle=ink;ctx.textBaseline='middle';ctx.textAlign='center';
 const lines=[];
 for(let para of text.split('\n')){let line='';for(let word of para.split(/\s+/)){let next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>width-4){lines.push(line);line=word}else line=next}lines.push(line)}
 const lh=Math.max(6,size*1.12/(1+density));
 lines.forEach((v,i)=>{ctx.shadowColor='black';ctx.shadowOffsetY=1;ctx.fillText(v,width/2,height/2+(i-(lines.length-1)/2)*lh,width-2)});
 cc.style.cssText='width:100%;height:100%;image-rendering:pixelated;pointer-events:none';
 if(cc!==current)e.replaceChildren(cc);
 e.setAttribute('aria-label',text);e.dataset.sig=sig;
 }
}
add('в_инвентарь','в_инвентарь(предмет, количество)','Добавить предметы в инвентарь.',(n,k=1)=>{n=String(n);inventory.set(n,(inventory.get(n)||0)+Math.max(0,Math.floor(num(k))));return inventory.get(n)});add('из_инвентаря','из_инвентаря(предмет, количество)','Убрать предметы, возвращает да при успехе.',(n,k=1)=>{n=String(n);k=Math.max(0,Math.floor(num(k)));let a=inventory.get(n)||0;if(a<k)return false;inventory.set(n,a-k);return true});add('предметов','предметов(имя)','Количество предметов.',n=>inventory.get(String(n))||0);add('инвентарь','инвентарь()','Массив пар [имя, количество].',()=>[...inventory].filter(x=>x[1]>0));
add('диалог','диалог(имя, текст, варианты)','Показать диалог и кнопки. События при "диалог:0", "диалог:1" и т.д.',(n,t,opts=['Далее'])=>{api.закрой_диалог();if(!Array.isArray(opts)||opts.length>5)throw Error('До 5 ответов');dialogue=String(n);api.меню(true);api.гуи_панель('@dialog',8,52,84,46,dialogStyle09.bg);let w=api.гуи_текст('@speech',n+'\n'+t,dialogStyle09.portrait?28:10,53,dialogStyle09.portrait?62:80,17,dialogStyle09.text);w.размер=dialogStyle09.size;if(dialogStyle09.portrait)api.гуи_картинка('@portrait',dialogStyle09.portrait,10,54,16,16);if(dialogStyle09.voice)playVoice09(dialogStyle09.voice);opts.forEach((v,i)=>{let o=api.гуи_кнопка('@answer'+i,v,12,71+i*5,76,5,dialogStyle09.button);o.размер=14})});add('закрой_диалог','закрой_диалог()','Убрать диалог и вернуть управление.',()=>{speech092=null;answers092=[];dialogBranch09=null;stopVoice09();for(let n of [...widgets.keys()])if(n==='@dialog'||n==='@speech'||n==='@portrait'||n.startsWith('@answer'))widgets.delete(n);if(dialogue!==null)api.меню(false);dialogue=null});
const gameData66=new LiterGameData.GameData((event,data)=>{if(canvas.id==='scene')queueGameDataEvent66(event,data)});let legacyImportCount66=0;
function gameSnapshot66(v){return LiterGameData.gameSnapshot({v,inv:[...inventory],quests:[...quests092],story:[...story092],meta:gameData66.snapshot()})}
function restoreGameSnapshot66(raw){
 const p=LiterGameData.gameSnapshot(raw),inv=new Map(p.inv),quests=new Map(p.quests),story=new Map(p.story);
 if(p.meta!==null)gameData66.restore(p.meta);
 inventory.clear();for(const [k,v] of inv)inventory.set(k,v);quests092.clear();for(const [k,v] of quests)quests092.set(k,v);story092.clear();for(const [k,v] of story)story092.set(k,v);
 return p.v
}
function readGameSlot66(kind,n,def=null){const row=gameStore66().read(kind,n);return row?restoreGameSnapshot66(row.data):def}
add('сохрани','сохрани(слот, данные)','Атомарная локальная запись внутри ID текущей игры: данные, инвентарь, задания, сюжет и игровые настройки.',(n,v)=>gameStore66().write('slot',n,gameSnapshot66(v)));
add('загрузи','загрузи(слот, по_умолчанию=пусто)','Загрузить только слот текущей игры; не меняет состояние при отсутствии или повреждении.',(n,def=null)=>readGameSlot66('slot',n,def));
add('есть_сохранение','есть_сохранение(слот)','Есть ли слот текущей игры.',n=>gameStore66().has('slot',n));
add('удали_сохранение','удали_сохранение(слот)','Удалить слот текущей игры; истина если удалён.',n=>gameStore66().remove('slot',n));
add('слоты_сохранений','слоты_сохранений()','Список локальных слотов: {имя,время,байты,повреждено}, новые сначала.',()=>gameStore66().list('slot'));
add('перенеси_старое_сохранение','перенеси_старое_сохранение(старый_слот, новый_слот=старый)','Только с явным согласием пользователя копирует старый общий слот 0.9/Beta1, не перезаписывает и не удаляет оригинал.',(old,n=old)=>{
 if(++legacyImportCount66>4)throw Error('До четырёх запросов переноса за запуск');if(!confirm('Старые версии Литера использовали общее хранилище. Разрешить скопировать старый слот «'+String(old).slice(0,80)+'» в текущую игру?\nИсходник не удаляется.'))return false;
 return gameStore66().importLegacy(old,n,true)
});
add('контрольная_точка','контрольная_точка(имя, данные)','Записать именованную контрольную точку текущей игры с инвентарём/сюжетом/настройками.',(n,v)=>gameStore66().write('checkpoint',n,gameSnapshot66(v)));
add('контрольные_точки','контрольные_точки()','Список метаданных контрольных точек; отдельно от обычных слотов.',()=>gameStore66().list('checkpoint'));
add('последняя_контрольная_точка','последняя_контрольная_точка()','Имя последней действительной точки или пусто.',()=>gameStore66().list('checkpoint').find(r=>!r.повреждено)?.имя??null);
add('восстанови_контрольную_точку','восстанови_контрольную_точку(имя=последняя, по_умолчанию=пусто)','Восстановить указанную или последнюю точку; вернуть пользовательские данные.',(n=null,def=null)=>{let store=gameStore66();n=n??store.list('checkpoint').find(r=>!r.повреждено)?.имя;if(n===undefined)return def;return readGameSlot66('checkpoint',n,def)});
add('удали_контрольную_точку','удали_контрольную_точку(имя)','Удалить отдельную контрольную точку.',n=>gameStore66().remove('checkpoint',n));
add('игровая_настройка','игровая_настройка(ключ, значение?)','Установить настройку игры или получить её (пусто, если отсутствует).',(k,v)=>v===undefined?gameData66.setting(k):gameData66.setting(k,v));
add('настройки_игры','настройки_игры()','Копия словаря игровых настроек.',()=>gameData66.settingsList());
add('удали_игровую_настройку','удали_игровую_настройку(ключ)','Удалить настройку из текущего состояния.',k=>gameData66.removeSetting(k));
add('сохрани_настройки_игры','сохрани_настройки_игры()','Сохранить настройки, достижения и выбранный язык отдельно от игровых слотов.',()=>gameStore66().write('meta','',gameData66.snapshot()));
add('загрузи_настройки_игры','загрузи_настройки_игры()','Восстановить отдельный профиль настроек, достижений и языка; истина при наличии.',()=>{let r=gameStore66().read('meta');if(!r)return false;gameData66.restore(r.data);return true});
add('локализация','локализация(таблицы, основной="ru")','Словарь кодов языка → словари строк, до 16 языков и 5000 строк. Возвращает коды.',(t,d='ru')=>gameData66.localize(t,d));
add('языки_игры','языки_игры()','Массив доступных кодов языка.',()=>gameData66.languages());
add('язык_игры','язык_игры(код?)','Установить или получить язык, событие язык_изменён.',v=>gameData66.lang(v));
add('перевод','перевод(ключ, аргументы=[])','Текст активного языка, затем основного, затем ключ. {0} и т.п. заменяются аргументами.',(k,a=[])=>gameData66.translate(k,a));
add('достижение','достижение(имя, цель=1, описание="")','Определить достижение. Получение и прогресс хранятся локально при сохранении.',(k,t=1,d='')=>gameData66.defineAchievement(k,t,d));
add('прогресс_достижения','прогресс_достижения(имя, прибавка=1)','Увеличить до цели; событие достижение:имя при первом получении.',(k,d=1)=>gameData66.addProgress(k,d));
add('данные_достижения','данные_достижения(имя)','Снимок достижения: {имя,цель,описание,прогресс,получено}.',k=>gameData66.achievement(k));
add('достижения','достижения()','Массив определённых достижений.',()=>gameData66.achievements());


add('физика','физика(объект, масса, упругость, трение)','Динамическое тело с гравитацией, AABB и отскоком.',(o,m=1,b=.25,f=.8)=>{o=obj(o);if(rigid.entries.has(o))throw Error('Сначала снимите твёрдое тело');if(o.тип==='местность')throw Error('Рельеф статический');o.твердый=true;let p={масса:Math.max(.01,num(m)),упругость:clamp(num(b),0,1),трение:clamp(num(f),0,1),х:0,у:0,з:0};bodies.set(o,p);return p});add('импульс','импульс(объект, х, у, з)','Применить импульс к телу.',(o,x,y,z)=>{let p=bodies.get(obj(o));if(!p)throw Error('Сначала включи физику');p.х+=num(x)/p.масса;p.у+=num(y)/p.масса;p.з+=num(z)/p.масса});add('скорость_тела','скорость_тела(объект)','Получить изменяемый вектор скорости.',o=>{let p=bodies.get(obj(o));if(!p)throw Error('Нет физики');return p});add('стоп_физика','стоп_физика(объект)','Остановить физику тела.',o=>bodies.delete(obj(o)));
const springs24 = new Map();
let nextSpring24 = 1;
add('пружина','пружина(объектА, объектБ, длина, жёсткость, демпфирование)','Создать линейную пружину между центрами объектов. Объект без физики служит точкой крепления.',(one,two,length,stiffness=20,damping=1)=>{
 const a=obj(one), b=obj(two);
 if(a===b || (!bodies.has(a) && !bodies.has(b)))throw Error('Нужны два разных объекта и хотя бы одно динамическое тело');
 const rest=length===undefined?Math.hypot(b.х-a.х,b.у-a.у,b.з-a.з):num(length);
 stiffness=num(stiffness);damping=num(damping);
 if(rest<0 || stiffness<0 || damping<0)throw Error('Параметры пружины должны быть неотрицательными');
 if(springs24.size>=4096)throw Error('Лимит пружин: 4096');
 const id=nextSpring24++;
 springs24.set(id,{a,b,rest,stiffness,damping});
 return id;
});
add('удали_пружину','удали_пружину(номер)','Открепить пружину. Возвращает да, если крепление существовало.',id=>springs24.delete(num(id)));
function updateSprings24(dt){
 for(const [id,{a,b,rest,stiffness,damping}] of springs24){
  if(!aliveEntity(a)||!aliveEntity(b)){springs24.delete(id);continue}
  const dx=b.х-a.х,dy=b.у-a.у,dz=b.з-a.з,length=Math.hypot(dx,dy,dz);
  if(length<1e-10)continue;
  const nx=dx/length,ny=dy/length,nz=dz/length,va=bodies.get(a),vb=bodies.get(b);
  const relative=((vb?.х??0)-(va?.х??0))*nx+((vb?.у??0)-(va?.у??0))*ny+((vb?.з??0)-(va?.з??0))*nz;
  const impulse=(stiffness*(length-rest)+damping*relative)*dt;
  if(va){va.х+=nx*impulse/va.масса;va.у+=ny*impulse/va.масса;va.з+=nz*impulse/va.масса}
  if(vb){vb.х-=nx*impulse/vb.масса;vb.у-=ny*impulse/vb.масса;vb.з-=nz*impulse/vb.масса}
 }
}
// Sweep the translating body against the same upright colliders used by coll().
function sweepBody(body, target, displacement) {
 const angle = rad(target.поворот || 0), cos = Math.cos(angle), sin = Math.sin(angle);
 const dx = body.х - target.х, dz = body.з - target.з;
 const start = [dx*cos-dz*sin, body.у-target.у, dx*sin+dz*cos];
 const [vx,vy,vz] = displacement;
 const delta = [vx*cos-vz*sin,vy,vx*sin+vz*cos];
 const radius = Math.max(body.ширина,body.глубина)/2;
 const half = [target.ширина/2+radius,(target.высота+body.высота)/2,target.глубина/2+radius];
 let enter = -Infinity, leave = Infinity, normal = null;
 function clip(lo,hi,n) {
  if(lo>enter){enter=lo;normal=n}
  leave=Math.min(leave,hi);
  return enter<=leave;
 }
 function slab(axis) {
  const p=start[axis], d=delta[axis], h=half[axis];
  if(d===0)return Math.abs(p)<h;
  const first=(-h-p)/d, last=(h-p)/d, n=[0,0,0];
  n[axis]=-Math.sign(d);
  return clip(Math.min(first,last),Math.max(first,last),n);
 }
 if(!slab(1))return null;
 if(colliders09.get(target)==='сфера'){
  const [x,,z]=start,[a,,b]=delta, r=radius+Math.max(target.ширина,target.глубина)/2;
  const speed2=a*a+b*b, offset=x*x+z*z-r*r;
  if(speed2===0){if(offset>=0)return null}
  else{
   const dot=x*a+z*b, disc=dot*dot-speed2*offset;
   if(disc<=0)return null;
   const root=Math.sqrt(disc), t=(-dot-root)/speed2;
   if(!clip(t,(-dot+root)/speed2,[(x+t*a)/r,0,(z+t*b)/r]))return null;
  }
 }else if(!slab(0)||!slab(2))return null;
 if(enter < -1e-10 || enter>1 || leave<=0 || !normal)return null;
 const [nx,ny,nz]=normal;
 return {t:Math.max(0,enter),normal:[nx*cos+nz*sin,ny,-nx*sin+nz*cos]};
}
function advanceContinuous(body, velocity, seconds) {
 const padding=Math.SQRT2*Math.max(body.ширина,body.глубина)/2;
 const initialFoot=body.у-body.высота/2;
 for(let bounce=0;bounce<8 && seconds>0;bounce++){
  const delta=[velocity.х*seconds,velocity.у*seconds,velocity.з*seconds];
  const endX=body.х+delta[0],endZ=body.з+delta[2];
  let earliest=null;
  for(const target of candidates22(Math.min(body.х,endX)-padding,Math.min(body.з,endZ)-padding,Math.max(body.х,endX)+padding,Math.max(body.з,endZ)+padding)){
   if(target===body || (velocity.контакт && bodies.get(target)?.контакт) || !target.твердый || target.тип==='местность' || !layerMatch09(body,target))continue;
   const hit=sweepBody(body,target,delta);
   if(hit && (!earliest || hit.t<earliest.t))earliest=hit;
  }
  const fraction=earliest?.t ?? 1;
  body.х+=delta[0]*fraction;body.у+=delta[1]*fraction;body.з+=delta[2]*fraction;
  if(!earliest)break;
  const [x,y,z]=earliest.normal;
  const speed=velocity.х*x+velocity.у*y+velocity.з*z;
  const impulse=-speed*(1+(y>.99 && -speed<.5 ? 0 : velocity.упругость));
  velocity.х+=impulse*x;velocity.у+=impulse*y;velocity.з+=impulse*z;
  body.х+=x*1e-8;body.у+=y*1e-8;body.з+=z*1e-8;
  seconds*=1-fraction;
 }
 const ground=groundAt(body.х,body.з,initialFoot+.2);
 if(velocity.у<0 && body.у-body.высота/2<ground){
  body.у=ground+body.высота/2;velocity.у=Math.abs(velocity.у)<.5?0:-velocity.у*velocity.упругость;
 }
}
add('непрерывная_коллизия','непрерывная_коллизия(тело, включена)','Проверить путь до препятствия. Два тела с включёнными парными контактами и непрерывной коллизией учитывают относительное движение.',(object,enabled=true)=>{
 const velocity=api.скорость_тела(object);
 if(typeof enabled!=='boolean')throw Error('Ожидается логическое значение');
 return velocity.непрерывная=enabled;
});
add('твёрдое_тело','твёрдое_тело(объект, режим, масса, форма)','Создать тело с вращением. Режимы: динамическое, статическое, кинематическое, триггер.',(object,mode='динамическое',mass=1,shape)=>{
 const o=obj(object);if(bodies.has(o))throw Error('Сначала остановите прежнюю физику');
 if(o.тип==='местность')throw Error('Для рельефа используйте прежнюю физику');
 const result=rigid.add(o,mode,mass,shape??(o.тип==='шар'?'шар':'коробка'));
 o.твердый=mode!=='триггер';return result;
});
add('сними_тело','сними_тело(объект)','Удалить тело из симуляции с его соединениями.',o=>rigid.remove(obj(o)));
add('состояние_тела','состояние_тела(объект)','Режим, масса, главные моменты инерции, скорости и сон.',o=>rigid.state(obj(o)));
add('линейная_скорость','линейная_скорость(объект, вектор)','Прочитать или задать мировую скорость в единицах/с.',(o,v)=>rigid.velocity(obj(o),v,false));
add('угловая_скорость','угловая_скорость(объект, вектор)','Прочитать или задать мировую угловую скорость в градусах/с.',(o,v)=>rigid.velocity(obj(o),v,true));
add('вращательный_импульс','вращательный_импульс(объект, вектор)','Изменить угловой момент в мировых осях с учётом тензора инерции.',(o,v)=>rigid.impulse(obj(o),v,undefined,true));
add('импульс_в_точке','импульс_в_точке(объект, импульс, точка)','Приложить импульс в мировой точке. Без точки импульс прикладывается к центру масс.',(o,v,point)=>rigid.impulse(obj(o),v,point,false));
add('крутящий_момент','крутящий_момент(объект, вектор)','Установить постоянный мировой момент. Нулевой вектор прекращает воздействие.',(o,v)=>rigid.torque(obj(o),v));
add('материал_тела','материал_тела(объект, трение, упругость)','Настроить коэффициенты поверхности твёрдого тела.',(o,f=.5,r=0)=>rigid.material(obj(o),f,r));
add('шарнир','шарнир(а, б, точкаА, точкаБ, осьА, осьБ)','Соединить тела локальными точками и осями. Возвращает номер.',(a,b,pa,pb,ax,bx)=>rigid.join('шарнир',obj(a),obj(b),pa,pb,ax,bx));
add('мотор_шарнира','мотор_шарнира(номер, скорость, сила)','Скорость в градусах/с, нулевая сила выключает мотор.',(id,speed,force)=>rigid.motor(id,speed,force));
add('дистанция_тел','дистанция_тел(а, б, длина)','Удерживать расстояние между центрами. По умолчанию сохраняется начальное.',(a,b,d)=>rigid.join('дистанция',obj(a),obj(b),d));
add('скрепи_тела','скрепи_тела(а, б)','Сохранить взаимную позицию и ориентацию двух тел.',(a,b)=>rigid.join('замок',obj(a),obj(b)));
add('разъедини_тела','разъедини_тела(номер)','Удалить соединение. Возвращает да при успешном удалении.',id=>rigid.detach(id));
add('контакты_тела','контакты_тела(тело, форма)','Передача импульса между динамическими телами. Формы: шар, коробка, выкл.',(object,shape='коробка')=>{
 const velocity=api.скорость_тела(object);
 if(!['шар','коробка','выкл'].includes(shape))throw Error('Форма контакта: шар, коробка или выкл');
 velocity.контакт=shape==='выкл'?null:shape;
 return shape;
});
function pairContact25(a,b,sa,sb){
 const axes=['х','у','з'], delta=axes.map(k=>b[k]-a[k]);
 const halves=o=>[o.ширина/2,o.высота/2,o.глубина/2];
 const ha=halves(a),hb=halves(b);
 if(sa==='коробка' && sb==='коробка'){
  const depths=ha.map((h,k)=>h+hb[k]-Math.abs(delta[k]));
  const depth=Math.min(...depths);
  if(depth<0)return null;
  const axis=depths.indexOf(depth),normal=[0,0,0];
  normal[axis]=Math.sign(delta[axis])||1;
  return {depth,normal};
 }
 if(sa==='шар' && sb==='шар'){
  const distance=Math.hypot(...delta), depth=Math.max(...ha)+Math.max(...hb)-distance;
  return depth<0?null:{depth,normal:distance?delta.map(x=>x/distance):[1,0,0]};
 }
 // Outward normal from the box points towards the sphere.
 const sphereFirst=sa==='шар', center=sphereFirst?delta.map(x=>-x):delta;
 const box=sphereFirst?hb:ha,radius=Math.max(...(sphereFirst?ha:hb));
 const offset=center.map((x,k)=>x-clamp(x,-box[k],box[k]));
 const distance=Math.hypot(...offset);
 if(distance>radius)return null;
 let depth=radius-distance, normal;
 if(distance>0)normal=offset.map(x=>x/distance);
 else{
  const gaps=box.map((h,k)=>h-Math.abs(center[k])), gap=Math.min(...gaps);
  const k=gaps.indexOf(gap);
  normal=[0,0,0];normal[k]=Math.sign(center[k])||1;depth+=gap;
 }
 return {depth,normal:sphereFirst?normal.map(x=>-x):normal};
}
function resolvePair25(a,b,va,vb,contact){
 const {normal,depth}=contact,axes=['х','у','з'];
 const ia=1/va.масса,ib=1/vb.масса,total=ia+ib;
 const relative=axes.map(k=>vb[k]-va[k]);
 const closing=normal.reduce((sum,n,k)=>sum+n*relative[k],0);
 const impulse=closing<0?-(1+Math.min(va.упругость,vb.упругость))*closing/total:0;
 const tangent=relative.map((v,k)=>v-closing*normal[k]), slip=Math.hypot(...tangent);
 // Legacy friction is velocity retention: 1 is a frictionless contact.
 const friction=Math.sqrt((1-va.трение)*(1-vb.трение));
 const drag=slip?Math.min(slip/total,friction*impulse)/slip:0;
 axes.forEach((axis,k)=>{
  const push=normal[k]*depth/total;
  a[axis]-=push*ia;b[axis]+=push*ib;
  const impact=impulse*normal[k]-drag*tangent[k];
  va[axis]-=impact*ia;vb[axis]+=impact*ib;
 });
}
function solvePairs25(){
 for(const [a,va] of bodies){
  if(!a.твердый||!va.контакт)continue;
  const radius=Math.max(a.ширина,a.высота,a.глубина)/2;
  const serial=grid22.records.get(a)?.serial;
  for(const b of candidates22(a.х-radius,a.з-radius,a.х+radius,a.з+radius)){
   const vb=bodies.get(b);
   if(!vb?.контакт||!b.твердый||grid22.records.get(b).serial<=serial||!layerMatch09(a,b))continue;
   const contact=pairContact25(a,b,va.контакт,vb.контакт);
   if(contact)resolvePair25(a,b,va,vb,contact);
  }
 }
}
// Moving point against a rounded box in relative coordinates. Between crossings
// of the six face planes the squared distance to the box is a quadratic.
function movingContact26(a,b,dt){
 const keys=['х','у','з'];
 const p=keys.map(k=>b.o[k]-a.o[k]);
 const d=keys.map(k=>(b.v[k]-a.v[k])*dt);
 const ha=a.half,hb=b.half;
 const half=ha.map((n,i)=>(a.round?0:n)+(b.round?0:hb[i]));
 const radius=(a.round?a.radius:0)+(b.round?b.radius:0);
 const current=pairContact25(a.o,b.o,a.v.контакт,b.v.контакт);
 const approach=n=>d.reduce((sum,x,i)=>sum+x*n[i],0)<0;
 if(current)return current.depth>1e-9||approach(current.normal)?{...current,t:0}:null;
 if(!radius){
  let enter=0,exit=1,axis=-1;
  for(let k=0;k<3;k++){
   if(d[k]===0){if(Math.abs(p[k])>half[k])return null;continue}
   const first=(-half[k]-p[k])/d[k],last=(half[k]-p[k])/d[k];
   if(Math.min(first,last)>enter){enter=Math.min(first,last);axis=k}
   exit=Math.min(exit,Math.max(first,last));
   if(enter>exit)return null;
  }
  if(axis<0)return null;
  const normal=[0,0,0];normal[axis]=-Math.sign(d[axis]);
  return {t:enter,normal,depth:0};
 }
 const cuts=[0,1];
 for(let k=0;k<3;k++)if(d[k]!==0)for(const h of [-half[k],half[k]]){
  const t=(h-p[k])/d[k];if(t>0&&t<1)cuts.push(t);
 }
 cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++){
  const lo=cuts[i-1],hi=cuts[i];if(hi===lo)continue;
  let speed=0,dot=0,offset=-radius*radius;
  for(let k=0;k<3;k++){
   const mid=p[k]+d[k]*(lo+hi)/2;
   if(Math.abs(mid)<=half[k])continue;
   const start=p[k]+d[k]*lo-Math.sign(mid)*half[k];
   speed+=d[k]*d[k];dot+=start*d[k];offset+=start*start;
  }
  if(!speed||dot>=0)continue;
  const disc=dot*dot-speed*offset;if(disc<0)continue;
  const t=lo+offset/(-dot+Math.sqrt(disc));
  if(t<lo-1e-12||t>hi+1e-12)continue;
  const normal=p.map((x,k)=>{const v=x+t*d[k];return v-clamp(v,-half[k],half[k])});
  const length=Math.hypot(...normal);if(!length)continue;
  return {t:clamp(t,0,1),normal:normal.map(n=>n/length),depth:0};
 }
 return null;
}
function advancePairs26(group,seconds){
 const keys=['х','у','з'];
 for(let event=0;seconds>0&&event<64;event++){
  let hit=null;
  for(const a of group){
   const delta=keys.map(k=>a.v[k]*seconds);
   a.lo=keys.map((k,i)=>Math.min(a.o[k],a.o[k]+delta[i])-a.extent[i]);
   a.hi=keys.map((k,i)=>Math.max(a.o[k],a.o[k]+delta[i])+a.extent[i]);
   const padding=Math.SQRT2*Math.max(a.half[0],a.half[2]);
   const [x,,z]=delta;
   for(const obstacle of candidates22(a.o.х+Math.min(0,x)-padding,a.o.з+Math.min(0,z)-padding,a.o.х+Math.max(0,x)+padding,a.o.з+Math.max(0,z)+padding)){
    if(obstacle===a.o||!obstacle.твердый||bodies.get(obstacle)?.контакт||obstacle.тип==='местность'||!layerMatch09(a.o,obstacle))continue;
    const contact=sweepBody(a.o,obstacle,delta);
    if(contact&&(!hit||contact.t<hit.t))hit={...contact,a};
   }
  }
  group.sort((a,b)=>a.lo[0]-b.lo[0]||a.serial-b.serial);
  for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
   const a=group[i],b=group[j];
   if(b.lo[0]>a.hi[0])break;
   if(a.lo[1]>b.hi[1]||b.lo[1]>a.hi[1]||a.lo[2]>b.hi[2]||b.lo[2]>a.hi[2]||!layerMatch09(a.o,b.o))continue;
   const contact=movingContact26(a,b,seconds);
   if(contact&&(!hit||contact.t<hit.t))hit={...contact,a,b};
  }
  const elapsed=seconds*(hit?.t??1);
  for(const {o,v} of group)for(const k of keys)o[k]+=v[k]*elapsed;
  if(!hit){seconds=0;break}
  const {a,b,normal}=hit;
  if(b)resolvePair25(a.o,b.o,a.v,b.v,hit);
  else{
   const incoming=keys.reduce((sum,k,i)=>sum+a.v[k]*normal[i],0);
   const bounce=normal[1]>.99&&-incoming<.5?0:a.v.упругость;
   for(let i=0;i<3;i++){a.v[keys[i]]-=(1+bounce)*incoming*normal[i];a.o[keys[i]]+=1e-8*normal[i]}
  }
  seconds-=elapsed;
 }
 droppedContinuousSeconds26+=seconds;
 for(const {o,v,foot} of group){
  const floor=groundAt(o.х,o.з,foot+.2);
  if(v.у<0&&o.у-o.высота/2<floor){o.у=floor+o.высота/2;v.у=-v.у<.5?0:-v.у*v.упругость}
 }
}
function physics(dt){rigid.step(dt);updateSprings24(dt);let group=null;for(let [o,p] of bodies){if(!aliveEntity(o)){bodies.delete(o);continue}p.у-=(p.гравитация??12)*dt;if(p.непрерывная&&p.контакт&&o.твердый){const half=[o.ширина/2,o.высота/2,o.глубина/2],radius=Math.max(...half),round=p.контакт==='шар';(group??=[]).push({o,v:p,half,radius,round,extent:round?[radius,radius,radius]:half,serial:grid22.records.get(o).serial,foot:o.у-half[1]});continue}if(p.непрерывная){advanceContinuous(o,p,dt);continue}let h=o.высота,r=Math.max(o.ширина,o.глубина)/2;for(let k of ['х','з','у']){let n=o[k]+p[k]*dt,old=o[k];o[k]=n;let ground=groundAt(o.х,o.з,old+(k==='у'?-h/2:Infinity)+.2);if(k==='у'&&p.у<0&&o.у-h/2<=ground){o.у=ground+h/2;p.у=Math.abs(p.у)<.5?0:-p.у*p.упругость;p.х*=Math.pow(p.трение,dt*10);p.з*=Math.pow(p.трение,dt*10)}else if(coll(o.х,o.у+h/2,o.з,r,h,o,!!p.контакт)){o[k]=old;p[k]*=-p.упругость}}}if(group)advancePairs26(group,dt);solvePairs25()}
function pathfind(o,x,z,step=1){step=clamp(num(step),.5,4);let sx=Math.round(o.х/step),sz=Math.round(o.з/step),tx=Math.round(x/step),tz=Math.round(z/step),key=(a,b)=>a+','+b,start=key(sx,sz),goal=key(tx,tz),open=[{x:sx,z:sz,g:0,f:Math.abs(tx-sx)+Math.abs(tz-sz),k:start}],cost=new Map([[start,0]]),parent=new Map(),closed=new Set();for(let i=0;i<1800&&open.length;i++){open.sort((a,b)=>b.f-a.f);let q=open.pop();if(closed.has(q.k))continue;closed.add(q.k);if(q.k===goal){let out=[];for(let k=goal;k!==start;k=parent.get(k)){let [a,b]=k.split(',').map(Number);out.unshift([a*step,b*step])}return out}for(let [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){let X=q.x+a,Z=q.z+b,K=key(X,Z),g=q.g+1;if(Math.abs(X-sx)>35||Math.abs(Z-sz)>35||closed.has(K)||(cost.get(K)??Infinity)<=g)continue;if(coll(X*step,o.у+o.высота/2,Z*step,Math.max(o.ширина,o.глубина)/2,o.высота,o))continue;cost.set(K,g);parent.set(K,q.k);open.push({x:X,z:Z,k:K,g,f:g+Math.abs(tx-X)+Math.abs(tz-Z)})}}return []}
add('путь','путь(объект, х, з, шаг)','A* по сетке, возвращает массив точек [х, з] или пустой массив. После область_нпс или патруль учитывает доступные зоны и шаг контроллера.',function(o,x,z,s=1){
 o=obj(o);x=num(x);z=num(z);
 return nav97.path(o,x,z,arguments[3])??pathfind(o,x,z,s);
});add('нпс','нпс(объект, скорость)','Включить контроллер NPC.',(o,s=2)=>{o=obj(o);let a={скорость:clamp(num(s),0,20),цель:null,путь:[],таймер:0};agents.set(o,a);return a});add('иди_к','иди_к(объект, х, з | цель)','NPC строит маршрут к координатам, вектору2/3 или текущей позиции объекта/камеры; следуй обновляет позицию цели непрерывно.',(o,x,z)=>{o=obj(o);let a=agents.get(o);if(!a)throw Error('Сначала нпс');if(z===undefined){if(x?.__вектор10===2){z=x.у;x=x.х}else if(x?.__вектор10===3){z=x.з;x=x.х}else{let target=entity(x);x=target.х;z=target.з}}const goal=[num(x),num(z)];nav97.cancel(a);if(navSchedule87||nav97.active(a))a.путь=[];a.цель=goal;a.таймер=0});add('следуй','следуй(объект, цель)','NPC периодически строит путь к объекту или глаз().',(o,t)=>{o=obj(o);let a=agents.get(o);t=entity(t);if(!a)throw Error('Сначала нпс()');nav97.cancel(a);if(navSchedule87||nav97.active(a))a.путь=[];a.цель=t;a.таймер=0});add('стоп_нпс','стоп_нпс(объект)','Прекратить движение NPC.',o=>{let a=agents.get(obj(o));if(a){nav97.cancel(a);a.цель=null;a.путь=[]}});
const nav97=navigation97({add,api,agents,obj,entity,pressed,num,coll,candidates22,aliveEntity,now:()=>elapsed});
let navSchedule87=null;
add('бюджет_маршрутов','бюджет_маршрутов(за кадр, дистанция, ближний интервал, дальний интервал)','Ограничить число пересчётов пути NPC за обновление. Интервалы в секундах. Ноль отключает очередь.',(budget=8,range=32,near=.7,far=3)=>{
 budget=num(budget);range=num(range);near=num(near);far=num(far);
 if(!Number.isInteger(budget)||budget<0||budget>256||range<0||near<.05||far<near||far>3600)throw Error('Бюджет 0–256, дистанция от нуля, интервалы 0.05–3600 по возрастанию');
 navSchedule87=budget?{budget,range,near,far,queue:new Set(),processed:0}:null;
 for(const a of agents.values())a.таймер=0;
 return budget;
});
function navigate(dt){
 nav97.dispatch();
 const plan=navSchedule87;
 if(plan)plan.processed=0;
 for(let [o,a] of agents){if(!aliveEntity(o)){agents.delete(o);continue}if(!a.цель)continue;
 const profile=nav97.active(a);
 if(!Array.isArray(a.цель)&&!aliveEntity(a.цель)){
  if(profile)nav97.lost(o,a,profile);else{a.цель=null;a.путь=[]}
  continue
 }
 let t=Array.isArray(a.цель)?a.цель:[a.цель.х,a.цель.з];a.таймер-=dt;
 // A route to a fixed point stays valid until a step is blocked. Re-anchoring
 // the lattice mid-edge at each timer tick can make a walker oscillate.
 if(a.таймер<=0&&!(profile&&Array.isArray(a.цель)&&a.путь.length)){
 if(plan)plan.queue.add(o);
 else {a.таймер=.7;if(profile)nav97.plan(o,a,profile,t);else a.путь=pathfind(o,...t)}
}let q=a.путь[0];if(!q)continue;let dx=q[0]-o.х,dz=q[1]-o.з,d=Math.hypot(dx,dz),v=a.скорость*dt;
 if(profile){
  const u=d<=v?1:v/d;
  if(!nav97.move(o,a,profile,o.х+dx*u,o.з+dz*u,d<=v))continue;
 }else if(d<=v){o.х=q[0];o.з=q[1];a.путь.shift()}else{let x=o.х+dx/d*v,z=o.з+dz/d*v;if(!coll(x,o.у+o.высота/2,z,Math.max(o.ширина,o.глубина)/2,o.высота,o)){o.х=x;o.з=z;o.поворот=Math.atan2(dx,dz)*180/Math.PI}}let h=groundAt(o.х,o.з);if(Number.isFinite(h))o.у=h+o.высота/2}
 // In budgeted mode queued requests always use the latest target, even
 // when the destination changed or the NPC disappeared while waiting.
 if(plan)for(const o of plan.queue){
  plan.queue.delete(o);
  const a=agents.get(o);
  if(!a?.цель||!aliveEntity(o)||!Array.isArray(a.цель)&&!aliveEntity(a.цель))continue;
  const target=Array.isArray(a.цель)?a.цель:[a.цель.х,a.цель.з];
  a.таймер=Math.hypot(o.х-cam.х,o.з-cam.з)>plan.range?plan.far:plan.near;
  const profile=nav97.active(a);
  if(profile)nav97.plan(o,a,profile,target);else a.путь=pathfind(o,...target);
  if(++plan.processed>=plan.budget)break;
 }
}
function extraUpdate(dt){guiTick15(dt);streaming();let physicsStart20=performance.now();physicsClock23.advance(dt,physics);physicsMs20+=performance.now()-physicsStart20;navigate(dt)}

// Литер 0.6: камеры, привязки, катсцены и бой.
const cameras=new Map(),masks=new Map(),links=new Map(),fighters=new Map(),weapons=new Map(),enemies=new Map();let activeCamera='игрок',cut=null,lastHit=null;
function resetGameplay(){cameras.clear();masks.clear();links.clear();fighters.clear();weapons.clear();enemies.clear();activeCamera='игрок';cut=null;lastHit=null}
function entity(v){if(v===cam||v==='игрок'||v==='камера')return cam;if(typeof v==='string'&&cameras.has(v))return cameras.get(v);if([...cameras.values()].includes(v))return v;return obj(v)}
function cameraBy(n){if(n===cam||n==='игрок'||n==='камера')return cam;let c=[...cameras.values()].includes(n)?n:cameras.get(String(n));if(!c)throw Error('Нет камеры: '+n);return c}
add('новая_камера','новая_камера(имя, х, у, з, поворот, наклон, обзор)','Дополнительная камера, возвращает изменяемый объект.',(n,x=0,y=2,z=0,a=0,b=0,f=75)=>{n=String(n);if(n==='игрок'||n==='@timeline47'||cameras.has(n))throw Error('Имя камеры занято');let c={имя:n,х:num(x),у:num(y),з:num(z),поворот:num(a),наклон:num(b),обзор:clamp(num(f),30,120)};cameras.set(n,c);engineHandles70.add(c);return c});
add('выбери_камеру','выбери_камеру(имя)','Переключить вид. Игрок продолжает существовать.',n=>{cameraTransition47=null;activeCamera=cname(cameraBy(n))});add('активная_камера','активная_камера()','Имя текущей камеры.',()=>activeCamera);
add('видимость_камеры','видимость_камеры(объект, камера, да/нет)','Переопределить видимость объекта только в данной камере.',(o,n,v)=>{o=obj(o);n=cname(cameraBy(n));let m=masks.get(o)||new Map();m.set(n,!!v);masks.set(o,m)});
add('виден_в_камере','виден_в_камере(объект, камера)','Проверка маски видимости, без учёта поля зрения.',(o,n)=>{o=obj(o);n=cname(cameraBy(n));return !!o.видимый&&(masks.get(o)?.get(n)??true)});
add('движение','движение(скорость, бег, прыжок, гравитация, высота, радиус, чувствительность, ступень)','Гибкая настройка FPS-игрока.',(s=4,run=1.6,j=5,g=12,h=1.6,r=.28,m=.15,step=.45)=>{if(!player)throw Error('Сначала создай игрока');Object.assign(player,{speed:clamp(num(s),0,100),run:clamp(num(run),0,10),jump:clamp(num(j),0,30),gravity:clamp(num(g),0,100),h:clamp(num(h),.1,10),r:clamp(num(r),.05,5),sense:clamp(num(m),0,3),step:clamp(num(step),0,5)});if(player.traversal){player.traversal.standing=player.h;player.traversal.low=Math.min(player.h,player.traversal.low);player.traversal.crouched=false}});
add('ускорение','ускорение(разгон, торможение)','Плавное движение: коэффициенты в секунду, 0 выключает. Например 8, 12.',(a=8,b=12)=>{if(!player)throw Error('Сначала создай игрока');player.accel=clamp(num(a),0,100);player.brake=clamp(num(b),.1,100);player.vx=player.vz=0});add('управление','управление(да/нет)','Включить или отключить движение и обзор игрока.',v=>{if(player)player.disabled=!v;mouse.x=mouse.y=0});
add('привяжи','привяжи(дочерний, родитель, х, у, з, вращение)','Привязка объектов, игрока и камер с локальным смещением.',(a,b,x=0,y=0,z=0,rot=true)=>{a=entity(a);b=entity(b);for(let p=b;p;p=links.get(p)?.b)if(p===a)throw Error('Циклическая привязка');links.set(a,{b,x:num(x),y:num(y),z:num(z),rot:!!rot});updateLinks()});
add('отвяжи','отвяжи(объект)','Снять привязку, оставив текущую позицию.',a=>links.delete(entity(a)));
function aliveEntity(o){if(!o||typeof o!=='object')return false;return o===cam||[...cameras.values()].includes(o)||objects.get(o.имя)===o}
function validateMember70(o,key,write,value){
 if(o===null||typeof o!=='object'||!engineHandles70.has(o))return;
 if(!aliveEntity(o))throw Error('Ссылка на объект недействительна или объект удалён');
 if(!write)return;
 if(['имя','тип','ресурс','voxel68'].includes(key))throw Error('Свойство «'+key+'» защищено');
 if(['х','у','з','поворот','наклон','крен'].includes(key)){num(value);return}
 if(['ширина','высота','глубина'].includes(key)){if(num(value)<.001)throw Error('Размер должен быть не менее 0.001');return}
 if(key==='прозрачность'&&(num(value)<0||value>1))throw Error('Прозрачность 0..1');
 if(key==='обзор'&&(num(value)<30||value>120))throw Error('Обзор 30..120 градусов');
 if(key==='текстура'&&(num(value)<0||value>3))throw Error('Тип текстуры 0..3');
 if(key==='цвет')color(value);
 if(['твердый','видимый'].includes(key)&&typeof value!=='boolean')throw Error('Ожидалось да/нет');
}const boneFrames30=new WeakMap();
function reference30(link){
 const frame=pose30(link.b);
 if(link.bone===undefined)return frame;
 const model=asset(link.b.ресурс,'model'),bone=model.rig?.bones?.[link.bone];
 if(!bone)throw Error('Кость недоступна');
 const animation=rigAnims.get(link.b);
 const t=animation?(animation.modern46?animation.rev:Math.floor((elapsed-animation.start)*24)/24):0;
 let map=null;
 if(animation){
  let cached=boneFrames30.get(link.b);
  if(!cached||cached.animation!==animation||cached.t!==t||cached.rig!==model.rig){
   cached={animation,t,rig:model.rig,frames:animation.modern46?rigMatrices46(model,animation.pose):rigTransforms30(model,t,animation.clip,animation.loop)};boneFrames30.set(link.b,cached);
  }
  map=cached.frames[link.bone];
 }
 const point=map?map(bone.p):bone.p;
 const offset=apply30(frame.axes,point.map((v,i)=>v*frame.scale[i]));
 return {position:frame.position.map((v,i)=>v+offset[i]),scale:frame.scale,
   axes:axes30.map(axis=>apply30(frame.axes,map?map(axis,true):axis))};
}
function writeWorld30(o,q){composeWorld30(o,q,reference30(q))}
function parent30(o,parent,keep,bone){
 o=obj(o);
 if(typeof keep!=='boolean')throw Error('Ожидается логический флаг сохранения');
 updateLinks();
 if(parent==null){links.delete(o);return o}
 const b=entity(parent);
 for(let p=b;p;p=links.get(p)?.b)if(p===o)throw Error('Циклическая привязка');
 const q={b,full:true,owned:true,bone};
 const base=reference30(q);
 if(base.scale.some(v=>!Number.isFinite(v)||v<=0))throw Error('Родитель требует положительный масштаб');
 Object.assign(q,keep?localFrom30(pose30(o),base):{x:0,y:0,z:0,rotation:[0,0,0],scale:[1,1,1]});
 links.set(o,q);writeWorld30(o,q);return o;
}
add('экземпляр_префаба','экземпляр_префаба(префаб, имя, х, у, з)','Создать иерархию из префаба проекта по имени или ID. Возвращает корневой объект.',(name,instance,x=0,y=0,z=0)=>{
 const template=(projectExtra10.levelPrefabs||[]).find(item=>item.name===name||item.id===name);
 if(!template)throw Error('Нет префаба '+name);
 const rows=prefabRows32(template,instance,[num(x),num(y),num(z)]);
 if(objects.size+rows.length>sceneCapacity21||rows.some(row=>objects.has(row.name)))throw Error('Недостаточно места или имя экземпляра уже занято');
 const made=[];
 try{
  for(const row of rows){
   let o;
   if(row.kind==='модель')o=api.модель(row.name,row.file,row.x,row.y,row.z,1,row.color);
   else if(row.kind==='местность')o=api.местность(row.name,row.x,row.y,row.z,row.w,row.d,16,16,row.color);
   else if(row.kind==='шар')o=api.шар(row.name,row.x,row.y,row.z,row.w,row.color);
   else if(row.kind==='цилиндр')o=api.цилиндр(row.name,row.x,row.y,row.z,row.w,row.h,row.color);
   else o=api.куб(row.name,row.x,row.y,row.z,row.w,row.h,row.d,row.color);
   made.push(o);
   if(row.kind==='местность'){api.сетка_высот(o,row.heights.slice());if(row.splat49)api.материалы_земли(o,row.splat49);if(row.lod49)api.лод_земли(o,row.lod49.near,row.lod49.far);if(row.vegetation49)api.растительность_земли(o,row.vegetation49)}
   else {api.размер(o,row.w,row.h,row.d);api.вращай(o,row.rot,row.pitch,row.roll)}
   api.твердый(o,row.solid);if(row.renderLayer)assignRenderLayer41(o,row.renderLayer);if(row.image)api.картинка(o,row.image);
   if(row.parent)parent30(o,row.parent,true);
  }
  for(const row of rows)for(const [method,...args] of levelComponentCommands47(row))api[method](...args);
  return made[0];
 }catch(error){for(const o of made.reverse())if(objects.has(o.имя))api.удали(o);throw error}
});
add('смени_родителя','смени_родителя(ребёнок, родитель, сохранить_мир)','Иерархия позиции, трёх углов и масштаба. Пусто снимает связь.',(o,b,keep=true)=>parent30(o,b,keep));
add('к_кости','к_кости(объект, модель, имя_кости, сохранить_мир)','Привязка к позе кости текущей анимации. По умолчанию совместить с костью.',(o,parent,name,keep=false)=>{
 const model=obj(parent),rig=asset(model.ресурс,'model').rig;
 const index=rig?.bones?.findIndex(b=>b.name===String(name))??-1;
 if(index<0)throw Error('Нет кости «'+name+'»');
 return parent30(o,model,keep,index);
});
function localProperty30(o,values,rotation){
 o=obj(o);const q=links.get(o);
 if(q&&!q.full)throw Error('Для локальных углов и масштаба используйте смени_родителя');
 const fields=rotation?['наклон','поворот','крен']:['ширина','высота','глубина'],prop=rotation?'rotation':'scale';
 if(!values.length)return q?q[prop].slice():fields.map(k=>o[k]);
 if(values.length!==3)throw Error('Ожидаются три числа');
 const triple=values.map(num);
 if(!rotation&&triple.some(v=>v<=0))throw Error('Масштаб должен быть положительным');
 if(q)q[prop]=triple;else fields.forEach((k,i)=>o[k]=triple[i]);
 updateLinks();return triple.slice();
}
add('локальный_поворот','локальный_поворот(объект, наклон, поворот, крен)','Локальные углы вокруг X, Y, Z в градусах. Без чисел возвращает копию тройки.',(o,...v)=>localProperty30(o,v,true));
add('локальный_масштаб','локальный_масштаб(объект, х, у, з)','Положительный масштаб относительно родителя. Без чисел возвращает копию тройки.',(o,...v)=>localProperty30(o,v,false));
add('дочерние_компоненты','дочерние_компоненты(родитель, имя, рекурсивно)','Получить пары {объект, данные} для дочерних узлов с данным компонентом.',(root,name,deep=true)=>{
 root=entity(root);name=String(name);if(typeof deep!=='boolean')throw Error('Ожидается логический флаг рекурсии');
 const children=new Map();
 for(const [child,link] of links){if(!objects.has(child.имя))continue;let list=children.get(link.b);if(!list){list=[];children.set(link.b,list)}list.push(child)}
 const queue=[...(children.get(root)??[])],out=[];
 for(let i=0;i<queue.length;i++){
  const child=queue[i],data=components092.get(child);
  if(data?.has(name))out.push({объект:child,данные:data.get(name)});
  if(deep)for(const next of children.get(child)??[])queue.push(next);
 }
 return out;
});
add('локальная_ось','локальная_ось(объект, ось)','Мировое направление локальной оси X, Y или Z без масштаба.',(o,axis)=>{
 const i=['x','y','z'].indexOf(({х:'x',у:'y',з:'z'})[axis]??axis);if(i<0)throw Error('Ось: х, у или з');
 updateLinks();return LiterSpatial18.basis(entity(o))[i];
});
add('группа_объектов','группа_объектов(имя, объекты)','Создать невидимого родителя в центре объектов. Сохранить их мировые трансформации.',(name,list)=>{
 if(!Array.isArray(list)||!list.length)throw Error('Для группы требуется массив объектов');
 updateLinks();const members=[...new Set(list.map(obj))];
 const pos=['х','у','з'].map(k=>members.reduce((sum,o)=>sum+o[k],0)/members.length);
 const group=create('куб',name,...pos,1,1,1);group.видимый=false;
 const selected=new Set(members);
 for(const o of members){
  let ancestor=links.get(o)?.b;
  while(ancestor&&!selected.has(ancestor))ancestor=links.get(ancestor)?.b;
  if(!ancestor)parent30(o,group,true);
 }
 return group;
});
function updateLinks(){
 const done=new Set();
 for(const child of links.keys()){
  const chain=[];
  for(let o=child;links.has(o)&&!done.has(o);o=links.get(o).b){
   chain.push(o);done.add(o);
  }
  while(chain.length){
   const a=chain.pop(),q=links.get(a),b=q.b;
   if(!aliveEntity(a)||!aliveEntity(b)){links.delete(a);continue}
   if(q.full){writeWorld30(a,q);continue}
   const angle=q.rot?rad(b.поворот||0):0;
   a.х=b.х+q.x*Math.cos(angle)+q.z*Math.sin(angle);a.у=b.у+q.y;a.з=b.з-q.x*Math.sin(angle)+q.z*Math.cos(angle);
   if(q.rot)a.поворот=(b.поворот||0)+(q.yaw||0);
  }
 }
}
add('катсцена','катсцена(камера, [[секунда, х, у, з, поворот, наклон], ...], вернуть_вид)','Плавное движение камеры по ключам. Управление временно отключается.',(n,k,back=true)=>{let c=cameraBy(n);if(!Array.isArray(k)||k.length<2||k.length>256)throw Error('Нужно 2–256 ключей');k=k.map(v=>{if(!Array.isArray(v)||v.length!==6)throw Error('Ключ: [время, х, у, з, поворот, наклон]');return v.map(num)});if(k[0][0]!==0||k.some((v,i)=>i&&v[0]<=k[i-1][0]))throw Error('Время начинается с 0 и растёт');cut={c,k,start:elapsed,old:activeCamera,back:!!back};activeCamera=cname(c);updateCut()});
add('стоп_катсцена','стоп_катсцена()','Завершить катсцену.',()=>endCut());add('идет_катсцена','идет_катсцена()','Активна ли катсцена.',()=>!!cut);
function endCut(){if(cut){if(cut.back)activeCamera=cut.old;cut=null;pressed.add('катсцена:конец')}}function updateCut(){if(!cut)return;let {c,k,start}=cut,t=elapsed-start,j=1;while(j<k.length-1&&t>k[j][0])j++;let a=k[j-1],b=k[j],u=clamp((t-a[0])/(b[0]-a[0]),0,1);u=u*u*(3-2*u);['х','у','з','поворот','наклон'].forEach((p,i)=>c[p]=a[i+1]+(b[i+1]-a[i+1])*u);if(t>=k.at(-1)[0])endCut()}
function combatant(v){let o=entity(v),f=fighters.get(o);if(!f)throw Error('Сначала команда боец');return f}
function cname(o){return o===cam?'игрок':o.имя}
add('боец','боец(объект, здоровье, броня, команда)','Боевые характеристики объекта или игрока.',(v,h=100,a=0,t='нейтральный')=>{let o=entity(v);h=Math.max(1,num(h));let f={здоровье:h,максимум:h,броня:Math.max(0,num(a)),команда:String(t),мертв:false};fighters.set(o,f);return f});
add('характеристики','характеристики(объект)','Получить изменяемые боевые характеристики.',combatant);
add('здоровье','здоровье(объект)','Текущее здоровье бойца.',v=>combatant(v).здоровье);add('жив','жив(объект)','Жив ли боец.',v=>!combatant(v).мертв);
add('урон','урон(цель, количество, источник)','Нанести урон с учётом брони; события урон:имя и смерть:имя.',(v,d,source=null)=>{let o=entity(v),f=combatant(o);if(f.мертв)return 0;let hit=Math.max(0,num(d)-Math.max(0,f.броня));f.здоровье=Math.max(0,f.здоровье-hit);lastHit={цель:cname(o),урон:hit,источник:source===null?'':cname(entity(source))};if(hit>0){pressed.add('урон:'+cname(o));if(o===cam)api.тряска(.09,.2)}if(f.здоровье<=0){f.мертв=true;pressed.add('смерть:'+cname(o));if(o===cam&&player)player.disabled=true;else if(agents.has(o))api.стоп_нпс(o)}return hit});
add('лечение','лечение(объект, количество)','Восстановить здоровье живого бойца.',(v,h)=>{let f=combatant(v);if(!f.мертв)f.здоровье=clamp(f.здоровье+Math.max(0,num(h)),0,f.максимум);return f.здоровье});
add('возроди','возроди(объект)','Восстановить здоровье и управление.',v=>{let o=entity(v),f=combatant(o);f.здоровье=f.максимум;f.мертв=false;if(o===cam&&player)player.disabled=false});add('последний_удар','последний_удар()','Данные последнего попадания.',()=>lastHit);
function boxOf(o){return o===cam?[o.х,o.у-(player?.h||1.6)/2,o.з,(player?.r||.28)*2,player?.h||1.6,(player?.r||.28)*2]:[o.х,o.у,o.з,o.ширина,o.высота,o.глубина]}
function rayBox(origin,dir,o,max){let b=boxOf(o),lo=0,hi=max;if(o!==cam&&o.поворот){let a=rad(o.поворот),c=Math.cos(a),s=Math.sin(a),x=origin[0]-b[0],z=origin[2]-b[2];origin=[b[0]+x*c-z*s,origin[1],b[2]+x*s+z*c];dir=[dir[0]*c-dir[2]*s,dir[1],dir[0]*s+dir[2]*c]}for(let i=0;i<3;i++){let a=b[i]-b[i+3]/2,z=b[i]+b[i+3]/2;if(Math.abs(dir[i])<1e-8){if(origin[i]<a||origin[i]>z)return null;continue}let u=(a-origin[i])/dir[i],v=(z-origin[i])/dir[i];lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return null}return lo}
function trace(origin,dir,max,ignore){let best=max,target=null;for(let o of [...candidates22(origin[0],origin[2],origin[0]+dir[0]*max,origin[2]+dir[2]*max),cam]){if(o===ignore||o.тип==='местность'||(!o.твердый&&!fighters.has(o)))continue;let d=rayBox(origin,dir,o,best);if(d!==null&&d<best){best=d;target=o}}return target}
function aim(o){let a=rad(o.поворот||0),b=rad(o.наклон||0);return [Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)]}
const tags18=new WeakMap();
function point18(value){let a=Array.isArray(value)?value:value&&[value.х,value.у,value.з];if(!a||a.length!==3)throw Error('Нужны три координаты: массив или вектор3');return a.map(num)}
function vector18(a){let v={х:a[0],у:a[1],з:a[2]};Object.defineProperty(v,'__вектор10',{value:3});return Object.freeze(v)}
function filter18(filter={}){if(!filter||typeof filter!=='object'||Array.isArray(filter))throw Error('Фильтр — словарь');for(let k of Object.keys(filter))if(!['твердые','невидимые','игнорировать','тег','компонент','лимит','слои','маска'].includes(k))throw Error('Неизвестный параметр фильтра: '+k);for(let k of ['твердые','невидимые'])if(filter[k]!==undefined&&typeof filter[k]!=='boolean')throw Error('Флаг фильтра должен быть логическим: '+k);const names=filter.слои,source=filter.маска===undefined?null:entity(filter.маска);
 if(names!==undefined&&(!Array.isArray(names)||names.length>128||names.some(n=>typeof n!=='string'||!n.length)))throw Error('Фильтр слои — список до 128 имён');
 const include=names===undefined?null:new Set(names);
 let ignored=filter.игнорировать??[];if(!Array.isArray(ignored))ignored=[ignored];let ignore=new Set(ignored.map(obj)),limit=filter.лимит??sceneCapacity21;if(!Number.isInteger(limit)||limit<1||limit>sceneCapacity21)throw Error('Лимит результатов: 1–'+sceneCapacity21);return {limit,accept:o=>!ignore.has(o)&&(!include||include.has(layers09.get(o)||'обычный'))&&(!source||layerMatch09(source,o))&&(filter.твердые===false||o.твердый)&&(filter.невидимые===true||o.видимый!==false)&&(!filter.тег||tags18.get(o)?.has(String(filter.тег)))&&(!filter.компонент||api.компоненты(o).includes(String(filter.компонент)))}}
function mesh18(o){for(let k of ['х','у','з','ширина','высота','глубина','поворот','наклон','крен'])num(o[k]??0);if(o.ширина<=0||o.высота<=0||o.глубина<=0)throw Error('Для запроса нужен положительный размер объекта');return getMesh(o)}
function segment104(x,z,X,Z,r=0){
 if(indexEnabled22)return grid22.segment(x,z,X,Z,r);
 grid22.lastCandidates=objects.size;return objects.values();
}
function queryRay18(origin,direction,max=100,filter={}){origin=point18(origin);direction=point18(direction);let length=Math.hypot(...direction);if(!Number.isFinite(length)||length<1e-12)throw Error('Нужно конечное ненулевое направление луча');direction=LiterSpatial18.unit(direction);max=num(max);if(max<0||max>1e6)throw Error('Дальность луча: 0–1000000');let query=filter18(filter),hits=[];for(let o of segment104(origin[0],origin[2],origin[0]+direction[0]*max,origin[2]+direction[2]*max)){if(!query.accept(o))continue;let hit=LiterSpatial18.ray(origin,direction,max,o,mesh18(o));if(hit)hits.push({объект:o,имя:o.имя,точка:vector18(hit.point),нормаль:vector18(hit.normal),расстояние:hit.distance,треугольник:hit.triangle,uv:hit.uv})}hits.sort((a,b)=>a.расстояние-b.расстояние);return hits.slice(0,query.limit)}
let voxelSerial68=0,voxelCursor68=0;
const voxelName68=n=>{if(typeof n!=='string'||!n.trim()||n.length>80||n.startsWith('@')||/[\x00-\x1f\x7f]/.test(n))throw Error('Некорректное имя блочного мира');return n};
function voxelRecord68(name){let r=voxelWorlds68.get(voxelName68(name));if(!r)throw Error('Не найден блочный мир '+name);return r}
function validateVoxelMaterials68(world){for(const m of world.palette.values()){color(m.цвет);if(m.текстура!==null)asset(m.текстура,'image')}}
function createVoxelWorld68(name,world){name=voxelName68(name);if(voxelWorlds68.has(name)||voxelWorlds68.size>=8)throw Error('Имя мира занято или больше восьми миров');validateVoxelMaterials68(world);let r={name,id:++voxelSerial68,world,meshes:new Map(),triangles:0,faces:0,quads:0,error:'',failedRevision:-1,failedCapacity:-1};voxelWorlds68.set(name,r);return name}
function freeVoxelAsset68(name){let m=importedMeshes.get(name);if(m){freeMesh48(m);importedMeshes.delete(name)}voxelAssets68.delete(name)}
function removeVoxelPart68(part){if(objects.get(part.object.имя)===part.object)api.удали(part.object);freeVoxelAsset68(part.asset)}
function deleteVoxelWorld68(name){let r=voxelWorlds68.get(name);if(!r)return false;for(const mesh of r.meshes.values())for(const part of mesh.parts)removeVoxelPart68(part);r.meshes.clear();voxelWorlds68.delete(name);return true}
function resetVoxelWorlds68(){for(const name of [...voxelWorlds68.keys()])deleteVoxelWorld68(name);voxelAssets68.clear();voxelCursor68=0}
function voxelBuildChunk68(record,key){
 const w=record.world,result=w.mesh(key),prior=record.meshes.get(key),old=prior?.parts||[],need=result.pieces.length,liveOld=old.filter(p=>objects.get(p.object.имя)===p.object).length;
 const newTriangles=record.triangles-(prior?.triangles||0)+result.triangles;
 if(newTriangles>500000)throw Error('Лимит 500000 отрисовываемых треугольников мира; выгрузите чанки');
 if(objects.size-liveOld+need>sceneCapacity21)throw Error('Не хватает объектов сцены для сетки чанка');
 const size=w.n*w.blockSize,center=result.coord.map((v,i)=>w.origin[i]+(v*w.n+w.n/2)*w.blockSize);
 // Stage all metadata before mutating the previous displayed mesh.
 const staged=result.pieces.map((triangles,i)=>{
  const used=new Set(triangles.map(t=>t.material)),slots=[...w.palette.values()].filter(m=>used.has('v'+m.id)).map(m=>({name:'v'+m.id,color:m.цвет,texture:m.текстура}));
  const name='@voxel68/'+record.id+'/'+key+'/'+i;if(LiterAssets.has(name))throw Error('Конфликт внутреннего ресурса чанка');const existing=objects.get(name);if(existing&&existing!==old[i]?.object)throw Error('Конфликт имени сетки чанка');
  return {name,asset:{name,kind:'model',model:{triangles},materials48:slots}}
 });
 for(let i=need;i<old.length;i++)removeVoxelPart68(old[i]);
 let parts=[];
 for(let i=0;i<need;i++){
  let priorPart=old[i],slot=staged[i],o=priorPart?.object;
  if(!o||objects.get(o.имя)!==o){
   const objectName='@voxel68/'+record.id+'/'+key+'/'+i;if(objects.has(objectName))throw Error('Конфликт имени сетки чанка');
   o=create('воксельный_чанк',objectName,...center,size,size,size,'#ffffff');pressed.delete('создание:'+objectName)
  }
  o.тип='воксельный_чанк';o.ресурс=slot.name;o.voxel68=true;o.х=center[0];o.у=center[1];o.з=center[2];o.ширина=o.высота=o.глубина=size;o.цвет='#ffffff';o.видимый=true;o.твердый=false;o.прозрачность=1;o.поворот=o.наклон=o.крен=0;
  voxelAssets68.set(slot.name,slot.asset);parts.push({object:o,asset:slot.name})
 }
 if(need)record.meshes.set(key,{parts,faces:result.faces,quads:result.quads,triangles:result.triangles});else record.meshes.delete(key);
 record.triangles=newTriangles;record.faces=record.faces-(prior?.faces||0)+result.faces;record.quads=record.quads-(prior?.quads||0)+result.quads;record.error='';record.failedRevision=-1;return result.triangles
}
function voxelFlush68(r,limit=4,explicit=true){
 if(!Number.isInteger(limit)||limit<1||limit>32)throw Error('Обновление 1..32 чанков');
 let keys=r.world.takeDirty(limit),done=0;for(let i=0;i<keys.length;i++){let key=keys[i];try{voxelBuildChunk68(r,key);done++}catch(e){for(let k of keys.slice(i))r.world.mark(k);let changed=r.error!==e.message;r.error=e.message;r.failedRevision=r.world.revision;r.failedCapacity=sceneCapacity21;if(explicit)throw e;if(changed)log('Блочный мир '+r.name+': '+e.message,true);break}}
 return done
}
function updateVoxel68(){
 let worlds=[...voxelWorlds68.values()];if(!worlds.length)return;let budget=4;
 for(let i=0;i<worlds.length&&budget;i++){
  let r=worlds[(voxelCursor68+i)%worlds.length];
  if(!r.world.dirty.size&&r.world.stream)r.world.stream.step([cam.х,cam.у,cam.з],budget);
  if(!r.world.dirty.size||r.failedRevision===r.world.revision&&r.failedCapacity===sceneCapacity21)continue;
  budget-=voxelFlush68(r,Math.min(2,budget),false)
 }
 voxelCursor68=(voxelCursor68+1)%worlds.length
}
function voxelStats68(r){let s=r.world.stats();return {ячейки:s.cells,чанки:s.chunks,размер_чанка:s.chunkSize,ожидают:s.pending,ревизия:s.revision,лимит_чанков:s.maxChunks,рендер_чанки:r.meshes.size,объекты:[...r.meshes.values()].reduce((n,m)=>n+m.parts.length,0),грани:r.faces,квады:r.quads,треугольники:r.triangles,ошибка:r.error}}
function voxelHit68(hit){return hit?{х:hit.x,у:hit.y,з:hit.z,блок:hit.id,нормаль:hit.normal,расстояние:hit.distance,точка:hit.point}:null}
add('блочный_мир','блочный_мир(имя, размер_блока=1, размер_чанка=16, х=0, у=0, з=0, лимит=256)','Редкая 3D сетка: чанки 8³/16³, до 256 чанков, координаты -4096..4095. Возвращает имя.',(n,size=1,chunk=16,x=0,y=0,z=0,limit=256)=>createVoxelWorld68(n,new LiterVoxel.World({blockSize:size,chunkSize:chunk,origin:[x,y,z],maxChunks:limit})));
add('тип_блока','тип_блока(мир, id, цвет, текстура=пусто, твёрдый=да)','Зарегистрировать ID 1..65535 (до 256 типов), 0 — воздух; текстура из проекта.',(n,id,c='#aab4ae',texture=null,solid=true)=>{color(c);if(texture!==null)asset(texture,'image');return voxelRecord68(n).world.define(id,c,texture,solid)});
add('получи_блок','получи_блок(мир, х, у, з)','ID ячейки, 0 — воздух.',(n,x,y,z)=>voxelRecord68(n).world.get(x,y,z));
add('поставь_блок','поставь_блок(мир, х, у, з, id)','Изменить ячейку, id 0 удаляет. Истина при изменении; грязный chunk/neighbor rebuild.',(n,x,y,z,id)=>voxelRecord68(n).world.set(x,y,z,id));
add('пакет_блоков','пакет_блоков(мир, [[х,у,з,id],...])','Атомарная проверка и применение до 65536 изменений, возвращает число изменённых ячеек.',(n,rows)=>voxelRecord68(n).world.batch(rows));
add('заполни_блоками','заполни_блоками(мир, х1,у1,з1,х2,у2,з2,id)','Заполнить включительно прямоугольный объём, до 65536 ячеек.',(n,x,y,z,x2,y2,z2,id)=>voxelRecord68(n).world.fill(x,y,z,x2,y2,z2,id));
add('обнови_чанки','обнови_чанки(мир, лимит=4)','Собрать до 1..32 ожидающих сеток сейчас; автоматически до четырёх/кадр по мирам.',(n,limit=4)=>voxelFlush68(voxelRecord68(n),limit,true));
add('обнови_чанк','обнови_чанк(мир, cx,cy,cz)','Немедленно перестроить одну сетку, координаты чанка.',(n,x,y,z)=>{let r=voxelRecord68(n),key=r.world.validChunk([x,y,z]).join(',');try{let t=voxelBuildChunk68(r,key);r.world.dirty.delete(key);return t}catch(e){r.world.mark(key);throw e}});
add('статистика_блоков','статистика_блоков(мир)','Реальные cells/chunks/dirty/objects/faces/quads/triangles и описание ошибки.',n=>voxelStats68(voxelRecord68(n)));
add('снимок_блоков','снимок_блоков(мир)','Полный RLE snapshot данных без сгенерированных ресурсов.',n=>voxelRecord68(n).world.snapshot());
add('загрузи_блочный_мир','загрузи_блочный_мир(имя, снимок)','Проверенный новый или заменённый мир; отказ не удаляет прежний.',(n,s)=>{n=voxelName68(n);let w=LiterVoxel.World.restore(s);validateVoxelMaterials68(w);if(voxelWorlds68.has(n))deleteVoxelWorld68(n);return createVoxelWorld68(n,w)});
add('изменения_блоков','изменения_блоков(мир, очистить=нет)','Последние значения редактированных ячеек [х,у,з,id], до 65536; при overflow нужен полный snapshot.',(n,clear=false)=>voxelRecord68(n).world.changed(clear));
add('очисти_изменения_блоков','очисти_изменения_блоков(мир)','Очистить журнал изменений после полного снимка.',n=>voxelRecord68(n).world.clearChanges());
add('снимок_чанка','снимок_чанка(мир, cx,cy,cz)','RLE одного чанка или пусто.',(n,x,y,z)=>voxelRecord68(n).world.chunkSnapshot(x,y,z));
add('загрузи_чанк','загрузи_чанк(мир, снимок_чанка)','Проверить RLE, заменить данные одного чанка и соседние границы.',(n,row)=>voxelRecord68(n).world.applyChunk(row));
function playerBounds106(){
 if(!player)return null;
 return [cam.х-player.r,cam.у-player.h,cam.з-player.r,cam.х+player.r,cam.у,cam.з+player.r];
}
function stream106(n){
 const stream=voxelRecord68(n).world.stream;
 if(!stream)throw Error('Сначала план_чанков()');
 return stream;
}
add('план_чанков','план_чанков(мир, координаты, порция=1)','Заменить список нужных чанков. Координаты — массив троек индексов. Порция 1 или 2. Снятые заявки отменяются, данные сохраняются.',(n,list,budget=1)=>{
 const w=voxelRecord68(n).world,s=w.stream||new LiterVoxel.ChunkStream(w);
 const count=s.plan(list,budget);w.stream=s;return count;
});
add('заявка_чанка','заявка_чанка(мир)','Ближайшая к игроку или камере заявка с номером, координатами и размером, либо пусто.',n=>stream106(n).next([cam.х,cam.у,cam.з]));
add('ответ_чанка','ответ_чанка(мир, номер, серии)','Принять RLE для следующего обновления мира. Пусто отменяет заявку. Устаревший ответ возвращает нет.',(n,id,runs)=>stream106(n).submit(id,runs));
add('поток_чанков','поток_чанков(мир)','Счётчики запросов, ошибка и список доступных для выгрузки чанков за пределами плана.',n=>stream106(n).stats(playerBounds106()));
add('выгрузи_чанк','выгрузи_чанк(мир, cx,cy,cz)','Вернуть снимок и удалить чанк. В мире с планом защищены чанки под игроком и на его позиции.',(n,x,y,z)=>{
 const w=voxelRecord68(n).world,coord=w.validChunk([x,y,z]);
 if(w.stream?.protects(coord,playerBounds106()))throw Error('Нельзя выгрузить чанк игрока');
 return w.unload(x,y,z);
});
add('луч_блоков','луч_блоков(мир, начало, направление, дальность=50)','DDA пересечение ячеек: {х,у,з,блок,нормаль,расстояние,точка} или пусто.',(n,o,d,max=50)=>voxelHit68(voxelRecord68(n).world.ray(point18(o),point18(d),max)));
add('взгляд_блоков','взгляд_блоков(мир, дальность=12)','Луч из активной игровой камеры по данным блочного мира.',(n,max=12)=>{let c=cameraBy(activeCamera);return voxelHit68(voxelRecord68(n).world.ray([c.х,c.у,c.з],aim(c),max))});
add('удали_блочный_мир','удали_блочный_мир(имя)','Освободить данные, сетки, объекты и буферы мира.',n=>deleteVoxelWorld68(voxelName68(n)));


add('луч_все','луч_все(начало, направление, дальность, фильтр)','Ближайшее пересечение реальной сетки каждого подходящего объекта, по расстоянию. Начало/направление — [х,у,з] или вектор3. Фильтр: твердые, невидимые, игнорировать, тег, компонент, лимит, слои (список), маска (объект). По умолчанию видимые твёрдые объекты.',queryRay18);
add('луч_точный','луч_точный(начало, направление, дальность, фильтр)','Ближайший результат {объект, имя, точка, нормаль, расстояние, треугольник, uv}. UV — пара чисел по текстурной развёртке, либо пусто. Нормаль геометрическая, ориентация согласована с сеткой.',(origin,direction,max=100,filter={})=>queryRay18(origin,direction,max,filter)[0]??null);
add('луч_экрана','луч_экрана(х, у, дальность, фильтр)','Луч активной камеры: х/у — проценты области сцены; 50,50 — центр. Возвращает ближайший подробный результат или пусто.',(x=50,y=50,max=100,filter={})=>{x=num(x)/50-1;y=1-num(y)/50;let c=cameraBy(activeCamera),forward=aim(c),yaw=rad(c.поворот||0),pitch=rad(c.наклон||0),right=[Math.cos(yaw),0,-Math.sin(yaw)],up=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)],aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),scale=options.ortho?options.ortho/2:Math.tan(rad(c.обзор)/2),offset=right.map((v,i)=>v*x*aspect*scale+up[i]*y*scale),origin=[c.х,c.у,c.з];return api.луч_точный(options.ortho?origin.map((v,i)=>v+offset[i]):origin,options.ortho?forward:forward.map((v,i)=>v+offset[i]),max,filter)});
// Pooled geometry reuses storage; each acquisition gets a distinct lease identity.
let poolSerial68=0;
const poolNames68=new Map(),poolActive68=new Map();
const poolFields68=['тип','х','у','з','ширина','высота','глубина','цвет','поворот','наклон','крен','текстура','твердый','видимый','прозрачность','ресурс','изображение'];
function poolLookup68(n){let p=poolNames68.get(voxelName68(n));if(!p)throw Error('Нет пула '+n);return p}
function poolTemplate68(o){o=obj(o);if(!['куб','шар','цилиндр','модель'].includes(o.тип))throw Error('Шаблон пула: куб, шар, цилиндр или модель');
 const t={};for(let k of poolFields68)if(Object.hasOwn(o,k)){let v=o[k];if(!['string','number','boolean'].includes(typeof v))throw Error('Некорректное поле шаблона '+k);t[k]=v}
 for(let k of ['х','у','з','ширина','высота','глубина','поворот','наклон','крен','прозрачность','текстура'])num(t[k]);color(t.цвет);
 if(t.ресурс)asset(t.ресурс,'model');if(t.изображение)asset(t.изображение,'image');return t
}
function poolCreate68(n,template,count=64){
 n=voxelName68(n);if(poolNames68.has(n)||poolNames68.size>=16)throw Error('Имя пула занято или больше 16 пулов');
 if(!Number.isInteger(count)||count<1||count>2048||[...poolNames68.values()].reduce((a,p)=>a+p.slots.length,0)+count>8192)throw Error('Ёмкость 1..2048, до 8192 слотов');
 const t=poolTemplate68(template),p={name:n,id:++poolSerial68,template:t,slots:[],free:[],active:new Map(),acquired:0,reused:0};
 for(let i=0;i<count;i++){let slot={index:i,uses:0,data:{...t},record:{keys:[],serial:0}};p.slots.push(slot);p.free.push(slot)}
 poolNames68.set(n,p);return n
}
// One shared handler, one distinct handle per checkout. A stale handle
// keeps its name but cannot address the slot's next occupant.
const poolSpatial113=new Set(['х','з','ширина','высота','глубина','тип']);
const poolHandler113={
 get:(t,k)=>Reflect.get(t.data||t,k),
 has:(t,k)=>Reflect.has(t.data||t,k),
 ownKeys:t=>Reflect.ownKeys(t.data||t),
 getOwnPropertyDescriptor:(t,k)=>Reflect.getOwnPropertyDescriptor(t.data||t,k),
 set(t,k,v){
  if(!t.data||k==='имя')return false;
  const spatial=poolSpatial113.has(k)&&t.data[k]!==v;
  const ok=Reflect.set(t.data,k,v);
  if(ok&&spatial)grid22.dirty.add(t.view);
  return ok;
 },
 deleteProperty(t,k){
  if(!t.data||k==='имя')return false;
  if(poolSpatial113.has(k))grid22.dirty.add(t.view);
  return Reflect.deleteProperty(t.data,k);
 },
 defineProperty(t,k,d){
  if(!t.data||k==='имя'||d.configurable!==true)return false;
  if(poolSpatial113.has(k))grid22.dirty.add(t.view);
  return Reflect.defineProperty(t.data,k,d);
 },
 preventExtensions:()=>false,setPrototypeOf:()=>false
};
function poolLease68(data,name){
 const lease={имя:name,data};
 lease.view=new Proxy(lease,poolHandler113);
 return lease;
}
function poolAcquire68(n,x,y,z){
 let p=poolLookup68(n);if(!p.free.length)return null;if(objects.size>=sceneCapacity21)throw Error('Лимит объектов сцены: '+sceneCapacity21);
 x=num(x??p.template.х);y=num(y??p.template.у);z=num(z??p.template.з);
 let slot=p.free[p.free.length-1],serial=slot.uses+1;
 let name='@pool68/'+p.id+'/'+slot.index+'/'+serial;if(objects.has(name))throw Error('Конфликт внутреннего имени пула');
 const data=slot.data;Object.assign(data,p.template);data.имя=name;data.х=x;data.у=y;data.з=z;
 const lease=poolLease68(slot.data,name),o=lease.view;grid22.trackLease(o,slot.record);engineHandles70.add(o);objects.set(name,o);p.free.pop();slot.uses=serial;p.acquired++;if(serial>1)p.reused++;
 let entry={pool:p,slot,lease};p.active.set(o,entry);poolActive68.set(o,entry);pressed.add('создание:'+name);return o
}
function releasePoolObject68(o){
 let e=poolActive68.get(o);if(!e)return false;let p=e.pool;poolActive68.delete(o);p.active.delete(o);
 // Standard removal clears colliders, components, owned children, tracks and render memberships.
 api.удали(o);tags18.delete(o);movementAreas29.delete(o);boneFrames30.delete(o);let m=rigMeshes.get(o);if(m){freeMesh48(m);rigMeshes.delete(o)}
 persistent29.delete(o);delete e.lease.data;delete e.lease.view;
 for(const k of Reflect.ownKeys(e.slot.data))delete e.slot.data[k];
 p.free.push(e.slot);return true
}
function poolRelease68(n,o){let p=poolLookup68(n);if(typeof o==='string')o=objects.get(o);if(!o||poolActive68.get(o)?.pool!==p)return false;return releasePoolObject68(o)}
function poolDelete68(n){let p=poolNames68.get(n);if(!p)return false;for(let o of [...p.active.keys()])releasePoolObject68(o);poolNames68.delete(n);return true}
function resetPools68(){for(let n of [...poolNames68.keys()])poolDelete68(n)}
add('пул_создай','пул_создай(имя, шаблон, ёмкость=64)','Предвыделить слоты простых объектов. Шаблон копирует только геометрию, внешний вид и простые параметры.',poolCreate68);
add('пул_возьми','пул_возьми(имя, х?, у?, з?)','Арендовать слот с новыми координатами и новой ссылкой; пусто при исчерпании.',poolAcquire68);
add('пул_верни','пул_верни(имя, объект)','Освободить аренду, удалить игровой объект и его связи; нет для чужой/устаревшей ссылки.',poolRelease68);
add('пул_статистика','пул_статистика(имя)','Ёмкость, активные, свободные, выдачи и повторные использования слотов.',n=>{let p=poolLookup68(n);return {ёмкость:p.slots.length,активные:p.active.size,свободные:p.free.length,выдачи:p.acquired,повторно:p.reused}});
add('пул_удали','пул_удали(имя)','Вернуть все выданные слоты и удалить пул.',n=>poolDelete68(voxelName68(n)));


add('тег','тег(объект, имя, включён)','Добавить или снять тег объекта; возвращает итоговое наличие. До 64 тегов на объект.',(o,name,enabled=true)=>{o=obj(o);name=String(name);if(!name||name.length>128)throw Error('Имя тега: 1–128 символов');let tags=tags18.get(o)||new Set();if(enabled){if(!tags.has(name)&&tags.size>=64)throw Error('До 64 тегов на объект');tags.add(name)}else tags.delete(name);tags18.set(o,tags);return tags.has(name)});
add('теги','теги(объект)','Новый массив тегов объекта.',o=>[...(tags18.get(obj(o))||[])]);
add('поиск_объектов','поиск_объектов(фильтр)','Подходящие объекты по тегу/компоненту/видимости; нетвёрдые включены по умолчанию.',(filter={})=>{let q=filter18({твердые:false,...filter});return [...objects.values()].filter(q.accept).slice(0,q.limit)});
add('ближайшие_объекты','ближайшие_объекты(точка, радиус, фильтр)','Объекты по расстоянию до центра, в пределах радиуса; нетвёрдые включены по умолчанию.',(point,radius=100,filter={})=>{point=point18(point);radius=num(radius);if(radius<0)throw Error('Радиус не может быть отрицательным');let q=filter18({твердые:false,...filter});return [...candidates22(point[0]-radius,point[2]-radius,point[0]+radius,point[2]+radius)].filter(q.accept).map(o=>({o,d:Math.hypot(o.х-point[0],o.у-point[1],o.з-point[2])})).filter(q=>q.d<=radius).sort((a,b)=>a.d-b.d).slice(0,q.limit).map(q=>q.o)});
function contactFilter100(filter){
 if(filter===null||typeof filter!=='object'||Array.isArray(filter))throw Error('Фильтр — словарь');
 const {точность='габариты',...options}=filter;
 if(!['габариты','поверхность','тело'].includes(точность))throw Error('Точность — габариты, поверхность или тело');
 return {mode:точность,...filter18(options)};
}
function contact100(q,o,center,extent,box){
 if(!q.accept(o))return false;
 const mesh=mesh18(o),bounds=LiterSpatial18.obb(o,mesh);
 if(!(box?LiterSpatial18.overlap(box,bounds):LiterSpatial18.sphere(center,extent,bounds)))return false;
 return q.mode==='габариты'||LiterSpatial18.contact(o,mesh,center,extent,q.mode==='тело');
}
add('пересечения_сферы','пересечения_сферы(центр, радиус, фильтр)','Фильтр точность — габариты (по умолчанию), поверхность (треугольники) или тело (с внутренностью замкнутой сетки). Касание включено.',(center,radius,filter={})=>{center=point18(center);radius=num(radius);if(radius<0)throw Error('Радиус не может быть отрицательным');let q=contactFilter100(filter),out=[];for(let o of candidates22(center[0]-radius,center[2]-radius,center[0]+radius,center[2]+radius))if(contact100(q,o,center,radius)){out.push(o);if(out.length>=q.limit)break}return out});
add('пересечения_объёма','пересечения_объёма(центр, размер, фильтр)','Осевой объём [ширина,высота,глубина]. Фильтр точность — габариты (по умолчанию), поверхность (треугольники) или тело (замкнутая сетка). Касание включено.',(center,size,filter={})=>{center=point18(center);size=point18(size);if(size.some(v=>v<=0))throw Error('Размер объёма должен быть положительным');let box={center,half:size.map(v=>v/2),axes:[[1,0,0],[0,1,0],[0,0,1]]},q=contactFilter100(filter),out=[];for(let o of candidates22(center[0]-size[0]/2,center[2]-size[2]/2,center[0]+size[0]/2,center[2]+size[2]/2))if(contact100(q,o,center,box.half,box)){out.push(o);if(out.length>=q.limit)break}return out});
add('свободно_место','свободно_место(центр, размер, фильтр)','Нет пересечений объёма. Фильтр точность — габариты, поверхность или тело. Касание тоже занято. Для соседних блоков проверяй чуть меньший объём.',(center,size,filter={})=>api.пересечения_объёма(center,size,{...filter,лимит:1}).length===0);
add('габариты_объекта','габариты_объекта(объект)','Мировое начало, центр ориентированной коробки, локальные размеры с масштабом, минимум, максимум и размеры в мировых осях по вершинам.',o=>{
 o=obj(o);const mesh=mesh18(o);return LiterFootprint.dimensions(o,mesh,LiterSpatial18.obb(o,mesh));
});
function boxes87(a,b,direction,limit){
 if(a===b)throw Error('Нужны два разных объекта');
 return LiterFootprint.boxContact(LiterSpatial18.obb(a,mesh18(a)),LiterSpatial18.obb(b,mesh18(b)),direction,limit);
}
add('контакт_коробок','контакт_коробок(объект, препятствие)','Ориентированные коробки. Для первого объекта возвращает нормаль, глубину, расстояние и смещение наружу. При отсутствии контакта — пусто.',(a,b)=>boxes87(obj(a),obj(b)));
add('прижать_к','прижать_к(объект, препятствие, направление, дальность)','Передвинуть первую ориентированную коробку до касания второй или устранить начальное пересечение. Возвращает данные контакта либо пусто.',(a,b,dir,limit=100)=>{
 a=obj(a);b=obj(b);limit=num(limit);
 if(limit<0||limit>1e6)throw Error('Дальность: 0–1000000');
 const hit=boxes87(a,b,LiterSpatial18.unit(point18(dir)),limit);
 if(hit){a.х+=hit.смещение[0];a.у+=hit.смещение[1];a.з+=hit.смещение[2]}
 return hit;
});
add('поверхность_игрока','поверхность_игрока(зазор)','Подробный луч под центром стоп FPS-игрока; пусто, если поверхности нет в зазоре. Не заменяет физический solver.',(gap=.15)=>{if(!player)throw Error('Сначала создай игрока');gap=num(gap);if(gap<0||gap>10)throw Error('Зазор: 0–10');return api.луч_точный([cam.х,cam.у-player.h+.01,cam.з],[0,-1,0],gap+.01)});

add('луч','луч(дальность)','Имя ближайшего твёрдого объекта/бойца перед активной камерой или пусто.',(d=50)=>{let c=cameraBy(activeCamera),o=trace([c.х,c.у,c.з],aim(c),Math.max(0,num(d)),cam);return o?cname(o):null});
add('оружие','оружие(имя, урон, дальность, задержка, магазин, запас, перезарядка)','Создать оружие с боеприпасами и темпом стрельбы. Магазин 0 — бесконечные боеприпасы.',(n,d=20,r=25,delay=.3,mag=6,res=24,reload=1.2)=>{n=String(n);mag=Math.max(0,Math.floor(num(mag)));let w={имя:n,урон:Math.max(0,num(d)),дальность:Math.max(.1,num(r)),задержка:Math.max(.01,num(delay)),емкость:mag,патроны:mag,запас:Math.max(0,Math.floor(num(res))),перезарядка:Math.max(.01,num(reload)),готово:0,конец_перезарядки:0};weapons.set(n,w);return w});
function weapon(w){let o=typeof w==='string'?weapons.get(w):w;if(!o||weapons.get(o.имя)!==o)throw Error('Нет оружия');return o}
add('перезаряди','перезаряди(оружие)','Начать перезарядку.',v=>{let w=weapon(v);if(w.емкость&&w.патроны<w.емкость&&w.запас>0&&!w.конец_перезарядки){w.конец_перезарядки=elapsed+w.перезарядка;return true}return false});
add('выстрел','выстрел(оружие, стрелок)','Выстрел лучом по направлению взгляда, с учётом стен, команды и патронов. Возвращает имя цели или пусто.',(v,s='игрок')=>{let w=weapon(v),o=entity(s);if(fighters.get(o)?.мертв||elapsed<w.готово||w.конец_перезарядки||w.емкость&&w.патроны<=0)return null;w.готово=elapsed+w.задержка;if(w.емкость)w.патроны--;let target=trace([o.х,o.у,o.з],aim(o),w.дальность,o);if(o===cam){api.звук(100,.07,.15);api.тряска(.06,.13)}if(target&&fighters.has(target)&&(!fighters.has(o)||fighters.get(o).команда!==fighters.get(target).команда||fighters.get(o).команда==='нейтральный')){api.урон(target,w.урон,o);return cname(target)}return null});
add('ближний_бой','ближний_бой(стрелок, цель, урон, дальность)','Удар по цели в пределах дистанции, без атаки сквозь твёрдые стены.',(s,t,d=15,r=2)=>{let a=entity(s),b=entity(t),f=fighters.get(a);if(f?.мертв)return false;if(f&&f.команда===combatant(b).команда&&f.команда!=='нейтральный')return false;let p=[a.х,a.у,a.з],q=[b.х,b.у,b.з],dist=Math.hypot(...q.map((v,i)=>v-p[i]));if(dist>num(r))return false;let v=q.map((v,i)=>(v-p[i])/Math.max(.001,dist));if(trace(p,v,dist+.01,a)!==b)return false;api.урон(b,d,a);return true});
add('враг','враг(объект, цель, урон, дальность, задержка)','NPC атакует указанную цель в ближнем бою с задержкой. Движение задаётся через следуй.',(o,t='игрок',d=10,r=2,delay=1)=>{o=obj(o);combatant(o);t=entity(t);combatant(t);enemies.set(o,{t,d:Math.max(0,num(d)),r:Math.max(.1,num(r)),delay:Math.max(.1,num(delay)),next:0})});
function gameplayUpdate(){updateLinks();updateCut();for(let w of weapons.values())if(w.конец_перезарядки&&elapsed>=w.конец_перезарядки){let n=Math.min(w.емкость-w.патроны,w.запас);w.патроны+=n;w.запас-=n;w.конец_перезарядки=0;pressed.add('перезарядка:'+w.имя)}for(let [o,e] of enemies){if(!aliveEntity(o)||!aliveEntity(e.t)){enemies.delete(o);continue}if(!fighters.get(o)?.мертв&&!fighters.get(e.t)?.мертв&&elapsed>=e.next){if(api.ближний_бой(o,e.t,e.d,e.r))e.next=elapsed+e.delay}}}

add('анимация_костей','анимация_костей(объект, клип, повтор)','Проиграть скелетный клип модели.',(o,n,loop=true)=>{o=obj(o);let a=asset(o.ресурс,'model');if(!a.rig?.clips?.[n]?.length||!a.rig.bones.length)throw Error('Нет клипа: '+n);if(rigAnims.get(o)?.modern46||a.rig.events?.[n]?.length||a.rig.clips[n].some(f=>f.p)){const ctx=ensureAnimator46(o);ctx.anim.state=null;setAnimatorLayer46(ctx,'основной',String(n),1,null,loop,1,0);updateAnimator46(ctx.o,ctx.asset,ctx.anim,0,false)}else rigAnims.set(o,{clip:String(n),loop:!!loop,start:elapsed})});
add('стоп_костей','стоп_костей(объект)','Вернуть исходную позу.',o=>{o=obj(o);rigAnims.delete(o);let m=rigMeshes.get(o);if(m)freeMesh48(m);rigMeshes.delete(o)});
add('слой_аниматора','слой_аниматора(объект, имя, клип_или_дерево, вес, маска, цикл, скорость, переход)','Независимый слой Animator, маска — имена или индексы костей. Дерево: {параметр, узлы:[[значение,клип],...]}.',(o,n,d,w=1,m=null,l=true,s=1,f=0)=>{const ctx=ensureAnimator46(o);setAnimatorLayer46(ctx,n,d,w,m,l,s,f);if(n==='основной')ctx.anim.state=null;updateAnimator46(ctx.o,ctx.asset,ctx.anim,0,false);return n});
add('переход_костей','переход_костей(объект, клип, секунды, цикл, скорость)','Плавный переход основного слоя к клипу, скорость может быть отрицательной.',(o,n,f=.2,l=true,s=1)=>{const ctx=ensureAnimator46(o);ctx.anim.state=null;setAnimatorLayer46(ctx,'основной',n,1,null,l,s,f);updateAnimator46(ctx.o,ctx.asset,ctx.anim,0,false)});
add('вес_аниматора','вес_аниматора(объект, слой, вес?)','Прочитать или задать вес 0–1.',(o,n,w)=>{const c=ensureAnimator46(o),l=animatorLayer46(c,n);if(w!==undefined){l.weight=validateAnimNumber46(w,0,1,'Вес 0–1');updateAnimator46(c.o,c.asset,c.anim,0,false)}return l.weight});
add('скорость_аниматора','скорость_аниматора(объект, слой, скорость?)','Прочитать или задать скорость -4–4. Ноль приостанавливает слой.',(o,n,s)=>{const l=animatorLayer46(ensureAnimator46(o),n);if(s!==undefined)l.speed=validateAnimNumber46(s,-4,4,'Скорость от -4 до 4');return l.speed});
add('время_аниматора','время_аниматора(объект, слой, доля?)','Прочитать или установить нормализованную фазу 0–1 без событий.',(o,n,t)=>{const c=ensureAnimator46(o),l=animatorLayer46(c,n);if(t!==undefined){l.phase=validateAnimNumber46(t,0,1,'Фаза 0–1');l.fade=null;l.first=false;updateAnimator46(c.o,c.asset,c.anim,0,false)}return cycle46(l.phase,l.loop)});
add('удалить_слой','удалить_слой(объект, имя)','Удалить указанный слой Animator.',(o,n)=>{const c=ensureAnimator46(o),i=c.anim.layers.findIndex(x=>x.name===n);if(i<0)return false;c.anim.layers.splice(i,1);if(n==='основной')c.anim.state=null;updateAnimator46(c.o,c.asset,c.anim,0,false);return true});
add('параметр_аниматора','параметр_аниматора(объект, имя, значение?)','Параметр состояния или Blend Tree: число или логика.',(o,n,v)=>{const a=ensureAnimator46(o).anim;let p=a.params.find(p=>p[0]===n);if(v!==undefined){
 if(typeof n!=='string'||!n||n.length>160||typeof v!=='boolean'&&!Number.isFinite(v))throw Error('Параметр: число или логика');
 if(typeof v!=='number'&&[...a.layers,...a.states].some(x=>x.definition?.параметр===n))throw Error('Параметр Blend Tree должен быть числом');
 if(!p){if(a.params.length>=64)throw Error('До 64 параметров');p=[n,v];a.params.push(p)}else p[1]=v;
 }return p?.[1]??0});
add('состояние_аниматора','состояние_аниматора(объект, имя, клип_или_дерево, цикл, скорость)','Определить именованное состояние.',(o,n,d,l=true,s=1)=>{const c=ensureAnimator46(o),a=c.anim;if(typeof n!=='string'||!n||n==='*'||n.length>160)throw Error('Некорректное состояние');
 const def=definition46(c.asset,d),i=a.states.findIndex(x=>x.name===n);if(i<0&&a.states.length>=32)throw Error('До 32 состояний');
 const q={name:n,definition:def,loop:!!l,speed:validateAnimNumber46(s,-4,4,'Скорость от -4 до 4')};if(i<0)a.states.push(q);else a.states[i]=q;return n});
add('условие_перехода','условие_перехода(объект, из, в, параметр, сравнение, значение, секунды)','Переход состояния при сравнении. Операторы: ==, !=, >, >=, <, <=; из * — любое.',(o,from,to,p,op,value,fade=.2)=>{
 const c=ensureAnimator46(o),a=c.anim;if(from!=='*'&&!a.states.some(s=>s.name===from)||!a.states.some(s=>s.name===to)||!['==','!=','>','>=','<','<='].includes(op)||typeof p!=='string'||!p||typeof value!=='boolean'&&!Number.isFinite(value))throw Error('Некорректное условие состояния');
 if(a.transitions.length>=64)throw Error('До 64 переходов');a.transitions.push({from,to,param:p,operator:op,value,fade:validateAnimNumber46(fade,0,20,'Переход 0–20 секунд')});
});
add('запусти_состояние','запусти_состояние(объект, имя, переход)','Активировать состояние Animator.',(o,n,f=0)=>{const c=ensureAnimator46(o);selectAnimatorState46(c,n,f);updateAnimator46(c.o,c.asset,c.anim,0,false)});
add('текущее_состояние','текущее_состояние(объект)','Имя активного состояния или пусто.',o=>ensureAnimator46(o).anim.state);
add('поза_кости','поза_кости(объект, кость, углы?, смещение?, вес?)','Задать управляемую позу кости: углы XYZ в градусах, смещение в координатах модели. Пусто снимает ручную позу.',(o,b,a,p=null,w=1)=>{
 if(a===undefined){
  const model=obj(o),asset=animatorAsset46(model),i=boneIndex46(asset,b),anim=rigAnims.get(model);
  // A read must not turn a legacy Euler clip into a different interpolator.
  const f=!anim?v=>v.slice():anim.modern46?rigMatrices46(asset,anim.pose)[i]:rigTransforms30(asset,Math.floor((elapsed-anim.start)*24)/24,anim.clip,anim.loop)[i];
  return {точка:f(asset.rig.bones[i].p),поворот:angles30(axes30.map(v=>f(v,true)))}
 }
 const c=ensureAnimator46(o),i=boneIndex46(c.asset,b);
 if(a!==null){const angles=point18(a),offset=p===null?null:point18(p);validateAnimNumber46(w,0,1,'Вес 0–1');c.anim.manual=c.anim.manual.filter(m=>m.b!==i);c.anim.manual.push({b:i,a:angles,p:offset,weight:w})}
 else c.anim.manual=c.anim.manual.filter(m=>m.b!==i);
 updateAnimator46(c.o,c.asset,c.anim,0,false);
});
add('ик_кости','ик_кости(объект, конец, корень, цель, вес, мировая?)','CCD для цепочки до 12 суставов; цель в координатах модели либо мировых. Пусто отключает IK.',(o,tip,root,target,w=1,world=false)=>{
 const c=ensureAnimator46(o),bones=c.asset.rig.bones,t=boneIndex46(c.asset,tip);if(target===null){c.anim.ik=c.anim.ik.filter(x=>x.tip!==t);updateAnimator46(c.o,c.asset,c.anim,0,false);return}
 const r=boneIndex46(c.asset,root);let j=bones[t].parent,count=0;while(j>=0&&j!==r){j=bones[j].parent;count++}if(j!==r||count>=12)throw Error('Корень должен быть предком конца (до 12 суставов)');
 const q={tip:t,root:r,target:point18(target),weight:validateAnimNumber46(w,0,1,'Вес 0–1'),world:!!world};
 c.anim.ik=c.anim.ik.filter(x=>x.tip!==t);if(c.anim.ik.length>=4)throw Error('До 4 цепочек IK');c.anim.ik.push(q);updateAnimator46(c.o,c.asset,c.anim,0,false);
});
add('корневое_движение','корневое_движение(объект, включить)','Применять смещение первой корневой кости основного слоя к позиции независимой модели.',(o,v=true)=>{const c=ensureAnimator46(o);if(v&&links.has(c.o))throw Error('Root Motion требует независимого объекта');c.anim.root=!!v;updateAnimator46(c.o,c.asset,c.anim,0,false)});
add('событие_костей','событие_костей(объект, имя)','Имя события для блока при; события задаются в клипе модели.',(o,n)=>'кости:'+obj(o).имя+':'+String(n));

add('гуи_в_мире','гуи_в_мире(имя, x, y, z, ширина, высота)','GUI-плоскость в мире, обращённая к камере; без перекрытия геометрией.',(n,x,y,z,w=1,h=.4)=>{let o=api.гуи(n);o.мир=[num(x),num(y),num(z),num(w),num(h)]});
add('гуи_текстура','гуи_текстура(имя, файл)','Пиксельная текстура для фона любого GUI-элемента.',(n,f)=>{asset(f,'image');api.гуи(n).изображение=String(f)});
add('гуи_объем','гуи_объем(имя, x, y, z, ширина, высота, глубина, цвет)','Настоящая 3D-панель в сцене с глубиной и освещением; возвращает объект для текстуры и поворота.',(n,x,y,z,w=1,h=.4,d=.03,c='#ffffff')=>{let o=api.куб(n,x,y,z,w,h,d,c);api.твердый(o,false);return o});
add('гуи_угол','гуи_угол(имя, x, y, z)','Поворот экранного элемента в перспективе (градусы).',(n,x=0,y=0,z=0)=>{api.гуи(n).угол=[num(x),num(y),num(z)]});
add('меч','меч(имя, урон, дальность, задержка)','Создать оружие ближнего боя без патронов.',(n,d=25,r=2,delay=.5)=>api.оружие(n,d,r,delay,0,0,0));
add('взмах','взмах(оружие, цель, боец)','Удар мечом по цели; если цель не задана — луч из камеры. Учитывает задержку, дальность и стены.',(v,t=null,s='игрок')=>{let w=weapon(v);if(elapsed<w.готово)return false;w.готово=elapsed+w.задержка;t=t??api.луч(w.дальность);if(!t)return false;let target;try{target=entity(t)}catch(e){return false}if(!fighters.has(target))return false;return api.ближний_бой(s,t,w.урон,w.дальность)});
function update(dt){physicsMs20=0;updateVoxel68();updatePlayer(dt);gameplayUpdate();updateThird09(dt);updateCameraTransition47(dt);update09(dt);update092(dt);updateFinal09(dt);tickAnimators46(dt);for(let [o,m] of rigMeshes)if(objects.get(o.имя)!==o){freeMesh48(m);rigMeshes.delete(o);rigAnims.delete(o)}}
function render(){updateLinks();updateThird09();updateTargets41();renderPost09();let main=cam;if(activeCamera==='игрок')viewFX(renderBase);else{try{cam=cameraBy(activeCamera);renderBase();renderUI()}finally{cam=main}return}renderUI()}
// 0.9: interaction, triggers, positional audio and readable retro text.
const interactions09=new Map(),zones09=new Map(),audio09=new Set();let focused09=null,hold09=0,textFX09=.6;
const eventName09=(v)=>typeof v==='string'?v:(v&&typeof v.имя==='string'?v.имя:(v===cam?'игрок':(()=>{throw Error('Ожидалось имя или ссылка на объект')})()));

const soundBuses51=new Map(),soundParents51=new Map(),voices51=new Map(),soundZones51=new Map(),musicLayers51=new Map();
let maxSounds51=64,soundOrder51=0,activeSoundZone51=null,musicEpoch51=0;const musicDecoded51=new WeakMap();
const soundName51=n=>{if(typeof n!=='string'||!n.trim()||n.length>100)throw Error('Некорректное имя звука или шины');return n.trim()};
let simulationPaused63=false;const pausedMedia63=new Set();
function pauseNewMedia63(a){if(!simulationPaused63)return false;pausedMedia63.add(a);try{a.pause()}catch{}return true}
function mediaLive63(a){return playing.has(a)||[...audio09].some(q=>q.a===a&&!q.paused)||[...voices51.values()].some(q=>q.a===a&&!q.paused)}
function setSimulationPaused63(value){
 value=!!value;if(value===simulationPaused63)return false;simulationPaused63=value;
 if(value){
  guiCancel12('pause');
  const media=new Set([...playing,...[...audio09].map(q=>q.a),...[...voices51.values()].map(q=>q.a)]);
  for(let a of media)if(a&&!a.paused&&!a.ended){pausedMedia63.add(a);try{a.pause()}catch{}}
  if(audio)audio.suspend().catch(()=>{});
 }else{
  if(audio)audio.resume().catch(()=>{});for(let a of pausedMedia63)if(mediaLive63(a)&&!a.ended&&(a instanceof OneShot116||a.src)){try{a.play().catch(()=>{})}catch{}}pausedMedia63.clear();
 }return true
}

function audioContext51(){if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();if(simulationPaused63)audio.suspend().catch(()=>{})}return audio}
function parentBus51(n){return n==='мастер'?null:soundParents51.get(n)||'мастер'}
function effectiveBus51(n){let g=1,seen=new Set();while(n!==null&&!seen.has(n)){seen.add(n);g*=volumes09.get(n)??1;n=parentBus51(n)}return g}
function ensureBus51(n){
 n=soundName51(n);let b=soundBuses51.get(n);if(b)return b;const ctx=audioContext51(),parent=parentBus51(n),destination=parent?ensureBus51(parent).node:ctx.destination;if(soundBuses51.size>=64)throw Error('До 64 шин');const node=ctx.createGain(),meter=ctx.createAnalyser();meter.fftSize=512;node.gain.value=volumes09.get(n)??1;node.connect(meter);meter.connect(destination);b={node,meter};soundBuses51.set(n,b);return b
}
// Fast path for short canonical PCM16 WAV effects. Keep a distinct source,
// gain and playback cursor for each voice. Other encodings use HTML media.
const waveCache116=new Map();
function readWave116(data,ctx){
 const known=waveCache116.get(data);
 if(known){known.used=ctx.currentTime;return known.buffer}
 const raw=atob(data.slice(data.indexOf(',')+1));
 if(raw.length<=44||raw.length>131116||raw.slice(0,4)!=='RIFF'||raw.slice(8,16)!=='WAVEfmt '||raw.slice(36,40)!=='data')return null;
 const u16=i=>raw.charCodeAt(i)|(raw.charCodeAt(i+1)<<8);
 const u32=i=>u16(i)+65536*u16(i+2);
 const channels=u16(22),rate=u32(24),bytes=u32(40),frames=bytes/(2*channels);
 if(u32(4)!==raw.length-8||u32(16)!==16||u16(20)!==1||u16(34)!==16||
    (channels!==1&&channels!==2)||rate<8000||rate>96000||u16(32)!==2*channels||
    u32(28)!==rate*channels*2||bytes!==raw.length-44||!Number.isInteger(frames)||frames>rate*2)return null;
 const buffer=ctx.createBuffer(channels,frames,rate);
 for(let c=0;c<channels;c++){
  const out=buffer.getChannelData(c);
  for(let i=0,pos=44+2*c;i<frames;i++,pos+=2*channels)out[i]=(u16(pos)<<16>>16)/32768;
 }
 if(waveCache116.size>=16){
  let oldest;
  for(const entry of waveCache116)if(!oldest||entry[1].used<oldest[1].used)oldest=entry;
  waveCache116.delete(oldest[0]);
 }
 waveCache116.set(data,{buffer,used:ctx.currentTime});
 return buffer;
}
class OneShot116{
 constructor(ctx,buffer){
  this.ctx=ctx;this.buffer=buffer;this.output=ctx.createGain();
  this.offset=0;this.speed=1;this.paused=true;this.ended=false;this.node=null;
 }
 set volume(v){this.output.gain.value=v}
 get volume(){return this.output.gain.value}
 get playbackRate(){return this.speed}
 set playbackRate(v){
  if(this.node){this.capture();this.node.playbackRate.value=v}
  this.speed=v;
 }
 capture(){
  const now=this.ctx.currentTime;
  this.offset=Math.min(this.buffer.duration,this.offset+(now-this.since)*this.speed);
  this.since=now;
 }
 async play(){
  if(!this.paused||this.ended)return;
  const node=this.ctx.createBufferSource();
  node.buffer=this.buffer;node.playbackRate.value=this.speed;node.connect(this.output);
  node.onended=()=>{
   if(this.node!==node)return;
   this.node=null;node.disconnect();this.ended=true;this.paused=true;
   this.onended?.();
  };
  this.since=this.ctx.currentTime;
  try{node.start(0,this.offset)}catch(error){node.onended=null;node.disconnect();throw error}
  this.node=node;this.paused=false;
 }
 pause(){
  const node=this.node;if(!node)return;
  this.capture();this.node=null;this.paused=true;node.onended=null;
  try{node.stop()}finally{node.disconnect()}
 }
 dispose(){this.onended=null;this.pause();this.output.disconnect();this.buffer=null;this.ended=true}
}
function effectMedia116(data,loop){
 if(!loop&&typeof data==='string'&&data.length<=175000&&/^data:audio\/(?:x-)?wav;base64,/i.test(data)){
  try{
   const ctx=audioContext51(),buffer=readWave116(data,ctx);
   if(buffer)return new OneShot116(ctx,buffer);
  }catch{/* The browser decoder remains available for unsupported formats. */}
 }
 return new Audio(data);
}
function connectMedia116(ctx,a){return a instanceof OneShot116?a.output:ctx.createMediaElementSource(a)}
function routeLegacy51(a,group,base){a.literGroup51=group;a.literBase=base;a.volume=clamp(base,0,1);try{let ctx=audioContext51(),bus=ensureBus51(group),node=connectMedia116(ctx,a);node.connect(bus.node);a.literSource51=node;if(!simulationPaused63)ctx.resume().catch(()=>{})}catch{a.volume=clamp(base*effectiveBus51(group),0,1)}}
function refreshLegacyMix51(){for(let a of playing)a.volume=clamp((a.literBase??1)*(a.literSource51?1:effectiveBus51(a===voice09?'голос':a.literGroup51||'музыка')),0,1)}
function setBusVolume51(n,g){n=soundName51(n);g=clamp(num(g),0,1);volumes09.set(n,g);let b=soundBuses51.get(n);if(b)b.node.gain.setTargetAtTime(g,audio.currentTime,.015);refreshLegacyMix51();return g}
function configureBus51(n,parent='мастер',g=1){
 n=soundName51(n);g=clamp(num(g),0,1);if(n==='мастер'){if(parent!==null&&parent!=='мастер')throw Error('Мастер не может иметь родителя');return setBusVolume51(n,g)}
 parent=soundName51(parent);let p=parent,seen=new Set([n]);while(p!==null){if(seen.has(p))throw Error('Цикл шин');seen.add(p);p=parentBus51(p)}
 if(soundBuses51.size>=64&&!soundBuses51.has(n))throw Error('До 64 шин');
 let b=soundBuses51.get(n),destination=ensureBus51(parent).node;if(!b&&soundBuses51.size>=64)throw Error('До 64 шин');soundParents51.set(n,parent);if(b){b.meter.disconnect();b.meter.connect(destination)}else ensureBus51(n);
 setBusVolume51(n,g);return n
}
function busState51(n){
 n=soundName51(n);let b=soundBuses51.get(n),rms=0,peak=0;if(b){let a=new Float32Array(b.meter.fftSize);b.meter.getFloatTimeDomainData(a);for(let x of a){rms+=x*x;peak=Math.max(peak,Math.abs(x))}rms=Math.sqrt(rms/a.length)}
 return {имя:n,родитель:parentBus51(n),громкость:volumes09.get(n)??1,итоговая:effectiveBus51(n),rms,пик:peak}
}
function releaseMedia51(a){pausedMedia63.delete(a);if(!a)return;if(a instanceof OneShot116){a.dispose();return}try{a.literSource51?.disconnect();a.literSource51=null;a.pause();a.onended=a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');a.load()}catch{}}
function retireLegacy51(a){playing.delete(a);if(a===voice09)voice09=null;if(a.literClip51?.voice===a){a.literClip51.voice=null;a.literClip51.finished=true}releaseMedia51(a)}
function releaseVoice51(q){
 if(!q||voices51.get(q.id)!==q)return false;voices51.delete(q.id);audio09.delete(q);releaseMedia51(q.a);
 for(let n of [q.source,q.filter,q.panner,q.gain,q.env,q.wet])try{n?.disconnect()}catch{}return true
}
function releaseMusic51(m){if(musicLayers51.get(m.id)!==m)return false;musicLayers51.delete(m.id);m.cancelled=true;for(let l of m.layers||[]){try{l.source?.stop()}catch{}try{l.source?.disconnect();l.gain?.disconnect()}catch{}}return true}
function slots51(){
 let out=[];for(let q of voices51.values())out.push({priority:q.priority,order:q.order,count:1,stop:()=>releaseVoice51(q)});
 for(let q of audio09)if(!q.modern51){q.order51??=++soundOrder51;out.push({priority:q.priority51??0,order:q.order51,count:1,stop:()=>disposeSound09(q)})}
 for(let a of playing){a.literOrder51??=++soundOrder51;out.push({priority:a===voice09?10:a.literPriority51??0,order:a.literOrder51,count:1,stop:()=>retireLegacy51(a)})}
 for(let m of musicLayers51.values())if(m.status!=='ошибка')out.push({priority:m.priority,order:m.order,count:m.definitions.length,stop:()=>releaseMusic51(m)});
 for(let o of synth20){o.literOrder51??=++soundOrder51;out.push({priority:0,order:o.literOrder51,count:1,stop:()=>{try{o.stop()}catch{}synth20.delete(o)}})}
 return out.sort((a,b)=>a.priority-b.priority||a.order-b.order)
}
function admitSounds51(count,priority,exclude=null){
 const all=slots51(),total=all.reduce((n,x)=>n+x.count,0),need=total+count-maxSounds51;if(need<=0)return;
 let available=0,victims=[];for(let slot of all){if(slot.priority>priority)break;victims.push(slot);available+=slot.count;if(available>=need)break}
 if(available<need)throw Error('Лимит источников: более приоритетные звуки уже заняли каналы');for(let v of victims)v.stop()
}
function playVoiceMedia51(q){const epoch=++q.playEpoch;if(pauseNewMedia63(q.a))return;q.a.play().catch(e=>{if(voices51.get(q.id)===q&&q.playEpoch===epoch&&!q.paused){log('Звук '+q.id+': '+e.message);releaseVoice51(q)}})}
function pauseVoice51(q,p){q.paused=!!p;if(p){q.playEpoch++;q.a.pause()}else playVoiceMedia51(q)}
function controlSound51(v){v=soundName51(v);let q=voices51.get(v);if(!q)throw Error('Нет экземпляра звука «'+v+'»');return q}
function envelopeValue51(env,now){if(!env)return 1;return now>=env.end?env.to:now<=env.start?env.from:env.from+(env.to-env.from)*(now-env.start)/(env.end-env.start)}
function rampEnvelope51(param,env,to,seconds,now){let from=envelopeValue51(env,now);param.cancelScheduledValues(now);param.setValueAtTime(from,now);if(seconds>0)param.linearRampToValueAtTime(to,now+seconds);else param.setValueAtTime(to,now);return {from,to,start:now,end:now+seconds}}
function voiceEnvelope51(q,to,seconds,stop=false){to=clamp(num(to),0,1);seconds=clamp(num(seconds),0,120);q.envelope=rampEnvelope51(q.env.gain,q.envelope,to,seconds,audio.currentTime);q.stopOnFade=!!stop;if(!seconds&&stop&&to===0)releaseVoice51(q);return q.id}
function soundSettings51(cfg={},old=null){
 if(!cfg||typeof cfg!=='object'||Array.isArray(cfg))throw Error('Ожидались настройки звука');
 let group=soundName51(cfg.группа??old?.group??'эффекты'),base=clamp(num(cfg.громкость??old?.base??1),0,1),priority=clamp(Math.round(num(cfg.приоритет??old?.priority??0)),-100,100),pitch=clamp(num(cfg.скорость??old?.pitch??1),.25,4),pan=clamp(num(cfg.панорама??old?.pan??0),-1,1),range=clamp(num(cfg.дальность??old?.panner?.maxDistance??15),.2,500),loop=!!(cfg.цикл??old?.a.loop??false),doppler=!!(cfg.доплер??old?.doppler??true),offset=cfg.позиция===undefined?null:clamp(num(cfg.позиция),0,86400);
 return {group,base,priority,pitch,pan,range,loop,doppler,offset}
}
function startVoice51(id,file,cfg={}){
 id=soundName51(id);if(voices51.has(id)||musicLayers51.has(id))throw Error('Имя экземпляра уже занято: '+id);let data=asset(file,'audio'),v=soundSettings51(cfg),o=cfg.объект===undefined||cfg.объект===null||cfg.объект===''?null:entity(cfg.объект);
 const ctx=audioContext51(),bus=ensureBus51(v.group);admitSounds51(1,v.priority);
 let a=new Audio(data.data),source,filter,panner,gain,env,wet;
 try{
  source=ctx.createMediaElementSource(a);filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=20000;
  panner=o?ctx.createPanner():ctx.createStereoPanner();if(o){panner.panningModel='HRTF';panner.distanceModel='linear';panner.refDistance=.1;panner.maxDistance=v.range;panner.rolloffFactor=1;panner.positionX.value=o.х;panner.positionY.value=o.у;panner.positionZ.value=-o.з}else panner.pan.value=v.pan;
  gain=ctx.createGain();gain.gain.value=v.base;env=ctx.createGain();env.gain.value=1;wet=ctx.createGain();wet.gain.value=0;
  source.connect(filter);filter.connect(panner);panner.connect(gain);gain.connect(env);env.connect(bus.node);if(o)env.connect(wet);
  a.loop=v.loop;a.playbackRate=v.pitch;a.preservesPitch=false;
  const q={...v,id,f:String(file),a,source,filter,panner,gain,env,wet,o,modern51:true,paused:false,playEpoch:0,occluded:false,order:++soundOrder51,pitch51:v.pitch,dopplerFactor:1,lastDistance:null,envelope:{from:1,to:1,start:0,end:0},stopOnFade:false,bus};
  voices51.set(id,q);if(o)audio09.add(q);a.onended=()=>releaseVoice51(q);
  a.onerror=()=>{if(voices51.get(id)===q){log('Звук '+id+': ошибка декодирования');releaseVoice51(q)}};
  if(v.offset!==null)a.onloadedmetadata=()=>{if(voices51.get(id)===q)a.currentTime=Math.min(Math.max(0,a.duration-.001),v.offset)};
  if(!simulationPaused63)ctx.resume().catch(e=>{if(voices51.get(id)===q)log('Аудиоконтекст: '+e.message)});playVoiceMedia51(q);
  return id
 }catch(e){releaseMedia51(a);for(let n of [source,filter,panner,gain,env,wet])try{n?.disconnect()}catch{}throw e}
}
function changeVoice51(id,cfg){
 let q=controlSound51(id),v=soundSettings51(cfg,q),bus=ensureBus51(v.group);if(cfg.объект!==undefined)throw Error('Для смены 3D-объекта создайте новый экземпляр');
 if(bus!==q.bus){q.env.disconnect(q.bus.node);q.env.connect(bus.node);q.bus=bus}
 q.group=v.group;q.base=v.base;q.priority=v.priority;q.pitch=v.pitch;q.pitch51=v.pitch;q.pan=v.pan;q.doppler=v.doppler;
 if(q.o)q.panner.maxDistance=v.range;else q.panner.pan.setTargetAtTime(v.pan,audio.currentTime,.015);
 q.a.loop=v.loop;q.a.playbackRate=clamp(v.pitch*(q.o?q.dopplerFactor:1),.25,4);if(v.offset!==null){if(Number.isFinite(q.a.duration))q.a.currentTime=Math.min(Math.max(0,q.a.duration-.001),v.offset);else q.a.onloadedmetadata=()=>{q.a.currentTime=Math.min(Math.max(0,q.a.duration-.001),v.offset)}}
 if(!q.o)q.gain.gain.setTargetAtTime(v.base,audio.currentTime,.02);return q.id
}
function voiceState51(q){return {имя:q.id,файл:q.f,объект:q.o?cname(q.o):null,группа:q.group,громкость:q.base,фаза:envelopeValue51(q.envelope,audio.currentTime),пауза:q.a.paused,позиция:q.a.currentTime,длина:Number.isFinite(q.a.duration)?q.a.duration:0,цикл:q.a.loop,приоритет:q.priority,скорость:q.a.playbackRate,доплер:q.dopplerFactor,преграда:q.occluded,срез:q.filter.frequency.value,реверберация:q.room?q.wet.gain.value:0}}
function stopVoices51(){for(let q of [...voices51.values()])releaseVoice51(q);for(let m of [...musicLayers51.values()])releaseMusic51(m)}
function resetMixer51(){waveCache116.clear();musicEpoch51++;stopVoices51();for(let b of soundBuses51.values()){try{b.node.disconnect();b.meter.disconnect()}catch{}}soundBuses51.clear();soundParents51.clear();soundZones51.clear();activeSoundZone51=null;maxSounds51=64;soundOrder51=0}
function effectiveRoom51(){return activeSoundZone51?activeSoundZone51.room:room09}
function effectiveOcclusion51(){return activeSoundZone51?activeSoundZone51.occlusion:occlusion09}
function updateSoundZone51(c){let zone=null;for(let [o,z] of soundZones51){if(!aliveEntity(o)){soundZones51.delete(o);continue}if(Math.abs(c.х-o.х)<=o.ширина/2&&Math.abs(c.у-o.у)<=o.высота/2&&Math.abs(c.з-o.з)<=o.глубина/2&&(!zone||z.priority>zone.priority))zone=z}
 if(zone!==activeSoundZone51){activeSoundZone51=zone;roomNode09?.disconnect();roomNode09=null}
}
function tickVoices51(dt,c){
 if(!audio)return;let now=audio.currentTime;
 for(const [key,entry] of waveCache116)if(now-entry.used>2)waveCache116.delete(key);
 for(let q of [...voices51.values()]){
  if(q.a.ended||q.o&&!aliveEntity(q.o)){releaseVoice51(q);continue}
  if(q.stopOnFade&&now>=q.envelope.end&&q.envelope.to===0){releaseVoice51(q);continue}
  if(q.o){let d=Math.hypot(q.o.х-c.х,q.o.у-c.у,q.o.з-c.з),speed=q.lastDistance===null||dt<=0?0:(d-q.lastDistance)/dt;q.lastDistance=d;let target=q.doppler?clamp(343/(343+clamp(speed,-170,343)),.5,2):1;q.dopplerFactor+=(target-q.dopplerFactor)*(1-Math.exp(-dt*15));let pitch=clamp(q.pitch*q.dopplerFactor,.25,4);if(Math.abs(q.a.playbackRate-pitch)>.001)q.a.playbackRate=pitch}
 }
}
async function decodeMusic51(a,ctx){if(musicDecoded51.has(a))return musicDecoded51.get(a);let p=(async()=>{if(!/^data:audio\/[^;]+;base64,/i.test(a.data))throw Error('Требуется встроенный звук');let b=atob(a.data.slice(a.data.indexOf(',')+1)),raw=Uint8Array.from(b,c=>c.charCodeAt(0));let buf=await ctx.decodeAudioData(raw.buffer);if(buf.duration>120||buf.numberOfChannels>8)throw Error('Слой музыки до 120 с, до 8 каналов');return buf})();musicDecoded51.set(a,p);try{return await p}catch(e){musicDecoded51.delete(a);throw e}}
function startMusic51(id,definitions,group='музыка',priority=20){
 id=soundName51(id);group=soundName51(group);priority=clamp(Math.round(num(priority)),-100,100);if(voices51.has(id)||musicLayers51.has(id))throw Error('Имя звука уже занято');if(!Array.isArray(definitions)||definitions.length<1||definitions.length>8)throw Error('Нужно 1–8 синхронных слоёв');
 let names=new Set(),rows=definitions.map(r=>{if(!r||typeof r!=='object')throw Error('Некорректный слой музыки');let n=soundName51(r.имя);if(names.has(n))throw Error('Повторное имя слоя');names.add(n);return {name:n,file:String(r.файл),asset:asset(r.файл,'audio'),gain:clamp(num(r.громкость??1),0,1)}});
 let ctx=audioContext51(),bus=ensureBus51(group);admitSounds51(rows.length,priority);
 let m={id,group,priority,definitions:rows,layers:[],status:'загрузка',error:null,order:++soundOrder51,epoch:musicEpoch51,start:0,cancelled:false};musicLayers51.set(id,m);
 if(!simulationPaused63)ctx.resume().catch(e=>log('Музыка: '+e.message));
 (async()=>{try{let buffers=await Promise.all(rows.map(r=>decodeMusic51(r.asset,ctx)));if(!simulationPaused63)await ctx.resume();if(m.cancelled||musicLayers51.get(id)!==m||m.epoch!==musicEpoch51)return;
  let length=buffers[0].length;if(buffers.some(b=>b.length!==length))throw Error('Слои музыки должны иметь одинаковое число отсчётов после декодирования');
  let start=ctx.currentTime+.075;m.start=start;
  for(let i=0;i<rows.length;i++){let r=rows[i],gain=ctx.createGain(),source=ctx.createBufferSource();gain.gain.value=r.gain;source.buffer=buffers[i];source.loop=true;source.connect(gain);gain.connect(bus.node);m.layers.push({name:r.name,file:r.file,gain,source,envelope:{from:r.gain,to:r.gain,start:0,end:0}})}
  for(let l of m.layers)l.source.start(start);m.duration=buffers[0].duration;m.status='играет';pressed.add('музыка_готова:'+id)
 }catch(e){if(musicLayers51.get(id)===m){for(let l of m.layers){try{l.source.stop()}catch{}try{l.source.disconnect();l.gain.disconnect()}catch{}}m.layers=[];m.status='ошибка';m.error=e.message;pressed.add('музыка_ошибка:'+id);log('Музыка '+id+': '+e.message)}}})();
 return id
}
function musicState51(m){if(!m)return null;let now=audio?.currentTime||0;return {имя:m.id,состояние:m.status,ошибка:m.error,группа:m.group,позиция:m.duration?Math.max(0,now-m.start)%m.duration:0,длина:m.duration||0,слои:m.layers.map(l=>({имя:l.name,файл:l.file,громкость:envelopeValue51(l.envelope,now),начало:m.start}))}}

add('шина_звука','шина_звука(имя, родитель, громкость)','Создать или перенаправить шину Web Audio; вложенные группы без циклов.',configureBus51);
add('состояние_шины','состояние_шины(имя)','Громкость, суммарная громкость родителей, измеренные RMS и пик шины.',busState51);
add('лимит_звуков','лимит_звуков(число?)','Лимит 1–128 экземпляров, включая занятые паузой; приоритетная замена старых источников.',n=>{if(n===undefined)return maxSounds51;n=clamp(Math.round(num(n)),1,128);maxSounds51=n;admitSounds51(0,Infinity);return n});
add('экземпляр_звука','экземпляр_звука(имя, файл, настройки?)','Индивидуальный 2D/3D звук: группа, громкость, цикл, скорость, панорама, приоритет, объект, дальность, доплер, позиция.',startVoice51);
add('настрой_звук','настрой_звук(имя, настройки)','Изменить группу, громкость, цикл, скорость, панораму, приоритет, дальность, доплер или позицию.',changeVoice51);
add('состояние_звука','состояние_звука(имя)','Состояние конкретного экземпляра или пусто.',id=>voices51.has(String(id))?voiceState51(voices51.get(String(id))):null);
add('экземпляры_звука','экземпляры_звука()','Все управляемые экземпляры.',()=>[...voices51.values()].map(voiceState51));
add('пауза_звука','пауза_звука(имя, пауза)','Пауза/продолжение одного экземпляра.',(id,p=true)=>{let q=controlSound51(id);pauseVoice51(q,p);return id});
add('удали_звук','удали_звук(имя)','Освободить экземпляр и медиаресурс.',id=>releaseVoice51(voices51.get(String(id))));
add('затухание_звука','затухание_звука(имя, множитель, секунды, остановить?)','Плавный множитель громкости по времени AudioContext. При 0 можно освободить экземпляр.',(id,v,sec=1,stop=false)=>voiceEnvelope51(controlSound51(id),v,sec,stop));
add('переход_музыки','переход_музыки(старый, новый, секунды)','Одновременное затухание старого и нарастание нового экземпляра; старый освобождается.',(old,next,sec=1)=>{let a=controlSound51(old),b=controlSound51(next);if(a===b)throw Error('Нужны разные экземпляры');sec=clamp(num(sec),0,120);voiceEnvelope51(b,0,0);voiceEnvelope51(b,1,sec);voiceEnvelope51(a,0,sec,true);return b.id});
add('звуковая_зона','звуковая_зона(объект, реверберация, доля, преграды, приоритет)','Настройки акустики внутри осевого объёма зоны; выбирается наибольший приоритет.',(o,t=1,m=.3,b=true,p=0)=>{o=entity(o);t=clamp(num(t),0,4);soundZones51.set(o,{object:o,room:t?{time:t,mix:clamp(num(m),0,1)}:null,occlusion:!!b,priority:num(p)});return o});
add('удали_звуковую_зону','удали_звуковую_зону(объект)','Убрать акустические настройки зоны.',o=>soundZones51.delete(entity(o)));
add('активная_звуковая_зона','активная_звуковая_зона()','Имя активной акустической зоны, либо пусто.',()=>activeSoundZone51?cname(activeSoundZone51.object):null);
add('музыкальные_слои','музыкальные_слои(имя, слои, группа?, приоритет?)','Асинхронно декодировать 1–8 равнодлительных ресурсов и запустить их с одной точкой AudioContext. События музыка_готова и музыка_ошибка.',startMusic51);
add('состояние_музыки','состояние_музыки(имя)','Загрузка, играет или ошибка; синхронная позиция и уровни слоёв.',id=>musicState51(musicLayers51.get(String(id))));
add('громкость_слоя','громкость_слоя(музыка, слой, громкость, секунды?)','Изменить уровень синхронного слоя без перезапуска.',(id,name,v,sec=.2)=>{let m=musicLayers51.get(String(id));if(!m||m.status!=='играет')throw Error('Музыкальные слои ещё не готовы');let l=m.layers.find(x=>x.name===name);if(!l)throw Error('Нет музыкального слоя');l.envelope=rampEnvelope51(l.gain.gain,l.envelope,clamp(num(v),0,1),clamp(num(sec),0,120),audio.currentTime);return name});
add('стоп_музыки','стоп_музыки(имя)','Прекратить и освободить синхронную группу, включая загрузку.',id=>{let m=musicLayers51.get(String(id));return m?releaseMusic51(m):false});
add('стоп_звуков','стоп_звуков()','Остановить все игровые источники, музыку и синтез.',()=>{stopVoices51();stop3D();for(let a of [...playing])retireLegacy51(a);waveCache116.clear();stopSynth20()});


function soundBlocked51(q,c,d,dist){
 if(!effectiveOcclusion51()||dist<=.1)return false;
 let u=d.map(x=>x/dist);return Array.from(candidates22(Math.min(c.х,q.o.х),Math.min(c.з,q.o.з),Math.max(c.х,q.o.х),Math.max(c.з,q.o.з))).some(o=>o!==q.o&&o.твердый&&o.тип!=='местность'&&rayBox([c.х,c.у,c.з],u,o,dist-.05)!==null)
}
function mixFallback51(q,c){let d=[q.o.х-c.х,q.o.у-c.у,q.o.з-c.з],dist=Math.hypot(...d);q.occluded=soundBlocked51(q,c,d,dist);q.a.volume=clamp(q.base*effectiveBus51(q.group)*clamp(1-(dist-.1)/(q.range-.1),0,1)*(q.occluded?.4:1),0,1)}
function playFallbackSpatial51(f,data,o,v,r,loop,group){
 admitSounds51(1,0);let a=new Audio(data),q={a,o,f:String(f),base:clamp(num(v),0,1),range:Math.max(.2,num(r)),group,occluded:false,paused:false,fallback51:true};a.loop=!!loop;audio09.add(q);a.onended=()=>disposeSound09(q);mixFallback51(q,cameraBy(activeCamera));a.play().catch(e=>{if(audio09.has(q)){log('Звук3д (HTML): '+e.message);disposeSound09(q)}});return q.f
}
function stop3D(){for(const q of [...audio09])disposeSound09(q)}
function reset09(transition=false){resetFinal09(transition);reset092();interactions09.clear();zones09.clear();focused09=null;hold09=0;textFX09=.6;stop3D();resetMixer51()}
add('взгляд','взгляд()','Ссылка на активную камеру.',()=>cameraBy(activeCamera));
add('ретро_текст','ретро_текст(сила)','Пикселизация текста от 0 до 1. По умолчанию 0.6.',v=>textFX09=clamp(num(v),0,1));
add('интерактив','интерактив(объект, радиус, подсказка, клавиша, удержание, один_раз)','Взаимодействие с видимым объектом, включая нетвёрдые.',(o,r=2,t='Взаимодействовать',k='e',hold=0,once=false)=>{o=obj(o);interactions09.set(o,{r:Math.max(.01,num(r)),t:String(t),k:key(k),hold:Math.max(0,num(hold)),once:!!once,enabled:true});return o});
add('интерактивность','интерактивность(объект, включена)','Разрешить или запретить взаимодействие.',(o,v)=>{let q=interactions09.get(obj(o));if(!q)throw Error('Сначала вызови интерактив()');q.enabled=!!v});
for(const n of ['взаимодействие','наведение','вход_в_зону','выход_из_зоны'])add(n,n+'(объект)','Имя события для блока при.',v=>n+':'+eventName09(v));
add('зона','зона(имя, х, у, з, ширина, высота, глубина)','Невидимая зона: события входа и выхода игрока.',(n,x,y,z,w=2,h=2,d=2)=>{let o=create('куб',n,x,y,z,w,h,d,'#ffffff');o.видимый=false;zones09.set(o,false);return o});
add('идет_диалог','идет_диалог()','Открыт ли диалог.',()=>dialogue!==null);
add('идет_анимация','идет_анимация(объект)','Активна ли анимация свойств.',o=>!!tracks.get(obj(o))?.size);
add('звук3д','звук3д(файл, объект, громкость, дальность, повтор, группа)','Пространственный звук, следующий за объектом.',(f,o,v=1,r=15,loop=false,group='эффекты')=>{o=entity(o);let data=asset(f,'audio').data;group=soundName51(group);let bus;try{bus=ensureBus51(group)}catch(e){if(!audio)return playFallbackSpatial51(f,data,o,v,r,loop,group);throw e}admitSounds51(1,0);let a=effectMedia116(data,loop);let source=connectMedia116(audio,a),panner=audio.createPanner(),gain=audio.createGain();panner.panningModel='HRTF';panner.distanceModel='linear';panner.refDistance=.1;panner.maxDistance=Math.max(.2,num(r));panner.rolloffFactor=1;gain.gain.value=clamp(num(v),0,1);a.loop=!!loop;let filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=20000;let wet=audio.createGain();wet.gain.value=0;source.connect(filter);filter.connect(panner);panner.connect(gain);gain.connect(bus.node);gain.connect(wet);let q={a,source,filter,panner,gain,wet,o,f:String(f),base:clamp(num(v),0,1),group:String(group),routed51:true,occluded:false,paused:false};audio09.add(q);a.onended=()=>disposeSound09(q);if(!simulationPaused63)audio.resume().catch(e=>log('Звук3д: '+e.message));if(!pauseNewMedia63(a))a.play().catch(e=>{log('Звук3д: '+e.message);disposeSound09(q)});return q.f});
add('стоп_звук3д','стоп_звук3д(файл)','Остановить пространственные звуки данного файла или все.',f=>{for(let q of [...audio09])if(f===undefined||q.f===String(f)){disposeSound09(q)}});
function update09(dt){let listen=cameraBy(activeCamera),c=activeCamera==='@third'?cam:listen,origin=[c.х,c.у,c.з],direction=aim(c),best=null,dist=Infinity;
 for(let [o,q] of interactions09){if(!aliveEntity(o)){interactions09.delete(o);continue}if(menu||modalInput33()||!q.enabled||!o.видимый)continue;let v=[o.х-c.х,o.у-c.у,o.з-c.з],d=Math.hypot(...v);if(d>q.r||d>=dist)continue;let unit=d>1e-6?v.map(x=>x/d):direction;if(unit.reduce((s,x,i)=>s+x*direction[i],0)<.85)continue;let hit=false;for(let p of objects.values()){if(p===o||!p.твердый||p.тип==='местность')continue;let t=rayBox(origin,unit,p,d);if(t!==null&&t<d-.02){hit=true;break}}if(!hit){best=o;dist=d}}
 if(best!==focused09){focused09=best;hold09=0;if(best)pressed.add('наведение:'+best.имя)}
 if(best){let q=interactions09.get(best),fire=false;if(q.hold===0)fire=pressed.has(q.k);else if(keys.has(q.k)){hold09+=dt;if(hold09>=q.hold&&hold09-dt<q.hold)fire=true}else hold09=0;if(fire){pressed.add('взаимодействие:'+best.имя);if(q.once)q.enabled=false}let hint='['+q.k.toUpperCase()+'] '+q.t+(q.hold?' '+Math.min(100,Math.floor(hold09/q.hold*100))+'%':'');if(!widgets.has('@interaction09'))api.гуи_текст('@interaction09',hint,20,78,60,8,'белый');else widgets.get('@interaction09').текст=hint}else widgets.delete('@interaction09');
 for(let [o,was] of zones09){if(!aliveEntity(o)){zones09.delete(o);continue}let inside=Math.abs(cam.х-o.х)<=o.ширина/2&&Math.abs(cam.у-o.у)<=o.высота/2&&Math.abs(cam.з-o.з)<=o.глубина/2;if(inside!==was){zones09.set(o,inside);pressed.add((inside?'вход_в_зону:':'выход_из_зоны:')+o.имя)}}
 updateSoundZone51(listen);tickVoices51(dt,listen);for(let q of [...audio09])if(q.fallback51){if(q.a.ended||!aliveEntity(q.o))disposeSound09(q);else mixFallback51(q,listen)}if(audio&&audio09.size){let l=audio.listener,dir=aim(listen);l.positionX.value=listen.х;l.positionY.value=listen.у;l.positionZ.value=-listen.з;l.forwardX.value=dir[0];l.forwardY.value=dir[1];l.forwardZ.value=-dir[2];l.upX.value=0;l.upY.value=1;l.upZ.value=0;for(let q of [...audio09]){if(q.fallback51)continue;if(q.a.ended||!aliveEntity(q.o)){disposeSound09(q);continue}q.panner.positionX.value=q.o.х;q.panner.positionY.value=q.o.у;q.panner.positionZ.value=-q.o.з;mixSound09(q,listen)}}
}
for(const [n,s,d] of [['ждать','ждать(секунды)','Пауза только текущего события.'],['ждать_пока','ждать_пока(условие)','Продолжить событие, когда условие станет истинным.'],['ждать_диалог','ждать_диалог()','Дождаться закрытия диалога.'],['ждать_анимацию','ждать_анимацию(объект)','Дождаться конца анимации свойств.'],['ждать_катсцену','ждать_катсцену()','Дождаться конца катсцены.'],['событие','событие(имя)','Ключ пользовательского события.'],['вызови','вызови(имя, аргументы...)','Запустить пользовательское событие.'],['отмени','отмени(ключ_события)','Отменить ожидающие обработчики события.']])docs.push({n,s,d});

// 0.9 preview 2: prefab trees, data components, story state and lifecycle.
const components092=new Map(),templates092=new Map(),quests092=new Map(),story092=new Map(),pairs092=new Map(),lampLinks092=new Map();let oldKeys092=new Set(),speech092=null,answers092=[],history092=[];
const copy092=v=>JSON.parse(JSON.stringify(v));
function reset092(){components092.clear();templates092.clear();quests092.clear();story092.clear();pairs092.clear();lampLinks092.clear();oldKeys092.clear();speech092=null;answers092=[];history092=[];prefabSerial092=0}
function nearestLights092(o,list){
 renderCounts20.lightTests+=list.length;
 if(!list.length)return [];
 // Distance to the oriented box avoids the bounding sphere's false ties
 // on long walls. Test the cone against the full bounding sphere.
 const hx=o.ширина/2,hy=o.высота/2,hz=o.глубина/2,radius=Math.hypot(hx,hy,hz);
 const ax=rad(o.наклон||0),ay=rad(o.поворот||0),az=rad(o.крен||0);
 const cx=Math.cos(ax),sx=Math.sin(ax),cy=Math.cos(ay),sy=Math.sin(ay),cz=Math.cos(az),sz=Math.sin(az);
 const top=[],scores=[];
 for(const item of list){
  const l=item.l,r=l.радиус,x=l.х-o.х,y=l.у-o.у,z=l.з-o.з,dd=x*x+y*y+z*z;
  if(!item.power||dd>=(r+radius)*(r+radius))continue;
  const u=cz*x+sz*y,v=cz*y-sz*x,w=sy*u+cy*z;
  const dx=Math.max(0,Math.abs(cy*u-sy*z)-hx),dy=Math.max(0,Math.abs(cx*v+sx*w)-hy),dz=Math.max(0,Math.abs(cx*w-sx*v)-hz);
  const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
  if(dist>=r)continue;
  let score=item.power*(1-dist/r)**2;
  if(l.cone&&dd>radius*radius){
   const c=l.cone,d=Math.sqrt(dd),dot=clamp(-(c[0]*x+c[1]*y+c[2]*z)/d,-1,1);
   const sin=radius/d,cos=Math.sqrt(Math.max(0,1-sin*sin));
   const best=dot>=cos?1:dot*cos+Math.sqrt(1-dot*dot)*sin;
   if(best<=c[3])continue;
   const q=clamp((best-c[3])/Math.max(.001,Math.min(1,c[3]+.08)-c[3]),0,1);
   score*=q*q*(3-2*q)
  }
  let i=0;while(i<top.length&&scores[i]>=score)i++;
  if(i>=4)continue;
  top.splice(i,0,item);scores.splice(i,0,score);
  if(top.length>4){top.pop();scores.pop()}
 }
 return top
}
function horizontal092(o,x,z,r){if(colliders09.get(o)==='сфера')return Math.hypot(x-o.х,z-o.з)<Math.max(o.ширина,o.глубина)/2+r;let a=rad(o.поворот||0),c=Math.cos(a),s=Math.sin(a),dx=x-o.х,dz=z-o.з;return Math.abs(dx*c-dz*s)<o.ширина/2+r&&Math.abs(dx*s+dz*c)<o.глубина/2+r}
function childList092(o){return [...links].filter(([a,q])=>q.b===o&&objects.get(a.имя)===a).map(([a])=>a)}
function remove092(o){for(let a of childList092(o))if(links.get(a)?.owned)api.удали(a);for(let [a,q] of [...links])if(a===o||q.b===o)links.delete(a);for(let m of [components092,bodies,agents,fighters,enemies,masks,interactions09,zones09,rigAnims,scripts09,materials09,colliders09,layers09,textureTracks09])m.delete(o);for(let [a,q] of lampLinks092)if(q.o===o){lights.delete(a);lampLinks092.delete(a)}pressed.add('уничтожение:'+o.имя)}
add('родитель','родитель(ребёнок, родитель, х, у, з, угол)','Дочерний объект с локальным смещением и поворотом вокруг Y; удаляется вместе с родителем.',(a,b,x=0,y=0,z=0,yaw=0)=>{a=obj(a);b=entity(b);if(b===cam)throw Error('Для игрока используй привяжи()');api.привяжи(a,b,x,y,z,true);Object.assign(links.get(a),{owned:true,yaw:num(yaw)});updateLinks();return a});
add('дочерние','дочерние(объект)','Массив непосредственных дочерних объектов.',o=>childList092(entity(o)));
add('предок','предок(объект)','Родитель или пусто.',o=>links.get(entity(o))?.b??null);
add('локальная_позиция','локальная_позиция(объект, х, у, з)','Получить [х, у, з] или изменить локальное смещение.',(o,...a)=>{o=entity(o);let q=links.get(o);if(a.length===0)return q?[q.x,q.y,q.z]:[o.х,o.у,o.з];if(a.length!==3)throw Error('Нужны три координаты');let [x,y,z]=a.map(num);if(q){Object.assign(q,{x,y,z});updateLinks()}else api.позиция(o,x,y,z);return [x,y,z]});
add('компонент','компонент(объект, имя, данные)','Установить или получить пользовательский компонент-словарь.',(o,n,v)=>{o=obj(o);n=String(n);let m=components092.get(o);if(!m){m=new Map();components092.set(o,m)}if(v!==undefined){if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Данные компонента — словарь');m.set(n,Object.assign(Object.create(null),copy092(v)))}return m.get(n)??null});
add('убери_компонент','убери_компонент(объект, имя)','Удалить пользовательские данные.',(o,n)=>components092.get(obj(o))?.delete(String(n))??false);
add('компоненты','компоненты(объект)','Имена пользовательских и подключённых встроенных компонентов.',o=>{o=obj(o);return ['трансформация',o.ресурс?'модель':'геометрия',...(o.твердый?['коллайдер']:[]),...(bodies.has(o)?['физика']:[]),...(agents.has(o)?['нпс']:[]),...(fighters.has(o)?['боец']:[]),...(interactions09.has(o)?['интерактив']:[]),...(tracks.has(o)||rigAnims.has(o)?['аниматор']:[]),...(scripts09.has(o)?['скрипт']:[]),...(materials09.has(o)?['материал']:[]),...(components092.get(o)?.keys()||[])]});
add('шаблон','шаблон(имя, объект)','Сохранить дерево объектов с геометрией, текстурой, физикой, NPC, боевыми параметрами, анимациями и данными.',(n,o)=>{o=obj(o);let list=[];function visit(a,p){if(list.length>=128)throw Error('Шаблон: максимум 128 объектов');let i=list.length,q=links.get(a);list.push({o:copy092(a),p,link:p<0?null:{x:q.x,y:q.y,z:q.z,rot:q.rot,yaw:q.yaw||0,owned:!!q.owned,...(q.full?{full:true,rotation:q.rotation.slice(),scale:q.scale.slice(),bone:q.bone}:{})},data:copy092([...(components092.get(a)||[])]),body:bodies.has(a)?copy092(bodies.get(a)):null,agent:agents.has(a)?{скорость:agents.get(a).скорость}:null,fighter:fighters.has(a)?copy092(fighters.get(a)):null,interaction:interactions09.has(a)?copy092(interactions09.get(a)):null,anim:tracks.has(a)?copy092([...tracks.get(a)]):null,rig:rigAnims.has(a)?copy092(rigAnims.get(a)):null,lamp:lights.has('@object:'+a.имя)?copy092(lights.get('@object:'+a.имя)):null,scripts:[...(scripts09.get(a)||[])],material:materials09.has(a)?{...materials09.get(a)}:null,collider:colliders09.get(a),layer:layers09.get(a),renderLayer:renderMembership41.get(a),camera:surfaces41.get(a)?.name});for(let b of childList092(a))visit(b,i)}visit(o,-1);templates092.set(String(n),list);return String(n)});
let prefabSerial092=0;
add('создать_из_шаблона','создать_из_шаблона(шаблон, х, у, з, имя)','Создать независимую копию дерева. Имена детей: имя/исходное_имя.',(n,x=0,y=0,z=0,name)=>{n=String(n);let list=templates092.get(n);if(!list)throw Error('Нет шаблона «'+n+'»');if(objects.size+list.length>sceneCapacity21)throw Error('Лимит объектов');name=String(name??n+'_'+(++prefabSerial092));let names=list.map((q,i)=>i===0?name:name+'/'+q.o.имя);if(new Set(names).size!==names.length||names.some(k=>objects.has(k)))throw Error('Имя копии занято');[x,y,z]=[x,y,z].map(num);let made=[];try{for(let [i,q] of list.entries()){let p=q.o,o=create(p.тип,names[i],x,y,z,p.ширина,p.высота,p.глубина,p.цвет);made.push(o);Object.assign(o,copy092(p),{имя:names[i],х:x,у:y,з:z});if(q.link)links.set(o,{...q.link,b:made[q.p],owned:true});if(q.data.length)components092.set(o,new Map(copy092(q.data).map(([k,v])=>[k,Object.assign(Object.create(null),v)])));if(q.body)bodies.set(o,{...q.body,х:0,у:0,з:0});if(q.agent)api.нпс(o,q.agent.скорость);if(q.fighter)fighters.set(o,copy092(q.fighter));if(q.interaction)interactions09.set(o,{...q.interaction});if(q.anim)tracks.set(o,new Map(q.anim.map(([k,a])=>[k,{...copy092(a),start:elapsed}])));if(q.rig)rigAnims.set(o,{...q.rig,start:elapsed});if(q.scripts?.length)scripts09.set(o,new Map(q.scripts));if(q.material)materials09.set(o,{...q.material});if(q.collider)colliders09.set(o,q.collider);if(q.layer)layers09.set(o,q.layer);if(q.renderLayer)assignRenderLayer41(o,q.renderLayer);const target=renderTargets41.get(q.camera);if(target&&!target.planar45)bindSurface41(o,target);if(q.lamp){let id='@object:'+o.имя;if(lights.size>=256)throw Error('До 256 ламп');lights.set(id,{...copy092(q.lamp),имя:id,х:o.х,у:o.у,з:o.з});lampLinks092.set(id,{o})}}updateLinks();return made[0]}catch(e){for(let o of made.reverse())if(aliveEntity(o))api.удали(o);throw e}});
for(let n of ['создание','уничтожение','анимация_конец'])add(n,n+'(имя)','Ключ события для блока при.',o=>n+':'+eventName09(o));
function collisionKey092(a,b){let names=[eventName09(a),eventName09(b)].sort();let k=JSON.stringify(names);if(!pairs092.has(k)){if(pairs092.size>=256)throw Error('Максимум 256 наблюдаемых пар');pairs092.set(k,{names,inside:false})}return k}
add('столкновение','столкновение(а, б)','Событие начала пересечения габаритов пары объектов.',(a,b)=>'столкновение:'+collisionKey092(a,b));
add('разъединение','разъединение(а, б)','Событие окончания пересечения пары.',(a,b)=>'разъединение:'+collisionKey092(a,b));
add('нажатие','нажатие(клавиша)','Ключ события нового нажатия.',k=>'нажатие:'+key(k));
add('отпускание','отпускание(клавиша)','Ключ события отпускания.',k=>'отпускание:'+key(k));
add('достиг','достиг(объект, х, з, радиус)','Достиг ли объект точки в горизонтальной плоскости.',(o,x,z,r=.35)=>{o=entity(o);return Math.hypot(o.х-num(x),o.з-num(z))<=Math.max(0,num(r))});
add('свет_объекта','свет_объекта(объект, цвет, сила, радиус)','Лампа следует за объектом; удаляется с ним.',(o,c='белый',a=2,r=8)=>{o=obj(o);let n='@object:'+o.имя,l=api.лампа(n,o.х,o.у,o.з,c,a,r);lampLinks092.set(n,{o});return l});
add('задание','задание(имя, описание, цель)','Создать активное задание с числовым прогрессом.',(n,t,c=1)=>{n=String(n);if(!quests092.has(n))quests092.set(n,{имя:n,описание:String(t),цель:Math.max(1,num(c)),прогресс:0,статус:'активно'});return copy092(quests092.get(n))});
add('прогресс_задания','прогресс_задания(имя, прибавить)','Увеличить прогресс; по достижении цели завершить задание.',(n,v=1)=>{let q=quests092.get(String(n));if(!q)throw Error('Нет задания: '+n);if(q.статус==='активно'){q.прогресс=clamp(q.прогресс+num(v),0,q.цель);if(q.прогресс>=q.цель){q.статус='готово';pressed.add('задание_готово:'+n)}}return copy092(q)});
add('состояние_задания','состояние_задания(имя)','Снимок прогресса и состояния или пусто.',n=>quests092.has(String(n))?copy092(quests092.get(String(n))):null);
add('задания','задания()','Массив всех заданий.',()=>copy092([...quests092.values()]));
add('задание_готово','задание_готово(имя)','Событие завершения задания.',n=>'задание_готово:'+String(n));
add('сюжет','сюжет(имя, значение)','Получить или установить сохраняемую сюжетную переменную.',(n,v)=>{n=String(n);if(v!==undefined)story092.set(n,copy092(v));return story092.has(n)?copy092(story092.get(n)):null});
add('реплика','реплика(имя, текст, варианты, скорость)','Диалог с печатью по буквам. Варианты — строки; ответ автоматически закрывает диалог.',(n,t,opts=['Далее'],speed=35)=>{api.диалог(n,t,opts);answers092=opts.map(String);speech092={n:String(n),t:String(t),speed:Math.max(0,num(speed)),at:0,done:false};history092.push({имя:String(n),текст:String(t)});if(history092.length>200)history092.shift();if(speech092.speed>0){widgets.get('@speech').текст=String(n)+'\n';for(let i=0;i<opts.length;i++)widgets.get('@answer'+i).видимый=false}else speech092.done=true});
add('пропусти_текст','пропусти_текст()','Показать реплику целиком.',()=>{if(speech092){speech092.at=speech092.t.length;speech092.done=true;let w=widgets.get('@speech');if(w)w.текст=speech092.n+'\n'+speech092.t;for(let i=0;i<answers092.length;i++){let b=widgets.get('@answer'+i);if(b)b.видимый=true}}});
add('история_диалогов','история_диалогов()','Последние 200 реплик и ответов.',()=>copy092(history092));
function update092(dt){for(let [n,q] of lampLinks092){let l=lights.get(n);if(!l||!aliveEntity(q.o)){lampLinks092.delete(n);lights.delete(n)}else Object.assign(l,{х:q.o.х,у:q.o.у,з:q.o.з})}
 for(let [k,q] of pairs092){let a,b,hit=false;try{[a,b]=q.names.map(entity);let p=boxOf(a),r=boxOf(b);hit=[0,1,2].every(i=>Math.abs(p[i]-r[i])<=(p[i+3]+r[i+3])/2)}catch{}if(hit!==q.inside){q.inside=hit;pressed.add((hit?'столкновение:':'разъединение:')+k)}}
 for(let k of keys)if(!oldKeys092.has(k))pressed.add('нажатие:'+k);for(let k of oldKeys092)if(!keys.has(k))pressed.add('отпускание:'+k);oldKeys092=new Set(keys);
 if(speech092){if(dialogue===null){speech092=null;answers092=[]}else{if(!speech092.done){speech092.at+=dt*speech092.speed;let w=widgets.get('@speech');if(w)w.текст=speech092.n+'\n'+speech092.t.slice(0,Math.floor(speech092.at));if(speech092.at>=speech092.t.length||pressed.has('enter'))api.пропусти_текст()}if(speech092.done){for(let i=0;i<answers092.length;i++)if(pressed.has('диалог:'+i)){history092.push({имя:'игрок',текст:answers092[i]});let branch=dialogBranch09,next=branch?.choices[i]?.[1];lastAnswer09={текст:answers092[i],номер:i,ветка:branch?.n||''};dialogBranch09=null;api.закрой_диалог();if(branch){pressed.add('ответ:'+branch.n+':'+i);if(next)openBranch09(next)}break}}}}
}


const materials09=new Map(),textureTracks09=new Map(),scripts09=new Map(),colliders09=new Map(),layers09=new Map(),layerRules09=new Map(),platforms09=new Set(),actions09=new Map(),volumes09=new Map(),timelines09=new Map(),dialogs09=new Map();let shadowPower09=0,post09=null,postEl09=null,room09=null,roomNode09=null,occlusion09=false,dialogBranch09=null,lastAnswer09=null;
const defaultActions09={вперед:['w','arrowup'],назад:['s','arrowdown'],влево:['a','arrowleft'],вправо:['d','arrowright'],бег:['shift'],прыжок:[' '],присесть:['c'],подъём:[' '],спуск:['c']};
function resetFinal09(transition=false){subtitleUntil09=0;third09=null;dialogStyle09=defaultDialog09();stopVoice09();for(let q of timelines09.values())detachTimeline47(q);clearWarmClips52();for(let m of [materials09,textureTracks09,scripts09,colliders09,layers09,layerRules09,actions09,volumes09,timelines09,dialogs09])m.clear();platforms09.clear();shadowPower09=0;post09=null;postEl09?.remove();postEl09=null;room09=null;roomNode09?.disconnect();roomNode09=null;occlusion09=false;dialogBranch09=null;lastAnswer09=null;for(let [n,t] of importedTextures)if(transition||resolveAsset30(n)!==t.asset){gl.deleteTexture(t.tex);importedTextures.delete(n)}for(let [n,m] of importedMeshes)if(transition||resolveAsset30(n)!==m.asset){freeMesh48(m);importedMeshes.delete(n)}}
function shadowBlockers09(o){return [...objects.values()].filter(b=>b!==o&&b.видимый&&b.твердый&&b.тип!=='местность'&&b.прозрачность>=.95&&b.высота>.12).sort((a,b)=>Math.hypot(a.х-o.х,a.у-o.у,a.з-o.з)-Math.hypot(b.х-o.х,b.у-o.у,b.з-o.з)).slice(0,6)}
function shadowCPU09(o,p,list=shadowBlockers09(o)){let d=sun.dir,v=p.map((x,i)=>x+d[i]*.035);return list.some(b=>rayBox(v,d,b,80)!==null)?shadowPower09:0}
add('тени','тени(сила)','Динамические жёсткие тени от солнца: до 6 ближайших прямоугольных затенителей на объект, 0 выключает.',(v=1)=>shadowPower09=clamp(num(v),0,1));
add('материал','материал(объект, цвет, прозрачность, свечение, текстура)','Настроить цвет, прозрачность, излучение и необязательную текстуру.',(o,c='белый',a=1,e=0,f='')=>{o=obj(o);color(c);if(f)asset(f,'image');o.цвет=c;o.прозрачность=clamp(num(a),0,1);if(f)o.изображение=String(f);o.свечение=clamp(num(e),0,4);materials09.set(o,{emission:o.свечение});return o});
add('клип_текстуры','клип_текстуры(объект, имя)','Воспроизвести клип из редактора текстур с сохранёнными кадрами, частотой и режимом повтора.',(o,name)=>{
 const clip=projectExtra10.textureClips?.find(c=>c.name===name);if(!clip)throw Error('Нет клипа текстуры «'+name+'»');api.анимация_текстуры(o,clip.frames,clip.fps,clip.loop);
});
add('анимация_текстуры','анимация_текстуры(объект, файлы, кадров_в_секунду, цикл)','Переключать импортированные изображения как кадры.',(o,list,fps=8,loop=true)=>{o=obj(o);if(!Array.isArray(list)||!list.length||list.length>120)throw Error('Нужно 1–120 текстур');list=list.map(String);for(let f of list)asset(f,'image');textureTracks09.set(o,{list,fps:clamp(num(fps),.1,60),loop:!!loop,start:elapsed});o.изображение=list[0]});
add('постэффекты','постэффекты(виньетка, линии, зерно, цветовые_края)','Лёгкие экранные CRT-эффекты (0–1) без изменения разрешения игры.',(v=0,l=0,g=0,c=0)=>post09=[v,l,g,c].map(x=>clamp(num(x),0,1)));
function renderPost09(){if(!post09||!post09.some(Boolean)){postEl09?.remove();postEl09=null;return}if(!postEl09){postEl09=document.createElement('div');postEl09.dataset.literPost='1';canvas.parentElement.append(postEl09)}let [v,l,g,c]=post09,grain=((Math.floor(elapsed*18)%3)-1)*2;postEl09.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2;box-shadow:inset 0 0 '+(Math.round(100*v))+'px rgba(0,0,0,'+v+');background:repeating-linear-gradient(0deg,rgba(0,0,0,'+(.35*l)+') 0px,rgba(0,0,0,'+(.35*l)+') 1px,transparent 1px,transparent 4px),repeating-conic-gradient(rgba(255,255,255,'+(.07*g)+') 0% 25%,rgba(0,0,0,'+(.1*g)+') 0% 50%);background-size:auto,5px 5px;background-position:0 0,'+grain+'px '+grain+'px;border-left:'+Math.round(c*5)+'px solid rgba(255,0,70,'+c+');border-right:'+Math.round(c*5)+'px solid rgba(0,180,255,'+c+')'}
function disposeSound09(q){if(q.modern51)return releaseVoice51(q);releaseMedia51(q.a);for(let x of [q.source,q.filter,q.panner,q.gain,q.wet])try{x?.disconnect()}catch{}audio09.delete(q)}
function buildRoom09(){const room=effectiveRoom51();if(!audio||!room)return null;if(roomNode09)return roomNode09;let c=audio.createConvolver(),len=Math.max(1,Math.floor(audio.sampleRate*room.time)),buf=audio.createBuffer(2,len,audio.sampleRate);for(let k=0;k<2;k++){let a=buf.getChannelData(k);for(let i=0;i<len;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.7)}c.buffer=buf;c.connect(audio.destination);roomNode09=c;return c}
function mixSound09(q,c){let d=[q.o.х-c.х,q.o.у-c.у,q.o.з-c.з],dist=Math.hypot(...d),blocked=soundBlocked51(q,c,d,dist);q.occluded=blocked;let now=audio.currentTime;q.filter.frequency.setTargetAtTime(blocked?750:20000,now,.08);q.gain.gain.setTargetAtTime(q.base*(q.modern51||q.routed51?1:effectiveBus51(q.group))*(blocked?.4:1),now,.08);let r=buildRoom09();if(q.room!==r){q.wet.disconnect();if(r)q.wet.connect(r);q.room=r}q.wet.gain.setTargetAtTime(r?(effectiveRoom51()?.mix??0)*(q.modern51||q.routed51?effectiveBus51(q.group):1):0,now,.1)}
function sounds09(f){return [...audio09].filter(q=>f===undefined||q.f===String(f))}
add('группа_звука','группа_звука(группа, громкость)','Громкость группы 0–1; музыка, окружение, интерфейс, эффекты, голос или своё имя.',(n,v)=>{setBusVolume51(String(n),v)});
add('акустика','акустика(длительность_реверберации, доля_реверберации, преграды)','Глобальная акустика текущей сцены: свёрточная реверберация и приглушение за твёрдыми объектами.',(t=0,m=.25,b=true)=>{t=clamp(num(t),0,4);roomNode09?.disconnect();roomNode09=null;room09=t?{time:t,mix:clamp(num(m),0,1)}:null;occlusion09=!!b});
add('громкость3д','громкость3д(файл, громкость)','Плавно изменить громкость активных источников файла.',(f,v)=>{for(let q of sounds09(f))q.base=clamp(num(v),0,1)});
add('тон3д','тон3д(файл, множитель)','Скорость воспроизведения 0.25–4.',(f,v=1)=>{for(let q of sounds09(f)){let pitch=clamp(num(v),.25,4);if(q.modern51)q.pitch=pitch;q.a.playbackRate=pitch;q.a.preservesPitch=false}});
add('пауза3д','пауза3д(файл, пауза)','Приостановить или продолжить активные источники.',(f,v=true)=>{for(let q of sounds09(f)){if(q.modern51)pauseVoice51(q,v);else{q.paused=!!v;if(v)q.a.pause();else q.a.play().catch(e=>log('Аудио: '+e.message))}}});
add('источники_звука','источники_звука()','Список активных 3D-источников и их параметров.',()=>[...audio09].map(q=>({файл:q.f,объект:cname(q.o),группа:q.group,громкость:q.base,пауза:q.paused,преграда:q.occluded,резервный:!!q.fallback51})));
function layerMatch09(a,b){let x=layers09.get(a)||'обычный',y=layers09.get(b)||'обычный';return layerRules09.get(JSON.stringify([x,y].sort()))!==false}
add('слой_рендера','слой_рендера(объект, имя?)','Получить или назначить слой основной сцены для вторичных камер. Новый объект принадлежит слою основной. Слои рендеринга не меняют столкновения.',(value,name)=>{const o=obj(value);if(name===undefined)return renderMembership41.get(o)||'основной';if(!validRenderLayer41(name))throw Error('Нужно имя слоя рендеринга');return assignRenderLayer41(o,name)});
add('слой','слой(объект, имя)','Задать слой коллизий.',(o,n)=>layers09.set(entity(o),String(n)));
add('слои_сталкиваются','слои_сталкиваются(слой1, слой2, да/нет)','Настроить взаимодействие двух слоёв.',(a,b,v)=>layerRules09.set(JSON.stringify([String(a),String(b)].sort()),!!v));
add('коллайдер','коллайдер(объект, форма, твердый)','Коробка, круглая горизонтальная форма с высотой или сетка треугольников модели для движения и опоры.',(o,k='коробка',v=true)=>{o=obj(o);if(!['коробка','сфера','сетка'].includes(k))throw Error('Форма: коробка, сфера или сетка');if(k==='сетка'&&o.тип!=='модель')throw Error('Для сетки нужна модель');colliders09.set(o,k);o.твердый=!!v});
add('физ_материал','физ_материал(объект, упругость, трение, гравитация)','Свойства динамического тела.',(o,b=.25,f=.8,g=12)=>{let p=bodies.get(obj(o));if(!p)throw Error('Сначала физика()');p.упругость=clamp(num(b),0,1);p.трение=clamp(num(f),0,1);p.гравитация=clamp(num(g),0,100)});
add('платформа','платформа(объект)','Игрок наследует перемещение опорной платформы.',o=>{o=obj(o);o.твердый=true;platforms09.add(o);return o});
function support09(){if(!player||!player.ground)return null;for(let o of platforms09)if(aliveEntity(o)&&Math.abs(cam.у-player.h-supportSlice87(o,cam.х,cam.з,player.r,cam.у-player.h+.09).floor)<.09)return {o,x:o.х,y:o.у,z:o.з};return null}
function carry09(q){if(q&&aliveEntity(q.o)){cam.х+=q.o.х-q.x;cam.у+=q.o.у-q.y;cam.з+=q.o.з-q.z}}
function stickNode65(){return canvas.id==='scene'?document.getElementById('touchStick65'):null}
function drawStick65(){
 const node=stickNode65();if(!node)return;node.hidden=!stick65.enabled;document.querySelector('.mobile')?.classList.toggle('stick65',stick65.enabled);
 node.style.setProperty('--stick-size65','clamp(56px,'+stick65.size+'vmin,190px)');node.style.width='var(--stick-size65)';node.style.left=stick65.cx+'%';node.style.top=stick65.cy+'%';if(CSS.supports('left','clamp(1px,50%,100%)')){node.style.left='clamp(calc(env(safe-area-inset-left,0px) + var(--stick-size65)*.5),'+stick65.cx+'%,calc(100% - env(safe-area-inset-right,0px) - var(--stick-size65)*.5))';node.style.top='clamp(calc(env(safe-area-inset-top,0px) + var(--stick-size65)*.5),'+stick65.cy+'%,calc(100% - env(safe-area-inset-bottom,0px) - var(--stick-size65)*.5))'}
 node.firstElementChild.style.transform='translate(calc(-50% + '+(stick65.rawX*28)+'%),calc(-50% + '+(stick65.rawY*28)+'%))'
}
function resetStick65(releases=false){
 if(releases)input65.releasePrefix('stick:');
 stick65.id=null;stick65.x=stick65.y=stick65.rawX=stick65.rawY=0;drawStick65()
}
function stickCoords65(event){
 const node=stickNode65();if(!node||stick65.id!==event.pointerId)return false;
 const r=node.getBoundingClientRect(),radius=Math.max(8,Math.min(r.width,r.height)*.35),rx=(event.clientX-r.x-r.width/2)/radius,ry=(event.clientY-r.y-r.height/2)/radius,len=Math.hypot(rx,ry),div=Math.max(1,len);
 stick65.rawX=rx/div;stick65.rawY=ry/div;
 const force=len<=stick65.dead?0:Math.min(1,(len-stick65.dead)/(1-stick65.dead)),norm=len||1;
 stick65.x=rx/norm*force;stick65.y=ry/norm*force;
 const source='stick:'+event.pointerId;for(const [k,v] of [['w',-stick65.y],['s',stick65.y],['a',-stick65.x],['d',stick65.x]])input65.hold(k,source,v>.05);
 drawStick65();return true
}
function stickStart65(event){if(!stick65.enabled||stick65.id!==null||menu||modalInput33())return false;stick65.id=event.pointerId;return stickCoords65(event)}
function stickEnd65(event){if(stick65.id!==event.pointerId)return false;resetStick65(true);return true}
function stickStrength65(keyName){
 const k=key(keyName);if(!keys.has(k))return 0;const src=input65.sources.get(k);
 if(!src||[...src].some(v=>!v.startsWith('stick:')))return 1;
 return Math.max(0,({w:-stick65.y,s:stick65.y,a:-stick65.x,d:stick65.x})[k]||0)
}
function actionStrength65(n){let a=actions09.get(String(n))||defaultActions09[n]||[];return a.reduce((v,k)=>Math.max(v,stickStrength65(k)),0)}
function stickSettings65(value,x=18,y=78,size=24,dead=.15){
 if(value===undefined)return {включен:stick65.enabled,х:stick65.cx,у:stick65.cy,размер:stick65.size,зона:stick65.dead};
 if(typeof value!=='boolean'||![x,y,size,dead].every(Number.isFinite)||x<5||x>95||y<5||y>95||size<8||size>40||dead<0||dead>.5)throw Error('Джойстик: координаты 5..95%, размер 8..40%, мёртвая зона 0..0.5');
 resetStick65(true);Object.assign(stick65,{enabled:value,cx:x,cy:y,size,dead});drawStick65();return stickSettings65()
}
add('мобильный_джойстик','мобильный_джойстик(включить?, x=18, y=78, размер=24, зона=0.15)','Необязательный сенсорный джойстик. Центр проценты, размер % меньшей стороны окна, зона 0..0.5; сохранены w/a/s/d и аналоговая сила FPS.',stickSettings65);
add('ось_джойстика','ось_джойстика()','Текущее нормализованное направление: {х,у,активен}; вверх отрицательный у. Независимо от обзора и кнопок.',()=>({х:stick65.x,у:stick65.y,активен:stick65.id!==null}));


function actionDown09(n,edge=false){let a=actions09.get(String(n))||defaultActions09[n]||[],state=edge==='release'?released:edge?pressed:keys;return a.some(k=>state.has(k))}
add('действие','действие(имя, клавиши)','Переназначить действие на строку или список клавиш.',(n,a)=>{if(!Array.isArray(a))a=[a];if(!a.length||a.length>12)throw Error('1–12 клавиш');actions09.set(String(n),a.map(key))});
add('действие_нажато','действие_нажато(имя)','Нажатие любого назначенного ввода.',n=>actionDown09(n,true));
add('действие_удержано','действие_удержано(имя)','Удержание любого назначенного ввода.',n=>actionDown09(n));add('действие_отпущено','действие_отпущено(имя)','Отпускание любого назначенного ввода.',n=>actionDown09(n,'release'));
add('скрипт','скрипт(объект, имя, функция)','Вызывать функцию(объект, дельта) каждый кадр. Копируется в шаблон.',(o,n,fn)=>{o=obj(o);if(typeof fn!=='function')throw Error('Требуется функция Литера');let m=scripts09.get(o)||new Map();m.set(String(n),fn);scripts09.set(o,m)});
add('убери_скрипт','убери_скрипт(объект, имя)','Отключить скрипт объекта.',(o,n)=>scripts09.get(obj(o))?.delete(String(n)));
Object.defineProperty(api,'_tickScripts',{value:(dt,onError)=>{for(let [o,m] of [...scripts09]){if(!aliveEntity(o)){scripts09.delete(o);continue}for(let [n,f] of [...m])try{f(o,dt)}catch(e){m.delete(n);log('Скрипт '+o.имя+'/'+n+' отключён: '+e.message);onError(e)}}}});
function curve42(value){
 if(value===undefined||value==='линейно'||value==='плавно'||value==='ступень')return value;
 if(Array.isArray(value)&&value.length===4){
  const c=value.map(num);
  if(c[0]>=0&&c[0]<=1&&c[2]>=0&&c[2]<=1)return c;
 }
 throw Error('Кривая ключа: линейно, плавно, ступень или [x1,y1,x2,y2], x в пределах 0–1');
}
function weight42(u,c){
 if(u<=0||u>=1)return u;
 if(c==='ступень')return 0;
 if(c==='плавно')return u*u*(3-2*u);
 if(!Array.isArray(c))return u;
 const cubic=(t,a,b)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
 let lo=0,hi=1;
 for(let i=0;i<22;i++){const t=(lo+hi)/2;if(cubic(t,c[0],c[2])<u)lo=t;else hi=t}
 return cubic((lo+hi)/2,c[1],c[3]);
}
const warmClips52=new Set();
function freeWarmClip52(clip){if(clip.warm){releaseMedia51(clip.warm);clip.warm=null}warmClips52.delete(clip)}
function clearWarmClips52(){for(let clip of [...warmClips52])freeWarmClip52(clip)}
function prewarmClip52(clip){if(clip.warm||clip.voice)return;
 if(warmClips52.size>=64)freeWarmClip52(warmClips52.values().next().value);
 const media=new Audio();media.preload='auto';media.src=clip.asset.data;media.load();clip.warm=media;warmClips52.add(clip)
}
function prewarmTimeline52(q){for(let c of q.clips)prewarmClip52(c);for(let c of q.nested||[])prewarmTimeline52(c.state);if(warmClips52.size&&!simulationPaused63)try{audioContext51().resume().catch(()=>{})}catch{}}
function freeWarmTimeline52(q){for(let c of q.clips)freeWarmClip52(c);for(let c of q.nested||[])freeWarmTimeline52(c.state)}
function seekClip52(q,clip,voice){let time=clip.offset+q.t-clip.start;if(clip.voice!==voice)return false;if(!q.playing||q.t<clip.start||q.t>=clip.start+clip.length){detachClip42(clip);return false}
 if(Number.isFinite(voice.duration)&&time>=voice.duration){clip.finished=true;detachClip42(clip);return false}
 try{voice.currentTime=Math.max(0,time)}catch{}return true
}
function detachClip42(clip){
 const voice=clip.voice;if(!voice)return;
 clip.voice=null;playing.delete(voice);releaseMedia51(voice);
}
function syncClips42(q,seek=false){
 for(const clip of q.clips){
  const active=q.playing&&q.t>=clip.start&&q.t<clip.start+clip.length;
  if(!active){detachClip42(clip);clip.finished=false;if(q.playing&&q.t<clip.start&&clip.start-q.t<.6)prewarmClip52(clip);continue}
  if(seek){detachClip42(clip);clip.finished=false}
  if(clip.finished)continue;
  if(!clip.voice){
   try{admitSounds51(1,0)}catch(e){clip.finished=true;log('Аудио шкалы: '+e.message);continue}
   const voice=clip.warm||new Audio(clip.asset.data);clip.warm=null;warmClips52.delete(clip);clip.voice=voice;voice.literClip51=clip;
   routeLegacy51(voice,'музыка',clip.gain);voice.playbackRate=q.speed;
   if(!seekClip52(q,clip,voice))continue;
   if(voice.readyState<1)voice.onloadedmetadata=()=>seekClip52(q,clip,voice);playing.add(voice);
   voice.onended=()=>{if(clip.voice===voice){clip.finished=true;detachClip42(clip)}};
   if(!pauseNewMedia63(voice))voice.play().then(()=>{if(clip.voice===voice&&Math.abs(voice.currentTime-(clip.offset+q.t-clip.start))>.10)seekClip52(q,clip,voice)}).catch(error=>{if(clip.voice===voice){clip.finished=true;detachClip42(clip);log('Аудио шкалы: '+error.message)}});
  }else{const voice=clip.voice;if(voice.playbackRate!==q.speed)voice.playbackRate=q.speed;if(voice.readyState>=2&&!voice.paused&&Math.abs(voice.currentTime-(clip.offset+q.t-clip.start))>.15)seekClip52(q,clip,voice)}
 }
}
function detachTimeline47(q){
 q.clips.forEach(detachClip42);for(const clip of q.nested||[])detachTimeline47(clip.state);
}
function cloneTimeline47(q){
 return {...q,t:0,first:true,playing:false,clips:q.clips.map(c=>({...c,voice:null,warm:null,finished:false})),nested:(q.nested||[]).map(c=>({...c,state:cloneTimeline47(c.state)}))};
}
function validateNested47(q,rate=1,depth=0,names=new Set(),counts={clips:0}){
 if(depth>4||names.has(q.name))throw Error('Шкалы: максимум 4 уровня без циклов');
 if(rate<.1-1e-9||rate>4+1e-9)throw Error('Суммарная скорость вложенной шкалы 0.1–4');
 names=new Set(names).add(q.name);
 counts.clips+=q.clips.length+(q.nested||[]).length;
 if(counts.clips>64)throw Error('До 64 аудио и вложенных клипов на дерево шкалы');
 for(const n of q.nested||[])validateNested47(n.state,rate*n.speed,depth+1,names,counts);
}
function clipTime47(clip,t){return clip.offset+Math.max(0,Math.min(clip.length,t-clip.start))*clip.speed}
function emitRange47(q,from,to){
 if(to<from)return;
 for(const [time,event] of q.events)if(time>from&&time<=to)pressed.add('шкала:'+q.name+':'+event);
 if(q.duration>from&&q.duration<=to)pressed.add('шкала:'+q.name+':конец');
 for(const clip of q.nested||[]){
  const finish=clip.start+clip.length;
  if(to<clip.start||from>=finish)continue;
  const a=from<clip.start?clip.offset-1e-9:clipTime47(clip,from),b=clipTime47(clip,to);
  emitRange47(clip.state,a,b);
 }
}
function sampleTree47(q,seek=false){
 // The earliest upcoming clip owns the initial pose. A later split
 // must not leak its mid-animation offset into the pre-roll.
 // Reached clips override it in chronological order.
 const nested=q.nested||[],ordered=[...nested.filter(c=>q.t<c.start).reverse(),...nested.filter(c=>q.t>=c.start)];
 applyTimeline09(q);syncClips42(q,seek);
 for(const clip of ordered){
  const child=clip.state,entered=!child.playing;
  child.t=clipTime47(clip,q.t);child.speed=q.speed*clip.speed;
  child.playing=q.playing&&q.t>=clip.start&&q.t<clip.start+clip.length&&child.t<child.duration;
  sampleTree47(child,seek||entered&&child.playing);
 }
 // Parent camera edits are applied after subordinate clips to make precedence deterministic.
 if(q.cameras?.length)sampleTimelineCamera47(q);
}
function updateTimeline42(name,q,dt){
 if(!q.playing)return;
 const old=q.first?-1e-9:q.t,next=q.t+dt*q.speed,wrap=q.loop&&next>=q.duration;
 q.first=false;q.t=wrap?next%q.duration:Math.min(next,q.duration);
 if(wrap){
  emitRange47(q,old,q.duration);if(next>=2*q.duration)emitRange47(q,-1e-9,q.duration);emitRange47(q,-1e-9,q.t);
 }else emitRange47(q,old,q.t);
 if(next>=q.duration&&!q.loop)q.playing=false;
 sampleTree47(q,wrap);
}
function trackTarget47(target,key){
 if(typeof target==='string'&&target.startsWith('кости:')){
  const o=obj(target.slice(6)),[property,...parts]=key.split(':'),layer=parts.join(':');
  if(!['фаза','вес'].includes(property)||!layer)throw Error('Дорожка костей: фаза:слой или вес:слой');
  const c=ensureAnimator46(o);animatorLayer46(c,layer);return {o,k:key,bone:{property,layer}};
 }
 const o=typeof target==='string'&&target.startsWith('свет:')?lights.get(target.slice(5)):typeof target==='string'&&target.startsWith('гуи:')?widgets.get(target.slice(4)):entity(target);
 if(!o||!Object.hasOwn(o,key)||typeof o[key]!=='number'||(!animProps.has(key)&&!['обзор','сила','радиус','свечение','размер','значение'].includes(key)))throw Error('Нет числового свойства '+key);
 return {o,k:key};
}
function blendCameras47(from,to,amount){
 const q=cameras.get('@timeline47')||{имя:'@timeline47'};
 for(const key of ['х','у','з','обзор'])q[key]=from[key]+(to[key]-from[key])*amount;
 for(const key of ['поворот','наклон']){
  const d=((to[key]-from[key]+180)%360+360)%360-180;
  q[key]=from[key]+d*amount;
 }
 cameras.set(q.имя,q);activeCamera=q.имя;
}
function sampleTimelineCamera47(q){
 const clips=q.cameras;let clip=clips[0];
 for(const candidate of clips){if(candidate.start>q.t)break;clip=candidate}
 const from=cameraBy(clip.from),to=cameraBy(clip.to),u=clamp((q.t-clip.start)/clip.length,0,1);
 if(u===0){activeCamera=cname(from);return}if(u===1){activeCamera=cname(to);return}
 blendCameras47(from,to,weight42(u,'плавно'));
}
let cameraTransition47=null;
function updateCameraTransition47(dt){
 const q=cameraTransition47;if(!q)return;
 q.time=Math.min(q.length,q.time+dt);
 if(q.time>=q.length){activeCamera=cname(q.to);cameraTransition47=null;return}
 blendCameras47(q.from,q.to,weight42(q.time/q.length,'плавно'));
}
add('состояние_камеры','состояние_камеры(имя?)','Снимок активной или указанной камеры: имя, координаты, углы, обзор.',(name=activeCamera)=>{const c=cameraBy(name);return {имя:cname(c),х:c.х,у:c.у,з:c.з,поворот:c.поворот,наклон:c.наклон,обзор:c.обзор}});
add('переход_камеры','переход_камеры(имя, секунды)','Плавно перейти от активной камеры к указанной, углы по кратчайшей дуге.',(name,length=.4)=>{
 length=num(length);if(length<0||length>30)throw Error('Переход камеры: 0–30 секунд');
 const to=cameraBy(name);if(!length){cameraTransition47=null;activeCamera=cname(to);return}
 const from={...cameraBy(activeCamera)};cameraTransition47={from,to,length,time:0};
});


add('шкала','шкала(имя, дорожки, события, цикл, аудиоклипы?, длительность?, вложенные?, камеры?)','Ключ: [время, значение, исходящая кривая?]. Аудиоклип: [начало, файл, длина, громкость?, смещение?]. Событие: [время, имя]. Вложенная: [начало, шкала, длина, смещение?, скорость?]. Камера: [начало, от, к, длина].',(n,tr,ev=[],loop=false,audioClips=[],length=0,nestedClips=[],cameraClips=[])=>{n=String(n);if(!Array.isArray(tr)||!Array.isArray(ev)||tr.length>64||ev.length>128)throw Error('До 64 дорожек и 128 событий');let duration=0;let tracks=tr.map(q=>{if(!Array.isArray(q)||q.length<3)throw Error('Неверная дорожка');const info=trackTarget47(q[0],String(q[1]));let a=q[2];if(!Array.isArray(a)||a.length<2||a.length>256)throw Error('2–256 ключей');a=a.map(v=>{if(!Array.isArray(v)||v.length<2||v.length>3)throw Error('Ключ: [время, значение, кривая?]');return [num(v[0]),num(v[1]),curve42(v[2])]});if(a[0][0]!==0||a.some((v,i)=>i&&v[0]<=a[i-1][0]))throw Error('Время начинается с 0 и растёт');duration=Math.max(duration,a.at(-1)[0]);if(info.bone&&a.some(v=>v[1]<0||v[1]>1))throw Error('Фаза и вес костей 0–1');return {...info,a,smooth:q[3]!==false}});let events=ev.map(q=>{if(!Array.isArray(q)||q.length!==2||num(q[0])<0)throw Error('Событие: [время, имя]');duration=Math.max(duration,q[0]);return [q[0],String(q[1])]}).sort((a,b)=>a[0]-b[0]);if(!Array.isArray(audioClips)||audioClips.length>64)throw Error('До 64 аудиоклипов');
 const clips=audioClips.map(c=>{
  if(!Array.isArray(c)||c.length<3||c.length>5)throw Error('Аудиоклип: [начало, файл, длина, громкость?, смещение?]');
  const start=num(c[0]),length=num(c[2]),gain=num(c[3]??1),offset=num(c[4]??0);
  if(start<0||length<=0||gain<0||gain>1||offset<0||!Number.isFinite(start+length))throw Error('Некорректные параметры аудиоклипа');
  duration=Math.max(duration,start+length);return {start,length,gain,offset,asset:asset(c[1],'audio'),voice:null};
 });
 if(!Array.isArray(nestedClips)||nestedClips.length>32||!Array.isArray(cameraClips)||cameraClips.length>32)throw Error('До 32 вложенных и 32 камерных клипов');
 const nested=nestedClips.map(v=>{
  if(!Array.isArray(v)||v.length<3||v.length>5)throw Error('Вложенная шкала: [начало, имя, длина, смещение?, скорость?]');
  const start=num(v[0]),name=String(v[1]),length=num(v[2]),offset=num(v[3]??0),speed=num(v[4]??1),child=timelines09.get(name);
  if(name===n||!child||start<0||length<=0||offset<0||speed<.1||speed>4||offset+length*speed>child.duration+1e-7)throw Error('Некорректный диапазон вложенной шкалы '+name);
  duration=Math.max(duration,start+length);return {start,length,offset,speed,state:cloneTimeline47(child)};
 }).sort((a,b)=>a.start-b.start);
 const cameras=cameraClips.map(v=>{
  if(!Array.isArray(v)||v.length!==4)throw Error('Камера: [начало, от, к, длина]');
  const start=num(v[0]),from=cname(cameraBy(v[1])),to=cname(cameraBy(v[2])),length=num(v[3]);
  if(start<0||length<=0||length>30)throw Error('Некорректный переход камеры');
  duration=Math.max(duration,start+length);return {start,from,to,length};
 }).sort((a,b)=>a.start-b.start);
 if(cameras.some((c,i)=>i&&c.start<cameras[i-1].start+cameras[i-1].length-1e-9))throw Error('Переходы камер пересекаются');
 if(num(length)<0||length>0&&length<duration-1e-9)throw Error('Длительность меньше времени ключа или клипа');
 duration=Math.max(duration,length);if(duration<=0)throw Error('Длительность должна быть больше нуля');
 const state={name:n,tracks,events,clips,nested,cameras,duration,loop:!!loop,t:0,speed:1,playing:false};
 validateNested47(state);
 const prior=timelines09.get(n);if(prior){detachTimeline47(prior);freeWarmTimeline52(prior)}
 timelines09.set(n,state);prewarmTimeline52(state)});
function sampleTrack09(q,t){let a=q.a,i=1;while(i<a.length-1&&a[i][0]<t)i++;let [x,y]=a[i-1],[X,Y]=a[i],u=clamp((t-x)/(X-x),0,1);u=weight42(u,a[i-1][2]??(q.smooth?'плавно':'линейно'));return y+(Y-y)*u}
function applyTimeline09(q){
 for(const tr of q.tracks){
  const active=aliveEntity(tr.o)||[...lights.values(),...widgets.values()].includes(tr.o);if(!active)continue;
  const value=sampleTrack09(tr,q.t);
  if(!tr.bone){tr.o[tr.k]=value;continue}
  const ctx=ensureAnimator46(tr.o),layer=ctx.anim.layers.find(l=>l.name===tr.bone.layer);if(!layer)continue;
  if(tr.bone.property==='фаза'){layer.speed=0;layer.phase=clamp(value,0,1);layer.fade=null;layer.first=false}
  else layer.weight=clamp(value,0,1);
  updateAnimator46(ctx.o,ctx.asset,ctx.anim,0,false);
 }
}
add('играй_шкалу','играй_шкалу(имя)','Начать анимацию с нуля.',n=>{let q=timelines09.get(String(n));if(!q)throw Error('Нет шкалы');q.t=0;q.playing=true;q.first=true;prewarmTimeline52(q);cameraTransition47=null;sampleTree47(q,true)});
add('пауза_шкалы','пауза_шкалы(имя, пауза)','Пауза/продолжение шкалы.',(n,v=true)=>{let q=timelines09.get(String(n));if(!q)throw Error('Нет шкалы');q.playing=!v;if(!v)prewarmTimeline52(q);sampleTree47(q)});
add('время_шкалы','время_шкалы(имя, секунда)','Прочитать позицию или перейти к секунде без вызова событий.',(n,t)=>{let q=timelines09.get(String(n));if(!q)throw Error('Нет шкалы');if(t===undefined)return q.t;q.t=clamp(num(t),0,q.duration);q.first=false;cameraTransition47=null;sampleTree47(q,true)});
add('скорость_шкалы','скорость_шкалы(имя, скорость?)','Прочитать или изменить скорость шкалы и её аудиоклипов, от 0.1 до 4.',(name,speed)=>{
 const q=timelines09.get(String(name));if(!q)throw Error('Нет шкалы');
 if(speed!==undefined){if(num(speed)<.1||speed>4)throw Error('Скорость шкалы: 0.1–4');validateNested47(q,speed);q.speed=speed;if(q.playing)sampleTree47(q)}
 return q.speed;
});
add('идет_шкала','идет_шкала(имя)','Проигрывается ли шкала.',n=>!!timelines09.get(String(n))?.playing);
add('событие_шкалы','событие_шкалы(имя, событие)','Ключ события на шкале (конец — специальное имя).',(n,e)=>'шкала:'+String(n)+':'+String(e));
add('ветка_диалога','ветка_диалога(имя, говорящий, текст, варианты, скорость)','Варианты: [[надпись, следующая_ветка, условие],...]. Пустое имя завершает диалог.',(n,s,t,a=[['Далее','',true]],speed=35)=>{if(!Array.isArray(a)||a.length>5||a.some(v=>!Array.isArray(v)||v.length<2))throw Error('До 5 вариантов [текст, ветка, условие]');dialogs09.set(String(n),{speaker:String(s),text:String(t),choices:a.map(v=>[String(v[0]),String(v[1]),typeof v[2]==='function'?v[2]:v[2]!==false]),speed:Math.max(0,num(speed))})});
function openBranch09(n){let q=dialogs09.get(String(n));if(!q)throw Error('Нет ветки: '+n);let a=q.choices.filter(v=>typeof v[2]==='function'?!!v[2]():v[2]);if(!a.length)a=[['Далее','',true]];api.реплика(q.speaker,q.text,a.map(v=>v[0]),q.speed);dialogBranch09={n:String(n),choices:a}}
add('начни_диалог','начни_диалог(ветка)','Показать ветвящийся диалог.',openBranch09);
add('ответ','ответ()','Последний выбранный ответ (текст, номер и имя ветки).',()=>lastAnswer09?{...lastAnswer09}:null);
function updateFinal09(dt){if(subtitleUntil09&&elapsed>=subtitleUntil09){widgets.delete('@subtitle');subtitleUntil09=0}for(let o of platforms09)if(!aliveEntity(o))platforms09.delete(o);for(let [o,q] of textureTracks09){if(!aliveEntity(o)){textureTracks09.delete(o);continue}let i=Math.floor((elapsed-q.start)*q.fps);o.изображение=q.list[q.loop?i%q.list.length:Math.min(i,q.list.length-1)]}for(const [name,q] of timelines09)updateTimeline42(name,q,dt)}
for(let [n,s,d] of [['ёмкость_задач','ёмкость_задач(число?)','Запросить или задать предел параллельных задач игры от 1 до 1024. Начальное значение 128. Не больше 128 пробуждений по времени за шаг вне отладчика. В изолированных аддонах предел 128.'],['таймер','таймер(имя, секунды, повтор)','Создать таймер событий.'],['таймер_событие','таймер_событие(имя)','Событие срабатывания таймера.'],['стоп_таймер','стоп_таймер(имя)','Удалить таймер.'],['ждать_достижение','ждать_достижение(объект, х, з, радиус)','Дождаться прибытия к точке.']])docs.push({n,s,d});


let third09=null,voice09=null;function defaultDialog09(){return {bg:'#20272d',text:'#ffffff',button:'#435348',size:18,portrait:'',voice:''}}let dialogStyle09=defaultDialog09();
function lightColor09(l){return l.цвет!==undefined?color(l.цвет).map(v=>v*clamp(num(l.сила),0,8)):l.c}
add('прожектор','прожектор(имя, х, у, з, поворот, наклон, угол, цвет, сила, радиус)','Направленный источник с коническим затуханием; использует общий лимит ламп.',(n,x,y,z,yaw=0,pitch=0,a=35,c='белый',s=2,r=10)=>{let l=api.лампа(n,x,y,z,c,s,r);l.cone=[...aim({поворот:num(yaw),наклон:num(pitch)}),Math.cos(rad(clamp(num(a),1,170)/2))];return l});
add('свет_сила','свет_сила(имя, сила)','Изменить силу лампы или прожектора.',(n,v)=>{let l=lights.get(String(n));if(!l)throw Error('Нет света');l.сила=clamp(num(v),0,8)});
add('третье_лицо','третье_лицо(дальность, высота, объект)','Камера позади игрока с проверкой стены. Необязательный объект — модель персонажа. Дальность 0 возвращает FPS.',(d=3,h=.5,o=null)=>{if(!player)throw Error('Сначала игрок()');d=clamp(num(d),0,20);if(d===0){third09=null;activeCamera='игрок';cameras.delete('@third');return}if(o!==null){o=obj(o);o.твердый=false}let c=cameras.get('@third')||{имя:'@third',х:0,у:0,з:0,поворот:0,наклон:0,обзор:cam.обзор};cameras.set('@third',c);engineHandles70.add(c);third09={c,d,distance:third09?.distance,h:clamp(num(h),-2,5),o};activeCamera='@third';updateThird09();return c});
// The corner of the near rectangle is farther away than the centre.
function eyeRadius102(){
 const aspect=canvas.width/Math.max(1,canvas.height);
 const h=Math.tan(rad(clamp(cam.обзор,30,120))/2);
 return .06*Math.hypot(1,h,h*aspect)+.008;
}
function sweepEye102(from,to,r,ignore){
 const delta=to.map((v,i)=>v-from[i]),len=Math.hypot(...delta);
 const dir=delta.map(v=>v/(len||1));
 let distance=len,blocker=null,push=null;
 for(const o of segment104(from[0],from[2],to[0],to[2],Math.sqrt(3)*r)){
  if(o===ignore||!o.твердый||!layerMatch09(cam,o)||o.тип==='местность')continue;
  const shape=colliders09.get(o),surface=shape==='сетка';
  const box=surface||o.тип==='модель'&&shape!=='сфера'?LiterSpatial18.obb(o,getMesh(o)):
   {center:[o.х,o.у,o.з],axes:LiterSpatial18.basis(o),half:[o.ширина/2,o.высота/2,o.глубина/2]};
  let hit=LiterSpatial18.cameraBox(from,dir,distance,r,box);
  if(hit&&surface)hit=LiterSpatial18.cameraMesh(o,getMesh(o),from,dir,distance,r);
  if(!hit)continue;
  distance=hit.distance;blocker=o;push=hit.push;
  if(!distance)break;
 }
 // Clip against occupied cells without materialising a collider per block.
 for(const {world} of voxelWorlds68.values()){
  const n=Math.max(1,Math.ceil(distance/r*2));
  for(let i=0;i<=n;i++){
   const t=i*distance/n;
   if(!world.intersectsCylinder(from[0]+dir[0]*t,from[1]+dir[1]*t+r,from[2]+dir[2]*t,r,2*r))continue;
   distance=Math.max(0,t-distance/n);blocker='ячейка';push=null;break;
  }
 }
 const safe=blocker?Math.max(0,distance-.001):len;
 return {length:len,dir,safe,blocker,push,point:from.map((q,i)=>q+dir[i]*safe)};
}
function guardedEye102(target,r,ignore){
 // Start below the eyes so a ceiling is hit even if the eyes are flush
 // with its underside. Resolve an initially embedded box by its nearest face.
 let anchor=[cam.х,cam.у-Math.min(player.h*.45,r+.05),cam.з];
 for(let i=0;i<5;i++){
  const hit=sweepEye102(anchor,target,r,ignore);
  if(!hit.push)return hit.point;
  anchor=anchor.map((v,k)=>v+hit.push[k]);
 }
 return anchor;
}
add('проверка_камеры','проверка_камеры(опора, цель, радиус?, исключить?)','Проверить путь камеры между двумя векторами. Радиус не меньше размера ближней плоскости. Учитывает слои игрока, твёрдые объекты и блоки.',(from,to,r=0,ignore=null)=>{
 from=point18(from);to=point18(to);r=num(r);
 if(r<0||r>5||Math.hypot(...to.map((v,i)=>v-from[i]))>100)throw Error('Радиус камеры от 0 до 5, длина пути до 100');
 r=Math.max(eyeRadius102(),r);
 const h=sweepEye102(from,to,r,ignore===null?null:obj(ignore));
 return {позиция:vector18(h.point),радиус:r,расстояние:h.safe,преграда:!!h.blocker,имя:h.blocker?.имя|| (h.blocker?'ячейка':'')};
});
function updateThird09(dt=0){
 if(!third09||!player)return;
 const {c,d,h,o}=third09,a=aim(cam),r=Math.max(.15,eyeRadius102());
 const origin=guardedEye102([cam.х,cam.у,cam.з],r,o);
 const desired=[origin[0]-a[0]*d,origin[1]-a[1]*d+h,origin[2]-a[2]*d];
 const hit=sweepEye102(origin,desired,r,o);
 const last=third09.distance??hit.safe;
 // Pull in instantly, recover smoothly along the newly checked direction.
 const distance=third09.distance=Math.min(hit.safe,last+(hit.safe-last)*(1-Math.exp(-9*dt)));
 [c.х,c.у,c.з]=origin.map((x,i)=>x+hit.dir[i]*distance);
 const delta=origin.map((x,i)=>x+a[i]*3-[c.х,c.у,c.з][i]);
 c.поворот=Math.atan2(delta[0],delta[2])*180/Math.PI;
 c.наклон=Math.atan2(delta[1],Math.hypot(delta[0],delta[2]))*180/Math.PI;c.обзор=cam.обзор;
 if(o&&aliveEntity(o)){o.х=cam.х;o.у=cam.у-player.h+o.высота/2;o.з=cam.з;o.поворот=cam.поворот}
}
function stopVoice09(){if(voice09)retireLegacy51(voice09)}
function playVoice09(f){let data=asset(f,'audio').data;stopVoice09();try{admitSounds51(1,10)}catch(e){log('Голос: '+e.message);return}let a=new Audio(data);routeLegacy51(a,'голос',1);voice09=a;playing.add(a);a.onended=()=>retireLegacy51(a);a.play().catch(e=>{retireLegacy51(a);log('Голос: '+e.message)})}
add('стиль_диалога','стиль_диалога(фон, текст, кнопки, размер, портрет, озвучка)','Настроить вид последующих диалогов; портрет и озвучка — имена импортированных ресурсов или пустые строки.',(bg='#20272d',t='#ffffff',b='#435348',s=18,p='',v='')=>{[bg,t,b].forEach(color);if(p)asset(p,'image');if(v)asset(v,'audio');dialogStyle09={bg,text:t,button:b,size:clamp(num(s),8,60),portrait:String(p),voice:String(v)}});
add('субтитры','субтитры(текст, секунды)','Показать временные субтитры; пустая строка удаляет их.',(t='',d=3)=>{if(!t){widgets.delete('@subtitle');subtitleUntil09=0;return}api.гуи_текст('@subtitle',t,10,83,80,12,'белый');subtitleUntil09=elapsed+Math.max(.1,num(d))});
let subtitleUntil09=0;

for(const [n,s,d] of [['вектор2','вектор2(х, у)','Неизменяемый двумерный вектор.'],['вектор3','вектор3(х, у, з)','Неизменяемый трёхмерный вектор.'],['нормализуй','нормализуй(вектор)','Единичный вектор, нулевой остаётся нулевым.'],['скалярное','скалярное(а, б)','Скалярное произведение.'],['векторное','векторное(а, б)','Векторное произведение двух 3D векторов.'],['выбросить','выбросить(сообщение, причина)','Выдать ошибку. Причина — строка или результат поймай подробно. Передача перехваченной ошибки первым аргументом сохраняет её место и стек.']])docs.push({n,s,d});
// The profiler UI samples these only on refresh. Avoid a full scan on the
// per-frame metrics path and keep solid objects separate from physics bodies.
function profileCounts109(){
 let solid=0,npc=0;
 for(const o of objects.values()){
  if(o.твердый)solid++;
  if(agents.has(o))npc++;
 }
 return {solid,npc};
}
function metrics20(){return {маршруты:navSchedule87?{ожидают:navSchedule87.queue.size,пересчитано:navSchedule87.processed}:null,таймер_gpu:gpuTimer37.snapshot(),кеш_моделей:importedMeshes.size,кеш_текстур:importedTextures.size,режим:cpu?'CPU 3D':'WebGL',объекты:options.source41?options.source41.count():objects.size,ёмкость:sceneCapacity21,индекс_кандидаты:grid22.lastCandidates,пропущено_контактами:droppedContinuousSeconds26,шаг_физики:physicsClock23.step,шагов_физики:physicsClock23.steps,остаток_физики:physicsClock23.accumulator,пропущено_физики:physicsClock23.dropped,видимые:renderCounts20.visible,передано_рендереру:renderCounts20.objects,треугольники:renderCounts20.triangles,отсечено:renderCounts20.culled,отрисовано_треугольников:renderCounts20.submittedTriangles,draw_calls:renderCounts20.drawCalls,инстансы:renderCounts20.instances,проверки_света:renderCounts20.lightTests,cpu_треугольники:renderCounts20.cpuTriangles,частицы:particles.length,физические_тела:bodies.size+rigid.entries.size,свет:lights.size,гуи:widgets.size,звуки:[...playing].filter(a=>!a.paused&&!a.ended).length+[...audio09].filter(q=>!q.a.paused&&!q.a.ended).length+[...voices51.values()].filter(q=>!q.o&&!q.a.paused&&!q.a.ended).length+[...musicLayers51.values()].filter(m=>m.status==='играет').reduce((n,m)=>n+m.layers.length,0)+synth20.size,физика_мс:physicsMs20}}
add('ёмкость_сцены','ёмкость_сцены(лимит)','Явно задать ёмкость 1–12000 объектов; по умолчанию 1200, reset возвращает 1200. Нельзя уменьшить ниже текущего количества. Это ёмкость, не гарантированный FPS.',limit=>{limit=num(limit);if(!Number.isInteger(limit)||limit<1||limit>12000||limit<objects.size)throw Error('Ёмкость должна быть целой 1–12000 и не меньше количества объектов');sceneCapacity21=limit;return limit});
add('шаг_физики','шаг_физики(секунды, максимум)','Фиксированный шаг динамических тел: 0 для прежнего режима, иначе 0.001–1/15 секунды. Максимум 1–240 шагов за обновление. Не меняет контроллер игрока/NPC.',(step=0,max=16)=>physicsClock23.configure(num(step),num(max)));
add('пространственный_индекс','пространственный_индекс(включён, ячейка)','Включить консервативный XZ-индекс для коллизий и запросов мира. Ячейка 0.25–64, по умолчанию 4. Обновляется при изменении координат и размеров.',(enabled=true,size=4)=>{grid22.configure(num(size));indexEnabled22=!!enabled;return indexEnabled22});
add('замеры_gpu','замеры_gpu(включены)','Включить измерение времени основной 3D-сцены аппаратным таймером WebGL. Возвращает да при активном таймере. Результат в статистика_сцены().таймер_gpu.мс доступен после получения ответа от GPU.',enabled=>gpuTimer37.configure(!!enabled));
add('отсечение_камеры','отсечение_камеры(включено=да)','Включить frustum culling в CPU/WebGL. Возвращает состояние. Геометрия за пределами камеры не подаётся на отрисовку.',(enabled=true)=>frustumEnabled69=!!enabled);
add('инстансинг','инстансинг(включён)','Включить пакетную отрисовку совместимых непрозрачных примитивов и последовательностей частиц без текстуры и локальных ламп. Возвращает доступность ANGLE_instanced_arrays; CPU и неподдержанные материалы используют обычный путь.',(enabled=true)=>{instanceEnabled21=!!enabled;return instanceEnabled21&&!!instancing21});
add('сохранять_объект','сохранять_объект(объект, сохранять=да)','Сохранить объект или игрока при переходе: геометрия, мировая поза, данные компонентов и физические тела. Связи остаются между двумя отмеченными объектами. Обработчики событий относятся к сцене.',(value,enabled=true)=>{
 const o=value===cam||value==='игрок'&&player?cam:obj(value);
 if(o===cam&&!player)throw Error('Сначала создайте игрока');
 if(enabled&&(poolActive68.has(o)||o.voxel68))throw Error('Пул и блочный мир принадлежат сцене; для переноса сохраните данные');
 if(enabled)persistent29.add(o);else persistent29.delete(o);return o;
});
add('перейти_в_сцену','перейти_в_сцену(имя_или_id, данные=пусто)','Готовит скрипт в отдельном потоке. Возвращает да при принятом переходе, нет при занятой очереди. Неизвестная сцена вызывает ошибку.',(key,data=null)=>queueScene28(key,data));
add('ресурс_сцены','ресурс_сцены(имя_файла)','Возвращает полное имя загруженного локального ресурса для команд модель, картинка, аудио и GUI.',resourceForActiveScene30);
add('отменить_переход','отменить_переход()','Отменяет ожидающий игровой переход до смены сцены. Возвращает да при отмене, нет без запроса и при предпросмотре редактора. Текущая сцена и её данные сохраняются.',()=>discardSceneRequest112());
add('загрузка_сцены','загрузка_сцены()','Возвращает пусто в покое или имя сцены, текущий ресурс и фактическое число подготовленных ресурсов.',()=>pendingScene28?Object.assign(Object.create(null),{сцена:pendingScene28.entry.name,ресурс:pendingScene28.resource,готово:pendingScene28.loaded,всего:pendingScene28.entry.assets?.length||0}):null);
add('данные_перехода','данные_перехода()','Независимая копия данных перехода. До 4096 значений, 24 уровней и 262144 символов.',()=>copySceneData28(sceneData28));
add('текущая_сцена','текущая_сцена()','Возвращает стабильный ID активной сцены, для точки входа — главная.',()=>activeScene28);
add('ид_сцены','ид_сцены(имя)','Возвращает ID зарегистрированной сцены.',name=>findScene28(String(name)).id);
add('статистика_сцены','статистика_сцены()','Счётчики текущей сцены и последнего прохода отрисовки. Видимые — кандидаты frustum без occlusion, отсечено — пропущенные объекты, отрисовано_треугольников — поданная геометрия, draw_calls — реальные WebGL вызовы (для CPU: 0). Не время GPU.',metrics20);
reset();function leadingCoordinate42(o,axis){
 const data=getMesh(o).data,axes=LiterSpatial18.basis(o),scale=[o.ширина,o.высота,o.глубина];
 const weights=axes.map((v,i)=>dot30(v,axis)*scale[i]);let extent=-Infinity;
 for(let i=0;i<data.length;i+=8)extent=Math.max(extent,weights[0]*data[i]+weights[1]*data[i+1]+weights[2]*data[i+2]);
 return extent;
}
return {api,docs,validateMember:validateMember70,lighting45(source,amb,solar,sourceLights){world.фон=source.фон;world.свет=source.свет;world.туман=source.туман;ambient=amb;sun=solar;lights.clear();for(const [name,light] of sourceLights)lights.set(name,light)},leadingCoordinate42,reset,preparePersistent29,render,update,metrics:metrics20,profileCounts109,worldView41,dropFrame41,dispose:()=>{worldView41(null);reset();guiListeners19.abort();if(audio){audio.close().catch(()=>{});audio=null}if(instanceBuffer21)gl.deleteBuffer(instanceBuffer21);realGL?.getExtension('WEBGL_lose_context')?.loseContext()},get modalOpen(){return modalInput33()},get menu(){return menu||modalInput33()},previewGUI34:guiTick15,stopTransientUI33,setSimulationPaused:setSimulationPaused63,stopAudio:()=>{api.стоп_звуков()},snapshot:()=>Array.from(objects.values(),o=>({...o})),keys,pressed,released,mouse,key,holdInput:(k,source,down)=>input65.hold(k,source,down),releaseInputPrefix:prefix=>input65.releasePrefix(prefix),endInputFrame:()=>input65.frameEnd(),resetInput:()=>{input65.reset();resetStick65();mouse.x=mouse.y=0},
 // Reject a single recenter/warp packet, never cap accumulated frame motion.
 lookPacket74(dx,dy,first){
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
  const pixels=Math.max(Math.abs(dx),Math.abs(dy));
  if(pixels>(first?96:384)||pixels*(player?.sense??.15)>60)return;
  mouse.x+=dx;mouse.y+=dy
 },stickStart:stickStart65,stickMove:stickCoords65,stickEnd:stickEnd65,disableStick:()=>{stick65.enabled=false;resetStick65(true)},get inputEpoch(){return input65.epoch},mode:cpu?'CPU 3D':'WebGL',get count(){return objects.size}}}
