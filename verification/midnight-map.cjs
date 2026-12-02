const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');

(async()=>{
 const fixture=JSON.parse((await fs.readFile(process.argv[2],'utf8')).replace(/^\uFEFF/,''));
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-map-'));
 const browser=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={sha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),cases:[]};
 try{
  const studio=await browser.newPage();await studio.goto(pathToFileURL(path.resolve('index.html')).href);
  const standalone=await studio.evaluate(async project=>{await restoreProject(project);return gameHTML()},fixture);
  const file=path.join(dir,'midnight.html');await fs.writeFile(file,standalone);await studio.close();
  for(const [width,height,touch] of [[1280,720,false],[960,720,false],[390,844,true]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
   try{
    const page=await context.newPage();await page.goto(pathToFileURL(file).href);
    const activate=async selector=>{const node=page.locator(selector);if(touch)await node.tap();else await node.click()};
    await activate('#gameStart');await activate('[data-widget="new"]');await activate('[data-widget="monitor"]');
    const size=async()=>page.locator('[data-widget="mapbg"]').evaluate(node=>{
     const map=node.getBoundingClientRect(),area=node.parentElement.getBoundingClientRect();
     return {width:map.width/area.width,height:map.height/area.height};
    });
    const small=await size();
    assert.ok(Math.abs(small.width-.30)<.015&&Math.abs(small.height-.40)<.015,JSON.stringify(small));
    await page.evaluate(()=>{const d=engine.api.гуи_панель('накладка',0,0,100,100,'#333333');d.сквозной=true;d.слой=80;d.прозрачность=.1});
    await page.locator('[data-widget="накладка"]').waitFor();
    await activate('[data-widget="maptoggle"]');await page.waitForFunction(()=>rt.globals.карта_большая);
    await page.waitForFunction(()=>{const node=document.querySelector('[data-widget="mapbg"]');return node&&node.clientWidth/node.parentElement.clientWidth>.46});
    const large=await size();
    assert.ok(Math.abs(large.width-.49)<.015&&Math.abs(large.height-.64)<.015,JSON.stringify(large));
    await activate('[data-widget="cam3"]');await page.waitForFunction(()=>rt.globals.кам===3);
    report.cases.push({width,height,touch,small,large});
   }finally{await context.close()}
  }
  if(process.argv[3])await fs.writeFile(process.argv[3],JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
 }finally{await browser.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(error=>{console.error(error);process.exitCode=1});
