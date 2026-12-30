import { t, span, el, choices, button, note, range, setRange, icon, reduced } from '../ui.js';
import { tracks, clamp } from '../math-core.js';
import { path, line, paint, rect, label, dot, ink, red, jade, gold, mint, soft, paper, rule } from '../draw.js';

function cart(ctx, x, y, tilt, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size, size);
  path(ctx, [[-24,-30],[24,-30],[18,-11],[-18,-11]], '#cf7340', '#74381c', 2);
  rect(ctx, -26, -34, 52, 6, 2, '#f0c580', gold, 1.5);
  line(ctx, -20, -20, 20, -20, '#893718', 1);
  for (const s of [-1,1]) {
    dot(ctx, s*14, -7, 7, ink, gold, 1.5);
    dot(ctx, s*14, -7, 3, '#e7b567');
    dot(ctx, s*16, -24, 1.7, '#ffe1a6');
  }
  ctx.restore();
}

export function derivative({ stage, state, controls, read, preview, hint, insight }) {
  state.track ??= 0;
  state.x ??= 1.1;
  let running = false, track, previous = '';
  const side = w => w < 500 ? 36 : 50;
  const slide = range('position', t('小车位置', 'Position'), 0, 10, state.x, x => stopAt(x), x => x.toFixed(2), .01);
  const play = button('play', '', () => {
    running = !running;
    if (running && state.x >= 10) state.x = 0;
    refresh();
  }, 'primary action');
  function stopAt(x) {
    running = false;
    state.x = clamp(x, 0, 10);
    refresh();
  }
  function refresh() {
    track = tracks[state.track];
    play.replaceChildren(icon(running ? 'pause' : 'play'), running ? t('暂停', 'Pause') : t('让小车出发', 'Play'));
    stage.invalidate();
  }
  controls.append(choices('track', [t('双峰过山车', 'Twin peaks'), t('高山滑坡', 'Slide'), t('波浪山道', 'Waves')],
    state.track, i => { state.track = i; running = false; refresh(); }),
  note(t('红尺子贴着车轮。小车往右走 1 格，尺子升高还是降低？',
    'The red ruler touches both wheels. Go one step right. How far does the ruler rise or fall?')),
  play, slide, button('flat', t('停在山顶', 'Stop at a peak'), () => stopAt(track.flat.find(x => track.f(x) > 2.5))),
  button('steep', t('找最陡下坡', 'Steepest descent'), () => stopAt(track.steep)));
  insight(t('看切线有多斜，就知道小车在这一点爬得多陡。', 'The tangent shows exactly how steep the track is at the cart.'),
    t('用导数设计过山车的坡道，也能算出汽车这一秒的速度。', 'Use derivatives to design coaster hills and measure a car’s speed right now.'));
  hint(t('左右拖动小车，看看下方的坡度图', 'Drag the cart and watch the slope graph'), 'drag');
  refresh();
  // Only the canvas is magnetic. Each arrow key moves the slider one step.
  stage.drag(px => {
    const x = 10 * (px - side(stage.width)) / (stage.width - 2*side(stage.width));
    stopAt([...track.flat, track.steep].find(v => Math.abs(v - x) < .09) ?? x);
  });
  stage.draw2D((ctx, w, h, dt) => {
    if (running) {
      state.x = Math.min(10, state.x + dt * (reduced() ? .7 : 1.15));
      if (state.x === 10) { running = false; refresh(); }
    }
    const x = state.x, m = track.slope(x), flat = Math.abs(m) < .005;
    const value = flat ? '0' : (m > 0 ? '+' : '−') + Math.abs(m).toFixed(2);
    const color = flat ? gold : m > 0 ? jade : red;
    const status = flat ? t('平了', 'Level') : m > 0 ? t('上坡', 'Uphill') :
      Math.abs(m - track.slope(track.steep)) < .005 ? t('最陡下坡', 'Steepest') : t('下坡', 'Downhill');
    const moving = running || stage.dragging;
    const key = status + value + moving;
    if (previous !== key) {
      const display = moving ? preview : read;
      display(span(status, flat ? 'gold' : m > 0 ? 'green' : 'red'), el('small', '', t('坡度', 'Slope')), value);
      previous = key;
    }
    setRange(slide, x, x.toFixed(2));

    const small = w < 500, left = side(w), dx = (w - 2*left) / 10;
    const floor = h*.57, bottom = floor - 40, dy = (bottom - (small ? 39 : 46)) / 5;
    const base = h*.805, unit = h*.055;
    const X = v => left + dx*v, Y = v => bottom - track.f(v)*dy, D = v => base - track.slope(v)*unit;
    const cx = X(x), cy = Y(x);
    for (let i = 0; i <= 10; i++) {
      line(ctx, X(i), 25, X(i), h - 23, rule, .7);
      if (!(i % 2)) label(ctx, i, X(i), h - 10, soft, 12);
    }
    const curve = (limit, fn) => {
      ctx.beginPath();
      for (let i = 0; i <= 240; i++) {
        const v = i * limit / 240;
        ctx.lineTo(X(v), fn(v));
      }
    };
    curve(10, Y);
    ctx.lineTo(X(10), floor);
    ctx.lineTo(left, floor);
    paint(ctx, mint);
    for (let i = 0; i <= 40; i++) line(ctx, X(i/4), Y(i/4), X(i/4), floor, '#aecbbb', 1);
    line(ctx, left, floor, X(10), floor, jade, 1.4);
    curve(10, Y);
    paint(ctx, null, jade, 5);
    curve(10, Y);
    paint(ctx, null, '#f5dfb5', 1.4);
    line(ctx, left, base, X(10), base, soft, 1.4);
    label(ctx, '+', left-16, base-unit*1.65, jade, 16);
    label(ctx, '0', left-16, base, soft, 12);
    label(ctx, '−', left-16, base+unit*1.65, red, 16);
    const titleY = h*.616;
    label(ctx, t('坡度 f′(x)', 'Slope f′(x)'), left, titleY, soft, 13, 'left');
    ctx.setLineDash([3,5]);
    curve(10, D);
    paint(ctx, null, '#a3957e', 1.7);
    if (cx < left + 80) {
      line(ctx, cx, cy, cx, titleY - 10, gold, 1.5);
      line(ctx, cx, titleY + 10, cx, h - 20, gold, 1.5);
    } else line(ctx, cx, cy, cx, h - 20, gold, 1.5);
    ctx.setLineDash([]);
    for (let i = 1; x > 0 && i <= 160; i++) {
      const a = (i-1)*x/160, b = i*x/160;
      line(ctx, X(a), D(a), X(b), D(b), track.slope(b) > 0 ? jade : red, 3.3);
    }
    for (const point of track.flat) {
      dot(ctx, X(point), Y(point), 4.5, '#c6842c', paper, 1.5);
      dot(ctx, X(point), base, 4.5, '#c6842c', paper, 1.5);
    }
    dot(ctx, cx, D(x), 6.2, color, paper, 2);
    // Keep the run below the step and the rise beside its vertical leg.
    // Reserve both half-widths plus a gap even on the shortest mobile step.
    const riseOffset = Math.max(dx + 45, dx / 2 + 70);
    const sign = cx + riseOffset + 45 <= w ? 1 : -1;
    const tx = cx + sign * dx, ty = cy - sign * m * dy;
    // Put the right angle below the tangent so the cart never hides it.
    const legX = ty > cy ? cx : tx, runY = Math.max(cy, ty);
    const len = (small ? 69 : 119) / Math.hypot(dx, m*dy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(6, 1, w - 12, floor + 5);
    ctx.clip();
    path(ctx, [[cx,cy],[legX,runY],[tx,ty]], '#fff4d5c9', gold, 1.6);
    if (Math.abs(ty - cy) > 12) {
      const inset = legX + (legX === cx ? sign : -sign) * 6;
      path(ctx, [[inset,runY],[inset,runY-6],[legX,runY-6]], null, gold, 1.2);
    }
    line(ctx, cx - dx*len, cy + m*dy*len, cx + dx*len, cy - m*dy*len, red, 3.5);
    ctx.restore();
    const tilt = Math.atan2(-m * dy, dx);
    cart(ctx, cx, cy, tilt, small ? .78 : 1.04);
    const tag = (text, x, y, width) => {
      rect(ctx, x - width / 2, y - 10, width, 20, 5, paper, '#dfc79e');
      label(ctx, text, x, y, gold, 12);
    };
    const tagY = y => clamp(y, 12, floor - 12);
    const clearance = Math.abs(Math.sin(tilt)) * (small ? 13 : 18);
    const behind = cx - sign * 66;
    const riseX = legX === cx && behind >= 45 && behind <= w - 45 ? behind : cx + sign * riseOffset;
    tag('Δx = 1', (cx + tx) / 2, tagY(Math.max(runY, cy + clearance) + 16), 50);
    tag('Δy = ' + value, riseX, tagY((ty + cy) / 2), 82);
    return running;
  });
}
