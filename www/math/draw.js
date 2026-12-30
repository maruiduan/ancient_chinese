// Drawing helpers use CSS pixels. createStage handles the backing-store scale.
export const ink = '#24221e', soft = '#4b4942', muted = '#625c52', rule = '#ddd6c7';
export const jade = '#245e52', red = '#9b3325', gold = '#835118', paper = '#fffdf8';
export const mint = '#d2e5d9', wheat = '#f0d3a1', coral = '#efc8b9';
export const tau = Math.PI * 2;
export function path(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  if (fill) ctx.closePath();
  paint(ctx, fill, stroke, width);
}
export function paint(ctx, fill, stroke, width = 1) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(); }
}
export function line(ctx, x, y, u, v, color = ink, width = 1) {
  path(ctx, [[x, y], [u, v]], null, color, width);
}
export function rect(ctx, x, y, w, h, r, fill, stroke, width) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  paint(ctx, fill, stroke, width);
}
export function dot(ctx, x, y, r, fill, stroke, width) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  paint(ctx, fill, stroke, width);
}
export function label(ctx, text, x, y, color = ink, size = 15, align = 'center', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
export function grid(ctx, x, y, w, h, cols, rows) {
  for (let i = 0; i <= cols; i++) line(ctx, x + w * i / cols, y, x + w * i / cols, y + h, rule, .7);
  for (let i = 0; i <= rows; i++) line(ctx, x, y + h * i / rows, x + w, y + h * i / rows, rule, .7);
}
