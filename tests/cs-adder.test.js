import test from 'node:test';
import assert from 'node:assert/strict';
import { ripple } from '../www/cs/stations/adder.js';

test('all four-bit sums keep the fifth bit and propagate carries right to left', () => {
  const inputs = new Set();
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
    const { columns, value } = ripple(a, b);
    assert.equal(value, a + b);
    assert.equal(columns.length, 4);
    let incoming = 0;
    columns.forEach(({ x, y, carry, sum, next }, i) => {
      assert.equal(x, (a >> i) & 1);
      assert.equal(y, (b >> i) & 1);
      assert.equal(carry, incoming);
      inputs.add([x, y, carry].join(''));
      assert.equal(sum, (value >> i) & 1);
      assert.equal(sum + 2 * next, x + y + carry);
      incoming = next;
    });
    assert.equal(incoming, value >> 4);
  }
  assert.equal(inputs.size, 8);
});

test('15 + 1 carries through all four columns, 9 + 4 needs no carry', () => {
  assert.deepEqual(ripple(15, 1).columns.map(c => c.carry), [0, 1, 1, 1]);
  assert.deepEqual(ripple(15, 1).columns.map(c => c.next), [1, 1, 1, 1]);
  assert.deepEqual(ripple(9, 4).columns.map(c => c.next), [0, 0, 0, 0]);
  for (const invalid of [-1, 16, 1.5, NaN, '1', null]) {
    assert.throws(() => ripple(invalid, 0), RangeError);
    assert.throws(() => ripple(0, invalid), RangeError);
  }
});
