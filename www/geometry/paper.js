import { add, scale, sub, bounds, clamp, center, contains, distance, dot as dotProduct, foldPoint, mix, sectors,
  polar, rolling, rotate, roundSolid, segments, solidFaces, splitPolygon, TAU, tiling, tiltX } from './geometry-core.js';
const ink = '#25312d', paper = '#fffdf6', red = '#a4412e', gold = '#9b6b30',
  jade = '#35685d', blue = '#385775';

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
function grid(c, w, h, step, [x,y], color = '#e3e0d4') {
  if (!(step>0)) return;
  const dpr = c.getTransform().a, pixels = Math.max(1,Math.round(dpr));
  const align = n => (Math.round(n*dpr-pixels/2)+pixels/2)/dpr;
  c.beginPath();
  for (let i = x % step; i < w; i += step) { c.moveTo(align(i),0); c.lineTo(align(i),h); }
  for (let j = y % step; j < h; j += step) { c.moveTo(0,align(j)); c.lineTo(w,align(j)); }
  c.strokeStyle = color;
  c.lineWidth = pixels/dpr;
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

export function drawArea(c,w,h,s,frame,{start,end,sweep}) {
  // Keep the same grid scale as dimensions change. Only zoom out when a
  // rotating copy would otherwise cross the measurement rails.
  const columns = Math.max(sweep.width,frame.cut ? 12 : 9);
  const unit = Math.min((w-64)/columns,(h-86)/Math.max(6,sweep.height));
  const origin = sub([w/2-12,h/2],scale(sweep.middle,unit));
  const map = p => add(origin,scale(p,unit));
  const [rightEdge,bottom] = map([sweep.left+sweep.width,sweep.top+sweep.height]);
  const top = origin[1]+sweep.top*unit;
  grid(c,w,h,unit,origin,'#e3ded1');
  const fixed = frame.fixed.map(map), moving = frame.moving.map(map);
  const target = end.moving.map(map), grip = center(moving);
  const travel = sub(center(target),map(center(start.moving)));
  if (s.progress<1) {
    c.setLineDash([6,5]);
    path(c,target,'#e1b35921',gold,1.6);
    c.setLineDash([]);
  }
  path(c,fixed,'#639d8870',jade,2.3);
  if (frame.cut) line(c,fixed[0],fixed.at(-1),red,2,[6,5]);
  path(c,moving,'#e7bf73ba',gold,2.3);
  hatch(c,moving,'#97552338',10);

  // Mark the moving piece and its destination without relying on colour.
  const to = center(target), length = distance(grip,to);
  if (length>42) {
    const d = scale(sub(to,grip),1/length), side = [-d[1],d[0]];
    const tip = add(grip,scale(d,Math.min(length,72)));
    const tail = sub(tip,scale(d,9));
    line(c,grip,tip,ink,1.8,[5,5]);
    for (const sign of [-1,1]) line(c,tip,add(tail,scale(side,sign*5)),ink,2);
  }
  dot(c,grip,10,gold,paper,2);
  dot(c,grip,3,paper);
  const labels = {};
  function dimension(key,a,b,rail) {
    const vertical = key==='height';
    const along = vertical ? [0,1] : [1,0], tick = vertical ? [5,0] : [0,5];
    const onRail = p => vertical ? [rail,p[1]] : [p[0],rail];
    const mid = center([onRail(a),onRail(b)]);
    labels[key] = mid;
    for (const p of [a,b]) {
      const q = onRail(p);
      line(c,p,q,'#92a59a',1,[3,4]);
      line(c,sub(q,tick),add(q,tick),jade);
    }
    line(c,onRail(a),onRail(b),jade,1.2);
    dot(c,mid,13,paper,jade,1.5);
    for (const sign of [-1,1]) {
      const base = add(mid,scale(along,sign*16));
      path(c,[sub(base,scale(tick,.75)),add(base,scale(along,sign*4)),add(base,scale(tick,.75))],jade,null);
    }
    lettering(c,w,h).label(s[key],mid,jade,16,null);
  }
  if (frame.cut) dimension('base',fixed[0],fixed[1],top-23);
  else dimension('base',fixed[0],fixed.at(-1),bottom+23);
  if (s.kind==='trapezoid') dimension('top',fixed[1],fixed[2],top-23);
  const right = frame.cut ? s.base+frame.cut : s.base+(s.kind==='triangle'?0:s.top);
  dimension('height',map([right,0]),map([right,s.height]),rightEdge+23);
  return { moving,grip,travel,unit,labels };
}

export function drawPegboard(c,w,h,s,metric,axes,fold) {
  const [axis] = axes;
  const [fixed,moving] = axis ? splitPolygon(s.points,axis) : [s.points,[]];
  const reflected = moving.map(p=>foldPoint(p,axis,1));
  const { unit, origin, map } = fit([[-4,-3],[4,3],...reflected],w,h,30);
  const vertices = s.points.map(map);
  grid(c,w,h,unit,origin);
  for (let x=-4; x<=4; x++) for (let y=-3; y<=3; y++)
    dot(c,map([x,y]),2.4,'#bbb6a6');
  if (axis) {
    if (fold>0) {
      c.setLineDash([4,5]);
      path(c,vertices,null,'#b7ab95');
      c.setLineDash([]);
    }
    path(c,fixed.map(map),'#5c9f916b',jade,2);
    const flap = moving.map(p=>map(foldPoint(p,axis,fold)));
    path(c,flap,'#ce9e5e87',gold,2);
    hatch(c,flap,'#9b583745');
    for (const {origin,direction} of axes) {
      const p = map(origin);
      const span = s.points.map(q => dotProduct(sub(q,origin),direction));
      const start = add(p,scale(direction,unit*Math.min(...span)-16));
      const end = add(p,scale(direction,unit*Math.max(...span)+16));
      line(c,start,end,gold,2,[7,6]);
    }
  } else {
    path(c,vertices,'#639d8966',jade,2.7);
    // Keep unit squares legible through the translucent shape.
    c.save();
    c.clip();
    grid(c,w,h,unit,origin,'#93b6a9');
    c.restore();
  }
  const labels = lettering(c,w,h);
  vertices.forEach(p=>labels.reserve(p,30,30));
  if (metric.bases && !axis) {
    const { left, width, top, height } = bounds(vertices);
    const measure = (a,b,tick,value) => {
      line(c,a,b,jade,1.2);
      for (const point of [a,b]) line(c,sub(point,tick),add(point,tick),jade,1.5);
      labels.label(value,center([a,b]),jade);
    };
    const x = left+width+19;
    measure([x,top],[x,top+height],[4,0],metric.bases.height);
    for (const y of [top,top+height]) {
      const base = vertices.filter(p=>Math.abs(p[1]-y)<1e-6);
      if (base.length!==2) continue;
      const z = y+(y===top?-20:20);
      measure([base[0][0],z],[base[1][0],z],[0,4],Math.round(distance(...base)/unit));
    }
  }
  vertices.forEach((p,i) => {
    if (fold>0) return;
    const prev = vertices.at(i-1), q = vertices[(i+1)%vertices.length];
    const u = scale(sub(q,p),1/distance(p,q)), v = scale(sub(prev,p),1/distance(p,prev));
    const r = Math.min(31,distance(prev,p)*.42,distance(p,q)*.42);
    const angle = Math.atan2(u[1],u[0]), arc = metric.angles[i]*Math.PI/180;
    if (metric.right[i]) {
      const a = scale(u,r*.75), b = scale(v,r*.75);
      path(c,[p,add(p,a),add(add(p,a),b),add(p,b)],'#ebce96',gold,1.8);
    } else if (i===s.corner) {
      c.beginPath();
      c.moveTo(...p);
      c.arc(...p,r,angle,angle+arc);
      finish(c,'#dfb773ba',gold,1.4);
    }
    if (i===s.corner) {
      line(c,p,q,blue,3.6);
      if (!metric.bases || axis || (u[0] && u[1]))
        labels.label(+metric.sides[i].toFixed(2),add(center([p,q]),scale([u[1],-u[0]],20)),blue);
      labels.label(Math.round(metric.angles[i])+'°',add(p,polar(r+16,angle+arc/2)),ink);
    }
  });
  vertices.forEach((p,i) => {
    dot(c,p,s.corner===i ? 12 : 10,red,paper,2);
    if (s.corner===i) dot(c,p,4,paper);
  });
  return { unit, onTable:p=>scale(sub(p,origin),1/unit) };
}

export function drawWheel(c,w,h,s) {
  const { angle } = rolling(s.d,s.progress);
  const unit = Math.min((w-24)/(Math.PI+1), (h-115))/2;
  const d = unit*s.d;
  const r = d/2, x = (w-d*Math.PI)/2, y = (h+d)/2 - 19;
  const axle = [x+r*angle,y-r];
  const end = x+d*Math.PI;
  const { label } = lettering(c,w,h);
  grid(c,w,h,unit/2,[x,y],'#e8e4da');
  path(c,[[x-12,y],[end+12,y],[end+12,y+24],[x-12,y+24]],'#f1dfbb','#a78b5b',1.2);
  for (let i=0; i<=31; i++) {
    const a = x+i*d/10;
    line(c,[a,y],[a,y+(i%10===0 ? 21 : i%5===0 ? 14 : 8)],ink,i%10===0 ? 1.8 : 1);
  }
  for (let i=0; i<=3; i++) label(i ? i+'d' : '0',[x+i*d,y+39],ink,16);
  line(c,[end,y-8],[end,y+28],red,1.6,[3,4]);
  label('πd',[end,y+66],red,17);
  line(c,[x,y],[axle[0],y],red,5);
  dot(c,axle,r,'#e4c9a1',ink,2.4);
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
  dot(c,add(axle,vector),Math.min(r*.23,7),paper,red,3);
  const a = axle[0];
  line(c,[a-r,y-d-19],[a+r,y-d-19],blue,1.4);
  for (const x of [a-r,a+r]) line(c,[x,y-d-24],[x,y-d-14],blue,1.6);
  label('d = '+s.d,[a,y-d-20],blue,15);
  return { axle, radius:r, span:end-x };
}

export function drawSectors(c,w,h,s) {
  const unit = Math.min((w-80)/Math.PI,(w-24)/3.7,(h-32)/3.2)/4;
  const r = s.radius*unit;
  const origin = [w/2,h/2+4];
  const { wedges } = sectors(s.slices,r,s.progress);
  const { label } = lettering(c,w,h);
  grid(c,w,h,unit,origin,'#e8e4da');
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
    finish(c,i%2 ? '#7fa99c' : '#e4bc7f',paper,1.5);
    c.beginPath();
    c.arc(...p,r,angle-half,angle+half);
    finish(c,null,i%2 ? jade : gold,3);
  });
  const handle = add(origin,[0,-r]);
  if (!s.progress) {
    line(c,origin,handle,ink,2.3);
    dot(c,origin,4,ink,paper);
    dot(c,handle,10,red,paper,2);
    label('r = '+s.radius,[origin[0],handle[1]-24],ink,16);
  }
  return { handle, unit };
}

