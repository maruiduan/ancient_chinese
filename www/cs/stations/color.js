import { icon } from '../icons.js';

// RGB triples, 8 bits/sample: W3C PNG §11.2.2 (colour type 2)
// https://www.w3.org/TR/png-3/#11IHDR
// sRGB channel order, ranges and examples: W3C CSS Color 4 §5
// https://www.w3.org/TR/css-color-4/#rgb-functions
// Original pixel drawings. Each cell is one independent 0xRRGGBB word.
const size = 11;
const inks = {
  '.': 0x243959, S: 0xffe198, w: 0xfff8e3, l: 0xbad0d8,
  R: 0xe94135, r: 0x972e30, o: 0xff8061, b: 0x26648a, c: 0x73ebff,
  a: 0x617b91, O: 0xff862b, Y: 0xffcf36,
  '~': 0x95d8d4, i: 0x333036, f: 0xdf632a, p: 0xffb597, g: 0x69a867,
};
const pictures = [
  [
    '.....R.....',
    '.S..oRr....',
    '...oRRRr...',
    '...wwbwl.S.',
    '...wbcbl...',
    '.S.wwbwl...',
    '..Rwwwwlr..',
    '.oRlllllrr.',
    '.Rr.aaa.rr.',
    '...OYYYO...',
    '....OYO....',
  ],
  [
    '~~~~~~~~~~~',
    '~f~~~~~~~f~',
    '~fO~~~~~Of~',
    '~fpOOOOOpf~',
    '~fOOOOOOOf~',
    'OfOiOOOiOfO',
    'wwwOOOOOwww',
    '~wwwOiOwww~',
    '~~wwwiwww~~',
    'gg~~www~~gg',
    'ggggggggggg',
  ],
  Array(size).fill('w'.repeat(size)),
];

export function picture(index) {
  if (!Number.isInteger(index) || !pictures[index]) throw new RangeError('Picture');
  return [...pictures[index].join('')].map(symbol => inks[symbol]);
}

