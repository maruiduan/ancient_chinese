import { exportState, importState } from './storage.js';
import { validatePack } from './packs.js';
import { DAILY_GOAL, dayKey } from './stars.js';
import { element, button as makeButton, icon } from './ui.js';

const el = (tag, text, cls) => element(tag, cls, text);

function row(...nodes) {
  const box = el('div', null, 'pf-row');
  box.append(...nodes);
  return box;
}

const button = (text, action, cls) => makeButton(text, cls, action);

function select(name, choices, value) {
  const field = el('select');
  field.name = name;
  choices.forEach(([id, label]) => field.add(new Option(label, id)));
  field.value = value;
  return field;
}

function label(title, field) {
  const node = el('label', title);
  node.append(field);
  return node;
}

function notice(msg = '') {
  const node = el('p', msg, 'pf-note');
  node.setAttribute('role', 'status');
  return node;
}

const percent = (n, count) => count ? Math.round(n * 100 / count) + '%' : '—';
const seconds = ms => ms ? (ms / 1000).toFixed(1) + ' 秒' : '—';
const groupOptions = pack => pack.groups.map(g => [g.id, g.name]);
const priorities = [['normal', '正常'], ['focus', '重点强化'], ['skip', '已掌握']];

function overview(box, { pack, state, run, choose }) {
  const { items, groups } = state.progress;
  const { days, total, best } = state.stars;
  const mastered = bank => bank.filter(item => items[item.id]?.mastered).length;
  const cumulative = field => Object.values(groups).reduce((n, g) => n + (g[field] || 0), 0);
  const correct = cumulative('correct'), attempts = cumulative('attempts');
  const mined = pack.groups.filter(g => groups[g.id]?.mastered).length;
  const checks = pack.items.filter(item => item.transfer && items[item.id]?.attempts);
  const latest = state.history.at(-1);
  const stats = el('div', null, 'pf-grid pf-kpis');
  function metric(title, value, detail, cls) {
    const tile = el('div', title, cls);
    tile.append(el('strong', value), el('small', detail));
    stats.append(tile);
    return tile;
  }
  const stars = metric('今日星星', (days[dayKey()] ?? 0) + ' / ' + DAILY_GOAL, '累计 ' + total + ' 颗', 'pf-stars');
  stars.prepend(icon('star', 'pixel'));
  metric('已掌握题数', mastered(pack.items) + ' / ' + pack.items.length,
    '已开采 ' + mined + ' / ' + pack.groups.length + ' 组', 'pf-mastery');
  metric('累计正确率', percent(correct, attempts), '答对 ' + correct + ' / ' + attempts + ' 题');
  metric('上轮每分钟答对', latest ? Math.round(latest.cpm) + ' 题' : '—', '用时中位数 ' + seconds(latest?.median));
  const recent = state.history.slice(-6);
  box.append(el('h3', pack.name + ' · 练习记录'), stats,
    el('p', '星星用来鼓励练习，不计入掌握度。掌握情况看正确率、独立快答和间隔复习。'),
    el('h3', '每分钟答对题数'),
    el('p', recent.length ? '查看最近几轮的速度、用时中位数和所得星星。对比相同题型更准确。'
      : '完成一轮后显示速度、用时中位数和所得星星。'));
  const peak = Math.max(1, ...recent.map(r => r.cpm));
  for (const r of recent) {
    const date = new Date(r.date);
    const bar = el('progress');
    bar.max = peak;
    bar.value = r.cpm;
    bar.setAttribute('aria-label', '每分钟答对题数');
    const line = row(el('span', (date.getMonth() + 1) + '/' + date.getDate()), bar,
      el('b', Math.round(r.cpm) + ' 题'), el('span', seconds(r.median)),
      el('b', r.stars == null ? '—' : r.stars + ' 星', 'pf-earned'));
    line.classList.add('pf-trend');
    box.append(line);
  }
  const reserve = pack.items.some(item => item.transfer);
  const actions = row(button('重新摸底', () => run('placement')));
  if (reserve) {
    const good = checks.filter(item => items[item.id].firstFast).length;
    if (checks.length) box.append(el('p', '迁移检查中，首次又快又对 ' + good + ' / ' + checks.length + ' 题。'));
    actions.append(button('迁移检查', () => run('transfer')));
  }
  box.append(actions, el('h3', '分组表现'),
    el('p', '点组名安排练习。摸底通过后只做抽查。掌握需连续 3 次又快又对，近期正确率至少 95%，并通过间隔 1、3、7 天的复习。'));
  const table = el('table');
  const head = table.insertRow();
  for (const title of ['技能组', '最佳星级', '正确率', '掌握题数', '状态']) head.append(el('th', title));
  for (const group of pack.groups) {
    const g = groups[group.id] || {};
    const bank = pack.items.filter(item => item.group === group.id);
    const tr = table.insertRow();
    tr.insertCell().append(button(group.name, () => choose(group.id), 'pf-link'));
    const rating = best['group_' + group.id];
    tr.insertCell().textContent = rating ? rating + ' 星' : '—';
    tr.insertCell().textContent = percent(g.correct, g.attempts);
    tr.insertCell().textContent = mastered(bank) + ' / ' + bank.length;
    tr.insertCell().textContent = g.mastered ? '已掌握' : g.weak ? '需加强' : g.known ? '已通过' : g.attempts ? '练习中' : '—';
  }
  box.append(table);
}

