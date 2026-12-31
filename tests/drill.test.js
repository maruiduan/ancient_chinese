'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const audio = require('../www/shared/pinyin-audio').LuccaPinyinAudio;
const rules = require('../www/shared/pinyin-rules').LuccaPinyinRules;
const { registry, loadPack, validatePack } = require('../www/drill/engine/packs.js');
const { createState, loadState, saveState, importState, exportState, applyOverrides } =
  require('../www/drill/engine/storage.js');
const { beginRound, nextItem, record, weakItems, needsPlacement, isSkipped, levelFor } =
  require('../www/drill/engine/learning.js');

const baseTime = Date.UTC(2026, 11, 31);
const day = 86_400_000;
const readPack = id => require(`../www/drill/packs/${id}.json`);

// Exercise the engine on arithmetic facts independent of either language bank.
function facts(columns = [2, 3], rows = 5) {
  return {
    id: 'times', name: '乘法口诀', lang: 'zh-CN', targetMs: 3000,
    modes: ['read', 'type', 'choice', 'tiles', 'contrast'],
    groups: columns.map(n => ({ id: 'by' + n, level: 0, name: n + ' 的口诀', focus: [String(n)] })),
    items: columns.flatMap(n => Array.from({ length: rows }, (_, i) => {
      const value = n * (i + 1), answer = String(value);
      return {
        id: `${n}x${i + 1}`, group: 'by' + n, difficulty: 1, tags: ['multiply'],
        prompt: { text: `${n} × ${i + 1}` }, answer, keys: answer,
        tiles: [...answer].map(c => [c, c === '0' ? '1' : '0']),
        choices: [2, 3, 4].map(x => `${n} × ${i + x}`),
        decoys: [1, 2, 3].map(x => String(value + x)),
      };
    })),
  };
}

function seeded(seed = 42) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

function start(pack, state, options) {
  return beginRound(pack, state, { mode: 'type', now: baseTime, random: seeded(), ...options });
}

function answer(round, item, overrides) {
  record(round, item, { now: baseTime, mode: 'type', ms: 800, correct: true, ...overrides });
}

test('registry loads the bundled packs and a new JSON pack with no engine changes', async () => {
  const extra = facts();
  const entries = [...registry, { id: extra.id, name: extra.name }];
  for (const { id } of entries) {
    const pack = id === extra.id ? extra : readPack(id);
    assert.deepEqual(validatePack(pack), []);
    const loaded = await loadPack(id, entries, async url => {
      assert.ok(String(url).endsWith('/packs/' + id + '.json'));
      return { ok: true, json: async () => structuredClone(pack) };
    });
    assert.deepEqual(loaded, pack);
    const item = nextItem(start(loaded, createState(loaded)), baseTime);
    assert.ok(loaded.items.some(other => other.id === item.id));
  }
  await assert.rejects(loadPack(extra.id, registry));
});

test('validator rejects invalid content and inconsistent references', () => {
  const schema = readPack('schema');
  assert.ok(schema.required.includes('items') && schema.required.includes('groups'));
  for (const invalidate of [
    p => p.items.push(p.items[0]),
    p => p.groups.push(p.groups[0]),
    p => p.items[0].group = 'missing',
    p => p.items[0].prompt.audio = '//outside.invalid/audio.mp3',
    p => p.items[0].tiles = [['x', 'y']],
    p => p.items[0].decoys[1] = p.items[0].answer,
    p => p.items[0].choices[0] = p.items[0].choices[1],
    p => p.items[0].difficulty = 0,
    p => p.items[0].tags = [],
    p => p.items[0].transfer = 'typo',
    p => p.items[0].id = '__proto__',
    p => p.items[0] = null,
  ]) {
    const pack = facts();
    invalidate(pack);
    assert.ok(validatePack(pack).length > 0, invalidate.toString());
  }
});

