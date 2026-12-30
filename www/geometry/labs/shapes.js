import { add, center, distance, dot, foldPoint, measure, moveCorner, polar, regularPolygon,
  rotate, scale, splitPolygon, sub } from '../geometry-core.js';
import { boardPosition, button, options, range, row, spoken, stat, t } from '../ui.js';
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
const unit = v => scale(v,1/Math.hypot(...v));

// Keep the view still throughout a fold. Each vertex travels between its
// two footprints and rises by at most half the distance between them.
function framing(moving,axis) {
  const elevation = 1.04, yaw = -.095, cos = Math.cos(elevation), sin = Math.sin(elevation);
  let left = -5.425, right = 5.425, above = 4.2, below = 4.2;
  for (const p of moving) {
    const end = foldPoint(p,axis,1), peak = .25+distance(p,end)/2;
    for (const q of [p,end]) {
      const [x,z] = rotate(q,yaw);
      left = Math.min(left,x-.25);
      right = Math.max(right,x+.25);
      above = Math.max(above,peak*cos-z*sin+.25);
      below = Math.max(below,z*sin+.25);
    }
  }
  const [x,z] = rotate([(left+right)/2,0],-yaw);
  return [right-left,above+below,elevation,yaw,[x,(above-below)/(2*cos),z]];
}

