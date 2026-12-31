// Ultrasonic ranging (out-and-back echo) and a distance-controlled cart:
// https://docs.arduino.cc/built-in-examples/sensors/Ping
// https://education.lego.com/en-us/lessons/spike-python-u3-sensor-control/spike-python-u3l3/
// Our own idealised one-axis controller. The track, speed and allowed gaps
// are teaching choices, not specifications for a real motor or transducer.
const minWall = 20, maxWall = 60, minGap = 4;
const speed = 12; // cm per simulated second
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export function robotStart() {
  return { car: 5, wall: 53, target: 15 };
}

export function position(state, part, value) {
  // The obstacle always leaves room for the largest target gap behind it.
  return part === 'wall'
    ? clamp(Math.round(value), Math.max(minWall, Math.ceil(state.car + minGap)), maxWall)
    : clamp(Math.round(value), 0, state.wall - minGap);
}

export function direction({ car, wall, target }) {
  return Math.sign(wall - target - car);
}

export function advance(state, dt) {
  const delta = state.wall - state.target - state.car;
  const travel = speed * dt;
  // Stop exactly on the mark even if a frame spans the last few millimetres.
  return Math.abs(delta) <= travel ? state.wall - state.target
    : state.car + direction(state) * travel;
}

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const bolt = (x, y) => `<g transform="translate(${x} ${y})">
  <circle r="6" fill="#c9cfbf" stroke="#474942" stroke-width="2"/>
  <path d="M-3 1.5 3-1.5" stroke="#464844" stroke-width="2.3"/></g>`;

// Looking straight down keeps the sensed gap and the target at the same
// scale. Positive local x points forward, with the sonar faces at x = 0.
function rover() {
  return `<rect x="-232" y="-94" width="213" height="202" rx="32" fill="#322519" opacity=".17"/>
    <g stroke-width="2.5">
      ${[-206, -104].map(x => `<g transform="translate(${x} 0)">
        <rect x="30" y="-110" width="12" height="220" fill="#a4a7a2" stroke="#313438"/>
        ${[-125, 85].map(y => `<g transform="translate(0 ${y})">
          <rect width="73" height="40" y="5" rx="10" fill="#382e22" opacity=".21"/>
          <rect width="73" height="40" rx="10" fill="#303639" stroke="#181d20"/>
          <rect x="4" y="5" width="65" height="30" rx="6" fill="#555c5d"/>
          <rect x="3" y="17" width="67" height="6" rx="2" fill="#1e2325"/>
          <path d="M3 7H70M3 33H70" stroke="#878982" stroke-width="2"/>
          <path class="tread" d="M4 8H69M4 32H69" stroke-width="17" stroke="#252b2c" stroke-dasharray="5 8"/>
        </g>`).join('')}
      </g>`).join('')}
      <rect x="-234" y="-70" width="210" height="146" rx="29" fill="#88541f" stroke="#573b21"/>
      <rect x="-234" y="-74" width="210" height="143" rx="27" fill="#eda532" stroke="#87521e"/>
      <path d="M-229 15v-60q0-24 24-24h150q24 0 24 24" fill="none" stroke="#ffe19a" stroke-width="5"/>
      ${[-209, -50].map(x => bolt(x, -53) + bolt(x, 51)).join('')}
      <rect x="-221" y="-32" width="35" height="64" rx="7" fill="#654524"/>
      ${repeat(4, i => `<path d="M-215 ${-22 + i * 14}h23" stroke="#3e3527" stroke-width="7"/>`)}
      <path d="M-143-37C-126-97-73-89-37-31" fill="none" stroke="#393d39" stroke-width="6"/>
      <path d="M-149 41C-122 96-74 86-37 26" fill="none" stroke="#aa3825" stroke-width="6"/>
      <rect x="-179" y="-54" width="110" height="114" rx="8" fill="#704d25"/>
      <rect x="-179" y="-57" width="110" height="111" rx="7" fill="#246454" stroke="#183f36"/>
      ${repeat(3, i => `<path d="M-165 ${-36+i*9}h${14+i*5}l10 10h24" stroke="#6cac8a" fill="none"/>`)}
      ${[-43, 40].map(y => `<path d="M-165 ${y}h84" stroke="#182929" stroke-width="14"/>
        ${repeat(9, i => `<rect x="${-164+i*9.5}" y="${y-3}" width="6" height="6" fill="#f5cd70"/>`)}`).join('')}
      <path d="M-154-20v34M-104-20v34" stroke="#bdc5ba" stroke-width="10" stroke-dasharray="4 6"/>
      <rect x="-149" y="-25" width="40" height="43" rx="3" fill="#1e292c" stroke="#556764"/>
      <circle cx="-142" cy="-18" r="2.8" fill="#87908b"/>
      <path d="M-135-14l10 10-10 10" fill="none" stroke="#edecdb" stroke-width="4"/>
      <rect x="-97" y="-25" width="18" height="43" rx="6" fill="#16362e"/>
      <circle class="lamp" cx="-88" cy="-14" r="6"/>
      <circle cx="-88" cy="7" r="5" fill="#f3bd64"/>
      <path d="M-98-31h18m-18 54h18" stroke="#ead178" stroke-width="4" stroke-dasharray="3 4"/>
      <rect x="-39" y="-54" width="15" height="108" rx="4" fill="#345568" stroke="#213846"/>
      ${[-27,27].map(y => `<g transform="translate(0 ${y})">
        <rect x="-29" y="-19" width="28" height="38" rx="3" fill="#aebbc0" stroke="#3e4a4e"/>
        <path d="M-26-9h22" stroke="#f2f5ed" stroke-width="10"/>
        <path d="M-26 11h22" stroke="#788587" stroke-width="7"/>
        <rect x="-7" y="-20" width="7" height="40" rx="2" fill="#d5dad3" stroke="#444b4c"/>
      </g>`).join('')}
      <rect x="-234" y="-125" width="234" height="250" fill="transparent"/>
    </g>`;
}

