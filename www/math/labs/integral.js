import { t, el, span, stat, note, choices, button, range, icon, reduced } from '../ui.js';
import { clamp, mix, ease, slices, circlePieces, hills, riemann } from '../math-core.js';
import { dot, line, rect, paint, label, grid, ink, jade, gold, mint, red, paper, soft } from '../draw.js';

function measure(ctx, x, y, length, text, vertical = false) {
  const a = vertical ? 0 : length, b = vertical ? length : 0;
  const dx = vertical ? 4 : 0, dy = vertical ? 0 : 4;
  line(ctx, x, y, x + a, y + b, soft, 1.3);
  for (const s of [0, 1]) line(ctx, x + s*a - dx, y + s*b - dy, x + s*a + dx, y + s*b + dy, soft, 1.3);
  label(ctx, text, x + a/2 + (vertical ? 16 : 0), y + b/2 + (vertical ? 0 : -18), ink, 15);
}

export function circle({ stage, state, controls, read, hint, insight }) {
  insight(t('扇形切得越细，拼起来就越像长方形，面积一直没变。',
    'Thinner slices make a better rectangle and keep every bit of the circle’s area.'),
  t('知道圆形水池的底面积和水深，就能算出能装多少水。', 'Use the area of a round pool and its depth to find how much water it holds.'));
  state.index ??= 1;
  state.progress ??= 0;
  let model, target = state.progress;
  const action = button('unroll', '', () => {
    target = target < .5 ? 1 : 0;
    if (reduced()) scrub(target);
    refresh();
    stage.invalidate();
  }, 'primary action');
  function refresh() {
    model = circlePieces(slices[state.index]);
    const n = model.pieces.length;
    read(span(t(n + ' 片', n + ' slices'), 'green'), el('small', '', t('面积', 'Area')), '→ πr²');
    hint(target < .5 ? t('试试把圆展开，再切得更细', 'Unroll the circle, then try thinner slices') :
      t('上边长 ≈ πr，高 ≈ r', 'Top ≈ πr, height ≈ r'), 'split');
    action.replaceChildren(icon(target < .5 ? 'play' : 'back'), target < .5 ?
      t('展开拼一拼', 'Unroll & Interlock') : t('拼回圆形', 'Roll it back'));
    stage.invalidate();
  }
  const slider = range('unfold', t('拼接进度', 'Unroll'), 0, 100, Math.round(state.progress * 100), v => {
    state.progress = target = v / 100;
    refresh();
  }, v => v + '%');
  function scrub(p) {
    state.progress = p;
    const input = slider.querySelector('input');
    input.value = Math.round(p * 100);
    slider.querySelector('output').value = input.value + '%';
    input.setAttribute('aria-valuetext', input.value + '%');
  }
  controls.append(note(t('把圆切成小扇子，一个朝上，一个朝下。', 'Cut the circle into fans. Turn every other fan upside down.')),
    range('slices', t('切成几片', 'Slices'), 0, slices.length - 1, state.index, i => {
      state.index = i;
      refresh();
    }, i => String(slices[i])), action, slider);
  refresh();
  stage.draw2D((ctx, w, h, dt) => {
    if (target !== state.progress) scrub(state.progress + clamp(target - state.progress, -dt * .77, dt * .77));
    const { half, height, width, pieces } = model;
    const p = state.progress, t0 = ease(p);
    const r = mix(Math.min(w * .36, h * .405), Math.min((w - 100) / (width + Math.sin(half)), h * .43), t0);
    const cx = w/2 - 12 * t0, cy = h/2 + 7 * t0;
    if (p > .7) {
      ctx.globalAlpha = (p - .7) / .3;
      ctx.setLineDash([5, 5]);
      rect(ctx, cx - Math.PI*r/2, cy - r/2, Math.PI*r, r, 0, null, red, 1.5);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    for (const [i, piece] of pieces.entries()) {
      const progress = ease(clamp((p - .14 * i / pieces.length) / .86, 0, 1));
      const spread = r * .24 * Math.sin(progress * Math.PI);
      const turn = piece.to - piece.from;
      const angle = piece.from + Math.atan2(Math.sin(turn), Math.cos(turn)) * progress;
      const x = cx + r * piece.x * progress + spread * Math.cos(piece.from);
      const y = cy + r * piece.y * progress + spread * Math.sin(piece.from);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, r, angle - half, angle + half);
      ctx.closePath();
      paint(ctx, i % 2 ? '#dda451' : '#368370', paper, Math.min(2, 48 / pieces.length));
    }
    if (p < .06) {
      line(ctx, cx, cy, cx, cy - r, ink, 2);
      dot(ctx, cx, cy, 5, ink, paper, 2);
      label(ctx, t('半径 r', 'Radius r'), cx, cy - r - 18, ink, 15);
    } else if (p > .96) {
      const top = cy - r * (1 - height/2);
      measure(ctx, cx - width*r/2, top - 16, width*r, t('半周长 πr', 'Halfway around · πr'));
      measure(ctx, cx + (width + Math.sin(half))*r/2 + 13, cy - r*height/2, r*height, 'r', true);
      label(ctx, 'πr × r = πr²', cx, cy + r * (1 - height/2) + 30, red, 20);
    }
    return state.progress !== target;
  });
}

