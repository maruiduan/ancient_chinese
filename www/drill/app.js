import { registry, loadPack } from './engine/packs.js';
import { applyOverrides, loadState, saveState } from './engine/storage.js';
import { beginRound, needsPlacement, nextItem, record, weakItems } from './engine/learning.js';
import { renderQuestion, instructions } from './engine/questions.js';
import { renderParent } from './engine/parent.js';
import { element, button, icon } from './engine/ui.js';
import { layers, names, newRun, questView, report, reward } from './engine/quest.js';
import { effect, speak, silence, unlock } from './engine/audio.js';

const $ = selector => document.querySelector(selector);
const panel = $('#panel'), body = $('#panel-body'), question = $('#question'), summary = $('#summary');
let base, pack, state, round, item, run, world, onKey;
let advance, restart = false, waiting = false, loading = false;
let startTime = 0, elapsedBefore = 0, paused = true;
const elapsed = () => Math.max(1, Math.round(elapsedBefore + (paused ? 0 : performance.now() - startTime)));
function updateClock() {
  const s = elapsed() / 1000;
  $('#time').textContent = s >= 99.9 ? '99+' : s.toFixed(1);
  $('.time').classList.toggle('past', elapsed() >= state.settings.targetMs);
}
function pause() {
  if (!paused) elapsedBefore = elapsed();
  paused = true;
  silence();
}
function resume() {
  if (document.hidden || panel.open || loading || !paused) return;
  if (waiting) return ask();
  if (question.dataset.status === 'ready') {
    startTime = performance.now();
    paused = false;
  }
}
document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
document.addEventListener('keydown', event => {
  if (!paused && !document.hidden && !panel.open) onKey?.(event);
});
document.addEventListener('pointerdown', unlock, { once: true });
document.addEventListener('keydown', unlock, { once: true });
setInterval(() => { if (!paused) updateClock(); }, 100);

function warn(text) {
  $('#warning').hidden = !text;
  $('#warning').textContent = text;
}
function save() {
  warn(saveState(base, state) ? '' : '浏览器无法保存进度，请在家长设置中导出备份。');
}
function hud() {
  const view = questView(pack, state, round, run, item);
  world?.update(view);
  $('#layer').textContent = layers[view.level];
  $('#rank').textContent = 'Lv.' + view.rank;
  $('.tool').title = view.tool;
  $('.tool').dataset.rank = view.rank;
  $('#gauge').style.setProperty('--xp', (view.fraction * 100) + '%');
  $('#xp').textContent = state.quest.xp + ' XP';
  $('#combo').textContent = run.combo;
  $('#hearts').replaceChildren(...[0, 1, 2].map(i => icon('heart', i < run.hearts ? 'pixel' : 'pixel lost')));
  $('#hearts').setAttribute('aria-label', '爱心 ' + run.hearts + ' / 3');
  const weak = weakItems(pack, state);
  $('#badge').hidden = !weak.length;
  $('#badge').textContent = weak.length > 99 ? '99+' : weak.length;
  $('#sound').replaceChildren(icon(state.settings.sound ? 'sound' : 'mute'));
  $('#sound').setAttribute('aria-label', state.settings.sound ? '关闭音效' : '打开音效');
}

function chooseMode() {
  if (round.mode !== 'mixed') return round.mode;
  if (round.retry && pack.modes.includes(round.retryMode)) return round.retryMode;
  const has = name => pack.modes.includes(name);
  if (item.transfer && !state.progress.items[item.id]?.attempts && has('oral')) {
    return has('read') && has('type') && round.count % 2 ? 'type' : 'oral';
  }
  const index = round.probe ? round.probe - 1 : round.count % 2;
  // When the accent is itself a tile, asking for plain keys would hide the distinction.
  if (item.numbered && item.tiles.map(row => row[0]).join('') === item.answer && has('choice') && has('tiles'))
    return index ? 'tiles' : 'choice';
  return pack.modes[index] ?? pack.modes[0];
}