function barrier() {
  return `<rect x="5" y="-144" width="80" height="302" rx="11" fill="#261f14" opacity=".18"/>
    <rect width="80" y="-150" height="300" rx="11" fill="#963824" stroke="#702814" stroke-width="3"/>
    <rect x="3" y="-149" width="74" height="292" rx="10" fill="#d75732"/>
    ${[-1, 1].map(sign => `<g transform="scale(1 ${sign})">
      <path d="M5 34l70 30v24L5 58zM5 85l70 30v22L5 108z" fill="#fff4da"/>
      ${bolt(19, 128)}
    </g>`).join('')}
    <path d="M5 135v-271q0-8 9-8h52" stroke="#fda375" stroke-width="4" fill="none"/>
    <rect x="6" y="-27" width="68" height="54" rx="9" fill="#732b1e"/>
    <path d="M28-10 17 0l11 10M52-10 63 0 52 10M17 0h46"
      stroke="#fff8e8" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" fill="none"/>
    <rect x="-4" y="-152" width="102" height="304" fill="transparent"/>`;
}

function track(t) {
  const slider = (name, label, picture) => `<g class="${name}" tabindex="0" role="slider" aria-label="${label}">
    ${picture}
  </g>`;
  return `<svg class="track" viewBox="0 0 1000 420" role="group"
      aria-label="${t('超声波测距跑道','Ultrasonic test track')}">
    <g class="table">
      <rect class="frame" x="6" width="988" rx="36" fill="#8f6340" stroke="#664728" stroke-width="3"/>
      <rect class="rim" x="6" width="988" rx="35" fill="#d3a467" stroke="#8f6339" stroke-width="3"/>
      <rect class="lane" x="25" width="950" rx="21" fill="#e0e8da" stroke="#987046" stroke-width="4"/>
      <g class="edge">
        <path d="M60 0H940" stroke="#73958c" stroke-width="4" stroke-dasharray="30 18"/>
        ${bolt(36, -13)}${bolt(964, -13)}
      </g>
      <g class="edge">
        <path d="M60 0H940" stroke="#73958c" stroke-width="4" stroke-dasharray="30 18"/>
        ${bolt(36, 13)}${bolt(964, 13)}
      </g>
      ${repeat(18, i => `<path d="M${80+50*i}-145v290" stroke="#97b4a5" opacity=".45" stroke-width="1.5"/>`)}
      <g class="goal" stroke="#9e6019" stroke-width="4">
        <rect y="-146" height="292" fill="#f9deb3" stroke="none"/>
        <path d="M0-146v292" stroke-dasharray="10 7"/>
        <path d="M-12-145h24L0-127zM-12 145h24L0 127z" fill="#ae611a" stroke="none"/>
      </g>
      <g class="gap">
        <path class="dimension" fill="none" stroke-width="4" stroke-linejoin="round"/>
        <path class="ticks" stroke-width="2.5"/>
        <g class="sound-waves" fill="none" stroke-linecap="round" stroke-width="5">
          ${repeat(3, i => `<path d="M${14+20*i} ${-38-10*i}q${15+6*i} ${38+10*i} 0 ${76+20*i}"/>`)}
        </g>
      </g>
      ${slider('car', t('车头位置','Robot position'), rover())}
      ${slider('wall', t('路障位置','Barrier position'), barrier())}
    </g>
  </svg>`;
}

