import { icon } from '../icons.js';

// Turtle motion and relative turns in degrees follow the Python Software Foundation's
// turtle reference https://docs.python.org/3/library/turtle.html#turtle.forward
// and https://docs.python.org/3/library/turtle.html#turtle.right . Here y increases
// down the screen, so positive rotation is clockwise. The programs are our own.
const lengths = [1, 2, 3, 4, 5, 6];
const angles = [30, 45, 60, 72, 90, 120, 135, 144, 150, 180];
const limit = 6;
const inks = ['#167770', '#bf5934', '#406495', '#ae7013', '#9b4961', '#4a7739'];
export const examples = [
  { title: ['三角形', 'Triangle'], times: 3, code: [['go', 4], ['left', 120]] },
  { title: ['正方形', 'Square'], times: 4, code: [['go', 4], ['right', 90]] },
  { title: ['星星', 'Star'], times: 5, code: [['go', 5], ['right', 144]] },
  { title: ['太阳', 'Sun'], times: 8, code: [['go', 4], ['right', 135], ['go', 4], ['left', 90]] },
  { title: ['雪花', 'Snow'], times: 6, code: [['go', 3], ['right', 90], ['go', 2], ['right', 90], ['go', 3], ['right', 120]] },
];

function values(op) {
  if (op === 'go') return lengths;
  if (op === 'left' || op === 'right') return angles;
  throw new RangeError('Unknown instruction');
}

// Record every boundary, including in-place turns. Playback, scrubbing and the
// little example keys all use the same trace. No special cases for closed shapes.
export function execute({ code, times }) {
  if (!Number.isInteger(times) || times < 1 || times > 12 || !Array.isArray(code) || code.length > limit)
    throw new RangeError('Program size');
  const trace = [{ x: 0, y: 0, heading: 0, lap: 0, index: -1 }];
  let x = 0, y = 0, heading = 0;
  for (let lap = 1; lap <= times; lap++) {
    for (const [index, [op, n]] of code.entries()) {
      if (!values(op).includes(n)) throw new RangeError('Instruction argument');
      if (op === 'go') {
        const angle = heading * Math.PI / 180;
        x += n * Math.cos(angle);
        y += n * Math.sin(angle);
      } else heading += op === 'right' ? n : -n;
      trace.push({ x, y, heading, lap, index });
    }
  }
  return trace;
}

export function sample(trace, progress) {
  const step = Math.ceil(progress);
  if (Number.isInteger(progress)) return trace[step];
  const a = trace[step - 1], b = trace[step];
  const mix = key => a[key] + (b[key] - a[key]) * (progress - step + 1);
  return { ...b, x: mix('x'), y: mix('y'), heading: mix('heading') };
}

