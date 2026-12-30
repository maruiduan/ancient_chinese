import { add, scale, sub, bounds, clamp, center, contains, distance, foldPoint, mix, paperSectors,
  polar, rolling, rotate, roundSolid, segments, solidFaces, splitPolygon, TAU, tiling, tiltX } from './geometry-core.js';
const ink = '#24221e', paper = '#fffdf6', red = '#9b3325', gold = '#b67b24',
  jade = '#2f6f5e', blue = '#365c7d';

function path(c, points, fill, stroke = ink, width = 1.6, closed = true) {
  if (!points.length) return;
  c.beginPath();
  points.forEach(([x,y]) => c.lineTo(x,y));
  if (closed) c.closePath();
  finish(c, fill, stroke, width);
}
function finish(c, fill, stroke, width) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function line(c, a, b, color = ink, width = 1.5, dash = []) {
  c.setLineDash(dash);
  path(c, [a,b], null, color, width, false);
  c.setLineDash([]);
}
function dot(c, [x,y], r, fill, stroke, width = 1.5) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  finish(c, fill, stroke, width);
}
function grid(c, w, h, step, [x,y], color = '#e6e0d2') {
  if (!(step>0)) return;
  c.beginPath();
  for (let i = x % step; i < w; i += step) { c.moveTo(i,0); c.lineTo(i,h); }
  for (let j = y % step; j < h; j += step) { c.moveTo(0,j); c.lineTo(w,j); }
  c.strokeStyle = color;
  c.lineWidth = 1;
  c.stroke();
}
function hatch(c, points, color, step = 8) {
  path(c, points, null, null);
  c.save();
  c.clip();
  const { left, top, width, height } = bounds(points);
  for (let x = left - height; x <= left + width; x += step)
    line(c, [x,top + height], [x + height,top], color, 1);
  c.restore();
}
function fit(points, w, h, pad = 28) {
  const { width, height, middle } = bounds(points);
  const unit = Math.min((w - 2 * pad) / width, (h - 2 * pad) / height);
  const origin = sub([w / 2, h / 2], scale(middle, unit));
  return { unit, origin, map: p => add(origin, scale(p, unit)) };
}

