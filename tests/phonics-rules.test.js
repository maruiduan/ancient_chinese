import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { groups, rules, items } from '../www/phonics-rules/curriculum.js';
import { matchesEnglish } from '../www/phonics-rules/english.js';
import { createEngine, limitFor } from '../www/phonics-rules/engine.js';
import { createStars, levels, outfits, stickers, streak } from '../www/phonics-rules/stars.js';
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
const page = new URL('../www/phonics-rules/', import.meta.url);

test('No page template, dialog or lesson contains a text field, keyboard or typing instructions', () => {
  for (const file of readdirSync(page, { recursive: true })) {
    if (!/\.(html|js|css)$/.test(file)) continue;
    const source = readFileSync(new URL(file, page), 'utf8');
    assert.doesNotMatch(source, /(?:<\s*|createElement\(\s*['"])(?:input|textarea|kbd)\b|contenteditable|textbox/i, file);
    assert.doesNotMatch(source, /qwerty|asdfgh|zxcvbn|keyboard|backspace|key(?:down|press|up)|aria-keyshortcuts|data-key\b|ex-(?:board|writing)/i, file);
    assert.doesNotMatch(source, /键盘|输入|打字|打出|打拼音|听写|听音拼词|拼出单词|按键/, file);
  }
});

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
    assert.ok(bank.some(q => q.kind === 'match'), r.id + ' form recognition');
    assert.ok(bank.some(q => q.kind !== 'match'), r.id + ' decoding');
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
    assert.ok(english.some(q => q.group === 'heart' && q.kind === 'match' && q.answer === word), word);
  }
});

test('The JSON export includes every graded prompt, with unique IDs and distinct choices', () => {
  const file = new URL('packs/phonics-rules.json', page);
  const pack = JSON.parse(readFileSync(file, 'utf8'));
  assert.ok(english.length >= 400);
  assert.ok(distinct(items.map(q => q.id)));
  assert.equal(pack.length, items.length);
  assert.deepEqual(new Set(english.map(q => q.kind)), new Set(['match', 'pick', 'sort', 'odd']));
  assert.deepEqual(new Set(chinese.map(q => q.kind)), new Set(['match', 'pick', 'sort']));
  for (const [i, q] of items.entries()) {
    assert.deepEqual(pack[i], JSON.parse(JSON.stringify(q)), q.id);
    assert.equal(byId.get(q.ruleId)?.group, q.group, q.id);
    for (const key of ['id', 'group', 'ruleId', 'kind', 'prompt', 'answer', 'audioText']) {
      assert.ok(q[key]?.trim(), q.id + ' ' + key);
    }
    assert.ok(!('showWord' in q), q.id);
    assert.ok(Array.isArray(q.decoys) && q.decoys.length > 0, q.id);
    if (q.kind === 'match' || q.cue === 'pinyin') assert.ok([2, 3].includes(q.decoys.length), q.id);
    const options = [q.answer, ...q.decoys].map(value => value.trim().normalize().toLowerCase());
    assert.ok(options.every(Boolean) && distinct(options), q.id);
  }
});

test('English word spellings fit their tagged rules, including transfer and exception choices', () => {
  for (const q of english) {
    const word = q.kind === 'odd' ? q.answer : q.word;
    assert.match(word, /^[a-z]+$/, q.id);
    assert.ok(matchesEnglish(q.ruleId, word), q.id + ' ' + word);
    if (q.kind === 'match') {
      assert.equal(q.cue, 'audio', q.id);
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

test('English audio choices contrast short vowels, silent e and similar initial sounds', () => {
  for (const [word, ...decoys] of [['bed', 'bid', 'bad'], ['cape', 'cap'], ['ship', 'chip']]) {
    assert.ok(english.some(q => q.kind === 'match' && q.answer === word &&
      decoys.every(decoy => q.decoys.includes(decoy))), word);
  }
});

test('English demos, listening prompts and real sound models have a local speech fallback', () => {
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

test('Pinyin tags, recognition choices, tone placement and recorded syllables agree', () => {
  const { split, mark, WHOLE } = pinyin.LuccaPinyinRules;
  const recording = key => {
    assert.match(key, /^[a-z]+[1-4]$/);
    const url = audio.LuccaPinyinAudio.url(key);
    assert.ok(url && statSync(new URL('../www' + url, import.meta.url)).size, key);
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
  const { mark } = pinyin.LuccaPinyinRules;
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

test('Transfer keeps unfamiliar English words, pseudo-words and syllables out of practice and demos', () => {
  const taught = new Set([...en.flatMap(examples).flatMap(x => [x.word, x.base]),
    ...english.filter(q => !q.transfer).flatMap(q => [q.word, q.answer, ...q.decoys])]);
  const probes = english.filter(q => q.transfer);
  assert.ok(distinct(probes.map(q => q.word)));
  assert.deepEqual(new Set(probes.map(q => q.transfer)), new Set(['pseudo', 'real']));
  for (const q of probes) {
    assert.ok(!taught.has(q.word), q.id + ' ' + q.word);
    if (q.transfer === 'pseudo') {
      assert.notEqual(q.kind, 'match', q.id);
      assert.match(q.word, /[aeiouy]/, q.id);
    }
  }
  const heard = new Set([...py.flatMap(examples).map(x => x.audioKey),
    ...chinese.filter(q => !q.transfer).flatMap(q => [q.audioKey, q.probeKey])]);
  const syllables = chinese.filter(q => q.transfer).map(q => q.audioKey);
  assert.ok(distinct(syllables));
  const decoys = new Set(chinese.filter(q => !q.transfer).flatMap(q => q.decoys));
  for (const key of syllables) {
    assert.ok(!heard.has(key), key);
    const marked = pinyin.LuccaPinyinRules.mark(key.slice(0, -1), Number(key.at(-1)));
    assert.ok(!decoys.has(marked), marked);
  }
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

function miss(session) {
  session.answer(session.current().decoys[0], 1000);
}

test('Placement applies the same five-second tap limit to English spellings and marked pinyin', () => {
  for (const q of items) assert.equal(limitFor(q), 5000, q.id);
  for (const group of ['magic', 'py-two']) {
    for (const ms of [5000, 5001]) {
      const { engine } = practice();
      const session = engine.session({ mode: 'placement', group });
      const first = session.current();
      session.answer(first.answer, 1000);
      const q = session.current();
      assert.equal(q.kind, 'match');
      const result = session.answer(q.answer, ms);
      assert.equal(result.correct, true);
      assert.equal(result.fast, ms === 5000);
      finish(session);
      assert.equal(engine.status(q.ruleId).known, ms === 5000);
    }
  }
});

test('All stations and districts have playable two-way exams and a path to initial proficiency', () => {
  for (const r of rules) {
    const app = practice();
    const questions = finish(app.quick(r.id));
    assert.ok(questions.every(q => q.ruleId === r.id), r.id);
    assert.ok(questions.some(q => q.kind === 'match') && questions.some(q => q.kind !== 'match'), r.id);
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
  assert.ok(fast.some(q => q.kind === 'match') && fast.some(q => q.kind !== 'match'));
  app.reload();
  assert.deepEqual(app.engine.needsPlacement(groups), ['magic', 'soft']);
  for (const group of ['magic', 'soft']) {
    const round = app.engine.session({ mode: 'placement', groups: [group] });
    const q = round.current();
    if (group === 'magic') round.answer(q.answer, limitFor(q) + 1);
    else miss(round);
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
    const result = session.answer(slow ? q.answer : q.decoys[0], slow ? limitFor(q) + 1 : 1000);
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
    miss(session);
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
  miss(round);
  miss(app.quick('py-start'));
  app.reload();
  assert.equal(app.engine.mistakes().length, 2);
  assert.deepEqual(app.engine.mistakes(en).map(x => x.id), [q.id]);
  const retry = app.engine.session({ mode: 'mistakes', groups: en });
  assert.deepEqual(finish(retry).map(x => x.id), [q.id]);
  assert.equal(app.engine.mistakes(en).length, 0);
  assert.equal(app.engine.mistakes(py).length, 1);
});

test('Saved mistakes, review dates and practice directions survive the switch to choices', () => {
  const due = Date.UTC(2026, 11, 31);
  const state = {
    cards: {
      'short-e-spell-bed': { turn: 3, miss: true },
      'heart-two-spell': { turn: 2, stage: 2, nextDue: due },
      'py-two-dots-lv4-spell': { turn: 1, miss: true },
    },
    skills: {
      'heart-oo': { stage: 2, nextDue: due, window: [{ correct: true, fast: true, spell: false, ms: 900 }] },
    },
    turn: 3,
  };
  const load = saved => createEngine(rules, items, saved, () => due);
  const engine = load(state);
  assert.deepEqual(engine.mistakes().map(q => q.id), ['short-e-match-bed', 'py-two-dots-lv4-match']);
  assert.equal(engine.mistakes(py)[0].answer, 'lǜ');
  assert.equal(engine.state.cards['heart-two-match'].nextDue, due);
  const restored = load(JSON.parse(JSON.stringify(engine.state)));
  assert.equal(restored.status('heart-oo').stage, 2);
  const check = restored.session({ mode: 'review', groups: ['heart'], dueOnly: true });
  assert.equal(check.current().kind, 'match');
  finish(check);
  assert.equal(restored.status('heart-oo').stage, 3);
  finish(restored.session({ mode: 'mistakes' }));
  assert.deepEqual(restored.mistakes(), []);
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
    round.answer(mode === 'error' ? q.decoys[0] : q.answer, mode === 'slow' ? limitFor(q) + 1 : 1000,
      { assisted: mode === 'assisted' });
    finish(round);
    assert.equal(app.status().stage, 0, mode);
    if (mode === 'error') assert.ok(app.status().accuracy < .95);
    if (mode === 'slow') assert.equal(app.status().accuracy, 1);
  }
});

test('Perfect rehearsal does not replace independent decoding, form recognition and transfer', () => {
  for (const match of [true, false]) {
    const oneWay = english.filter(q => q.ruleId === 'short-a' && (q.kind === 'match') === match);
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
  miss(session);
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
  miss(app.check());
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

test('Stars follow the engine clock and consecutive fast answers within one round', () => {
  for (const [mode, earned] of [['slow', 1], ['wrong', 0], ['assisted', 0]]) {
    const app = practice(), session = app.quick(), stars = createStars(), round = stars.round();
    const fast = () => round.answer(session.answer(session.current().answer, 5000));
    assert.deepEqual([fast().earned, fast().earned, fast().earned], [2, 2, 3]);
    const q = session.current();
    const result = session.answer(mode === 'wrong' ? q.decoys[0] : q.answer,
      mode === 'slow' ? 5001 : 1000, { assisted: mode === 'assisted' });
    const interrupted = round.answer(result);
    assert.equal(interrupted.earned, earned);
    assert.equal(interrupted.total, 7 + earned);
    assert.equal(interrupted.combo, 0);
    assert.equal(fast().earned, 2);
    assert.equal(fast().earned, 2);
    assert.equal(stars.round().answer({ correct: true, fast: true }).earned, 2);
    assert.equal(app.status().stage, 0);
  }
});

test('Finishing a round keeps the highest rating for each target without adding extra stars', () => {
  const stars = createStars(), keys = ['magic-e', 'magic'];
  for (const [correct, fast, rating] of [[4, 4, 2], [5, 5, 3], [3, 3, 1], [5, 4, 2]]) {
    const round = stars.round();
    for (let i = 0; i < 5; i++) round.answer({ correct: i < correct, fast: i < fast });
    const before = stars.state.total;
    const result = round.finish({ done: 5, correct, fast }, keys);
    assert.equal(result.rating, rating);
    assert.equal(stars.state.total, before);
    if (rating === 3) assert.equal(result.earned, 13);
  }
  const restored = createStars(JSON.parse(JSON.stringify(stars.state)));
  assert.deepEqual(restored.state.best, { 'magic-e': 3, magic: 3 });
});

test('Each reward unlocks once at its threshold and switching equipment never spends stars', () => {
  for (const item of [...levels, ...stickers, ...outfits]) {
    const stars = createStars({ total: item.cost - 1 }), round = stars.round();
    assert.equal(stars.level(item.id), undefined);
    stars.toggle(item.id);
    assert.deepEqual(stars.state.equipped, []);
    assert.deepEqual(round.answer({ correct: true, fast: false }).unlocked, [item.name]);
    const restored = createStars(JSON.parse(JSON.stringify(stars.state)));
    assert.deepEqual(restored.level(item.id), levels.includes(item) ? item : undefined);
    restored.toggle(item.id);
    const saved = createStars(JSON.parse(JSON.stringify(restored.state)));
    assert.deepEqual(saved.state.equipped, outfits.includes(item) ? [item.id] : []);
    saved.toggle(item.id);
    assert.deepEqual(saved.state.equipped, []);
    assert.equal(saved.state.total, item.cost);
    assert.deepEqual(saved.round().answer({ correct: true, fast: false }).unlocked, []);
  }
});

test('Goal celebrations and streaks use local dates, including across midnight in a round', () => {
  const now = new Date(2026, 11, 31, 23, 59);
  const stars = createStars({ total: 29, days: { '2026-12-31': 29 } }, () => now.getTime());
  const round = stars.round(), fast = () => round.answer({ correct: true, fast: true });
  assert.equal(fast().reached, true);
  assert.equal(fast().reached, false);
  now.setMinutes(60);
  assert.deepEqual(stars.summary(), { today: 0, goal: 30, total: 33 });
  assert.equal(streak(stars.state.days, now), 1);
  for (let i = 1; i <= 10; i++) assert.equal(fast().reached, i === 10);
  const saved = createStars(JSON.parse(JSON.stringify(stars.state)));
  assert.deepEqual(saved.state.days, { '2026-12-31': 33, '2027-01-01': 30 });
  assert.equal(streak(saved.state.days, now), 2);
  now.setDate(3);
  assert.equal(streak(saved.state.days, now), 0);
});

test('Every bonus level mixes six practice choices in one course and preserves mastery gates', () => {
  for (const level of levels) for (const course of ['en', 'py']) {
    const { engine } = practice();
    const groups = level[course];
    const deck = finish(engine.session({ mode: 'bonus', groups }));
    assert.equal(deck.length, 6);
    assert.ok(distinct(deck.map(q => q.id)));
    assert.deepEqual(new Set(deck.map(q => q.group)), new Set(groups));
    assert.ok(deck.every(q => !q.transfer && (course === 'en' ? en : py).includes(q.group)));
    assert.ok(deck.some(q => q.kind === 'match') && deck.some(q => q.kind !== 'match'));
    assert.ok(deck.every(q => engine.status(q.ruleId).stage === 0 && !engine.status(q.ruleId).known));
    assert.deepEqual(engine.needsPlacement(groups), groups);
  }
});
