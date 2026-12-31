import { icon, miniature } from './icons.js';
import { badge } from './station-icons.js';

// The first seven instruments retain their tabs and their shared WebGL studio.
// A station with a badge has its own lazy-loaded, flat interactive scene.
const groups = [
  [['数据与通信', 'Data & communication'], ['binary', 'color', 'packets', 'wheel']],
  [['电路与芯片', 'Circuits & chips'], ['silicon', 'gates', 'adder', 'chip']],
  [['计算机怎样工作', 'Computing systems'], ['origins', 'memory', 'cpu', 'machine']],
  [['算法与编程', 'Algorithms & code'], ['search', 'sort', 'maze', 'loops', 'robot']],
];
const names = {
  binary: ['开关灯板', 'Binary'], color: ['彩色像素', 'Color pixels'],
  packets: ['网络送信', 'Internet packets'], wheel: ['字母转盘', 'Letter wheel'],
  silicon: ['晶体管', 'Transistors'], gates: ['逻辑门', 'Logic gates'],
  adder: ['逐位加法', 'Ripple adder'], chip: ['芯片', 'Chip'],
  origins: ['计算史', 'Origins'], memory: ['内存格子', 'Memory'],
  cpu: ['指令接力', 'Inside the CPU'], machine: ['整机', 'Computer'],
  search: ['找宝藏', 'Search'], sort: ['排队比大小', 'Sorting'],
  maze: ['迷宫寻路', 'Maze paths'], loops: ['画笔编程', 'Coding in loops'],
  robot: ['感应小车', 'Robot sensors'],
};
const stations = groups.flatMap(([, ids]) => ids).filter(id => badge(id));

export function requestedLab() {
  const id = location.hash.slice(1);
  return Object.hasOwn(names, id) ? id : 'binary';
}

const styles = new Map();
function stylesheet(id) {
  if (!styles.has(id)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(`./stations/${id}.css`, import.meta.url);
    styles.set(id, new Promise((resolve, reject) => {
      link.onload = resolve;
      link.onerror = () => {
        link.remove();
        styles.delete(id);
        reject(new Error('Missing stylesheet for ' + id));
      };
    }));
    document.head.append(link);
  }
  return styles.get(id);
}

export function createStations({ t, play, pause, select }) {
  const $ = selector => document.querySelector(selector);
  const name = id => t(...names[id]);
  const menu = document.createElement('dialog');
  menu.id = 'station-menu';
  menu.setAttribute('aria-labelledby', 'menu-title');
  document.body.append(menu);
  const library = $('#library'), guide = $('#guide');
  const reading = document.createElement('article');
  reading.id = 'station-reading';
  $('#articles').before(reading);
  const saved = new Map();
  let current, scene, frame, previous, controller;

  function navigation(id, tabs) {
    const all = `<button type="button" id="all-stations" aria-haspopup="dialog" aria-controls="station-menu"
      aria-expanded="false">${badge('all')}${t('全部', 'All')}</button>`;
    const position = stations.indexOf(id);
    if (position < 0) return tabs + all;
    const arrow = d => {
      const next = stations[(position + d + stations.length) % stations.length];
      return `<button type="button" data-go="${next}" aria-label="${name(next)}">${icon('next')}</button>`;
    };
    return `${all}${arrow(-1)}<span id="station-title">${badge(id)}${name(id)}</span>${arrow(1)}`;
  }

  function openMenu() {
    pause();
    suspend();
    menu.innerHTML = `<header><h2 id="menu-title">${t('全部实验', 'All experiments')}</h2>
      <button type="button" aria-label="${t('关闭', 'Close')}" autofocus>${icon('close')}</button></header>
      <div class="station-groups">${groups.map(([title, ids]) => `
        <section><h3>${t(...title)}</h3>${ids.map(id => `
          <button type="button" data-go="${id}" aria-pressed="${id === requestedLab()}">
            ${badge(id) || miniature(id)}${name(id)}</button>`).join('')}</section>`).join('')}</div>`;
    $('#all-stations').ariaExpanded = 'true';
    menu.showModal();
    menu.scrollTop = 0;
  }

  function navigate(event) {
    const button = event.target.closest('button');
    if (button?.id === 'all-stations') return openMenu();
    if (menu.open && (button || event.target === menu)) menu.close();
    if (button?.dataset.go) {
      select(button.dataset.go);
      $('#all-stations').focus({ preventScroll: true });
    }
  }

  function refresh() {
    if (!frame && scene && !document.hidden && !menu.open && !library.open) {
      frame = requestAnimationFrame(now => {
        frame = 0;
        const dt = previous ? Math.min(.1, (now - previous) / 1000) : 0;
        previous = now;
        if (scene.tick?.(dt)) refresh();
        else previous = 0;
      });
    }
  }

  function suspend() {
    scene?.pause?.();
    cancelAnimationFrame(frame);
    frame = previous = 0;
  }

  function unload() {
    suspend();
    controller.abort();
    scene?.dispose?.();
    scene = null;
    current.remove();
    current = null;
    reading.replaceChildren();
  }

  function parents(id, paragraphs) {
    const heading = document.createElement('h3');
    heading.textContent = name(id);
    reading.replaceChildren(heading, ...paragraphs.map(text => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    }));
  }

  async function load(id, root, signal) {
    try {
      const [{ mount }] = await Promise.all([import(`./stations/${id}.js`), stylesheet(id)]);
      if (signal.aborted) return;
      if (!saved.has(id)) saved.set(id, {});
      scene = mount({ root, t, play, signal, state: saved.get(id), refresh });
      parents(id, scene.parent);
      $('#hint').textContent = scene.hint;
      guide.disabled = false;
      const observer = new ResizeObserver(refresh);
      observer.observe(root);
      signal.addEventListener('abort', () => observer.disconnect(), { once: true });
      refresh();
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      root.textContent = t('加载失败，请刷新再试。', 'Unable to load. Please refresh.');
    } finally {
      root.removeAttribute('aria-busy');
    }
  }

  function show(id) {
    if (current) {
      unload();
      delete document.body.dataset.station;
      guide.innerHTML = icon('book') + t('共读', 'Guide') + icon('up');
      guide.disabled = false;
    }
    if (!stations.includes(id)) return false;
    document.body.dataset.station = id;
    guide.innerHTML = icon('book') + t('家长', 'Parents') + icon('up');
    guide.disabled = true;
    $('#hint').textContent = '';
    current = document.createElement('section');
    current.className = 'cs-station cs-' + id;
    current.setAttribute('aria-labelledby', 'station-title');
    current.setAttribute('aria-describedby', 'hint');
    current.setAttribute('aria-busy', 'true');
    $('main').append(current);
    controller = new AbortController();
    load(id, current, controller.signal);
    return true;
  }

  $('#labs').addEventListener('click', navigate);
  menu.addEventListener('click', navigate);
  menu.addEventListener('close', () => {
    $('#all-stations').ariaExpanded = 'false';
    refresh();
  });
  guide.addEventListener('click', suspend);
  library.addEventListener('close', refresh);
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : refresh());
  window.addEventListener('pagehide', suspend);
  window.addEventListener('hashchange', () => {
    menu.close();
    library.close();
    select(requestedLab());
  });
  return { navigation, show, get active() { return !!current; } };
}
