import { machines, select, model, actuate } from './data.js';
import { unlock, effect, hush, speak } from './audio.js';

const $ = selector => document.querySelector(selector);
const stage = $('#stage'), canvas = $('#stage canvas'), choices = $('#choices');
const guide = $('dialog');
const buttons = [...document.querySelectorAll('nav button')];
const url = new URL(location.href);
let lang = url.searchParams.get('lang');
try { lang ||= localStorage.getItem('lucca-lang'); } catch { /* Optional preference. */ }
let english = lang === 'en';
const tr = (zh, en) => english ? en : zh;
const labels = [...document.querySelectorAll('[data-en]')].map(el => [el, el.getAttribute('aria-label') || el.textContent]);
let state = select(), scene;

function language() {
  document.documentElement.lang = tr('zh-CN', 'en');
  document.title = tr('自然拼读 · lucca.top', 'Phonics · lucca.top');
  $('.brand a').setAttribute('href', tr('/', '/?lang=en'));
  $('meta[name=description]').content = tr('拖动磁铁，转动滚筒，听一听英语单词是怎么变的。',
    'Slide magnets and spin the drum to hear how words change.');
  for (const [el, zh] of labels) {
    if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', tr(zh, el.dataset.en));
    else el.textContent = tr(zh, el.dataset.en);
  }
  $('#guide').setAttribute('aria-label', $('#guide span').textContent);
  try { localStorage.setItem('lucca-lang', tr('zh', 'en')); } catch { /* Keep working in memory. */ }
}

function replay(slow = false) {
  unlock();
  speak(model(state).word, slow);
}

function fallbackTiles(view) {
  const tiles = view.tiles.map((part, i) => {
    const tile = document.createElement('button');
    const moves = view.machine === 'tumbler' ? !i : view.machine === 'magic-e' ? i === 3 :
      i === view.vowel + 1 || i === view.vowel;
    tile.textContent = part;
    tile.classList.toggle('movable', moves);
    tile.onclick = () => moves ? move() : replay();
    return tile;
  });
  $('#fallback').replaceChildren(...tiles);
}

function hint(machine, active) {
  if (stage.dataset.renderer === 'dom') return tr('点字母，听读音', 'Tap a letter');
  if (machine === 'tumbler') return tr('上下拨滚筒', 'Spin the drum');
  if (machine === 'vowel-teams') return active ?
    tr('把元音拉开', 'Pull vowels apart') : tr('把元音推到一起', 'Slide vowels together');
  const letter = machine === 'magic-e' ? 'e' : 'r';
  return active ? tr('向右拉开 ' + letter, 'Slide ' + letter + ' right') :
    tr('向左推 ' + letter, 'Slide ' + letter + ' left');
}

function render(reset = false) {
  const view = model(state);
  const { machine, index, active, word, facet } = view;
  Object.assign(stage.dataset, { machine, index, active, word, facet: facet ?? '' });
  $('#hint').textContent = hint(machine, active);
  $('#read strong').textContent = word;
  $('#read').setAttribute('aria-label', tr('听读音 ', 'Listen to ') + word);
  const drum = machine === 'tumbler';
  const letter = machine === 'magic-e' ? ' e' : machine === 'bossy-r' ? ' r' : '';
  $('#action use').setAttribute('href', drum ? '#spin' : active ? '#apart' : '#join');
  const actionLabel = drum ? tr('转一格', 'Spin') : active ?
    tr('分开', 'Split') + letter : tr(letter ? '吸上' : '合起来', 'Join') + letter;
  $('#action span').textContent = actionLabel;
  $('#action').setAttribute('aria-label', actionLabel);
  if (drum) $('#action').removeAttribute('aria-pressed');
  else $('#action').setAttribute('aria-pressed', active);
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.machine === machine);
  for (const button of choices.children) button.setAttribute('aria-pressed', +button.dataset.index === index);
  if (scene) {
    try { scene.update(view, reset); } catch { fallback(); }
  } else if (stage.dataset.renderer === 'dom') fallbackTiles(view);
}

function change(machine, index = 0) {
  hush();
  const items = machines[machine];
  if (machine !== state.machine || !choices.childElementCount) {
    choices.style.setProperty('--width', items.length * 92 + 'px');
    choices.style.setProperty('--count', items.length);
    choices.style.setProperty('--columns', machine === 'tumbler' ? 6 : items.length / 2);
    choices.classList.toggle('family', machine === 'tumbler');
    choices.replaceChildren(...items.map(({ label }, i) => {
      const button = document.createElement('button');
      button.dataset.index = i;
      button.lang = 'en';
      button.textContent = label;
      button.onclick = () => {
        unlock();
        effect('wood');
        change(machine, i);
        if (machine === 'magic-e' || machine === 'tumbler') speak(model(state).word);
      };
      return button;
    }));
  }
  state = select(machine, index);
  render(true);
}

// Pointer, keyboard and the DOM fallback all commit through the same action.
function move(steps = 1) {
  unlock();
  state = actuate(state, steps);
  render();
  if (state.machine === 'tumbler') {
    if (!scene) effect('click');
  } else {
    effect(state.active ? 'snap' : 'wood');
    if (state.active && state.machine === 'magic-e') effect('arc');
  }
  if (state.machine === 'magic-e' || state.machine === 'tumbler' || state.active) speak(model(state).word);
  else hush();
}

for (const button of buttons) {
  button.onclick = () => {
    if (button.dataset.machine === state.machine) return;
    unlock();
    effect('wood');
    change(button.dataset.machine);
  };
}
$('#action').onclick = () => move();
$('#action').onkeydown = event => {
  if (state.machine !== 'tumbler' || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  move(event.key === 'ArrowUp' ? 1 : -1);
};
$('#read').onclick = () => replay();
$('#slow').onclick = () => replay(true);
$('#guide').onclick = () => {
  scene?.cancelDrag();
  guide.showModal();
};
guide.onclick = event => {
  if (event.target !== guide) return;
  // The backdrop targets the dialog itself, as does its inner padding.
  const { left, right, top, bottom } = guide.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) guide.close();
};
$('#language').onclick = () => {
  english = !english;
  url.searchParams.set('lang', tr('zh', 'en'));
  history.replaceState(null, '', url);
  language();
  render();
};

function fallback() {
  scene?.dispose();
  scene = null;
  stage.dataset.renderer = 'dom';
  $('#hint').textContent = hint(state.machine, state.active);
  canvas.hidden = true;
  $('#fallback').hidden = false;
  fallbackTiles(model(state));
}

async function startStage() {
  try {
    const { createStage } = await import('./stage3d.js');
    canvas.hidden = false;
    scene = await createStage(canvas, { move, replay, failed: fallback });
    if (!scene) return fallback();
    scene.update(model(state), true);
    $('#fallback').hidden = true;
    $('#fallback').replaceChildren();
    stage.dataset.renderer = 'webgl';
    $('#hint').textContent = hint(state.machine, state.active);
  } catch { fallback(); }
}

// The recovery listener must outlive the disposed renderer. Keep the tiles
// playable during the outage and rebuild from the latest selection.
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  canvas.addEventListener('webglcontextrestored', startStage, { once: true });
  fallback();
});
window.addEventListener('pagehide', event => {
  hush();
  if (!event.persisted) scene?.dispose();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
language();
change(state.machine);
startStage();
