import { t, choices, icon, createStage } from './ui.js';
import { setupSound } from './sound.js';
import { balance } from './labs/balance.js';
import { rectangles, pairUp, figurate } from './labs/number-theory.js';
import { crossing, fractions, equationJumps } from './labs/number-line.js';
import { circle, hill } from './labs/integral.js';
import { derivative } from './labs/derivative.js';
import { blocks, pythagoras, triangle } from './labs/geometry.js';
import { galton } from './labs/galton.js';

const $ = selector => document.querySelector(selector);
const tabs = [...document.querySelectorAll('[data-lab]')];
const saved = new Map();
const speak = $('#speak');
const mute = $('#mute');
const synth = window.speechSynthesis;
let narration;
setupSound(mute);

globalThis.addEventListener?.('lucca:guide', stopVoice);
function stopVoice() {
  globalThis.LuccaVoice?.stopReading();
  if (!narration) return;
  narration = null;
  speak.setAttribute('aria-pressed', 'false');
  synth?.cancel?.();
}

speak.disabled = !globalThis.LuccaVoice && (!synth?.speak || !window.SpeechSynthesisUtterance);
speak.addEventListener('click', () => {
  if (narration) return stopVoice();
  if (document.hidden) return;
  const text = [$('#idea'), $('#use')].map(p => p.textContent).join(' ');
  if (globalThis.LuccaVoice?.has(text, t('zh','en'))) {
    narration = speak;
    speak.setAttribute('aria-pressed', 'true');
    LuccaVoice.play(text, t('zh','en'), {
      done() { narration = null; speak.setAttribute('aria-pressed', 'false'); },
      fallback: () => synthesize(text),
    });
  } else synthesize(text);
});
function synthesize(text) {
  if (!synth?.speak || !window.SpeechSynthesisUtterance) return;
  const voice = new SpeechSynthesisUtterance(text);
  voice.lang = t('zh-CN', 'en-US');
  voice.rate = .96;
  voice.pitch = 1.08;
  // A cancelled utterance may finish after its replacement has started.
  const finish = () => {
    if (narration !== voice) return;
    narration = null;
    speak.setAttribute('aria-pressed', 'false');
  };
  voice.addEventListener('end', finish);
  voice.addEventListener('error', finish);
  narration = voice;
  speak.setAttribute('aria-pressed', 'true');
  try {
    synth.cancel?.();
    synth.speak(voice);
  } catch { finish(); }
}
let current, stage, announcement;
const labs = {
  balance: [['代数', 'Algebra'], ['天平解方程', 'Balance equations'], [balance]],
  'number-theory': [['方块数论', 'Number theory'], ['拼数与分组', 'Number Blocks'], [rectangles, pairUp, figurate],
    [['因数矩形', 'Rectangles'], ['奇与偶', 'Odd & even'], ['形状数', 'Shapes']]],
  'number-line': [['数与位置', 'Numbers'], ['数轴上的数', 'Number line'], [crossing, fractions, equationJumps],
    [['穿过零点', 'Cross zero'], ['分数放大镜', 'Fractions'], ['方程跳跃', 'Jumps']]],
  integral: [['微积分 · 积分', 'Calculus · Integral'], ['切细再拼起来', 'Slice and fit'], [circle, hill],
    [['切圆拼图', 'Circle slices'], ['山坡面积', 'Hill area']]],
  derivative: [['微积分 · 导数', 'Calculus · Derivative'], ['山坡小车与切线', 'Cart and tangent'], [derivative]],
  geometry: [['几何', 'Geometry'], ['立体与平面', 'Exploring shapes'], [blocks, pythagoras, triangle],
    [['积木体积', 'Volume'], ['勾股拼图', 'Pythagoras'], ['三角形变形', 'Triangles']]],
  galton: [['概率', 'Probability'], ['弹珠高尔顿板', 'Galton board'], [galton]],
};

// Visual previews can change every frame. Only send settled readings to
// the live region, grouping rapid input from a slider into one change.
function preview(...nodes) {
  clearTimeout(announcement);
  if (nodes.length) $('#reading').replaceChildren(...nodes);
}
function read(...nodes) {
  preview(...nodes);
  announcement = setTimeout(() => {
    $('#announcement').textContent = nodes.map(n => n.textContent ?? n).join(' ');
  }, 200);
}