function fit(trace, w, h, margin, minimum = 1) {
  const xs = trace.map(p => p.x), ys = trace.map(p => p.y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  const unit = Math.min((w - margin * 2) / Math.max(width, minimum), (h - margin * 2) / Math.max(height, minimum));
  const x = (w - width * unit) / 2 - left * unit;
  const y = (h - height * unit) / 2 - top * unit;
  return { unit, x, y, point: p => [x + p.x * unit, y + p.y * unit] };
}

function miniature(program) {
  const trace = execute(program);
  const { point } = fit(trace, 32, 32, 3);
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><polyline fill="none" stroke="currentColor"
    stroke-linejoin="round" stroke-width="2.3" points="${trace.map(point).join(' ')}"/></svg>`;
}

const turtle = `<g class="pen" stroke="#234f40" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="0" cy="3" rx="21" ry="17" fill="#33251621" stroke="none"/>
  <path d="M-15 -4 Q-21 -3 -23 2 L-14 3" fill="#86bd6d"/>
  <g fill="#83be76" stroke-width="1.6">
    ${[-1, 1].map(side => `<g transform="scale(1 ${side})">
      <path d="M4 12 Q13 27 16 19 Q17 13 12 7Z"/>
      <path d="M-12 8 Q-21 15 -17 19 Q-11 21 -5 11Z"/>
    </g>`).join('')}
    <path d="M11 -5 Q25 -15 27 0 Q25 15 11 5Z"/>
  </g>
  <path d="M19 -7 Q25 -6 25 -1" fill="none" stroke="#cde49e" stroke-width="1.8"/>
  <g fill="#282820" stroke="none"><circle cx="22" cy="-4" r="1.8"/><circle cx="22" cy="4" r="1.8"/></g>
  <ellipse rx="18" ry="16" cx="-1" fill="#f5ce79" stroke-width="2"/>
  <ellipse rx="15" ry="13" cx="-1" fill="#2b8b74" stroke-width="1.6"/>
  <path d="M-8 0 -5 -7H3L8 0 3 7H-5Z" fill="#316a52" stroke="#f7ce7a"/>
  <path d="M-16 0H-8M8 0H14M-5 -7 -8 -12M-5 7 -8 12M3 -7 6 -12M3 7 6 12" stroke="#f7ce7a"/>
  <path d="M-3 -3 2 0 -3 3" fill="none" stroke="#fff5cc" stroke-width="2.4"/>
</g>`;

const symbols = {
  go: '<path d="M12 21V3m-7 7 7-7 7 7"/>',
  left: '<path d="M20 20v-4q0-7-7-7H4m6-6L4 9l6 6"/>',
  right: '<path d="M4 20v-4q0-7 7-7h9m-6-6 6 6-6 6"/>',
  erase: '<path d="M9 4h13v16H9l-7-8zM12 9l6 6m0-6-6 6"/>',
  loop: '<path d="M5 8h11a5 5 0 0 1 0 10H6M10 3 5 8l5 5"/>',
  less: '<path d="M5 12H19"/>',
};
const symbol = op => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${symbols[op]}</svg>`;

export function mount({ root, t, play, signal, state: s, refresh }) {
  const names = { go: t('前进', 'Move'), left: t('左转', 'Left'), right: t('右转', 'Right') };
  const $ = selector => root.querySelector(selector);
  const key = (action, label, html) =>
    `<button type="button" data-draw="${action}" aria-label="${label}" title="${label}">${html}</button>`;
  root.innerHTML = `
    <div class="sketch">
      <svg class="paper" role="img" aria-label="${t('小海龟的足迹', 'Turtle drawing')}">
        <defs><pattern id="loop-dots" patternUnits="userSpaceOnUse"><circle r="1.2" cx="2" cy="2" fill="#d6cfbc"/></pattern></defs>
        <rect width="100%" height="100%" fill="url(#loop-dots)"/>
        <polyline class="guide" fill="none" stroke="#a99b84" stroke-dasharray="3 7" stroke-width="2.5" stroke-linecap="round"/>
        <g class="lines" stroke-linecap="round"></g>
        <circle class="start" r="5" fill="#fffaf0" stroke="#534633" stroke-width="2.5"/>
        ${turtle}
      </svg>
    </div>
    <div class="samples" role="group" aria-label="${t('示例程序', 'Examples')}">
      ${examples.map((p, i) => `<button type="button" data-example="${i}" title="${t(...p.title)}">
        ${miniature(p)}<span>${t(...p.title)}</span></button>`).join('')}
    </div>
    <div class="program">
      <div class="repeat">
        <div class="counter">
          ${symbol('loop')}${t('重复', 'Repeat')}
          ${key('less', t('少一次', 'Repeat once less'), symbol('less'))}
          <b class="times"></b>
          ${key('more', t('多一次', 'Repeat once more'), icon('plus'))}
          <span class="lap" aria-live="polite"></span>
        </div>
        <div class="blocks" role="group" aria-label="${t('指令', 'Instructions')}"></div>
      </div>
      <div class="palette">
        ${Object.keys(names).map(op => `<button type="button" data-add="${op}" data-op="${op}"
          aria-label="${t('添加', 'Add ')}${names[op]}">${icon('plus')}${symbol(op)}${names[op]}</button>`).join('')}
        ${key('erase', t('删除最后一块', 'Delete last block'), symbol('erase'))}
      </div>
    </div>
    <div class="playback">
      ${key('reset', t('回到起点', 'Rewind'), icon('reset'))}
      <input aria-label="${t('执行进度', 'Program progress')}" type="range" min="0" step="1">
      ${key('step', t('走一步', 'Step'), icon('step') + t('单步', 'Step'))}
      <button type="button" class="primary" data-draw="run"></button>
    </div>`;

  const sheet = $('.paper'), blocks = $('.blocks'), slider = $('input');
  const run = $('[data-draw=run]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let trace, end, view, playing = false, drag, scrub;
  function choose(i) {
    s.example = i;
    s.code = examples[i].code.slice();
    s.times = examples[i].times;
  }
  function setPlaying(value) {
    playing = value;
    run.innerHTML = playing ? icon('pause') + t('暂停', 'Pause') : icon('play') + t('运行', 'Run');
    run.setAttribute('aria-pressed', String(playing));
    if (playing) refresh();
  }
  function size() {
    const w = sheet.clientWidth, h = sheet.clientHeight;
    if (!w || !h || (view?.w === w && view.h === h)) return;
    const scale = Math.max(.72, Math.min(1.42, Math.min(w, h) / 380));
    // Keep short strokes on the same scale so increasing their length has a
    // visible effect. Longer programs zoom out to keep the whole path in view.
    view = { w, h, scale, ...fit(trace, w, h, scale * 38, 5.3) };
    const { point, x, y, unit } = view;
    let spacing = unit;
    while (spacing > 36) spacing /= 2;
    while (spacing > 0 && spacing < 14) spacing *= 2;
    const pattern = $('#loop-dots');
    pattern.setAttribute('x', x - 2);
    pattern.setAttribute('y', y - 2);
    for (const attr of ['width', 'height']) pattern.setAttribute(attr, spacing);
    $('.start').setAttribute('transform', `translate(${x},${y})`);
    $('.guide').setAttribute('points', trace.map(point).join(' '));
    $('.lines').innerHTML = trace.slice(1).map((p, i) => {
      if (s.code[p.index][0] !== 'go') return '';
      const [x1, y1] = point(trace[i]), [x2, y2] = point(p);
      return `<line data-to="${i+1}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
        stroke="${inks[(p.lap - 1) % inks.length]}" stroke-width="${scale * 5.4}" pathLength="1"/>`;
    }).join('');
  }
  function draw() {
    if (!view) return;
    const progress = playing && reduced.matches ? Math.floor(s.progress) : s.progress;
    const p = sample(trace, progress);
    $('.pen').setAttribute('transform', `translate(${view.point(p)}) rotate(${p.heading}) scale(${view.scale})`);
    for (const line of $('.lines').children) {
      const fraction = progress - Number(line.dataset.to) + 1;
      line.style.visibility = fraction <= 0 ? 'hidden' : 'visible';
      line.setAttribute('stroke-dasharray', fraction >= 1 ? 'none' : `${Math.max(0, fraction)} 1`);
    }
    const lap = p.lap ? t(`第 ${p.lap} 轮`, `Lap ${p.lap}`) : t('起点', 'Start');
    if ($('.lap').textContent !== lap) $('.lap').textContent = lap;
    slider.value = Math.floor(progress);
    for (const el of blocks.querySelectorAll('button'))
      el.classList.toggle('current', Number(el.dataset.block) === p.index && (playing || progress < end));
  }
  function compile(preview = true) {
    cancelDrag();
    scrub = null;
    setPlaying(false);
    trace = execute(s);
    view = null;
    end = trace.length - 1;
    if (preview) s.progress = end;
    slider.max = end;
    $('.times').textContent = s.times;
    $('[data-draw=less]').disabled = s.times === 1;
    $('[data-draw=more]').disabled = s.times === 12;
    for (const b of root.querySelectorAll('[data-example]')) b.ariaPressed = String(Number(b.dataset.example) === s.example);
    for (const b of root.querySelectorAll('[data-add]')) b.disabled = s.code.length === limit;
    for (const b of root.querySelectorAll('.playback button, [data-draw=erase], input')) b.disabled = !end;
    blocks.innerHTML = Array.from({ length: limit }, (_, i) => {
      if (!s.code[i]) return '<span class="slot" aria-hidden="true"></span>';
      const [op, n] = s.code[i];
      const label = n + (op === 'go' ? '' : '°');
      return `<button type="button" data-op="${op}" data-block="${i}" aria-label="${i+1}. ${names[op]} ${label}"
        aria-keyshortcuts="ArrowRight ArrowLeft ArrowUp ArrowDown Delete">${symbol(op)}${label}</button>`;
    }).join('');
    size();
    draw();
  }
  function edit(focus) {
    s.example = -1;
    compile();
    if (focus != null) blocks.children[focus]?.focus({ preventScroll: true });
    play('wood');
  }
  function change(i, delta) {
    const [op, n] = s.code[i], list = values(op);
    s.code[i] = [op, list[(list.indexOf(n) + delta + list.length) % list.length]];
    edit(i);
  }
  function move(from, to) {
    if (to < 0 || to >= s.code.length || to === from) return;
    s.code.splice(to, 0, ...s.code.splice(from, 1));
    edit(to);
  }
  function start() {
    if (!end) return;
    if (s.progress === end) s.progress = 0;
    setPlaying(!playing);
    play('click');
    draw();
  }
  root.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    const { example, add, block, draw: action } = b.dataset;
    if (example != null) {
      choose(Number(example));
      compile();
      play('stamp');
    } else if (block != null) {
      // Touch may synthesize a second click on the newly rendered block.
      // Pointer taps are handled on release. Keep keyboard/AT activation.
      if (!event.detail) change(Number(block), 1);
    } else if (add) {
      s.code.push([add, add === 'go' ? 3 : 90]);
      edit();
    } else if (action === 'erase') {
      s.code.pop();
      edit();
    } else if (action === 'less' || action === 'more') {
      s.times += action === 'more' ? 1 : -1;
      edit();
    } else if (action === 'run') start();
    else if (action === 'reset' || action === 'step') {
      setPlaying(false);
      s.progress = action === 'reset' ? 0 : s.progress === end ? 1 : Math.floor(s.progress) + 1;
      draw();
      play(s.progress === end ? 'chime' : 'toggle');
    }
  }, { signal });
  slider.addEventListener('input', () => {
    setPlaying(false);
    s.progress = Number(slider.value);
    draw();
  }, { signal });

  blocks.addEventListener('keydown', event => {
    const i = Number(event.target.dataset.block);
    if (event.key === 'ArrowLeft') move(i, i - 1);
    else if (event.key === 'ArrowRight') move(i, i + 1);
    else if (event.key === 'ArrowUp') change(i, 1);
    else if (event.key === 'ArrowDown') change(i, -1);
    else if (['Delete', 'Backspace'].includes(event.key)) {
      s.code.splice(i, 1);
      edit(Math.min(i, s.code.length - 1));
      if (!s.code.length) $('[data-add=go]').focus();
    } else return;
    event.preventDefault();
  }, { signal });

  // Capture on the strip so lifting a dragged block won't also click it.
  blocks.addEventListener('pointerdown', e => {
    const button = e.target.closest('button');
    if (!button || !e.isPrimary || e.button !== 0) return;
    const i = Number(button.dataset.block);
    drag = { id: e.pointerId, x: e.clientX, button, i, to: i };
    blocks.setPointerCapture(e.pointerId);
  }, { signal });
  blocks.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) < 5 && !drag.moved) return;
    drag.moved = true;
    const stride = blocks.children[1].offsetLeft - blocks.children[0].offsetLeft;
    const shift = Math.min(s.code.length - 1 - drag.i, Math.max(-drag.i, dx / stride));
    drag.to = drag.i + Math.round(shift);
    drag.button.classList.add('moving');
    for (const [i, b] of [...blocks.children].entries()) {
      const step = i === drag.i ? shift : i > drag.i && i <= drag.to ? -1 : i < drag.i && i >= drag.to ? 1 : 0;
      b.style.transform = `translateX(${step * stride}px)`;
    }
  }, { signal });
  function cancelDrag() {
    if (!drag) return;
    drag.button.classList.remove('moving');
    for (const b of blocks.children) b.style.transform = '';
    drag = null;
  }
  blocks.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    const { i, to, moved } = drag;
    cancelDrag();
    if (moved) move(i, to);
    else change(i, 1);
  }, { signal });
  blocks.addEventListener('lostpointercapture', cancelDrag, { signal });
  sheet.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !end) return;
    scrub = { id: e.pointerId, x: e.clientX };
    sheet.setPointerCapture(e.pointerId);
  }, { signal });
  sheet.addEventListener('pointermove', e => {
    if (scrub?.id !== e.pointerId || (!scrub.moved && Math.abs(scrub.x - e.clientX) < 5)) return;
    if (!scrub.moved) setPlaying(false);
    scrub.moved = true;
    const r = sheet.getBoundingClientRect();
    s.progress = Math.round(end * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
    draw();
  }, { signal });
  sheet.addEventListener('pointerup', e => {
    if (scrub?.id === e.pointerId && !scrub.moved) start();
  }, { signal });
  sheet.addEventListener('lostpointercapture', () => { scrub = null; }, { signal });
  if (!s.code) choose(2);
  compile(s.progress == null);
  return {
    hint: t('点积木改数字，拖动换顺序', 'Tap to edit. Drag to reorder.'),
    parent: [
      t('海龟从圆点出发，开始时朝右。先选正方形，按「单步」看它前进 4 步，再向自己的右边转 90°。转身时会画线吗？这两块积木重复 4 轮，海龟就回到了起点。每轮换一种墨色，六种颜色轮流用。',
        'The turtle starts at the dot, facing right. Choose Square and press Step. It moves 4 units, then turns 90° to its own right. Does it draw as it turns? Repeat both blocks four times to get home. Ink changes each round, cycling through six colours.'),
      t('试试只把重复次数改成 3，正方形少了哪条边？再点转弯积木，把 90° 改成 120°，会画出什么？每轮都从上一轮停下的位置和朝向继续。转角是海龟转过的角度，等边三角形的每个内角是 60°。',
        'Try just three repeats. Which side is missing? Now tap the turn block to change 90° to 120°. What shape do you get? Each round continues from the previous position and heading. The turtle turns through 120° at each corner of an equilateral triangle whose inside angles are 60°.'),
      t('加号把指令接在最后，退格键移去最后一块。编辑时直接预览成品，画纸会自动缩放。按回转箭头回到起点，虚线是预告。左右拖动画纸可以回看。用键盘时，左右键移动积木，上下键改数字。',
        'Add a command at the end with a plus key, or remove the last one with backspace. Edits preview the whole drawing, scaled to fit. Rewind to see the plan in dashes. Drag across the paper to scrub. On a block, use left and right keys to reorder and up and down to change its value.'),
    ],
    pause() {
      cancelDrag();
      scrub = null;
      setPlaying(false);
    },
    tick(dt) {
      size();
      if (playing) {
        const before = Math.floor(s.progress);
        s.progress = Math.min(end, s.progress + dt / .46);
        if (s.progress === end) {
          setPlaying(false);
          play('chime');
        } else if (Math.floor(s.progress) !== before) play('click');
      }
      draw();
      return playing;
    },
  };
}
