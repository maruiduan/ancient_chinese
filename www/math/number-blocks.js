import { dot, label, line, path, rect, ink, paper } from './draw.js';

const red = '#d93829';
// The main enamel and its cut edge. Seven and nine vary across a single figure.
const palette = [
  null,
  [red, '#9b2e22'],
  ['#e87d1e', '#a55113'],
  ['#ebc026', '#735217'],
  ['#389948', '#206332'],
  ['#2b78c5', '#194f8d'],
  ['#7848b8', '#4d2c82'],
  ['#4849a4', '#333676'],
  ['#c2367c', '#862053'],
  ['#8d969f', '#4f5963'],
  [paper, red],
];
const rainbow = [1, 2, 3, 4, 5, 7, 6];
const slate = ['#adb5bd', palette[9][0], '#6d757d'];

export function numberParts(n) {
  const parts = Array(Math.floor(n / 10)).fill(10);
  if (n % 10) parts.push(n % 10);
  return parts;
}

// Index within the original number, independent of a block's current seat.
export function blockStyle(n, index = 0) {
  const unit = index - (n - n % 10);
  const kind = unit < 0 ? 10 : n % 10;
  const [base, edge] = palette[kind === 7 ? rainbow[unit] : kind];
  const fill = kind === 9 ? slate[Math.floor(unit / 3)] : base;
  return { kind, fill, edge };
}

// A small line of colour ties each term in an equation to its blocks.
export function stripeColors(n) {
  return numberParts(n).flatMap(k => {
    if (k === 7) return rainbow.map(i => palette[i][0]);
    if (k === 9) return slate;
    return k === 10 ? red : palette[k][0];
  });
}
export function numberStripe(n) {
  const colors = stripeColors(n);
  return 'linear-gradient(to right,' + colors.map((c, i) =>
    c + ' ' + 100*i/colors.length + '% ' + 100*(i+1)/colors.length + '%').join(',') + ') 1';
}

function emblem(ctx, kind) {
  if (kind === 3) {
    for (const dx of [-1, 0, 1]) dot(ctx, 50 + dx*12, 16 + Math.abs(dx)*4, 3.5, ink);
  } else if (kind === 6) {
    for (const x of [42, 50, 58]) for (const y of [15, 23]) dot(ctx, x, y, 2.7, paper);
  } else if (kind === 5 || kind === 8 || kind === 10) {
    const octagon = kind === 8;
    const points = Array.from({ length: octagon ? 8 : 10 }, (_, i) => {
      const angle = octagon ? (i + .5)*Math.PI/4 : i*Math.PI/5;
      const r = octagon ? 8 : i % 2 ? 4.7 : 10;
      return [50 + Math.sin(angle)*r, 19 - Math.cos(angle)*r];
    });
    path(ctx, points, kind === 10 ? red : paper);
    if (octagon) dot(ctx, 50, 19, 4, palette[8][0]);
  }
}

// Draw in a 100-unit square. The first tile can share its lower edge with
// a counting numeral, so the entire portrait shrinks together.
function portrait(ctx, x, y, size, kind, look, numbered) {
  const width = numbered ? size*.71 : size;
  ctx.save();
  ctx.translate(x + (size-width)/2, y + (numbered ? size*.015 : 0));
  ctx.scale(width/100, width/100);
  const small = width < 24;
  if (!small) emblem(ctx, kind);
  const eyeY = kind === 1 || small ? 41 : 45;
  if (kind === 2 || kind === 4) line(ctx, 32, eyeY, 68, eyeY, ink, 4);
  for (const cx of kind === 1 ? [50] : [32, 68]) {
    const r = kind === 1 ? 22 : kind === 9 ? 12 : 13.5;
    if (kind === 4) {
      rect(ctx, cx-14, eyeY-14, 28, 28, 6, paper, ink, 3.7);
    } else {
      dot(ctx, cx, eyeY, r, paper, kind === 2 || kind === 3 || kind === 10 ? ink : null, kind === 2 ? 4 : 2.3);
    }
    const px = cx + r*.19*look, py = eyeY + (kind === 8 ? -2 : 1);
    dot(ctx, px, py, r*.55, ink);
    if (!small) dot(ctx, px-r*.14, py-r*.2, r*.15, paper);
  }
  const half = kind === 4 || kind === 7 ? 16 : kind === 1 ? 9 : 12;
  const smile = kind === 1 ? 70 : 66;
  ctx.beginPath();
  ctx.moveTo(50-half, smile);
  ctx.quadraticCurveTo(50, smile + (kind === 9 ? 10 : 17), 50+half, smile - (kind === 4 ? 3 : 0));
  ctx.strokeStyle = kind === 3 || kind === 10 || kind === 2 ? ink : paper;
  ctx.lineWidth = small ? 6 : 4;
  ctx.stroke();
  ctx.restore();
}

