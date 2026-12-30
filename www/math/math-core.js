// Numbers in the models are in mathematical units. Renderers own all pixel conversions.
export const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t);

function positiveInteger(n) {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('Expected a positive integer');
  return n;
}

// Each pan is [number of identical boxes, known mass].
export const balances = [
  [[1, 3], [0, 7]], [[2, 2], [0, 10]], [[3, 1], [0, 13]], [[2, 3], [1, 8]],
];
export function solve([[a, b], [c, d]]) {
  return a === c ? null : (d - b) / (a - c);
}
export const mass = ([boxes, units], x) => boxes * x + units;
export const imbalance = ([left, right], x) => mass(left, x) - mass(right, x);
export function isolated(pans, x) {
  return !imbalance(pans, x) && pans.some(([b, u]) => b === 1 && u === 0)
    && pans.some(([b]) => b === 0);
}
export function splitFactor(pans) {
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  return Math.max(1, pans.flat().reduce(gcd));
}
export function operate(pans, action) {
  const n = splitFactor(pans);
  if (action === 'split') return n > 1 ? pans.map(p => p.map(v => v / n)) : null;
  const column = ['box', 'unit'].indexOf(action);
  if (column < 0 || pans.some(p => !p[column])) return null;
  return pans.map(p => p.map((v, i) => i === column ? v - 1 : v));
}
export function weights(units) {
  if (!Number.isSafeInteger(units) || units < 0) throw new RangeError('Invalid mass');
  const pieces = [];
  for (const size of [5, 2, 1]) {
    while (units >= size) {
      pieces.push(size);
      units -= size;
    }
  }
  return pieces;
}

// The small factors increase while their partners decrease. Keep a square's
// middle factor just once, but include both orientations of every other pair.
export function divisors(n) {
  positiveInteger(n);
  const small = [], large = [];
  for (let d = 1; d * d <= n; d++) {
    if (n % d) continue;
    small.push(d);
    if (d !== n / d) large.push(n / d);
  }
  return small.concat(large.reverse());
}
export const factorPairs = n => divisors(n).map(rows => [rows, n / rows]);
export const isPrime = n => Number.isSafeInteger(n) && n > 1 && divisors(n).length === 2;

export function paritySum(a, b = 0) {
  if (![a, b, a + b].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new RangeError('Expected whole block counts');
  }
  const tails = a % 2 + b % 2;
  const formedPair = tails === 2;
  const pairs = Math.floor(a / 2) + Math.floor(b / 2) + Number(formedPair);
  return { sum: a + b, pairs, leftover: tails % 2, formedPair };
}

export function squareGnomons(k) {
  return Array.from({ length: positiveInteger(k) }, (_, i) => 2 * i + 1);
}
export function triangularNumber(k) {
  positiveInteger(k);
  return k * (k + 1) / 2;
}

export const jumps = [[3, 8], [-4, -1], [5, 2], [-3, 4]];
export const jumpStart = ([step, target]) => target - step;
export const hop = (x, step) => clamp(x + step, -10, 10);
export const floorName = n => n < 0 ? 'B' + -n : n ? n + 'F' : '0';
export const zooms = [1, 2, 4, 10];
export function fraction(x, denominator) {
  positiveInteger(denominator);
  const parts = Math.round(clamp(x, 0, 1) * denominator);
  const value = parts / denominator;
  let a = parts, b = denominator;
  while (b) [a, b] = [b, a % b];
  const label = value === 0 || value === 1 ? String(value) : (parts / a) + '/' + (denominator / a);
  return { parts, value, label };
}

export const slices = [4, 8, 16, 32, 64, 128];
// Congruent sectors with unit radius. Adjacent radii of the two rows coincide.
export function circlePieces(n) {
  if (positiveInteger(n) % 2) throw new RangeError('Even sector count required');
  const half = Math.PI / n, s = Math.sin(half), h = Math.cos(half);
  const pieces = Array.from({ length: n }, (_, i) => ({
    from: -Math.PI / 2 + (i + .5) * 2 * half,
    to: (i % 2 ? 1 : -1) * Math.PI / 2,
    x: (i - (n - 1) / 2) * s,
    y: (i % 2 ? -1 : 1) * h / 2,
  }));
  return { half, width: n * s, height: h, pieces };
}

