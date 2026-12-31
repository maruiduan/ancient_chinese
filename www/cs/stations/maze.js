import { icon } from '../icons.js';

const side = 8, size = side * side;
const col = i => i % side, row = i => Math.floor(i / side);
const boards = [
  ['...#....', '.#.#.##.', '.#...#..', '.###.#.#', '...#.#..', '##.#.#..', '...#.##.', '...#....'],
  ['......#.', '.####.#.', '.#..#.#.', '.##.#.#.', '....#.#.', '###.#.#.', '..#...#.', '....#...'],
  ['..#.....', '#...###.', '..#.....', '.###.##.', '...#..#.', '.#...#..', '.###...#', '.....#..'],
];

export function garden(index) {
  const cells = [...boards[index].join('')];
  return { index, start: 56, goal: 7, walls: new Set([...cells.keys()].filter(i => cells[i] === '#')), layer: 0 };
}

function neighbours(i) {
  return [i + 1, i - side, i - 1, i + side].filter(j =>
    j >= 0 && j < size && Math.abs(col(i) - col(j)) <= 1);
}

// Unit-cost, four-neighbour BFS. See Sedgewick & Wayne, Algorithms, §4.1
// https://algs4.cs.princeton.edu/41graph/ — breadth-first search and shortest paths.
// Enqueue a square only once. Finish the whole wave that first reaches the cheese.
export function searchMaze({ start, goal, walls }) {
  const distances = Array(size).fill(-1), previous = [];
  let front = [start], steps = 0;
  distances[start] = 0;
  while (distances[goal] < 0 && front.length) {
    const next = [];
    steps++;
    for (const from of front) {
      for (const to of neighbours(from)) {
        if (walls.has(to) || distances[to] !== -1) continue;
        distances[to] = steps;
        previous[to] = from;
        next.push(to);
      }
    }
    front = next;
  }
  const path = [];
  if (distances[goal] !== -1) {
    for (let i = goal; i !== undefined; i = previous[i]) path.push(i);
  }
  // On failure the last wave is empty. Its index is not a distance.
  return { distances, path: path.reverse(), steps };
}

