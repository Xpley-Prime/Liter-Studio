'use strict';
const fail=(s,l,c)=>{const e=Error((l?'Строка '+l+': ':'')+s);if(c)e.column=c;throw e};
function template33(s,line,start,depth,fields77){
 if(depth>16)fail('Слишком много вложенных шаблонов',line);
 const quote=s[start+1],parts=[];let i=start+2,literal='';
 while(i<s.length){
  const ch=s[i++];
  if(ch===quote){if(literal)parts.push(['lit',literal]);return {token:{t:'template',v:'шаблонная строка',parts},next:i}}
  if(ch==='\\'){
   if(i>=s.length)break;
   const c=s[i++];literal+=({n:'\n',r:'\r',t:'\t'})[c]??c;continue;
  }
  if(ch!=='{'&&ch!=='}'){literal+=ch;continue}
  if(s[i]===ch){literal+=ch;i++;continue}
  if(ch==='}')fail('Одиночная } в шаблонной строке',line);
  if(literal){parts.push(['lit',literal]);literal=''}
  const field=lex(s,line,i,depth,true,fields77);if(fields77)fields77.push(...field.tokens);
  parts.push(expression(field.tokens,line));i=field.next;
 }
 fail('Незакрытая шаблонная строка',line);
}
function lex(s,line,start=0,depth=0,field=false,fields77=null){let a=[],i=start;const brackets=field?[]:null;while(i<s.length){let c=s[i];if(/\s/.test(c)){i++;continue}if(c==='#')break;const tokenColumn70=i+1;
if(field){
 if(c==='}'&&!brackets.length)return {tokens:a,next:i+1};
 if(['(','[','{'].includes(c)){brackets.push(c);if(brackets.length>100)fail('Слишком много вложенных скобок',line)}
 if([')',']','}'].includes(c)&&brackets.pop()!=={')':'(',']':'[','}':'{'}[c])fail('Несогласованные скобки',line);
}
if(c==='ф'&&(s[i+1]==='"'||s[i+1]==="'")){const part=template33(s,line,i,depth+1,fields77);a.push({...part.token,col:tokenColumn70});i=part.next;continue}
let m=s.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);if(m){a.push({t:'num',v:+m[0],col:tokenColumn70});i+=m[0].length;continue}if(c==='"'||c==="'"){let q=c,b='',closed=false;i++;while(i<s.length){c=s[i++];if(c===q){closed=true;break}if(c==='\\'){c=s[i++];b+=({n:'\n',t:'\t',r:'\r'})[c]??c}else b+=c}if(!closed)fail('Незакрытая строка',line,tokenColumn70);a.push({t:'str',v:b,col:tokenColumn70});continue}m=s.slice(i).match(/^[\p{L}_][\p{L}\p{N}_]*/u);if(m){a.push({t:'id',v:m[0],col:tokenColumn70});i+=m[0].length;continue}m=s.slice(i).match(/^(=>|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|\+\+|--|[+\-*/%=<>()\[\]{},.:?])/);if(m){a.push({t:'op',v:m[0],col:tokenColumn70});i+=m[0].length;continue}fail('Неизвестный символ '+c,line,tokenColumn70)}if(field)fail('Нет закрывающей } у выражения шаблонной строки',line);return a}
const prec={'или':1,'и':2,'==':3,'!=':3,'<':4,'>':4,'<=':4,'>=':4,'+':5,'-':5,'*':6,'/':6,'%':6};
function expression(tokens,line){let p=0;const peek=()=>tokens[p],take=()=>tokens[p++],is=v=>peek()?.t==='op'&&peek()?.v===v,need=v=>{if(!is(v))fail('Ожидалось «'+v+'»',line);take()};function args(end){let a=[];if(!is(end)){do{a.push(parse(0));if(!is(','))break;take()}while(true)}need(end);return a}function parse(min){let t=take(),x;if(!t)fail('Ожидалось выражение',line);if(t.t==='template')x=['template',t.parts];else if(t.t==='num'||t.t==='str')x=['lit',t.v];else if(t.v==='-'||t.v==='+'||t.v==='не')x=['un',t.v,parse(7)];else if(t.v==='функция'&&is('(')){take();let params=[];if(!is(')')){do{let id=take();if(id?.t!=='id'||params.some(p=>p.name===id.v))fail('Неверные параметры анонимной функции',line);params.push({name:id.v});if(!is(','))break;take()}while(true)}need(')');need('=>');x=['lambda',params,parse(0),line]}else if(t.v==='('){x=parse(0);need(')')}else if(t.v==='[')x=['array',args(']')];else if(t.v==='{'){let pairs=[];if(!is('}')){do{let k=take();if(!k||!['id','str'].includes(k.t))fail('Ожидался ключ словаря',line);need(':');pairs.push([k.v,parse(0)]);if(!is(','))break;take()}while(true)}need('}');x=['dict',pairs]}else if(t.t==='id')x=['var',t.v];else fail('Неожиданное «'+t.v+'»',line);while(peek()){if(is('(')){take();x=['call',x,args(')')];continue}if(is('[')){take();let k=parse(0);need(']');x=['get',x,k];continue}if(is('.')){take();let k=take();if(k?.t!=='id')fail('Ожидалось свойство',line);x=['get',x,['lit',k.v]];continue}let op=peek().v,rank=peek().t==='str'||peek().t==='num'?undefined:prec[op];if(rank===undefined||rank<min)break;take();x=['bin',op,x,parse(rank+1)]}if(min===0&&is('?')){take();let yes=parse(0);need(':');x=['conditional',x,yes,parse(0)]}return x}let x=parse(0);if(p!==tokens.length)fail('Лишнее выражение: '+peek().v,line);return x}
const types10=new Set(['число','строка','логика','массив','словарь','вектор2','вектор3','цвет','объект','любой']);
function typeSpec10(t,depth=0){if(depth>8)fail('Слишком глубокий тип массива');if(t[0]?.t!=='id'||!types10.has(t[0].v))return null;let len=1,element=null;if(t[0].v==='массив'&&t[1]?.v==='<'){element=typeSpec10(t.slice(2),depth+1);if(!element||t[2+element.len]?.v!=='>')return null;len=3+element.len}let nullable=t[len]?.v==='?';if(nullable)len++;return {type:t[0].v,nullable,element,len}}
function splitOperands33(tokens){
 const parts=[[]];let depth=0;
 for(const token of tokens){
  if(token.t==='op'){
   if(token.v===','&&!depth){parts.push([]);continue}
   if(['(','[','{'].includes(token.v))depth++;
   if([')',']','}'].includes(token.v))depth--;
  }
  parts[parts.length-1].push(token);
 }
 return parts;
}
function appendStatement33(lines,statement,depth=0){
 const {t,l}=statement;let nesting=0,conditional=0;
 if(t[0].t==='id'&&t[0].v==='если'){
  for(let i=1;i<t.length;i++){
   const token=t[i];if(token.t!=='op')continue;
   if(['(','[','{'].includes(token.v))nesting++;
   if([')',']','}'].includes(token.v))nesting--;
   if(nesting)continue;
   if(token.v==='?')conditional++;
   if(token.v!==':')continue;
   if(conditional){conditional--;continue}
   if(i===t.length-1)break;
   if(depth>=60)fail('Слишком много вложенных условий',l);
   lines.push({t:t.slice(0,i),l});appendStatement33(lines,{t:t.slice(i+1),l},depth+1);
   lines.push({t:[{t:'id',v:'конец'}],l});return;
  }
 }
 lines.push(statement);
}
function compileWatch39(input){
 const text=String(input).trim();
 if(!text||text.length>512||/[\r\n]/.test(text))throw Error('Нужна строка выражения до 512 символов');
 const code=compile('верни '+text);
 const node=code[0]?.a;
 if(code.length!==1||!node)throw Error('Нужно одно выражение');
 let count=0;
 function check(n){
  if(++count>96)throw Error('Слишком сложное наблюдение');
  switch(n[0]){
   case 'lit':case 'var':return;
   case 'get':check(n[1]);check(n[2]);return;
   case 'un':check(n[2]);return;
   case 'bin':check(n[2]);check(n[3]);return;
   case 'conditional':check(n[1]);check(n[2]);check(n[3]);return;
   default:throw Error('В наблюдении доступны значения и операции без вызова кода');
  }
 }
 check(node);return node;
}


