import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, direction, position, robotStart } from '../www/cs/stations/robot.js';

test('a stationary robot reacts to changes on either side of its distance goal', () => {
  const state = { ...robotStart(), car: 38 };
  assert.equal(direction(state), 0);
  assert.equal(advance(state, 10), 38);
  state.wall = position(state, 'wall', 45);
  assert.equal(direction(state), -1);
  assert.equal(advance(state, 1 / 12), 37);
  state.target = 5;
  assert.equal(direction(state), 1);
  assert.equal(advance(state, 1 / 12), 39);
  assert.equal(advance(state, .25), 40);
  assert.equal(state.car, 38);
});

test('every allowed target is reachable without crossing the moving barrier', () => {
  for (let target = 5; target <= 20; target++) {
    for (let wall = 20; wall <= 60; wall++) {
      for (const car of [0, wall / 2, wall - 4]) {
        const state = { target, wall, car };
        for (let i = 0; i < 80 && direction(state) !== 0; i++) {
          const before = Math.abs(wall - state.car - target);
          state.car = advance(state, i % 2 ? .09 : .04);
          assert.ok(Math.abs(wall - state.car - target) < before);
          assert.ok(state.car >= 0 && wall - state.car >= 4);
        }
        assert.equal(wall - state.car, target);
      }
    }
  }
});

test('drag limits hold during mid-step motion and leave room to back up', () => {
  const state = { car: 33.2, wall: 41, target: 7 };
  assert.equal(position(state, 'wall', 10), 38);
  assert.equal(position(state, 'wall', 99), 60);
  assert.equal(position(state, 'car', 56), 37);
  assert.equal(position(state, 'car', -1), 0);
  assert.equal(position(robotStart(), 'wall', -9), 20);
  assert.equal(advance(state, 0), state.car);
  assert.equal(advance(state, .1), 34);
});
