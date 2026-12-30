'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { pitchRadius, gearProfile, train } = require('../www/engineering/station-gears.js');
const { motion } = require('../www/engineering/station-engine.js');
const { trajectory } = require('../www/engineering/station-catapult.js');

const tau = Math.PI * 2;
const teeth = [8, 12, 16, 24];
const close = (a, b) => assert.ok(Math.abs(a-b) < 1e-9, a + ' differs from ' + b);

test('The idler reverses the output without changing its speed', () => {
  for (const driver of teeth) for (const driven of teeth) {
    const turn = 1.85 * tau;
    const direct = train(driver, driven, false, turn);
    const via = train(driver, driven, true, turn);
    close(direct.output - Math.PI / driven, -via.output);
    close(via.middle - Math.PI / 8, -turn * driver / 8);
    close(via.output * pitchRadius(driven), turn * pitchRadius(driver));
  }
});

test('All 16 pairs mesh without crossing throughout a tooth pitch', () => {
  // Only the parts of the two polygons that reach the shared pitch point can touch.
  function edges(n, angle, offset) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const points = gearProfile(n).shape.getPoints().map(({ x, y }) => ({
      x: x * c - y * s + offset, y: x * s + y * c
    }));
    const result = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i];
      if ((Math.max(a.x,b.x) >= -.16) && (Math.min(a.x,b.x) <= .16)) result.push([a,b]);
    }
    return result;
  }
  function side([a,b], p) {
    return (p.y-a.y) * (b.x-a.x) - (b.y-a.y) * (p.x-a.x);
  }
  function straddles(line, [a,b]) { return side(line,a) * side(line,b) < 0; }
  for (const driver of teeth) for (const driven of teeth) {
    for (let k = 0; k <= 64; k++) {
      const turn = k * tau / (64 * driver);
      const left = edges(driver, turn, -pitchRadius(driver));
      const right = edges(driven, train(driver, driven, false, turn).output, pitchRadius(driven));
      assert.ok(left.length && right.length);
      assert.ok(!left.some(a => right.some(b => straddles(a,b) && straddles(b,a))),
        'interference at ' + [driver, driven, k]);
    }
  }
});

test('The wrist pin stays on the slider and each valve opens for just one stroke', () => {
  for (let degrees = -720; degrees <= 720; degrees++) {
    const p = motion(degrees * tau / 360);
    close(Math.hypot(p.x, p.y), .91);
    close(Math.hypot(p.x, p.piston - p.y), 2.7);
    if (p.stroke !== 0) close(p.intake, 0);
    if (p.stroke !== 3) close(p.exhaust, 0);
  }
  close(motion(0).piston, motion(tau).piston);
  close(motion(Math.PI / 2).intake, 1);
  close(motion(3.5 * Math.PI).exhaust, 1);
  assert.deepEqual([0,1,2,3,4].map(i => motion(i * Math.PI).stroke), [0,1,2,3,0]);
});

test('A full pull can reach all three towers and gravity is independent of the weights', () => {
  for (const [mass, x] of [[1,-.35],[3,2.9],[5,6.15]]) {
    const shot = trajectory(45, mass);
    const y = shot.position((x - shot.start.x) / shot.vx).y;
    assert.ok(y > .8 && y < 1.9);
    for (const degrees of [25,45,65]) {
      const arc = trajectory(degrees, mass);
      const pos = arc.position;
      close(pos(.2).y - 2 * pos(.1).y + pos(0).y, -.0981);
      close(pos(.2).x - 2 * pos(.1).x + pos(0).x, 0);
      close(pos(arc.time).y, .204);
      assert.ok(trajectory(degrees, mass, .5).vx < arc.vx);
    }
  }
});
