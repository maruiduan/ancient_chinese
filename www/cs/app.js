import { icon, miniature } from './icons.js';
import { audible, closeAudio, play, silence, toggleSound, unlock } from './audio.js';

const C = window.CSCore;
const $ = selector => document.querySelector(selector);
const stage = $('#stage'), access = $('#access'), library = $('#library');
// showModal makes the masthead inert while a parent is reading.
$('#close').before($('.languages').cloneNode(true));
const url = new URL(location.href);
let lang = url.searchParams.get('lang');
if (!['en', 'zh'].includes(lang)) {
  try { lang = localStorage.getItem('lucca-lang'); } catch {}
}
const t = (zh, en) => lang === 'en' ? en : zh;
const tr = pair => t(...pair);
const targets = [13, 42, 21, 55];
const cards = { heart: [10, 31, 14, 4], diamond: [4, 14, 14, 4], clear: [0, 0, 0, 0] };
const secretDoor = () => Math.floor(Math.random() * 16) + 1;
let secret = secretDoor();
const s = {
  lab: 'binary', mode: 'lamps', number: 21, target: 0,
  pixels: C.draw([], 'heart'), row: 1, picture: 'heart',
  gate: 'and', inputs: [0, 0], outputs: [0],
  era: 'abacus', digits: [0, 0, 0, 0], card: cards.heart, pattern: 'heart', feed: 0,
  tape: C.machine('flip'), running: false, hunt: C.search(16),
};
const machine = () => ({ binary: s.mode, gates: 'gates', origins: s.era, search: 'search' })[s.lab];
const feeding = () => s.feed > 0 && s.feed < 5;
let studio, timer, lastScreen, celebration;

const button = (action, content, attrs = '') =>
  `<button type="button" data-act="${action}" ${attrs}>${content}</button>`;
const named = (action, image, label, attrs = '') =>
  button(action, icon(image), `aria-label="${label}" title="${label}" ${attrs}`);
const reset = () => named('reset', 'reset', t('归零', 'Reset'), 'class="reset"');
function choices(key, names, current, title) {
  return `<div class="choices" role="group" aria-label="${title}">${Object.entries(names).map(([id, name]) =>
    button(key + ':' + id, name, `data-${key}="${id}" aria-pressed="${id === current}"`)).join('')}</div>`;
}
function presets(action, names, current) {
  const labels = { heart: t('爱心', 'Heart'), smiley: t('笑脸', 'Smile'), rocket: t('火箭', 'Rocket'),
    diamond: t('菱形', 'Diamond'), clear: t('清空', 'Clear') };
  return names.map(name => named(action + ':' + name, name, labels[name],
    `class="preset" aria-pressed="${current === name}"`)).join('');
}

function header() {
  const names = {
    binary: t('开关灯板', 'Bulbs'), gates: t('逻辑门', 'Logic'),
    origins: t('起源机', 'Origins'), search: t('翻门柜', 'Cabinet'),
  };
  $('#labs').ariaLabel = t('实验台', 'Machines');
  $('#labs').innerHTML = Object.entries(names).map(([id, label]) =>
    button('lab:' + id, miniature(id) + label,
      `data-lab="${id}" data-testid="tab-${id}" aria-pressed="${id === s.lab}"`)).join('');
  const sound = $('#sound');
  sound.innerHTML = icon(audible() ? 'sound' : 'muted');
  sound.ariaLabel = t('声音', 'Sound');
  sound.ariaPressed = String(audible());
  $('#home').ariaLabel = t('返回首页', 'Home');
  for (const group of document.querySelectorAll('.languages')) group.ariaLabel = t('语言', 'Language');
  for (const el of document.querySelectorAll('[data-lang]')) el.ariaPressed = String(el.dataset.lang === lang);
}

