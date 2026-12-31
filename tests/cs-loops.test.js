import test from 'node:test';
import assert from 'node:assert/strict';
import { examples, execute, sample } from '../www/cs/stations/loops.js';

function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
}

test('repeating the example sequences closes every drawing without turning at the origin between laps', () => {
  for (const program of examples) {
    const { times, code } = program;
    const trace = execute(program);
    assert.equal(trace.length, 1 + times * code.length);
    for (let i = 1; i < trace.length; i++) {
      const p = trace[i], prev = trace[i - 1];
      assert.equal(p.lap, Math.ceil(i / code.length));
      assert.equal(p.index, (i - 1) % code.length);
      const [op, n] = code[p.index];
      near(Math.hypot(p.x - prev.x, p.y - prev.y), op === 'go' ? n : 0);
      near(p.heading - prev.heading, op === 'go' ? 0 : op === 'right' ? n : -n);
    }
    const finish = trace.at(-1);
    near(finish.x, 0);
    near(finish.y, 0);
    near(finish.heading % 360, 0);
  }
  assert.equal(execute(examples[2]).at(-1).heading, 720);
});

test('a turn changes the next move, a step can stop halfway through that turn', () => {
  const code = [['go', 3], ['left', 90]];
  const trace = execute({ times: 2, code });
  assert.deepEqual(sample(trace, 1), { x: 3, y: 0, heading: 0, lap: 1, index: 0 });
  assert.deepEqual(sample(trace, 1.5), { x: 3, y: 0, heading: -45, lap: 1, index: 1 });
  const moving = sample(trace, 2.25);
  near(moving.x, 3);
  near(moving.y, -.75);
  assert.equal(moving.lap, 2);
  const swapped = execute({ times: 1, code: code.toReversed() });
  near(swapped.at(-1).x, 0);
  near(swapped.at(-1).y, -3);
});

test('one through twelve passes work for blank and full programs and stay within editor limits', () => {
  for (let times = 1; times <= 12; times++) {
    assert.equal(execute({ times, code: [] }).length, 1);
    const code = Array(6).fill(['go', 6]);
    assert.equal(execute({ times, code }).at(-1).x, times * 36);
  }
  for (const times of [0, 13, 1.5, '2']) assert.throws(() => execute({ times, code: [] }), RangeError);
  for (const code of [[['right', 55]], [['go', -1]], [['skip', 2]], Array(7).fill(['go', 1])])
    assert.throws(() => execute({ times: 1, code }), RangeError);
});