export function numberBadge(ctx, x, y, n, size) {
  const h = size < 42 ? 20 : 24, w = h + (n >= 10 ? 17 : 9);
  const edge = n > 10 ? ink : n === 3 ? palette[3][1] : n === 10 ? red : palette[n][0];
  rect(ctx, x-w/2, y-h/2, w, h, h/2, paper, edge, 1.6);
  label(ctx, n, x, y, ink, h*.67, 'center', 700);
}

export function tile(ctx, x, y, size, piece, settled) {
  const { kind, fill, edge } = piece.style;
  const side = size*.945, r = side*.14;
  const inset = kind === 10 ? Math.max(.9, side*.058) : Math.max(.55, side*.021);
  const bevel = side*(kind === 10 ? .028 : .064);
  x += (size-side)/2;
  y += (size-side)/2;
  ctx.save();
  if (size > 17) {
    ctx.shadowColor = '#39231552';
    ctx.shadowOffsetY = side*.064;
    ctx.shadowBlur = side*.08;
  }
  rect(ctx, x, y, side, side, r, edge);
  ctx.restore();
  rect(ctx, x+inset, y+inset, side-2*inset, side-2*inset-bevel, r*.82, fill);
  if (size >= 18) {
    // Reflections on the rounded shoulders leave the flat enamel in its
    // original persona colour, including white tens and the rainbow seven.
    const glaze = ctx.createLinearGradient(x,y,x,y+side);
    for (const [p,c] of [[0,'#ffffffc7'],[.14,'#ffffff00'],[.49,'#ffffff00'],[.86,'#55250c27'],[1,'#42180869']]) {
      glaze.addColorStop(p,c);
    }
    const face = side-2*inset;
    rect(ctx,x+inset,y+inset,face,face-bevel,r*.82,glaze);
    line(ctx,x+r,y+inset+.023*side,x+side-r,y+inset+.023*side,'#fffdf8ae',side*.032);
    line(ctx,x+inset+.022*side,y+r,x+inset+.022*side,y+side*.74,'#fffdf855',side*.031);
    line(ctx,x+side-inset-.023*side,y+r,x+side-inset-.023*side,y+side*.76,'#57230a38',side*.033);
  }
  if (piece.copy) rect(ctx, x, y, side, side, r, '#fffdf85e');
  if (piece.lonely || (piece.meeting && !settled)) {
    rect(ctx, x, y, side, side, r, null, ink, Math.min(2.4, size*.048));
    rect(ctx, x+side*.05, y+side*.05, side*.9, side*.9, r*.72, null, paper, size*.032);
  }
  const numbered = piece.number && size >= 36;
  if (piece.head && size >= 18) portrait(ctx, x, y, side, kind, piece.look ?? 1, numbered);
  if (settled && numbered) {
    const color = [palette[2][0], palette[3][0], paper, slate[0], slate[1]].includes(fill) ? ink : paper;
    label(ctx, piece.number, x + side/2, y + side*(piece.head ? .76 : .48), color,
      Math.min(26, size * (piece.head ? .245 : .36)));
  }
}
