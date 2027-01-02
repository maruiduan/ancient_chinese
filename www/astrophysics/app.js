import { t, initialLanguage, translate, titles, explanations } from './i18n.js';
import { $, choices } from './ui.js';
import { audioControls, silence, unlock } from './audio.js';
import { background } from './draw.js';
import { cannon, mars } from './labs/orbits.js';
import { stars } from './labs/stars.js';
import { lens } from './labs/black-hole.js';
import { moon, seasons } from './labs/eclipses-seasons.js';
import { scale } from './labs/cosmic-scale.js';
import { missions, missionMenu, earnStar } from './missions.js';

const labs = {
  orbits: [[cannon, '牛顿大炮', 'Newton’s cannon'], [mars, '飞向火星', 'To Mars']],
  stars: [[stars]],
  'black-hole': [[lens, '平行光', 'Parallel rays'], [lens, '激光', 'Laser']],
  'eclipses-seasons': [[moon, '月相与食', 'Moon & eclipses'], [seasons, '四季', 'Seasons']],
  'cosmic-scale': [[scale]],
};
// Load the vendored renderer only on entry to a 3D exhibit.
const exhibits = {
  rocket: () => import('./labs/rocket.js'),
  slingshot: () => import('./labs/slingshot.js'),
  exoplanet: () => import('./labs/exoplanet.js'),
};
const stage = $('#stage'), flat = $('canvas'), c = flat.getContext('2d');
let canvas = flat, view, revision = 0;
const selectTopic = missionMenu($('#labs'), $('#topics'));
const tabs = [...document.querySelectorAll('[data-lab]')];
const saved = new Map();
let current, requested, experiment, frame, previous, pointer, ready;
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
  const ratio = Math.min(2, devicePixelRatio);
  if (w !== rect.width || h !== rect.height || scaleFactor !== ratio) {
    w = rect.width;
    h = rect.height;
    scaleFactor = ratio;
    if (view) view.resize(w,h,scaleFactor);
    else {
      canvas.width = Math.round(w * scaleFactor);
      canvas.height = Math.round(h * scaleFactor);
      c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    }
  }
  const running = experiment.tick?.(dt);
  if (view) view.render(w,h);
  else {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    background(c, w, h);
    experiment.draw(c, w, h);
    c.restore();
  }
  if (experiment.discovered?.()) earnStar(current);
  ready = true;
  if (running) return refresh();
  // A change to the controls can resize the stage between observer callbacks.
  const after = canvas.getBoundingClientRect();
  if (after.width !== w || after.height !== h) refresh();
  else previous = 0;
}

function refresh() {
  if (experiment && !frame && !document.hidden) frame = requestAnimationFrame(draw);
}