export function mount({ root, t, play, signal, state, refresh }) {
  if (state.car == null) Object.assign(state, robotStart());
  root.innerHTML = `
    <div class="logic">
      <div><span>${t('测到','Sensor')}</span><b class="measured"></b></div>
      <strong class="compare"></strong>
      <div><span>${t('目标','Goal')}</span><b class="wanted"></b></div>
      <strong>→</strong>
      <div><span>${t('指令','Command')}</span><b class="command" role="status"></b></div>
    </div>
    <div class="course">${track(t)}</div>
    <div class="dashboard">
      <label>${t('目标距离','Target gap')}
        <input type="range" min="5" max="20" value="${state.target}">
        <b></b>
      </label>
      <div class="drive">
        <button class="restart" aria-label="${t('重置', 'Reset')}">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 4v6h6M4 10a8.4 8.4 0 1 1 1 7"/>
          </svg>
        </button>
        <button class="step">${t('走一步','Step')}</button>
        <button class="follow primary" aria-pressed="false"></button>
      </div>
    </div>`;
  const $ = sel => root.querySelector(sel);
  const board = $('.track'), table = $('.table'), start = $('.follow'), input = $('input');
  const wall = $('.wall'), car = $('.car'), waves = $('.sound-waves');
  const commands = [t('后退','Reverse'), t('停车','Stop'), t('前进','Forward')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let portrait, height, following = false, drag = null, echo = 0;

  function resize() {
    const { width: w, height: h } = board.getBoundingClientRect();
    if (!w || !h) return;
    const vertical = w < h;
    const cross = clamp(Math.round(1000 * Math.min(w,h) / Math.max(w,h)), 440, 610);
    if (portrait === vertical && height === cross) return;
    portrait = vertical;
    height = cross;
    const radius = height / 2;
    board.setAttribute('viewBox', portrait ? `0 0 ${height} 1000` : `0 0 1000 ${height}`);
    table.setAttribute('transform', portrait ? `translate(${radius} 1000) rotate(-90)` : `translate(0 ${radius})`);
    for (const [name, top, bottom] of [['frame', 10, 3], ['rim', 3, 11], ['lane', 22, 32]]) {
      const rect = $('.' + name);
      rect.setAttribute('y', top - radius);
      rect.setAttribute('height', height - top - bottom);
    }
    root.querySelectorAll('.edge').forEach((el, i) =>
      el.setAttribute('transform', `translate(0 ${i ? radius-50 : 40-radius})`));
    for (const el of [wall, car]) el.setAttribute('aria-orientation', portrait ? 'vertical' : 'horizontal');
  }

  const cm = value => value + ' cm';
  function showEcho(gap) {
    // A deliberately slowed wavefront travels from one transducer to
    // the barrier and back to the other. Keep it inside even a 4 cm gap.
    const scale = Math.min(1, (gap - 4)/75);
    if (echo === 0) {
      waves.setAttribute('transform', `scale(${scale} 1)`);
      return;
    }
    const outbound = echo < .5;
    const fraction = 1 - Math.abs(1 - 2 * echo);
    const x = (gap - 75 * scale) * fraction + (outbound ? 0 : 75 * scale);
    waves.setAttribute('transform', `translate(${x} ${54 * echo - 27}) scale(${outbound ? scale : -scale} 1)`);
  }

  function sync() {
    const command = direction(state);
    const x = 280 + state.car * 10, end = 280 + state.wall * 10, gap = end - x;
    const colour = command === 0 ? '#265e51' : command > 0 ? '#145565' : '#963825';
    // Keep the visible inequality true during sub-centimetre movement.
    const reading = state.wall - state.car;
    const distance = command > 0 ? Math.ceil(reading) : Math.floor(reading);
    if ($('.measured').textContent !== cm(distance)) $('.measured').textContent = cm(distance);
    const sign = '<=>'[command + 1];
    if ($('.compare').textContent !== sign) {
      $('.compare').textContent = sign;
      $('.command').textContent = commands[command + 1];
      $('.command').style.color = colour;
    }
    $('.goal').setAttribute('transform', `translate(${end - state.target * 10} 0)`);
    $('.goal rect').setAttribute('width', state.target * 10);
    $('.gap').setAttribute('transform', `translate(${x} 0)`);
    $('.gap').setAttribute('stroke', colour);
    const offset = Math.round(height / 2 - 68);
    $('.dimension').setAttribute('d',
      `M0 -128V-${offset+12}M${gap} -128V-${offset+12}M0 -${offset}h${gap}
       M8 -${offset+6}L0 -${offset}l8 6M${gap-8} -${offset+6}l8 6-8 6`);
    // One tick per cm. Longer marks match the 5 cm floor grid.
    const ticks = repeat(Math.floor((gap - 8) / 10), i =>
      `M${10 * (i + 1)} -${offset}v${(i + 1) % 5 ? -5 : -11}`);
    $('.ticks').setAttribute('d', ticks);
    showEcho(gap);
    for (const [el, at, low, high] of [
      [wall, end, Math.max(minWall, Math.ceil(state.car + minGap)), maxWall],
      [car, x, 0, state.wall - minGap],
    ]) {
      el.setAttribute('transform', `translate(${at} 0)`);
      el.setAttribute('aria-valuemin', low);
      el.setAttribute('aria-valuemax', high);
      el.setAttribute('aria-valuenow', Math.round((at-280)/10));
    }
    for (const tread of root.querySelectorAll('.tread')) tread.setAttribute('stroke-dashoffset', -x % 13);
    $('.lamp').setAttribute('fill', following ? '#8ddf8c' : '#738378');
    $('.step').disabled = following || command === 0;
  }

  function motor(on) {
    following = on;
    echo = 0;
    start.setAttribute('aria-pressed', String(on));
    start.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="${on ? 'M6 5h3v14H6zM15 5h3v14h-3z' : 'M7 4v16l13-8z'}"/>
    </svg>${on ? t('暂停','Pause') : t('跟随','Follow')}`;
    sync();
    if (on) refresh();
  }

  function changeGoal() {
    state.target = Number(input.value);
    $('.wanted').textContent = $('label b').textContent = cm(state.target);
    sync();
    refresh();
  }
  input.addEventListener('input', changeGoal, { signal });
  start.addEventListener('click', () => {
    motor(!following);
    play(following ? 'start' : 'click');
  }, { signal });
  $('.restart').addEventListener('click', () => {
    Object.assign(state, robotStart());
    input.value = state.target;
    motor(false);
    changeGoal();
    play('toggle');
  }, { signal });
  $('.step').addEventListener('click', () => {
    state.car = advance(state, 1 / speed);
    sync();
    play(direction(state) ? 'key' : 'chime');
  }, { signal });

  function move(part, value) {
    state[part] = position(state, part, value);
    sync();
    refresh();
  }
  const coordinate = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(table.getScreenCTM().inverse()).x;
  table.addEventListener('click', e => {
    if (e.target.closest('[role=slider]')) return;
    move('wall', (coordinate(e) - 280) / 10);
    play('wood');
  }, { signal });
  for (const [part, element] of [['wall', wall], ['car', car]]) {
    element.addEventListener('pointerdown', e => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      element.setPointerCapture(e.pointerId);
      if (part === 'car') motor(false);
      drag = { part, element, id: e.pointerId, origin: coordinate(e), start: state[part] };
      play('wood');
    }, { signal });
    element.addEventListener('keydown', e => {
      const delta = { ArrowRight: 1, ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1,
        PageUp: 5, PageDown: -5, Home: -60, End: 60 }[e.key];
      if (!delta) return;
      e.preventDefault();
      if (part === 'car') motor(false);
      move(part, Math.round(state[part]) + delta);
      play('key');
    }, { signal });
  }
  function shift(e) {
    if (e.pointerId !== drag?.id) return;
    drag.value = drag.start + (coordinate(e) - drag.origin) / 10;
    move(drag.part, drag.value);
  }
  function drop() {
    if (drag?.element.hasPointerCapture(drag.id)) drag.element.releasePointerCapture(drag.id);
    drag = null;
  }
  board.addEventListener('pointermove', shift, { signal });
  window.addEventListener('blur', drop, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    board.addEventListener(type, e => {
      if (e.pointerId !== drag?.id) return;
      if (type === 'pointerup') shift(e);
      drop();
    }, { signal });
  }
  resize();
  changeGoal();
  motor(false);
  return {
    hint: t('先点“跟随”，再点跑道移路障。','Tap Follow, then tap the track.'),
    parent: [
      t('车头有两个小圆筒，一个发出超声波，一个接收回声。图上把声波的往返放慢了。声音跑了一个来回，所以用声速乘以往返时间，还要除以 2，才得到车头和路障之间的距离。',
        'One cylinder sends out an ultrasonic pulse. The other listens for its echo. The drawing slows this down. Sound makes a round trip, so the distance to the barrier is the speed of sound times the travel time, divided by two.'),
      t('黄色区域和路障一起移动。让孩子猜一猜，车头在哪儿会停？程序比较测到的距离和目标距离。太远就向前，太近就后退，刚好相等就停车。“走一步”执行一次指令，最多走 1 厘米。“跟随”反复测量和判断，停下后还会继续听。试试点跑道把路障移近，或者把目标距离调大。',
        'The yellow strip moves with the barrier. Where will the robot stop? It compares the measured gap with the goal. Too far means forward, too close means reverse, and equal means stop. Step moves up to 1 cm. Follow keeps measuring even at rest. Bring the barrier closer or increase the goal.'),
      t('这里假设每次测量都准确，小车能立刻停下。运动时屏幕只显示整厘米，保留距离偏大或偏小的方向。真车有惯性，读数也会波动。可以和孩子讨论，允许差一点点就停车，能不能减少来回抖动？',
        'This model measures perfectly and can stop instantly. The moving display rounds to whole centimetres while keeping the comparison correct. Real robots have momentum and noisy readings. Could allowing a small margin help a robot avoid shuttling back and forth?'),
    ],
    pause() { drop(); motor(false); },
    tick(dt) {
      resize();
      if (following && direction(state)) {
        state.car = advance(state, dt);
        // A moving barrier cannot pass through the robot. If it is still
        // being dragged, let it catch up with the pointer as the car backs up.
        if (drag?.part === 'wall' && drag.value != null) state.wall = position(state, 'wall', drag.value);
        if (!direction(state)) play('chime');
      }
      const moving = following && direction(state) !== 0;
      echo = moving && !reduce.matches ? (echo + dt) % 1 : 0;
      sync();
      return moving;
    },
    dispose: drop,
  };
}