function ask() {
  waiting = true;
  if (panel.open || document.hidden || loading) return;
  waiting = false;
  silence();
  item = nextItem(round);
  hud();
  if (!item) return finish();
  const mode = chooseMode();
  const number = round.count + 1;
  $('#step').textContent = number + ' / ' + round.length;
  $('#progress').style.width = (100 * number / round.length) + '%';
  $('#quest').textContent = round.retry ? '再试一次' : names[round.kind];
  const play = fallback => speak(item, pack.lang, fallback);
  onKey = renderQuestion(question, {
    pack, item, mode, settings: state.settings, play, elapsed,
    done(result) {
      result.ms ??= elapsed();
      pause();
      elapsedBefore = result.ms;
      updateClock();
      record(round, item, { ...result, mode });
      reward(run, state, result, round.kind === 'boss');
      if (result.correct) world?.hit();
      if (state.settings.sound) {
        effect(result.correct, run.combo);
        if (!result.correct) play();
      }
      hud();
      save();
      advance = setTimeout(ask, result.correct ? 520 : 1550);
    },
  });
  elapsedBefore = 0;
  startTime = performance.now();
  paused = false;
  updateClock();
}

function start(kind = 'daily', mode = 'mixed', group, force = false) {
  clearTimeout(advance);
  pause();
  restart = false;
  if (panel.open) panel.close();
  round = beginRound(pack, state, { kind, mode, group, force });
  run = newRun();
  question.hidden = false;
  summary.hidden = true;
  $('.round-bar').hidden = false;
  ask();
}

function finish() {
  pause();
  delete question.dataset.status;
  question.hidden = true;
  summary.hidden = false;
  $('.round-bar').hidden = true;
  summary.replaceChildren();
  if (run.times.length) {
    const r = report(run, round);
    state.history = [...state.history.slice(-99), r];
    save();
    const completed = round.kind === 'placement' ? '摸底完成' : '本轮完成';
    summary.append(element('h2', '', completed), element('b', 'won', '+' + run.gain + ' XP'));
    const stats = element('div', 'results');
    function metric(label, text) {
      const card = element('div', '', label);
      card.append(element('strong', '', text));
      stats.append(card);
    }
    metric('正确率', Math.round(100 * r.correct / r.count) + '%');
    metric('用时中位数', (r.median / 1000).toFixed(1) + ' 秒');
    metric('每分钟答对', Math.round(r.cpm) + ' 题');
    if (r.keys) {
      metric('按键准确率', Math.round(100 * r.keyHits / r.keys) + '%');
      metric('每分钟打对', Math.round(r.keyHits / r.typingMinutes) + ' 字符');
    }
    summary.append(stats);
  } else {
    summary.append(element('h2', '', round.kind === 'transfer' ? '这组新题已经练完了' : '暂时没有待练题目'));
  }
  const actions = element('div', 'actions');
  if (weakItems(pack, state).length)
    actions.append(button('练错题', 'secondary', mistakes));
  actions.append(button('再来一轮', 'action', () => start()));
  summary.append(actions);
}

function showPanel(title, size = '') {
  pause();
  $('#panel-title').textContent = title;
  panel.className = size;
  body.replaceChildren();
  panel.showModal();
  body.scrollTop = 0;
}
$('#close').onclick = () => panel.close();
panel.addEventListener('click', event => {
  if (event.target !== panel) return;
  const rect = panel.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)
    panel.close();
});
panel.addEventListener('close', () => {
  if (restart) start(needsPlacement(pack, state) ? 'placement' : 'daily');
  else resume();
});

function mistakes() {
  showPanel('错题本', 'compact mistakes');
  const weak = weakItems(pack, state);
  if (!weak.length) {
    body.append(element('p', 'empty', '答错或还不够快的题会留在这里。'));
    return;
  }
  const action = button('只练错题 · ' + weak.length + ' 题', 'action', () => start('mistakes'));
  action.id = 'only-mistakes';
  action.append(icon('arrow'));
  body.append(action);
  for (const group of pack.groups) {
    const list = weak.filter(i => i.group === group.id);
    if (!list.length) continue;
    body.append(element('h3', '', group.name));
    for (const i of list) {
      const stat = state.progress.items[i.id];
      const row = element('div', 'mistake');
      row.append(element('strong', '', i.prompt.text));
      if (i.prompt.text !== i.answer) row.append(element('b', '', i.answer));
      const reason = stat.errors ? '错 ' + stat.errors + ' 次' : '再快一点';
      const replay = button(null, 'replay', () => speak(i, pack.lang));
      replay.append(icon('sound'));
      replay.setAttribute('aria-label', '听一听');
      row.append(element('span', '', reason), replay);
      body.append(row);
    }
  }
}

