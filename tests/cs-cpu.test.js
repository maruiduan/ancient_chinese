import test from 'node:test';
import assert from 'node:assert/strict';
import { program, advance } from '../www/cs/stations/cpu.js';

test('the PC advances on fetch and the instruction register holds its own copy', () => {
  const cpu = program();
  assert.deepEqual(cpu.ram, [0x14, 0x25, 0x46, 0, 3, 5, 0]);
  assert.equal(cpu.pc, 0);
  const fetched = advance(cpu);
  assert.equal(fetched.ir, 0x14);
  assert.equal(fetched.pc, 1);
  assert.equal(fetched.decoded, null);
  fetched.ram[0] = 0x00;
  const decoded = advance(fetched);
  assert.deepEqual(decoded.decoded, { op: 1, at: 4 });
  assert.equal(decoded.acc, 0);
  decoded.ram[4] = 7;
  assert.equal(advance(decoded).acc, 7);
});

test('all editable programs fetch, decode and execute four instructions then halt', () => {
  for (const op of ['+', '×']) for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) {
    let cpu = program(a, b, op);
    const result = op === '+' ? a + b : a * b;
    assert.equal(cpu.ram[1], op === '+' ? 0x25 : 0x35);
    for (let i = 0; i < 12; i++) {
      const before = Object.freeze(cpu);
      Object.freeze(before.ram);
      cpu = advance(cpu);
      assert.equal(cpu.phase, ['fetch', 'decode', 'execute'][i % 3]);
      assert.equal(cpu.pc, 1 + Math.floor(i / 3));
      assert.equal(cpu.ir, cpu.ram[cpu.pc - 1]);
      assert.equal(cpu.acc, i < 2 ? 0 : i < 5 ? a : result);
      assert.equal(cpu.ram[6], i < 8 ? 0 : result);
      assert.deepEqual(cpu.ram.slice(0, 6), before.ram.slice(0, 6));
      assert.equal(cpu.halted, i === 11);
    }
    assert.equal(advance(cpu), cpu);
  }
});

test('inputs are decimal digits and the two supported arithmetic instructions', () => {
  for (const n of [-1, 10, 1.2, '3', null, NaN]) {
    assert.throws(() => program(n, 5), RangeError);
    assert.throws(() => program(3, n), RangeError);
  }
  assert.throws(() => program(3, 5, '-'), RangeError);
});