export function shapes({ stage, controls, state:s, read, hint, insight }) {
  s.kind ??= 'triangle';
  s.count ??= 6;
  s.show ??= false;
  s.corner ??= 0;
  const example = () => s.kind==='polygon' ? regularPolygon(s.count,2.65) : examples[s.kind].slice();
  s.points ??= example();
  let metric, axis, held, onTable, unitPx, fold=0, dirty=true, checking=false;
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
      dirty = true;
      stage.draw();
    });
  },'primary','fold');
  controls.append(presets,row(regular,mirror,check),sides);
  function explain(checked) {
    const match = metric.axes.length>0;
    const detail = match ? t('沿着金线对折，两边刚好重合。','Fold along the gold line. The two halves match.') :
      t('沿中线折一折，有一块露出来了。这个图形没有对称轴。','Fold down the middle. A piece sticks out because there is no mirror line.');
    insight((checked ? detail : t('白点标出正在测量的角，浅色直线标出它的一条边。','The white dot marks the measured corner. The pale stripe marks one of its sides.')) +
      t(' 小方框表示直角。底板上的钉距是 1 格。',' A small square marks a right angle. The peg grid is spaced one unit apart.'),
      metric.right.some(Boolean) ? t('拼相框时，让四个角都是直角，照片就能放平。','Make four square corners so your photo fits its frame.') :
        t('把纸对折，剪出半只蝴蝶。打开纸，两边的翅膀就一样大！','Fold paper and cut half a butterfly. Open it to see matching wings!'));
  }
  function report(blocked=false) {
    const i = s.corner, n = s.points.length;
    const corner = t('第 '+(i+1)+' 个顶点，共 '+n+' 个。','Corner '+(i+1)+' of '+n+'.');
    read(spoken(corner+' '+boardPosition(s.points[i])+(blocked ? t('无法继续移动。',' Cannot move further.') : '')),
      stat(t('边长','Side'),+metric.sides[i].toFixed(2)),stat(t('内角','Angle'),Math.round(metric.angles[i])+'°'),
      stat(t('直角','Right'),metric.right.filter(Boolean).length),stat(t('对称轴','Mirrors'),metric.axes.length));
  }
  function update(folded=false) {
    stage.stop();
    checking = folded;
    fold = folded ? 1 : 0;
    dirty = true;
    metric = measure(s.points);
    axis = metric.axes[0] || { origin:center(s.points),direction:[0,1] };
    mirror.setAttribute('aria-pressed',s.show);
    if (stage.reducedMotion) check.setAttribute('aria-pressed',folded);
    else check.removeAttribute('aria-pressed');
    regular.setAttribute('aria-pressed',s.kind==='polygon');
    if (s.kind==='polygon') for (const b of presets.children) b.setAttribute('aria-pressed',false);
    sides.hidden = s.kind!=='polygon';
    report();
    hint(t('拖动红色钉帽变形','Drag a red peg'));
    explain(folded);
    stage.draw();
  }

  stage.build = b => {
    const { T, root, group, cylinder, ring, finish, brass, rod, tube, slab } = b;
    b.board(root,9.68,7.68,b.wood('#a3653a'));
    const band = group(root), flap = group(root);
    flap.name = 'folding-flap';
    let frame;
    // A single lathe and one draw call for the entire array of turned pegs.
    const profile = [[0,0],[.145,0],[.145,.04],[.113,.064],[.088,.09],[.088,.24],
      [.148,.28],[.155,.335],[.14,.37],[.085,.385],[0,.385]];
    const pins = new T.InstancedMesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),24),brass,75);
    pins.castShadow = pins.receiveShadow = true;
    root.add(pins);
    const red = finish('#c73522','lacquer'), cream = finish('#fff2b8','ink');
    const amber = finish('#ffcb48','ink'), jade = finish('#1e987e','glass',.56);
    const peg = new T.Matrix4();
    onTable = p => b.onTable(p,.46);
    dirty = true;
    function rebuild() {
      dirty = false;
      b.clear(band);
      b.clear(flap);
      const points = s.points;
      pins.count = 0;
      function stud(x,z) { pins.setMatrixAt(pins.count++,peg.makeTranslation(x,0,z)); }
      for (let x=-4; x<=4; x++) for (let z=-3; z<=3; z++) {
        if (!points.some(p=>distance(p,[x,z])<.48)) stud(x,z);
      }
      for (const p of points) stud(...p);
      pins.instanceMatrix.needsUpdate = true;
      pins.computeBoundingSphere();
      // The band follows the exterior tangent of each peg, with circular
      // bends around the posts instead of sharp mitres through the centre.
      const path = [];
      points.forEach((p,i) => {
        const [x,z] = p, q = points[(i+1)%points.length];
        const u = unit(sub(q,p)), v = unit(sub(points.at(i-1),p));
        const angle = Math.atan2(u[1],u[0]), arc = metric.angles[i]*Math.PI/180;
        const active = s.corner===i;
        const cap = cylinder(band,red,x,.409,z,active ? .224 : .193,.107,.21);
        cap.name = 'corner-'+i;
        ring(band,brass,x,.41,z,active ? .27 : .215,active ? .042 : .024);
        if (active) cylinder(band,cream,x,.466,z,.088,.015);
        for (let j=0; j<=8; j++) {
          const [a,c] = add(p,polar(.174,angle-Math.PI/2-(Math.PI-arc)*(1-j/8)));
          path.push([a,.24,c]);
        }
        const r = Math.min(.65,metric.sides[i]*.41,metric.sides.at(i-1)*.41);
        const mark = offset => [x+offset[0],.267,z+offset[1]];
        if (metric.right[i]) {
          const a = scale(u,r*.75), c = scale(v,r*.75), corner = mark(add(a,c));
          rod(band,cream,mark(a),corner,.032);
          rod(band,cream,mark(c),corner,.032);
        } else {
          tube(band,cream,Array.from({length:17},(_,j)=>mark(polar(r,angle+arc*j/16))),.031);
        }
        if (active) {
          const edge = scale([u[1],-u[0]],.177);
          const a = add(p,edge), d = sub(q,p);
          rod(band,cream,[a[0]+d[0]*.18,.318,a[1]+d[1]*.18],
            [a[0]+d[0]*.82,.318,a[1]+d[1]*.82],.023);
        }
      });
      // Straight stretches between the curved corners need extra knots to
      // keep a long elastic side straight right up to the tangent point.
      const loop = path.flatMap((p,i) => {
        const d = sub(path[(i+1)%path.length],p);
        return Math.hypot(...d)>.4 ? [p,add(p,scale(d,.06)),add(p,scale(d,.94))] : [p];
      });
      tube(band,red,loop,.085,true);
      const axes = mirrors();
      frame = framing([],axis);
      for (const [i,{origin,direction}] of axes.entries()) {
        const span = points.map(p=>dot(sub(p,origin),direction));
        const at = v => { const [x,z] = add(origin,scale(direction,v)); return [x,.51,z]; };
        const lo = Math.min(...span)-.36, hi = Math.max(...span)+.36;
        const dashes = [];
        for (let v=lo; v<hi; v+=.33) dashes.push([at(v),at(Math.min(hi,v+.205))]);
        b.rods(band,amber,dashes,.028).name = 'mirror-'+i;
      }
      if (axes.length) {
        const { origin } = axis;
        const [fixed,moving] = splitPolygon(points,axis);
        if (checking) frame = framing(moving,axis);
        slab(band,jade,fixed,.012,.215,0,0);
        const [x,z] = origin;
        flap.position.set(x,.23,z);
        slab(flap,finish('#ffac32','glass',.63),moving.map(p=>sub(p,origin)),.012,0,0,0);
      } else slab(band,jade,points,.012,.214,0,0);
    }
    return () => {
      if (dirty) rebuild();
      unitPx = b.view(...frame);
      const [x,z] = axis.direction;
      flap.quaternion.setFromAxisAngle(new T.Vector3(x,0,z),fold*Math.PI);
    };
  };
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
