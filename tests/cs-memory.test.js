import test from 'node:test';
import assert from 'node:assert/strict';
import { memory, transfer } from '../www/cs/stations/memory.js';

test('a read copies one byte without changing RAM and a write can repair the robot', () => {
  const start = memory();
  const read = transfer(start, 'read');
  assert.equal(read.byte, 219);
  assert.deepEqual(read.ram, start.ram);
  const dest = transfer(read, 'address', 4);
  assert.equal(dest.byte, 219);
  assert.equal(dest.ram[4], 255);
  const fixed = transfer(dest, 'write');
  assert.deepEqual(fixed.ram, [24, 24, 126, 219, 219, 255, 66, 60]);
  assert.deepEqual(start, memory());
});

test('all 256 bytes round-trip independently through each of the eight addresses', () => {
  const start = memory();
  for (let byte = 0; byte < 256; byte++) {
    let input = start;
    for (let bit = 0; bit < 8; bit++) {
      if (byte & (128 >> bit)) input = transfer(input, 'bit', bit);
    }
    assert.equal(input.byte, byte);
    assert.deepEqual(input.ram, start.ram);
    for (let address = 0; address < 8; address++) {
      const selected = transfer(input, 'address', address);
      const after = transfer(selected, 'write');
      assert.deepEqual(after.ram, start.ram.map((v, i) => i === address ? byte : v));
      assert.equal(transfer(transfer(after, 'bit', 0), 'read').byte, byte);
      assert.deepEqual(after.disk, start.disk);
    }
  }
  for (const op of ['address', 'bit']) {
    for (const bad of [-1, 3.1, 8, '2', NaN]) assert.throws(() => transfer(start, op, bad), RangeError);
  }
});

test('simulated power loss discards unsaved edits but the saved picture survives', () => {
  const start = memory();
  const saved = transfer(start, 'save');
  const changed = transfer(transfer(saved, 'bit', 0), 'write');
  assert.equal(changed.byte, 128);
  assert.notDeepEqual(changed.ram, saved.ram);
  assert.deepEqual(changed.disk, start.ram);
  const off = transfer(changed, 'power');
  assert.equal(off.ram, null);
  assert.equal(off.byte, 0);
  for (const op of ['save', 'load', 'address', 'bit', 'read', 'write']) {
    assert.equal(transfer(off, op, 4), off);
  }
  const boot = transfer(off, 'power');
  assert.deepEqual(boot.ram, Array(8).fill(0));
  const restored = transfer(boot, 'load');
  assert.deepEqual(restored.ram, start.ram);
  assert.notEqual(restored.ram, restored.disk);
  assert.deepEqual(transfer(off, 'reset'), start);
});
