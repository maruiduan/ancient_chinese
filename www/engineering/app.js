import { studio } from './studio.js';
import { mute, sound, unlock } from './audio.js';
import { translate, t } from './i18n.js';
import { gears } from './station-gears.js';
import { bridges } from './station-bridges.js';
import { engine } from './station-engine.js';
import { catapult } from './station-catapult.js';

const $ = selector => document.querySelector(selector);
const stations = { gears, bridges, engine, catapult };
const stage = studio($('#stage'));
let range;
const hints = {
  gears: ['拖动手柄，转一转', 'Drag the crank'],
  bridges: ['点桥面，放卡车', 'Tap the deck to add a truck'],
  engine: ['拖动飞轮', 'Turn the flywheel'],
  catapult: ['向后拉，松手发射', 'Pull back and release']
};

function pressed(button, value) {
  button.setAttribute('aria-pressed', value);
}
function transport(node, running, label) {
  pressed(node, running);
  node.querySelector('use').setAttribute('href', running ? '#pause' : '#play');
  node.querySelector('span').textContent = running ? t('暂停', 'Pause') : label;
}
function badge(text = '') {
  $('#badge').hidden = !text;
  $('#badge').textContent = text;
}
function labels() {
  const id = $('#lab').dataset.active;
  $('#hint span').textContent = t(...hints[id]);
  $('canvas').ariaLabel = $('[data-station="' + id + '"]').textContent + ' · ' + t(...hints[id]);
  $('#reset').ariaLabel = id === 'catapult' ? t('重置靶场', 'Reset range') : t('重新开始', 'Reset');
  $('#reset').title = $('#reset').ariaLabel;
  $('#mute').title = $('#mute').ariaLabel;
}
function mount() {
  const hash = location.hash.slice(1);
  const id = Object.hasOwn(stations, hash) ? hash : 'gears';
  $('#lab').dataset.active = id;
  for (const b of document.querySelectorAll('[data-station]')) pressed(b, b.dataset.station === id);
  for (const panel of document.querySelectorAll('[data-for]')) panel.hidden = !stage || panel.dataset.for !== id;
  for (const guide of document.querySelectorAll('[data-guide]')) guide.hidden = guide.dataset.guide !== id;
  badge();
  labels();
  if (!stage) {
    $('#instruments').hidden = $('#hint').hidden = true;
    return;
  }
  // Keep the range score and trails when visiting another station. The
  // studio still disposes the outgoing scene and its GPU resources.
  const ui = { $, pressed, transport, badge };
  if (id === 'catapult') {
    range ??= catapult(ui);
    stage.mount(range);
  } else stage.mount(stations[id](ui));
}
document.addEventListener('pointerdown', unlock, true);
document.addEventListener('click', e => {
  if (e.target.closest('button, summary') && !e.target.closest('#mute')) {
    unlock();
    sound();
  }
}, true);
$('#mute').onclick = () => {
  mute($('#mute').getAttribute('aria-pressed') !== 'true');
  unlock();
  sound();
};
$('#reset').onclick = () => {
  if ($('#lab').dataset.active === 'catapult') range = null;
  mount();
};
for (const b of document.querySelectorAll('[data-station]')) {
  b.onclick = () => {
    if ($('#lab').dataset.active === b.dataset.station) return;
    history.replaceState(null, '', '#' + b.dataset.station);
    mount();
  };
}
for (const b of document.querySelectorAll('[data-lang]')) {
  b.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set('lang', b.dataset.lang);
    history.replaceState(null, '', url);
    translate(b.dataset.lang);
    labels();
    stage?.language();
  };
}
window.addEventListener('hashchange', mount);
translate();
mute();
mount();
