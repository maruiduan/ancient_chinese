import test from 'node:test';
import assert from 'node:assert/strict';
import { starshipPose as pose } from '../www/astrophysics/labs/starship.js';

test('the cradle lowers the ship first and clears both stages before launch', () => {
  const initial = pose(0,0), stacked = pose(0,50);
  assert.equal(initial.armY-stacked.armY,initial.gap);
  assert.equal(stacked.gap,0);
  assert.equal(stacked.open,0);
  assert.equal(pose(0,69).open,1);
  assert.equal(pose(0,69).boosterEngines,0);
  assert.equal(pose(0,75).boosterEngines,33);
  assert.ok(pose(0,75).y > stacked.y);
});

test('hot staging lights all six ship engines before release, then turns Super Heavy back', () => {
  const ignition = pose(1,32), fly = pose(1,46), flip = pose(1,100);
  assert.equal(ignition.boosterEngines,3);
  assert.equal(ignition.shipEngines,6);
  assert.equal(ignition.gap,0);
  assert.ok(ignition.exhaust>0);
  assert.ok(Math.abs(Math.hypot(ignition.shipX,ignition.shipY)-71)<1e-8);
  assert.ok(fly.gap>0 && fly.shipX>ignition.shipX);
  assert.equal(flip.boosterEngines,13);
  assert.ok(flip.tilt>0 && flip.shipTilt<0);
});

test('the two tower arms close under the pins before engine cutoff, with no ship or hot-stage ring', () => {
  let previous = pose(2,0);
  for (let p=1;p<=100;p++) {
    const frame = pose(2,p);
    assert.ok(!frame.ship && !frame.ring);
    assert.ok(frame.y<=previous.y && frame.open<=previous.open);
    assert.ok(frame.y+63 >= frame.armY);
    if (frame.open>0) assert.ok(frame.boosterEngines>0 && frame.y+63>frame.armY);
    previous = frame;
  }
  assert.equal(previous.y+63,previous.armY);
  assert.equal(previous.open,0);
  assert.equal(previous.boosterEngines,0);
});
