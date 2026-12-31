import { items, rules, groups } from './curriculum.js';
import { createEngine } from './engine.js';
import { createWorld } from './world.js';
import { createDemo } from './demo.js';
import { unlock, effect, say, stop, setMuted, soundOf } from './audio.js';
import { showExam } from './exam.js';
import { captain } from './treasure-art.js';
import { createStars } from './stars.js';
import { starHub, bestStars, roundPrize, rewardPage } from './star-ui.js';
import { icon, statusText, closeButton, parentPage, mistakesPage } from './logbook.js';

const $ = id => document.getElementById(id);
const key = 'lucca.letter-islands.v1';
const ruleFor = id => rules.find(r => r.id === id);
const names = { en: '英语拼读', py: '汉语拼音' };
const modes = { placement: '起点小测', quick: '站点快练', boss: '全岛挑战', review: '今日复习', mistakes: '只练错题', transfer: '迁移检查' };
const warn = text => {
  $('warning').textContent = text;
  $('warning').hidden = false;
};
let saved;
try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Session-only is still useful. */ }
const engine = createEngine(rules, items, saved?.learning);
const stars = createStars(saved?.stars);
const best = stars.state.best;
let course = saved?.course === 'py' ? 'py' : 'en';
let muted = !!saved?.muted;
let track, ids, selected, lesson, demo, example, active;
const available = rule => {
  const status = engine.status(rule.id);
  return status.known || status.stage > 0;
};
const openIsland = index => track.slice(0, index).every(g => g.rules.every(available));
const inCourse = () => track.flatMap(g => g.rules);
const plan = () => engine.plan(ids);
const due = () => plan().filter(id => engine.status(id).due);
const recommendation = () => ruleFor(plan().find(id => openIsland(track.findIndex(g => g.id === ruleFor(id).group))));
const count = (list, test) => list.filter(r => test(engine.status(r.id))).length;
const nextTest = () => engine.needsPlacement(ids);
const pad = n => String(n).padStart(2, '0');

function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ course, muted, learning: engine.state, stars: stars.state }));
  } catch {
    warn('浏览器无法保存记录，关掉页面后进度可能会丢失。');
  }
}

function soundSetting() {
  setMuted(muted);
  $('sound').setAttribute('aria-pressed', !muted);
  $('sound').innerHTML = icon(muted ? 'mute' : 'volume');
  $('sound').title = muted ? '开启操作音效' : '关闭操作音效（保留朗读）';
}
document.addEventListener('pointerdown', unlock, { passive: true });
$('sound').onclick = () => {
  muted = !muted;
  soundSetting();
  save();
  effect('wood');
};
document.fonts.load('700 128px "Lucca Pinyin"', 'ag').catch(() => {});

const world = createWorld($('world'), {
  onSelect: selectIsland,
  onLayout(points) {
    points.forEach(({ x, y }, i) => {
      const label = $('labels').children[i];
      label.style.left = x + 'px';
      label.style.top = y + 'px';
    });
  },
});

function pause() {
  const modal = !!document.querySelector('dialog[open]');
  world.pause(modal || !!lesson);
  demo?.pause(modal || !lesson);
}

function refreshStars({ total, today, goal } = stars.summary()) {
  const hub = $('star-hub');
  hub.setAttribute('aria-label', `星星宝箱，累计 ${total} 星，今日 ${today} 星，目标 ${goal} 星`);
  hub.innerHTML = starHub({ total, today, goal });
}

function refreshCount() {
  refreshStars();
  const counter = $('mistakes').querySelector('b');
  const n = engine.mistakes(ids).length;
  counter.textContent = n;
  counter.hidden = !n;
}

function renderProgress() {
  const all = inCourse();
  const mastered = count(all, s => s.mastered);
  const skipped = count(all, s => s.known && !s.mastered);
  const ready = due().length;
  $('progress').innerHTML = `
    <div class="progress-header"><h3>${icon('flag')}我的航程</h3>
      <button class="text-link" data-sheet="parents">详情 ${icon('go')}</button>
    </div>
    <div class="track" role="progressbar" aria-label="掌握与跳过的站点" aria-valuenow="${mastered + skipped}" aria-valuemin="0" aria-valuemax="${all.length}">
      <i></i><i></i>
    </div>
    <div class="totals">
      <span><strong>${mastered}</strong> / ${all.length} 已掌握</span>
      <span>跳过 ${skipped}</span>
      <button class="text-link" id="daily" ${ready ? '' : 'disabled'} data-test="review">待复习 ${ready}</button>
    </div>`;
  const [first, second] = $('progress').querySelectorAll('i');
  first.style.width = mastered / all.length * 100 + '%';
  second.style.width = skipped / all.length * 100 + '%';
}