// Normalized horizontal position over a ten-unit plot. Areas are exact integrals.
export const hills = [
  { f: t => 1 + 16 * t * (1 - t), area: 10 * (1 + 16 / 6) },
  { f: t => .8 + 5 * Math.exp(-3 * t), area: 10 * (.8 + 5 * (1 - Math.exp(-3)) / 3) },
  { f: t => 2 + 1.3 * Math.sin(3 * Math.PI * t) + 3 * t * (1 - t),
    area: 10 * (2.5 + 2.6 / (3 * Math.PI)) },
];
export function riemann({ f, area }, n) {
  positiveInteger(n);
  const heights = Array.from({ length: n }, (_, i) => f((i + .5) / n));
  const sum = heights.reduce((a, b) => a + b, 0) * 10 / n;
  return { heights, sum, area, accuracy: 100 * (1 - Math.abs(sum - area) / area) };
}

// x runs from 0 to 10. Keep each analytic derivative alongside its track.
export const tracks = [
  { f: x => 2.5 - 1.75 * Math.cos(.4 * Math.PI * x),
    slope: x => .7 * Math.PI * Math.sin(.4 * Math.PI * x), flat: [0, 2.5, 5, 7.5, 10], steep: 3.75 },
  { f: x => 2.6 + 2.1 * Math.cos(Math.PI * (x - 1) / 8),
    slope: x => -2.1 * Math.PI / 8 * Math.sin(Math.PI * (x - 1) / 8), flat: [1, 9], steep: 5 },
  { f: x => 2.3 + 1.15 * Math.sin(.6 * Math.PI * x),
    slope: x => .69 * Math.PI * Math.cos(.6 * Math.PI * x),
    flat: Array.from({ length: 6 }, (_, i) => (i + .5) * 5 / 3), steep: 5 },
];

export function volume(a, b, c) {
  [a, b, c].forEach(positiveInteger);
  return { layer: a * b, total: a * b * c,
    power: a === b && b === c ? 3 : a === b && c === 1 ? 2 : 0 };
}

// Clip polygons against a grid line, keeping the nonnegative half-plane.
function clip(poly, distance) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], dp = distance(p), dq = distance(q);
    if (dp >= 0) out.push(p);
    if (dp * dq < 0) out.push(p.map((v, k) => mix(v, q[k], dp / (dp - dq))));
  });
  return out;
}
export function polygonArea(poly) {
  return Math.abs(poly.reduce((sum, [x, y], i) => {
    const [u, v] = poly[(i + 1) % poly.length];
    return sum + x * v - u * y;
  }, 0)) / 2;
}

// The two squares side by side (top edges aligned) tile the plane by
// translations of u=(-a,b), v=(b,a). Cut along that lattice and translate
// each fragment into one cell. Works even for irrational hypotenuses.
export function dissection(a, b) {
  positiveInteger(a);
  positiveInteger(b);
  const c2 = a * a + b * b;
  const u = [-a, b], v = [b, a];
  const point = (s, t) => [a + s * u[0] + t * v[0], s * u[1] + t * v[1]];
  const target = [point(0, 0), point(1, 0), point(1, 1), point(0, 1)];
  const squares = [
    [[0, 0], [a, 0], [a, -a], [0, -a]],
    [[0, 0], [-b, 0], [-b, b], [0, b]],
  ];
  const pieces = [];
  squares.forEach((source, side) => {
    const dx = side ? a + b : 0, dy = side ? -b : 0;
    const projection = ([x, y], axis) => ((x + dx - a) * axis[0] + (y + dy) * axis[1]) / c2;
    const cells = axis => source.map(p => Math.floor(projection(p, axis)));
    const s = cells(u), t = cells(v);
    for (let i = Math.min(...s); i <= Math.max(...s); i++) {
      for (let j = Math.min(...t); j <= Math.max(...t); j++) {
        let poly = source;
        for (const [axis, k] of [[u, i], [v, j]]) {
          poly = clip(poly, p => projection(p, axis) - k);
          poly = clip(poly, p => k + 1 - projection(p, axis));
        }
        if (polygonArea(poly) > 1e-9) pieces.push({ side, poly,
          dx: dx - i * u[0] - j * v[0], dy: dy - i * u[1] - j * v[1] });
      }
    }
  });
  return { c: Math.sqrt(c2), c2, target, squares, pieces };
}

