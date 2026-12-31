import {clamp} from '../chemistry-core.js';
import {disc,box,line,label,ink,jade,brass,paper} from '../illustration.js';
import {sound} from '../audio.js';
import {products,rearrange} from './reaction-core.js';

// Conservation and safety: https://www.acs.org/middleschoolchemistry/lessonplans/chapter6/lesson1.html
// https://stacks.cdc.gov/view/cdc/209722
// Activation energy: https://openstax.org/books/chemistry-atoms-first/pages/17-5-collision-theory
export function guide(t) {
  return [
    t('混在一起，就变成水了吗？','Does mixing make water?'),
    t('点一个氧原子做记号。先混一混，再拖圆钮看它换了哪些伙伴。室温下，只混合氢气和氧气，分子几乎都保持原样。启动反应需要能量。反应时原子重新组合，每种原子的数量都没变。模型按 2 H₂ + O₂ → 2 H₂O 一整组一整组地拼，多出的分子留在盘里。水分子的夹角约为 104.5°。来回拖动只是回放，动画省略了中间步骤。氢氧混合气体有爆炸危险，只在屏幕上玩。',
      'Mark an oxygen atom. Mix, then drag the knob to see who joins it. Simply mixing these gases at room temperature leaves almost all molecules intact. The reaction needs energy to start. Atoms regroup and the count of each kind stays the same. The model fits whole sets of 2 H₂ + O₂ → 2 H₂O and leaves spare molecules on the tray. Water bends at about 104.5°. Scrubbing back rewinds the picture. The animation skips intermediate steps. Hydrogen and oxygen mixtures can explode. Play on screen only.')
  ];
}

function tray(c,{x,y,w,h,rail}) {
  c.save();
  c.shadowColor='#47251255'; c.shadowBlur=18; c.shadowOffsetY=11;
  box(c,x,y+5,w,h,22,'#704024','#55351f',2);
  c.restore();
  box(c,x,y,w,h,22,'#b97b48','#87512b',2);
  box(c,x+2,y+2,w-4,h-5,20,null,'#e8bc87',2);
  box(c,x+8,y+8,w-16,h-16,15,'#8f5c35','#613e26');
  box(c,x+11,y+11,w-22,h-22,12,'#e9d5af','#fce6bc',2);
  box(c,x+13,y+13,w-26,rail-y-48,11,'#e1eae2','#745832',2);
  // The shallow ruled inset keeps the relative lengths legible while the
  // spheres move. Marks are deliberately unnumbered on this enlarged model.
  for (let i=x+31;i<x+w-24;i+=22) {
    for (let j=y+32;j<rail-49;j+=22) disc(c,i,j,1,'#42564d26');
  }
  for (const a of [x+27,x+w-27]) for (const b of [y+27,rail-50]) {
    disc(c,a,b,5,'#bf985d','#815b31');
    line(c,a-2,b+2,a+2,b-2,'#75441e',1.5);
    line(c,a-2,b+3,a+2,b-1,'#fdebaf',1);
  }
}

function knob(c,{rail:y,start,end,w},p,t) {
  const x=start+(end-start)*p;
  const size=w<440?14:17;
  label(c,t('混合','Mix'),start-25,y,ink,size,650,'right');
  label(c,t('反应后','After'),end+25,y,ink,size,650,'left');
  line(c,start,y+2,end,y+2,'#fff0c9',10);
  line(c,start,y,end,y,'#885a35',10);
  line(c,start,y,end,y,'#5e412a',6);
  line(c,start,y,x,y,jade,7);
  for (let j=0;j<=20;j++) {
    const u=start+j*(end-start)/20;
    line(c,u,y-12,u,y-(j%5?15:19),brass,1.3);
  }
  disc(c,x+1,y+2,18,'#69361c77');
  disc(c,x,y,18,'#d3a665',brass);
  disc(c,x,y,15,jade,'#fff1be',1.7);
  for (const dx of [-4,0,4]) line(c,x+dx,y-5,x+dx,y+5,'#fff8ea',1.7);
}

function bead(c,{symbol,x,y,r},marked) {
  const oxygen=symbol==='O';
  // Matt painted balls, lit from the upper-left window of the workbench.
  const surface=c.createRadialGradient(x-.45*r,y-.53*r,.06*r,x,y,r);
  const shades=oxygen?['#ed8870','#c7412e','#a52c1e','#741e18','#a13d27']:
    ['#ffffff','#fffdf7','#f6f1e3','#c9c2b4','#e1d8c8'];
  [0,.32,.65,.93,1].forEach((s,i)=>surface.addColorStop(s,shades[i]));
  disc(c,x,y,r,surface,oxygen?'#832e1b':'#867965');
  label(c,symbol,x,y-.04*r,oxygen?paper:ink,r*1.03,700);
  if (marked) {
    disc(c,x,y,r+3,null,'#724412',4);
    disc(c,x,y,r+3,null,'#ffe082',2.4);
  }
}

