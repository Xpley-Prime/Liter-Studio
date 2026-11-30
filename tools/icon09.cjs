const fs=require('node:fs'),zlib=require('node:zlib');
const w=256,h=256,rows=Buffer.alloc(h*(1+w*4)),poly=[[10,49],[26,13],[40,13],[55,49],[43,49],[32,23],[21,49]];
function inside(x,y){let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)v=!v}return v}
for(let y=0;y<h;y++)for(let x=0;x<w;x++){let px=(x+.5)/4,py=(y+.5)/4,i=y*(1+w*4)+1+x*4,c=[23,44,32,255];let rx=Math.max(0,10-px,px-54),ry=Math.max(0,10-py,py-54);if(px<2||px>62||py<2||py>62||Math.hypot(rx,ry)>8)c=[0,0,0,0];if(inside(px,py))c=[165,220,142,255];if(px>=26&&px<38&&py>=49&&py<55)c=[92,158,114,255];rows.set(c,i)}
function crc(b){let c=0xffffffff;for(let x of b){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){let t=Buffer.from(type),len=Buffer.alloc(4),end=Buffer.alloc(4);len.writeUInt32BE(data.length);end.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([len,t,data,end])}
let head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;fs.mkdirSync('build',{recursive:true});fs.writeFileSync('build/icon.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]));console.log('Liter Studio icon generated');
