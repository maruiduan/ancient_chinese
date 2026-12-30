import { blockPose, center, clamp, contains, mix, rearrange, rotate, sub } from '../geometry-core.js';
import { options, player, range, row, formula, t } from '../ui.js';
import { drawArea } from '../paper.js';
import { sound } from '../audio.js';

export function area({ stage, controls, state:s, read, hint, insight }) {
  s.kind ??= 'parallelogram';
  s.base ??= 6;
  s.height ??= 4;
  s.top ??= 3;
  s.progress ??= 0;
  const at = p => rearrange(s.kind,s.base,s.height,s.top,p);
  const proof = options('proof',{
    parallelogram:['平行四边形','Parallelogram','parallelogram'],
    triangle:['三角形','Triangle','triangle'], trapezoid:['梯形','Trapezoid','trapezoid'],
  },s.kind,key => { s.kind=key; motion.stop(); motion.set(0); });
  const base = range('base',t('底','Base'),4,9,s.base,n => { s.base=n; update(); });
  const height = range('height',t('高','Height'),2,6,s.height,n => { s.height=n; update(); });
  const top = range('top',t('上底','Top'),1,5,s.top,n => { s.top=n; update(); });
  const motion = player(stage,'slide',t('剪拼','Rearrange'),t('播放','Play'),s.progress,p => {
    if (p===1 && s.progress!==1) sound('clack');
    if (p>.07 && s.progress<=.07 && s.kind==='parallelogram') sound('snap');
    s.progress = p;
    update();
  },2250,true);
  stage.reset = () => { motion.stop(); motion.set(0); };
  controls.append(proof,row(base,height,top),motion.slider,motion.play);
  let dimensions, finished, pick, anchor;
  function update() {
    const para = s.kind==='parallelogram', trap = s.kind==='trapezoid';
    const key = [s.kind,s.base,s.height,s.top].join();
    if (dimensions===key && finished===(s.progress===1)) return stage.draw();
    dimensions = key;
    finished = s.progress===1;
    top.hidden = !trap;
    top.querySelector('input').max = Math.min(s.base-1,5);
    s.top = Math.min(s.top,s.base-1);
    top.set(s.top);
    const width = trap ? '('+s.top+' + '+s.base+')' : s.base;
    const rule = para ? 'b × h' : trap ? '½(a + b)h' : '½ b × h';
    read(formula('A = '+rule),width+' × '+s.height+(para?'':' ÷ 2')+' = '+at(0).area+t(' 格',' square units'));
    hint(t('拖金色积木拼成长方形','Drag the gold block'));
    insight((para ? t('沿着高切下三角形，把它移到另一边，底和高都没变。','Cut along the height and slide the triangle across. The base and height stay the same. ') :
      t('把上面的积木转半圈，两块正好拼成一个长方形，原来的面积是它的一半。','Turn the upper block halfway around. The pair fills a rectangle. One block has half its area. ')) +
      t('每格面积是 1。','Each grid square has area 1.'),
      para ? t('把彩纸剪开来贴卡片，边角也能用上。','Slide an offcut into a gap when making a paper card.') :
        t('把两面相同的彩旗倒过来排在一起剪。','Turn one flag upside down to cut a matching pair from one piece of cloth.'));
    stage.draw();
  }
  stage.build = b => {
    const { root, group, box, slab, brass, bronze, wood, cylinder, rod, stamp, outline, finish } = b;
    let key, moving, cutter, rim, guide, start, end, from, travel, width, frame;
    const ink = finish('#5d371e','ink'), gold = finish('#ffbb20','ink');
    function framing(w,h,cut) {
      const elevation = 1.08, yaw = -.095;
      const sin = Math.sin(elevation), cos = Math.cos(elevation);
      let halfWidth = (w+3.7)/2, below = Math.max(h+3.1,w*.69+2)/2, above = below;
      // Bound the whole turn in camera coordinates. Translation is linear,
      // and each π/16 arc bows out by < .04 units at the largest radius.
      // Include the grip at full lift even between samples.
      const steps = cut ? 1 : 16, margin = .3;
      const peak = blockPose(0,cut).peak + .55;
      for (let i=0; i<=steps; i++) {
        for (const [x,z] of at(i/steps).moving) {
          const [across,depth] = rotate([x-w/2,z-h/2],yaw);
          halfWidth = Math.max(halfWidth,Math.abs(across)+margin);
          below = Math.max(below,depth*sin+margin);
          above = Math.max(above,peak*cos-depth*sin+margin);
        }
      }
      const targetY = (above-below)/(2*cos);
      return [2*halfWidth,above+below,elevation,yaw,[0,targetY,0]];
    }
    function build() {
      b.clear(root);
      key = dimensions;
      start = at(0);
      end = at(1);
      const { fixed, cut } = start, h = s.height;
      width = cut ? s.base+cut : s.base+(s.kind==='triangle'?0:s.top);
      frame = framing(width,h,cut);
      const table = group(root,-width/2,0,-h/2);
      const mat = group(table,width/2,0,h/2);
      b.board(mat,width+2.4,h+2.45,wood('#f3d3a0'));
      // Engraved full-unit grid, with fifth-unit subdivisions on both rulers.
      const grid = [];
      for (let x=0; x<=width; x++) grid.push([.018,.007,h+.38,x,.004,h/2]);
      for (let z=0; z<=h; z++) grid.push([width+.38,.007,.018,width/2,.004,z]);
      b.marks(table,'#ab7848',grid);
      for (const vertical of [true,false]) {
        const length = vertical ? h : width;
        const ruler = group(table,vertical?-.51:width/2,.026,vertical?h/2:h+.52);
        if (vertical) ruler.rotation.y = Math.PI/2;
        b.panel(ruler,brass,length+.59,.56,-.02,.052,.06,.014);
        const divisions = [];
        for (let i=0; i<=5*length; i++) {
          const x = i/5-length/2, depth = i%5 ? .10 : .22;
          divisions.push([i%5 ? .012 : .027,.008,depth,x,.034,-.28+depth/2]);
          if (i%5===0) {
            const label = stamp(ruler,i/5,x,.045,.088,.355);
            if (vertical) label.rotation.z = -Math.PI/2;
          }
        }
        b.marks(ruler,ink,divisions);
      }
      guide = group(table);
      slab(guide,finish('#cc7926','ink',.22),end.moving,.008,.014,0);
      outline(guide,bronze,end.moving,.036,.029);
      from = center(start.moving);
      travel = sub(center(end.moving),from);
      const fixedBlock = slab(table,wood('#358978'),fixed,.34,.019,.065);
      fixedBlock.name = 'base-block';
      outline(table,finish('#b2d6ae'),b.inset(fixed,.15),.362,.014);
      moving = group(table);
      moving.name = 'offcut';
      const local = start.moving.map(p=>sub(p,from));
      const block = slab(moving,wood('#ffb236'),local,.34,0,.061);
      block.name = 'cut-piece';
      outline(moving,finish('#fff0af'),b.inset(local,.136),.342,.015);
      // A scalloped brass grip marks the centre of the movable piece.
      cylinder(moving,bronze,0,.35,0,.175,.036);
      cylinder(moving,brass,0,.41,0,.115,.099);
      cylinder(moving,brass,0,.49,0,.193,.075,.163);
      b.ring(moving,bronze,0,.53,0,.116,.016);
      cutter = group(table);
      if (cut) {
        box(cutter,finish('#d6dbcc','brass'),.039,.42,h+.14,0,.2,0);
        box(cutter,brass,.115,.17,h+.23,0,.47,0);
        const handle = group(cutter,0,.62,0);
        rod(handle,wood('#8e4021'),[0,0,-.56],[0,0,.56],.145);
        for (const sign of [-1,1]) rod(handle,brass,[0,0,sign*.52],[0,0,sign*.61],.156);
      }
      rim = group(table);
      const left = cut || 0;
      outline(rim,gold,[[left,0],[width,0],[width,h],[left,h]],.392,.054);
    }
    pick = p => {
      if (!moving || !b.aim(p).intersectObject(moving,true).length) return 0;
      // In this orthographic view lift only affects screen y.
      return b.project([travel[0],0,travel[1]])[0]-b.project([0,0,0])[0];
    };
    return () => {
      if (key!==dimensions) build();
      const p = s.progress, h = s.height;
      b.view(...frame);
      const { travel:t, bottom } = blockPose(p,start.cut);
      moving.position.set(from[0]+travel[0]*t,bottom,from[1]+travel[1]*t);
      moving.rotation.y = start.cut ? 0 : Math.PI*t;
      if (start.cut) {
        const down = Math.sin(Math.PI*clamp(p/.105,0,1));
        cutter.position.set(start.cut+(width/2-start.cut)*clamp((p-.105)/.18,0,1),.4-.38*down+.4*Math.sin(Math.PI*clamp((p-.105)/.18,0,1)),
          h/2-(h/2+.62)*clamp((p-.105)/.18,0,1));
        cutter.rotation.y = Math.PI/2*clamp((p-.105)/.18,0,1);
      }
      rim.visible = p===1;
      guide.visible = p!==1;
    };
  };
  stage.paper = (c,w,h) => {
    const { moving, span } = drawArea(c,w,h,s,at);
    pick = p => contains(moving,p) ? span : 0;
  };
  function move([x],released=false) {
    if (x===anchor.x) return motion.set(anchor.progress);
    // Map the pointer to distance on the table, skipping the lift and
    // landing intervals during which the animated grip stays still.
    const travel = anchor.travel+(x-anchor.x)/anchor.span;
    if (travel>=1 || (released && travel>.935)) motion.set(1);
    else if (travel<=0 || (released && travel<.035)) motion.set(0);
    else motion.set(mix(anchor.start,anchor.end,travel));
  }
  stage.drag(p => {
    const span = pick(p);
    if (!span) return false;
    motion.stop();
    const path = stage.gl ? blockPose(s.progress,s.kind==='parallelogram') :
      { travel:s.progress,start:0,end:1 };
    anchor = { ...path,progress:s.progress,x:p[0],span };
  },move,(p,cancelled) => {
    if (!cancelled) move(p,true);
    anchor = null;
  });
  update();
}