export function drawTiles(c,w,h,s,pieces,colors,progress) {
  const { count, angle, gap } = tiling(s.n);
  const step = angle*Math.PI/180, origin = [w/2,h/2];
  // Reserve the radius of a full tile diameter plus its outward slide.
  const unit = (Math.min(w,h)-28)/(2*(1/Math.sin(Math.PI/s.n)+.85));
  const map = p => add(origin,scale(p,unit));
  grid(c,w,h,unit,origin,'#ece7da');
  const labels = lettering(c,w,h), vectors = [], polygons = [];
  const arc = (p,a,span,r,fill,edge) => {
    c.beginPath();
    c.moveTo(...p);
    c.arc(...p,r,a,a+span);
    c.closePath();
    finish(c,fill,edge,1.4);
  };
  // A faint second ring shows how the pattern would continue past the vertex.
  c.globalAlpha = .23*clamp((progress-.65)/.35,0,1);
  pieces.forEach(({points,ring},i) => {
    if (ring) path(c,points.map(map),colors[i%6],paper,3);
  });
  c.globalAlpha = 1;
  for (let i=0; i<count; i++) {
    const a = i*step-Math.PI/2, bisector = a+step/2;
    const t = clamp((progress-.54*i/count)/.22,0,1);
    const v = polar(unit*.85,bisector);
    const offset = scale(v,s.shifts[i]+(1-t)*.45);
    const home = pieces[i].points.map(map), tile = home.map(p=>add(p,offset));
    vectors.push(v);
    polygons.push(tile);
    if (s.shifts[i]) {
      c.setLineDash([5,4]);
      path(c,home,'#ead6aa40',gold,1.6);
      c.setLineDash([]);
    }
    c.globalAlpha = t;
    path(c,tile,colors[i],paper,2.5);
    c.globalAlpha = 1;
  }
  for (let i=0; i<count; i++) {
    if (progress<.54*i/count+.22) continue;
    const tile = polygons[i], tip = tile[0], a = i*step-Math.PI/2;
    if (i===s.selected) path(c,tile,null,ink,2);
    arc(tip,a,step,unit*.34,'#fffdf63d','#fffdf6c0');
    labels.label(angle+'°',add(tip,polar(unit*(s.n===3 ? .55 : .68),a+step/2)),ink,w<520?14:17,'#fffdf6ee');
  }
  if (gap && progress>=.78) {
    const a = count*step-Math.PI/2, span = gap*Math.PI/180;
    arc(origin,a,span,unit,'#c568462e',red);
    labels.label(gap+'°',add(origin,polar(unit*.74,a+span/2)),red,w<520?14:17);
  }
  dot(c,origin,6,ink,paper,2);
  function pick(p) {
    return polygons.findIndex(tile=>contains(tile,p));
  }
  return { vectors,pick };
}

