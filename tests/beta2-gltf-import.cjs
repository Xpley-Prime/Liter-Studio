const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/MOSAIC_WORKSHOP.terproj','utf8'));
const png=Buffer.from(fixture.assets.find(a=>a.kind==='image').data.split(',')[1],'base64');
function data(includeImage){
 const geometry=Buffer.alloc(104);
 const values=[0,0,0,1,0,0,0,1,0,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1];
 values.forEach((v,i)=>geometry.writeFloatLE(v,i*4));[0,1,2].forEach((v,i)=>geometry.writeUInt16LE(v,96+i*2));
 const raw=includeImage?Buffer.concat([geometry,png]):geometry;
 const views=[{buffer:0,byteOffset:0,byteLength:36},{buffer:0,byteOffset:36,byteLength:36},{buffer:0,byteOffset:72,byteLength:24},{buffer:0,byteOffset:96,byteLength:6}];
 const doc={asset:{version:'2.0'},buffers:[{byteLength:raw.length}],bufferViews:views,accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'},{bufferView:1,componentType:5126,count:3,type:'VEC3'},{bufferView:2,componentType:5126,count:3,type:'VEC2'},{bufferView:3,componentType:5123,count:3,type:'SCALAR'}],
  meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],nodes:[{translation:[2,0,0],scale:includeImage?[-2,1,1]:[2,1,1],mesh:0}],scenes:[{nodes:[0]}],scene:0,materials:[{pbrMetallicRoughness:{baseColorFactor:[1,.2,.1,1]}}]};
 if(includeImage){doc.bufferViews.push({buffer:0,byteOffset:104,byteLength:png.length});doc.images=[{bufferView:4,mimeType:'image/png'}];doc.textures=[{source:0}];doc.materials[0].pbrMetallicRoughness.baseColorTexture={index:0}}
 else doc.buffers[0].uri='data:application/octet-stream;base64,'+raw.toString('base64');
 return {doc,raw};
}
const pad=(b,byte)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,byte)]);
function glb(doc,raw){const j=pad(Buffer.from(JSON.stringify(doc)),32),r=pad(raw,0),header=Buffer.alloc(12),a=Buffer.alloc(8),b=Buffer.alloc(8);
 header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+j.length+8+r.length,8);
 a.writeUInt32LE(j.length,0);a.writeUInt32LE(0x4e4f534a,4);b.writeUInt32LE(r.length,0);b.writeUInt32LE(0x004e4942,4);return Buffer.concat([header,a,j,b,r])}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:1500,height:930}});p.setDefaultTimeout(10000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const a=data(false),b=data(true);
  await p.locator('#assetFiles').setInputFiles([{name:'static.gltf',mimeType:'model/gltf+json',buffer:Buffer.from(JSON.stringify(a.doc))},{name:'mesh.glb',mimeType:'model/gltf-binary',buffer:glb(b.doc,b.raw)}]);
  await p.waitForFunction(()=>LiterAssets.has('static.obj')&&LiterAssets.has('mesh.obj')&&LiterAssets.has('mesh-image-0.png'));
  const result=await p.evaluate(()=>{
   const one=LiterAssets.get('static.obj'),two=LiterAssets.get('mesh.obj');
   return {one:{scale:one.model.sourceScale,center:one.model.sourceCenter,uv:one.model.triangles[0].uv},two:{scale:two.model.sourceScale,center:two.model.sourceCenter,normals:two.model.triangles[0].n,uv:two.model.triangles[0].uv,slot:two.materials48[0]},count:LiterAssets.get('mesh-image-0.png').image.width};
  });
  assert.equal(result.one.scale,2);assert.deepEqual(result.one.center,[3,.5,0]);assert.deepEqual(result.one.uv,[[0,1],[1,1],[0,0]]);
  assert.equal(result.two.scale,2);assert.deepEqual(result.two.center,[1,.5,0]);assert.deepEqual(result.two.uv,[[0,1],[0,0],[1,1]]);assert.equal(result.two.slot.texture,'mesh-image-0.png');assert.ok(result.two.normals.every(n=>Math.abs(n[2]-1)<1e-6));assert.equal(result.count,64);
  const guards=await p.evaluate(async doc=>{
   const bad=structuredClone(doc);bad.buffers[0].uri='https://invalid.example/data.bin';let external=false,bounds=false;
   try{await importGLTF48(new File([JSON.stringify(bad)],'bad.gltf'))}catch{external=true}
   const invalid=structuredClone(doc);invalid.accessors[0].count=10000;
   try{await importGLTF48(new File([JSON.stringify(invalid)],'bad.gltf'))}catch{bounds=true}
   return {external,bounds};
  },a.doc);assert.deepEqual(guards,{external:true,bounds:true});
  await p.evaluate(async()=>{load('модель_в_единицах("первая","static.obj",0,0,4)\nмодель("вторая","mesh.obj",2,0,4,2)','glTF.ter');const project=pack();await restoreProject(project);run()});
  await p.waitForFunction(()=>engine.api.есть('первая')&&engine.api.есть('вторая'));
  const units=await p.evaluate(()=>[engine.api.объект('первая').ширина,engine.api.размеры_модели('static.obj').размеры]);assert.deepEqual(units,[2,[2,1,0]]);
  assert.deepEqual(errors,[]);console.log('glTF import PASS: actual file chooser, embedded glTF and GLB, transformed geometry and mirrored winding, UV origin, normals, embedded PNG, material metadata, bounds/external guards and runtime.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
