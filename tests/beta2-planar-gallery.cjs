const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/PLANAR_GALLERY.terproj','utf8'));
async function measure(page,plane){
 const raw=await page.locator('#scene').screenshot(),base64=raw.toString('base64');
 return page.evaluate(async ({base64,plane})=>{
  const image=new Image();image.src='data:image/png;base64,'+base64;await image.decode();
  const canvas=document.createElement('canvas'),w=canvas.width=image.width,h=canvas.height=image.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const p=ctx.getImageData(0,0,w,h).data,a=engine.api.глаз(),m=engine.api.объект(plane),f=h/(2*Math.tan(a.обзор*Math.PI/360));
  const scale=f/(m.з-a.з),center=w/2+(m.х-a.х)*scale,top=h/2-(m.у-a.у)*scale,halfX=m.ширина*scale/2,halfY=m.высота*scale/2;
  let sum=0,red=0,green=0,blue=0;
  for(let y=Math.max(0,Math.ceil(top-halfY+4));y<Math.min(h,top+halfY-4);y++)for(let x=Math.max(0,Math.ceil(center-halfX+4));x<Math.min(w,center+halfX-4);x++){
   const k=(y*w+x)*4,r=p[k],g=p[k+1],b=p[k+2];
   if(r>80&&r>2*g&&r>2*b){red++;sum+=(x-center+halfX)/(2*halfX)}
   if(g>80&&g>2*r&&g>2*b)green++;
   if(b>80&&b>2*r&&b>2*g)blue++;
  }
  return {red,green,blue,u:red?sum/red:null};
 },{base64,plane});
}
async function waitFrame(page,plane,check){
 let result;
 for(let i=0;i<45;i++){result=await measure(page,plane);if(check(result))return result;await page.waitForTimeout(70)}
 throw Error(JSON.stringify({plane,result}));
}
const near=(a,b,e=.045)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({actual:a,expected:b}));
async function mirror(page){
 const plane='зеркальная рама';
 const before=await waitFrame(page,plane,r=>r.red>30&&r.green===0);near(before.u,.8125);
 await page.getByRole('button',{name:'Сместиться влево'}).click();
 await page.waitForFunction(()=>engine.api.глаз().х===-1);
 const after=await waitFrame(page,plane,r=>r.red>30&&Math.abs(r.u-.71875)<.045);near(after.u,.71875);assert.equal(after.green,0);
 await page.getByRole('button',{name:'Сместиться вправо'}).click();
 await page.waitForFunction(()=>engine.api.глаз().х===0);
 assert.ok(Math.abs(before.u-after.u)>.06);
 return {before,after};
}
async function portals(page){
 const before=await waitFrame(page,'вход',r=>r.red>30&&r.green===0);near(before.u,.65625);
 await page.getByRole('button',{name:'Шаг влево'}).click();await page.waitForFunction(()=>engine.api.глаз().х===-1);
 const after=await waitFrame(page,'вход',r=>r.red>30&&Math.abs(r.u-.5625)<.045);near(after.u,.5625);assert.equal(after.green,0);
 await page.getByRole('button',{name:'Открыть проход'}).click();await page.waitForFunction(()=>engine.api.есть('маяк'));
 const flat=await waitFrame(page,'вход',r=>r.red===0);
 await page.getByRole('button',{name:'Глубина 1'}).click();
 const deep=await waitFrame(page,'вход',r=>r.red>30);assert.ok(deep.red>flat.red);near(deep.u,.5,.06);
 await page.getByRole('button',{name:'Убрать выход'}).click();
 await page.waitForFunction(()=>{try{engine.api.статистика_цели_рендера('ворота');return false}catch{return !engine.api.есть('выход')}});
 return {before,after,flat,deep};
}
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-planar-'));let app;
 try{for(const mode of ['CPU','WebGL']){
  const browser=await chromium.launch({channel:'msedge',args:mode==='CPU'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
   let p;
   if(process.argv.includes('--desktop')&&mode==='CPU'){
    const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
    p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930))
   }else{p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
   await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
   await p.evaluate(async q=>{await restoreProject(q);run()},fixture);
   await p.waitForFunction(()=>engine.api.есть('зеркальная рама'));
   const rendered=await p.evaluate(()=>engine.metrics().режим);if(!app)assert.equal(rendered,mode==='CPU'?'CPU 3D':'WebGL');
   const reflection=await mirror(p),html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'mirror-'+mode+'.html');await fs.writeFile(file,html);
   const web=await browser.newPage({viewport:{width:1280,height:800}});await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();await mirror(web);await web.close();
   const relay=JSON.parse(require('node:fs').readFileSync('EXAMPLES/PORTAL_RELAY.terproj','utf8'));
   await p.evaluate(async q=>{await restoreProject(q);run()},relay);
   const portal=await portals(p),portalHTML=await p.evaluate(()=>gameHTML()),portalFile=path.join(temp,'portal-'+mode+'.html');await fs.writeFile(portalFile,portalHTML);
   const second=await browser.newPage({viewport:{width:1280,height:800}});await second.goto(pathToFileURL(portalFile).href);await second.locator('#gameStart').click();await portals(second);await second.close();
   assert.deepEqual(errors,[]);console.log(mode,'Planar gallery PASS:',JSON.stringify({reflection,portal}));
  }finally{await app?.close();app=null;await browser.close()}
 }}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
