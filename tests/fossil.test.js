'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { clues, specimenLayout, swept } = require('../www/biology/labs/fossil.js');

test('A tap finds the feature under the brush and a fast sweep misses no intermediate clues', () => {
  const [feathers, claws, tail] = clues;
  assert.deepEqual(clues.map(c=>c.name[1]), ['Feathers','Claws','Tail']);
  for (const clue of clues) {
    assert.deepEqual(swept(clue,clue,144), [clue]);
    const a={ x:clue.x-190,y:clue.y };
    const b={ x:clue.x+190,y:clue.y };
    assert.deepEqual(swept(a,a,144), []);
    assert.deepEqual(swept(b,b,144), []);
    assert.deepEqual(swept(a,b,144), [clue]);
    assert.deepEqual(swept(b,a,144), [clue]);
  }
  assert.deepEqual(swept(claws,tail,144), [claws,tail]);
  assert.deepEqual(swept(feathers,claws,144), [feathers,claws]);
});

test('The same details remain beneath the pointer in both orientations, clear of the lens', () => {
  for (const [w,h] of [[300,260],[370,356],[740,360],[1190,355],[1280,510]]) {
    const { point, sample, radius, lens } = specimenLayout(w,h);
    for (const clue of clues) {
      const { x,y }=point(clue);
      assert.ok(x>=22 && x<=w-22 && y>=22 && y<=h-22);
      assert.ok(Math.hypot(x-lens.x,y-lens.y)>radius+22);
      const p=sample(x,y);
      assert.ok(Math.hypot(clue.x-p.x,clue.y-p.y)<1e-8);
    }
    assert.ok(lens.x>radius+8 && lens.y>radius+8 && lens.x+radius+8<w && lens.y+radius+8<h);
  }
});