async function mount(id, reset = false) {
  const exhibit = Object.hasOwn(exhibits,id);
  const mission = Object.hasOwn(missions,id) && missions[id];
  if (!mission && !exhibit && !Object.hasOwn(labs,id)) id = 'orbits';
  requested = id;
  $('lucca-guide').setAttribute('topic', id === 'falcon' ? 'falcon' : 'astrophysics');
  selectTopic(id);
  const ticket = ++revision;
  let space;
  if (exhibit || mission) {
    const [module, studio] = await Promise.all([
      mission ? mission.load() : exhibits[id](),
      exhibit || mission.webgl ? import('./space.js') : null,
    ]);
    if (ticket !== revision) return;
    labs[id] = [[module[id]]];
    if (mission) {
      titles[id] = module.title;
      explanations[module[id].name] = module.explanation;
    }
    space = studio;
  }
  silence();
  view?.dispose();
  view = null;
  w = h = 0;
  canvas = space?.display() || flat;
  stage.replaceChildren(canvas);
  stage.dataset.renderer = canvas === flat ? '2d' : 'webgl';
  $('#audio').replaceChildren();
  if (exhibit) audioControls(id);
  $('#lab').toggleAttribute('data-mission', !!mission);
  $('#note').textContent = mission ? t('家长讲解','For parents') :
    exhibit ? t('科学小秘密','Science Note') : t('数据与原理','Data & physics');
  previous = 0;
  ready = false;
  pointer = null;
  current = id;
  const modes = labs[current];
  const lab = saved.get(current) ?? { mode: 0, states: {} };
  saved.set(current, lab);
  const [factory, zh, en] = modes[lab.mode];
  const title = t(...titles[current]);
  const [idea, use] = explanations[factory.name].map(pair => t(...pair));
  $('#idea').textContent = idea;
  $('#use').textContent = use;
  $('#lab').dataset.active = current;
  const mode = factory === lens && lab.mode ? 'laser' : factory.name;
  if (reset || $('#lab').dataset.mode !== mode) $('.explain-toggle').open = false;
  $('#lab').dataset.mode = mode;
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
  for (const selector of ['#reading','#controls','#tools','#hint','#result']) $(selector).replaceChildren();
  const key = factory.name;
  $('#result').setAttribute('aria-live',factory === seasons || factory === lens ? 'off' : 'polite');
  if (reset) lab.states[key] = {};
  experiment = factory(lab.states[key] ??= {}, lab.mode);
  if (canvas !== flat) view = space.createView(scene => experiment.scene(scene, refresh));
  canvas.classList.toggle('interactive', !!(experiment.drag || experiment.scrub || experiment.tap));
  canvas.classList.toggle('scrub', !!experiment.scrub);
  refresh();
}

function drag(event) {
  if (pointer?.id !== event.pointerId) return;
  const rect = canvas.getBoundingClientRect();
  const start = event.type === 'pointerdown';
  if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 6) pointer.moved = true;
  if (!start && experiment.tap && !pointer.moved) return;
  if (experiment.scrub) experiment.scrub(event.clientX, rect.width, start);
  else experiment.drag?.(event.clientX - rect.left, event.clientY - rect.top, start);
  refresh();
}
stage.onpointerdown = event => {
  if (!canvas.classList.contains('interactive') || !event.isPrimary || event.button !== 0 || pointer !== null) return;
  // A tab switch and a touch can arrive in the same frame. Hit testing uses
  // the new scene's projection, which is established on its first draw.
  if (!ready) {
    cancelAnimationFrame(frame);
    draw(performance.now());
    if (!ready) return;
  }
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(pointer.id);
  drag(event);
};
stage.onpointermove = drag;
stage.onlostpointercapture = stage.onpointercancel = stage.onpointerup = event => {
  if (event.pointerId !== pointer?.id) return;
  if (event.type === 'pointerup' && !pointer.moved && experiment.tap) {
    const rect = canvas.getBoundingClientRect();
    experiment.tap(pointer.x - rect.left, pointer.y - rect.top);
    refresh();
  }
  pointer = null;
};
for (const b of tabs) b.onclick = () => {
  if (b.dataset.lab === requested) return;
  if (Object.hasOwn(exhibits,b.dataset.lab)) unlock();
  history.replaceState(null, '', '#' + b.dataset.lab);
  mount(b.dataset.lab);
};
for (const b of document.querySelectorAll('[data-lang]')) b.onclick = () => {
  if (b.getAttribute('aria-pressed') === 'true') return;
  const url = new URL(location.href);
  url.searchParams.set('lang', b.dataset.lang);
  history.replaceState(null, '', url);
  translate(b.dataset.lang);
  mount(requested);
};
$('#reset').onclick = () => mount(requested, true);
for (const type of ['input','click','change']) $('main').addEventListener(type, refresh, true);
new ResizeObserver(refresh).observe(stage);
window.addEventListener('resize', refresh);
window.addEventListener('hashchange', () => mount(location.hash.slice(1)));
document.addEventListener('visibilitychange', () => {
  previous = 0;
  if (document.hidden) {
    cancelAnimationFrame(frame);
    silence();
    frame = 0;
  } else refresh();
});
translate(initialLanguage());
mount(location.hash.slice(1));
