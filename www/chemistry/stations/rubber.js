import { sound } from '../audio.js';
import { clamp } from '../chemistry-core.js';
import { box, disc, line, label, ink, jade, brass, paper } from '../illustration.js';
import { heldLength, network, pull } from './rubber-core.js';

// https://web.mit.edu/course/3/3.11/www/pset03/Rec9.pdf
// https://chem.washington.edu/lecture-demos/entropy-rubber-band
export function guide(t) {
  return [t('橡皮筋为什么会弹回来？','Why does rubber spring back?'),
    t('按「拉住」，拉力保持不变。换成连接多的橡皮筋，还能拉到两倍长吗？橡胶里的长分子链由许多重复单元组成，金点代表链间的交联。拉伸时，弯曲的链沿拉力方向展开。松手时，链能弯成的形状多得多，热运动让它们重新蜷曲，交联使整张网一起缩回。这里用理想橡胶模型，拉力条只用来比较大小。',
      'Press Pull, then switch bands at the same force. Which stretches farther? Rubber contains long chains of repeating units. Gold dots mark crosslinks. Pulling aligns the chains. There are many more ways to curl up than to stay extended, so thermal motion favors recoiling. Crosslinks help the whole network recover. The bar compares relative forces in an ideal rubber model.')];
}

const strandColors=['#177a71','#cb4e2f','#46629a'];
const metal='#82532c';
function screw(c,x,y,r,angle) {
  disc(c,x,y+1,r,'#8e5a32');
  disc(c,x,y,r,'#e7be7c',metal,1);
  const dx=.65*r*Math.cos(angle),dy=.65*r*Math.sin(angle);
  line(c,x-dx,y-dy+1,x+dx,y+dy+1,'#ffefbb',1.6);
  line(c,x-dx,y-dy,x+dx,y+dy,metal,1.8);
}
function knot(c,x,y,r) {
  disc(c,x,y,r+1,paper);
  disc(c,x,y,r,'#ffca49','#7a470e',1.7);
  disc(c,x-r*.27,y-r*.32,r*.32,'#ffefb8');
}

function microscope(c,t,g,stretch,dense) {
  const {cx,top,lensW:w,lensH:h}=g;
  const x=cx-w/2, bottom=top+h;
  box(c,x+3,top+6,w,h,23,'#5d382832');
  box(c,x,top+3,w,h,23,'#865533');
  box(c,x,top,w,h,23,'#e2bc80','#805631',1.4);
  box(c,x+3,top+2,w-6,h-5,21,null,'#ffedbf',2);
  box(c,x+8,top+8,w-16,h-16,16,'#fffcf2','#815435',1.4);
  const u=Math.min((h-72)/3.4,(w-49)/10);
  const cy=top+(h-30)/2;
  const size=clamp(u*.128,3.2,6.5);
  const {chains,links}=network(stretch,dense);
  // Fixed registration dots make the change in end-to-end span visible.
  const grid=Math.max(15,u/2);
  const cols=Math.floor((w/2-20)/grid), rows=Math.floor((h/2-40)/grid);
  for (let i=-cols;i<=cols;i++) for (let j=-rows;j<=rows;j++) {
    disc(c,cx+grid*i,cy+grid*j,1.1,'#e0d3bd');
  }
  chains.forEach((points,i)=>{
    c.beginPath();
    for (const [a,b] of points) c.lineTo(cx+a*u,cy+b*u);
    c.lineWidth=size+3;
    c.strokeStyle=paper;
    c.stroke();
    c.lineWidth=size;
    c.strokeStyle=strandColors[i];
    c.stroke();
    c.lineWidth=size*.4;
    c.strokeStyle='#ffffff36';
    c.stroke();
    for (const [a,b] of [points[0],points.at(-1)]) disc(c,cx+a*u,cy+b*u,size*.9,strandColors[i]);
  });
  for (const [a,b] of links) knot(c,cx+a*u,cy+b*u,size+2.4);
  const y=bottom-29, f=w<400?14:16;
  line(c,cx-6.5*f,y,cx-5.1*f,y,strandColors[0],4.4);
  label(c,t('分子长链','Polymer'),cx-4.5*f,y,ink,f,600,'left');
  knot(c,cx+1.35*f,y,6.5);
  label(c,t('连接点','Crosslink'),cx+2.2*f,y,ink,f,600,'left');
}

