'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {brine, changeSample, maxWater, minWater, maxSalt, spoon, portion} =
  require('../www/chemistry/stations/solution-core.js');

test('At 20 °C an extra spoon stays solid once the salt solution is saturated', () => {
  const mix = brine(100, 36);
  assert.equal(mix.saturated, true);
  assert.equal(mix.excess, 0);
  assert.equal(mix.percent.toFixed(1), '26.5');
  const more = changeSample(mix, 'salt');
  assert.equal(more.excess, 9);
  assert.equal(more.percent, mix.percent);
  assert.equal(mix.salt, 36);
});

test('Adding water dissolves excess before further dilution lowers the concentration', () => {
  const solid = brine(100, 45);
  const clear = changeSample(solid, 'water');
  assert.equal(clear.excess, 0);
  assert.equal(clear.percent, solid.percent);
  const diluted = changeSample(clear, 'water');
  assert.equal(diluted.saturated, false);
  assert.equal(diluted.percent.toFixed(1), '23.1');
  assert.deepEqual(changeSample(diluted, 'evaporate', 2), solid);
});

test('The spoon and water controls respect their stops and conserve added salt', () => {
  for (let water = minWater; water <= maxWater; water += portion)
    for (let salt = 0; salt <= maxSalt; salt += spoon) {
      const mix = brine(water, salt);
      for (const action of ['water','evaporate','salt']) {
        const next = changeSample(mix, action);
        assert.ok(next.water >= minWater && next.water <= maxWater);
        assert.ok(next.dissolved <= 0.36 * next.water);
        assert.ok(next.excess >= 0);
        assert.equal(next.excess + next.dissolved, action === 'salt' ? Math.min(maxSalt, salt + spoon) : salt);
      }
    }
});
