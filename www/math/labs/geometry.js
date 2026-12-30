import { t, el, span, button, choices, range, setRange, reduced, icon } from '../ui.js';
import { clamp, mix, ease, angles, dissection, volume, polygonArea } from '../math-core.js';
import { path, line, rect, label, dot, paint, jade, gold, red, wheat, mint, coral, paper, ink, rule } from '../draw.js';
import { THREE, studio, wood, bevel } from '../studio.js';
import { sound } from '../sound.js';

const finishes = [['#a55d36','#482417'], ['#3f9984','#144538'], ['#efb872','#aa6721']];
const views = [[.64,.55], [0,.006], [0,Math.PI/2-.001]];

function woodenLayers(room) {
  const geo = bevel(.983,.983,.983,.088);
  const materials = finishes.map(colors => wood(...colors));
  const matrix = new THREE.Matrix4(), tint = new THREE.Color();
  const layers = Array.from({ length:6 }, (_,i) => {
    const cubes = new THREE.InstancedMesh(geo, materials[i%3], 36);
    cubes.castShadow = cubes.receiveShadow = true;
    room.scene.add(cubes);
    return cubes;
  });
  const shadow = room.contact(0, 1, 1, .34);
  return {
    resize(a,b) {
      shadow.scale.set(a*1.85,b*1.85,1);
      layers.forEach((cubes,i) => {
        cubes.count = a*b;
        for (let k=0;k<a*b;k++) {
          const n = i*19+k*13;
          matrix.makeRotationY((n%4)*Math.PI/2).setPosition(k%a-(a-1)/2,0,Math.floor(k/a)-(b-1)/2);
          cubes.setMatrixAt(k,matrix);
          cubes.setColorAt(k,tint.setScalar(.86 + .03*(n%8)));
        }
        cubes.instanceMatrix.needsUpdate = cubes.instanceColor.needsUpdate = true;
        cubes.computeBoundingSphere();
      });
    },
    render({ sx, sz, up, r, height, width, extent, seats }) {
      layers.forEach((cubes,i) => {
        const seat = seats[i];
        cubes.visible = !!seat;
        if (!seat) return;
        cubes.position.y = seat.y;
        cubes.scale.set(1,seat.scale,1);
      });
      room.frame(width,extent);
      room.camera.position.set(sx*r*30,up*30+height/2,sz*r*30);
      room.camera.lookAt(0,height/2,0);
      room.draw();
    },
  };
}

// Orthographic face projection for devices without WebGL.
function drawLayers(ctx,w,h,{ a,b,sx,sz,r,up,width,height,extent,seats }) {
  const unit = Math.min(w/width,h/extent);
  const cubes = [];
  for (const [i,seat] of seats.entries()) for (let k=0;k<a*b;k++) {
    const x = k%a-(a-1)/2, z = Math.floor(k/a)-(b-1)/2;
    cubes.push({ x,z,i,...seat,depth:(x*sx+z*sz)*r+seat.y*up });
  }
  cubes.sort((a,b) => a.depth-b.depth);
  for (const { x,y,z,i,scale } of cubes) {
    const project = (u,v,d) => {
      const X = x+u*.486, Y = y+v*.486*scale-height/2, Z = z+d*.486;
      return [w/2+unit*(X*sz-Z*sx), h/2-unit*(Y*r-(X*sx+Z*sz)*up)];
    };
    const [face,edge] = finishes[i%3];
    const l = Math.sign(sx)||1, f = Math.sign(sz)||1;
    for (const [p,q,shade] of [[l,0,edge],[0,f,face]]) {
      path(ctx,[[p||1,1,q||1],[p||-1,1,q||-1],[p||-1,-1,q||-1],[p||1,-1,q||1]]
        .map(v => project(...v)),shade,paper,1);
    }
    path(ctx,[project(-1,1,-1),project(1,1,-1),project(1,1,1),project(-1,1,1)],['#da9964','#75bba3','#ffd095'][i%3],paper,1);
  }
}