test('pinyin has correct marks, IME letters, recordings, all whole syllables and major contrasts', () => {
  const { items } = readPack('pinyin');
  const core = items.filter(i => !i.transfer);
  assert.ok(new Set(core.map(i => i.prompt.text + '/' + i.numbered)).size >= 300);
  assert.ok(items.some(i => i.transfer === 'unseen'));
  const seen = new Set(core.flatMap(i => [i.answer, i.prompt.text, ...i.choices, ...i.decoys]));
  const readings = new Set(items.map(i => i.prompt.text + '/' + i.numbered));
  for (const { id, prompt, answer, keys, numbered, transfer, tiles, choices } of items) {
    if (transfer) assert.ok(!seen.has(answer) && !seen.has(prompt.text), id);
    assert.ok(!choices.some(c => readings.has(c + '/' + numbered)), 'ambiguous choices for ' + id);
    assert.match(numbered, /^[a-z]+[1-5]$/, id);
    assert.equal(keys, numbered.slice(0, -1), id);
    assert.doesNotMatch(keys, /^[jqxy]v/, id);
    const tone = Number(numbered.at(-1));
    assert.equal(answer, rules.mark(keys, tone === 5 ? 0 : tone), id);
    const assembled = tiles.map(row => row[0]).join('');
    assert.ok(assembled === answer || assembled.replaceAll('ü', 'v') === numbered, id);
    if (tone === 5) {
      assert.ok(prompt.speech || prompt.context, id);
    } else {
      const url = audio.url(numbered);
      assert.ok(url, numbered);
      assert.equal(new URL(prompt.audio, 'https://local/drill/').pathname, url, id);
      assert.ok(fs.statSync(path.join(__dirname, '../www', url)).size > 0, id);
    }
  }
  const bases = new Set(core.map(i => i.keys));
  const parts = [...bases].map(rules.split);
  for (const key of [...rules.WHOLE, 'er', 'nv', 'lv', 'ju', 'qu', 'xu']) assert.ok(bases.has(key), key);
  for (const initial of 'b d p q n l f h zh ch sh z c s'.split(' ')) {
    assert.ok(parts.some(p => p.i === initial), initial);
  }
  for (const final of 'en eng in ing an ang ie ei ui iu ao ou'.split(' ')) {
    assert.ok(parts.some(p => p.f === final), final);
  }
  for (const re of [/^[jqxy]un$/, /^[^jqxy]+un$/, /^[nl]ve$/]) {
    assert.ok([...bases].some(k => re.test(k)), String(re));
  }
  assert.deepEqual(new Set(core.map(i => i.numbered.at(-1))), new Set('12345'));
});

test('phonics tiles spell the target, with real and pseudo words held back for transfer', () => {
  const { items } = readPack('phonics');
  const words = new Set(items.filter(i => !i.transfer).flatMap(i => [i.answer, ...i.choices, ...i.decoys]));
  for (const kind of ['unseen', 'pseudo']) assert.ok(items.some(i => i.transfer === kind));
  for (const { answer, keys, tiles, transfer } of items) {
    assert.match(answer, /^[a-z]+$/);
    assert.equal(answer, keys);
    assert.equal(tiles.map(row => row[0]).join(''), answer);
    for (const tile of tiles.flat()) {
      assert.match(tile, /^(?:[a-z]|sh|ch|th|wh|ck|ng|ai|ay|ee|ea|oa|ow|oo|ar|or|er|ir|ur|ou|ey)$/);
    }
    if (transfer) assert.ok(!words.has(answer), answer);
  }
});

test('IME mode accepts v and optional tones, and backspace does not erase typing errors', () => {
  const { keyboardTarget, createInput } = require('../www/drill/engine/questions.js');
  const card = readPack('pinyin').items.find(i => i.numbered === 'nv3');
  assert.equal(keyboardTarget(card), 'nv');
  assert.equal(keyboardTarget(card, true), 'nv3');
  const word = readPack('phonics').items[0];
  assert.equal(keyboardTarget(word, true), word.keys);
  const input = createInput('nv3');
  for (const key of ['n', 'u', 'Backspace', 'v', '3']) input.press(key);
  assert.deepEqual([input.value, input.hits, input.keys], ['nv3', 3, 4]);
});

