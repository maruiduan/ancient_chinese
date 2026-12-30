// All lengths are in grid units. Points are [x,y] on paper and [x,y,z]
// (y up) in space. Animation parameters run from 0 to 1.
export const TAU = 2 * Math.PI;
export const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
export const mix = (a, b, t) => a + (b - a) * t;
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const scale = (a, k) => a.map(x => x * k);
export const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
export const distance = (a, b) => Math.hypot(...sub(a, b));
export const center = points => scale(points.reduce(add), 1 / points.length);
export const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
export function rotate([x, y], angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x * c - y * s, y * c + x * s];
}
export function bounds(points) {
  const x = points.map(p => p[0]), y = points.map(p => p[1]);
  const left = Math.min(...x), top = Math.min(...y);
  const width = Math.max(...x) - left, height = Math.max(...y) - top;
  return { left, top, width, height, middle: [left + width / 2, top + height / 2] };
}
export function regularPolygon(sides, radius = 3) {
  return Array.from({ length: sides }, (_, i) => polar(radius, i * TAU / sides - Math.PI / 2));
}
const det = ([x, y], [u, v]) => x * v - y * u;
const next = (p, i) => p[(i + 1) % p.length];
export const area = p => Math.abs(p.reduce((sum, v, i) => sum + det(v, next(p, i)), 0)) / 2;
export const rightAngle = angle => Math.round(angle) === 90;
function interiorAngle(points,i) {
  const u = sub(points.at(i-1),points[i]), w = sub(next(points,i),points[i]);
  return Math.atan2(Math.abs(det(u,w)),dot(u,w)) * 360 / TAU;
}
export function measure(p) {
  const sides = p.map((v, i) => distance(v, next(p, i)));
  const angles = p.map((_,i) => interiorAngle(p,i));
  const groups = [];
  const ticks = sides.map(side => {
    const equal = length => Math.abs(length - side) < 1e-6;
    if (sides.filter(equal).length < 2) return 0;
    const index = groups.findIndex(equal);
    return index === -1 ? groups.push(side) : index + 1;
  });
  return { sides, angles, ticks, right: angles.map(rightAngle), axes: symmetryAxes(p) };
}

// Every mirror of a convex polygon goes through its vertex centroid and
// either a corner or an edge midpoint. Opposite directions name one line.
export function symmetryAxes(points) {
  const origin = center(points), axes = [];
  for (const [i, point] of points.entries()) {
    for (const through of [point, center([point, next(points, i)])]) {
      const r = distance(through, origin);
      if (r < 1e-8) continue;
      const direction = scale(sub(through, origin), 1 / r);
      if (axes.some(a => Math.abs(dot(a.direction, direction)) > 1 - 1e-8)) continue;
      const axis = { origin, direction };
      if (points.every(p => points.some(q => distance(foldPoint(p, axis, 1), q) < 1e-5))) axes.push(axis);
    }
  }
  return axes;
}
export function foldPoint(p, { origin, direction }, t) {
  const normal = [-direction[1], direction[0]];
  return add(p, scale(normal, dot(sub(p, origin), normal) * (Math.cos(Math.PI * t) - 1)));
}
export function splitPolygon(points, { origin, direction }) {
  const halves = [[], []];
  const signed = p => det(direction, sub(p, origin));
  points.forEach((p, i) => {
    const q = next(points, i), a = signed(p), b = signed(q);
    if (a >= -1e-8) halves[0].push(p);
    if (a <= 1e-8) halves[1].push(p);
    if (a * b < -1e-12) {
      const hit = add(p, scale(sub(q, p), a / (a - b)));
      halves.forEach(half => half.push(hit));
    }
  });
  return halves;
}
export function movable(points, minSide) {
  // Keep all corners strictly convex, including at the whole-degree
  // precision used by the dial, the paper labels and the spoken reading.
  return points.every((p, i) => {
    const q = next(points, i), angle = Math.round(interiorAngle(points,i));
    return angle > 0 && angle < 180 && distance(p, q) >= minSide && points.every(v =>
      v === p || v === q || det(sub(q, p), sub(v, p)) > .06);
  });
}

