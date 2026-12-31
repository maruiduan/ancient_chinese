// CDC, About Handwashing and Hand Hygiene FAQs, community guidance.
// https://www.cdc.gov/clean-hands/about/index.html
// https://www.cdc.gov/clean-hands/faq/index.html
// The spots are practice targets, not germ counts, risks or measured removal rates.
// We start after wetting the hands and applying soap. Real scrubbing takes >=20 s.
import { clamp } from '../body-core.js';

const regions=[
  ['手心','Palm'],['指尖','Fingertips'],['指缝','Between fingers'],
  ['拇指','Thumb'],['手背','Back of hand'],['指甲边','Nail edges'],
];
// Two views of one hand, using the same local coordinates in opposite directions.
const palmSpots=[
  [0,149,209],[1,83,51],[1,178,43],[2,118,152],[2,197,168],[3,35,185],[0,114,258],
];
export const washSpots=[
  ...palmSpots,
  [4,177,208],[5,128,17],[5,221,86],[2,161,148],[3,32,181],[4,117,225],[5,85,44],
];
const back=i=>i>=palmSpots.length;
const fresh=()=>washSpots.map(()=>0);

// Find all targets swept by a stroke, including between sparse mobile events.
// 0 marks a missed spot, 1 means lathered and 2 means rinsed.
export function lather(coverage,side,x0,y0,x1,y1,radius) {
  const dx=x1-x0, dy=y1-y0;
  let last=-1;
  washSpots.forEach(([,x,y],i)=>{
    if (back(i)!==side || coverage[i]) return;
    const u=clamp(((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy||1));
    if (Math.hypot(x-x0-u*dx,y-y0-u*dy)<=radius) {
      coverage[i]=1;
      last=i;
    }
  });
  return last;
}
export function rinse(coverage) {
  return coverage.map(zone=>zone===1?2:zone);
}

function paint(c,path,fill,stroke,width=1) {
  if (fill) { c.fillStyle=fill; c.fill(path); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(path); }
}
function shape(c,d,...colors) {
  paint(c,new Path2D(d),...colors);
}
function disc(c,x,y,w,h,...colors) {
  const p=new Path2D();
  p.ellipse(x,y,w,h,0,0,Math.PI*2);
  paint(c,p,...colors);
}
function rect(c,x,y,w,h,r,...colors) {
  const p=new Path2D();
  p.roundRect(x,y,w,h,r);
  paint(c,p,...colors);
}
// Cross-light on curved surfaces, sampled orthogonal to the long axis.
function cylinder(c,x,y,w,h,colors) {
  const strip=c.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((color,i)=>strip.addColorStop(i/(colors.length-1),color));
  return strip;
}

const outline=`M102 330 C102 300 74 287 58 256 L30 211
 C19 196 3 185 6 169 C10 154 27 159 39 169 C53 181 61 197 74 191
 Q83 186 80 166 L68 86 Q64 62 68 45 C72 27 96 27 100 48
 L113 140 Q115 147 117 138 L110 51 L111 23 C112 2 141 0 145 21
 Q149 39 148 69 L151 137 Q153 146 155 135 L160 70 Q159 54 163 38
 C168 21 194 23 195 45 Q196 60 193 79 L190 156 Q191 165 194 158
 L205 88 C210 69 235 72 235 91 Q235 108 231 128 L226 176
 C226 207 231 248 208 286 Q199 301 200 330 Z`;
const digits=[
  // distal pad x/y, angle from vertical, half-width, length to base
  [83,32,-.12,17,135],[128,7,-.05,18,149],[179,26,.065,17,137],
  [222,75,.14,15,100],[14,161,-.71,18,83],
];
function finger(c,[x,y,a,w,length],dorsal,thumb) {
  c.save();
  c.translate(x,y);
  c.rotate(a);
  c.scale(w/17,1);
  const band=cylinder(c,-18,0,36,0,['#b35d3b83','#ffe5ba8a','#ffd9b267','#ce705541','#94463683']);
  shape(c,`M-18 0 H18 V${length-32} Q15 ${length+14} 0 ${length+20} Q-17 ${length+13} -18 ${length-22} Z`,band);
  disc(c,0,19,17,18,'#e977642d');
  disc(c,-6,17,7,12,'#fff4cc33');
  if (dorsal) {
    shape(c,'M-11 9 Q-2 5 11 9 L11 25 Q9 33 -1 33 Q-12 32 -12 24Z',
      cylinder(c,-12,0,24,0,['#d58574','#f9d0bc','#edab9a']),'#ad6457',1.2);
    shape(c,'M-11 9 Q-2 5 11 9 L11 13 Q0 10 -11 13 Z M-8 31 Q0 26 8 31 Q0 35 -8 31','#fff4d9ca');
    shape(c,'M-7 15 Q-8 19 -7 23',null,'#fff7e5bf',2.7);
  } else {
    for(let j=0;j<5;j++) {
      const r=2.7+j*2.1;
      disc(c,0,22,r,r*1.18,null,'#9b432024',.84);
    }
  }
  for (const f of (thumb?[.52]:[.33,.65])) {
    const t=length*f;
    for (let j=-1;j<=1;j++) {
      const v=t+4*j, r=(j?7:12);
      shape(c,`M${-r} ${v} Q0 ${v+(dorsal?3:-3)} ${r} ${v-.7}`,null,j?'#a252383c':'#ab583f91',j?1:1.5);
    }
  }
  c.restore();
}

function hand(c,dorsal,skin) {
  c.save();
  c.translate(5,6);
  paint(c,skin,'#436a6e27','#436a6e0f',7);
  c.restore();
  c.save();
  paint(c,skin,cylinder(c,48,0,183,0,['#e19872','#f4b88e','#f4c29b','#efb18a','#d38a67']),'#985b45',2);
  c.clip(skin);
  digits.forEach((d,i)=>finger(c,d,dorsal,i===4));
  // Fleshy pads of the palm, web of the thumb and outer edge of the hand.
  shape(c,'M6 174 Q40 213 80 202 C133 188 170 268 142 300 C102 310 66 264 6 174','#ffca9c73');
  shape(c,'M6 180 Q65 263 95 277 Q134 301 142 276 Q138 308 115 302 L113 326 L68 312Z','#ab553b47');
  shape(c,'M234 127 Q205 169 216 225 C220 271 183 281 187 327 H240Z','#a750373f');
  if (dorsal) {
    for(const [x,y,u] of [[94,153,131],[139,151,151],[169,159,161],[209,178,176]]) {
      disc(c,x,y+13,15,13,'#c26f512f');
      shape(c,`M${x-11} ${y+12} Q${x} ${y+5} ${x+10} ${y+14} Q${u} 228 ${u} 293Z`,'#fff2c036');
      shape(c,`M${x+8} ${y+26} L${u+4} 261`,null,'#b456382f',2);
    }
    shape(c,'M87 177 C98 184 96 203 119 221 S132 273 158 295 M119 221 Q146 224 165 190 M132 238 C142 228 179 238 193 213',null,'#597e8436',2.5);
  } else {
    shape(c,'M90 202 C117 192 149 223 146 261 C141 241 120 217 90 202 M157 240 Q180 213 206 218 Q176 230 157 240','#ffdbafbe');
    shape(c,'M83 170 C100 187 153 181 153 263 M79 190 C126 188 158 223 203 219 M128 171 C152 194 193 178 222 191 M196 177 L219 183 M160 223 Q145 254 160 281 M96 286 Q151 306 196 296',null,'#a8573d91',1.55);
    shape(c,'M81 166 Q96 179 106 179 M105 172 L119 167 M136 179 Q171 196 192 194 M195 201 L218 190 M103 280 Q144 298 169 294',null,'#9b56334d',1.15);
  }
  c.restore();
  // Ribbed cotton cuff.
  rect(c,91,306,119,39,8,'#325c55','#284b45',2);
  for(let i=0;i<18;i++) rect(c,96+i*6.2,308,3,34,1,'#51796b');
  rect(c,92,316,117,3,1,'#e0c997');
  rect(c,92,322,117,2,1,'#e0c997');
}

function pigment(c,x,y) {
  c.save();
  c.translate(x,y);
  c.rotate(x+y);
  for(let i=0;i<20;i++) {
    const r=1.1+(i%4)*.5, d=5+(i+x)%8;
    disc(c,d*Math.sin(i*9),d*Math.cos(i*9),r,r,'#184b75c9');
  }
  shape(c,'M-7 1 Q-8 -9 -1 -7 Q8 -10 7 -2 Q10 6 2 7 Q-8 11 -7 1','#185e90','#164262',1.2);
  disc(c,-2,-3,2.5,2.1,'#7cbbcf');
  c.restore();
}

function bubble(c,x,y,r) {
  disc(c,x,y,r,r,'#e9fbffe0','#5e959ab3',.9);
  disc(c,x-.26*r,y-.34*r,r*.49,r*.31,'#fff');
  c.strokeStyle='#92c9d6';
  c.beginPath();
  c.arc(x,y,r*.78,.25,1.98);
  c.lineWidth=Math.max(1,r*.18);
  c.stroke();
}
function latherPatch(c,x,y) {
  for(let i=0;i<9;i++) {
    const r=4+i%5, d=i*2, a=i*7+x;
    bubble(c,x+d*Math.sin(a),y+d*Math.cos(a),r);
  }
}
const chrome=['#687573','#fffdf1','#b2c0b8','#7e928d','#405e59','#b3c8be'];
const metal='#536b65';
function basin(c,w,y,h) {
  rect(c,-w/2+2,y+6,w,h,91,'#75653421');
  rect(c,-w/2,y,w,h,91,'#fcfdf6','#b4bcb1',2);
  rect(c,-w/2+18,y+16,w-36,h-34,74,'#c8dcdb','#a0b7b3',2);
  rect(c,-w/2+24,y+26,w-48,h-46,65,'#d9e7e4');
  rect(c,-w/2+38,y+52,w-76,h-84,55,'#e4f0ed');
  disc(c,0,y+h*.71,31,29,'#fffdf1','#b8c8be',2);
  disc(c,0,y+h*.71,26,24,'#a7b2ab',metal,1);
  for (let i=0;i<9;i++) disc(c,16*Math.sin(i*.7),y+h*.71+14*Math.cos(i*.7),3,3,'#46575a');
  disc(c,0,y+h*.71,7,6,metal);
}
function faucet(c,running) {
  disc(c,0,28,43,24,'#bfccc7',metal,2);
  disc(c,0,26,37,19,'#fdfdfa',metal);
  rect(c,-23,13,46,57,10,cylinder(c,-23,0,46,0,chrome),metal,1.5);
  rect(c,-12,62,24,14,2,'#9bada7',metal);
  rect(c,-15,69,30,12,2,cylinder(c,-15,0,30,0,chrome),metal);
  rect(c,-17,25,34,41,6,cylinder(c,-17,0,34,0,['#d9e7dd','#fffcf4','#a8b5b0']),metal);
  c.save();
  c.translate(0,20);
  c.rotate(running?-.52:0);
  rect(c,-60,-7,60,14,6,cylinder(c,0,-7,0,14,chrome),metal,1.6);
  c.restore();
  disc(c,0,20,23,18,'#e2e9e1',metal,2);
  disc(c,0,19,18,14,'#faf9f1',metal);
  disc(c,0,18,6,5,'#357789');
}

function soap(c) {
  disc(c,4,92,66,9,'#8b786329');
  rect(c,-7,-90,14,29,2,cylinder(c,-7,0,14,0,chrome),metal);
  shape(c,'M-16 -85 Q-17 -99 1 -99 L54 -97 Q66 -96 64 -80 L55 -79 L53 -86Z','#43645c',metal,2);
  rect(c,-20,-73,40,21,5,cylinder(c,-20,0,40,0,['#9c763b','#efd799','#b38c46','#8e7037']),'#846131',1.6);
  const glass=cylinder(c,-53,0,106,0,['#916135','#e3ac52','#f7c871','#e3a040','#9c5c20']);
  shape(c,'M-19 -53 L19 -53 Q20 -44 33 -42 Q54 -40 54 -19 L54 71 Q54 91 37 91 L-37 91 Q-54 91 -54 71 L-54 -19 Q-54 -40 -33 -42 Q-20 -44 -19 -53Z',glass,'#7c5028',2);
  rect(c,-46,-29,7,102,4,'#fff4cb9e');
  rect(c,-25,-35,44,3,1,'#fff2c7a3');
  rect(c,-39,-11,78,81,6,'#f8edd5','#82562b',1.4);
  shape(c,'M-2 51 Q-31 15 -20 10 Q9 16 -2 51 M-7 55 Q-3 22 24 12 Q23 48 -7 55','#356557');
  shape(c,'M-3 53 L14 29 M-3 52 L-14 25',null,'#f7edcd',1.7);
  bubble(c,59,-56,9);
  bubble(c,71,-33,6);
  bubble(c,48,-41,5);
}
function towels(c,count) {
  disc(c,3,52,88,10,'#66563f24');
  for(let j=0;j<count;j++) {
    const y=22-j*35, x=-77+(j%2)*8;
    rect(c,x,y,154,37,17,j===1?'#d9c7a4':'#53968d',j===1?'#91836b':'#426860',1.6);
    rect(c,x+2,y+2,149,24,13,j===1?'#fff6dc':'#79b2a8');
    rect(c,x+18,y+1,15,34,1,j===1?'#b09566':'#367970');
    for(const i of [20,27]) rect(c,x+i,y+1,3,34,1,'#fff2d1');
    for(let i=0;i<5;i++) rect(c,x+40,y+5+i*5,100,2,1,'#fffdf141');
    rect(c,x+62,y+28,82,2,1,'#39584c47');
  }
}

function wipe(c) {
  rect(c,-81,-64,169,136,13,'#39483f2b');
  rect(c,-85,-70,170,140,13,'#58978f','#395f59',2);
  rect(c,-83,-67,166,127,11,'#76ada3');
  for(let y=-61;y<64;y+=5) rect(c,-77,y,154,2,1,'#fffdf133');
  rect(c,-68,-69,19,138,1,'#367970');
  for(const x of [-65,-56]) rect(c,x,-69,4,138,1,'#fff2d1');
  shape(c,'M-81 52 Q-38 62 9 45 Q42 32 82 43',null,'#466e6752',2);
}

function layout(w,h) {
  const compact=w/h<2.15;
  const scale=compact?Math.min(w/574,h/470):Math.min(w/1060,h/370);
  return {
    scale, top:(h-scale*(compact?470:370))/2,
    offset:compact?261:281, wrist:compact?118:12,
    pump:compact?[-182,55,.54]:[-432,203,1.15],
    cloth:compact?[182,65,.74]:[432,220,1.13],
    tap:compact?1.12:1,
    bowl:compact?[568,73,386]:[662,26,329],
  };
}

export function hygiene({s,t,caption,status,note,button,sound}) {
  s.coverage ??= fresh();
  s.dry ??= false;
  const skin=new Path2D(outline);
  let view, previous, action, elapsed=0, trail=[], suds=[];
  note(t('蓝点去哪儿了？','Where did the blue marks go?'),
    t('饭前、便后要洗手。先用干净的流水打湿双手，关掉水龙头，抹上肥皂。双手搓出泡沫，至少搓 20 秒。手心、手背、指缝和指甲下都要搓到。用干净的流水冲净，再用干净的毛巾擦干或用干手机吹干。',
      'Wash before eating and after using the toilet. Wet both hands with clean running water, turn off the tap and apply soap. Lather and scrub for at least 20 seconds. Include palms, backs, between fingers and under nails. Rinse well under clean running water. Dry with a clean towel or air dryer.'),
    t('试试只搓手心就冲水，哪里还有蓝点？肥皂泡沫能裹住污垢和病菌，搓动帮助它们离开皮肤，流水再把它们冲走。图里是同一只手的两面，蓝点只标出练习位置。游戏没有计时，蓝点消失也不代表手上一个微生物都没有。',
      'Try rinsing after rubbing only the palm. Where are the marks left? Lather traps dirt and germs, scrubbing loosens them and water carries them away. These are two views of one hand. The blue marks show practice spots. This game is untimed, and no marks left does not mean the skin has no microbes.'));
  const rub=button(t('搓一处','Rub a spot'),()=>{
    const i=s.coverage.indexOf(0);
    if (i<0) return;
    s.coverage[i]=1;
    refresh(i);
  });
  const wash=button(t('冲水','Rinse'),()=>{
    suds=s.coverage.map(value=>value===1);
    s.coverage=rinse(s.coverage);
    effect('water');
    refresh();
  });
  const dry=button('',()=>{
    if (s.dry) {
      s.coverage=fresh();
      s.dry=false;
      action=null;
    } else {
      s.dry=true;
      effect('towel');
    }
    refresh();
  });
  function effect(kind) {
    action=kind;
    elapsed=0;
    trail=[];
  }
  function refresh(last=-1) {
    if (last>=0) action=null;
    const missed=s.coverage.indexOf(0), wet=s.coverage.includes(1), count=s.coverage.filter(Boolean).length;
    rub.disabled=missed===-1;
    wash.disabled=!wet;
    dry.disabled=missed!==-1||wet;
    dry.textContent=s.dry?t('再玩','Again'):t('擦干','Dry');
    for (const b of [rub,wash,dry]) b.classList.toggle('primary',b===(!rub.disabled?rub:wet?wash:dry));
    const hint=s.dry?t('饭前和便后都要洗手','Wash before meals and after toilet use'):
      !dry.disabled?t('用干净的毛巾擦干','Dry with a clean towel'):
      rub.disabled?t('用干净的流水冲净泡沫','Rinse with clean running water'):
      t('手上有肥皂，拖动搓蓝点','Hands are soapy. Rub the blue marks');
    caption(t('洗手','Handwashing'),hint);
    const region=i=>t(...regions[washSpots[i][0]]);
    if (!wet && missed<0) status(s.dry?t('记住，真洗手时至少搓 20 秒','Remember to scrub for at least 20 s'):t('冲净了！还要擦干双手','Rinsed! Now dry both hands'));
    else if (missed<0) status(t('蓝点都裹上泡沫了，冲一冲','All marks lathered. Time to rinse!'));
    else if (!count) status(t('蓝点代表病菌，真洗手至少搓 20 秒','Blue marks show where germs can hide'));
    else if (!wet) status(t('还有蓝点！再抹肥皂搓搓','Try soaping again · ')+region(missed));
    else status(region(last<0?s.coverage.indexOf(1):last)+'  ·  '+t('搓到 ','Rubbed ')+count+' / '+washSpots.length);
  }
  refresh();

  function point(x,y) {
    return [(x-view.mid)/view.scale,(y-view.top)/view.scale];
  }
  function move(x,y) {
    if (!previous || s.dry || !s.coverage.includes(0)) return;
    const current=point(x,y);
    for(const side of [false,true]) {
      const local=([u,v])=>[view.offset+(side?-u:u),v-view.wrist];
      const [u,v]=local(current),[a,b]=local(previous);
      const i=lather(s.coverage,side,a,b,u,v,Math.max(27,21/view.scale));
      if (i!==-1) { refresh(i); sound('tap'); }
      if (u>0 && u<240 && v>0 && v<300 && (!trail.length||Math.hypot(u-trail.at(-1).u,v-trail.at(-1).v)>8))
        trail.push({u,v,side,age:0});
    }
    previous=current;
  }
  function down(x,y) {
    if (!view) return;
    const [u,v]=point(x,y);
    const near=([a,b,k],w,h)=>Math.abs(u-a)<w*k && Math.abs(v-b)<h*k;
    if (near(view.pump,73,103)) return rub.click();
    if (near(view.cloth,89,58)) return dry.click();
    if (near([0,43*view.tap,view.tap],48,43)) return wash.click();
    previous=[u,v];
    move(x,y);
  }
  function release(){ previous=null; }
  return {
    down,move,up(x,y){ move(x,y); release(); },cancel:release,
    draw(c,w,h,dt,reduced) {
      view=layout(w,h);
      view.mid=w/2;
      const {scale,top,offset,wrist,pump,cloth,tap,bowl}=view;
      elapsed+=dt;
      if (elapsed>=1.15||reduced) action=null;
      trail=trail.filter(p=>(p.age+=dt)<.5 && !reduced);
      const water=action==='water', wiping=action==='towel';
      c.save();
      c.translate(w/2,top);
      c.scale(scale,scale);
      c.lineCap='round';
      c.lineJoin='round';
      basin(c,...bowl);
      function drawAt([x,y,k],render) {
        c.save();
        c.translate(x,y);
        c.scale(k,k);
        render(c);
        c.restore();
      }
      drawAt(pump,soap);
      drawAt(cloth,ctx=>towels(ctx,s.dry?2:3));
      drawAt([0,0,tap],ctx=>faucet(ctx,water));
      if (water) {
        const length=bowl[1]+bowl[2]*.71-81*tap;
        rect(c,-10,81*tap,20,length,0,'#78c3d5bf');
        for(let i=0;i<30;i++) rect(c,(i%4)*4-7,81*tap+(elapsed*366+i*11)%(length-24),2,22,1,'#f5ffffce');
        for(let i=0;i<16;i++) bubble(c,Math.sin(i*7)*24,bowl[1]+bowl[2]*.71+Math.cos(elapsed*15+i)*12,3+i%5);
      }
      for(const side of [false,true]) {
        c.save();
        if (side) c.scale(-1,1);
        c.translate(-offset,wrist);
        hand(c,side,skin);
        washSpots.forEach(([,x,y],i)=>{
          if (back(i)!==side) return;
          const state=s.coverage[i];
          if (!state) pigment(c,x,y);
          if (state===1) latherPatch(c,x,y);
        });
        c.clip(skin);
        for(const p of trail) if(p.side===side) {
          c.globalAlpha=1-p.age/.5;
          bubble(c,p.u,p.v,9);
        }
        c.globalAlpha=1;
        if (!s.dry) {
          for (const [x,y,r] of [[136,92,5],[98,203,4],[196,240,7],[155,282,5],[168,118,4]]) {
            disc(c,x+1,y+2,r,r*1.25,'#85634148');
            disc(c,x,y,r,r*1.25,'#bce3edc0','#6c918669');
            disc(c,x-1,y-2,r*.52,r*.5,'#fff');
          }
        }
        c.restore();
      }
      if (water) {
        const drain=bowl[1]+bowl[2]*.71;
        washSpots.forEach(([,x,y],i)=>{
          if (!suds[i]) return;
          const progress=clamp(elapsed*1.3-.06*(i%5));
          if (progress===1) return;
          const k=1-progress;
          const dx=(back(i)?1:-1)*(offset-x);
          drawAt([dx*k,(wrist+y)*k+drain*progress+Math.sin(progress*Math.PI)*20,k],
            ctx=>latherPatch(ctx,0,0));
        });
      }
      if (wiping) {
        const u=elapsed/1.15;
        drawAt([Math.sin((u-.5)*Math.PI)*158,wrist+163+Math.sin(u*13)*71,1.14],ctx=>{
          ctx.rotate(.15*Math.cos(u*13));
          wipe(ctx);
        });
      }
      c.restore();
      return !!action || !!trail.length;
    },
  };
}
