import { t, span, button, choices, range, setRange, row, note, reduced } from '../ui.js';
import { clamp, mix, ease, zooms, fraction, floorName, jumps, hop, jumpStart } from '../math-core.js';
import { dot, line, rect, path, paint, label, jade, mint, ink, soft, red, gold, wheat, paper, rule } from '../draw.js';

const signed = n => n > 0 ? '+' + n : String(n).replace('-', '−');
const format = n => String(n).replace('-', '−');
const pad = w => w < 500 ? 28 : 46;
const position = (n, w) => pad(w) + (n + 10) / 20 * (w - 2 * pad(w));
const numberAt = (x, w) => hop(0, Math.round(20 * (x - pad(w)) / (w - 2 * pad(w)) - 10));

function frog(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (const s of [-1, 1]) {
    dot(ctx, s * 16, -8, 6, '#7eac67', jade, 1.8);
    rect(ctx, s * 15 - 9, -5, 18, 5, 3, '#94ba73', jade, 1.5);
  }
  rect(ctx, -20, -32, 40, 31, 14, '#9dc77b', jade, 2);
  rect(ctx, -12, -15, 24, 13, 8, '#f4edbc');
  for (const s of [-1, 1]) {
    dot(ctx, s * 11, -30, 9, '#9dc77b', jade, 1.5);
    dot(ctx, s * 11, -30, 6.5, paper);
    dot(ctx, s * 11 + 1, -30, 3.7, ink);
    dot(ctx, s * 11 + 2, -32, 1.2, paper);
    dot(ctx, s * 14, -19, 2.6, '#da805d');
  }
  ctx.beginPath();
  ctx.moveTo(-7, -20);
  ctx.quadraticCurveTo(0, -13, 7, -20);
  paint(ctx, null, ink, 1.8);
  ctx.restore();
}

function ruler(ctx, w, y) {
  const small = w < 540;
  for (let n = -10; n <= 10; n++) {
    const x = position(n, w), color = !n ? ink : n < 0 ? red : jade;
    if (n !== 0) line(ctx, x, y, position(n - Math.sign(n), w), y, color, 3);
    const bold = !(n % 5);
    line(ctx, x, y - (bold ? 9 : 4), x, y + (bold ? 13 : 8), color, bold ? 2.5 : 1.5);
    if (!small || n % 2 === 0) label(ctx, format(n), x, y + 27, color, n ? small ? 12 : 15 : 18);
  }
}

function gauges(ctx, w, top, h, n) {
  const width = Math.min(275, (w - 38) / 2), half = (h - 30) / 2;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(w / 2 + s * (width / 2 + 6), top + h / 2);
    rect(ctx, -width / 2, -h / 2, width, h, 13, '#faf6eb', rule);
    const x = -width * .25, y = -n * (half - 7) / 10;
    const tx = width * .185;
    const color = n < 0 ? red : jade;
    if (s === -1) {
      rect(ctx, x - 22, -half, 44, 2 * half, 3, '#e7e3d7', soft, 1.5);
      rect(ctx, x - 21, 0, 42, half - 1, 1, '#d9c5ac');
      for (let i = -10; i <= 10; i++) {
        const yi = i * (half - 7) / 10;
        for (const dx of [-18, 12]) rect(ctx, x + dx, yi - 1, 6, 2, 1, '#aa997d');
      }
      line(ctx, x - 29, 0, x + 29, 0, gold, 2);
      rect(ctx, x - 9, -half, 18, 2 * half, 0, '#a99b80');
      rect(ctx, x - 10, y - 8, 20, 16, 2, color, paper, 1.5);
      line(ctx, x, y - 6, x, y + 7, paper);
      label(ctx, t('电梯楼层', 'Elevator'), tx, -32, soft, 13);
      label(ctx, floorName(n), tx, 0, color, width < 180 ? 22 : 27);
      label(ctx, n < 0 ? t('地下车库', 'Parking') : !n ? t('地面', 'Ground') : t('地面上', 'Upstairs'), tx, 32, soft, 13);
    } else {
      rect(ctx, x - 6, -half, 12, 2 * half - 3, 6, paper, soft, 1.5);
      dot(ctx, x, half - 4, 10, paper, soft, 1.5);
      rect(ctx, x - 3.5, y - 2, 7, half - y, 3, red);
      dot(ctx, x, half - 4, 7.5, red);
      for (let i = -10; i <= 10; i += 2) {
        const yi = i * (half - 7) / 10;
        line(ctx, x + 10, yi, x + (i ? 15 : 22), yi, i ? soft : red, i ? 1 : 2);
      }
      label(ctx, '0', x - 16, 0, red, 13);
      label(ctx, t('温度计', 'Temperature'), tx, -32, soft, 13);
      label(ctx, format(n) + '°C', tx, 0, color, width < 180 ? 21 : 27);
      label(ctx, t('0°C 结冰', 'Ice at 0°C'), tx, 32, soft, 13);
    }
    ctx.restore();
  }
}

