import { TAU, starAt, reactions, clamp } from '../physics-core.js';
import { t } from '../i18n.js';
import { $, controls, readings, choices, range, player, hint, element, row } from '../ui.js';
import { gold, white, mint, steel, coral, disc, radial, label, line, random, sun, path, paint } from '../draw.js';

const stages = {
  red: ['红矮星','Red dwarf'], main: ['主序星','Main sequence'], blue: ['蓝色主序星','Blue main sequence'],
  hotDwarf: ['高温矮星','Hot dwarf'], giant: ['红巨星','Red giant'], supergiant: ['红超巨星','Red supergiant'],
  blueSupergiant: ['蓝超巨星','Blue supergiant'],
  supernova: ['超新星爆发','Supernova'], white: ['白矮星','White dwarf'], neutron: ['中子星','Neutron star'], hole: ['黑洞','Black hole'],
};
const layerColors = ['#f8cf89','#ee935c','#c44f3e','#993d64'];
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

function stellarDisc(c,x,y,r,model,s) {
  const { stage, radius, color } = model;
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
    disc(c,x,y,r*.48,radial(c,x,y,r*.48,'#151529','#c36641','#ffab6500'));
    disc(c,x,y,r*.22,'#020309',gold,1.2);
    c.beginPath();
    c.ellipse(x,y,r*.85,r*.16,-.23,0,TAU);
    paint(c,null,'#ef995fbc',2);
  } else {
    // Compress the radius logarithmically to keep giants and dwarfs in frame.
    const size = r*clamp(.49+.145*Math.log10(radius),.2,.94);
    sun(c,x,y,size*(1+.009*Math.sin(s.time*1.7)),color,s.time);
  }
}

export function stars(s) {
  s.mass ??= 8;
  s.age ??= 91;
  s.time ??= 0;
  let model = starAt(s.mass,s.age), core;
  const read = readings(t('阶段','Stage'),'Tₑff (K)','L (L☉)','R (R☉)',t('主序寿命','Lifetime'),t('核反应','Core fusion'));
  const mass = range('mass',t('初始质量','Initial mass'),.2,30,.1,s.mass,x => x.toFixed(1)+' M☉',changeMass);
  const presets = choices([
    [.2,t('红矮星','Red dwarf'),'0.2 M☉'],[1,t('太阳','Sun'),'1.0 M☉'],
    [8,t('巨星','Giant'),'8 M☉'],[25,t('蓝超巨星','Blue star'),'25 M☉'],
  ],s.mass,v => {
    // Jump to the named example. The continuous mass slider keeps age fixed.
    s.age = v === 8 ? 91 : v === 25 ? 76 : 45;
    age.set(s.age);
    s.playing = false;
    play.sync();
    changeMass(v);
  },'presets four');
  const age = range('age',t('演化','Evolution'),0,100,.1,s.age,x => x.toFixed(1)+'%',v => {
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
  controls(mass,row('with-action',age,play),presets,shells);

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
    hint(model.layers > 1 ? t('点选聚变层','Tap a fusion layer') : t('拖动演化进度','Slide through time'));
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
    const y = h*.48, x = w*.745, r = Math.min(w*.202,h*.31);
    const small = w < 500;
    label(c,t('恒星外观','Surface'),w*.25,24,mint,14);
    label(c,t('核心剖面','Core cutaway'),x,24,mint,14);
    line(c,w*.5,22,w*.5,h-22,'#73869850');
    stellarDisc(c,w*.25,y,r,model,s);
    const starName = model.stage === 'white' ? t('行星状星云 + 白矮星','Nebula + white dwarf') : t(...stages[model.stage]);
    label(c,starName,w*.25,h-46,white,small?13:16,'center',w*.45);
    label(c,t('半径按对数缩放','Log radius')+' · R☉',w*.25,h-22,steel,12,'center',w*.45);

    const n = model.layers;
    core = { x, y, r };
    if (n) {
      for (let i=0;i<n;i++) {
        const radius = r * (1-i/(n+.35)), color = layerColors[i];
        const gradient = radial(c,x-r*.14,y-r*.12,radius,color,'#fbe8c7',color);
        disc(c,x,y,radius,gradient,'#48293f',1);
        disc(c,x,y,radius,color+'ae');
        if (s.layer === i) disc(c,x,y,radius-2,null,white,2.4);
      }
      if (model.inert) disc(c,x,y,r*.3,'#423b52',steel,1.3);
      const rand = random(13);
      for (let i=0;i<66;i++) {
        const a = rand()*TAU + s.time*.06, distance = r * (.32+.65*rand());
        disc(c,x+distance*Math.cos(a),y+distance*Math.sin(a),.9+rand(),white+'78');
      }
      label(c,model.inert ? (n===1 ? 'He' : 'C/O') : ['H','He','C/O','Si'][n-1],x,y,
        model.inert || n>2 ? white : '#442e28',small?13:17);
      label(c,reactions[s.layer],x,h-46,gold,small?15:18);
      label(c,t('从外到内','Outside in')+'  '+(s.layer+1)+' / '+n,x,h-22,steel,12);
    } else {
      disc(c,x,y,r*.83,null,steel+'60');
      disc(c,x,y,r*.66,null,steel+'60');
      disc(c,x,y,r*.48,model.stage === 'hole'?'#020309':'#343646',gold,1.5);
      const coreType = { white:s.mass<.5?'He':'C/O', neutron:'n', hole:'rₛ', supernova:'Fe' }[model.stage];
      label(c,coreType,x,y,white,22);
      label(c,t('无持续核聚变','No sustained fusion'),x,h-34,steel,13,'center',w*.45);
    }
  }

  return { draw, drag(x,y) {
    if (!core || !model.layers) return;
    const d = Math.hypot(x-core.x,y-core.y)/core.r;
    if (d <= 1.06) select(clamp(Math.floor((1-d)*(model.layers+.35)),0,model.layers-1));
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
