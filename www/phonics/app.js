import { alphabet, builderWords, changeAt, chains, decks, isVowel, stages } from './data.js';
import { chime, phoneme, speak, stopAudio, unlock } from './audio.js';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const icon = name => `<svg aria-hidden="true"><use href="#icon-${name}"/></svg>`;

// Keep the same focusable nodes while a row's labels or selection change.
function renderButtons(selector, items, update, separator = '') {
  const row = $(selector);
  const buttons = row.getElementsByTagName('button');
  if (buttons.length !== items.length) {
    row.innerHTML = items.map((_, i) => `<button data-index="${i}"></button>`).join(separator);
  }
  items.forEach((item, i) => update(buttons[i], item, i));
}
function focusNextTile(button) {
  const enabled = [...button.parentElement.querySelectorAll('button:enabled')];
  const next = enabled.find(tile => +tile.dataset.index > +button.dataset.index);
  (next || enabled[0])?.focus();
}

const wrap = (index, length) => (index + length) % length;
const shuffled = list => {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

function load(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Keep working in memory. */ }
}
const url = new URL(location.href);
const query = url.searchParams.get('lang');
let english = (['zh', 'en'].includes(query) ? query : load('lucca-lang')) === 'en';
const tr = (zh, en) => english ? en : zh;
const caption = pair => pair[+english];
const staticLabels = all('[data-en]').map(node => ({
  node, zh: node.getAttribute('aria-label') || node.textContent,
}));
function language() {
  const lang = tr('zh', 'en');
  document.documentElement.lang = tr('zh-CN', 'en');
  document.title = tr('自然拼读 · Phonics · lucca.top', 'Phonics · lucca.top');
  $('meta[name=description]').content = tr('滑动字母积木，练习英语拼读、换字母、高频词与听音拼词。',
    'Slide letter blocks, build word chains, read sight words and spell by ear.');
  for (const { node, zh } of staticLabels) {
    const text = tr(zh, node.dataset.en);
    if (node.hasAttribute('aria-label')) node.setAttribute('aria-label', text);
    else node.textContent = text;
  }
  for (const button of all('[data-lang]')) button.ariaPressed = button.dataset.lang === lang;
  save('lucca-lang', lang);
}

let mode = 'blend';
const blend = { stage: 0, index: 0, magic: false, active: -1, joined: false };
const ladder = { chain: 0, step: 0 };
const build = { stage: 0, index: 0, streak: 0, slots: [] };
const blendWord = () => {
  const item = stages[blend.stage].words[blend.index];
  return blend.magic ? item.long : item;
};
function badge(entry, reveal = true) {
  return (reveal ? `<strong lang="en">${entry.word}</strong>` : '') +
    `<span class="meaning">${icon('book')}${caption(entry.meaning)}</span>`;
}

// The DOM track and the scene share the same model, including mid-gesture
// updates. The track is also a keyboard control when WebGL is available.
const stage = $('#stage'), canvas = $('#stage canvas');
let scene, model;
function draw(state, motion = 'cut') {
  model = state;
  if (scene) return scene.update(state, motion);
  const { parts, slot, joined, magic, active } = state;
  const faces = slot === parts.length ? parts.concat('+') : parts;
  $('#fallback').classList.toggle('joined', !!joined);
  $('#fallback').innerHTML = faces.map((part, i) =>
    `<b class="${tone(part, i, active, joined, magic)} ${i === slot ? 'target' : ''}">${part}</b>`).join('');
}
function fallback() {
  scene?.dispose();
  scene = null;
  canvas.hidden = true;
  $('#fallback').hidden = false;
  stage.dataset.renderer = 'dom';
  if (model) draw(model);
}
async function startStage() {
  try {
    const { createStage } = await import('./stage3d.js');
    scene = await createStage(canvas, fallback);
    if (!scene) return fallback();
    canvas.hidden = false;
    $('#fallback').hidden = true;
    stage.dataset.renderer = 'webgl';
    if (!stage.hidden) draw(model);
  } catch { fallback(); }
}
function tone(part, index, active, joined, magic) {
  if (magic && index === 3) return index === active ? 'silent active' : 'silent';
  if (index === active) return 'active';
  if (magic && index === 1) return 'long';
  if (joined || index < active) return 'passed';
  return isVowel(part) ? 'vowel' : '';
}

