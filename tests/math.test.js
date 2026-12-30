'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const math = require('../www/math/math-core.js');
const { blockStyle, numberParts, numberStripe } = require('../www/math/number-blocks.js');
const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) < tolerance, a + ' ≠ ' + b);
const sum = a => a.reduce((acc, x) => acc + x, 0);

test('Each puzzle has the advertised unique solution and legal steps preserve equality', () => {
  const solutions = [4, 4, 4, 5];
  const paths = [
    ['unit','unit','unit'], ['unit','unit','split'], ['unit','split'], ['box','unit','unit','unit'],
  ];
  math.balances.forEach((initial, i) => {
    const x = math.solve(initial);
    assert.equal(x, solutions[i]);
    assert.equal(math.imbalance(initial, x), 0);
    let pans = initial;
    for (const op of paths[i]) {
      assert.equal(math.isolated(pans, x), false);
      const before = structuredClone(pans);
      const next = math.operate(pans, op);
      assert.deepEqual(before, pans);
      assert.ok(next);
      assert.equal(math.solve(next), x);
      assert.equal(math.imbalance(next, x), 0);
      pans = next;
    }
    assert.ok(math.isolated(pans, x));
    assert.deepEqual(pans, [[1,0],[0,x]]);
    for (const op of ['unit','box','split']) assert.equal(math.operate(pans, op), null);
  });
});

test('Balanced boxes, impossible moves and the sign of a one-sided change', () => {
  assert.equal(math.solve([[1,3],[1,4]]), null);
  assert.equal(math.solve([[1,0],[1,0]]), null);
  assert.equal(math.operate([[0,2],[1,0]], 'unit'), null);
  assert.equal(math.operate([[0,2],[1,0]], 'box'), null);
  assert.equal(math.splitFactor([[3,0],[0,12]]), 3);
  assert.equal(math.splitFactor([[0,0],[0,0]]), 1);
  assert.equal(math.imbalance([[1,0],[0,4]],3), -1);
  assert.equal(math.imbalance([[1,2],[0,4]],3), 1);
  assert.ok(math.isolated([[0,3],[1,0]],3));
  assert.ok(!math.isolated([[0,3],[1,0]],4));
  for (let n = 0; n <= 40; n++) {
    assert.equal(sum(math.weights(n)), n);
    assert.ok(math.weights(n).every(k => [1,2,5].includes(k)));
  }
  assert.throws(() => math.weights(-1), RangeError);
});

test('Every rectangle has one button per orientation and no duplicate square', () => {
  assert.deepEqual(math.factorPairs(12), [[1,12],[2,6],[3,4],[4,3],[6,2],[12,1]]);
  assert.deepEqual(math.divisors(36), [1,2,3,4,6,9,12,18,36]);
  const primes = [];
  for (let n = 1; n <= 36; n++) {
    const factors = Array.from({ length: n }, (_, i) => i + 1).filter(i => n % i === 0);
    assert.deepEqual(math.divisors(n), factors);
    assert.deepEqual(math.factorPairs(n), factors.map(rows => [rows, n / rows]));
    if (math.isPrime(n)) primes.push(n);
  }
  assert.deepEqual(primes, [2,3,5,7,11,13,17,19,23,29,31]);
  assert.equal(math.isPrime(97), true);
  assert.equal(math.isPrime(121), false);
});

test('Each small number has its own palette, including seven bands and three rows of slate', () => {
  const colors = [null, '#d93829', '#e87d1e', '#ebc026', '#389948', '#2b78c5', '#7848b8',
    '#4849a4', '#c2367c', '#8d969f', '#fffdf8'];
  for (let n = 1; n <= 10; n++) {
    const tiles = Array.from({ length: n }, (_, i) => blockStyle(n, i));
    const expected = n === 7 ? [1,2,3,4,5,7,6].map(i => colors[i]) :
      n === 9 ? ['#adb5bd', '#8d969f', '#6d757d'].flatMap(c => [c,c,c]) : Array(n).fill(colors[n]);
    assert.deepEqual(tiles.map(tile => tile.fill), expected);
    assert.ok(tiles.every(tile => tile.kind === n));
    for (const color of new Set(expected)) assert.ok(numberStripe(n).includes(n === 10 ? colors[1] : color));
  }
  assert.equal(blockStyle(10).edge, colors[1]);
});

