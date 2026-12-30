import { t, button, choices, el, icon, range, row, span, reduced } from '../ui.js';
import { clamp, ease, mix, divisors, factorPairs, isPrime, paritySum, squareGnomons, triangularNumber } from '../math-core.js';
import { blockStyle, numberParts, stripeColors, tile, numberBadge } from '../number-blocks.js';
import { sound } from '../sound.js';
import { dot, label, line, rect, ink, jade, paper, rule, soft } from '../draw.js';

function term(n, node = span(String(n))) {
  node.classList.add('number-term');
  const colors = stripeColors(n);
  const stripe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  stripe.setAttribute('aria-hidden', 'true');
  stripe.setAttribute('viewBox', '0 0 ' + colors.length + ' 1');
  stripe.setAttribute('preserveAspectRatio', 'none');
  colors.forEach((color, i) => {
    const band = document.createElementNS(stripe.namespaceURI, 'rect');
    for (const [key,value] of Object.entries({ x:i, width:1, height:1, fill:color })) band.setAttribute(key,value);
    stripe.append(band);
  });
  node.append(stripe);
  return node;
}

function addition(parts) {
  const terms = span('');
  parts.forEach((n, i) => {
    if (i) terms.append(' + ');
    terms.append(term(n));
  });
  return terms;
}

function blockCount(id, title, max, value, change) {
  const control = range(id, title, 1, max, value, n => {
    term(n, output);
    change(n);
  });
  const output = term(value, control.querySelector('output'));
  return control;
}

// A board position is the top left of a cell, in tile units. Keep a snapshot
// of the last painted frame so a second drag can interrupt the first slide.
function board(stage) {
  const slide = .36;
  let layout, elapsed, from, painted = new Map();
  stage.draw2D((ctx, w, h, dt) => {
    const { cols, rows, pieces, guides, badges, handle, detail, onFrame, duration } = layout;
    const pad = handle ? 56 : guides ? 40 : 16;
    // Move the horizontal ruler below figures which have a badge above them.
    const bottomPad = guides && badges ? 34 : 8;
    const size = Math.min((w - 2*pad) / cols, (h - 34 - bottomPad) / rows, 124);
    const left = (w - cols * size) / 2, top = (h - rows * size + 34 - bottomPad) / 2;
    elapsed += dt;
    const settled = elapsed >= duration;
    onFrame?.(elapsed);
    if (settled && guides) {
      const right = left + guides.width * size, bottom = top + rows * size;
      const ruler = badges ? bottom + 9 : top - 9;
      line(ctx, left, ruler, right, ruler, rule, 1.5);
      line(ctx, left - 9, top, left - 9, bottom, rule, 1.5);
      for (const x of [left, right]) line(ctx, x, ruler - 3, x, ruler + 3, soft);
      for (const y of [top, bottom]) line(ctx, left - 12, y, left - 6, y, soft);
      label(ctx, guides.cols, (left + right)/2, ruler + (badges ? 14 : -14), soft);
      label(ctx, guides.rows, left - 26, (top + bottom)/2, soft);
    }
    if (settled) detail?.(ctx, left, top, size);
    const next = new Map();
    for (const piece of pieces) {
      const x = left + piece.x * size, y = top + piece.y * size;
      const t = clamp((elapsed-(piece.delay||0))/slide,0,1);
      const progress = ease(Math.min(1,t*1.3));
      const bounce = t > .73 && t < 1 ? Math.sin(Math.PI*(t-.73)/.27) : 0;
      const start = from.get(piece.id) || {
        x: x + (piece.copy ? size*1.5 : 0), y: y - size*(piece.copy ? 1.5 : .45), size, alpha: 0,
      };
      const pos = {
        x: mix(start.x, x, progress), y: mix(start.y, y, progress),
        size: mix(start.size, size, progress), alpha: mix(start.alpha, 1, progress),
      };
      if (t > 0 && t < 1) {
        pos.y -= Math.min(19,size*.21)*Math.sin(progress*Math.PI) + size*.049*bounce;
        pos.x -= size*.018*bounce;
        pos.size *= 1+.036*bounce;
      }
      next.set(piece.id, pos);
      ctx.globalAlpha = pos.alpha;
      tile(ctx, pos.x, pos.y, pos.size, piece, settled);
    }
    ctx.globalAlpha = 1;
    painted = next;
    if (settled && badges) {
      for (const { n, x, y } of badges) numberBadge(ctx, left + x*size, top + y*size - 17, n, size);
    }
    if (handle) {
      const x = Math.max(...Array.from(painted.values(), p => p.x + p.size)) + 30;
      const y = top + (layout.handleY ?? rows/2) * size;
      line(ctx, x - 30, y, x - 19, y, jade, 2);
      dot(ctx,x,y+4,22,'#51381336');
      dot(ctx,x,y,22,jade,'#924f21',1.4);
      dot(ctx,x,y,20,null,'#f6ce7d',2.5);
      dot(ctx,x-9,y-12,2,'#fff6b9');
      for (const dx of [-5, 0, 5]) line(ctx, x + dx, y - 7, x + dx, y + 7, paper, 2);
    }
    if (settled) stage.canvas.setAttribute('aria-busy', 'false');
    return !settled;
  });
  return next => {
    if (layout) sound.wood();
    from = next.replay ? new Map() : painted;
    elapsed = layout && !reduced() ? 0 : Infinity;
    layout = next;
    layout.duration = slide + Math.max(...next.pieces.map(p => p.delay || 0));
    stage.canvas.setAttribute('aria-busy', 'true');
    stage.invalidate();
  };
}

