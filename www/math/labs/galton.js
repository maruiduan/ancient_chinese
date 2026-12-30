import { t, button, row, note, stat, reduced } from '../ui.js';
import { board, binomial, pascal, marble, advance, mix } from '../math-core.js';
import { path, paint, dot, line, rect, label, paper, red, jade, gold, ink } from '../draw.js';

const { rows, pitch } = board;
const center = rows / 2, maxPending = 300;
const counts = pascal(rows), chances = binomial(rows);
function brass(ctx, x, y, r) {
  const sheen = ctx.createRadialGradient(x-.4*r,y-.5*r,0,x,y,r);
  sheen.addColorStop(0, '#fff9c2');
  sheen.addColorStop(.45, '#edba56');
  sheen.addColorStop(1, '#a45c18');
  dot(ctx, x, y, r, sheen, '#743e15', .85);
}

function cabinet(ctx, w, h, s, top, gutter, height, bins, overlay, landed) {
  const left = w/2 - s*(rows+1)/2, right = w - left, bottom = gutter + height;
  const frame = left - 12;
  const gradient = ctx.createLinearGradient(frame, 0, w-frame, 0);
  for (const [p, color] of [[0,'#b47239'],[.3,'#ebba7a'],[.6,'#bc7842'],[1,'#dba96e']]) gradient.addColorStop(p, color);
  rect(ctx, frame, 4, w-2*frame, h-8, 14, gradient, '#754821', 1.6);
  for (let i = 0; i < 8; i++) {
    for (const px of [frame, w-frame-10]) line(ctx, px+i+1, 17, px+i+2, h-16, '#713b141f', .7);
  }
  rect(ctx, left-3, 14, right-left+6, h-28, 7, '#fbf2dc', '#8d532b', 1.6);
  for (const px of [frame+8, w-frame-8]) {
    for (const py of [12,h-12]) {
      brass(ctx,px,py,3.3);
      line(ctx, px-2,py+1,px+2,py-1, gold);
    }
  }
  const cx = w/2;
  for (const sign of [-1,1]) {
    path(ctx, [[cx+sign*s*1.24, 14],[cx+sign*s*.25,top-s*.38],[cx+sign*s*.25,top-9]],
      null, '#965421', 4);
    line(ctx, cx+sign*s*1.24, 14, cx+sign*s*.25,top-s*.38, '#edbb6c', 2);
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i <= j; i++) {
      const x = cx + (i-j/2)*s, y = top + j*s*pitch;
      if (overlay) {
        for (const sign of [-1,1]) {
          line(ctx, x, y, x+sign*s*.5, y+s*pitch, '#708d78', 1);
        }
        dot(ctx, x, y, s*.318, paper, gold, 1.2);
        label(ctx, counts[j][i], x, y, ink, Math.min(14, s*.41));
      } else {
        dot(ctx, x+1.3, y+2.4, s*.132, '#69360e33');
        brass(ctx, x, y, s*board.peg);
      }
    }
  }
  // Pack several marbles across before falling back to a histogram for
  // very large samples. Use the same vertical scale in every bin.
  const peak = Math.max(6, ...bins, overlay ? landed*chances[center] : 0);
  const columns = Math.min(4, Math.ceil(peak / 12));
  const dy = (height-10) / Math.ceil(peak/columns);
  const r = Math.min(s*.205, (s-5)*.47/columns, dy*.47);
  function seat(bin, slot) {
    const x = left + s*(bin+.5) + (slot%columns - (columns-1)/2)*(2*r+.45);
    return [x, bottom-dy*(Math.floor(slot/columns)+.5)];
  }
  for (let i = 0; i <= rows; i++) {
    const x = left + s*i;
    rect(ctx, x+1, gutter, s-2, height, 4, i === center ? '#bad7c67a' : '#fffef890', '#9a8d71', 1.2);
    line(ctx, x+4, gutter+3, x+4, bottom-5, '#ffffff', 2.5);
    if (r > 1.5) {
      for (let k = 0; k < bins[i]; k++) brass(ctx, ...seat(i,k), r);
    } else if (bins[i]) {
      const bar = dy*bins[i]/columns;
      rect(ctx, x+s*.22, bottom-bar, s*.56, bar, 2, '#d59231', gold);
    }
    label(ctx, bins[i], x+s/2, bottom+12, i === center ? jade : ink, Math.min(14, s*.45));
    if (overlay) {
      rect(ctx, x+2, gutter-8, s-4, 16, 4, '#fff9eb');
      label(ctx, counts[rows][i], x+s/2, gutter, jade, Math.min(14, s*.43));
    }
  }
  if (overlay) {
    const amplitude = landed ? landed * dy / columns : (height - 18) / chances[center];
    const y = i => bottom - chances[i]*amplitude;
    ctx.beginPath();
    ctx.moveTo(left+s/2, y(0));
    for (let i = 1; i <= rows; i++) {
      // Cubic Hermite interpolation through the exact expected bin heights.
      const a = y(i-1), b = y(i);
      const m0 = (b-y(Math.max(i-2,0)))/2, m1 = (y(Math.min(i+1,rows))-a)/2;
      ctx.bezierCurveTo(left+(i-1/6)*s, a+m0/3, left+(i+1/6)*s, b-m1/3, left+(i+.5)*s,b);
    }
    paint(ctx,null,red,2.5);
  }
  return { seat, r };
}

