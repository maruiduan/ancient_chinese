'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {tarnish}=require('../www/chemistry/stations/rust.js');

test('Iron stays clean if either water or oxygen is missing, or the paint is intact',()=>{
  for (const day of [0,1,3,7]) {
    for (const id of ['dry','sealed','paint']) assert.equal(tarnish(id,day),0);
  }
});

test('Rust patches spread in aerated water, faster in mildly salty water',()=>{
  assert.equal(tarnish('water',0),0);
  assert.equal(tarnish('salt',0),0);
  for (let day=1;day<=7;day++) {
    const fresh=tarnish('water',day),salty=tarnish('salt',day);
    assert.ok(fresh>tarnish('water',day-1));
    assert.ok(salty>tarnish('salt',day-1));
    assert.ok(salty>fresh && salty<=1);
  }
});