function emptyCell(ctx, x, y, size) {
  ctx.setLineDash([4, 4]);
  rect(ctx, x + size*.06, y + size*.06, size*.88, size*.88, size*.12, '#f5ecda60', '#bfae91', 1.4);
  ctx.setLineDash([]);
}

// A ten stands in two columns of five, leaving room for a readable face
// even on the narrow board. The units keep their own familiar silhouette.
const stackRows = [0, 1, 2, 3, 2, 5, 3, 7, 4, 3, 5];
// Zero rows selects the tens-and-units view, outside the factor cycle.
const initialRows = n => stackRows[n] ?? 0;

function placeValue(parts) {
  const rows = Math.max(...parts.map(n => stackRows[n]));
  const pieces = [], badges = [];
  let cols = 0;
  for (const n of parts) {
    const height = stackRows[n], width = n / height, y = rows - height;
    if (cols) cols += .44;
    badges.push({ n, x: cols + width/2, y });
    for (let i = 0; i < n; i++) {
      pieces.push({ id: pieces.length, style: blockStyle(n, i), head: i === Math.floor((width-1)/2),
        x: cols + i % width, y: y + Math.floor(i/width) });
    }
    cols += width;
  }
  return { cols, rows, pieces, badges, handle: true, handleY: rows - stackRows[parts.at(-1)]/2 };
}

