// Water tends to scour the outer bank and leave a point bar on the inside.
// USGS https://www.usgs.gov/educational-resources/find-feature-meander
// NPS https://www.nps.gov/articles/meandering-stream.htm
// This is a plan view of an illustrative reach. Distances come from this
// drawing, not field data. The migration clock has no real-world time scale.
const pi = Math.PI;
const clamp = n => Math.max(0, Math.min(1,n));
const barWidth = bend => .38+.74*bend;

// Widen the apex of each bend so even the tightest inside bank stays smooth
// on a phone. Distances between successive apexes stay fixed as banks migrate.
export function riverCourse(w,h,bend) {
  const size=Math.min(w,h), r=size*.09;
  const half=Math.min(w*.435,Math.max(h*.53,w*.264));
  const height=size*(.06+.2*bend);
  function point(a,lane=0) {
    const turn=Math.cos(a);
    const dx=half/pi*(1+.42*Math.cos(2*a)), dy=height*Math.sin(a);
    const offset=r*lane/Math.hypot(dx,dy);
    return {
      x:w/2+half/pi*(a+.21*Math.sin(2*a))-dy*offset,
      y:h/2-height*turn+dx*offset,
      turn, angle:Math.atan2(dy,dx),
    };
  }
  // Measure only the part between the map edges. Extend the curves beyond
  // both edges to keep the full width of the channel visible at oblique cuts.
  const limit=pi*(w*.5+r*2)/half+.25;
  const count=Math.ceil(limit*24);
  const angles=Array.from({length:count*2+1},(_,i)=>(i-count)*limit/count);
  let last=point(-limit), length=0;
  for (const a of angles.slice(1)) {
    const next=point(a);
    const fraction=clamp(next.x/w)-clamp(last.x/w);
    length+=fraction*Math.hypot(1,(next.y-last.y)/(next.x-last.x));
    last=next;
  }
  return {w,h,r,half,size,bend,point,angles,limit,metres:Math.round(100*length)};
}

function seed(n) {
  return ()=> (n=Math.imul(16807,n)>>>0)/4294967296;
}

