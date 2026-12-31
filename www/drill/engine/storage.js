import { createProgress } from './learning.js';
import { validatePack } from './packs.js';
import { createStars, prizes, unlocked } from './stars.js';

const version = 1;
const key = pack => `lucca.drill.v${version}.${pack.id}`;

export function createState(pack) {
  return {
    progress: createProgress(),
    settings: { length: 30, targetMs: pack.targetMs, sound: true },
    overrides: { groups: {}, items: {}, custom: [] },
    quest: { xp: 0 },
    stars: createStars(),
    history: [],
  };
}

export function applyOverrides(pack, state) {
  return { ...pack, items: pack.items.concat(state.overrides.custom) };
}

function encode(pack, state, indent) {
  const { progress, settings, overrides, quest, stars, history } = state;
  return JSON.stringify({
    version, pack: pack.id, progress, settings, overrides, quest, stars, history: history.slice(-100),
  }, null, indent);
}

export function exportState(pack, state) {
  return encode(pack, state, 2);
}

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const number = value => Number.isFinite(value) && value >= 0;
const count = value => Number.isSafeInteger(value) && value >= 0;
const bool = value => typeof value === 'boolean';
const id = value => typeof value === 'string' &&
  /^[a-z0-9_-]{1,64}$/.test(value) && !(value in Object.prototype) && value !== 'prototype';
const table = (map, valid) => object(map) &&
  Object.entries(map).every(([key, value]) => id(key) && valid(value));

// A record may be partial (e.g. a placement probe before the first answer).
const fields = {
  attempts: count, correct: count, errors: count, streak: count, fastStreak: count,
  ms: number, due: number, box: value => count(value) && value <= 4,
  history: value => typeof value === 'string' && /^[01]{0,20}$/.test(value),
  mastered: bool, weak: bool, known: bool, read: bool, matched: bool, firstFast: bool,
  retryAt: count, retryMode: id, placedAt: number, probe: id, placedWeak: bool,
};
const validRecord = record => object(record) && Object.entries(record)
  .every(([name, value]) => Object.hasOwn(fields, name) && fields[name](value));

const rating = n => count(n) && n >= 1 && n <= 3;

function validStars(stars) {
  if (!object(stars) || !count(stars.total) || !object(stars.days) ||
      !object(stars.best) || !object(stars.equipped)) return false;
  let total = 0;
  for (const [key, n] of Object.entries(stars.days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !count(n)) return false;
    const date = new Date(key);
    if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== key) return false;
    total += n;
  }
  const gear = prizes.filter(p => p.kind === 'gear');
  return total === stars.total && Object.keys(stars.equipped).length === gear.length &&
    gear.every(p => bool(stars.equipped[p.id]) && (!stars.equipped[p.id] || unlocked(stars, p))) &&
    Object.entries(stars.best).every(([key, n]) => rating(n) &&
      (/^layer_[0-5]$/.test(key) || (key.startsWith('group_') && id(key.slice(6))) ||
        prizes.some(p => p.kind === 'island' && p.id === key && unlocked(stars, p))));
}

function validRound(round) {
  return object(round) && count(round.date) && id(round.mode) && id(round.kind) &&
    count(round.count) && count(round.correct) && round.correct <= round.count &&
    (!('stars' in round) || (count(round.stars) && round.stars <= 3 * round.correct)) &&
    (!('rating' in round) || rating(round.rating)) &&
    number(round.median) && number(round.cpm) && number(round.minutes);
}

// Earlier v1 saves always included the tone switch. Keep the same storage key
// so pending reviews, placement and custom questions survive the transition.
function migrateLegacy(pack, { settings, overrides, progress, history }) {
  delete settings.tone;
  function equivalent(mode) {
    if (mode === 'mixed') return mode;
    if (mode === 'oral') mode = 'read';
    else if (mode === 'choice' && pack.modes.includes('listen')) mode = 'listen';
    else if (mode === 'type' || mode === 'tiles') mode = pack.modes.includes('choice') ? 'choice' : 'listen';
    return pack.modes.includes(mode) ? mode : pack.modes[0];
  }
  for (const item of overrides.custom) {
    delete item.keys;
    delete item.numbered;
    delete item.tiles;
  }
  for (const records of [progress.items, progress.groups]) {
    for (const stat of Object.values(records)) {
      if ('typed' in stat) stat.matched = stat.typed;
      delete stat.typed;
      if (id(stat.retryMode)) stat.retryMode = equivalent(stat.retryMode);
    }
  }
  for (const round of history) {
    round.mode = equivalent(round.mode);
    delete round.keys;
    delete round.keyHits;
    delete round.typingMinutes;
  }
}

// Keep the original id and progress if a parent commits a custom item to the pack.
function sameItem(a, b) {
  return a === b || (a && b && typeof a === 'object' && typeof b === 'object' &&
    Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every(k => Object.hasOwn(b, k) && sameItem(a[k], b[k])));
}

export function importState(pack, json) {
  let data;
  try {
    data = JSON.parse(json, (name, value) => {
      if (name in Object.prototype || name === 'prototype') throw new Error();
      return value;
    });
  } catch {
    throw new Error('请使用导出的 JSON 进度文件');
  }
  if (data?.version !== version) throw new Error('进度文件版本不支持');
  if (data.pack !== pack.id) throw new Error(`请导入「${pack.name}」的进度`);
  const { settings, overrides, progress, quest, history, stars = createStars() } = data;
  if (!validStars(stars)) throw new Error('星星记录有误');
  if (!object(settings) || !count(settings.length) || settings.length < 1 || settings.length > 100 ||
      !count(settings.targetMs) || settings.targetMs < 100 || settings.targetMs > 60000 ||
      !bool(settings.sound) || ('tone' in settings && !bool(settings.tone))) throw new Error('练习设置有误');
  const flag = value => ['normal', 'skip', 'focus'].includes(value);
  if (!object(overrides) || !table(overrides.groups, flag) || !table(overrides.items, flag) ||
      !Array.isArray(overrides.custom) || !overrides.custom.every(object)) throw new Error('题目设置有误');
  if (!object(progress) || !count(progress.turn) || !object(quest) || !count(quest.xp) ||
      !Array.isArray(history) || !history.every(validRound)) throw new Error('练习记录有误');
  if ('tone' in settings) {
    if (!table(progress.items, object) || !table(progress.groups, object)) throw new Error('练习记录有误');
    migrateLegacy(pack, data);
  }
  if (!table(progress.items, validRecord) || !table(progress.groups, validRecord)) throw new Error('练习记录有误');
  if (overrides.custom.length) {
    const builtIn = new Map(pack.items.map(item => [item.id, item]));
    overrides.custom = overrides.custom.filter(item => !sameItem(builtIn.get(item?.id), item));
    const errors = validatePack(applyOverrides(pack, data));
    if (errors.length) throw new Error(`请检查自定义题目（${errors[0]}）`);
  }
  return { settings, overrides, progress, quest, stars, history: history.slice(-100) };
}

export function loadState(pack, storage) {
  try {
    const json = (storage ?? globalThis.localStorage).getItem(key(pack));
    if (json) return importState(pack, json);
  } catch { /* A blocked storage getter or corrupt record must not stop a run. */ }
  return createState(pack);
}

export function saveState(pack, state, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key(pack), encode(pack, state));
    return true;
  } catch {
    return false;
  }
}
