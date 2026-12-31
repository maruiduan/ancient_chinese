import { pens, bands, frontAt, timeAt } from './ink-core.js';
import { sound } from '../audio.js';
import { box, disc, ellipse, label, line, jade, paper, brass } from '../illustration.js';

export function guide(t) {
  return [
    t('哪支黑笔和问号纸条配对？','Which black pen matches the mystery strip?'),
    t('问号纸条已经做过纸色谱。把三支笔的墨点放在铅笔线上，让水从线下沿纸纤维往上爬。这叫毛细作用。墨水里有些染料容易随水走，有些更容易被纸留住，慢慢就分开了。等水爬到同一高度，再比色斑的颜色和位置。图案相同是线索，单凭它不能认定是同一支笔。这里只模拟水溶性墨水，颜色、距离和时间都是示意。',
      'The mystery strip has already been tested. Put dots on the pencil line above the water. Capillary action draws water up the paper. Some dyes travel with the water more readily, while the paper holds others back. When the water has climbed equally far, compare the colors and heights. Different pens can make the same pattern. These water-soluble ink patterns, distances and times are illustrative.')
  ];
}

const colors={A:'#a3452c',B:'#226854',C:'#34528c','?':'#583f32'};

// Cache tiny watercolor prints. Broken edges and paper grain stay still
// while each band travels, including when a child scrubs the recording.
function print(color) {
  const tile=document.createElement('canvas');
  tile.width=144;tile.height=88;
  const c=tile.getContext('2d');
  const offset=parseInt(color.slice(1,3),16);
  c.fillStyle=color;
  c.fillRect(0,0,144,88);
  const pixels=c.getImageData(0,0,144,88);
  for (let i=0;i<144*88;i++) {
    const x=(i%144-72)/61,y=(Math.floor(i/144)-44)/33;
    const edge=Math.hypot(x,y+.085*Math.cos(7*x+offset))+.04*Math.sin(12*y+7*x+offset);
    const grain=Math.sin(i*143.99)*.09+Math.sin(i*.71)*.06;
    const density=1.3*(1-edge**2)+.36*Math.exp(-90*(edge-.82)**2);
    pixels.data[i*4+3]=255*Math.max(0,Math.min(1,density+grain));
  }
  c.putImageData(pixels,0,0);
  return tile;
}

function frame(c,x,y,w,h) {
  box(c,x+3,y+5,w,h,10,'#54301733');
  box(c,x,y,w,h,10,'#895130','#51341e',1.5);
  box(c,x+2,y+2,w-4,h-6,9,'#c98953','#eebd88');
  box(c,x+7,y+7,w-14,h-15,5,'#86532f','#684527');
  box(c,x+9,y+10,w-18,h-20,4,'#35574f','#e3a96e');
  for (const sx of [x+6,x+w-6]) for (const sy of [y+6,y+h-7]) {
    disc(c,sx,sy,2.5,'#f7ce80',brass);
    line(c,sx-1,sy+1,sx+1,sy-1,brass);
  }
}

function marker(c,key,x,y,length,tilt) {
  c.save();
  c.translate(x,y);c.rotate(tilt);
  const r=Math.min(19,9+length*.039),left=-length/2,right=length/2;
  const end=right-r*1.5;
  box(c,left+2,-r+4,end-left,2*r,6,'#14241670');
  line(c,end,2,right-4,2,'#302e2f',r*.66);
  box(c,end-r,-.67*r,r*1.85,1.34*r,4,'#3d4141','#24201b');
  line(c,end,-.42*r,end+r*.65,-.42*r,'#b1b2a6',1.5);
  box(c,left,-r,end-left,2*r,5,'#fffcf0','#5b4a38',1.3);
  box(c,left,-r,r*2.9,2*r,5,colors[key]);
  const band=left+r*2.9;
  box(c,band,-r,2,2*r,0,'#bda366');
  if (end-band>42) {
    // A small black sample on each barrel distinguishes the ink from
    // the colored labels used for matching pens to lanes.
    const middle=(band+end-11)/2;
    for (let i=-1;i<=1;i++) {
      line(c,middle+5*i-5,4-i,middle+5*i+5,-4-i,'#2b2929',3);
    }
  }
  for (let i=1;i<4;i++) line(c,end-4*i,-r+1,end-4*i,r-1,'#ad966d',1.5);
  // The highlight and contact shadow follow the cylindrical barrel.
  const barrel=c.createLinearGradient(0,-r,0,r);
  for (const [p,color] of [[0,'#39221333'],[.17,'#ffffff7a'],[.38,'#ffffff00'],
    [.6,'#271c0b03'],[.93,'#28190d55'],[1,'#301c1221']]) barrel.addColorStop(p,color);
  box(c,left,-r,end-left,2*r,5,barrel);
  line(c,left+3,-r*.63,end-3,-r*.63,'#ffffff54',1.5);
  label(c,key,left+r*1.4,0,paper,r+4,750);
  c.restore();
}

