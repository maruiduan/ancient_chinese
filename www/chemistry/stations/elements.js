import { table, peers, neighbors } from './elements-core.js';
import { disc, ellipse, box, line, label, ink, jade, brass, paper, tau } from '../illustration.js';
import { sound } from '../audio.js';

export function guide(t) {
  return [
    t('怎么知道是哪种元素？','What tells us which element it is?'),
    t('格子里的原子序数就是原子核里的质子数。这里每个原子都呈电中性，电子和质子一样多。选氧，再点「同一族」找到硫，数数两者最外层的电子。圈只用来数各层电子，不是运动轨道，大小也不按比例。103 号起的排布含理论预测。最下两行分别接在钡和镭之后。食盐里的钠和氯以离子的形式存在。',
      'The atomic number counts protons in the nucleus. Each neutral atom here has as many electrons as protons. Start with oxygen and tap Group to see sulfur. Compare their outer electrons. Rings count electrons by shell. They show neither paths nor scale. Configurations from 103 onward include predictions. The two detached rows follow Ba and Ra. Sodium and chlorine occur in table salt as ions.'),
  ];
}

// Examples from the Royal Society of Chemistry “Uses and properties” entries:
// https://periodic-table.rsc.org/element/6/carbon and /element/8/oxygen, etc.
// The named objects can contain the element in a compound, e.g. salt and water.
const clues=[
  [6,'铅笔芯','pencil lead'], [1,'太阳','the Sun'], [20,'骨头','bones'],
  [11,'食盐','table salt'], [2,'氦气球','balloons'], [29,'铜电线','wire'],
  [8,'水滴','water'], [26,'铁钉','iron nails'], [17,'食盐','table salt'], [79,'金戒指','gold rings'],
];

function example(c,x,y,z,scale) {
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  function path(d,fill,stroke=ink) {
    const shape=new Path2D(d);
    if (fill) {c.fillStyle=fill;c.fill(shape)}
    c.strokeStyle=stroke;c.lineWidth=1.4;c.stroke(shape);
  }
  if (z===8) {
    path('M0 -20 C-4 -11 -14 0 -14 6 a14 14 0 0 0 28 0 C14 0 4 -11 0 -20Z','#7cbcd8');
    path('M-8 7Q-10 4 -5 -3',null,'#fff');
  } else if (z===6) {
    c.rotate(-.8);
    box(c,-13,-6,31,12,1,'#f8c662',ink,1.5);
    box(c,14,-6,6,12,1,'#e69379',ink,1.5);
    line(c,-12,2,13,2,brass);
    line(c,-12,-2,13,-2,paper);
    path('M-13 -6L-23 0L-13 6L-11 3L-13 0L-11 -3Z','#fde5c1');
    path('M-19 -2L-23 0L-19 2Z',ink);
  } else if (z===1) {
    for (let i=0;i<12;i++) {
      line(c,0,16,0,21,'#a44e1e',2);
      c.rotate(tau/12);
    }
    disc(c,0,0,12,'#f6aa31','#a44e1e',1.5);
    disc(c,-4,-3,3,'#ffd184');
  } else if (z===2) {
    path('M0 8Q8 12 1 16T2 22',null);
    path('M0 8L-3 11H3Z','#c44538');
    ellipse(c,0,-6,12,14,'#e26b59',ink,1.5);
    path('M-7 -6 Q-7 -13 -3 -14',null,paper);
  } else if (z===20) {
    c.rotate(-.5);
    path('M-10 -4Q-12 -13 -19 -9Q-25 -5 -19 0Q-24 5 -19 9Q-12 13 -10 4H10Q12 13 19 9Q25 5 19 0Q24 -5 19 -9Q12 -13 10 -4Z',paper,brass);
  } else if (z===11 || z===17) {
    box(c,-11,-12,22,31,5,'#dbe9ed',ink,1.5);
    box(c,-8,-4,16,20,2,paper);
    box(c,-10,-19,20,8,3,'#a3a6a4',ink,1.5);
    for (let i=-1;i<=1;i++) disc(c,i*5,-15,1,ink);
    for (let i=0;i<8;i++) box(c,-7+(i%3)*5,3+Math.floor(i/3)*4,3,3,.5,'#d1c9b4');
  } else if (z===29) {
    c.rotate(-.6);
    for (const dy of [-5,0,5]) line(c,0,0,19,dy,'#a65629',3);
    box(c,-20,-7,23,14,2,'#538385',ink,1.5);
    line(c,-17,-4,-1,-4,'#bbe6e8',2);
  } else if (z===26) {
    c.rotate(.65);
    path('M-3 -12L-3 13L0 21L3 13V-12Z','#9eacb1');
    box(c,-9,-18,18,6,1.5,'#d2dadb',ink,1.5);
    line(c,-1,-10,-1,10,paper,1.5);
  } else if (z===79) {
    disc(c,0,3,14,null,brass,7);
    disc(c,0,3,14,null,'#f7c453',4.5);
    path('M-8 -15 L-4 -19H4L8 -15L0 -7Z','#c0e2e8',brass);
  }
  c.restore();
}

