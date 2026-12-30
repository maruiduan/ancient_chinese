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

// A hand-drawn longitude/latitude map. Project it onto the near hemisphere
// once, then turn it by shifting the source longitude of each visible pixel.
// This keeps the same globe on the shared canvas, including without WebGL.
export function earthMap() {
  const map = document.createElement('canvas');
  map.width = 1024;
  map.height = 512;
  const c = map.getContext('2d');
  c.translate(512,256);
  c.scale(1024/360,-1024/360);
  c.fillStyle = '#287dab';
  c.fillRect(-180,-90,360,180);
  const land = (d,color = '#8db579') => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  land('M-168 66l10-5 12-2 13 1 8-11 3-11 12-14 7-7 14 1 10-9 5-2-9 9 3 6-9-2-5 4 3 5 10 2 5-6-1 8 13 11 13 5-7 4-6 6-9-2-9-6 2 9 14 6-13 5-14-3-14 3-25-2-7 3-10-2z');
  land('M-81 6l12 6 16-8 7-6 11-4-4-12-8-5-6-10-5-3-7-10 1-10-7 4-2 11 2 15-6 10-5 5-3 11 4 4z');
  land('M-17 15l5 12 12 9 10 1 6-6 11 1 7-8 10-13 7 1-10-12-1-13-7-7-4-11-10-4-6 10-2 14 2 7-5 7-12 1-9 3zM44-14l6 2-4-13-4 3z');
  land('M-10 36L-9 44 -2 44 -4 49 3 51 9 55 17 54 25 59 19 58 10 57 6 60 17 69 28 71 42 66 51 69 65 68 80 73 100 72 112 75 122 70 141 72 151 67 162 69 179 65 170 60 164 60 157 51 155 57 158 61 145 59 139 55 141 48 132 43 129 36 126 35 125 40 119 39 122 37 120 34 122 31 119 25 111 21 107 21 109 12 104 9 101 14 99 9 104 2 101 2 95 16 91 22 87 21 81 16 78 8 74 14 72 21 68 24 62 25 57 26 50 30 55 24 60 22 56 17 44 13 39 22 35 31 36 36 28 36 27 41 21 39 17 44 15 41 16 38 11 42 8 44 2 42 -3 36z');
  land('M-7 50l5 9 3-4v-4zM-11 52l5 3-1-4zM130 32l8 4 4 8-1-9-7-2zM121 19l3-5-1-5-3 5zM108 1l10 6 1-10-9-1zM95 5l11-10-3-1zM105-6l14-3-3-1zM120 1l6 1-2-7zM130-2l12-2 11-7-12 1zM121 25l1-2-2-2zM79 10l2-1-1-3z');
  land('M113-22l8 4 9 6 8-5 4 6 6-10 6-5-6-11-9-2-5 6-7 1-11-3-3 7zM145-41l4-1-2-3zM166-46l9 9-2-6z','#dec28a');
  land('M-15 18l7 12 14 4 8-4 14 1 9-13-25-3-10 3zM41 25l11-2 4-3-10-4zM54 40l13 7 22-4 13-6-19-4zM12-18l11 2 2-12-8-2z','#dbc28a');
  land('M-74 1l14 5 12-6 6-9-15-3-10 4zM8 6l11 3 14-5-11-9-11 1zM102 25l15 3-6-6-5-3z','#579e77');
  land('M-73 76l18 7 32-1 8-7-25-8-5-8-8 7-3 8zM-180-74l36 2 30-3 25 2 24 8 5-7 46-1 20 5 40-4 47 5 27-4 33 4 27-6v-17h-360z','#d0e6df');
  const rand = random(137);
  for (let i=0;i<80;i++) {
    const x = rand()*360-180, y = rand()*126-63, length = 5+rand()*23;
    c.beginPath();
    c.moveTo(x,y);
    c.quadraticCurveTo(x+length*.43,y+4,x+length,y+2);
    c.quadraticCurveTo(x+length*.55,y+rand()*3,x,y);
    paint(c,'#f4ffff90');
  }
  return map;
}

function globe() {
  const c = earthMap().getContext('2d');
  const texture = new Uint32Array(c.getImageData(0,0,1024,512).data.buffer);
  const size = 512, samples = new Uint32Array(size*size);
  for (let j=0;j<size;j++) {
    const v = (2*j+1)/size-1;
    const row = Math.floor(256+Math.asin(v)*1024/TAU)*1024;
    for (let i=0;i<size;i++) {
      const u = (2*i+1)/size-1;
      const z = Math.sqrt(Math.max(0,1-u*u-v*v));
      samples[j*size+i] = row + Math.floor(512+Math.atan2(u,z)*1024/TAU);
    }
  }
  // Keep a fixed view for the little planets while the big globe spins.
  function view() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d'), frame = ctx.createImageData(size,size);
    const pixels = new Uint32Array(frame.data.buffer);
    let previous;
    return angle => {
      const shift = Math.round(angle*1024/360);
      if (previous!==shift) {
        // The low 10 bits are longitude. Wrap them within the same latitude row.
        for (let i=0;i<samples.length;i++) {
          const index = samples[i];
          pixels[i] = texture[(index & ~1023) | ((index+shift) & 1023)];
        }
        ctx.putImageData(frame,0,0);
        previous = shift;
      }
      return canvas;
    };
  }
  const fixed = view(), moving = view();
  return angle => angle===undefined ? fixed(75) : moving(angle);
}
let globeView;

export function earth(c,x,y,r,shadow=true,longitude) {
  globeView ??= globe();
  c.save();
  disc(c,x,y,r,'#236493');
  c.clip();
  c.drawImage(globeView(longitude),x-r,y-r,2*r,2*r);
  if (shadow) disc(c,x,y,r,radial(c,x-r*.44,y-r*.5,r*1.6,'#d1fff34d','#00142c00','#06132855','#081127f5'));
  disc(c,x,y,r,radial(c,x,y,r,'#b4ecff00','#b4ecff00','#b4ecff00','#b4ecff00','#b4ecff47'));
  c.restore();
  disc(c,x,y,r,null,'#b4def3c0',clamp(r/60,.6,1.5));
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
    if (type==='moon' && r>25) {
      c.save();
      c.translate(x,y);
      c.scale(r/100,r/100);
      // Lunar maria and the radial ejecta of a bright southern crater.
      c.fillStyle = '#34384649';
      c.fill(new Path2D('M-81-39Q-56-41-52-29Q-33-55-18-34Q-8-14-26-7Q-48-13-40 10L-27 26Q-61 36-75 5Q-88-14-81-39M-13-55Q14-62 15-36Q37-49 46-25Q49-10 35-5Q25 14 4 1L8-21Q-21-24-13-55M41 1Q57-15 70 3Q64 23 49 15Z'));
      disc(c,65,-31,10,'#55586755');
      for (let i=0;i<12;i++) line(c,10,52,10+Math.sin(i)*36,52+Math.cos(i)*47,'#fffff04b',1.2);
      disc(c,10,52,4,'#979696',white,1.8);
      c.restore();
    }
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
