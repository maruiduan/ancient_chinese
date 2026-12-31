'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const audio = require('../www/shared/pinyin-audio').LuccaPinyinAudio;
const rules = require('../www/shared/pinyin-rules').LuccaPinyinRules;
const { topics, pinyinRules, pinyinItems: chinese, withRuleDrills } = require('../www/drill/pinyin-rules.js');
const { registry, loadPack, validatePack } = require('../www/drill/engine/packs.js');
const { createState, loadState, saveState, importState, exportState, applyOverrides } =
  require('../www/drill/engine/storage.js');
const { beginRound, nextItem, record, weakItems, needsPlacement, isSkipped, levelFor } =
  require('../www/drill/engine/learning.js');

const { instructions, chooseMode, questionFor } = require('../www/drill/engine/questions.js');
const { newRun, reward, report, completeRound, questView } = require('../www/drill/engine/quest.js');
const { DAILY_GOAL, prizes, createStars, credit, practiceStreak, unlocked, toggleGear, rating } =
  require('../www/drill/engine/stars.js');

const baseTime = Date.UTC(2026, 11, 31);
const day = 86_400_000;
const readPack = id => require(`../www/drill/packs/${id}.json`);

// Exercise the engine on arithmetic facts independent of either language bank.
function facts(columns = [2, 3], rows = 5) {
  return {
    id: 'times', name: '乘法口诀', lang: 'zh-CN', targetMs: 3000,
    modes: ['read', 'choice', 'contrast'],
    groups: columns.map(n => ({ id: 'by' + n, level: 0, name: n + ' 的口诀', focus: [String(n)] })),
    items: columns.flatMap(n => Array.from({ length: rows }, (_, i) => {
      const value = n * (i + 1), answer = String(value);
      return {
        id: `${n}x${i + 1}`, group: 'by' + n, difficulty: 1, tags: ['multiply'],
        prompt: { text: `${n} × ${i + 1}` }, answer,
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
  return beginRound(pack, state, { mode: 'choice', now: baseTime, random: seeded(), ...options });
}

function answer(round, item, overrides) {
  record(round, item, { now: baseTime, mode: 'choice', ms: 800, correct: true, ...overrides });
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
    p => p.modes.push('type'),
    p => p.labels = { oral: '读一读' },
    p => p.keyMap = { ü: 'v' },
    p => p.items[0].keys = 'nv',
    p => p.items[0].numbered = 'nv3',
    p => p.items[0].tiles = [['2', '3']],
    p => delete p.items[0].choices,
    p => p.items[0].prompt.text = p.items[0].answer,
    p => p.modes = ['rule'],
    p => p.items[0].rule = { question: '辨音', answer: 'dog', decoys: ['dog', 'big', 'log'] },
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

const pronunciation = item => item.id.split('-')[0];

test('pinyin has correct marks, recordings, all whole syllables and major contrasts', () => {
  const { items } = readPack('pinyin');
  const core = items.filter(i => !i.transfer);
  assert.ok(new Set(core.map(i => i.prompt.text + '/' + pronunciation(i))).size >= 300);
  assert.ok(items.some(i => i.transfer === 'unseen'));
  const seen = new Set(core.flatMap(i => [i.answer, i.prompt.text, ...i.choices, ...i.decoys]));
  const readings = new Set(items.map(i => i.prompt.text + '/' + pronunciation(i)));
  assert.equal(items.length, 432);
  for (const item of items) {
    const { id, prompt, answer, transfer, choices } = item;
    const numbered = pronunciation(item);
    const base = numbered.slice(0, -1);
    if (transfer) assert.ok(!seen.has(answer) && !seen.has(prompt.text), id);
    assert.ok(!choices.some(c => readings.has(c + '/' + numbered)), 'ambiguous choices for ' + id);
    assert.match(numbered, /^[a-z]+[1-5]$/, id);
    assert.doesNotMatch(base, /^[jqxy]v/, id);
    const tone = Number(numbered.at(-1));
    assert.equal(answer, rules.mark(base, tone === 5 ? 0 : tone), id);
    if (tone === 5) {
      assert.ok(prompt.speech || prompt.context, id);
    } else {
      const url = audio.url(numbered);
      assert.ok(url, numbered);
      assert.equal(new URL(prompt.audio, 'https://local/drill/').pathname, url, id);
      assert.ok(fs.statSync(path.join(__dirname, '../www', url)).size > 0, id);
    }
  }
  const bases = new Set(core.map(i => pronunciation(i).slice(0, -1)));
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
  assert.deepEqual(new Set(core.map(i => pronunciation(i).at(-1))), new Set('12345'));
});

test('Pinyin rules in the drill preserve every lesson, example and tap choice', () => {
  const pack = readPack('pinyin');
  const bank = withRuleDrills(pack);
  const cards = bank.items.slice(pack.items.length);
  assert.equal(cards.length, 751);
  assert.equal(chinese.length, cards.length);
  assert.equal(new Set(bank.items.map(i => i.id)).size, bank.items.length);
  assert.equal(cards.filter(i => i.transfer).length, 80);
  assert.equal(pinyinRules.length, 20);
  assert.equal(pinyinRules.flatMap(rule => rule.examples).length, 100);
  assert.deepEqual(new Set(pinyinRules.map(r => r.group)), new Set(topics.map(t => t.id)));
  assert.equal(topics.length, 8);
  for (const r of pinyinRules) {
    assert.ok(r.tip && r.title && r.label && r.parent && r.examples.length);
    for (const x of r.examples) {
      assert.ok(x.word.includes(x.focus) && x.sound);
      assert.equal(x.parts.join(''), x.word);
    }
    const state = createState(pack), opts = { group: r.id };
    const round = beginRound(bank, state, opts);
    const item = nextItem(round);
    assert.equal(item.group, r.id);
    assert.ok(!item.transfer);
    assert.ok(nextItem(beginRound(bank, state, { ...opts, kind: 'transfer' })).transfer);
    answer(round, item, { correct: false, mode: chooseMode(round, item) });
    const retry = beginRound(bank, state, { kind: 'mistakes' });
    assert.equal(nextItem(retry), item);
    const run = newRun();
    const result = { correct: true, ms: 900, mode: chooseMode(retry, item) };
    record(retry, item, result);
    reward(run, state, result, false, item.group);
    completeRound(run, retry);
    const restored = importState(pack, exportState(pack, state));
    assert.equal(restored.stars.total, 2);
    assert.equal(restored.stars.best['group_' + r.id], 3);
    assert.deepEqual(weakItems(bank, restored), [item]);
  }
  for (const [n, item] of cards.entries()) {
    const q = chinese[n];
    const task = questionFor(item, chooseMode({ pack: bank }, item));
    assert.equal(item.id, q.id);
    assert.equal(item.group, q.ruleId);
    assert.equal(item.prompt.audio, audio.url(q.audioKey));
    assert.equal(task.question, q.prompt);
    assert.equal(task.stimulus, q.cue === 'audio' ? '' : q.word);
    assert.equal(task.audioOnly, q.cue === 'audio');
    assert.equal(task.probe?.audio, q.probeKey ? audio.url(q.probeKey) : undefined);
    assert.equal(task.answer, q.answer);
    assert.deepEqual(task.decoys, q.decoys);
    assert.ok(task.decoys.length >= 1 && task.decoys.length <= 3);
    assert.equal(new Set([q.answer, ...q.decoys]).size, q.decoys.length + 1);
  }
});

const pySpellings = {
  'py-single-vowels': /^(a|o|e|yi|wu|yu)$/, 'py-start': /^[bpmfdtnl]/, 'py-middle': /^[gkhjqx]/,
  'py-flat': /^[zcs](?!h)/, 'py-curl': /^(zh|ch|sh|r)/, 'py-yw': /^[yw]/,
  'py-two-simple': /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])[aoeiu]$/, 'py-two-dots': /^([jqx]u|[nl]v)$/,
  'py-three-i': /i(a|ao|an|ang)$/, 'py-three-round': /u(a|o|ai|an|ang)$/,
  'py-pairs': /(ai|ei|ao|ou)$/, 'py-iu': /iu$/, 'py-ui': /ui$/, 'py-ie': /(ie|ue|ve|er)$/,
  'py-front': /[aeiu]n$/, 'py-back': /[aeio]ng$/,
  'py-whole-tip': /^(zhi|chi|shi|ri|zi|ci|si)$/, 'py-whole-zero': /^(yi|wu|yu|ye|yue|yuan|yin|yun|ying)$/,
  'py-tone-vowel': /[aeiouv].*[aeiouv]/, 'py-tone-iu': /(iu|ui)$/,
};

test('Pinyin tags, recognition choices, tone placement and recorded syllables agree', () => {
  const { split, mark, WHOLE } = rules;
  const recording = key => {
    assert.match(key, /^[a-z]+[1-4]$/);
    const url = audio.url(key);
    assert.ok(url && fs.statSync(path.join(__dirname, '../www', url)).size, key);
  };
  const vowels = { yi: 'i', wu: 'u', yu: 'ü' };
  const written = (key, group) => {
    const base = key.slice(0, -1);
    return mark(group === 'py-single' ? vowels[base] || base : base, Number(key.at(-1)));
  };
  const characters = Object.groupBy(chinese.filter(q => !q.transfer), q => q.audioText);
  for (const q of chinese) {
    recording(q.audioKey);
    const base = q.audioKey.slice(0, -1);
    assert.match(base, pySpellings[q.ruleId], q.id);
    const marked = written(q.audioKey, q.group);
    const toneQuestion = q.group === 'py-tone' && q.kind === 'pick' && q.cue !== 'pinyin';
    assert.equal(q.word, q.cue === 'character' ? q.audioText : toneQuestion ? base : marked, q.id);
    if (q.kind === 'match') {
      assert.ok(['character', 'audio'].includes(q.cue), q.id);
      assert.equal(q.answer, q.group === 'py-initial' ? split(base).i : marked, q.id);
    } else if (q.cue === 'pinyin') {
      assert.equal(q.kind, 'pick', q.id);
      assert.equal(q.answer, q.audioText, q.id);
      for (const option of [q.answer, ...q.decoys]) assert.match(option, /^\p{Script=Han}$/u, q.id);
      for (const char of q.decoys) assert.ok(characters[char]?.every(c => c.audioKey !== q.audioKey), q.id);
    } else if (q.probeKey) {
      recording(q.probeKey);
      assert.equal(q.probeWord, written(q.probeKey, q.group), q.id);
      assert.equal(q.answer, q.probeKey === q.audioKey ? '一样' : '不一样', q.id);
    } else if (toneQuestion) {
      assert.equal(q.answer, marked, q.id);
    } else {
      assert.equal(q.answer, { 'py-flat': '平舌音', 'py-curl': '翘舌音',
        'py-front': '前鼻韵母', 'py-back': '后鼻韵母' }[q.ruleId], q.id);
    }
  }
  const whole = chinese.filter(q => q.group === 'py-whole').map(q => q.audioKey.slice(0, -1));
  assert.deepEqual(new Set(whole), new Set(WHOLE));
  for (const cue of ['character', 'audio', 'pinyin']) assert.ok(chinese.some(q => q.cue === cue), cue);
  assert.ok(chinese.some(q => q.transfer === 'real' && q.probeKey && !/\p{Script=Han}/u.test(q.word)));
});

test('Pinyin matches isolate the initial or contrast tone and sound', () => {
  const { mark } = rules;
  // Keep the two dots of ü when removing a tone mark.
  const base = word => word.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize();
  for (const q of chinese.filter(q => q.kind === 'match')) {
    if (q.group === 'py-initial') {
      const options = q.ruleId === 'py-yw' ? /^[ywiu]$/ : /^(?:[bpmfdtnlgkhjqxrzywcs]|[zcs]h)$/;
      for (const option of q.decoys) assert.match(option, options, q.id);
      continue;
    }
    for (const option of q.decoys) {
      assert.match(base(option), /^[a-uw-zü]+$/, q.id);
      assert.ok([1, 2, 3, 4].some(tone => mark(base(option), tone) === option), q.id);
    }
    assert.ok(q.decoys.some(option => base(option) === base(q.answer)), q.id + ' tone contrast');
    assert.ok(q.decoys.some(option => mark(base(option), Number(q.audioKey.at(-1))) === option), q.id + ' sound contrast');
  }
});

test('Pinyin rules reserve syllables for the transfer checks', () => {
  const heard = new Set([...pinyinRules.flatMap(rule => rule.examples.map(x => x.audioKey)),
    ...chinese.filter(q => !q.transfer).flatMap(q => [q.audioKey, q.probeKey])]);
  const syllables = chinese.filter(q => q.transfer).map(q => q.audioKey);
  assert.equal(new Set(syllables).size, syllables.length);
  const decoys = new Set(chinese.filter(q => !q.transfer).flatMap(q => q.decoys));
  for (const key of syllables) {
    assert.ok(!heard.has(key), key);
    const marked = rules.mark(key.slice(0, -1), Number(key.at(-1)));
    assert.ok(!decoys.has(marked), marked);
  }
});

test('phonics tests spelling and sounds without revealing the reserved words', () => {
  const { items } = readPack('phonics');
  const words = new Set(items.filter(i => !i.transfer)
    .flatMap(i => [i.answer, ...i.decoys, i.rule.answer, ...i.rule.decoys]));
  assert.equal(items.length, 52);
  for (const kind of ['unseen', 'pseudo']) assert.ok(items.some(i => i.transfer === kind));
  for (const { answer, rule, transfer } of items) {
    assert.match(answer, /^[a-z]+$/);
    assert.ok(rule.question);
    assert.ok(![rule.answer, ...rule.decoys].includes(answer));
    if (transfer) assert.ok(!words.has(answer), answer);
  }
  for (const [target, ...alternatives] of [['bed', 'bid', 'bad'], ['cape', 'cap'], ['ship', 'chip']]) {
    const card = items.find(i => i.answer === target);
    assert.ok(alternatives.every(word => card.decoys.includes(word)));
  }
});

test('the page has no keyboard, editable field, or physical answer shortcuts', () => {
  const dir = path.join(__dirname, '../www/drill');
  const source = fs.readdirSync(dir, { recursive: true })
    .filter(f => /\.(?:js|css|html)$/.test(f))
    .map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  assert.doesNotMatch(source, /<input\b|<kbd\b|textarea|contenteditable|textbox|qwerty|keyboard|keyrow|data-key\b|keydown|keyup|keypress|beforeinput/i);
  // A detached file chooser is used only for local JSON import.
  assert.doesNotMatch(source.replace(/const file = el\('input'\);\s*file\.type = 'file';/g, ''),
    /['"](?:input|kbd)['"]/i);
});

test('every reversible card and mode presents exactly four different recognition choices', () => {
  const modes = ['read', 'choice', 'listen', 'hear', 'contrast', 'rule'];
  assert.deepEqual(readPack('schema').$defs.mode.enum, modes);
  assert.deepEqual(Object.keys(instructions), modes);
  for (const { id } of registry) {
    const pack = readPack(id);
    for (const mode of pack.modes) {
      assert.ok(modes.includes(mode));
      for (const item of pack.items) {
        const q = questionFor(item, mode);
        const reverse = mode === 'hear' || mode === 'read';
        const audioOnly = ['hear', 'listen'].includes(mode) || (mode === 'contrast' && id === 'phonics');
        assert.equal(q.audioOnly, audioOnly);
        assert.equal(q.stimulus, audioOnly ? '' : reverse || mode === 'rule' ? item.answer : item.prompt.text);
        assert.equal(q.answer, reverse ? item.prompt.text : mode === 'rule' ? item.rule.answer : item.answer);
        assert.ok(![q.answer, ...q.decoys].includes(q.stimulus));
        assert.equal(new Set([q.answer, ...q.decoys]).size, 4);
      }
    }
  }
});

test('placement alternates directions and retries preserve the missed task', () => {
  for (const { id } of registry) {
    const pack = readPack(id), state = createState(pack);
    const round = beginRound(pack, state, { kind: 'placement', now: baseTime });
    const first = nextItem(round, baseTime);
    assert.equal(chooseMode(round, first), pack.modes[0]);
    answer(round, first, { mode: pack.modes[0] });
    assert.equal(chooseMode(round, nextItem(round, baseTime)), pack.modes[1]);
    const daily = beginRound(pack, state);
    Object.assign(daily, { retry: true, retryMode: 'listen' });
    assert.equal(chooseMode(daily, first), 'listen');
  }
});

test('only independent, correct taps strictly below target earn a streak', () => {
  const pack = facts(), state = createState(pack), round = start(pack, state);
  const run = newRun();
  for (const [ms, correct, assisted, fast] of [
    [2999, true, false, true], [3000, true, false, false], [501, false, false, false], [500, true, true, false],
  ]) {
    const item = nextItem(round, baseTime);
    const result = { ms, correct, assisted };
    const stat = record(round, item, { ...result, now: baseTime });
    reward(run, state, result);
    assert.equal(stat.ms, ms);
    assert.equal(stat.weak, !fast);
    assert.equal(stat.fastStreak, Number(fast));
    assert.equal(run.combo, Number(fast));
  }
  const stats = report(run, round);
  assert.equal(stats.median, 1750);
  assert.equal(stats.cpm, 3 / (7000 / 60000));
  assert.equal(stats.correct, 3);
  assert.ok(!('keys' in stats) && !('typingMinutes' in stats));
});

test('fast taps earn two stars, then three on a combo, and mistakes never subtract stars', () => {
  const state = createState(facts()), run = newRun();
  state.settings.targetMs = 900;
  const tap = changes => reward(run, state, { correct: true, ms: 899, ...changes }, true).earned;
  assert.deepEqual([tap(), tap(), tap(), tap()], [2, 2, 3, 3]);
  assert.equal(tap({ correct: false }), 0);
  assert.equal(state.stars.total, 10);
  assert.deepEqual([tap(), tap(), tap({ assisted: true }), tap()], [2, 2, 1, 2]);
  assert.deepEqual([tap(), tap({ ms: 900 }), tap(), tap()], [2, 1, 2, 2]);
  assert.equal(run.stars, 24);
  assert.equal(state.stars.total, run.stars);
  assert.equal(reward(newRun(), state, { correct: true, ms: 500 }).earned, 2);
});

test('the goal celebrates once per local day and practice streaks cross midnight and year end', () => {
  const stars = createStars(), eve = new Date(2026, 11, 31, 23, 59), jan = n => new Date(2027, 0, n);
  assert.equal(credit(stars, DAILY_GOAL - 1, eve).reachedGoal, false);
  assert.equal(credit(stars, 3, eve).reachedGoal, true);
  assert.equal(credit(stars, 1, eve).reachedGoal, false);
  assert.equal(credit(stars, DAILY_GOAL, jan(1)).reachedGoal, true);
  credit(stars, 0, jan(2));
  assert.deepEqual(stars.days, { '2026-12-31': DAILY_GOAL + 3, '2027-01-01': DAILY_GOAL, '2027-01-02': 0 });
  assert.equal(practiceStreak(stars.days, jan(2)), 3);
  assert.equal(practiceStreak(stars.days, jan(3)), 3);
  assert.equal(practiceStreak(stars.days, jan(4)), 0);
});

test('each sticker, island and cosmetic unlocks once and gear never spends stars', () => {
  const pack = facts(), state = createState(pack), { stars } = state;
  const view = () => questView(pack, state, start(pack, state), newRun());
  for (const prize of prizes) {
    credit(stars, prize.cost - stars.total - 1);
    assert.equal(unlocked(stars, prize), false);
    if (prize.kind === 'gear') {
      toggleGear(stars, prize);
      assert.equal(view()[prize.id], false);
    }
    assert.equal(credit(stars, 2).prize, prize);
    assert.equal(unlocked(stars, prize), true);
    assert.equal(credit(stars, 1).prize, undefined);
    if (prize.kind === 'gear') {
      toggleGear(stars, prize);
      assert.equal(view()[prize.id], true);
    }
    assert.equal(stars.total, prize.cost + 2);
  }
  assert.deepEqual(stars.equipped, { hat: true, pickaxe: true, boat: true });
  assert.equal(view().mined, 0);
  assert.equal(levelFor(pack, state), 0);
  assert.deepEqual(importState(pack, exportState(pack, state)), state);
});

test('round ratings keep the best per layer and ore, separate from stars and mastery', () => {
  assert.equal(rating({ count: 10, fast: 9, correct: 9 }), 3);
  assert.equal(rating({ count: 10, fast: 0, correct: 7 }), 2);
  assert.equal(rating({ count: 10, fast: 6, correct: 6 }), 1);
  const pack = facts([2, 3, 4], 1), state = createState(pack);
  pack.groups[2].level = 1;
  state.settings.length = 3;
  for (const perfect of [true, false]) {
    const round = start(pack, state), run = newRun();
    for (const item of pack.items) {
      const result = { correct: perfect, ms: item.group === 'by3' ? 3000 : 500 };
      answer(round, item, result);
      reward(run, state, result, false, item.group);
    }
    const result = completeRound(run, round);
    assert.equal(result.rating, perfect ? 2 : 1);
    assert.equal(result.stars, perfect ? 5 : 0);
    assert.equal(state.stars.total, 5);
    assert.equal(levelFor(pack, state), 0);
    assert.ok(!state.progress.groups.by2.mastered);
  }
  assert.deepEqual(state.stars.best, { group_by2: 3, group_by3: 2, group_by4: 3, layer_0: 2, layer_1: 3 });
  assert.deepEqual(importState(pack, exportState(pack, state)), state);
});

test('islands use unlocked layers and preserve reserved items and mastery checks in both packs', () => {
  for (const { id } of registry) {
    const pack = readPack(id);
    for (const island of prizes.filter(p => p.kind === 'island')) {
      const state = createState(pack), run = newRun();
      const play = () => beginRound(pack, state, { kind: 'island', island: island.id, random: seeded() });
      credit(state.stars, island.cost - 1);
      assert.throws(play);
      credit(state.stars, 1);
      const round = play(), modes = new Set();
      assert.equal(round.length, island.length);
      for (let i = 0; i < round.length; i++) {
        const item = nextItem(round, baseTime);
        assert.ok(item && !item.transfer);
        assert.equal(round.byGroup.get(item.group).level, 0);
        const mode = chooseMode(round, item);
        modes.add(mode);
        assert.equal(questionFor(item, mode).decoys.length, 3);
        answer(round, item, { mode });
        reward(run, state, { correct: true, ms: 800 }, false, item.group);
      }
      assert.equal(modes.size, island.id === 'twins' ? 2 : pack.modes.length);
      assert.equal(nextItem(round, baseTime), null);
      completeRound(run, round);
      assert.equal(state.stars.best[island.id], 3);
      assert.equal(levelFor(pack, state), 0);
      state.settings.length = 1;
      assert.equal(play().length, 1);
      assert.deepEqual(importState(pack, exportState(pack, state)), state);
    }
  }
});

test('placement samples every group, skips fast passes and periodically rechecks', () => {
  const pack = facts(), state = createState(pack);
  assert.ok(needsPlacement(pack, state, baseTime));
  const round = start(pack, state, { kind: 'placement' });
  const seen = new Set();
  for (let item; (item = nextItem(round, baseTime));) {
    assert.ok(state.progress.turn < 12, 'placement did not end');
    seen.add(item.group);
    answer(round, item, { ms: item.group === 'by2' ? 750 : 5000, mode: round.probe === 1 ? 'read' : 'choice' });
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
  for (const firstMode of ['choice', 'read']) {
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
  const items = ['ba4', 'ba1', 'da4'].map(k => pack.items.find(i => pronunciation(i) === k));
  const round = start({ ...pack, items }, createState(pack), { kind: 'contrast', random: () => 0 });
  const first = nextItem(round, baseTime);
  assert.equal(pronunciation(first), 'ba4');
  answer(round, first);
  assert.equal(pronunciation(nextItem(round, baseTime)), 'da4');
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
      answer(start(pack, state, { now }), item, { now, mode: d ? 'choice' : 'read' });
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
    const transfer = start(pack, state, { kind: 'transfer', mode: 'listen' });
    const item = nextItem(transfer, baseTime);
    assert.ok(item.transfer);
    answer(transfer, item, { mode: 'listen', correct: false });
    answer(transfer, item, { mode: 'listen' });
    assert.equal(state.progress.items[item.id].firstFast, false);
  }
});

test('persistence keeps records, custom items, parent settings, quest and history per pack', () => {
  const pack = facts(), state = createState(pack);
  const custom = facts([2], 6).items.at(-1);
  state.overrides.custom.push(custom);
  state.overrides.groups.by2 = 'focus';
  state.overrides.items['3x1'] = 'skip';
  Object.assign(state.settings, { length: 25, targetMs: 2800 });
  state.quest.xp = 42;
  state.history.push({ date: baseTime, kind: 'daily', mode: 'choice', count: 1, correct: 0,
    median: 2000, cpm: 0, minutes: 1 / 30 });
  const merged = applyOverrides(pack, state);
  assert.equal(merged.items.length, pack.items.length + 1);
  answer(start(merged, state), custom, { correct: false });
  credit(state.stars, 2);
  const entries = new Map();
  const storage = { getItem: k => entries.get(k), setItem: (k, v) => entries.set(k, v) };
  assert.ok(saveState(pack, state, storage));
  assert.deepEqual(loadState(pack, storage), state);
  const json = exportState(pack, state);
  assert.deepEqual(importState(pack, json), state);
  const old = JSON.parse(json);
  delete old.stars;
  assert.deepEqual(importState(pack, JSON.stringify(old)), { ...state, stars: createStars() });
  assert.deepEqual(importState(merged, json).overrides.custom, []);
  const other = readPack('phonics');
  assert.deepEqual(loadState(other, storage), createState(other));
  assert.throws(() => importState(other, json));
  for (const change of [
    data => data.settings.length = -1,
    data => data.overrides.items['2x1'] = 'unknown',
    data => data.overrides.custom[0].decoys = [],
    data => data.progress.items[custom.id].errors = 'oops',
    data => data.stars.total++,
    data => data.stars.days['2026-02-31'] = 0,
    data => data.stars.best.group_by2 = 4,
    data => data.stars.equipped.hat = true,
    data => data.history[0].rating = 0,
    data => data.history[0].stars = 3,
  ]) {
    const bad = JSON.parse(json);
    change(bad);
    assert.throws(() => importState(pack, JSON.stringify(bad)));
  }
  assert.deepEqual(loadState(pack, { getItem: () => '{' }), createState(pack));
  assert.equal(saveState(pack, state, { setItem() { throw Error('quota'); } }), false);
});

test('previous saves retain review dates, progress, custom items and retries with tap modes', () => {
  for (const { id } of registry) {
    const pack = readPack(id), old = JSON.parse(exportState(pack, createState(pack)));
    old.settings.tone = false;
    const custom = { ...pack.items[0], id: 'custom-1', keys: 'a', tiles: [['a', 'b']] };
    delete custom.rule;
    old.overrides.custom = [custom];
    old.progress.items[custom.id] = { typed: true, weak: true, retryAt: 3, retryMode: 'type', due: baseTime };
    old.history.push({ date: baseTime, kind: 'daily', mode: 'type', count: 1, correct: 1,
      median: 900, cpm: 60, minutes: .015, keys: 4, keyHits: 4, typingMinutes: .015 });
    const state = importState(pack, JSON.stringify(old));
    assert.deepEqual(state.progress.items[custom.id], {
      matched: true, weak: true, retryAt: 3, retryMode: id === 'pinyin' ? 'choice' : 'listen', due: baseTime,
    });
    const merged = applyOverrides(pack, state);
    assert.deepEqual(validatePack(merged), []);
    assert.equal(chooseMode(start(merged, state, { mode: pack.modes[0] }), merged.items.at(-1)),
      id === 'pinyin' ? 'read' : 'listen');
    const updated = exportState(pack, state);
    assert.doesNotMatch(updated, /"(keys|numbered|tiles|typed|type|tone|keyHits|typingMinutes)"/);
    assert.deepEqual(importState(pack, updated), state);
  }
});

test('legacy custom cards with identical faces use audio instead of exposing the answer', () => {
  const pack = readPack('pinyin'), old = JSON.parse(exportState(pack, createState(pack)));
  old.settings.tone = false;
  const item = { ...pack.items[0], id: 'custom-sound', keys: 'a', tiles: [['a', 'b']], answer: '阿' };
  old.overrides.custom.push(item);
  const state = importState(pack, JSON.stringify(old));
  const card = state.overrides.custom[0];
  for (const mode of ['read', 'choice']) {
    const selected = chooseMode(start(pack, state, { mode }), card);
    assert.equal(selected, mode === 'read' ? 'hear' : 'listen');
    assert.equal(questionFor(card, selected).stimulus, '');
  }
});
