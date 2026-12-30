import { add, scale, sub, bounds, clamp } from './geometry-core.js';
export const ink = '#24221e', paper = '#fffdf6', red = '#9b3325', gold = '#b67b24',
  jade = '#2f6f5e', blue = '#365c7d';
export const fmt = n => String(+n.toFixed(2));

export function path(c, points, fill, stroke = ink, width = 1.6, closed = true) {
  if (!points.length) return;
  c.beginPath();
  points.forEach(([x,y]) => c.lineTo(x,y));
  if (closed) c.closePath();
  finish(c, fill, stroke, width);
}
export function finish(c, fill, stroke, width) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
export function line(c, a, b, color = ink, width = 1.5, dash = []) {
  c.setLineDash(dash);
  path(c, [a,b], null, color, width, false);
  c.setLineDash([]);
}
export function dot(c, [x,y], r, fill, stroke, width = 1.5) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  finish(c, fill, stroke, width);
}
export function grid(c, w, h, step, [x,y], color = '#e6e0d2') {
  c.beginPath();
  for (let i = x % step; i < w; i += step) { c.moveTo(i,0); c.lineTo(i,h); }
  for (let j = y % step; j < h; j += step) { c.moveTo(0,j); c.lineTo(w,j); }
  c.strokeStyle = color;
  c.lineWidth = 1;
  c.stroke();
}
export function hatch(c, points, color, step = 8) {
  path(c, points, null, null);
  c.save();
  c.clip();
  const { left, top, width, height } = bounds(points);
  for (let x = left - height; x <= left + width; x += step)
    line(c, [x,top + height], [x + height,top], color, 1);
  c.restore();
}
export function fit(points, w, h, pad = 28) {
  const { width, height, middle } = bounds(points);
  const unit = Math.min((w - 2 * pad) / width, (h - 2 * pad) / height);
  const origin = sub([w / 2, h / 2], scale(middle, unit));
  return { unit, origin, map: p => add(origin, scale(p, unit)) };
}

// Reserve space around knobs and previously printed text. Prefer the first
// position, then slide a crowded measurement into the surrounding margin.
export function lettering(c, w, h) {
  const boxes = [];
  function reserve([x,y], width, height) {
    boxes.push({ x, y, width, height });
  }
  function label(text, [x,y], color = ink, size = 16, background = paper) {
    c.font = '600 ' + size + 'px Georgia, "Noto Serif CJK SC", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const width = c.measureText(text).width + 9, height = size + 7;
    for (let r = 0; r < Math.max(w,h); r += 6) {
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        const left = clamp(x + r * Math.cos(a), width / 2 + 3, w - width / 2 - 3);
        const top = clamp(y + r * Math.sin(a), height / 2 + 3, h - height / 2 - 3);
        if (boxes.some(b => 2 * Math.abs(b.x-left) < width+b.width && 2 * Math.abs(b.y-top) < height+b.height)) continue;
        reserve([left,top], width, height);
        if (background) {
          c.beginPath();
          c.roundRect(left-width/2, top-height/2, width, height, 4);
          c.fillStyle = background;
          c.fill();
        }
        c.fillStyle = color;
        c.fillText(text, left, top + .5);
        return;
      }
    }
  }
  return { reserve, label };
}
