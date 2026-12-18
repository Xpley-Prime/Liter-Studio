'use strict';
const {compile,lex,compileWatch39,compilationStats69}=require('./parser.cjs');
const {runtime,debugValue38,gameBudget101}=require('./runtime.cjs');
const languageDocs=require('./docs.json');

module.exports={
 compile,runtime,gameBudget:gameBudget101,editorTokens77(text,line){
  const fields=[];
  return lex(text,line,0,0,false,fields).concat(fields).sort((a,b)=>a.col-b.col);
 },
 compilationStats:compilationStats69,compileWatch:compileWatch39,debugValue:debugValue38,languageDocs
};