test('placement samples every group, skips fast passes and periodically rechecks', () => {
  const pack = facts(), state = createState(pack);
  assert.ok(needsPlacement(pack, state, baseTime));
  const round = start(pack, state, { kind: 'placement' });
  const seen = new Set();
  for (let item; (item = nextItem(round, baseTime));) {
    assert.ok(state.progress.turn < 12, 'placement did not end');
    seen.add(item.group);
    answer(round, item, { ms: item.group === 'by2' ? 750 : 5000, mode: round.probe === 1 ? 'read' : 'type' });
  }
  assert.equal(seen.size, pack.groups.length);
  assert.ok(!needsPlacement(pack, state, baseTime));
  const { by2, by3 } = state.progress.groups;
  assert.ok(by2.known && !by2.mastered);
  assert.ok(!by3.known && by3.weak);
  const daily = start(pack, state, { random: () => 0.5 });
  assert.equal(nextItem(daily, baseTime).group, 'by3');
  assert.ok(needsPlacement(pack, state, baseTime + 31 * day));
  const retest = start(pack, state, { kind: 'placement', group: 'by2' });
  const item = nextItem(retest, baseTime);
  assert.equal(item.group, 'by2');
  answer(retest, item, { correct: false });
  assert.ok(!state.progress.groups.by2.known);
});

test('wrong, slow and assisted answers return after 2–4 other items, even after another miss', () => {
  const pack = facts();
  for (const outcome of [{ correct: false }, { ms: 5000 }, { assisted: true }]) {
    const state = createState(pack), round = start(pack, state);
    const first = nextItem(round, baseTime);
    for (let retry = 0; retry < 2; retry++) {
      answer(round, first, outcome);
      assert.ok(weakItems(pack, state).some(i => i.id === first.id));
      let gap = 0;
      for (let item; (item = nextItem(round, baseTime))?.id !== first.id;) {
        assert.ok(item && ++gap <= 4, 'retry too late');
        answer(round, item);
      }
      assert.ok(gap >= 2, 'retry too early');
    }
    const stat = state.progress.items[first.id];
    assert.equal(stat.errors, outcome.correct === false ? 2 : 0);
    assert.equal(stat.box, 0);
    const mistakes = start(pack, state, { kind: 'mistakes' });
    assert.equal(nextItem(mistakes, baseTime).id, first.id);
  }
});

test('a slow last answer carries its pending retry and mode across sessions', () => {
  const pack = facts(), state = createState(pack);
  Object.assign(state.settings, { length: 1, targetMs: 900 });
  const round = start(pack, state, { mode: 'read' });
  const first = nextItem(round, baseTime);
  answer(round, first, { ms: 1000, mode: 'read' });
  assert.equal(nextItem(round, baseTime), null);
  const restored = importState(pack, exportState(pack, state));
  restored.settings.length = 5;
  const daily = start(pack, restored);
  for (let gap = 0; gap <= 4; gap++) {
    const item = nextItem(daily, baseTime);
    if (item.id === first.id) {
      assert.ok(gap >= 2);
      assert.equal(daily.retryMode, 'read');
      return;
    }
    answer(daily, item);
  }
  assert.fail('pending retry was lost');
});

