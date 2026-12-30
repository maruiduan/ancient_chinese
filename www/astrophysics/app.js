import { t, initialLanguage, translate, titles, explanations } from './i18n.js';
import { $, choices } from './ui.js';
import { background } from './draw.js';
import { cannon, mars } from './labs/orbits.js';
import { stars } from './labs/stars.js';
import { lens } from './labs/black-hole.js';
import { moon, seasons } from './labs/eclipses-seasons.js';
import { scale } from './labs/cosmic-scale.js';

const labs = {
  orbits: [[cannon, '牛顿大炮', 'Newton’s cannon'], [mars, '飞向火星', 'To Mars']],
  stars: [[stars]],
  'black-hole': [[lens, '平行光', 'Parallel fan'], [lens, '激光', 'Laser']],
  'eclipses-seasons': [[moon, '月相与食', 'Moon & eclipses'], [seasons, '四季', 'Seasons']],
  'cosmic-scale': [[scale]],
};
const canvas = $('canvas'), c = canvas.getContext('2d');
const tabs = [...document.querySelectorAll('[data-lab]')];
const saved = new Map();
let current, experiment, frame, previous, pointer;
let w, h, scaleFactor;

function draw(now) {
  frame = 0;
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) {
    previous = 0;
    return;
  }
  const dt = previous ? Math.min(0.1, Math.max(0, (now - previous) / 1000)) : 0;
  previous = now;
  if (w !== rect.width || h !== rect.height || scaleFactor !== devicePixelRatio) {
    w = rect.width;
    h = rect.height;
    scaleFactor = devicePixelRatio;
    canvas.width = Math.round(w * scaleFactor);
    canvas.height = Math.round(h * scaleFactor);
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  }
  const running = experiment.tick?.(dt);
  c.save();
  c.lineCap = c.lineJoin = 'round';
  background(c, w, h);
  experiment.draw(c, w, h);
  c.restore();
  if (running) return refresh();
  // The first readings can change the layout between ResizeObserver calls.
  const after = canvas.getBoundingClientRect();
  if (after.width !== w || after.height !== h) refresh();
  else previous = 0;
}

function refresh() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
}

function mount(id, reset = false) {
  previous = 0;
  pointer = null;
  current = Object.hasOwn(labs, id) ? id : 'orbits';
  const modes = labs[current];
  const lab = saved.get(current) ?? { mode: 0, states: {} };
  saved.set(current, lab);
  const [factory, zh, en] = modes[lab.mode];
  const title = t(...titles[current]);
  const [idea, use] = explanations[factory.name].map(pair => t(...pair));
  $('#idea').textContent = idea;
  $('#use').textContent = use;
  $('#lab').dataset.active = current;
  $('#lab').dataset.mode = factory === lens && lab.mode ? 'laser' : factory.name;
  for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.lab === current);
  $('#title').textContent = title;
  canvas.setAttribute('aria-label', title + (zh ? ' · ' + t(zh, en) : ''));
  $('#modes').replaceChildren();
  if (modes.length > 1) {
    $('#modes').append(choices(modes.map(([, a, b], i) => [i, t(a,b)]), lab.mode, i => {
      if (lab.mode === i) return;
      lab.mode = i;
      mount(current);
      $('#modes [aria-pressed=true]').focus({ preventScroll: true });
    }));
  }
  for (const selector of ['#reading','#controls','#hint']) $(selector).replaceChildren();
  const key = factory.name;
  if (reset) lab.states[key] = {};
  experiment = factory(lab.states[key] ??= {}, lab.mode);
  canvas.classList.toggle('interactive', !!experiment.drag);
  canvas.classList.toggle('scrub', !!experiment.scrub);
  refresh();
}

function drag(event) {
  if (pointer !== event.pointerId) return;
  const rect = canvas.getBoundingClientRect();
  const start = event.type === 'pointerdown';
  if (experiment.scrub) experiment.scrub(event.clientX, rect.width, start);
  else experiment.drag(event.clientX - rect.left, event.clientY - rect.top, start);
  refresh();
}
canvas.onpointerdown = event => {
  if ((!experiment.drag && !experiment.scrub) || !event.isPrimary || event.button !== 0 || pointer !== null) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  drag(event);
};
canvas.onpointermove = drag;
canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = event => {
  if (event.pointerId === pointer) pointer = null;
};
for (const b of tabs) b.onclick = () => {
  if (b.dataset.lab === current) return;
  history.replaceState(null, '', '#' + b.dataset.lab);
  mount(b.dataset.lab);
};
for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => {
  if (b.getAttribute('aria-pressed') === 'true') return;
  const url = new URL(location.href);
  url.searchParams.set('lang', b.dataset.lang);
  history.replaceState(null, '', url);
  translate(b.dataset.lang);
  mount(current);
};
$('#reset').onclick = () => mount(current, true);
for (const type of ['input','click','change']) $('#controls').addEventListener(type, refresh, true);
new ResizeObserver(refresh).observe(canvas);
window.addEventListener('resize', refresh);
window.addEventListener('hashchange', () => mount(location.hash.slice(1)));
document.addEventListener('visibilitychange', () => {
  previous = 0;
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
  } else refresh();
});
translate(initialLanguage());
mount(location.hash.slice(1));
