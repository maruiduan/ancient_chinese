import { TAU, clamp } from './physics-core.js';

export const ink = '#111521', white = '#f9f6eb', steel = '#acbfd1', gold = '#ffd08a',
  mint = '#85ded0', coral = '#ff9879', rule = '#72879d70';

export function disc(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  paint(c, fill, stroke, width);
}
export function paint(c, fill, stroke, width = 1) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
export function path(c, points, stroke, width = 1, fill) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  if (fill) c.closePath();
  paint(c, fill, stroke, width);
}
export function line(c, x, y, u, v, color, width = 1) {
  path(c, [[x,y], [u,v]], color, width);
}
export function arrow(c, x, y, u, v, color, width = 1.6) {
  line(c, x, y, u, v, color, width);
  c.save();
  c.translate(u, v);
  c.rotate(Math.atan2(v - y, u - x));
  path(c, [[-7,-3.5], [0,0], [-7,3.5]], color, width);
  c.restore();
}
export function label(c, text, x, y, color = steel, size = 13, align = 'center', maxWidth) {
  c.font = '500 ' + size + 'px system-ui, sans-serif';
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, x, y, maxWidth ?? c.canvas.clientWidth);
}
export function radial(c, x, y, r, ...colors) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

// Fixed seed keeps the background and surface details still while dragging.
export function random(seed = 45) {
  return () => ((seed = 16807 * seed % 2147483647) / 2147483647);
}
export function sparkle(c, x, y, r, color) {
  path(c, [[x,y-r], [x+r*.18,y-r*.18], [x+r*.8,y], [x+r*.18,y+r*.18], [x,y+r],
    [x-r*.18,y+r*.18], [x-r*.8,y], [x-r*.18,y-r*.18]], null, 0, color);
}
export function background(c, w, h) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = ink;
  c.fillRect(0, 0, w, h);
  const rand = random();
  for (let i = 0; i < w * h / 820; i++) {
    const x = w * rand(), y = h * rand();
    const r = rand();
    if (r > .975) sparkle(c, x, y, 2.8, '#bdd5edb0');
    else disc(c, x, y, .32 + r * .62, r > .8 ? '#c0d4e795' : '#adc8e45a');
  }
}

const land = [
  'M-89-14l4-24 11-7 9-18 18-6 14-13 17 4 4 7-12 7 2 9 10 7-5 9-11 2 1 10-7 3-3 10-8 3 5 15-8-2-7-13-17-12-6 3z',
  'M-36 2l12-1 12 8 7-1 8 12-9 14-4 13-7 6-6 19-9 9 1-23-4-16 1-8-8-15z',
  'M-7-82l21 1-4 15-11 10-5-12zM18-41l11-6 1-9 8-9 16-4 7 9 12-2 12 13 8 19-15 3-3 15-12-5-5-9-3 10-4 1-7-10-14 2-2-8-12 2z',
  'M17-21l19-1 6 7 8 3 4 14 10 2-11 15-5 19-11 14-7-1-1-22-6-9-1-10-12 1-6-9 3-15zM68 23l5-7-4 16-5 4z',
  'M-42 88l33-5 8 3 19-5 22 5-19 12-21 3z',
].map(d => new Path2D(d));

export function earth(c, x, y, r, shadow = true) {
  c.save();
  c.translate(x, y);
  c.scale(r / 100, r / 100);
  disc(c, 0, 0, 105, radial(c, 0, 0, 105, '#85e6ff00', '#85e6ff09', '#84d5fa40'));
  disc(c, 0, 0, 100, radial(c, -38, -47, 161, '#72c2dd', '#3382ac', '#10416c'));
  c.clip();
  c.fillStyle = '#86b59d';
  for (const coast of land) c.fill(coast);
  c.fillStyle = '#aac6a0';
  c.fill(new Path2D('M-71-49l18-11 17 4-4 21-8 8-12-3zM10-12l15-8 17 6 6 15-13 2-21-5zM-29 13l24 9-6 10-17-5z'));
  c.fillStyle = '#d4f4f2ba';
  c.fill(new Path2D('M-94-16q23-15 38-7l21 4-12 3q-21-10-47 0M-5-46q44 12 80-9-22 22-73 15zM-75 39q39-14 77 3l-24-2-9 4q-14-8-44-5M4 60q42-20 76-12l-23 4-15 6 4-5zM64 12l21-6 12 4-19 3z'));
  if (shadow) disc(c, 0, 0, 100, radial(c, -54, -62, 162, '#f6fbd328', '#00142c00', '#06132834', '#081127f3'));
  c.restore();
  disc(c, x, y, r, null, '#b4def3b0', clamp(r / 60, .6, 1.5));
}

export function planet(c, x, y, r, type) {
  if (type === 'earth') return earth(c, x, y, r);
  const colors = {
    mars: ['#ffd5a6', '#df7957', '#7a342d'],
    neptune: ['#acd4ff', '#5279d9', '#1c295c'],
    moon: ['#f5f2e4', '#bcbec0', '#858993'],
  };
  disc(c, x, y, r, radial(c, x-r*.4, y-r*.5, r*1.6, ...colors[type]));
  c.save();
  c.clip();
  if (type === 'moon' || type === 'mars') {
    const rand = random(78);
    for (let i = 0; i < 45; i++) {
      const u = x + (rand()*2-1)*r, v = y + (rand()*2-1)*r, size = (.018 + rand() ** 3 * .18) * r;
      disc(c, u, v, size, '#30364721', '#ffffff28', .7);
    }
  } else {
    for (const dy of [-.48,.23,.4]) line(c, x-r, y+r*dy, x+r, y+r*(dy+.1), '#c5dff832', r*.09);
  }
  c.restore();
}

export function sun(c, x, y, r, color = [255,207,120], time = 0) {
  const rgb = a => 'rgba(' + color.join(',') + ',' + a + ')';
  disc(c, x, y, r*1.55, radial(c, x, y, r*1.55, rgb(.65), rgb(.3), rgb(0)));
  disc(c, x, y, r, radial(c, x, y, r, white, rgb(1), rgb(1)));
  disc(c, x, y, r, radial(c, x, y, r, '#ffffff10', '#ffb95b00', '#bf4f1625'));
  if (r < 16) return;
  const rand = random(162);
  c.save();
  c.clip();
  for (let i = 0; i < 530; i++) {
    const a = rand() * TAU + time * .012, d = Math.sqrt(rand()) * r;
    disc(c, x + d*Math.cos(a), y+d*Math.sin(a), (.004 + rand()*.025) * r, i%3 ? '#ffffff28' : '#ab492416');
  }
  c.restore();
  for (let i = 0; i < 12; i++) {
    const a = rand()*TAU + time*.012;
    c.beginPath();
    c.arc(x + Math.cos(a)*r, y + Math.sin(a)*r, r*(.045+.022*Math.sin(time+i)), a-1.6, a+1.6);
    paint(c, null, rgb(.5), 1);
  }
}

export function craft(c, x, y, heading, scale = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(heading);
  c.scale(scale, scale);
  path(c, [[-6,-4],[-13,0],[-6,4]], null, 0, coral);
  path(c, [[-9,-3],[-5,-9],[1,-3],[1,3],[-5,9],[-9,3]], ink, 1, gold);
  c.beginPath();
  c.moveTo(-7,-4);
  c.quadraticCurveTo(5,-6,12,0);
  c.quadraticCurveTo(5,6,-7,4);
  c.closePath();
  paint(c, white, ink);
  disc(c, 2, 0, 2.35, '#2a6f8f');
  c.restore();
}
