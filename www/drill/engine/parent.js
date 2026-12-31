import { exportState, importState, applyOverrides } from './storage.js';
import { validatePack } from './packs.js';
import { element } from './ui.js';

const el = (tag, text, cls) => element(tag, cls, text);

function row(...nodes) {
  const box = el('div', null, 'pf-row');
  box.append(...nodes);
  return box;
}

function button(text, action, cls) {
  const btn = el('button', text, cls);
  btn.type = action ? 'button' : 'submit';
  if (action) btn.onclick = action;
  return btn;
}

function select(name, choices, value) {
  const field = el('select');
  field.name = name;
  choices.forEach(([id, label]) => field.add(new Option(label, id)));
  field.value = value;
  return field;
}

function input(name, value, props = {}) {
  const field = el('input');
  field.name = name;
  Object.assign(field, props);
  field.value = value ?? '';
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

const digits = pack => pack.items.some(item => item.numbered);
const percent = (n, count) => count ? Math.round(n * 100 / count) + '%' : '—';
const seconds = ms => ms ? (ms / 1000).toFixed(1) + ' 秒' : '—';
const groupOptions = pack => pack.groups.map(g => [g.id, g.name]);
const priorities = [['normal', '正常'], ['focus', '重点强化'], ['skip', '已掌握']];

function overview(box, { pack, state, run, choose }) {
  const { items, groups } = state.progress;
  const mastered = bank => bank.filter(item => items[item.id]?.mastered).length;
  const total = field => state.history.reduce((n, r) => n + (r[field] || 0), 0);
  const cumulative = field => Object.values(groups).reduce((n, g) => n + (g[field] || 0), 0);
  const checks = pack.items.filter(item => item.transfer && items[item.id]?.attempts);
  const typing = total('typingMinutes');
  const stats = el('div', null, 'pf-grid pf-kpis');
  for (const [key, value] of [
    ['已掌握题数', mastered(pack.items) + ' / ' + pack.items.length],
    ['累计正确率', percent(cumulative('correct'), cumulative('attempts'))],
    ['按键准确率', percent(total('keyHits'), total('keys'))],
    ['每分钟打对字符', typing ? Math.round(total('keyHits') / typing) : '—'],
  ]) {
    const tile = el('div', key);
    tile.append(el('strong', value));
    stats.append(tile);
  }
  const recent = state.history.slice(-6);
  box.append(el('h3', pack.name + ' · 练习记录'), stats, el('h3', '每分钟答对题数'),
    el('p', recent.length ? '最近几轮的速度和每题用时中位数。对比相同题型更准确。'
      : '完成一轮后显示速度和每题用时中位数。'));
  const peak = Math.max(1, ...recent.map(r => r.cpm));
  for (const r of recent) {
    const date = new Date(r.date);
    const bar = el('progress');
    bar.max = peak;
    bar.value = r.cpm;
    bar.setAttribute('aria-label', '每分钟答对题数');
    const line = row(el('span', (date.getMonth() + 1) + '/' + date.getDate()), bar,
      el('b', Math.round(r.cpm) + ' 题'), el('span', seconds(r.median)));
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
  for (const title of ['技能组', '正确率', '掌握题数', '状态']) head.append(el('th', title));
  for (const group of pack.groups) {
    const g = groups[group.id] || {};
    const bank = pack.items.filter(item => item.group === group.id);
    const tr = table.insertRow();
    tr.insertCell().append(button(group.name, () => choose(group.id), 'pf-link'));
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
  const list = el('div');
  function filter(query) {
    list.replaceChildren();
    for (const item of query ? pack.items : current) {
      const { id, prompt, answer, keys } = item;
      if (!([prompt.text, prompt.context, answer, keys].join(' ').toLowerCase().includes(query))) continue;
      const s = progress.items[id];
      const title = prompt.text === answer ? answer : prompt.text + ' · ' + answer;
      const text = el('div', title);
      const result = s?.attempts ? percent(s.correct, s.attempts) + ' · 上次 ' + seconds(s.ms) : '未练习';
      if (query) text.append(el('small', pack.groups.find(g => g.id === item.group).name));
      const status = s?.mastered ? '已掌握' : s?.weak ? '需加强' : item.transfer ? '迁移' : '';
      text.append(el('small', status ? status + ' · ' + result : result));
      const pick = select('item', [['', '跟随分组'], ...priorities], overrides.items[id] || '');
      pick.setAttribute('aria-label', title);
      pick.dataset.item = id;
      pick.onchange = () => update(overrides.items, id, pick.value, [item]);
      const line = row(text, pick);
      line.classList.add('pf-item');
      list.append(line);
    }
    if (!list.children.length) list.append(el('p', '没有匹配的题目。'));
  }
  const search = input('search', '', { type: 'search', placeholder: '跨组查找题目、答案或按键' });
  search.setAttribute('aria-label', search.placeholder);
  search.oninput = () => filter(search.value.trim().toLowerCase());
  filter('');
  box.append(search, list);
}

function settings(box, { base, state, persist }) {
  const { length, targetMs, tone } = state.settings;
  const form = el('form');
  form.id = 'drill-settings';
  const note = notice();
  const size = input('length', length, { type: 'number', min: 1, max: 100, required: true });
  const speed = input('target', targetMs / 1000, { type: 'number', min: .1, max: 60, step: .001, required: true });
  const numbered = input('tone', 'on', { type: 'checkbox', checked: tone });
  form.append(el('h3', base.name + ' · 每日练习'), row(label('题数', size), label('目标用时（秒 / 题）', speed)));
  if (digits(base)) {
    numbered.id = 'drill-tone';
    const caption = el('label', '打字时输入声调数字');
    caption.htmlFor = numbered.id;
    form.append(row(numbered, caption));
  }
  form.append(button('保存设置', null, 'pf-action'), note);
  form.onsubmit = event => {
    event.preventDefault();
    Object.assign(state.settings, { length: +size.value, targetMs: Math.round(+speed.value * 1000), tone: numbered.checked });
    persist();
    note.textContent = '已应用到接下来的练习。';
  };
  const file = input('backup', '', { type: 'file', accept: 'application/json,.json', hidden: true });
  file.onchange = async () => {
    const chosen = file.files[0];
    file.value = '';
    if (!chosen) return;
    try {
      if (chosen.size > 10 * 1024 * 1024) throw Error('文件过大。');
      const next = importState(base, await chosen.text());
      if (!box.contains(file) || !file.isConnected || file.closest('dialog:not([open])')) return;
      if (confirm('导入会替换“' + base.name + '”当前的设置、自编题和进度。继续吗？')) persist(next);
    } catch (e) {
      note.textContent = '导入失败。' + e.message;
    }
  };
  function download() {
    const a = el('a');
    a.download = base.id + '-' + new Date().toISOString().slice(0, 10) + '.json';
    a.href = URL.createObjectURL(new Blob([exportState(base, state)], { type: 'application/json' }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  const downloadButton = button('导出 JSON', download);
  downloadButton.id = 'drill-export';
  box.append(form, el('h3', '备份与恢复'), el('p', '数据只保存在这台设备的浏览器里。换设备前，导出本题包的设置、自编题和进度。'),
    row(downloadButton, button('导入 JSON', () => file.click()), file));
}

// Use the pack's own spelling units and options. Never draw foils from unseen probes.
function fillOptions(pack, item) {
  const bank = pack.items.filter(i => !i.transfer && i.id !== item.id);
  const nearby = [...bank.filter(i => i.group === item.group), ...bank.filter(i => i.group !== item.group)];
  const other = nearby.filter(i => i.answer !== item.answer && i.prompt.text !== item.prompt.text);
  const similar = i => Number(i.group === item.group) + Number(i.keys[0] === item.keys[0]) +
    Number(i.keys.slice(1) === item.keys.slice(1)) + Number(i.keys.length === item.keys.length);
  other.sort((a, b) => similar(b) - similar(a));
  for (const field of ['decoys', 'choices']) {
    if (item[field].length) continue;
    const get = i => field === 'decoys' ? i.answer : i.prompt.text;
    const alternatives = new Set(other.map(get));
    if (alternatives.size < 3) nearby.flatMap(i => i[field]).forEach(s => alternatives.add(s));
    alternatives.delete(get(item));
    item[field] = [...alternatives].slice(0, 3);
  }
  const typed = text => [...text].map(ch => pack.keyMap?.[ch] ?? ch).join('');
  if (!item.tags.length) {
    const focus = pack.groups.find(g => g.id === item.group).focus;
    const matches = focus.filter(unit => item.keys.includes(typed(unit)));
    item.tags = matches.length ? matches.sort((a, b) => b.length - a.length) : [item.group];
  }
  if (item.tiles.length) return;
  const pieces = new Map();
  for (const i of nearby) {
    for (const row of i.tiles) {
      const unit = typed(row[0]);
      if (!pieces.has(unit)) pieces.set(unit, row);
    }
  }
  const longest = [...pieces.keys()].sort((a, b) => b.length - a.length);
  let rest = item.numbered || item.keys;
  while (rest.length) {
    const unit = longest.find(key => rest.startsWith(key)) || rest[0];
    const fill = /\d/.test(unit) ? '123' : 'abc';
    item.tiles.push(pieces.get(unit) || [...new Set([unit, ...fill])]);
    rest = rest.slice(unit.length);
  }
}

function editor(box, { base, pack, state, persist, group, edit }, old) {
  const { custom } = state.overrides;
  const form = el('form');
  form.id = 'drill-editor';
  const sample = base.items.find(i => i.group === (old?.group || group) && !i.transfer);
  const fields = el('div', null, 'pf-grid');
  const basic = { maxLength: 48, required: true };
  const keyField = { ...basic, pattern: '[a-z0-9]+', title: '请输入小写字母或数字', autocapitalize: 'off' };
  fields.append(label('技能组', select('group', groupOptions(base), old?.group || group)),
    label('题目', input('text', old?.prompt.text, { ...basic, placeholder: sample.prompt.text })),
    label('标准答案', input('answer', old?.answer, { ...basic, placeholder: sample.answer })),
    label('键盘输入', input('keys', old?.keys, { ...keyField, placeholder: sample.keys })));
  if (digits(base)) fields.append(label('带数字的输入', input('numbered', old?.numbered,
    { ...keyField, required: false, placeholder: sample.numbered || '选填' })));
  fields.append(label('提示词（选填）', input('context', old?.prompt.context, { maxLength: 120, placeholder: sample.prompt.context || '' })));
  const extra = el('details');
  const tiles = el('textarea');
  tiles.name = 'tiles';
  tiles.rows = 4;
  tiles.value = old?.tiles.map(row => row.join(' ')).join('\n') || '';
  extra.append(el('summary', '调整选项与拼块'),
    el('p', '干扰项和拼块留空可自动生成。保存后请核对，排除多解。'),
    label('题目干扰项（3 个，逗号分隔）', input('choices', old?.choices.join(', '))),
    label('答案干扰项（3 个，逗号分隔）', input('decoys', old?.decoys.join(', '))),
    label('拼块（每排一行，空格分隔，正确项放最前）', tiles),
    label('朗读内容', input('speech', old?.prompt.speech, { maxLength: 120 })),
    label('本地录音路径', input('audio', old?.prompt.audio, { maxLength: 256 })),
    label('标签（逗号分隔）', input('tags', old?.tags.join(', '))),
    row(label('难度', select('difficulty', [1, 2, 3, 4, 5].map(n => [n, n]), old?.difficulty || 1)),
      label('用途', select('transfer', [['', '常规练习'], ['unseen', '迁移新题'], ['pseudo', '迁移假词']], old?.transfer || ''))));
  const note = notice();
  const actions = row(button(old ? '保存修改' : '添加题目', null, 'pf-action'));
  if (old) actions.append(button('取消', () => edit()));
  box.append(form);
  form.append(fields, extra, actions, note);
  function change(next, clearItem) {
    if (clearItem) {
      const progress = state.progress;
      delete progress.items[clearItem.id];
      if (progress.groups[clearItem.group]?.probe === clearItem.id) delete progress.groups[clearItem.group].probe;
    }
    state.overrides.custom = next;
    persist();
    edit(null, '已更新自编题。');
  }
  form.onsubmit = event => {
    event.preventDefault();
    const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
    const list = s => s ? s.split(/[,，]/).map(x => x.trim()) : [];
    const item = {
      id: old?.id || 'custom-' + Date.now().toString(36), group: data.group, difficulty: +data.difficulty,
      tags: list(data.tags),
      prompt: { text: data.text }, answer: data.answer, keys: data.keys,
      choices: list(data.choices), decoys: list(data.decoys),
      tiles: data.tiles ? data.tiles.split(/\n+/).map(line => line.trim().split(/\s+/)) : [],
    };
    if (data.numbered) item.numbered = data.numbered;
    if (data.transfer) item.transfer = data.transfer;
    for (const k of ['context', 'speech', 'audio']) if (data[k]) item.prompt[k] = data[k];
    const reset = !old || old.prompt.text !== data.text ||
      ['group', 'keys', 'numbered', 'answer', 'transfer'].some(key => old[key] !== item[key]);
    if (old && reset) {
      // Rebuild generated options for a changed answer. Keep hand-picked options.
      const auto = { ...old, tiles: [], decoys: [], choices: [], tags: [] };
      fillOptions(pack, auto);
      for (const field of ['tiles', 'decoys', 'choices', 'tags']) {
        const before = JSON.stringify(old[field]);
        if (JSON.stringify(auto[field]) === before && JSON.stringify(item[field]) === before) item[field] = [];
      }
    }
    fillOptions(pack, item);
    const next = old ? custom.map(i => i === old ? item : i) : [...custom, item];
    const errors = validatePack(applyOverrides(base, { overrides: { custom: next } }));
    if (errors.length) {
      extra.open = true;
      note.textContent = errors[0].replace(/^items\[\d+\]\s*/, '');
      return;
    }
    if (reset && state.progress.groups[item.group]) state.progress.groups[item.group].mastered = false;
    change(next, reset && old);
  };
  box.append(el('h3', '自编题 · ' + custom.length));
  for (const item of [...custom].reverse()) {
    const open = button('编辑', () => edit(item));
    open.dataset.edit = item.id;
    const remove = button('删除', () => {
      if (!confirm('删除“' + item.prompt.text + '”及其练习记录？')) return;
      delete state.overrides.items[item.id];
      change(custom.filter(i => i !== item), item);
    });
    remove.dataset.delete = item.id;
    box.append(row(el('span', item.prompt.text + ' · ' + item.answer), open, remove));
  }
}

export function renderParent(root, { base, pack, state, save, run }) {
  const panel = el('div', null, 'drill-parent');
  const tabs = el('div', null, 'pf-tabs');
  const content = el('section');
  const ctx = {
    base, pack, state, run, group: base.groups[0].id,
    choose(group) { ctx.group = group; show('groups'); },
    edit(item, message) { show('custom', item, message); },
    persist(next) {
      ctx.pack = save(next || ctx.state);
      if (next) {
        ctx.state = next;
        show('stats', null, '已导入设置和练习记录。');
      }
    },
  };
  const views = { stats: overview, groups: prioritiesView, custom: editor, settings };
  function show(key, item, message) {
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', tab.dataset.parent === key);
    content.replaceChildren();
    if (message) content.append(notice(message));
    views[key](content, ctx, item);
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
