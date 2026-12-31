'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const { washSpots, lather, rinse }=require('../www/body/stations/hygiene.js');

test('A rub covers only the touched side, including between sparse pointer events',()=>{
  const marks=washSpots.map(()=>0);
  // Sweep horizontally through the two fingertip targets, without touching either endpoint.
  lather(marks,false,35,50,214,50,14);
  const covered=()=>washSpots.filter((_,i)=>marks[i]);
  assert.deepEqual(covered(),washSpots.filter(([region])=>region===1));
  assert.equal(lather(marks,false,35,50,214,50,14),-1);
  assert.ok(washSpots.some(([region])=>region===5));
  assert.ok(covered().every(([region])=>region!==5));
});

test('Rinsing removes only lathered marks and preserves spots missed on either side',()=>{
  let marks=washSpots.map(()=>0);
  assert.deepEqual(rinse(marks),marks);
  // A tap in the palm leaves every web, thumb and nail-edge mark in place.
  const i=lather(marks,false,149,209,149,209,28);
  assert.equal(washSpots[i][0],0);
  assert.equal(marks.filter(Boolean).length,1);
  marks=rinse(marks);
  assert.equal(marks[i],2);
  assert.deepEqual(rinse(marks),marks);
  assert.equal(lather(marks,false,149,209,149,209,28),-1);
  for (const side of [false,true]) {
    for (const [,x,y] of washSpots) lather(marks,side,x,y,x,y,27);
    marks=rinse(marks);
    assert.equal(marks.every(value=>value===2),side);
  }
  assert.deepEqual(new Set(washSpots.map(([region])=>region)),new Set([0,1,2,3,4,5]));
});
