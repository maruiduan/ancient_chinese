import { clamp, distance, rolling } from '../geometry-core.js';
import { drawWheel, drawSectors } from '../paper.js';
import { formula, options, player, range, row, t } from '../ui.js';
import { sound } from '../audio.js';

export function roll({ stage, state:s, read, controls, hint, insight }) {
  s.d ??= 1.5;
  s.progress ??= 0;
  const diameter = options('diameter',{
    1:['d = 1','d = 1'], '1.5':['d = 1.5','d = 1.5'], '2.0':['d = 2','d = 2'],
  },s.d===2?'2.0':s.d,key => {
    s.d = Number(key);
    sound('snap');
    update();
  },'picks');
  const motion = player(stage,'roll',t('滚动','One turn'),t('滚一圈','Roll'),s.progress,n => {
    if (Math.floor(n*24)!==Math.floor(s.progress*24)) sound(n===1?'snap':'tick');
    s.progress = n;
    update();
  },3100);
  controls.append(diameter,motion.slider,motion.play);
  let previous, grab, pick;
  function update() {
    const { length,circumference } = rolling(s.d,s.progress);
    const key = [s.d,length.toFixed(2),s.progress===1].join();
    if (key===previous) return stage.draw();
    previous = key;
    read(formula(t('周长','C')+' = π × '+s.d+' ≈ '+circumference.toFixed(2)),t('滚过 ','Distance ')+length.toFixed(2));
    hint(t('沿尺子拖动轮子','Drag the wheel'));
    insight(s.progress===1 ?
      t('白点又落地了！轮子滚过的距离是直径的 π 倍，π 约等于 3.14159。','The white stud is back on the track. One turn measures π diameters. π is about 3.14159.') :
      t('红带记录轮子滚过的距离。换一个直径，看看滚一圈有多远。','The ribbon measures how much rim has touched the track. Change the diameter and compare one full turn.'),
      t('给自行车轮做个记号。数一数它转了几圈，就能知道骑了多远。','Mark your bike wheel. Count its turns to find out how far you rode.'));
    stage.draw();
  }
  stage.paper = (c,w,h) => {
    const { axle, radius, span } = drawWheel(c,w,h,s);
    pick = p => distance(p,axle)<=radius+6 ? span : 0;
  };
  function move([x]) {
    motion.set(clamp(grab.progress+(x-grab.x)/grab.span,0,1));
  }
  stage.drag(p => {
    const span = pick(p);
    if (!span) return false;
    motion.stop();
    grab = { x:p[0],progress:s.progress,span };
  },move,(p,cancelled) => {
    if (!cancelled) move(p);
    grab = null;
  });
  update();
}

export function pizza({ stage, state:s, controls, read, hint, insight }) {
  s.slices ??= 12;
  s.radius ??= 4;
  s.progress ??= 0;
  const choices = Object.fromEntries([4,8,12,16,24].map(n=>[n,[n+' 块',String(n)]]));
  const slices = options('wedges',choices,s.slices,key => {
    s.slices = +key;
    sound('snap');
    update();
  },'picks');
  const radius = range('radius',t('半径','Radius'),1,4,s.radius,n => {
    s.radius = n;
    update();
  });
  const motion = player(stage,'interleave',t('拼合','Fit'),t('拼一拼','Fit slices'),s.progress,n => {
    if (n===1 && s.progress!==1) sound('clack');
    s.progress = n;
    update();
  },2450,true);
  controls.append(slices,row(radius,motion.slider),motion.play);
  let last, view, grab;
  function update() {
    const key = [s.slices,s.radius,s.progress===1,s.progress===0].join();
    if (key===last) return stage.draw();
    last = key;
    read(formula(t('圆面积','Area')+' = π × '+s.radius+'² ≈ '+(Math.PI*s.radius**2).toFixed(2)), 'πr × r = πr²');
    hint(!s.progress ? t('拖红点改变半径','Drag the red dot') : t('左右拖动扇形','Drag the slices'));
    insight(s.progress===1 ?
      t(s.slices+' 块拼好了。切得越细，边越平，长接近 πr，高接近 r。',s.slices+' slices fit! Thinner slices make straighter edges, approaching πr across and r high.') :
      t('让两排尖角错开。上面一排弯边加起来正好是半圈，长为 πr。','Nest the tips of the two rows. The upper arcs add up to exactly half a circle, of length πr.'),
      t('两张披萨哪张够大家吃？量一量半径，就能比一比大小。','Which pizza will feed more friends? Measure the radius to compare their sizes.'));
    stage.draw();
  }
  stage.paper = (c,w,h) => { view = drawSectors(c,w,h,s); };
  function move(p) {
    if (!grab.moved && distance(p,grab.start)<6) return;
    grab.moved = true;
    if (grab.radius) {
      s.radius = clamp(Math.round(grab.radius+(grab.start[1]-p[1])/view.unit),1,4);
      radius.set(s.radius);
      update();
    } else {
      motion.set(clamp(grab.progress+(p[0]-grab.start[0])/(stage.canvas.clientWidth*.42),0,1));
    }
  }
  stage.drag(p=>{
    motion.stop();
    const resize = !s.progress && distance(p,view.handle)<22;
    grab = { start:p, progress:s.progress, radius:resize ? s.radius : null };
  },move,(p,cancelled)=>{
    if (cancelled) return;
    move(p);
    if (!grab.moved && !grab.radius) motion.play.click();
  });
  update();
}
