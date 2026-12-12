'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const {rasterHeader}=require('../engine/raster-guard.cjs');
(async()=>{
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:1450,height:940}}),errors=[],dialogs=[];
  p.setDefaultTimeout(7500);p.on('pageerror',err=>errors.push(err.message));
  p.on('dialog',d=>{dialogs.push(d.message());return d.accept()});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const pictures=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=77;c.height=31;
   return ['png','jpeg','webp'].map(ext=>c.toDataURL('image/'+ext));
  });
  for(const data of pictures)assert.deepEqual(rasterHeader(data),{width:77,height:31});
  const header=Buffer.from(pictures[0].split(',')[1],'base64').subarray(0,33);
  function png(w,h){let b=Buffer.from(header);b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);return 'data:image/png;base64,'+b.toString('base64')}
  for(const item of [png(0,1),png(8193,10),png(8192,4097),png(4294967295,1),'data:image/jpeg;base64,/9j/4AAA'])assert.throws(()=>rasterHeader(item));
  const before={version:2,name:'main.ter',code:'пиши 7',assets:pictures.map((data,i)=>({name:'ok'+i,kind:'image',data})),scripts:[],controls:[]};
  await p.evaluate(async doc=>{await restoreProject(doc);window.keptProject=projectExtra10;window.keptAsset=LiterAssets.get('ok2')},before);
  await p.locator('#code').fill('пиши 88');
  async function intact(){
   const ok=await p.evaluate(()=>keptProject===projectExtra10&&keptAsset===LiterAssets.get('ok2')&&LiterAssets.size===3&&!workspaceBusy12&&dirty10&&code.value==='пиши 88');
   assert.ok(ok,'damaged input must not replace the original project');
  }
  async function open(raw){
   await p.locator('#projectFile').setInputFiles({name:'bad.terproj',mimeType:'application/json',buffer:Buffer.from(raw)});
  }
  await open('{"version":3,"project":');
  await p.waitForFunction(()=>!document.getElementById('projectFile').value);
  assert.ok(dialogs.length>=2);await intact();
  const v='v 0 0 0\nv 1 0 0\nv 0 1 0\n';
  const cases=[
   ['model',v+'f 1 2 3/7',/индекс/],['model',v+'f 1 2 3//9',/индекс/],
   ['model',v+'f 1 2 3\nf 1 2',/грань/],['model','v 1e307 0 0\n'+v+'f 2 3 4',/координаты/],
   ['model','v '+'0 '.repeat(524288),/строка/],['image',png(8192,8192),/слишком большое/],
   ['image',png(12,10),/./],['image','data:audio/wav;base64,AAAA',/тип/],
   ['audio',pictures[0],/тип/]
  ];
  for(const [kind,data,reason] of cases){
   await open(JSON.stringify({...before,code:'пиши 99',assets:[before.assets[0],{name:'bad',kind,data}]}));
   const box=p.locator('#workspaceError12');await box.waitFor({state:'visible'});
   assert.match(await box.locator('p').textContent(),reason);
   await box.locator('[data-cancel]').click();await p.waitForFunction(()=>!workspaceBusy12);await intact();
  }
  await p.locator('#code').click();await p.locator('#code').press('End');await p.keyboard.type('9');assert.equal(await p.locator('#code').inputValue(),'пиши 889');
  assert.deepEqual(errors,[]);
  console.log('Invalid JSON and '+cases.length+' damaged project imports refused, pending edits kept, editor responsive. PNG/JPEG/WebP dimensions verified.');
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,240),err.stack.split('\n').slice(-2));process.exitCode=1});
