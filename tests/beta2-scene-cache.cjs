const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();
  await page.addInitScript(()=>{
   window.released29={deleteBuffer:0,deleteTexture:0};
   for(const method of Object.keys(released29)){
    const original=WebGLRenderingContext.prototype[method];
    WebGLRenderingContext.prototype[method]=function(...args){released29[method]++;return original.apply(this,args)};
   }
  });
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.evaluate(async()=>{
   const image=document.createElement('canvas');image.width=image.height=16;
   const ctx=image.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,16,16);
   const p={version:2,name:'склад.ter',code:'модель("груз","груз.obj",0,0,6,2)',controls:[],
    scripts:[['пустая.ter','пиши "В пути"']],sceneLibrary:[{version:1,id:'ff5ac006-bde9-4656-b214-9cc05b320dbe',name:'Путь',script:'пустая.ter'}],
    assets:[{name:'груз.obj',kind:'model',data:'v -1 -1 0\nv 1 -1 0\nv 0 1 0\nf 1 2 3',texture:'груз.png'},{name:'груз.png',kind:'image',data:image.toDataURL()}]};
   await restoreProject(p);run();
  });
  const ready=()=>page.waitForFunction(()=>running&&engine.metrics().кеш_моделей===1&&engine.metrics().кеш_текстур===1,null,{timeout:8000});
  await ready();const initial=await page.evaluate(()=>({...released29}));
  await page.evaluate(()=>engine.api.перейти_в_сцену('Путь'));
  await page.waitForFunction(()=>engine.api.текущая_сцена()!=='главная'&&engine.metrics().кеш_моделей===0&&engine.metrics().кеш_текстур===0);
  const after=await page.evaluate(()=>({...released29}));assert.ok(after.deleteBuffer>initial.deleteBuffer);assert.ok(after.deleteTexture>initial.deleteTexture);
  await page.evaluate(()=>engine.api.перейти_в_сцену('главная'));await ready();
  console.log('WebGL scene resources PASS: model and texture allocated, released through GL on exit, then recreated on return (SwiftShader).');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
