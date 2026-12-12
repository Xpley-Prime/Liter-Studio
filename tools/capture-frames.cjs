'use strict';
async function capture(page,frames) {
 return page.evaluate(count=>new Promise(resolve=>{
  const intervals=[],gpu=[];
  let start,last,previous=engine.metrics().таймер_gpu.образец;
  function tick(ts){
   if(start===undefined) start=ts;
   if(last!==undefined) intervals.push(ts-last);
   last=ts;
   const timer=engine.metrics().таймер_gpu;
   if(timer.мс!==null && timer.образец!==previous) gpu.push(timer.мс);
   previous=timer.образец;
   if(intervals.length<count){requestAnimationFrame(tick);return;}
   const sorted=intervals.slice().sort((a,b)=>a-b);
   gpu.sort((a,b)=>a-b);
   const percentile=(values,q)=>values.length?values[Math.ceil(q*values.length)-1]:null;
   const worst=sorted.slice(-Math.ceil(sorted.length*.01));
   resolve({frames:count,wallMs:ts-start,fps:1000*count/(ts-start),low1Fps:1000*worst.length/worst.reduce((a,b)=>a+b,0),
    frameP95Ms:percentile(sorted,.95),gpuSampledFrames:gpu.length,gpuMedianMs:percentile(gpu,.5),gpuP95Ms:percentile(gpu,.95),
    buffer:[scene.width,scene.height],scene:engine.metrics(),heapBytes:performance.memory?.usedJSHeapSize??null});
  }
  requestAnimationFrame(tick);
 }),frames);
}
module.exports={capture};
