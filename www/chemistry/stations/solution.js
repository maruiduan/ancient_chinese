import { clamp, waterSites } from '../chemistry-core.js';
import { brine, changeSample, maxWater, minWater, maxSalt, spoon, portion } from './solution-core.js';
import { disc, ellipse, box, line, label, ink, jade, paper, tau } from '../illustration.js';
import { sound } from '../audio.js';

export function guide(t) {
  return [
    t('盐粒看不见了，盐还在吗？','Where did the salt go?'),
    t('重置后，点三次盐勺，看看杯底。再加两次水，哪次让盐水变淡？20°C 时，100 克水约能溶解 36 克食盐。达到这个上限叫饱和。百分数表示溶进水里的盐占盐水总质量的比例。点放大镜，看看水分子的哪一头朝向钠离子，哪一头朝向氯离子。红色的氧端略带负电，白色的氢端略带正电。粒子数、水位和过程快慢都是示意。',
      'Reset and tap the spoon three times. Check the bottom, then add water twice. Which addition dilutes the solution? At 20°C, about 36 g of salt dissolves in 100 g of water. At this limit the solution is saturated. The percentage is dissolved salt mass divided by the mass of the liquid. Tap the lens. Notice how water faces each ion. Its red oxygen end is slightly negative and its white hydrogen ends slightly positive. Particle counts, levels and timing are illustrative.'),
  ];
}

// Illustration coordinates within the workbench. Keep the salt spoon and
// the water handle the same size as the child's finger at the small layout.
function bench(w, h) {
  const small = w < 730, top = small ? 87 : w < 1100 ? 112 : 0;
  const size = small ? [370,440] : [940,466];
  const scale = Math.min(w/size[0], (h-top)/size[1]);
  return {
    scale, left:(w-size[0]*scale)/2, top:top+(h-top-size[1]*scale)/2,
    cup:small ? [110,154,88,200] : [351,121,132,265],
    lens:small ? [272,87,84,.33] : [690,190,157,.88],
    scoop:small ? [113,87,1] : [352,68,1.35],
    base:small ? [6,357,358,75] : [87,388,750,75],
  };
}

function path(c, d, fill, stroke, width) {
  const shape = new Path2D(d);
  if (fill) { c.fillStyle=fill; c.fill(shape); }
  if (stroke) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke(shape); }
}

// A fixed, irregular arrangement of small salt facets.
function grain(c, i, x, y, r) {
  c.save();
  c.translate(x,y);
  c.rotate(i*1.74);
  box(c,-r,-r,2*r,2*r,.5,i%3 ? '#fffffa' : '#d3dfe2','#9dadb9',.6);
  line(c,-r*.8,-r*.8,r*.8,-r*.8,'white');
  c.restore();
}

function saltSpoon(c, [x,y,s], tilt, full) {
  c.save();
  c.translate(x,y+tilt*12*s);
  c.scale(s,s);
  c.rotate(.18+tilt*.34);
  box(c,-105,-7,92,14,7,'#80442a','#582c1b',1.4);
  line(c,-98,-4,-57,-4,'#d7a270',2);
  box(c,-53,-7,14,14,2,'#c9924a','#79502f');
  line(c,-50,-5,-42,-5,'#ffe8a2',2);
  box(c,-41,-4,26,9,2,'#779091','#43565a');
  line(c,-39,-2,-24,-2,'#f3faf7',2);
  path(c,'M-32 0 C-21 31 19 33 32 0Z','#6e8081','#364848',1.6);
  path(c,'M-25 4 Q-5 31 18 12 Q-1 21 -13 4Z','#c6d2ce');
  ellipse(c,0,0,33,10,'#90a39f','#3c5456',1.4);
  if (full) {
    path(c,'M-29 0 Q-1 -43 29 0 Q0 17 -29 0Z',paper,'#8e928d',.8);
    for (let i=0; i<101; i++) {
      const x=28*Math.sin(i*42.211);
      grain(c,i,x,(6-(i%13)*2.3)*(1-(x/30)**2),1.2+i%3*.5);
    }
  }
  ellipse(c,0,0,33,10,null,'#fefdf5',1.7);
  c.restore();
}

