'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const C = require('../www/cs/cs-core.js');

test('classic browser script exports the same interface without a CommonJS loader', () => {
  const filename = require.resolve('../www/cs/cs-core.js');
  const browser = {};
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), browser, { filename });
  assert.deepEqual(Object.keys(browser.CSCore), Object.keys(C));
  assert.equal(browser.CSCore.binary(13), C.binary(13));
});

test('six places, leading zeroes, and the boundary of the selected width', () => {
  assert.deepEqual(C.WEIGHTS, [32, 16, 8, 4, 2, 1]);
  assert.equal(C.binary(13), '001101');
  assert.equal(C.binary(0, 1), '0');
  assert.equal(C.binary(2 ** 32 - 1, 32), '1'.repeat(32));
  assert.deepEqual(C.parts(13), [8, 4, 1]);
  assert.deepEqual(C.parts(0), []);
  for (const n of [-1, 64, 1.5, NaN, '1', Infinity]) {
    for (const fn of [C.binary, C.parts, C.carry]) assert.throws(() => fn(n), RangeError);
  }
  for (const width of [0, 33, 2.5]) assert.throws(() => C.binary(0, width), RangeError);
  assert.throws(() => C.toggle(0, 3), RangeError);
  assert.throws(() => C.toggle(100, 1), RangeError);
});

test('every lamp combination, ripple order, rollover and four distinct choices', () => {
  for (let n = 0; n < 64; n++) {
    assert.equal(C.parts(n).reduce((sum, w) => sum + w, 0), n);
    const bits = C.binary(n);
    assert.equal(bits.length, 6);
    assert.equal(parseInt(bits, 2), n);
    for (const w of C.WEIGHTS) assert.equal(C.toggle(n, w), C.parts(n).includes(w) ? n - w : n + w);
    const { result, flips, overflow } = C.carry(n);
    assert.equal(result, (n + 1) % 64);
    assert.equal(overflow, n === 63);
    assert.deepEqual(flips, C.WEIGHTS.filter((w, i) => bits[i] !== C.binary(result)[i]).reverse());
    assert.equal(flips.reduce(C.toggle, n), result);
    for (let i = 0; i < 4; i++) {
      const answers = C.choices(n, i);
      assert.equal(answers[i], n);
      assert.equal(new Set(answers).size, 4);
      assert.ok(answers.every(x => x >= 0 && x <= 63));
    }
  }
  assert.throws(() => C.choices(64, 0), RangeError);
  assert.throws(() => C.choices(1, 4), RangeError);
});

test('pixels always read from left to right and edits preserve their source', () => {
  assert.deepEqual(Object.keys(C.PICTURES), ['heart', 'smiley', 'rocket', 'cat']);
  for (const name of Object.keys(C.PICTURES)) {
    const pic = C.draw([], name);
    assert.notEqual(pic, C.PICTURES[name]);
    const rows = C.pixelRows(pic);
    assert.equal(rows.length, 8);
    for (const row of rows) assert.equal(row.bits, row.byte.toString(2).padStart(8, '0'));
    assert.deepEqual(C.draw(C.draw(pic, 'invert'), 'invert'), pic);
  }
  const white = C.draw([], 'clear');
  assert.deepEqual(C.draw(white, 'invert'), Array(8).fill(255));
  for (let p = 0; p < 64; p++) {
    const next = C.draw(white, p);
    assert.equal(C.pixelRows(next).map(row => row.bits).join(''), '0'.repeat(p) + '1' + '0'.repeat(63 - p));
    assert.deepEqual(C.draw(next, p), white);
  }
  assert.deepEqual(white, Array(8).fill(0));
  for (const pic of [null, [], Array(8), Array(8).fill(256), Array(8).fill(-1)]) {
    assert.throws(() => C.pixelRows(pic), RangeError);
  }
  for (const action of [-1, 64, 5.5, 'unknown']) assert.throws(() => C.draw(white, action), RangeError);
});

test('telegraph strips nonletters, caps at eight, and keeps the two codes distinct', () => {
  assert.equal(C.cleanWord('lu-cCa 你!?987xYZabc'), 'LUCCAXYZ');
  assert.deepEqual(C.encode('123ß', 5), []);
  assert.deepEqual(C.encode('Hi', 5), [
    { letter: 'H', value: 8, bits: '01000' }, { letter: 'I', value: 9, bits: '01001' },
  ]);
  for (let i = 1; i <= 26; i++) {
    const letter = String.fromCharCode(i + 64);
    assert.deepEqual(C.encode(letter, 5), [{ letter, value: i, bits: C.binary(i, 5) }]);
    assert.deepEqual(C.encode(letter, 8), [{ letter, value: i + 64, bits: C.binary(i + 64, 8) }]);
  }
  assert.throws(() => C.encode('B', 7), RangeError);
});

