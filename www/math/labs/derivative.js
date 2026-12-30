import { t, span, el, choices, button, row, range, setRange, icon, reduced } from '../ui.js';
import { sound } from '../sound.js';
import { tracks, clamp } from '../math-core.js';
import { path, line, paint, rect, label, dot, ink, red, jade, gold, mint, soft, paper, rule } from '../draw.js';

const isLevel = m => Math.abs(m) < .005;

function cart(ctx, x, y, tilt, size, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(size, size);
  ctx.shadowColor = '#3d29198c';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  const finish = ctx.createLinearGradient(0,-38,0,-10);
  finish.addColorStop(0,'#ffba57');
  finish.addColorStop(.47,'#e36d30');
  finish.addColorStop(1,'#963918');
  rect(ctx,-25,-33,50,19,7,finish,'#79311c',1.7);
  ctx.shadowColor = 'transparent';
  rect(ctx,-28,-36,56,6,3,'#ffdd9d',gold,1.4);
  rect(ctx,-26,-19,52,6,3,jade,'#1d4237',1.4);
  line(ctx,-21,-28,21,-28,'#ffcb88',1.2);
  for (const s of [-1,1]) {
    dot(ctx,s*17,-24,2,'#ffe1a6',gold);
    ctx.save();
    ctx.translate(s*15,-8);
    ctx.rotate(spin);
    dot(ctx,0,0,8,ink,'#724125',1.4);
    dot(ctx,0,0,5.65,'#f4bf56');
    for (let i=0;i<3;i++) {
      ctx.rotate(Math.PI*2/3);
      dot(ctx,0,3.74,1.29,'#734622');
    }
    dot(ctx,0,0,2.1,paper,gold,.85);
    ctx.restore();
  }
  ctx.restore();
}

