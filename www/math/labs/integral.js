import { t, span, stat, choices, button, range, setRange, icon, reduced } from '../ui.js';
import { sound } from '../sound.js';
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
  let model, previous, cut = 1, target = state.progress;
  const action = button('unroll', '', () => {
    sound.slice();
    target = target < .5 ? 1 : 0;
    if (reduced()) scrub(target);
    refresh();
    stage.invalidate();
  }, 'primary action');
  function refresh() {
    const n = slices[state.index];
    if (model?.pieces.length !== n) {
      model = circlePieces(n);
      read(span(t(n + ' 片', n + ' slices'), 'green'), '· A = πr²');
    }
    hint(target < .5 ? t('向右拖，展开圆形', 'Drag right to unroll') :
      t('向左拖，拼回圆形', 'Drag left to roll back'), 'drag');
    action.replaceChildren(icon(target < .5 ? 'play' : 'back'), target < .5 ?
      t('展开拼一拼', 'Unroll') : t('拼回圆形', 'Roll it back'));
    stage.invalidate();
  }
  const slider = range('unfold', t('拼接进度', 'Unroll'), 0, 100, Math.round(state.progress * 100), v => {
    if (Math.floor(v/10) !== Math.floor(state.progress*10)) sound.slice();
    state.progress = target = v / 100;
    refresh();
  }, v => v + '%');
  function scrub(p) {
    state.progress = p;
    const percent = Math.round(p * 100);
    setRange(slider, percent, percent + '%');
  }
  // A tap toggles the whole dissection. A drag pauses at any intermediate
  // arrangement, with the same progress as the keyboard-accessible slider.
  let start, moved;
  stage.drag(x => {
    start = { x, progress: state.progress };
    moved = false;
  }, x => {
    const distance = x - start.x;
    if (!moved && Math.abs(distance) < 5) return;
    moved = true;
    const wasOpen = target >= .5;
    target = clamp(start.progress + distance / (stage.width * .64), 0, 1);
    scrub(target);
    if (wasOpen !== (target >= .5)) refresh();
  }, cancelled => {
    if (!moved && !cancelled) action.click();
  });
  controls.append(
    range('slices', t('切成几片', 'Slices'), 0, slices.length - 1, state.index, i => {
      if (state.index === i) return;
      sound.slice();
      previous = model;
      cut = reduced() ? 1 : 0;
      state.index = i;
      refresh();
    }, i => String(slices[i])), action, slider);
  refresh();
  stage.draw2D((ctx, w, h, dt) => {
    if (target !== state.progress) {
      scrub(state.progress + clamp(target - state.progress, -dt*.77, dt*.77));
      if (target === state.progress) sound.wood();
    }
    cut = Math.min(1,cut+dt*3.6);
    const { height } = model;
    const p = state.progress, t0 = ease(p);
    // Keep the same radius throughout the rearrangement. The final row
    // has two half-chords protruding past the theoretical rectangle.
    const r = Math.min((w-54) / (Math.PI + Math.sin(Math.PI/slices[0])), h*.397);
    const cx = w/2-12*t0, cy = h/2+7*t0;
    // All counts are powers of two. During a cut, represent both layouts
    // with the finer sectors, nesting them inside the old wedges at first.
    const fine = cut<1 && previous.half<model.half ? previous : model;
    const { half,pieces } = fine;
    function pose(shape,i) {
      const k = Math.floor(i*shape.pieces.length/pieces.length);
      const wedge = shape.pieces[k];
      const progress = ease(clamp((p-.14*k/shape.pieces.length)/.86,0,1));
      const turn = wedge.to-wedge.from;
      const spread = r*.21*Math.sin(progress*Math.PI);
      return {
        angle:pieces[i].from + Math.atan2(Math.sin(turn),Math.cos(turn))*progress,
        x:cx+r*wedge.x*progress+spread*Math.cos(wedge.from),
        y:cy+r*wedge.y*progress+spread*Math.sin(wedge.from), k,
      };
    }
    const sectors = pieces.map((piece,i) => {
      const b = pose(model,i);
      if (cut === 1) return b;
      const a = pose(previous,i), q = ease(cut);
      const gap = Math.sin(q*Math.PI)*r*.083;
      return { angle:mix(a.angle,b.angle,q), k:q<.5?a.k:b.k,
        x:mix(a.x,b.x,q)+Math.cos(piece.from)*gap,
        y:mix(a.y,b.y,q)+Math.sin(piece.from)*gap };
    });
    for (const { x,y,angle,k } of sectors) {
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.arc(x,y,r,angle-half,angle+half);
      ctx.closePath();
      paint(ctx,k%2 ? '#d3ae74' : '#518477',paper,Math.min(2,48/pieces.length));
    }
    if (p > .7) {
      ctx.globalAlpha = (p-.7)/.3;
      ctx.setLineDash([5,5]);
      rect(ctx,cx-Math.PI*r/2,cy-r/2,Math.PI*r,r,0,null,red,1.5);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    if (p < .06) {
      line(ctx, cx, cy, cx, cy - r, ink, 2);
      dot(ctx, cx, cy, 5, ink, paper, 2);
      label(ctx, t('半径 r', 'Radius r'), cx, Math.max(12, cy - r - 18), ink, 15);
    } else if (p > .96) {
      const top = cy - r * (1 - height/2);
      measure(ctx, cx - Math.PI*r/2, top - 16, Math.PI*r, 'πr');
      measure(ctx, cx + (model.width + Math.sin(half))*r/2 + 13, cy - r/2, r, 'r', true);
      label(ctx, 'πr × r = πr²', cx, cy + r * (1 - height/2) + 30, red, 20);
    }
    return state.progress !== target || cut < 1;
  });
}