export function rectangles({ stage, state, controls, read, hint, insight }) {
  insight(t('试试把方块排成整齐的矩形，行数就是一个因数。', 'Make a rectangle with no gaps and the row count is a factor.'),
    t('这样分点心，每个人都能拿到一样多！', 'Use factors to share snacks equally!'));
  state.n ??= 12;
  const arrange = board(stage);
  const factors = el('p', 'factor-list');
  factors.setAttribute('aria-live', 'polite');
  const pairs = row();
  pairs.classList.add('factor-pairs');
  const presets = row();
  presets.classList.add('block-presets');
  const count = blockCount('block-count', t('方块数', 'Blocks'), 36, state.n, select);
  const input = count.querySelector('input');
  const build = button('build-number', '', () => show(initialRows(state.n)));
  for (const n of [7, 12, 16, 24]) {
    const ways = factorPairs(n).length;
    const name = n === 7 ? t('质数', 'Prime') : n === 16 ? t('正方形', 'Square') : t(ways + ' 种拼法', ways + ' ways');
    const preset = button('blocks-' + n, String(n), () => {
      input.value = n;
      input.dispatchEvent(new Event('input'));
    });
    preset.append(el('small', '', name));
    presets.append(preset);
  }
  const actions = row(button('next-shape', t('换个形状', 'Next Shape'), next, 'primary', 'drag'),
    ...[2, 3].map(n => button('try-' + n, t('试试排 ' + n + ' 行', 'Try ' + n + ' rows'), () => show(n))));
  actions.classList.add('block-actions');
  controls.append(el('div', 'block-selector row', count, build), presets, actions, factors, pairs);

  let options;
  function select(n, rows) {
    state.n = n;
    options = factorPairs(n);
    const prime = isPrime(n);
    const type = n === 1 ? t('（既不是质数，也不是合数）', ' (neither prime nor composite)') :
      prime ? t('（质数）', ' (prime)') : t('（合数）', ' (composite)');
    factors.replaceChildren(t(n + ' 的因数 · ', 'Factors of ' + n + ' · '), divisors(n).join(', '),
      span(type, n === 1 ? '' : prime ? 'red' : 'green'));
    build.replaceChildren(icon('box'), n > 10 ? t('十和个', 'Tens') : t('原形', 'Stack'));
    actions.querySelector('#next-shape').disabled = n === 1;
    for (const r of [2, 3]) actions.querySelector('#try-' + r).disabled = n < r;
    for (const b of presets.children) b.setAttribute('aria-pressed', b.id === 'blocks-' + n);
    pairs.replaceChildren(...options.map(([r, c]) => button('rows-' + r, r + ' × ' + c, () => show(r))));
    show(rows ?? initialRows(n));
  }
  function next() {
    const i = options.findIndex(([rows]) => rows === state.rows);
    const compact = Math.floor((options.length - 1) / 2);
    show(options[state.rows === 0 ? compact : (i + 1) % options.length][0]);
  }
  function show(rows) {
    state.rows = rows;
    const n = state.n;
    build.setAttribute('aria-pressed', rows === initialRows(n));
    Array.from(pairs.children).forEach((b, i) => b.setAttribute('aria-pressed', options[i][0] === rows));
    if (!rows) {
      const parts = numberParts(n);
      read(addition(parts), '=', span(String(n)));
      hint(t('拖把手拼矩形', 'Drag to reshape'), 'drag');
      arrange(placeValue(parts));
      return;
    }
    const cols = Math.floor(n / rows), extra = n % rows;
    const bar = rows === 1 || cols === 1;
    // Read 3 × 4 as three fours. For a row longer than ten, group down
    // columns instead. Small numbers and incomplete grids keep their colours.
    const grouped = n > 10 && !bar && !extra;
    const byRow = cols <= 10;
    const unit = byRow ? cols : rows;
    if (grouped) {
      read(byRow ? span(String(rows)) : term(rows), '×', byRow ? term(cols) : span(String(cols)), '=', span(String(n)));
    } else {
      read(span(rows + ' × ' + cols, 'green'), ...(extra ? [span('+ ' + extra, 'red')] : []), '=', span(String(n)));
    }
    if (n === 1) {
      hint(t('一个正方形', 'One square'), 'box');
    } else if (isPrime(n)) {
      hint(span(t('质数 · 只有直线', 'Prime · Straight bars only'), 'prime-badge'), 'box');
    } else if (extra) {
      hint(t('剩 ' + extra + ' 块', extra + ' left over'), 'split');
    } else if (grouped) {
      hint(t(n/unit + ' 组，每组 ' + unit + ' 块', n/unit + ' groups of ' + unit), 'drag');
    } else {
      hint(t('拖把手换形状', 'Drag to reshape'), 'drag');
    }
    // A little extra paper separates repeated groups and complete tens.
    const gap = i => grouped ? i*.11 : bar && !extra ? Math.floor(i/10)*.38 : 0;
    const dx = x => x + (bar || !byRow ? gap(x) : 0);
    const dy = y => y + (bar || byRow ? gap(y) : 0);
    const width = dx(cols-1) + 1, height = dy(rows-1) + 1;
    const pieces = Array.from({ length: n }, (_, i) => {
      const lonely = i >= n - extra;
      const x = i % cols, y = Math.floor(i / cols);
      const offset = byRow ? x : y;
      const style = grouped ? blockStyle(unit, offset) : blockStyle(n, i);
      let head = i === (n === 9 && cols === 3 ? 1 : 0);
      if (bar && !extra) head = i % 10 === 0;
      if (grouped && n/unit <= 6) head = offset === 0;
      return { id: i, number: n > 1 && i + 1, style, head, lonely,
        x: lonely ? cols + .13 : dx(x), y: lonely ? rows - 1 - (i - n + extra) : dy(y),
        delay: lonely ? .22 : 0 };
    });
    arrange({ cols: width + (extra ? 1.13 : 0), rows: height, pieces, handle: n > 1,
      guides: n > 1 && { cols, rows, width }, badges: [{ n, x: width/2, y: 0 }],
      detail(ctx, x, y, s) {
        if (extra) for (let i = 0; i < rows - extra; i++) emptyCell(ctx, x + (cols+.13)*s, y + i*s, s);
      },
    });
  }

  // A broad drag surface lets small hands pull the handle from anywhere on
  // the board. One detent per factor keeps even long, thin bars reachable.
  let origin, index, initial;
  stage.drag(x => {
    origin = x;
    initial = state.rows;
    index = options.findIndex(([rows]) => rows >= state.rows);
    if (!state.rows) index = Math.floor(options.length / 2);
    if (index < 0) index = options.length - 1;
  }, x => {
    const step = Math.min(60, stage.width / (options.length + 1));
    const delta = Math.round((x - origin) / step);
    const i = clamp(index - delta, 0, options.length - 1);
    const rows = delta ? options[i][0] : initial;
    if (state.rows !== rows) show(rows);
  });
  select(state.n, state.rows);
}

