'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { DO, notes, scales, frequency, barLength, songs, grooves, stepTime, fraction, polygon, harmony, sample }
  = require('../www/music/music-core.js');

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' ≠ ' + expected);
}

test('C major uses pure intervals and bar lengths follow the inverse square root', () => {
  close(DO, 261.6255653006);
  const ratios = [[1,1], [9,8], [5,4], [4,3], [3,2], [5,3], [15,8], [2,1]];
  assert.deepEqual(scales.major.map(i => notes[i].ratio), ratios);
  ratios.forEach(([n, d], i) => {
    close(frequency(i + 1), DO * n / d);
    close(barLength(i + 1) ** 2 * frequency(i + 1), DO);
    if (i) assert.ok(barLength(i + 1) < barLength(i));
  });
  close(barLength(8), Math.SQRT1_2);
  close(frequency(-5), frequency(5) / 2);
});

test('the five Chinese degrees omit Fa and Si and return to Gong', () => {
  assert.deepEqual(scales.pentatonic, [1,2,3,5,6,8]);
  assert.deepEqual(scales.pentatonic.map(i => notes[i].pentatonic), ['宫','商','角','徵','羽','高宫']);
  assert.deepEqual(scales.pentatonic.map(i => notes[i].pentatonicEn), ['Gong','Shang','Jue','Zhi','Yu','High Gong']);
});

test('each complete song fits its keyboard and includes the intended rests and beat lengths', () => {
  const totals = { star: [42, 48], tigers: [32, 32], jasmine: [67, 56] };
  assert.deepEqual(Object.keys(songs), Object.keys(totals));
  for (const [id, { steps, bpm, keys, scale }] of Object.entries(songs)) {
    assert.ok(bpm >= 60 && bpm <= 130);
    assert.deepEqual(keys, [...new Set(keys)].sort((a, b) => frequency(a) - frequency(b)));
    let total = 0;
    for (const { note, beats, rest } of steps) {
      assert.ok(keys.includes(note) && notes[note]);
      assert.ok(scales[scale].includes(Math.abs(note)));
      assert.ok([.5, 1, 1.5, 2].includes(beats) && rest >= 0);
      total += beats + rest;
    }
    assert.deepEqual([steps.length, total], totals[id]);
  }
  assert.deepEqual(songs.star.steps.slice(0, 14), songs.star.steps.slice(-14));
  assert.equal(songs.tigers.steps[14].beats, .5);
  assert.equal(songs.tigers.steps.at(-1).rest, 1);
  assert.equal(songs.jasmine.steps.at(-1).note, -5);
  assert.deepEqual(songs.jasmine.steps.slice(0, 11), songs.jasmine.steps.slice(11, 22));
});

test('grooves divide a bar into the right number of ticks and keep unreduced fractions', () => {
  for (const [name, { drum, block, slices, bpm }] of Object.entries(grooves)) {
    for (const hits of [drum, block]) {
      assert.ok(hits.every(i => Number.isInteger(i) && i >= 0 && i < slices));
      assert.equal(hits.length, new Set(hits).size);
    }
    close(stepTime(slices, bpm) * slices, (name === 'waltz' ? 3 : 4) * 60 / bpm);
  }
  assert.deepEqual(grooves.cross.drum, [0,4,8]);
  assert.deepEqual(grooves.cross.block, [0,3,6,9]);
  assert.deepEqual(grooves.eight.drum, [0,3,6]);
  assert.equal(fraction(grooves.eight.drum, 8), '3/8');
  assert.equal(fraction(grooves.eight.block, 8), '8/8');
  assert.equal(fraction(grooves.waltz.block, 6), '2/6');
  assert.equal(fraction([], 4), '0/4');
  assert.equal(stepTime(4, 120), .5);
});

test('only tracks with two or more hits form a chord or polygon on their own ring', () => {
  assert.deepEqual(polygon([], 8, 140), []);
  const sizes = { march: [2,2], waltz: [0,2], eight: [3,8], cross: [3,4] };
  for (const [id, { drum, block, slices }] of Object.entries(grooves)) {
    const outer = polygon(drum, slices, 140);
    const inner = polygon(block, slices, 91);
    assert.deepEqual([outer.length, inner.length], sizes[id]);
    for (const [x,y] of outer) close(Math.hypot(x,y), 140);
    for (const [x,y] of inner) close(Math.hypot(x,y), 91);
  }
});

test('polygons connect taps clockwise from the top regardless of tap order', () => {
  const taps = [6, 0, 9, 3];
  const vertices = polygon(taps, 12, 50);
  assert.deepEqual(taps, [6,0,9,3]);
  [[0,-50], [50,0], [0,50], [-50,0]].forEach(([x,y], i) => {
    close(vertices[i][0], x);
    close(vertices[i][1], y);
  });
  const triangle = polygon(grooves.cross.drum, 12, 20);
  triangle.forEach(([x,y], i) => {
    const [u,v] = triangle[(i+1) % 3];
    close(Math.hypot(x-u, y-v), Math.sqrt(3) * 20);
  });
});

test('wave intervals reduce to the first shared period, including unison, reverse order and solo', () => {
  for (const [a,b,n,d] of [[1,8,2,1],[1,5,3,2],[1,4,4,3],[1,3,5,4],[1,2,9,8],
    [8,1,1,2],[2,5,4,3],[4,7,45,32],[6,6,1,1],[3,0,0,1]]) {
    const pair = harmony(a, b);
    assert.deepEqual([pair.n, pair.d], [n,d]);
    close(pair.period * pair.hzA, d);
    close(pair.period * pair.hzB, n);
    for (let i = 1; i < d; i++) assert.notEqual((i * n) % d, 0);
    const wave = sample(pair, .01234);
    close(wave[0] + wave[1], wave[2]);
    sample(pair, .01234 + pair.period).forEach((v, i) => close(v, wave[i]));
  }
  close(harmony(1, 2).beatHz, DO / 8);
  close(harmony(2, 1).beatHz, DO / 8);
  assert.equal(harmony(1, 0).beatHz, 0);
});