function translate(language) {
  const articles = [...library.querySelectorAll('details')];
  const edge = library.open && library.querySelector('header').getBoundingClientRect().bottom;
  const reading = library.open && articles.find(el => el.getBoundingClientRect().bottom > edge);
  const progress = reading && (edge - reading.getBoundingClientRect().top) / reading.offsetHeight;
  lang = language;
  document.documentElement.lang = t('zh-CN', 'en');
  $('h1').textContent = t('计算机工坊', 'Computing Workshop');
  document.title = $('h1').textContent + ' · lucca';
  try { localStorage.setItem('lucca-lang', lang); } catch {}
  header();
  const title = t('爸爸共读资料', 'Parent Guide');
  $('#guide').innerHTML = icon('book') + title + icon('up');
  $('#reading-title').textContent = title;
  $('#close').innerHTML = icon('close');
  $('#close').ariaLabel = t('关闭', 'Close');
  const link = (href, label) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}${icon('link')}</a>`;
  $('#articles').innerHTML = window.CSReading.library.map(({ title, sections, source }, i) => `
    <details id="reading-${i}" ${articles[i]?.open ? 'open' : ''}>
      <summary><span>0${i + 1}</span>${tr(title)}${icon('plus')}</summary>
      <article>${sections.map((part, j) => `
        <h3>${i === 3 ? j + 1 + '. ' : ''}${part.url ? link(part.url, tr(part.title)) : tr(part.title)}</h3>
        <p>${tr(part.body)}</p>`).join('')}
        ${source ? `<div class="source">${t('延伸阅读', 'Further reading')} ${link(source[1], source[0])}</div>` : ''}
      </article>
    </details>`).join('');
  if (reading) {
    const rect = document.getElementById(reading.id).getBoundingClientRect();
    library.scrollTop += rect.top + progress * rect.height - edge;
  }
}

// The same controls become the visible instrument if WebGL is unavailable.
// In 3D, keyboard focus is projected onto the picked parts. Controls already
// present in the dock only need a visible proxy in the fallback.
function control(action, text, title, pressed, disabled = false, duplicate = false) {
  const el = document.createElement('button');
  el.type = 'button';
  el.dataset.hit = action;
  el.ariaLabel = title;
  el.textContent = text;
  if (pressed != null) el.ariaPressed = String(pressed);
  el.disabled = disabled;
  if (duplicate && stage.dataset.view !== 'fallback') {
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
  }
  access.append(el);
  return el;
}

function controls(action) {
  // Drawing may cross several pegs in one pointer event. Keep the grid and
  // keyboard focus in place while updating just the row under the brush.
  if (action === 'draw') {
    for (let col = 0; col < 8; col++) {
      const el = access.children[8 * s.row + col];
      const on = !!(s.pixels[s.row] & (128 >> col));
      if (el.ariaPressed !== String(on)) {
        el.ariaPressed = String(on);
        el.textContent = Number(on);
      }
    }
    return;
  }
  access.replaceChildren();
  let columns;
  switch (machine()) {
    case 'lamps':
      columns = 3;
      for (const weight of C.WEIGHTS) {
        control('bit:' + weight, weight, t('开关 ', 'Switch ') + weight, !!(s.number & weight), false, true);
      }
      break;
    case 'pixels':
    case 'card': {
      const pegs = machine() === 'pixels';
      columns = pegs ? 8 : 5;
      const grid = pegs ? C.pixelRows(s.pixels).map(row => [...row.bits].map(Number)) : C.decodeCard(s.card);
      grid.forEach((row, r) => row.forEach((bit, c) => {
        const title = t(`第 ${r + 1} 行，第 ${c + 1} 列`, `Row ${r + 1}, column ${c + 1}`);
        control((pegs ? 'draw:' : 'punch:') + (r * columns + c), pegs ? bit : bit ? '●' : '○', title, !!bit, !pegs && feeding());
      }));
      if (!pegs) control('feed', '↓', t('读卡', 'Feed'), null, feeding(), true);
      break;
    }
    case 'gates':
      columns = s.gate === 'not' ? 1 : 2;
      for (let i = 0; i < columns; i++) {
        control('input:' + i, 'AB'[i] + ' ' + s.inputs[i], 'AB'[i], !!s.inputs[i], false, true);
      }
      break;
    case 'abacus':
      columns = 4;
      for (let bead = 0; bead < 5; bead++) s.digits.forEach((n, i) => {
        const value = (bead ? 1 : 5) * 10 ** (3 - i);
        const label = t(`第 ${i + 1} 档，第 ${bead + 1} 珠`, `Rod ${i + 1}, bead ${bead + 1}`);
        control('bead:' + (i * 5 + bead), value, label + ', ' + value, bead ? bead <= n % 5 : n >= 5);
      });
      break;
    case 'turing':
      columns = 1;
      control('step', t('摇一圈', 'Crank'), t('单步', 'Step'), null, s.running || s.tape.halted, true);
      break;
    case 'search':
      columns = 4;
      for (let n = 1; n <= 16; n++) {
        const { low, high, found, guess, direction } = s.hunt;
        const winner = found && low === n;
        const el = control('guess:' + n, winner ? '★ ' + n : n === guess ? (direction > 0 ? '↑' : '↓') : n,
          t('门 ', 'Door ') + n, winner, found || n < low || n > high);
        if (!found && C.middle(s.hunt) === n) el.setAttribute('aria-current', 'true');
      }
  }
  access.style.setProperty('--cols', columns);
  access.dataset.columns = columns;
  if (columns > 1) {
    const first = access.querySelector('[aria-current]') || access.querySelector('button:enabled:not([aria-hidden])');
    for (const el of access.children) if (el !== first) el.tabIndex = -1;
  }
}

const panels = new Map();
function readouts() {
  const id = machine();
  let tools = '', dock = '', live = '', fallback = '', status = '';
  if (s.lab === 'binary') {
    tools = choices('mode', {
      lamps: icon('lamps') + t('灯板', 'Bulbs'), pixels: icon('pixels') + t('8×8 点阵', '8×8 LEDs'),
    }, id, t('二进制', 'Binary'));
  }
  if (s.lab === 'origins') {
    tools = choices('era', {
      abacus: t('算盘', 'Abacus'), card: t('打孔卡', 'Punch card'), turing: t('图灵机', 'Turing'),
    }, id, t('起源机', 'Origins'));
  }

  if (id === 'lamps') {
    const goal = targets[s.target], won = goal === s.number;
    const title = t(`目标 ${goal}，下一题`, `Target ${goal}, next puzzle`);
    tools += button('next', (won ? icon('star') : miniature('target')) + goal + icon('next'),
      `class="target" data-solved="${won}" aria-label="${title}" title="${title}"`);
    const bits = C.binary(s.number);
    dock = '<div id="binary">' + C.WEIGHTS.map((weight, i) =>
      button('bit:' + weight, bits[i], `data-bit="${weight}" aria-pressed="${bits[i] === '1'}" aria-label="${t('开关', 'Switch')} ${weight}, ${bits[i]}"`)).join('') +
      '</div><span class="equals">=</span><output id="decimal">' + s.number + '</output>' + reset();
    live = t('十进制 ', 'Decimal ') + s.number + ', ' + [...bits].join(' ') +
      (won ? t('，答对了！', ', matched!') : t('，目标 ', ', target ') + goal);
  } else if (id === 'pixels') {
    const { byte, bits } = C.pixelRows(s.pixels)[s.row];
    tools += `<output id="byte" data-row="${s.row + 1}">${bits}</output>`;
    dock = presets('picture', ['heart', 'smiley', 'rocket', 'clear'], s.picture);
    live = t(`第 ${s.row + 1} 行`, `Row ${s.row + 1}`) + ' ' + [...bits].join(' ') + ' = ' + byte;
  } else if (id === 'gates') {
    const [a, b] = s.inputs;
    tools = choices('gate', { and: 'AND', or: 'OR', not: 'NOT', xor: 'XOR', half: t('半加器', 'Half-adder') }, s.gate, t('逻辑门', 'Gates'));
    const term = s.gate === 'not' ? 'NOT ' + a : [a, s.gate === 'half' ? '+' : s.gate.toUpperCase(), b].join(' ');
    live = term + ' = ' + s.outputs.slice().reverse().join('');
    dock = s.inputs.slice(0, s.gate === 'not' ? 1 : 2).map((v, i) =>
      button('input:' + i, 'AB'[i] + ' ' + v, `data-input="${'AB'[i]}" aria-pressed="${!!v}"`)).join('') +
      `<output id="gate-result">${live}</output>`;
  } else if (id === 'abacus') {
    live = String(C.abacusValue(s.digits));
    dock = `<output id="abacus-value">${live}</output>` + reset();
  } else if (id === 'card') {
    const rows = C.decodeCard(s.card);
    const progress = Math.min(s.feed, 4);
    const bits = rows.slice(0, progress).map(row => row.join('')).join(' ');
    fallback = bits;
    live = t('已读 ', 'Read ') + progress + '/4 ' + bits;
    dock = presets('pattern', Object.keys(cards), s.pattern) +
      button('feed', icon('feed') + t('读卡', 'Feed'), 'class="primary" ' + (feeding() ? 'disabled' : '')) +
      '<output id="pins"></output>';
  } else if (id === 'turing') {
    const { tape, head, steps, halted, program } = s.tape;
    fallback = tape.slice(0, head) + '<mark>' + tape[head] + '</mark>' + tape.slice(head + 1);
    status = t('第 ' + steps + ' 步', 'Step ' + steps) + (halted ? t('，停机', ', halt') : '');
    live = status + ', ' + t('读写头在第 ' + (head + 1) + ' 格', 'Head on cell ' + (head + 1)) + ', ' + [...tape].join(' ');
    const label = s.running ? t('暂停', 'Pause') : t('自动', 'Run');
    dock = choices('program', { flip: t('0/1 翻转', 'Flip'), inc: t('二进制 +1', 'Binary +1') }, program, t('程序', 'Program')) +
      named('step', 'step', t('单步', 'Step'), s.running || halted ? 'disabled' : '') +
      button('play', icon(s.running ? 'pause' : 'play') + label, 'class="primary" ' + (halted ? 'disabled' : '')) +
      named('rewind', 'reset', t('重置', 'Reset')) +
      '<output id="tape"></output>';
  } else {
    const { low, high, turns, found, direction } = s.hunt;
    const hint = found ? icon('star') + low : (direction ? (direction > 0 ? '↑ ' : '↓ ') : '') + low + ' – ' + high;
    const steps = t(turns + (found ? ' 步找到！' : ' 步'), turns + (turns === 1 ? ' step' : ' steps') + (found ? '!' : ''));
    tools = `<output id="range" data-low="${low}" data-high="${high}" data-found="${found}">${hint}</output><span id="turns">${steps}</span>`;
    dock = (found ? '' : button('middle', t('中间', 'Middle') + ' · ' + C.middle(s.hunt), 'class="primary"')) +
      button('restart', icon('reset') + t('再来一局', 'New game'), found ? 'class="primary"' : '');
    live = found ? t('宝藏 ', 'Treasure ') + low + ', ' + steps : hint + ', ' + steps;
  }
  // A timer tick between pointerdown and click must not detach Pause,
  // the program selector or the card presets. Update the meters in place.
  for (const [el, html] of [[$('#tools'), tools], [$('#dock'), dock]]) {
    if (panels.get(el) === html) continue;
    el.innerHTML = html;
    panels.set(el, html);
  }
  if (id === 'card') {
    const pins = $('#pins');
    pins.dataset.row = Math.min(s.feed, 4);
    pins.dataset.bits = fallback;
    pins.textContent = fallback.slice(-5) || '·····';
  } else if (id === 'turing') {
    const tape = $('#tape');
    tape.dataset.state = s.tape.state;
    tape.dataset.steps = s.tape.steps;
    tape.textContent = s.tape.tape;
  }
  $('#fallback').innerHTML = fallback;
  $('#fallback').dataset.status = status;
  $('#live-status').textContent = live;
}

function render(action) {
  const screen = machine();
  stage.dataset.machine = screen;
  stage.ariaLabel = access.ariaLabel = $('#labs [aria-pressed=true]').textContent;
  readouts();
  controls(action);
  if (screen !== lastScreen || action === 'gate' || (action === 'language' && screen === 'gates')) studio?.build(screen);
  else studio?.sync(action);
  lastScreen = screen;
}

function celebrate() {
  play('win', .26);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    celebration?.cancel();
    celebration = stage.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 0 }],
      { duration: 900, pseudoElement: '::after' });
  }
}

function stop() {
  clearTimeout(timer);
  celebration?.cancel();
  silence();
  s.running = false;
  if (feeding()) s.feed = 0;
}

function pause() {
  studio?.cancelGesture();
  const refresh = s.running || feeding();
  stop();
  if (refresh) render('stop');
}

function dispatch(id, value) {
  const [action, arg] = id.split(':'), n = Number(arg);
  const focused = document.activeElement;
  const focusKey = focused?.dataset?.act ? 'act' : 'hit';
  const focusId = focused?.dataset?.[focusKey];
  let effect = 'click';
  switch (action) {
    case 'lab':
    case 'era':
    case 'mode':
      stop();
      s[action] = arg;
      if (action === 'lab') header();
      break;
    case 'bit':
      s.number = C.toggle(s.number, n);
      if (s.number === targets[s.target]) celebrate();
      effect = 'toggle';
      break;
    case 'next':
      stop();
      s.target = (s.target + 1) % targets.length;
      s.number = 0;
      break;
    case 'reset':
      stop();
      if (s.lab === 'binary') s.number = 0;
      else s.digits = [0, 0, 0, 0];
      break;
    case 'picture':
      s.pixels = C.draw([], arg);
      s.picture = arg;
      s.row = arg === 'heart' ? 1 : 0;
      break;
    case 'draw':
      s.row = Math.floor(n / 8);
      if (value === undefined || value !== !!(s.pixels[s.row] & (128 >> (n % 8)))) {
        s.pixels = C.draw(s.pixels, n);
        s.picture = '';
      }
      break;
    case 'input':
    case 'gate':
      if (action === 'input') s.inputs[n] ^= 1;
      else s.gate = arg;
      s.outputs = C.gate(s.gate, ...s.inputs);
      effect = 'toggle';
      break;
    case 'bead':
      s.digits = C.slideBead(s.digits, Math.floor(n / 5), n % 5, value);
      effect = 'wood';
      break;
    case 'pattern':
      stop();
      s.card = cards[arg];
      s.feed = 0;
      s.pattern = arg;
      break;
    case 'punch':
      if (feeding()) return;
      s.card = C.punch(s.card, n);
      s.pattern = '';
      s.feed = 0;
      effect = 'stamp';
      break;
    case 'feed':
    case 'read':
      if (action === 'feed' ? feeding() : !feeding()) return;
      s.feed = action === 'feed' ? 1 : s.feed + 1;
      if (feeding()) timer = setTimeout(() => dispatch('read'), 490);
      effect = 'feed';
      break;
    case 'program':
    case 'rewind':
      stop();
      s.tape = C.machine(arg || s.tape.program);
      break;
    case 'play':
      if (s.running) stop();
      else if (!s.tape.halted) {
        s.running = true;
        timer = setTimeout(() => dispatch('auto'), 250);
      }
      break;
    case 'step':
    case 'auto':
      if (s.tape.halted || (action === 'auto') !== s.running) return;
      s.tape = C.step(s.tape);
      if (s.tape.halted) stop();
      if (s.running) timer = setTimeout(() => dispatch('auto'), 690);
      play('stamp', .16);
      effect = 'toggle';
      break;
    case 'guess':
    case 'middle': {
      const door = action === 'middle' ? C.middle(s.hunt) : n;
      if (s.hunt.found || door < s.hunt.low || door > s.hunt.high) return;
      s.hunt = C.narrow(s.hunt, door, C.compare(secret, door));
      if (s.hunt.found) celebrate();
      effect = 'door';
      break;
    }
    case 'restart':
      stop();
      s.hunt = C.search(16);
      secret = secretDoor();
      break;
    default: return;
  }
  play(effect);
  render(action);
  if (focusId && !focused.isConnected) {
    const same = $(`[data-${focusKey}="${focusId}"]:enabled`);
    const next = same || $(`[data-hit="guess:${C.middle(s.hunt)}"]:enabled`) ||
      $('[data-act=restart], [data-act=rewind]');
    next?.focus({ preventScroll: true });
  }
}

access.addEventListener('keydown', event => {
  const cols = Number(access.dataset.columns);
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[event.key];
  if (!step) return;
  event.preventDefault();
  const buttons = [...access.children];
  let index = buttons.indexOf(event.target);
  do { index += step; } while (buttons[index]?.disabled);
  if (buttons[index] && !buttons[index].hasAttribute('aria-hidden')) {
    buttons[index].focus({ preventScroll: true });
  }
});
access.addEventListener('focusin', event => {
  for (const el of access.children) el.tabIndex = el === event.target ? 0 : -1;
});

document.addEventListener('pointerdown', unlock, { capture: true, passive: true });
document.addEventListener('pointerup', unlock, { capture: true, passive: true });
document.addEventListener('keydown', unlock);
document.addEventListener('click', event => {
  const el = event.target.closest('button');
  if (!el || el.disabled) return;
  studio?.cancelGesture();
  if (el.id === 'sound') {
    toggleSound(event);
    header();
  } else if (el.id === 'guide') {
    pause();
    library.showModal();
    el.ariaExpanded = 'true';
  } else if (el.id === 'close') library.close();
  else if (el.dataset.lang) {
    url.searchParams.set('lang', el.dataset.lang);
    history.replaceState(null, '', url);
    translate(el.dataset.lang);
    render('language');
  } else if (el.dataset.act || el.dataset.hit) {
    unlock(event);
    dispatch(el.dataset.act || el.dataset.hit);
  }
});
library.addEventListener('click', event => {
  if (event.target !== library) return;
  const r = library.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) library.close();
});
library.addEventListener('close', () => { $('#guide').ariaExpanded = 'false'; });

translate(lang === 'en' ? 'en' : 'zh');
render();

let context, retired = false;
function releaseStudio() {
  $('#workbench').removeEventListener('webglcontextlost', fallback);
  studio?.dispose();
  studio = null;
  // Three leaves internal textures and programs owned by the context.
  // Release it only on final teardown or when abandoning 3D.
  if (context && !context.isContextLost()) context.getExtension('WEBGL_lose_context')?.loseContext();
  context = null;
}

function fallback() {
  releaseStudio();
  stage.dataset.view = 'fallback';
  controls();
}

async function startStudio() {
  const canvas = $('#workbench');
  try { context = canvas.getContext('webgl2', { alpha: true, antialias: true }); }
  catch { return fallback(); }
  if (!context || context.isContextLost()) return fallback();
  const gl = context;
  canvas.addEventListener('webglcontextlost', fallback, { once: true });
  try {
    const { openStudio } = await import('./studio.js');
    // Context loss or navigation can win the race with the module load.
    if (context !== gl) return;
    if (gl.isContextLost()) return fallback();
    studio = openStudio(canvas, gl, s, dispatch);
    studio.build(machine());
    stage.dataset.view = '3d';
  } catch (error) {
    if (context !== gl) return;
    fallback();
    console.warn('3D workshop unavailable', error);
  }
}

function retire() {
  if (retired) return;
  retired = true;
  stop();
  closeAudio();
  releaseStudio();
}
function restore(event) {
  if (!retired || !event.persisted) return;
  retired = false;
  // A deliberately lost context cannot be reused on a back/forward visit.
  const canvas = $('#workbench');
  canvas.replaceWith(canvas.cloneNode(false));
  stage.dataset.view = 'loading';
  render('stop');
  startStudio();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !retired) pause();
});
window.addEventListener('pagehide', retire);
window.addEventListener('pageshow', restore);
startStudio();
