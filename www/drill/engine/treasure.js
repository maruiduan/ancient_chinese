import { DAILY_GOAL, dayKey, practiceStreak, prizes, toggleGear, unlocked } from './stars.js';
import { element, button, icon } from './ui.js';

export function starRow(value = 0, large = false) {
  const row = element('span', large ? 'rating big' : 'rating');
  row.dataset.rating = value;
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', large ? '本轮 ' + value + ' 星' : value ? '最佳 ' + value + ' 星' : '还未评级');
  for (let i = 0; i < 3; i++) row.append(icon('star', i < value ? 'lit' : 'dim'));
  if (large) {
    for (let i = 0; i < 6; i++) row.append(icon('glint', 'glint'));
  }
  return row;
}

function art(prize) {
  if (prize.kind === 'island') return icon('block', 'pixel');
  const image = element('img');
  image.src = 'art/' + prize.id + '.svg';
  image.alt = '';
  return image;
}

export function prizeLink(state, run, open) {
  const { stars } = state;
  const gained = prizes.filter(p => unlocked(stars, p) && p.cost > stars.total - run.stars);
  const next = prizes.find(p => !unlocked(stars, p));
  const prize = gained.at(-1) ?? next ?? prizes.at(-1);
  const label = gained.length ? '解锁了' + prize.name + (gained.length > 1 ? '等 ' + gained.length + ' 件奖励' : '')
    : next ? '再得 ' + (next.cost - stars.total) + ' 星解锁' + next.name : '奖励集齐啦！';
  const link = button(label, 'prize-link', open);
  link.prepend(art(prize));
  link.append(icon('arrow'));
  return link;
}

function collection(root, { stars, settings }, play, save) {
  root.append(element('p', 'how-to', '答对 1 星 · 独立快答 2 星 · 连续快答第 3 题起 3 星'));
  const islands = element('div', 'islands');
  for (const p of prizes.filter(p => p.kind === 'island')) {
    const row = button(null, 'island', () => play(p.id));
    row.disabled = !unlocked(stars, p);
    row.dataset.island = p.id;
    const name = element('b', '', p.name);
    name.append(starRow(stars.best[p.id]));
    const info = element('span');
    const length = Math.min(p.length, settings.length);
    info.append(name, element('small', '', p.hint + ' · ' + length + ' 题'));
    row.append(art(p), info);
    const flag = element('span', 'island-action', row.disabled ? p.cost + ' 星' : '出发');
    flag.append(icon(row.disabled ? 'lock' : 'arrow'));
    row.append(flag);
    islands.append(row);
  }
  root.append(element('h3', '', '星星小岛'), islands);

  for (const kind of ['sticker', 'gear']) {
    const gear = kind === 'gear';
    const grid = element('div', 'prize-grid');
    for (const p of prizes.filter(p => p.kind === kind)) {
      const locked = !unlocked(stars, p);
      const status = element('small');
      const tile = gear ? button(null, 'prize', () => {
        toggleGear(stars, p);
        update();
        save();
      }) : element('div', 'prize');
      function update() {
        if (gear) tile.setAttribute('aria-pressed', stars.equipped[p.id]);
        status.textContent = locked ? p.cost + ' 星' : !gear ? '已收藏' : stars.equipped[p.id] ? '已装备' : '点我装备';
        if (locked) status.prepend(icon('lock'));
      }
      tile.dataset.prize = p.id;
      if (gear) tile.disabled = locked;
      tile.classList.toggle('locked', locked);
      update();
      tile.append(art(p), element('b', '', p.name), status);
      grid.append(tile);
    }
    root.append(element('h3', '', gear ? '矿工装备' : '我的贴纸'), grid);
  }
  root.append(element('p', 'how-to', '星星攒够就解锁，换装不扣星。'));
}

function calendar(root, { days }) {
  const today = new Date(), current = dayKey(today);
  const date = new Date(today.getFullYear(), today.getMonth(), 1);
  const heading = element('div', 'month');
  const title = element('b');
  const prev = button(null, '', () => change(-1));
  const next = button(null, '', () => change(1));
  prev.append(icon('arrow'));
  next.append(icon('arrow'));
  prev.setAttribute('aria-label', '上个月');
  next.setAttribute('aria-label', '下个月');
  heading.append(prev, title, next);
  const grid = element('div', 'calendar');
  root.append(element('h3', 'streak', '连续练习 ' + practiceStreak(days, today) + ' 天'), heading, grid,
    element('p', 'how-to', '每天答一题就算练习，金色格子表示当天集满了 ' + DAILY_GOAL + ' 星。'));
  function change(offset) {
    date.setMonth(date.getMonth() + offset);
    const month = date.getMonth();
    title.textContent = date.getFullYear() + ' 年 ' + (month + 1) + ' 月';
    next.disabled = today.getFullYear() === date.getFullYear() && month === today.getMonth();
    grid.replaceChildren(...[...'一二三四五六日'].map(d => element('b', '', d)));
    const day = new Date(date);
    while (day.getMonth() === month) {
      const key = dayKey(day), n = days[key];
      const cell = element('div', n >= DAILY_GOAL ? 'achieved' : n == null ? '' : 'practiced', day.getDate());
      if (day.getDate() === 1) cell.style.gridColumnStart = day.getDay() || 7;
      if (key === current) cell.setAttribute('aria-current', 'date');
      if (n != null) {
        const earned = element('strong', '', n);
        earned.prepend(icon('star', 'pixel'));
        cell.append(earned);
      }
      cell.setAttribute('aria-label', key + (n == null ? '' : '，' + n + ' 星'));
      grid.append(cell);
      day.setDate(day.getDate() + 1);
    }
  }
  change(0);
}

export function renderTreasure(root, state, play, save) {
  const { stars } = state;
  const tabs = element('div', 'treasure-tabs');
  const content = element('div', 'treasure-page');
  const chest = button('星星奖励', '', () => show(false));
  const dates = button('练习日历', '', () => show(true));
  chest.prepend(icon('star', 'pixel'));
  dates.prepend(icon('calendar'));
  tabs.append(chest, dates);
  root.append(tabs, content);
  function show(daily) {
    chest.setAttribute('aria-pressed', !daily);
    dates.setAttribute('aria-pressed', daily);
    content.replaceChildren();
    if (daily) calendar(content, stars);
    else collection(content, state, play, save);
    root.scrollTop = 0;
  }
  show(false);
}
