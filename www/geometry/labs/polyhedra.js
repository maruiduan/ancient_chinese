import { bounds, clamp, crossSection, cubeNets, dot, sub } from '../geometry-core.js';
import { sound } from '../audio.js';
import { model } from '../solids.js';
import { drawSolid } from '../paper.js';
import { button, el, options, player, range, row, stat, svgNS, t } from '../ui.js';

const solids = {
  cube: ['正方体', 'Cube', 'cube'], prism: ['三棱柱', 'Triangular prism', 'prism'],
  pyramid: ['四棱锥', 'Square pyramid', 'pyramid'],
  cylinder: ['圆柱', 'Cylinder', 'cylinder'], cone: ['圆锥', 'Cone', 'cone'],
  cuboid: ['长方体', 'Cuboid', 'cuboid'], tetrahedron: ['三棱锥', 'Tetrahedron', 'tetrahedron'],
};
const counts = {
  cube:[6,12,8], cuboid:[6,12,8], pyramid:[5,8,5], prism:[5,9,6], tetrahedron:[4,6,4],
  cylinder:[3,2,0], cone:[2,1,1],
};
const nets = {
  cross: ['十字', 'Cross'], tee: ['T 形', 'T'], zigzag: ['Z 形', 'Zigzag'], step: ['阶梯', 'Step'],
};
const names = {
  circle: ['圆形', 'Circle'], ellipse: ['椭圆', 'Ellipse'], curve: ['带直边的曲线', 'Clipped curve'],
  triangle: ['三角形', 'Triangle'], square: ['正方形', 'Square'], rectangle: ['长方形', 'Rectangle'],
  trapezoid: ['梯形', 'Trapezoid'], parallelogram: ['平行四边形', 'Parallelogram'],
  quadrilateral: ['四边形', 'Quadrilateral'], pentagon: ['五边形', 'Pentagon'],
  hexagon: ['六边形', 'Hexagon'], regularHexagon: ['正六边形', 'Regular hexagon'],
  empty: ['没切到', 'Missed it'],
};
const uses = {
  prism: ['看看三角形的帐篷，两端形状一样。', 'Look at a tent with matching triangular ends.'],
  cube: ['拆开一个小方盒，找一找哪两面盖起来会挨在一起。', 'Open a little box. Which edges will meet when you close it?'],
  cuboid: ['沿着饼干盒的棱剪开，摊平就能照着做一个新盒子。', 'Open a cereal box flat. Trace its net to make a new box.'],
  pyramid: ['给积木房子搭屋顶，让四个三角形在屋顶尖尖处碰头。', 'Make a roof for a block house. Four triangles meet at the tip.'],
  tetrahedron: ['用四片三角形纸板，给玩具搭一顶尖尖的小帐篷。', 'Make a little tent for a toy out of four cardboard triangles.'],
  cylinder: ['看看黄瓜片。横着切是圆的，斜着切就变长了。', 'Look at cucumber slices. A slanted cut makes a longer slice.'],
  cone: ['卷起一张扇形纸，就能做一顶尖尖的生日帽。', 'Roll a paper fan shape into a pointed birthday hat.'],
};

