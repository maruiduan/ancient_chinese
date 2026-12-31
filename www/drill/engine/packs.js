import { registry } from '../packs/registry.js';
export { registry };

const modes = ['read', 'type', 'listen', 'choice', 'tiles', 'contrast', 'oral'];
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value, max = 48) => typeof value === 'string' && value.trim() === value &&
  value.length > 0 && [...value].length <= max && !/[\x00-\x1f]/.test(value);
const validId = value => typeof value === 'string' && /^[a-z0-9_-]{1,64}$/.test(value) &&
  !['__proto__', 'prototype', 'constructor'].includes(value);
const keys = value => typeof value === 'string' && /^[a-z0-9]{1,48}$/.test(value);
const range = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const strings = (values, min, max) => Array.isArray(values) && range(values.length, min, max) &&
  new Set(values).size === values.length && values.every(value => text(value));
const localAudio = /^(?:\.{0,2}\/)?(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*\.(?:mp3|ogg|wav|m4a|webm)$/;

// Mirror packs/schema.json in a synchronous validator for both fetched data and
// browser edits. References, answer collisions and tile joins need semantic checks.
export function validatePack(pack) {
  const errors = [];
  function check(ok, message) {
    if (!ok && errors.length < 12) errors.push(message);
    return ok;
  }
  function fields(value, path, allowed) {
    if (!check(record(value), path + ' 应为对象')) return false;
    for (const key of Object.keys(value)) check(allowed.includes(key), path + ' 多余字段 ' + key);
    return true;
  }
  if (!fields(pack, '题包', ['id', 'name', 'lang', 'targetMs', 'modes', 'labels', 'keyMap', 'groups', 'items'])) return errors;
  check(validId(pack.id), '题包 id 无效');
  check(text(pack.name), '题包名称无效');
  check(text(pack.lang) && /^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(pack.lang), 'lang 无效');
  check(range(pack.targetMs, 500, 30000), 'targetMs 应在 500–30000 之间');
  check(strings(pack.modes, 1, modes.length) && pack.modes.every(m => modes.includes(m)), 'modes 无效');
  if ('labels' in pack && fields(pack.labels, 'labels', modes)) {
    check(Object.values(pack.labels).every(value => text(value)), '模式提示无效');
  }
  if ('keyMap' in pack && !check(record(pack.keyMap) && Object.entries(pack.keyMap).every(([letter, key]) =>
    text(letter, 1) && keys(key) && key.length === 1), '键位映射无效')) return errors;
  if (!check(Array.isArray(pack.groups) && pack.groups.length, '请添加分组') ||
      !check(Array.isArray(pack.items) && pack.items.length, '请添加题目')) return errors;

  const groups = new Set(), used = new Set(), ids = new Set();
  pack.groups.forEach((group, i) => {
    const path = 'groups[' + i + ']';
    if (!fields(group, path, ['id', 'name', 'level', 'focus'])) return;
    check(validId(group.id) && !groups.has(group.id), path + ' id 无效或重复');
    groups.add(group.id);
    check(text(group.name), path + ' 名称无效');
    check(range(group.level, 0, 4), path + ' level 应在 0–4 之间');
    check(strings(group.focus, 1, 24), path + ' focus 无效');
  });
  pack.items.forEach((item, i) => {
    const path = 'items[' + i + ']';
    if (!fields(item, path, ['id', 'group', 'difficulty', 'tags', 'prompt', 'answer',
      'keys', 'numbered', 'tiles', 'decoys', 'choices', 'transfer'])) return;
    check(validId(item.id) && !ids.has(item.id), path + ' id 无效或重复');
    ids.add(item.id);
    check(validId(item.group) && groups.has(item.group), path + ' 分组无效');
    check(range(item.difficulty, 1, 5), path + ' difficulty 应在 1–5 之间');
    check(strings(item.tags, 1, 24), path + ' tags 无效');
    if ('transfer' in item) check(['unseen', 'pseudo'].includes(item.transfer), path + ' transfer 无效');
    else used.add(item.group);
    const { prompt } = item;
    if (fields(prompt, path + '.prompt', ['text', 'context', 'audio', 'speech'])) {
      check(text(prompt.text), path + ' 题面无效');
      for (const key of ['context', 'speech']) {
        if (key in prompt) check(text(prompt[key], 120), path + ' ' + key + ' 无效');
      }
      if ('audio' in prompt) check(text(prompt.audio, 256) && localAudio.test(prompt.audio), path + ' 录音路径无效');
      check(strings(item.choices, 3, 3) && !item.choices.includes(prompt.text), path + ' 需要 3 个不同的题面干扰项');
    }
    check(text(item.answer), path + ' 答案无效');
    check(strings(item.decoys, 3, 3) && !item.decoys.includes(item.answer), path + ' 需要 3 个不同的答案干扰项');
    check(keys(item.keys) && (!('numbered' in item) || keys(item.numbered)), path + ' 按键无效');
    if (check(Array.isArray(item.tiles) && range(item.tiles.length, 1, 48) &&
        item.tiles.every(row => strings(row, 2, 5)), path + ' 每排需 2–5 个不同的拼块')) {
      const joined = item.tiles.map(row => row[0]).join('');
      const typed = [...joined].map(ch => pack.keyMap?.[ch] ?? ch).join('');
      check(joined === item.answer || typed === item.keys || typed === item.numbered,
        path + ' 各排首块连起来应与答案一致');
    }
  });
  for (const id of groups) if (validId(id)) check(used.has(id), id + ' 分组缺少常规题');
  return errors;
}

export async function loadPack(id, entries = registry, fetcher = globalThis.fetch) {
  if (!validId(id) || !entries.some(entry => entry.id === id)) throw new Error('未知题包');
  const url = new URL('../packs/' + id + '.json', import.meta.url);
  const response = await fetcher(url.href);
  if (!response.ok) throw new Error('无法读取题包 ' + id);
  const pack = await response.json();
  const errors = validatePack(pack);
  if (errors.length) throw new Error(errors.join(' · '));
  if (pack.id !== id) throw new Error('题包 id 与文件名不一致');
  return pack;
}