// Reserve space around knobs and previously printed text. Prefer the first
// position, then slide a crowded measurement into the surrounding margin.
function lettering(c, w, h) {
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

export function drawArea(c,w,h,s,at) {
  const start = at(0), end = at(1), frame = at(s.progress);
  // Keep the ruler and camera still for the entire half turn.
  const track = Array.from({ length: 33 }, (_,i) => at(i/32).moving).flat();
  const { unit, origin, map } = fit([...track, ...start.fixed], w, h, 38);
  grid(c,w,h,unit,origin, '#dcd8c8');
  const fixed = frame.fixed.map(map), moving = frame.moving.map(map);
  c.setLineDash([6,5]);
  path(c, end.moving.map(map), '#b67b240c', '#ad8a57', 1.7);
  if (frame.cut) path(c, start.moving.map(map), null, '#aa9c85');
  c.setLineDash([]);
  path(c, fixed, '#54a18a63', jade, 2.5);
  path(c, moving, frame.copies === 2 && s.progress === 0 ? '#efb65527' : '#efb65599', gold, 2.5);
  hatch(c, moving, '#a959202c', 9);
  if (frame.cut) line(c, fixed[0], fixed.at(-1), red, 2.4, [6,5]);
  dot(c,center(moving),7,gold,paper,2);
  const { left, width } = bounds([...fixed, ...end.moving.map(map)]);
  const labels = lettering(c,w,h);
  function dimension(a,b,value,offset) {
    const isHeight = a[0] === b[0], tick = isHeight ? [4,0] : [0,4];
    const start = add(a, offset), finish = add(b, offset);
    line(c,start,finish,jade,1);
    for (const p of [start,finish]) line(c,add(p,tick),add(p,scale(tick,-1)),jade,1.5);
    labels.label(value,scale(add(start,finish),.5),jade,16);
  }
  const x = frame.cut ? origin[0] : left;
  const y = origin[1] + unit*s.height;
  const dx = frame.cut ? s.progress*frame.cut*unit : 0;
  dimension([x+dx,y],[x+dx+s.base*unit,y],s.base,[0,20]);
  dimension([left+width,y],[left+width,origin[1]],s.height,[20,0]);
  if (s.kind === 'trapezoid') dimension(fixed[1],fixed[2],s.top,[0,-20]);
  return { moving, span:(center(end.moving)[0]-center(start.moving)[0])*unit };
}

export function drawPegboard(c,w,h,s,metric,axes,fold) {
  const [axis] = axes;
  const [fixed,moving] = axis ? splitPolygon(s.points,axis) : [s.points,[]];
  const reflected = moving.map(p=>foldPoint(p,axis,1));
  const { unit, origin, map } = fit([[-4,-3],[4,3],...reflected],w,h,30);
  const vertices = s.points.map(map);
  grid(c,w,h,unit,origin);
  for (let x=-4; x<=4; x++) for (let y=-3; y<=3; y++)
    dot(c,map([x,y]),3.5,'#d7ad66',gold,1);
  if (axis) {
    path(c,fixed.map(map),'#64af9770',jade,2);
    const flap = moving.map(p=>map(foldPoint(p,axis,fold)));
    path(c,flap,'#db9a4290',gold,2);
    hatch(c,flap,'#9b332550');
    for (const {origin,direction} of axes) {
      const p = map(origin), d = scale(direction,unit*(.36+Math.max(...s.points.map(q=>distance(origin,q)))));
      line(c,sub(p,d),add(p,d),gold,2,[7,6]);
    }
  } else {
    path(c,vertices,'#71b09b70',jade,2.7);
    hatch(c,vertices,'#2f6f5e20',9);
  }
  const labels = lettering(c,w,h);
  vertices.forEach(p=>labels.reserve(p,28,28));
  vertices.forEach((p,i) => {
    const prev = vertices.at(i-1), q = vertices[(i+1)%vertices.length];
    const u = scale(sub(q,p),1/distance(p,q)), v = scale(sub(prev,p),1/distance(p,prev));
    const r = Math.min(31,distance(prev,p)*.42,distance(p,q)*.42);
    const angle = Math.atan2(u[1],u[0]), arc = metric.angles[i]*Math.PI/180;
    if (metric.right[i]) {
      const a = scale(u,r*.75), b = scale(v,r*.75);
      path(c,[p,add(p,a),add(add(p,a),b),add(p,b)],'#f9d490',gold,1.8);
    } else {
      c.beginPath();
      c.moveTo(...p);
      c.arc(...p,r,angle,angle+arc);
      finish(c,'#eeb65099',gold,1.4);
    }
    if (i===s.corner) {
      line(c,p,q,paper,5);
      line(c,p,q,jade,1.5);
      labels.label(+metric.sides[i].toFixed(2),add(center([p,q]),scale([u[1],-u[0]],20)),blue);
      labels.label(Math.round(metric.angles[i])+'°',add(p,polar(r+16,angle+arc/2)),ink);
    }
  });
  vertices.forEach((p,i) => {
    dot(c,p,9,red,paper,2);
    if (s.corner===i) dot(c,p,3.5,paper);
  });
  return { unit, onTable:p=>scale(sub(p,origin),1/unit) };
}

export function drawWheel(c,w,h,s) {
  const { angle } = rolling(s.d,s.progress);
  const d = Math.min((w-24)/(Math.PI+1), (h-115)) * (.65+.175*s.d);
  const r = d/2, x = (w-d*Math.PI)/2, y = (h+d)/2 - 19;
  const axle = [x+r*angle,y-r];
  const end = x+d*Math.PI;
  const { label } = lettering(c,w,h);
  grid(c,w,h,d/4,[x,y],'#f0e9db');
  path(c,[[x-12,y],[end+12,y],[end+12,y+24],[x-12,y+24]],'#f1dfbb','#a78b5b',1.2);
  for (let i=0; i<=31; i++) {
    const a = x+i*d/10;
    line(c,[a,y],[a,y+(i%10===0 ? 21 : i%5===0 ? 14 : 8)],ink,i%10===0 ? 1.8 : 1);
  }
  for (let i=0; i<=3; i++) label(i ? i+'d' : '0',[x+i*d,y+39],ink,16);
  line(c,[end,y-8],[end,y+28],red,1.6,[3,4]);
  label('3.14d',[end,y+66],red,16);
  line(c,[x,y],[axle[0],y],red,5);
  dot(c,axle,r,'#f3deb6',ink,2.4);
  dot(c,axle,r*.84,'#fff9ed',gold,1.5);
  for (let i=0; i<12; i++) {
    const a = angle + i*TAU/12;
    line(c,axle,add(axle,polar(.83*r,a)),gold,1.4);
    dot(c,add(axle,polar(.92*r,a)),1.8,gold);
  }
  const vector = polar(r,angle+Math.PI/2);
  line(c,add(axle,scale(vector,-1)),add(axle,vector),blue,2.5);
  dot(c,axle,Math.max(6,r*.11),blue,paper,2);
  c.beginPath();
  c.arc(...axle,r,Math.PI/2+angle,Math.PI*2.5);
  finish(c,null,red,5);
  dot(c,add(axle,vector),7,paper,red,3);
  const a = axle[0];
  line(c,[a-r,y-d-19],[a+r,y-d-19],blue,1.4);
  for (const x of [a-r,a+r]) line(c,[x,y-d-24],[x,y-d-14],blue,1.6);
  label('d = '+s.d,[a,y-d-20],blue,15);
  return { axle, radius:r, span:end-x };
}

export function drawSectors(c,w,h,s) {
  const r = Math.min((w-80)/Math.PI,(w-24)/3.7,(h-32)/3.2);
  const origin = [w/2,h/2+4];
  const wedges = paperSectors(s.slices,r,s.progress);
  const { label } = lettering(c,w,h);
  grid(c,w,h,r/4,origin,'#eee8da');
  if (s.progress >= .9) {
    const x = origin[0]-Math.PI*r/2, y = origin[1]-r/2;
    c.setLineDash([5,5]);
    c.strokeStyle = jade;
    c.lineWidth = 1.7;
    c.strokeRect(x,y,Math.PI*r,r);
    c.setLineDash([]);
    const top = y-r*.35-20;
    line(c,[x,top],[w-x,top],jade);
    line(c,[w-x+28,y],[w-x+28,y+r],jade);
    label('πr',[w/2,top],jade,18);
    label('r',[w-x+28,origin[1]],jade,18);
  }
  wedges.forEach(({ tip, angle, half },i) => {
    const p = add(origin,tip);
    c.beginPath();
    c.moveTo(...p);
    c.arc(...p,r,angle-half,angle+half);
    c.closePath();
    finish(c,i%2 ? '#ca6651' : '#edbc61',paper,1.5);
    c.beginPath();
    c.arc(...p,r,angle-half,angle+half);
    finish(c,null,i%2 ? red : '#a56814',3.5);
  });
  if (!s.progress) {
    const q = add(origin,polar(r,-Math.PI/2));
    line(c,origin,q,ink,2.3);
    dot(c,origin,4,ink,paper);
    label('r',[origin[0],origin[1]-r/2],ink,18);
  }
}

export function drawTiles(c,w,h,s,pieces,colors,progress) {
  const { count, angle, gap } = tiling(s.n);
  const step = angle*Math.PI/180;
  const { unit:size, origin, map } = fit(pieces.flatMap(p=>p.points),w,h);
  pieces.forEach(({ points, mid, ring },i) => {
    const start = ring ? .55+ring*.07 : .54*i/count;
    const t = clamp((progress-start)/.22,0,1);
    if (!t) return;
    const poly = points.map(p => map(add(p,scale(mid, (1-t)*.43))));
    c.globalAlpha = t * (ring ? .38/ring : .9);
    path(c,poly,colors[i%6],paper,2.8);
    c.globalAlpha = 1;
  });
  const labels = lettering(c,w,h);
  for (let i=0; i<count+(gap ? 1 : 0); i++) {
    if (progress < .54*i/count + .18) continue;
    const a = i*step-Math.PI/2, empty = i === count;
    const span = empty ? gap*Math.PI/180 : step;
    const radius = size * (empty ? 1.1 : .56);
    c.beginPath();
    c.moveTo(...origin);
    c.arc(...origin,radius,a,a+span);
    c.closePath();
    finish(c, empty ? '#bc462eb0' : '#fffdf644', empty ? red : '#fffdf6ac', 1.6);
    labels.label((empty ? gap : angle)+'°', add(origin,polar(size*(empty ? .8 : .66), a+span/2)),
      empty ? red : ink, w<520 ? 13 : 16, '#fffaf0ef');
  }
  dot(c,origin,6,ink,paper,2);
}

export function drawTangram(c,w,h,layout,pieces,colors,selected,available,lift,done) {
  const unit = Math.min(w/layout.w,h/layout.d), origin = [w/2,h/2];
  const map = p => add(origin,scale(p,unit));
  grid(c,w,h,unit,map(layout.mid),'#f0eadd');
  layout.targets.forEach(({pos,local},i) => {
    const poly = local.map(p=>map(add(pos,p))), help = available.includes(i);
    path(c,poly,help ? '#f3d699' : '#dbd7ca',help ? gold : paper,1.5);
    if (help) hatch(c,poly,'#94561735');
  });
  const order = pieces.map((_,i)=>i).filter(i=>i!==selected);
  order.push(selected);
  for (const i of order) {
    const active = i===selected && !done, poly = pieces[i].map(map);
    c.save();
    if (active && lift) {
      c.shadowColor = '#482b1566';
      c.shadowBlur = 20*lift*c.canvas.width/w;
      c.shadowOffsetY = 12*lift*c.canvas.width/w;
    }
    path(c,poly,colors[i],active ? ink : paper,active ? 2.5 : 1.8);
    c.restore();
    if (active) dot(c,center(poly),4,paper,ink);
  }
  if (done) for (let i=0; i<24; i++) {
    const d = polar(unit,i*TAU/24), a = add(map(layout.mid),scale(d,2.45));
    line(c,a,add(a,scale(d,i%2 ? .12 : .27)),colors[i%7],3);
  }
  const onTable = p => scale(sub(p,origin),1/unit);
  order.reverse();
  function pick(p) {
    const point = onTable(p);
    return order.find(i=>contains(pieces[i],point)) ??
      order.find(i=>distance(p,map(center(pieces[i])))<22) ?? -1;
  }
  return { onTable,pick };
}

const card = ['#e3ad56', '#94bcad', '#e09470', '#f2ce88', '#87a9bd', '#69a594'];
const outline = '#302923';
const light = [-4,6,3];

// Both renderers orbit the same model. Fit a sphere before rotating so the
// paper doesn't slide or zoom under the pointer as a corner turns past us.
export function drawSolid(c,w,h,s,section) {
  const curved = roundSolid(s.kind), fold = section ? 1 : s.fold;
  const start = curved ? (s.kind === 'cone' ? Math.atan(.5) : 0) : Math.PI/2;
  const yaw = -.61 * fold - s.yaw, pitch = mix(.49, start, (1-fold)**3) + s.pitch;
  const faces = solidFaces(s.kind, fold, s.net);
  const plane = section?.plane || [];
  const vertices = [...faces.flat(), ...plane];
  const pivot = [0,1,2].map(i => {
    const coords = vertices.map(p => p[i]);
    return (Math.min(...coords) + Math.max(...coords)) / 2;
  });
  const radius = Math.max(...vertices.map(p => distance(p, pivot)));
  const unit = (Math.min(w,h)/2 - 18) / radius;
  function view(point) {
    const [x,y,z] = sub(point,pivot);
    const [u,v] = rotate([x,z], -yaw);
    const [a,b,c] = tiltX([u,y,v], pitch);
    // Keep all axes on the same scale for the light-facing surface normals.
    return [w/2 + a*unit, h/2 - b*unit, c*unit];
  }
  const panels = faces.map((face, i) => {
    const points = face.map(view), edges = [];
    const side = curved && i < segments;
    if (side) {
      // Draw just the rim and the seam, never the tessellation diagonals.
      edges.push([points[0],points[1]]);
      if (points.length === 4) edges.push([points[2],points[3]]);
      if (i === 0) edges.push([points[0],points.at(-1)]);
      if (i === segments - 1) edges.push([points[1],points[2]]);
    } else {
      points.forEach((p,k) => edges.push([p,points[(k+1)%points.length]]));
    }
    return { points, edges, fill: side ? '#80b6a5' : card[i % card.length] };
  });
  flat(c, { panels, plane:plane.map(view), cut:section?.points.map(view) || [] });
}

// Approximate the key light in 2D too, particularly on the round sides.
function paperTint([a,b,c], fill) {
  const [u,v,w] = sub(b,a), [i,j,k] = sub(c,a);
  const x = v*k-w*j, y = w*i-u*k, z = u*j-v*i;
  // The canvas y axis points down. Light whichever side faces the viewer.
  const facing = Math.sign(z) * (x*light[0] - y*light[1] + z*light[2]);
  const brightness = .78 + .32 * Math.max(0, facing / (Math.hypot(x,y,z) * Math.hypot(...light)));
  const rgb = [1,3,5].map(n => Math.round(parseInt(fill.slice(n,n+2),16) * brightness));
  return 'rgb(' + rgb.join(',') + ')';
}

function flat(c, { panels, plane, cut }) {
  for (const panel of panels) panel.depth = center(panel.points)[2];
  panels.sort((a,b) => a.depth - b.depth);
  for (const { points, fill, edges } of panels) {
    const tint = paperTint(points,fill);
    path(c, points, tint, tint, .8);
    for (const [a,b] of edges) line(c,a,b,outline,1.8);
  }
  path(c,plane,'#50bbc350',gold,1.5);
  path(c,cut,'#fff6dfbb',red,3);
}
