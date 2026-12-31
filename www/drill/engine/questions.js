import { button, element, icon, shuffle } from './ui.js';

export const instructions = {
  read: '看答案，选题面', type: '看题打字', listen: '听音打字', choice: '选出正确答案',
  contrast: '易混辨一辨', tiles: '拼一拼', oral: '自己读一读',
};

export function keyboardTarget(item, tone = false) {
  return tone && item.numbered || item.keys;
}

export function createInput(target) {
  return {
    value: '', hits: 0, keys: 0,
    press(key) {
      if (key === 'Backspace') this.value = this.value.slice(0, -1);
      else if (/^[a-z0-9]$/.test(key) && this.value.length < 48) {
        if (key === target[this.value.length]) this.hits++;
        this.keys++;
        this.value += key;
      }
    },
  };
}

function typing(area, { target, submit, keyMap, numbered }) {
  const input = createInput(target);
  const entry = element('div', 'entry');
  const value = element('output');
  const send = button('确定', 'submit', () => press('Enter'));
  send.dataset.key = 'Enter';
  send.append(icon('check'));
  const mapping = Object.entries(keyMap || {}).map(([from, to]) => from + ' → ' + to);
  const hint = [numbered && '带调号数字', ...mapping].filter(Boolean).join('  ·  ');
  const ghost = element('span', 'placeholder', hint || '在这里输入');
  value.append(ghost);
  entry.append(value, send);
  const keyboard = element('div', 'keyboard');
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  if (/\d/.test(target)) rows.unshift(numbered && !/[06-9]/.test(target) ? '12345' : '1234567890');
  for (const letters of rows) {
    const row = element('div', 'keyrow');
    const keys = [...letters];
    if (letters === rows.at(-1)) keys.push('Backspace');
    for (const key of keys) {
      const btn = button(key, 'key', () => press(key));
      btn.dataset.key = key;
      if (key === 'Backspace') {
        btn.replaceChildren(icon('backspace'));
        btn.setAttribute('aria-label', '删除');
      }
      row.append(btn);
    }
    keyboard.append(row);
  }
  area.append(entry, keyboard);
  function press(key) {
    if (key === 'Enter' || key === ' ') {
      if (input.value) submit(input.value === target, { keys: input.keys, hits: input.hits, assisted: input.keys > input.hits });
      return;
    }
    input.press(key);
    if (input.value) value.textContent = input.value;
    else value.replaceChildren(ghost);
    value.scrollLeft = value.scrollWidth;
  }
  return press;
}

function choose(area, correct, decoys, submit) {
  const list = element('div', 'answers');
  const options = shuffle([correct, ...decoys]);
  options.forEach((text, index) => {
    const option = button(null, 'option', () => {
      if (text !== correct) option.classList.add('miss');
      list.children[options.indexOf(correct)].classList.add('right');
      submit(text === correct);
    });
    option.dataset.answer = text;
    option.append(element('kbd', '', index + 1), element('span', text.length > 4 ? 'long' : '', text));
    list.append(option);
  });
  area.append(list);
  return key => { if (/^[1-4]$/.test(key)) list.children[Number(key) - 1].click(); };
}

// Reveal one row at a time. The pack can supply any number of graphemes.
function assemble(area, rows, submit) {
  const pieces = element('div', 'pieces');
  const options = element('div', 'tile-row');
  const picked = [];
  function show() {
    pieces.replaceChildren();
    for (const text of picked) pieces.append(element('span', '', text));
    if (picked.length < rows.length) pieces.append(element('span', 'next-tile', '…'));
    const undo = button(null, 'undo', () => { picked.pop(); show(); });
    undo.append(icon('backspace'));
    undo.setAttribute('aria-label', '删除');
    undo.disabled = picked.length === 0;
    pieces.append(undo);
    if (picked.length === rows.length) {
      submit(rows.every((row, i) => row[0] === picked[i]));
      return;
    }
    const tiles = shuffle(rows[picked.length]);
    options.replaceChildren(...tiles.map(text => button(text, 'tile', () => {
      picked.push(text);
      show();
    })));
  }
  area.append(pieces, options);
  show();
  return key => {
    if (key === 'Backspace') pieces.querySelector('button').click();
    if (/^[1-5]$/.test(key)) options.children[Number(key) - 1]?.click();
  };
}