// ACS, Why does water dissolve salt? The oxygen end tends toward Na⁺,
// the hydrogens toward Cl⁻. Share the 104.5° geometry of the build station.
// https://www.acs.org/middleschoolchemistry/simulations/chapter5/lesson3.html
function water(c,x,y,angle,r) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  disc(c,0,0,r,'#bc4935','#83392e',.7);
  disc(c,-.28*r,-.34*r,.27*r,'#f2917b');
  for (const [a,b] of waterSites.slice(1))
    disc(c,a*r*1.16,-b*r*1.16,r*.64,paper,'#88776b',.7);
  c.restore();
}

function ion(c,x,y,positive,near) {
  const r = (near ? 16.5 : 10.4)*(positive ? .84 : 1);
  disc(c,x,y,r,positive?'#c2b0d9':'#287354',positive?'#56456d':'#103f36',1);
  label(c,positive ? (near?'Na⁺':'+') : (near?'Cl⁻':'−'),x,y,positive?'#2a2342':paper,near?13:15,700);
}

// Reserve pairs of sites throughout the same patch of water, avoiding a
// spurious split into a positive side and a negative side.
const positiveSites=[0,10,14,13,12], negativeSites=[4,6,18,20,16];

function particles(c,sample,near,time) {
  if (near) {
    for (const sign of [-1,1]) {
      const positive=sign<0;
      const x=sign*30+1.5*Math.cos(time), y=sign*16+1.5*Math.sin(time*1.3+sign);
      ion(c,x,y,positive,true);
      for (let i=0; i<5; i++) {
        const a=i*tau/5+.13*Math.cos(i+time)+(positive?-.14:.49);
        const r=(positive?24:29)+Math.sin(time+i);
        water(c,x+r*Math.cos(a),y+r*Math.sin(a),a+sign*tau/4,5.7);
      }
    }
  } else {
    // A fixed amount of water. Show equal populations of each ion, with
    // more of both in the same area when the solution is concentrated.
    const pairs=Math.round(positiveSites.length*sample.dissolved/(.36*sample.water));
    for (let i=0; i<22; i++) {
      // Golden angle spacing keeps the particles distinct as they jiggle.
      const a=i*2.39996, r=64*Math.sqrt((i+.5)/22);
      const x=Math.cos(a)*r+Math.sin(i+time)*1.5;
      const y=Math.sin(a)*r+Math.cos(3*i-time)*1.5;
      const positive=positiveSites.includes(i);
      const index=(positive?positiveSites:negativeSites).indexOf(i);
      if (index===-1) water(c,x,y,Math.sin(time+i)+i,5.2);
      else if (index<pairs) ion(c,x,y,positive,false);
    }
  }
}

function magnifier(c,[x,y,r,angle],sample,near,time) {
  c.save();
  c.translate(x,y);
  c.scale(r/88,r/88);
  c.save();
  c.rotate(-angle);
  box(c,-10,79,20,40,6,'#c79a55','#5b421e',2);
  box(c,-14,106,28,94,13,'#663822','#402518',2);
  box(c,-10,109,10,86,6,'#a2663e');
  line(c,-7,119,-7,183,'#c6874d',2);
  for (const y of [98,109,183]) {
    box(c,-15,y,30,9,2,'#c59652','#5c4328',1);
    line(c,-9,y+2,-4,y+2,'#ffebb3',2);
  }
  c.restore();
  disc(c,0,0,87,'#be9048','#5b4224',2);
  disc(c,0,0,84,null,'#f7db98',2);
  disc(c,0,0,80,'#36433e','#805222',2);
  disc(c,0,0,76,'#d8f1ef','#1c534a',1.5);
  for (const [start,end] of [[.1,.24],[.52,.72]]) {
    c.beginPath();
    c.arc(0,0,81.5,tau*start,tau*end);
    c.lineWidth=2;
    c.strokeStyle='#ffefa8';
    c.stroke();
  }
  particles(c,sample,near,time);
  c.restore();
}

// The meniscus and the pile are visual cues, not a volume conversion.
function level([,y,,h],sample) {
  return y+h-14-(sample.water+.3*sample.dissolved+.45*sample.excess)*(h-35)/185;
}

