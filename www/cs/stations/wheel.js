import { icon } from '../icons.js';

// Suetonius, Life of Julius Caesar 56.6 (letter substitution):
// https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Suetonius/12Caesars/Julius*.html#56
// Modern 26-letter classroom version: https://cs50.harvard.edu/x/2024/psets/2/caesar/
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const sector = 360 / letters.length;
const wrap = n => (n % 26 + 26) % 26;

export function shiftWord(word, shift) {
  if (typeof word !== 'string' || !/^[A-Z]+$/.test(word) ||
      !Number.isInteger(shift) || shift < 0 || shift > 25) throw RangeError('Expected A–Z and a shift of 0–25');
  return [...word].map(letter => letters[wrap(letters.indexOf(letter) + shift)]).join('');
}

// Clockwise indexing starts at twelve o'clock. Moving the inner ring one
// notch anticlockwise brings the next letter under each fixed outer letter.
export function dialPosition(x, y) {
  return wrap(Math.atan2(x, -y) * 26 / (2 * Math.PI));
}

export function turn(start, from, to) {
  return wrap(start + Math.round(from - to));
}

function ring(radius, name) {
  return [...letters].map((letter, i) => {
    const a = i * sector;
    return `<g transform="rotate(${a})">
      <path d="M0 ${-radius - 27}v54" transform="rotate(${sector / 2})"/>
      <text transform="translate(0 ${-radius}) rotate(${-a})" y="10" class="${name}">${letter}</text>
    </g>`;
  }).join('');
}

function instrument() {
  return `<svg class="dial" viewBox="-320 -320 640 640" aria-hidden="true">
    <circle r="309" cy="6" fill="#644128"/>
    <circle r="308" fill="#9c6034" stroke="#653e23" stroke-width="3"/>
    <circle r="304" fill="none" stroke="#c68850" stroke-width="3"/>
    <circle r="296" fill="#ecc681" stroke="#5e3d23" stroke-width="3"/>
    <circle r="291" fill="none" stroke="#966239" stroke-width="5" stroke-dasharray="1.4 4.46"/>
    <circle r="285" fill="#fff4d5" stroke="#80502e" stroke-width="3"/>
    <circle r="228" fill="#ab793f" stroke="#735231" stroke-width="3"/>
    <circle r="222" fill="#244f4b" stroke="#ffdc97" stroke-width="3"/>
    <circle r="163" fill="#e9bb72" stroke="#133935" stroke-width="3"/>
    <circle r="158" fill="#f7e9c6" stroke="#876336" stroke-width="2"/>
    <circle r="151" fill="none" stroke="#bc975c" stroke-width="2" stroke-dasharray="2 5"/>
    <g class="selector" stroke="#8e371d" stroke-width="3" stroke-linejoin="round">
      <path d="M-34-284Q0-289 34-284L20-164 0-147 -20-164Z" fill="#ffcf69"/>
      <path d="M-27-225Q0-229 27-225L20-164 0-147 -20-164Z" fill="#9b3325"/>
      <path d="M-11-230H11L0-220Z" fill="#fff4d5"/>
    </g>
    <g stroke="#ad905f" fill="#3d2e22">${ring(257, 'outer')}</g>
    <g stroke="#80a79a" fill="#fffbed">${ring(193, 'inner')}</g>
    ${[45,135,225,315].map(angle => `<g transform="rotate(${angle}) translate(0 -136)" stroke="#8d6332">
      <circle r="8" fill="#e0ae60" stroke-width="2"/>
      <path d="M-6 0H6" stroke-width="3"/>
    </g>`).join('')}
    <g transform="translate(0 -91)" stroke-linejoin="round" stroke="#86562c" stroke-width="3">
      <rect x="-37" y="-24" width="74" height="48" rx="5" fill="#e4b97b"/>
      <path d="M-36 22 0-7 36 22Z" fill="#f8dbab"/>
      <path d="M-36-22 0 9 36-22Z" fill="#fff9e9"/>
      <circle r="10" cy="6" fill="#ac402d" stroke="#802c20"/>
      <path d="M-5 5Q-4 0 1 1" fill="none" stroke="#f19664"/>
    </g>
    <g class="pair">
      <rect x="-112" y="-41" width="75" height="83" rx="11" fill="#fff9e9" stroke="#b69864" stroke-width="3"/>
      <rect x="37" y="-41" width="75" height="83" rx="11" fill="#244f4b" stroke="#163d38" stroke-width="3"/>
      <path d="M-21 0H20M5-15 20 0 5 15" stroke="#9b3325" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="-74" y="22" fill="#3d2e22"></text><text x="74" y="22" fill="#fffbed"></text>
    </g>
    <g stroke="#8f5729" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-70 86A112 112 0 0 0 70 86M-68 103-70 86-53 85M68 103 70 86 53 85"/>
    </g>
    <circle r="225" class="grip" fill="transparent"/>
  </svg>`;
}

