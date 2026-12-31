import test from 'node:test';
import assert from 'node:assert/strict';
import { risingAir } from '../www/earth/stations/clouds.js';

test('The parcel reaches its dew point at the dashed line, then cools more slowly', () => {
  // Starting at 25 °C, a dew point of 17 °C gives a cloud base of 1 km.
  assert.deepEqual(risingAir(0,17),{base:1000,temperature:25,cloud:false});
  assert.deepEqual(risingAir(1000,17),{base:1000,temperature:15,cloud:true});
  assert.deepEqual(risingAir(2000,17),{base:1000,temperature:9,cloud:true});
  assert.equal(risingAir(975,17).cloud,false);
});

test('Moister air forms a lower cloud. No slider combination reaches freezing', () => {
  let previous=Infinity;
  for (let dew=10;dew<=23;dew++) {
    const {base}=risingAir(0,dew);
    assert.ok(base<previous && base>0 && base<2000);
    previous=base;
    assert.equal(risingAir(base,dew).temperature,dew-2*base/1000);
    assert.ok(risingAir(2000,dew).temperature>0);
    assert.equal(risingAir(base-25,dew).cloud,false);
    assert.equal(risingAir(base,dew).cloud,true);
  }
});
