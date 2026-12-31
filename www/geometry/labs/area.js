import { bounds, clamp, contains, distance, dot, rearrange, sub } from '../geometry-core.js';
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
  },s.kind,key => { s.kind=key; motion.set(0); update(); });
  const base = range('base',t('底','Base'),4,9,s.base,n => { s.base=n; update(); });
  const height = range('height',t('高','Height'),2,6,s.height,n => { s.height=n; update(); });
  const top = range('top',t('上底','Top'),1,5,s.top,n => { s.top=n; update(); });
  const sizes = { base,height,top };
  const motion = player(stage,'slide',t('剪拼','Rearrange'),t('播放','Play'),s.progress,p => {
    if (p===1 && s.progress!==1) sound('clack');
    if (p>.07 && s.progress<=.07 && s.kind==='parallelogram') sound('snap');
    s.progress = p;
    stage.draw();
  },2250,true);
  stage.reset = () => { motion.stop(); motion.set(0); };
  controls.append(proof,row(base,height,top),motion.slider,motion.play);
  let board, anchor, sheet;
  function update() {
    motion.stop();
    const para = s.kind==='parallelogram', trap = s.kind==='trapezoid';
    top.hidden = !trap;
    top.querySelector('input').max = Math.min(s.base-1,5);
    s.top = Math.min(s.top,s.base-1);
    top.set(s.top);
    // The copy can overshoot the final rectangle during its half turn.
    // Recompute its full sweep only when the dimensions change.
    const start = at(0), end = at(1);
    const track = para ? [...start.moving,...end.moving] :
      Array.from({length:33},(_,i)=>at(i/32).moving).flat();
    sheet = { start,end,sweep:bounds([...track,...start.fixed]) };
    const width = trap ? '('+s.top+' + '+s.base+')' : s.base;
    const calculation = width+' × '+s.height+(para?'':' ÷ 2')+' = '+start.area;
    read(formula(t('面积　'+calculation+' 格',calculation+' square units')));
    hint(t('拖动金色纸片，拼成长方形','Drag the gold piece'));
    insight((para ? t('沿着高剪下三角形，移到另一边。面积等于底乘高。','Slide the cut triangle across. Area is base times height. ') :
      t('把一张同样的纸转半圈，拼成长方形。原来的面积是长方形的一半。','Turn a second copy halfway around to make a rectangle. Each piece has half its area. ')) +
      t('拖动图上的数字可以改变边长。每格面积是 1。','Drag a number to resize. Each grid square has area 1.'),
      para ? t('把彩纸剪开来贴卡片，边角也能用上。','Slide an offcut into a gap when making a paper card.') :
        t('把两面相同的彩旗倒过来排在一起剪。','Turn one flag upside down to cut a matching pair from one piece of cloth.'));
    stage.draw();
  }
  stage.paper = (c,w,h) => { board = drawArea(c,w,h,s,at(s.progress),sheet); };
  function move(point,released=false) {
    const delta = sub(point,anchor.point);
    if (anchor.key) {
      const { key, value, unit } = anchor;
      const input = sizes[key].querySelector('input');
      const n = clamp(value+Math.round(delta[key==='height'?1:0]/unit),+input.min,+input.max);
      if (s[key]!==n) {
        s[key] = n;
        sizes[key].set(n);
        sound('tick');
        update();
      }
      return;
    }
    // Project onto the actual path, including the triangle's diagonal.
    const { travel, progress } = anchor;
    const advance = dot(delta,travel)/dot(travel,travel);
    if (!advance) return motion.set(progress);
    const p = clamp(progress+advance,0,1);
    const snap = Math.min(.23,18/Math.hypot(...travel));
    motion.set(released && p>1-snap ? 1 : released && p<snap ? 0 : p);
  }
  stage.drag(point => {
    const { moving, grip, travel, labels, unit } = board;
    const toGrip = distance(point,grip);
    const key = Object.keys(labels).find(k=>distance(labels[k],point)<Math.min(22,toGrip));
    if (!key && !contains(moving,point) && toGrip>22) return false;
    motion.stop();
    anchor = { point,key,value:s[key],unit,progress:s.progress,travel };
  },move,(point,cancelled) => {
    if (!cancelled) move(point,true);
    anchor = null;
  });
  update();
}
