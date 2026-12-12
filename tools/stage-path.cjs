'use strict';
const path=require('node:path');
const i=process.argv.indexOf('--stage');
if(i>=0&&(!process.argv[i+1]||path.basename(process.argv[i+1])!=='index.html'))throw Error('Missing stage index.html');
module.exports=i<0?path.join(__dirname,'..','index.html'):path.resolve(process.argv[i+1]);