export function polyhedra({ stage, state: s, controls, read, insight, hint }) {
  s.kind ??= 'cube';
  s.net ??= 'cross';
  s.slice ??= false;
  s.fold ??= .75;
  s.height ??= 0;
  s.tilt ??= 0;
  s.diagonal ??= false;
  s.yaw ??= 0;
  s.pitch ??= 0;
  let section, anchor, bench, glass;
  const shape = options('solid', solids, s.kind, key => {
    motion.stop();
    s.kind = key;
    sound('snap');
    s.yaw = s.pitch = s.height = s.tilt = 0;
    s.diagonal = false;
    for (const b of direction.children) b.setAttribute('aria-pressed',b.id==='direction-edge');
    height.set(0);
    tilt.set(0);
    motion.set(1);
  }, 'solids');
  const net = options('net', nets, s.net, key => {
    motion.stop();
    s.net = key;
    s.yaw = s.pitch = 0;
    motion.set(0);
  }, 'nets');
  for (const [i,key] of Object.keys(nets).entries()) {
    const cells = cubeNets[key], { left, top, width, height } = bounds(cells);
    const diagram = document.createElementNS(svgNS, 'svg');
    diagram.setAttribute('viewBox', [left-.1,top-.1,width+1.2,height+1.2].join(' '));
    diagram.setAttribute('aria-hidden','true');
    const squares = document.createElementNS(svgNS, 'path');
    squares.setAttribute('d',cells.map(([x,y]) => 'M'+x+' '+y+'h1v1h-1Z').join(' '));
    diagram.append(squares);
    net.children[i].prepend(diagram);
  }
  const motion = player(stage, 'unfold', t('折起', 'Fold'), t('折起 / 展开', 'Fold / Open'),
    s.fold, n => {
      const endpoint = n===1 || n===0;
      const wasEndpoint = s.fold===1 || s.fold===0;
      if (s.fold!==n && endpoint) sound('clack');
      s.fold = n;
      if (endpoint || wasEndpoint) update();
      else stage.draw();
    }, 2100, true);
  const sliceLabel = el('span');
  const slicer = button('slice', sliceLabel, () => {
    motion.stop();
    s.slice = !s.slice;
    motion.set(1);
  }, 'toggle', 'slice');
  const height = range('slice-height', t('高度', 'Height'), -90, 90, s.height,
    n => { s.height = n; update(); }, '%');
  const tilt = range('tilt', t('倾斜', 'Tilt'), 0, 90, s.tilt,
    n => { s.tilt = n; update(); }, '°');
  const direction = options('direction', { edge: ['沿边切', 'Along edge'], corner: ['对角切', 'Diagonal'] },
    s.diagonal ? 'corner' : 'edge', key => {
      s.diagonal = key === 'corner';
      s.tilt = s.diagonal ? 55 : 30;
      s.height = 0;
      tilt.set(s.tilt);
      height.set(0);
      update();
    });
  const inset = el('div');
  inset.id = 'section';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('aria-hidden','true');
  const outline = document.createElementNS(svgNS, 'polygon');
  outline.setAttribute('class','red');
  outline.setAttribute('vector-effect','non-scaling-stroke');
  svg.append(outline);
  const name = el('strong');
  inset.append(svg, el('div','', t('截面', 'Section'), el('br'), name));
  const dimensions = row(height, tilt);
  controls.append(shape, net, direction, motion.slider, dimensions, row(motion.play, slicer));

  function instructions() {
    if (!s.slice) hint(t('拖动旋转 · 滑块折叠', 'Drag to orbit'));
    else if (stage.gl) hint(t('拖动玻璃切面', 'Drag the glass to slice'));
    else hint(t('拖动旋转 · 滑块切割', 'Orbit · Slide to slice'));
  }
  function update() {
    const box = s.kind === 'cube' || s.kind === 'cuboid';
    net.hidden = s.kind !== 'cube' || s.slice;
    motion.slider.hidden = motion.play.hidden = s.slice;
    direction.hidden = !box || !s.slice;
    dimensions.hidden = !s.slice;
    slicer.setAttribute('aria-pressed', s.slice);
    sliceLabel.textContent = s.slice ? t('回去折纸', 'Back to folds') : t('切一刀', 'Slice');
    const solid = t(...solids[s.kind]);
    section = s.slice ? crossSection(s.kind, s.height/100, s.tilt, box && s.diagonal) : null;
    if (section) {
      const shapeName = t(...names[section.name]);
      const article = section.name === 'ellipse' ? 'an ' : 'a ';
      name.textContent = shapeName;
      svg.replaceChildren();
      if (section.polygon.length >= 3) {
        const { left, top, width, height } = bounds(section.polygon);
        svg.setAttribute('viewBox',[left-.12, top-.12, width+.24, height+.24].join(' '));
        outline.setAttribute('points', section.polygon.map(p => p.join(',')).join(' '));
        svg.append(outline);
      }
      read(stat(t('立体','Solid'),solid), inset);
      insight(section.name === 'empty' ? t('切面跑到外面啦！试试把高度调回 0。', 'The plane missed! Move the height back to 0.') :
        t('切面在 ' + s.height + '%，倾斜 ' + s.tilt + '°，切出了' + shapeName + '。再换个角度试试。',
          'At ' + s.height + '% height and ' + s.tilt + '° tilt, the cut is ' + article + shapeName.toLowerCase() + '. Try a new angle.'), t(...uses[s.kind]));
    } else {
      const [f,e,v] = counts[s.kind];
      const euler = s.kind==='cone' || s.kind==='cylinder' ? solid : solid+' · V − E + F = '+v+' − '+e+' + '+f+' = 2';
      read(stat(t('面','Faces'),f),stat(t('棱','Edges'),e),stat(t('顶点','Vertices'),v),el('small','identity',euler));
      const note = s.kind === 'cube' ? t('这张' + t(...nets[s.net]) + '展开图有 6 个一样大的正方形。',
        'The ' + t(...nets[s.net]) + ' net has six equal squares. ') :
        t(...({
          prism: ['三个长方形把两个三角形连在一起。','Three rectangles join the two triangles. '],
          cuboid: ['长方体相对的两面一样大。', 'Opposite faces of the box match. '],
          pyramid: ['正方形的四条边上各连着一个三角形。', 'Each side of the square holds a triangle. '],
          tetrahedron: ['找一找，一共有四个三角形。', 'Can you find all four triangles? '],
          cylinder: ['圆柱的侧面摊开就是一个长方形。', 'The side of a cylinder unrolls into a rectangle. '],
          cone: ['圆锥的侧面摊开像一把扇子。', 'The side of a cone opens like a fan. '],
        })[s.kind]);
      insight(note + (s.fold === 0 ? t('平平的，像一张纸！', 'Now it lies flat!') :
        s.fold === 1 ? t('边和边碰到一起啦！', 'The edges meet!') :
          t('展开图折起了一部分。哪些边会碰到一起？', 'The net is partly folded. Which edges will meet?')), t(...uses[s.kind]));
    }
    instructions();
    stage.draw();
  }
  stage.onRenderer = instructions;
  stage.paper = (c,w,h) => {
    bench = glass = null;
    drawSolid(c,w,h,s,section);
  };
  stage.build = b => {
    bench = b;
    const paint = model(b,s);
    return () => { glass = paint(section); };
  };
  stage.keyboard(t('方向键旋转模型。','Use the arrow keys to orbit the model.'),(_,delta) => {
    if (!delta) return;
    s.yaw += delta[0]*.16;
    s.pitch = clamp(s.pitch+delta[1]*.14,-1.14,1);
    stage.draw();
  });
  stage.drag(([x,y]) => {
    const turn = Math.PI / Math.min(470,stage.canvas.clientWidth*.83);
    anchor = { x, y, yaw:s.yaw, pitch:s.pitch, turn };
    if (s.slice && glass && bench.aim([x,y]).intersectObject(glass,true).length) {
      const along = sub(bench.project(section.heightVector),bench.project([0,0,0]));
      // Preserve even short projected spans. Only a normal pointing right
      // at the viewer has no usable screen direction.
      anchor.along = dot(along,along)<1e-6 ? [0,-100] : along;
      anchor.height = s.height;
    }
  }, ([x,y]) => {
    const delta = [x-anchor.x,y-anchor.y];
    if (anchor.along) {
      const d = anchor.along;
      s.height = clamp(Math.round(anchor.height+100*dot(d,delta)/dot(d,d)),-90,90);
      height.set(s.height);
      update();
      return;
    }
    s.yaw = anchor.yaw - delta[0]*anchor.turn;
    s.pitch = clamp(anchor.pitch+delta[1]*anchor.turn,-1.14,1);
    stage.draw();
  });
  update();
}
