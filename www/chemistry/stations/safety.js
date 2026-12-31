// ACS, Science Safety Tips (before, during, after) and Safety in the Elementary
// Science Classroom, pp. 15–16 (supervision, goggles, keeping clear and reporting spills).
// https://www.acs.org/education/celebrating-chemistry-editions/2024-ncw/safety-tips.html
// https://www.acs.org/content/dam/acsorg/about/governance/committees/chemicalsafety/safetypractices/safety-in-the-elementary-school-science-classroom.pdf
// https://www.acs.org/middleschoolchemistry/help.html
import { box, disc, ellipse, line, label, jade, paper } from '../illustration.js';
import { sound } from '../audio.js';

export function guide(t) {
  return [t('墨镜也能挡住飞溅的液滴吗？','Would sunglasses stop a splash?'),
    t('让孩子找找墨镜边上的空隙。防飞溅护目镜能护住眼睛周围，大小要合适。进实验室前扎好长发，食物和书包留在外面。演练时，看到液体洒了，点「退后，告诉老师」。遇到不明液体，退开，不碰、不闻、不尝，马上告诉老师。实验要有大人全程指导，结束后用肥皂和水洗手。',
      'Look for the gaps around sunglasses. Chemical splash goggles protect the area around the eyes and must fit properly. Tie back long hair and leave bags and food outside. In the drill, tap the teacher to report a spill. Step away from unknown liquids. Never touch, sniff or taste them. Tell the teacher right away. An adult must supervise throughout. Wash hands with soap and water afterward.')];
}