function landing() {
  const missing = nextTest();
  const review = due().length;
  const target = recommendation();
  let title, body, button;
  if (missing.length) {
    const completed = track.length - missing.length;
    title = completed ? '继续小测' : 'Lucca，准备出发！';
    body = completed ? `已测 ${completed} 座岛。接着听一听、选一选。` : '听一听，点选答案，已经会的就跳过。';
    button = `<button class="action primary" id="start-placement" data-test="placement">${completed ? '继续' : '开始'}小测 ${icon('arrow')}</button>`;
  } else if (review) {
    title = '还记得怎么读吗？';
    body = `今天有 ${review} 个站点等你复习。试试看，还能又快又准吗？`;
    button = `<button class="action primary" data-test="review">开始复习 ${icon('repeat')}</button>`;
  } else if (target) {
    title = target.title;
    body = target.tip;
    button = `<button class="action primary" data-lesson="${target.id}">去练一练 ${icon('arrow')}</button>`;
  } else {
    title = '今天的练习完成啦！';
    body = course === 'py' ? '换一组音节，试试一眼就能读出来吗？' : '换几个新词，看看你会不会读。';
    button = `<button class="action primary" data-test="transfer">读读新${course === 'en' ? '词' : '音节'} ${icon('arrow')}</button>`;
  }
  $('island').className = 'paper welcome';
  $('island').innerHTML = `
    ${captain(stars.state.equipped)}
    <div class="invitation"><h2>${title}</h2><p>${body}</p>${button}
      <small>${icon('route')}也可以点小岛，探索${track.length} 组规律</small>
    </div>`;
}

function district() {
  const group = track[selected];
  const locked = !openIsland(selected);
  const previous = track.slice(0, selected).find(g => !g.rules.every(available));
  const notReady = group.rules.some(r => !available(r));
  const order = locked ? `先完成「${previous.name}」解锁航线，可以先来试一试。` : group.description;
  $('island').className = 'paper directory';
  $('island').innerHTML = `
    <div class="island-title"><strong>第 ${pad(selected + 1)} 岛 ${locked ? '· 预览' : ''}</strong>
      <button class="round" data-home aria-label="回到学习计划">${icon('close')}</button>
    </div>
    <h2>${group.name} ${bestStars(best[group.id])}</h2><p>${order}</p>
    <div class="rule-list">${group.rules.map(rule => {
      const s = engine.status(rule.id);
      return `<button data-rule="${rule.id}">
        <span class="tag">${rule.label}${bestStars(best['quick/' + rule.id])}</span>
        <span>${rule.title}${s.attempts || s.known ? `<small>${statusText(s)}</small>` : ''}</span>
        ${icon(s.mastered ? 'check' : 'go')}
      </button>`;
    }).join('')}</div>
    <button class="action boss" data-test="boss" ${locked || notReady ? 'disabled' : ''}>
      ${icon(locked || notReady ? 'lock' : 'trophy')}全岛挑战${bestStars(best['boss/' + group.id])}
    </button>
    <small>${locked ? '按航线依次开岛' : notReady ? '各站初步达标后开启挑战' : '听、读、选，混合闯关'}</small>`;
}

function paintMap() {
  const progress = track.map(g => count(g.rules, s => s.mastered) / g.rules.length);
  const unlocked = track.map((g, i) => openIsland(i));
  $('labels').innerHTML = track.map((g, i) => `
    <button data-group="${g.id}" aria-pressed="${i === selected}" class="${progress[i] === 1 ? 'lit' : unlocked[i] ? 'free' : ''}">
      <b>${progress[i] === 1 ? icon('check') : i + 1}</b><span>${g.name}${best[g.id] ? bestStars(best[g.id]) : ''}</span>
    </button>`).join('');
  selected >= 0 ? district() : landing();
  renderProgress();
  world.update({ count: track.length, selected, progress, unlocked });
}

function selectIsland(index) {
  selected = index;
  effect('wood');
  paintMap();
  if (matchMedia('(max-width: 760px)').matches) {
    $('island').scrollIntoView({ block: 'nearest' });
  }
}

function showMap(index = -1) {
  stop();
  lesson = null;
  selected = index;
  $('station').hidden = true;
  $('map-view').hidden = false;
  refreshCount();
  paintMap();
  pause();
  window.scrollTo(0, 0);
}

