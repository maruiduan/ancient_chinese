'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const folder = path.resolve(__dirname, '../www/phonics');
const read = file => fs.readFileSync(path.join(folder, file), 'utf8');
const data = import('../www/phonics/data.js');
const audio = import('../www/phonics/audio.js');

test('Phonics lessons include every required word, spelling and sound family', async () => {
  const { stages, alphabet } = await data;
  assert.equal(Object.keys(alphabet).join(''), 'abcdefghijklmnopqrstuvwxyz');
  const expected = [
    'cat bat map sun dog pig red sit hop bug fan net cup jam box web zip van',
    'black stop tree flag frog crab spin swim clap drum sled star',
    'ship shop fish chin chat rich thin this path whip duck back ring king song',
    'cap kit hop cub mad pin tub tap fin rod',
    'rain play day tree read boat snow moon book car star fork corn fern bird',
  ];
  assert.equal(stages.length, 5);
  stages.forEach(({ words }, i) => {
    const spellings = new Set(words.map(x => x.word));
    assert.equal(spellings.size, words.length);
    for (const word of expected[i].split(' ')) assert.ok(spellings.has(word), word);
  });
  for (const blend of 'bl st tr fl gr cr sp sw'.split(' ')) {
    assert.ok(stages[1].words.some(entry => entry.parts.slice(0, 2).join('') === blend), blend);
  }
  for (const [i, list] of [[2, 'sh ch th wh ck ng'], [4, 'ai ay ee ea oa ow oo ar or er ir']]) {
    for (const part of list.split(' ')) assert.ok(stages[i].words.some(w => w.parts.includes(part)), part);
  }
});

test('Magic E transforms the vowel without sounding an extra syllable', async () => {
  const { stages } = await data;
  const { soundKey } = await audio;
  const pairs = stages[3].words;
  assert.deepEqual(pairs.map(item => item.long.word),
    'cape kite hope cube made pine tube tape fine rode'.split(' '));
  for (const base of pairs) {
    assert.deepEqual(base.long.parts, [...base.parts, 'e']);
    assert.notEqual(soundKey(base, 1), soundKey(base.long, 1));
    assert.equal(soundKey(base.long, 3), '');
  }
  function sounds(word) {
    const entry = stages.flatMap(stage => stage.words).find(w => w.word === word);
    return entry.parts.map((_, i) => soundKey(entry, i));
  }
  assert.notEqual(sounds('this')[0], sounds('thin')[0]);
  assert.notEqual(sounds('moon')[1], sounds('book')[1]);
});

test('The eight word chains change exactly one tile at each step', async () => {
  const { chains, changeAt } = await data;
  assert.equal(chains.length, 8);
  assert.equal(chains[0].steps.map(s => s.word).join(' '), 'cat hat hot hop hope rope rode ride hide side');
  for (const { steps } of chains) {
    assert.ok(steps.length >= 8 && steps.length <= 10);
    assert.equal(new Set(steps.map(s => s.word)).size, steps.length);
    steps.forEach((item, i) => {
      assert.equal(item.parts.join(''), item.word);
      if (!i) return;
      const prev = steps[i - 1], slot = changeAt(prev, item);
      assert.notEqual(prev.parts[slot], item.parts[slot]);
      const others = s => s.parts.filter((_, j) => j !== slot);
      assert.deepEqual(others(prev), others(item), prev.word + ' to ' + item.word);
    });
  }
});

test('Four sight word decks have 20 words each and no repeated entries', async () => {
  const { decks } = await data;
  assert.deepEqual(decks.map(deck => deck.length), [20, 20, 20, 20]);
  assert.equal(new Set(decks.flat().map(word => word.toLowerCase())).size, 80);
  for (const word of decks.flat()) assert.match(word, /^[a-zA-Z]+$/);
});

test('Builder and blend tiles reconstruct each word, with bilingual meanings in every stage', async () => {
  const { stages, builderWords } = await data;
  assert.equal(builderWords.length, 5);
  for (const [i, entries] of builderWords.entries()) {
    assert.equal(entries.length, stages[i].words.length);
    for (const entry of entries.concat(stages[i].words)) {
      assert.match(entry.word, /^[a-z]+$/);
      assert.equal(entry.parts.join(''), entry.word);
      assert.ok(entry.parts.length >= 2 && entry.parts.length <= 4);
      assert.match(entry.meaning[0], /\p{Script=Han}/u);
      assert.match(entry.meaning[1], /[a-z]/);
    }
    if (i === 3) assert.ok(entries.every(item => item.magic));
  }
});

test('Phonics uses only local code, Andika and light print styling, without emoji or tone marks', () => {
  for (const file of fs.readdirSync(folder)) {
    const src = read(file);
    assert.doesNotMatch(src, /https?:\/\/|(?:href|src)=["']\/\/|@import|cdn\.|backdrop-filter/i, file);
    assert.doesNotMatch(src, /[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u20E3]/u, file);
    assert.doesNotMatch(src.normalize('NFD'), /[\u0300\u0301\u0304\u030C]/u, file);
  }
  assert.match(read('index.html'), /<html lang="zh-CN" class="print">/);
  const ids = [...read('index.html').matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(new Set(ids).size, ids.length, 'Each SVG symbol and interactive control needs a unique ID');
  const stamp = createHash('sha256').update(read('../shared/print.css')).digest('hex').slice(0, 12);
  assert.ok(read('index.html').includes('/shared/print.css?v=' + stamp));
  assert.match(read('style.css'), /font-family:\s*var\(--pinyin\)/);
  const source = read('stage3d.js');
  assert.ok(source.includes("import * as THREE from '../shared/three/three.module.js'"));
  assert.match(source, /await document\.fonts\.ready/);
  assert.match(source, /ctx\.font = .*700 .*"Lucca Pinyin", sans-serif/);
  assert.match(source, /texture\(512,/);
});