// Presets snap to the pegs. Regular vertices start between pegs and a full
// grid step can exceed their entire convex range. Follow the pointer until
// the first short edge or flattened corner, even on a fast drag.
export function moveCorner(points, index, target, regular) {
  const from = points[index], next = points.slice();
  const to = target.map((x,i) => {
    const limit = i ? 3 : 4;
    return clamp(regular ? x : Math.round(x),-limit,limit);
  });
  next[index] = to;
  if (!movable(next,.93)) {
    if (!regular) return points;
    let lo = 0, hi = 1;
    const at = t => from.map((v,k)=>mix(v,to[k],t));
    for (let i=0; i<14; i++) {
      const mid = (lo+hi)/2;
      next[index] = at(mid);
      if (movable(next,.93)) lo = mid;
      else hi = mid;
    }
    next[index] = at(lo);
  }
  return distance(from,next[index])>1e-6 ? next : points;
}

// Only translate or turn while the bottom clears the base and its inlay.
// The triangle and trapezoid copies start stacked on the base.
export function blockPose(progress, cut) {
  const start = cut ? .19 : 0, end = .91;
  const travel = clamp((progress-start)/(end-start),0,1);
  const lift = cut ? clamp((progress-.105)/(start-.105),0,1) : 1;
  const lower = clamp((1-progress)/(1-end),0,1);
  const rest = .021, stack = .375, rise = cut ? .24 : .61;
  const bottom = rest+stack*lift*lower+rise*Math.sin(Math.PI*travel);
  return { travel, bottom, start, end, peak:rest+stack+rise };
}

// A right triangle or right trapezoid and its half-turned twin form a
// rectangle. Turn the raised copy around its centroid while sliding it,
// so a long base does not sweep the piece off the workbench.
export function rearrange(kind, b, h, top, t) {
  if (kind === 'parallelogram') {
    const cut = Math.floor(b / 3);
    const fixed = [[cut, 0], [b + cut, 0], [b, h], [cut, h]];
    const moving = [[0, h], [cut, 0], [cut, h]].map(([x, y]) => [x + t * b, y]);
    return { fixed, moving, area: b * h, copies: 1, cut };
  }
  const a = kind === 'triangle' ? 0 : top;
  const fixed = [[0, h], [0, 0], [a, 0], [b, h]];
  if (!a) fixed.splice(1, 1);
  const pivot = center(fixed.slice(-2));
  const origin = center(fixed);
  const pos = add(origin,scale(sub(pivot,origin),2*t));
  const moving = fixed.map(p => add(pos, rotate(sub(p, origin), -Math.PI * t)));
  return { fixed, moving, area: (a + b) * h / 2, copies: 2, pivot };
}

export function tiling(n) {
  const angle = 180 - 360 / n;
  const count = Math.floor(360 / angle);
  return { angle, count, sum: count * angle, gap: 360 - count * angle };
}
export function rolling(d, t) {
  return { radius: d / 2, angle: t * TAU, length: t * Math.PI * d, circumference: Math.PI * d };
}
export function pizza(n, r, t) {
  const half = Math.PI / n;
  const step = r * Math.sin(half), height = r * Math.cos(half);
  // Lift alternate sectors before opening the two fans. The tips follow
  // arcs of increasing radius. In the straight limit their spacing within
  // each row tends to one chord, with a half-chord offset between rows.
  const open = clamp((t-.1)/.6,0,1);
  const join = clamp((t-.75)/.25,0,1);
  const bend = 1-open;
  // Opposite fans already alternate when each has an odd number of
  // sectors. With even counts, shift them a half-sector each way.
  const stagger = n%4 === 0 ? bend : 0;
  const offset = r*(.1*clamp(open*5,0,1) + .48*Math.sin(Math.PI*open)**2);
  const wedges = Array.from({length:n},(_,i) => {
    const sign = i%2 ? 1 : -1;
    const col = Math.floor(i/2)-(n/2-1)/2;
    const phase = half*(4*col-stagger);
    const theta = bend*phase;
    const angle = sign*(Math.PI/2-theta);
    const span = step*open*phase/(2*half);
    const x = span*(theta ? Math.sin(theta)/theta : 1) + sign*step*open/2;
    const y = sign*(mix(offset,-height/2,join) - span*(theta ? 2*Math.sin(theta/2)**2/theta : 0));
    return { tip:[x,y],angle,half,area:half*r*r };
  });
  return { wedges, width: n * step, height, area: Math.PI * r * r };
}