export function channels(rgb) {
  if (!Number.isInteger(rgb) || rgb < 0 || rgb > 0xffffff) throw new RangeError('RGB');
  return [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
}

export function changeChannel(rgb, index, value) {
  if (!Number.isInteger(index) || index < 0 || index > 2 ||
      !Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('Channel');
  const bytes = channels(rgb);
  bytes[index] = value;
  return (bytes[0] << 16) | (bytes[1] << 8) | bytes[2];
}

// Interpolate between sampled cells to cover quick pen strokes on a touch screen.
export function line(from, to) {
  if (![from, to].every(n => Number.isInteger(n) && n >= 0 && n < size * size)) throw new RangeError('Cell');
  const x = from % size, y = Math.floor(from / size);
  const dx = to % size - x, dy = Math.floor(to / size) - y;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  const cells = [from];
  for (let i = 1; i <= steps; i++)
    cells.push(Math.round(y + dy * i / steps) * size + Math.round(x + dx * i / steps));
  return cells;
}

const css = rgb => '#' + rgb.toString(16).padStart(6, '0');
const tool = path => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
const pipette = tool('M3 18 14 7l3 3L6 21H3ZM12 5l7 7M15 7l4-4a2 2 0 0 1 3 3l-4 4M7 14h5');
const pencil = tool('m3 21 1-6L17 2l5 5L9 20zM14 5l5 5M4 15l5 5');
const undo = tool('M3 10h11q7 0 7 6t-7 6M9 4l-6 6 6 6');
const landscape = tool('M3 4h18v16H3zM3 17l5-5 3 3 4-5 6 7M9 8h.1');

export function mount({ root, t, play, signal, state: s }) {
  s.index ??= 0;
  s.books ??= pictures.map((_, i) => ({ pixels: picture(i), cell: [49, 60, 60][i], undo: [] }));
  s.paint ??= false;
  let book = s.books[s.index];
  const labels = [t('红', 'Red'), t('绿', 'Green'), t('蓝', 'Blue')];
  const pictureNames = [t('火箭', 'Rocket'), t('狐狸', 'Fox'), t('白纸', 'Paper')];

  root.innerHTML = `
    <div class="screen">
      <div class="mosaic" role="group"></div>
    </div>
    <div class="mixer">
      <div class="lights">
        ${labels.map((name, i) => `
          <button type="button" data-lamp="${i}" title="${name} · 0 / 255"></button>`).join(icon('plus'))}
        <b aria-hidden="true">=</b><div class="sample" role="img"></div>
      </div>
      <div class="faders">
        ${labels.map((name, i) => `
          <label>
            <b aria-hidden="true">${'RGB'[i]}</b>
            <input type="range" min="0" max="255" step="1" data-channel="${i}" aria-label="${name}">
            <span class="level"></span><span class="bits"></span>
          </label>`).join('')}
      </div>
      <div class="palette">
        <div class="choices" role="group" aria-label="${t('工具', 'Tools')}">
          <button type="button" data-pick>${pipette}${t('取色', 'Pick')}</button>
          <button type="button" data-paint>${pencil}${t('涂色', 'Paint')}</button>
        </div>
        <button type="button" data-undo title="${t('撤回', 'Undo')}" aria-label="${t('撤回', 'Undo')}">${undo}</button>
        <button type="button" data-restore title="${t('恢复原图', 'Restore original')}" aria-label="${t('恢复原图', 'Restore original')}">${icon('reset')}</button>
        <button type="button" data-next>${landscape}${t('换图', 'Next')}</button>
      </div>
    </div>`;

  const $ = selector => root.querySelector(selector);
  const grid = $('.mosaic'), sample = $('.sample'), back = $('[data-undo]');
  const lamps = [...root.querySelectorAll('[data-lamp]')];
  const faders = [...root.querySelectorAll('input')];
  const cells = book.pixels.map((_, i) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.dataset.pixel = i;
    tile.tabIndex = -1;
    grid.append(tile);
    return tile;
  });

  function showCell(i) {
    const row = Math.floor(i / size) + 1, col = i % size + 1;
    cells[i].style.backgroundColor = css(book.pixels[i]);
    cells[i].ariaLabel = t(`第 ${row} 行，第 ${col} 列`, `Row ${row}, column ${col}`) +
      ' · RGB ' + channels(book.pixels[i]).join(', ');
  }
  function inspect() {
    const rgb = book.pixels[book.cell];
    const bytes = channels(rgb);
    sample.style.backgroundColor = css(rgb);
    sample.ariaLabel = 'RGB ' + bytes.join(', ');
    bytes.forEach((byte, i) => {
      const input = faders[i];
      input.value = byte;
      input.nextElementSibling.textContent = byte;
      input.parentNode.lastElementChild.textContent = byte.toString(2).padStart(8, '0');
      lamps[i].style.backgroundColor = css(changeChannel(0, i, byte));
      lamps[i].ariaLabel = labels[i] + ' ' + byte + ' → ' + (byte ? 0 : 255);
    });
    back.disabled = !book.undo.length;
  }
  function toolMode(paint) {
    s.paint = paint;
    $('[data-pick]').ariaPressed = String(!paint);
    $('[data-paint]').ariaPressed = String(paint);
  }
  function showImage() {
    grid.ariaLabel = pictureNames[s.index];
    cells.forEach((el, i) => {
      showCell(i);
      el.tabIndex = i === book.cell ? 0 : -1;
      el.ariaPressed = String(i === book.cell);
    });
    inspect();
  }
  function save() {
    book.undo.push({ pixels: book.pixels.slice(), cell: book.cell });
    if (book.undo.length > 60) book.undo.shift();
  }

  // Snapshot once per slider gesture. Undo takes the whole adjustment back.
  let adjusting = false;
  function setLevel(i, value) {
    const rgb = changeChannel(book.pixels[book.cell], i, value);
    if (rgb === book.pixels[book.cell]) return;
    if (!adjusting) save();
    book.pixels[book.cell] = rgb;
    showCell(book.cell);
    inspect();
  }
  faders.forEach((input, i) => {
    input.oninput = () => {
      setLevel(i, input.valueAsNumber);
      adjusting = true;
    };
    input.onchange = () => { adjusting = false; play('click'); };
    input.onblur = () => { adjusting = false; };
    lamps[i].onclick = () => {
      setLevel(i, input.valueAsNumber ? 0 : 255);
      play('toggle');
    };
  });

  let stroke;
  function choose(i, paint) {
    const color = book.pixels[book.cell];
    if (paint && color !== book.pixels[i]) {
      if (!stroke?.saved) save();
      if (stroke) stroke.saved = true;
      book.pixels[i] = color;
      showCell(i);
    }
    cells[book.cell].ariaPressed = 'false';
    cells[book.cell].tabIndex = -1;
    book.cell = i;
    cells[i].ariaPressed = 'true';
    cells[i].tabIndex = 0;
  }
  function visit(i) {
    if (s.paint && stroke) {
      for (const cell of line(book.cell, i)) choose(cell, true);
    } else choose(i, s.paint);
    inspect();
  }
  function drag(e) {
    if (!stroke || stroke.id !== e.pointerId) return;
    const r = grid.getBoundingClientRect();
    const col = Math.floor((e.clientX - r.left) * size / r.width);
    const row = Math.floor((e.clientY - r.top) * size / r.height);
    if (col >= 0 && row >= 0 && col < size && row < size && row * size + col !== book.cell)
      visit(row * size + col);
  }
  function pause() {
    adjusting = false;
    if (stroke && grid.hasPointerCapture(stroke.id)) grid.releasePointerCapture(stroke.id);
    stroke = null;
  }
  grid.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || stroke || !e.target.matches('button')) return;
    grid.setPointerCapture(e.pointerId);
    // Do not interpolate from the old selection to the start of a new stroke.
    stroke = { id: e.pointerId };
    choose(Number(e.target.dataset.pixel), s.paint);
    inspect();
    play('click');
  };
  grid.onpointermove = drag;
  grid.onpointerup = e => {
    if (e.pointerId !== stroke?.id) return;
    drag(e);
    pause();
  };
  grid.onpointercancel = grid.onlostpointercapture = e => {
    if (e.pointerId === stroke?.id) pause();
  };
  window.addEventListener('blur', pause, { signal });
  grid.onclick = e => {
    if (e.detail || !e.target.matches('button')) return;
    visit(Number(e.target.dataset.pixel));
    play('click');
  };
  grid.onkeydown = e => {
    const index = Number(e.target.dataset.pixel);
    const dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const dy = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!dx && !dy) return;
    e.preventDefault();
    if (dx && (index % size + dx < 0 || index % size + dx >= size)) return;
    const cell = index + (dx || dy * size);
    if (!cells[cell]) return;
    cells[cell].focus({ preventScroll: true });
    if (!s.paint) visit(cell);
  };
  $('[data-pick]').onclick = () => { toolMode(false); play('click'); };
  $('[data-paint]').onclick = () => { toolMode(true); play('click'); };
  back.onclick = () => {
    Object.assign(book, book.undo.pop());
    showImage();
    play('click');
  };
  $('[data-restore]').onclick = () => {
    save();
    book.pixels = picture(s.index);
    showImage();
    play('click');
  };
  $('[data-next]').onclick = () => {
    s.index = (s.index + 1) % pictures.length;
    book = s.books[s.index];
    toolMode(false);
    showImage();
    play('click');
  };
  toolMode(s.paint);
  showImage();
  return {
    pause,
    hint: t('点一格，再点红、绿、蓝三盏灯', 'Pick a pixel. Tap the RGB lights.'),
    parent: [
      t('试试点三盏圆灯。先让它们都变黑，再把红灯和绿灯开到 255，方块里会出现黄色。再开蓝灯呢？屏幕把三种光加在一起，和调颜料的结果不同。',
        'Tap each round light until all three are dark. Turn red and green up to 255. The square turns yellow. What happens when you add blue? Combining light on a screen gives different results from mixing paints.'),
      t('这里每个像素存三个数，依次是红、绿、蓝。每个数用 8 位二进制表示，从 00000000 到 11111111，也就是 0 到 255。三组数共有 256 × 256 × 256 种组合。屏幕上的亮度和这些数并不成正比。',
        'Each pixel here stores three numbers in red, green, blue order. Each takes eight bits, from 00000000 to 11111111, or 0 to 255. That gives 256 × 256 × 256 combinations. The amount of light on screen is not directly proportional to the numbers.'),
      t('用取色笔选一个像素，再用涂色笔划过几个格子，看看哪些数字被复制了。这幅小图有 11 × 11 个像素，只算未压缩的红、绿、蓝数据，共 363 字节。',
        'Pick a pixel, switch to Paint and sweep across a few squares. Which numbers got copied? For this 11 × 11 picture the uncompressed RGB data alone takes 363 bytes.'),
    ],
  };
}
