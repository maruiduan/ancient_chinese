import { icon } from '../icons.js';

// MIT 6.004, Computation Structures §11.2, half and full adders, ripple carry.
// https://computationstructures.org/notes/performance/notes.html
// Bit 0 is on the right. Carry-in starts at 0. Keep the fifth bit of the sum.
export function ripple(a, b) {
  for (const n of [a, b]) {
    if (!Number.isInteger(n) || n < 0 || n > 15) throw new RangeError('Expected an unsigned four-bit number');
  }
  const columns = [];
  let carry = 0, value = 0;
  for (let i = 0; i < 4; i++) {
    const x = (a >> i) & 1, y = (b >> i) & 1;
    const first = x ^ y;
    const sum = first ^ carry;
    const next = (x & y) | (first & carry);
    columns.push({ x, y, carry, sum, next });
    value |= sum << i;
    carry = next;
  }
  return { columns, value: value | (carry << 4) };
}

const examples = [[7, 5], [15, 1], [9, 4], [6, 7]];
const places = [3, 2, 1, 0];
const row = (id, label) => `
  <span class="operand ${id}">${label}</span>
  ${places.map(i => `<button type="button" class="key" data-row="${id}" data-place="${i}"></button>`).join('')}`;

// Printed traces behind the two switch rows. Each chip has two inputs
// from above, its carry from the right and its sum output below.
const traces = i => `
  <svg viewBox="0 0 100 440" preserveAspectRatio="none" class="tracks" aria-hidden="true" data-wire="${i}">
    <path d="M50 50H8V187L38 217V261"/>
    <path d="M50 150V190L62 202V261"/>
    <path d="M50 289V391"/>
  </svg>`;

const chip = i => `
  <div class="unit" data-unit="${i}">
    <span class="link" aria-hidden="true"><b></b><i></i></span>
    <button type="button" data-chip="${i}">
      <svg viewBox="0 0 56 62" aria-hidden="true">
        <path d="M15 2v58M28 2v58M41 2v58" stroke="#715733" stroke-width="8"/>
        <path d="M15 2v58M28 2v58M41 2v58" stroke="#dbba76" stroke-width="5"/>
        <rect x="4" y="8" width="48" height="48" rx="7" fill="#1b322f"/>
        <rect x="5" y="7" width="46" height="44" rx="6" class="case"/>
        <path d="M9 12h38" stroke="#fff" stroke-opacity=".32" stroke-width="2"/>
        <circle cx="12" cy="44" r="1.8" fill="currentColor"/>
        <path d="M19 29h18m-9-9v18" stroke-linecap="round" stroke="currentColor" stroke-width="5"/>
      </svg>
    </button>
  </div>`;

