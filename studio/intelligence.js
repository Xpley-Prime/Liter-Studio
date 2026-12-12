'use strict';
// Static editor index: never runs project code or reads runtime globals.
const LiterIntelligence17=(()=>{
 const id='[\\p{L}_][\\p{L}\\p{N}_]*',chain=new RegExp('('+id+'(?:\\.'+id+')*)$','u');
 const type=t=>t?t.type+(t.element?'<'+type(t.element)+'>':'')+(t.nullable?'?':''):'';
 function modulePath36(request,from){if(!request||/[\\:\0]/.test(request)||request[0]==='/')return null;let parts=request.startsWith('.')?from.split('/').slice(0,-1):[];for(let p of request.split('/')){if(!p||p==='.')continue;if(p==='..'){if(!parts.length)return null;parts.pop()}else parts.push(p)}return parts.join('/')}
 const editorParse77=new Map();let parsedChars77=0;
 function indexAst77(source,file){
  const cached=editorParse77.get(file);
  if(cached?.source===source)return cached.ast;
  const ast=Liter.compile(source,file);
  if(source.length<=250000){
   if(cached){editorParse77.delete(file);parsedChars77-=cached.source.length}
   while(editorParse77.size>=16||parsedChars77+source.length>500000){
    const [key,old]=editorParse77.entries().next().value;
    editorParse77.delete(key);parsedChars77-=old.source.length
   }
   editorParse77.set(file,{source,ast});parsedChars77+=source.length
  }
  return ast
 }
 function model(source,file,modules,docs,cursor){
  const builtins=new Map(docs.map(x=>[x.n,{...x,kind:x.kind||'api',...(Array.isArray(x.members)?{members:new Map(x.members.map(m=>[m.n,m]))}:{})}])),cache=new Map(),diagnostics=[];
  const lookup=(scope,name)=>{for(let s=scope;s;s=s.parent)if(s.symbols.has(name))return s.symbols.get(name)};
  const resolve=(expr,scope)=>{if(!expr)return null;if(expr[0]==='var')return lookup(scope,expr[1]);if(expr[0]==='get'&&expr[2]?.[0]==='lit')return resolve(expr[1],scope)?.members?.get(expr[2][1]);if(expr[0]==='call'){let f=resolve(expr[1],scope);if(f?.kind==='class')return {kind:'instance',members:f.instance};if(f?.resultMembers)return {kind:'instance',members:new Map(f.resultMembers.map(n=>[n,{n,s:n,kind:'field'}]))};return null}if(expr[0]==='dict')return {kind:'dictionary',members:new Map(expr[1].map(([n,v])=>[n,{...resolve(v,scope),n,s:n,kind:'field'}]))};return null};
  function parse(text,name,editable){try{return indexAst77(text,name)}catch(e){diagnostics.push({file:name,line:Number(e.message.match(/^Строка (\d+):/)?.[1]||1),message:e.message});if(!editable)return [];let lines=text.split('\n'),line=text.slice(0,cursor).split('\n').length;lines[line-1]='';let recovered=lines.join('\n');for(let i=0;i<16;i++){try{return Liter.compile(recovered,name)}catch(next){if(!/Нет «конец»/.test(next.message))break;recovered+='\nконец'}}return []}}
  function load(text,name,editable=false){if(cache.size>=128||text.length>250000){diagnostics.push({file:name,line:1,message:'Индекс редактора: превышен предел размера/числа модулей'});return {root:{symbols:new Map(),children:[]},exports:new Map()}}if(cache.has(name))return cache.get(name);let root={symbols:new Map(),parent:{symbols:builtins},start:1,end:Infinity,children:[]},result={root,exports:new Map()};cache.set(name,result);const ast=parse(text,name,editable),exports=new Set();
   function walk(nodes,scope){for(let n of nodes){let value=resolve(n.a,scope),symbol=null,key=n.name||(n.w==='set'&&n.target[0]==='var'?n.target[1]:null);const location={file:name,line:n.l};
    if(n.w==='импорт'||n.w==='из'){let target=modulePath36(n.path,name),content=modules.get(target);if(typeof content!=='string'){diagnostics.push({...location,message:'Нет модуля проекта: '+n.path});continue}let imported=load(content,target);if(n.w==='импорт')scope.symbols.set(n.alias,{n:n.alias,s:n.alias,kind:'module',members:imported.exports,...location});else for(let item of n.names){let original=imported.exports.get(item.name);if(original)scope.symbols.set(item.alias,{...original,n:item.alias});else diagnostics.push({...location,message:'Модуль не экспортирует: '+item.name})}continue}
    if(n.w==='свойство'){symbol={n:key,s:key,kind:'property',...location};scope.symbols.set(key,symbol);let local={symbols:new Map(),parent:scope,start:n.l,end:n.end,children:[]};scope.children.push(local);for(let p of n.params)local.symbols.set(p.name,{n:p.name,s:p.name,kind:'parameter',...location});walk(n.b,local)}else if(n.w==='функция'){let params=n.params.map(p=>(type(p.type)?type(p.type)+' ':'')+p.name+(p.def?' = …':''));symbol={n:key,kind:'function',s:key+'('+params.join(', ')+')'+(n.returns?': '+type(n.returns):''),params,...location};scope.symbols.set(key,symbol);let local={symbols:new Map(),parent:scope,start:n.l,end:n.end,children:[]};scope.children.push(local);for(let p of n.params)local.symbols.set(p.name,{n:p.name,s:p.name+(p.type?': '+type(p.type):''),kind:'parameter',...location});walk(n.b,local)}
    else if(n.w==='класс'||n.w==='пространство'){let base=n.base?lookup(scope,n.base):null,local={symbols:new Map(n.w==='класс'?base?.instance:[]),parent:scope,start:n.l,end:n.end,children:[]};symbol={n:key,s:key,kind:n.w==='класс'?'class':'namespace',members:new Map(base?.members),instance:local.symbols,...location};scope.symbols.set(key,symbol);scope.children.push(local);if(n.w==='класс')local.symbols.set('сам',{n:'сам',kind:'instance',members:local.symbols});walk(n.b,local);if(n.w==='пространство')symbol.members=local.symbols;else{symbol.instance=new Map(base?.instance);for(let member of n.b){let k=member.name||member.target?.[1];if(!member.private38&&k)(member.static?symbol.members:symbol.instance).set(k,local.symbols.get(k))}}}
    else if(n.w==='multi33'){
     const rhs=n.values.map(expr=>resolve(expr,scope));
     n.targets.forEach((target,i)=>{if(target[0]==='var'){const n=target[1];scope.symbols.set(n,{...rhs[i],n,s:n,kind:rhs[i]?.kind||'variable',...location})}});
    }
    else if(n.w==='перечисление'&&n.a?.[0]==='array'){symbol={n:key,s:key,kind:'enum',members:new Map(n.a[1].filter(x=>x[0]==='lit'&&typeof x[1]==='string').map(x=>[x[1],{n:x[1],s:x[1],kind:'field',...location}])),...location};scope.symbols.set(key,symbol)}else if(key&&['set','typed10','константа','локально','глобально','перечисление'].includes(n.w)){symbol={...value,n:key,s:key+(n.type?': '+type(n.type):''),kind:value?.kind||'variable',...location};scope.symbols.set(key,symbol)}
    else {if(n.b)walk(n.b,scope);if(n.c)walk(n.c,scope);if(n.cleanup35)walk(n.cleanup35,scope)}
    if(scope===root){if(n.exported&&key)exports.add(key);if(n.w==='export17')exports.add(n.name)}
   }}
   walk(ast,root);for(let k of exports)if(root.symbols.has(k))result.exports.set(k,root.symbols.get(k));return result;
  }
  if(source.length>250000)return {scope:{symbols:new Map(),parent:{symbols:builtins}},lookup,diagnostics:[{file,line:1,message:'Индекс редактора: файл больше 250 000 символов'}]};
  let result=load(source,file,true),line=source.slice(0,cursor).split('\n').length;
  function at(scope){for(let child of scope.children)if(line>child.start&&line<child.end)return at(child);return scope}
  return {scope:at(result.root),lookup,diagnostics};
 }
 function context(text){
  // Track delimiters in one pass. Only open calls can supply a signature.
  const stack=[];let quote=null,quoteStart=-1,comment=false;
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(comment){if(c==='\n')comment=false;continue}
   if(quote){if(c==='\\')i++;else if(c===quote)quote=null;continue}
   if(c==='#'){comment=true;continue}
   if(c==='"'||c==="'"){quote=c;quoteStart=i+1;continue}
   if('([{'.includes(c))stack.push({c,at:i,index:0});
   else if(')]}'.includes(c))stack.pop();
   else if(c===','&&stack.length)stack.at(-1).index++
  }
  let call;
  for(let i=stack.length-1;i>=0;i--){
   const frame=stack[i];if(frame.c!=='(')continue;
   let end=frame.at;while(end&&/\s/.test(text[end-1]))end--;
   const name=tailChain77(text,end);
   if(name){call={name,index:frame.index};break}
  }
  return {blocked:!!quote||comment,quote,quoteStart,comment,call}
 }
 function tailChain77(s,end){
  let start=end;
  while(start&&/[\p{L}\p{N}_.\uD800-\uDFFF]/u.test(s[start-1]))start--;
  const names=s.slice(start,end).split('.');let i=names.length;
  while(i>0&&/^[\p{L}_][\p{L}\p{N}_]*$/u.test(names[i-1]))i--;
  return names.slice(i).join('.')
 }
 function resolveName(name,m){let [head,...tail]=name.split('.'),value=m.lookup(m.scope,head);for(let key of tail)value=value?.members?.get(key);return value}
 function complete(source,cursor,{file='main.ter',modules=new Map(),docs=[],assets=[]}={}){let prefix=source.slice(0,cursor),ctx=context(prefix);if(ctx.quote&&!ctx.comment&&ctx.call){let info=docs.find(x=>x.n===ctx.call.name),kind=info?.assetArguments?.[ctx.call.index],part=prefix.slice(ctx.quoteStart);if(kind)return {start:ctx.quoteStart,end:cursor,items:assets.filter(a=>a.kind===kind&&a.name.startsWith(part)).map(a=>({n:a.name,s:a.kind,kind:'asset',insert:a.name.replaceAll('\\','\\\\').replaceAll(ctx.quote,'\\'+ctx.quote)}))}}if(ctx.blocked)return {items:[],start:cursor,end:cursor};let start=cursor;while(start&&/[\p{L}\p{N}_\uD800-\uDFFF]/u.test(prefix[start-1]))start--;
 let part=prefix.slice(start),before=prefix.slice(0,start),m=model(source,file,modules,docs,cursor),items=new Map();if(before.endsWith('.')){let owner=tailChain77(before,before.length-1);items=owner?resolveName(owner,m)?.members||new Map():new Map()}else for(let scope=m.scope;scope;scope=scope.parent)for(let [n,v] of scope.symbols)if(!items.has(n))items.set(n,v);return {start:cursor-part.length,end:cursor,items:[...items.values()].filter(x=>x?.n.startsWith(part)).sort((a,b)=>a.n.localeCompare(b.n,'ru')).slice(0,100),diagnostics:m.diagnostics}}
 function signature(source,cursor,options={}){let c=context(source.slice(0,cursor));if(c.blocked||!c.call)return null;let m=model(source,options.file||'main.ter',options.modules||new Map(),options.docs||[],cursor),symbol=resolveName(c.call.name,m);return symbol&&['function','api'].includes(symbol.kind)?{signature:symbol.s,argument:c.call.index,params:symbol.params||[],file:symbol.file,line:symbol.line}:null}
 function definition(source,cursor,options={}){if(context(source.slice(0,cursor)).blocked)return null;let left=tailChain77(source,cursor),right=source.slice(cursor).match(/^[\p{L}\p{N}_]*/u)?.[0]||'';if(!left&&!right)return null;let m=model(source,options.file||'main.ter',options.modules||new Map(),options.docs||[],cursor),symbol=resolveName(left+right,m);return symbol?.file?{file:symbol.file,line:symbol.line,name:symbol.n}:null}
 function checkTypes36(source,file='main.ter',options={}){
  const issues=[],seen=new Set(),empty=()=>({symbols:new Map(),classes:new Map()});
  let ast;
  try{ast=options.ast||Liter.compile(source,file)}catch(error){return [{file:error.file||file,line:error.line||1,message:error.message,kind:'синтаксис'}]}
  const descriptor=type=>({type}),unknown=null;
  const same=(a,b)=>a&&b&&a.type===b.type&&!!a.nullable===!!b.nullable&&a.className===b.className&&a.classDef===b.classDef&&(!a.element&&!b.element||same(a.element,b.element));
  function conflict(expected,actual){
   if(!expected||!actual||expected.type==='любой'||actual.type==='любой')return false;
   if(actual.type==='пусто')return !expected.nullable;
   if(expected.type==='цвет'&&actual.type==='строка')return actual.literal==='';
   if(expected.type==='строка'&&actual.type==='цвет')return false;
   if(expected.type==='объект'&&['экземпляр','словарь','вектор2','вектор3','задача'].includes(actual.type))return false;
   if(expected.type==='словарь'&&['экземпляр','задача'].includes(actual.type))return false;
   if(expected.type!==actual.type)return !(expected.nullable&&actual.nullable);
   return !!expected.element&&(actual.items||[]).some(item=>conflict(expected.element,item));
  }
  function verify(n,expected,actual,where){
   if(!conflict(expected,actual))return;
   const message=where+' — ожидается '+type(expected)+', получен '+type(actual),key=n.l+' '+message;
   if(!seen.has(key)){seen.add(key);issues.push({file,line:n.l,kind:'тип',message})}
  }
  function fork(env,dropMutable=false){
   const symbols=new Map();
   for(const [key,s] of env.symbols)symbols.set(key,dropMutable&&!s.declared&&!s.fixed?{}:{...s});
   return {symbols,classes:new Map(env.classes),root:env.root||env,owner38:env.owner38};
  }
  const read=s=>s?.declared||s?.value||unknown;
  function classInfo(n,env){
   const cls={fields:new Map(),base:n.base,parent:env.classes.get(n.base)};
   env.classes.set(n.name,cls);env.symbols.set(n.name,{className:n.name,classDef:cls,fixed:true});
   for(const m of n.b){
    const name=m.name||m.target?.[1];if(!name)continue;
    const key=(m.static?'static:':'')+name,prior=cls.fields.get(key),common={private38:m.private38};
    if(m.w==='свойство')cls.fields.set(key,{...prior,...common,property:true,
     read:m.params.length?prior?.read:true,write:m.params.length?true:prior?.write,
     declared:m.returns||prior?.declared,writeType:m.params[0]?.type||prior?.writeType});
    else if(m.w==='функция')cls.fields.set(key,{...common,variants:m.overload?[...(prior?.variants||[]),m]:[m]});
    else cls.fields.set(key,{...common,declared:m.w==='typed10'?m.type:null});
   }
  }
  const moduleCache=options.cache||new Map();
  function exportedTypes(path){
   if(moduleCache.has(path))return moduleCache.get(path);
   const out=new Map();moduleCache.set(path,out);
   const text=options.modules?.get(path);if(typeof text!=='string')return out;
   let nodes;try{nodes=Liter.compile(text,path)}catch{return out}
   const env=empty(),names=new Set();
   for(const n of nodes){
    if(n.w==='функция')bindFunction(env,n);
    else if(n.w==='класс')classInfo(n,env);
    else if(n.w==='typed10')env.symbols.set(n.name,{declared:n.type});
    else if(n.w==='импорт'||n.w==='из')bindImport(n,env);
    if(n.exported||n.w==='export17')names.add(n.name);
   }
   for(const name of names){const symbol=env.symbols.get(name);if(symbol)out.set(name,symbol)}
   return out;
  }
  function bindImport(n,env){
   const members=exportedTypes(modulePath36(n.path,n.file||file));
   if(n.w==='импорт')env.symbols.set(n.alias,{exports:members,fixed:true});
   else for(const {name,alias} of n.names)env.symbols.set(alias||name,members.get(name)||{});
  }
  function memberError38(n,message){
   if(!n)return;const key=n.l+' '+message;
   if(!seen.has(key)){seen.add(key);issues.push({file,line:n.l,kind:'член класса',message})}
  }
  function target(x,env,n,mode='read'){
   if(x?.[0]==='var')return env.symbols.get(x[1]);
   if(x?.[0]!=='get')return null;
   const base=x[1],key=x[2],owner=target(base,env,n),value=read(owner);
   if(value?.type==='массив')return {declared:value.element};
   const member=key[0]==='lit'?key[1]:null;if(owner?.exports)return owner.exports.get(member);
   const cls=value?.classDef||owner?.classDef||env.classes.get(value?.className||owner?.className);
   let visible=null,hidden=false;
   for(let c=cls,depth=0;c&&depth++<64;c=c.parent||env.classes.get(c.base)){
    const m=c.fields.get((owner?.className?'static:':'')+member);
    if(!m)continue;
    if(m.private38){if(c===env.owner38){visible=m;break}hidden=true}
    else if(!visible)visible=m;
   }
   if(!visible && hidden)memberError38(n,'Закрытый член «'+member+'»');
   if(visible?.property&&!visible[mode])memberError38(n,'Свойство «'+member+'» доступно только для '+(mode==='read'?'записи':'чтения'));
   return visible;
  }
  function expr(x,env,n){
   if(!x)return unknown;
   if(x[0]==='lit'){
    const v=x[1],t=v===null?'пусто':({number:'число',string:'строка',boolean:'логика'})[typeof v];
    return t?{type:t,literal:v}:unknown;
   }
   if(x[0]==='var'){
    if(env.symbols.has(x[1]))return read(env.symbols.get(x[1]));
    return x[1]==='пусто'?descriptor('пусто'):['да','нет'].includes(x[1])?descriptor('логика'):unknown;
   }
   if(x[0]==='get'){expr(x[1],env,n);expr(x[2],env,n);return read(target(x,env,n))}
   if(x[0]==='array')return {type:'массив',items:x[1].map(v=>expr(v,env,n))};
   if(x[0]==='dict'){for(const [,v] of x[1])expr(v,env,n);return descriptor('словарь')}
   if(x[0]==='conditional'){expr(x[1],env,n);const a=expr(x[2],env,n),b=expr(x[3],env,n);return same(a,b)?a:unknown}
   if(x[0]==='template'){for(const part of x[1])if(Array.isArray(part))expr(part,env,n);return descriptor('строка')}
   if(x[0]==='un'){expr(x[2],env,n);return descriptor(x[1]==='не'?'логика':'число')}
   if(x[0]==='bin'){
    const a=expr(x[2],env,n),b=expr(x[3],env,n);
    if(['==','!=','<','>','<=','>='].includes(x[1]))return descriptor('логика');
    if(x[1]==='и'||x[1]==='или')return same(a,b)?a:unknown;
    if(a?.type==='число'&&b?.type==='число')return descriptor('число');
    if(x[1]==='+'&&(a?.type==='строка'||b?.type==='строка'))return descriptor('строка');
    return unknown;
   }
   if(x[0]==='call'){
    const symbol=target(x[1],env,n),args=x[2].map(v=>expr(v,env,n));
    const variants=symbol?.className?symbol.classDef?.fields.get('создай')?.variants:symbol?.variants;
    let result=unknown;
    if(variants?.length){
     const byArity=variants.filter(f=>args.length<=f.params.length&&f.params.every((p,i)=>i<args.length||p.def));
     const matches=byArity.filter(f=>args.every((a,i)=>!conflict(f.params[i].type,a)));
     if(!matches.length&&byArity.length===1){
      const f=byArity[0];args.forEach((a,i)=>verify(n,f.params[i].type,a,'Параметр '+f.params[i].name));
     }
     if(!matches.length&&byArity.length>1){
      const message='Типы аргументов не подходят ни одной перегрузке '+byArity[0].name,key=n.l+' '+message;
      if(!seen.has(key)){seen.add(key);issues.push({file,line:n.l,kind:'тип',message})}
     }
     if(matches.length===1)result=matches[0].async?descriptor('задача'):matches[0].returns;
    }
    for(const s of env.symbols.values())if(!s.declared&&!s.fixed)s.value=unknown;
    return symbol?.className?{type:'экземпляр',className:symbol.className,classDef:symbol.classDef}:result;
   }
   return unknown;
  }
  function forget(env){for(const s of env.symbols.values())if(!s.declared&&!s.fixed)s.value=unknown}
  function bindFunction(env,n){
   const prior=env.symbols.get(n.name),variants=n.overload?[...(prior?.variants||[]),n]:[n];
   env.symbols.set(n.name,{variants,fixed:true});
  }
  function checkFunction(n,env,owner){
   const scope=fork(env,true);
   for(const slot of scope.symbols.values())slot.inherited=true;
   if(owner)scope.symbols.set('сам',{fixed:true,value:{type:'экземпляр',className:owner}});
   for(const p of n.params){
    if(p.def)verify(n,p.type,expr(p.def,scope,n),'Параметр '+p.name);
    scope.symbols.set(p.name,{declared:p.type});
   }
   walk(n.b,scope,n.returns);
  }
  function assign(x,value,env,n){
   const entry=target(x,env,n,'write');verify(n,entry?.property?entry.writeType:entry?.declared,value,'Присваивание');
   if(x[0]==='var'&&!entry?.declared)env.symbols.set(x[1],{value});
  }
  function walk(nodes,env,returns,owner){
   for(const n of nodes||[]){
    if(n.w==='класс'){
     classInfo(n,env);
     const members=fork(env,true);members.owner38=env.classes.get(n.name);walk(n.b,members,null,n.name);continue;
    }
    if(n.w==='импорт'||n.w==='из'){bindImport(n,env);continue}
    if(n.w==='свойство'){checkFunction(n,env,owner);continue}
    if(n.w==='функция'){bindFunction(env,n);checkFunction(n,env,owner);continue}
    if(n.w==='typed10'){verify(n,n.type,expr(n.a,env,n),'Переменная '+n.name);env.symbols.set(n.name,{declared:n.type});continue}
    if(['константа','локально','глобально'].includes(n.w)){
     const v=expr(n.a,env,n),slot=(n.w==='глобально'?(env.root||env):env).symbols.get(n.name);
     const declared=n.w!=='глобально'&&slot?.inherited?null:slot?.declared;
     verify(n,declared,v,'Переменная '+n.name);
     if(n.w!=='глобально'||!env.root||env.symbols.get(n.name)?.inherited||!env.symbols.has(n.name))env.symbols.set(n.name,{value:v,declared,fixed:n.w==='константа'});
     continue;
    }
    if(n.w==='set'){const value=expr(n.a,env,n);assign(n.target,n.op==='='?value:unknown,env,n);continue}
    if(n.w==='multi33'){const values=n.values.map(v=>expr(v,env,n));n.targets.forEach((x,i)=>assign(x,values[i],env,n));continue}
    if(n.w==='верни'){verify(n,returns,expr(n.a,env,n),'Результат функции');continue}
    const condition=n.a?expr(n.a,env,n):null;
    if(n.w==='если'){
     const branches=[fork(env),fork(env)];walk(n.b,branches[0],returns,owner);walk(n.c,branches[1],returns,owner);
     for(const key of new Set(branches.flatMap(b=>[...b.symbols.keys()]))){
      const [a,b]=branches.map(branch=>branch.symbols.get(key));
      if(a?.fixed&&b?.fixed&&a.variants===b.variants&&a.classDef===b.classDef&&a.exports===b.exports&&a.value===b.value){env.symbols.set(key,a);continue}
      const x=read(a),y=read(b);
      const value=same(x,y)?{...x,literal:x.literal===y.literal?x.literal:undefined,items:undefined}:null;
      env.symbols.set(key,{value,inherited:!!(a?.inherited&&b?.inherited),declared:same(a?.declared,b?.declared)?a.declared:null});
     }
     continue;
    }
    if(n.w==='для'){const body=fork(env,true);body.symbols.set(n.name,{value:condition?.element||(['строка','словарь'].includes(condition?.type)?descriptor('строка'):null)});walk(n.b,body,returns,owner);forget(env);continue}
    if(n.b||n.c||n.cleanup35){walk(n.b,fork(env,true),returns,owner);const caught=fork(env,true);if(n.w==='попробуй'&&n.name)caught.symbols.set(n.name,{value:descriptor(n.detail35?'словарь':'строка')});walk(n.c,caught,returns,owner);walk(n.cleanup35,fork(env,true),returns,owner);forget(env)}
   }
  }
  walk(ast,empty());return issues;
 }

 // Index by declaration and import path, never by global text replacement.
 function references77(files,selected,cursor,replacement=null,reserved=[]){
  const valid=/^[\p{L}_][\p{L}\p{N}_]*$/u;
  const fail=msg=>{throw Error(msg)};
  const units=new Map();
  for(const [file,text] of files){
   const lines=text.split('\n'),rows=[];let offset=0;
   for(const [i,line] of lines.entries()){
    const tokens=Liter.editorTokens77(line,i+1);
    rows.push({line,offset,tokens});offset+=line.length+1
   }
   const ast=indexAst77(text,file),decls=new Set(),uses=new Map(),namespaces=new Map(),imports=new Map();
   for(const n of ast){
    if(n.w==='импорт'){namespaces.set(n.alias,modulePath36(n.path,file));imports.set(n.l,n);continue}
    if(n.w==='из'){
     imports.set(n.l,n);
     for(const x of n.names)uses.set(x.alias,{owner:modulePath36(n.path,file),name:x.name});
     continue
    }
    const key=n.name||(n.w==='set'&&n.target[0]==='var'?n.target[1]:null);
    if(key&&['set','typed10','константа','локально','глобально','перечисление','класс','пространство','функция'].includes(n.w))decls.add(key)
   }
   units.set(file,{text,rows,ast,decls,uses,namespaces,imports})
  }
  if([...units.values()].some(u=>u.rows.some(r=>r.tokens[0]?.v==='подключи')))fail('Текстовое подключение не поддерживает безопасное переименование');
  const main=units.get(selected);if(!main)fail('Нет текущего файла');
  const at=main.rows.find(r=>r.offset+r.line.length>=cursor);
  const target=at?.tokens.find(t=>t.t==='id'&&cursor>=at.offset+t.col-1&&cursor<=at.offset+t.col-1+t.v.length);
  if(!target)fail('Установите курсор на имя в коде');
  const name=target.v,idx=at.tokens.indexOf(target);
  let owner=selected;
  if(at.tokens[idx-1]?.v==='.'){
   owner=main.namespaces.get(at.tokens[idx-2]?.v);
   if(owner===undefined)fail('Переименование поля или метода неоднозначно')
  }else if(main.uses.has(name)){
   const use=main.uses.get(name);
   if(use.name!==name)fail('Для псевдонима откройте исходное определение через F12');
   owner=use.owner
  }
  if(!units.get(owner)?.decls.has(name))fail('Выберите функцию, класс или переменную верхнего уровня');
  if(replacement!==null&&(!valid.test(replacement)||reserved.includes(replacement)||name===replacement))fail('Укажите новое свободное имя, не команду или ключевое слово');
  const hits=[],changes=new Map();
  for(const [file,u] of units){
   const plain=file===owner||u.uses.get(name)?.owner===owner&&u.uses.get(name).name===name;
   const modules=[...u.namespaces].filter(([,path])=>path===owner).map(([key])=>key);
   if(!plain&&!modules.length&&![...u.uses.values()].some(v=>v.owner===owner&&v.name===name))continue;
   // Refuse ambiguous bindings instead of changing a shadowed name.
   function check(nodes,depth=0){
    for(const n of nodes){
     if(n.params?.some(p=>p.name===name)||n.w==='для'&&n.name===name||
        depth&&n.name===name&&n.w!=='глобально'||depth&&['из','импорт'].includes(n.w))fail('Вложенное объявление в строке '+n.l+' мешает безопасному переименованию');
     for(const k of ['b','c','cleanup35'])if(Array.isArray(n[k]))check(n[k],depth+1)
    }
   }
   if(plain)check(u.ast);
   if(u.rows.some(({tokens})=>tokens.some((t,i)=>t.v==='['&&tokens[i+1]?.t==='str'&&tokens[i+1]?.v===name&&tokens[i+2]?.v===']')))fail('Найден доступ по строковому ключу. Проверьте его вручную.');
   if(modules.length&&u.rows.some(r=>r.tokens.some((t,i)=>modules.includes(t.v)&&r.tokens[i+1]?.v!=='.'&&r.tokens[i-1]?.v!=='как')))fail('Псевдоним модуля используется неоднозначно');
   const edits=[];
   for(const [row,{tokens,line,offset}] of u.rows.entries()){
    const imp=u.imports.get(row+1);
    if(tokens.some(t=>t.v===replacement&&t.t==='id'))fail('Имя уже используется в '+(file||'главном файле')+', строка '+(row+1));
    for(const [i,t] of tokens.entries()){
     if(t.t!=='id'||t.v!==name)continue;
     const prev=tokens[i-1]?.v;
     if(imp){
      if(imp.w!=='из'||modulePath36(imp.path,file)!==owner||prev==='как')continue;
     }else if(prev==='.'){
      if(!modules.includes(tokens[i-2]?.v)||tokens[i-3]?.v==='.')continue
     }else if(!plain||tokens[i+1]?.v===':'&&['{',','].includes(prev))continue;
     if(tokens.some(t=>t.v==='=>')||prev==='поймай')fail('Неоднозначная область видимости в строке '+(row+1));
     const hit={file,line:row+1,start:offset+t.col-1,end:offset+t.col-1+name.length,preview:line.trim().slice(0,160)};
     edits.push(hit);hits.push(hit)
    }
   }
   if(edits.length&&replacement!==null){
    let result='',last=0;
    for(const e of edits){result+=u.text.slice(last,e.start)+replacement;last=e.end}
    result+=u.text.slice(last);Liter.compile(result,file);
    changes.set(file,result)
   }
  }
  if(!hits.some(h=>h.file===selected&&cursor>=h.start&&cursor<=h.end))fail('Имя не разрешено однозначно');
  return {name,hits,changes}
 }
 return {references77,complete,signature,definition,model,modulePath:modulePath36,checkTypes:checkTypes36};
})();