export function galton({ stage, state, controls, read, preview, hint, insight }) {
  insight(t('到中间的路最多，所以放很多颗弹珠时，中间通常堆得高。', 'More paths lead to the middle, so it usually fills up fastest.'),
    t('用概率预报明天下雨的机会，也能研究全班身高的分布。', 'Use probability to forecast rain or explore how tall your classmates are.'));
  function clear() {
    Object.assign(state, { bins: Array(rows+1).fill(0), balls: [], total: 0, queued: 0, wait: 0 });
    update();
    stage.invalidate();
  }
  function update() {
    const { bins, total } = state;
    const landed = bins.reduce((a,b) => a+b, 0);
    const percent = n => landed ? +(100*n/landed).toFixed(1) + '%' : '—';
    const pending = total - landed;
    const display = pending ? preview : read;
    display(stat(t('已投弹珠', 'Dropped'), total, 'gold'), stat(t('正中一格', 'Center'), percent(bins[center]), 'green'),
      stat(t('两端合计', 'Both ends'), percent(bins[0] + bins[rows]), 'red'));
    drops.forEach((b, i) => { b.disabled = pending + amounts[i] > maxPending; });
    hint(t('已落下 ', 'Landed ') + landed + ' / ' + total + (state.overlay ? t(' · 数字是走法', ' · Numbers show paths') : ''), 'curve');
  }
  function drop(n) {
    state.total += n;
    state.queued += n;
    update();
    stage.invalidate();
  }
  const toggle = button('theory', t('理论钟形曲线与杨辉三角', 'Bell curve & Pascal’s triangle'), () => {
    state.overlay = !state.overlay;
    toggle.setAttribute('aria-pressed', state.overlay);
    update();
    stage.invalidate();
  }, 'action', 'curve');
  toggle.setAttribute('aria-pressed', !!state.overlay);
  const amounts = [1,10,100];
  const drops = amounts.map(n => button('drop-' + n, t('放 ' + n + ' 颗', 'Drop ' + n), () => drop(n), n === 100 ? 'primary' : ''));
  controls.append(note(t('弹珠碰到钉子，向左或向右的机会一样大。猜猜哪一格会装得最多？',
    'Each peg gives a marble an equal chance to go left or right. Which bin will fill first?')),
  row(...drops),
  toggle, button('clear', t('清空', 'Reset'), clear, '', 'back'));
  if (!state.bins) clear();
  else update();
  stage.draw2D((ctx, w, h, dt) => {
    if (w < 150 || h < 150) return;
    const { bins, balls, overlay } = state;
    const s = Math.min((w-48)/(rows+1), (h-48)/10.4), top = s*1.34 + 13;
    const gutter = top + rows * pitch * s, height = h - gutter - 37;
    let changed = false;
    const instant = reduced();
    if (state.queued && (instant || state.wait <= 0)) {
      const n = instant ? Math.min(state.queued, 100) : 1;
      for (let i = 0; i < n; i++) balls.push(marble());
      state.queued -= n;
      state.wait = .049;
    }
    state.wait = Math.max(0, state.wait-dt);
    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i];
      if (ball.bin == null) {
        ball.bin = advance(ball, instant ? 6 : dt*1.5);
        if (ball.bin === null) continue;
        ball.fall = 0;
      }
      ball.fall = instant ? 1 : Math.min(1, ball.fall + 5*dt);
      if (ball.fall < 1) continue;
      bins[ball.bin]++;
      balls.splice(i, 1);
      changed = true;
    }
    if (changed) update();
    const { seat, r } = cabinet(ctx, w, h, s, top, gutter, height, bins, overlay, state.total - state.queued - balls.length);
    for (const ball of balls) {
      const x = w/2 + ball.x*s;
      if (ball.bin == null) {
        brass(ctx, x, top + ball.y*s, board.ball*s);
      } else {
        const [bx, by] = seat(ball.bin, bins[ball.bin]);
        brass(ctx, mix(x,bx,ball.fall), mix(gutter,by,ball.fall**2), mix(board.ball*s, r, ball.fall));
      }
    }
    return !!(state.queued || balls.length);
  });
}
