import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { groups, rules, items } from '../www/phonics-rules/curriculum.js';
import { matchesEnglish } from '../www/phonics-rules/english.js';
import { createEngine, limitFor } from '../www/phonics-rules/engine.js';
import { clips } from '../www/phonics-rules/speech/index.js';
import audio from '../www/shared/pinyin-audio.js';
import pinyin from '../www/shared/pinyin-rules.js';

const en = 'short digraph blend magic team bossy soft end glide heart'.split(' ');
const py = 'single initial two three compound nasal whole tone'.split(' ').map(s => 'py-' + s);
const byId = new Map(rules.map(r => [r.id, r]));
const english = items.filter(q => en.includes(q.group));
const chinese = items.filter(q => py.includes(q.group));
const examples = group => rules.filter(r => r.group === group).flatMap(r => r.examples);
const distinct = values => new Set(values).size === values.length;

test('Each station has a demo, a teaching cue, a parent note and practice in both directions', () => {
  assert.deepEqual(groups.map(g => g.id), [...en, ...py]);
  assert.deepEqual([...new Set(rules.map(r => r.group))], [...en, ...py]);
  assert.equal(byId.size, rules.length);
  for (const r of rules) {
    for (const field of ['id', 'title', 'label', 'tip', 'parent']) assert.ok(r[field]?.trim(), r.id + ' ' + field);
    assert.ok(r.examples.length, r.id);
    for (const x of r.examples) {
      assert.ok(x.word && x.sound && x.focus, r.id + ' ' + x.word);
      assert.ok(x.word.includes(x.focus), x.word + ' / ' + x.focus);
      if (py.includes(r.group)) assert.equal(x.parts.join(''), x.word);
    }
    const bank = items.filter(q => q.ruleId === r.id);
    assert.ok(bank.some(q => q.kind === 'spell'), r.id + ' encoding');
    assert.ok(bank.some(q => q.kind !== 'spell'), r.id + ' decoding');
  }
});

test('Demos contrast regular spellings with blocked e, variable teams and all 12 heart words', () => {
  for (const focus of 'sh ch th wh ck ng ph'.split(' ')) {
    assert.ok(examples('digraph').some(x => x.focus === focus), focus);
  }
  const magic = examples('magic');
  assert.ok(magic.some(x => x.blocked && /[aeiou][^aeiou]{2}$/.test(x.base)));
  for (const x of magic.filter(x => !x.blocked)) {
    assert.match(x.base, /[aeiou][^aeiou]$/);
    assert.equal(x.word, x.base + 'e');
  }
  for (const focus of 'ai ay ee ea oa ow ie igh oo ue ew'.split(' ')) {
    assert.ok(examples('team').some(x => x.focus === focus), focus);
  }
  for (const word of ['bread', 'book']) assert.ok(examples('team').some(x => x.word === word));
  const doors = byId.get('r-er').examples;
  assert.deepEqual(new Set(doors.map(x => x.focus)), new Set(['er', 'ir', 'ur']));
  assert.equal(new Set(doors.map(x => x.sound)).size, 1);
  for (const id of ['ed', 's-es']) assert.equal(new Set(byId.get(id).examples.map(x => x.sound)).size, 3);
  for (const id of ['soft-c', 'soft-g']) {
    const station = byId.get(id).examples;
    for (const next of 'aoueiy') assert.ok(station.some(x => x.word[1] === next), id + next);
  }
  for (const word of 'the said was of one two you do come some have give'.split(' ')) {
    assert.ok(examples('heart').find(x => x.word === word)?.hint, word);
    assert.ok(english.some(q => q.group === 'heart' && q.kind === 'spell' && q.answer === word), word);
  }
});

