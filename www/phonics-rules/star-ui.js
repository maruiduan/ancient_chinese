import { dayKey, streak, stickers, outfits, levels } from './stars.js';
import { icon, closeButton } from './logbook.js';
import { captain, treasureArt } from './treasure-art.js';

export function star(lit = true) {
  return `<svg class="gold-star${lit ? '' : ' unfilled'}" aria-hidden="true" viewBox="0 0 64 64" width="1em" height="1em">
    <path d="M32 5 41 22 60 25 46 39 49 58 32 49 15 58 18 39 4 25 23 22Z"
      fill="#ffcf33" stroke="#d28010" stroke-width="5" stroke-linejoin="round"/>
    <path d="M32 5 41 22 60 25 45 28 32 32 32 16 25 27 4 25 23 22Z" fill="#ffed88"/>
    <path d="m32 32 28-7-14 14 3 19-17-9-17 9 17-26v12l12 7-2-14Z" fill="#ffac1c"/>
    <path d="m29 17-5 9-9 1" fill="none" stroke="#fffbe2" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}

function starsRow(value, className, label) {
  return `<span class="${className}" data-rating="${value}" role="img" aria-label="${label} ${value} 星">
    ${[1, 2, 3].map(n => star(n <= value)).join('')}
  </span>`;
}

export const bestStars = (value = 0) => starsRow(value, 'best-stars', '最佳');

function goalBar({ today, goal }) {
  return `<span class="daily-goal">
    <span>${today >= goal ? '今日达标！' : '今日目标'} <b>${today} / ${goal}</b></span>
    <progress value="${Math.min(today, goal)}" max="${goal}" aria-label="今日星星进度"></progress>
  </span>`;
}

export function starHub(summary) {
  return `<span class="treasury">${star()} <b>${summary.total}</b><span>星星宝箱</span></span>
    ${goalBar(summary)}${icon('go')}`;
}

export function roundPrize({ rating, earned, unlocked }, summary) {
  const names = unlocked.join('、');
  const destination = levels.some(level => unlocked.includes(level.name)) ? 'levels' : 'stars';
  return `<div class="prize">${icon('spark')}${starsRow(rating, 'round-rating', '本轮')}${icon('spark')}</div>
    <div class="round-earned">本轮 <b>+${earned}</b>${star()}<span>累计 ${summary.total} 星</span></div>
    ${goalBar(summary)}
    ${names ? `<button class="new-treasures" data-sheet="${destination}">${icon('spark')}解锁了${names}${icon('go')}</button>` : ''}`;
}

function collection({ total, equipped }) {
  const found = stickers.filter(item => total >= item.cost);
  return `<div class="closet">
    ${captain(equipped)}
    <div><h3>小船长的装扮</h3><p>点一下穿戴，再点一下收起来。装扮不花星星！</p></div>
  </div>
  <div class="outfits">${outfits.map(({ id, name, cost }) => {
    const on = equipped.includes(id);
    return `<button data-equip="${id}" aria-pressed="${on}" ${total < cost ? 'disabled' : ''}>
      ${treasureArt(id)}${name}<small>${total < cost ? icon('lock') + cost + ' 星' : on ? icon('check') + '已穿戴' : '穿戴'}</small>
    </button>`;
  }).join('')}</div>
  <h3>海洋贴纸 <small>${found.length} / ${stickers.length}</small></h3>
  <div class="stickers">${stickers.map(({ id, name, cost }) => `
    <div class="${total < cost ? 'locked' : ''}">${treasureArt(id)}${name}
      <small>${total < cost ? icon('lock') + cost + ' 星' : '已收集'}</small>
    </div>`).join('')}</div>`;
}

function bonusLevels({ total, best }, track, course) {
  const activities = { placement: '起点小测', review: '今日复习', mistakes: '只练错题', transfer: '迁移检查' };
  return `<h3>${course === 'en' ? '英语拼读' : '汉语拼音'} · 星星关卡</h3>
    <p>每关 6 题，试试把不同岛上的规律一起用。</p>
    ${levels.map(({ id, name, cost, [course]: ids }, i) => {
      const unlocked = total >= cost;
      const topics = track.filter(g => ids.includes(g.id)).map(g => g.name).join(' · ');
      return `<button data-level="${id}" ${unlocked ? '' : 'disabled'}>
        <span class="level-num">${i + 1}</span>
        <span>${name} ${bestStars(best[course + '/' + id])}<small>${topics}</small></span>
        <span>${unlocked ? '出发' + icon('go') : icon('lock') + cost + ' 星'}</span>
      </button>`;
    }).join('')}
    <h3 class="other-bests">其他练习的最佳星级</h3>
    <div class="activity-stars">${Object.entries(activities).map(([mode, label]) =>
      `<div>${label}${bestStars(best[course + '/' + mode])}</div>`).join('')}</div>`;
}

function calendar({ days }, summary, month) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + month, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const cells = [];
  for (let n = 1; n <= last.getDate(); n++) {
    const date = new Date(first.getFullYear(), first.getMonth(), n);
    const key = dayKey(date);
    const count = days[key] || 0;
    const current = key === dayKey(now);
    cells.push(`<span data-day="${key}" ${current ? 'aria-current="date"' : ''} class="${count ? 'sailed' : ''}"
        aria-label="${key}，${count} 颗星">${n}
      <small>${count ? star() + count : date <= now ? '·' : ''}</small></span>`);
  }
  return `<div class="streak"><h3>${icon('flag')}连续集星 ${streak(days, now)} 天</h3>${goalBar(summary)}</div>
    <div class="month">
      <button data-month="${month - 1}" aria-label="上个月">${icon('back')}</button>
      <strong>${first.getFullYear()} 年 ${first.getMonth() + 1} 月</strong>
      <button data-month="${month + 1}" aria-label="下个月" ${month >= 0 ? 'disabled' : ''}>${icon('arrow')}</button>
    </div>
    <div class="calendar">
      ${Array.from('一二三四五六日', day => '<b>' + day + '</b>').join('')}
      ${'<i></i>'.repeat((first.getDay() + 6) % 7)}${cells.join('')}
    </div>
    <p>每天得到一颗星，就能点亮这一天。</p>`;
}

export function rewardPage(stars, track, course, pane = 'collection', month = 0) {
  const titles = { collection: '装扮与贴纸', levels: '星星关卡', calendar: '集星日历' };
  const body = pane === 'levels' ? bonusLevels(stars.state, track, course) :
    pane === 'calendar' ? calendar(stars.state, stars.summary(), month) : collection(stars.state);
  return `<div class="sheet-top"><h2 id="sheet-heading">星星宝箱</h2>
      <span class="star-total">${star()}${stars.state.total}</span>${closeButton}</div>
    <div class="rewards">
      <nav aria-label="星星宝箱">${Object.entries(titles).map(([id, name]) =>
        `<button data-pane="${id}" aria-pressed="${pane === id}">${name}</button>`).join('')}</nav>
      ${body}
      <div class="score-guide"><span>${star()}答对 +1</span><span>5 秒内答对 +2</span><span>连续快答对 3 题起 +3</span></div>
    </div>`;
}
