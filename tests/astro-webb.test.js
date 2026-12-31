import test from 'node:test';
import assert from 'node:assert/strict';
import { deployment, segments } from '../www/astrophysics/labs/webb.js';

test('Webb has a vacant centre, twelve fixed segments and two wings of three', () => {
  assert.deepEqual([-1,0,1].map(side => segments.filter(s=>s.wing===side).length), [3,12,3]);
  const distances = segments.map(({x,y})=>Math.hypot(x,y));
  assert.ok(distances.every(d=>d>=1.32-1e-9));
  assert.equal(distances.filter(d=>Math.abs(d-1.32)<1e-9).length,6);
  const heights = segments.map(s=>s.y);
  assert.ok(Math.abs(Math.max(...heights)-Math.min(...heights)+1.32-6.6)<1e-9);
  for (const a of segments) for (const b of segments) {
    if (a!==b) assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=1.32-1e-9);
  }
});

test('the port mirror wing moves first, then the opposite hinge releases', () => {
  const folded = deployment(0), port = deployment(50), latched = deployment(100);
  assert.ok(folded.angle(1)>Math.PI/2);
  assert.equal(folded.angle(1),-folded.angle(-1));
  assert.ok(port.angle(1)>0 && port.angle(1)<folded.angle(1));
  assert.equal(port.angle(-1),latched.angle(-1));
  assert.equal(latched.angle(1),0);
  assert.ok(Math.abs(deployment(190).angle(-1))<1e-9);
  assert.deepEqual([0,100,200].map(step=>deployment(step).inPlace),[12,15,18]);
});

test('only after both wings latch do eighteen star images stack six at a time', () => {
  assert.deepEqual([200,240,280,320].map(step=>deployment(step).count),[0,6,12,18]);
  let previous = deployment(0);
  for (let step=1; step<=320; step++) {
    const next = deployment(step);
    if (step<=200) assert.ok(next.stacked.every(f=>f===0));
    assert.ok(next.stacked.every((f,i)=>f>=previous.stacked[i] && f<=1));
    assert.ok(next.stacked.filter(f=>f>0 && f<1).length<=6);
    previous = next;
  }
});
