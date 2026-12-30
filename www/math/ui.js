// A small set of controls shared by the exhibits.
export const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function el(tag, className, ...content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...content);
  return element;
}
export const span = (text, color) => el('span', color, text);
export const row = (...children) => el('div', 'row', ...children);
export function stat(name, value, color) {
  return el('span', 'stat ' + (color || ''), el('small', '', name), ' ' + value);
}

const icons = {
  tap: 'M8 12V6a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v4l-3 6H9l-6-8q-1-3 2-2l3 2zM4 7a6 6 0 0 1 12-2',
  drag: 'M2 12h20m-5-5 5 5-5 5M7 7l-5 5 5 5',
  level: 'M12 3v17m-5 1h10M3 6h18M5 7l-4 9h8zm14 0-4 9h8z',
  minus: 'M3 7h7m4 0h7M2 12l2 7h5l2-7m2 0 2 7h5l2-7',
  box: 'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10M7 5l10 5',
  split: 'M3 6h18v12H3zM9 6v12m6-12v12',
  open: 'M4 11v7l8 4 8-4v-7l-8-3zM4 11l8 4 8-4m-8 4v7M12 2v3M4 4l2 3m14-3-2 3',
  play: 'M6 3l14 9-14 9z',
  pause: 'M6 4h4v16H6zm8 0h4v16h-4z',
  back: 'M4 13a8 8 0 1 1 2 5m-2-12v7h7',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  curve: 'M2 20c6 0 5-16 10-16s4 16 10 16M2 22h20',
};
export function icon(key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', icons[key]);
  svg.append(path);
  return svg;
}

export function button(id, label, run, style = '', glyph) {
  const b = el('button', style, label);
  if (glyph) b.prepend(icon(glyph));
  b.id = id;
  b.addEventListener('click', run);
  return b;
}
export function choices(id, labels, selected, choose) {
  const group = row();
  group.classList.add(id);
  labels.forEach((label, i) => {
    const b = button(id + '-' + i, label, () => {
      for (const item of group.children) item.setAttribute('aria-pressed', item === b);
      choose(i);
    });
    b.setAttribute('aria-pressed', i === selected);
    group.append(b);
  });
  return group;
}
export function setRange(control, value, text) {
  const input = control.querySelector('input');
  input.value = value;
  control.querySelector('output').value = text;
  input.setAttribute('aria-valuetext', text);
}
export function range(id, label, min, max, value, change, format = String, step = 1) {
  const input = el('input'), out = el('output');
  // The slider already exposes the formatted value. An output is itself a
  // live region and would announce each frame of a moving slider.
  out.setAttribute('aria-hidden', 'true');
  Object.assign(input, { id, type: 'range', min, max, step, value });
  const sync = () => {
    out.value = format(+input.value);
    input.setAttribute('aria-valuetext', out.value);
  };
  input.addEventListener('input', () => { sync(); change(+input.value); });
  sync();
  const control = el('label', 'range', el('span', 'range-heading', label, out), input);
  control.htmlFor = id;
  return control;
}

// One invalidation-based frame loop per mounted experiment, with no idle ticks.
export function createStage(host, label) {
  const canvas = el('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  host.replaceChildren(canvas);
  const listeners = new AbortController();
  const stage = { canvas, width: 0, height: 0, dpr: 1, dragging: false, invalidate, draw2D, drag, dispose };
  let frame = 0, last = 0, paint, stopped = false;
  function invalidate() {
    if (!frame && !stopped) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    // A hidden or rotating viewport can briefly report a collapsed stage.
    // ResizeObserver will request a fresh frame when it has a size again.
    if (!stage.width || !stage.height) return;
    const dt = last ? Math.min(stage.maxDelta ?? .08, (now - last) / 1000) : 1 / 60;
    last = now;
    if (paint?.(dt)) invalidate();
    else last = 0;
  }
  function resize() {
    stage.width = host.clientWidth;
    stage.height = host.clientHeight;
    stage.dpr = Math.min(2.5, devicePixelRatio || 1);
    stage.resize?.();
    invalidate();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  window.addEventListener('resize', resize, { signal: listeners.signal });
  resize();
  stage.render = fn => { paint = fn; resize(); };
  function draw2D(fn) {
    const ctx = canvas.getContext('2d');
    stage.resize = () => {
      canvas.width = Math.round(stage.width * stage.dpr);
      canvas.height = Math.round(stage.height * stage.dpr);
      ctx.scale(stage.dpr, stage.dpr);
      ctx.lineJoin = ctx.lineCap = 'round';
    };
    stage.render(dt => {
      ctx.clearRect(0, 0, stage.width, stage.height);
      return fn(ctx, stage.width, stage.height, dt);
    });
  }
  function drag(start, move = start, end = () => {}) {
    canvas.classList.add('interactive');
    const invoke = (fn, e) => {
      const box = canvas.getBoundingClientRect();
      const result = fn(e.clientX - box.left, e.clientY - box.top);
      invalidate();
      return result;
    };
    let pointer = null;
    canvas.addEventListener('pointerdown', e => {
      if (pointer !== null || e.button !== 0) return;
      // A lab can decline the gesture before it has a layout to hit-test.
      if (invoke(start, e) === false) return;
      pointer = e.pointerId;
      stage.dragging = true;
      try { canvas.setPointerCapture(pointer); } catch { /* Window listeners also cover a declined capture. */ }
    });
    function finish(e) {
      if (pointer === null || (e.type !== 'blur' && e.pointerId !== pointer)) return;
      pointer = null;
      stage.dragging = false;
      end(e.type !== 'pointerup');
      invalidate();
    }
    const options = { capture: true, signal: listeners.signal };
    window.addEventListener('pointermove', e => { if (e.pointerId === pointer) invoke(move, e); }, options);
    window.addEventListener('pointerup', finish, options);
    window.addEventListener('pointercancel', finish, options);
    window.addEventListener('blur', finish, { signal: listeners.signal });
    canvas.addEventListener('lostpointercapture', finish);
  }
  function dispose() {
    stopped = true;
    observer.disconnect();
    listeners.abort();
    cancelAnimationFrame(frame);
    stage.cleanup?.();
    canvas.remove();
  }
  return stage;
}
