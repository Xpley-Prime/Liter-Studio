'use strict';

// One set of queues per instance, including preview and add-on workers.
// Timed waits use a removable binary heap. Other waits still observe changes
// every frame. Snapshot ready tasks in registration order, including tasks
// which woke together and tasks waiting for another task's result.
class TaskSet extends Set{
 constructor(debug){
  super();this.debug=debug;this.active=new Set();this.sleep=[];this.clock=0;this.serial=0;
 }
 add(t){
  if(!this.has(t)){t.order99=++this.serial;t.slot99=-1;this.active.add(t)}
  return super.add(t);
 }
 less(a,b){return a.due99<b.due99||a.due99===b.due99&&a.order99<b.order99}
 put(i,t){this.sleep[i]=t;t.slot99=i}
 place(i,t){
  const heap=this.sleep;
  while(i>0){
   const parent=(i-1)>>1;
   if(!this.less(t,heap[parent]))break;
   this.put(i,heap[parent]);i=parent;
  }
  while(i*2+1<heap.length){
   let child=i*2+1;
   if(child+1<heap.length&&this.less(heap[child+1],heap[child]))child++;
   if(!this.less(heap[child],t))break;
   this.put(i,heap[child]);i=child;
  }
  this.put(i,t);
 }
 wake(t){
  const i=t.slot99;if(i<0)return;
  const last=this.sleep.pop();
  if(i<this.sleep.length)this.place(i,last);
  t.slot99=-1;this.active.add(t);
 }
 wait(t){
  if(this.debug||t.wait?.kind!=='time'||!this.has(t))return;
  this.active.delete(t);t.due99=this.clock+t.wait.left;
  this.place(this.sleep.length,t);
 }
 delete(t){
  if(!this.has(t))return false;
  this.wake(t);this.active.delete(t);
  return super.delete(t);
 }
 remaining(t){return t.slot99>=0?Math.max(0,t.due99-this.clock):t.wait?.left??null}
 ready(dt){
  // Stepping may pause partway through a snapshot. Preserve the debug clock.
  if(this.debug)return [...this];
  this.clock+=dt;
  for(let n=0;n<128&&this.sleep.length&&this.sleep[0].due99<=this.clock+1e-9;n++){
   const t=this.sleep[0];this.wake(t);t.wait.left=0;
  }
  return [...this.active].sort((a,b)=>a.order99-b.order99);
 }
}


function schedulerState(debug=false){
 return {
  frames:[], events:[], tasks:new TaskSet(debug), timers09:new Map(),
  eventQueue:[], eventSettings17:new Map(), activeHandlers17:new Map()
 };
}

function matchingHandlers(events,key){
 const handlers=events.filter(handler=>handler.key===key);
 // Stable sort preserves subscription order at equal priority.
 if(handlers.length>1)handlers.sort((a,b)=>(b.priority||0)-(a.priority||0));
 return handlers;
}

function advanceTimers(timers,dt,dispatch){
 // Snapshot the queue. A handler can create more timers during dispatch.
 for(const [name,timer] of [...timers]){
  timer.left-=dt;
  if(timer.left>1e-9)continue;
  if(timer.loop)timer.left+=timer.time*Math.max(1,Math.floor(-timer.left/timer.time)+1);
  else timers.delete(name);
  if(!dispatch(name))return false;
 }
 return true;
}
module.exports={schedulerState,advanceTimers,matchingHandlers};