test('mastery requires three fast answers, delayed checks, and ≥95% recent accuracy', () => {
  const pack = facts([2], 1), [item] = pack.items;
  for (const mistake of [false, true]) {
    const state = createState(pack);
    const reply = (d, changes) => {
      const now = baseTime + d * day;
      answer(start(pack, state, { now }), item, { now, ...changes });
      return state.progress.items[item.id];
    };
    if (mistake) reply(0, { correct: false });
    reply(0, { mode: 'read' });
    assert.equal(reply(0).box, 0);
    assert.equal(reply(0).box, 1);
    assert.equal(reply(0).box, 1);
    assert.equal(reply(1).box, 2);
    assert.equal(reply(3).box, 2);
    assert.equal(reply(4).box, 3);
    assert.ok(!reply(10).mastered);
    assert.equal(reply(11).mastered, !mistake);
    assert.equal(state.progress.groups[item.group].mastered, !mistake);
    if (mistake) {
      for (let n = 0; n < 9; n++) assert.ok(!reply(11).mastered);
      assert.ok(reply(11).mastered, '19/20 is exactly 95%');
    }
    assert.ok(!reply(12, { ms: 5000 }).mastered);
  }
});

test('group mastery requires all of its items, with evidence in both directions', () => {
  const pack = facts([2], 2);
  for (const firstMode of ['type', 'read']) {
    const state = createState(pack);
    for (const d of [0, 0, 0, 1, 4, 11]) {
      const now = baseTime + d * day;
      answer(start(pack, state, { now }), pack.items[0], { now, mode: firstMode });
      assert.ok(!state.progress.groups.by2.mastered);
      answer(start(pack, state, { now }), pack.items[1], { now });
    }
    assert.ok(pack.items.every(i => state.progress.items[i.id].mastered));
    assert.equal(state.progress.groups.by2.mastered, firstMode === 'read');
  }
});

test('daily mix favors weak items, then due, then new when all three pools are available', () => {
  const pack = facts([2], 3), state = createState(pack), random = seeded();
  const [weak, due, fresh] = pack.items;
  state.progress.items[weak.id] = { attempts: 1, weak: true, box: 0 };
  state.progress.items[due.id] = { attempts: 3, box: 1, due: baseTime };
  const counts = { [weak.id]: 0, [due.id]: 0, [fresh.id]: 0 };
  for (let n = 0; n < 1000; n++) {
    const item = nextItem(start(pack, state, { random }), baseTime);
    counts[item.id]++;
  }
  assert.ok(Math.abs(counts[weak.id] - 600) < 60);
  assert.ok(Math.abs(counts[due.id] - 300) < 60);
  assert.ok(Math.abs(counts[fresh.id] - 100) < 60);
});

test('contrast pairs put a confusable initial next to its counterpart', () => {
  const pack = readPack('pinyin');
  const items = ['ba4', 'ba1', 'da4'].map(k => pack.items.find(i => i.numbered === k));
  const round = start({ ...pack, items }, createState(pack), { kind: 'contrast', random: () => 0 });
  const first = nextItem(round, baseTime);
  assert.equal(first.numbered, 'ba4');
  answer(round, first);
  assert.equal(nextItem(round, baseTime).numbered, 'da4');
});

test('group and item overrides bias selection, skipped items receive rare spot checks', () => {
  const pack = facts([2, 3], 2);
  function share(flags, matches) {
    const state = createState(pack), random = seeded();
    Object.assign(state.overrides, flags);
    let hits = 0;
    for (let n = 0; n < 1000; n++) {
      if (matches(nextItem(start(pack, state, { random }), baseTime))) hits++;
    }
    return hits / 1000;
  }
  for (const [scope, key, matches] of [
    ['groups', 'by2', item => item.group === 'by2'],
    ['items', '2x1', item => item.id === '2x1'],
  ]) {
    const baseline = share({}, matches);
    const focus = share({ [scope]: { [key]: 'focus' } }, matches);
    const skip = share({ [scope]: { [key]: 'skip' } }, matches);
    assert.ok(focus > baseline + 0.1, `${scope}: ${focus} vs ${baseline}`);
    assert.ok(skip > 0 && skip < 0.08, `${scope}: ${skip}`);
  }
});