function bench(c,t,g,stretch,dense,gripped) {
  const {x,y,w,h,u,anchor,rest,cx,top,lensW,lensH}=g;
  const end=anchor+rest*stretch;
  const axis=y+60*u;
  const mid=(anchor+end)/2;
  // The left edge of the slider coincides with the scale pointer.
  box(c,x+4,y+9*u,w,h,18,'#4925123a');
  box(c,x,y+5*u,w,h,18,'#76492c','#572d1a',1.5);
  box(c,x,y,w,h,18,'#c18b57','#6f4327',1.3);
  box(c,x+2,y+2,w-4,h-4,16,null,'#eac290',1.8);
  box(c,x+8,y+8,w-16,h-16,12,'#f9edd0','#805533',1.6);
  for (const i of [-1,1]) for (const j of [-1,1]) {
    screw(c,cx+i*(w/2-18),y+h/2+j*(h/2-18),5,i*.72+j);
  }
  const railStart=anchor+rest;
  box(c,railStart,axis-8*u,rest+40*u,18*u,8*u,'#fffaf1');
  box(c,railStart,axis-9*u,rest+40*u,18*u,8*u,'#664932');
  box(c,railStart,axis-5*u,rest+39*u,11*u,5*u,'#a67d53');
  line(c,railStart,axis+3*u,railStart+rest+37*u,axis+3*u,'#d4ac74',1.5*u);
  const baseline=axis+35*u;
  line(c,railStart,baseline,railStart+rest,baseline,brass,1.3);
  for (let i=0;i<=20;i++) {
    const tick=railStart+rest*i/20;
    line(c,tick,baseline,tick,baseline+(i%10===0?12:i%5===0?8:4)*u,brass,i%10===0?2:1);
    if (i%10===0) label(c,(1+i/20)+'×',tick,baseline+22*u,ink,14*u);
  }
  // Relative force indicator. The same bar length is the cue for a fair test.
  const meterW=Math.min(180*u,railStart-anchor-27*u);
  label(c,t('拉力','Pull'),anchor-31*u,baseline+13*u,jade,14*u,650,'left');
  box(c,anchor+4*u,baseline+8*u,meterW,11*u,5*u,'#e5d6b5','#826746');
  const fraction=pull(stretch,dense)/pull(2,true);
  if (fraction>0) box(c,anchor+4*u,baseline+8*u,meterW*fraction,11*u,5*u,jade);
  line(c,anchor+4*u+meterW*.5,baseline+5*u,anchor+4*u+meterW*.5,baseline+22*u,metal,1.6);

  // A cut strip held in two jaws, narrowing as it lengthens at fixed volume.
  const half=16*u/Math.sqrt(stretch);
  box(c,anchor-7*u,axis-half+5*u,end-anchor+12*u,2*half,4,'#60331927');
  box(c,anchor-7*u,axis-half,end-anchor+12*u,2*half,4,'#d24a2f','#872d1e',1.6);
  line(c,anchor-5*u,axis-half+3*u,end+5*u,axis-half+3*u,'#f47a55',2.5*u);
  line(c,anchor-5*u,axis+half-2*u,end+5*u,axis+half-2*u,'#ac3924',2*u);
  for (const dir of [-1,1]) {
    const jaw=dir<0?anchor-32*u:end;
    box(c,jaw,axis-25*u,32*u,54*u,6,'#76452a');
    box(c,jaw,axis-26*u,32*u,51*u,6,'#deae65',metal,1.4);
    line(c,jaw+5*u,axis-23*u,jaw+26*u,axis-23*u,'#ffe8af',2);
    if (dir<0) for (const side of [-1,1]) screw(c,jaw+15*u,axis+side*12*u,6.8*u,side*.6);
  }
  // Handle with an engraved chevron.
  const knob=end+24*u;
  disc(c,knob,axis+3*u,24*u,'#443b2b');
  disc(c,knob,axis,24*u,'#e8bd73',metal,1.3);
  disc(c,knob,axis,20.5*u,gripped?'#19453d':jade,'#513b24',1.3);
  disc(c,knob,axis,17*u,null,'#76a898',1.2);
  const dir=stretch>1.97?-1:1;
  for (const side of [-1,1]) line(c,knob-4*u*dir,axis+side*8*u,knob+5*u*dir,axis,'#fff6da',3.5*u);
  c.beginPath();
  c.moveTo(end-5*u,baseline-13*u);
  c.lineTo(end+5*u,baseline-13*u);
  c.lineTo(end,baseline);
  c.fillStyle='#ad3720';
  c.fill();
  // Two fine leaders join the marked sample to its enlarged view.
  for (const side of [-1,1]) {
    const px=cx+side*lensW*.3, py=top+lensH;
    line(c,mid+side*12*u,axis-9*u,px,py,'#fff9e9',3.7);
    line(c,mid+side*12*u,axis-9*u,px,py,metal,1.4);
    disc(c,px,py,3.5,metal);
  }
  disc(c,mid,axis,15*u,'#fff6d423',metal,5*u);
  disc(c,mid,axis,15*u,null,'#fada98',2.6*u);
}

