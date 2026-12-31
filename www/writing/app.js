import { strokeChoices, themes } from './lessons.js';
import { strokes } from './strokes.js';
import { matchesStroke } from './match.js';
import { bindPad, diagram, prepare, strokeIcon } from './pad.js';
import { chime, setSound, speak, stopSpeech, unlockSound } from './audio.js';

const $ = selector => document.querySelector(selector);
const pad = $('#pad');
const bank = $('#bank-dialog');
const shelf = $('#shelf');
const entries = themes.flatMap(t => t.entries);
const state = {
  mode:'trace', gridType:'tian', tool:'brush',
  step:0, nudge:1, copies:[], compare:false,
};
const { redraw, cancel } = bindPad(pad, state, commit);
let current, group, names, character, pinyin, sound = true;

function button(label, action, title) {
  const el = document.createElement('button');
  el.textContent = label;
  if (title) {
    el.title = title;
    el.setAttribute('aria-label', title);
  }
  el.onclick = action;
  return el;
}

function icon(el, symbol, label) {
  el.querySelector('use').setAttribute('href', '#' + symbol);
  el.title = label;
  el.setAttribute('aria-label', label);
}

function selectOption(key, value) {
  for (const el of document.querySelectorAll('button[data-' + key + ']')) {
    el.setAttribute('aria-pressed', el.dataset[key] === value);
  }
  pad.dataset[key] = value;
}

let messageTimer;
async function pronounce(text, reading) {
  $('#notice').hidden = true;
  if (await speak(text, reading)) return;
  clearTimeout(messageTimer);
  $('#notice').textContent = '这台设备暂时不能朗读';
  $('#notice').hidden = false;
  messageTimer = setTimeout(() => { $('#notice').hidden = true; }, 2400);
}
$('#speak').onclick = () => pronounce(character, pinyin);
$('#sound').onclick = () => {
  sound = !sound;
  setSound(sound);
  if (sound) {
    unlockSound();
    chime(false);
  }
  icon($('#sound'), sound ? 'volume' : 'mute', '提示音');
  $('#sound').setAttribute('aria-pressed', sound);
};

// Count each finished sheet, including repeat attempts at the same character.
const shelfKey = 'lucca.writing.today';
let today = {}, sessionOnly = false;
function refreshShelf() {
  const day = new Date().toDateString();
  if (!sessionOnly || today.day !== day) {
    today = { day, items:[] };
    try {
      const saved = JSON.parse(localStorage.getItem(shelfKey));
      if (saved?.day === day && Array.isArray(saved.items)) {
        today.items = saved.items.filter(c => typeof c === 'string' && Object.hasOwn(strokes,c));
      }
    } catch { /* Ignore corrupt or unavailable browser data. */ }
  }
  $('#count').textContent = today.items.length;
  markBank();
  if (shelf.open) showCollection();
}

function stamp() {
  refreshShelf();
  today.items.push(character);
  $('#count').textContent = today.items.length;
  try { localStorage.setItem(shelfKey, JSON.stringify(today)); } catch { sessionOnly = true; }
  markBank();
  chime(true);
}

window.addEventListener('storage', event => {
  if (!event.key || event.key === shelfKey) refreshShelf();
});
window.addEventListener('pageshow', refreshShelf);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshShelf(); });
function showCollection() {
  const collection = $('#collection');
  collection.replaceChildren();
  if (!today.items.length) collection.textContent = '选完一个字的笔画，就能在这里盖章啦！';
  for (const c of today.items.slice().reverse()) {
    const item = button(c, () => {
      shelf.close();
      choose(c);
    }, '再练一次' + c);
    collection.append(item);
  }
}
$('#shelf-open').onclick = () => {
  refreshShelf();
  showCollection();
  shelf.showModal();
};

function markBank() {
  for (const el of document.querySelectorAll('#bank [data-char]')) {
    el.classList.toggle('practiced', today.items.includes(el.dataset.char));
    el.setAttribute('aria-pressed', el.dataset.char === character);
  }
}

function closeThemes() {
  $('#themes').hidden = true;
  $('#theme-open').setAttribute('aria-expanded','false');
}