// On phones the full table acts as a scrubber. Its five-cell enlargement
// below has large touch targets. On wide screens it fits in the table gap.
function layout(w,h) {
  const wide=w>=810;
  const left=wide?Math.max(314,w*.32):8;
  const top=wide?(w<1120?116:84):Math.round(h*.49);
  const dx=(w-left-(wide?21:8))/18;
  const dy=(h-top-(wide?18:79))/9.36;
  const sx=wide?left+dx*7:w/2;
  const sy=wide?top+dy*1.8:h-41;
  const step=Math.min(72,dx*(wide?1.82:3.53));
  const r=wide?Math.min(left*.38,(h-211)*.46):Math.min(w*.213,(top-104)*.44);
  const x=wide?left*.49:w*.254;
  const y=wide?(h+40)/2:(top+83)/2;
  return {wide,left,top,dx,dy,sx,sy,step,r,x,y};
}

const outer='#137768',inner='#466b94',nucleus='#b34f35';
function diagram(c,{x,y,r},atom,pulse) {
  const {symbol,shells}=atom;
  const core=Math.min(r*(shells.length>4?.235:.31),34);
  disc(c,x,y,r+10,'#fffef7','#e0d4be',1);
  for (let j=0;j<shells.length;j++) {
    const last=j===shells.length-1;
    const radius=core+(r-core)*(j+1)/shells.length;
    const size=Math.min(9,(r-core)*.35/shells.length,r*.095);
    disc(c,x,y,radius,null,last?'#609887':'#9caeb8',last?1.8:1);
    for (let i=0;i<shells[j];i++) {
      const a=tau*(i/shells[j]+.25+(j%2)*.0833);
      const ex=x+radius*Math.cos(a),ey=y+radius*Math.sin(a);
      disc(c,ex,ey,size*(last?1+.22*pulse:1),last?outer:inner,paper,1);
      if (size>5) line(c,ex-size*.43,ey,ex+size*.43,ey,paper,1.5);
    }
  }
  disc(c,x,y,core,nucleus,'#90391d',1.5);
  label(c,symbol,x,y,paper,core*(symbol.length>1?.97:1.25),700);
}

function tileColor({column,row,z}) {
  if (row>=8) return row===8?'#e4dcf0':'#f1d8df';
  if (column===1 && z>1) return '#f3c8a9';
  if (column===2) return '#f6dfa4';
  if (column>=3 && column<=12) return '#cbdfe9';
  if (column===18) return '#e1d9f3';
  if (column===17) return '#e2e8bb';
  return '#c6e4d8';
}

