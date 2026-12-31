import { levelFor } from './learning.js';

export const layers = ['草地层', '岩石层', '铁矿层', '金矿层', '钻石层', '水晶核心'];
const picks = ['木镐', '石镐', '铁镐', '金镐', '钻石镐', '水晶镐'];
const milestones = [0, 100, 350, 900, 1800, 3600];
export const names = {
  placement: '摸底挑战', daily: '每日挑战', mistakes: '错题再练', boss: '守卫挑战',
  transfer: '新题挑战', contrast: '对比练习',
};

export function newRun() {
  return { hearts: 3, combo: 0, gain: 0, correct: 0, times: [], keys: 0, hits: 0, typingMs: 0 };
}

export function reward(run, state, result, boss) {
  const { ms, correct, keys, hits, assisted } = result;
  run.times.push(ms);
  if (keys) {
    run.keys += keys;
    run.hits += hits;
    run.typingMs += ms;
  }
  if (!correct) {
    run.hearts = Math.max(0, run.hearts - 1);
    run.combo = 0;
    return;
  }
  run.correct++;
  const fast = !assisted && ms < state.settings.targetMs;
  run.combo = fast ? run.combo + 1 : 0;
  const earned = (fast ? 5 : 2) + Math.min(5, Math.floor(run.combo / 3)) + (fast && boss ? 3 : 0);
  state.quest.xp += earned;
  run.gain += earned;
}

export function report(run, round) {
  const sorted = run.times.slice().sort((a, b) => a - b);
  const count = sorted.length, mid = Math.floor(count / 2);
  const median = count % 2 ? sorted[mid] : (sorted[mid] + sorted[mid - 1]) / 2;
  const minutes = run.times.reduce((sum, ms) => sum + ms, 0) / 60000;
  return {
    date: Date.now(), mode: round.mode, kind: round.kind, count, correct: run.correct, median,
    cpm: run.correct / minutes, minutes, keys: run.keys, keyHits: run.hits, typingMinutes: run.typingMs / 60000,
  };
}

export function questView(pack, state, round, run, item) {
  const { groups, items } = state.progress;
  const { xp } = state.quest;
  const rank = milestones.filter(n => xp >= n).length;
  const goal = milestones[rank], start = milestones[rank - 1];
  const boss = round.kind === 'boss';
  const level = boss ? round.level : levelFor(pack, state);
  const mastered = pack.items.filter(i => items[i.id]?.mastered).length;
  const mined = pack.groups.filter(g => groups[g.id]?.mastered).length;
  const onLevel = pack.groups.filter(g => g.level === level);
  const progress = onLevel.filter(g => groups[g.id]?.mastered || groups[g.id]?.known).length /
    Math.max(1, onLevel.length);
  const letters = round.byGroup.get(item?.group)?.focus ?? [];
  return {
    rank, goal, tool: picks[rank - 1], fraction: goal ? (xp - start) / (goal - start) : 1,
    level, progress, mastered, mined, totalGroups: pack.groups.length, combo: run.combo, boss, letters,
  };
}
