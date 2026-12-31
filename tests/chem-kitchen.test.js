'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {sample}=require('../www/chemistry/stations/kitchen-core.js');

test('Both jars start layered and shaking disperses equal volumes of oil',()=>{
  for (const coated of [true,false]) {
    assert.deepEqual(sample(-1,coated),{layer:1,drops:[]});
    assert.equal(sample(0,coated).layer,0);
  }
  assert.deepEqual(sample(0,true),sample(0,false));
});

test('Coalescing spherical drops conserve their total volume up to the surface',()=>{
  const volume=drops=>drops.reduce((sum,[,,r])=>sum+r**3,0);
  const initial=volume(sample(0,false).drops);
  for (const [t,n] of [[0,4],[.28,2],[.56,1],[.8,1]]) {
    const {drops}=sample(t,false);
    assert.equal(drops.length,n);
    assert.ok(Math.abs(volume(drops)-initial)<1e-8);
    assert.equal(volume(sample(t,true).drops),initial);
  }
});

test('At the same elapsed time, coated oil drops can rise while remaining separate',()=>{
  let layer=0;
  for (let step=1;step<=100;step++) {
    const t=step/100;
    const plain=sample(t,false);
    assert.ok(plain.layer>=layer && plain.layer<=1);
    layer=plain.layer;
    const coated=sample(t,true);
    assert.equal(coated.layer,0);
    assert.equal(coated.drops.length,4);
    assert.ok(coated.drops.every(([,y],i)=>y<sample(0,true).drops[i][1]));
  }
  assert.deepEqual(sample(1,false),sample(-1,false));
});
