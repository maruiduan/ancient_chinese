import { add, center, clamp, distance, foldPoint, measure, movable, polar, regularPolygon,
  scale, splitPolygon, sub } from '../geometry-core.js';
import { button, options, range, row, stat, t } from '../ui.js';
import { blue, dot, finish, fmt, gold, grid, hatch, ink, jade, lettering, line, paper, path, red } from '../draw.js';

const choices = {
  triangle: ['三角形', 'Triangle', 'triangle'], rectangle: ['长方形', 'Rectangle', 'rectangle'],
  square: ['正方形', 'Square', 'square'], parallelogram: ['平行四边形', 'Parallelogram', 'parallelogram'],
  trapezoid: ['梯形', 'Trapezoid', 'trapezoid'], polygon: ['正多边形', 'Regular polygon', 'polygon'],
};
const examples = {
  triangle: [[0,-2], [3,2], [-3,2]],
  rectangle: [[-3,-2], [3,-2], [3,2], [-3,2]],
  square: [[-2,-2], [2,-2], [2,2], [-2,2]],
  parallelogram: [[-1,-2], [3,-2], [1,2], [-3,2]],
  trapezoid: [[-2,-2], [2,-2], [3,2], [-3,2]],
};

export function shapes({ stage, controls, state: s, read, hint, insight }) {
  s.kind ??= 'triangle';
  s.count ??= 6;
  s.show ??= true;
  const example = () => s.kind === 'polygon' ? regularPolygon(s.count, 2.5) : examples[s.kind].slice();
  s.points ??= example();
  let metric, axis, fold = 0, unit, origin, vertices, active = -1, offset;
  function resetPoints() {
    active = -1;
    s.points = example();
    update();
  }
  const optionsPanel = options('shape', choices, s.kind, key => {
    s.kind = key;
    resetPoints();
  });
  const sides = range('sides', t('边数', 'Sides'), 3, 12, s.count, n => {
    s.count = n;
    resetPoints();
  });
  const mirror = button('mirror', t('对称轴', 'Mirror lines'), () => {
    s.show = !s.show;
    update();
  }, 'toggle', 'mirror');
  const check = button('fold', t('折一折', 'Fold to check'), () => {
    s.show = true;
    update();
    stage.animate(1050, n => {
      fold = n;
      stage.draw();
    }, () => {
      explain(true);
      stage.animate(1300, n => {
        fold = Math.min(1, 2 * (1 - n));
        stage.draw();
      });
    });
  }, 'primary', 'fold');
  controls.append(optionsPanel, sides, row(mirror), check);
  function explain(checked) {
    const n = metric.axes.length, corners = metric.right.filter(Boolean).length;
    const message = n ? t('两边刚好重合！', 'The halves match! ') :
      t('边上露出来一小块，两边不一样。', 'A piece sticks out. The halves differ. ');
    const description = n ? t('沿着红虚线折，能把图形的两半叠在一起。', 'Fold on a red line to match the two halves. ') :
      t('这条虚线两边不一样。试试把红点拖回去。', 'The two sides differ. Try moving a dot back. ');
    const detail = s.kind === 'polygon' && n === s.count ?
      t('正 ' + s.count + ' 边形有 ' + n + ' 条对称轴。', 'All ' + n + ' sides match. There are ' + n + ' mirrors.') :
      corners ? t('小方框标出了 ' + corners + ' 个直角。',
        corners === 1 ? 'A little square marks 1 right angle.' : 'Little squares mark ' + corners + ' right angles.') :
      metric.ticks.some(Boolean) ? t('小短线一样的边一样长。', 'Matching ticks mean equal sides.') :
        t('最长的边有 ' + fmt(Math.max(...metric.sides)) + ' 格。', 'The longest side measures ' + fmt(Math.max(...metric.sides)) + ' squares.');
    let observation = (checked ? message : s.show ? description : '') + detail;
    if (active >= 0 && active < metric.angles.length) {
      const angle = Math.round(metric.angles[active]);
      observation = t('你拖动的角现在是 ' + angle + '°。' + (n ? '两边还能重合！' : '再折一折，看看两边一样吗？'),
        'Your corner is now ' + angle + '°. ' + (n ? 'The halves still match!' : 'Try folding again. Do the halves match?'));
    }
    insight(observation,
      corners ? t('拼相框时，让四个角都是直角，照片就能放平。', 'Make four square corners so your photo fits its frame.') :
        t('把纸对折，剪出半只蝴蝶。打开纸，两边的翅膀就一样大！', 'Fold paper and cut half a butterfly. Open it to see two matching wings!'));
  }
  function update() {
    stage.stop();
    fold = 0;
    metric = measure(s.points);
    axis = metric.axes[0] || { origin: center(s.points), direction: [0,1] };
    mirror.setAttribute('aria-pressed', s.show);
    sides.hidden = s.kind !== 'polygon';
    read(stat(t('边', 'Sides'), s.points.length), stat(t('直角', 'Right angles'), metric.right.filter(Boolean).length),
      stat(t('对称轴', 'Mirrors'), metric.axes.length));
    hint(t('拖红点变形状', 'Drag red dots'));
    explain(false);
    stage.draw();
  }

  stage.paint = (c,w,h) => {
    origin = [w/2,h/2];
    const margin = w < 520 ? 54 : 82;
    unit = Math.min((w-margin)/7, (h-margin)/5);
    const map = p => add(origin, scale(p,unit));
    vertices = s.points.map(map);
    grid(c,w,h,unit,origin);
    const labels = lettering(c,w,h);
    const small = w < 520 || vertices.length > 8;
    const size = small ? 14 : 18;
    if (fold > 0) {
      const [still, moving] = splitPolygon(s.points, axis);
      path(c, vertices, '#2f6f5e0a', '#b4b4a4');
      path(c, still.map(map), '#64af9770', jade, 2);
      const flap = moving.map(p => map(foldPoint(p, axis, fold)));
      path(c, flap, '#db9a4290', red, 2);
      hatch(c, flap, '#9b332550');
    } else {
      path(c, vertices, '#71b09b52', jade, 2.7);
      hatch(c, vertices, '#2f6f5e20', 9);
    }
    if (s.show) {
      for (const a of fold || !metric.axes.length ? [axis] : metric.axes) {
        const p = map(a.origin), d = scale(a.direction, w + h);
        line(c, sub(p,d), add(p,d), metric.axes.length > 4 ? '#9b332585' : red, 1.6, [7,6]);
      }
    }
    if (fold) return;
    vertices.forEach(p => labels.reserve(p, 30, 30));
    vertices.forEach((p,i) => {
      const prev = vertices.at(i-1), q = vertices[(i+1)%vertices.length];
      const u = scale(sub(q,p), 1/distance(p,q)), v = scale(sub(prev,p), 1/distance(p,prev));
      const normal = [u[1],-u[0]], mid = center([p,q]);
      const length = metric.sides[i];
      const radius = Math.min(small ? 21 : 30, Math.min(distance(prev,p), distance(p,q)) * .32);
      const angle = Math.atan2(u[1],u[0]), arc = metric.angles[i]*Math.PI/180;
      if (metric.right[i]) {
        const a = scale(u, radius*.72), b = scale(v, radius*.72);
        path(c, [p,add(p,a),add(add(p,a),b),add(p,b)], '#f9d490', gold, 1.8);
      } else {
        c.beginPath();
        c.moveTo(...p);
        c.arc(...p, radius, angle, angle+arc);
        finish(c, '#eeb65099', gold, 1.4);
      }
      const ticks = metric.ticks[i];
      for (let k=0; k<ticks; k++) {
        const at = add(mid, scale(u, (k-(ticks-1)/2)*5)), d = scale(normal, 6);
        line(c, sub(at,d), add(at,d), ink, 2.2);
      }
      labels.label(fmt(length), add(mid, scale(normal, small ? 21 : 27)), blue, size);
      labels.label(Math.round(metric.angles[i]) + '°', add(p, polar(radius+size, angle+arc/2)),
        '#693f0b', size-1, '#fff6dfee');
    });
    vertices.forEach((p,i) => {
      dot(c, p, active === i ? 19 : 14, '#9b332520');
      dot(c, p, active === i ? 11 : 9, red, paper, 2);
      dot(c, p, 2.3, paper);
    });
  };
  stage.drag(p => {
    if (!vertices) return false;
    const distances = vertices.map(q => distance(p,q));
    if (Math.min(...distances) > 31) return false;
    active = distances.indexOf(Math.min(...distances));
    offset = sub(vertices[active], p);
    update();
  }, p => {
    if (active < 0 || active >= s.points.length) return;
    const proposal = scale(sub(add(p,offset),origin), 1/unit).map((v,i) => {
      const half = Math.round(v*2)/2, limit = i ? 2.5 : 3.5;
      return clamp(Math.abs(half-v) < .09 ? half : v, -limit, limit);
    });
    const next = s.points.slice();
    next[active] = proposal;
    if (movable(next, Math.min(1.15, 42/unit))) {
      s.points = next;
      update();
    }
  }, () => { active = -1; stage.draw(); });
  update();
}