let timer, drag;
function interrupt() {
  clearTimeout(timer);
  drag = null;
  stopAudio();
  blend.active = -1;
}
function lesson(state) {
  const level = stages[state.stage];
  $('#lesson').innerHTML = `${caption(level.lesson)}<small class="${state.stage ? '' : 'cvc'}">${level.pattern}</small>`;
  $('#page').innerHTML = `<strong>${state.index + 1}</strong> / ${level.words.length}`;
  renderButtons('#stages', stages, (button, item, i) => {
    button.innerHTML = `<b>${i + 1}</b>${caption(item.name)}`;
    button.ariaPressed = state.stage === i;
  }, '<i></i>');
}

const track = $('#track');
const connector = `<svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
  <path stroke-dasharray="3 6" d="M5 11Q49 36 93 11"/><path d="m84 9 10 2-4 9"/></svg>`;
function renderBlend(motion) {
  lesson(blend);
  const entry = blendWord();
  renderButtons('#track', entry.parts, (button, part, i) => {
    button.lang = 'en';
    button.textContent = part;
    button.ariaLabel = entry.magic && i === 3 ? 'silent e' : null;
  }, connector);
  $('#toggle-e').hidden = blend.stage !== 3;
  $('#toggle-e').ariaPressed = blend.magic;
  const vowel = entry.parts[1];
  $('#magic-tip').hidden = !blend.magic;
  $('#magic-tip').textContent = tr(`词尾的 e 不发音，${vowel} 读长音。`, `The silent e makes ${vowel} say its name.`);
  $('#sounds').hidden = blend.stage !== 0;
  updateBlend(motion);
}
function updateBlend(motion) {
  const entry = blendWord();
  const { active, joined, magic } = blend;
  all('#track button').forEach((button, i) => {
    button.className = tone(entry.parts[i], i, active, joined, magic);
    button.ariaPressed = i === active;
  });
  all('#track svg').forEach((line, i) => line.classList.toggle('passed', joined || active > i));
  $('#blend-message').innerHTML = joined || magic && active < 0 ? badge(entry) :
    icon('hand') + tr('从左向右滑动，把声音连起来', 'Slide from left to right to blend the sounds');
  draw({ parts: entry.parts, active, joined, magic }, motion);
}
function soundAt(i) {
  const entry = blendWord();
  blend.active = entry.magic && i === 3 ? 1 : i;
  blend.joined = false;
  if (entry.magic && i === 3) speak(entry);
  else phoneme(entry, i);
  updateBlend('blend');
}
function join() {
  blend.active = -1;
  blend.joined = true;
  updateBlend('join');
  speak(blendWord());
}
$('#play-blend').onclick = () => {
  interrupt();
  unlock();
  const entry = blendWord();
  const count = entry.parts.length - (entry.magic ? 1 : 0);
  let next = 0;
  function play() {
    if (next === count) return join();
    soundAt(next++);
    timer = setTimeout(play, 410);
  }
  play();
};
$('#read').onclick = () => { interrupt(); join(); };
$('#toggle-e').onclick = () => {
  interrupt();
  unlock();
  blend.magic = !blend.magic;
  blend.joined = false;
  renderBlend('magic');
  timer = setTimeout(() => speak(blendWord()), blend.magic ? 810 : 360);
};

function indexAt(surface, x) {
  const bounds = surface.getBoundingClientRect();
  const fraction = (x - bounds.left) / bounds.width;
  if (surface === stage && scene) return scene.slotAt(fraction, model.parts.length);
  const boxes = [...surface.querySelectorAll(surface === stage ? 'b' : 'button')]
    .map(tile => tile.getBoundingClientRect());
  return boxes.findIndex((r, i) => !boxes[i + 1] || x < (r.right + boxes[i + 1].left) / 2);
}
for (const surface of [stage, track]) {
  surface.onpointerdown = event => {
    if (mode !== 'blend' || !event.isPrimary || event.button !== 0) return;
    interrupt();
    surface.setPointerCapture(event.pointerId);
    const first = indexAt(surface, event.clientX);
    drag = { id: event.pointerId, first, index: first };
    soundAt(first);
  };
  surface.onpointermove = event => {
    if (event.pointerId !== drag?.id) return;
    const i = indexAt(surface, event.clientX);
    if (i === drag.index) return;
    drag.index = i;
    if (i === 0) drag.first = 0;
    if (blend.magic && i === blendWord().parts.length - 1) {
      blend.active = i;
      updateBlend('blend');
    } else soundAt(i);
  };
  surface.onlostpointercapture = surface.onpointercancel = surface.onpointerup = event => {
    if (event.pointerId !== drag?.id) return;
    const last = blendWord().parts.length - 1;
    const complete = event.type === 'pointerup' && drag.first === 0 &&
      (drag.index === last || blend.magic && drag.index === last - 1);
    drag = null;
    timer = setTimeout(() => {
      if (complete) join();
      else { blend.active = -1; updateBlend('blend'); }
    }, complete ? 175 : 300);
  };
}
// Pointer capture owns real drags. A keyboard or assistive activation has no pointer.
track.onclick = event => {
  const tile = event.target.closest('button');
  if (!tile || event.detail) return;
  interrupt();
  soundAt(+tile.dataset.index);
  timer = setTimeout(() => { blend.active = -1; updateBlend('blend'); }, 350);
};