const parity = n => n % 2 ? t('奇', 'Odd') : t('偶', 'Even');

export function pairUp({ stage, state, controls, read, hint, insight }) {
  insight(t('两个奇数各多一块，凑在一起刚好成一对！', 'Two odd numbers each have a spare block that can make a new pair!'),
    t('排舞时，也能这样看看每个人有没有舞伴。', 'Try it to see if everyone has a dance partner.'));
  state.a ??= 5;
  state.b ??= 3;
  state.single ??= false;
  state.joined ??= false;
  const arrange = board(stage);
  const mode = choices('numbers', [t('只看 A', 'Just A'), t('A 和 B', 'A and B')], state.single ? 0 : 1, i => {
    state.single = i === 0;
    state.joined = false;
    setup();
  });
  const presets = row(...[[5, 3], [5, 4], [6, 4]].map(([a, b], i) =>
    button('friends-' + i, parity(a) + ' + ' + parity(b), () => {
      state.a = a;
      state.b = b;
      state.joined = false;
      setup();
    })));
  presets.classList.add('parity-presets');
  const combine = button('combine', '', () => {
    state.joined = !state.joined;
    update();
  }, 'primary action');

  stage.drag(() => {}, () => {}, cancelled => {
    if (!cancelled && !state.single) combine.click();
  });
  function setup() {
    stage.canvas.classList.toggle('interactive', !state.single);
    const sliders = (state.single ? ['a'] : ['a', 'b']).map(key =>
      blockCount('count-' + key, key.toUpperCase(), 15, state[key], n => {
        state[key] = n;
        update();
      }));
    controls.replaceChildren(mode, ...sliders);
    if (!state.single) controls.append(presets, combine);
    update();
  }

  function update() {
    const { a, single, joined } = state, b = single ? 0 : state.b;
    const { sum, pairs, leftover, formedPair } = paritySum(a, b);
    const counts = [term(a)];
    let rule = parity(a);
    if (single) {
      counts.push('=', span(pairs + ' × 2'));
      if (leftover) counts.push(span('+ 1', 'red'));
      hint(leftover ? t('多了一个小尾巴，是奇数', 'One spare block means odd') :
        t('每块都有朋友，是偶数', 'Everyone has a partner. That’s even!'), 'box');
    } else {
      counts.push('+', term(b));
      rule += ' + ' + parity(b);
      if (joined) {
        counts.push('=', span(String(sum)));
        rule += ' = ' + parity(sum);
        hint(formedPair ? t('新的一对！', 'A new pair!') :
          leftover ? t('多出一块', 'One spare block') :
            t('每一块都有朋友！', 'Every block has a partner!'), 'box');
      } else {
        hint(t('点一下合体', 'Tap to pair up'));
      }
      combine.setAttribute('aria-pressed', joined);
      combine.replaceChildren(icon(joined ? 'back' : 'split'), joined ?
        t('再分开看看', 'Separate A and B') : t('合体相加', 'Combine A + B'));
    }
    read(...counts, el('small', 'parity-rule', rule));

    // Intact pairs always travel together. The two tails travel last, taking
    // opposite seats in the same row. Wrap taller stacks into short columns.
    const totalRows = pairs + leftover;
    const columns = joined ? Math.ceil(totalRows / 5) : single ? 1 : 2;
    const depth = joined ? Math.ceil(totalRows / columns) : Math.ceil(Math.max(a, b) / 2);
    const stride = joined ? 2.45 : 3.45;
    const cols = (columns-1)*stride + 2;
    const pieces = [], empty = [], badges = joined ? [{ n: sum, x: cols/2, y: 0 }] : [];
    let newPair;
    for (const [group, count] of [a, b].entries()) {
      if (!count) continue;
      if (!joined) badges.push({ n: count, x: group*stride + 1 + (count % 2)*(.5-group),
        y: (depth-Math.ceil(count/2))*1.14 });
      for (let i = 0; i < count; i++) {
        const tail = i === count - 1 && count % 2 === 1;
        let seat = Math.floor(i/2), col = group;
        if (joined) {
          seat = tail ? totalRows - 1 : seat + (group ? Math.floor(a/2) : 0);
          col = Math.floor(seat / depth);
          seat %= depth;
        }
        const side = tail ? (joined ? group : 1 - group) : i % 2;
        const x = col * stride, y = (depth - seat - 1) * 1.14;
        const lonely = tail && !(joined && formedPair);
        if (lonely) empty.push([x + 1 - side, y]);
        if (tail && !lonely) newPair = [x, y];
        // Build from the feet up. Keep the same face on the same tile as it
        // travels, including the last two odd tiles that meet in the middle.
        const head = i === count - 1 - (count % 2 ? 0 : group);
        const style = blockStyle(count, count === 7 || count === 9 ? count - 1 - i : i);
        pieces.push({ id: group * 15 + i, style, head, look: group ? -1 : 1, x: x + side, y,
          lonely, meeting: tail && joined && formedPair, delay: joined && tail ? .32 : 0 });
      }
    }
    arrange({ cols, rows: (depth - 1)*1.14 + 1, pieces, badges,
      detail(ctx, left, top, s) {
        for (const [x, y] of empty) emptyCell(ctx, left + x*s, top + y*s, s);
        if (newPair) {
          const [x, y] = newPair;
          rect(ctx, left + x*s - 3, top + y*s - 3, 2*s + 6, s + 6, s*.18, '#dbeadf', jade, 2);
        }
      },
    });
  }
  setup();
}

