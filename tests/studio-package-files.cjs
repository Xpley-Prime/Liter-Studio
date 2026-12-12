'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const project=require('../package.json');
function verifyStudioFiles(executable){
 const root=path.resolve(__dirname,'..');
 const {metafile}=require('esbuild').buildSync({absWorkingDir:root,entryPoints:[project.main,'desktop/preload.cjs','desktop/room-preload.cjs'],bundle:true,metafile:true,outdir:'inspect',write:false,platform:'node',packages:'external'});
 const files=Object.keys(metafile.inputs).concat(['index.html','package.json']);
 const listed=project.build.files;
 assert.deepEqual(files.filter(file=>!listed.includes(file)&&!(listed.includes('desktop/*.cjs')&&/^desktop\/[^/]+\.cjs$/.test(file))),[],'missing runtime modules in package.json build.files');
 if(executable){
  const archive=path.join(path.dirname(executable),'resources','app.asar');
  const packaged=new Set(require('@electron/asar').listPackage(archive).map(file=>file.replaceAll('\\','/').replace(/^\//,'')));
  assert.deepEqual(files.filter(file=>!packaged.has(file)),[],'missing runtime modules in app.asar');
 }
 return files.length;
}
module.exports=verifyStudioFiles;