// On paper there is no lift. Open two contiguous semicircles on opposite
// sides of the diameter, then use the same straight rows and join as in 3D.
export function paperSectors(n,r,t) {
  if (t>=.7) return pizza(n,r,t).wedges;
  const open = t/.7, half = Math.PI/n, bend = half*(1-open);
  // Adjacent tips lie on a circle with angular spacing 2*bend. Choose its
  // radius so adjacent arc endpoints meet on their common angle bisector.
  const radius = r*Math.sin(half-bend)/Math.sin(bend);
  const edge = Math.cos((n/2-1)*bend);
  return Array.from({length:n},(_,i) => {
    const sign = i%2 ? 1 : -1;
    const theta = (2*Math.floor(i/2)-(n/2-1))*bend;
    const x = radius*Math.sin(theta)+sign*r*Math.sin(half)*open/2;
    const y = sign*(radius*(Math.cos(theta)-edge)+.1*r*open);
    return { tip:[x,y],angle:sign*(Math.PI/2-theta),half };
  });
}

// Each pair gives a square's column and row on the unfolded sheet.
// The first square stays on the table as the shared edges hinge up.
export const cubeNets = {
  cross: [[0,0], [-1,0], [1,0], [2,0], [0,-1], [0,1]],
  tee: [[0,0], [-1,0], [1,0], [0,1], [0,2], [0,3]],
  zigzag: [[0,0], [1,0], [1,1], [2,1], [2,2], [3,2]],
  step: [[0,0], [-1,0], [1,0], [2,0], [-1,-1], [1,1]],
};
const cuboidHalfHeight = .8;
function boxFaces(kind, net, fold) {
  const [w, h, d] = kind === 'cube' ? [1, 1, 1] : [1.5, cuboidHalfHeight, 1];
  const cells = cubeNets[kind === 'cube' ? net : 'cross'];
  const c = Math.cos(fold * Math.PI / 2), s = Math.sin(fold * Math.PI / 2);
  const frames = [{ p: [0,-h,0], u: [1,0,0], v: [0,0,1], n: [0,1,0], w, d, h }];
  for (const [x, y] of cells.slice(1)) {
    const index = cells.findIndex(([i, j]) => Math.abs(i - x) + Math.abs(j - y) === 1);
    const parent = frames[index], dx = x - cells[index][0], dy = y - cells[index][1];
    const edge = dx ? parent.u : parent.v, sign = dx || dy;
    const bent = add(scale(edge, c), scale(parent.n, sign * s));
    const n = sub(scale(parent.n, c), scale(edge, sign * s));
    const half = dx ? parent.w : parent.d;
    const hinge = add(parent.p, scale(edge, sign * half));
    frames.push({
      p: add(hinge, scale(bent, sign * parent.h)), n, h: half,
      u: dx ? bent : parent.u, v: dy ? bent : parent.v,
      w: dx ? parent.h : parent.w, d: dy ? parent.h : parent.d,
    });
  }
  return frames.map(({ p, u, v, w, d }) => [[-1,-1], [1,-1], [1,1], [-1,1]].map(([i,j]) =>
    add(p, add(scale(u, w * i), scale(v, d * j)))));
}

