import { prizes, unlocked } from './stars.js';

// Store Leitner due dates as wall time (ms) and quick retries as answered turns.
// Reopening the page preserves the queue. Only answers earn review credit.
const DAY = 86400000;
const INTERVAL = [0, 1, 3, 7, 14];

export function createProgress() {
  return { items: {}, groups: {}, turn: 0 };
}

function override(item, state) {
  return state.overrides?.items?.[item.id] ?? state.overrides?.groups?.[item.group];
}

export function isSkipped(item, state, ignoreKnown = false) {
  const flag = override(item, state);
  if (state.progress.items[item.id]?.weak) return false; // missed spot check
  return flag ? flag === 'skip' : !ignoreKnown && !!state.progress.groups[item.group]?.known;
}

export function weakItems(pack, state) {
  return pack.items.filter(item => state.progress.items[item.id]?.weak);
}

function fluent(stat) {
  return stat?.box === 4 && !!stat.history && stat.history.replaceAll('0', '').length / stat.history.length >= .95;
}

function groupReady(pack, stat) {
  const twoWay = pack.modes?.includes('read') && pack.modes.includes('choice');
  return fluent(stat) && (!twoWay || (stat.read && stat.matched));
}

export function levelFor(pack, state) {
  const { items, groups } = state.progress;
  let level = 5;
  for (const group of pack.groups) {
    // Skipping can open the next layer, but only actual mastery earns the ore.
    const active = pack.items.filter(i => i.group === group.id && !isSkipped(i, state));
    if (active.length && (!groupReady(pack, groups[group.id]) || active.some(i => !items[i.id]?.mastered)))
      level = Math.min(level, group.level);
  }
  return level;
}

function placementGroups(pack, state, { now, group, force }) {
  return pack.groups.filter(g => {
    if (group && g.id !== group) return false;
    const result = state.progress.groups[g.id];
    if (!force && !group && !result?.probe && result?.placedAt != null && now < result.placedAt + 30 * DAY)
      return false;
    return pack.items.some(i => i.group === g.id && !i.transfer &&
      (force || group || override(i, state) !== 'skip'));
  });
}

export function needsPlacement(pack, state, now = Date.now()) {
  return placementGroups(pack, state, { now }).length > 0;
}

export function beginRound(pack, state, {
  kind = 'daily', mode = 'mixed', now = Date.now(), random = Math.random, group, force = false, island,
} = {}) {
  const pool = pack.items.filter(item => !group || item.group === group);
  const current = levelFor(pack, state);
  const level = pack.groups.find(g => g.id === group)?.level ??
    (kind === 'boss' && current === 5 ? Math.max(...pack.groups.map(g => g.level)) : current);
  const round = {
    pack, state, kind, mode, random, level, pool, count: 0, length: state.settings?.length ?? 30,
    recent: [], seenRetries: new Set(), byGroup: new Map(pack.groups.map(g => [g.id, g])),
  };
  if (kind === 'placement') {
    round.probed = new Set();
    round.pending = placementGroups(pack, state, { now, group, force }).map(g => ({
      first: force || group ? undefined : state.progress.groups[g.id]?.probe,
      items: pool.filter(i => i.group === g.id && !i.transfer &&
        (force || group || override(i, state) !== 'skip')),
    }));
    round.length = probesRemaining(round);
  } else if (kind === 'transfer') {
    round.pool = pool.filter(i => i.transfer && !state.progress.items[i.id]?.attempts &&
      override(i, state) !== 'skip');
    round.length = Math.min(10, round.length, round.pool.length);
  } else if (kind === 'boss') {
    round.pool = pool.filter(i => round.byGroup.get(i.group).level === level);
    round.length = Math.min(10, round.length);
  } else if (kind === 'island') {
    const prize = prizes.find(p => p.kind === 'island' && p.id === island);
    if (!prize || !unlocked(state.stars, prize)) throw new Error('小岛还未解锁');
    round.island = prize;
    round.pool = pool.filter(i => round.byGroup.get(i.group).level <= level);
    round.length = Math.min(prize.length, round.length);
  }
  // A deliberate practice request still works after passing the diagnostic.
  // Manual skip flags remain in effect even then.
  const explicit = kind === 'boss' || kind === 'contrast' || kind === 'island' || pack.modes?.includes(mode);
  round.ignoreKnown = !!group || kind === 'transfer' || (explicit &&
    !round.pool.some(i => !i.transfer && !isSkipped(i, state)));
  return round;
}

function probesRemaining(round) {
  return round.pending.reduce((sum, probe) => sum + (probe.first ? 1 : 2), 0);
}

function sample(list, random) {
  return list[Math.floor(random() * list.length)];
}