test('Tens and units retain their colours when a number is laid out in a bar or in pairs', () => {
  assert.deepEqual(numberParts(12), [10,2]);
  assert.deepEqual(numberParts(23), [10,10,3]);
  assert.deepEqual(numberParts(30), [10,10,10]);
  for (let n = 1; n <= 36; n++) {
    const parts = numberParts(n);
    assert.equal(sum(parts), n);
    assert.equal(parts.filter(k => k === 10).length, Math.floor(n/10));
    if (n%10) assert.equal(parts.at(-1), n%10);
    assert.deepEqual(Array.from({ length: n }, (_, i) => blockStyle(n, i)),
      parts.flatMap(k => Array.from({ length: k }, (_, i) => blockStyle(k, i))));
  }
});

test('Pairing preserves every block and only two odd tails can make a new pair', () => {
  for (let a = 1; a <= 15; a++) {
    assert.deepEqual(math.paritySum(a), { sum: a, pairs: Math.floor(a/2), leftover: a%2, formedPair: false });
    for (let b = 1; b <= 15; b++) {
      const result = math.paritySum(a, b);
      assert.deepEqual(result, math.paritySum(b, a));
      assert.equal(result.sum, a + b);
      assert.equal(result.pairs, Math.floor((a + b) / 2));
      assert.equal(result.leftover, (a + b) % 2);
      assert.equal(2 * result.pairs + result.leftover, a + b);
      assert.equal(result.formedPair, a % 2 === 1 && b % 2 === 1);
    }
  }
});

test('Odd L layers fill squares and two inverted stairs fill consecutive-sided rectangles', () => {
  assert.deepEqual(math.squareGnomons(6), [1,3,5,7,9,11]);
  assert.deepEqual([1,2,3,4,5,6,7].map(math.triangularNumber), [1,3,6,10,15,21,28]);
  for (let k = 1; k <= 36; k++) {
    const layers = math.squareGnomons(k);
    assert.equal(layers.length, k);
    assert.equal(layers.at(-1), k + k - 1);
    assert.equal(sum(layers), k * k);
    assert.equal(math.triangularNumber(k), sum(Array.from({ length: k }, (_, i) => i + 1)));
    assert.equal(2 * math.triangularNumber(k), k * (k + 1));
  }
});

test('Block models reject fractional, negative and unsafe counts', () => {
  for (const n of [-1, 1.5, NaN, Infinity, 2**53, '7', 0]) {
    for (const fn of [math.divisors, math.factorPairs, math.squareGnomons, math.triangularNumber])
      assert.throws(() => fn(n), RangeError);
    assert.equal(math.isPrime(n), false);
    if (n !== 0) {
      assert.throws(() => math.paritySum(2, n), RangeError);
      assert.throws(() => math.paritySum(n, 2), RangeError);
    }
  }
  assert.throws(() => math.paritySum(Number.MAX_SAFE_INTEGER, 1), RangeError);
});

test('Signed floor positions, endpoints and all four reverse jumps', () => {
  assert.deepEqual([-10,-1,0,1,10].map(math.floorName), ['B10','B1','0','1F','10F']);
  assert.equal(math.hop(-3, 5), 2);
  assert.equal(math.hop(0, -1), -1);
  assert.equal(math.hop(8, 5), 10);
  assert.equal(math.hop(-9, -5), -10);
  assert.deepEqual(math.jumps.map(math.jumpStart), [5,3,-3,7]);
  for (const jump of math.jumps) assert.equal(math.hop(math.jumpStart(jump), jump[0]), jump[1]);
});

test('Zoom subdivides one whole and simplifies equivalent fraction labels', () => {
  for (const d of math.zooms) {
    for (let i = 0; i <= d; i++) {
      const { parts, label, value } = math.fraction(i / d, d);
      const [a,b = 1] = label.split('/').map(Number);
      assert.equal(parts, i);
      assert.equal(value, i / d);
      assert.equal(value, a / b);
    }
  }
  assert.deepEqual(math.fraction(.51, 4), { parts: 2, value: .5, label: '1/2' });
  assert.equal(math.fraction(.7, 4).label, '3/4');
  assert.equal(math.fraction(.26, 4).label, '1/4');
  assert.equal(math.fraction(-10, 2).value, 0);
  assert.equal(math.fraction(1.1, 2).value, 1);
  assert.throws(() => math.fraction(.5,0), RangeError);
});

