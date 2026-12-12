const {inspectAddon}=require('../desktop/addon-package.cjs'),engineVersion=require('../package.json').version;
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core'),{make}=require('../tools/build-sdk-starters.cjs');
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-sdk-starter-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:1500,height:930}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);p.setDefaultTimeout(12000);
  await p.evaluate(()=>{load('меню(да)\nитог=[]\nгуи_кнопка("сумма","Посчитать",20,30,60,15,"зелёный")\nпри "гуи:сумма"\n    а=ожидай(СтартJS.итого(3))\n    б=ожидай(СтартЛитера.итого(5,4))\n    итог=[а,б]\nконец\n','стартер.ter');activateWork11('Аддоны')});
  for(let n of ['JS','LITER']){
   let f=path.join(tmp,n+'.teraddon'),bytes=await make(n,f),again=await make(n,path.join(tmp,n+'-repeat.teraddon'));assert.deepEqual(bytes,again,'same-environment deterministic ZIP');const fresh=await inspectAddon(bytes,engineVersion),stored=await inspectAddon(await fs.readFile('EXAMPLES/SDK_STARTER_'+n+'.teraddon'),engineVersion);for(let field of ['manifest','sources','assets'])assert.deepEqual(fresh[field],stored[field],'canonical ZIP content '+field);await p.locator('#addonFile53').setInputFiles(f);await p.locator('#addonOpen26').getByRole('button',{name:'Установить и разрешить аддон',exact:true}).click();await p.waitForFunction(()=>!workspaceBusy12&&!$('addonOpen26'));
  }
  const registry=await p.evaluate(()=>allDocs17().filter(d=>d.contract?.owner==='addon'&&d.n.includes('.')).map(d=>({name:d.n,params:d.contract.parameters,result:d.contract.returns,version:d.contract.addonVersion})));
  assert.ok(registry.some(d=>d.name==='СтартJS.итого'));
  assert.ok(registry.length>=2&&registry.every(d=>d.version&&d.result.startsWith('задача ')&&d.params.every(p=>p.label&&p.type)));
  await p.locator('[data-menu11="Справка"]').click();await p.locator('#help').click();await p.locator('#docs').waitFor();await p.locator('#search').fill('СтартJS.итого');assert.match(await p.locator('#commands').innerText(),/СтартJS\.итого/);await p.locator('#search').fill('СтартЛитера.итого');assert.match(await p.locator('#commands').innerText(),/СтартЛитера\.итого/);await p.evaluate(()=>$('docs').close());
  for(let [id,label] of [['example.starter-js','Смета JS'],['example.starter-liter','Смета Литера']]){
   let key='@panel:'+id+':смета',nav=p.locator('[data-work10="'+key+'"]');if(await nav.isVisible())await nav.click();else{await p.locator('#workMore11').click();await p.locator('[data-overflow-work11="'+key+'"]').click()}
   await p.locator('#addonPanel56').waitFor();assert.match(await p.locator('#addonPanelHeading56').innerText(),new RegExp(label));await p.locator('#addonPanel56').getByLabel('Цена',{exact:true}).fill('8');await p.locator('#addonPanel56').getByRole('button',{name:'Рассчитать',exact:true}).click();await p.waitForFunction(()=>$('addonPanelOutput56')?.textContent==='Итого: 16');
  }
  await p.evaluate(()=>activateWork11('Код',false));await p.locator('#run').click();await p.waitForFunction(()=>running&&addonRun53.workers.size===2);await p.locator('[data-widget="сумма"]').click();await p.waitForFunction(()=>rt.globals.итог.length===2);assert.deepEqual(await p.evaluate(()=>rt.globals.итог),[6,20]);assert.deepEqual(errors,[]);
  console.log('SDK starter PASS: built documented source packages, repeatable ZIP and identical canonical manifest/source to examples, both languages installed, main Help shows declared signatures, actual panels and game commands produce 16 and [6,20].')
 }finally{await browser.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1})