function layout(w,h) {
  const wide=w>=810;
  const span=Math.min(w-(wide?72:34),h*(wide?2.05:1.5));
  const left=(w-span)/2, width=wide?span*.67:span;
  const x=left+span-width,y=wide?(left>141?27:80):96;
  const bottom=h-(wide?28:111);
  const glass=width*.72, pad=Math.min(32,width*.06);
  const lane=(glass-2*pad)/3;
  const cx=i=>x+pad+lane*(i+.5);
  const ref=x+width*.88,top=y+60,base=bottom-72,height=base-top;
  const water=bottom-41,gap=(water-base)/height;
  const tray=wide?{x:left,y:bottom-266,w:span*.285,h:266}:{x:left,y:h-91,w:span,h:76};
  const slots=pens.map((key,i)=>({
    key,x:tray.x+tray.w*(wide?.5:(i+.5)/3),y:tray.y+tray.h*(wide?.2+i*.3:.5),
    w:wide?tray.w-20:(tray.w-24)/3,h:wide?70:55,
    length:wide?tray.w-52:tray.w/3-19,tilt:wide?0:-.24
  }));
  return {w,h,x,y,width,glass,pad,lane,cx,ref,bottom,top,base,height,water,gap,tray,slots};
}

function apparatus(c,g,t) {
  const {x,y,glass,pad,lane,cx,ref,top,base,bottom,width}=g;
  const h=bottom-y;
  ellipse(c,x+width*.5,bottom+5,width*.52,12,'#633d1f30');
  frame(c,ref-width*.12,y+3,width*.24,h-3);
  // Glass chamber and brass suspension rod.
  box(c,x,y+12,glass,h-12,14,'#bee2e65e','#708a86',2);
  box(c,x-4,y+9,glass+8,11,5,'#e8f7f7cc','#658582',1.5);
  box(c,x-6,y+4,glass+12,10,5,'#be884c','#855122',1.4);
  line(c,x-2,y+7,x+glass+2,y+7,'#fce0a3',3);
  for (const [a,b] of [[x+pad,lane*3],[ref-width*.093,width*.186]]) {
    box(c,a+3,y+17,b,h-35,2,'#43210028');
    box(c,a,y+14,b,h-35,1,'#fffdf5','#d7c9ae');
    for (let i=0;i<210;i++) {
      const px=a+3+(i*37.57)%(b-7),py=y+18+(i*71.22)%(h-43);
      line(c,px,py,px+Math.sin(i),py+4,'#9a713615',.8);
    }
    line(c,a+3,base,a+b-3,base,'#655545a6',1.2);
    line(c,a+3,top,a+b-3,top,'#86a6a9',1.2);
  }
  for (const [i,key] of [...pens,'?'].entries()) {
    const px=i===3?ref:cx(i);
    box(c,px-9,y+1,18,32,4,'#e8bc77','#88522d');
    line(c,px-5,y+4,px+5,y+4,'#ffe3ad',3);
    disc(c,px,y+32,17,'#f5d798','#845530',1.3);
    disc(c,px,y+32,14,colors[key]);
    label(c,key,px,y+32,paper,18,750);
  }
  for (const sx of [x+5,x+glass-5]) {
    line(c,sx,y+22,sx,bottom-16,'#ffffffce',3);
    line(c,sx+4,y+30,sx+4,y+h*.53,'#ffffff90',1.5);
  }
  label(c,t('线索','Clue'),ref,bottom-45,'#5f4431',Math.min(17,width*.04));
}

