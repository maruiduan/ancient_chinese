import { t, button, row, stat, reduced } from '../ui.js';
import { board, marble, advance, clamp } from '../math-core.js';
import { sound } from '../sound.js';
import { galtonView } from '../galton-board.js';

const { rows, pitch } = board;
const center = rows / 2, maxPending = 300;
const amounts = [1, 10, 50];

export function galton({ stage, state, controls, read, preview, hint, insight }) {
  insight(t('中间的路最多，弹珠常常在这里堆成一座小山。', 'More paths lead to the middle, so the marbles often pile up in a little hill.'),
    t('天气预报也用概率来猜明天会不会下雨！', 'Weather forecasters use chances like these to predict rain!'));
  let held, pull = 0, velocity = 0;
  const flashes = new Float32Array(rows*(rows+1)/2);
  // Catch up in fixed-size chunks on slower GPUs without losing collisions.
  stage.maxDelta = .4;
  const view = galtonView(stage, state, dt => {
    let frame;
    do { frame = step(Math.min(dt,.06)); dt -= .06; } while (dt > 0);
    return frame;
  }, flashes);
  function clear() {
    Object.assign(state, { bins: Array(rows+1).fill(0), colors: Array.from({ length:rows+1 }, () => []),
      balls: [], total: 0, queued: 0, wait: 0 });
    flashes.fill(0);
    pull = velocity = 0;
    held = null;
    update();
  }
  function update() {
    const { bins, total } = state;
    const landed = bins.reduce((a,b) => a+b, 0);
    const percent = n => landed ? +(100*n/landed).toFixed(1) + '%' : '—';
    const pending = total - landed;
    const display = pending ? preview : read;
    display(stat(t('弹珠', 'Marbles'), total, 'gold'), stat(t('中央', 'Center'), percent(bins[center]), 'green'),
      stat(t('两端', 'Ends'), percent(bins[0] + bins[rows]), 'red'));
    drops.forEach((b, i) => { b.disabled = pending + amounts[i] > maxPending; });
    showHint();
    view.refresh();
    stage.invalidate();
  }
  function drop(n) {
    if (state.queued + state.balls.length + n > maxPending) return;
    state.total += n;
    state.queued += n;
    if (!held) pull = Math.max(pull, .22 + .36 * amounts.indexOf(n));
    velocity = 0;
    sound.release();
    update();
  }
  const toggle = button('theory', t('钟形曲线 · 杨辉三角', 'Bell curve · Pascal’s triangle'), () => {
    state.overlay = !state.overlay;
    toggle.setAttribute('aria-pressed', state.overlay);
    update();
  }, 'action', 'curve');
  toggle.setAttribute('aria-pressed', !!state.overlay);
  const drops = amounts.map(n => button('drop-' + n, t('放 ' + n + ' 颗', 'Drop ' + n),
    () => drop(n), n === 10 ? 'primary action' : 'action'));
  controls.append(row(...drops), toggle, button('clear', t('清空', 'Clear'), clear, '', 'back'));
  if (!state.bins) clear();
  else update();

  const selected = () => pull > .71 ? 2 : pull > .26 ? 1 : 0;
  function showHint() {
    if (held) {
      hint(t('松开发射 ', 'Release × ') + amounts[selected()], 'play');
      return;
    }
    hint((state.total-state.queued-state.balls.length) + ' / ' + state.total +
      (state.overlay ? t(' · 走法', ' · Paths') : t(' · 下拉发射', ' · Pull to launch')), 'curve');
  }
  stage.drag((x,y) => {
    if (!view.hit(x,y,pull)) return;
    held = { y };
    pull = .09;
    velocity = 0;
    showHint();
  }, (_,y) => {
    if (!held) return;
    const before = selected();
    pull = clamp((y-held.y) / view.travel(), .05, 1);
    if (before !== selected()) { sound.tilt(); showHint(); }
  }, cancelled => {
    if (held && !cancelled) drop(amounts[selected()]);
    held = null;
    showHint();
  });

  function step(dt) {
    const { bins, balls } = state;
    const instant = reduced();
    if (!held) {
      for (let time = dt; time > 0; time -= 1/120) {
        const h = Math.min(time, 1/120);
        velocity -= (pull*330 + velocity*21)*h;
        pull += velocity*h;
      }
      if (instant || Math.abs(velocity) + Math.abs(pull) < .003) pull = velocity = 0;
    }
    for (let i = 0; i < flashes.length; i++) flashes[i] = Math.max(0, flashes[i] - 5*dt);
    state.wait -= dt;
    while (state.queued && (instant || state.wait <= 0)) {
      balls.push({ ...marble(), color:(state.total-state.queued)%6 });
      state.queued--;
      state.wait += .073;
    }
    if (!state.queued) state.wait = 0;
    let changed = false;
    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i];
      if (ball.bin == null) {
        const { row, pegX } = ball;
        // The longest real-time step is shorter than one rebound flight.
        ball.bin = advance(ball, instant ? 6 : dt*1.6);
        if (!instant && row !== ball.row) {
          const col = pegX + row/2;
          flashes[row*(row+1)/2 + col] = 1;
          sound.peg(row, col);
        }
        if (ball.bin === null) continue;
        ball.y = rows*pitch;
        ball.fall = 0;
      }
      ball.fall = instant ? 1 : Math.min(1, ball.fall + dt*4.2);
      if (ball.fall < 1) continue;
      bins[ball.bin]++;
      if (state.colors[ball.bin].length < 200) state.colors[ball.bin].push(ball.color);
      balls.splice(i, 1);
      sound.bin();
      changed = true;
    }
    if (changed) update();
    return { pull,
      moving: !!(state.queued || balls.length || (!held && pull) || flashes.some(Boolean)) };
  }
}
