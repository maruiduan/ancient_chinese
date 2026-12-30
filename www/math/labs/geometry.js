import { t, el, span, note, button, choices, range, reduced, icon } from '../ui.js';
import { clamp, mix, ease, angles, dissection, volume, polygonArea } from '../math-core.js';
import { path, line, rect, label, dot, paint, jade, gold, red, wheat, mint, coral, paper, ink, rule } from '../draw.js';
import { THREE, studio, wood, bevel, group } from '../studio.js';

export function blocks({ stage, state, controls, read, hint, insight }) {
  insight(t('数一层有几块，再乘层数，就知道整个积木有多大。', 'Count the blocks in one layer and multiply by the number of layers to find the volume.'),
    t('盖房子前，可以先算好要买多少块砖。', 'Estimate how many bricks to buy before building a house.'));
  state.dims ??= [4, 3, 2];
  state.yaw ??= .64;
  state.elevation ??= .52;
  state.split ??= false;
  const { scene, camera, draw, frame, contact } = studio(stage);
  const shadow = contact(0, 1, 1, .22);
  const model = group(scene);
  const translation = new THREE.Matrix4();
  const geo = bevel(.975, .975, .975, .066);
  const materials = [wood('#ca7447', '#8f3a20'), wood('#e7b36f', '#a96b28'), wood('#509581', '#215244')];
  const layers = Array.from({ length: 6 }, (_, i) => {
    const cubes = new THREE.InstancedMesh(geo, materials[i % 3], 36);
    cubes.castShadow = cubes.receiveShadow = true;
    model.add(cubes);
    return cubes;
  });
  const presets = [[4,4,1],[3,3,3],[4,3,2]];
  const ranges = el('div', 'stack ranges');
  const preset = choices('solid', [t('平方', 'Square'), t('立方', 'Cube'), t('长方体', 'Cuboid')], 2, i => {
    state.dims = presets[i].slice();
    sliders();
    update();
  });
  const split = button('layers', t('分层切开', 'Slice Layers'), () => {
    state.split = !state.split;
    update();
  }, 'action', 'layers');
  controls.append(preset, ranges, split);
  function sliders() {
    const labels = [t('长 a', 'Length a'), t('宽 b', 'Width b'), t('高 c', 'Height c')];
    ranges.replaceChildren(...labels.map((text, i) => range('abc'[i], text, 1, 6, state.dims[i], n => {
      state.dims[i] = n;
      update();
    })));
  }
  function update() {
    const [a, b, c] = state.dims, { layer, total, power } = volume(a, b, c);
    shadow.scale.set(a * 1.8, b * 1.8, 1);
    read(span([a,b,c].join(' × ')), '=', ...(power ? [span(a + (power === 2 ? '²' : '³'), 'red'), '='] : []),
      span(String(total), 'green'));
    hint(t('拖动旋转 · 每层 ' + layer + ' 块，共 ' + c + ' 层', 'Drag to turn · ' + layer + ' per layer × ' + c + (c === 1 ? ' layer' : ' layers')), 'drag');
    split.disabled = c === 1;
    split.setAttribute('aria-pressed', state.split && c > 1);
    presets.forEach((v, i) => preset.children[i].setAttribute('aria-pressed', v.every((n, j) => state.dims[j] === n)));
    layers.forEach((cubes, i) => {
      cubes.visible = i < c;
      if (!cubes.visible) return;
      cubes.count = layer;
      for (let k = 0; k < layer; k++) {
        cubes.setMatrixAt(k, translation.makeTranslation(k % a - (a-1)/2, 0, Math.floor(k/a) - (b-1)/2));
      }
      cubes.instanceMatrix.needsUpdate = true;
      cubes.computeBoundingSphere();
    });
    stage.invalidate();
  }
  sliders();
  update();
  let lastX, lastY, separation = +state.split;
  stage.drag((x, y) => { lastX = x; lastY = y; }, (x, y) => {
    state.yaw -= (x - lastX) * .012;
    state.elevation = clamp(state.elevation + (y - lastY) * .009, .035, 1.55);
    lastX = x;
    lastY = y;
  });
  stage.render(dt => {
    separation = reduced() ? +state.split : separation + clamp(+state.split - separation, -dt*2, dt*2);
    const [a,b,c] = state.dims;
    const gap = .78 * ease(separation), height = c + gap * (c - 1);
    layers.forEach((cubes, i) => { cubes.position.y = .5 + (1 + gap) * i; });
    const { yaw, elevation } = state;
    const sx = Math.sin(yaw), sz = Math.cos(yaw), r = Math.cos(elevation);
    const width = a * Math.abs(sz) + b * Math.abs(sx);
    const depth = a * Math.abs(sx) + b * Math.abs(sz);
    frame(width * 1.3, (height * r + depth * Math.sin(elevation)) * 1.17);
    camera.position.set(sx*r*30, 30*Math.sin(elevation) + height/2, sz*r*30);
    camera.lookAt(0, height/2, 0);
    draw();
    return separation !== +state.split;
  });
}

function transition(controls, state, stage, id, go, back, describe) {
  state.target ??= 0;
  let p = state.target;
  const toggle = button(id, '', () => {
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
    reset() { state.target = 0; p = 0; sync(); },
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
  const anim = transition(controls, state, stage, 'pour', t('倾倒拼合', 'Pour & Fit'), t('拼回去', 'Put back'));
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
    hint(t('斜边 ', 'Long side ') + 'c = ' + c + '  ·  ' + a*a + ' + ' + b*b + ' = ' + model.c2, 'split');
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
    const fill = ['#8bc2ac', '#e8b76b'], edge = [jade, gold];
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
      path(ctx, poly.map(xy), fill[side], edge[side], 1.4);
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
  const totals = el('div', 'angle-list');
  controls.append(note(t('把三角形拉得又长又瘦，三个角加起来会变吗？',
    'Make a long, thin triangle. Does the sum of the angles change?')), totals);
  const anim = transition(controls, state, stage, 'fold', t('折角拼成一条线', 'Fold into 180°'),
    t('放回三个角', 'Put the angles back'), folded => {
      if (folded) hint(t('三个角拼成一条直线，点一下再试试', 'Tap the half-circle to try another shape'));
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
  }, move, () => { active = -1; });
  stage.draw2D((ctx, w, h, dt) => {
    const p = anim.step(dt), points = coords(), arcs = angles(points);
    const degrees = arcs.map(a => a.degrees + '°');
    if (previous !== degrees.join()) {
      read(span(degrees[0], 'green'), '+', span(degrees[1], 'gold'), '+', span(degrees[2], 'red'), '= 180°');
      totals.replaceChildren(...degrees.map((n, i) => span('∠' + 'ABC'[i] + '  ' + n, ['green', 'gold', 'red'][i])));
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
      dot(ctx, x, y, active === i ? 20 : 16, colors[i], paper, 2.5);
      label(ctx, 'ABC'[i], x,y,paper,15);
    });
    return p !== state.target;
  });
}