function showGroup(index) {
  group = index;
  closeThemes();
  $('#theme-open span').textContent = themes[index].title;
  selectOption('theme', String(index));
  const list = $('#bank');
  list.replaceChildren();
  for (const [c] of themes[group].entries) {
    const cell = button('', () => choose(c), c);
    cell.dataset.char = c;
    const sample = document.createElement('canvas');
    sample.width = sample.height = 104;
    diagram(sample, prepare(strokes[c]));
    cell.append(sample);
    list.append(cell);
  }
  const random = button('', () => {
    const others = themes[group].entries.filter(e => e[0] !== character);
    choose(others[Math.floor(Math.random() * others.length)][0]);
  });
  random.innerHTML = '<svg><use href="#swap"/></svg>随机';
  list.append(random);
  markBank();
}

themes.forEach(({title}, index) => {
  const el = button(title, () => {
    showGroup(index);
    $('#theme-open').focus();
  });
  el.dataset.theme = index;
  $('#themes').append(el);
});
$('#theme-open').onclick = () => {
  if (!$('#themes').hidden) return closeThemes();
  $('#themes').hidden = false;
  $('#theme-open').setAttribute('aria-expanded', 'true');
};
document.addEventListener('click', event => {
  if (!event.target.closest('#theme-open')) closeThemes();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('#themes').hidden) {
    event.preventDefault();
    closeThemes();
    $('#theme-open').focus();
  }
});

$('#bank-open').onclick = () => {
  bank.append($('#library'));
  bank.showModal();
};
$('#bank-close').onclick = () => bank.close();
bank.onclose = () => {
  closeThemes();
  $('#library-home').append($('#library'));
};
matchMedia('(min-width: 1000px)').onchange = () => bank.close();
for (const popup of [bank, shelf]) {
  popup.onclick = event => {
    if (event.target === popup) popup.close();
  };
}

function choose(c) {
  stopSpeech();
  cancel();
  stopMotion();
  if (bank.open) bank.close();
  current = entries.findIndex(e => e[0] === c);
  const [, reading, cue, words, sequence] = entries[current];
  character = c;
  pinyin = reading;
  names = sequence.split(' ');
  state.glyph = prepare(strokes[c]);
  setStep(0);
  state.copies = [];
  state.compare = false;
  const index = themes.findIndex(t => t.entries.includes(entries[current]));
  if (group !== index) showGroup(index);
  else markBank();

  pad.dataset.char = c;
  $('#cue').textContent = cue;
  $('#pinyin').textContent = pinyin;
  $('#total').textContent = '共 ' + names.length + ' 画';
  $('#speak').setAttribute('aria-label', '听' + c + '的读音');
  $('#words').replaceChildren(...words.map(w => button(w, () => pronounce(w), '听读词语' + w)));
  diagram($('#reference'), state.glyph);
  $('#reference').setAttribute('aria-label', '范字' + c);
  $('#steps').replaceChildren(...names.map((name, i) => {
    const el = button('', () => changeMode('demo', i), '看第' + (i+1) + '笔，' + name);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 110;
    diagram(canvas, state.glyph, i);
    el.append(canvas);
    return el;
  }));
  changeMode(state.mode);
}

function move(delta) {
  choose(entries[(current + delta + entries.length) % entries.length][0]);
}
$('#prev').onclick = () => move(-1);
$('#next').onclick = () => move(1);

function setStep(step) {
  state.step = step;
  const choices = $('#choices');
  choices.replaceChildren();
  if (step === names.length) return;
  for (const { zi, name, index } of strokeChoices(character, names, step)) {
    const option = button(name, () => {
      cancel();
      unlockSound();
      option.disabled = true;
      answer(name === names[step]);
    });
    const sample = document.createElement('canvas');
    sample.width = 120;
    sample.height = 60;
    strokeIcon(sample, strokes[zi].paths[index]);
    option.prepend(sample);
    choices.append(option);
  }
}

