import test from 'node:test';
import assert from 'node:assert/strict';
import { orderSteps, swapCars } from '../www/cs/stations/sort.js';

function* orders(values) {
  if (values.length === 0) yield [];
  for (const n of values) {
    for (const rest of orders(values.filter(x => x !== n))) yield [n, ...rest];
  }
}

test('manual moves and algorithm frames leave the starting train intact', () => {
  const row = Object.freeze([5, 2, 4, 1, 6, 3]);
  const moved = swapCars(row, 0, 3);
  assert.deepEqual(moved, [1, 2, 4, 5, 6, 3]);
  assert.deepEqual(swapCars(moved, 3, 0), row);
  assert.deepEqual(swapCars(row, 4, 4), row);
  for (const invalid of [-1, 1.5, 6, '2', NaN]) assert.throws(() => swapCars(row, 0, invalid), RangeError);
  assert.throws(() => orderSteps(row, 'unknown'), RangeError);

  const [comparison, move] = orderSteps(row, 'bubble');
  assert.deepEqual(comparison, { row, kind: 'compare', a: 0, b: 1, comparisons: 1, swaps: 0, settled: 0 });
  assert.deepEqual(move, { row: [2, 5, 4, 1, 6, 3], kind: 'swap', a: 0, b: 1, comparisons: 1, swaps: 1, settled: 0 });
});

test('both methods place every car and report exact counts on all 720 arrangements', () => {
  const sorted = [1, 2, 3, 4, 5, 6];
  for (const row of orders(sorted)) {
    const inversions = row.reduce((count, n, i) => count + row.slice(i+1).filter(m => m < n).length, 0);
    for (const method of ['bubble', 'selection']) {
      const steps = orderSteps(row, method);
      let prev = row, comparisons = 0, swaps = 0, prefix = 0;
      for (const frame of steps) {
        const { a, b, kind, settled } = frame;
        if (kind === 'compare') {
          comparisons++;
          assert.ok(a < b);
          if (method === 'bubble') assert.equal(b, a + 1);
          else assert.equal(prev[a], Math.min(...prev.slice(prefix, b)));
        }
        if (kind === 'swap') {
          swaps++;
          assert.ok(prev[a] > prev[b]);
          if (method === 'bubble') assert.equal(b, a + 1);
          else assert.equal(prev[b], Math.min(...prev.slice(a)));
          prev = swapCars(prev, a, b);
        }
        assert.deepEqual(frame.row, prev);
        assert.equal(frame.comparisons, comparisons);
        assert.equal(frame.swaps, swaps);
        const placed = method === 'bubble' ? prev.slice(prev.length - settled) : prev.slice(0, settled);
        assert.deepEqual(placed, method === 'bubble' ? sorted.slice(sorted.length - settled) : sorted.slice(0, settled));
        prefix = settled;
      }
      assert.equal(steps.at(-1).kind, 'done');
      assert.deepEqual(prev, sorted);
      if (method === 'bubble') {
        assert.equal(swaps, inversions);
        assert.ok(comparisons >= 5 && comparisons <= 15);
        if (inversions === 0) assert.equal(comparisons, 5, 'stop after the first unchanged pass');
      } else {
        assert.equal(comparisons, 15);
        assert.ok(swaps <= 5);
      }
    }
  }
});
