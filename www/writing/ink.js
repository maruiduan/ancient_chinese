// Trace one outline along both sides of the nib. Its direction straddles
// each sample to smooth the curves. Endpoints and tight hooks stay rounded.
function outline(ctx, line) {
  const back = [], caps = [];
  for (let i = 0; i < line.length; i++) {
    const [x, y, r] = line[i];
    const before = line[i - 1] || line[i], after = line[i + 1] || line[i];
    const dx = after[0] - before[0], dy = after[1] - before[1];
    const scale = r / (Math.hypot(dx, dy) || 1);
    ctx.lineTo(x + dy * scale, y - dx * scale);
    back.push(x - dy * scale, y + dx * scale);
    if ((x - before[0]) * (after[0] - x) + (y - before[1]) * (after[1] - y) <= 0) {
      caps.push(line[i]);
    }
  }
  for (let i = back.length - 2; i >= 0; i -= 2) ctx.lineTo(back[i], back[i + 1]);
  ctx.closePath();
  for (const [x, y, r] of caps) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
}

// Samples are [x, y, pressure, time in ms] on the 1000-unit grid.
export function drawInk(ctx, points, tool, finished = false) {
  if (!points.length) return;
  const brush = tool === 'brush';
  const [x0, y0, pressure = 0.5] = points[0];
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i], [px, py] = points[i - 1];
    lengths.push(lengths[i - 1] + Math.hypot(x - px, y - py));
  }
  const total = lengths.at(-1);
  // Measure the taper by distance rather than sample count. A tap stays a dot.
  const taper = s => total < 14 ? 0.75 : Math.min(1,
    0.34 + s / (brush ? 60 : 25), finished ? 0.09 + (total - s) / (brush ? 86 : 34) : 1);

  ctx.save();
  ctx.fillStyle = '#282723';
  ctx.beginPath();
  let radius = brush ? 11 + 28 * pressure : 6;
  const line = [[x0, y0, radius * taper(0)]];
  for (let i = 1; i < points.length; i++) {
    const [u, v, p = 0.5, time] = points[i];
    const distance = lengths[i] - lengths[i - 1];
    if (!distance) continue;
    const before = radius;
    if (brush) {
      const dt = Math.max(1, time - points[i - 1][3]);
      const speed = distance / dt;
      const target = (11 + 28 * p) * (0.5 + 0.7 / (1 + speed / 1.4));
      radius += (target - radius) * (1 - Math.exp(-dt / 32));
    }
    // A fast flick may contain only two events. Still give it a full middle.
    const steps = Math.ceil(distance / 14);
    const [px, py] = points[i - 1];
    for (let j = 1; j <= steps; j++) {
      const t = j / steps;
      const nx = px + (u - px) * t, ny = py + (v - py) * t;
      const nr = (before + (radius - before) * t) * taper(lengths[i - 1] + distance * t);
      line.push([nx, ny, nr]);
    }
  }
  outline(ctx, line);
  ctx.fill();
  ctx.restore();
}
