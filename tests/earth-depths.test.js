'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {depthAt,profile}=require('../www/earth/stations/depths.js');

test('Each ocean zone has room on the ruler and exact depth boundaries',()=>{
  const marks=[0,200,1000,4000,6000,10900];
  marks.forEach((metres,i)=>{
    assert.equal(depthAt(i/5),metres);
    assert.equal(profile(metres).zone,Math.min(i,4));
    if (i) assert.equal(profile(metres-10).zone,i-1);
  });
  assert.equal(depthAt(-1),0);
  assert.equal(depthAt(2),10900);
  for (let d=0;d<=10900;d+=10) assert.equal(depthAt(profile(d).level),d);
});

test('The external pressure includes air at sea level and rises about one atm per 10 m',()=>{
  assert.equal(profile(0).atm,1);
  assert.equal(profile(40).atm,5);
  assert.equal(profile(10900).atm,1091);
  for (let d=10;d<=10900;d+=10) assert.equal(profile(d).atm-profile(d-10).atm,1);
});
