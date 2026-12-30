import { add, bounds, rearrange, scale } from '../geometry-core.js';
import { options, player, range, row, formula, t } from '../ui.js';
import { dot, fit, fmt, gold, grid, hatch, jade, lettering, line, path, red } from '../draw.js';

export function area({ stage, controls, state: s, read, hint, insight }) {
  s.kind ??= 'parallelogram';
  s.base ??= 6;
  s.height ??= 4;
  s.top ??= 3;
  s.progress ??= 0;
  const at = t => rearrange(s.kind, s.base, s.height, s.top, t);
  const proof = options('proof', {
    parallelogram: ['平行四边形', 'Parallelogram', 'parallelogram'],
    triangle: ['三角形', 'Triangle', 'triangle'],
    trapezoid: ['梯形', 'Trapezoid', 'trapezoid'],
  }, s.kind, key => {
    s.kind = key;
    motion.stop();
    motion.set(0);
  });
  const base = range('base', t('底', 'Base'), 4, 9, s.base, n => { s.base = n; update(); });
  const height = range('height', t('高', 'Height'), 2, 6, s.height, n => { s.height = n; update(); });
  const top = range('top', t('上底', 'Top base'), 1, 5, s.top, n => { s.top = n; update(); });
  const motion = player(stage, 'slide', t('剪拼', 'Rearrange'), t('播放', 'Play'),
    s.progress, p => { s.progress = p; update(); }, 2200);
  stage.reset = () => { motion.stop(); motion.set(0); };
  controls.append(proof, row(base, height, top), motion.slider, motion.play);

  function update() {
    const para = s.kind === 'parallelogram', trap = s.kind === 'trapezoid';
    top.hidden = !trap;
    top.querySelector('input').max = Math.min(s.base - 1, 5);
    s.top = Math.min(s.top, s.base - 1);
    top.set(s.top);
    const b = trap ? '(' + s.top + ' + ' + s.base + ')' : s.base;
    const count = fmt(at(0).area);
    const rule = para ? t('底 × 高', 'Base × height') : trap ?
      t('(上底 + 下底) × 高 ÷ 2', '(Top + bottom) × height ÷ 2') :
      t('底 × 高 ÷ 2', 'Base × height ÷ 2');
    read(formula(b + ' × ' + s.height + (para ? '' : ' ÷ 2') + ' = ' + count + t(' 格', ' square units')));
    hint(para ? t('拖滑块剪拼', 'Slide to cut') : t('拖滑块转半圈', 'Slide to turn'));
    let note;
    if (para) {
      note = s.progress === 1 ? t('拼成长方形了！', 'It fits into a rectangle! ') :
        s.progress ? t('金色小块正往右走，大小没变。', 'The gold piece slides right without changing size. ') :
        t('数一数，底有 ' + s.base + ' 格，高有 ' + s.height + ' 格。', 'Count ' + s.base + ' squares across and ' + s.height + ' up. ');
    } else {
      note = (s.progress === 1 ? t('拼成平行四边形了！', 'You made a parallelogram! ') :
        s.progress ? t('金色的纸转了一个角度，面积没变。', 'Turning the gold copy keeps its area. ') :
        t('两张一样大的纸叠在一起。', 'Two matching sheets are stacked. ')) +
        t('两张共 ' + at(0).area*2 + ' 格。', 'Together they have ' + at(0).area*2 + ' squares. ');
    }
    insight(note + t('原图面积 = ' + rule + ' = ' + count + ' 格。', 'Original area = ' + rule + ' = ' + count + ' square units.'),
      para ? t('把彩纸剪开来贴卡片，边角也能用上，一点儿都不浪费。', 'Make a card with cut paper. Slide the offcut into a gap and use every scrap.') :
        t('做两面一样的彩旗，可以把它们倒过来排在一起剪。', 'Turn one flag upside down to cut two matching flags from one piece of cloth.'));
    stage.draw();
  }

  stage.paint = (c,w,h) => {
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
    if (frame.pivot) {
      line(c, fixed.at(-2), fixed.at(-1), red, 2, [5,5]);
      dot(c, map(frame.pivot), 6, red, '#fffdf6', 2);
    } else {
      line(c, fixed[0], fixed.at(-1), red, 2.4, [6,5]);
    }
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
  };
  update();
}