function beaker(c,cup,sample,fall,vapor) {
  const [x,y,r,h]=cup, bottom=y+h;
  const surface=level(cup,sample);
  ellipse(c,x,bottom+1,r+12,11,'#5e372e40');
  box(c,x-r,y,r*2,h,13,'#fafdfb66','#486970',2.3);
  box(c,x-r+5,surface,2*r-10,bottom-surface-6,9,'#83c8d3bf','#40869e',1.2);
  ellipse(c,x,bottom-11,r-6,9,'#579cac75');
  ellipse(c,x,bottom-8,r-8,7,null,'#f3ffffab',1.5);
  ellipse(c,x,surface,r-5,10,'#bfe6e5','#40869e',1.8);
  ellipse(c,x,surface-1,r-10,8,null,'#f9fff9',1.7);
  if (sample.excess) {
    const n=sample.excess/spoon;
    for (let i=0; i<n*46; i++) {
      const d=Math.sin(i*12.783)*Math.sqrt((i%29)/29);
      const v=(1-d*d)*(i%17);
      grain(c,i,x+d*r*(.52+n*.07),bottom-10-v*(.61+.26*n),2.4+i%3);
    }
  }
  if (fall<1) {
    for (let i=0; i<38; i++) {
      const f=clamp(fall*1.5-i/76);
      if (!f || f===1) continue;
      const dy=bottom-y-13;
      const py=y-13+f*f*dy;
      const dx=(.12+.4*f*f)*r*Math.sin(2.73*i);
      grain(c,i,x+15+dx,py,3*(py>surface&&!sample.excess ? 1-f : 1));
    }
  }
  const glass='#ffffffbc';
  for (let i=1; i<=12; i++) {
    const y0=bottom-14-i*(h-35)/12;
    line(c,x-r+10,y0,x-r+(i%3?24:37),y0,'#41595e',1.6);
  }
  box(c,x+r-25,y+14,10,h-36,5,glass);
  line(c,x+r-10,y+25,x+r-10,bottom-26,glass,2);
  line(c,x-r+4,y+21,x-r+4,bottom-18,glass,3);
  ellipse(c,x,y,r+5,12,'#f9fffc6b','#42656d',3.4);
  ellipse(c,x,y,r+5,12,null,'#f9fffc',1.6);
  box(c,x-30,y+25,60,28,5,'#fffdf8d9');
  label(c,'20°C',x,y+39,'#314f53',17,600);
  const grip=x+r+12;
  line(c,x+r-4,surface,grip,surface,jade,3);
  box(c,grip-10,surface-23,34,46,13,jade,paper,2);
  for (const s of [-1,1]) {
    line(c,grip,surface+s*6,grip+7,surface+s*13,paper,2.5);
    line(c,grip+7,surface+s*13,grip+14,surface+s*6,paper,2.5);
  }
  if (vapor>0) {
    c.save();
    c.globalAlpha=vapor;
    for (const i of [-1,1]) {
      const x1=x+i*r*.48, y1=surface-24-(1-vapor)*45;
      line(c,x1,y1,x1,y1-18,jade,2);
      line(c,x1-5,y1-13,x1,y1-18,jade,2);
      line(c,x1+5,y1-13,x1,y1-18,jade,2);
    }
    c.restore();
  }
}

function scale(c,[x,y,w,h],sample,t) {
  box(c,x,y,w,h,14,'#785435','#493729',1.6);
  box(c,x+1,y+1,w-2,h-6,13,'#c99960','#805631',1.5);
  box(c,x+10,y+6,w-20,h-17,9,'#fff9e9','#694226',1.6);
  const data=[[t('水','Water'),sample.water],[t('溶解的盐','Dissolved'),sample.dissolved],
    [t('杯底的盐','Solid salt'),sample.excess]];
  const step=(w-20)/3;
  data.forEach(([name,value],i)=>{
    const u=x+10+i*step;
    if (i) line(c,u,y+16,u,y+h-21,'#c4ac90',1.4);
    label(c,name,u+step/2,y+21,ink,w>400?16:14);
    label(c,value+' g',u+step/2,y+45,i===2&&value?'#9f3e16':jade,w>400?24:20,700);
  });
}