export function crossing({ stage, controls, state, read, hint, insight }) {
  insight(t('从零往左跳是负数，往右跳是正数。', 'From zero, hop left for negative numbers and right for positive numbers.'),
    t('零下的气温和地下车库的楼层都在零以下。', 'Use numbers below zero for freezing days and underground parking.'));
  hint(t('拖动青蛙，看看楼层和温度', 'Drag the frog to move both gauges'), 'drag');
  state.n ??= 2;
  let from = state.n, progress = 1;
  function set(n, animate = false) {
    from = mix(from, state.n, ease(progress));
    progress = animate && !reduced() ? 0 : 1;
    state.n = n;
    read(span(format(n), n > 0 ? 'green' : n < 0 ? 'red' : ''));
    for (const b of buttons.children) b.disabled = Math.abs(n + Number(b.dataset.step)) > 10;
    stage.invalidate();
  }
  const buttons = row(...[-5, -1, 1, 5].map(step => {
    const b = button('hop-' + step, signed(step), () => set(hop(state.n, step), true),
      'action ' + (step < 0 ? 'red' : 'green'));
    b.dataset.step = step;
    return b;
  }));
  controls.append(note(t('想去地下二层？试试从地面往左跳。', 'Going to B2? Try hopping left from the ground floor.')),
    buttons, button('zero', t('回到零点', 'Back to zero'), () => set(0, true), 'action', 'back'));
  set(state.n);
  stage.drag(x => set(numberAt(x, stage.width)));
  stage.draw2D((ctx, w, h, dt) => {
    progress = Math.min(1, progress + dt * 2.4);
    const y = h * .35;
    ruler(ctx, w, y);
    const n = mix(from, state.n, ease(progress));
    dot(ctx, position(state.n, w), y, 5, paper, jade, 2);
    frog(ctx, position(n, w), y - 6 - Math.sin(progress * Math.PI) * 39, w < 520 ? 1 : 1.22);
    gauges(ctx, w, y + 51, h - y - 57, state.n);
    return progress < 1;
  });
}

export function fractions({ stage, controls, state, read, hint, insight }) {
  insight(t('把 1 平分成 4 份，每一份就是 1/4，也写作 0.25。', 'Split one whole into four equal pieces and each piece is 1/4, or 0.25.'),
    t('分蛋糕时用分数，量身高时可以用小数。', 'Use fractions to share cake and decimals to measure your height.'));
  hint(t('拖青蛙，给整条巧克力涂色', 'Drag the frog to shade the chocolate bar'), 'drag');
  state.zoom ??= 0;
  state.n ??= 1;
  let part, fade = 1, start = state.zoom, zoom = start;
  const frogPosition = range('fraction-position', t('青蛙位置', 'Frog position'), 0, zooms[state.zoom], 0,
    n => select(n / zooms[state.zoom]));
  function select(v) {
    part = fraction(v, zooms[state.zoom]);
    state.n = part.value;
    setRange(frogPosition, part.parts, part.label);
    read(span(part.label, 'green'), '=', span(String(part.value), 'gold'));
    stage.invalidate();
  }
  const zoomSlider = range('zoom', t('放大镜', 'Zoom'), 0, 3, state.zoom, change, i => zooms[i] + '×');
  const buttons = zooms.map((value, i) => button('zoom-' + value, value + '×', () => change(i)));
  function syncZoom() {
    setRange(zoomSlider, state.zoom, zooms[state.zoom] + '×');
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === state.zoom));
    frogPosition.querySelector('input').max = zooms[state.zoom];
  }
  function change(i) {
    start = zoom;
    fade = reduced() ? 1 : 0;
    state.zoom = i;
    syncZoom();
    select(1 / zooms[i]);
  }
  controls.append(note(t('放大 0 到 1 之间的空隙，找找藏在里面的数。', 'Zoom into the gap between 0 and 1. Which numbers are hiding there?')),
    zoomSlider, row(...buttons), frogPosition);
  const margin = w => w * (.19 - zoom * .04);
  syncZoom();
  select(state.n);
  stage.drag(x => select((x - margin(stage.width)) / (stage.width - 2 * margin(stage.width))));
  stage.draw2D((ctx, w, h, dt) => {
    fade = Math.min(1, fade + dt * 3.2);
    zoom = mix(start, state.zoom, ease(fade));
    const left = margin(w), width = w - left * 2, y = h * .36, d = zooms[state.zoom];
    line(ctx, left, y, w - left, y, ink, 2);
    line(ctx, left, y, left + part.value * width, y, jade, 4);
    for (let i = 0; i <= d; i++) {
      const x = left + width * i / d, f = fraction(i / d, d);
      ctx.globalAlpha = i === 0 || i === d ? 1 : fade;
      line(ctx, x, y - 7, x, y + 9, ink, 2);
      const small = width / d < 45;
      if (!small || i % 2 === 0 || d !== 10) {
        label(ctx, f.label, x, y + 26, jade, small ? 12 : 17);
        if (i && i < d) label(ctx, String(f.value), x, y + 49, gold, small ? 12 : 15);
      }
      ctx.globalAlpha = 1;
      if (i < d) {
        const bw = width / d - 4, by = h * .66, bh = h * .22;
        const filled = i < part.parts;
        rect(ctx, x + 2, by, bw, bh, 5, filled ? '#b46b36' : '#f4ecdc', filled ? gold : rule, 1.5);
        rect(ctx, x + 7, by + 6, bw - 10, bh - 12, 3, filled ? '#df9f5c' : paper, filled ? '#f9c988' : rule);
      }
    }
    frog(ctx, left + part.value * width, y - 6, w < 500 ? .94 : 1.35);
    label(ctx, t('一整条', 'One whole'), w / 2, h * .95, soft, 14);
    return fade < 1;
  });
}