function path(c,d,fill,stroke,width=2) {
  const p=new Path2D(d);
  if (fill) { c.fillStyle=fill; c.fill(p); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
}
function placed(c,x,y,s,draw) {
  c.save(); c.translate(x,y); c.scale(s,s);
  draw(c);
  c.restore();
}

function shades(c) {
  path(c,'M-86 -14 Q-53 -33 3 -14 T88 -14 M86 -14 Q53 -33 -3 -14 T-88 -14',null,'#502f26',6);
  path(c,'M-12 -5 Q0 -13 12 -5',null,'#331e17',8);
  for (const side of [-1,1]) {
    c.save(); c.scale(side,1);
    path(c,'M6 -14 Q47 -25 86 -18 L84 -7 C75 -6 82 27 46 28 Q8 30 6 -14Z','#30404a','#40231d',6);
    path(c,'M13 -12 Q38 -18 60 -17 L24 16 Q15 11 13 -12 M66 -16 L75 -16 L33 21 L28 19Z','#52616a');
    disc(c,80,-14,2.6,'#f3ce84');
    c.restore();
  }
}
function goggles(c,worn=false) {
  if (!worn) {
    box(c,-82,-31,164,42,20,'#345562','#183c4a',2);
    line(c,-58,-25,58,-25,'#60848f',2);
    box(c,27,-33,22,16,4,'#72a89f','#234352',2);
  }
  for (const x of [-97,78]) box(c,x,-13,19,26,5,worn?'#183d4a':'#598380','#183c4a',2);
  const rim='M-84 -18 Q-82 -29 -68 -30 Q0 -36 68 -30 Q82 -29 84 -18 L82 16 Q81 31 67 32 L27 33 Q15 33 10 19 Q0 -2 -10 19 Q-15 33 -27 33 L-67 32 Q-81 31 -82 16Z';
  path(c,rim,null,'#163e4a',8);
  path(c,rim,null,'#61b6b3',4);
  placed(c,0,-1,.91,c=>path(c,rim,worn?'#9bdbf145':'#b9dfdf','#225666',2.5));
  path(c,'M-71 -18 L-59 -22 L-71 -4Z M-54 -22 L-44 -23 L-70 15 L-71 3Z M47 -23 L57 -22 L27 23 L21 19Z M66 -20 L70 -18 L43 23 L38 23Z','#ffffff91');
  path(c,'M-64 -28 Q0 -34 64 -28',null,'#cefff4',2.2);
  for (const side of [-1,1]) {
    box(c,side*88-5,-11,10,22,3,'#5f9197','#183c4a',2);
    for (let i=-6;i<=6;i+=6) line(c,side*88-2,i,side*88+2,i,'#264958',2);
  }
}
function bow(c) {
  for (const side of [-1,1]) {
    c.save(); c.scale(side,1);
    path(c,'M1 -4 Q38 -30 48 -17 Q55 -3 45 17 Q36 27 3 6Z','#d75a41','#8e382e',2);
    path(c,'M6 0 Q24 -14 32 -7 Q18 -4 14 2 L36 10 Q21 11 6 4Z','#9d3b32');
    path(c,'M24 -13 Q40 -22 43 -16',null,'#f59973',3);
    c.restore();
  }
  box(c,-9,-11,18,22,5,'#d24d35','#8e382e',2);
  line(c,-4,-7,-4,4,'#ef8964',3);
}
function tie(c) {
  ellipse(c,0,10,36,18,null,'#853228',11);
  ellipse(c,0,9,36,18,null,'#d3573d',7);
  placed(c,0,-11,1,bow);
}
function apple(c) {
  path(c,'M0 -25 Q-1 -39 6 -48',null,'#673c22',5);
  path(c,'M2 -33 Q17 -55 36 -42 Q24 -24 2 -33Z','#69953d','#3e622c');
  path(c,'M0 -23 C62 -55 35 42 9 36 Q0 33 -9 36 C-36 43 -61 -53 0 -23Z','#d4472d','#8c3324');
  path(c,'M-25 18 Q-4 39 20 7 Q30 -8 28 -25 Q44 -16 29 17 Q18 39 6 33 Q0 30 -9 34 Q-19 34 -25 18','#ac2d20');
  path(c,'M-24 -3 Q-23 -16 -12 -16',null,'#ffad7d',6);
}

// The same goggles and fabric bow from the tray fit the child at full scale.
function pupil(c,{teacher=false,tied=false,protectedEyes=false,startled=false}) {
  const hair=teacher?'#5b4335':'#362624', edge='#392720', skin=teacher?'#d99c76':'#fac799';
  if (tied) {
    ellipse(c,50,-108,42,34,hair,edge,3);
    path(c,'M19 -118 Q52 -159 82 -117 M31 -104 Q64 -139 88 -105',null,'#674637',3);
  }
  if (!teacher && !tied) {
    path(c,'M-94 -25 Q-105 76 -121 110 Q-113 115 -102 112 Q-88 138 -26 133 L27 132 Q93 129 114 109 Q101 88 97 -25Z',hair,edge,3);
  }
  ellipse(c,0,-21,96,89,hair,edge,2.5);
  path(c,'M-111 168 Q-108 108 -93 100 Q-85 92 -24 79 H24 Q85 92 93 100 Q108 108 111 168Z','#fffdf5','#65584d',2.5);
  path(c,'M-76 121 L-71 166 H-106 Q-91 151 -76 121 M77 127 L103 166 H72Z','#d8ded8');
  box(c,-24,57,48,46,14,skin,'#904f38',2);
  path(c,'M-29 84 Q0 114 29 84 L28 166 H-28Z',teacher?'#426872':'#409486','#335754',2);
  for (const side of [-1,1]) {
    c.save(); c.scale(side,1);
    path(c,'M21 75 L57 92 L41 106 L53 114 L9 160Z','#ebece3','#807567',1.7);
    path(c,'M20 75 L56 92 L33 108 L23 95Z','#fffef9');
    ellipse(c,83,9,15,20,skin,'#874634',2);
    path(c,'M87 12 Q93 -1 86 -1',null,'#a65643',3);
    c.restore();
  }
  box(c,49,134,35,25,3,'#faf8ec','#9e9b88',1.6);
  for (const [i,color] of ['#b64e35','#395873'].entries()) box(c,56+i*10,118+i*5,6,17-i*5,2,color);
  path(c,'M-81 -27 Q-81 -78 0 -82 Q81 -78 81 -27 L80 9 C78 55 27 76 0 76 C-27 76 -78 55 -80 9Z',skin,'#804631',2);
  for (const side of [-1,1]) {
    c.save(); c.scale(side,1);
    ellipse(c,55,23,14,7,'#d552414d');
    path(c,'M22 -19 Q34 -27 52 -20',null,hair,4);
    ellipse(c,35,1,13,15,'#fff5e5');
    ellipse(c,34,1,10.5,14,edge);
    ellipse(c,34,6,7,6,'#814626');
    disc(c,34,-1,7,'#261b19');
    disc(c,30,-5,3.5,paper);
    disc(c,38,4,1.5,paper);
    c.restore();
  }
  path(c,'M-5 20 Q0 25 5 20',null,'#a05941',2);
  if (startled) ellipse(c,0,42,8,10,'#74332c');
  else path(c,'M-17 38 Q0 53 17 38',null,'#873332',3);
  path(c,'M-86 -4 Q-102 -92 -28 -99 Q57 -124 85 -53 L83 -9 Q64 -44 50 -74 Q22 -27 -29 -33 L-12 -47 Q-38 -34 -69 -38Z',hair);
  path(c,'M-76 -55 Q-57 -90 -18 -92 M-68 -53 Q-55 -72 -38 -77 M18 -56 Q39 -69 44 -84 M62 -78 Q77 -65 80 -50',null,teacher?'#8a7061':'#63443a',4);
  if (!teacher && !tied) {
    for (const side of [-1,1]) {
      c.save(); c.scale(side,1);
      path(c,'M88 23 Q69 82 58 123 Q72 116 77 104 Q72 126 63 132 Q89 129 99 116 Q92 64 88 23',hair);
      path(c,'M85 56 Q76 90 71 105 M91 84 Q91 104 85 114',null,'#674336',3);
      c.restore();
    }
  }
  if (tied) placed(c,47,-90,.78,bow);
  if (protectedEyes) goggles(c,true);
}

function backpack(c,packed) {
  box(c,-25,-100,50,38,15,null,'#88462b',10);
  box(c,-96,-45,192,116,25,'#9a582d','#723e20',3);
  box(c,-85,-85,170,176,30,'#d18630','#683b24',3);
  box(c,-78,-79,156,157,26,'#eaaa47','#f5c873',2);
  box(c,-82,-67,164,57,19,'#734029');
  if (packed) placed(c,14,-46,.87,apple);
  box(c,-81,-38,162,125,12,'#e19a38','#804720',3);
  line(c,-73,-33,72,-33,'#ffda8d',3);
  box(c,-64,-10,128,82,12,'#d88830','#884520',2);
  box(c,-60,-9,120,74,10,'#edb653');
  for (let x=-53;x<53;x+=7) line(c,x,57,x+3,57,'#a65e2c',1.5);
  for (const x of [-46,46]) {
    box(c,x-9,-36,18,67,4,'#935133','#5b3724',2);
    box(c,x-13,-10,26,18,5,null,'#684421',6);
    box(c,x-13,-11,26,18,5,null,'#efd68e',4);
    disc(c,x,21,3,'#ebce83');
  }
  box(c,-24,9,48,26,4,'#f9e6b6','#a6733a',2);
  path(c,'M-11 26 L-4 16 L2 21 L7 14 L14 26Z','#417564');
}

function spill(c) {
  // The liquid stays put, even on a drag. Only the child can move.
  path(c,'M-44 36 C-98 26 -34 9 4 12 C63 -5 60 12 105 2 C155 -3 114 24 156 30 C187 41 151 54 110 47 C91 42 46 59 14 49Z','#65b6c4','#306c74');
  path(c,'M26 43 Q42 48 78 43 M113 39 Q140 45 146 39',null,'#e1fbff',3);
  ellipse(c,102,56,11,4,'#65b6c4','#306c74');
  ellipse(c,167,15,8,4,'#65b6c4','#306c74');
  ellipse(c,-76,32,73,9,'#4b342a4d');
  path(c,'M-37 -43 H-126 C-151 -43 -151 33 -126 33 L-29 33Z','#daefedcc','#4a6870',2.5);
  ellipse(c,-126,-5,13,37,'#b0d8d87a','#66898e',2);
  ellipse(c,-30,-5,17,39,'#b3d5d95e','#51737a',4);
  ellipse(c,-30,-5,15,38,null,'#fffefa',2);
  path(c,'M-124 -32 H-48 M-112 -24 H-69',null,'#fff',4);
  for (let i=0;i<7;i++) line(c,-109+i*10,1,-109+i*10,i%2?10:16,'#557779',2);
  path(c,'M-116 23 H-46',null,'#7495a0',2);
}

function warningSign(c) {
  ellipse(c,0,44,54,6,'#6f472a40');
  path(c,'M-49 37 L-6 -39 Q0 -49 6 -39 L49 37 Q53 43 46 43 H-46 Q-53 43 -49 37Z','#efb844','#432f1e',5);
  line(c,0,-12,0,11,'#382516',9);
  disc(c,0,26,5,'#382516');
}

function bench(c,{x,y,w,h},cols,rows) {
  box(c,x+1,y+9,w,h,17,'#875133','#683e28',2);
  box(c,x,y,w,h,17,'#ce9460','#875333',2);
  box(c,x+5,y+5,w-10,h-10,13,'#f0c78e','#f7dcaf',2);
  box(c,x+10,y+10,w-20,h-20,9,'#f5dfb8','#a47749',2);
  for (let i=1;i<cols;i++) line(c,x+w*i/cols,y+11,x+w*i/cols,y+h-11,'#b88b57',2);
  if (rows===2) line(c,x+11,y+h/2,x+w-11,y+h/2,'#b88b57',2);
}

const pieces=[
  {key:'shades',name:['墨镜','Shades'],draw:shades,w:185,h:64},
  {key:'tie',name:['发圈','Hair tie'],draw:tie,w:110,h:69},
  {key:'goggles',name:['护目镜','Goggles'],draw:goggles,w:200,h:74},
  {key:'apple',name:['苹果','Apple'],draw:apple,w:83,h:102},
];
const tasks=['goggles','tie','apple'];
const constrain=(n,min,max)=>Math.max(min,Math.min(n,max));

export function safety({state,t,controls,button,reading,request}) {
  state.phase??='pack';
  let tray,child,bag,teacher,slots,cols,rows,held,flight,warning=0;
  let retreat=state.phase==='done'?1:0;
  const ready=()=>tasks.filter(key=>state[key]).length;
  const hints={
    pack:t('点选物品，做三项准备','Tap items to prepare'),
    goggles:t('用护目镜挡住飞溅的液滴','Block splashes'),
    shades:t('墨镜有空隙，试试护目镜','Shades have gaps'),
    tie:t('把长发扎起来','Tie hair back'),
    apple:t('苹果和书包留在门外','Keep food outside'),
    bag:t('把苹果放进书包','Pack the apple'),
    head:t('点一下要戴的物品','Tap an item to wear'),
    ready:t('点「进实验室」试试下一关','Tap Enter'),
    spill:t('退后，马上告诉老师','Step back and tell'),
    handsOff:t('别碰！快叫老师','Hands off! Tell!'),
    done:t('远离洒出的液体，听老师指挥','Follow the teacher'),
  };
  const buttons={};
  function show(note=state.phase) {
    const n=ready(),pack=state.phase==='pack',done=state.phase==='done';
    for (const [key,b] of Object.entries(buttons)) {
      b.hidden=pack?(key==='report'||key==='again'):key!==(done?'again':'report');
      if (tasks.includes(key)) b.setAttribute('aria-pressed',!!state[key]);
    }
    if (pack) reading(n===3?t('准备好了','Ready'):t('进实验室前','Before lab'),n+' / 3',hints[n===3 && note!=='shades'?'ready':note]);
    else reading(t('安全演练','Lab drill'),done?t('老师知道了','Reported'):t('液体洒了','Spill!'),hints[note]);
    request();
  }
  function reset() {
    for (const key of tasks) state[key]=false;
    state.phase='pack'; held=flight=null; warning=retreat=0;
    show();
  }
  function choose(key,from) {
    held=null;
    if (key==='again') { sound(); reset(); return; }
    if (state.phase==='spill') {
      if (key==='liquid') { sound(); show('handsOff'); return; }
      state.phase='done'; sound('done'); show(); return;
    }
    if (state.phase!=='pack') return;
    if (key==='enter') {
      const missing=tasks.find(id=>!state[id]);
      if (missing) { sound(); show(missing==='apple'?'bag':missing); return; }
      state.phase='spill'; flight=null; sound(); show(); return;
    }
    if (key==='shades') {
      warning=.45; sound(); show('shades'); return;
    }
    state[key]=!state[key];
    flight=state[key]?{...slots[key],...from,progress:0}:null;
    sound(ready()===3?'done':'snap'); show(state[key]?key:'pack');
  }
  const actions=[...pieces,{key:'enter',name:['进实验室','Enter']},
    {key:'report',name:['退后，告诉老师','Step back and tell the teacher']},
    {key:'again',name:['再练一次','Try again']}];
  for (const {key,name} of actions) {
    const b=button(controls,t(...name),()=>choose(key));
    b.dataset.safety=key;
    buttons[key]=b;
  }
  function layout(w,h) {
    cols=w<640?2:4;
    rows=4/cols;
    const tw=Math.min(w-24,935),th=Math.min(rows===2?174:144,h*(rows===2?.30:.235));
    const x=(w-tw)/2,y=h-th-26;
    tray={x,y,w:tw,h:th};
    const top=w>1110 && h<540?16:w>1000?122:w>560?99:85;
    const s=Math.min((y-top)/300,tw/460);
    child={x:x+.32*tw,y:y-157*s,s};
    bag={x:x+.765*tw,y:y-89*.84*s,s:.84*s};
    const adult=Math.min((y-Math.max(top,52))/270,tw/525);
    teacher={x:x+.765*tw,y:y-157*adult,s:adult};
    slots={};
    pieces.forEach((piece,i)=>{
      const {key,w:pw,h:ph}=piece;
      const scale=Math.min((tw/cols-32)/pw,(th/rows-29)/ph,1.3);
      slots[key]={...piece,x:x+tw/cols*(i%cols+.5),y:y+th/rows*(Math.floor(i/cols)+.5),s:scale};
    });
    held=flight=null;
  }
  function anchor(key) {
    if (key==='apple') return {x:bag.x+14*bag.s,y:bag.y-46*bag.s,s:bag.s*.87};
    if (key==='tie') return {x:child.x+47*child.s,y:child.y-90*child.s,s:child.s*.78};
    return child;
  }
  function present(key) { return state[key] && flight?.key!==key; }
  function draw(c) {
    const {x,y,w,h}=tray;
    if (state.phase!=='pack') {
      const done=state.phase==='done';
      const ss=teacher.s*(.81-.14*retreat), sx=x+w*(.21+.185*retreat);
      placed(c,sx,y-157*ss,ss,c=>pupil(c,{tied:true,protectedEyes:true,startled:!done}));
      placed(c,teacher.x,teacher.y,teacher.s,c=>pupil(c,{teacher:true,protectedEyes:true}));
      const labelW=done?Math.min(157,w*.44):Math.min(94,w*.38);
      box(c,teacher.x-labelW/2,y-43,labelW,32,7,jade);
      label(c,done?t('我来处理！','I can help!'):t('老师','Teacher'),teacher.x,y-27,paper,w<420?14:17);
      bench(c,tray,1,1);
      placed(c,x+w*.383,y+h*.46,Math.min((w*.75-36)/355,(h-32)/108,1.5),c=>{
        c.scale(-1,1);
        spill(c);
      });
      placed(c,x+w*.795,y+h*.47,Math.min((w*.32-29)/105,(h-37)/98),warningSign);
      return;
    }
    placed(c,child.x,child.y,child.s,c=>pupil(c,{tied:present('tie'),protectedEyes:present('goggles')}));
    placed(c,bag.x,bag.y,bag.s,c=>backpack(c,present('apple')));
    bench(c,tray,cols,rows);
    for (const slot of Object.values(slots)) {
      const {key,x,y,w,h,draw,s}=slot;
      if (state[key]) {
        disc(c,x,y,17,jade);
        line(c,x-8,y,x-2,y+6,paper,3);
        line(c,x-2,y+6,x+9,y-6,paper,3);
      } else {
        ellipse(c,x+2,y+h*s*.37,w*s*.45,5,'#5f392035');
        if (held?.key!==key) {
          const offset=key==='shades'?Math.sin(warning*37)*warning*15:0;
          placed(c,x+offset,y,s,draw);
        }
      }
    }
    if (held) placed(c,held.x,held.y,held.s,held.draw);
    if (flight) {
      const {key,x,y,s,draw,progress}=flight, dest=anchor(key);
      const f=1-(1-progress)**2;
      placed(c,x+(dest.x-x)*f,y+(dest.y-y)*f,s+(dest.s-s)*f,draw);
    }
  }
  show();
  return {
    layout, reset, draw,
    pick(p) {
      if (state.phase==='done') return null;
      const {x,y,w,h}=tray;
      if (state.phase==='spill') {
        if (p.y>=y) return p.x>=x && p.x<=x+w?'liquid':null;
        if (p.y>teacher.y-110*teacher.s && Math.abs(teacher.x-p.x)<110*teacher.s) return 'report';
        if (p.y>y-250*teacher.s && Math.abs(x+w*.21-p.x)<94*teacher.s) return 'student';
        return null;
      }
      for (const slot of Object.values(slots)) {
        if (!state[slot.key] && Math.abs(slot.x-p.x)<w/(2*cols) && Math.abs(slot.y-p.y)<h/(2*rows)) return slot.key;
      }
      if (p.y<y && p.y>child.y-110*child.s && Math.abs(child.x-p.x)<104*child.s) {
        if (ready()===3) return 'enter';
        return p.y<child.y-34*child.s?'tie':'goggles';
      }
      if (p.y<y && p.y>bag.y-100*bag.s && Math.abs(bag.x-p.x)<96*bag.s) return 'apple';
      return null;
    },
    drag(key,p,dx) {
      if (key==='student') retreat=constrain(dx/(tray.w*.185),0,1);
      else if (slots[key] && !state[key]) held={...slots[key],x:p.x,y:p.y};
    },
    end(key,p,moved,cancel) {
      const item=held;
      held=null;
      if (cancel) {retreat=0; return;}
      if (item && key!=='shades') {
        const into=key==='apple'?bag:child;
        if (Math.abs(p.x-into.x)>125*into.s || Math.abs(p.y-into.y)>152*into.s) {
          sound(); show(key==='apple'?'bag':'head'); return;
        }
      }
      choose(key,item);
    },
    update(dt,time,reduced) {
      warning=reduced?0:Math.max(0,warning-dt);
      if (state.phase==='done') retreat=reduced?1:Math.min(1,retreat+dt*2.8);
      if (flight) {
        flight.progress+=dt*3.6;
        if (reduced || flight.progress>=1) flight=null;
      }
      return !!flight || warning>0 || (state.phase==='done' && retreat<1);
    },
  };
}