function path(c,points,fill,stroke,width=1) {
  c.beginPath();
  for (const p of points) c.lineTo(p.x,p.y);
  if (fill) { c.closePath(); c.fillStyle=fill; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}
function disc(c,x,y,r,color) {
  c.fillStyle=color;
  c.beginPath();
  c.arc(x,y,r,0,2*pi);
  c.fill();
}

function tree(c,x,y,r,rand) {
  disc(c,x+r*.28,y+r*.44,r*1.1,'#3a4a323e');
  const olive=rand()<.42;
  disc(c,x,y,r,olive?'#626f37':'#345e42');
  for (let k=0;k<7;k++) {
    const a=k*.898;
    disc(c,x+r*.62*Math.cos(a),y+r*.62*Math.sin(a),r*(.38+rand()*.27),
      k<4?(olive?'#728443':'#47774b'):(olive?'#90a150':'#689657'));
  }
  disc(c,x-r*.17,y-r*.24,r*.6,olive?'#aeb962':'#80a459');
  disc(c,x-r*.39,y-r*.55,r*.26,'#cfdb836e');
}

function farm(c,x,y,scale,rand) {
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  c.rotate(-.21);
  c.fillStyle='#ddca91';
  c.fillRect(-100,-4,115,9);
  c.fillRect(-35,-85,9,85);
  for (const [u,v,color] of [[-105,-71,'#dfbc65'],[-105,9,'#9aaa55'],[-20,-93,'#b5b961']]) {
    c.fillStyle=color;
    c.fillRect(u,v,64,59);
    for (let i=0;i<12;i++) {
      c.fillStyle='#fbe49675';
      c.fillRect(u+i*5+3,v+1,2,57);
    }
  }
  for (let i=0;i<7;i++) tree(c,-35+rand()*5,12+i*10,5+rand()*3,rand);
  for (const [u,v,l,d] of [[-17,-28,40,22],[-21,10,25,17]]) {
    c.fillStyle='#55462c50'; c.fillRect(u+4,v+5,l,d);
    c.fillStyle='#863e27'; c.fillRect(u,v,l,d);
    c.fillStyle='#dd7041'; c.fillRect(u,v,l,d/2);
    c.fillStyle='#f3a35f'; c.fillRect(u,v+d/2-1,l,2);
    c.fillStyle='#552f1f51';
    for (let k=1;k<l;k+=3) c.fillRect(u+k,v,1,d);
    c.fillStyle='#f8e5be'; c.fillRect(u+l-7,v+3,4,6);
    c.fillStyle='#765344'; c.fillRect(u+l-7,v+3,4,2);
  }
  tree(c,28,8,13,rand);
  tree(c,17,21,8,rand);
  c.restore();
}

// The farm, groves and meadow stay put when the channel moves.
function meadow(c,model) {
  const {w,h,r,half,size}=model, rand=seed(632);
  c.fillStyle='#c8cf8f';
  c.fillRect(0,0,w,h);
  for (let i=0;i<w*h/1800;i++) {
    disc(c,w*rand(),h*rand(),size*(.03+rand()*.135),i%2?'#97b36043':'#ece09e45');
  }
  for (let i=0;i<w*h/26;i++) {
    c.fillStyle=i%2?'#7c883737':'#f8efc169';
    c.fillRect(w*rand(),h*rand(),.8+rand()*2,1.25);
  }
  const fx=w*.5-half*.77, fy=h*.19;
  farm(c,fx,fy,size/360,rand);
  for (let i=0;i<w*h/1750;i++) {
    const x=w*rand(), y=h*rand();
    // Keep big trees clear of the floodplain and the farm.
    if (Math.abs(y-h/2)<r*2.7 || Math.hypot(x-fx,y-fy)<r*2.35) continue;
    if (Math.abs(x-w/2)<r*1.82 && y<h*.76) continue;
    for (let k=0;k<4;k++) {
      tree(c,x+r*(rand()-.5)*1.65,y+r*(rand()-.5)*1.3,r*(.15+rand()*.25),rand);
    }
  }
}

function channel(c,{angles,point,r,bend}) {
  const rand=seed(546);
  const deposit=turn=>turn**1.45*barWidth(bend);
  const bank=(side,bar,cut=0)=>angles.map(a=>{
    const p=point(a,side);
    const inside=Math.max(0,p.turn*side), outside=Math.max(0,-p.turn*side);
    p.y+=side*r*(deposit(inside)*bar+outside*cut*(.7+.35*rand()));
    return p;
  });
  for (const s of [-1,1]) {
    const edge=bank(s,0);
    // Layered clay on the outside and successive crescents of sand on
    // the inside. Only the outer bank retreats into the grass.
    for (const [bar,cut,color] of [[1,.42,'#91843e'],[.95,.35,'#b7683d'],
      [.8,.25,'#c5894b'],[.73,.18,'#f1c675'],[.55,.1,'#f7d98c'],[.22,.06,'#fbe4a2']]) {
      path(c,[...bank(s,bar,cut).reverse(),...edge],color);
    }
    for (const p of edge) {
      if (p.turn*s<=0) continue;
      for (let k=0;k<4;k++) {
        const d=r*deposit(Math.abs(p.turn))*rand()*.9;
        disc(c,p.x,p.y+s*d,.42+rand()*.94,k%2?'#925d2c99':'#fff8d7');
      }
    }
  }
  // The dark thread of the main current shifts toward the outer bend.
  function ribbon(half,shift,colour) {
    const side=s=>angles.map(a=>point(a,s*half-shift*Math.cos(a)));
    path(c,[...side(-1),...side(1).reverse()],colour);
  }
  ribbon(1,0,'#a2d8c9');
  ribbon(.93,.06,'#69b6b8');
  ribbon(.76,.19,'#419da8');
  ribbon(.54,.32,'#28869a');
  ribbon(.3,.39,'#207789');
  for (const s of [-1,1]) {
    path(c,bank(s,0),null,'#42381f78',1.2);
    path(c,angles.map(a=>point(a,s*.91)),null,'#d6f5df8a');
  }
}

// Advancing the same angle carries a grain farther around the outside of
// a bend. A grain swept from one cut bank reaches the next bend's sandbar.
function current(c,{point,r,limit,w},time,rate) {
  const rand=seed(73);
  for (let i=0;i<limit*13;i++) {
    const a=((rand()+time*(.3+.2*rand())/limit)%1*2-1)*limit;
    const lane=rand()*1.72-.86;
    const p=point(a,lane), q=point(a+rand()*.15+.02,lane);
    path(c,[p,q],null,i%4?'#c7f0e7a1':'#174d652e',.8+rand()*1.4);
  }
  for (const s of [-1,1]) {
    for (let i=0;i<28;i++) {
      const travel=(time*(.24+.075*rand())+rand())%1;
      const a=(s>0?-pi:0)+travel*pi;
      const lane=1-(.25+.65*rand())*Math.sin(travel*pi)+.21*clamp((travel-.9)*10);
      const {x,y}=point(a,s*lane);
      disc(c,x,y,r*.078,'#75471e');
      disc(c,x-.35,y-.35,r*.056,'#ffce6e');
    }
  }
  for (const a of [-1.5*pi,-pi/2,pi/2,1.5*pi]) {
    const {x,y,angle}=point(a);
    if (x<r || x>w-r) continue;
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(r/30,r/30);
    const tip=6+rate*9;
    path(c,[{x:-tip,y:0},{x:tip,y:0}],null,'#fffbea',3.4);
    path(c,[{x:tip-8,y:-7},{x:tip,y:0},{x:tip-8,y:7}],null,'#fffbea',3.4);
    c.restore();
  }
}

function markers(c,{w,r,point,bend},t) {
  const x=w/2, y=point(0).y;
  const sz=w<600?14:16;
  c.font='bold '+sz+'px "Noto Sans CJK SC","Lucca Han",system-ui,sans-serif';
  c.textAlign='center';
  c.textBaseline='middle';
  for (const s of [-1,1]) {
    const text=s<0?t('外弯冲刷','Bank erodes'):t('内弯堆积',w<360?'Deposits':'Sand settles');
    const color=s<0?'#873923':'#614310';
    const width=Math.ceil(c.measureText(text).width)+18;
    const target=y+s*r*(s<0?1.09:1.15+.32*bend);
    const cy=s<0 ? Math.max(sz+4,target-sz-13) : y+r*(1+barWidth(bend))+sz+5;
    path(c,[{x,y:cy},{x,y:target}],null,color,1.7);
    disc(c,x,target,3.2,color);
    c.beginPath();
    c.roundRect(x-width/2,cy-sz+1,width,2*sz-2,7);
    c.fillStyle='#fffbec'; c.fill();
    c.strokeStyle=color; c.lineWidth=1; c.stroke();
    c.fillStyle=color;
    c.fillText(text,x,cy);
  }
  const radius=Math.min(21,r*.64);
  disc(c,x+1,y+2,radius+2,'#13383f69');
  disc(c,x,y,radius+1.5,'#fffdeb');
  disc(c,x,y,radius-1,'#a64227');
  for (const s of [-1,1]) {
    path(c,[-1,0,1].map(i=>({x:x+i*.33*radius,y:y+s*(i ? .17 : .49)*radius})),null,'#fffbee',2.8);
  }
}

export const exhibit = {
  id:'river', title:['河流侵蚀','Rivers'], flat:true,
  hint:['拖动河弯，沙子去哪儿？','Drag the bend. Follow the sand.'],
  guide:['沿着白箭头，找找金色沙粒最后落在哪一边。平原上，河弯外侧的水通常流得更快，会冲走河岸的泥沙。内侧水流较慢，沙粒沉下来，渐渐堆成沙洲。点“快进”，观察河弯向外移。把图上左右两端的直线距离当作 100 米，沿河走会多走多少？图中只演示河弯长大的一段过程，沙粒放大，时间加快，真实河道还会受岩土、植被和洪水影响。',
    'Follow the white arrows and watch where the gold grains land. On a plain, faster water usually wears away the outside of a bend. Slower water on the inside lets sand settle into a point bar. Fast-forward to watch bends move outwards. If the map spans 100 metres, how much longer is the route along the river? This model speeds up one stage of meander growth and enlarges the grains. Real banks also respond to soil, vegetation and floods.'],
  readings:`<span><span data-en="Across">直线</span><b>100 m</b></span>
    <span class="warm"><span data-en="By river">沿河</span><b id="river-length"></b></span>`,
  controls:`<label><span data-en="Bend">弯曲度</span><input id="river-bend" type="range" min="0" max="100"></label>
    <label><span data-en="Flow">水流速度</span><input id="river-flow" type="range" min="1" max="100"></label>
    <button class="green" id="river-play"></button>`,
  build({$,showText,t,sound,announce}) {
    const bend=$('#river-bend'), flow=$('#river-flow'), play=$('#river-play');
    const field=document.createElement('canvas'), reach=document.createElement('canvas');
    let level, time, running, model, report;
    function set(value) {
      level=clamp(value);
      bend.value=Math.round(100*level);
      if (level===1) running=false;
    }
    bend.oninput=()=>{ running=false; set(bend.value/100); };
    bend.onchange=()=>{ report=true; sound('water'); };
    flow.onchange=()=>sound('water');
    play.onclick=()=>{
      if (level===1) set(0);
      running=!running;
      sound('water');
    };
    return {
      reset() { set(.55); flow.value=55; time=0; running=report=false; },
      grab(x,y) {
        if (!model) return;
        const start=level;
        const side=Math.cos((x-model.w/2)*pi/model.half)>=0 ? 1 : -1;
        running=false;
        sound('water');
        return {
          move(u,v) { set(start+side*(y-v)/(.2*model.size)); },
          tap() { set(start>.87 ? .05 : start+.25); },
          end(cancelled) { report=!cancelled; },
        };
      },
      moving:reduced=>!reduced||running,
      draw(c,w,h,dt,reduced) {
        const rate=.4+flow.value*.012;
        if (!reduced) time+=dt*rate;
        if (running) {
          set(reduced ? 1 : level+dt*rate*.145);
          if (!running) report=true;
        }
        const scale=c.getTransform().a;
        const resize=w!==model?.w || h!==model.h || field.width!==Math.round(w*scale);
        // Changes to the current move only the highlights, arrows and grains.
        // Repaint the many bank contours only when the channel itself moves.
        if (resize || level!==model.bend) {
          model=riverCourse(w,h,level);
          if (resize) {
            reach.width=field.width=Math.round(w*scale);
            reach.height=field.height=Math.round(h*scale);
            const back=field.getContext('2d');
            back.scale(scale,scale);
            meadow(back,model);
          }
          const map=reach.getContext('2d');
          map.setTransform(scale,0,0,scale,0,0);
          map.drawImage(field,0,0,w,h);
          channel(map,model);
        }
        c.beginPath();
        c.roundRect(0,0,w,h,10);
        c.clip();
        c.drawImage(reach,0,0,w,h);
        current(c,model,time,rate);
        markers(c,model,t);
        c.beginPath(); c.roundRect(0,0,w,h,10);
        c.strokeStyle='#62543073'; c.lineWidth=2; c.stroke();
        showText('#river-length',model.metres+' m');
        showText('#river-play',running?t('暂停','Pause'):level===1?t('再看一次','Replay'):t('快进','Fast-forward'));
        if (report) {
          announce(t('沿河 '+model.metres+' 米','By river, '+model.metres+' m'));
          report=false;
        }
      },
    };
  },
};
