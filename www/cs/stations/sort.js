import { icon } from '../icons.js';

// Algorithms and pass invariants: NIST, Dictionary of Algorithms and Data Structures.
// https://www.nist.gov/dads/HTML/bubblesort.html (stop after a pass with no swaps)
// https://www.nist.gov/dads/HTML/selectionSort.html (swap only when positions differ)
// The six stacking toys and their starting order are an illustrative puzzle.
export function swapCars(row, a, b) {
  if (![a, b].every(i => Number.isInteger(i) && i >= 0 && i < row.length)) throw new RangeError('Missing car');
  const next = row.slice();
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

// A comparison and the move it prompts get separate frames. This leaves time
// to predict what will happen, and keeps the two counters independent.
export function orderSteps(values, method) {
  if (!['bubble', 'selection'].includes(method)) throw new RangeError('Unknown sorting method');
  let row = values.slice(), comparisons = 0, swaps = 0, settled = 0;
  const trace = [];
  function record(kind, a, b) {
    if (kind === 'compare') comparisons++;
    if (kind === 'swap') {
      row = swapCars(row, a, b);
      swaps++;
    }
    trace.push({ row, kind, a, b, comparisons, swaps, settled });
  }
  if (method === 'bubble') {
    for (let end = row.length - 1; end > 0; end--) {
      const before = swaps;
      for (let i = 0; i < end; i++) {
        record('compare', i, i + 1);
        if (row[i] > row[i + 1]) record('swap', i, i + 1);
      }
      if (before === swaps) break;
      trace.at(-1).settled = ++settled;
    }
  } else {
    for (let start = 0; start < row.length - 1; start++) {
      let least = start;
      for (let i = start + 1; i < row.length; i++) {
        record('compare', least, i);
        if (row[i] < row[least]) least = i;
      }
      if (least !== start) record('swap', start, least);
      trace.at(-1).settled = ++settled;
    }
  }
  settled = row.length;
  record('done');
  return trace;
}

function shuffle(previous) {
  const order = previous.slice();
  do {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  } while (order.every((n, i) => n === i + 1) || order.every((n, i) => n === previous[i]));
  return order;
}

// One front view and a common baseline keep the heights directly comparable.
// The cylindrical pieces share the same section, including the turned rim.
const paints = ['#d46951', '#e8aa45', '#64a38c', '#6398b7', '#dd8852', '#41867f'];
const ring = `<svg class="sort-ring" viewBox="0 2 112 48" preserveAspectRatio="none">
  <path d="M3 8Q4 2 16 2H96Q108 2 109 8L110 38Q110 50 97 50H16Q2 50 2 39Z"
    fill="currentColor" stroke="#492916" stroke-opacity=".6" stroke-width="1.6"/>
  <path d="M3 13Q3 3 17 3H95Q107 3 109 12C98 8 18 8 3 13" fill="#fff6da" opacity=".42"/>
  <path d="M3 37Q4 45 16 45H94Q107 44 109 36Q109 49 96 49H16Q3 49 3 37" fill="#351f0b" opacity=".27"/>
  <path d="M96 9Q106 10 109 12V36Q107 43 97 45Q101 27 96 9" fill="#442507" opacity=".13"/>
  <path d="M10 14L10 31M16 14H26" stroke="white" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>
  <path d="M20 36q24 -6 53 -3t16 -1m-52 6q10 -2 27 -1M39 18q20 3 42 -1"
    stroke="#502e11" stroke-opacity=".14" fill="none" stroke-linecap="round"/>
</svg>`;
const wheel = `<svg class="sort-wheel" viewBox="0 0 36 36">
  <circle cx="18" cy="18" r="17" fill="#45352d" stroke="#32241c" stroke-width="1.6"/>
  <circle cx="18" cy="18" r="13" fill="#705039" stroke="#9d7751" stroke-width="1.7"/>
  <circle cx="18" cy="18" r="8" fill="#33251c"/>
  <circle cx="18" cy="17" r="6" fill="#e3af60"/>
  <path d="M15 18l6 -2" stroke="#6f4b2d" stroke-width="2" stroke-linecap="round"/>
</svg>`;
function car(n) {
  return `<span class="sort-car" aria-hidden="true" style="color:${paints[n-1]}">
    <span class="sort-pin"></span>${ring.repeat(n)}
    <span class="sort-chassis">${wheel}${wheel}<span class="sort-plate">${n}</span></span>
  </span>`;
}

export function mount({ root, t, play, signal, state: s, refresh }) {
  s.original ??= [5, 2, 4, 1, 6, 3];
  s.manual ??= s.original;
  s.moves ??= 0;
  s.method ??= 'bubble';
  s.step ??= 0;

  const shuffleLabel = t('打乱', 'Shuffle'), resetLabel = t('恢复原来的顺序', 'Restore original order');
  root.innerHTML = `
    <div class="sort-tools">
      <div class="choices" role="group" aria-label="${t('排序方法', 'Sorting method')}">
        <button data-sort-method="bubble">${t('冒泡排序','Bubble sort')}</button>
        <button data-sort-method="selection">${t('选择排序','Selection sort')}</button>
      </div>
      <button data-sort="shuffle" aria-label="${shuffleLabel}" title="${shuffleLabel}">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h2c7 0 6 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-6q2-3 4-3h3m-3-3 3 3-3 3"/>
        </svg>${shuffleLabel}
      </button>
    </div>
    <div class="sort-status" role="status" aria-atomic="true"><strong></strong><span></span></div>
    <div class="sort-track">
      <div class="sort-row" role="group" aria-label="${t('小火车', 'Toy train')}">
        ${s.original.map((_, i) => `<button data-car="${i}"></button>`).join('')}
      </div>
      <div class="sort-rail" aria-hidden="true"></div>
      <div class="sort-signals" aria-hidden="true">${'<span></span>'.repeat(s.original.length)}</div>
    </div>
    <div class="sort-counts"><span></span><strong></strong><span>${t('交换', 'Swaps')}</span><strong></strong></div>
    <div class="sort-controls">
      <button data-sort="reset" aria-label="${resetLabel}" title="${resetLabel}">${icon('reset')}</button>
      <button data-sort="step">${icon('step')}${t('单步', 'Step')}</button>
      <button data-sort="play" class="primary"></button>
    </div>`;

  const find = selector => root.querySelector(selector);
  const row = find('.sort-row'), cars = [...row.children], marks = find('.sort-signals').children;
  const [math, message] = find('.sort-status').children;
  const [counter, first, , second] = find('.sort-counts').children;
  const start = find('[data-sort=play]');
  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
  const illustrations = s.original.map((_, i) => car(i + 1));
  let steps = orderSteps(s.manual, s.method);
  let running = false, elapsed = 0, selected = -1, drag;
  const frame = () => steps[s.step - 1];
  const visible = () => frame()?.row ?? s.manual;

  function readout() {
    const f = frame(), list = visible(), placed = list.filter((n, i) => n === i + 1).length;
    function show(numbers, description) {
      math.textContent = numbers;
      message.textContent = description;
    }
    if (selected >= 0) {
      const swapping = drag?.moved && drag.to !== selected;
      show(list[selected] + ' ↔ ' + (swapping ? list[drag.to] : '?'),
        swapping ? t('松手交换', 'Drop to swap') : t('再选一辆', 'Pick another car'));
    } else if (f?.kind === 'done' || (!f && placed === list.length)) {
      show('1 2 3 4 5 6', t('排好啦！', 'All sorted!'));
    } else if (f?.kind === 'compare') {
      const a = list[f.a], b = list[f.b];
      const rule = s.method === 'selection'
        ? t(`记住较小的 ${Math.min(a,b)}`, `Keep ${Math.min(a,b)} in mind`)
        : a > b ? t('大的要往右', 'Move the bigger one right') : t('不用换', 'No swap');
      show(a + (a > b ? ' > ' : ' < ') + b, rule);
    } else if (f?.kind === 'swap') {
      show(list[f.b] + ' ↔ ' + list[f.a], s.method === 'bubble'
        ? t('交换了', 'Swapped') : t('最小的到位了', 'Smallest in place'));
    } else {
      show('1 → 6', t('从小到大', 'Small to big'));
    }
    counter.textContent = f ? t('比较', 'Comparisons') : t('到位', 'In place');
    first.textContent = f ? f.comparisons : placed + ' / 6';
    second.textContent = f ? f.swaps : s.moves;
  }

  function paint() {
    const f = frame();
    visible().forEach((n, i) => {
      const button = cars[i];
      if (button.dataset.value !== String(n)) {
        button.dataset.value = n;
        button.innerHTML = illustrations[n-1];
      }
      const active = selected >= 0 ? i === selected || (drag?.moved && i === drag.to)
        : i === f?.a || i === f?.b;
      const placed = !f ? n === i + 1 : s.method === 'bubble' ? i >= cars.length - f.settled : i < f.settled;
      button.ariaPressed = String(i === selected);
      button.ariaLabel = t(`第 ${i+1} 辆，${n} 块`, `Car ${i+1}, ${n} blocks`)
        + (placed ? t('，已到位', ', in place') : '');
      button.classList.toggle('sort-active', active);
      marks[i].textContent = active ? '▲' : placed ? '✓' : '';
    });
    for (const option of root.querySelectorAll('[data-sort-method]')) {
      option.ariaPressed = String(s.method === option.dataset.sortMethod);
    }
    start.innerHTML = running ? icon('pause') + t('暂停','Pause') : icon('play') + t('演示','Play');
    readout();
  }

  function settle() {
    for (const button of cars) for (const animation of button.getAnimations()) animation.cancel();
    if (drag) {
      const button = cars[drag.from];
      if (button.hasPointerCapture(drag.id)) button.releasePointerCapture(drag.id);
      button.style.transform = '';
      button.classList.remove('sort-held');
      drag = null;
    }
  }

  function exchange(a, b, heldOffset = 0) {
    if (prefersStill.matches) return;
    const distance = (b - a) * row.getBoundingClientRect().width / cars.length;
    for (const [i, dx, lift] of [[b, heldOffset - distance, -32], [a, distance, 7]]) {
      cars[i].animate([
        { transform: `translate(${dx}px,${heldOffset && i === b ? -18 : 0}px)` },
        { transform: `translate(${dx / 2}px,${lift}px)`, zIndex: i === b ? 2 : 1 },
        { transform: 'translate(0,0)' },
      ], { duration: 340, easing: 'ease-in-out' });
    }
  }

  function pause() {
    settle();
    selected = -1;
    running = false;
    paint();
  }

  function manual(a, b, offset = 0) {
    const next = swapCars(visible(), a, b);
    settle();
    selected = -1;
    s.moves = s.step ? 1 : s.moves + 1;
    s.manual = next;
    s.step = 0;
    steps = orderSteps(next, s.method);
    paint();
    exchange(a, b, offset);
    play(next.every((n, i) => n === i + 1) ? 'win' : 'wood');
  }

  function advance() {
    settle();
    selected = -1;
    elapsed = 0;
    if (s.step === steps.length) s.step = 0;
    s.step++;
    const { kind, a, b } = frame();
    if (kind === 'done') running = false;
    paint();
    if (kind === 'swap') exchange(a, b);
    play(kind === 'done' ? 'win' : kind === 'swap' ? 'wood' : 'click');
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { car, sort, sortMethod } = button.dataset;
    if (car !== undefined) {
      if (event.detail) return; // pointerup already handled the physical gesture
      running = false;
      settle();
      choose(Number(car));
    } else if (sort === 'play' || sort === 'step') {
      if (sort === 'play' && running) return pause();
      running = sort === 'play';
      advance();
      if (running) refresh();
    } else {
      pause();
      if (sort === 'shuffle') s.original = shuffle(visible());
      if (sort === 'shuffle' || sort === 'reset') {
        s.manual = s.original;
        s.moves = 0;
      }
      if (sortMethod) s.method = sortMethod;
      s.step = 0;
      steps = orderSteps(s.manual, s.method);
      play('click');
      paint();
    }
  }, { signal });

  function choose(i) {
    if (selected >= 0 && selected !== i) return manual(selected, i);
    selected = selected === i ? -1 : i;
    play('wood');
    paint();
  }

  row.addEventListener('pointerdown', event => {
    const button = event.target.closest('button');
    if (!button || !event.isPrimary || event.button !== 0 || drag) return;
    settle();
    running = false;
    button.setPointerCapture(event.pointerId);
    const from = Number(button.dataset.car);
    drag = { id: event.pointerId, from, to: from, x: event.clientX, bounds: row.getBoundingClientRect() };
    paint();
  }, { signal });

  function move(event) {
    if (drag?.id !== event.pointerId) return;
    const { from, x, bounds } = drag, dx = event.clientX - x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    const width = bounds.width / cars.length;
    const to = Math.max(0, Math.min(cars.length - 1, Math.floor((event.clientX - bounds.left) / width)));
    const update = !drag.moved || to !== drag.to;
    drag.moved = true;
    drag.to = to;
    selected = from;
    drag.offset = Math.max(-from * width, Math.min((cars.length - 1 - from) * width, dx));
    cars[from].classList.add('sort-held');
    cars[from].style.transform = `translate(${drag.offset}px,-18px)`;
    if (update) paint();
  }
  row.addEventListener('pointermove', move, { signal });
  row.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return;
    move(event);
    const { from, to, offset, moved } = drag;
    if (from !== to) return manual(from, to, offset);
    if (moved) return pause();
    settle();
    choose(from);
  }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    row.addEventListener(type, event => { if (event.pointerId === drag?.id) pause(); }, { signal });
  }
  window.addEventListener('blur', pause, { signal });
  window.addEventListener('resize', () => { if (drag) pause(); }, { signal });
  paint();
  return {
    hint: t('拖动一辆车，或点两辆车交换', 'Drag a car or tap two to swap'),
    parent: [
      t('每辆小车上的木块数和车号一样。试着把 1 号放到最左边，再找 2 号。打乱后，先自己排，再让电脑排。选另一种方法，电脑会从你最后摆好的队形重新开始。按回转箭头能回到打乱时的样子。',
        'Each car carries as many blocks as its number. Try putting 1 at the left, then look for 2. Shuffle, make a few moves, then play. Both methods start from the last order you arranged by hand. The curved arrow restores the starting order.'),
      t('冒泡排序从左向右比邻居，左边大的就交换。一趟下来，最高的小车一定到了最右边。下一趟可以少看一辆。要是整趟都没换过，说明已经排好了。',
        'Bubble sort compares neighbours from left to right and swaps if the left one is bigger. The tallest car reaches the far right in one pass. Each pass can skip one more car at the end. A full pass without swaps means the train is sorted.'),
      t('选择排序从还没排好的小车里挑最小的，把它换到这一段的最左边。六辆车要比 5 + 4 + 3 + 2 + 1 = 15 次，最多换 5 次。单步看，比较一次就一定要换一次吗？',
        'Selection sort finds the smallest remaining car and puts it at the start of the unsorted part. With six cars it makes 5 + 4 + 3 + 2 + 1 = 15 comparisons and at most 5 swaps. Try stepping through. Does every comparison need a swap?'),
    ],
    pause, dispose: settle,
    tick(dt) {
      if (!running) return false;
      elapsed += dt;
      if (elapsed >= (frame().kind === 'compare' ? 1.05 : .82)) advance();
      return running;
    },
  };
}
