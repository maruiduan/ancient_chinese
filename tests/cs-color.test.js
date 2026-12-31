import test from 'node:test';
import assert from 'node:assert/strict';
import { picture, channels, changeChannel, line } from '../www/cs/stations/color.js';

test('the pixel drawings are 11 by 11 and edits do not mutate their originals', () => {
  for (const index of [0, 1, 2]) {
    const drawing = picture(index);
    assert.equal(drawing.length, 121);
    drawing.forEach(pixel => assert.equal(channels(pixel).length, 3));
    const copy = drawing.slice();
    drawing[0] = 0;
    assert.deepEqual(picture(index), copy);
  }
  assert.equal(new Set(picture(2)).size, 1);
  assert.throws(() => picture(-1), RangeError);
});

test('all 256 levels edit a single byte, leaving the other two intact', () => {
  for (let i = 0; i < 3; i++) for (let level = 0; level < 256; level++) {
    const expected = [0x08, 0xb7, 0x2a];
    expected[i] = level;
    assert.deepEqual(channels(changeChannel(0x08b72a, i, level)), expected);
  }
  const red = changeChannel(0, 0, 255);
  assert.equal(red, 0xff0000);
  const yellow = changeChannel(red, 1, 255);
  assert.equal(yellow, 0xffff00);
  assert.equal(changeChannel(yellow, 2, 255), 0xffffff);
  for (const invalid of [null, NaN, '4', -1, 1.1, 0x1000000]) {
    assert.throws(() => channels(invalid), RangeError);
    assert.throws(() => changeChannel(0, 0, invalid), RangeError);
  }
  assert.throws(() => changeChannel(0, 0, 256), RangeError);
  assert.throws(() => changeChannel(0, 3, 100), RangeError);
});

test('fast brush strokes stay inside the grid and never skip a cell', () => {
  assert.deepEqual(line(0, 120), Array.from({ length: 11 }, (_, i) => 12 * i));
  assert.deepEqual(line(10, 11), [10, 9, 8, 7, 6, 16, 15, 14, 13, 12, 11]);
  assert.throws(() => line(1, 121), RangeError);
  for (let from = 0; from < 121; from++) for (let to = 0; to < 121; to++) {
    const cells = line(from, to);
    assert.equal(cells[0], from);
    assert.equal(cells.at(-1), to);
    cells.slice(1).forEach((cell, i) => {
      const prev = cells[i];
      assert.ok(Math.abs(cell % 11 - prev % 11) <= 1);
      assert.ok(Math.abs(Math.floor(cell / 11) - Math.floor(prev / 11)) <= 1);
      assert.notEqual(prev, cell);
    });
  }
});
