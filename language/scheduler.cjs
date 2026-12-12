'use strict';

// One set of queues per instance, including preview and add-on workers.
function schedulerState(){
 return {
  frames:[], events:[], tasks:new Set(), timers09:new Map(),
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
