import test from 'node:test';
import assert from 'node:assert/strict';
import { dockingStep, dockingStatus, dockingFrame } from '../www/astrophysics/labs/docking.js';

test('the final approach waits for lateral alignment and gentle closure', () => {
  for (const [offset, speed, status] of [[-2,10,'align'],[2,10,'align'],[0,20,'brake']]) {
    const s = { distance:3, offset, speed, playing:true };
    dockingStep(s,.1);
    assert.equal(s.distance,3);
    assert.equal(s.playing,false);
    assert.equal(dockingStatus(s),status);
  }
});

test('closing speed in cm/s, 10x time, pause and contact without overshoot', () => {
  for (const speed of [5,10,15]) {
    const s = { distance:3, offset:0, speed, playing:true };
    assert.equal(dockingStatus(s),'approach');
    for (let i=0;i<10;i++) dockingStep(s,.1);
    assert.ok(Math.abs(s.distance - (3-speed/10))<1e-10);
    const gap = s.distance;
    s.playing = false;
    dockingStep(s,.1);
    assert.equal(s.distance,gap);
    assert.equal(dockingStatus(s),'ready');
    s.playing = true;
    for (let i=0;i<60;i++) dockingStep(s,.1);
    assert.equal(s.distance,0);
    assert.equal(s.playing,false);
    assert.equal(dockingStatus(s),'docked');
  }
});

test('both spacecraft meet the station exactly in close and wide views', () => {
  for (const aspect of [.975,1.57]) for (const ship of [0,1]) {
    const s = { ship, distance:3, offset:3.4, wide:0 };
    const start = dockingFrame(s,aspect);
    assert.ok(start.sx > start.tx && start.ty < start.y);
    assert.ok(start.sx < aspect*5);
    s.distance = s.offset = 0;
    for (const wide of [0,1]) {
      const f = dockingFrame({...s,wide},aspect);
      assert.equal(f.x,f.sx);
      assert.equal(f.y,f.ty);
      assert.equal(f.scale,f.size);
    }
  }
});