function prioritiesView(box, { pack, state, persist, run, group, choose }) {
  const { overrides, progress } = state;
  const current = pack.items.filter(item => item.group === group);
  const picker = select('group', groupOptions(pack), group);
  picker.onchange = () => choose(picker.value);
  const flag = select('priority', [['', '自动安排'], ...priorities], overrides.groups[group] || '');
  function update(map, id, value, affected) {
    if (value) map[id] = value;
    else delete map[id];
    // Explicitly skipping ends an old rescue. A missed spot check starts a new one.
    for (const item of affected) {
      const record = progress.items[item.id];
      if ((overrides.items[item.id] || overrides.groups[item.group]) === 'skip' && record) {
        record.weak = false;
        delete record.retryAt;
        delete record.retryMode;
      }
    }
    const target = affected[0]?.group;
    if (target && progress.groups[target]) {
      progress.groups[target].weak = pack.items.some(i => i.group === target && progress.items[i.id]?.weak);
    }
    persist();
  }
  flag.onchange = () => update(overrides.groups, group, flag.value, current.filter(item => !overrides.items[item.id]));
  box.append(row(label('技能组', picker), label('整组安排', flag)),
    el('p', '单题设置优先。已掌握只偶尔抽查，答错会重新练。重点强化会增加出题机会。'),
    row(button('练这一组', () => run('daily', group), 'pf-action'),
      button('本组摸底', () => run('placement', group))));
  for (const item of current) {
    const { id, prompt, answer } = item;
    const s = progress.items[id];
    const title = prompt.text === answer ? answer : prompt.text + ' · ' + answer;
    const text = el('div', title);
    const result = s?.attempts ? percent(s.correct, s.attempts) + ' · 上次 ' + seconds(s.ms) : '未练习';
    const status = s?.mastered ? '已掌握' : s?.weak ? '需加强' : item.transfer ? '迁移' : '';
    text.append(el('small', status ? status + ' · ' + result : result));
    const pick = select('item', [['', '跟随分组'], ...priorities], overrides.items[id] || '');
    pick.setAttribute('aria-label', title);
    pick.dataset.item = id;
    pick.onchange = () => update(overrides.items, id, pick.value, [item]);
    const line = row(text, pick);
    line.classList.add('pf-item');
    box.append(line);
  }
}

// Only the OS file chooser opens. No editable control is mounted in the panel.
function pickJSON(title, id, note, read) {
  const open = button(title, () => {
    const file = el('input');
    file.type = 'file';
    file.accept = 'application/json,.json';
    file.onchange = async () => {
      const chosen = file.files[0];
      if (!chosen) return;
      try {
        if (chosen.size > 10 * 1024 * 1024) throw Error('文件过大。');
        const json = await chosen.text();
        if (!open.isConnected || open.closest('dialog:not([open])')) return;
        read(json);
      } catch (e) {
        note.textContent = '导入失败。' + e.message;
      }
    };
    file.click();
  });
  open.id = id;
  return open;
}