test('missing a skipped spot check reopens it and adds it to the weak queue', () => {
  const pack = facts(), state = createState(pack);
  state.overrides.items['2x1'] = 'skip';
  const round = start(pack, state, { random: () => 0 });
  const item = nextItem(round, baseTime);
  assert.equal(item.id, '2x1');
  assert.ok(isSkipped(item, state));
  answer(round, item, { correct: false });
  assert.ok(!isSkipped(item, state));
  assert.ok(weakItems(pack, state).some(i => i.id === item.id));
});

test('a manual skip cannot block a transfer check or level progression, or award a mined group', () => {
  const pack = facts([2], 3), state = createState(pack);
  const [skipped, core, transfer] = pack.items;
  transfer.transfer = 'unseen';
  state.overrides.items[skipped.id] = 'skip';
  function retain(item, offset) {
    for (const d of [0, 0, 0, 1, 4, 11]) {
      const now = baseTime + (offset + d) * day;
      answer(start(pack, state, { now }), item, { now, mode: d ? 'type' : 'read' });
    }
  }
  retain(core, 0);
  const now = baseTime + 11 * day;
  const round = start(pack, state, { mode: undefined, now, random: () => 0.5 });
  assert.equal(nextItem(round, now).id, transfer.id);
  retain(transfer, 11);
  assert.ok(levelFor(pack, state) > 0);
  assert.ok(!state.progress.groups.by2.mastered);
});

test('unseen transfer items stay out of ordinary rounds and first attempts are preserved', () => {
  for (const pack of [readPack('pinyin'), readPack('phonics')]) {
    const state = createState(pack);
    for (const kind of ['placement', 'daily', 'boss']) {
      const round = start(pack, state, { kind });
      for (let step = 0; step < 50; step++) {
        const item = nextItem(round, baseTime);
        if (!item) break;
        assert.ok(!item.transfer, item.id);
        answer(round, item);
      }
    }
    const transfer = start(pack, state, { kind: 'transfer', mode: 'oral' });
    const item = nextItem(transfer, baseTime);
    assert.ok(item.transfer);
    answer(transfer, item, { mode: 'oral', correct: false });
    answer(transfer, item, { mode: 'oral' });
    assert.equal(state.progress.items[item.id].firstFast, false);
  }
});

test('persistence keeps records, custom items, parent settings, quest and history per pack', () => {
  const pack = facts(), state = createState(pack);
  const custom = facts([2], 6).items.at(-1);
  state.overrides.custom.push(custom);
  state.overrides.groups.by2 = 'focus';
  state.overrides.items['3x1'] = 'skip';
  Object.assign(state.settings, { length: 25, targetMs: 2800, tone: true });
  state.quest.xp = 42;
  state.history.push({ date: baseTime, kind: 'daily', mode: 'type', count: 1, correct: 0,
    median: 2000, cpm: 0, minutes: 1 / 30, keys: 2, keyHits: 1 });
  const merged = applyOverrides(pack, state);
  assert.equal(merged.items.length, pack.items.length + 1);
  answer(start(merged, state), custom, { correct: false });
  const entries = new Map();
  const storage = { getItem: k => entries.get(k), setItem: (k, v) => entries.set(k, v) };
  assert.ok(saveState(pack, state, storage));
  assert.deepEqual(loadState(pack, storage), state);
  const json = exportState(pack, state);
  assert.deepEqual(importState(pack, json), state);
  assert.deepEqual(importState(merged, json).overrides.custom, []);
  const other = readPack('phonics');
  assert.deepEqual(loadState(other, storage), createState(other));
  assert.throws(() => importState(other, json));
  for (const change of [
    data => data.settings.length = -1,
    data => data.overrides.items['2x1'] = 'unknown',
    data => data.overrides.custom[0].tiles = [],
    data => data.progress.items[custom.id].errors = 'oops',
  ]) {
    const bad = JSON.parse(json);
    change(bad);
    assert.throws(() => importState(pack, JSON.stringify(bad)));
  }
  assert.deepEqual(loadState(pack, { getItem: () => '{' }), createState(pack));
  assert.equal(saveState(pack, state, { setItem() { throw Error('quota'); } }), false);
});
