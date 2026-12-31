import { independentFast, levelFor } from './learning.js';
import { credit, rating } from './stars.js';

export const layers = ['草地层', '岩石层', '铁矿层', '金矿层', '钻石层', '水晶核心'];
const picks = ['木镐', '石镐', '铁镐', '金镐', '钻石镐', '水晶镐'];
const milestones = [0, 100, 350, 900, 1800, 3600];
export const names = {
  placement: '摸底挑战', daily: '每日挑战', mistakes: '错题再练', boss: '守卫挑战',
  transfer: '新题挑战', contrast: '对比练习',
};

export function newRun() {
  return { combo: 0, gain: 0, stars: 0, correct: 0, fast: 0, times: [], groups: new Map() };
}

export function reward(run, state, result, boss, group) {
  const { ms, correct } = result;
  const fast = independentFast(result, state.settings.targetMs);
  run.times.push(ms);
  run.combo = fast ? run.combo + 1 : 0;
  const stars = !correct ? 0 : !fast ? 1 : run.combo >= 3 ? 3 : 2;
  run.stars += stars;
  run.correct += Number(correct);
  run.fast += Number(fast);
  if (group) {
    const score = run.groups.get(group) ?? { count: 0, correct: 0, fast: 0 };
    score.count++;
    score.correct += Number(correct);
    score.fast += Number(fast);
    run.groups.set(group, score);
  }
  if (correct) {
    const xp = (fast ? 5 : 2) + Math.min(5, Math.floor(run.combo / 3)) + (fast && boss ? 3 : 0);
    state.quest.xp += xp;
    run.gain += xp;
  }
  return credit(state.stars, stars);
}

export function report(run, round) {
  const sorted = run.times.slice().sort((a, b) => a - b);
  const count = sorted.length, mid = Math.floor(count / 2);
  const median = count % 2 ? sorted[mid] : (sorted[mid] + sorted[mid - 1]) / 2;
  const minutes = run.times.reduce((sum, ms) => sum + ms, 0) / 60000;
  return {
    date: Date.now(), mode: round.mode, kind: round.kind, count, correct: run.correct, median,
    cpm: run.correct / minutes, minutes, stars: run.stars, rating: rating({ count, correct: run.correct, fast: run.fast }),
  };
}

export function completeRound(run, round) {
  const { state, island, byGroup } = round;
  const result = report(run, round);
  const { best } = state.stars;
  const keep = (key, value) => { best[key] = Math.max(best[key] ?? 0, value); };
  const levels = new Map();
  for (const [id, score] of run.groups) {
    keep('group_' + id, rating(score));
    const level = byGroup.get(id).level;
    const total = levels.get(level) ?? { count: 0, correct: 0, fast: 0 };
    for (const key of Object.keys(total)) total[key] += score[key];
    levels.set(level, total);
  }
  for (const [level, total] of levels) keep('layer_' + level, rating(total));
  if (round.level === 5) keep('layer_5', result.rating);
  if (island) keep(island.id, result.rating);
  state.history = [...state.history.slice(-99), result];
  return result;
}

export function questView(pack, state, round, run, item) {
  const { groups, items } = state.progress;
  const { xp } = state.quest;
  const rank = milestones.filter(n => xp >= n).length;
  const goal = milestones[rank], start = milestones[rank - 1];
  const boss = round.kind === 'boss' || round.island?.id === 'rainbow';
  const level = boss ? round.level : levelFor(pack, state);
  const mastered = pack.items.filter(i => items[i.id]?.mastered).length;
  const mined = pack.groups.filter(g => groups[g.id]?.mastered).length;
  const onLevel = pack.groups.filter(g => g.level === level);
  const progress = onLevel.filter(g => groups[g.id]?.mastered || groups[g.id]?.known).length /
    Math.max(1, onLevel.length);
  const letters = round.byGroup.get(item?.group)?.focus ?? [];
  return {
    ...state.stars.equipped,
    rank, goal, tool: picks[rank - 1], fraction: goal ? (xp - start) / (goal - start) : 1,
    level, progress, mastered, mined, totalGroups: pack.groups.length, combo: run.combo, boss, letters,
  };
}
