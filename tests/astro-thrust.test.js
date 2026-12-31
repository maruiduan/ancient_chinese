import test from 'node:test';
import assert from 'node:assert/strict';
import { EARTH_RADIUS, orbitalEnergy } from '../www/astrophysics/physics-core.js';
import { lift, coast } from '../www/astrophysics/labs/thrust.js';

test('The pad supports the rocket until thrust exceeds weight, then Fnet = ma', () => {
  for (const ratio of [0,.6,1]) assert.deepEqual(lift(ratio,2), { speed:0, height:0, acceleration:0 });
  assert.deepEqual(lift(1.5,2), { speed:9.80665, height:9.80665, acceleration:9.80665/2 });
  assert.equal(lift(2,2).height,4*lift(2,1).height);
});

test('Only the horizontal preset stays aloft at the 400 km circular speed', () => {
  const orbit = coast(90);
  assert.equal(orbit.impact,false);
  assert.ok(Math.abs(orbit.duration/60-92.4)<.1);
  const initial = orbit.path[0];
  assert.ok(Math.abs(initial[2]-7.67)<.01);
  for (const [x,y] of orbit.path) assert.ok(Math.abs(Math.hypot(x,y)-EARTH_RADIUS-400)<1e-4);
  for (let tilt=0; tilt<90; tilt+=5) {
    const flight = coast(tilt);
    assert.ok(flight.impact && flight.duration<orbit.duration);
    const [x,y] = flight.path.at(-1);
    assert.ok(Math.abs(Math.hypot(x,y)-EARTH_RADIUS)<.00001);
    assert.ok(Math.abs(orbitalEnergy(flight.path[0])-orbitalEnergy(initial))<1e-10);
  }
});