function settings(box, { base, state, persist }) {
  const { length, targetMs } = state.settings;
  const controls = el('div');
  controls.id = 'drill-settings';
  const note = notice();
  const size = select('length', Array.from({ length: 100 }, (_, i) => [i + 1, i + 1]), length);
  const targets = new Set([targetMs / 1000, base.targetMs / 1000]);
  for (let ms = 100; ms <= 60000; ms += ms < 5000 ? 100 : ms < 10000 ? 500 : 1000)
    targets.add(ms / 1000);
  const speed = select('target', [...targets].sort((a, b) => a - b).map(s => [s, s]), targetMs / 1000);
  controls.append(el('h3', base.name + ' · 每日练习'), row(label('题数', size), label('目标用时（秒 / 题）', speed)),
    button('保存设置', () => {
      Object.assign(state.settings, { length: +size.value, targetMs: Math.round(+speed.value * 1000) });
      persist();
      note.textContent = '已应用到接下来的练习。';
    }, 'pf-action'), note);

  function download() {
    const a = el('a');
    a.download = base.id + '-' + new Date().toISOString().slice(0, 10) + '.json';
    a.href = URL.createObjectURL(new Blob([exportState(base, state)], { type: 'application/json' }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  const downloadButton = button('导出 JSON', download);
  downloadButton.id = 'drill-export';
  const restore = pickJSON('导入 JSON', 'drill-import', note, json => {
    const next = importState(base, json);
    if (confirm('导入会替换“' + base.name + '”当前的设置、自编题和进度。继续吗？')) persist(next);
  });
  box.append(controls, el('h3', '备份与恢复'), el('p', '数据只保存在这台设备的浏览器里。换设备前，导出本题包的设置、自编题和进度。'),
    row(downloadButton, restore));
}

function customItems(box, { pack, state, persist, refresh }) {
  const { overrides, progress } = state;
  const note = notice();
  const add = pickJSON('添加自编题', 'drill-add', note, json => {
    const additions = JSON.parse(json);
    if (!Array.isArray(additions) || !additions.length) throw Error('请选择包含题目数组的 JSON 文件。');
    const errors = validatePack({ ...pack, items: pack.items.concat(additions) });
    if (errors.length) throw Error(errors[0]);
    overrides.custom = overrides.custom.concat(additions);
    for (const item of additions) {
      const group = progress.groups[item.group];
      if (group) group.mastered = false;
    }
    persist();
    refresh('已添加 ' + additions.length + ' 道题。');
  });
  box.append(el('h3', pack.name + ' · 自编题 ' + overrides.custom.length),
    el('p', '选择与本题包格式相同的题目数组（JSON 文件）。每题要用新的 ID，已有题目和练习记录会保留。'),
    row(add), note);
  for (const item of [...overrides.custom].reverse()) {
    const title = item.prompt.text === item.answer ? item.answer : item.prompt.text + ' · ' + item.answer;
    const remove = button('删除', () => {
      if (!confirm('删除“' + title + '”及其练习记录？')) return;
      overrides.custom = overrides.custom.filter(i => i !== item);
      delete overrides.items[item.id];
      delete progress.items[item.id];
      const group = progress.groups[item.group];
      if (group?.probe === item.id) delete group.probe;
      if (group) group.weak = pack.items.some(i => i.group === item.group && progress.items[i.id]?.weak);
      persist();
      refresh('已删除自编题。');
    });
    remove.dataset.delete = item.id;
    box.append(row(el('span', title), remove));
  }
}

export function renderParent(root, { base, pack, state, save, run }) {
  const panel = el('div', null, 'drill-parent');
  const tabs = el('div', null, 'pf-tabs');
  const content = el('section');
  const ctx = {
    base, pack, state, run, group: base.groups[0].id,
    choose(group) { ctx.group = group; show('groups'); },
    refresh(message) { show('custom', message); },
    persist(next) {
      ctx.pack = save(next || ctx.state);
      if (next) {
        ctx.state = next;
        show('stats', '已导入设置和练习记录。');
      }
    },
  };
  const views = { stats: overview, groups: prioritiesView, custom: customItems, settings };
  function show(key, message) {
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', tab.dataset.parent === key);
    content.replaceChildren();
    if (message) content.append(notice(message));
    views[key](content, ctx);
    root.scrollTop = 0;
  }
  for (const [key, title] of Object.entries({ stats: '进度', groups: '选题', custom: '自编题', settings: '设置' })) {
    const tab = button(title, () => show(key));
    tab.dataset.parent = key;
    tabs.append(tab);
  }
  panel.append(tabs, content);
  root.replaceChildren(panel);
  show('stats');
}
