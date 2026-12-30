import { clamp, distance, mix } from './geometry-core.js';

export const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
export const el = (tag, cls, ...children) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...children);
  return node;
};
export const row = (...children) => el('div', 'row', ...children);
export const stat = (label, value) => el('span', 'stat', label, el('b', '', value));
export const spoken = text => el('span', 'spoken', text);
export function boardPosition([x,y]) {
  const dx = +Math.abs(x).toFixed(2), dy = +Math.abs(y).toFixed(2);
  const parts = [];
  if (dx) parts.push(t((x<0?'向左':'向右')+dx+' 格',dx+(x<0?' left':' right')));
  if (dy) parts.push(t((y<0?'向上':'向下')+dy+' 格',dy+(y<0?' up':' down')));
  if (!parts.length) return t('位于中心。','At the centre.');
  return t('从中心'+parts.join('，')+'。','From centre, '+parts.join(', ')+'.');
}
export const formula = text => el('strong', 'formula', text);
export const svgNS = 'http://www.w3.org/2000/svg';
const icons = {
  play: 'M6 4l13 8-13 8Z', pause: 'M6 4h4v16H6zm8 0h4v16h-4z',
  fold: 'M12 2v20M9 5 2 8v11l7-3m6 0 7 3V8l-7-3',
  mirror: 'M12 2v20M9 5 2 19h7zm6 0 7 14h-7z',
  rotate: 'M20 11a8 8 0 1 0-2 7m2-14v7h-7', flip: 'M12 2v20M2 12h7m-4-4-4 4 4 4m10-4h7m-3-4 4 4-4 4',
  triangle: 'M2 20 12 4l10 16Z', rectangle: 'M2 5h20v14H2Z', square: 'M4 4h16v16H4Z',
  parallelogram: 'M7 5h16l-6 14H1Z', trapezoid: 'M7 5h10l6 14H1Z',
  polygon: 'M12 2l9 5v10l-9 5-9-5V7Z', pentagon: 'M12 2l10 7-4 12H6L2 9Z',
  cube: 'M3 7l9-5 9 5v10l-9 5-9-5Z M3 7l9 5 9-5M12 12v10',
  cuboid: 'M1 9l7-5 15 4v8l-7 5-15-4Z M1 9l15 4 7-5M16 13v8',
  pyramid: 'M12 2 2 17l10 5 10-5Z M12 2v20',
  prism: 'M2 17 8 5l6 12Zm6-12 9-2 5 11-8 3m-12 0 9-3 6-11',
  tetrahedron: 'M11 2 2 17l20 4Z M11 2l3 13-12 2M14 15l8 6',
  cylinder: 'M4 6a8 4 0 1 0 16 0 8 4 0 1 0-16 0v12a8 4 0 0 0 16 0V6',
  cone: 'M12 2 3.3 17a9 4 0 1 0 17.4 0Z M3.3 17a9 4 0 0 1 17.4 0',
  slice: 'M2 14l10-5 10 5-10 5Z M5 12V7l7-4 7 4v5M5 16v2l7 4 7-4v-2',
};
export function icon(name) {
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('d', icons[name]);
  svg.append(path);
  return svg;
}
export function button(id, label, action, cls, glyph) {
  const b = el('button', cls, label);
  b.id = id;
  if (glyph) b.prepend(icon(glyph));
  b.addEventListener('click', action);
  return b;
}
export function options(id, labels, selected, choose, cls = '') {
  const group = el('div', 'options ' + cls);
  for (const [key, [zh, en, glyph]] of Object.entries(labels)) {
    const b = button(id + '-' + key, el('span', '', t(zh, en)), () => {
      for (const item of group.children) item.setAttribute('aria-pressed', item === b);
      choose(key);
    }, '', glyph);
    if (glyph) b.setAttribute('aria-label', t(zh, en));
    b.setAttribute('aria-pressed', key === String(selected));
    group.append(b);
  }
  return group;
}
export function range(id, label, min, max, initial, change, suffix = '') {
  const input = el('input'), value = el('output');
  Object.assign(input, { type: 'range', min, max, id });
  input.setAttribute('aria-label', label);
  value.htmlFor = id;
  const node = el('label', 'range', el('span', 'range-head', label, value), input);
  node.set = n => {
    if (input.value!==String(n)) input.value = n;
    if (value.value!==input.value+suffix) value.value = input.value+suffix;
  };
  node.set(initial);
  input.addEventListener('input', () => {
    node.set(input.value);
    change(+input.value);
  });
  return node;
}

// A single interruptible timeline per lab. Manual input always wins.
export function player(stage, id, label, action, initial, update, duration = 1800, reverse = false) {
  let progress = initial, playing = false;
  function stop() {
    stage.stop();
    playing = false;
    play.replaceChildren(icon('play'), action);
  }
  const set = t => {
    progress = t;
    slider.set(Math.round(t * 100));
    update(t);
  };
  const slider = range(id, label, 0, 100, Math.round(initial * 100), n => {
    stop();
    set(n / 100);
  }, '%');
  const play = button('play', action, () => {
    if (playing) return stop();
    playing = true;
    play.replaceChildren(icon('pause'), t('暂停', 'Pause'));
    if (progress === 1 && !reverse) set(0);
    const from = progress, end = reverse && progress === 1 ? 0 : 1;
    stage.animate(duration * Math.abs(end - from), p => set(mix(from, end, p)), stop);
  }, 'primary', 'play');
  return { slider, play, stop, set };
}