// Bounded parse cache: runtime hot-reload may edit AST, so every caller gets a fresh tree.
const compileCache69=new Map();let compileBytes69=0,compileHits69=0,compileMisses69=0;
function cloneAst69(value){if(Array.isArray(value)){let result=new Array(value.length);for(let i=0;i<value.length;i++)result[i]=cloneAst69(value[i]);return result}if(value!==null&&typeof value==='object'){let result=Object.create(Object.getPrototypeOf(value));for(let k of Object.keys(value)){if(k==='__proto__')Object.defineProperty(result,k,{value:cloneAst69(value[k]),enumerable:true,writable:true,configurable:true});else result[k]=cloneAst69(value[k])}return result}return value}
function compilationStats69(){return {entries:compileCache69.size,sourceChars:compileBytes69,hits:compileHits69,misses:compileMisses69}}
function compile(source,filename=""){
 try{
  if(typeof source!=='string'||typeof filename!=='string'||source.length>131072||filename.length>1024){compileMisses69++;return compileSource35(source,filename)}
  const key=JSON.stringify([filename,source]),cost=source.length+filename.length;let cached=compileCache69.get(key);
  if(cached){compileHits69++;compileCache69.delete(key);compileCache69.set(key,cached);return cloneAst69(cached.ast)}
  compileMisses69++;let ast=compileSource35(source,filename);
  while(compileCache69.size>=32||compileBytes69+cost>524288){const [old,row]=compileCache69.entries().next().value;compileCache69.delete(old);compileBytes69-=row.cost}
  compileCache69.set(key,{ast:cloneAst69(ast),cost});compileBytes69+=cost;return ast
 }catch(error){
  error.kind35='компиляция';error.file=filename;
  error.line=Number(/^Строка (\d+)/.exec(error.message)?.[1])||0;if(!error.column&&error.line&&typeof source==='string'){const line=source.split(/\r?\n/)[error.line-1]||'';error.column=(line.search(/\S/)+1)||1}throw error;
 }
}
function memberName38(n){return n.name||n.target?.[1]}
function validateMembers38(nodes){
 const declarations=new Map();
 for(const n of nodes){
  const name=memberName38(n),key=(n.static?'static:':'instance:')+name;
  if(!name)continue;
  if((n.private38||n.w==='свойство')&&name==='создай')fail('Конструктор должен быть открытой функцией',n.l);
  if(n.private38&&n.scope==='глобально')fail('Закрытый член не может быть глобальным',n.l);
  const prior=declarations.get(key)||[];
  if(prior.some(p=>p.private38!==n.private38))fail('Разная видимость одного члена: '+name,n.l);
  if(prior.some(p=>(p.w==='свойство'||n.w==='свойство')&&(p.w!==n.w||p.params.length===n.params.length)))fail('Повтор объявления свойства: '+name,n.l);
  prior.push(n);declarations.set(key,prior);
 }
}
function compileSource35(source,filename){let lines=[],pending=null,brackets=[];for(let [idx,text] of source.split(/\r?\n/).entries()){let t=lex(text,idx+1);if(!t.length)continue;if(!pending)pending={t:[],l:idx+1};pending.t.push(...t);for(let token of t)if(token.t==='op'){if(['(','[','{'].includes(token.v)){brackets.push(token.v);if(brackets.length>100)fail('Слишком много вложенных скобок',idx+1)}else if([')',']','}'].includes(token.v)){let expected={')':'(',']':'[','}':'{'}[token.v];if(brackets.pop()!==expected)fail('Несогласованные скобки',idx+1)}}if(!brackets.length){appendStatement33(lines,pending);pending=null}}if(pending)fail('Незакрытые скобки',pending.l);let i=0;const ex=(t,l)=>expression(t,l);function block(stops=[],depth=0,classBody38=false){if(depth>60)fail('Слишком много вложенных блоков');let out=[];while(i<lines.length){let {t,l}=lines[i],col=t[0].col||1,w=t[0].v,r=t.slice(1);if(stops.includes(w))break;i++;let exported=t[0].v==='экспорт';if(exported){t=t.slice(1);if(!t.length)fail('После экспорт нужно объявление или имя',l);w=t[0].v;r=t.slice(1)}let isStatic=false,private38=false;
while(t[1]?.t==='id' && (t[0].v==='статический'||t[0].v==='закрытый')){
 if(t[0].v==='закрытый'){if(!classBody38||private38)fail('Закрытый член объявляется внутри класса',l);private38=true}
 else{if(isStatic)fail('Повтор модификатора статический',l);isStatic=true}
 t=t.slice(1);w=t[0].v;r=t.slice(1)
}let isAsync=t[0].v==='асинхронная'&&t[1]?.v==='функция';if(isAsync){t=t.slice(1);w=t[0].v;r=t.slice(1)}let overload=t[0].v==='перегрузка'&&t[1]?.v==='функция';if(overload){t=t.slice(1);w=t[0].v;r=t.slice(1)}let n={w,l,col,file:filename,exported,static:isStatic,private38,async:isAsync,overload},ts=typeSpec10(t),scope10=w==='локально'||w==='глобально'?w:null,typed10=scope10?typeSpec10(r):ts,rest10=scope10?r:t;if(exported&&t.length===1){n.w='export17';n.name=t[0].v}else if(w==='импорт'){if(r.length!==3||r[0].t!=='str'||r[1].v!=='как'||r[2].t!=='id')fail('Пример: импорт "math.ter" как математика',l);n.path=r[0].v;n.alias=r[2].v}else if(w==='из'){if(r[0]?.t!=='str'||r[1]?.v!=='импорт')fail('Пример: из "math.ter" импорт сумма',l);n.path=r[0].v;n.names=[];let pos=2;while(pos<r.length){let name=r[pos++];if(name.t!=='id')fail('Ожидалось имя импорта',l);let alias=name.v;if(r[pos]?.v==='как'){pos++;if(r[pos]?.t!=='id')fail('Ожидался псевдоним',l);alias=r[pos++].v}n.names.push({name:name.v,alias});if(pos<r.length&&r[pos++].v!==',')fail('Ожидалась запятая',l)}if(!n.names.length)fail('Нет имён импорта',l)}else if(w==='пространство'){if(r.length!==1||r[0].t!=='id')fail('Пример: пространство Игра',l);n.name=r[0].v;n.b=block(['конец'],depth+1);end(l)}else if(w==='константа'&&r[0]?.t==='id'&&r[1]?.v==='='){n.name=r[0].v;n.a=ex(r.slice(2),l)}else if(typed10&&rest10[typed10.len]?.t==='id'&&rest10[typed10.len+1]?.t==='op'&&rest10[typed10.len+1].v==='='){n.w='typed10';n.name=rest10[typed10.len].v;n.type=typed10;n.scope=scope10;n.a=ex(rest10.slice(typed10.len+2),l)}else if(t.length===2&&t[0].t==='id'&&t[1].t==='op'&&['++','--'].includes(t[1].v)){n.w='set';n.target=['var',t[0].v];n.op=t[1].v==='++'?'+=':'-=';n.a=['lit',1]}else if(['если','пока','повтори'].includes(w)){if(r.at(-1)?.v===':')r.pop();n.a=ex(r,l);n.b=block(w==='если'?['иначе','конец']:['конец'],depth+1);if(w==='если'&&lines[i]?.t[0].v==='иначе'){const branch=()=>{let q=lines[i++],r=q.t.slice(1);if(!r.length)return block(['конец'],depth+1);if(r[0].v!=='если')fail('После иначе ожидается если',q.l);r.shift();if(r.at(-1)?.v===':')r.pop();let z={w:'если',l:q.l,a:ex(r,q.l),b:block(['иначе','конец'],depth+1)};if(lines[i]?.t[0].v==='иначе')z.c=branch();return [z]};n.c=branch()}end(l)}else if(w==='для'){if(r[0]?.t!=='id'||r[1]?.v!=='в')fail('Пример: для элемент в список',l);n.name=r[0].v;n.a=ex(r.slice(2),l);n.b=block(['конец'],depth+1);end(l)}else if(w==='локально'||w==='глобально'){if(r[0]?.t!=='id'||r[1]?.v!=='=')fail('Пример: '+w+' имя = значение',l);n.name=r[0].v;n.a=ex(r.slice(2),l)}else if(w==='попробуй'){if(r.length)fail('После попробуй ничего не нужно',l);n.b=block(['поймай','наконец','конец'],depth+1);
 if(lines[i]?.t[0].v==='поймай'){
  const q=lines[i++],tokens=q.t.slice(1);
  n.detail35=tokens.length===2&&tokens[0].v==='подробно';
  if(tokens.length!==(n.detail35?2:1)||tokens.at(-1).t!=='id')fail('Ожидается поймай имя или поймай подробно имя',q.l);
  n.name=tokens.at(-1).v;n.c=block(['наконец','конец'],depth+1);
 }
 if(lines[i]?.t[0].v==='наконец'){
  const q=lines[i++];if(q.t.length!==1)fail('Лишнее после наконец',q.l);
  n.cleanup35=block(['конец'],depth+1);
 }
 if(!n.c&&!n.cleanup35)fail('Ожидается поймай или наконец',l);
 end(l)}else if(w==='класс'){if(r[0]?.t!=='id'||![1,3].includes(r.length)||r.length===3&&(![':', 'наследует'].includes(r[1].v)||r[2].t!=='id'))fail('Пример: класс Герой наследует Персонаж',l);n.name=r[0].v;n.base=r.length===3?r[2].v:null;n.b=block(['конец'],depth+1,true);validateMembers38(n.b);if(n.b.some(x=>!['set','локально','функция','свойство','typed10','константа'].includes(x.w)||x.w==='set'&&x.target[0]!=='var'))fail('В классе объявляй поля и функции; действия выполняй в создай()',l);end(l)}else if(w==='перечисление'){if(r[0]?.t!=='id'||r[1]?.v!=='=')fail('Пример: перечисление Цвет = ["красный", "синий"]',l);n.name=r[0].v;n.a=ex(r.slice(2),l)}else if(w==='функция'||classBody38 && w==='свойство' && r[0]?.t==='id'){let close=r.findLastIndex(t=>t.v===')');if(close>=0&&r.length>close+2&&r[close+1].v===':'){let ret=typeSpec10(r.slice(close+2));if(!ret||ret.len!==r.length-close-2)fail('Неверный тип результата',l);n.returns=ret;r=r.slice(0,close+1)}if(r.at(-1)?.v===':')r.pop();if(r[0]?.t!=='id'||r[1]?.v!=='('||r.at(-1)?.v!==')')fail('Пример: функция имя(а, б)',l);n.name=r[0].v;n.params=[];let ps=r.slice(2,-1),part=[],dep=0;function param(){let ty=typeSpec10(part);if(ty&&part[ty.len]?.t==='id')part=part.slice(ty.len);else ty=null;if(!part.length||part[0].t!=='id'||(part.length>1&&part[1].v!=='='))fail('Неверный параметр',l);let name=part[0].v;if(n.params.some(p=>p.name===name))fail('Повтор параметра '+name,l);n.params.push({name,type:ty,def:part.length>1?ex(part.slice(2),l):null});part=[]}for(let t of ps){if(t.t==='op'&&['(','[','{'].includes(t.v))dep++;if(t.t==='op'&&[')',']','}'].includes(t.v))dep--;if(t.t==='op'&&t.v===','&&!dep)param();else part.push(t)}if(ps.length)param();if(w==='свойство'&&(n.params.length>1||n.params.some(p=>p.def)||n.params.length&&n.returns))fail('Свойство: чтение без параметров или запись с одним обязательным параметром',l);n.b=block(['конец'],depth+1);end(l)}else if(w==='кадр'||w==='при'){if(r.at(-1)?.v===':')r.pop();n.a=w==='при'?(r.length===1&&r[0].v==='начало'?['lit','начало']:ex(r,l)):null;if(w==='кадр'&&r.length)fail('После «кадр» ничего не нужно',l);n.b=block(['конец'],depth+1);end(l)}else if(w==='верни'){n.a=r.length?ex(r,l):['lit',null]}else if(w==='прерви'||w==='продолжи'){if(r.length)fail('Лишние слова',l)}else if(w==='конец'||w==='иначе')fail('Лишний «'+w+'»',l);else if(w==='пиши'&&r[0]?.v!=='('){n.w='expr';n.a=['call',['var','пиши'],[ex(r,l)]]}else{let dep=0,eq=-1;for(let j=0;j<t.length;j++){let v=t[j].v;if(t[j].t==='op'&&['(','[','{'].includes(v))dep++;if(t[j].t==='op'&&[')',']','}'].includes(v))dep--;if(dep===0&&t[j].t==='op'&&['=','+=','-=','*=','/=','%='].includes(v)){eq=j;break}}if(eq>=0){const targets=splitOperands33(t.slice(0,eq)).map(part=>ex(part,l));
 const values=splitOperands33(t.slice(eq+1)).map(part=>ex(part,l));
 if(targets.some(expr=>!['var','get'].includes(expr[0])))fail('Слева нужна переменная или свойство',l);
 if(targets.length!==values.length)fail('Количество целей и значений должно совпадать',l);
 if(targets.length===1){n.w='set';n.target=targets[0];n.op=t[eq].v;n.a=values[0]}
 else{if(n.exported)fail('Экспортируйте имена множественного присваивания отдельными объявлениями',l);if(t[eq].v!=='=')fail('Множественное присваивание использует =',l);n.w='multi33';n.targets=targets;n.values=values}}else{n.w='expr';n.a=ex(t,l)}}if(n.static&&!['set','локально','typed10','константа','функция','свойство'].includes(n.w))fail('Статическое объявление поля или функции',l);n.end=lines[i-1]?.l||l;out.push(n)}return out}function end(l){if(lines[i]?.t[0].v!=='конец')fail('Нет «конец» для блока',l);if(lines[i].t.length!==1)fail('Лишнее после «конец»',lines[i].l);i++}return block()}
module.exports={compile,fail,lex,memberName38,compileWatch39,compilationStats69};
