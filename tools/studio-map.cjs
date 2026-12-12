'use strict';
// A standard v3 line map for the handwritten JS fragments inside the HTML.
// Leave minified esbuild code unmapped rather than attributing it to the UI.
function encode(n){
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 let value=n<0?-2*n+1:2*n,result='';
 do{
  const bits=value%32;
  value=Math.floor(value/32);
  result+=chars[bits+(value?32:0)];
 }while(value);
 return result;
}
module.exports=segments=>{
 const sources=[...new Set(segments.map(s=>s.source))],lines=[];
 let previousFile=0,previousLine=0;
 for(const {source,start,end,original,column} of segments){
  const index=sources.indexOf(source);
  for(let n=start;n<=end;n++){
   const line=original+n-start-1;
   if(lines[n-1]||column<0)throw Error('Overlapping or invalid segment in '+source);
   lines[n-1]=[n===start?column:0,index-previousFile,line-previousLine,0].map(encode).join('');
   previousFile=index;previousLine=line;
  }
 }
 return JSON.stringify({version:3,file:'../index.html',sourceRoot:'../',sources,names:[],mappings:lines.join(';')})+'\n';
};
