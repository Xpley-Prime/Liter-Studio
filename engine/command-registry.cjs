'use strict';
// Consume the same document rows as the runtime and IntelliSense. Templates
// are intentionally kept separate from functions callable by a script.
function registry(rows,interfaces,version){
 return rows.map(row=>{
  const meta=Object.hasOwn(interfaces,row.n)?interfaces[row.n]:row.contract;
  if(!meta)return {...row,category:row.kind==='namespace'?'namespace':'syntax'};
  const contract={...meta,version};
  if(meta.owner==='addon'&&meta.parameters){
   contract.parameters=meta.parameters.map(p=>({...p,label:p.name}));
   contract.defaults=meta.parameters.flatMap((p,i)=>Object.hasOwn(p,'default')?[[i,p.default]]:[]);
  }
  const tags=[];
  const literal=value=>value===true?'да':value===false?'нет':value===null?'пусто':JSON.stringify(value);
  const defs=contract.defaults||[];
  if(defs.length)tags.push('По умолчанию '+defs.map(([i,v])=>'№'+(i+1)+' = '+literal(v)).join(', ')+'.');
  if(contract.calculatedDefaults)tags.push('По умолчанию '+contract.calculatedDefaults.map(i=>'№'+(i+1)+' — '+contract.parameters[i].calculatedDefault).join(', ')+'.');
  if(contract.returns)tags.push('Результат — '+contract.returns+'.');
  if(contract.requires)tags.push('Требуется '+contract.requires+'.');
  return {...row,contract,category:'command',d:[row.d,...tags].join(' ')};
 });
}
module.exports={registry};
