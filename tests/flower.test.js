'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { crossPollinate, development } = require('../www/biology/labs/flower.js');

test('Either blossom can supply pollen and the other receives it', () => {
  for (const i of [0,1]) {
    const pickup = crossPollinate(undefined,i);
    assert.deepEqual(pickup,{source:i,delivered:false});
    assert.deepEqual(crossPollinate(pickup.source,i),pickup);
    assert.deepEqual(crossPollinate(pickup.source,null),pickup);
    assert.deepEqual(crossPollinate(pickup.source,1-i),{source:i,delivered:true});
  }
});

test('The cherry timeline separates pollination, tube growth, fertilization and fruit set', () => {
  const sequence = new Set();
  let previous = development(true,0);
  for (let i=0; i<=100; i++) {
    assert.deepEqual(development(false,i/100), {stage:'flower',tube:0,fruit:0});
    const current = development(true,i/100);
    assert.ok(current.tube>=previous.tube && current.tube<=1);
    assert.ok(current.fruit>=previous.fruit && current.fruit<=1);
    if (current.stage==='fertilized' || current.fruit>0) assert.equal(current.tube,1);
    if (current.fruit>0) assert.ok(sequence.has('fertilized'));
    previous=current;
    sequence.add(current.stage);
  }
  assert.deepEqual([...sequence],['pollen','tube','fertilized','fruit','seed']);
  assert.equal(previous.fruit,1);
});
