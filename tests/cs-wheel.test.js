import test from 'node:test';
import assert from 'node:assert/strict';
import { shiftWord, dialPosition, turn } from '../www/cs/stations/wheel.js';

test('the same forward shift applies to repeated letters and wraps past Z', () => {
  assert.equal(shiftWord('LUCCA', 3), 'OXFFD');
  assert.equal(shiftWord('ZEBRA', 3), 'CHEUD');
  assert.equal(shiftWord('ROBOT', 0), 'ROBOT');
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < 26; i++)
    assert.equal(shiftWord(alphabet, i), alphabet.slice(i) + alphabet.slice(0, i));
  for (const word of ['', 'cat', 'A!', 'ß', undefined]) assert.throws(() => shiftWord(word, 1), RangeError);
  for (const n of [-1, 26, .5, Infinity, '2']) assert.throws(() => shiftWord('ABC', n), RangeError);
});

test('dial coordinates follow the letter sectors and drag across twelve o’clock in either direction', () => {
  for (let i = 0; i < 26; i++) {
    const angle = i * Math.PI * 2 / 26;
    assert.equal(Math.round(dialPosition(193 * Math.sin(angle), -193 * Math.cos(angle))), i);
  }
  assert.equal(turn(3, 0, 25), 4);
  assert.equal(turn(3, 25, 0), 2);
  assert.equal(turn(25, .2, 25.25), 0);
  assert.equal(turn(0, 25.1, .12), 25);
  assert.equal(turn(3, 12.4, 12.8), 3);
  assert.equal(turn(3, 12.4, 12.95), 2);
});