export function hill({ stage, state, controls, read, hint, insight }) {
  insight(t('用越来越窄的小长方形，就能量出弯曲边界里的面积。', 'Narrower rectangles fit a curvy edge more closely.'),
    t('量弯曲的地块，或把火箭每一小段路程加起来。', 'Measure a curvy field or add up a rocket’s journey in tiny steps.'));
  state.n ??= 5;
  state.shape ??= 0;
  let model;
  function update() {
    model = riemann(hills[state.shape], state.n);
    read(stat(t('方块总面积', 'Rectangles'), model.sum.toFixed(3), 'gold'),
      stat(t('真实曲线面积', 'Exact area'), model.area.toFixed(3), 'green'),
      stat(t('准确度', 'Accuracy'), model.accuracy.toFixed(2) + '%', 'red'));
    stage.invalidate();
  }
  hint(t('拖动滑块，看看弯边处的空隙', 'Change the slice count and watch the gaps'), 'drag');
  controls.append(choices('shape', [t('小山丘', 'Hill'), t('滑梯', 'Slide'), t('波浪', 'Waves')], state.shape, i => {
    state.shape = i;
    update();
  }), note(t('让每个方块的顶边中点碰到山坡。切得更细，会怎样？', 'Each rectangle touches the hill at its top midpoint. What if you make thinner ones?')),
  range('columns', t('方块数量', 'Rectangles'), 3, 80, state.n, n => {
    state.n = n;
    update();
  }));
  update();
  stage.draw2D((ctx, w, h) => {
    const left = 34, width = w - 55, bottom = h - 32, dy = (bottom - 18) / 6;
    const f = hills[state.shape].f, dx = width / state.n;
    grid(ctx, left, 18, width, bottom - 18, 10, 6);
    const curve = () => {
      ctx.beginPath();
      for (let i = 0; i <= 300; i++) ctx.lineTo(left + width*i/300, bottom - dy * f(i/300));
    };
    curve();
    ctx.lineTo(left + width, bottom);
    ctx.lineTo(left, bottom);
    paint(ctx, mint);
    model.heights.forEach((v, i) => {
      rect(ctx, left + dx*i, bottom - dy*v, dx, dy*v, 0, i%2 ? '#dfb46596' : '#f2d49baf', gold, dx < 10 ? .65 : 1.3);
    });
    curve();
    paint(ctx, null, jade, 3);
    if (state.n < 25) model.heights.forEach((v, i) => dot(ctx, left + dx*(i + .5), bottom - dy*v, 3, red, paper));
    line(ctx, left, 12, left, bottom, ink, 1.8);
    line(ctx, left, bottom, w-14, bottom, ink, 1.8);
    for (let i = 0; i <= 10; i+=2) label(ctx, i, left + width*i/10, bottom + 17, soft, 13);
    for (let i = 2; i <= 6; i+=2) label(ctx, i, left-15, bottom - dy*i, soft, 13);
  });
}
