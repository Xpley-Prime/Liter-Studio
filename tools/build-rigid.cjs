const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
process.chdir(path.resolve(__dirname,'..'));
const result=esbuild.buildSync({entryPoints:['engine/rigid-simulation.mjs'],bundle:true,format:'iife',globalName:'LiterRigid',platform:'browser',target:'es2022',minify:true,write:false});
const license=fs.readFileSync('node_modules/cannon-es/LICENSE','utf8').trim();
const bundle='<script id="liter-rigid-runtime">\n'+license+'\n'+result.outputFiles[0].text.trimEnd()+'\n</script>';
const file=require('./stage-path.cjs'),old=fs.readFileSync(file,'utf8');
const start=old.indexOf('<script id="liter-rigid-runtime">');
let next;
if(start<0){const i=old.indexOf('<script>');if(i<0)throw Error('Script marker missing');next=old.slice(0,i)+bundle+'\n'+old.slice(i)}
else{const end=old.indexOf('</script>',start);next=old.slice(0,start)+bundle+old.slice(end+9)}
if(process.argv.includes('--check')){if(next.replaceAll('\r\n','\n')!==old.replaceAll('\r\n','\n'))throw Error('Rebuild embedded physics runtime')}
else fs.writeFileSync(file,next);