export function renderQuestion(root, { pack, item, mode, settings, play, done, elapsed }) {
  root.replaceChildren();
  root.dataset.id = item.id;
  root.dataset.mode = mode;
  root.dataset.status = 'ready';
  const typingMode = mode === 'type' || mode === 'listen';
  const audioOnly = mode === 'listen' ||
    (['choice', 'contrast', 'tiles'].includes(mode) && item.prompt.text === item.answer);
  const reverse = mode === 'read' || mode === 'oral';
  const label = pack.labels?.[mode] || instructions[mode];
  const instruction = element('h2', 'instruction', label);
  const hero = element('div', 'hero');
  const face = element('div', 'face');
  const text = reverse ? item.answer : item.prompt.text;
  const focus = element('strong', 'stimulus', audioOnly ? '' : text);
  if (text.length > 5) focus.classList.add('long');
  const context = element('div', 'context');
  const area = element('div', 'response');
  let helped = false;
  function sound() {
    if (root.dataset.status !== 'ready') return;
    if (reverse || mode === 'type') helped = true;
    play(() => {
      if (root.dataset.id !== item.id || root.dataset.status !== 'ready') return;
      context.textContent = audioOnly ? '听不到？点这里看题' : '暂时无法播放';
      if (audioOnly) {
        const reveal = button(context.textContent, 'reveal', () => {
          focus.textContent = text;
          helped = true;
          context.replaceChildren();
          replay.classList.remove('hear');
        });
        context.replaceChildren(reveal);
      }
    });
  }
  const replay = button(null, audioOnly ? 'replay hear' : 'replay', sound);
  replay.append(icon('sound'));
  replay.setAttribute('aria-label', '听一听');
  if (audioOnly) replay.append('听一听');
  face.append(focus);
  if (mode !== 'oral') face.append(replay);
  if (!reverse && !audioOnly && item.prompt.context) context.textContent = item.prompt.context;
  if (mode === 'oral') context.textContent = item.transfer === 'pseudo' ? '试读假词' : '先读出声，再核对';
  context.setAttribute('aria-live', 'polite');
  hero.append(instruction, face, context);
  root.append(hero, area);

  const target = keyboardTarget(item, settings.tone);
  function submit(correct, details = {}) {
    if (root.dataset.status !== 'ready') return;
    root.dataset.status = correct ? 'correct' : 'wrong';
    const solution = [item.prompt.text, item.answer];
    if (typingMode) solution.push(target);
    context.textContent = (correct ? '答对了  ' : '正确答案  ') + [...new Set(solution)].join(' · ');
    for (const b of root.querySelectorAll('button')) b.disabled = true;
    done({ correct, ...details, assisted: helped || !!details.assisted });
  }

  let press;
  if (typingMode) {
    press = typing(area, { target, submit, keyMap: pack.keyMap, numbered: settings.tone && !!item.numbered });
  } else if (mode === 'tiles') {
    press = assemble(area, item.tiles, submit);
  } else if (mode === 'oral') {
    const check = button('我读完了，听一听', 'action', () => {
      const ms = elapsed();
      context.textContent = item.prompt.text;
      play();
      area.replaceChildren(
        button('再练练', 'secondary', () => submit(false, { ms })),
        button('读对了', 'action', () => submit(true, { ms })),
      );
    });
    area.append(check);
  } else {
    press = reverse ? choose(area, item.prompt.text, item.choices, submit)
      : choose(area, item.answer, item.decoys, submit);
  }
  if (audioOnly || (settings.sound && ['tiles', 'choice', 'contrast'].includes(mode))) sound();
  return event => {
    if (!press || root.dataset.status !== 'ready' || event.metaKey || event.ctrlKey || event.altKey) return;
    const raw = ['Process', 'Unidentified'].includes(event.key) ? event.code.replace(/^(Key|Digit)/, '') : event.key;
    const key = raw.length === 1 ? raw.toLowerCase() : raw;
    if (!/^(?:[a-z0-9 ]|Enter|Backspace)$/.test(key)) return;
    if (['Enter', ' '].includes(key) && event.target.closest?.('button') &&
        (!typingMode || area.querySelector('.placeholder'))) return;
    event.preventDefault();
    if (!event.repeat || key === 'Backspace') press(key);
  };
}