function bond(c,a,b,{order,opacity}) {
  if (!opacity) return;
  c.save();
  c.globalAlpha=opacity;
  c.translate(a.x,a.y);
  c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  const length=Math.hypot(a.x-b.x,a.y-b.y),r=a.r*(order===1?.45:.25);
  for (let i=0;i<order;i++) {
    const y=i?1.1*r:order===1?0:-1.1*r;
    line(c,0,y,length,y,'#58432f',r);
    line(c,0,y-.09*r,length,y,'#ab8960',r*.72);
    line(c,0,y-.19*r,length,y-.19*r,'#f8d79c',r*.23);
  }
  c.restore();
}

function pairIcon(button,oxygen) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 44 40');
  svg.setAttribute('aria-hidden','true');
  const shape=(tag,attrs)=>{
    const e=document.createElementNS(svg.namespaceURI,tag);
    for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);
    svg.append(e);
  };
  shape('path',{d:oxygen?'M11 17h22M11 23h22':'M11 20h22','stroke-width':oxygen?3:4});
  for (const cx of [11,33]) shape('circle',{cx,cy:20,r:oxygen?9:7,
    fill:oxygen?'url(#ruby)':'url(#snow)','stroke-width':1.2});
  button.prepend(svg);
}

const startState={h2:2,o2:1,progress:0,swirl:1,mark:-1};

