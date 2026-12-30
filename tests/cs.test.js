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

test('audio preserves the activating touch, drops suspended ticks and survives a failed stop', async t => {
  const sound = await import('../www/cs/audio.js');
  let context;
  const sources = [], gains = [], ramps = [];
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const node = () => ({ connect() {}, disconnect() { this.disconnected = true; } });
  class AudioContext {
    constructor() {
      context = this;
      this.state = 'suspended';
      this.currentTime = 0;
      this.sampleRate = 8000;
    }
    createGain() {
      const gain = { ...node(), gain: {
        ...param,
        cancelScheduledValues() { ramps.push('cancel'); },
        setTargetAtTime(value) { ramps.push(value); },
      } };
      gains.push(gain);
      return gain;
    }
    createBuffer() { return { getChannelData: () => new Float32Array(1) }; }
    createBiquadFilter() { return { ...node(), frequency: param }; }
    createOscillator() {
      const source = { ...node(), frequency: param, start() {}, stop(at) {
        if (at !== undefined) return;
        this.stops = (this.stops || 0) + 1;
        if (this === sources[0]) throw new DOMException('Already ended', 'InvalidStateError');
      } };
      sources.push(source);
      return source;
    }
    createBufferSource() { return this.createOscillator(); }
    async resume() { await Promise.resolve(); this.state = 'running'; }
    async close() { this.state = 'closed'; }
  }
  globalThis.window = { AudioContext };
  t.after(() => { delete globalThis.window; });
  await sound.unlock();
  await sound.unlock({ isTrusted: false });
  assert.equal(context, undefined);
  const touch = { isTrusted: true, eventPhase: 1 };
  const opening = sound.unlock(touch);
  sound.play('click');
  touch.eventPhase = 0;
  sound.play('feed');
  assert.equal(sources.length, 0);
  await opening;
  assert.equal(sources.length, 2, 'only the touch click (tone and impact) plays');

  for (const state of ['suspended', 'interrupted']) {
    context.state = state;
    sound.play('stamp', .16);
    sound.play('feed');
  }
  await sound.unlock({ isTrusted: true });
  assert.equal(sources.length, 2, 'no backlog on resume');
  await sound.closeAudio();
  assert.equal(context.state, 'closed');
  assert.ok(sources.every(s => s.stops === 1 && s.disconnected));
  assert.ok(gains.every(g => g.disconnected), 'bus and envelopes released');
  sound.silence();
  assert.ok(sources.every(s => s.stops === 1));

  // Muting during resume must discard the pending touch, even after unmute.
  const pending = sound.unlock({ isTrusted: true, eventPhase: 1 });
  sound.play('toggle');
  sound.toggleSound();
  await pending;
  assert.equal(sources.length, 2);
  sound.toggleSound({ isTrusted: true });
  assert.deepEqual(ramps, ['cancel', 0, 'cancel', .65]);
  assert.equal(sources.length, 4, 'only the unmute click plays');
  await sound.closeAudio();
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
    not: [[1], [0]], xor: [[0], [1], [1], [0]], half: [[0, 0], [1, 0], [1, 0], [0, 1]],
  })) {
    const table = C.truthTable(kind);
    assert.deepEqual(table.map(row => row.input), kind === 'not' ? [[0], [1]] : inputs);
    assert.deepEqual(table.map(row => row.output), outputs);
  }
  for (const [a, b] of inputs) {
    const [sum, carry] = C.gate('half', a, b);
    assert.equal(2 * carry + sum, a + b);
  }
  assert.throws(() => C.gate('unknown', 0), RangeError);
  assert.throws(() => C.gate('or', -1), RangeError);
  assert.throws(() => C.gate('half', 1, 2), RangeError);
});

test('four abacus rods preserve place value, and beads move as a group up to the beam', () => {
  const initial = Object.freeze([0, 0, 0, 0]);
  let digits = initial;
  for (let rod = 0; rod < 4; rod++) {
    digits = C.slideBead(digits, rod, 4);
    digits = C.slideBead(digits, rod, 0);
    assert.equal(C.abacusValue(digits), 10000 - 10 ** (3 - rod));
  }
  assert.deepEqual(initial, [0, 0, 0, 0]);
  assert.deepEqual(C.slideBead(digits, 1, 3), [9, 7, 9, 9]);
  assert.deepEqual(C.slideBead(digits, 3, 0), [9, 9, 9, 4]);
  assert.deepEqual(C.slideBead(digits, 0, 2, true), digits);
  assert.deepEqual(C.slideBead(initial, 3, 2, false), initial);
  assert.equal(C.abacusValue([0, 1, 2, 3]), 123);
  for (const d of [null, [1, 2, 3], [1, -1, 3, 4], [1, 2, 3, 10], Array(4)])
    assert.throws(() => C.abacusValue(d), RangeError);
  assert.throws(() => C.slideBead(initial, 0, 5), RangeError);
  assert.throws(() => C.slideBead(initial, 4, 0), RangeError);
});

