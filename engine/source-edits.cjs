'use strict';

// Textareas expose LF. Retain the original separators at both edges of an
// edit, even for files combining CRLF, LF and historical CR line endings.
function mergeLines(previous,next){
 if(typeof previous!=='string'||!previous.includes('\r'))return next;
 next=next.replace(/\r\n?/g,'\n');
 const normalized=previous.replace(/\r\n?/g,'\n');
 if(normalized===next)return previous;
 const endings=previous.match(/\r\n?|\n/g);
 if(endings.every(s=>s===endings[0]))return next.replaceAll('\n',endings[0]);
 const before=normalized.split('\n'),after=next.split('\n');
 let start=0,tail=0;
 while(start<before.length&&start<after.length&&before[start]===after[start])start++;
 while(start+tail<before.length&&start+tail<after.length&&before.at(-1-tail)===after.at(-1-tail))tail++;
 const delta=before.length-after.length;
 for(let i=0;i<after.length-1;i++){
  const prior=i<start?i:i>=after.length-tail-1?i+delta:i;
  after[i]+=endings[prior]??endings[0];
 }
 return after.join('');
}

// Only whole comment lines delimit resources. Ambiguous regions must remain
// editable as ordinary source, but must never be replaced by a visual editor.
function visualRanges(source){
 const marks=/^# (>>> ЛИТЕР УРОВЕНЬ|<<< ЛИТЕР УРОВЕНЬ|НАЧАЛО ВИЗУАЛЬНОГО GUI|КОНЕЦ ВИЗУАЛЬНОГО GUI|>>> ЛИТЕР ШКАЛА ([\w-]+)|<<< ЛИТЕР ШКАЛА ([\w-]+))$/gm;
 const ranges=[],seen=new Set();
 let open=null;
 for(const match of source.matchAll(marks)){
  const token=match[1],id=match[2]||match[3]||'main';
  const kind=token.endsWith(' GUI')?'gui':token.endsWith(' УРОВЕНЬ')?'level':'timeline';
  const signature=kind+':'+id;
  if(token.startsWith('>>>')||token.startsWith('НАЧАЛО')){
   if(open||seen.has(signature))throw Error('Повторяются или пересекаются границы визуальных блоков. Проверьте скрипт.');
   open={kind,id,start:match.index};
   seen.add(signature);
  }else{
   if(!open||open.kind!==kind||open.id!==id)throw Error('Повреждены границы визуального блока. Проверьте скрипт.');
   const end=match.index+match[0].length;
   ranges.push({...open,end,text:source.slice(open.start,end)});
   open=null;
  }
 }
 if(open)throw Error('Не найдена конечная граница визуального блока. Проверьте скрипт.');
 return ranges;
}
// Keep comments, line endings and partial edits intact. Match an entire
// string token only. Dynamic paths must still be updated by their author.
function renameLiteral(source,oldName,newName){
 let out='',start=0;
 for(let i=0;i<source.length;){
  const q=source[i++];
  if(q==='#'){
   // An editor-owned metadata line must change together with its generated
   // code. Leave arbitrary comments (even those containing JSON) untouched.
   const at=i-1;
   let end=i;
   while(end<source.length&&source[end]!=='\n'&&source[end]!=='\r')end++;
   if((!at||source[at-1]==='\n')&&/^# (?:ДАННЫЕ (?:ШКАЛЫ )?|GUI )/.test(source.slice(at,at+24))){
    const prevEnd=at-(source[at-2]==='\r'?2:1);
    const prev=source.slice(source.lastIndexOf('\n',prevEnd-1)+1,prevEnd);
    const prefix=prev==='# >>> ЛИТЕР УРОВЕНЬ'?'# ДАННЫЕ ':prev==='# НАЧАЛО ВИЗУАЛЬНОГО GUI'?'# GUI ':
     /^# >>> ЛИТЕР ШКАЛА [\w-]+$/.test(prev)?'# ДАННЫЕ ШКАЛЫ ':null;
    if(prefix&&source.startsWith(prefix,at)){
     const pos=at+prefix.length,raw=source.slice(pos,end);
     // Work on encoded literal tokens, never execute a block while renaming.
     const next=raw.replace(/"(?:\\.|[^"\\])*"/g,(token,index)=>{
      if(source[pos+index+token.length]===':')return token;
      try{return JSON.parse(token)===oldName?JSON.stringify(newName):token}catch{return token}
     });
     if(next!==raw){out+=source.slice(start,pos)+next;start=end}
    }
   }
   i=end;continue;
  }
  if(q!=="'"&&q!=='"')continue;
  const from=i-1;
  let value='';
  while(i<source.length&&source[i]!=='\r'&&source[i]!=='\n'){
   const c=source[i++];
   if(c===q){
    if(value===oldName){
     const replacement=newName.replaceAll('\\','\\\\').replaceAll(q,'\\'+q);
     out+=source.slice(start,from)+q+replacement+q;start=i;
    }
    break;
   }
   if(c!=='\\')value+=c;
   else if(i<source.length){
    const escape=source[i++];
    value+=({n:'\n',r:'\r',t:'\t'})[escape]??escape;
   }
  }
 }
 return out+source.slice(start);
}
module.exports={mergeLines,visualRanges,renameLiteral};
