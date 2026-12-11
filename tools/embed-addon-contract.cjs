'use strict';
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'..'),file=path.join(root,'index.html'),start='/* LITER_ADDON_CONTRACT_BEGIN */',end='/* LITER_ADDON_CONTRACT_END */';
const bundle=esbuild.buildSync({entryPoints:[path.join(root,'engine/addon-contract.cjs')],bundle:true,platform:'browser',format:'iife',globalName:'LiterAddonContract',minify:true,write:false,legalComments:'none'}).outputFiles[0].text.trim();
let html=fs.readFileSync(file,'utf8');if(html.includes(start)){const a=html.indexOf(start)+start.length,b=html.indexOf(end,a);if(b<0)throw Error('Missing end marker');html=html.slice(0,a)+'\n'+bundle+'\n'+html.slice(b)}
else{const i=html.indexOf('const Liter=(()=>{'),tag=html.lastIndexOf('<script',i);if(tag<0)throw Error('Missing runtime script');html=html.slice(0,tag)+'<script>'+start+'\n'+bundle+'\n'+end+'</script>\n'+html.slice(tag)}
fs.writeFileSync(file,html,'utf8');console.log('Addon contract embedded: '+bundle.length+' bytes');