export function mount({ root, t, play, signal, state, refresh }) {
  const s = state;
  if (s.x === undefined) Object.assign(s, { x: examples[0][0], y: examples[0][1], example: 0, selected: 1, done: 4 });
  let playing = false, time = 0, stroke;
  const find = selector => root.querySelector(selector);
  const field = (key, label) => `<span class="${key}">${label}<b></b></span>`;
  root.innerHTML = `
    <div class="housing">
      <output class="readout" aria-live="polite"></output>
      <div class="plate">
        <div class="circuit">
          ${places.map(traces).join('')}
          ${row('x', 'A')}${row('y', 'B')}
          <span class="bend" aria-hidden="true"></span>
          ${places.map(chip).join('')}
          ${[4, ...places].map(i => `<span class="lamp" data-lamp="${i}"></span>`).join('')}
          ${[4, ...places].map(i => `<span class="weight">${1 << i}</span>`).join('')}
        </div>
      </div>
    </div>
    <div class="inspector" role="status">
      ${field('x', 'A')}<i>+</i>${field('y', 'B')}<i>+</i>${field('carry', t('传入', 'Carry in'))}
      ${icon('arrow')}${field('next', t('送左边', 'Carry out'))}<i></i>${field('sum', t('本位', 'Sum'))}
    </div>
    <div class="keys">
      <button type="button" data-example>${icon('reset')}${t('换一题', 'Example')}</button>
      <button type="button" data-step>${icon('step')}${t('单步', 'Step')}</button>
      <button type="button" data-run class="primary"></button>
    </div>`;

  const switches = [...root.querySelectorAll('.key')];
  const run = find('[data-run]');
  const weight = i => t(`${1 << i} 位`, ['ones', 'twos', 'fours', 'eights'][i] + ' place');
  function render() {
    const { columns, value } = ripple(s.x, s.y);
    const complete = s.done === 4;
    find('.readout').innerHTML = `<b class="x">${s.x}</b> + <b class="y">${s.y}</b> = <b>${complete ? value : '?'}</b>`;
    for (const button of switches) {
      const { row, place } = button.dataset;
      const bit = columns[place][row];
      const label = row === 'x' ? 'A' : 'B';
      button.ariaLabel = `${label}, ${weight(place)}, ${bit}`;
      button.ariaPressed = String(!!bit);
      button.textContent = bit;
    }
    for (const i of places) {
      const column = columns[i], ready = i < s.done;
      const unit = find(`[data-unit="${i}"]`);
      const link = unit.querySelector('.link');
      link.dataset.bit = ready ? column.next : '';
      link.querySelector('b').textContent = ready ? column.next : '·';
      const button = unit.querySelector('button');
      button.ariaLabel = weight(i) + t('全加器', ' full adder');
      button.ariaPressed = String(i === s.selected);
      const wires = find(`[data-wire="${i}"]`).children;
      wires[0].classList.toggle('high', !!column.x);
      wires[1].classList.toggle('high', !!column.y);
      wires[2].classList.toggle('high', ready && !!column.sum);
    }
    for (let i = 0; i < 5; i++) {
      const lamp = find(`[data-lamp="${i}"]`);
      lamp.textContent = i < s.done || complete ? (value >> i) & 1 : '·';
      lamp.dataset.bit = lamp.textContent;
    }
    find('.bend').classList.toggle('high', complete && !!columns[3].next);
    for (const [key, bit] of Object.entries(columns[s.selected])) {
      find(`.inspector .${key} b`).textContent = bit;
    }
    run.innerHTML = playing ? icon('pause') + t('暂停', 'Pause') : icon('play') + t('播放', 'Play');
  }

  function inspect(i) {
    playing = false;
    s.done = 4;
    s.selected = i;
    render();
  }
  function step() {
    s.selected = s.done % 4;
    s.done = s.selected + 1;
    if (s.done === 4) playing = false;
    time = 0;
    render();
    play(s.done === 4 ? 'chime' : 'click');
  }
  function pause() {
    if (playing) {
      playing = false;
      render();
    }
    stroke = null;
  }
  function toggle(key) {
    const i = Number(key.dataset.place);
    s[key.dataset.row] ^= 1 << i;
    inspect(i);
    play('toggle');
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if (data.row) {
      if (!event.detail) toggle(button); // Keyboard and assistive technology.
    } else if (data.chip !== undefined) {
      inspect(Number(data.chip));
      play('click');
    } else if (data.example !== undefined) {
      s.example = (s.example + 1) % examples.length;
      [s.x, s.y] = examples[s.example];
      inspect(0);
      play('feed');
    } else if (data.step !== undefined) {
      playing = false;
      step();
    } else if (button === run) {
      if (playing) pause();
      else {
        playing = true;
        step();
        refresh();
      }
    }
  }, { signal });

  // Swipe a row to set adjacent switches to the first switch's new value.
  // Include all crossed keys even on fast swipes or a final pointerup.
  root.addEventListener('pointerdown', event => {
    const key = event.target.closest('.key');
    if (!key || !event.isPrimary || event.button !== 0) return;
    try { key.setPointerCapture(event.pointerId); } catch { return; }
    toggle(key);
    stroke = { id: event.pointerId, row: key.dataset.row, bit: key.ariaPressed, x: event.clientX };
  }, { signal });
  function paint(event) {
    if (!stroke || stroke.id !== event.pointerId) return;
    const left = Math.min(stroke.x, event.clientX), right = Math.max(stroke.x, event.clientX);
    for (const key of switches) {
      if (key.dataset.row !== stroke.row || key.ariaPressed === stroke.bit) continue;
      const r = key.getBoundingClientRect();
      if (left <= r.right && r.left <= right && r.top <= event.clientY && event.clientY <= r.bottom) toggle(key);
    }
    stroke.x = event.clientX;
  }
  root.addEventListener('pointermove', paint, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    root.addEventListener(type, event => {
      if (stroke?.id !== event.pointerId) return;
      if (type === 'pointerup') paint(event);
      stroke = null;
    }, { signal });
  }

  render();
  return {
    hint: t('拨数字，点加号看进位', 'Flip bits. Tap + to see a carry.'),
    parent: [
      t('先试 7 + 5。按「单步」，看最右边那一列。上面有两个 1，为什么下面写 0？顺着箭头找一找进位的 1。下一列要把这个传来的 1 也加进去。',
        'Start with 7 + 5. Tap Step and look at the rightmost column. Why do the two ones leave a zero below? Follow the arrow. The next column adds the incoming one too.'),
      t('每个加号都是一个全加器。它把 A、B 和右边传来的进位相加，最右边传入 0。每凑够两个 1，就向左送一个 1，剩下的写在本位。点任意加号，就能检查它的三个输入和两个输出。',
        'Each + is a full adder. It takes one bit each from A and B, plus the carry from the right. The first carry in is zero. Each pair of ones sends a one to the left. Any leftover one stays below. Tap a + to inspect all three inputs and both outputs.'),
      t('两个半加器和一个或门能拼成全加器。先加 A 和 B，再把本位结果和传入的进位相加。任一次产生进位，就往左送 1。电路里的信号都能同时变化，但左边的正确答案可能要等右边的进位传来。这里把这个过程放慢，分开看。',
        'Two half adders and an OR gate can make a full adder. Add A and B, then add their sum bit to the incoming carry. A carry from either addition produces a carry out. Signals can change in parallel, but a correct result on the left may have to wait for the carry. Stepping separates these changes for us to see.'),
      t('再试 15 + 1。底下的小数字是每一位代表的大小。四位无符号数最多是 15，左边多留了一个值为 16 的位置，才能把答案完整写下来。',
        'Now try 15 + 1. The small numbers under the lamps give their place values. Four unsigned bits count only up to 15. We keep a fifth place worth 16 to show the whole answer.'),
    ],
    pause,
    tick(dt) {
      if (playing && (time += dt) >= 1.15) step();
      return playing;
    },
  };
}