export function drawTangram(c,w,h,layout,pieces,colors,selected,available,lift,done,snap) {
  const unit = Math.min(w/layout.w,h/layout.d), origin = [w/2,h/2];
  const map = p => add(origin,scale(p,unit));
  grid(c,w,h,unit,map(layout.mid),'#f0eadd');
  const slots = layout.targets.map(({pos,local})=>local.map(p=>map(add(pos,p))));
  slots.forEach((poly,i) => {
    const help = available.includes(i);
    path(c,poly,help ? '#f3d699' : '#d9d8ce',help ? gold : paper,1.5);
    if (help) hatch(c,poly,'#94561738');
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
      if (snap>=0) c.globalAlpha = .66;
    }
    path(c,poly,colors[i],active ? ink : paper,active ? 2.5 : 1.8);
    c.restore();
    if (active) dot(c,center(poly),4,paper,ink);
  }
  if (snap>=0) {
    path(c,slots[snap],null,paper,4);
    path(c,slots[snap],null,jade,2);
  }
  if (done) {
    const radius = Math.max(...pieces.flat().map(p=>distance(layout.mid,p)))+.17;
    for (let i=0; i<24; i++) {
      const d = polar(unit,i*TAU/24), a = add(map(layout.mid),scale(d,radius));
      line(c,a,add(a,scale(d,i%2 ? .12 : .27)),colors[i%7],2.5);
    }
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

const card = ['#ede2ca', '#dbcbb1', '#e7dbc5', '#d8c6ac', '#f5ebd5', '#e2d2b4'];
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
    return { points, edges, fill: side ? '#e3d4bb' : card[i % card.length] };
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
