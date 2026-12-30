import { TAU, DEG, starAt, reactions, clamp } from '../physics-core.js';
import { t } from '../i18n.js';
import { $, controls, tools, result, readings, choices, range, player, hint, element, row } from '../ui.js';
import { gold, white, mint, coral, disc, radial, label, line, random, sun, path, paint } from '../draw.js';

const stages = {
  red: ['红矮星','Red dwarf'], main: ['主序星','Main sequence'], blue: ['蓝色主序星','Blue main sequence'],
  hotDwarf: ['高温矮星','Hot dwarf'], giant: ['红巨星','Red giant'], supergiant: ['红超巨星','Red supergiant'],
  blueSupergiant: ['蓝超巨星','Blue supergiant'],
  supernova: ['超新星爆发','Supernova'], white: ['白矮星','White dwarf'], neutron: ['中子星','Neutron star'], hole: ['黑洞','Black hole'],
};
const layerColors = [
  ['#f59149','#ad3328'], ['#ffc65a','#ed702b'], ['#fff3b7','#ffba38'], ['#fffef0','#ffdd80'],
];
const layerInfo = [
  ['氢核聚成氦，损失的少量质量变成能量。','Hydrogen nuclei fuse into helium. A little mass becomes energy.'],
  ['三个氦核能合成碳。碳再俘获一个氦核就成为氧。','Three helium nuclei can form carbon. Adding another makes oxygen.'],
  ['碳、氧先后燃烧，产生氖、镁和硅等元素。','Successive carbon and oxygen burning stages produce neon, magnesium and silicon.'],
  ['硅燃烧产生铁族元素。铁芯继续长大，最终可能坍缩。','Silicon burning makes iron-group nuclei. The growing iron core can collapse.'],
];
function significant(n) {
  if (n === 0) return '—';
  if (n > 99999 || n < .001) return n.toExponential(2).replace('e+','e');
  return Number(n.toPrecision(3)).toString();
}
function years(n) {
  if (n >= 1e9) return t(significant(n/1e8)+' 亿年',significant(n/1e9)+' Gyr');
  return t(significant(n/1e4)+' 万年',significant(n/1e6)+' Myr');
}

function outburst(c,x,y,r,time,nebula) {
  const rand = random(93);
  for (let i=0;i<650;i++) {
    const a = rand()*TAU, lobe = nebula ? .7+.25*Math.cos(a*2+.8) : .9+.07*Math.sin(7*a);
    const distance = r*lobe*(.6+.45*rand()+.025*Math.sin(time+a));
    const color = i%3 ? (nebula ? mint : gold) : coral;
    const dx = distance*Math.cos(a), dy = distance*Math.sin(a);
    line(c,x+dx*.68,y+dy*.68,x+dx,y+dy,color+'3a',.6+rand()*1.4);
    disc(c,x+dx,y+dy,rand()*1.6,color+'96');
  }
}

function remnant(c,x,y,r,model,s) {
  const { stage, color } = model;
  if (stage === 'supernova' || stage === 'white') {
    outburst(c,x,y,r,s.time,stage === 'white');
    sun(c,x,y,stage === 'white' ? r*.085 : r*(.43-.1*(s.age-96)),color);
  } else if (stage === 'neutron') {
    c.save();
    c.translate(x,y);
    c.rotate(s.time*1.75);
    for (let k=0;k<2;k++) {
      const g = c.createLinearGradient(0,0,r,0);
      g.addColorStop(0,'#e2faffed');
      g.addColorStop(1,'#83cdf012');
      path(c,[[0,0],[r,-r*.15],[r,r*.15]],null,0,g);
      c.rotate(Math.PI);
    }
    c.restore();
    sun(c,x,y,r*.11,[181,216,255]);
  } else if (stage === 'hole') {
    disc(c,x,y,r*.32,null,coral,2);
    disc(c,x,y,r*.22,'#020309',gold,1.2);
    c.beginPath();
    c.ellipse(x,y,r*.85,r*.16,-.23,0,TAU);
    paint(c,null,'#ef995fbc',2);
  }
}

