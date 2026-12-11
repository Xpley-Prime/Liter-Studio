'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{buildAddon}=require('../desktop/addon-package.cjs'),version=require('../package.json').version;
async function make(lang,output){
 const dir=path.resolve(__dirname,'..','EXAMPLES','SDK_STARTER_'+lang),manifest=JSON.parse(await fs.readFile(path.join(dir,'manifest.json'),'utf8')),sources={};
 for(let [role,e] of Object.entries(manifest.entrypoints))sources[role]={language:e.language,code:(await fs.readFile(path.join(dir,e.path),'utf8')).replace(/\r\n?/g,'\n')};
 const bytes=await buildAddon({manifest,sources,assets:[]},version);await fs.writeFile(output,bytes);return bytes
}
module.exports={make};
if(require.main===module)Promise.all(['JS','LITER'].map(lang=>make(lang,path.resolve(__dirname,'..','EXAMPLES','SDK_STARTER_'+lang+'.teraddon')))).then(()=>console.log('SDK starters built')).catch(e=>{console.error(e);process.exitCode=1});

