import {sound} from '../audio.js';
import {clamp} from '../chemistry-core.js';
import {box, disc, ellipse, ink, jade, label, line, paper, tau} from '../illustration.js';
import {sample} from './kitchen-core.js';

export function guide(t) {
  return [
    t('为什么右瓶的油滴不容易合在一起？','Why do the drops stay apart on the right?'),
    t('同时摇两瓶，再拖动时间条。植物油和水很难互溶。摇动让油分散成小滴，形成乳浊液。左瓶油滴逐渐合并，油的密度比水小，最后浮在上面。右瓶多了卵磷脂。看放大镜，磷脂的绿头朝水，尾巴伸进油里，能让小滴更难合并。蛋黄酱也用到蛋黄里的磷脂。时间和大小都是示意，实际分层快慢还与用量、搅拌等有关。',
      'Shake both jars, then drag the time bar. Vegetable oil barely dissolves in water. Shaking disperses the oil into drops, making an emulsion. On the left, drops merge. Oil is less dense than water and floats. The right jar also contains lecithin. The green heads of its phospholipids face the water and their tails reach into the oil, helping keep drops apart. Egg yolk supplies phospholipids in mayonnaise. Time and size are illustrative. Stability also depends on proportions and mixing.')
  ];
}

const oil='#edaa31', water='#c3e6e4', rim='#966625';

// A schematic phospholipid in local coordinates. Its two tails point down
// into the oil; the polar head stays on the water side of the interface.
function lipid(c,x,y,angle) {
  c.save();
  c.translate(x,y); c.rotate(angle);
  line(c,-1.8,0,-1.8,12,'#805126',1.8);
  line(c,1.8,0,1.8,6,'#805126',1.8);
  line(c,1.8,6,4,11,'#805126',1.8);
  disc(c,0,-2,3.9,'#327967','#244d41',1.3);
  c.restore();
}

function lens(c,x,y,r,coated,phase,t) {
  c.save(); c.translate(x,y); c.scale(r/100,r/100);
  disc(c,0,3,100,'#6f5137');
  disc(c,0,0,99,'#c69759','#735436',1.4);
  disc(c,0,0,96,'#ffedbd');
  disc(c,0,0,93,water,'#76512a',2);
  c.save(); c.clip();
  for (const [x,y,r] of phase.drops) {
    disc(c,x,y,r,oil,rim,1.7);
    if (coated) for (let i=0;i<12;i++) {
      const a=tau*i/12;
      lipid(c,x+r*Math.sin(a),y-r*Math.cos(a),a);
    }
    ellipse(c,x-r*.38,y-r*.54,r*.18,r*.11,'#fff4ad');
  }
  // The cutaway follows the oil as it returns to the top of the jar.
  const boundary=Math.max(-98,(phase.layer-1)*270);
  if (boundary>-98) {
    c.fillStyle=oil; c.fillRect(-95,-97,190,97+boundary);
    line(c,-93,boundary,93,boundary,rim,1.8);
    if (coated) for (let x=-84;x<=84;x+=12) lipid(c,x,boundary,Math.PI);
    if (boundary===0) {
      label(c,t('油','Oil'),0,-40,'#563213',Math.min(28,1600/r));
      label(c,t('水','Water'),0,42,'#204e54',Math.min(28,1600/r));
    }
  }
  c.restore();
  c.beginPath(); c.arc(0,0,90,-2.75,-1.85);
  c.strokeStyle='#ffffffbd'; c.lineWidth=3; c.stroke();
  c.restore();
}

// Vertical reflections on the glass, oil and rolled metal, lit from the left.
function band(c,width,colors) {
  const g=c.createLinearGradient(-width,0,width,0);
  for (const [p,color] of colors) g.addColorStop(p,color);
  return g;
}

