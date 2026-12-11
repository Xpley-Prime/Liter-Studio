'use strict';
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'..'),file=path.join(root,'index.html'),start='/* LITER_ARCHIVE_BEGIN */',end='/* LITER_ARCHIVE_END */';
const bundle=esbuild.buildSync({entryPoints:[path.join(root,'engine/capability-archive.cjs')],bundle:true,platform:'browser',format:'iife',globalName:'LiterArchive',minify:true,write:false,legalComments:'none'}).outputFiles[0].text.trim();
let html=fs.readFileSync(file,'utf8');if(html.includes(start)){const a=html.indexOf(start)+start.length,b=html.indexOf(end,a);if(b<0)throw Error('Missing end marker');html=html.slice(0,a)+'\n'+bundle+'\n'+html.slice(b)}
else{const i=html.indexOf('const Liter=(()=>{'),tag=html.lastIndexOf('<script',i);if(tag<0)throw Error('Missing runtime script');html=html.slice(0,tag)+'<script>'+start+'\n'+bundle+'\n'+end+'</script>\n'+html.slice(tag)}
fs.writeFileSync(file,html,'utf8');console.log('Safe ZIP and crypto embedded: '+bundle.length+' bytes');