export function blocks({ stage, state, controls, read, hint, insight }) {
  insight(t('先数一层，再乘层数，就知道一共有多少块！', 'Count one layer, then multiply by the number of layers!'),
    t('砌墙之前，就能算好要买多少块砖。', 'That tells you how many bricks to buy for a wall.'));
  state.dims ??= [4,3,2];
  state.shown ??= state.dims[2];
  state.split ??= false;
  state.yaw ??= views[0][0];
  state.elevation ??= views[0][1];
  state.view ??= 0;
  const room = studio(stage);
  const model = room && woodenLayers(room);
  let yaw = state.yaw, elevation = state.elevation, separation = +state.split;
  let visible = state.shown, bounce = 1;
  const presets = [[4,4,1],[3,3,3],[4,3,2]];
  const ranges = el('div','stack ranges');
  const preset = choices('solid', [t('平方','Square'), t('立方','Cube'), t('长方体','Cuboid')], 2, i => {
    state.dims = presets[i].slice();
    state.shown = state.dims[2];
    sliders();
    update();
  });
  const split = button('layers', t('分层','Spread layers'), () => {
    state.split = !state.split;
    update();
  }, 'action', 'layers');
  const layerCount = n => n + ' / ' + state.dims[2];
  const slice = range('layer-slice',t('切层','Layer slice'),1,state.dims[2],state.shown,n => {
    state.shown = n;
    update();
  }, layerCount);
  const view = choices('view',[t('立体','3D'), t('正面','Front'), t('俯视','Top')],state.view,i => {
    const [y,e] = views[i];
    state.view = i;
    state.yaw = yaw + Math.atan2(Math.sin(y-yaw), Math.cos(y-yaw));
    state.elevation = e;
    sound.wood();
    stage.invalidate();
  });
  controls.append(slice, split, preset, ranges, view);
  function sliders() {
    const labels = [t('长','Length'), t('宽','Width'), t('高','Height')];
    ranges.replaceChildren(...labels.map((text,i) => range('abc'[i],text,1,6,state.dims[i],n => {
      state.dims[i] = n;
      if (i === 2) state.shown = n;
      update();
    })));
  }
  function update(snap = true) {
    const [a,b,c] = state.dims, { shown } = state, { layer,total,power } = volume(a,b,shown);
    if (snap) { sound.wood(); bounce = 0; }
    read(span([a,b,shown].join(' × ')), '=', ...(power ? [span(a+(power===2?'²':'³'),'red'),'='] : []),
      span(String(total),'green'));
    hint(t('拖动旋转 · 每层 ' + layer + ' 块', 'Drag to turn · ' + layer + ' per layer'), 'drag');
    const input = slice.querySelector('input');
    input.max = c;
    input.disabled = c === 1;
    setRange(slice,shown,layerCount(shown));
    split.disabled = shown === 1;
    split.setAttribute('aria-pressed', state.split && shown>1);
    presets.forEach((v,i) => preset.children[i].setAttribute('aria-pressed',v.every((n,j) => state.dims[j] === n)));
    model?.resize(a,b);
    stage.invalidate();
  }
  sliders();
  update(false);
  let lastX,lastY;
  stage.drag((x,y) => { lastX=x; lastY=y; }, (x,y) => {
    state.yaw -= (x-lastX)*.013;
    state.elevation = clamp(state.elevation+(y-lastY)*.009,.006,1.569);
    lastX=x;
    lastY=y;
    if (state.view !== -1) {
      state.view = -1;
      for (const b of view.children) b.setAttribute('aria-pressed',false);
    }
  });
  function step(dt,ctx) {
    const instant = reduced();
    const approach = (a,b) => instant || Math.abs(a-b)<.001 ? b : mix(a,b,1-Math.exp(-dt*(stage.dragging?36:15)));
    yaw = approach(yaw,state.yaw);
    elevation = approach(elevation,state.elevation);
    separation = approach(separation,+state.split);
    visible = instant ? state.shown : visible + clamp(state.shown-visible,-dt*7,dt*7);
    bounce = instant ? 1 : Math.min(1,bounce+dt*3.4);
    const [a,b] = state.dims;
    const gap = .84*ease(separation);
    const height = visible + gap*(visible-1);
    const seats = Array.from({ length:Math.ceil(visible) },(_,i) => {
      const scale = ease(Math.min(1,visible-i));
      const lift = .12*Math.abs(Math.sin(bounce*Math.PI*2))*(1-bounce);
      return { scale, y: .5+(1+gap)*i + lift + (1-scale)*.32 };
    });
    const sx = Math.sin(yaw), sz = Math.cos(yaw), r = Math.cos(elevation), up = Math.sin(elevation);
    const depth = a*Math.abs(sx)+b*Math.abs(sz);
    const width = (a*Math.abs(sz)+b*Math.abs(sx))*1.15;
    const extent = (height*r+depth*up)*1.16;
    const pose = { a,b,width,extent,height,seats,sx,sz,r,up };
    if (model) model.render(pose);
    else drawLayers(ctx,stage.width,stage.height,pose);
    return bounce<1 || separation !== +state.split || yaw !== state.yaw ||
      elevation !== state.elevation || visible !== state.shown;
  }
  if (model) stage.render(dt => step(dt));
  else stage.draw2D((ctx,w,h,dt) => step(dt,ctx));
}