function modes() {
  showPanel('换模式', 'compact');
  const packs = element('div', 'packs');
  for (const entry of registry) {
    const tab = button(entry.name, '', () => entry.id === pack.id ? panel.close() : select(entry.id));
    tab.dataset.pack = entry.id;
    tab.setAttribute('aria-pressed', entry.id === pack.id);
    packs.append(tab);
  }
  const grid = element('div', 'mode-grid');
  const daily = button('每日挑战 · ' + state.settings.length + ' 题', 'action', () => start());
  daily.dataset.kind = 'daily';
  daily.append(icon('arrow'));
  for (const mode of pack.modes) {
    const btn = button(pack.labels?.[mode] || instructions[mode], 'secondary',
      () => start(mode === 'contrast' ? mode : 'daily', mode));
    btn.dataset.mode = mode;
    grid.append(btn);
  }
  for (const kind of ['boss', 'transfer']) {
    if (kind === 'transfer' && !pack.items.some(i => i.transfer)) continue;
    const btn = button(names[kind], 'special', () => start(kind));
    btn.dataset.kind = kind;
    grid.append(btn);
  }
  body.append(packs, daily, grid);
}

function map() {
  showPanel('矿层地图', 'compact');
  const view = questView(pack, state, round, run, item);
  const next = view.goal ? ' · 还差 ' + (view.goal - state.quest.xp) + ' XP 升级' : '';
  body.append(element('h3', '', view.tool + ' Lv.' + view.rank + next));
  body.append(element('p', '', '已砌 ' + view.mastered + ' 块 · 已采 ' + view.mined + ' / ' + view.totalGroups + ' 组矿石'));
  layers.forEach((name, level) => {
    const groups = pack.groups.filter(g => g.level === level);
    if (!groups.length && level < layers.length - 1) return;
    const title = element('h3', 'layer-title', name + (level === view.level ? ' · 你在这里' : ''));
    title.prepend(icon('block', 'pixel'));
    body.append(title);
    for (const group of groups) {
      const bank = pack.items.filter(i => i.group === group.id);
      const earned = bank.filter(i => state.progress.items[i.id]?.mastered).length;
      const s = state.progress.groups[group.id];
      const status = s?.mastered ? '已开采' : s?.known ? '摸底通过' : earned + ' / ' + bank.length;
      const btn = button(group.name, 'map-row', () => start('daily', 'mixed', group.id));
      btn.append(element('b', '', status), icon('arrow'));
      body.append(btn);
    }
  });
}

function parent() {
  showPanel('家长设置');
  renderParent(body, {
    base, pack, state,
    save(next) {
      state = next;
      pack = applyOverrides(base, state);
      restart = true;
      save();
      return pack;
    },
    run: (kind, group) => start(kind, 'mixed', group, true),
  });
}

async function select(id) {
  if (loading) return;
  loading = true;
  pause();
  try {
    const data = await loadPack(id);
    base = data;
    state = loadState(base);
    pack = applyOverrides(base, state);
    $('#title').textContent = pack.name.length <= 2 ? pack.name + '矿场' : pack.name;
    document.title = pack.name + '矿场 · 熟练度闯关';
    history.replaceState(null, '', id === registry[0].id ? location.pathname : '?pack=' + id);
    loading = false;
    start(needsPlacement(pack, state) ? 'placement' : 'daily');
  } catch (error) {
    loading = false;
    if (pack) resume();
    else question.textContent = '题包无法打开，请刷新重试。';
    warn(error.message);
  }
}

const requested = new URLSearchParams(location.search).get('pack');
await select(registry.find(p => p.id === requested)?.id ?? registry[0].id);
if (pack) {
  $('#mistakes').onclick = mistakes;
  $('#parent').onclick = parent;
  $('#map').onclick = map;
  $('#modes').onclick = modes;
  $('#sound').onclick = () => {
    state.settings.sound = !state.settings.sound;
    if (!state.settings.sound) silence();
    else effect(true, 1);
    hud();
    save();
  };
  // The mine can load independently of the first question, even on a slow phone.
  const { createWorld } = await import('./engine/world.js');
  const before = performance.now();
  world = createWorld($('#world'));
  hud();
  // Do not charge the child for blocking shader compilation. The renderer
  // queued its first draw above. Accept answers throughout startup.
  requestAnimationFrame(() => {
    if (!paused && startTime <= before) startTime += performance.now() - before;
  });
}