const examples = ['LUCCA', 'ZEBRA', 'ROBOT'];
export function mount({ root, t, play, signal, state, refresh }) {
  if (!state.word) Object.assign(state, { word: examples[0], index: 4, shift: 3 });
  root.innerHTML = `
    <div class="instrument">${instrument()}</div>
    <div class="letters">
      <div class="notches">
        <button data-turn="-1" aria-label="${t('少移一格','Shift one less')}">−</button>
        <output class="distance"></output>
        <button data-turn="1" aria-label="${t('多移一格','Shift one more')}">+</button>
      </div>
      <div class="strip" role="group" aria-label="${t('选格子换字母','Choose a letter to change')}">
        ${[...state.word].map((_, i) => `<button data-place="${i}" aria-keyshortcuts="ArrowUp ArrowDown"><span></span><b></b></button>`).join('')}
        <button class="primary read"></button>
      </div>
      <div class="choices" role="group" aria-label="${t('换个词','Choose a word')}">
        ${examples.map(word => `<button data-word="${word}">${word}</button>`).join('')}
      </div>
      <div class="sr-only" aria-live="polite" aria-atomic="true"></div>
    </div>`;

  const $ = selector => root.querySelector(selector);
  const dial = $('.dial'), read = $('.read');
  const slots = [...root.querySelectorAll('[data-place]')];
  const inner = [...dial.querySelectorAll('.inner')];
  let drag, mode, elapsed;

  function display() {
    const { word, shift, index } = state;
    const result = shiftWord(word, shift);
    const current = letters.indexOf(word[index]);
    $('.distance').textContent = t(`移 ${shift} 格`, `Shift ${shift}`);
    $('.selector').setAttribute('transform', `rotate(${current * sector})`);
    $('.pair text').textContent = word[index];
    $('.pair text:last-child').textContent = result[index];
    inner.forEach((el, i) => { el.textContent = letters[wrap(i + shift)]; });
    for (const button of root.querySelectorAll('[data-word]'))
      button.ariaPressed = String(button.dataset.word === word);
    slots.forEach((slot, i) => {
      slot.firstElementChild.textContent = word[i];
      slot.lastElementChild.textContent = result[i];
      slot.ariaPressed = String(index === i);
      slot.ariaLabel = t(`第 ${i+1} 格，${word[i]} 变成 ${result[i]}`, `Place ${i+1}, ${word[i]} becomes ${result[i]}`);
    });
    $('.sr-only').textContent = mode === 'playing' ? slots[index].ariaLabel
      : t(`${word} 移 ${shift} 格，${result}`, `${word} shifted by ${shift}, ${result}`);
  }

  function playback(next) {
    if (mode === next) return;
    mode = next;
    if (mode === 'ready') elapsed = 0;
    read.innerHTML = icon(mode === 'playing' ? 'pause' : 'play');
    read.ariaLabel = mode === 'playing' ? t('暂停', 'Pause')
      : mode === 'paused' ? t('继续', 'Resume') : t('逐个看字母', 'Show each letter');
    if (mode === 'playing') refresh();
  }

  function choose(letter) {
    const { word, index } = state;
    state.word = word.slice(0, index) + letter + word.slice(index + 1);
    display();
    play('key');
  }

  function changeShift(shift) {
    if (shift === state.shift) return;
    state.shift = shift;
    display();
    play('toggle');
  }

  function position(e) {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(dial.getScreenCTM().inverse());
    return { radius: Math.hypot(point.x, point.y), angle: dialPosition(point.x, point.y) };
  }

  function release() {
    if (drag && dial.hasPointerCapture(drag.id)) dial.releasePointerCapture(drag.id);
    drag = null;
    dial.classList.remove('turning');
  }

  function move(e) {
    if (e.pointerId !== drag?.id) return;
    const { radius, angle } = position(e);
    if (radius < 45) return;
    if (drag.outer) {
      const letter = letters[wrap(Math.round(angle))];
      if (letter !== state.word[state.index]) choose(letter);
    } else changeShift(turn(drag.shift, drag.angle, angle));
  }

  dial.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    const { radius, angle } = position(e);
    if (radius < 45 || radius > 315) return;
    playback('ready');
    dial.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, outer: radius > 225, angle, shift: state.shift };
    if (drag.outer) choose(letters[wrap(Math.round(angle))]);
    else dial.classList.add('turning');
  }, { signal });
  dial.addEventListener('pointermove', move, { signal });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    dial.addEventListener(type, e => {
      if (e.pointerId !== drag?.id) return;
      if (type === 'pointerup') move(e);
      release();
    }, { signal });
  }

  root.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    release();
    if (button === read) {
      if (mode === 'ready') state.index = 0;
      playback(mode === 'playing' ? 'paused' : 'playing');
    } else {
      playback('ready');
      const { turn, place, word } = button.dataset;
      if (turn) return changeShift(wrap(state.shift + Number(turn)));
      if (word) Object.assign(state, { word, index: 0 });
      else state.index = Number(place);
    }
    display();
    play('click');
  }, { signal });

  root.addEventListener('keydown', e => {
    if (!e.target.hasAttribute('data-place') || e.ctrlKey || e.metaKey || e.altKey) return;
    const delta = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!delta && !/^[a-zA-Z]$/.test(e.key)) return;
    e.preventDefault();
    release();
    playback('ready');
    state.index = Number(e.target.dataset.place);
    choose(delta ? letters[wrap(letters.indexOf(state.word[state.index]) + delta)] : e.key.toUpperCase());
  }, { signal });

  function pause() {
    release();
    if (mode === 'playing') playback('paused');
  }

  playback('ready');
  display();
  return {
    hint: t('点外圈换字母，拖动内圈', 'Tap outer letters, drag inner ring'),
    parent: [
      t('先点一个字母格，再点外圈的 A。把内圈转到“移 3 格”，从 A 往后数三步，B、C、D！外圈是原来的字母，正对着的内圈是换好的字母。选 ZEBRA，看看走过 Z 以后会怎样。',
        'Pick a tile, then tap A on the outer ring. Set the shift to 3 and count three hops from A. B, C, D! Each outer letter lines up with its replacement on the inner ring. Try ZEBRA and see what happens past Z.'),
      t('每个字母都按同一个数移动。这个数就是这里的密钥。给 A 到 Z 编上 0 到 25，编号加上移动格数，满 26 就从 0 接着数。选中字母格后，也能用键盘上的字母键或上下键换字母。',
        'All letters move by the same amount, called the key. Number A to Z from 0 to 25. Add the shift and start counting again at 0 when you reach 26. With a tile focused, use letter keys or the up and down arrows to edit it.'),
      t('古罗马作家苏埃托尼乌斯在《恺撒传》中写到，恺撒曾用 D 代替 A 来传信。这里用现代英语的 26 个字母做成转盘，演示恺撒密码。它只适合做历史小游戏，别用来保护真正的秘密。',
        'Suetonius describes Julius Caesar using D in place of A in letters. Our teaching wheel illustrates the Caesar cipher with the modern English alphabet. It is a history game. Keep real secrets out of it.'),
    ],
    pause,
    tick(dt) {
      if (mode !== 'playing') return false;
      elapsed += dt;
      if (elapsed < .95) return true;
      elapsed = 0;
      if (state.index === state.word.length - 1) playback('ready');
      else {
        state.index++;
        display();
        play('key');
      }
      return mode === 'playing';
    },
  };
}