// Orthographic cut through a rotating sphere. In the tilted local frame the
// cut plane has normal (sin(yaw), 0, cos(yaw)). Its projected width and the
// inverse transform used for picking must change together as it turns.
const roll = -.32;
const shellRadius = (i,n) => 1-i/(n+.35);
function cutaway(c,x,y,r,model,s) {
  const yaw = s.yaw*DEG, side = Math.sign(yaw) || 1, width = Math.cos(yaw);
  const rand = random(162), color = 'rgb('+model.color+')';
  const limb = 'rgb('+model.color.map(v=>Math.round(v*.64))+')';
  c.save();
  c.translate(x,y);
  c.rotate(roll);
  c.scale(side,1);
  c.save();
  c.beginPath();
  c.arc(0,0,r,Math.PI/2,Math.PI*1.5);
  c.ellipse(0,0,r*width,r,0,-Math.PI/2,Math.PI/2);
  c.clip();
  disc(c,0,0,r,radial(c,0,0,r,color,color,limb));
  // Project granules from the visible hemisphere, foreshortened at the limb.
  for (let i=0;i<1500;i++) {
    const v = rand()*2-1, a = rand()*TAU+side*(s.time*.053-yaw), u = Math.sqrt(1-v*v);
    const depth = Math.cos(a)*u, dx = Math.sin(a)*u;
    const size = (.004+rand()**2*.032)*r;
    if (depth<0 || dx > -width*u) continue;
    c.beginPath();
    c.ellipse(dx*r,v*r,size*depth,size,Math.atan2(v,dx),0,TAU);
    paint(c,i%3? '#fff3ac7a':'#86271955');
  }
  c.restore();
  // Loops rise from the stellar limb.
  for (let k=0;k<13;k++) {
    const a = Math.PI*(.54+.92*rand()), d = r*(.04+.075*rand());
    c.save();
    c.rotate(a);
    c.beginPath();
    c.moveTo(r-1,-d*.6);
    c.bezierCurveTo(r+d*1.25,-d*1.4,r+d*1.5,d,r-1,d*.6);
    paint(c,null,color,1.5);
    c.restore();
  }

  c.scale(width,1);
  for (let i=0;i<model.layers;i++) {
    const radius = r*shellRadius(i,model.layers);
    const [light,dark] = layerColors[i];
    disc(c,0,0,radius,radial(c,-radius*.1,-radius*.08,radius,light,light,dark),'#8a391d',1.4);
    for (let j=0;j<160;j++) {
      const a = rand()*TAU + s.time*.055, d = radius*(.56+rand()*.4);
      c.beginPath();
      c.arc(0,0,d,a,a+.008+rand()*.075);
      paint(c,null,j%4?'#fffbbe59':'#992c1f30',.7+rand()*2);
    }
    if (s.layer===i) disc(c,0,0,radius-2,null,white,3);
  }
  if (model.inert) disc(c,0,0,r*.29,radial(c,0,0,r*.29,'#80647a','#413248'),white,1.4);
  c.restore();
}

