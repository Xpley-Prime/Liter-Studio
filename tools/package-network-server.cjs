'use strict';
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist','network-server');
fs.mkdirSync(out,{recursive:true});
esbuild.buildSync({entryPoints:[path.join(root,'server','liter-server.cjs')],bundle:true,platform:'node',target:'node20',format:'cjs',external:['bufferutil','utf-8-validate'],legalComments:'inline',outfile:path.join(out,'liter-server.cjs')});
for(let n of ['network-arena.json','README.md'])fs.copyFileSync(path.join(root,'server',n),path.join(out,n));
fs.copyFileSync(path.join(root,'node_modules','ws','LICENSE'),path.join(out,'ws-LICENSE.txt'));
console.log('Dedicated server: '+path.join(out,'liter-server.cjs'));