function jar(c,{layer},age,tilt) {
  c.save();
  c.rotate(tilt);
  box(c,-65,-109,130,40,7,'#e1f2f280','#6b7364',2);
  ellipse(c,0,-92,66,9,'#b5cdcbac','#657873',1.5);
  box(c,-81,-90,162,217,23,'#d1f0ef80','#657873',2);
  ellipse(c,0,122,76,11,'#6c948c','#607771',1.5);
  c.save();
  box(c,-74,-85,148,212,17,'#effffd48');
  c.clip();
  // A partly tilted free surface suggests slosh inside the closed jar.
  c.rotate(-tilt*.8);
  const top=-56, boundary=top+57*layer;
  c.fillStyle=band(c,74,[[0,'#75b2ba'],[.15,'#a0d4da'],[.5,'#dbefea'],[.95,'#95c8cc'],[1,'#70adb6']]);
  c.fillRect(-100,top,200,210);
  c.save(); c.globalAlpha=1-layer;
  c.fillStyle=band(c,74,[[0,'#dbbc81'],[.18,'#ffe8b8'],[.5,'#fff5db'],[.93,'#f7deaf'],[1,'#cba969']]);
  c.fillRect(-100,top,200,210);
  // Enlarged droplets show where the oil is while the liquid turns cloudy.
  for (let i=0;i<110;i++) {
    const scale=1+(i*13%17)/10, progress=clamp(age);
    const x=(i*.618034%1)*138-69+Math.sin(i*.82+tilt*12+age*7)*4;
    const y=top+9+(i*Math.SQRT2%1)*168*(1-layer*.96)-progress*8+tilt*27*Math.sin(i*.87);
    if (y>top+3) disc(c,x,y,scale*(1+layer*1.8),'#efb345c5','#c47f2c88',.6);
  }
  c.restore();
  if (layer>0) {
    c.fillStyle=band(c,74,[[0,'#b76d10'],[.1,'#eca526'],[.41,'#ffd760'],[.87,'#efad27'],[1,'#be7314']]);
    c.fillRect(-100,top,200,boundary-top);
    ellipse(c,0,boundary,77,6*layer,'#d59f21c5','#935c1b',1);
  }
  ellipse(c,0,top,76,6,layer>.08?'#ffe489':'#fff4db','#aa7629',1.4);
  ellipse(c,-17,top-1,44,2,'#ffffd9b0');
  c.restore();

  // A thick base, narrow window reflections and embossed graduations.
  box(c,-80,-89,160,224,22,band(c,79,[[0,'#516a67a6'],[.04,'#fbffffb5'],[.08,'#41767c1c'],
    [.18,'#ffffff44'],[.37,'#ffffff00'],[.8,'#ffffff00'],[.95,'#25434645'],[1,'#ffffffaa']]));
  box(c,-64,-74,11,169,5,'#ffffff9c');
  box(c,-48,-73,3,75,2,'#ffffffa1');
  box(c,66,-66,3,166,2,'#ffffffcc');
  for (let i=0;i<10;i++) {
    const y=-33+i*14;
    line(c,i%3?43:34,y,54,y,'#476f7450',2.8);
    line(c,i%3?43:34,y-1,54,y-1,'#ffffffca',1.8);
  }
  ellipse(c,0,126,66,5,'#ffffff4d','#f6fffbab',1.5);
  const cap=band(c,71,[[0,'#245046'],[.12,'#477968'],[.26,'#8ea998'],[.43,'#598679'],[.88,'#225047'],[1,'#173e33']]);
  box(c,-71,-127,142,31,6,cap,'#314d41',2);
  for (let x=-66;x<=66;x+=4) {
    line(c,x,-122,x,-102,'#17392e90',1.6);
    line(c,x+1.3,-122,x+1.3,-102,'#e9eadb7a',1.2);
  }
  ellipse(c,0,-126,69,7,'#87aa99','#244c43',2);
  ellipse(c,0,-126,59,4,'#658e7e','#bfcec1',1);
  box(c,-72,-101,144,6,3,cap,'#29443a',1.3);
  c.restore();
}

