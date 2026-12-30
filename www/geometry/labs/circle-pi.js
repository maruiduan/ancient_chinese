import { add, pizza as interleave, polar, rolling, scale, TAU } from '../geometry-core.js';
import { formula, options, player, t } from '../ui.js';
import { blue, dot, finish, fmt, gold, grid, ink, jade, lettering, line, paper, path, red } from '../draw.js';

export function roll({ stage, state: s, read, controls, hint, insight }) {
  s.d ??= 1.5;
  s.progress ??= 0;
  const diameter = options('diameter', {
    1: ['d = 1','d = 1'], '1.5': ['d = 1.5','d = 1.5'], '2.0': ['d = 2','d = 2'],
  }, s.d === 2 ? '2.0' : s.d, key => {
    s.d = Number(key);
    update();
  }, 'picks');
  const motion = player(stage,'roll',t('滚动','Roll one turn'),t('滚一圈','Roll'),s.progress,
    n => { s.progress = n; update(); }, 3100);
  controls.append(diameter,motion.slider,motion.play);
  function update() {
    const { length, circumference } = rolling(s.d,s.progress);
    read(formula('π × ' + s.d + ' ≈ ' + fmt(circumference)), t('滚过 ', 'Distance ') + fmt(length));
    hint(t('滚一圈看 π', 'Roll to unwrap π'));
    insight(s.progress === 1 ?
      t('红点又落地啦！直径是 ' + s.d + '，一圈约 ' + fmt(length) + '，总是直径的 3.14 倍多一点。', 'The dot is back! One turn is about ' + fmt(length) + ', just over 3.14 times the diameter.') :
      t('轮子滚过了 ' + fmt(length) + '。红线就是铺在尺子上的那段轮边。', 'The wheel rolled ' + fmt(length) + ' units. The red line shows how much rim has touched the ruler.'),
      t('给自行车轮做个记号。数一数它转了几圈，就能知道骑了多远。', 'Mark your bike wheel. Count its turns to find out how far you rode.'));
    stage.draw();
  }
  stage.paint = (c,w,h) => {
    const { angle } = rolling(s.d,s.progress);
    const d = Math.min((w-24)/(Math.PI+1), (h-115)) * (.65+.175*s.d);
    const r = d/2, x = (w-d*Math.PI)/2, y = (h+d)/2 - 19;
    const axle = [x+r*angle,y-r];
    const end = x+d*Math.PI;
    const { label } = lettering(c,w,h);
    grid(c,w,h,d/4,[x,y],'#f0e9db');
    path(c,[[x-12,y],[end+12,y],[end+12,y+24],[x-12,y+24]],'#f1dfbb','#a78b5b',1.2);
    for (let i=0; i<=31; i++) {
      const a = x+i*d/10;
      line(c,[a,y],[a,y+(i%10===0 ? 21 : i%5===0 ? 14 : 8)],ink,i%10===0 ? 1.8 : 1);
    }
    for (let i=0; i<=3; i++) label(i ? i+'d' : '0',[x+i*d,y+39],ink,16);
    line(c,[end,y-8],[end,y+28],red,1.6,[3,4]);
    label('3.14d',[end,y+66],red,16);
    line(c,[x,y],[axle[0],y],red,5);
    dot(c,axle,r,'#f3deb6',ink,2.4);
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
    dot(c,add(axle,vector),7,red,paper,1.8);
    const a = axle[0];
    line(c,[a-r,y-d-19],[a+r,y-d-19],blue,1.4);
    for (const x of [a-r,a+r]) line(c,[x,y-d-24],[x,y-d-14],blue,1.6);
    label('d = '+s.d,[a,y-d-20],blue,15);
  };
  update();
}

export function pizza({ stage, state: s, controls, read, hint, insight }) {
  s.slices ??= 8;
  s.progress ??= 0;
  const choices = Object.fromEntries([4,8,16,32].map(n => [n,[n+' 块', n+'']]));
  const slices = options('wedges', choices, s.slices, key => {
    s.slices = +key;
    update();
  }, 'picks');
  const motion = player(stage,'interleave',t('拼成长方形','Make a rectangle'),t('拼一拼','Fit slices'),
    s.progress,n => { s.progress = n; update(); }, 2100);
  controls.append(slices,motion.slider,motion.play);
  function update() {
    read(formula(t('圆面积 = π × r × r', 'Area = π × r × r')),t('半径 r · ', 'Radius r · ')+s.slices+t(' 块',' slices'));
    hint(t('拖滑块拼披萨', 'Slide to fit slices'));
    insight(s.progress === 1 ?
      t(s.slices + ' 块拼好了。切得越细，边越平，长接近 πr，高接近 r。', s.slices + ' slices fit! Thinner slices make straighter edges, about πr across and r high.') :
      s.progress > .2 ?
        t('把金色和红色的尖角错开。上面一排弯边加起来正好是半圈！', 'Nest the gold and red tips. The top crusts add up to half a circle!') :
      t(s.slices + ' 块披萨，拼一拼还是一样多。半圈的饼边长是 πr。', 'All ' + s.slices + ' slices make one pizza. Half the crust measures πr.'),
      t('两张披萨哪张够大家吃？量一量半径，就能比一比大小。', 'Which pizza will feed more friends? Measure the radius to compare their sizes.'));
    stage.draw();
  }
  stage.paint = (c,w,h) => {
    const r = Math.min((w-80)/Math.PI,(h-65)/2.6);
    const origin = [w/2,h/2+4];
    const { wedges } = interleave(s.slices,r,s.progress);
    const { label } = lettering(c,w,h);
    grid(c,w,h,r/4,origin,'#eee8da');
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
      finish(c,i%2 ? '#ca6651' : '#edbc61',paper,1.5);
      c.beginPath();
      c.arc(...p,r,angle-half,angle+half);
      finish(c,null,i%2 ? red : '#a56814',3.5);
    });
    if (!s.progress) {
      const q = add(origin,polar(r,-Math.PI/2));
      line(c,origin,q,ink,2.3);
      dot(c,origin,4,ink,paper);
      label('r',[origin[0],origin[1]-r/2],ink,18);
    }
  };
  update();
}
