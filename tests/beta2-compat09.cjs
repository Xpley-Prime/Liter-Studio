'use strict';
const fs=require('node:fs/promises'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{
 const {api,projects,archiveSHA256}=JSON.parse(await fs.readFile(process.argv[2],'utf8'));
 assert.equal(api.source_commit,'fcb64bf331f96480aa83f1f0ed2ca212ca951a39');
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 const report={version:require('../package.json').version,archiveSHA256,source:api.source_commit,scope:'Reference command examples in actual Studio browser runtime with CPU canvas and 6 x 50 ms steps. Function results observed before conversion to Liter values. 15 unmodified examples started via Play and sampled, not walkthroughs.',commands:[],games:[],pageErrors:[]};
 try{
  const p=await b.newPage({viewport:{width:1480,height:910}});p.on('pageerror',err=>report.pageErrors.push(err.message));p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(q=>restoreProject(q),projects['fixture/fixture.terproj']);
  report.commands=await p.evaluate(({commands,common_fixture})=>{
   const results=[];
   for(const c of commands){
    const row={name:c.name,expected:c.verification.return_probe.kind,invocations:0};
    const kind=v=>v===null?'null':Array.isArray(v)?'array':v instanceof Map?'Map (internal)':typeof v;
    let r;
    try{
     engine.reset();r=Liter.runtime(runtimeBuiltins53(),{filename:'compat.ter',validateMember:engine.validateMember,onError:e=>{throw e}});
     let probing=false;r.globals.метка_теста_09=()=>{probing=true};const original=r.globals[c.name];
     if(c.kind==='runtime_function'){
      if(typeof original!=='function')throw Error('Missing function '+c.name);
      r.globals[c.name]=(...args)=>{const v=original(...args);if(probing){row.invocations++;row.actual=kind(v);
       row.arguments??=[];
       for(const [index,arg] of args.entries()){
        const types=row.arguments[index]??=[];
        const type=arg?.__вектор10?'vector'+arg.__вектор10:kind(arg);
        if(!types.includes(type))types.push(type);
       }}return v}
     }else row.actual='statement (not a value)';
     const setup=c.example_setup==='common_fixture'?common_fixture:c.example_setup;
     r.start(Liter.compile(setup+'\nметка_теста_09()\n'+c.example,'compat.ter'));
     for(let i=0;i<6;i++){engine.update(.05);r.frame(.05);engine.endInputFrame()}
     engine.render();
     row.smoke=c.kind==='special_statement'||row.invocations>0;
    }catch(e){row.error=e.message;row.smoke=false}finally{r?.dispose();engine.stopAudio()}
    results.push(row)
   }
   return results
  },{commands:api.commands.map(({name,kind,example_setup,example,verification})=>({name,kind,example_setup,example,verification})),common_fixture:api.common_fixture});
  const failed=report.commands.filter(x=>!x.smoke),diff=report.commands.filter(x=>x.smoke&&x.actual!==x.expected);
  console.log('Command failures',failed.length,failed.slice(0,4),'return changes',diff.length,diff.slice(0,6));
  for(const [name,q] of Object.entries(projects)){
   if(!name.startsWith('projects/'))continue;
   try{
    await p.evaluate(q=>restoreProject(q),q);await p.locator('#run').click();await p.waitForTimeout(330);
    const proof=await p.evaluate(()=>({running,objects:engine.count,errors:$('log').innerText.split('\n').filter(l=>l.startsWith('Ошибка')).slice(-3)}));
    report.games.push({name,...proof});
    if(proof.running)await p.locator('#stop').click()
   }catch(e){report.games.push({name,error:e.message.slice(0,200)})}
  }
  const bad=report.games.filter(v=>!v.running||v.errors.length);
  console.log('Examples',report.games.length,'failed',bad,report.pageErrors.slice(0,3));
  assert.equal(report.commands.length,231);assert.equal(report.games.length,15);assert.equal(failed.length,0);assert.equal(bad.length,0);assert.equal(diff.length,0);assert.equal(report.commands.filter(c=>c.invocations).length,225);assert.deepEqual(report.pageErrors,[]);
 }finally{await b.close();await fs.writeFile(process.argv[3],JSON.stringify(report,null,2)+'\n')}
})().catch(err=>{console.error(err);process.exitCode=1});