export function stars(s) {
  s.mass ??= 8;
  s.age ??= 91;
  s.time ??= 0;
  s.yaw ??= 52;
  let model = starAt(s.mass,s.age), core, width, startX, startYaw, turning;
  const read = readings(t('阶段','Stage'),'Tₑff (K)','L (L☉)','R (R☉)',t('主序寿命','Lifetime'),t('核反应','Core fusion'));
  const mass = range('mass',t('初始质量','Mass'),.2,30,.1,s.mass,x => x.toFixed(1)+' M☉',changeMass);
  const presets = choices([
    [.2,t('红矮星','Dwarf'),null,'0.2 M☉'],[1,t('太阳','Sun'),null,'1.0 M☉'],
    [8,t('巨星','Giant'),null,'8 M☉'],[25,t('蓝超巨星','Blue star'),null,'25 M☉'],
  ],s.mass,v => {
    // Jump to the named example. The continuous mass slider keeps age fixed.
    s.age = v === 8 ? 91 : v === 25 ? 76 : 45;
    age.set(s.age);
    s.playing = false;
    play.sync();
    changeMass(v);
  },'presets four');
  const age = range('age',t('演化','Age'),0,100,.1,s.age,x => x.toFixed(1)+'%',v => {
    s.age = v;
    s.playing = false;
    play.sync();
    update();
  });
  const play = player(s, () => { if (s.age >= 100) s.age = 0; });
  const description = element('span');
  $('#idea').prepend(description, ' ');
  const shells = choices(reactions.map((rx,i) => [i,rx]),s.layer,select,'shells');
  shells.setAttribute('role','group');
  shells.setAttribute('aria-label',t('聚变层','Fusion shells'));
  const rotation = range('rotation',t('转动剖面','Rotate cutaway'),-76,76,1,s.yaw,v=>v+'°',v=>{s.yaw=v;});
  controls(row('with-action',age,play), mass, presets);
  tools(rotation,shells);

  function changeMass(v) {
    s.mass = v;
    mass.set(v);
    presets.select(v);
    update();
  }
  function select(i) {
    s.layer = i;
    shells.select(i);
    description.textContent = t(...layerInfo[i]);
  }
  function update() {
    const last = model;
    model = starAt(s.mass,s.age);
    result(t(...stages[model.stage]));
    rotation.hidden = !model.layers;
    hint(model.layers ? t('横拖旋转，点选层','Drag · Tap layers') : t('横拖时间','Drag through time'));
    if (model.layers) {
      shells.hidden = false;
      for (const b of shells.children) b.disabled = +b.dataset.value >= model.layers;
      select(last.layers !== model.layers || s.layer == null ? model.layers-1 : s.layer);
    } else {
      shells.hidden = true;
      description.textContent = model.stage === 'supernova' ?
        t('核心坍缩，冲击波把外层物质抛向太空。','The core collapses and a shock wave ejects the envelope.') :
        model.stage === 'white' ? t('白矮星靠余热发光。外圈示意被抛出的行星状星云。','A white dwarf shines with leftover heat. The outer ring represents a planetary nebula.') :
        model.stage === 'neutron' ? t('中子星旋转，辐射束扫过地球时我们收到一次脉冲。','When a spinning neutron star sweeps its beam past Earth, we see a pulse.') :
        t('视界以内，光也无法逃出。这里的半径是估算的视界半径。','Light cannot escape from inside the horizon. R estimates the horizon radius.');
    }
    read(t(...stages[model.stage]),model.temperature ? Math.round(model.temperature) : '—',significant(model.light),
      significant(model.radius),years(model.lifetime),model.reaction || t('停止','Off'));
  }
  update();

  function draw(c,w,h) {
    width = w;
    const x = w/2, y = h/2, r = Math.min(w*.445,(h-68)/2);
    if (!model.layers) {
      remnant(c,x,y,r,model,s);
      const coreType = { white:s.mass<.5?'He':'C/O', neutron:'n', hole:'rₛ', supernova:'Fe' }[model.stage];
      label(c,coreType,x,h-22,gold,18);
      return;
    }
    // Compress radii logarithmically to keep both giants and dwarfs in frame.
    const size = r*clamp(.59+.16*Math.log10(model.radius),.42,.95);
    const offset = Math.sign(s.yaw)*(1-Math.cos(s.yaw*DEG))*size*.28;
    core = { x:x+offset,y,r:size };
    cutaway(c,core.x,y,size,model,s);
    label(c,reactions[s.layer],x,h-22,gold,17);
  }

  return { draw, drag(x,y,start) {
    if (start) {
      turning = model.layers > 0;
      startX = x;
      startYaw = s.yaw;
    }
    if (!turning) return age.scrub(x,width,start);
    if (!core) return;
    s.yaw = clamp(Math.round(startYaw+(x-startX)*90/core.r),-76,76);
    rotation.set(s.yaw);
  }, tap(x,y) {
    if (!model.layers || !core) return;
    const dx = (x-core.x)/core.r, dy = (y-core.y)/core.r;
    const u = (dx*Math.cos(roll)+dy*Math.sin(roll))/Math.cos(s.yaw*DEG);
    const v = dy*Math.cos(roll)-dx*Math.sin(roll);
    const d = Math.hypot(u,v);
    if (d<=1) select(clamp(Math.floor((1-d)*(model.layers+.35)),0,model.layers-1));
    else if (u*s.yaw<0 && Math.hypot(dx,dy)<=1) select(0);
  }, tick(dt) {
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate || s.playing) s.time += dt;
    if (s.playing) {
      s.age = Math.min(100,s.age+dt*(s.age<75?5:2));
      age.set(s.age);
      if (s.age === 100) { s.playing = false; play.sync(); }
      update();
    }
    return animate || s.playing;
  }};
}
