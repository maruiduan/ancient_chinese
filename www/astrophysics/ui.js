import { t } from './i18n.js';

export const $ = selector => document.querySelector(selector);
export function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function svgElement(name, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
  return node;
}

const paths = {
  play: 'M6 4v16l13-8z',
  pause: 'M8 5v14M16 5v14',
  fire: 'M6 14q2-11 15-11 0 13-11 15zM7 10l-4 1-1 4 5-1m7 3-1 4-4 1 1-5M6 18l-3 3m11-12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  wedges: 'M12 3a9 9 0 1 0 9 9h-9zM15 2v7h7a9 9 0 0 0-7-7zM5 18l7-6',
  light: 'M3 12h18m-5-5 5 5-5 5M4 5l3 3M4 19l3-3',
  target: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16zm0-2v5m0 10v5M2 12h5m10 0h5m-11 0h2',
};

export function button(id, label, fn, glyph, className = '') {
  const b = element('button', className);
  if (id) b.id = id;
  b.show = (name, icon) => {
    b.replaceChildren();
    if (icon) {
      const svg = svgElement('svg', { viewBox: '0 0 24 24', 'aria-hidden': true });
      svg.append(svgElement('path', { d: paths[icon] }));
      b.append(svg);
    }
    b.append(name);
  };
  b.show(label, glyph);
  b.addEventListener('click', fn);
  return b;
}

export function row(className, ...children) {
  const line = element('div', 'row ' + className);
  line.append(...children);
  return line;
}

export function choices(items, current, choose, className = '') {
  const group = row(className);
  group.select = value => {
    for (const b of group.children) b.setAttribute('aria-pressed', b.dataset.value === String(value));
  };
  for (const [value, name, description] of items) {
    const b = button('', name, () => {
      group.select(value);
      choose(value);
    });
    b.dataset.value = value;
    if (description) b.append(element('small', '', description));
    group.append(b);
  }
  group.select(current);
  return group;
}

export function range(id, title, min, max, step, initial, format, update) {
  const label = element('label', 'range');
  label.htmlFor = id;
  const heading = element('span', 'line');
  const output = element('output');
  output.htmlFor.add(id);
  output.setAttribute('aria-live', 'off');
  heading.append(title, output);
  const input = element('input');
  Object.assign(input, { type: 'range', id, min, max, step });
  input.setAttribute('aria-label', title);
  label.append(heading, input);
  label.set = value => {
    input.value = value;
    output.textContent = format(value);
    input.setAttribute('aria-valuetext', output.textContent);
  };
  label.set(initial);
  input.oninput = () => {
    const v = input.valueAsNumber;
    label.set(v);
    update(v);
  };
  // Horizontal canvas drags use the same bounds and step as the slider.
  let startX, startValue;
  label.scrub = (x, width, start) => {
    if (start) {
      startX = x;
      startValue = input.valueAsNumber;
    } else if (width > 0) {
      const prev = input.value;
      input.value = startValue + (x - startX) / width * (max - min);
      if (input.value !== prev) input.oninput();
    }
  };
  return label;
}

export function readings(...names) {
  const list = $('#reading');
  list.className = names.length === 6 ? 'six' : '';
  const values = names.map(name => {
    const cell = element('div'), value = element('dd');
    cell.append(element('dt', '', name), value);
    list.append(cell);
    return value;
  });
  return (...data) => data.forEach((val, i) => {
    const cell = values[i];
    if (cell.textContent === String(val)) return;
    cell.textContent = val;
    cell.className = /[\u4e00-\u9fff]/.test(val) ? (String(val).length > 4 ? 'long' : '') :
      (String(val).length > 8 ? 'long' : '');
  });
}

export function player(state, restart) {
  const b = button('play', '', () => {
    if (!state.playing) restart();
    state.playing = !state.playing;
    b.sync();
  }, null, 'primary');
  b.sync = () => state.playing ? b.show(t('暂停', 'Pause'), 'pause') : b.show(t('播放', 'Play'), 'play');
  b.sync();
  return b;
}

export const hint = message => { $('#hint').textContent = message; };
export const controls = (...nodes) => $('#controls').append(...nodes);
