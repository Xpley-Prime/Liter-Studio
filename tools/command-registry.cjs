'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),ts=require('typescript');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..'),file=require('./stage-path.cjs');
const {registry}=require('../engine/command-registry.cjs');
const version=require('../package.json').version;
const manual={
 выбросить:{returns:'ошибка без возврата значения'},
 габариты_объекта:{returns:'словарь',example:'рамка=габариты_объекта(брус)'},
 контакт_коробок:{returns:'словарь или пусто',example:'кас=контакт_коробок(ящик,брус)'},
 прижать_к:{returns:'словарь или пусто',example:'путь=прижать_к(ящик,брус,[0,-1,0],6)'},
 бюджет_маршрутов:{returns:'число',example:'бюджет_маршрутов(3,10,0.5,2)'},
 случай:{returns:'число'},вектор2:{returns:'вектор2'},вектор3:{returns:'вектор3'},
 текст:{returns:'строка'},длина:{returns:'число'},
 ...Object.fromEntries('корень модуль округли вниз вверх мин макс степень'.split(' ').map(n=>[n,{returns:'число'}])),
 ...Object.fromEntries('куб стена пол цилиндр шар модель модель_в_единицах'.split(' ').map(n=>[n,{returns:'объект сцены'}]))
};
function literal(node){
 if(!node)return undefined;
 if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node))return node.text;
 if(ts.isNumericLiteral(node))return Number(node.text);
 if(node.kind===ts.SyntaxKind.TrueKeyword)return true;
 if(node.kind===ts.SyntaxKind.FalseKeyword)return false;
 if(node.kind===ts.SyntaxKind.NullKeyword)return null;
 if(ts.isPrefixUnaryExpression(node)&&node.operator===ts.SyntaxKind.MinusToken&&ts.isNumericLiteral(node.operand))return -Number(node.operand.text);
 if(ts.isArrayLiteralExpression(node)){
  const a=node.elements.map(literal);
  if(!a.includes(undefined))return a;
 }
 if(ts.isObjectLiteralExpression(node)&&!node.properties.length)return {};
}
function result(expr){
 if(!expr)return 'пусто';
 if(ts.isParenthesizedExpression(expr))return result(expr.expression);
 if(ts.isArrayLiteralExpression(expr))return 'массив';
 if(ts.isObjectLiteralExpression(expr))return 'словарь';
 const value=literal(expr);
 if(value!==undefined)return value===null?'пусто':({string:'строка',number:'число',boolean:'логика'})[typeof value];
 if(ts.isBinaryExpression(expr)&&['===','!==','==','!=','<','>','<=','>='].includes(expr.operatorToken.getText()))return 'логика';
 if(ts.isPrefixUnaryExpression(expr)&&expr.operator===ts.SyntaxKind.ExclamationToken)return 'логика';
}
function describe({name,source,owner}){
 const meta={owner};
 if(!source.includes('[native code]')){
  function parse(prefix,suffix){
   return ts.createSourceFile('command.js',prefix+source+suffix,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  }
  let tree=parse('const fn=(',');'),method=!!tree.parseDiagnostics.length;
  if(method)tree=parse('const fn={','};');
  assert.equal(tree.parseDiagnostics.length,0,name);
  const init=tree.statements[0].declarationList.declarations[0].initializer;
  const fn=method?init.properties[0]:init.expression;
  const defs=[],derived=[],checks={};
  function scan(node){
   if(ts.isFunctionLike(node))return;
   if(ts.isCallExpression(node)&&node.arguments.length&&ts.isIdentifier(node.arguments[0])){
    const i=fn.parameters.findIndex(p=>p.name.getText()===node.arguments[0].text);
    const validators=new Map([['num','число'],['obj','объект или имя'],['entity','объект, камера или имя'],['stdNumber52','число'],['stdString52','строка'],['point18','три координаты'],['terrain','ландшафт или имя']]);
    if(i>=0&&validators.has(node.expression.getText()))checks[i]=validators.get(node.expression.getText());
   }
   ts.forEachChild(node,scan);
  }
  scan(fn.body);
  if(Object.keys(checks).length)meta.checks=checks;
  for(const [i,p] of fn.parameters.entries()){
   if(p.dotDotDotToken)meta.restFrom=i;
   if(!p.initializer)continue;
   const val=literal(p.initializer);
   if(val!==undefined)defs.push([i,val]);
   else derived.push(i);
  }
  if(defs.length)meta.defaults=defs;
  if(derived.length)meta.calculatedDefaults=derived;
  if(!fn.asteriskToken&&!fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)){
   const values=[];
   function visit(node){
    if(ts.isFunctionLike(node))return;
    if(ts.isReturnStatement(node))values.push(result(node.expression));
    else ts.forEachChild(node,visit);
   }
   if(ts.isBlock(fn.body)){
    visit(fn.body);
    if(!values.length)values.push('пусто');
    else if(!ts.isReturnStatement(fn.body.statements.at(-1)))values.push(undefined);
   }else values.push(result(fn.body));
   if(values.every(Boolean))meta.returns=[...new Set(values)].join(' или ');
  }
 }
 if(['сеть_создай_сервер','сеть_останови_сервер','сеть_создай_комнату','сеть_локальные_комнаты'].includes(name))meta.requires='настольная версия';
 if(name.startsWith('яндекс_'))meta.requires='профиль Яндекс Игр для доступа к SDK';
 return {...meta,...manual[name]};
}
async function run(){
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.goto(pathToFileURL(file).href);
  if(errors.length)throw Error(errors.join(' / '));
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const {docs,commands,shown}=await page.evaluate(()=>{
   const api=runtimeBuiltins53(),rt=Liter.runtime(api);
   const commands=Object.entries(rt.globals).filter(([n,v])=>typeof v==='function'&&!n.startsWith('_'))
    .map(([name,v])=>({name,source:Function.prototype.toString.call(v),owner:v===engine.api[name]?'engine':v===api[name]?'bridge':'language'}));
   return {docs:rawDocs88(),commands,shown:allDocs17()};
  });
  const docNames=new Set(docs.map(x=>x.n));
  assert.equal(docNames.size,docs.length);
  for(const {name} of commands)assert.ok(docNames.has(name),name);
  for(const n of Object.keys(manual))assert.ok(commands.some(c=>c.name===n),n);
  const interfaces=Object.fromEntries(commands.map(r=>[r.name,describe(r)]));
  const examples=require('../engine/registry-examples.json');
  const probes=[];
  for(const [type,group] of Object.entries(examples))for(const [name,args] of Object.entries(group)){
   assert.ok(interfaces[name],name);
   const example='значение='+name+'('+args+')';
   probes.push({name,example,type});Object.assign(interfaces[name],{returns:type,example});
  }
  const bad=await page.evaluate(probes=>{
   const errors=[],api=runtimeBuiltins53();
   for(const {name,example,type} of probes){
    const rt=Liter.runtime(api);
    try{
     rt.start(Liter.compile(example));
     const value=rt.globals.значение;
     const actual=Array.isArray(value)?'массив':value===null?'пусто':({string:'строка',number:'число',boolean:'логика',object:'словарь'})[typeof value];
     if(actual!==type||typeof value==='number'&&!Number.isFinite(value))errors.push([name,actual]);
    }catch(e){errors.push([name,e.message.slice(0,80)])}
    finally{rt.dispose()}
   }
   return errors;
  },probes);
  if(bad.length)throw Error(JSON.stringify(bad));
  // Observations from the archived compatibility suite are distinct from
  // a guaranteed return type. Never infer a type from a single invocation.
  const observed=require('../verification/compat09-dev90.json');
  assert.equal(observed.commands.length,231);
  for(const entry of observed.commands){
   assert.ok(entry.smoke&&entry.actual===entry.expected,entry.name);
   if(entry.invocations){
    assert.ok(interfaces[entry.name],entry.name);
    interfaces[entry.name].observed={build:observed.version,nativeResult:entry.actual,arguments:entry.arguments};
   }
  }
  const reviewed=require('../engine/return-contracts.json');
  for(const name of Object.keys(reviewed))assert.ok(interfaces[name],name);
  for(const doc of docs){
   const meta=interfaces[doc.n];if(!meta)continue;
   if(reviewed[doc.n]){meta.returns=reviewed[doc.n];meta.returnSource='review'}
   else meta.returnSource=meta.example?'example':manual[doc.n]?'review':'syntax';
   assert.ok(meta.returns,doc.n);
   require('./parameters.cjs').describe(doc,meta);
  }
  for(const [name,contract] of Object.entries(interfaces)){
   contract.registered=['Studio','HTML'];
   if(['сеть_исключи_игрока','сеть_пароль_комнаты','сеть_доступ_комнаты'].includes(name))contract.requires='хост открытой комнаты';
   if(name==='сеть_войди_в_комнату')contract.requires='включённый режим Host & Play. Для поиска по коду нужен настольный клиент';
   if(name==='http_запрос')contract.requires='разрешение на HTTP и разрешённый адрес';
   if(name.startsWith('ws_'))contract.requires='разрешение на WebSocket';
   if(name==='файл_прочитай'||name==='файл_сохрани')contract.requires='разрешение на операцию с выбранным файлом';
  }
  const rows=registry(docs,interfaces,version);
  const generated=rows.filter(r=>r.category==='command');
  assert.equal(generated.length,commands.length);
  for(const row of generated){
   const meta=row.contract;
   assert.ok(meta.version===version&&meta.returns&&meta.owner,row.n);
   for(const p of meta.parameters){
    assert.ok(p.label&&(p.hint||p.checkedAs||p.type||p.observed?.length),row.n+' / '+p.label);
    const kind=({число:'number',логика:'boolean',строка:'string'})[p.hint];
    if(kind&&p.default!=null)assert.equal(typeof p.default,kind,row.n+' / '+p.label);
   }
  }
  const start='/* LITER_REGISTRY_BEGIN */',end='/* LITER_REGISTRY_END */';
  const html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  const i=html.indexOf(start),j=html.indexOf(end);
  assert.ok(i>0&&j>i);
  const src=registry.toString().replace(/\r\n/g,'\n');
  const body='const registry88='+src+';\nconst contracts88='+JSON.stringify(interfaces).replaceAll('<','\\u003c')+';';
  const next=html.slice(0,i+start.length)+'\n'+body+'\n'+html.slice(j);
  const output=process.argv.includes('--stage')?path.join(path.dirname(file),'command-registry.json'):path.join(root,'verification','command-registry.json');
  const data=JSON.stringify({version,argumentIndexBase:0,commands:generated,syntax:rows.filter(r=>r.category==='syntax')},null,2)+'\n';
  if(process.argv.includes('--check')){
   assert.ok(next===html,'Registry differs from runtime. Run node tools/command-registry.cjs');
   assert.ok(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n')===data,'Registry JSON mismatch');
   assert.deepEqual(shown,rows);
   const completion=await page.evaluate(()=>intelligenceOptions17().docs.filter(d=>d.category==='command'));
   assert.deepEqual(completion,generated);
   const gameSource=await page.evaluate(()=>{load('меню(да)','registry.ter');return gameHTML()});
   const game=await browser.newPage();
   await game.route('https://liter.invalid/**',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:gameSource}));
   await game.goto('https://liter.invalid/index.html');
   await game.locator('#gameStart').click();
   await game.waitForFunction(()=>typeof running!=='undefined'&&running);
   const exported=await game.evaluate(()=>Object.entries(rt.globals).filter(([n,v])=>typeof v==='function'&&!n.startsWith('_')).map(([n])=>n).sort());
   assert.deepEqual(exported,commands.map(c=>c.name).sort());
   await game.close();
   const wiki=await page.evaluate(()=>{
    document.getElementById('search').value='бюджет_маршрутов';wikiRender();
    return {text:document.getElementById('commands').textContent,signature:intelligenceOptions17().docs.find(d=>d.n==='бюджет_маршрутов')?.s};
   });
   assert.ok(wiki.text.includes('значение=бюджет_маршрутов(3,10,0.5,2)')&&wiki.text.includes('№1 = 8')&&wiki.text.includes(wiki.signature),'IDE and reference metadata disagree');
  }else{fs.writeFileSync(file,next);fs.writeFileSync(output,data)}
  console.log(version,probes.length,'executed examples',commands.length,'commands',generated.filter(r=>r.contract.returns).length,'results',generated.filter(r=>r.contract.defaults).length,'with literal defaults');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,320),e.stack?.split('\n').slice(-2));process.exitCode=1});