function drawTable(c,g,atom,t,focus) {
  const {dx,dy,top,left,sx,sy,step,wide}=g;
  const family=peers(atom);
  const gap=wide?3:1.3;
  const number=dx>=32 && dy>=34;
  const height=Math.min(67,wide?dy*1.88:60);
  function cell(x,y,a,width,height,showNumber,large) {
    const selected=a===atom;
    const outline=selected?'#184236':family.includes(a)&&!large?jade:null;
    const fill=selected?jade:tileColor(a);
    box(c,x-width/2,y-height/2,width,height,large?7:wide?4:2,fill,outline,wide?1.5:1);
    const text=selected?paper:ink;
    if (showNumber) {
      const n=large?14:Math.min(13,height*.31);
      label(c,a.z,x,y-height*.265,selected?'#e7f5e7':'#574733',n,500);
    }
    const font=Math.min(large?25:20,width*.60,height*(showNumber?.48:.62));
    label(c,a.symbol,x,y+(showNumber?height*.16:0),text,font,700);
  }
  for (const a of table) {
    const x=left+dx*(a.column-.5),y=top+dy*(a.row-.5+(a.row>=8?.36:0));
    cell(x,y,a,dx-gap,dy-gap,number,false);
  }
  // Link each detached row to its placeholder at the left edge of group 3.
  for (let i=0;i<2;i++) {
    const x=left+dx*2.5,y=top+dy*(5.5+i),bottom=y+dy*2.36;
    const fill=tileColor({row:i+8});
    box(c,x-(dx-gap)/2,y-(dy-gap)/2,dx-gap,dy-gap,3,fill);
    label(c,i?'**':'*',x,y+dy*.1,brass,Math.min(22,dx*.77));
    label(c,i?'**':'*',x,bottom+dy*.1,brass,Math.min(22,dx*.77));
    line(c,x+dx*.28,bottom,x+dx*.46,bottom,brass,1.5);
  }
  const group=atom.group?t('第 '+atom.group+' 族','Group '+atom.group):
    atom.period===6?t('镧系','Lanthanoids'):t('锕系','Actinoids');
  const period=t('第 '+atom.period+' 周期','Period '+atom.period);
  label(c,period+'    '+group,left+dx*7,top+dy*(wide?.44:1.52),jade,wide?17:Math.min(15,dx*.72));
  neighbors(focus).forEach((a,i)=>cell(sx+step*(i-2),sy,a,step-5,height,true,true));
}

