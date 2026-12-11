'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{World,MAX_TRIANGLES}=require('../engine/voxel-world.cjs');
test('filled chunks use greedy surface geometry and eliminate cross-chunk faces',()=>{
 const w=new World();assert.equal(w.fill(0,0,0,15,15,15,1),4096);let m=w.mesh('0,0,0');
 assert.deepEqual([m.faces,m.quads,m.triangles],[1536,6,12]);assert.deepEqual(w.takeDirty(),['0,0,0']);
 w.fill(16,0,0,31,15,15,1);assert.deepEqual(new Set(w.takeDirty()),new Set(['0,0,0','1,0,0']));
 for(const k of ['0,0,0','1,0,0'])assert.deepEqual([w.mesh(k).faces,w.mesh(k).triangles],[1280,10]);
 w.set(16,2,3,0);assert.deepEqual(new Set(w.takeDirty()),new Set(['0,0,0','1,0,0']));assert.equal(w.mesh('0,0,0').faces,1281);
});
test('textured faces keep full unit UV, outward winding, and split geometry limit',()=>{
 const w=new World();w.define(2,'#ffffff','checker.png');w.batch([[0,0,0,2],[1,0,0,2]]);
 const m=w.mesh('0,0,0');assert.deepEqual([m.faces,m.quads,m.triangles],[10,10,20]);
 for(const t of m.pieces.flat()){assert.ok(t.uv.flat().every(v=>v===0||v===1));const [a,b,c]=t.p,u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 assert.ok(n.reduce((s,x,i)=>s+x*t.n[0][i],0)>0);assert.deepEqual(t.n,[t.n[0],t.n[0],t.n[0]])}
 const w2=new World(),edits=[];for(let z=0;z<16;z++)for(let y=0;y<16;y++)for(let x=0;x<16;x++)if((x+y+z)%2===0)edits.push([x,y,z,1]);
 w2.batch(edits);const fragmented=w2.mesh('0,0,0');assert.equal(fragmented.triangles,24576);assert.equal(fragmented.pieces.length,2);
 assert.ok(fragmented.pieces.every(p=>p.length<=MAX_TRIANGLES));
});
test('negative coordinates, batch atomicity, duplicate edits, capacity reuse',()=>{
 const w=new World({chunkSize:8,maxChunks:1});w.set(-1,0,0,1);assert.equal(w.get(-1,0,0),1);const before=w.snapshot();
 assert.throws(()=>w.batch([[-1,0,0,0],[0,0,0,77]]),/не зарегистрирован/);assert.deepEqual(w.snapshot(),before);
 assert.throws(()=>w.batch([[0,0,0,1]]),/лимит/);assert.deepEqual(w.snapshot(),before);
 assert.equal(w.batch([[-1,0,0,0],[0,0,0,1],[0,0,0,0],[0,0,0,1]]),2);
 assert.equal(w.get(-1,0,0),0);assert.equal(w.get(0,0,0),1);assert.deepEqual(w.changed(true),[[-1,0,0,0],[0,0,0,1]]);assert.deepEqual(w.changed(),[]);
});
test('full and streamed snapshots are validated before mutation',()=>{
 const w=new World({chunkSize:8,blockSize:.5,origin:[-4,2,8]});w.define(7,'#ff0000',null,false);w.batch([[-1,9,0,7],[8,1,2,1]]);
 const old=w.snapshot(),restored=World.restore(JSON.parse(JSON.stringify(old)));assert.deepEqual(restored.snapshot(),old);
 const row=w.unload(-1,1,0);assert.equal(w.get(-1,9,0),0);w.applyChunk(row);assert.deepEqual(w.snapshot(),old);
 for(const bad of [{coord:[0,0,0],runs:[1,1]},{coord:[0,0,0],runs:[512,9]},{coord:null,runs:[512,0]},{coord:[0,0,0],runs:[513,1]}]){assert.throws(()=>w.applyChunk(bad));assert.deepEqual(w.snapshot(),old)}
 assert.throws(()=>World.restore({...old,chunks:[...old.chunks,old.chunks[0]]}));
});
test('DDA can hit negative and bordering cells, collision respects material and height',()=>{
 const w=new World({chunkSize:8});w.define(2,'#ff0000',null,false);w.batch([[-1,0,0,1],[0,0,0,1],[0,4,0,1],[1,0,0,2]]);
 const h=w.ray([-3,.5,.5],[1,0,0],10);
 assert.deepEqual([h.x,h.y,h.z,h.id,h.normal,h.distance],[-1,0,0,1,[-1,0,0],2]);
 assert.equal(w.ray([1.5,.5,.5],[1,0,0],3).id,2);assert.equal(w.ray([3,1,0],[1,0,0],2),null);
 assert.equal(w.ground(.5,.5,2),1);assert.equal(w.ground(.5,.5),5);assert.equal(w.ground(1.5,.5),-Infinity);
 assert.equal(w.intersectsCylinder(.5,1.5,.5,.2,1),true);assert.equal(w.intersectsCylinder(.5,2.6,.5,.2,1.6),false);
 assert.equal(w.intersectsCylinder(1.5,1.5,.5,.2,1),false);
});