// One easy probe, then a harder example from a different focus where possible.
// A miss on either routes the group directly into practice.
function probeItem(round) {
  const probe = round.pending[0];
  if (!probe) return null;
  const first = probe.items.find(i => i.id === probe.first);
  let choices = probe.items;
  round.probe = first ? 2 : 1;
  if (first && choices.length > 1) {
    const contrasts = choices.filter(i => i.tags[0] !== first.tags[0]);
    choices = contrasts.length ? contrasts : choices.filter(i => i !== first);
  }
  const difficulty = (first ? Math.max : Math.min)(...choices.map(i => i.difficulty));
  return sample(choices.filter(i => i.difficulty === difficulty), round.random);
}

function weight(item, state) {
  if (state.progress.items[item.id]?.mastered) return 1;
  const focus = override(item, state) === 'focus';
  return (focus ? 4 : 1) * (state.progress.groups[item.group]?.placedWeak ? 2 : 1);
}

function weighted(items, round) {
  const weights = items.map(item => weight(item, round.state));
  let n = round.random() * weights.reduce((a, b) => a + b, 0);
  return items.find((_, i) => (n -= weights[i]) < 0) ?? items.at(-1);
}

// Interleave only after each side has been answered fluently on its own.
// In an explicitly requested contrast round pairs can also be previewed.
function partner(pool, round) {
  const { kind, paired, recent, state, random } = round;
  const last = recent.at(-1);
  const learned = i => state.progress.items[i.id]?.fastStreak >= 3;
  if (!last || paired || (kind !== 'contrast' && (!learned(last) || random() >= .2))) return;
  const peers = pool.filter(i => i.group === last.group && i.tags[0] !== last.tags[0] &&
    (kind === 'contrast' || learned(i)));
  if (!peers.length) return;
  const pairedTags = peers.filter(i => last.tags[1] && i.tags[1] === last.tags[1]);
  const matches = pairedTags.length ? pairedTags : peers;
  // Prefer minimal pairs that differ only in the pack's tagged grapheme.
  const rest = i => i.answer.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '')
    .normalize('NFC').replace(i.tags[0], '');
  const close = matches.filter(i => rest(i) === rest(last));
  return weighted(close.length ? close : matches, round);
}

function mix(pool, round, now) {
  const { state, level, byGroup, random } = round;
  const weak = [], due = [], fresh = [], future = [];
  let nextLayer = 5;
  for (const item of pool) {
    const stat = state.progress.items[item.id];
    const depth = byGroup.get(item.group).level;
    if (stat?.weak || (stat?.attempts && !stat.box)) weak.push(item);
    else if (stat?.attempts && now >= stat.due) due.push(item);
    else if (!stat?.attempts) {
      if (depth <= level || override(item, state) === 'focus') fresh.push(item);
      else {
        future.push(item);
        nextLayer = Math.min(nextLayer, depth);
      }
    }
  }
  // Practice can move on while earlier groups wait for a delayed check.
  // Their ore is still locked until the check actually succeeds.
  if (!fresh.length) fresh.push(...future.filter(i => byGroup.get(i.group).level === nextLayer));
  const roll = random();
  const target = roll < .6 ? weak : roll < .9 ? due : fresh;
  const layer = pool.filter(i => byGroup.get(i.group).level <= level);
  return weighted([target, weak, due, fresh, layer, pool].find(c => c.length), round);
}

function eligible(round) {
  const { kind, state, pool } = round;
  const { items } = state.progress;
  if (kind === 'mistakes') return pool.filter(i => items[i.id]?.weak);
  if (kind === 'transfer') return pool.filter(i => !items[i.id]?.attempts || items[i.id]?.weak);
  // Reserve first exposure for a transfer test, explicit or after core mastery.
  const learning = new Set(pool.filter(i => !i.transfer && !items[i.id]?.mastered &&
    !isSkipped(i, state, round.ignoreKnown)).map(i => i.group));
  return pool.filter(i => !i.transfer || items[i.id]?.attempts ||
    (kind === 'daily' && !learning.has(i.group) && !isSkipped(i, state, round.ignoreKnown)));
}

function retry(round, item) {
  round.retry = true;
  round.retryMode = round.state.progress.items[item.id].retryMode;
  return item;
}

