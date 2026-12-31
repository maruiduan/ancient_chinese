import test from 'node:test';
import assert from 'node:assert/strict';
import { skySample } from '../www/earth/stations/air.js';

test('The sky ruler expands the lower layers and ends inside the exosphere',()=>{
  assert.deepEqual([0,1,2,3,4,5].map(p=>skySample(p).km),[0,12,50,85,600,1000]);
  assert.deepEqual([0,.9,1,2,3,4,5].map(p=>skySample(p).index),[0,0,1,2,3,4,4]);
  assert.deepEqual(skySample(-.5),skySample(0));
  assert.deepEqual(skySample(5.5),skySample(5));
  for (let i=1;i<=1000;i++) {
    const {km,celsius}=skySample(i/200);
    assert.ok(km>skySample((i-1)/200).km);
    assert.ok(Number.isFinite(celsius));
  }
});

test('The standard temperature profile cools, warms, cools and warms again',()=>{
  const temperatures=[0,1,2,3,3+(400-85)/(600-85),5].map(p=>skySample(p).celsius);
  const reference=[15,-56.5,-2.5,-84.257,722.68,726.85];
  temperatures.forEach((value,i)=>assert.ok(Math.abs(value-reference[i])<.01));
  // The cold plateau straddles the tropopause in the simplified layer map.
  assert.ok(Math.abs(skySample(1.1).celsius+56.5)<.01);
  assert.ok(Math.abs(skySample(5/12).celsius+17.5)<.1);
});
