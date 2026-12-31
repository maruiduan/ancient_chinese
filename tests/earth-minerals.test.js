'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');

// Exercise the actual Three.js model, including its gesture coordinates and
// animation. Stub only the texture painter and the reading/selection controls.
const brush={
  fillRect(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}, strokeRect(){},
  ellipse(){}, fill(){}, fillText(){}, createRadialGradient:()=>({addColorStop(){}}),
};
globalThis.document={createElement:()=>({getContext:()=>brush})};
const {exhibit}=require('../www/earth/stations/minerals.js');
const {T}=require('../www/earth/craft.js');
const nodes={};
const $=id=>nodes[id]??={setAttribute(){}};
const root=new T.Group();
const samples=exhibit.build({
  root,$,t:(_,en)=>en,showText(id,value){$(id).textContent=value;},sound(){},announce(){},
});
delete globalThis.document;

test('All three Mohs comparisons reverse on swap and leave a fresh face for the next test',()=>{
  samples.reset();
  samples.update(0,false);
  const swap=$('#minerals-swap');
  const names=['Calcite 3','Fluorite 4','Quartz 7'];
  assert.ok(swap.disabled);
  for (const [a,b] of [[2,1],[2,0],[1,0]]) {
    $('#minerals-'+a).onclick();
    $('#minerals-'+b).onclick();
    assert.ok(samples.moving(false));
    for (let i=0;i<80;i++) samples.update(1/60,false);
    assert.equal($('#minerals-pair').textContent,names[a]+' → '+names[b]);
    assert.equal($('#minerals-result').textContent,'Scratched');
    assert.ok(!samples.moving(false) && !swap.disabled);
    swap.onclick();
    samples.update(0,true);
    assert.equal($('#minerals-pair').textContent,names[b]+' → '+names[a]);
    assert.equal($('#minerals-result').textContent,'No scratch');
    assert.ok(!samples.moving(true));
  }
});

test('A rotated workbench still picks the right target and a cancelled drag makes no mark',()=>{
  samples.reset();
  root.rotation.set(.22,.45,0);
  const [calcite,,quartz]=samples.fallbackTargets;
  const start=quartz.getWorldPosition(new T.Vector3());
  const delta=calcite.getWorldPosition(new T.Vector3()).sub(start);
  for (const cancelled of [true,false]) {
    const drag=samples.grab(quartz,start);
    drag.move(delta.x,delta.y);
    drag.end(cancelled);
    samples.update(0,true);
    assert.equal($('#minerals-result').textContent,cancelled?'Pick one':'Scratched');
    assert.equal($('#minerals-swap').disabled,cancelled);
  }
});