test('each punch drives the corresponding sensing pin in feed order', () => {
  const empty = Object.freeze([0, 0, 0, 0]);
  for (let i = 0; i < 20; i++) {
    const card = C.punch(empty, i);
    assert.equal(C.decodeCard(card).flat().join(''), '0'.repeat(i) + '1' + '0'.repeat(19 - i));
    assert.deepEqual(C.punch(card, i), empty);
  }
  assert.deepEqual(C.decodeCard([31, 16, 10, 1]), [
    [1, 1, 1, 1, 1], [1, 0, 0, 0, 0], [0, 1, 0, 1, 0], [0, 0, 0, 0, 1],
  ]);
  for (const card of [[], [0, 0, 0, 32], Array(4)]) assert.throws(() => C.decodeCard(card), RangeError);
  assert.throws(() => C.punch(empty, 20), RangeError);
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

test('16-door cabinet locks exactly the excluded range and reveals the last door in ≤4 midpoint guesses', () => {
  for (let secret = 1; secret <= 16; secret++) {
    let s = C.search(16);
    for (let door = 1; door <= 16; door++) {
      const after = C.narrow(s, door, C.compare(secret, door));
      assert.deepEqual([after.low, after.high], door === secret ? [secret, secret]
        : door < secret ? [door + 1, 16] : [1, door - 1]);
    }
    while (!s.found) {
      assert.ok(s.turns < 4);
      const guess = C.middle(s);
      s = C.narrow(s, guess, C.compare(secret, guess));
      assert.ok(s.high - s.low + 1 <= 16 >> s.turns);
    }
    assert.equal(s.low, secret);
    assert.equal(s.high, secret);
  }
});

test('an insulated gate selects conduction independently of the input level', () => {
  for (const source of [0, 1]) {
    assert.deepEqual(C.transistor(0, source), { conducting: false, output: 0 });
    assert.deepEqual(C.transistor(1, source), { conducting: true, output: source });
  }
  assert.equal(C.transistor(1).output, 1);
  for (const v of [true, -1, 2, .5, '1']) {
    assert.throws(() => C.transistor(v), RangeError);
    assert.throws(() => C.transistor(1, v), RangeError);
  }
});

test('four time slots preserve zeros and propagate through all three gates, MSB first', () => {
  for (const [value, word] of [[8, '1000'], [5, '0101'], [12, '1100'], [15, '1111'], [0, '0000']]) {
    assert.equal(C.pulses(value).map(p => p.received).join(''), word);
  }
  for (let n = 0; n <= 15; n++) {
    const packets = C.pulses(n);
    assert.deepEqual(packets.map(p => p.weight), [8, 4, 2, 1]);
    assert.equal(packets.reduce((sum, p) => sum + p.received * p.weight, 0), n);
    for (const p of packets) {
      assert.equal(p.bit, Number(!!(n & p.weight)));
      assert.deepEqual(p.gates, Array(3).fill(!!p.bit));
    }
  }
  for (const n of [-1, 16, 8.1]) assert.throws(() => C.pulses(n), RangeError);
});

test('the chip fetches, reads, adds and stores before displaying a four-bit result', () => {
  assert.deepEqual(C.chipTrace(3, 5), {
    a: 3, b: 5, result: 8, bits: '1000', steps: ['cu', 'registers', 'alu', 'cache', 'result'],
  });
  for (let a = 0; a <= 15; a++) for (let b = 0; a + b <= 15; b++) {
    const trace = C.chipTrace(a, b);
    assert.equal(trace.result, a + b);
    assert.equal(trace.bits, C.binary(a + b, 4));
  }
  for (const args of [[-1, 5], [0, .5], [8, 8], [16, 0]]) assert.throws(() => C.chipTrace(...args), RangeError);
});

test('boot loads the OS and each keystroke draws the next picture through RAM', () => {
  const boot = C.bootTrace();
  assert.deepEqual(boot, { steps: ['power', 'disk', 'ram', 'cpu', 'screen'], picture: 'smiley' });
  const first = C.keyTrace(boot.picture);
  assert.deepEqual(first, { steps: ['keyboard', 'cpu', 'ram', 'screen'], picture: 'heart' });
  assert.equal(C.keyTrace(first.picture).picture, 'smiley');
  assert.throws(() => C.keyTrace(''), RangeError);
});

test('64 independent pixels flash together, while a dependent chain favors the CPU', () => {
  assert.equal(C.race('paint', 299).gpu, 0);
  assert.deepEqual(C.race('paint', 300), { cpu: 5, gpu: 64, total: 64, winner: 'gpu', done: false });
  assert.deepEqual(C.race('chain', 960), { cpu: 16, gpu: 3, total: 16, winner: 'cpu', done: false });
  for (const [task, winner] of [['paint', 'gpu'], ['chain', 'cpu']]) {
    const finish = {};
    let prev = C.race(task, 0);
    assert.equal(prev.winner, null);
    for (let ms = 1; ms <= 5000; ms++) {
      const now = C.race(task, ms);
      for (const id of ['cpu', 'gpu']) {
        assert.ok(now[id] >= prev[id] && now[id] <= now.total);
        if (id === 'cpu' || task === 'chain') assert.ok(now[id] - prev[id] <= 1);
        if (now[id] === now.total) finish[id] ??= ms;
      }
      assert.equal(now.winner, finish[winner] ? winner : null);
      assert.equal(now.done, !!(finish.cpu && finish.gpu));
      prev = now;
    }
    assert.ok(prev.done);
    assert.ok(finish[winner] * 4 < Math.max(finish.cpu, finish.gpu));
    assert.deepEqual(C.race(task, 1e6), prev);
  }
  for (const ms of [-1, Infinity, NaN]) assert.throws(() => C.race('paint', ms), RangeError);
  assert.throws(() => C.race('other', 0), RangeError);
});
