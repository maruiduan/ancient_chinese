const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const intervals = 24;

// Pair positions by distance travelled, regardless of pointer speed or density.
function measure(points, jitter) {
  const path = [points[0]], lengths = [0];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const step = distance(path.at(-1), points[i]);
    if (!step || (step < jitter && i < points.length - 1)) continue;
    length += step;
    path.push(points[i]);
    lengths.push(length);
  }
  if (!length) return null;

  const samples = [path[0]];
  for (let i = 1, j = 1; i < intervals; i++) {
    const at = length * i / intervals;
    while (lengths[j] < at) j++;
    const t = (at - lengths[j - 1]) / (lengths[j] - lengths[j - 1]);
    const [x, y] = path[j - 1];
    samples.push([x + t * (path[j][0] - x), y + t * (path[j][1] - y)]);
  }
  samples.push(path.at(-1));
  const dx = path.at(-1)[0] - path[0][0], dy = path.at(-1)[1] - path[0][1];
  return { length, samples, dx, dy };
}

// Coordinates are in the 1000-unit writing square. Filter a few screen pixels
// of finger jitter before measuring, but always keep the actual lift point.
export function matchesStroke(input, target) {
  if (input.length < 2 || target.length < 2) return false;
  const drawn = measure(input, 16), guide = measure(target, 0);
  if (!drawn || !guide) return false;
  if (drawn.length < guide.length * 0.52 || drawn.length > guide.length * 1.65 + 24) return false;

  // Direction matters even for a dot short enough to fit inside the tolerance.
  // A straight diagonal across a small bend can share both endpoints, so
  // compare how much shorter the end-to-end distance is than the full path.
  const dot = drawn.dx * guide.dx + drawn.dy * guide.dy;
  const span = Math.hypot(drawn.dx, drawn.dy), expected = Math.hypot(guide.dx, guide.dy);
  if (dot <= 0.45 * span * expected || span / drawn.length > expected / guide.length + 0.22) return false;

  // Neighbouring short strokes are often close together. Long sweeps allow
  // more drift, but a single large shortcut across a turn still fails.
  const tolerance = Math.min(84, 52 + guide.length * 0.07);
  const errors = drawn.samples.map((p, i) => distance(p, guide.samples[i]));
  return Math.max(...errors) <= tolerance * 1.5 &&
    errors.reduce((sum, error) => sum + error, 0) <= tolerance * errors.length;
}
