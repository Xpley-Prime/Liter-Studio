const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/MOSAIC_WORKSHOP.terproj','utf8'));
async function pixels(p){
 const image=await p.locator('#scene').screenshot();
 return p.evaluate(async b=>{
  const im=new Image();im.src='data:image/png;base64,'+b;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const d=ctx.getImageData(0,0,c.width,c.height).data;
  let red=0,blue=0,rx=0,bx=0;
  for(let y=Math.floor(c.height*.2);y<Math.ceil(c.height*.8);y++)for(let x=0;x<c.width;x++){
   const k=(y*c.width+x)*4,r=d[k],g=d[k+1],b=d[k+2];
   if(r>130&&r>2*g&&r>2*b){red++;rx+=x}if(b>130&&b>2*r&&b>2*g){blue++;bx+=x}
  }
  return {red,blue,left:rx/red,right:bx/blue,draws:engine.metrics().draw_calls,mode:engine.metrics().режим};
 },image.toString('base64'));
}
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-model-mat-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let webgl;
 try{
  const p=await browser.newPage({viewport:{width:1500,height:930}});p.setDefaultTimeout(10000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(async q=>{await restoreProject(q);openModel(LiterAssets.get('панель.obj'))},fixture);
  const model=p.locator('#modelDialog'),id=n=>model.locator('#'+n),canvas=id('modelCanvas');
  await id('modelTex').selectOption('');await id('modelView48').selectOption('front');await id('modelMode48').selectOption('face');
  async function group(which){
   const points=await p.evaluate(which=>{const group=[...new Set(md.polygons)][which];return md.f.flatMap((f,i)=>md.polygons[i]===group?[[0,1].map(k=>f.reduce((n,j)=>n+mpts[j][k],0)/3)]:[])},which);
   for(const [i,point] of points.entries()){
    await canvas.scrollIntoViewIfNeeded();const xy=await canvas.evaluate((el,[x,y])=>{const r=el.getBoundingClientRect();return [r.left+x*r.width/el.width,r.top+y*r.height/el.height]},point);
    if(i)await p.keyboard.down('Control');await p.mouse.click(...xy);if(i)await p.keyboard.up('Control');
   }
   assert.equal(await p.evaluate(()=>selectedModelFaces48().length),2);
  }
  await group(0);await id('modelSlotName48').fill('красный');await id('modelSlotColor48').fill('#ff2020');await id('modelSlotSave48').click();await id('modelSlotAssign48').click();
  await group(1);await id('modelSlot48').selectOption('');await id('modelSlotName48').fill('синий');await id('modelSlotColor48').fill('#2040ff');await id('modelSlotSave48').click();await id('modelSlotAssign48').click();
  await id('modelName').fill('двухцветная.obj');await id('modelSave').click();await p.waitForFunction(()=>LiterAssets.has('двухцветная.obj'));
  const source=await p.evaluate(()=>{const a=LiterAssets.get('двухцветная.obj');return {slots:a.materials48,triangles:a.model.triangles.map(t=>t.material)}});
  assert.deepEqual(source.triangles,['красный','красный','синий','синий']);assert.deepEqual(source.slots.map(m=>m.name),['красный','синий']);
  await p.evaluate(()=>{document.getElementById('modelDialog').close();load('# Вывеска с материалами граней\nкамера(0,0,0)\nсвет(0)\nтуман(0)\nфон("#080808")\nмодель("вывеска","двухцветная.obj",0,0,4,3,"#ffffff")\nменю(да)','двухцветная.ter')});
  const project=await p.evaluate(()=>pack());
  if(process.argv.includes('--write-example'))await fs.writeFile('EXAMPLES/MATERIAL_SIGN.terproj',JSON.stringify(project,null,2)+'\n');
  await p.evaluate(async q=>{await restoreProject(q);run()},project);
  await p.waitForFunction(()=>engine.api.есть('вывеска'));const cpu=await pixels(p);assert.ok(cpu.red>100&&cpu.blue>100&&cpu.left<cpu.right,JSON.stringify(cpu));
  const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'materials.html');await fs.writeFile(file,html);
  webgl=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const web=await webgl.newPage({viewport:{width:1280,height:800}});await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();
  await web.waitForFunction(()=>engine.api.есть('вывеска'));const gpu=await pixels(web);assert.ok(gpu.red>100&&gpu.blue>100&&gpu.left<gpu.right,JSON.stringify(gpu));assert.equal(gpu.mode,'WebGL');assert.equal(gpu.draws,2);
  assert.deepEqual(errors,[]);console.log('Model materials PASS:',JSON.stringify({cpu,gpu}));
 }finally{await webgl?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