export function rubber({state,t,reading,controls,button,request}) {
  state.dense??=false;
  state.held??=false;
  const targetLength=()=>state.held?heldLength(state.dense):1;
  let stretch=targetLength(),origin,dragging=false,g,last;
  const options=[
    ['few',t('连接少','Few links')],['many',t('连接多','More links')],
    ['pull',t('拉住','Pull')],['release',t('松手','Release')],
  ];
  const keys=options.map(([key,name])=>{
    const b=button(controls,name,()=>choose(key));
    b.dataset.rubber=key;
    return b;
  });
  function sync() {
    keys.forEach((b,i)=>b.setAttribute('aria-pressed',[!state.dense,state.dense,state.held&&!dragging,!state.held&&!dragging][i]));
    const hint=dragging?t('松手，看长链怎么变','Let go to recoil'):
      state.held?t('拉力不变，换一种试试','Same pull. Switch!'):t('点「拉住」，再点「松手」','Tap Pull, then Release');
    const title=stretch<1.04?t('长链卷曲','Coiled'):t('长链展开','Stretched');
    const value=stretch.toFixed(2)+'×';
    if (last!==title+value+hint) reading(title,value,hint);
    last=title+value+hint;
  }
  function choose(key) {
    dragging=false;
    if (key==='few' || key==='many') state.dense=key==='many';
    else state.held=key==='pull';
    sound(key==='release'?'snap':'wood');
    sync();request();
  }
  sync();
  return {
    layout(w,h) {
      const top=w<560?88:w<830?105:18;
      const u=Math.min((w-24)/350,(h-top)/330,1.28);
      const width=Math.min(w-24,735*u), height=141*u;
      const x=(w-width)/2, y=h-height-26*u;
      const lensW=Math.min(w<830?w-32:w-545,650);
      g={x,y,w:width,h:height,u,anchor:x+62*u,rest:(width-126*u)/2,
        cx:w/2,top,lensW,lensH:y-top-30*u};
    },
    pick({x,y}) {
      if (x>=g.x && x<=g.x+g.w && y>=g.y && y<=g.y+g.h) return 'grip';
      if (Math.abs(x-g.cx)<g.lensW/2 && y>=g.top && y<=g.top+g.lensH) return 'chain';
    },
    start() {
      origin=stretch;
      dragging=true;
      sync();request();
    },
    drag(id,p,dx) {
      stretch=clamp(origin+dx/g.rest,1,2);
      sync();
    },
    end(id,p,moved,cancel) {
      if (!cancel) choose(moved || state.held?'release':'pull');
      else {dragging=false;sync()}
    },
    reset() {
      dragging=state.held=state.dense=false;
      stretch=1;sync();
    },
    update(dt,time,reduced) {
      if (dragging) return false;
      const goal=targetLength();
      if (stretch===goal) return false;
      stretch+=(goal-stretch)*(1-Math.exp(-(state.held?12:19)*dt));
      if (reduced || Math.abs(stretch-goal)<.001) stretch=goal;
      sync();
      return stretch!==goal;
    },
    draw(c) {
      microscope(c,t,g,stretch,state.dense);
      bench(c,t,g,stretch,state.dense,dragging);
    }
  };
}