export function createStage(host, name) {
  let animation, frame, cancelDrag;
  const controller = new AbortController();
  const { signal } = controller;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = {
    signal, gl: false, ready: false,
    get reducedMotion() { return motion.matches; },
    replaceCanvas(canvas = el('canvas')) {
      const previous = stage.canvas;
      if (canvas === previous) return canvas;
      cancelDrag?.();
      stage.ready = false;
      const focused = previous === document.activeElement;
      for (const key of ['class','role','tabindex','aria-label','aria-describedby']) {
        if (previous.hasAttribute(key)) canvas.setAttribute(key,previous.getAttribute(key));
        else canvas.removeAttribute(key);
      }
      host.replaceChildren(canvas);
      stage.canvas = canvas;
      if (focused) canvas.focus({ preventScroll:true });
      return canvas;
    },
    stop() { cancelAnimationFrame(animation); },
    animate(duration, tick, done) {
      stage.stop();
      const start = performance.now();
      if (stage.reducedMotion) duration = 0;
      function run(now) {
        const t = duration ? clamp((now - start) / duration, 0, 1) : 1;
        tick(t * t * (3 - 2 * t));
        if (t < 1) animation = requestAnimationFrame(run);
        else done?.();
      }
      animation = requestAnimationFrame(run);
    },
    draw() {
      if (frame || signal.aborted) return;
      frame = requestAnimationFrame(stage.drawNow);
    },
    drawNow() {
      cancelAnimationFrame(frame);
      frame = null;
      const { canvas } = stage;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!stage.paint || !w || !h || signal.aborted) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (stage.gl) {
        stage.paint(null, w, h, dpr);
        stage.ready = true;
        return;
      }
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
      const c = canvas.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      c.save();
      c.lineCap = c.lineJoin = 'round';
      stage.paint(c, w, h);
      c.restore();
      stage.ready = true;
    },
    keyboard(help, action, shortcuts = []) {
      const arrows = { ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1] };
      stage.canvas.tabIndex = 0;
      stage.canvas.setAttribute('role','group');
      document.getElementById('keys').textContent = help;
      stage.canvas.setAttribute('aria-describedby','hint keys');
      host.addEventListener('keydown',e => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key===' ' || e.key==='Enter' || Object.hasOwn(arrows,e.key) || shortcuts.includes(e.key.toLowerCase())) {
          e.preventDefault();
          action(e.key,arrows[e.key]);
        }
      },{ signal });
    },
    tap(action) {
      let start;
      const withinTap = p => start && distance(start,p)<8;
      stage.drag(p => { start = p; }, p => {
        if (!withinTap(p)) start = null;
      }, (p,cancelled) => {
        if (!cancelled && withinTap(p)) action();
      });
      stage.canvas.classList.add('tap');
    },
    drag(start, move, end) {
      // Bind once on the host. Changing projections cancels the old gesture.
      stage.canvas.classList.add('interactive');
      let active = null;
      cancelDrag = () => {
        if (active === null) return;
        const id = active;
        active = null;
        if (host.hasPointerCapture(id)) host.releasePointerCapture(id);
        end?.(null,true);
      };
      const position = e => {
        const box = stage.canvas.getBoundingClientRect();
        return [e.clientX - box.x, e.clientY - box.y];
      };
      host.addEventListener('pointerdown', e => {
        if (!stage.ready || active !== null || e.button !== 0 || start(position(e)) === false) return;
        active = e.pointerId;
        try { host.setPointerCapture(active); } catch { /* Window listeners still track the drag. */ }
      }, { signal });
      window.addEventListener('pointermove', e => {
        if (e.pointerId === active) move(position(e));
      }, { signal });
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        window.addEventListener(event, e => {
          if (e.pointerId !== active) return;
          active = null;
          end?.(position(e), event !== 'pointerup');
        }, { signal });
      }
    },
    dispose() {
      cancelDrag?.();
      controller.abort();
      stage.stop();
      cancelAnimationFrame(frame);
      observer.disconnect();
      stage.cleanup?.();
    },
  };
  stage.canvas = host.querySelector('canvas') || el('canvas');
  if (!stage.canvas.parentNode) host.append(stage.canvas);
  stage.canvas.className = '';
  stage.canvas.setAttribute('aria-label', name);
  stage.canvas.setAttribute('aria-describedby','hint');
  document.getElementById('keys').textContent = '';
  stage.canvas.removeAttribute('tabindex');
  stage.canvas.setAttribute('role', 'img');
  window.addEventListener('resize', stage.draw, { signal });
  const observer = new ResizeObserver(stage.draw);
  observer.observe(host);
  return stage;
}
