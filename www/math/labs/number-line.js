import { t, span, button, choices, range, setRange, row, reduced } from '../ui.js';
import { sound } from '../sound.js';
import { clamp, mix, ease, zooms, fraction, floorName, jumps, hop, jumpStart } from '../math-core.js';
import { dot, line, rect, path, paint, label, jade, ink, soft, red, gold, paper, rule } from '../draw.js';

const signed = n => n > 0 ? '+' + n : String(n).replace('-', '−');
const format = n => String(n).replace('-', '−');
const pad = w => w < 500 ? 28 : 46;
const position = (n, w) => pad(w) + (n + 10) / 20 * (w - 2 * pad(w));
const numberAt = (x, w) => hop(0, Math.round(20 * (x - pad(w)) / (w - 2 * pad(w)) - 10));

function ripple(ctx,x,y,time) {
  if (time <= 0 || time >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1-time;
  ctx.beginPath();
  ctx.ellipse(x,y,17+time*34,3+time*8,0,0,Math.PI*2);
  paint(ctx,null,'#4f9980',3);
  ctx.restore();
}

function frog(ctx, x, y, scale = 1, squash = 0, thrust = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale*(1+squash),scale*(1-squash));
  if (thrust) {
    for (const s of [-1,1]) {
      path(ctx,[[s*15-6,-12],[s*14,25*thrust],[s*15+6,-12]],'#ed7024','#ad491c');
      path(ctx,[[s*15-3,-7],[s*14,14*thrust],[s*15+3,-7]],'#fff2ac');
    }
  }
  const skin = ctx.createRadialGradient(-8,-27,2,0,-18,26);
  skin.addColorStop(0,'#c4eb87');
  skin.addColorStop(.56,'#91c569');
  skin.addColorStop(1,'#449365');
  for (const s of [-1, 1]) {
    dot(ctx, s * 16, -8, 6, '#7eac67', jade, 1.8);
    rect(ctx, s * 15 - 9, -5, 18, 5, 3, '#94ba73', jade, 1.5);
  }
  rect(ctx, -20, -32, 40, 31, 14, skin, jade, 2);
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
    rect(ctx,-width/2,-h/2+3,width,h,14,'#c196633b');
    rect(ctx,-width/2,-h/2,width,h,14,'#fcf8ec','#dbbf93',1.4);
    for (const u of [-1,1]) for (const v of [-1,1]) {
      dot(ctx,u*(width/2-11),v*(h/2-11),3,'#efca84',gold,.7);
    }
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

    }
    ctx.restore();
  }
}