function switchTrack(name) {
  course = name;
  track = groups.filter(g => g.course === course);
  ids = track.map(g => g.id);
  for (const btn of document.querySelectorAll('[data-course]')) {
    btn.setAttribute('aria-pressed', btn.dataset.course === name);
  }
  showMap();
}
$('back-map').onclick = () => showMap(selected);

const actions = {
  magic: ['让 e 跳过去', '把 e 移开'],
  digraph: ['合成一个音', '拆开看看'],
  blend: ['滑着读', '分开读'],
  bossy: ['合起来读', '拆开看看'],
  'r-er': ['打开门', '关上门'],
  'py-whole': ['看例字', '藏起例字'],
  'py-single': ['看例字', '藏起例字'],
  short: ['找元音', '放回去'],
  team: ['合起来读', '拆开看看'],
  heart: ['找特别的地方', '藏起来'],
};
const instructions = {
  magic: '点一下 e，听听元音怎么变。',
  digraph: '点一对字母，看看它们怎么合起来。',
  blend: '滑着读，听听每个字母的声音。',
  soft: '换一换后面的字母，听开头。',
  heart: '点词卡，认识下一个例外词。',
};
const currentWord = () => example.base && !active ? example.base : example.word;
function speakWord() {
  const word = currentWord();
  const audioText = word === example.base ? word : example.audioText || word;
  say({ word, audioText, audioKey: example.audioKey }).then(ok => {
    if (ok === false && lesson && word === currentWord()) $('sound-note').textContent = '暂时听不到声音，可请家长读一读。';
  });
}

function choose(index, animate = false) {
  example = lesson.examples[index];
  active = animate;
  updateDemo();
  speakWord();
}

function activate(value) {
  active = value;
  effect(value ? 'spring' : 'wood');
  updateDemo();
  if (active && lesson.group === 'digraph') {
    soundOf(example.focus, example.word.indexOf(example.focus), lesson, example, active);
  } else speakWord();
}

function softSwapIndex() {
  const i = lesson.examples.indexOf(example);
  return i < 3 ? i + 3 : i % 3;
}

function updateDemo() {
  const word = currentWord();
  const canvas = $('demo');
  canvas.dataset.active = active;
  canvas.dataset.word = word;
  canvas.setAttribute('aria-label', word + ' · ' + lesson.tip);
  if (demo) demo.set(lesson, example, active);
  else {
    const letters = $('flat');
    letters.replaceChildren();
    [...word].forEach((text, i) => {
      const button = document.createElement('button');
      button.textContent = text;
      button.onclick = () => soundOf(text, i, lesson, example, active);
      letters.append(button);
    });
  }
  const note = course === 'py' && !active ? '' : example.base && !active ? example.baseSound : example.sound;
  $('speak').innerHTML = `${icon('volume')}<strong>${word}</strong><small>${note || ''}</small>`;
  const labels = actions[lesson.id] || actions[lesson.group] || (course === 'py' ? ['一口读出', '看分块'] : ['找一找', '放回去']);
  $('toggle').innerHTML = icon(active ? 'repeat' : 'spark') + labels[Number(active)];
  $('toggle').setAttribute('aria-pressed', active);
  if (lesson.group === 'soft') {
    $('toggle').innerHTML = icon('repeat') + '换成 ' + lesson.examples[softSwapIndex()].word;
    $('toggle').removeAttribute('aria-pressed');
  }
  const hint = example.base && !active ? instructions.magic : example.hint;
  $('sound-note').textContent = [example.character, hint].filter(Boolean).join(' · ') ||
    instructions[lesson.group] || (course === 'py' ? '点音节，跟着读一遍。' : '点字母听声音，再连起来读。');
  for (const btn of $('examples').children) {
    btn.setAttribute('aria-pressed', lesson.examples[btn.dataset.example] === example);
  }
}

function renderLesson() {
  const group = track[selected];
  const index = group.rules.indexOf(lesson);
  const next = group.rules[(index + 1) % group.rules.length];
  $('place').textContent = `${pad(selected + 1)} · ${group.name}`;
  $('siblings').innerHTML = group.rules.length > 1 ?
    `<button class="text-link" data-lesson="${next.id}">下一站 ${icon('go')}</button>` : '';
  $('guide').innerHTML = `
    <div class="eyebrow">${icon('flag')}第 ${index + 1} / ${group.rules.length} 站</div>
    <h2>${lesson.title}</h2>
    <div class="lesson-best">快练最佳 ${bestStars(best['quick/' + lesson.id])}</div>
    <p class="tip">${lesson.tip}</p>
    <h3>${lesson.group === 'soft' ? '换一换' : course === 'py' ? '换个音节' : '换个词试试'}</h3>
    <div id="examples">${lesson.examples.map((ex, i) => `
      <button data-example="${i}">${ex.blocked ? icon('lock') : ''}${ex.base || ex.word}</button>`).join('')}
    </div>
    <p id="sound-note" aria-live="polite"></p>
    <button id="quick" class="action primary" data-test="quick">${icon('spark')}站点快练${icon('arrow')}</button>`;
  $('explain').querySelector('p').textContent = lesson.parent;
}