function revealLab() {
  const nav = $('#labs');
  const tab = nav.querySelector('[aria-pressed=true]').getBoundingClientRect();
  const rail = nav.getBoundingClientRect();
  if (tab.left < rail.left || tab.right > rail.right) {
    nav.scrollLeft += (tab.left + tab.right - rail.left - rail.right) / 2;
  }
}

function mount(id, reset = false) {
  stopVoice();
  stage?.dispose();
  clearTimeout(announcement);
  $('#reading').replaceChildren();
  $('#announcement').textContent = '';
  current = Object.hasOwn(labs, id) ? id : 'balance';
  const [topic, title, modes, names] = labs[current];
  const tab = tabs.find(b => b.dataset.lab === current);
  for (const b of tabs) b.setAttribute('aria-pressed', b === tab);
  revealLab();
  const lab = saved.get(current) || { mode: 0, states: [] };
  saved.set(current, lab);
  const mode = modes[lab.mode];
  if (reset || !lab.states[lab.mode]) lab.states[lab.mode] = {};
  $('#lab').dataset.active = current;
  $('#lab').dataset.mode = mode.name;
  $('#index').textContent = String(tabs.indexOf(tab) + 1).padStart(2, '0');
  $('#topic').textContent = t(...topic);
  $('#title').textContent = t(...title);
  $('#modes').replaceChildren();
  if (names) $('#modes').append(choices('mode', names.map(pair => t(...pair)), lab.mode, i => {
    if (i === lab.mode) return;
    lab.mode = i;
    mount(current);
  }));
  const controls = $('#controls');
  controls.replaceChildren();
  stage = createStage($('#stage'), t(...title) + (names ? ' · ' + t(...names[lab.mode]) : ''));
  mode({
    stage, controls, state: lab.states[lab.mode],
    read, preview,
    hint: (message, glyph = 'tap') => $('figcaption').replaceChildren(icon(glyph), message),
    insight: (idea, use) => {
      stopVoice();
      $('#idea').textContent = idea;
      $('#use').textContent = use;
    },
  });
}

function language(lang) {
  const english = lang === 'en';
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  for (const el of document.querySelectorAll('[data-en], [data-en-label]')) {
    const key = el.hasAttribute('data-en-label') ? 'aria-label' : el.tagName === 'META' ? 'content' : 'textContent';
    el.dataset.zh ??= key === 'aria-label' ? el.getAttribute(key) : el[key];
    const value = t(el.dataset.zh, el.dataset.enLabel || el.dataset.en);
    if (key === 'aria-label') el.setAttribute(key, value);
    else el[key] = value;
  }
  for (const b of document.querySelectorAll('.heading button')) b.title = b.getAttribute('aria-label');
  if (speak.disabled) speak.title = t('此设备不支持朗读', 'Speech unavailable');
  if (mute.disabled) mute.title = t('此设备不支持音效', 'Sound effects unavailable');
  $('#home').href = english ? '/?lang=en' : '/';
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  try { localStorage.setItem('lucca-lang', lang); } catch { /* The query string also works privately. */ }
  mount(location.hash.slice(1));
}

for (const b of document.querySelectorAll('[data-lang]')) {
  b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    const url = new URL(location.href);
    url.searchParams.set('lang', b.dataset.lang);
    history.replaceState(null, '', url);
    language(b.dataset.lang);
  });
}
for (const b of tabs) b.addEventListener('click', () => {
  if (b.dataset.lab === current) return;
  history.replaceState(null, '', '#' + b.dataset.lab);
  mount(b.dataset.lab);
});
$('#reset').addEventListener('click', () => mount(current, true));
window.addEventListener('hashchange', () => mount(location.hash.slice(1)));
window.addEventListener('resize', revealLab);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoice(); });
window.addEventListener('pagehide', () => {
  stopVoice();
  clearTimeout(announcement);
  stage?.dispose();
});
window.addEventListener('pageshow', e => { if (e.persisted) mount(current); });
let lang = new URL(location.href).searchParams.get('lang');
if (lang !== 'en' && lang !== 'zh') {
  try { lang = localStorage.getItem('lucca-lang'); } catch { lang = 'zh'; }
}
language(lang === 'en' ? 'en' : 'zh');
