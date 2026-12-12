'use strict';
const MODES=Object.freeze(['dedicated','host','lan']),DEFAULT=Object.freeze({enabled:true,modes:MODES,maxPlayers:32,tickHz:20,snapshotHz:20,resumeMs:30000,connectTimeoutMs:8000,discovery:true,discoveryTimeoutMs:900,diagnostics:false});
function normalize(raw={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||![Object.prototype,null].includes(Object.getPrototypeOf(raw)))throw Error('Мультиплеер: настройки должны быть словарём');
 for(let k of Object.keys(raw))if(!Object.hasOwn(DEFAULT,k)||!Object.hasOwn(Object.getOwnPropertyDescriptor(raw,k),'value'))throw Error('Мультиплеер: неизвестное поле '+k);
 const r={...DEFAULT,...raw};if(!Object.hasOwn(raw,'snapshotHz'))r.snapshotHz=Math.min(DEFAULT.snapshotHz,r.tickHz);for(let k of ['enabled','discovery','diagnostics'])if(typeof r[k]!=='boolean')throw Error('Мультиплеер: '+k+' да/нет');
 if(!Array.isArray(r.modes)||r.modes.length>MODES.length||r.modes.some(v=>!MODES.includes(v))||new Set(r.modes).size!==r.modes.length)throw Error('Мультиплеер: неизвестные/повторные режимы');
 const integer=(k,min,max)=>{if(!Number.isInteger(r[k])||r[k]<min||r[k]>max)throw Error('Мультиплеер: '+k+' '+min+'..'+max)};
 integer('maxPlayers',2,32);integer('tickHz',10,60);integer('snapshotHz',5,r.tickHz);integer('resumeMs',1000,120000);integer('connectTimeoutMs',1000,20000);integer('discoveryTimeoutMs',200,3000);
 return {...r,modes:r.modes.slice()}
}
module.exports={normalize,MODES};
