'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const {requirements, counts, baseline} = require('../REQUIREMENTS_STATUS.json');
const md = fs.readFileSync(path.join(root,'REQUIREMENTS_STATUS.md'),'utf8');
const inventory = require('../verification/runtime-api.json');
const old = require('../verification/compat09-dev78.json');

// Canonical tuple order and digest from Beta 1, 13_ACCEPTANCE_CHECKLIST.json.
const canonical = requirements.map(({id,requirement,acceptance,change,priority}) =>
  [id,requirement,acceptance,change,priority]);
assert.equal(crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex'),
  '7041d541c56e847683a0311ec28a54a6875d70ede552b53323ad744385406441');
assert.equal(new Set(requirements.map(r=>r.id)).size,78);
for(const [status,count] of Object.entries(counts)){
  assert.equal(requirements.filter(r=>r.status===status).length,count,status);
}
for(const row of requirements){
  const {id,status,acceptance_passed,source,test} = row;
  assert.ok(Object.hasOwn(counts,status),id);
  assert.equal(acceptance_passed,status==='verified',id);
  const line = md.split('\n').find(l=>l.startsWith('| '+id+' |'));
  assert.ok(line,id);
  for(const entry of [source,test]){
    const files = entry.match(/(?:^|[;,\s(])([.\w/-]+\.(?:html|cjs|js|json|md|py|yml|css|terproj))\b/g);
    assert.ok(files?.length,id+' '+entry);
    for(const file of files){
      const name=file.replace(/^[;,(\s]+/,'');
      assert.ok(fs.statSync(path.join(root,name)).isFile(),id+' '+name);
      assert.ok(line.includes(']('+name+')'),id+' missing link '+name);
    }
  }
}
assert.equal(old.archiveSHA256,'f0dcf51ec1d566c0079e38a0755a765c6f6ecaa68a7667e4b82de4c38d76ef27');
assert.equal(old.commands.length,231);
assert.equal(new Set(old.commands.map(x=>x.name)).size,231);
assert.equal(old.commands.filter(x=>x.invocations>0).length,225);
for(const c of old.commands){
  assert.ok(c.smoke,c.name);
  assert.equal(c.actual,c.expected,c.name);
}
assert.deepEqual(old.pageErrors,[]);
assert.equal(old.games.length,15);
for(const g of old.games)assert.ok(g.running&&!g.errors.length,g.name);
assert.equal(inventory.baseline,baseline);
assert.equal(inventory.baselineCount,219);
assert.deepEqual(inventory.missing,[]);
console.log('78 criteria and links matched. Archived 0.9 and dev.6 reports checked.');