function reservoir(c,g,t) {
  const {x,water,glass,bottom}=g;
  box(c,x+2,water,glass-4,bottom-water-4,[1,1,12,12],'#65c0d589','#407582');
  line(c,x+3,water+2,x+glass-3,water+2,'#efffff',2);
  line(c,x+10,bottom-5,x+glass-10,bottom-5,'#e7ffff',2);
  label(c,t('水','Water'),x+glass/2,water+18,'#214d5b',15);
}

export function ink({state:s,t,controls,button,target,reading,request}) {
  let g,held;
  const prints=new Map();
  const targets=pens.map(key=>target('pen',key,'',choose));
  const play=button(controls,'',run);
  const guides=button(controls,t('对照线','Guides'),()=>{
    s.guides=!s.guides;sound();sync();
  });
  const next=button(controls,t('换谜题','New clue'),()=>{
    reset(pens[(pens.indexOf(s.clue)+1)%3]);sound();
  });
  play.dataset.ink='run';guides.dataset.ink='lines';next.dataset.ink='next';

  function sync() {
    const done=s.time===1, dry=!s.time && !s.running;
    play.textContent=s.running?t('暂停','Pause'):done?t('重播','Replay'):
      dry?t('一起测','Test all'):t('继续','Resume');
    guides.setAttribute('aria-pressed',s.guides);
    targets.forEach((b,i)=>{
      const key=pens[i];
      b.ariaLabel=dry?t('用黑笔 '+key+' 点墨','Add ink '+key):t('选择黑笔 '+key,'Choose pen '+key);
      b.setAttribute('aria-pressed',dry?s.spots.includes(key):s.guess===key);
    });
    if (s.guess) {
      const hit=s.guess===s.clue;
      reading(s.guess,hit?t('配对成功','Match!'):t('再比一比','Try again'),
        hit?t('换个谜题再试试','Try a new clue'):t('比颜色，也比高度','Compare heights'));
    } else if (done) reading(t('找搭档','Match ?'),t('哪支笔？','A, B, C?'),t('点和问号纸条一样的笔','Tap a pen'));
    else if (dry) reading(t('黑墨水','Black ink'),s.spots.length+' / 3',
      s.spots.length===3?t('点一起测，看水往上爬','Tap Test all'):t('点黑笔，或点「一起测」','Tap a pen or Test all'));
    else reading(s.running?t('纸在吸水','Wicking'):t('已暂停','Paused'),t('墨水分色','Dyes'),
      s.running?t('点纸面暂停','Tap to pause'):t('点纸面继续','Tap to resume'));
    request();
  }

  function reset(clue='B') {
    held=null;
    Object.assign(s,{clue,spots:[],time:0,running:false,guides:false,guess:null});
    sync();
  }
  function choose(key) {
    if (!s.time && !s.running) {
      if (!s.spots.includes(key)) s.spots.push(key);
      sound('snap');
    } else {
      s.time=1;s.running=false;s.guess=key;s.guides=true;
      sound(key===s.clue?'done':'wood');
    }
    sync();
  }
  function run() {
    if (s.time===1) {s.time=0;s.guess=null}
    s.spots=[...pens];s.running=!s.running;
    sound();sync();
  }
  if (!s.clue) reset();else sync();

  function blot(c,color,x,y,r,ry) {
    if (!prints.has(color)) prints.set(color,print(color));
    c.drawImage(prints.get(color),x-r,y-ry,r*2,ry*2);
  }
  function draw(c) {
    const {x,glass,ref,cx,lane,base,height,gap,water,pad,tray,slots}=g;
    const front=frontAt(s.time,gap);
    const fy=base-front*height;
    apparatus(c,g,t);
    box(c,x+pad,fy,lane*3,water-fy+19,0,'#abcfd64d');
    line(c,x+pad,fy,x+glass-pad,fy,'#297b91',2);
    if (s.guides) {
      c.save();c.setLineDash([4,5]);
      for (const b of bands(s.clue,1)) {
        const y=base-b.distance*height;
        line(c,x+pad,y,ref,y,b.color,1.6);
      }
      c.restore();
    }
    for (let i=0;i<=3;i++) {
      const clue=i===3,px=clue?ref:cx(i),key=clue?s.clue:pens[i];
      const f=clue?1:Math.max(0,front);
      const placed=clue||s.spots.includes(key);
      if (!placed) {
        c.save();c.setLineDash([3,4]);
        disc(c,px,base,13,held?.key===key?'#f3d58a':'#fff9ed',colors[key],1.7);
        c.restore();
      } else {
        const radius=Math.min(15,lane*.21);
        c.save();
        c.beginPath();
        c.rect(px-lane/2,base-f*height,lane,height+20);
        c.clip();
        c.globalAlpha=Math.min(1,7*f);
        for (const b of bands(key,f)) {
          blot(c,b.color,px,base-height*b.distance,radius+lane*.15*f,10+Math.min(12,height*.04)*f);
        }
        c.restore();
        if (f<.2) {
          c.save();c.globalAlpha=1-f*5;
          blot(c,'#28242c',px,base,radius,radius);
          c.restore();
        }
      }
      if (s.guess && (clue||s.guess===key)) {
        box(c,px-lane*.38,g.top-5,lane*.76,height+20,8,null,
          s.guess===s.clue?jade:'#ae4b29',2);
      }
    }
    reservoir(c,g,t);
    frame(c,tray.x,tray.y,tray.w,tray.h);
    for (const p of slots) {
      if (held?.key===p.key) continue;
      if (p.key===s.guess) {
        box(c,p.x-p.w/2,p.y-p.h/2,p.w,p.h,8,'#f7e2bb');
      }
      marker(c,p.key,p.x,p.y,p.length,p.tilt);
    }
    if (held) {
      const length=Math.min(154,g.slots[0].length),angle=.76;
      const dx=length*.5*Math.cos(angle),dy=length*.5*Math.sin(angle);
      const x=Math.max(dx+15,Math.min(g.w-dx-15,held.x-dx));
      const y=Math.max(dy+15,Math.min(g.h-dy-15,held.y-dy));
      marker(c,held.key,x,y,length,angle);
    }
  }
  return {
    reset,draw,
    layout(w,h) {
      g=layout(w,h);
      g.slots.forEach((p,i)=>targets[i].position(p.x,p.y,p.w,p.h));
    },
    pick({x,y}) {
      if (x>g.x && x<g.x+g.glass && y>g.y && y<g.bottom) return 'sheet';
      if (Math.abs(x-g.ref)<g.width*.12 && y>g.y && y<g.bottom) return 'lines';
    },
    drag(id,p) {
      if (id==='sheet') {
        const previous=s.time;
        const change=s.running||s.guess||s.spots.length!==pens.length;
        s.spots=[...pens];s.running=false;s.guess=null;
        s.time=timeAt((g.base-p.y)/g.height,g.gap);
        if (change || !previous || !s.time || previous===1 || s.time===1) sync();
      } else if (pens.includes(id)) held={key:id,...p};
    },
    end(id,p,moved,cancel) {
      held=null;
      if (cancel) return;
      if (id==='lines') guides.click();
      else if (id==='sheet') {
        if (moved) return;
        if (p.y>=g.water-5 || s.time>0 && s.time<1) return run();
        const index=Math.max(0,Math.min(2,Math.floor((p.x-g.x-g.pad)/g.lane)));
        choose(pens[index]);
      } else if (!moved || p.y>g.y && p.y<g.bottom && p.x>g.x-8 && p.x<g.x+g.width) choose(id);
    },
    update(dt,time,reduced) {
      if (!s.running) return false;
      s.time=reduced?1:Math.min(1,s.time+dt/4.4);
      if (s.time===1) {s.running=false;sync()}
      return s.running;
    }
  };
}
