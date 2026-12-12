'use strict';
// Consume the same document rows as the runtime and IntelliSense. Templates
// are intentionally kept separate from functions callable by a script.
function registry(rows,interfaces,version){
 return rows.map(row=>{
  const meta=Object.hasOwn(interfaces,row.n)?interfaces[row.n]:row.contract;
  if(!meta)return {...row,category:row.kind==='namespace'?'namespace':'syntax'};
  const contract={...meta,version};
  const tags=[];
  const literal=value=>value===true?'да':value===false?'нет':value===null?'пусто':JSON.stringify(value);
  const defs=contract.defaults||[];
  if(defs.length)tags.push('По умолчанию '+defs.map(([i,v])=>'№'+(i+1)+' = '+literal(v)).join(', ')+'.');
  if(contract.calculatedDefaults)tags.push('Вычисляемые значения по умолчанию для параметров '+contract.calculatedDefaults.map(i=>'№'+(i+1)).join(', ')+'.');
  if(contract.returns)tags.push('Результат — '+contract.returns+'.');
  if(contract.requires)tags.push('Требуется '+contract.requires+'.');
  return {...row,contract,category:'command',d:[row.d,...tags].join(' ')};
 });
}
module.exports={registry};