test('The JSON export includes every graded prompt, with unique IDs and distinct choices', () => {
  const file = new URL('../www/phonics-rules/packs/phonics-rules.json', import.meta.url);
  const pack = JSON.parse(readFileSync(file, 'utf8'));
  assert.ok(english.length >= 400);
  assert.ok(distinct(items.map(q => q.id)));
  assert.equal(pack.length, items.length);
  assert.deepEqual(new Set(english.map(q => q.kind)), new Set(['spell', 'pick', 'sort', 'odd']));
  for (const [i, q] of items.entries()) {
    assert.deepEqual(pack[i], JSON.parse(JSON.stringify(q)), q.id);
    assert.equal(byId.get(q.ruleId)?.group, q.group, q.id);
    for (const key of ['id', 'group', 'ruleId', 'kind', 'prompt', 'answer', 'audioText']) {
      assert.ok(q[key]?.trim(), q.id + ' ' + key);
    }
    assert.ok(Array.isArray(q.decoys), q.id);
    if (q.kind !== 'spell') assert.ok(q.decoys.length, q.id);
    const options = [q.answer, ...q.decoys].map(value => value.trim().normalize().toLowerCase());
    assert.ok(options.every(Boolean) && distinct(options), q.id);
  }
});

test('English word spellings fit their tagged rules, including transfer and exception choices', () => {
  for (const q of english) {
    const word = q.kind === 'odd' ? q.answer : q.word;
    assert.match(word, /^[a-z]+$/, q.id);
    assert.ok(matchesEnglish(q.ruleId, word), q.id + ' ' + word);
    if (q.kind === 'spell') {
      assert.equal(q.answer, word, q.id);
      assert.ok(q.audioText.toLowerCase().split(/[^a-z]+/).includes(word), q.id);
    } else {
      const choices = [q.answer, ...q.decoys];
      assert.ok(!choices.includes(q.word), q.id);
      if (q.choiceAudio) for (const label of choices) assert.equal(q.choiceAudio[label].audioText, label);
    }
  }
  // Include negative controls: a matcher that accepts any spelling cannot validate the pack.
  for (const [rule, wrong] of [['short-a', 'cake'], ['magic-e', 'cap'], ['digraph-sh', 'chip'],
    ['blend-l', 'ship'], ['team-oo', 'rain'], ['soft-c', 'gym'], ['ed', 'cats'], ['floss', 'tap']]) {
    assert.equal(matchesEnglish(rule, wrong), false, rule + ' / ' + wrong);
  }
});

