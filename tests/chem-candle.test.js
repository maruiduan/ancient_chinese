'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {jars,fresh,limit,newCandle,advance}=require('../www/chemistry/stations/candle-core.js');

test('Equal candles under different bells go out in order, with oxygen still present',()=>{
  assert.equal(fresh,21);
  assert.equal(limit,14);
  const small=newCandle(true),large=newCandle(true);
  for (let i=0;i<200;i++) {
    advance(small,jars.small,.02,true);
    advance(large,jars.large,.02,true);
  }
  assert.equal(small.lit,false);
  assert.equal(small.oxygen,limit);
  assert.ok(large.lit && large.oxygen>small.oxygen && large.oxygen<fresh);
  advance(large,jars.large,3,true);
  assert.deepEqual(large,small);
  advance(small,jars.small,100,true);
  assert.deepEqual(large,small);
});

test('Air can sustain a flame but will not automatically relight a cold wick',()=>{
  const candle=newCandle(true);
  advance(candle,jars.small,1,true);
  const before=candle.oxygen;
  advance(candle,jars.small,.1,false);
  assert.ok(candle.oxygen>before && candle.oxygen<fresh);
  advance(candle,jars.small,3,false);
  assert.equal(candle.oxygen,fresh);
  assert.ok(candle.lit);
  advance(candle,jars.small,6,true);
  advance(candle,jars.small,10,false);
  assert.ok(!candle.lit && candle.oxygen===fresh);
});

test('Same simulated time uses equal oxygen amounts across bell volumes and frame rates',()=>{
  const a=newCandle(true),b=newCandle(true);
  advance(a,jars.small,1,true);
  for (let i=0;i<60;i++) advance(b,jars.large,1/60,true);
  const usedA=(fresh-a.oxygen)*jars.small.air, usedB=(fresh-b.oxygen)*jars.large.air;
  assert.ok(Math.abs(usedA-usedB)<1e-9);
});
