import {buildParts} from './rigid-colliders.mjs';
import { World, Body, Vec3,  Material, SAPBroadphase,
  HingeConstraint, DistanceConstraint, LockConstraint } from 'cannon-es';

const DEG=Math.PI/180;
const modes={'динамическое':Body.DYNAMIC,'кинематическое':Body.KINEMATIC,'статическое':Body.STATIC,'триггер':Body.STATIC};
function scalar(n){if(typeof n!=='number'||!Number.isFinite(n))throw Error('Ожидается конечное число');return n}
function vector(a){
  if(!Array.isArray(a)||a.length!==3)throw Error('Ожидается массив из трёх чисел');
  return new Vec3(...a.map(scalar));
}
function installParts(body,parts){
  while(body.shapes.length)body.removeShape(body.shapes[body.shapes.length-1]);
  for(const {shape,offset,rotation} of parts)body.addShape(shape,offset,rotation);
  // For a single centered primitive use its shape inertia exactly. For a compound,
  // Cannon stores a diagonal tensor: use the local enclosing box about the body origin.
  if(parts.length===1&&parts[0].offset.isZero()&&parts[0].rotation.w===1){
    parts[0].shape.calculateLocalInertia(body.mass,body.inertia);
  }else{
    const orientation=body.quaternion.clone();body.quaternion.set(0,0,0,1);
    body.updateAABB();
    const {lowerBound:lo,upperBound:hi}=body.aabb;
    const [x,y,z]=['x','y','z'].map(k=>2*Math.max(Math.abs(hi[k]-body.position[k]),Math.abs(lo[k]-body.position[k])));
    const m=body.mass/12;body.inertia.set(m*(y*y+z*z),m*(x*x+z*z),m*(x*x+y*y));
    body.quaternion.copy(orientation);body.aabbNeedsUpdate=true;
  }
  const {x,y,z}=body.inertia;body.invInertia.set(x>0?1/x:0,y>0?1/y:0,z>0?1/z:0);body.updateInertiaWorld(true);
}
function readPose(o){return [o.х,o.у,o.з,o.наклон,o.поворот,o.крен].map(scalar)}
function setPose(body,p){
  body.position.set(p[0],p[1],p[2]);
  body.quaternion.setFromEuler(p[3]*DEG,p[4]*DEG,p[5]*DEG,'ZYX');
  body.updateInertiaWorld(true);body.aabbNeedsUpdate=true;body.wakeUp();
}
function exportPose(o,body){
  const {x,y,z,w}=body.quaternion;
  const sine=Math.max(-1,Math.min(1,2*(w*y-z*x)));
  const singular=Math.abs(sine)>1-1e-12;
  o.х=body.position.x;o.у=body.position.y;o.з=body.position.z;
  o.поворот=Math.asin(sine)/DEG;
  o.наклон=singular?0:Math.atan2(2*(w*x+y*z),1-2*(x*x+y*y))/DEG;
  o.крен=singular?2*Math.atan2(z,w)/DEG:Math.atan2(2*(w*z+x*y),1-2*(y*y+z*z))/DEG;
}
export class Simulation{
  constructor(layers,emit,mesh){
    this.mesh=mesh;
    this.layers=layers;this.emit=emit;this.entries=new Map();this.joints=new Map();this.nextJoint=1;
    this.touches=new Map();this.world=null;
  }
  init(){
    if(this.world)return;
    const world=new World({gravity:new Vec3(0,-12,0),allowSleep:true});
    const broad=new SAPBroadphase(world), allow=broad.needBroadphaseCollision.bind(broad);
    broad.needBroadphaseCollision=(a,b)=>allow(a,b)&&this.layers(a.liter,b.liter);
    world.broadphase=broad;world.solver.iterations=16;this.world=world;
  }
  add(o,mode,mass,shape){
    if(!Object.hasOwn(modes,mode)||scalar(mass)<=0)throw Error('Проверьте режим тела и положительную массу');
    if(this.entries.has(o))throw Error('Тело уже создано');
    shape=structuredClone(shape);
    const parts=buildParts(o,shape,this.mesh),p=readPose(o);
    this.init();
    const body=new Body({type:modes[mode],mass:mode==='динамическое'?mass:0,
      material:new Material({friction:.5,restitution:0}),linearDamping:0,angularDamping:0,
      collisionResponse:mode!=='триггер'});
    body.liter=o;installParts(body,parts);setPose(body,p);
    this.world.addBody(body);
    this.entries.set(o,{body,mode,shape,pose:p,size:[o.ширина,o.высота,o.глубина],torque:new Vec3()});
    return o;
  }
  entry(o){const e=this.entries.get(o);if(!e)throw Error('Сначала создайте твёрдое тело');return e}
  remove(o){
    const e=this.entries.get(o);if(!e)return false;
    for(const [id,j] of this.joints)if(j.bodyA===e.body||j.bodyB===e.body)this.detach(id);
    this.world.removeBody(e.body);this.entries.delete(o);
    for(const [key,pair] of this.touches)if(pair.includes(o)){
      this.emit('выход',...pair);this.touches.delete(key);
    }
    return true;
  }
  reset(keep){
    const previous=this.world;
    const entries=keep?[...this.entries].filter(([o])=>keep.has(o)):[];
    const joints=entries.length?[...this.joints].filter(([,joint])=>keep.has(joint.bodyA.liter)&&keep.has(joint.bodyB.liter)):[];
    this.world=null;this.entries.clear();this.joints.clear();this.touches.clear();
    if(!entries.length)return;
    this.init();
    for(const [o,entry] of entries){
      previous.removeBody(entry.body);this.world.addBody(entry.body);
      entry.body.aabbNeedsUpdate=true;this.entries.set(o,entry);
    }
    for(const [id,joint] of joints){
      previous.removeConstraint(joint);this.world.addConstraint(joint);this.joints.set(id,joint);
    }
  }
  detach(id){const j=this.joints.get(id);if(!j)return false;this.world.removeConstraint(j);return this.joints.delete(id)}
  join(kind,a,b,pa,pb,ax,bx){
    const A=this.entry(a).body,B=this.entry(b).body;
    if(A===B||this.joints.size>=4096)throw Error('Проверьте разные тела и лимит соединений 4096');
    let j;
    if(kind==='шарнир'){
      const axisA=vector(ax),axisB=vector(bx);
      if(!axisA.length()||!axisB.length())throw Error('Ось шарнира должна иметь длину');
      axisA.normalize();axisB.normalize();
      j=new HingeConstraint(A,B,{pivotA:vector(pa),pivotB:vector(pb),axisA,axisB,collideConnected:false});
    }else if(kind==='дистанция'){
      const d=pa===undefined?A.position.distanceTo(B.position):scalar(pa);
      if(d<=0)throw Error('Длина соединения должна быть положительной');
      j=new DistanceConstraint(A,B,d);
    }else j=new LockConstraint(A,B,{collideConnected:false});
    this.world.addConstraint(j);const id=this.nextJoint++;this.joints.set(id,j);A.wakeUp();B.wakeUp();return id;
  }
  motor(id,speed,force){
    const j=this.joints.get(id);if(!(j instanceof HingeConstraint))throw Error('Нужен действующий шарнир');
    speed=scalar(speed);force=scalar(force);if(force<0)throw Error('Отрицательная сила мотора');
    if(!force){j.disableMotor();return false}
    j.enableMotor();j.setMotorSpeed(speed*DEG);j.setMotorMaxForce(force);
    j.bodyA.wakeUp();j.bodyB.wakeUp();return true;
  }
  velocity(o,v,angular){
    const b=this.entry(o).body,property=angular?b.angularVelocity:b.velocity;
    if(v!==undefined){const value=vector(v);if(angular)value.scale(DEG,value);property.copy(value);b.wakeUp()}
    return property.toArray().map(x=>angular?x/DEG:x);
  }
  torque(o,v){const e=this.entry(o);e.torque.copy(vector(v));e.body.wakeUp()}
  impulse(o,v,point,angular){
    const b=this.entry(o).body,impulse=vector(v);
    if(b.type!==Body.DYNAMIC)throw Error('Импульс требует динамического тела');
    if(angular){const change=b.invInertiaWorld.vmult(impulse);b.angularVelocity.vadd(change,b.angularVelocity);b.wakeUp()}
    else b.applyImpulse(impulse,point===undefined?new Vec3():vector(point).vsub(b.position));
  }
  material(o,friction,restitution){
    scalar(friction);scalar(restitution);
    if(friction<0||restitution<0||restitution>1)throw Error('Трение ≥ 0, упругость от 0 до 1');
    const m=this.entry(o).body.material;m.friction=friction;m.restitution=restitution;
  }
  state(o){
    const e=this.entry(o),b=e.body;
    return {режим:e.mode,масса:b.mass,инерция:b.inertia.toArray(),скорость:b.velocity.toArray(),
      вращение:b.angularVelocity.toArray().map(x=>x/DEG),спит:b.sleepState===Body.SLEEPING};
  }
  step(dt){
    if(!this.entries.size||dt<=0)return;
    for(const [o,e] of this.entries){
      const {body}=e,p=readPose(o);
      if(p.some((n,i)=>n!==e.pose[i]))setPose(body,p);
      const size=[o.ширина,o.высота,o.глубина];
      if(size.some((n,i)=>n!==e.size[i])){
        const next=buildParts(o,e.shape,this.mesh);installParts(body,next);
        body.wakeUp();e.size=size;
      }
      body.torque.vadd(e.torque,body.torque);
    }
    this.world.step(dt);
    for(const [o,e] of this.entries){
      if(e.body.type!==Body.STATIC)exportPose(o,e.body);
      e.pose=readPose(o);
    }
    const now=new Map();
    for(const c of this.world.contacts){
      const a=c.bi.liter,b=c.bj.liter;
      if(!a||!b)continue;
      for(const [sensor,other] of [[a,b],[b,a]])if(this.entry(sensor).mode==='триггер'){
        const key=this.entry(sensor).body.id+','+this.entry(other).body.id;
        if(!now.has(key)&&!this.touches.has(key))this.emit('вход',sensor,other);
        now.set(key,[sensor,other]);
      }
    }
    for(const [key,pair] of this.touches)if(!now.has(key))this.emit('выход',...pair);
    this.touches=now;
  }
}
