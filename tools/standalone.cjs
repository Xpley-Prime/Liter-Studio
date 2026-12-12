'use strict';
// Reconstruct the one-file distribution in isolation. Never evaluate code
// from opened projects or rely on an existing index.html for the build.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),version=require('../package.json').version;
const dev=version.match(/\.dev\.(\d+)$/)?.[1];
if(!dev)throw Error('Expected development build version');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const stage=fs.mkdtempSync(path.join(os.tmpdir(),'liter-standalone-'));
const file=path.join(stage,'index.html');
const run=tool=>execFileSync(process.execPath,[path.join(__dirname,tool),'--stage',file],{cwd:root,stdio:['ignore','pipe','inherit'],timeout:120000});
try{
 const seen=new Set(),parts=[];
 const source=read(path.join(root,'studio/shell.html')).replaceAll('__LITER_DEV__',dev)
  .replace('__LITER_LESSONS__',()=>require('./lessons.cjs').lessons())
  .replace(/\/\* @studio ([a-z0-9-]+\.js) \*\//g,(_,name)=>{
   if(seen.has(name))throw Error('Duplicate script '+name);
   seen.add(name);
   const body=read(path.join(root,'studio',name)).replace(/\n$/,'').replaceAll('__LITER_BUILD__',version);
   if(/<\/script\s*>/i.test(body))throw Error('Unexpected closing tag in '+name);
   parts.push({name,body});
   return body;
  }).replace('/* LITER_REGISTRY_BEGIN */','/* LITER_REGISTRY_BEGIN */\nconst registry88=rows=>rows,contracts88={};');
 if(!parts.length||source.includes('/* @studio '))throw Error('Incomplete template');
 fs.writeFileSync(file,source);
 run('build-rigid.cjs');
 for(const name of fs.readdirSync(__dirname).filter(n=>/^embed-[\w-]+\.cjs$/.test(n)).sort())run(name);
 run('command-registry.cjs');
 const html=read(file),commands=read(path.join(stage,'command-registry.json'));
 // Map each source segment on both sides of generated bundles. Useful
 // for locating a browser stack position without shipping extra scripts.
 const line=(s,i)=>s.slice(0,i).split('\n').length;
 const segments=[];
 let cursor=0;
 for(const {name,body} of parts){
  let offset=0;
  for(const chunk of body.split(/\/\* LITER_\w+_BEGIN \*\/\n\/\* LITER_\w+_END \*\//)){
   if(!chunk)continue;
   const at=html.indexOf(chunk,cursor),from=body.indexOf(chunk,offset);
   if(at<0||from<0)throw Error('Unable to map '+name);
   const first=chunk.startsWith('\n')?1:0;
   segments.push({source:'studio/'+name,start:line(html,at+first),end:line(html,at+chunk.length-1),
    original:line(body,from+first),column:first?0:at-html.lastIndexOf('\n',at-1)-1});
   cursor=at+chunk.length;offset=from+chunk.length;
  }
 }
 const hash=crypto.createHash('sha256').update(html).digest('hex');
 const report=JSON.stringify({version,sha256LF:hash,segments},null,2)+'\n';
 const products={'index.html':html,'verification/command-registry.json':commands,'verification/studio-lines.json':report,'verification/studio.js.map':require('./studio-map.cjs')(segments)};
 if(process.argv.includes('--check')){
  for(const [name,content] of Object.entries(products)){
   if(read(path.join(root,name))!==content)throw Error(name+' differs from source. Run npm run build:studio');
  }
 }else{
  fs.mkdirSync(path.join(root,'verification'),{recursive:true});
  for(const [name,content] of Object.entries(products)){
   const dest=path.join(root,name);
   if(!fs.existsSync(dest)||read(dest)!==content)fs.writeFileSync(dest,content);
  }
 }
 console.log('Standalone',version,parts.length,'source files and embedded runtime modules',hash);
}finally{
 // Only these two generated files can belong to this staging directory.
 for(const target of [file,path.join(stage,'command-registry.json')])if(fs.existsSync(target))fs.unlinkSync(target);
 fs.rmdirSync(stage);
}
