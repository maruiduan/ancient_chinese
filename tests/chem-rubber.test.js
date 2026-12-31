'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {pull,heldLength,network}=require('../www/chemistry/stations/rubber-core.js');

test('Equal force stretches the more densely crosslinked sample less',()=>{
  assert.equal(pull(1,false),0);
  assert.equal(pull(1,true),0);
  for (let i=1;i<=100;i++) {
    const stretch=1+i/100;
    assert.ok(pull(stretch,true)>pull(stretch,false));
    assert.ok(pull(stretch,false)>pull(stretch-.01,false));
  }
  const longer=heldLength(false),shorter=heldLength(true);
  assert.equal(longer,2);
  assert.ok(1<shorter && shorter<longer);
  assert.ok(Math.abs(pull(longer,false)-pull(shorter,true))<1e-6);
});

test('Polymer spans double without stretching their contours or separating crosslinks',()=>{
  for (const dense of [false,true]) for (let i=0;i<=20;i++) {
    const stretch=1+i/20;
    const {chains,links}=network(stretch,dense);
    assert.equal(links.length,dense?4:2);
    for (const [x,y] of links) {
      const joined=chains.filter(chain=>chain.some(([a,b])=>Math.hypot(x-a,y-b)<1e-8));
      assert.equal(joined.length,2);
    }
    for (const chain of chains) {
      const span=chain.at(-1)[0]-chain[0][0];
      assert.ok(Math.abs(span-5*stretch)<1e-8);
      const length=chain.slice(1).reduce((sum,[x,y],j)=>
        sum+Math.hypot(x-chain[j][0],y-chain[j][1]),0);
      assert.ok(Math.abs(length-11)<.002);
    }
  }
});