test('Every circle sector stays rigid, adjacent radii meet, and the bounding rectangle approaches π × 1', () => {
  let w = 0, h = 0;
  for (const n of math.slices) {
    const { half, pieces, width, height } = math.circlePieces(n);
    near(n * half, Math.PI);
    assert.equal(pieces.length, n);
    assert.ok(width > w && width < Math.PI && height > h && height < 1);
    w = width;
    h = height;
    for (let i = 1; i < n; i++) {
      const a = pieces[i - 1], b = pieces[i];
      near(Math.hypot(a.x - b.x, a.y - b.y), 1);
      near(a.to, -b.to);
      near(b.from - a.from, 2 * half);
      near(a.x + Math.cos(a.to + (i % 2 ? half : -half)), b.x);
    }
  }
  near(w*h, Math.PI, .002);
  assert.throws(() => math.circlePieces(7), RangeError);
});

test('Midpoint areas converge to independent numerical integrals on all hills', () => {
  for (const hill of math.hills) {
    let trapezoid = 0, prevError = Infinity;
    for (let i = 0; i < 10000; i++) trapezoid += .0005 * (hill.f(i/10000) + hill.f((i+1)/10000));
    near(trapezoid, hill.area, 1e-6);
    for (let n = 3; n <= 80; n++) {
      const { heights, sum, area, accuracy } = math.riemann(hill, n);
      const error = Math.abs(sum - area);
      assert.ok(error < prevError);
      prevError = error;
      assert.equal(heights.length, n);
      assert.ok(heights.every(y => y > 0));
      near(accuracy, (1-error/area)*100);
      if (n === 80) assert.ok(accuracy > 99.9);
    }
  }
  assert.throws(() => math.riemann(math.hills[0], 0), RangeError);
});

test('The cart ruler, peaks, valleys and derivative graph use the same analytic slope', () => {
  for (const { f, slope, flat, steep } of math.tracks) {
    const delta = 1e-5;
    for (let i = 0; i <= 200; i++) {
      const x = i / 20;
      near(slope(x), (f(x+delta)-f(x-delta))/(2*delta), 1e-7);
      assert.ok(slope(x) >= slope(steep) - 1e-10);
    }
    assert.ok(slope(steep) < 0);
    assert.ok(flat.some(x => f(x) > 2.5), 'Stop at a peak has a destination');
    flat.forEach(x => near(slope(x), 0));
  }
});

test('Block layers and square and cube notation for all slider values', () => {
  for (let a=1; a<=6; a++) for (let b=1; b<=6; b++) for (let c=1; c<=6; c++) {
    const { layer, total, power } = math.volume(a,b,c);
    assert.equal(layer, a*b);
    assert.equal(total, layer*c);
    if (power) assert.equal(total, a**power);
  }
  assert.equal(math.volume(1,1,1).power, 3);
  assert.equal(math.volume(4,4,1).power, 2);
  assert.equal(math.volume(3,3,3).power, 3);
  assert.equal(math.volume(4,3,2).power, 0);
  assert.equal(math.volume(6,6,6).total, 216);
  assert.throws(() => math.volume(0,2,3), RangeError);
});

// A separating edge certifies two convex fragments have disjoint interiors.
function separated(a, b) {
  return a.some(([x,y], i) => {
    const [u,v] = a[(i + 1) % a.length];
    const projection = ([s,t]) => (u-x)*t - (v-y)*s;
    const left = a.map(projection), right = b.map(projection);
    return Math.max(...left) <= Math.min(...right) + 1e-9 ||
      Math.max(...right) <= Math.min(...left) + 1e-9;
  });
}

test('Pythagorean dissection tiles c² without stretching, gaps or overlaps even for irrational c', () => {
  for (let a=2; a<=12; a++) for (let b=2; b<=12; b++) {
    const { pieces, c, c2, target } = math.dissection(a,b);
    near(c, Math.hypot(a,b));
    near(math.polygonArea(target), c2);
    for (const side of [0,1]) near(sum(pieces.filter(p => p.side === side).map(p => math.polygonArea(p.poly))), [a*a,b*b][side]);
    const placed = pieces.map(({poly, dx, dy}) => poly.map(([x,y]) => [x+dx,y+dy]));
    placed.forEach((poly, i) => {
      for (const [x,y] of poly) {
        for (const projection of [-a*(x-a)+b*y, b*(x-a)+a*y])
          assert.ok(projection >= -1e-8 && projection <= c2+1e-8);
      }
      for (const other of placed.slice(i+1)) assert.ok(separated(poly,other) || separated(other,poly));
    });
  }
  assert.throws(() => math.dissection(2,-2), RangeError);
});

