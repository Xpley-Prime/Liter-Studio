'use strict';
const fs=require('node:fs'),path=require('node:path');
const esbuild=require('esbuild');
const root=path.resolve(__dirname,'..'),file=path.join(root,'index.html');
const start='const Liter=(()=>{',end="if(typeof module!=='undefined')module.exports=Liter;";
const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const a=html.indexOf(start),b=html.indexOf(end,a);
if(a<0||b<=a)throw Error('Missing language bundle boundaries');
const built=esbuild.buildSync({
 absWorkingDir:root,entryPoints:['language/index.cjs'],bundle:true,
 platform:'browser',format:'iife',globalName:'Liter',charset:'utf8',
 target:'es2022',write:false,legalComments:'none',keepNames:true
}).outputFiles[0].text.replace(/\r\n/g,'\n');
const bundle=built.replace(/^"use strict";\n/,'').replace(/^var Liter = \(\(\) => \{/m,start);
if(!bundle.startsWith(start)||bundle.includes(end)||/<\/script/i.test(bundle))throw Error('Invalid standalone wrapper');
const next=html.slice(0,a)+bundle+html.slice(b);
if(process.argv.includes('--check')){
 if(next!==html)throw Error('Language sources changed. Run node tools/embed-language.cjs');
}else if(next!==html)fs.writeFileSync(file,next);
console.log('Liter standalone language bundle verified:',Buffer.byteLength(bundle),'bytes');