export function hill({ stage, state, controls, read, hint, insight }) {
  insight(t('用越来越窄的小长方形，就能量出弯曲边界里的面积。', 'Narrower rectangles fit a curvy edge more closely.'),
    t('量弯曲的地块，或把火箭每一小段路程加起来。', 'Measure a curvy field or add up a rocket’s journey in tiny steps.'));
  state.n ??= 5;
  state.shape ??= 0;
  let model, before, progress = 1;
  function update() {
    if (model) {
      sound.slice();
      before = model.heights;
      progress = reduced() ? 1 : 0;
    }
    model = riemann(hills[state.shape], state.n);
    read(stat(t('切片', 'Slices'), model.sum.toFixed(3), 'gold'),
      stat(t('面积','Area'), model.area.toFixed(3), 'green'),
      stat(t('吻合', 'Fit'), model.accuracy.toFixed(2) + '%', 'red'));
    stage.invalidate();
  }
  hint(t('左右拖动切片', 'Drag to slice'), 'drag');
  const slider = range('columns',t('切片数','Slices'),3,80,state.n,n => {
    state.n = n;
    update();
  });
  controls.append(slider, choices('shape',[t('小山丘','Hill'),t('滑梯','Slide'),t('波浪','Waves')],state.shape,i => {
    state.shape = i;
    update();
  }));
  stage.drag(x => {
    const n = Math.round(3+77*clamp((x-34)/(stage.width-55),0,1));
    if (n === state.n) return;
    state.n = n;
    setRange(slider,n,n);
    update();
  });
  update();
  stage.draw2D((ctx, w, h, dt) => {
    progress = Math.min(1,progress+dt*4.4);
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
    const bars = model.heights.map((v,i) => {
      if (progress === 1) return v;
      const k = Math.floor((i+.5)*before.length/state.n);
      return mix(before[k],v,ease(progress));
    });
    bars.forEach((v,i) => {
      const x = left + dx*i, y = bottom - dy*v;
      rect(ctx,x,y,dx,dy*v,0,i%2 ? '#d6b171cb' : '#e5cb95cb',gold,dx<10?.62:1.35);
    });
    curve();
    paint(ctx,null,jade,4);
    if (state.n < 25) bars.forEach((v,i) => dot(ctx,left+dx*(i+.5),bottom-dy*v,4,red,paper));
    line(ctx, left, 12, left, bottom, ink, 1.8);
    line(ctx, left, bottom, w-14, bottom, ink, 1.8);
    for (let i = 0; i <= 10; i+=2) label(ctx, i, left + width*i/10, bottom + 17, soft, 13);
    for (let i = 2; i <= 6; i+=2) label(ctx, i, left-15, bottom - dy*i, soft, 13);
    return progress < 1;
  });
}
