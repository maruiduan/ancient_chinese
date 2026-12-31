import { createStage, t, options } from './ui.js';
import { studio } from './studio.js';
import { shapes } from './labs/shapes.js';
import { area } from './labs/area.js';
import { polyhedra } from './labs/polyhedra.js';
import { tessellation, tangram } from './labs/tessellation.js';
import { roll, pizza } from './labs/circle-pi.js';

const $ = selector => document.querySelector(selector);
const tabs = [...document.querySelectorAll('[data-lab]')];
const labs = {
  shapes: ['图形与对称', 'Shapes & Mirrors', { shapes }],
  area: ['剪拼面积', 'Cut & Rearrange', { area }],
  polyhedra: ['立体与展开图', 'Solids & Nets', { polyhedra }],
  tessellation: ['密铺与七巧板', 'Tiles & Tangrams', { tangram, tessellation }, {
    tangram: ['七巧板', 'Tangram'], tessellation: ['密铺', 'Tiles'],
  }],
  'circle-pi': ['圆与 π', 'Circle & Pi', { roll, pizza }, {
    roll: ['滚轮测 π', 'Wheel'], pizza: ['扇形拼图', 'Sectors'],
  }],
};
const states = new Map(), modes = new Map();
let current, stage;
function mount(id, reset = false) {
  stage?.dispose();
  current = Object.hasOwn(labs, id) ? id : 'shapes';
  const [zh, en, exhibits, choices] = labs[current];
  const mode = modes.get(current) || Object.keys(exhibits)[0];
  if (reset || !states.has(mode)) states.set(mode, {});
  for (const [i, tab] of tabs.entries()) {
    const active = tab.dataset.lab === current;
    tab.setAttribute('aria-pressed', active);
    if (active) $('#number').textContent = String(i + 1).padStart(2, '0');
  }
  $('#lab').dataset.active = current;
  $('#lab').dataset.mode = mode;
  $('#title').textContent = t(zh, en);
  $('#modes').replaceChildren();
  if (choices) $('#modes').append(options('mode', choices, mode, key => {
    modes.set(current, key);
    mount(current);
  }));
  const controls = $('#controls');
  controls.replaceChildren();
  const reading = $('#reading');
  const interactive = ['shapes','tangram','tessellation'].includes(mode);
  if (interactive) {
    reading.setAttribute('role','status');
    reading.setAttribute('aria-atomic','true');
  } else {
    reading.removeAttribute('role');
    reading.removeAttribute('aria-atomic');
  }
  stage = createStage($('#stage'), t(zh, en) + (choices ? ' · ' + t(...choices[mode]) : ''));
  exhibits[mode]({
    stage, controls, state: states.get(mode),
    read: (...nodes) => reading.replaceChildren(...nodes),
    hint: text => { $('#hint').textContent = text; },
    insight: (idea, use) => {
      if ($('#idea').textContent !== idea) $('#idea').textContent = idea;
      if ($('#use').textContent !== use) $('#use').textContent = use;
    },
  });
  if (interactive) stage.canvas.setAttribute('aria-describedby','hint keys reading');
  studio(stage);
}

function language(lang) {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  for (const node of document.querySelectorAll('[data-en],[data-en-label]')) {
    if (node.dataset.enLabel) {
      node.dataset.zh ??= node.getAttribute('aria-label');
      node.setAttribute('aria-label', t(node.dataset.zh, node.dataset.enLabel));
    } else {
      const key = node.tagName === 'META' ? 'content' : 'textContent';
      node.dataset.zh ??= node[key];
      node[key] = t(node.dataset.zh, node.dataset.en);
    }
  }
  const chinese = $('[data-lang=zh]');
  chinese.lang = document.documentElement.lang;
  chinese.setAttribute('aria-label',t('中文','Chinese'));
  $('#home').href = lang === 'en' ? '/?lang=en' : '/';
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  try { localStorage.setItem('lucca-lang', lang); } catch { /* Preserve the language in the URL. */ }
  mount(location.hash.slice(1));
}
for (const b of document.querySelectorAll('[data-lang]')) b.addEventListener('click', () => {
  const url = new URL(location.href);
  url.searchParams.set('lang', b.dataset.lang);
  history.replaceState(null, '', url);
  language(b.dataset.lang);
});
for (const tab of tabs) tab.addEventListener('click', () => {
  history.replaceState(null, '', '#' + tab.dataset.lab);
  mount(tab.dataset.lab);
});
$('#reset').addEventListener('click', () => {
  if (stage.reset) stage.reset();
  else mount(current, true);
});
window.addEventListener('hashchange', () => mount(location.hash.slice(1)));
window.addEventListener('pagehide', () => stage.dispose());
window.addEventListener('pageshow', e => { if (e.persisted) mount(current); });
let lang = new URL(location.href).searchParams.get('lang');
if (lang !== 'zh' && lang !== 'en') {
  try { lang = localStorage.getItem('lucca-lang'); } catch { lang = 'zh'; }
}
language(lang === 'en' ? 'en' : 'zh');