function pyramidFaces(triangular, fold) {
  const base = triangular ? regularPolygon(3, 1.4) : [[-1,-1], [1,-1], [1,1], [-1,1]];
  const floor = base.map(([x,z]) => [x, -1, z]);
  const sides = base.map((p, i) => {
    const mid = center([p, next(base, i)]), apothem = Math.hypot(...mid);
    const slant = Math.hypot(2, apothem), angle = Math.atan2(2, -apothem) * fold;
    const [x,z] = scale(mid, 1 + slant * Math.cos(angle) / apothem);
    return [floor[i], next(floor, i), [x, -1 + slant * Math.sin(angle), z]];
  });
  return [floor, ...sides];
}

// End flaps of an equilateral triangular prism rise 90 degrees. The
// rectangular walls travel 120 degrees to meet above the base centre.
function prismFaces(fold) {
  const h = Math.sqrt(3), y = -h/2, a = Math.PI*fold/2;
  const [run,rise] = polar(2,fold*TAU/3);
  const faces = [[[-1.4,y,-1],[1.4,y,-1],[1.4,y,1],[-1.4,y,1]]];
  for (const sign of [-1,1]) {
    const x = sign*1.4, z = sign*(1+run);
    faces.push([[-1.4,y,sign],[1.4,y,sign],[1.4,y+rise,z],[-1.4,y+rise,z]]);
    faces.push([[x,y,-1],[x,y,1],[x+sign*h*Math.cos(a),y+h*Math.sin(a),0]]);
  }
  return faces;
}

export function tiltX([x, y, z], a) {
  return [x, ...rotate([y, z], a)];
}
export const roundSolid = kind => kind === 'cone' || kind === 'cylinder';
export const segments = 120;
const cylinderHalfHeight = 1.2;
function curvedFaces(cone, fold) {
  // Bend the paper without stretching its arc. On the cone the sector's
  // radius is the slant height. Its opening angle shrinks as it rolls up.
  const slant = Math.sqrt(5), final = Math.atan(.5);
  const beta = mix(Math.PI / 2, final, fold), apex = [0,1,0];
  function rim(angle, y) {
    if (!cone) {
      if (fold === 0) return [angle, y, 1];
      const [z, x] = polar(1 / fold, angle * fold);
      return [x, y, 1 + z - 1 / fold];
    }
    const radius = slant * Math.sin(beta);
    const [z, x] = polar(radius, angle / radius);
    return add(apex, tiltX([x, -slant * Math.cos(beta), z], beta - final));
  }
  const half = cone ? 1 : cylinderHalfHeight;
  const faces = [];
  for (let i = 0; i < segments; i++) {
    const a = TAU * (i / segments - .5), b = a + TAU / segments;
    const panel = [rim(a, -half), rim(b, -half)];
    faces.push(panel.concat(cone ? [apex] : [rim(b, half), rim(a, half)]));
  }
  // The circular caps pivot about the middle of the unrolled rim.
  for (const y of cone ? [-1] : [-1, 1]) {
    const angle = mix(cone ? final : 0, -Math.PI / 2, fold);
    faces.push(regularPolygon(segments, 1).map(([x, v]) =>
      [x, y * half + y * (1 + v) * Math.cos(angle), 1 + (1 + v) * Math.sin(angle)]));
  }
  return faces;
}
export function solidFaces(kind, fold = 1, net = 'cross') {
  if (kind === 'cube' || kind === 'cuboid') return boxFaces(kind, net, fold);
  if (kind === 'prism') return prismFaces(fold);
  if (roundSolid(kind)) return curvedFaces(kind === 'cone', fold);
  return pyramidFaces(kind === 'tetrahedron', fold);
}

