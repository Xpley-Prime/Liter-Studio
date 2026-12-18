// Optional navigation layer. Controllers without an assigned area or patrol keep
// the original 0.9 grid. Route searches share the engine's per-frame queue.
function navigation97({add,api,agents,obj,entity,pressed,num,coll,candidates22,aliveEntity,now}){
 let profiles=new WeakMap();
 const pending=new Map();
 function actor(id){
  const o=obj(id);
  if(!agents.has(o))throw Error('Сначала нпс()');
  return o;
 }
 function profile(o){
  const a=agents.get(o);
  if(!profiles.has(a))profiles.set(a,{areas:[],step:1,avoid:true,active:false,patrol:null,listening:false,
   state:'',table:new Map(),events:[],view:20,angle:120,hearing:12,attenuation:.5,sound:null});
  return profiles.get(a);
 }
 function text(v){
  if(typeof v!=='string'||!v.trim()||v.length>128)throw Error('Ожидалось имя длиной 1–128');
  return v;
 }
 function range(v,lo,hi){
  const n=num(v);
  if(n<lo||n>hi)throw Error('Диапазон '+lo+'…'+hi);
  return n;
 }
 function post(o,p,kind,fields={}){
  if(p.events.length>=64)p.events.shift();
  p.events.push({тип:kind,время:now(),...fields});
  // A signal can originate during input dispatch. The engine clears the
  // pressed set after dispatch, so deliver it from the next simulation step.
  pending.set('нпс:'+o.имя+':'+kind,{o,p});
 }
 function setState(o,p,name){
  if(p.state!==name){
   const old=p.state;p.state=name;
   post(o,p,'состояние',{было:old,стало:name});
  }
  return p.state;
 }
 add('состояние_нпс','состояние_нпс(объект, имя?)','Узнать или задать строковое состояние. Смена порождает нпс:имя:состояние.',(id,name)=>{
  const o=actor(id),p=profile(o);return name===undefined?p.state:setState(o,p,text(name));
 });
 add('переход_нпс','переход_нпс(объект, из, сигнал, в)','Связать состояние и сигнал с новым состоянием. До 256 переходов на контроллер.',(id,from,signal,to)=>{
  const p=profile(actor(id)),k=JSON.stringify([text(from),text(signal)]);
  if(!p.table.has(k)&&p.table.size>=256)throw Error('До 256 переходов');
  p.table.set(k,text(to));return p.table.size;
 });
 add('сигнал_нпс','сигнал_нпс(объект, сигнал)','Выполнить один заданный переход. При отсутствии перехода состояние сохраняется.',(id,signal)=>{
  const o=actor(id),p=profile(o),target=p.table.get(JSON.stringify([p.state,text(signal)]));
  return target===undefined?p.state:setState(o,p,target);
 });
 add('события_нпс','события_нпс(объект)','Забрать до 64 последних событий контроллера. Типы — точка, прибыл, недоступно, услышал, состояние.',id=>profile(actor(id)).events.splice(0));
 add('восприятие_нпс','восприятие_нпс(объект, зрение, угол, слух, сквозь)','Включить слух. Дальность зрения, горизонтальный сектор в градусах, дальность слуха и множитель слышимости через препятствие 0…1.',(id,view=20,angle=120,hearing=12,through=.5)=>{
  const p=profile(actor(id));
  Object.assign(p,{listening:true,view:range(view,0,10000),angle:range(angle,0,360),hearing:range(hearing,0,10000),attenuation:range(through,0,1)});
 });
 function clear(o,t,d){
  if(d<1e-6)return true;
  const skip=[o];if(aliveEntity(t)&&agents.has(t))skip.push(t);
  const hits=api.луч_точный([o.х,o.у,o.з],[t.х-o.х,t.у-o.у,t.з-o.з],d,{игнорировать:skip});
  return !hits||hits.объект===t;
 }
 add('видит_нпс','видит_нпс(объект, цель)','Сектор и прямой луч от центра к центру через видимые твёрдые объекты. Цель может быть камерой.',(id,target)=>{
  const o=actor(id),p=profile(o),t=entity(target);
  const x=t.х-o.х,z=t.з-o.з,d=Math.hypot(x,t.у-o.у,z);
  if(!p.view||!p.angle||d>p.view||t.видимый===false)return false;
  const a=o.поворот*Math.PI/180;
  if(x*Math.sin(a)+z*Math.cos(a)+1e-9<Math.hypot(x,z)*Math.cos(p.angle*Math.PI/360))return false;
  return clear(o,t,d);
 });
 add('шум_нпс','шум_нпс(источник, радиус, метка)','Передать игровой шум слушателям с восприятие_нпс в радиусе. Возвращает число услышавших. Не воспроизводит звук.',(source,radius,tag='шум')=>{
  const t=entity(source);radius=range(radius,0,10000);text(tag);
  let count=0;if(!radius)return count;
  for(const [o,a] of agents){
   if(o===t||!aliveEntity(o)||!profiles.has(a))continue;
   const p=profiles.get(a);if(!p.listening)continue;
   const d=Math.hypot(o.х-t.х,o.у-t.у,o.з-t.з);
   const max=Math.min(radius,p.hearing);
   if(!max||d>max)continue;
   const blocked=!clear(o,t,d);
   if(blocked&&(!p.attenuation||d>max*p.attenuation))continue;
   p.sound={источник:t.имя||'игрок',метка:tag,х:t.х,у:t.у,з:t.з,дальность:d,преграда:blocked,время:now()};
   post(o,p,'услышал',p.sound);count++;
  }
  return count;
 });
 add('последний_шум','последний_шум(объект, давность)','Копия последнего услышанного шума за указанные секунды или пусто.',(id,age=5)=>{
  const noise=profile(actor(id)).sound;age=range(age,0,1e9);return noise&&now()-noise.время<=age?{...noise}:null;
 });
 function tuple(v,n){
  if(!Array.isArray(v)||v.length!==n)throw Error('Ожидается массив из '+n+' координат');
  return v.map(x=>range(x,-1000000,1000000));
 }
 add('область_нпс','область_нпс(объект, области, шаг, обход)','Навигация в объединении до 64 прямоугольников [х1,з1,х2,з2] для центра. Пустой список снимает границы. Шаг 0.5…4. Обход учитывает и нетвёрдых NPC.',(id,areas,step=1,avoid=true)=>{
  const o=actor(id);
  if(!Array.isArray(areas)||areas.length>64)throw Error('Нужно до 64 областей');
  const bounds=areas.map(row=>{
   const v=tuple(row,4);if(v[2]<=v[0]||v[3]<=v[1])throw Error('Проверьте границы области');
   return v;
  });
  const a=agents.get(o);
  Object.assign(profile(o),{areas:bounds,step:range(step,.5,4),avoid:!!avoid,active:true});
  a.путь=[];a.таймер=0;
 });
 // A single synchronous A* search cannot move scene objects. Reuse a
 // conservative neighbourhood across its many adjacent edge samples. Keep
 // this local: the next agent, even in the same frame, can see a new scene.
 function neighbourhood(o,p,x,z,r,cache){
  const u=Math.floor(x/4)*4,v=Math.floor(z/4)*4,key=u+','+v;
  let hit=cache.get(key);
  if(hit)return hit;
  hit={solids:[],agents:[]};
  for(const other of candidates22(u-r,v-r,u+4+r,v+4+r)){
   if(other===o)continue;
   // Mesh geometry may extend far beyond the model origin.
   if(other.твердый)hit.solids.push(other);
   if(p.avoid&&agents.has(other)){
    const pad=r+Math.max(other.ширина,other.глубина)/2;
    if(other.х<u-pad||other.х>u+4+pad||other.з<v-pad||other.з>v+4+pad)continue;
    hit.agents.push(other);
   }
  }
  if(cache.size>=8)cache.delete(cache.keys().next().value);
  cache.set(key,hit);
  return hit;
 }
 function allowed(o,p,x,z,cache){
  if(p.areas.length&&!p.areas.some(b=>x>=b[0]&&z>=b[1]&&x<=b[2]&&z<=b[3]))return false;
  const r=Math.max(o.ширина,o.глубина)/2;
  const near=cache?neighbourhood(o,p,x,z,r,cache):null;
  if(coll(x,o.у+o.высота/2,z,r,o.высота,o,false,near?.solids))return false;
  if(p.avoid)for(const other of near?.agents??candidates22(x-r,z-r,x+r,z+r)){
   if(other===o||!agents.has(other)||Math.abs(o.у-other.у)*2>=o.высота+other.высота)continue;
   if(Math.hypot(x-other.х,z-other.з)<r+Math.max(other.ширина,other.глубина)/2)return false;
  }
  return true;
 }
 function segment(o,p,x,z,u,v,cache){
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/Math.max(.05,Math.min(.25,Math.max(o.ширина,o.глубина)*.5))));
  if(n>128)return false;
  for(let i=1;i<=n;i++)if(!allowed(o,p,x+(u-x)*i/n,z+(v-z)*i/n,cache))return false;
  return true;
 }
 function directContact(o,q,x,z,t){
  const origin=[q.u,o.у,q.v],dx=x-q.u,dz=z-q.v;
  if(Math.hypot(dx,dz)<1e-7)return true;
  const hit=api.луч_точный(origin,[dx,0,dz],Math.hypot(dx,dz),{игнорировать:[o],невидимые:true});
  return !hit||hit.объект===t;
 }
 // A* over a lattice anchored at the actual start, with a binary min-heap.
 // Never snap a goal across a blocked edge. Closest-point search visits only
 // reachable cells and returns the best encountered cell within the same cap.
 function search(o,p,x,z,nearest=false,stopDistance=0){
  const s=p.step,heap=[],cost=new Map(),cache=new Map();
  const less=(a,b)=>a.f<b.f||a.f===b.f&&a.h<b.h;
  function push(q){
   let i=heap.length;while(i>0){const parent=(i-1)>>1;if(!less(q,heap[parent]))break;heap[i]=heap[parent];i=parent}
   heap[i]=q;
  }
  function pop(){
   const first=heap[0],last=heap.pop();
   if(heap.length){
    let i=0;
    for(;;){
     let c=i*2+1;if(c>=heap.length)break;
     if(c+1<heap.length&&less(heap[c+1],heap[c]))c++;
     if(!less(heap[c],last))break;
     heap[i]=heap[c];i=c;
    }
    heap[i]=last;
   }
   return first;
  }
  if(!allowed(o,p,o.х,o.з,cache))return null;
  const valid=allowed(o,p,x,z,cache);
  if(!nearest&&!valid&&!stopDistance)return null;
  function insert(i,j,parent){
   const k=i+','+j,g=parent?parent.g+s:0;
   if((cost.get(k)??Infinity)<=g)return;
   const u=o.х+i*s,v=o.з+j*s;
   if(parent&&!segment(o,p,parent.u,parent.v,u,v,cache))return;
   const h=Math.hypot(x-u,z-v);
   cost.set(k,g);push({i,j,k,u,v,g,h,f:g+h,parent});
  }
  insert(0,0,null);
  let best=null;
  for(let n=0;n<2048&&heap.length;n++){
   const q=pop();if(cost.get(q.k)!==q.g)continue;
   if(!best||q.h<best.h)best=q;
   if((!stopDistance&&valid&&q.h<=s*1.42&&segment(o,p,q.u,q.v,x,z,cache))||
      (stopDistance>0&&q.h<=stopDistance&&directContact(o,q,x,z,p.follow))){
    if(nearest)return [x,z];
    const result=[];
    if(!stopDistance&&q.h>1e-7)result.push([x,z]);
    for(let v=q;v.parent;v=v.parent)result.push([v.u,v.v]);
    return result.reverse();
   }
   insert(q.i+1,q.j,q);insert(q.i-1,q.j,q);insert(q.i,q.j+1,q);insert(q.i,q.j-1,q);
  }
  return nearest&&best?[best.u,best.v]:null;
 }
 add('доступная_точка','доступная_точка(объект, х, з)','Цель или ближайшая к ней достижимая вершина найденной части сетки [х,з]. До 2048 извлечений из очереди. Пусто при заблокированном старте.',(id,x,z)=>{
  const o=actor(id);return search(o,profile(o),num(x),num(z),true);
 });
 add('патруль','патруль(объект, точки, цикл)','Следовать по 1…256 точкам [х,з]. События нпс:имя:точка, нпс:имя:прибыл и нпс:имя:недоступно. Новый приказ отменяет патруль.',(id,points,loop=true)=>{
  const o=actor(id),a=agents.get(o);
  if(!Array.isArray(points)||!points.length||points.length>256)throw Error('Нужно 1…256 точек');
  const path=points.map(v=>tuple(v,2)),p=profile(o);
  p.active=true;p.patrol={path,loop:!!loop,i:0};a.цель=path[0].slice();a.таймер=0;a.путь=[];
 });
 function finish(o,a,p,fail){
  const t=p.patrol,goal=a.цель;
  const data={х:goal?.х??goal?.[0],з:goal?.з??goal?.[1],индекс:t?.i??0};
  a.цель=null;a.путь=[];a.таймер=0;
  if(!fail&&t){
   post(o,p,'точка',data);
   if(++t.i<t.path.length||t.loop){
    t.i%=t.path.length;a.цель=t.path[t.i].slice();return;
   }
  }
  p.patrol=null;post(o,p,fail?'недоступно':'прибыл',data);
 }
 return {
  reset(){profiles=new WeakMap();pending.clear()},
  dispatch(){
   for(const [name,{o,p}] of pending)if(aliveEntity(o)&&profiles.get(agents.get(o))===p)pressed.add(name);
   pending.clear();
  },
  cancel(a){const p=profiles.get(a);if(p)p.patrol=null},
  active(a){const p=profiles.get(a);return p?.active?p:null},
  path(o,x,z,step){
   const p=this.active(agents.get(o));
   if(!p)return null;
   return search(o,step===undefined?p:{...p,step:range(step,.5,4)},x,z)??[];
  },
  plan(o,a,p,target){
   const follow=Array.isArray(a.цель)?null:a.цель;
   // Stop close enough to a solid target instead of routing through it.
   const spacing=follow?Math.max(o.ширина,o.глубина)/2+Math.max(follow.ширина||0,follow.глубина||0)/2+p.step*.75:0;
   const path=search(o,follow?{...p,follow}:p,...target,false,spacing);
   if(path===null)finish(o,a,p,true);
   else if(!path.length&&Array.isArray(a.цель))finish(o,a,p,false);
   else a.путь=path;
  },
  lost(o,a,p){finish(o,a,p,true)},
  move(o,a,p,x,z,arrive){
   if(!segment(o,p,o.х,o.з,x,z)){a.путь=[];a.таймер=0;return false}
   if(o.х!==x||o.з!==z)o.поворот=Math.atan2(x-o.х,z-o.з)*180/Math.PI;
   o.х=x;o.з=z;
   if(arrive){
    a.путь.shift();
    if(!a.путь.length&&Array.isArray(a.цель))finish(o,a,p,false);
   }
   return true;
  }
 };
}