export function angles(vertices) {
  if (vertices.length !== 3 || vertices.some(([x, y], i) => {
    const [u, v] = vertices[(i + 1) % 3];
    return !Number.isFinite(x + y) || (x === u && y === v);
  })) throw new RangeError('Three distinct vertices required');
  const arcs = vertices.map(([x, y], i) => {
    const direction = ([u, v]) => Math.atan2(v - y, u - x);
    const start = direction(vertices[(i + 1) % 3]);
    const diff = direction(vertices[(i + 2) % 3]) - start;
    const turn = Math.atan2(Math.sin(diff), Math.cos(diff));
    return { start: start + Math.min(0, turn), angle: Math.abs(turn) };
  });
  // Largest remainders keep the displayed whole degrees summing to exactly 180.
  const raw = arcs.map(a => a.angle * 180 / Math.PI);
  const degrees = raw.map(Math.floor);
  const order = [0, 1, 2].sort((a, b) => (raw[b] - degrees[b]) - (raw[a] - degrees[a]));
  const missing = 180 - degrees.reduce((a, b) => a + b, 0);
  for (let i = 0; i < missing; i++) degrees[order[i]]++;
  return arcs.map((a, i) => ({ ...a, degrees: degrees[i] }));
}

export function pascal(rows) {
  if (!Number.isInteger(rows) || rows < 0 || rows > 52) throw new RangeError('Invalid row');
  const triangle = [[1]];
  for (let i = 1; i <= rows; i++) {
    const prev = triangle[i - 1];
    triangle.push(Array.from({ length: i + 1 }, (_, k) => (prev[k - 1] || 0) + (prev[k] || 0)));
  }
  return triangle;
}
export const binomial = rows => pascal(rows).at(-1).map(n => n / 2 ** rows);

// Galton board in peg-spacing units. A shallow guide between rows keeps
// each flight in one of the two adjacent channels of an ideal Galton board.
export const board = { rows: 8, pitch: .84, gravity: 24, ball: .188, peg: .117 };
const jitter = random => (random() < .5 ? -1 : 1) * (.02 + random() * .018);
export function marble(random = Math.random) {
  return { x: jitter(random), y: -1.15, vx: 0, vy: 0, ax: 0, row: 0, pegX: 0 };
}

// Advance in small substeps to avoid tunnelling through a peg at low frame rates.
export function advance(ball, seconds, random = Math.random) {
  const { rows, pitch, gravity } = board;
  const radius = board.peg + board.ball;
  const steps = Math.ceil(seconds * 240), dt = seconds / steps;
  for (let i = 0; i < steps; i++) {
    ball.x += ball.vx * dt + ball.ax * dt * dt / 2;
    ball.vx += ball.ax * dt;
    ball.y += ball.vy * dt + gravity * dt * dt / 2;
    ball.vy += gravity * dt;
    if (ball.row === rows) {
      if (ball.y >= rows * pitch) return clamp(Math.round(ball.x + rows / 2), 0, rows);
      continue;
    }
    const dx = ball.x - ball.pegX, dy = ball.y - ball.row * pitch;
    const distance = Math.hypot(dx, dy);
    if (distance > radius) continue;
    const nx = dx / distance, ny = dy / distance;
    const impulse = 1.36 * Math.max(0, -ball.vx * nx - ball.vy * ny);
    const friction = .8 * (ball.vx * ny - ball.vy * nx);
    ball.x += nx * (radius - distance);
    ball.y += ny * (radius - distance);
    ball.vx += impulse * nx - friction * ny;
    ball.vy += impulse * ny + friction * nx;

    ball.pegX += nx > 0 ? .5 : -.5;
    ball.row++;
    // Aim at the next peg with a small random contact offset. The vertical
    // component and flight time come from the impact and free fall above.
    const offset = ball.row === rows ? 0 : jitter(random);
    const drop = ball.row * pitch - ball.y - (ball.row === rows ? 0 : Math.sqrt(radius**2 - offset**2));
    const flight = (Math.sqrt(ball.vy**2 + 2 * gravity * drop) - ball.vy) / gravity;
    // The channel nudges the rebound toward the next row over the whole
    // flight, keeping the actual outgoing speed from the impulse.
    ball.ax = 2 * (ball.pegX + offset - ball.x - ball.vx * flight) / (flight * flight);
  }
  return null;
}