export function kitchen({state,t,reading,controls,button,request,target}) {
  state.age??=-1;
  let width,base,scale,lensY,radius,spacing,extent,barY,stacked;
  let angle=0,mixing=0,holding=false,previous;
  const buttons={};
  for (const [id,zh,en] of [['shake','一起摇','Shake'],['fresh','刚摇好','Just mixed'],
    ['play','播放','Play'],['later','静置后','Later']]) {
    const b=button(controls,t(zh,en),()=>act(id));
    b.dataset.kitchen=id; buttons[id]=b;
  }
  const timeline=target('kitchen','time','',()=>act('play'));
  timeline.setAttribute('role','slider');
  timeline.setAttribute('aria-label',t('摇好后的时间','Time after shaking'));
  timeline.onkeydown=e=>{
    const next={Home:0,End:1,ArrowLeft:state.age-.05,ArrowDown:state.age-.05,
      ArrowRight:state.age+.05,ArrowUp:state.age+.05};
    if (!Object.hasOwn(next,e.key)) return;
    e.preventDefault();
    angle=mixing=0;
    set(clamp(next[e.key]));
  };
  function sync() {
    const age=state.age;
    timeline.hidden=age<0;
    timeline.setAttribute('aria-valuenow',Math.round(100*clamp(age)));
    const phase=age<0?'start':age===1?'end':age<.28?'fresh':age<.86?'join':'rise';
    const key=phase+!!state.playing+(age===0);
    if (key===previous) return;
    previous=key;
    const value={
      start:t('油浮在上面','Oil on top'),fresh:t('油变成小滴','Tiny drops'),
      join:t('左边油滴合并','Drops join'),rise:t('左边油上浮','Oil rises'),
      end:t('右边还有小油滴','Drops on right')
    };
    reading(t('油和水','Oil & water'),value[phase],phase==='start'?t('左右拖动瓶子，一起摇','Drag jars to shake'):t('拖时间条，比较两瓶','Slide time bar'));
    buttons.play.querySelector('span').textContent=state.playing?t('暂停','Pause'):t('播放','Play');
    buttons.play.setAttribute('aria-pressed',!!state.playing);
    buttons.later.setAttribute('aria-pressed',age===1);
    buttons.fresh.setAttribute('aria-pressed',age===0&&!state.playing);
  }
  function set(age,playing=false) {
    state.age=age; state.playing=playing;
    sync(); request();
  }
  function act(id) {
    mixing=0; angle=0;
    sound(id==='shake'?'glass':'wood');
    if (id==='shake') {
      mixing=1; set(0,true);
    } else if (id==='play') {
      set(state.age<0||state.age===1?0:state.age,!state.playing);
    } else set(id==='fresh'?0:1);
  }
  function scrub(x) {
    angle=mixing=0;
    set(clamp(.5+(x-width/2)/(2*extent)));
  }
  sync();
  return {
    reset() {angle=mixing=0; holding=false; set(-1)},
    layout(w,h) {
      width=w; barY=h-30;
      stacked=w<740;
      extent=Math.min(w*.5-77,315);
      timeline.position(w/2,barY,extent*2+144,46);
      if (stacked) {
        const top=w>560?100:87, room=h-101-top;
        spacing=Math.min(.235*w,125);
        radius=Math.min(spacing*.82,room*.196);
        lensY=top+radius;
        scale=Math.min((room-2*radius-12)/280,spacing/106);
      } else {
        spacing=Math.min(.12*w,174);
        radius=Math.min(w*.103,h*.219);
        lensY=h*.51;
        scale=Math.min((h-(w<1200?235:165))/280,spacing/109);
      }
      base=h-105-scale*136;
    },
    pick({x,y}) {
      const dx=Math.abs(x-width/2);
      if (Math.abs(dx-spacing)<=95*scale && Math.abs(y-base)<145*scale) return 'jar';
      if (Math.hypot(dx-(stacked?spacing:spacing*3),y-lensY)<radius) return 'lens';
    },
    start(id,p) {
      if (id==='time') scrub(p.x);
    },
    drag(id,p,dx,dy) {
      if (id==='time') return scrub(p.x);
      if (id==='jar') {
        holding=true; mixing=0;
        angle=clamp(dx/260+dy/530,-.17,.17);
        set(0,true);
      }
    },
    end(id,p,moved,cancel) {
      holding=false;
      if (cancel) {angle=0; return}
      if (id==='time') scrub(p.x);
      else if (id==='jar') act('shake');
      else act(state.age<0?'shake':'play');
    },
    update(dt,time,reduced) {
      if (!state.playing||holding) return false;
      if (mixing>0) {
        mixing=reduced?0:clamp(mixing-dt*1.22);
        angle=.17*Math.sin(tau*3*mixing)*Math.min(1,mixing*3);
      } else {
        state.age=clamp(state.age+dt/8);
        if (state.age===1) state.playing=false;
        sync();
      }
      return state.playing;
    },
    draw(c,w) {
      for (const side of [-1,1]) {
        const x=w/2+side*spacing, coated=side===1, phase=sample(state.age,coated);
        const lx=w/2+side*spacing*(stacked?1:3);
        c.save(); c.translate(x,base); c.scale(scale,scale);
        ellipse(c,11,133,94,14,'#6944252b');
        ellipse(c,3,131,76,10,'#6c3d1e54');
        jar(c,phase,state.age,angle);
        c.restore();
        if (!stacked) {
          line(c,x+side*62*scale,base,lx,lensY,'#796344',2);
          disc(c,x+side*62*scale,base,5,paper,'#796344',2);
        }
        lens(c,lx,lensY,radius,coated,phase,t);
        const half=Math.min(102,spacing-7);
        const y=barY-45;
        box(c,x-half,y-17,2*half,34,7,paper,'#9d7747',1.3);
        label(c,coated?t('油 + 水 + 卵磷脂','Oil + water + lecithin'):t('油 + 水','Oil + water'),x,y,
          coated?jade:ink,Math.min(stacked?15:17,half/t(4,5.6)));
      }
      if (state.age<0) return;
      const left=w/2-extent, right=w/2+extent;
      const knob=left+2*extent*state.age;
      box(c,left-72,barY-23,2*extent+144,46,21,'#fffcf4ef','#b19774');
      label(c,t('刚摇好','Mixed'),left-39,barY,ink,14);
      label(c,t('静置后','Later'),right+39,barY,ink,14);
      line(c,left,barY,right,barY,'#c7b393',6);
      line(c,left,barY,knob,barY,jade,6);
      disc(c,knob,barY,12,paper,jade,2);
      disc(c,knob,barY,7,jade);
    }
  };
}