export function crossing({ stage, controls, state, read, hint, insight }) {
  insight(t('从零往左跳是负数，往右跳是正数。', 'From zero, hop left for negative numbers and right for positive numbers.'),
    t('零下的气温和地下车库的楼层都在零以下。', 'Use numbers below zero for freezing days and underground parking.'));
  hint(t('拖青蛙过零点', 'Drag across zero'), 'drag');
  state.n ??= 2;
  let from = state.n, progress = 1, landing = 1;
  function set(n, animate = false) {
    if (state.n !== n) sound.hop();
    from = mix(from, state.n, ease(progress));
    landing = 1;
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
  controls.append(buttons, button('zero', t('回到零点', 'Back to zero'), () => set(0, true), 'action', 'back'));
  set(state.n);
  stage.drag(x => set(numberAt(x, stage.width)));
  stage.draw2D((ctx, w, h, dt) => {
    const before = progress;
    progress = Math.min(1,progress+dt*2.13);
    if (before<1 && progress===1) { landing=0; sound.bin(); }
    landing = Math.min(1,landing+dt*2.7);
    const y = h*.38;
    ruler(ctx,w,y);
    const p = ease(progress), n = mix(from,state.n,p);
    const at = position(n,w), scale = mix(w<520?1.05:1.35,1.55,1-Math.abs(n/10)**4);
    const high = Math.min(h*.20,39+Math.abs(state.n-from)*10);
    const arc = 4*p*(1-p);
    dot(ctx,position(state.n,w),y,5,paper,jade,2);
    ripple(ctx,at,y-3,landing);
    frog(ctx,at,y-6-arc*high,scale,.12*Math.sin(landing*2*Math.PI)*(1-landing)-.07*arc);
    gauges(ctx, w, y + 51, h - y - 57, state.n);
    return progress < 1 || landing < 1;
  });
}

export function fractions({ stage, controls, state, read, hint, insight }) {
  insight(t('把 1 平分成 4 份，每一份就是 1/4，也写作 0.25。', 'Split one whole into four equal pieces and each piece is 1/4, or 0.25.'),
    t('分蛋糕时用分数，量身高时可以用小数。', 'Use fractions to share cake and decimals to measure your height.'));
  hint(t('拖青蛙分巧克力', 'Drag to share the chocolate'), 'drag');
  state.zoom ??= 0;
  state.n ??= 1;
  let part, fade = 1, start = state.zoom, zoom = start;
  const frogPosition = range('fraction-position', t('青蛙位置', 'Frog position'), 0, zooms[state.zoom], 0,
    n => select(n / zooms[state.zoom]));
  function select(v) {
    const last = part;
    part = fraction(v, zooms[state.zoom]);
    if (last && last.value !== part.value) sound.hop();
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
  controls.append(row(...buttons),zoomSlider,frogPosition);
  const margin = w => Math.max(32,w*(.225-zoom*.042));
  syncZoom();
  select(state.n);
  stage.drag(x => select((x - margin(stage.width)) / (stage.width - 2 * margin(stage.width))));
  stage.draw2D((ctx, w, h, dt) => {
    fade = Math.min(1, fade + dt * 3.2);
    zoom = mix(start, state.zoom, ease(fade));
    const left = margin(w), width = w - left * 2, y = h * .36, d = zooms[state.zoom];
    const at = left + part.value*width;
    const radius = Math.min(54,h*.1,w*.118);
    const cx = clamp(at,radius+9,w-radius-9), cy = y-radius-11;
    const dir = cx<w/2?1:-1;
    const outer = ctx.createRadialGradient(cx-radius*.42,cy-radius*.38,1,cx,cy,radius);
    outer.addColorStop(0,'#ffffff');
    outer.addColorStop(.78,'#e2f5ea');
    outer.addColorStop(1,'#b8dcd2');
    line(ctx,cx+dir*radius*.75,cy-radius*.52,cx+dir*radius*1.63,cy-radius*1.18,'#8a512b',14);
    line(ctx,cx+dir*radius*.75,cy-radius*.52,cx+dir*radius*1.63,cy-radius*1.18,'#ce894c',6);
    dot(ctx,cx,cy,radius+4,'#db9e4e',gold,2);
    dot(ctx,cx,cy,radius,outer,'#ffdc93',2.5);
    line(ctx,cx,cy+radius-6,at,y,jade,1.6);
    frog(ctx,cx,cy+radius*.59,radius*.029);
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
        const glaze = ctx.createLinearGradient(0,by,0,by+bh);
        glaze.addColorStop(0,'#f7b975');
        glaze.addColorStop(.17,'#d48750');
        glaze.addColorStop(1,'#91421d');
        rect(ctx,x+6,by+5,bw-8,bh-13,3,filled?glaze:paper,filled?'#f9c988':rule);
        if (filled) line(ctx,x+9,by+8,x+bw-6,by+8,'#ffd4a1',1.6);
      }
    }
    dot(ctx,at,y,6,jade,paper,1.8);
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
  let progress = 1, landing = 1, back = true;
  const puzzle = () => jumps[state.index];
  const startSlider = range('jump-start', t('起点 x', 'Start x'), -10, 10, state.n, choose, format);
  function choose(n) {
    back = true;
    landing = progress = 1;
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
      t('拖起点，松手跳', 'Drag x, release to jump'), 'drag');
    stage.invalidate();
  }
  function launch(reverse) {
    back = reverse;
    sound.hop(true);
    landing = 1;
    if (back) state.n = jumpStart(puzzle());
    progress = reduced() ? 1 : 0;
    update();
  }
  controls.append(choices('jump', jumps.map((_, i) => String(i + 1)), state.index, i => {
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
    const before = progress;
    progress = Math.min(1,progress+dt*1.4);
    if (before<1 && progress===1) { landing=0; sound.bin(); }
    landing = Math.min(1,landing+dt*2.7);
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
    const px = mix(a,b,p), arc = 4*p*(1-p);
    ripple(ctx,px,y-4,landing);
    const size = Math.min(1.37,(Math.min(px,w-px)-1)/26);
    frog(ctx,px,y-high*arc-8,size,.145*Math.sin(landing*2*Math.PI)*(1-landing)-.05*arc,arc);
    label(ctx, signed(step), (a + b) / 2, Math.max(15, y - high - 65), jade, 22);
    return progress < 1 || landing < 1;
  });
}
