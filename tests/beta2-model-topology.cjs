const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const near=(a,b,e=.00001)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({actual:a,expected:b}));
const obj=['v 0 0 0','v 1 0 0','v 0 1 0','v 1.2 0 0','v 2.2 0 0','v 1.2 1 0','vt 0.1 0.2','vt 0.4 0.2','vt 0.1 0.8','vt .6 .1','vt .95 .1','vt .6 .9','f 1/1 2/2 3/3','f 4/4 5/5 6/6'].join('\n');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-model-topology-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let app;
 try{
  let p;
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
  }else{p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(()=>{load('# Модельная мастерская','модель.ter');openModel()});
  const model=p.locator('#modelDialog'),canvas=model.locator('#modelCanvas'),id=n=>model.locator('#'+n),click=n=>id(n).click(),choose=(n,v)=>id(n).selectOption(v),input=(n,v)=>id(n).fill(String(v));
  async function screen(point){await canvas.scrollIntoViewIfNeeded();return canvas.evaluate((el,[x,y])=>{const r=el.getBoundingClientRect();return [r.left+x*r.width/el.width,r.top+y*r.height/el.height]},point)}
  async function clickPoint(point,ctrl=false){const q=await screen(point);if(ctrl)await p.keyboard.down('Control');await p.mouse.click(...q);if(ctrl)await p.keyboard.up('Control')}
  async function pickFace(filter='any',ctrl=false){
   const point=await p.evaluate(filter=>{
    for(const id of md.f.keys()){
     if(filter==='same'&&md.polygons[id]!==md.polygons[mf]||filter==='same'&&id===mf)continue;
     const f=md.f[id],p=[0,1].map(k=>f.reduce((n,j)=>n+mpts[j][k],0)/3);
     if(hitModelElement48(p)===id)return p;
    }throw Error('No visible face '+filter)
   },filter);
   await clickPoint(point,ctrl);
  }
  async function pickEdge(kind){
   const point=await p.evaluate(kind=>{
    const edges=edgeList48(),quads=quadGroups48().edges;
    for(const [key,faces] of edges){if(kind==='loop'&&!quads.has(key)||kind==='bevel'&&(faces.length!==2||dot30(modelFaceNormal48(md.f[faces[0]]),modelFaceNormal48(md.f[faces[1]]))>.99))continue;
     const [a,b]=edgePair48(key).map(i=>mpts[i]);for(const t of [.4,.3,.6,.2,.7]){const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(hitModelElement48(p)===key)return p}
    }throw Error('No visible edge '+kind)
   },kind);
   await clickPoint(point);
  }
  const shape=()=>p.evaluate(()=>({v:md.v.length,f:md.f.length,bad:[...edgeList48().values()].filter(f=>f.length!==2).length,zero:md.f.filter(f=>{const n=modelFaceNormal48(f);return Math.hypot(...n)<.1}).length,selection:[...modelSelection48],message:$('modelInfo').textContent}));
  const fresh=async()=>{await choose('modelView48','orbit');await click('modelCube');await choose('modelMode48','face');await choose('modelTool48','select')};
  await choose('modelView48','front');await choose('modelMode48','face');await pickFace();
  const original=await p.evaluate(()=>({selected:selectedModelVertices48(),v:clone(md.v)}));
  await choose('modelTool48','move');await input('modelGrid48',.1);
  const handle=await p.evaluate(()=>modelGizmo48().find(h=>h.i===0).points.at(-1).slice(0,2)),start=await screen(handle);
  const offset=await p.evaluate(()=>modelZoom48()*.2);const finish=await screen([handle[0]+offset,handle[1]]);
  await p.mouse.move(...start);await p.mouse.down();await p.mouse.move(...finish,{steps:4});await p.mouse.up();
  let moved=await p.evaluate(()=>clone(md.v));for(const i of original.selected)near(moved[i][0]-original.v[i][0],.2,.002);
  await choose('modelAxis48','1');await input('modelValue48',.3);await click('modelTransformApply48');const changed=await p.evaluate(()=>clone(md.v));
  for(const i of original.selected)near(changed[i][1]-moved[i][1],.3);
  await click('modelUndo48');assert.deepEqual(await p.evaluate(()=>md.v),moved);await click('modelRedo48');assert.deepEqual(await p.evaluate(()=>md.v),changed);
  await choose('modelView48','top');assert.equal(await p.evaluate(()=>mb),90);await choose('modelView48','front');
  await choose('modelMode48','vertex');await choose('modelTool48','select');await click('modelBox48');
  const vp=await p.evaluate(()=>mpts[0].slice(0,2)),a=await screen([vp[0]-8,vp[1]-8]),b=await screen([vp[0]+8,vp[1]+8]);
  await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:4});await p.mouse.up();assert.ok((await shape()).selection.length>=1);
  await fresh();await choose('modelView48','front');await pickFace();await choose('modelTool48','rotate');
  const ring=await p.evaluate(()=>{const h=modelGizmo48().find(h=>h.i===2);return {a:h.points[5].slice(0,2),b:h.points[17].slice(0,2),pivot:h.pivot,indices:h.indices,old:clone(md.v)}});
  const ringA=await screen(ring.a),ringB=await screen(ring.b);await p.mouse.move(...ringA);await p.mouse.down();await p.mouse.move(...ringB,{steps:7});await p.mouse.up();
  const rotated=await p.evaluate(()=>clone(md.v));for(const i of ring.indices){const v=ring.old[i],c=ring.pivot;near(rotated[i][0],c[0]-(v[1]-c[1]),.025);near(rotated[i][1],c[1]+v[0]-c[0],.025)}
  await choose('modelAxes48','local');await choose('modelTool48','scale');
  const scale=await p.evaluate(()=>{const h=modelGizmo48().find(h=>h.i===0),a=h.points[0],b=h.points[1];return {a:b.slice(0,2),b:[b[0]+(b[0]-a[0])*.5/.84,b[1]+(b[1]-a[1])*.5/.84],axis:h.axis,pivot:h.pivot,indices:h.indices,old:clone(md.v)}});
  const scaleA=await screen(scale.a),scaleB=await screen(scale.b);await p.mouse.move(...scaleA);await p.mouse.down();await p.mouse.move(...scaleB,{steps:5});await p.mouse.up();
  const scaled=await p.evaluate(()=>clone(md.v));for(const i of scale.indices){
   const v=scale.old[i],c=scale.pivot,d=scale.axis.reduce((n,a,k)=>n+a*(v[k]-c[k]),0),after=scale.axis.reduce((n,a,k)=>n+a*(scaled[i][k]-c[k]),0);near(after,d*1.5,.035)
  }
  await choose('modelAxes48','world');await fresh();await choose('modelView48','front');await choose('modelMode48','vertex');
  const vertex=await p.evaluate(()=>{for(const [i,v] of md.v.entries())if(v[0]>0&&hitModelElement48(mpts[i].slice(0,2))===i){const other=md.v.findIndex(p=>p[0]===-v[0]&&p[1]===v[1]&&p[2]===v[2]);return {index:i,other,point:mpts[i].slice(0,2),old:clone(md.v)}}});
  await clickPoint(vertex.point);await id('modelSymmetry48').check();await choose('modelTool48','move');await choose('modelAxis48','0');await input('modelValue48',.2);await click('modelTransformApply48');
  const symmetric=await p.evaluate(()=>clone(md.v));near(symmetric[vertex.index][0],.7);near(symmetric[vertex.other][0],-.7);await id('modelSymmetry48').uncheck();
  await fresh();await choose('modelMode48','edge');await pickEdge('loop');await choose('modelTopo48','loop');await click('modelTopoApply48');
  let cut=await shape();assert.deepEqual([cut.v,cut.f,cut.bad,cut.zero],[12,20,0,0],JSON.stringify(cut));
  await click('modelUndo48');near((await shape()).f,12);await choose('modelMode48','edge');await pickEdge('bevel');await choose('modelTopo48','bevel');await click('modelTopoApply48');
  let bevel=await shape();assert.ok(bevel.f>12&&bevel.bad===0&&bevel.zero===0,JSON.stringify(bevel));
  await fresh();await pickFace();await choose('modelTopo48','inset');await click('modelTopoApply48');const inset=await shape();assert.deepEqual([inset.f,inset.bad,inset.zero],[18,0,0],JSON.stringify(inset));
  await fresh();await pickFace();await pickFace('same',true);assert.equal((await shape()).selection.length,2);await choose('modelTopo48','extrude');await click('modelTopoApply48');const extruded=await shape();assert.deepEqual([extruded.f,extruded.bad,extruded.zero],[20,0,0],JSON.stringify(extruded));
  await input('modelName','деталь.obj');await click('modelSave');await p.waitForFunction(()=>LiterAssets.has('деталь.obj'));
  await p.evaluate(()=>{const a=LiterAssets.get('деталь.obj');document.getElementById('modelDialog').close();openModel(a)});
  await click('modelCheck48');await p.waitForFunction(()=>meshInspection48?.report);
  const inspected=await p.evaluate(()=>meshInspection48.report);assert.deepEqual(inspected,{orphans:0,open:0,nonmanifold:0,degenerate:0,intersections:0,partial:false});
  const normals=await p.evaluate(()=>LiterAssets.get('деталь.obj').model.triangles.every(t=>t.n.every(n=>Math.abs(Math.hypot(...n)-1)<1e-6)));assert.ok(normals);
  await fresh();await choose('modelMode48','object');const beforeInvalid=await p.evaluate(()=>modelSignature48());
  await choose('modelTopo48','extrude');await click('modelTopoApply48');assert.equal(await p.evaluate(()=>modelSignature48()),beforeInvalid);
  await fresh();await pickFace();await choose('modelTopo48','subdivide');await click('modelTopoApply48');const subdivided=await shape();assert.deepEqual([subdivided.f,subdivided.bad,subdivided.zero],[18,0,0]);
  await fresh();await choose('modelMode48','edge');await pickEdge('loop');await choose('modelTopo48','splitEdge');await click('modelTopoApply48');let divided=await shape();assert.deepEqual([divided.v,divided.f,divided.bad],[9,14,0]);
  await fresh();await choose('modelMode48','vertex');const pair=await p.evaluate(()=>{const result=[];for(const [i,x] of mpts.entries())if(hitModelElement48(x.slice(0,2))===i)result.push(x.slice(0,2));return result.slice(0,2)});await clickPoint(pair[0]);await clickPoint(pair[1],true);
  await choose('modelTopo48','merge');await click('modelTopoApply48');assert.ok((await shape()).v<8);await click('modelUndo48');
  await fresh();await pickFace();await choose('modelTopo48','delete');await click('modelTopoApply48');assert.equal((await shape()).f,11);await click('modelUndo48');
  await choose('modelMode48','object');await choose('modelPrimitive48','cylinder');await click('modelPrimitiveAdd48');assert.ok((await shape()).f>12);await click('modelUndo48');
  await fresh();await pickFace();await choose('modelTopo48','split');await click('modelTopoApply48');assert.ok((await shape()).bad>0);await choose('modelMode48','object');await choose('modelTopo48','weld');await click('modelTopoApply48');let weld=await shape();assert.deepEqual([weld.v,weld.f,weld.bad],[8,12,0],JSON.stringify(weld));
  await choose('modelMode48','face');await pickFace();await choose('modelNormals48','invert');await click('modelNormalsApply48');await click('modelUndo48');
  await p.evaluate(async()=>{document.getElementById('modelDialog').close();const a=await decodeAsset('quad.obj','model','v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3\nf 1 3 4');LiterAssets.set(a.name,a);openModel(a)});
  await choose('modelView48','front');await choose('modelMode48','edge');
  const diagonal=await p.evaluate(()=>{const [a,b]=edgePair48('0:2').map(i=>mpts[i]);return [(a[0]+b[0])/2,(a[1]+b[1])/2]});await clickPoint(diagonal);
  await choose('modelTopo48','dissolve');await click('modelTopoApply48');assert.equal(await p.evaluate(()=>new Set(md.polygons).size),1);assert.equal(await p.evaluate(()=>modelEdgesVisible48().has('0:2')),false);
  await click('modelUndo48');assert.equal(await p.evaluate(()=>new Set(md.polygons).size),2);await id('modelTriEdges48').check();
  await choose('modelMode48','object');await choose('modelTopo48','mirror');await click('modelTopoApply48');assert.equal(await p.evaluate(()=>modelBounds48(md.v).lo[0]),-1);await click('modelUndo48');
  await p.evaluate(async raw=>{document.getElementById('modelDialog').close();const a=await decodeAsset('детали.obj','model',raw);LiterAssets.set(a.name,a);openModel(a)},obj);
  await choose('modelMode48','object');await choose('modelAxis48','0');await input('modelDimension48',2);await click('modelDimensionApply48');near(await p.evaluate(()=>modelBounds48(md.v).size[0]),2);
  await choose('modelView48','front');await choose('modelMode48','vertex');await choose('modelTool48','select');
  const point=await p.evaluate(()=>mpts[1].slice(0,2));await clickPoint(point);await choose('modelSnap48','vertex');await click('modelSnapApply48');
  const snap=await p.evaluate(()=>{const v=md.v[[...modelSelection48][0]];return md.v.some((p,i)=>i!==[...modelSelection48][0]&&Math.hypot(...p.map((x,k)=>x-v[k]))<1e-8)});assert.equal(snap,true);
  await input('modelName','детали-fixed.obj');await click('modelSave');await p.waitForFunction(()=>LiterAssets.has('детали-fixed.obj'));
  const roundtrip=await p.evaluate(()=>{
   const old=LiterAssets.get('детали.obj'),a=LiterAssets.get('детали-fixed.obj');return {source:a.model.sourceScale,uv:a.model.triangles.map(t=>t.uv),old:old.model.triangles.map(t=>t.uv)};
  });
  near(roundtrip.source,2);assert.deepEqual(roundtrip.uv,roundtrip.old);
  await p.evaluate(()=>{const a=LiterAssets.get('детали-fixed.obj');document.getElementById('modelDialog').close();openModel(a)});
  near(await p.evaluate(()=>modelBounds48(md.v).size[0]),2);
  await p.evaluate(async()=>{document.getElementById('modelDialog').close();const a=await decodeAsset('пересечение.obj','model','v -1 -1 0\nv 1 -1 0\nv 0 1 0\nv 0 -1 -1\nv 0 -1 1\nv 0 1 0\nf 1 2 3\nf 4 5 6');LiterAssets.set(a.name,a);openModel(a)});
  await click('modelCheck48');await p.waitForFunction(()=>meshInspection48?.report);assert.equal(await p.evaluate(()=>meshInspection48.report.intersections),1);
  await click('modelCheckSelect48');assert.equal((await shape()).selection.length,2);
  assert.deepEqual(errors,[]);console.log('Model topology PASS:',JSON.stringify({cut,bevel,inset,extruded,weld,units:roundtrip.source,uvRoundtrip:true}));
 }finally{await app?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
