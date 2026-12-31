import { add, area, center, distance, gridBases, measure, moveCorner, regularPolygon, scale, sub } from '../geometry-core.js';
import { boardPosition, button, formula, options, range, row, spoken, stat, t } from '../ui.js';
import { drawPegboard } from '../paper.js';
import { sound } from '../audio.js';

const choices = {
  triangle: ['三角形', 'Triangle', 'triangle'], square: ['正方形', 'Square', 'square'],
  rectangle: ['长方形', 'Rectangle', 'rectangle'], parallelogram: ['平行四边形', 'Parallelogram', 'parallelogram'],
  trapezoid: ['梯形', 'Trapezoid', 'trapezoid'], pentagon: ['五边形', 'Pentagon', 'pentagon'],
};
const examples = {
  triangle: [[0,-2], [3,2], [-3,2]],
  rectangle: [[-3,-2], [3,-2], [3,2], [-3,2]],
  square: [[-2,-2], [2,-2], [2,2], [-2,2]],
  parallelogram: [[-1,-2], [3,-2], [1,2], [-3,2]],
  trapezoid: [[-2,-2], [2,-2], [3,2], [-3,2]],
  pentagon: [[0,-3],[3,-1],[2,2],[-2,2],[-3,-1]],
};

function areaReading(points, bases) {
  const value = area(points), rounded = +value.toFixed(2);
  let calculation = '';
  if (bases) {
    const { widths:[a,b], height } = bases;
    const base = b && a!==b ? '('+a+' + '+b+')' : a;
    calculation = base+' × '+height+(a===b ? '' : ' ÷ 2')+' = ';
  }
  return formula(t('面积','Area')+(Math.abs(value-rounded)>1e-8?' ≈ ':' = ')+calculation+rounded);
}

export function shapes({ stage, controls, state:s, read, hint, insight }) {
  s.kind ??= 'triangle';
  s.count ??= 6;
  s.show ??= false;
  s.corner ??= 0;
  const example = () => s.kind==='polygon' ? regularPolygon(s.count,2.65) : examples[s.kind].slice();
  s.points ??= example();
  let metric, axis, held, onTable, unitPx, fold=0, checking=false;
  const mirrors = () => checking ? [axis] : s.show ? metric.axes : [];
  function select(kind) {
    s.kind = kind;
    s.points = example();
    s.corner = 0;
    sound('snap');
    update();
  }
  const presets = options('shape',choices,s.kind,select);
  const regular = button('shape-polygon',t('正多边形','Regular'),() => select('polygon'),'toggle','polygon');
  const sides = range('sides',t('边数','Sides'),3,12,s.count,n => { s.count=n; select('polygon'); });
  const mirror = button('mirror',t('对称轴','Mirrors'),() => { s.show=!s.show; update(); },'toggle','mirror');
  const check = button('fold',t('折一折','Fold'),() => {
    s.show = true;
    if (stage.reducedMotion) return update(fold!==1);
    update();
    checking = true;
    stage.animate(1900,n => {
      fold = Math.min(1,n*3,(1-n)*3);
      stage.draw();
    }, () => {
      checking = false;
      explain(true);
      stage.draw();
    });
  },'primary','fold');
  controls.append(presets,row(regular,mirror,check),sides);
  function explain(checked) {
    const match = metric.axes.length>0;
    const detail = match ? t('沿着虚线对折，两边刚好重合。','Fold along the dashed line. The two halves match.') :
      t('沿中线折一折，有一块露出来了。这个图形没有对称轴。','Fold down the middle. A piece sticks out because there is no mirror line.');
    insight((checked ? detail : t('白点标出正在测量的角，蓝线标出它的一条边。','The white dot marks the measured corner. The blue line marks one of its sides.')) +
      t(' 小方框表示直角。每个方格的面积是 1。',' A small square marks a right angle. Each grid square has area 1.'),
      metric.right.some(Boolean) ? t('拼相框时，让四个角都是直角，照片就能放平。','Make four square corners so your photo fits its frame.') :
        t('和大人一起把纸对折，剪出半只蝴蝶。打开纸，两边的翅膀就一样大！','With an adult, fold paper and cut half a butterfly. Open it to see matching wings!'));
  }
  function report(blocked=false) {
    const i = s.corner, n = s.points.length;
    const corner = t('第 '+(i+1)+' 个顶点，共 '+n+' 个。','Corner '+(i+1)+' of '+n+'.');
    read(spoken(corner+' '+boardPosition(s.points[i])+(blocked ? t('无法继续移动。',' Cannot move further.') : '')),
      areaReading(s.points,metric.bases),
      stat(t('边长','Side'),+metric.sides[i].toFixed(2)),stat(t('内角','Angle'),Math.round(metric.angles[i])+'°'),
      stat(t('直角','Right'),metric.right.filter(Boolean).length),stat(t('对称轴','Mirrors'),metric.axes.length));
  }
  function update(folded=false) {
    stage.stop();
    checking = folded;
    fold = folded ? 1 : 0;
    metric = measure(s.points);
    metric.bases = gridBases(s.points);
    axis = metric.axes[0] || { origin:center(s.points),direction:[0,1] };
    mirror.setAttribute('aria-pressed',s.show);
    if (stage.reducedMotion) check.setAttribute('aria-pressed',folded);
    else check.removeAttribute('aria-pressed');
    regular.setAttribute('aria-pressed',s.kind==='polygon');
    if (s.kind==='polygon') for (const b of presets.children) b.setAttribute('aria-pressed',false);
    sides.hidden = s.kind!=='polygon';
    report();
    hint(t('拖红点，看看面积','Drag a red dot'));
    explain(folded);
    stage.draw();
  }

  stage.paper = (c,w,h) => {
    const view = drawPegboard(c,w,h,s,metric,mirrors(),fold);
    unitPx = view.unit;
    onTable = view.onTable;
  };
  function place(point) {
    const next = moveCorner(s.points,s.corner,point,s.kind==='polygon');
    if (next===s.points) {
      if (!held) report(true);
      return;
    }
    s.points = next;
    // Continuous movement should not trigger a sound for every pixel.
    if (!held?.lastPluck || distance(held.lastPluck,next[s.corner])>=.35) {
      sound('pluck');
      if (held) held.lastPluck = next[s.corner];
    }
    update();
  }
  stage.keyboard(t('空格键选择下一个角，方向键移动。边长量到下一个角。',
    'Space selects the next corner. Use the arrow keys to move it. Side length is measured to the next corner.'),(_,delta) => {
    if (held) return;
    if (delta) place(add(s.points[s.corner],scale(delta,s.kind==='polygon' ? .25 : 1)));
    else {
      s.corner = (s.corner+1)%s.points.length;
      update();
    }
  });
  function move(p) {
    if (!held.moved && distance(p,held.start)<=5) return;
    const hit = onTable(p);
    if (!hit) return;
    held.moved = true;
    place(add(hit,held.offset));
  }
  stage.drag(p => {
    const hit = onTable(p);
    if (!hit) return false;
    const d = s.points.map(q=>distance(q,hit));
    const near = Math.min(...d);
    if (near > Math.max(.42,24/unitPx)) return false;
    s.corner = d.indexOf(near);
    held = { start:p,offset:sub(s.points[s.corner],hit),moved:false };
    update();
  },move,(p,cancelled) => {
    if (!cancelled) move(p);
    held = null;
  });
  update();
}