function update() {
  const { mode, demo, step, copies, compare } = state;
  const copying = mode === 'copy', watching = mode === 'demo';
  const done = mode === 'trace' && step === names.length;
  const number = watching ? demo.index : step;
  pad.dataset.step = copying ? copies.length : number;
  $('#seal').hidden = !done;
  $('#choices').hidden = copying || watching || done;
  $('#compare').hidden = !copying;
  $('#compare').setAttribute('aria-pressed', compare);
  $('#playback').hidden = !watching;
  $('#undo').hidden = !copying;
  $('#undo').disabled = !copies.length;
  icon($('#reset'), 'erase', watching ? '重播' : '重写');
  if (watching) icon($('#playback'), demo.playing ? 'pause' : 'play', demo.playing ? '暂停' : '播放');

  const badge = $('#badge'), hint = $('#hint');
  badge.hidden = copying;
  if (done) {
    badge.textContent = '练好啦！';
    hint.textContent = '试试下一个字吧';
  } else if (copying) {
    hint.textContent = compare ? '比一比' : '随手画一画';
  } else if (watching) {
    badge.textContent = '第 ' + (number+1) + ' 笔 · ' + names[number];
    hint.textContent = '';
  } else {
    badge.textContent = '第 ' + (step+1) + ' 笔';
    hint.textContent = state.nudge === 1 ? '选红色笔画' : '看箭头再选';
  }
  pad.setAttribute('aria-label', character + '，' + (badge.hidden ? '' : badge.textContent) + hint.textContent);

  const steps = $('#steps');
  Array.from(steps.children).forEach((el, i) => {
    const active = !copying && !done && number === i;
    el.setAttribute('aria-current', active ? 'step' : 'false');
    if (active) {
      const x = el.offsetLeft;
      if (x < steps.scrollLeft || x + el.offsetWidth > steps.scrollLeft + steps.clientWidth) {
        steps.scrollLeft = x - (steps.clientWidth - el.offsetWidth) / 2;
      }
    }
  });
  redraw();
}

let motion;
function stopMotion() {
  cancelAnimationFrame(motion);
  state.nudge = 1;
}

function demoFrame(time) {
  const demo = state.demo;
  if (!demo.last) demo.last = time;
  demo.elapsed += Math.min(64, time - demo.last);
  demo.last = time;
  const duration = 440 + state.glyph[demo.index].length * 1.25;
  demo.progress = Math.min(1, demo.elapsed / duration);
  if (demo.elapsed > duration + 420) {
    if (demo.single || demo.index === names.length-1) {
      demo.playing = false;
      demo.ended = true;
    } else {
      demo.index++;
      demo.progress = demo.elapsed = 0;
    }
    update();
  }
  redraw();
  if (demo.playing) motion = requestAnimationFrame(demoFrame);
}

function changeMode(mode, index) {
  cancel();
  stopMotion();
  state.mode = mode;
  selectOption('mode', mode);
  if (mode === 'demo') {
    state.demo = { index:index ?? 0, single:index !== undefined, elapsed:0, progress:0, playing:true };
    motion = requestAnimationFrame(demoFrame);
  }
  update();
}

$('#playback').onclick = () => {
  const demo = state.demo;
  if (demo.ended) return changeMode('demo', demo.single ? demo.index : undefined);
  demo.playing = !demo.playing;
  demo.last = 0;
  if (demo.playing) motion = requestAnimationFrame(demoFrame);
  else stopMotion();
  update();
};

function commit(stroke) {
  if (state.mode === 'copy') {
    state.copies.push(stroke);
    update();
  } else {
    answer(matchesStroke(stroke.points, state.glyph[state.step].points));
  }
}

function answer(correct) {
  stopMotion();
  if (correct) {
    setStep(state.step + 1);
    if (state.step === names.length) stamp();
    else chime(false);
  } else {
    const start = performance.now();
    function nudge(time) {
      state.nudge = Math.max(.08, Math.min(1, (time - start) / 900));
      if (state.nudge < 1) motion = requestAnimationFrame(nudge);
      else update();
      redraw();
    }
    nudge(start);
  }
  update();
}

$('#compare').onclick = () => {
  state.compare = !state.compare;
  update();
};
$('#reset').onclick = () => {
  cancel();
  stopMotion();
  if (state.mode === 'demo') return changeMode('demo');
  if (state.mode === 'copy') {
    state.copies = [];
    state.compare = false;
  } else setStep(0);
  update();
};
$('#undo').onclick = () => {
  cancel();
  stopMotion();
  state.copies.pop();
  update();
};
for (const el of document.querySelectorAll('button[data-mode]')) {
  el.onclick = () => changeMode(el.dataset.mode);
}
for (const [key, field] of [['grid','gridType'],['tool','tool']]) {
  for (const el of document.querySelectorAll('button[data-' + key + ']')) {
    el.onclick = () => {
      state[field] = el.dataset[key];
      selectOption(key, state[field]);
      redraw();
    };
  }
  selectOption(key, state[field]);
}
refreshShelf();
choose('木');