test('truth tables expose all inputs and the half-adder emits sum before carry', () => {
  const inputs = [[0, 0], [0, 1], [1, 0], [1, 1]];
  for (const [kind, outputs] of Object.entries({
    and: [[0], [0], [0], [1]], or: [[0], [1], [1], [1]],
    not: [[1], [0]], half: [[0, 0], [1, 0], [1, 0], [0, 1]],
  })) {
    const table = C.truthTable(kind);
    assert.deepEqual(table.map(row => row.input), kind === 'not' ? [[0], [1]] : inputs);
    assert.deepEqual(table.map(row => row.output), outputs);
  }
  for (const [a, b] of inputs) {
    const [sum, carry] = C.gate('half', a, b);
    assert.equal(2 * carry + sum, a + b);
  }
  assert.throws(() => C.gate('xor', 0), RangeError);
  assert.throws(() => C.gate('or', -1), RangeError);
  assert.throws(() => C.gate('half', 1, 2), RangeError);
});

test('editable tape has two blank margins and starts beside the correct bit', () => {
  const start = C.machine('flip');
  assert.equal(start.tape, '___10110___');
  assert.equal(start.head, 3);
  const changed = C.editTape(C.editTape(start, 3), 4);
  assert.equal(changed.tape, '___01110___');
  assert.equal(start.tape, '___10110___');
  const left = C.editTape(changed, 1);
  assert.equal(left.tape, '_1001110___');
  assert.equal(left.head, 1);
  const right = C.editTape(C.machine('inc', '1'), 9);
  assert.equal(right.tape, '_____10001_');
  assert.equal(right.head, 9);
  for (const i of [0, 10, 1.1]) assert.throws(() => C.editTape(start, i), RangeError);
  for (const input of ['1111111111', '10_1', '102', 1, null]) assert.throws(() => C.machine('inc', input), RangeError);
  assert.throws(() => C.machine('toString'), RangeError);
  assert.throws(() => C.editTape(C.step(start), 2), /Reset/);
  assert.throws(() => C.step({ ...start, state: 'oops' }), /transition/);
});

function runTape(program, word) {
  let m = C.machine(program, word);
  while (!m.halted) {
    assert.ok(m.steps < 120, program + ' did not halt for ' + word);
    const [state, symbol, write, move, next] = C.activeRule(m);
    assert.equal(m.state, state);
    assert.equal(m.tape[m.head], symbol);
    const prev = Object.freeze(m);
    m = C.step(prev);
    assert.equal(m.head, prev.head + move);
    assert.equal(m.state, next);
    assert.equal(m.tape, prev.tape.slice(0, prev.head) + write + prev.tape.slice(prev.head + 1));
    assert.equal(m.steps, prev.steps + 1);
    assert.match(m.tape, /^[01_]{11}$/);
  }
  assert.equal(C.activeRule(m), undefined);
  assert.equal(C.step(m), m);
  return m;
}

test('all programs terminate correctly on every 0–9 bit word, including empty, odd and even cases', () => {
  for (const p of Object.keys(C.PROGRAMS)) {
    const rules = C.PROGRAMS[p].rules;
    assert.equal(new Set(rules.map(([state, symbol]) => state + '/' + symbol)).size, rules.length);
    runTape(p);
  }
  for (let size = 0; size <= 9; size++) {
    for (let n = 0; n < 2 ** size; n++) {
      const input = size ? C.binary(n, size) : '';
      const flip = runTape('flip', input);
      assert.equal(flip.tape.replaceAll('_', ''), input.replace(/[01]/g, digit => 1 - digit));
      assert.equal(flip.steps, size + 1);
      const inc = runTape('inc', input);
      assert.equal(inc.tape.replaceAll('_', ''), (n + 1).toString(2).padStart(size, '0'));
      const pal = runTape('palindrome', input);
      assert.equal(pal.state, input === [...input].reverse().join('') ? 'yes' : 'no');
    }
  }
});

test('midpoints at least halve the interval and deduce every secret in six turns', () => {
  for (let secret = 1; secret <= 64; secret++) {
    let s = C.search();
    assert.equal(C.middle(s), 32);
    while (!s.found) {
      assert.ok(s.turns < 6);
      const prev = Object.freeze(s);
      const guess = C.middle(s);
      const direction = C.compare(secret, guess);
      s = C.narrow(prev, guess, direction);
      assert.equal(s.turns, prev.turns + 1);
      assert.equal(s.path, prev.path + (secret === guess ? '' : secret < guess ? '0' : '1'));
      assert.ok(s.low <= secret && secret <= s.high);
      assert.ok(s.high - s.low + 1 <= (prev.high - prev.low + 1) / 2);
    }
    assert.equal(s.low, secret);
    assert.equal(s.high, secret);
    assert.equal(C.narrow(s, secret, 0), s);
  }
});

test('an arbitrary guess can take longer, and a contradictory clue is recoverable', () => {
  let s = C.search();
  for (let i = 1; i <= 62; i++) s = C.narrow(s, i, 1);
  assert.equal(s.turns, 62);
  const conflict = C.narrow(s, 63, -1);
  assert.deepEqual(conflict, { ...s, conflict: true });
  assert.equal(C.narrow(conflict, 63, 1).low, 64);
  assert.throws(() => C.compare(65, 1), RangeError);
  assert.throws(() => C.compare(1, 0), RangeError);
  assert.throws(() => C.narrow(s, 62, 0), RangeError);
  assert.throws(() => C.narrow(s, 63, 2), RangeError);
});
