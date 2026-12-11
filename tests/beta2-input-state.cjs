'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{InputState}=require('../engine/input-state.cjs');
test('held state merges physical devices; edges live for the whole frame',()=>{
 const input=new InputState(x=>String(x).toLowerCase());
 assert.equal(input.hold('W','keyboard:KeyW',true),true);assert.equal(input.hold('w','keyboard:KeyW',true),false);
 assert.equal(input.hold('w','pad:0',true),false);assert.equal(input.keys.has('w'),true);assert.equal(input.pressed.has('w'),true);
 input.frameEnd();assert.equal(input.keys.has('w'),true);assert.equal(input.pressed.has('w'),false);
 assert.equal(input.hold('w','keyboard:KeyW',false),false);assert.equal(input.keys.has('w'),true);assert.equal(input.released.has('w'),false);
 assert.equal(input.hold('w','pad:0',false),true);assert.equal(input.keys.has('w'),false);assert.equal(input.released.has('w'),true);assert.equal(input.released.has('w'),true);
 input.frameEnd();assert.equal(input.released.has('w'),false)
});
test('left/right modifier, touch cancellation and focus reset do not invent releases',()=>{
 const i=new InputState();i.hold('shift','keyboard:ShiftLeft',true);i.hold('shift','keyboard:ShiftRight',true);i.frameEnd();
 i.hold('shift','keyboard:ShiftLeft',false);assert.ok(i.keys.has('shift'));assert.ok(!i.released.has('shift'));
 i.hold('w','touch:10',true);i.hold('w','touch:11',true);i.releaseSource('touch:10');assert.ok(i.keys.has('w'));assert.ok(!i.released.has('w'));
 i.releasePrefix('touch:');assert.ok(i.released.has('w'));assert.ok(!i.keys.has('w'));i.reset();assert.deepEqual([i.keys.size,i.pressed.size,i.released.size,i.sources.size],[0,0,0,0]);
 assert.equal(i.hold('shift','keyboard:ShiftRight',false),false);assert.equal(i.released.size,0);
});
test('quick tap and transient mouse wheel pulse',()=>{
 const i=new InputState();i.hold('a','keyboard:KeyA',true);i.hold('a','keyboard:KeyA',false);assert.ok(i.pressed.has('a')&&i.released.has('a')&&!i.keys.has('a'));
 i.pulse('колесо_вверх');assert.ok(i.pressed.has('колесо_вверх')&&!i.keys.has('колесо_вверх')&&!i.released.has('колесо_вверх'));i.frameEnd();assert.equal(i.pressed.size+i.released.size,0);
});