export function derivative({ stage, state, controls, read, preview, hint, insight }) {
  state.track ??= 0;
  state.x ??= 1.1;
  let running = false, track, previous = '';
  let speed = 0, spin = 0, lastX = state.x;
  let toneX = -1, toneSlope = 0;
  function hearSlope(m) {
    // Pitch depends on steepness, so tiny reversals need no new note.
    if (Math.abs(state.x - toneX) < .15 && Math.abs(Math.abs(m) - toneSlope) < .125) return;
    toneX = state.x;
    toneSlope = Math.abs(m);
    sound.slope(m);
  }
  const side = w => w < 500 ? 40 : 54;
  // Integrate speed along the track, then project the distance onto x.
  // A gentle push at a flat spot lets the cart roll off the summit.
  function roll(dt) {
    const minimal = reduced();
    for (let left = dt; left > 0; left -= 1/120) {
      const h = Math.min(left,1/120);
      const m = track.slope(state.x), ds = Math.hypot(1,m);
      // Brake harder on the way back up, keeping long descents brisk.
      const damping = speed*m > 0 ? 8 : 1;
      speed -= (9.81*m/ds + damping*speed)*h;
      state.x += speed*h/ds;
      if (state.x < 0 || state.x > 10) {
        state.x = clamp(state.x,0,10);
        speed *= -.42;
        if (minimal || Math.abs(speed) < .12) { running = false; break; }
      }
      // Stop on the first pass, including a start at a level valley where
      // roundoff can give the slope a tiny uphill component (e.g. x = 10).
      const reachedBottom = minimal && (speed*m < 0 || isLevel(m)) && speed*track.slope(state.x) >= 0;
      if (reachedBottom || (Math.abs(speed) < .08 && Math.abs(m) < .05)) {
        state.x = track.flat.reduce((a,b) => Math.abs(a-state.x) < Math.abs(b-state.x) ? a : b);
        running = false;
        break;
      }
    }
    if (!running) refresh();
  }
  const slide = range('position', t('小车位置', 'Position'), 0, 10, state.x, x => stopAt(x), x => x.toFixed(2), .01);
  const play = button('play', '', () => {
    running = !running;
    if (running) {
      const slope = track.slope(state.x);
      speed = state.x >= 10 || (state.x > 0 && slope > .001) ? -1.16 : 1.16;
      // A pending slider announcement must not fire while rolling, even
      // if the next animation frame is delayed.
      preview();
    }
    refresh();
  }, 'primary action');
  function stopAt(x) {
    running = false;
    state.x = clamp(x, 0, 10);
    hearSlope(track.slope(state.x));
    refresh();
  }
  function refresh() {
    track = tracks[state.track];
    play.setAttribute('aria-pressed', running);
    play.replaceChildren(icon(running ? 'pause' : 'play'), running ? t('暂停', 'Pause') : t('滑行', 'Roll'));
    stage.invalidate();
  }
  controls.append(play, slide, choices('track',[t('双峰','Peaks'),t('长坡','Slide'),t('波浪','Waves')],
    state.track,i => { state.track = i; running = false; refresh(); }),
    row(button('flat',t('山顶','Peak'),() => stopAt(track.flat.find(x => track.f(x)>2.5))),
      button('steep',t('最陡下坡','Steepest drop'),() => stopAt(track.steep))));
  insight(t('红尺子贴着车轮，斜得越多，坡就越陡。', 'Watch the red ruler tilt as the hill gets steeper.'),
    t('过山车的设计师也用坡度来设计大滑坡！', 'Coaster designers use slopes to plan big dips!'));
  hint(t('拖小车 · 听坡度', 'Drag to hear the slope'), 'drag');
  refresh();
  // Only the canvas is magnetic. Each arrow key moves the slider one step.
  stage.drag(px => {
    const x = 10 * (px - side(stage.width)) / (stage.width - 2*side(stage.width));
    stopAt([...track.flat, track.steep].find(v => Math.abs(v - x) < .09) ?? x);
  });
  stage.draw2D((ctx, w, h, dt) => {
    if (running) roll(dt);
    const x = state.x, m = track.slope(x), flat = isLevel(m);
    const value = flat ? '0' : (m > 0 ? '+' : '−') + Math.abs(m).toFixed(2);
    const color = flat ? gold : m > 0 ? jade : red;
    const status = flat ? t('平了', 'Level') : m > 0 ? t('上坡', 'Uphill') :
      Math.abs(m - track.slope(track.steep)) < .005 ? t('最陡下坡', 'Steepest') : t('下坡', 'Downhill');
    const moving = running || stage.dragging;
    const key = status + value + moving;
    if (previous !== key) {
      const display = moving ? preview : read;
      display(span(status, flat ? 'gold' : m > 0 ? 'green' : 'red'), el('small', '', 'f′(x) ='), value);
      previous = key;
    }
    if (running) hearSlope(m);
    setRange(slide, x, x.toFixed(2));

    const small = w < 500, left = side(w), dx = (w - 2*left) / 10;
    const floor = h*.57, bottom = floor - 40, dy = (bottom - (small ? 46 : 52)) / 5;
    const base = h*.809, unit = h*.052;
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
    const hill = ctx.createLinearGradient(0,42,0,floor);
    hill.addColorStop(0, '#85baa3');
    hill.addColorStop(1, mint);
    paint(ctx, hill);
    for (let i = 0; i <= 40; i++) line(ctx, X(i/4), Y(i/4), X(i/4), floor, '#aecbbb', 1);
    line(ctx, left, floor, X(10), floor, jade, 1.4);
    curve(10, Y);
    paint(ctx, null, jade, 7);
    curve(10, Y);
    paint(ctx, null, '#f5dfb5', 1.4);
    line(ctx, left, base, X(10), base, soft, 1.4);
    label(ctx, '+', left-16, base-unit*1.65, jade, 16);
    label(ctx, '0', left-16, base, soft, 12);
    label(ctx, '−', left-16, base+unit*1.65, red, 16);
    const titleY = h*.62;
    // A central notch means level. The brass slider follows the signed slope.
    const half = Math.min(133, w*.31);
    rect(ctx, w/2-half-7,titleY-8,2*half+14,16,8,'#9d723f','#744525');
    line(ctx,w/2-half,titleY,w/2,titleY,'#f3a48c',10);
    line(ctx,w/2,titleY,w/2+half,titleY,'#a2d3b8',10);
    for (let i=-8;i<=8;i++) {
      const px = w/2 + half*i/8;
      line(ctx,px,titleY+4,px,titleY-(i%4?0:5),ink,1);
    }
    const knob = w/2 + m/2.25*half;
    dot(ctx,knob,titleY+2,13,'#784f2142');
    dot(ctx,knob,titleY,12,color,'#f9d58d',3);
    dot(ctx,knob,titleY,4,paper);
    ctx.setLineDash([3,5]);
    curve(10, D);
    paint(ctx, null, '#a3957e', 1.7);
    line(ctx,cx,cy,cx,titleY-15,gold,1.5);
    line(ctx,cx,titleY+15,cx,h-20,gold,1.5);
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
    ctx.shadowColor = '#ff6635';
    ctx.shadowBlur = 13;
    line(ctx, cx - dx*len, cy + m*dy*len, cx + dx*len, cy - m*dy*len, red, 7);
    line(ctx, cx - dx*len, cy + m*dy*len, cx + dx*len, cy - m*dy*len, '#ffb370', 2);
    ctx.restore();
    const tilt = Math.atan2(-m * dy, dx);
    const size = small ? .94 : 1.17;
    spin += (x-lastX)*Math.hypot(dx,m*dy)/(8*size);
    lastX = x;
    cart(ctx,cx,cy,tilt,size,spin);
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
