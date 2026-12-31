// Stars belong to a pack. They never enter the mastery or scheduling records.
export const DAILY_GOAL = 30;
export const prizes = [
  { id: 'sprout', name: '芽芽矿石', kind: 'sticker', cost: 5 },
  { id: 'twins', name: '双子岛', kind: 'island', cost: 12, length: 6, hint: '两种题型交替' },
  { id: 'hat', name: '星翼帽', kind: 'gear', cost: 20 },
  { id: 'crystal', name: '水晶兔', kind: 'sticker', cost: 35 },
  { id: 'pickaxe', name: '星辉镐', kind: 'gear', cost: 45 },
  { id: 'rainbow', name: '彩虹岛', kind: 'island', cost: 60, length: 10, hint: '混合题型挑战守卫' },
  { id: 'boat', name: '星帆船', kind: 'gear', cost: 80 },
  { id: 'dragon', name: '金龙宝宝', kind: 'sticker', cost: 120 },
];

export function createStars() {
  return { total: 0, days: {}, best: {}, equipped: { hat: false, pickaxe: false, boat: false } };
}

export function unlocked(stars, prize) {
  return stars.total >= prize.cost;
}

export function toggleGear(stars, prize) {
  if (prize.kind === 'gear' && unlocked(stars, prize))
    stars.equipped[prize.id] = !stars.equipped[prize.id];
}

// Use local calendar days even across midnight, time zone offsets and DST.
export function dayKey(date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
}

export function practiceStreak(days, today = new Date()) {
  const cursor = new Date(today);
  cursor.setHours(12, 0, 0, 0);
  const back = () => cursor.setDate(cursor.getDate() - 1);
  if (!(dayKey(cursor) in days)) back();
  let length = 0;
  while (dayKey(cursor) in days) {
    length++;
    back();
  }
  return length;
}

export function credit(stars, earned, date = new Date()) {
  const key = dayKey(date);
  const before = stars.days[key] ?? 0;
  stars.days[key] = before + earned; // Even a day spent working on mistakes counts as practice.
  stars.total += earned;
  return {
    earned,
    reachedGoal: before < DAILY_GOAL && stars.days[key] >= DAILY_GOAL,
    prize: prizes.find(p => unlocked(stars, p) && stars.total - earned < p.cost),
  };
}

// A rating describes a completed round or its subset of questions from one
// ore/layer. It is never added to the spend-free star total.
export function rating({ count, fast, correct }) {
  if (!count) return 0;
  return fast / count >= .9 ? 3 : correct / count >= .7 ? 2 : 1;
}
