// Stars belong to the child across both courses. No reward changes the learning record.
const goal = 30;
export const stickers = [
  { id: 'shell', name: '珍珠贝', cost: 3 },
  { id: 'turtle', name: '小海龟', cost: 30 },
  { id: 'whale', name: '小蓝鲸', cost: 75 },
  { id: 'lighthouse', name: '灯塔', cost: 150 },
];
export const outfits = [
  { id: 'hat', name: '星星船长帽', cost: 10 },
  { id: 'pickaxe', name: '水晶镐', cost: 25 },
  { id: 'boat', name: '星光号', cost: 60 },
];
export const levels = [
  { id: 'reef', name: '珊瑚礁', cost: 15, en: ['short', 'digraph'], py: ['py-single', 'py-initial'] },
  { id: 'bay', name: '月亮湾', cost: 45, en: ['blend', 'magic', 'team'], py: ['py-two', 'py-three', 'py-compound'] },
  { id: 'cape', name: '极光岬', cost: 90, en: ['bossy', 'soft', 'end'], py: ['py-nasal', 'py-whole', 'py-tone'] },
];
const rewards = [...stickers, ...outfits, ...levels].sort((a, b) => a.cost - b.cost);

// Use the local calendar, including across daylight saving changes.
const pad = n => String(n).padStart(2, '0');
export function dayKey(date) {
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
}

export function streak(days, date) {
  const cursor = new Date(date);
  const previous = () => cursor.setDate(cursor.getDate() - 1);
  if (!days[dayKey(cursor)]) previous(); // Today is still in progress.
  let count = 0;
  while (days[dayKey(cursor)]) {
    count++;
    previous();
  }
  return count;
}

export function scoreAnswer({ correct, fast, assisted }, previous = 0) {
  if (assisted || !correct) return { earned: 0, combo: 0 };
  if (!fast) return { earned: 1, combo: 0 };
  const combo = previous + 1;
  return { earned: combo >= 3 ? 3 : 2, combo };
}

// A rating celebrates finishing. It never pays out a second time as currency.
export function rating({ done, correct, fast }) {
  if (!done) return 0;
  return fast === done ? 3 : correct / done >= .8 ? 2 : 1;
}

export function createStars(saved, now = Date.now) {
  const total = Number.isSafeInteger(saved?.total) && saved.total >= 0 ? saved.total : 0;
  const days = Object.fromEntries(Object.entries(saved?.days ?? {}).filter(([key, n]) =>
    /^\d{4}-\d\d-\d\d$/.test(key) && Number.isSafeInteger(n) && n > 0));
  const best = Object.fromEntries(Object.entries(saved?.best ?? {}).filter(([, n]) => [1, 2, 3].includes(n)));
  const equipped = outfits.filter(item => item.cost <= total && Array.isArray(saved?.equipped)
    && saved.equipped.includes(item.id)).map(item => item.id);
  const state = { total, days, best, equipped };

  function summary() {
    const today = days[dayKey(new Date(now()))] || 0;
    return { total: state.total, today, goal };
  }

  function toggle(id) {
    if (!outfits.some(item => item.id === id && item.cost <= state.total)) return;
    if (equipped.includes(id)) equipped.splice(equipped.indexOf(id), 1);
    else equipped.push(id);
  }

  function round() {
    let combo = 0, earned = 0;
    const unlocked = [];
    function answer(result) {
      const score = scoreAnswer(result, combo);
      combo = score.combo;
      earned += score.earned;
      const key = dayKey(new Date(now()));
      const before = days[key] || 0;
      const today = before + score.earned;
      if (score.earned) days[key] = today;
      const oldTotal = state.total;
      state.total += score.earned;
      const gifts = rewards.filter(r => oldTotal < r.cost && r.cost <= state.total).map(r => r.name);
      unlocked.push(...gifts);
      return { ...score, today, goal, total: state.total, reached: before < goal && today >= goal, unlocked: gifts };
    }

    function finish(progress, keys) {
      const stars = rating(progress);
      for (const key of keys) best[key] = Math.max(best[key] || 0, stars);
      return { rating: stars, earned, unlocked };
    }
    return { answer, finish };
  }
  const level = id => levels.find(item => item.id === id && item.cost <= state.total);
  return { state, summary, toggle, level, round };
}