function openLesson(id) {
  stop();
  lesson = ruleFor(id);
  selected = ids.indexOf(lesson.group);
  $('map-view').hidden = true;
  $('station').hidden = false;
  $('explain').open = false;
  renderLesson();
  demo ??= createDemo($('demo'), {
    onTap: (text, index) => soundOf(text, index, lesson, example, active),
    onChange: activate,
    onFocus: focus => {
      const i = lesson.examples.findIndex(ex => ex.focus === focus);
      if (i !== -1) choose(i, true);
    },
    onLayout: handle => { $('demo').dataset.handle = JSON.stringify(handle); },
  });
  if (!demo && !$('flat')) {
    $('demo').hidden = true;
    $('demo').insertAdjacentHTML('afterend', '<div id="flat"></div>');
  }
  active = false;
  example = lesson.examples[0];
  pause();
  updateDemo();
  window.scrollTo(0, 0);
}
$('toggle').onclick = () => {
  if (lesson.group === 'soft') choose(softSwapIndex(), true);
  else activate(!active);
};
$('speak').onclick = speakWord;

function afterExam() {
  save();
  refreshCount();
  if (lesson) $('guide').querySelector('.best-stars').outerHTML = bestStars(best['quick/' + lesson.id]);
  else paintMap();
  pause();
}

function finish({ mode, title, tested, assisted, prize, progress }) {
  const { done, correct, fast, cpm } = progress;
  const scored = done - assisted;
  const perfect = prize.rating === 3;
  const target = recommendation();
  let text, follow = '';
  if (mode === 'placement') {
    const passed = tested.filter(id => track.find(g => g.id === id).rules.every(r => engine.status(r.id).known));
    text = `测了 ${tested.length} 组，${passed.length} 组可以跳过。已会的规律以后会抽查。`;
  } else if (mode === 'quick') {
    const status = engine.status(lesson.id);
    text = status.mastered ? '已通过三次延时复查！' :
      status.stage ? '本站已达标。隔一段时间再来复习，看看能不能记牢。' :
      '先读准，再一点点加快。要独立答对，才能点亮这一站。';
    if (available(lesson) && track[selected].rules.every(available) && openIsland(selected)) {
      follow = `<button class="action primary" data-test="boss">${icon('trophy')}全岛挑战</button>`;
    } else if (!available(lesson)) {
      follow = `<button class="action primary" data-test="quick">${icon('repeat')}再练一轮</button>`;
    }
  } else if (mode === 'bonus') {
    text = perfect ? '六题全都又快又准！' : '又完成一段航程，下一次也要仔细听、慢慢读。';
    follow = `<button class="action primary" data-sheet="levels">${icon('route')}回到星星关卡</button>`;
  } else if (mode === 'mistakes') {
    const n = engine.mistakes(ids).length;
    text = n ? `还剩 ${n} 题，下一轮独立答对又够快就能划掉。` : '错题本已经清空了！';
  } else {
    text = perfect ? '这一轮又快又准！' : correct < scored ? '答错的题已放进错题本，记得回来看一看。'
      : '完成了这一轮，下一次再试试独立快速作答。';
  }
  if (!follow && target && target !== lesson) {
    follow = `<button class="action primary" data-lesson="${target.id}">去练 ${target.title} ${icon('arrow')}</button>`;
  }
  const dialog = $('result');
  dialog.innerHTML = `${closeButton}
    <h2 id="result-title">${title}完成</h2>
    ${roundPrize(prize, stars.summary())}
    <div class="results">
      <div><strong>${scored ? correct + '/' + scored : '—'}</strong>答对</div>
      <div><strong>${fast}</strong>又快又准</div>
      <div><strong>${cpm}</strong>每分钟答对</div>
    </div>
    <p>${text}${assisted ? ` 看过答案的 ${assisted} 题未计分。` : ''}</p>
    ${follow || '<button class="action primary" data-home>回到地图</button>'}
    ${follow ? '<button class="text-link" data-home>回到地图</button>' : ''}`;
  dialog.showModal();
  effect('win');
  afterExam();
}