export function reaction({state:s,t,reading,controls,button,request,target}) {
  if (!s.h2) Object.assign(s,startState);
  let frame,playing=false,mixing=0,from,goal,dragStart;
  const markers=[];
  function control(key,text,action,icon) {
    const b=button(controls,text,action,icon);
    b.dataset.reaction=key;
    return b;
  }
  const hydrogen=control('h2','H₂',()=>change('h2',2,4));
  const oxygen=control('o2','O₂',()=>change('o2',1,2));
  pairIcon(hydrogen,false);
  pairIcon(oxygen,true);
  const mix=control('mix',t('混一混','Mix'),()=>{
    playing=false;
    s.progress=0;
    from=s.swirl; goal=from>0?-1:1;
    mixing=1;
    sound('whoosh');sync();
  },'again');
  const play=control('play',t('看反应','React'),()=>{
    mixing=0;
    if (s.progress===1) s.progress=0;
    playing=!playing;
    sound('snap');sync();
  },'molecule');
  const slider=target('reaction','scrub','',()=>play.click());
  slider.setAttribute('role','slider');
  slider.setAttribute('aria-label',t('回放反应','Reaction playback'));
  slider.setAttribute('aria-valuemin','0');
  slider.setAttribute('aria-valuemax','100');
  slider.onkeydown=e=>{
    const p={ArrowRight:s.progress+.05,ArrowUp:s.progress+.05,ArrowLeft:s.progress-.05,
      ArrowDown:s.progress-.05,Home:0,End:1}[e.key];
    if (typeof p==='number') {e.preventDefault();seek(p)}
  };

  function change(key,min,max) {
    s[key]=s[key]===max?min:s[key]+1;
    s.mark=-1;
    seek(0);
    sound('snap');
  }
  function mark(id) {
    s.mark=s.mark===+id?-1:+id;
    sound('glass');sync();
  }
  function seek(p) {
    const moving=playing || mixing,previous=s.progress;
    playing=false;mixing=0;
    s.progress=clamp(p);
    if (moving || previous===0 || previous===1 || s.progress===0 || s.progress===1) sync();
    else request();
  }
  function sync() {
    const left=products(s.h2,s.o2);
    const extra=[left.h2 && left.h2+' H₂',left.o2 && left.o2+' O₂'].filter(Boolean).join(' + ');
    const formula=s.h2+' H₂ + '+(s.o2===1?'':s.o2+' ')+'O₂';
    const hint=s.mark<0?t('点原子做记号，拖圆钮看反应','Tap to tag'):
      t('跟着金圈，拖圆钮看变化','Drag the knob');
    if (s.progress===1) reading(t('生成水','Water'),left.water+' H₂O',
      extra?t('还剩 '+extra,extra+' left'):t('原子一个也没少','Same atoms!'));
    else if (s.progress===0) reading(t('只混合','Mixture'),formula,hint);
    else reading(t('原子重排','Regroup'),t('原子数不变','Same atoms'),hint);
    hydrogen.querySelector('span').textContent=t('氢分子 × ','H₂ × ')+s.h2;
    oxygen.querySelector('span').textContent=t('氧分子 × ','O₂ × ')+s.o2;
    hydrogen.setAttribute('aria-label',t('换氢分子数量','Change H₂ count')+' · '+s.h2);
    oxygen.setAttribute('aria-label',t('换氧分子数量','Change O₂ count')+' · '+s.o2);
    mix.setAttribute('aria-pressed',s.progress===0 && !playing);
    play.setAttribute('aria-pressed',playing || s.progress===1);
    play.querySelector('span').textContent=playing?t('暂停','Pause'):s.progress===1?t('再看','Replay'):t('看反应','React');
    request();
  }
  sync();
  return {
    reset() { Object.assign(s,startState); seek(0); },
    layout(width,height) {
      const wide=width>=1150,top=wide?24:width>1000?122:width>780?106:90;
      const w=Math.min(width-(wide?600:20),height*1.55);
      const x=(width-w)/2,h=height-top-23,rail=top+h-42;
      const gap=w<440?85:106;
      frame={x,y:top,w,h,rail,start:x+gap,end:x+w-gap};
    },
    pick(p) {
      if (Math.abs(p.y-frame.rail)<30 && p.x>frame.x && p.x<frame.x+frame.w) return 'scrub';
    },
    start(id,p) {
      dragStart=s.progress;
      if (id==='scrub') seek((p.x-frame.start)/(frame.end-frame.start));
      else mark(id);
    },
    drag(id,p,dx) {
      if (id==='scrub') seek((p.x-frame.start)/(frame.end-frame.start));
      else {
        s.mark=+id;
        seek(dragStart+dx/(frame.end-frame.start));
      }
    },
    update(dt,time,reduced) {
      if (mixing) {
        mixing=reduced?0:Math.max(0,mixing-dt/1.45);
        s.swirl=goal+(from-goal)*(.5-.5*Math.cos(mixing*3*Math.PI));
      }
      if (playing) {
        const before=s.progress;
        s.progress=reduced?1:clamp(s.progress+dt/2.15);
        if (s.progress===1) {playing=false;sound('done')}
        if (before===0 || s.progress===1) sync();
      }
      return playing || mixing>0;
    },
    draw(c) {
      const {x,y,w,rail,start,end}=frame;
      tray(c,frame);
      knob(c,frame,s.progress,t);
      slider.position(start+s.progress*(end-start),rail,44,44);
      slider.setAttribute('aria-valuenow',Math.round(100*s.progress));
      const cx=x+w/2,small=w<440,gap=Math.min(w*.20,100);
      for (const [sign,name,count] of [[-1,t('氢原子','H atoms'),s.h2*2],[1,t('氧原子','O atoms'),s.o2*2]]) {
        label(c,name+' × '+count,cx+sign*gap,y+42,sign<0?ink:'#8e2e21',small?15:18);
      }
      line(c,cx,y+33,cx,y+51,'#906e45');
      const {atoms,bonds}=rearrange(s.h2,s.o2,s.progress,s.swirl);
      const rows=atoms.at(-1).group+1;
      const top=y+63,row=(rail-44-top)/rows;
      // Turn a single set on the nearly square phone tray. Rotate all
      // centres together to retain bond lengths and angles during a drag.
      const angle=rows===1 && row>(w-48)*.8?.54:0;
      const scale=angle?Math.min((w-48)/4.36,row/3.8):Math.min((w-48)/4.75,row/2.36);
      const cos=scale*Math.cos(angle),sin=scale*Math.sin(angle);
      while (markers.length>atoms.length) markers.pop().remove();
      atoms.forEach((a,i)=>{
        const {x,y}=a;
        a.x=cx+x*cos-y*sin;
        a.y=top+row*(a.group+.5)+x*sin+y*cos;
        a.r=scale*(a.symbol==='O'?.39:.274);
        const b=markers[i]??=target('bead',String(i),'',mark);
        b.setAttribute('aria-label',t('标记','Mark')+' '+a.symbol+' · '+(i+1));
        b.setAttribute('aria-pressed',s.mark===i);
        b.position(a.x,a.y,2*a.r,2*a.r);
        disc(c,a.x+.08*a.r,a.y+.19*a.r,a.r*1.04,'#524b332b');
        disc(c,a.x+.06*a.r,a.y+.12*a.r,a.r,'#524b3338');
      });
      bonds.forEach(b=>bond(c,atoms[b.a],atoms[b.b],b));
      atoms.forEach((a,i)=>bead(c,a,s.mark===i));
    }
  };
}
