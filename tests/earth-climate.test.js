import test from 'node:test';
import assert from 'node:assert/strict';
import { sunlight } from '../www/earth/stations/climate.js';

test('geographic belts stay fixed as the overhead Sun crosses the equator', () => {
  const examples=[[80,0],[67,0],[66,1],[24,1],[23,2],[0,2],[-23,2],[-24,3],[-66,3],[-67,4],[-80,4]];
  for (const dec of [0,23.44,-23.44]) {
    for (const [lat,zone] of examples) assert.equal(sunlight(lat,dec).zone,zone);
    assert.equal(sunlight(dec,dec).noon,90);
  }
  assert.equal(sunlight(45,0).noon,45);
  assert.equal(sunlight(90,0).noon,0);
});

test('opposite seasons switch polar day and polar night', () => {
  for (const sign of [-1,1]) {
    const winter=sunlight(75*sign,-23.44*sign);
    const summer=sunlight(75*sign,23.44*sign);
    assert.equal(winter.polarNight,true);
    assert.equal(summer.polarDay,true);
    assert.equal(summer.polarNight,false);
    assert.ok(Math.abs(winter.noon+8.44)<1e-8);
    assert.ok(Math.abs(summer.noon-38.44)<1e-8);
    for (const lat of [0,45,66]) {
      assert.equal(sunlight(lat,23.44*sign).polarDay,false);
      assert.equal(sunlight(lat,23.44*sign).polarNight,false);
    }
  }
});