// Project intersections into an orthonormal frame on the cutting plane.
// The convex hull removes repeated hits and collinear seams on curved caps.
function hull(points) {
  const sorted = [...points].sort((a,b) => a[0] - b[0] || a[1] - b[1]);
  function chain(list) {
    const out = [];
    for (const p of list) {
      while (out.length > 1 && det(sub(out.at(-1), out.at(-2)), sub(p, out.at(-1))) < 1e-8) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  }
  return [...chain(sorted), ...chain(sorted.reverse())];
}

export function crossSection(kind, height = 0, tilt = 0, diagonal = false) {
  // The exact body diagonal is the 55-degree detent on the slider.
  const angle = diagonal && tilt === 55 ? Math.atan(Math.SQRT2) : tilt * Math.PI / 180;
  const [c, s] = polar(1, angle), a = diagonal ? Math.SQRT1_2 : 1, b = diagonal ? a : 0;
  const normal = [a*s, c, b*s], u = [b, 0, -a], v = [a*c, -s, b*c];
  const heightVector = scale(normal, kind === 'cuboid' ? cuboidHalfHeight : 1);
  const origin = scale(heightVector, height);
  const inSpace = ([x,y]) => add(origin, add(scale(u, x), scale(v, y)));
  const hits = [];
  const signed = p => dot(sub(p, origin), normal);
  const faces = solidFaces(kind);
  for (const face of faces) {
    face.forEach((p, i) => {
      const q = next(face, i), a = signed(p), b = signed(q);
      if (Math.abs(a) > 1e-8 && a * b >= 0) return;
      const hit = Math.abs(a) <= 1e-8 ? p : add(p, scale(sub(q,p), a / (a - b)));
      const local = sub(hit, origin);
      hits.push([dot(local, u), dot(local, v)].map(x => Math.round(x * 1e9) / 1e9));
    });
  }
  const polygon = hull(hits);
  const points = polygon.map(inSpace);
  let name;
  if (polygon.length < 3) name = 'empty';
  else if (roundSolid(kind)) {
    // On a unit-radius cap, signed distances span the centre distance ± sin(tilt).
    // Only a chord clips the curve. The number of ribs hit is a drawing detail.
    const cutsCap = y => Math.abs(signed([0, y, 0])) < Math.abs(s) - 1e-9;
    const clipped = kind === 'cone' ? cutsCap(-1) :
      cutsCap(-cylinderHalfHeight) || cutsCap(cylinderHalfHeight);
    if (tilt === 0) name = 'circle';
    else if (kind === 'cylinder' && tilt === 90) name = 'rectangle';
    else if (kind === 'cone' && clipped && Math.abs(signed([0, 1, 0])) < 1e-6) name = 'triangle';
    else name = clipped ? 'curve' : 'ellipse';
  } else if (polygon.length === 3) name = 'triangle';
  else if (polygon.length === 4) {
    const { angles, sides } = measure(polygon);
    if (angles.every(a => Math.abs(a - 90) < .001))
      name = Math.abs(sides[0] - sides[1]) < .0001 ? 'square' : 'rectangle';
    else {
      const edges = polygon.map((p,i) => sub(next(polygon, i), p));
      const pairs = [0, 1].filter(i => Math.abs(det(edges[i], edges[i + 2])) < 1e-5 * sides[i] * sides[i + 2]);
      name = ['quadrilateral', 'trapezoid', 'parallelogram'][pairs.length];
    }
  } else if (polygon.length === 5) name = 'pentagon';
  else if (polygon.length === 6 && measure(polygon).ticks.every(n => n === 1)) name = 'regularHexagon';
  else name = 'hexagon';
  // The pane moves only along its normal. Project the entire solid once
  // per orientation so the frame and handle stay fixed during a slide.
  const vertices = faces.flat();
  const reach = axis => Math.max(1.6,...vertices.map(p=>Math.abs(dot(p,axis))+.12));
  const x = reach(u), y = reach(v);
  const plane = [[-x,-y], [x,-y], [x,y], [-x,y]].map(inSpace);
  return { polygon, points, plane, name, normal, origin, heightVector };
}

// In this order: two large, one medium, two small, square, parallelogram.
// A small triangle has unit legs. Each outline is a dissection, so the
// pieces themselves also define exact, reachable snap destinations.
export const tangramPieces = [
  [[0,0],[2,0],[0,2]], [[0,0],[2,0],[2,2]], [[0,0],[2,0],[1,1]],
  [[0,0],[1,0],[0,1]], [[0,0],[1,0],[1,1]], [[0,0],[1,0],[1,1],[0,1]],
  [[0,0],[1,0],[2,1],[1,1]],
];
export const puzzles = {
  cat: [
    [[0,1],[2,3],[0,5]], [[0,5],[4,5],[2,3]], [[2,3],[4,3],[4,5]],
    [[0,-1],[0,1],[1,0]], [[1,0],[2,-1],[2,1]], [[0,1],[1,0],[2,1],[1,2]],
    [[4,5],[5,4],[5,2],[4,3]],
  ].map(piece => piece.map(p => scale(p, Math.SQRT1_2))),
  rocket: [
    [[0,1],[2,1],[0,3]], [[2,1],[0,3],[2,3]], [[0,1],[1,0],[2,1]],
    [[-1,3],[0,2],[0,3]], [[2,2],[3,3],[2,3]], [[.5,3],[1.5,3],[1.5,4],[.5,4]],
    [[.5,4],[1.5,4],[2.5,5],[1.5,5]],
  ],
  sailboat: [
    [[.35,3],[2.35,1],[2.35,3]], [[2.65,1],[2.65,3],[4.65,3]], [[2,3],[4,3],[3,4]],
    [[0,3],[1,3],[1,4]], [[2,3],[2,4],[3,4]], [[1,3],[2,3],[2,4],[1,4]],
    [[4,3],[5,3],[4,4],[3,4]],
  ],
  house: [
    [[0,2],[2,0],[2,2]], [[2,0],[2,2],[4,2]], [[1,2],[3,2],[2,3]],
    [[1,2],[1,3],[2,3]], [[2,4],[3,3],[3,4]], [[1,3],[2,3],[2,4],[1,4]],
    [[2,3],[3,2],[3,3],[2,4]],
  ],
};
export function placePiece(piece, pos, turns = 0, flipped = false) {
  const origin = center(piece);
  return piece.map(p => {
    const [x,y] = sub(p, origin);
    return add(pos, rotate([flipped ? -x : x, y], turns * Math.PI / 4));
  });
}
export function contains(polygon, point) {
  const sides = polygon.map((p,i) => det(sub(next(polygon,i),p),sub(point,p)));
  return sides.every(n => n >= -1e-8) || sides.every(n => n <= 1e-8);
}

// Match the actual corners, including the two possible handednesses of
// the parallelogram. A snapped piece can be picked up again in this pose.
export function matchingPose(piece, target) {
  for (const flipped of [false,true]) {
    for (let turns=0; turns<8; turns++) {
      const candidate = placePiece(piece,center(target),turns,flipped);
      if (candidate.every(p => target.some(q => distance(p,q)<1e-7))) return { turns, flipped };
    }
  }
  return null;
}

// Keep the original puzzle collection available to existing callers.
export const silhouettes = {
  square: [
    [[0,0],[0,4],[2,2]], [[0,4],[4,4],[2,2]], [[2,0],[4,0],[4,2]],
    [[0,0],[2,0],[1,1]], [[2,2],[3,1],[3,3]], [[1,1],[2,0],[3,1],[2,2]],
    [[3,1],[4,2],[4,4],[3,3]],
  ].map(piece => piece.map(p => scale(p,Math.SQRT1_2))),
  cat:puzzles.cat, boat:puzzles.sailboat, house:puzzles.house,
  swan: [
    [[0,0],[2,0],[2,2]], [[2,0],[4,0],[2,2]], [[2,-2],[4,-2],[3,-1]],
    [[3,0],[4,-1],[4,0]], [[2,-3],[2,-2],[1,-2]], [[2,-3],[3,-3],[3,-2],[2,-2]],
    [[3,0],[4,-1],[4,-2],[3,-1]],
  ],
  rocket:puzzles.rocket,
};
