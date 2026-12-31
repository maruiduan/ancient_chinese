'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {pens,frontAt,timeAt,bands}=require('../www/chemistry/stations/ink-core.js');

test('The front wicks up from the reservoir, decelerates and can be scrubbed back',()=>{
  for (const gap of [.08,.17,.27]) {
    const start=frontAt(0,gap);
    assert.ok(start<0);
    assert.ok(Math.abs(frontAt(.25,gap)-(1+start)/2)<1e-12);
    for (let i=0;i<=100;i++) {
      const t=i/100;
      assert.ok(Math.abs(timeAt(frontAt(t,gap),gap)-t)<1e-12);
    }
    assert.equal(timeAt(-1,gap),0);
    assert.equal(timeAt(2,gap),1);
  }
});

test('All dyes wait for the water and remain behind its front, with distinct final patterns',()=>{
  const patterns=[];
  for (const key of pens) {
    assert.ok(bands(key,-.1).every(b=>b.distance===0));
    const full=bands(key,1);
    const half=bands(key,.5);
    assert.ok(full.length>1);
    full.forEach(({distance,color},i)=>{
      assert.ok(distance>0 && distance<1);
      assert.deepEqual(half[i],{distance:distance/2,color});
      if (i) assert.ok(distance-full[i-1].distance>.15);
    });
    patterns.push(full.map(b=>b.distance).join());
  }
  // Every clue can be solved without relying on color perception.
  assert.equal(new Set(patterns).size,pens.length);
});
