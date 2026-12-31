import test from 'node:test';
import assert from 'node:assert/strict';
import { AU, SUN_MU, TAU } from '../www/astrophysics/physics-core.js';
import { advance, anomalyAtDistance, bodies, bodyAt } from '../www/astrophysics/labs/comet.js';

function near(a,b,epsilon=1e-9) {
  assert.ok(Math.abs(a-b)<epsilon,a+' != '+b);
}

test('Rosetta-era 67P and Eros span the observed heliocentric distances in different periods',()=>{
  for (const [key,q,Q,period] of [['rosetta',1.24,5.68,6.44],['eros',1.133,1.783,1.76]]) {
    const closest = bodyAt(key,0), farthest = bodyAt(key,Math.PI);
    near(closest.r,q);
    near(farthest.r,Q);
    near(bodies[key].period,period,.01);
    near(q*closest.speed,Q*farthest.speed);
    near(closest.sunlight/farthest.sunlight,(Q/q)**2);
  }
});

test('a complete turn conserves specific energy and advances by equal mean anomalies',()=>{
  for (const key of Object.keys(bodies)) {
    const {e,a} = bodies[key];
    let E = 0;
    for (let i=1;i<=100;i++) {
      E = advance(key,E,.01);
      const m = bodyAt(key,E);
      near(m.speed**2/2 - SUN_MU/(AU*m.r), -SUN_MU/(2*AU*a));
      if (i<100) near(E-e*Math.sin(E),TAU*i/100);
      // The ion tail always points away from the Sun on both orbital arcs.
      near(Math.cos(m.angle),m.x/m.r);
      near(Math.sin(m.angle),m.y/m.r);
      near(bodyAt(key,anomalyAtDistance(key,m.r,E>Math.PI)).y,m.y,1e-6);
    }
    near(bodyAt(key,E).x,bodies[key].q);
    near(bodyAt(key,E).y,0);
  }
});

test('only the comet develops tails at equal illumination, and dragging clamps at the apsides',()=>{
  for (const key of Object.keys(bodies)) {
    const {q,Q} = bodies[key];
    near(bodyAt(key,anomalyAtDistance(key,-1,true)).r,q);
    near(bodyAt(key,anomalyAtDistance(key,12,false)).r,Q);
    const m = bodyAt(key,anomalyAtDistance(key,1.24,false));
    near(m.sunlight,1/1.24**2);
    near(m.activity,key==='eros' ? 0 : 1);
    near(bodyAt(key,Math.PI).activity,0);
  }
});