function transition(controls, state, stage, id, go, back, describe) {
  state.target ??= 0;
  let p = state.target;
  const toggle = button(id, '', () => {
    sound.wood();
    state.target = 1 - state.target;
    sync();
  }, 'primary action');
  function sync() {
    toggle.replaceChildren(icon(state.target ? 'back' : 'play'), state.target ? back : go);
    toggle.setAttribute('aria-pressed', Boolean(state.target));
    describe?.(state.target);
    stage.invalidate();
  }
  controls.append(toggle);
  sync();
  return {
    reset() { sound.wood(); state.target = 0; p = 0; sync(); },
    step(dt) {
      p = reduced() ? state.target : p + clamp(state.target - p, -dt * .85, dt * .85);
      return ease(p);
    },
  };
}

export function pythagoras({ stage, state, controls, read, hint, insight }) {
  insight(t('直角两边的正方形，正好能拼满斜边上的正方形。', 'The squares on the two short sides fill the square on the long side exactly.'),
    t('量出离塔的距离和拉绳的长度，就能算出塔有多高。', 'Use a rope from a tower top and the distance to its base to find its height.'));
  const presets = [[3,4],[6,8],[5,12]];
  state.legs ??= [3,4];
  let model;
  const ranges = el('div', 'stack ranges');
  const preset = choices('triple', ['3 · 4 · 5', '6 · 8 · 10', '5 · 12 · 13'], 0, i => {
    state.legs = presets[i].slice();
    sliders();
    anim.reset();
    update();
  });
  controls.append(preset, ranges);
  const anim = transition(controls, state, stage, 'pour', t('倾倒拼合', 'Pour & fit'), t('拼回去', 'Put back'));
  stage.canvas.classList.add('tap');
  stage.canvas.addEventListener('click', () => controls.querySelector('#pour').click());
  function sliders() {
    ranges.replaceChildren(...['a', 'b'].map((letter, i) =>
      range('leg-' + letter, t('直角边 ', 'Leg ') + letter, 2, 12, state.legs[i], n => {
        state.legs[i] = n;
        anim.reset();
        update();
      })));
  }
  function update() {
    const [a,b] = state.legs;
    model = dissection(a,b);
    const c = Number.isInteger(model.c) ? String(model.c) : '√' + model.c2;
    read(span(a + '²', 'green'), '+', span(b + '²', 'gold'), '=', span('c² = ' + model.c2, 'red'));
    hint(t('点一下拼图', 'Tap to fit') + ' · c = ' + c, 'split');
    presets.forEach(([u,v], i) => preset.children[i].setAttribute('aria-pressed', u === a && v === b));
    stage.invalidate();
  }
  sliders();
  update();
  stage.draw2D((ctx, w, h, dt) => {
    const p = anim.step(dt), [a,b] = state.legs;
    const { squares, target, pieces } = model;
    const scale = Math.min((w - 32) / (a + 2*b), (h - 24) / (2*a + b));
    const ox = (w - a*scale)/2, oy = (h - b*scale)/2;
    const xy = ([x,y]) => [ox + x * scale, oy + y * scale];
    const glaze = (top, bottom, light, base, shade) => {
      const gradient = ctx.createLinearGradient(0, top, 0, bottom);
      gradient.addColorStop(0, light);
      gradient.addColorStop(.5, base);
      gradient.addColorStop(1, shade);
      return gradient;
    };
    const fill = [
      glaze(oy-a*scale, oy, '#b0ddc5', '#8bc2ac', '#61a38a'),
      glaze(oy, oy+b*scale, '#ffdb96', '#e8b76b', '#d79740'),
    ], edge = [jade, gold];
    for (const square of squares) path(ctx, square.map(xy), '#faf6ec', rule, 1.5);
    path(ctx, target.map(xy), '#fff4ec', red, 2.4);
    path(ctx, [[0,0], [a,0], [0,b]].map(xy), paper, ink, 2);
    rect(ctx, ox, oy, Math.min(11,scale*.55), Math.min(11,scale*.55), 0, null, ink, 1.5);
    if (!p) {
      squares.forEach((square, i) => path(ctx, square.map(xy), fill[i], edge[i], 2));
    }
    for (const [i, { side, poly, dx, dy }] of pieces.entries()) {
      const t = ease(clamp((p - i * .032) / (1 - (pieces.length-1)*.032), 0, 1));
      ctx.save();
      ctx.translate(dx*scale*t, dy*scale*t - 14*Math.sin(t*Math.PI));
      ctx.shadowColor = '#54341650';
      ctx.shadowOffsetY = 5;
      ctx.shadowBlur = 6;
      path(ctx, poly.map(xy), fill[side], edge[side], 1.6);
      ctx.shadowColor = 'transparent';
      ctx.clip();
      const limit = side ? b : a;
      for (let j = -limit; j <= limit; j++) {
        const offset = scale * j;
        line(ctx, ox+offset, oy-limit*scale, ox+offset, oy+limit*scale, edge[side], .75);
        line(ctx, ox-limit*scale, oy+offset, ox+limit*scale, oy+offset, edge[side], .75);
      }
      ctx.restore();
    }
    path(ctx, [...target, target[0]].map(xy), null, red, 2.7);
    if (!p || p === 1) {
      for (const [i, square] of [...squares, target].entries()) {
        if (p && i !== 2) continue;
        const [x,y] = xy(square[0].map((v,j) => (v + square[2][j])/2));
        const size = Math.min(21, Math.sqrt(polygonArea(square))*scale*.3);
        rect(ctx, x-size*1.1, y-size*.79, size*2.2, size*1.58, 5, paper);
        label(ctx, ['a²','b²','c²'][i], x, y, [jade,gold,red][i], size);
      }
    }
    return p !== state.target;
  });
}

