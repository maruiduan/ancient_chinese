import { createProgress } from './learning.js';
import { validatePack } from './packs.js';

const version = 1;
const key = pack => `lucca.drill.v${version}.${pack.id}`;

export function createState(pack) {
  return {
    progress: createProgress(),
    settings: { length: 30, targetMs: pack.targetMs, tone: false, sound: true },
    overrides: { groups: {}, items: {}, custom: [] },
    quest: { xp: 0 },
    history: [],
  };
}

export function applyOverrides(pack, state) {
  return { ...pack, items: pack.items.concat(state.overrides.custom) };
}

function encode(pack, state, indent) {
  const { progress, settings, overrides, quest, history } = state;
  return JSON.stringify({
    version, pack: pack.id, progress, settings, overrides, quest, history: history.slice(-100),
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
  mastered: bool, weak: bool, known: bool, read: bool, typed: bool, firstFast: bool,
  retryAt: count, retryMode: id, placedAt: number, probe: id, placedWeak: bool,
};
const validRecord = record => object(record) && Object.entries(record)
  .every(([name, value]) => Object.hasOwn(fields, name) && fields[name](value));

function validRound(round) {
  return object(round) && count(round.date) && id(round.mode) && id(round.kind) &&
    count(round.count) && count(round.correct) && round.correct <= round.count &&
    count(round.keys) && count(round.keyHits) && round.keyHits <= round.keys &&
    number(round.median) && number(round.cpm) && number(round.minutes) &&
    (round.typingMinutes === undefined || number(round.typingMinutes));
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
  const { settings, overrides, progress, quest, history } = data;
  if (!object(settings) || !count(settings.length) || settings.length < 1 || settings.length > 100 ||
      !count(settings.targetMs) || settings.targetMs < 100 || settings.targetMs > 60000 ||
      !bool(settings.tone) || !bool(settings.sound)) throw new Error('练习设置有误');
  const flag = value => ['normal', 'skip', 'focus'].includes(value);
  if (!object(overrides) || !table(overrides.groups, flag) || !table(overrides.items, flag) ||
      !Array.isArray(overrides.custom)) throw new Error('题目设置有误');
  if (overrides.custom.length) {
    const builtIn = new Map(pack.items.map(item => [item.id, item]));
    overrides.custom = overrides.custom.filter(item => !sameItem(builtIn.get(item?.id), item));
    const errors = validatePack(applyOverrides(pack, data));
    if (errors.length) throw new Error(`请检查自定义题目（${errors[0]}）`);
  }
  if (!object(progress) || !count(progress.turn) || !table(progress.items, validRecord) ||
      !table(progress.groups, validRecord) || !object(quest) || !count(quest.xp) ||
      !Array.isArray(history) || !history.every(validRound)) throw new Error('练习记录有误');
  return { settings, overrides, progress, quest, history: history.slice(-100) };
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