renderButtons('#letters', Object.keys(alphabet), (button, letter) => {
  button.dataset.index = button.textContent = letter;
  button.ariaPressed = false;
});
$('#letters').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  interrupt();
  updateBlend('blend');
  const part = button.dataset.index, word = alphabet[part];
  for (const tile of all('#letters button')) tile.ariaPressed = button === tile;
  $('#example').textContent = part + ' · ' + word;
  phoneme({ word, parts: [part] }, 0);
  timer = setTimeout(() => speak({ word }), 430);
};

function alternatives(answer, pool, count) {
  return shuffled([...new Set(pool)].filter(t => !answer.includes(t))).slice(0, count);
}
function resetChain(index) {
  ladder.chain = index;
  ladder.step = 0;
  $('#ladder').replaceChildren();
}
function renderChain(motion) {
  const { chain, step } = ladder;
  const { name, steps } = chains[chain];
  const now = steps[step], next = steps[step + 1];
  const slot = next ? changeAt(now, next) : -1;
  renderButtons('#chains', chains, (button, item, i) => {
    button.textContent = i + 1;
    button.ariaPressed = chain === i;
    button.ariaLabel = `${i + 1} · ${caption(item.name)}`;
  });
  $('#lesson').textContent = caption(name);
  $('#score').textContent = tr('第 ' + (step + 1) + ' 步', 'Step ' + (step + 1)) + ' / ' + steps.length;
  const list = $('#ladder');
  if (!list.childElementCount) {
    list.style.setProperty('--steps', steps.length);
    list.innerHTML = steps.map((_, i) => `<li aria-hidden="true" data-step="${i + 1}"></li>`).join('');
  }
  const rung = list.children[step];
  const newStep = !rung.firstElementChild;
  if (newStep) {
    rung.previousElementSibling?.removeAttribute('aria-current');
    rung.removeAttribute('data-step');
    rung.removeAttribute('aria-hidden');
    rung.setAttribute('aria-current', 'step');
    rung.innerHTML = `<button lang="en" data-index="${step}">${now.word}</button>`;
  }
  draw({ parts: now.parts, chain: true, slot }, motion);
  if (!next) {
    $('#target').innerHTML = icon('tick') + tr('词链完成！', 'Chain complete!');
    renderButtons('#candidates', [tr('再来一次', 'Play again')], (button, label) => {
      button.className = 'repeat';
      button.innerHTML = icon('reset') + label;
    });
    return;
  }
  const answer = next.parts[slot] || '-';
  const operation = answer === '-' ? tr('去掉一个字母', 'Drop a letter') :
    slot === now.parts.length ? tr('加一个字母', 'Add a letter') : tr('换一块积木', 'Swap a tile');
  const target = $('#target');
  if (!target.querySelector('button')) target.innerHTML = '<span></span><button lang="en"></button>';
  target.firstElementChild.textContent = operation + tr('，变成', ' to make');
  target.lastElementChild.innerHTML = icon('speak') + next.word;
  if (newStep) {
    const pool = isVowel(answer) ? ['a','e','i','o','u','ai','oa','oo'] : ['b','t','p','sh','ch','m','f','r'];
    const options = shuffled([answer, ...alternatives([answer, now.parts[slot]], pool, 2)]);
    renderButtons('#candidates', options, (button, part) => {
      button.disabled = false;
      button.className = '';
      button.dataset.part = part;
      button.textContent = part === '-' ? '− ' + now.parts[slot] : part;
    });
  }
}
$('#target').onclick = event => {
  if (event.target.closest('button')) speak(chains[ladder.chain].steps[ladder.step + 1]);
};
$('#ladder').onclick = event => {
  const button = event.target.closest('button');
  if (button) speak(chains[ladder.chain].steps[button.dataset.index]);
};
$('#candidates').onclick = event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { steps } = chains[ladder.chain];
  const now = steps[ladder.step], next = steps[ladder.step + 1];
  const focused = button === document.activeElement;
  if (!next) resetChain(ladder.chain);
  else if ((next.parts[changeAt(now, next)] || '-') !== button.dataset.part) {
    button.classList.add('wrong');
    button.disabled = true;
    if (focused) focusNextTile(button);
    return;
  } else ladder.step++;
  renderChain(next ? 'swap' : 'cut');
  if (focused) $('#candidates button').focus();
  if (next) speak(next);
};