test('English demos, dictations and real sound models have a local speech fallback', () => {
  const cues = new Set(['/æ/', '/ɛ/', '/ɪ/', '/ɑ/', '/ʌ/']);
  for (const x of en.flatMap(examples)) {
    for (const value of [x.word, x.base, x.audioText]) if (value) cues.add(value);
  }
  for (const q of english) {
    if (q.transfer !== 'pseudo') cues.add(q.audioText);
    for (const choice of Object.values(q.choiceAudio ?? {})) cues.add(choice.audioText);
  }
  const files = new Set();
  for (const cue of cues) {
    assert.ok(clips[cue], cue);
    const [file, start, duration] = clips[cue];
    assert.ok(start >= 0 && duration > 0, cue);
    files.add(file);
  }
  for (const file of files) {
    assert.ok(statSync(new URL('../www/phonics-rules/speech/' + file, import.meta.url)).size, file);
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

test('Pinyin tags, IME spellings, tone placement and recorded syllables agree', () => {
  const { split, mark, WHOLE } = pinyin.LuccaPinyinRules;
  const recording = key => {
    assert.match(key, /^[a-z]+[1-4]$/);
    const url = audio.LuccaPinyinAudio.url(key);
    assert.ok(url && statSync(new URL('../www' + url, import.meta.url)).size, key);
  };
  const vowels = { yi: 'i', wu: 'u', yu: 'v' };
  for (const q of chinese) {
    recording(q.audioKey);
    const base = q.audioKey.slice(0, -1);
    assert.match(base, pySpellings[q.ruleId], q.id);
    const ime = q.group === 'py-single' ? vowels[base] || base : base;
    const marked = mark(ime, Number(q.audioKey.at(-1)));
    const toneQuestion = q.group === 'py-tone' && q.kind === 'pick';
    assert.equal(q.word, q.showWord ? q.audioText : toneQuestion ? base : marked, q.id);
    if (q.kind === 'spell') {
      assert.equal(q.answer, q.group === 'py-initial' ? split(base).i : ime, q.id);
    } else if (q.probeKey) {
      recording(q.probeKey);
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
  assert.ok(chinese.some(q => q.kind === 'spell' && q.showWord));
  assert.ok(chinese.some(q => q.transfer === 'real' && q.probeKey && !/\p{Script=Han}/u.test(q.word)));
});

test('Transfer keeps unfamiliar English words, pseudo-words and syllables out of practice and demos', () => {
  const taught = new Set([...en.flatMap(examples).flatMap(x => [x.word, x.base]),
    ...english.filter(q => !q.transfer).flatMap(q => [q.word, q.answer, ...q.decoys])]);
  const probes = english.filter(q => q.transfer);
  assert.ok(distinct(probes.map(q => q.word)));
  assert.deepEqual(new Set(probes.map(q => q.transfer)), new Set(['pseudo', 'real']));
  for (const q of probes) {
    assert.ok(!taught.has(q.word), q.id + ' ' + q.word);
    if (q.transfer === 'pseudo') {
      assert.notEqual(q.kind, 'spell', q.id);
      assert.match(q.word, /[aeiouy]/, q.id);
    }
  }
  const heard = new Set([...py.flatMap(examples).map(x => x.audioKey),
    ...chinese.filter(q => !q.transfer).flatMap(q => [q.audioKey, q.probeKey])]);
  const syllables = chinese.filter(q => q.transfer).map(q => q.audioKey);
  assert.ok(distinct(syllables));
  for (const key of syllables) assert.ok(!heard.has(key), key);
});

const day = 86_400_000;
function practice(random = () => .42) {
  let now = Date.UTC(2026, 11, 30, 12);
  const load = state => createEngine(rules, items, state, () => now, random);
  let engine = load();
  return {
    get engine() { return engine; },
    advance(ms) { now += ms; },
    reload() { engine = load(JSON.parse(JSON.stringify(engine.state))); },
    quick(ruleId = 'magic-e') { return engine.session({ mode: 'quick', ruleId }); },
    check() { return engine.session({ mode: 'review', groups: ['magic'], dueOnly: true }); },
    status() { return engine.status('magic-e'); },
  };
}

function finish(session, ms = 1000) {
  const seen = [];
  while (session.current()) {
    const q = session.current();
    assert.ok(seen.length < 100, 'Round did not finish at ' + q.id);
    const result = session.answer(q.answer, ms);
    assert.ok(result.correct && result.fast, q.id);
    seen.push(q);
  }
  return seen;
}

test('All stations and districts have playable two-way exams and a path to initial proficiency', () => {
  for (const r of rules) {
    const app = practice();
    const questions = finish(app.quick(r.id));
    assert.ok(questions.every(q => q.ruleId === r.id), r.id);
    assert.ok(questions.some(q => q.kind === 'spell') && questions.some(q => q.kind !== 'spell'), r.id);
    assert.equal(app.engine.status(r.id).stage, 1, r.id);
  }
  for (const { id } of groups) {
    const boss = finish(practice().engine.session({ mode: 'boss', group: id }));
    assert.deepEqual(new Set(boss.map(q => q.ruleId)), new Set(rules.filter(r => r.group === id).map(r => r.id)));
  }
});

test('Placement skips fast, accurate groups, retains weak groups and schedules another diagnostic', () => {
  const app = practice();
  const groups = ['short', 'magic', 'soft'];
  assert.deepEqual(app.engine.needsPlacement(groups), groups);
  const fast = finish(app.engine.session({ mode: 'placement', groups: ['short'] }));
  assert.ok(fast.some(q => q.kind === 'spell') && fast.some(q => q.kind !== 'spell'));
  app.reload();
  assert.deepEqual(app.engine.needsPlacement(groups), ['magic', 'soft']);
  for (const group of ['magic', 'soft']) {
    const round = app.engine.session({ mode: 'placement', groups: [group] });
    const q = round.current();
    if (group === 'magic') round.answer(q.answer, limitFor(q) + 1);
    else round.answer('?', 1000);
    finish(round);
    const trials = rules.filter(r => r.group === group).map(r => app.engine.status(r.id).attempts);
    assert.equal(trials.reduce((a, b) => a + b), 1);
  }
  assert.deepEqual(app.engine.needsPlacement(groups), []);
  assert.deepEqual(app.engine.needsPlacement(py), py);
  const plan = app.engine.plan(groups);
  for (const r of rules.filter(r => r.group === 'short')) {
    assert.equal(app.engine.status(r.id).known, true);
    assert.equal(app.engine.status(r.id).mastered, false);
    assert.ok(!plan.includes(r.id));
  }
  assert.ok(plan.includes('magic-e') && plan.some(id => byId.get(id).group === 'soft'));
  app.advance(day);
  const spot = app.engine.session({ mode: 'review', groups: ['short'], dueOnly: true });
  assert.equal(finish(spot).length, 1);
  assert.deepEqual(app.engine.plan(['short']), []);
  app.advance(day * 30);
  assert.deepEqual(app.engine.needsPlacement(groups), groups);
});

test('An error on the last question returns after 2–4 other items, again if correct but slow', () => {
  const app = practice(), session = app.quick();
  const { total } = session.progress();
  for (let i = 1; i < total; i++) session.answer(session.current().answer, 1000);
  const q = session.current();
  for (const slow of [false, true]) {
    const result = session.answer(slow ? q.answer : '?', slow ? limitFor(q) + 1 : 1000);
    assert.equal(result.correct, slow);
    assert.equal(result.fast, false);
    assert.equal(result.expected, q.answer);
    let gap = 0;
    while (session.current()?.id !== q.id && gap < 5) {
      assert.ok(session.current(), 'round ended before correction');
      session.answer(session.current().answer, 1000);
      gap++;
    }
    assert.ok(gap >= 2 && gap <= 4, 'intervening questions ' + gap);
    assert.equal(session.current().id, q.id);
  }
  finish(session);
  assert.equal(app.status().mastered, false);
  assert.equal(app.status().attempts, total);
  assert.deepEqual(app.engine.mistakes(en).map(x => x.id), [q.id]);
});

test('Consecutive mistakes competing for the same retry position all return on time', () => {
  let roll = 0;
  const session = practice(() => roll).quick();
  const misses = [.99, .5, 0].map(value => {
    roll = value;
    const { id } = session.current();
    session.answer('?', 1000);
    return id;
  });
  const remaining = finish(session).map(q => q.id);
  for (const [i, id] of misses.entries()) {
    const gap = misses.length - i - 1 + remaining.indexOf(id);
    assert.ok(remaining.includes(id) && gap >= 2 && gap <= 4, id);
  }
});

test('Mistakes persist across reload and the dedicated practice mode stays in scope', () => {
  const app = practice(), round = app.quick();
  const q = round.current();
  round.answer('?', 1000);
  app.quick('py-start').answer('?', 1000);
  app.reload();
  assert.equal(app.engine.mistakes().length, 2);
  assert.deepEqual(app.engine.mistakes(en).map(x => x.id), [q.id]);
  const retry = app.engine.session({ mode: 'mistakes', groups: en });
  assert.deepEqual(finish(retry).map(x => x.id), [q.id]);
  assert.equal(app.engine.mistakes(en).length, 0);
  assert.equal(app.engine.mistakes(py).length, 1);
});

test('Confusable vowels interleave after learning, and parent flags change the training plan', () => {
  const app = practice();
  for (const rule of ['short-e', 'short-i']) {
    assert.ok(finish(app.quick(rule)).every(q => q.ruleId === rule));
  }
  assert.ok(finish(app.quick('short-e')).some(q => q.ruleId === 'short-i'));
  app.engine.override('short-a', 'known');
  app.engine.override('short-u', 'focus');
  app.reload();
  const plan = app.engine.plan(['short']);
  assert.ok(!plan.includes('short-a'));
  assert.equal(plan[0], 'short-u');
  app.engine.override('short-a', null);
  assert.ok(app.engine.plan(['short']).includes('short-a'));
  const boss = finish(app.engine.session({ mode: 'boss', group: 'short' }));
  assert.ok(boss.filter(q => q.ruleId === 'short-u').length >= 2);
});

test('The speed and accuracy gates are separate, and assisted trials cannot grant mastery', () => {
  for (const mode of ['error', 'slow', 'assisted']) {
    const app = practice(), round = app.quick();
    const q = round.current();
    round.answer(mode === 'error' ? '?' : q.answer, mode === 'slow' ? limitFor(q) + 1 : 1000,
      { assisted: mode === 'assisted' });
    finish(round);
    assert.equal(app.status().stage, 0, mode);
    if (mode === 'error') assert.ok(app.status().accuracy < .95);
    if (mode === 'slow') assert.equal(app.status().accuracy, 1);
  }
});

test('Perfect rehearsal does not replace independent decoding, encoding and transfer', () => {
  for (const spell of [true, false]) {
    const oneWay = english.filter(q => q.ruleId === 'short-a' && (q.kind === 'spell') === spell);
    const engine = createEngine([byId.get('short-a')], oneWay);
    const done = finish(engine.session({ mode: 'quick', ruleId: 'short-a' }));
    assert.ok(done.length >= 6);
    assert.equal(engine.status('short-a').stage, 0);
  }
  const app = practice();
  for (let i = 0; i < 2; i++) {
    const round = app.quick();
    const { total } = round.progress();
    for (let n = 0; n < total; n++) {
      const q = round.current();
      round.answer(q.answer, 1000, { assisted: !!q.transfer });
    }
  }
  assert.ok(app.status().attempts >= 6 && app.status().accuracy === 1);
  assert.equal(app.status().stage, 0);
});

test('Exactly 95% correct at the target speed qualifies, 18/19 does not', () => {
  const app = practice();
  let session = app.quick();
  session.answer('?', 1000);
  for (let i = 0; app.status().attempts < 20 && i < 30; i++) {
    if (!session.current()) session = app.quick();
    session.answer(session.current().answer, 1000);
    if (app.status().attempts === 19) {
      assert.equal(app.status().accuracy, 18 / 19);
      assert.equal(app.status().stage, 0);
    }
  }
  assert.equal(app.status().accuracy, .95);
  assert.equal(app.status().stage, 1);
});

test('Retention requires separate 1, 3 and 7 day successes, even after repeated perfect scores', () => {
  const app = practice();
  finish(app.quick(), 2000);
  finish(app.quick(), 1000);
  assert.equal(app.status().stage, 1);
  const rates = app.engine.trend(['magic']).map(t => t.cpm);
  assert.deepEqual(rates, [30, 60]);
  for (const [i, days] of [1, 3, 7].entries()) {
    app.reload();
    app.advance(days * day - 1);
    assert.equal(app.status().mastered, false);
    assert.equal(app.check().current(), null);
    app.advance(1);
    assert.equal(app.status().due, true);
    assert.ok(finish(app.check()).length);
    assert.equal(app.status().stage, i + 2);
  }
  assert.equal(app.status().mastered, true);
});

test('A missed delayed check returns the rule to training', () => {
  const app = practice();
  finish(app.quick());
  app.advance(day);
  app.check().answer('?', 1000);
  assert.equal(app.status().stage, 0);
  assert.ok(app.engine.plan(en).includes('magic-e'));
});

test('Transfer sessions prefer unseen probes and never mix English with pinyin', () => {
  for (const track of [en, py]) {
    const app = practice();
    const round = () => finish(app.engine.session({ mode: 'transfer', groups: track }));
    const first = round();
    app.reload();
    const second = round();
    const probes = [...first, ...second];
    assert.ok(first.length && second.length);
    assert.ok(probes.every(q => q.transfer && track.includes(q.group)));
    assert.ok(distinct(probes.map(q => q.id)));
    if (track === en) assert.ok(probes.some(q => q.transfer === 'pseudo'));
  }
});