export function solution({state,t,reading,controls,el,button,request}) {
  const initial={water:100,salt:18,near:false};
  if (state.water==null) Object.assign(state,initial);
  let sample=brine(state.water,state.salt), board, startSample;
  let tilt=0, fall=1, vapor=0, clock=0;
  const buttons={};
  for (const [action,name,value] of [
    ['salt',t('加盐','Salt'),'+'+spoon+' g'],
    ['water',t('加水','Water'),'+'+portion+' g'],
    ['evaporate',t('蒸发','Evaporate'),'−'+portion+' g'],
    ['lens',t('看近处','Zoom'),'Na⁺  Cl⁻'],
  ]) {
    const b=button(controls,name,()=>act(action));
    el('small',b.querySelector('span'),value);
    b.dataset.solution=action;
    buttons[action]=b;
  }
  function sync() {
    state.water=sample.water;
    state.salt=sample.salt;
    const limits={water:sample.water===maxWater,evaporate:sample.water===minWater,salt:sample.salt===maxSalt};
    for (const [key,atLimit] of Object.entries(limits)) {
      buttons[key].disabled=atLimit;
      buttons[key].style.opacity=atLimit?'.62':'';
    }
    buttons.lens.setAttribute('aria-pressed',state.near);
    const hint=state.near ? t('水分子哪头朝里？','Which end is in?') :
      sample.excess ? t('加水，看看杯底','Try adding water') :
      limits.salt ? t('向下拖动水面','Drag water down') :
      t('点盐勺，上下拖水面','Tap spoon or drag');
    reading(sample.saturated?t('饱和盐水','Saturated'):t('盐水','Brine'),
      t('含盐 ','Salt ')+sample.percent.toFixed(1)+'%',hint);
    request();
  }
  function act(action, next=changeSample(sample,action)) {
    if (buttons[action].disabled) return;
    if (action==='lens') state.near=!state.near;
    if (action==='salt') fall=0;
    vapor=next.water<sample.water?1:0;
    sample=next;
    sound(action==='salt'?'glass':action==='lens'?'snap':'wood');
    sync();
  }
  sync();
  return {
    layout(w,h) { board=bench(w,h); },
    reset() {
      Object.assign(state,initial);
      sample=brine(state.water,state.salt);
      tilt=vapor=0;
      fall=1;
      sync();
    },
    pick(p) {
      const x=(p.x-board.left)/board.scale, y=(p.y-board.top)/board.scale;
      const [lx,ly,r]=board.lens,[sx,sy,k]=board.scoop,[cx,cy,cr,ch]=board.cup;
      if (Math.hypot(lx-x,ly-y)<r) return 'lens';
      if (x>sx-110*k && x<sx+40*k && y>sy-42*k && y<sy+30*k && !buttons.salt.disabled) return 'salt';
      if (x>cx-cr && x<cx+cr+42 && y>cy && y<cy+ch) return 'water';
    },
    start() { startSample=sample; },
    drag(id,p,dx,dy) {
      if (id==='salt') tilt=clamp(dy/board.scale/40);
      if (id==='water') {
        const steps=Math.round(-dy/board.scale*185/(board.cup[3]-35)/portion);
        const next=changeSample(startSample,'water',steps);
        if (next.water!==sample.water) act(next.water>sample.water?'water':'evaporate',next);
      }
    },
    end(id,p,moved,cancel) {
      tilt=0;
      if (cancel) return;
      if (id==='water') {
        if (!moved) {
          const y=(p.y-board.top)/board.scale;
          act(y>level(board.cup,sample)?'evaporate':'water');
        }
      } else act(id);
    },
    update(dt,time,reduced) {
      if (!reduced) clock=time;
      fall=reduced?1:clamp(fall+dt/.8);
      vapor=reduced?0:clamp(vapor-dt/.75);
      return !reduced;
    },
    draw(c) {
      c.translate(board.left,board.top);
      c.scale(board.scale,board.scale);
      magnifier(c,board.lens,sample,state.near,clock);
      beaker(c,board.cup,sample,fall,vapor);
      saltSpoon(c,board.scoop,Math.max(tilt,Math.sin(Math.PI*fall)),fall>.7&&!buttons.salt.disabled);
      scale(c,board.base,sample,t);
    },
  };
}
