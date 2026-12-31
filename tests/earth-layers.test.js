'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

// Stub canvas painting and leave the surface image unloaded, so the model's
// physical controls are tested even when the map isn't available.
const brush = {
  fillRect(){}, beginPath(){}, lineTo(){}, stroke(){}, ellipse(){}, fill(){},
  clearRect(){}, fillText(){},
  createRadialGradient:()=>({addColorStop(){}}),
};
globalThis.document={
  createElement:()=>({getContext:()=>brush}),
  createElementNS:()=>({addEventListener(){}}),
  fonts:{load:async()=>{}},
};
const {exhibit,layerAt,distanceIn,depthAt} = require('../www/earth/stations/layers.js');
const {T}=require('../www/earth/craft.js');
const root=new T.Group(), nodes={};
const $=sel=>nodes[sel]??={setAttribute(){},classList:{toggle(){}}};
const model=exhibit.build({
  root,$,showText:(sel,value)=>$(sel).textContent=value,t:(_,en)=>en,sound(){},announce(){},refresh(){},
});
delete globalThis.document;

test('Earth probe samples a 30 km continental crust and the two PREM core boundaries',()=>{
  for (const [top,bottom,name] of [
    [0,29,'Crust'],[30,2890,'Mantle'],[2891,5149,'Outer core'],[5150,6371,'Inner core'],
  ]) {
    const layer=layerAt(top);
    assert.equal(layer.name[1],name);
    assert.equal(layerAt(bottom),layer);
    assert.equal(layerAt(layer.sample),layer);
  }
  assert.equal(layerAt(4000).state[1],'Liquid metal');
  assert.equal(layerAt(6371).state[1],'Solid metal');
});

test('Exaggerating the crust preserves the core and all drag depths round-trip',()=>{
  for (const scale of [1,12]) {
    assert.equal(distanceIn(30,scale),30*scale);
    for (const depth of [0,2891,5150,6371]) assert.equal(distanceIn(depth,scale),depth);
    let last=-1;
    for (let depth=0;depth<=6371;depth++) {
      const distance=distanceIn(depth,scale);
      assert.ok(distance>last);
      assert.equal(Math.round(depthAt(distance,scale)),depth);
      last=distance;
    }
  }
});

test('Layer keys, scale switch and dragging agree on a tilted globe',()=>{
  root.rotation.set(.16,.45,0);
  model.reset();
  const [probe,...targets]=model.targets;
  const position=()=>probe.getWorldPosition(new T.Vector3());
  const slider=$('#layers-depth');
  for (const name of ['Crust','Mantle','Outer core','Inner core']) {
    model.grab(targets.shift()).tap();
    model.update();
    assert.equal($('#layers-name').textContent,name);
    const depth=slider.value, start=position();
    $('#layers-scale').onclick();
    model.update();
    assert.equal(slider.value,depth);
    assert.equal(position().x===start.x,name.endsWith('core'));
  }
  model.reset();
  model.update();
  const start=position();
  model.grab(probe,start).move(-.75,0);
  model.update();
  assert.ok(Math.abs(position().x-start.x+.75)<.001);
  assert.equal($('#layers-name').textContent,'Outer core');
  model.grab(probe,position()).move(-5,0);
  model.update();
  assert.equal(slider.value,6371);
  $('#layers-next').onclick();
  model.update();
  assert.equal($('#layers-name').textContent,'Crust');
});