test('Angles, including two rounding remainders, both orientations and almost flat triangles', () => {
  for (let i = -25; i <= 25; i++) for (const y of [.0001, 1, 5, -7.3, 100]) {
    const arcs = math.angles([[0,0],[10,0],[i,y]]);
    near(sum(arcs.map(a => a.angle)), Math.PI);
    assert.equal(sum(arcs.map(a => a.degrees)), 180);
    for (const {angle, degrees} of arcs) near(angle * 180 / Math.PI, degrees, 1);
  }
  assert.deepEqual(math.angles([[0,0],[1,0],[0,1]]).map(a => a.degrees), [90,45,45]);
  assert.throws(() => math.angles([[0,0],[1,1],[0,0]]), RangeError);
});

test('Every Pascal row counts paths and yields a symmetric probability distribution', () => {
  const rows = math.pascal(10);
  assert.deepEqual(rows[0], [1]);
  assert.deepEqual(rows[8], [1,8,28,56,70,56,28,8,1]);
  for (let n=0; n<rows.length; n++) {
    assert.deepEqual(rows[n], rows[n].slice().reverse());
    assert.equal(sum(rows[n]), 2**n);
    near(sum(math.binomial(n)), 1);
    assert.equal(math.binomial(n)[0], 2**-n);
  }
  assert.throws(() => math.pascal(-1), RangeError);
});

test('Peg impulses send every possible sequence of left/right contacts to its correct bin', () => {
  const rows = math.board.rows;
  for (const dt of [1/60, .08, 6]) {
    const bins = Array(rows+1).fill(0);
    for (let mask=0; mask<2**rows; mask++) {
      let calls = 0, rights = 0;
      const random = () => {
        const k = calls++;
        if (k%2) return .5;
        const right = (mask >> (k/2)) & 1;
        rights += right;
        return right ? .75 : .25;
      };
      const ball = math.marble(random);
      let bin = null;
      for (let i=0; bin === null && i<400; i++) bin = math.advance(ball,dt,random);
      assert.equal(ball.row, rows);
      assert.equal(bin, rights);
      bins[bin]++;
    }
    assert.deepEqual(bins, math.pascal(rows).at(-1));
  }
});

test('Seven local, bilingual paper labs use inline SVG, with no emoji, CDNs or executable markup', () => {
  const root = path.resolve(__dirname, '../www/math');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /<html lang="zh-CN" class="print museum">/);
  const stamp = createHash('sha256').update(fs.readFileSync(path.join(root, '../shared/print.css'))).digest('hex').slice(0, 12);
  assert.ok(html.includes(`href="../shared/print.css?v=${stamp}"`));
  assert.match(html, /href="\.\.\/shared\/three\/three.module.js"/);
  assert.match(html, /data-en="Math Idea"/);
  assert.match(html, /data-en="What is it for\?"/);
  const ids = [...html.matchAll(/data-lab="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids, ['balance','number-theory','number-line','integral','derivative','geometry','galton']);
  assert.match(html, /data-en="Number Blocks">方块数论/);
  assert.equal(fs.readdirSync(path.join(root, 'labs')).filter(f => f.endsWith('.js')).length, 7);
  for (const id of ids) {
    assert.match(fs.readFileSync(path.join(root,'labs',id+'.js'),'utf8'), /insight\(/);
    assert.match(html, new RegExp('data-lab="' + id + '">\\s*<svg'));
  }
  for (const name of fs.readdirSync(root,{recursive:true}).filter(n => /\.(js|html|css)$/.test(n))) {
    const file = fs.readFileSync(path.join(root,name),'utf8')
      .replace('https://www.lucca.top/math/index.html','').replaceAll('http://www.w3.org/2000/svg','');
    assert.doesNotMatch(file, /https?:\/\/|["'(]\/\/|\bon\w+\s*=|\beval\s*\(|backdrop-filter|\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/iu, name);
  }
});