export function elements({state:s,t,reading,controls,button,request}) {
  s.z??=8;
  let g,origin,focus,pulse=0;
  function choice(key,text,action) {
    const b=button(controls,text,action);
    b.dataset.element=key;
    return b;
  }
  choice('prev',t('上一个','Prev'),()=>choose(s.z-1));
  choice('next',t('下一个','Next'),()=>choose(s.z+1));
  const family=choice('group',t('同一族','Group'),()=>{
    const a=table[s.z-1],members=peers(a);
    choose(members[(members.indexOf(a)+1)%members.length].z);
  });
  const hunt=choice('find',t('找一找','Find'),()=>{
    if (s.seeking) s.seeking=false;
    else {
      s.goal=((s.goal??-1)+1)%clues.length;
      if (clues[s.goal][0]===s.z) s.goal=(s.goal+1)%clues.length;
      s.solved=false;
      s.seeking=true;
    }
    sync(); sound();
  });
  function sync() {
    const a=table[s.z-1],goal=clues[s.goal];
    const found=s.solved;
    let hint=t('点方格，或左右拖动原子','Tap or slide');
    if (s.seeking) {
      const target=table[goal[0]-1].symbol;
      hint=t('在表里找到 '+target,'Find '+target);
    } else if (found) hint=t('找到了！','You found it!');
    reading(t(a.zh+' '+a.pinyin,a.en),a.z+' · '+a.symbol,hint);
    family.textContent=a.group?t('同一族','Group'):t('同一系','Series');
    hunt.textContent=s.seeking?t('先不找','Stop'):found?t('下一题','Again'):t('找一找','Find');
    hunt.setAttribute('aria-pressed',!!s.seeking);
    family.setAttribute('aria-label',t('换到'+family.textContent+'的下一个元素','Next in this '+family.textContent));
    request();
  }
  function choose(z,quiet=false) {
    s.z=((z-1)%table.length+table.length)%table.length+1;
    s.solved=false;
    pulse=1;
    if (!quiet) {
      const found=s.seeking && clues[s.goal][0]===s.z;
      if (found) {s.seeking=false;s.solved=true}
      sound(found?'done':'snap');
    }
    sync();
  }
  function inZoom({x,y}) {
    return Math.abs(x-g.sx)<g.step*2.5 && Math.abs(y-g.sy)<(g.wide?Math.min(35,g.dy*.97):32);
  }
  function locate(p) {
    const {x,y}=p,{left,top,dx,dy,sx,step}=g;
    if (inZoom(p)) return neighbors(focus??s.z)[Math.floor((x-sx)/step+2.5)];
    const column=Math.floor((x-left)/dx)+1;
    let row=(y-top)/dy;
    if (row>=7 && row<7.36) return;
    if (row>=7.36) row-=.36;
    row=Math.floor(row)+1;
    return table.find(a=>a.row===row && a.column===column);
  }
  sync();
  return {
    reset() {s.z=8;s.seeking=s.solved=false;delete s.goal;focus=null;sync()},
    layout(w,h) {g=layout(w,h)},
    pick(p) {
      if (Math.hypot(p.x-g.x,p.y-g.y)<g.r+12) return 'atom';
      return locate(p)?'cell':null;
    },
    start(id,p) {
      origin=s.z;
      // Keep the large cells stationary until the finger lifts.
      if (id==='cell') {
        if (inZoom(p)) focus=s.z;
        choose(locate(p).z,true);
      }
    },
    drag(id,p,dx) {
      const z=id==='atom'?origin+Math.round(dx/(g.wide?24:15)):locate(p)?.z;
      if (z!=null && z!==s.z) choose(z,true);
    },
    end(id,p,moved,cancel) {
      focus=null;
      if (cancel) choose(origin,true);
      else choose(id==='atom'&&!moved?s.z+1:s.z);
    },
    update(dt,time,reduced) {
      pulse=reduced?0:Math.max(0,pulse-dt*4);
      return pulse>0;
    },
    draw(c,w,h) {
      const a=table[s.z-1],{wide,x,y,left}=g;
      box(c,0,0,w,h,14,'#f7f0df','#d4c5ab');
      if (wide) line(c,left-12,20,left-12,h-20,'#d4c5ab');
      diagram(c,g,a,pulse);
      drawTable(c,g,a,t,focus??a.z);
      const tx=wide?x:w*.744;
      const ty=wide?h-59:y+2;
      const offset=wide?Math.min(77,x*.47):0;
      for (let i=0;i<2;i++) {
        const px=tx+(i?offset:-offset),py=ty+(wide?0:i*26);
        const color=i?outer:nucleus;
        const noun=i?t('个电子',a.z===1?'electron':'electrons'):t('个质子',a.z===1?'proton':'protons');
        disc(c,px-(wide?57:51),py,8,color);
        label(c,i?'−':'+',px-(wide?57:51),py,paper,14,700);
        label(c,a.z+' '+noun,px+10,py,ink,wide?17:15);
      }
      const count=a.shells.at(-1);
      const shellText=t('最外层 '+count+' 个',count+' in outer shell')+(a.z>=103?t('（预测）',' (est.)'):'');
      label(c,shellText,tx,ty+(wide?32:54),jade,wide?17:a.z>=103?12:14);
      const object=s.seeking?clues[s.goal]:clues.find(clue=>clue[0]===a.z);
      const cx=wide?(w+left-110)/2:tx,cy=wide?42:y-43;
      if (object) {
        const [z,zh,en]=object;
        example(c,cx-(wide?79:55),cy,z,wide?1.18:.86);
        label(c,t(zh+'里的 '+table[z-1].symbol,table[z-1].symbol+' in '+en),cx+(wide?14:18),cy,brass,wide?21:14);
      } else label(c,t(a.en,'Atomic no. '+a.z),cx,cy,brass,wide?23:17,700);
    },
  };
}