export function figurate({ stage, state, controls, read, hint, insight }) {

  state.stairs ??= false;
  state.square ??= 4;
  state.triangle ??= 4;
  state.mirror ??= false;
  const arrange = board(stage);
  const shapes = choices('shape', [t('平方数 · L 形拐角', 'Square L-layers'), t('三角形数台阶', 'Triangle stairs')],
    Number(state.stairs), i => {
      state.stairs = i === 1;
      setup();
    });
  stage.canvas.classList.add('tap');
  stage.canvas.addEventListener('click', () => controls.querySelector('.action').click());
  function setup() {
    if (state.stairs) {
      insight(t('两座一样的楼梯倒过来拼，正好是个长方形！', 'Flip one staircase over to make a rectangle with its twin!'),
        t('数完长方形，再分一半，就知道一座楼梯有多少块了。', 'Count the rectangle and take half to find the blocks in one staircase.'));
    } else {
      insight(t('给正方形添一圈拐角，每次都多一个奇数。', 'Each new corner adds an odd number of blocks to the square.'),
        t('来算算把方形花园铺大一圈要用多少块砖吧！', 'Find how many tiles you need to grow a square garden!'));
    }
    const key = state.stairs ? 'triangle' : 'square';
    const slider = range('shape-size', state.stairs ? t('台阶数', 'Steps') : t('边长', 'Side'),
      1, state.stairs ? 7 : 6, state[key], k => {
        state[key] = k;
        update();
      });
    controls.replaceChildren(shapes, slider);
    if (state.stairs) {
      controls.append(button('mirror', '', () => {
        state.mirror = !state.mirror;
        update();
      }, 'action primary'));
    } else {
      controls.append(button('animate-layers', t('一层层叠上去', 'Animate Layers'), () => squares(true),
        'action primary', 'layers'));
    }
    update();
  }

  function squares(replay = false) {
    const k = state.square, layers = squareGnomons(k), pieces = [];
    // Walk down the new right edge, then back along the bottom. The corner
    // belongs to both arms but is counted only once.
    layers.forEach((count, layer) => {
      for (let i = 0; i < count; i++) {
        const style = count === 11 ? blockStyle(10) : blockStyle(count, i);
        pieces.push({ id: pieces.length, style, head: layer === 0, delay: replay ? layer * .65 : 0,
          x: Math.min(layer, 2*layer - i), y: Math.min(layer, i) });
      }
    });
    let shown = 0;
    function reveal(n) {
      if (n === shown) return;
      if (replay) sound.wood();
      shown = n;
      read(addition(layers.slice(0, n)), '=', span(n + '²', 'green'), '=', span(String(n*n)));
      hint(n === 1 ? t('从一块小方块开始', 'Start with a single block') :
        t('添 ' + layers[n-1] + ' 块', 'Add ' + layers[n-1] + ' blocks'), 'layers');
    }
    if (!replay) reveal(k);
    arrange({ cols: k, rows: k, pieces, guides: { cols: k, rows: k, width: k }, replay,
      onFrame(time) { if (replay) reveal(Math.min(k, 1 + Math.floor(time / .65))); },
    });
  }

  function update() {
    if (!state.stairs) return squares();
    const k = state.triangle, n = triangularNumber(k), mirror = state.mirror;
    const rows = Array.from({ length: k }, (_, i) => i + 1);
    const pieces = [];
    for (const count of rows) {
      for (let x = 0; x < count; x++) {
        const y = count - 1;
        pieces.push({ id: pieces.length, x, y, style: blockStyle(count, x), head: x === y });
      }
    }
    if (mirror) {
      // A half-turn about the centre of a (k + 1) by k grid fills exactly
      // the cells to the right of the original staircase.
      pieces.push(...pieces.map(({ id, x, y, style }) => ({
        id: 28 + id, x: k - x, y: k - 1 - y, style, copy: true, delay: .14,
      })));
      read(span(String(n), 'green'), '+', span(String(n), 'gold'), '=', span(k + ' × ' + (k + 1)));
      hint(t('一半是 ', 'One half is ') + k + ' × ' + (k + 1) + ' ÷ 2 = ' + n, 'split');
    } else {
      read(addition(rows), '=', span(String(n), 'green'));
      hint(t('每往下一层，就多一块', 'Each step down adds one more block'), 'layers');
    }
    const action = controls.querySelector('#mirror');
    action.setAttribute('aria-pressed', mirror);
    action.replaceChildren(icon(mirror ? 'back' : 'split'), mirror ?
      t('拿走另一半', 'Remove copy') : t('倒扣再拼一个', 'Mirror Copy'));
    const cols = mirror ? k + 1 : k;
    arrange({ cols, rows: k, pieces, guides: { cols, rows: k, width: cols } });
  }
  setup();
}