export function triangle({ stage, state, controls, read, hint, insight }) {
  insight(t('不管三角形怎么变，三个角总能拼成一个平角。', 'Stretch any triangle and its three angles still fit on a straight line.'),
    t('设计桥梁时，工程师用三角形固定钢架的形状。', 'Engineers use triangles to hold a bridge frame in shape.'));
  state.points ??= [[.48,.17],[.17,.79],[.83,.73]];
  const colors = [jade,gold,red], fills = [mint,wheat,coral];
  const anim = transition(controls, state, stage, 'fold', t('折角拼成一条线', 'Fold into 180°'),
    t('放回三个角', 'Put the angles back'), folded => {
      if (folded) hint(t('点一下再试试', 'Tap to unfold'));
      else hint(t('拖动任意一个顶点', 'Drag any corner'), 'drag');
    });
  const coords = () => state.points.map(([x,y]) => [x * stage.width, y * stage.height]);
  let active = -1, previous = '';
  function move(x, y) {
    if (active < 0) return;
    const { width: w, height: h } = stage;
    const next = [clamp(x, 23, w-23), clamp(y, 23, h-23)];
    const proposed = coords();
    proposed[active] = next;
    if (proposed.some(([u,v], i) => i !== active && Math.hypot(next[0]-u, next[1]-v) < 45)
        || polygonArea(proposed) < 1) return;
    state.points[active] = [next[0] / w, next[1] / h];
  }
  stage.drag((x,y) => {
    if (state.target) { anim.reset(); return; }
    active = coords().findIndex(([u,v]) => Math.hypot(x-u, y-v) <= 29);
  }, move, () => { if (active >= 0) sound.wood(); active = -1; });
  stage.draw2D((ctx, w, h, dt) => {
    const p = anim.step(dt), points = coords(), arcs = angles(points);
    const degrees = arcs.map(a => a.degrees + '°');
    if (previous !== degrees.join()) {
      read(span(degrees[0], 'green'), '+', span(degrees[1], 'gold'), '+', span(degrees[2], 'red'), '= 180°');
      previous = degrees.join();
    }
    const radius = Math.min(51, w * .12, h * .15, ...points.map(([x, y], i) => {
      const [u, v] = points[(i+1)%3];
      return Math.hypot(x-u, y-v)*.47;
    }));
    const cx = w/2, cy = h*.72;
    if (p > 0) {
      ctx.globalAlpha = p;
      line(ctx, w*.1, cy, w*.9, cy, ink, 3);
      label(ctx, '180°', cx, cy+32, ink, 23);
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = 1 - p;
    path(ctx, points, '#faf5e6', ink, 2.5);
    ctx.globalAlpha = 1;
    let rotation = Math.PI;
    const reserved = points.map(([x,y]) => [x,y,23,23]);
    for (const [i, arc] of arcs.entries()) {
      const [x,y] = points[i];
      const turn = rotation - arc.start;
      const start = arc.start + p * Math.atan2(Math.sin(turn), Math.cos(turn));
      rotation += arc.angle;
      const r = mix(radius, Math.min(w*.33, h*.53), p);
      const u = mix(x,cx,p), v = mix(y,cy,p);
      ctx.beginPath();
      ctx.moveTo(u,v);
      ctx.arc(u,v,r,start,start+arc.angle);
      ctx.closePath();
      paint(ctx, fills[i], colors[i], 2.2);
      if (p) continue;
      const mid = start + arc.angle/2;
      // Move a label to the free side if a very thin triangle, another handle,
      // or the edge of the canvas would otherwise cover it.
      const turns = [0, Math.PI, -1.5, 1.5, -.65, .65, 2.4, -2.4];
      for (const angle of turns) {
        const tx = x + Math.cos(mid + angle)*(r + 22);
        const ty = y + Math.sin(mid + angle)*(r + 22);
        if (tx < 23 || tx > w-23 || ty < 14 || ty > h-14 ||
          reserved.some(([a,b,dx,dy]) => Math.abs(a-tx) < dx+22 && Math.abs(b-ty) < dy+14)) continue;
        reserved.push([tx,ty,22,14]);
        rect(ctx, tx-21,ty-12,42,24,6,paper);
        label(ctx, degrees[i], tx,ty,colors[i],15);
        break;
      }
    }
    if (!p) points.forEach(([x,y],i) => {
      dot(ctx, x+1, y+3, 21, '#46362436');
      dot(ctx, x, y, active === i ? 22 : 20, colors[i], paper, 2.5);
      dot(ctx, x, y-1, 16, null, '#ffeca2a8', 1.5);
      dot(ctx, x-7, y-10, 2, '#ffffffaa');
      label(ctx, 'ABC'[i], x,y,paper,15);
    });
    return p !== state.target;
  });
}