export function nextItem(round, now = Date.now()) {
  if (round.count >= round.length) return null;
  const { state, kind, random, recent } = round;
  const { items, turn } = state.progress;
  round.probe = 0;
  round.retry = false;
  round.retryMode = undefined;
  const pool = eligible(round);
  // Keep diagnostics and transfer tests brief. Their first retry fits here
  // when possible, and further recovery continues in ordinary practice.
  const waiting = pool.filter(i => items[i.id]?.weak && items[i.id].retryAt != null &&
    (kind !== 'placement' || round.probed.has(i.id)) &&
    (!['placement', 'transfer'].includes(kind) || !round.seenRetries.has(i.id)))
    .sort((a, b) => items[a.id].retryAt - items[b.id].retryAt);
  // Older deferred retries can fill gaps, but cannot push back a newly missed card.
  const dueNow = waiting.find(i => items[i.id].retryAt === turn);
  if (dueNow) return retry(round, dueNow);
  if (waiting.length && items[waiting[0].id].retryAt < turn) return retry(round, waiting[0]);
  if (kind === 'placement') return probeItem(round);

  const active = [], skipped = [];
  for (const item of pool) (isSkipped(item, state, round.ignoreKnown) ? skipped : active).push(item);
  if (kind === 'daily' && round.mode === 'mixed' && round.count &&
      (active.length <= 10 || active.every(i => items[i.id]?.mastered)) &&
      active.every(i => items[i.id]?.box && items[i.id].due > now)) return null;
  // When everything is already known, give a single retention check.
  if (skipped.length && ((!active.length && !round.count) || (active.length && random() < .025)))
    return sample(skipped, random);
  const ready = active.filter(i => !waiting.includes(i) &&
    (kind !== 'transfer' || !items[i.id]?.attempts));
  if (!ready.length) {
    if (!waiting.length) return null;
    // In a very small bank a skipped check can provide the only possible spacer.
    return skipped.length ? sample(skipped, random) : retry(round, waiting[0]);
  }
  const spaced = ready.filter(i => !recent.includes(i));
  const choices = spaced.length ? spaced : ready;
  const pair = partner(choices, round);
  round.paired = !!pair;
  if (pair) return pair;
  return kind === 'daily' ? mix(choices, round, now) : weighted(choices, round);
}

function advance(previous, { correct, ms, fast, mode, now }) {
  const stat = {
    attempts: 0, correct: 0, errors: 0, streak: 0, fastStreak: 0, box: 0, due: 0,
    history: '', weak: false, known: false, read: false, matched: false, ...previous,
  };
  stat.attempts++;
  stat.correct += Number(correct);
  stat.errors += Number(!correct);
  stat.streak = correct ? stat.streak + 1 : 0;
  stat.fastStreak = fast ? stat.fastStreak + 1 : 0;
  stat.history = (stat.history + Number(correct)).slice(-20);
  stat.ms = ms;
  if (!fast) {
    stat.box = 0;
    stat.due = now;
    stat.known = false;
    stat.weak = true;
  } else {
    if (mode === 'read') stat.read = true;
    if (mode === 'choice' || mode === 'contrast') stat.matched = true;
    if (stat.fastStreak >= 3) {
      stat.weak = false;
      // Early practice never earns a delayed check or postpones the next one.
      if (!stat.box || now >= stat.due) {
        stat.box = Math.min(4, stat.box + 1);
        stat.due = now + INTERVAL[stat.box] * DAY;
      }
    }
  }
  stat.mastered = fluent(stat);
  if (stat.box === 4 && !stat.mastered) stat.due = now;
  return stat;
}

function reserveRetry(progress, stat, mode, random) {
  // Reserve a free slot so a second nearby miss cannot displace the first.
  const taken = new Set(Object.values(progress.items).filter(i => i !== stat).map(i => i.retryAt));
  const slots = [2, 3, 4].map(gap => progress.turn + gap).filter(t => !taken.has(t));
  stat.retryAt = sample(slots, random) ?? progress.turn + 4;
  if (mode) stat.retryMode = mode;
}

export function independentFast({ correct, ms, assisted }, targetMs) {
  return !!correct && !assisted && ms < targetMs;
}

export function record(round, item, { correct, ms, assisted = false, now = Date.now(), mode = round.mode }) {
  const { pack, state, kind } = round;
  const { progress } = state;
  const fast = independentFast({ correct, ms, assisted }, state.settings?.targetMs ?? pack.targetMs);
  const answer = { correct: !!correct, ms, now, mode, fast };
  const stat = progress.items[item.id] = advance(progress.items[item.id], answer);
  const group = progress.groups[item.group] = advance(progress.groups[item.group], answer);
  progress.turn++;
  round.count++;
  round.recent = [...round.recent.slice(-1), item];
  if (item.transfer && stat.attempts === 1) stat.firstFast = fast;
  if (round.retry) round.seenRetries.add(item.id);
  if (stat.weak) reserveRetry(progress, stat, mode, round.random);
  else {
    delete stat.retryAt;
    delete stat.retryMode;
  }
  if (kind === 'placement' && !round.retry) {
    round.probed.add(item.id);
    if (fast && round.probe === 1) {
      group.probe = round.pending[0].first = item.id;
    } else {
      round.pending.shift();
      group.placedAt = now;
      group.placedWeak = !fast;
      group.known = fast;
      delete group.probe;
    }
  }
  if (kind === 'placement') round.length = round.count + probesRemaining(round);
  const siblings = pack.items.filter(i => i.group === item.group);
  group.weak ||= siblings.some(i => progress.items[i.id]?.weak);
  group.mastered = groupReady(pack, group) &&
    siblings.every(i => progress.items[i.id]?.mastered);
  if (group.mastered) group.placedWeak = false;
  return stat;
}
