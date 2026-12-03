const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const Timer=new Function(html.slice(html.indexOf('class LiterGpuTimer37'),html.indexOf('function makeEngine(canvas'))+';return LiterGpuTimer37;')();

function driver(renderer='AMD Radeon'){
 const live=new Set();
 const state={lost:false,disjoint:false,current:null,available:false,ns:2500000,bits:64};
 const ext={TIME_ELAPSED_EXT:1,QUERY_COUNTER_BITS_EXT:2,CURRENT_QUERY_EXT:3,GPU_DISJOINT_EXT:4,QUERY_RESULT_AVAILABLE_EXT:5,QUERY_RESULT_EXT:6,
  getQueryEXT(target,key){return key===2?state.bits:state.current},
  createQueryEXT(){const q={};live.add(q);return q},
  beginQueryEXT(target,q){assert.equal(state.current,null);state.current=q},
  endQueryEXT(){assert.ok(state.current);state.current=null},
  deleteQueryEXT(q){assert.ok(live.delete(q))},
  getQueryObjectEXT(q,key){assert.ok(live.has(q));if(key===5)return state.available;assert.ok(state.available,'synchronous read of pending query');return state.ns}
 };
 const gl={getExtension(name){return name==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:7}:ext},
  getParameter(key){return key===7?renderer:state.disjoint},isContextLost(){return state.lost}};
 return {timer:new Timer(gl),live,state};
}

test('hardware timer reads only completed samples and releases every query on disable',()=>{
 const {timer,live,state}=driver();
 assert.equal(timer.snapshot().мс,null);
 assert.equal(timer.configure(true),true);
 for(let i=0;i<12;i++)timer.end(timer.begin());
 assert.equal(live.size,8);
 assert.equal(timer.snapshot().мс,null);
 state.available=true;
 timer.end(timer.begin());
 assert.equal(timer.snapshot().мс,2.5);
 assert.equal(timer.snapshot().образец,8);
 state.disjoint=true;
 assert.equal(timer.begin(),null);
 assert.equal(live.size,0);
 assert.equal(timer.snapshot().мс,null);
 state.disjoint=false;
 timer.end(timer.begin());
 timer.configure(false);
 assert.equal(live.size,0);
 assert.equal(timer.begin(),null);
});
test('unavailable GPU timers and software adapters produce no hardware measurements',()=>{
 for(const name of ['ANGLE Vulkan SwiftShader','llvmpipe','Microsoft Basic Render Driver','ANGLE (Unknown)','']){
  const {timer}=driver(name);
  assert.equal(timer.configure(true),false);
  assert.equal(timer.snapshot().мс,null);
 }
 const {timer,state}=driver();
 state.bits=0;
 assert.equal(timer.configure(true),false);
 assert.equal(new Timer(null).configure(true),false);
});
test('foreign query, lost context and zero results never become a measured sample',()=>{
 const {timer,live,state}=driver();
 timer.configure(true);
 state.current={};
 assert.equal(timer.begin(),null);
 assert.equal(live.size,0);
 state.current=null;
 timer.end(timer.begin());
 state.available=true;state.ns=0;
 const q=timer.begin();
 assert.equal(timer.snapshot().мс,null);
 state.lost=true;timer.end(q);
 assert.equal(live.size,0);
 assert.equal(timer.snapshot().включён,false);
});
