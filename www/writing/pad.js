import { drawInk } from './ink.js';
import { unlockSound } from './audio.js';

const ink = '#292825', red = '#cd4432';
const dist = (a,b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function pen(ctx, color, width, dash = []) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
}

function grid(ctx, type) {
  pen(ctx, '#d7988b', 2.2, [12, 11]);
  ctx.moveTo(500, 0);
  ctx.lineTo(500, 1000);
  ctx.moveTo(0, 500);
  ctx.lineTo(1000, 500);
  ctx.stroke();
  if (type === 'mi') {
    pen(ctx, '#e6b7aa', 1.9, [10, 12]);
    ctx.moveTo(0, 0);
    ctx.lineTo(1000, 1000);
    ctx.moveTo(0, 1000);
    ctx.lineTo(1000, 0);
    ctx.stroke();
  }
}

function fill(ctx, path, color) {
  ctx.fillStyle = color;
  ctx.fill(path);
}

export function diagram(canvas, glyph, through = glyph.length) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / 1000, 0, 0, canvas.width / 1000, 0, 0);
  ctx.clearRect(0,0,1000,1000);
  for (let i = 0; i <= through && i < glyph.length; i++) {
    fill(ctx, glyph[i].path, i === through ? red : ink);
  }
}

// Fit a single outline inside the choice, keeping its aspect ratio.
export function strokeIcon(canvas, path) {
  const coords = path.match(/\d+/g).map(Number);
  const xs = coords.filter((_, i) => i % 2 === 0);
  const ys = coords.filter((_, i) => i % 2 === 1);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / w, canvas.height / h);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-x - w / 2, -y - h / 2);
  fill(ctx, new Path2D(path), ink);
}

export function prepare({ paths, medians }) {
  return paths.map((d, i) => {
    const points = medians[i], lengths = [0];
    for (let j = 1; j < points.length; j++) {
      lengths.push(lengths.at(-1) + dist(points[j], points[j-1]));
    }
    return { path: new Path2D(d), points, lengths, length: lengths.at(-1) };
  });
}

// Travel by arc length, including the turn and the hook of a single stroke.
function along({ points, lengths }, at) {
  let i = 1;
  while (lengths[i] < at && i < lengths.length - 1) i++;
  const t = (at - lengths[i-1]) / (lengths[i] - lengths[i-1] || 1);
  return points[i].map((n, k) => points[i-1][k] * (1-t) + n * t);
}

function follow(ctx, stroke, to) {
  ctx.moveTo(...stroke.points[0]);
  for (let i = 1; stroke.lengths[i] < to; i++) ctx.lineTo(...stroke.points[i]);
  ctx.lineTo(...along(stroke, to));
  ctx.stroke();
}

function arrow(ctx, stroke, at, size) {
  const [x,y] = along(stroke, at);
  const [u,v] = along(stroke, Math.max(0, at - 90));
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.atan2(y-v,x-u));
  ctx.scale(size,size);
  pen(ctx, '#fffdf4', 7);
  ctx.moveTo(27,0);
  ctx.lineTo(-13,-28);
  ctx.lineTo(-7,0);
  ctx.lineTo(-13,28);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = red;
  ctx.fill();
  ctx.restore();
}

function guide(ctx, stroke, nudge) {
  const size = Math.min(1, .48 + stroke.length / 380);
  fill(ctx, stroke.path, '#df6451');
  pen(ctx, '#fff8eb', 4.6, [11,12]);
  follow(ctx, stroke, stroke.length);
  pen(ctx, '#fffaf0', 7);
  ctx.arc(...stroke.points[0], 27 * size, 0, 2*Math.PI);
  ctx.fillStyle = '#c73625';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(...stroke.points[0], 8 * size, 0, 2*Math.PI);
  ctx.fillStyle = 'white';
  ctx.fill();
  arrow(ctx, stroke, stroke.length * nudge, size);
}

function reveal(ctx, stroke, progress) {
  if (progress === 1) return fill(ctx, stroke.path, ink);
  const length = progress * stroke.length;
  ctx.save();
  ctx.clip(stroke.path);
  pen(ctx, ink, 136);
  follow(ctx, stroke, length);
  ctx.restore();
  arrow(ctx, stroke, Math.max(1,length), 1);
}

export function paint(canvas, { glyph, mode, gridType, step, copies, compare, demo, nudge }, active) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / 1000, 0, 0, canvas.width / 1000, 0, 0);
  ctx.clearRect(0,0,1000,1000);
  grid(ctx, gridType);
  if (mode === 'copy') {
    if (compare) glyph.forEach(s => fill(ctx, s.path, '#ce3a2866'));
    copies.forEach(s => drawInk(ctx, s.points, s.tool, true));
  } else {
    const index = mode === 'trace' ? step : demo.index;
    glyph.forEach((s, i) => fill(ctx, s.path, i < index ? ink : '#cdc7bc'));
    const current = glyph[index];
    if (mode === 'demo') reveal(ctx, current, demo.progress);
    else if (current) guide(ctx, current, active ? 1 : nudge);
  }
  if (active) drawInk(ctx, active.points, active.tool);
}

// Capture just the first contact. A second finger, pen hover or lost capture
// must never finish the stroke. Keep unrounded, coalesced samples for the pen.
export function bindPad(canvas, state, commit) {
  let active, bounds, frame;
  const render = () => {
    frame = 0;
    paint(canvas, state, active);
  };
  const redraw = () => { if (!frame) frame = requestAnimationFrame(render); };
  const cancel = () => {
    active = null;
    redraw();
  };
  const resize = () => {
    const size = Math.round(canvas.getBoundingClientRect().width * Math.max(2, devicePixelRatio));
    if (size && canvas.width !== size) {
      canvas.width = canvas.height = size;
      cancel();
    }
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  function add(e) {
    const x = (e.clientX - bounds.left) * 1000 / bounds.width;
    const y = (e.clientY - bounds.top) * 1000 / bounds.height;
    const prev = active.points.at(-1);
    if (prev && dist(prev,[x,y]) < 1) return;
    active.points.push([x, y, e.pressure || .5, e.timeStamp]);
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || active || state.mode === 'demo' ||
        (state.mode === 'trace' && state.step === state.glyph.length)) return;
    e.preventDefault();
    unlockSound();
    bounds = canvas.getBoundingClientRect();
    canvas.setPointerCapture(e.pointerId);
    active = { id:e.pointerId, tool:state.tool, points:[] };
    add(e);
    redraw();
  });
  canvas.addEventListener('pointermove', e => {
    if (active?.id !== e.pointerId) return;
    e.getCoalescedEvents?.().forEach(add);
    add(e);
    redraw();
  });
  canvas.addEventListener('pointerup', e => {
    if (active?.id !== e.pointerId) return;
    add(e);
    const stroke = active;
    active = null;
    commit(stroke);
    redraw();
  });
  for (const name of ['pointercancel','lostpointercapture']) {
    canvas.addEventListener(name, e => { if (active?.id === e.pointerId) cancel(); });
  }
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  return { redraw, cancel };
}