export function equationJumps({ stage, controls, state, read, hint, insight }) {
  insight(t('把跳的方向反过来，就能从终点找回起点。', 'Reverse the jump to find the starting point from the finish.'),
    t('知道到站时间和路上要多久，就能倒推几点出发。', 'Count back from arrival time to find when to leave home.'));
  state.index ??= 0;
  state.n ??= 0;
  // A completed reverse jump rests at x. A completed forward jump rests
  // at x + step, leaving the start handle in place for another attempt.
  let progress = 1, back = true;
  const puzzle = () => jumps[state.index];
  const startSlider = range('jump-start', t('起点 x', 'Start x'), -10, 10, state.n, choose, format);
  function choose(n) {
    back = true;
    progress = 1;
    const [step] = puzzle();
    state.n = clamp(n, Math.max(-10, -10 - step), Math.min(10, 10 - step));
    update();
  }
  function update() {
    const [step, target] = puzzle(), solved = state.n === jumpStart(puzzle());
    const input = startSlider.querySelector('input');
    input.min = Math.max(-10, -10 - step);
    input.max = Math.min(10, 10 - step);
    setRange(startSlider, state.n, format(state.n));
    read(span(solved ? format(state.n) : 'x', 'red'), (step > 0 ? '+ ' : '− ') + Math.abs(step) + ' = ' + format(target));
    hint(solved ? t('找到了！x = ', 'You found it! x = ') + format(state.n) :
      t('拖动起点 x，试着跳到小旗子上', 'Drag the start x to land at the flag'), 'drag');
    stage.invalidate();
  }
  function launch(reverse) {
    back = reverse;
    if (back) state.n = jumpStart(puzzle());
    progress = reduced() ? 1 : 0;
    update();
  }
  controls.append(note(t('已知跳了几格，也知道终点。起点在哪里？', 'You know the jump and the finish. Where did the frog start?')),
    choices('jump', jumps.map((_, i) => String(i + 1)), state.index, i => {
      state.index = i;
      choose(0);
    }),
    startSlider,
    button('reverse', t('倒着跳回去', 'Jump Back'), () => launch(true), 'primary action', 'back'),
    button('forward', t('往前跳一次', 'Try the jump'), () => launch(false), 'action', 'play'));
  const drag = x => choose(numberAt(x, stage.width));
  stage.drag(drag, drag, cancelled => { if (!cancelled) launch(false); });
  update();
  stage.draw2D((ctx, w, h, dt) => {
    const [step, target] = puzzle();
    progress = Math.min(1, progress + dt * 1.15);
    const y = h * .71, high = h * .35;
    const x = n => position(n, w);
    const a = x(state.n), b = x(state.n + step);
    const start = x(jumpStart(puzzle())), end = x(target);
    ruler(ctx, w, y);
    line(ctx, end, y, end, y - 68, red, 2.5);
    path(ctx, [[end, y-68],[end+21, y-60],[end, y-52]], red);
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(start, y);
    ctx.quadraticCurveTo((start + end) / 2, y - high * 2, end, y);
    paint(ctx, null, gold, 2);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(a, y);
    ctx.quadraticCurveTo((a + b) / 2, y - high * 2, b, y);
    paint(ctx, null, jade, 3);
    dot(ctx, a, y, 10, paper, gold, 3);
    dot(ctx, a, y, 4, gold);
    label(ctx, 'x = ' + format(state.n), clamp(a, 38, w - 38), Math.min(h - 13, y + 55), gold, 17);
    dot(ctx, b, y, 5, jade, paper, 1.5);
    const p = back ? 1 - progress : progress;
    frog(ctx, mix(a, b, p), y - high * 4 * p * (1 - p) - 8);
    label(ctx, signed(step), (a + b) / 2, Math.max(15, y - high - 65), jade, 22);
    return progress < 1;
  });
}