// Store only completed bests and words that still need practice. A round
// keeps its own shuffled queue so edits to the weak deck cannot skip a card.
const key = 'lucca_phonics_v1';
const known = new Set(decks.flat());
function parseProgress(raw) {
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !Array.isArray(data.best) || data.best.length !== decks.length + 1 ||
      !data.best.every(n => Number.isSafeInteger(n) && n >= 0) ||
      !Array.isArray(data.weak) || !data.weak.every(word => known.has(word))) throw Error('Invalid record');
  return { version: 1, best: data.best, weak: [...new Set(data.weak)] };
}
let progress;
try { progress = parseProgress(load(key)); }
catch { progress = { version: 1, best: Array(decks.length + 1).fill(0), weak: [] }; }
const persist = () => save(key, JSON.stringify(progress));
const round = { deck: 0, remaining: 60000, clock: null, score: 0, queue: [] };
const cards = () => decks[round.deck] || progress.weak;
function resetRound(deck = round.deck) {
  clearInterval(round.clock);
  Object.assign(round, { deck, clock: null, remaining: 60000, done: false, score: 0, queue: shuffled(decks[deck] || progress.weak) });
}
function tick() {
  if (round.clock) round.remaining = Math.max(0, round.deadline - performance.now());
  const seconds = Math.ceil(round.remaining / 1000);
  $('#time').textContent = seconds === 60 ? '1:00' : '0:' + String(seconds).padStart(2, '0');
  $('progress').value = seconds;
  if (!seconds && !round.done) finishRound();
}
function finishRound() {
  clearInterval(round.clock);
  round.clock = null;
  round.done = true;
  progress.best[round.deck] = Math.max(progress.best[round.deck], round.score);
  persist();
  renderSight();
}
function pause() {
  if (!round.clock) return;
  tick();
  clearInterval(round.clock);
  round.clock = null;
  if (mode === 'sight') renderSight();
}
function renderSight() {
  const running = !!round.clock, card = round.queue[0];
  const labels = decks.map((_, i) => tr('第 ' + (i + 1) + ' 组', 'Deck ' + (i + 1)));
  labels.push(tr('易错词', 'Weak words') + ' (' + progress.weak.length + ')');
  renderButtons('#decks', labels, (button, label, i) => {
    button.textContent = label;
    button.ariaPressed = round.deck === i;
  });
  $('#lesson').textContent = tr('1 分钟闪卡', '1-minute cards');
  $('#score').textContent = tr('秒认 ', 'Got ') + round.score + tr(' · 最佳 ', ' · Best ') + progress.best[round.deck];
  $('#start').innerHTML = running ? icon('pause') + tr('暂停', 'Pause') :
    icon('play') + (round.remaining < 60000 && !round.done ? tr('继续', 'Resume') : tr('开始', 'Start'));
  const focused = document.activeElement;
  $('#start').disabled = !cards().length;
  $('#card').textContent = round.done ? round.score : card || '—';
  $('#card').classList.toggle('long', card?.length > 5);
  $('#speak-card').disabled = !card || round.done;
  $('#again').disabled = $('#got').disabled = !running;
  if ($('#sight').contains(focused) && focused.disabled) {
    ($('#start:enabled') || $('#decks [aria-pressed=true]')).focus();
  }
  $('#round').textContent = round.done ? tr('完成！秒认 ' + round.score + ' 个词。', 'Finished! You got ' + round.score + ' words.') :
    !card ? tr('选择“再练”的词会出现在这里。', 'Choose “Practice again” to add a word here.') :
    tr('左方向键再练，右方向键或空格秒认，R 朗读', 'Left to retry · Right or Space if known · R to speak');
  tick();
}
$('#start').onclick = () => {
  if (round.clock) return pause();
  if (round.done) resetRound();
  round.deadline = performance.now() + round.remaining;
  round.clock = setInterval(tick, 125);
  renderSight();
};
$('#reset').onclick = () => { stopAudio(); resetRound(); renderSight(); };
$('#speak-card').onclick = () => speak({ word: round.queue[0] });
function mark(got) {
  tick();
  if (!round.clock) return;
  stopAudio();
  const word = round.queue.shift();
  if (got) {
    round.score++;
    progress.weak = progress.weak.filter(w => w !== word);
    chime();
  } else if (!progress.weak.includes(word)) progress.weak.push(word);
  persist();
  if (!cards().length) return finishRound();
  if (!round.queue.length) {
    round.queue = shuffled(cards());
    if (round.queue[0] === word) round.queue.push(round.queue.shift());
  }
  renderSight();
}
$('#got').onclick = () => mark(true);
$('#again').onclick = () => mark(false);
document.addEventListener('keydown', event => {
  if (mode !== 'sight' || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  const control = event.target?.closest?.('button, a, summary, input, textarea');
  if (control?.matches('input, textarea')) return;
  if (event.code === 'Space' && control && control.id !== 'got') return;
  if (event.code === 'KeyR') $('#speak-card').click();
  else if (round.clock && ['ArrowRight', 'ArrowLeft', 'Space'].includes(event.code)) {
    event.preventDefault();
    mark(event.code !== 'ArrowLeft');
  }
});
$('#export').onclick = () => {
  const file = new Blob([JSON.stringify(progress, null, 2) + '\n'], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = key + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
$('#import').onclick = () => { pause(); $('#file').click(); };
$('#file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    if (file.size > 65536) throw Error('Record too large');
    progress = parseProgress(await file.text());
    persist();
    resetRound();
    if (mode === 'sight') renderSight();
    $('#notice').textContent = tr('已导入记录', 'Records imported');
  } catch {
    $('#notice').textContent = tr('记录无效，原记录已保留', 'Invalid file. Records unchanged.');
  }
};

const buildWord = () => builderWords[build.stage][build.index];
function resetBuilder() {
  const { parts } = buildWord();
  const extras = alternatives(parts, ['a','e','o','u','i','n','p','m','l','s','d','r','sh','ch'], 5 - parts.length);
  build.tiles = shuffled(parts.concat(extras));
  build.slots = parts.map(() => null);
  build.hint = -1;
  build.done = build.error = build.listened = false;
}
function renderBuild() {
  lesson(build);
  const entry = buildWord();
  $('#streak').textContent = tr('连续答对 ', 'Streak ') + build.streak;
  $('#builder-message').innerHTML = build.done ? badge(entry) : build.error ?
    tr('点一下放错的积木，再试一次', 'Tap a misplaced tile to try again') : build.listened ? badge(entry, false) :
    tr('先听读音，再按顺序选择积木', 'Listen, then tap the tiles in order');
  renderButtons('#slots', build.slots, (button, tile, i) => {
    const part = build.tiles[tile];
    button.className = build.done ? 'correct' : build.error && part !== entry.parts[i] ? 'wrong' : '';
    button.disabled = tile === null || build.done;
    button.ariaLabel = `${i + 1} ${part || tr('空位', 'empty')}`;
    button.textContent = part || '';
  });
  renderButtons('#bank', build.tiles, (button, part, i) => {
    button.classList.toggle('hint', build.hint === i);
    button.disabled = build.slots.includes(i) || build.done;
    button.textContent = part;
  });
  $('#hint').disabled = build.done;
  $('#next-build').classList.toggle('ready', build.done);
}
for (const id of ['listen', 'slow']) {
  $('#' + id).onclick = () => {
    build.listened = true;
    speak(buildWord(), id === 'slow');
    renderBuild();
  };
}
$('#slots').onclick = event => {
  const button = event.target.closest('button:enabled');
  if (!button) return;
  const focused = button === document.activeElement;
  const tile = build.slots[button.dataset.index];
  build.slots[button.dataset.index] = null;
  build.error = false;
  build.hint = -1;
  renderBuild();
  if (focused) $('#bank').children[tile].focus();
};
$('#bank').onclick = event => {
  const button = event.target.closest('button:enabled');
  const i = build.slots.indexOf(null);
  if (!button || i === -1) return;
  const focused = button === document.activeElement;
  const tile = +button.dataset.index;
  build.slots[i] = tile;
  build.hint = -1;
  const entry = buildWord();
  if (!build.slots.includes(null)) {
    build.done = entry.parts.every((part, index) => part === build.tiles[build.slots[index]]);
    build.error = !build.done;
    build.streak = build.done ? build.streak + 1 : 0;
    if (build.done) {
      speak(entry);
      // Leave room for up to four synthesized sounds. Replaying cancels the tone.
      chime(1.1);
    }
  } else if (entry.parts[i] === build.tiles[tile]) phoneme(entry, i);
  else phoneme({ word: '', parts: [build.tiles[tile]] }, 0);
  renderBuild();
  if (focused) {
    if (build.done) $('#next-build').focus();
    else if (build.error) $('#slots .wrong').focus();
    else focusNextTile(button);
  }
};
$('#hint').onclick = () => {
  const entry = buildWord();
  const i = entry.parts.findIndex((part, index) => part !== build.tiles[build.slots[index]]);
  build.slots[i] = null;
  const tile = build.tiles.indexOf(entry.parts[i]);
  const misplaced = build.slots.indexOf(tile);
  if (misplaced >= 0) build.slots[misplaced] = null;
  build.hint = tile;
  build.error = false;
  build.listened = true;
  phoneme(entry, i);
  renderBuild();
};

function render() {
  for (const button of all('[data-mode]')) {
    const name = button.dataset.mode;
    button.ariaPressed = mode === name;
    $('#' + name).hidden = mode !== name;
  }
  $('#paging').hidden = mode !== 'blend';
  $('#score').hidden = mode !== 'sight' && mode !== 'chain';
  $('#streak').hidden = mode !== 'build';
  $('#stages').hidden = mode === 'chain' || mode === 'sight';
  $('#decks').hidden = $('#records').hidden = mode !== 'sight';
  $('#chains').hidden = mode !== 'chain';
  $('#sounds').hidden = mode !== 'blend' || blend.stage !== 0;
  stage.hidden = mode !== 'blend' && mode !== 'chain';
  stage.style.cursor = mode === 'chain' ? 'default' : '';
  if (stage.hidden) scene?.pause();
  if (mode === 'blend') renderBlend();
  if (mode === 'chain') renderChain();
  if (mode === 'sight') renderSight();
  if (mode === 'build') renderBuild();
}
function changeWord(delta, nextStage) {
  interrupt();
  const state = mode === 'blend' ? blend : build;
  if (nextStage !== undefined) {
    state.stage = nextStage;
    state.index = 0;
  } else state.index = wrap(state.index + delta, stages[state.stage].words.length);
  if (mode === 'blend') {
    blend.magic = blend.joined = false;
    renderBlend();
  } else {
    resetBuilder();
    renderBuild();
  }
}
$('#previous').onclick = () => changeWord(-1);
$('#forward').onclick = $('#next-build').onclick = () => changeWord(1);
for (const bar of all('.choices')) {
  bar.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    const i = +button.dataset.index;
    interrupt();
    if (bar.id === 'stages') return changeWord(0, i);
    if (bar.id === 'chains') resetChain(i);
    if (bar.id === 'decks') resetRound(i);
    render();
  };
}
for (const button of all('[data-mode]')) {
  button.onclick = () => {
    if (mode === button.dataset.mode) return;
    interrupt();
    pause();
    mode = button.dataset.mode;
    render();
  };
}
for (const button of all('[data-lang]')) {
  button.onclick = () => {
    interrupt();
    english = button.dataset.lang === 'en';
    url.searchParams.set('lang', button.dataset.lang);
    history.replaceState(null, '', url);
    language();
    $('#notice').textContent = '';
    render();
  };
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    interrupt();
    pause();
    scene?.pause();
  } else render();
});
window.addEventListener('pagehide', event => {
  interrupt();
  pause();
  if (!event.persisted) scene?.dispose();
});
language();
resetBuilder();
resetRound();
render();
startStage();
