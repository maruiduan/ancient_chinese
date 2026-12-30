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
  listen: 'M3 16v-5a9 9 0 0 1 18 0v5M3 13h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  play: 'M6 4v16l13-8z',
  pause: 'M8 5v14M16 5v14',
  fire: 'M6 14q2-11 15-11 0 13-11 15zM7 10l-4 1-1 4 5-1m7 3-1 4-4 1 1-5M6 18l-3 3m11-12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  wedges: 'M12 3a9 9 0 1 0 9 9h-9zM15 2v7h7a9 9 0 0 0-7-7zM5 18l7-6',
  light: 'M3 12h18m-5-5 5 5-5 5M4 5l3 3M4 19l3-3',
  target: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16zm0-2v5m0 10v5M2 12h5m10 0h5m-11 0h2',
  fall: 'M2 18q10-4 20 0M3 8q10-4 15 7m-5-1 5 1 1-5',
  circle: 'M19 8a8 8 0 1 1-4-3m2-1a2 2 0 1 0 4 0 2 2 0 1 0-4 0M11 12h2',
  ellipse: 'M18 6c-5-1-17 6-16 11s17 1 19-6M6 15h2m10-9a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  escape: 'M3 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0m3 8Q16 22 21 3m-5 4 5-4 1 6',
  capture: 'M2 6q11 0 12 8M10 15a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
  loop: 'M2 5h9c14 0 10 16 2 14S8 8 22 10M12 12h1',
  bend: 'M2 5q14 0 20 12m-16 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  solar: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1',
  full: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M8 10h1m5 5h1',
  lunar: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M7 18Q16 13 16 5M11 10l-5 5',
  quarter: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 4v16M9 7v10m-3-6v2',
  back: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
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
    if (b.classList.contains('icon-only')) {
      b.setAttribute('aria-label', name);
      b.title = name;
    } else b.append(name);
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
  for (const [value, name, glyph, detail] of items) {
    const b = button('', name, () => {
      group.select(value);
      choose(value);
    }, glyph);
    b.dataset.value = value;
    if (detail && detail !== name) {
      b.title = name + ' · ' + detail;
      b.setAttribute('aria-label', b.title);
    }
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
  list.replaceChildren();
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

export function player(state, restart, iconOnly = false) {
  const b = button('play', '', () => {
    if (!state.playing) restart?.();
    state.playing = !state.playing;
    b.sync();
  }, null, iconOnly ? 'primary icon-only' : 'primary');
  b.sync = () => state.playing ? b.show(t('暂停', 'Pause'), 'pause') : b.show(t('播放', 'Play'), 'play');
  b.sync();
  return b;
}

function show(selector, message) {
  const node = $(selector);
  if (node.textContent !== message) node.textContent = message;
}
export const hint = message => show('#hint', message);
export const result = message => show('#result', message);
export const controls = (...nodes) => $('#controls').append(...nodes);
export const tools = (...nodes) => $('#tools').append(...nodes);

export function overlay(tag, className, text) {
  const node = element(tag, className, text);
  $('#stage').append(node);
  return node;
}

export function instruments(...names) {
  const panel = overlay('div','instruments');
  const values = names.map(([label,unit]) => {
    const item = element('div'), value = element('b');
    item.append(element('span','',label),value,element('small','',unit));
    panel.append(item);
    return value;
  });
  return (...data) => data.forEach((val,i) => {
    if (values[i].textContent !== val) values[i].textContent = val;
  });
}

export function banner() {
  const node = overlay('div','banner');
  return (text, tone = '') => {
    if (node.textContent !== text) {
      node.textContent = text;
      node.className = 'banner '+tone;
    }
  };
}