function begin(mode, groupsToTest = ids, level) {
  const opts = { mode, groups: groupsToTest };
  const title = level?.name || modes[mode];
  const targets = mode === 'quick' ? ['quick/' + lesson.id, lesson.group] :
    mode === 'boss' ? ['boss/' + track[selected].id, track[selected].id] :
    [course + '/' + (level?.id || mode)];
  if (mode === 'quick') opts.ruleId = lesson.id;
  if (mode === 'boss') opts.group = track[selected].id;
  if (mode === 'review') opts.dueOnly = true;
  const session = engine.session(opts);
  if (!session.current()) {
    const dialog = $('result');
    dialog.innerHTML = `${closeButton}<h2 id="result-title">本轮没有待练的题</h2>
      <p>可以在家长手册中查看跳过的站点。</p><button class="action" data-home>回到地图</button>`;
    dialog.showModal();
    pause();
    return;
  }
  const round = stars.round();
  let assisted = 0, prize;
  showExam($('exam'), {
    session, mode, title, stars: stars.summary(),
    onAnswer(item, result) {
      if (result.assisted) assisted++;
      const reward = round.answer(result);
      refreshStars(reward);
      // Persist before any animation, including on the very last tap.
      if (!session.current()) prize = round.finish(session.progress(), targets);
      save();
      return reward;
    },
    onDone: () => finish({ mode, title, tested: groupsToTest, assisted, prize, progress: session.progress() }),
    onClose: afterExam,
  });
  pause();
}

function openSheet(page) {
  const sheet = $('sheet');
  sheet.innerHTML = page === 'parents' ? parentPage(track, engine, names[course], stars) :
    page === 'mistakes' ? mistakesPage(engine.mistakes(ids), names[course]) :
    rewardPage(stars, track, course, page === 'levels' ? page : 'collection');
  sheet.showModal();
  sheet.scrollTop = 0;
  stop();
  pause();
}
$('parents').onclick = () => openSheet('parents');
$('mistakes').onclick = () => openSheet('mistakes');
$('sheet').addEventListener('change', event => {
  const el = event.target;
  if (el.dataset.control) {
    engine.override(el.dataset.control, el.value || null);
    save();
    const panel = el.closest('details');
    const pos = $('sheet').querySelector('.sheet-content').scrollTop;
    const idx = [...$('sheet').querySelectorAll('.rule-log')].indexOf(panel);
    $('sheet').innerHTML = parentPage(track, engine, names[course], stars);
    $('sheet').querySelectorAll('.rule-log')[idx].open = true;
    $('sheet').querySelector(`[data-control="${el.dataset.control}"]`).focus({ preventScroll: true });
    $('sheet').querySelector('.sheet-content').scrollTop = pos;
    if (!lesson) paintMap();
  }
});
for (const dialog of [$('sheet'), $('result')]) {
  dialog.addEventListener('close', pause);
}

// The active exam handles its own buttons.
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.closest('#exam') || button.disabled) return;
  const data = button.dataset;
  if (data.pane || data.month || data.equip) {
    if (data.equip) {
      stars.toggle(data.equip);
      save();
      effect('wood');
      if (!lesson && selected < 0) landing();
    }
    const sheet = $('sheet');
    const pane = data.pane || (data.month ? 'calendar' : 'collection');
    sheet.innerHTML = rewardPage(stars, track, course, pane, Number(data.month || 0));
    const target = data.equip ? `[data-equip="${data.equip}"]` : `[data-pane="${pane}"]`;
    sheet.querySelector(target).focus({ preventScroll: true });
    return;
  }
  button.closest('dialog')?.close();
  if (data.course) {
    switchTrack(data.course);
    save();
  } else if ('home' in data) showMap();
  else if (data.group) selectIsland(ids.indexOf(data.group));
  else if (data.rule || data.lesson) openLesson(data.rule || data.lesson);
  else if (data.example) choose(Number(data.example));
  else if (data.sheet) openSheet(data.sheet);
  else if (data.level) {
    const level = stars.level(data.level);
    if (level) begin('bonus', level[course], level);
  } else if (data.diagnose) begin('placement', [data.diagnose]);
  else if (data.test) begin(data.test, button.id === 'start-placement' ? nextTest() : ids);
});
window.addEventListener('pageshow', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  refreshCount();
  if (!lesson && !document.querySelector('dialog[open]')) paintMap();
});
soundSetting();
switchTrack(course);
