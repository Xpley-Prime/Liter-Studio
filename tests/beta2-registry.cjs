'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {labels}=require('../tools/parameters.cjs');
const {version,commands,syntax}=require('../verification/command-registry.json');
const byName=new Map(commands.map(row=>[row.n,row.contract]));
test('Registry records every argument and separates syntax from callable functions',()=>{
 assert.equal(version,require('../package.json').version);
 assert.equal(byName.size,commands.length);
 assert.ok(syntax.length&&syntax.every(row=>!byName.has(row.n)));
 for(const {n,contract:c,d,s} of commands){
  assert.ok(c.returns&&c.version===version&&d.includes(c.returns)&&s.includes(n),n);
  assert.deepEqual(c.registered,['Studio','HTML'],n);
  for(const arg of c.parameters){
   assert.ok(arg.label&&(arg.type||arg.hint||arg.checkedAs||arg.observed?.length),n);
   if(Object.hasOwn(arg,'default')||arg.calculatedDefault)assert.equal(arg.optional,true,n);
  }
  for(const [index,value] of c.defaults||[])assert.deepEqual(c.parameters[index].default,value,n);
 }
});
test('Literal, derived, optional and platform-dependent signatures stay distinct',()=>{
 assert.deepEqual(labels('a,[b,c],"x,y",ф(1,2),z?)',0),['a','[b,c]','"x,y"','ф(1,2)','z?']);
 assert.throws(()=>labels('a,[b,c)',0),/Unclosed/);
 assert.equal(byName.get('случай').parameters[0].default,0);
 assert.equal(byName.get('прижать_к').parameters[3].default,100);
 assert.equal(byName.get('куб').parameters[5].calculatedDefault,'значение ширины');
 const lan=byName.get('сеть_локальные_комнаты');
 assert.match(lan.requires,/настольная/);
 assert.equal(lan.parameters[0].default,undefined);
 assert.match(lan.parameters[0].calculatedDefault,/настроек/);
 const [reason]=byName.get('гуи_отмени_перетаскивание').parameters;
 assert.equal(reason.label,'причина');
 assert.equal(reason.default,'cancel');
});
test('Compatibility observations agree with concrete result types',()=>{
 const map={число:'number',логика:'boolean',строка:'string',массив:'array',словарь:'object','объект сцены':'object'};
 const measured=commands.filter(r=>r.contract.observed);
 assert.equal(measured.length,225);
 for(const {n,contract:c} of measured){
  if(map[c.returns])assert.equal(c.observed.nativeResult,map[c.returns],n);
 }
});