const piece = drawing => `<svg viewBox="0 0 64 64" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
const mouse = piece(`
  <ellipse cx="32" cy="52" rx="22" ry="4" fill="#754019" opacity=".2"/>
  <path d="M19 45C0 47 2 19 13 22C20 24 13 33 7 26" stroke="#b9604a" stroke-width="3" fill="none"/>
  <g stroke="#493935" stroke-width="2.6" fill="#a5978d">
    <circle cx="41" cy="20" r="9"/>
    <path d="M13 40a18 18 0 0 1 19-18c14 0 21 9 26 18q-7 11-28 11c-10 0-17-3-17-11Z"/>
    <circle cx="28" cy="22" r="11"/>
  </g>
  <path fill="#eddac4" d="M56 41q-7 8-24 8q-5-11 24-8Z"/>
  <g fill="#f1ae98"><ellipse cx="28" cy="22" rx="7" ry="7.5"/><path d="M22 52q0-8 8-2l1 2Zm14 0q0-8 8-2l1 2Z" stroke="#493935" stroke-width="2"/></g>
  <circle cx="44" cy="33" r="3.4" fill="#251e1c"/><circle cx="45" cy="32" r="1" fill="white"/>
  <circle cx="58" cy="40" r="3.5" fill="#5c3030"/><path d="m46 41 11 6m-13-3 8 7" stroke="#644846" stroke-width="1.7"/>`);
const cheese = piece(`
  <ellipse cx="32" cy="51" rx="26" ry="5" fill="#754019" opacity=".2"/>
  <g stroke="#663913" stroke-width="2.6">
    <path fill="#e99425" d="M6 31 43 13l15 16v18q-7 7-14 6L6 44Z"/>
    <path fill="#ffcd4e" d="M6 28 44 34v20L6 45Z"/>
    <path fill="#ffe987" d="M6 28 38 11q14 4 20 18l-14 6Z"/>
  </g>
  <path d="m8 31 34 6" stroke="#fff2ae" stroke-width="2"/>
  <g fill="#bb6219"><circle cx="17" cy="39" r="3"/><circle cx="34" cy="43" r="4.7"/>
    <ellipse cx="51" cy="40" rx="2.8" ry="4.4"/><ellipse cx="28" cy="24" rx="4" ry="2.6"/>
    <ellipse cx="42" cy="27" rx="5" ry="3"/><ellipse cx="39" cy="18" rx="2.5" ry="1.7"/></g>`);
const hedge = piece(`
  <path d="M8 48q5-17 18-13Q18 48 8 48Zm30-19q-2-15 16-18-2 15-16 18Z" fill="#94b789"/>
  <path d="M15 11q16 0 13 14Q17 26 15 11Zm22 24q14 1 12 15-13-1-12-15Z" fill="#295847"/>
  <path d="m12 52 10-12m17-13 11-12" fill="none" stroke="#47735c" stroke-width="2.6"/>`);

export function mount({ root, t, play, signal, state, refresh }) {
  if (!state.walls) Object.assign(state, garden(0));
  let result = searchMaze(state), running = false, elapsed = 0, selected, stroke;
  const done = () => state.layer === result.steps;
  const find = selector => root.querySelector(selector);
  root.innerHTML = `
    <div class="maze-frame">
      <div class="maze-grid" role="group" aria-label="${t('迷宫', 'Maze')}">
        ${Array.from({length:size}, (_, i) => `<button type="button" data-cell="${i}" tabindex="${i === state.start ? 0 : -1}"></button>`).join('')}
        <svg viewBox="0 0 80 80" class="maze-trail" aria-hidden="true"><polyline fill="none" stroke="#e69a25" stroke-width="2.4" stroke-linejoin="round"/></svg>
      </div>
    </div>
    <div class="maze-status">
      ${mouse}<output></output>${cheese}
    </div>
    <div class="maze-controls">
      <div>
        <button type="button" class="primary" data-maze="run"></button>
        <button type="button" data-maze="step">${icon('step')}${t('单步', 'Step')}</button>
        <button type="button" data-maze="reset" aria-label="${t('回到起点', 'Rewind')}">${icon('reset')}</button>
      </div>
      <div>
        <button type="button" data-maze="next">${icon('pixels')}${t('换迷宫', 'New maze')}</button>
        <button type="button" data-maze="clear">${icon('clear')}${t('拆掉所有墙', 'Clear walls')}</button>
      </div>
    </div>`;
  const board = find('.maze-grid'), trail = find('polyline'), cells = [...board.querySelectorAll('button')];
  const run = find('[data-maze=run]'), step = find('[data-maze=step]'), status = find('output');
  const painted = [];
  function sync() {
    const solved = done() && result.path.length > 0;
    const n = state.layer;
    status.textContent = selected ? t('点空格放下', 'Pick a tile') :
      solved ? t(`最短 ${n} 步`, `Shortest · ${n} ${n === 1 ? 'step' : 'steps'}`) :
      done() ? t('走不通，拆堵墙！', 'No path!') :
      n ? t(`第 ${n} 步`, `Step ${n}`) : t('最少走几步？', 'How many steps?');
    const action = running ? t('暂停', 'Pause') : done() ? t('再找一次', 'Replay') : n ? t('继续', 'Resume') : t('找路', 'Go');
    if (run.textContent !== action) run.innerHTML = icon(running ? 'pause' : 'play') + action;
    step.disabled = running;
    board.classList.toggle('solved', solved);
    trail.setAttribute('points', solved ? result.path.map(i => `${10*col(i)+5},${10*row(i)+5}`).join(' ') : '');
    cells.forEach((button, i) => {
      const d = result.distances[i];
      const role = i === state.start ? 'start' : i === state.goal ? 'goal' : state.walls.has(i) ? 'wall' :
        d < 0 || d > n ? 'blank' : solved && result.path.includes(i) ? 'trail' : d === n && !solved ? 'front' : 'visited';
      const picked = role === selected;
      const key = role + d + picked;
      if (painted[i] === key) return;
      painted[i] = key;
      button.className = role + (picked ? ' picked' : '');
      button.innerHTML = role === 'start' ? mouse : role === 'goal' ? cheese :
        role === 'wall' ? hedge : role === 'blank' ? '' : `<span>${d}</span>`;
      const label = role === 'start' ? t('老鼠', 'Mouse') : role === 'goal' ? t('奶酪', 'Cheese') :
        role === 'wall' ? t('墙', 'Wall') : role === 'blank' ? t('空格', 'Open') :
        t(`${d} 步`, `Distance ${d}`) + (role === 'trail' ? t('，最短路', ', shortest path') : '');
      button.ariaLabel = t(`${row(i)+1} 行 ${col(i)+1} 列`, `Row ${row(i)+1}, column ${col(i)+1}`) + ' · ' + label;
      button.ariaPressed = String(role === 'wall' || picked);
    });
  }
  function advance() {
    selected = null;
    if (done()) state.layer = 0;
    state.layer++;
    if (done()) running = false;
    play(done() ? result.path.length ? 'win' : 'low' : 'click');
    sync();
  }
  function reset() {
    running = false;
    selected = null;
    state.layer = 0;
    result = searchMaze(state);
    play('feed');
    sync();
  }
  run.onclick = () => {
    running = !running;
    elapsed = 0;
    if (running) { advance(); refresh(); }
    else sync();
  };
  step.onclick = advance;
  find('[data-maze=reset]').onclick = reset;
  find('[data-maze=clear]').onclick = () => { state.walls.clear(); reset(); };
  find('[data-maze=next]').onclick = () => {
    Object.assign(state, garden((state.index + 1) % boards.length));
    reset();
  };

  function edit(i, tool) {
    if (i === state.start || i === state.goal) return;
    if (tool === 'start' || tool === 'goal') {
      if (state.walls.has(i)) return;
      state[tool] = i;
      selected = null;
    } else {
      if (state.walls.has(i) === tool) return;
      if (tool) state.walls.add(i);
      else state.walls.delete(i);
    }
    // After solving, make every change a live “what if?” comparison.
    const live = done();
    result = searchMaze(state);
    state.layer = live ? result.steps : 0;
    play('wood');
    sync();
  }
  function pick(i) {
    running = false;
    const piece = i === state.start ? 'start' : i === state.goal ? 'goal' : null;
    if (piece) {
      selected = selected === piece ? null : piece;
      play('toggle');
      sync();
    }
    const tool = piece || selected || !state.walls.has(i);
    edit(i, tool);
    return tool;
  }
  board.onpointerdown = event => {
    if (!event.isPrimary || event.button || stroke) return;
    const button = event.target.closest('button');
    if (!button) return;
    board.setPointerCapture(event.pointerId);
    stroke = { id: event.pointerId, tool: pick(+button.dataset.cell), x: event.clientX, y: event.clientY };
  };
  function drag(event) {
    if (stroke?.id !== event.pointerId) return;
    const rect = board.getBoundingClientRect();
    const dx = event.clientX - stroke.x, dy = event.clientY - stroke.y;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2 * side / rect.width));
    for (let j = 1; j <= count; j++) {
      const x = Math.floor((stroke.x + dx*j/count - rect.left) * side / rect.width);
      const y = Math.floor((stroke.y + dy*j/count - rect.top) * side / rect.height);
      if (x >= 0 && x < side && y >= 0 && y < side) edit(y * side + x, stroke.tool);
    }
    stroke.x = event.clientX;
    stroke.y = event.clientY;
  }
  board.onpointermove = drag;
  board.onpointerup = event => {
    drag(event);
    if (stroke?.id === event.pointerId) stroke = null;
  };
  board.onpointercancel = board.onlostpointercapture = event => {
    if (stroke?.id === event.pointerId) stroke = null;
  };
  board.onclick = event => {
    if (!event.detail && event.target.dataset.cell !== undefined) pick(+event.target.dataset.cell);
  };
  board.onfocusin = event => {
    for (const button of cells) button.tabIndex = event.target === button ? 0 : -1;
  };
  board.onkeydown = event => {
    if (event.key === 'Escape') { selected = null; sync(); return; }
    const delta = {ArrowRight: 1, ArrowDown: side, ArrowLeft: -1, ArrowUp: -side}[event.key];
    if (!delta) return;
    event.preventDefault();
    const i = +event.target.dataset.cell;
    if (neighbours(i).includes(i + delta)) cells[i + delta].focus({ preventScroll: true });
  };
  function pause() {
    stroke = null;
    running = false;
    sync();
  }
  window.addEventListener('blur', pause, {signal});
  sync();
  return {
    hint: t('点格子搭墙，点老鼠再点空格移动', 'Tap to build. Tap a piece, then a tile.'),
    parent: [
      t('老鼠站在起点，还没走，记作 0 步。点「单步」，先给上下左右能走到的格子写 1，再从所有的 1 出发，给还没写过的邻格写 2。每次只走一格，不能斜走，也不能穿墙。',
        'The mouse starts at distance 0. Tap Step. Mark its open neighbours 1. Next, mark the unvisited neighbours of all the 1s with 2. Each move goes one square up, down, left or right. No diagonals or walls.'),
      t('这叫广度优先搜索。每步代价相同，近的格子先找到，所以第一次碰到奶酪就是最少的步数。电脑记下每格是从哪里来的，倒着连回老鼠，就得到图上这条金色的最短路。最短路可能有好几条。',
        'This is breadth-first search. All moves cost the same, so searching in order of distance reaches the cheese in the fewest moves. The computer remembers which square led to each new square. Tracing back to the mouse gives the shortest path shown in gold. Others can tie.'),
      t('找完后，点格子加墙或拆墙，看看最短路怎样变。试着把老鼠围住。如果再也找不到新格子，还是没碰到奶酪，就说明它过不去。',
        'After a search, tap to add or remove walls and watch the route update. Try enclosing the mouse. If we run out of new squares before reaching the cheese, there is no route.'),
    ],
    pause,
    tick(dt) {
      if (!running) return false;
      elapsed += dt;
      if (elapsed >= .32) { elapsed -= .32; advance(); }
      return running;
    },
  };
}
