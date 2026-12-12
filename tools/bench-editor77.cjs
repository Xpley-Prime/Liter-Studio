'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{
 const pagePath=path.resolve(process.argv[3]||'index.html');
 const src=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')).scripts[0].parts[0].text:Array.from({length:5000},(_,i)=>'х'+i+'=синус('+i+')').join('\n');
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900}});await p.goto(pathToFileURL(pagePath).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const proof=await p.evaluate(src=>{
   const text=src+'\nответ=синус(123)',cursor=text.length-1,opts=intelligenceOptions17();
   const time=fn=>{const t=performance.now();const value=fn();return {ms:Math.round((performance.now()-t)*10)/10,value}};
   const signature=()=>time(()=>LiterIntelligence17.signature(text,cursor,opts)?.signature);
   const completion=()=>time(()=>LiterIntelligence17.complete(text,cursor-5,opts).items.some(x=>x.n==='синус'));
   return {lines:src.split('\n').length,chars:src.length,signature:signature(),completion:completion(),warmSignature:signature(),warmCompletion:completion()}
  },src);
  console.log(JSON.stringify(proof));
  if(!proof.completion.value||!proof.signature.value)throw Error('Missing editor result')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
