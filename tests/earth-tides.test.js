import test from 'node:test';
import assert from 'node:assert/strict';
import { tideAt } from '../www/earth/stations/tides.js';

function near(actual,expected) {
  assert.ok(Math.abs(actual-expected)<1e-12,actual+' differs from '+expected);
}

test('new and full moons reinforce both high waters, quarter moons reduce the range',()=>{
  for (const moon of [0,Math.PI]) {
    near(tideAt(moon,0).height,1);
    near(tideAt(moon,Math.PI).height,1);
    near(tideAt(moon,Math.PI/2).height,-1);
    near(tideAt(moon,Math.PI/2).range,1);
  }
  for (const moon of [Math.PI/2,3*Math.PI/2]) {
    const reduced=(1-.46)/(1+.46);
    near(tideAt(moon,Math.PI).range,reduced);
    near(tideAt(moon,Math.PI).height,-reduced);
    near(tideAt(moon,Math.PI/2).height,reduced);
  }
});

test('the rotating coast follows the two combined tides at every lunar angle',()=>{
  for (let moon=0;moon<2*Math.PI;moon+=.17) {
    for (let coast=0;coast<2*Math.PI;coast+=.16) {
      const {height,level,range,rising}=tideAt(moon,coast);
      near(height,(Math.cos(2*(coast-moon))+.46*Math.cos(2*coast))/1.46);
      near(height,level(coast+Math.PI));
      near(-height,level(coast+Math.PI/2));
      assert.ok(Math.abs(height)<=range && range<=1);
      if (Math.abs(height)<range-.001) assert.equal(rising,level(coast+.001)>height);
    }
  }
});
