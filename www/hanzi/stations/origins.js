import { v, group, box, ball, ring, drum, lathe, tube, bench, shell, face, sheet,
  dispose, tau, spring, ease, clamp } from '../model.js';
import { sound } from '../audio.js';
import { glyph, oracle } from '../glyphs.js';
import { brushDesk } from './evolution.js';

export const origins=[
  ['rope','结绳','Rope',rope],
  ['pot','陶罐','Clay',pot],
  ['shell','甲骨','Bone',bone],
  ['scroll','简帛','Scroll',scroll],
  ['brush','宣纸','Paper',ui=>brushDesk(ui,false)],
];

function tassel(parent,x,y,z) {
  const g=group(parent,x,y,z);
  tube(g,'red',[[0,.1,0],[-.06,-.37,0],[0,-.48,0],[.06,-.37,0],[0,.1,0]],.032);
  ring(g,'jade',0,-.68,0,.23,.11);
  ring(g,'gold',0,-.68,0,.125,.019);
  ball(g,'gold',0,-.33,0,.09);
  for (let i=0;i<21;i++) {
    const a=tau*i/21;
    tube(g,i%3?'red':'#c45d3a',[[0,-.87,0],[.05*Math.sin(a),-1.19,.05*Math.cos(a)],
      [.15*Math.sin(a)+.04,-1.69+i%4*.025,.14*Math.cos(a)]],.023);
  }
  drum(g,'brass',0,-1.12,0,.108,.16,.081);
  return g;
}

function rope({s,t,title,read,actions}) {
  title('结绳记事','Memory knots','下拉打结','Pull to tie','把今天的大事系个大结，小事系个小结，明天数一数，绳子就帮你记住啦！');
  s.view(7.15,6.73,1.943,.25,-.13);
  bench(s.root,6.35,1.92);
  const beam=group(s.root,0,3.72,0);
  box(beam,'walnut',0,-.13,0,5.22,.42,.38);
  box(beam,'oak',0,.07,0,5.46,.085,.46,.04);
  box(beam,'gold',0,-.19,.193,5.2,.027,.016);
  for (const k of [-1,1]) {
    const post=group(s.root,k*2.52,0,0);
    lathe(post,'walnut',0,0,0,[[0,0],[.39,0],[.39,.14],[.34,.22],[.29,.24],[.23,.49],
      [.18,.53],[.17,3.12],[.26,3.26],[.26,3.95],[.2,4.05],[0,4.06]]);
    for (const [y,r,h] of [[.17,.39,.075],[.48,.26,.09],[.6,.21,.032],[3.11,.22,.07],[3.23,.27,.08],[3.94,.286,.095]])
      drum(post,'gold',0,y,0,r,h);
    ball(post,'jade',0,4.15,0,.202);
    ball(post,'gold',0,4.35,0,.078,.086,.078);
    drum(post,'oak',0,3.56,.46,.165,.79).rotation.x=Math.PI/2;
    for (let i=0;i<4;i++) ring(post,'cord',0,3.55,.29+i*.1,.211,.06);
    drum(post,'brass',0,3.56,.83,.276,.14).rotation.x=Math.PI/2;
    ball(post,'red',0,3.56,.91,.184,.184,.061);
    ball(post,'gold',0,3.56,.974,.078,.078,.032);
    tube(post,'cord',[[k*.16,3.68,.45],[k*.34,3.36,.5],[k*.33,2.8,.56]],.092);
    tassel(post,k*.33,2.91,.56);
  }
  const sizes=[1,.72,1], hanging=group(s.root,0,3.69,.56);
  // Three separate strands winding around a sagging catenary.
  const sag=x=>1.68*(x*x/(2.5**2)-1);
  for (let i=0;i<3;i++) {
    const path=Array.from({length:301},(_,j)=>{
      const x=j/60-2.5, a=tau*(j/12+i/3), slope=Math.atan(.54*x), y=.068*Math.cos(a);
      return [x-y*Math.sin(slope),sag(x)+y*Math.cos(slope),.068*Math.sin(a)];
    });
    tube(hanging,i===1?'#b28e5f':'cord',path,.071,400);
  }
  const knots=group(hanging);
  const update=()=>{
    for (const child of [...knots.children]) dispose(child);
    sizes.forEach((size,i)=>{
      const x=(i-(sizes.length-1)/2)*Math.min(1.32,4/Math.max(1,sizes.length-1));
      const knot=group(knots,x,sag(x),0);
      knot.rotation.z=Math.atan(.54*x);
      knot.scale.setScalar(size);
      knot.userData.knot=i;
      for (let j=0;j<3;j++) {
        const points=Array.from({length:101},(_,n)=>{
          const a=tau*n/100, turn=3*a, b=j*tau/3+a*13;
          const r=.27+.086*Math.cos(turn)+.045*Math.cos(b);
          return [.158*Math.sin(turn)+.044*Math.sin(b),r*Math.sin(2*a),r*Math.cos(2*a)];
        });
        tube(knot,j===2?'#b98450':'cord',points,.062,140);
      }
      for (const dx of [-.246,.246]) {
        ring(knot,'red',dx,0,0,.155,.046).rotation.y=Math.PI/2;
        ring(knot,'gold',dx*1.21,0,0,.15,.022).rotation.y=Math.PI/2;
      }
    });
    read(t('绳结 ','Knots ')+sizes.length);
    undo.disabled=!sizes.length;
    small.disabled=big.disabled=sizes.length>=6;
  };
  const tie=(size,index=sizes.length-1)=>{
    if (size && sizes.length>=6 || !size && !sizes.length) return;
    if (size) sizes.push(size);
    else sizes.splice(index,1);
    sound('rope');update();
    const from=hanging.scale.y, last=knots.children.at(-1);
    s.tween(560,t=>{
      hanging.scale.y=1+(from-1)*(1-spring(t))+.13*Math.sin(t*9)*(1-t)**2;
      if (size) last.scale.setScalar(size*spring(t));
    },null,'tie');
  };
  const {small,big,undo}=actions(['small',t('小结','Small'),()=>tie(.72)],['big',t('打大结','Big knot'),()=>tie(1),true],['undo',t('解开','Untie'),()=>tie(0)]);
  update();
  s.watch(hanging,{
    start(){s.jobs.delete('tie');},
    move({dy}) {hanging.scale.y=clamp(1-dy*.41,.7,1.55);},
    end({hit,dy},moved,cancel) {
      let o=hit.object;
      while (o!==hanging && o.userData.knot===undefined) o=o.parent;
      const index=o.userData.knot;
      const untie=dy>.16 || (!moved && index!=null) || sizes.length===6;
      if (cancel || untie && !sizes.length) hanging.scale.y=1;
      else tie(untie?0:dy<-.48?1:.72,index);
    },
  });
}

function knife(parent) {
  const g=group(parent);
  drum(g,'bronze',0,.29,0,.097,.58,.008);
  drum(g,'walnut',0,.97,0,.093,.95,.105);
  for (const y of [.55,.67,1.4]) drum(g,'gold',0,y,0,.112,.061);
  ball(g,'jade',0,1.49,0,.096);
  g.rotation.set(.75,0,-.65);
  return g;
}

function pot({s,t,title,read,actions}) {
  title('陶罐刻符','Clay marks','划一刀','Scratch clay','趁陶土还软，用尖尖的工具刻个记号，烧硬以后它就住在罐子上啦！');
  s.view(6.6,6.65,1.62,.29,0);
  const wheel=group(s.root);
  drum(wheel,'dark',0,-.38,0,2.36,.32);
  drum(wheel,'gold',0,-.23,0,2.42,.09);
  drum(wheel,'oak',0,-.1,0,2.51,.19);
  const jar=group(wheel);
  lathe(jar,'clay',0,0,0,[[0,0],[1,0],[1.04,.09],[1.16,.17],[1.58,.85],[1.78,1.47],
    [1.81,1.81],[1.76,2.09],[1.64,2.34],[1.42,2.54],[1.01,2.85],[.98,3.11],
    [1.11,3.19],[1.12,3.31],[1.05,3.38],[.93,3.36],[.86,3.25],[.84,2.78],[.02,2.51]]);
  drum(jar,'dark',0,2.82,0,.851,.02);
  for (const [y,r] of [[.22,1.19],[.32,1.25],[2.12,1.75],[2.47,1.51],[3.23,1.12]])
    ring(jar,'#72352a',0,y,0,r,.04).rotation.x=Math.PI/2;
  const wrap=(a,y,r)=>[r*Math.sin(a),y,r*Math.cos(a)];
  for (let i=0;i<20;i++) {
    const a=i*tau/20;
    tube(jar,'dark',[wrap(a,2.15,1.75),wrap(a+.09,2.32,1.668),wrap(a+.156,2.45,1.543),
      wrap(a+.223,2.32,1.668),wrap(a+.314,2.15,1.75)],.038);
  }
  const stylus=knife(s.root), marks=group(jar);
  const signs=[[[0,1],[0,-1]],[[-1,.75],[0,-.9],[1,.75]],[[-1,0],[0,1],[1,0],[0,-1],[-1,0]],
    [[-1,-1],[0,1],[1,-1]], [[-1,1],[1,-1],[1,1],[-1,-1]]];
  let count=0;
  const rest=()=>stylus.position.set(.74,1.13,1.83);
  function carve() {
    if (count>=8) clear();
    // A quick second cut should keep the first mark on the turning pot.
    for (const part of marks.children) part.geometry.setDrawRange(0,Infinity);
    const a=count*tau/8, sign=signs[count%signs.length];
    const paths=sign.map(([x,y])=>wrap(a+x*.19,1.42+y*.41,1.81-Math.max(0,.35-y)*.119));
    const pieces=[];
    for (let i=1;i<paths.length;i++) {
      const [x1,y1]=sign[i-1],[x2,y2]=sign[i];
      const line=Array.from({length:12},(_,j)=>{
        const x=x1+(x2-x1)*j/11,y=y1+(y2-y1)*j/11;
        return wrap(a+x*.19,1.42+y*.41,1.814-Math.max(0,.25-y)*.12);
      });
      pieces.push(tube(marks,'#622f20',line,.051,14));
      pieces.push(tube(marks,'#ffb274',line.map(([x,y,z])=>[x,y-.063,z]),.021,14));
    }
    const from=wheel.rotation.y;
    count++;read(t('刻符 ','Marks ')+count);
    sound('clay');
    s.tween(690,p=>{
      wheel.rotation.y=from+(-a-from)*ease(clamp(p*2));
      const f=clamp((p-.4)/.6)*(paths.length-1), i=Math.min(paths.length-2,Math.floor(f));
      stylus.position.copy(v(...paths[i]).lerp(v(...paths[i+1]),f-i)).applyAxisAngle(v(0,1,0),wheel.rotation.y);
      pieces.forEach((m,j)=>m.geometry.setDrawRange(0,Math.floor(clamp(f-Math.floor(j/2))*14)*48));
    },()=>{rest();sound('bone');s.burst(s.root,0,1.45,1.85,'clay');},'cut');
  }
  function clear() {
    s.jobs.delete('cut');
    for (const m of [...marks.children]) dispose(m);
    count=0;wheel.rotation.y=0;rest();read(t('刻符 0','Marks 0'));s.request();
  }
  clear();
  const cut={
    start(){sound('clay');},
    move({on}){
      const contact=on(jar);
      if (!contact) return;
      stylus.position.copy(contact.point);
    },
    end:(_,__,cancel)=>cancel?rest():carve(),
  };
  s.watch(jar,cut);
  s.watch(stylus,cut);
  actions(['carve',t('刻个记号','Carve'),carve,true],['clean',t('抹平','Smooth'),clear]);
}

function bone({s,t,title,read,actions,pick}) {
  title('甲骨刻字','Oracle bones','沿线刻字','Trace a line','刀尖在硬硬的龟甲上转弯很费劲，所以好多笔画像小山一样直直的、有尖角！');
  s.flat(6,6.4,1.97,.14);
  bench(s.root,4.66,2.03);
  const plate=shell(s.root);
  plate.position.y=2.1;
  plate.rotation.x=-.14;
  const stylus=knife(plate), c=sheet(768);
  const panel=face(plate,0,0,.039,2.64,2.64,c.canvas);
  let char='山', strokes=0;
  function draw(progress=0) {
    c.clearRect(0,0,768,768);
    glyph(c,char,0,'#93683b66');
    glyph(c,char,0,'#542f1a',strokes+progress);
    panel.material.map.needsUpdate=true;
    read(char+' · '+strokes+' / '+oracle[char].length);
    s.request();
  }
  function reset(next=char) {
    s.jobs.delete('chisel');
    char=next;strokes=0;
    stylus.position.set(1,-.52,.1);
    draw();
  }
  function tip(line,f) {
    const j=(line.length/2-1)*f, a=Math.min(Math.floor(j),line.length/2-2);
    const at=k=>(line[a*2+k]+(line[a*2+k+2]-line[a*2+k])*(j-a)-50)*.0264;
    stylus.position.set(at(0),-at(1),.075);
  }
  function carve(all=false,progress=0) {
    if (strokes===oracle[char].length) reset();
    const start=strokes+progress, end=all?oracle[char].length:strokes+1;
    sound('bone');
    s.tween((end-start)*360,p=>{
      const f=start+(end-start)*p;
      const i=Math.min(end-1,Math.floor(f)), line=oracle[char][i];
      tip(line,f-i);
      if (i!==strokes) {strokes=i;sound('bone');s.burst(plate,...stylus.position.toArray());}
      draw(f-strokes);
    },()=>{
      strokes=end;draw();
      s.burst(plate,...stylus.position.toArray());
      stylus.position.set(1,-.52,.1);
    },'chisel');
  }
  reset();
  pick('bone',[...'山日马'],char,reset,'glyph',t('刻什么','Pick a character'));
  actions(['cut',t('刻一笔','One stroke'),()=>carve(),true],['trace',t('刻全字','Carve all'),()=>carve(true)],['clean',t('重来','Reset'),()=>reset()]);
  let previous,progress;
  const trace={
    start({point}){
      s.jobs.delete('chisel');
      if (strokes===oracle[char].length) reset();
      previous=point;progress=0;
      tip(oracle[char][strokes],0);
      sound('bone');
    },
    move({point}){
      // The grooves guide the blade. Each small pull advances the point
      // along the current stroke, including around its angular corners.
      const next=Math.min(.98,progress+previous.distanceTo(point)/2.2);
      if (Math.floor(next*5)>Math.floor(progress*5)) s.burst(plate,...stylus.position.toArray());
      previous=point;progress=next;
      tip(oracle[char][strokes],progress);
      draw(progress);
    },
    end:(_,__,cancel)=>cancel?draw():carve(false,progress),
  };
  s.watch(plate,trace);
  s.watch(stylus,trace);
}

function scroll({s,t,title,read,actions,pick,range}) {
  s.flat(7.4,6.3,1.9);
  bench(s.root,6.45,1.77);
  const roll=group(s.root,0,1.95,0);
  const bars=[-1,1].map(k=>{
    const bar=group(roll);
    drum(bar,'walnut',0,0,0,.26,3.99);
    for (const end of [-1,1]) {
      drum(bar,'brass',0,end*1.82,0,.28,.1);
      ball(bar,'jade',0,end*2,0,.146);
    }
    return bar;
  });
  const poem=['白日依山尽','黄河入海流','欲穷千里目','更上一层楼'];
  let spread=.51,silk=false,parts=[],slider;
  function update(value) {
    spread=clamp(value);
    const width=1.1+4.2*spread;
    bars.forEach((bar,i)=>{
      bar.position.x=(i-.5)*width;
      bar.rotation.y=(i-.5)*spread*10;
    });
    parts.forEach((part,i)=>{
      const x=2.6-(i+.5)*5.2/parts.length;
      part.visible=Math.abs(x)<width/2+.03;
      part.position.set(x,0,-.095*Math.cos(x*.81));
      part.rotation.y=silk ? -.08*Math.sin(.81*x) : -.055*Math.sin(x*15);
    });
    slider.value=Math.round(100*spread);
    read(t(silk?'缣帛':'竹简',silk?'Silk':'Bamboo')+' · '+slider.value+'%');
    s.request();
  }
  function build(type) {
    silk=type==='silk';
    title(silk?'缣帛写字':'竹简传书',silk?'Silk scroll':'Bamboo book','左右拉开','Slide open',silk?
      '毛笔在轻滑的缣帛上能连着转弯，一卷就能把故事带走！':
      '竹片又细又长，毛笔顺着竹片从上往下写，串在一起就变成一本书啦！');
    for (const part of parts) dispose(part);
    const n=silk?40:12, step=5.2/n;
    const c=sheet(1040,700);
    c.fillStyle='#3e2417';
    c.textAlign='center';
    c.font='bold 91px "STKaiti","KaiTi","Noto Serif CJK SC","Lucca Han",serif';
    poem.forEach((line,i)=>[...line].forEach((char,j)=>c.fillText(char,910-i*260,160+j*110)));
    if (silk) {
      c.strokeStyle='#ae6c39';c.lineWidth=6;c.strokeRect(16,18,1008,664);
      c.strokeStyle='#936231';c.lineWidth=2;c.strokeRect(24,26,992,648);
    }
    parts=Array.from({length:n},(_,i)=>{
      const strip=group(roll);
      box(strip,silk?'silk':i%2?'bamboo':'#ecc47e',0,0,0,silk?step+.006:step-.018,3.48,silk?.04:.12,.02);
      if (!silk) for (const y of [-1.45,1.45]) {
        box(strip,'dark',0,y,.06,step+.02,.071,.062,.02);
        if (!(i%3)) ball(strip,'red',0,y,.106,.068);
      }
      const slice=sheet(Math.ceil(1040/n),700);
      slice.drawImage(c.canvas,1040*(n-i-1)/n,0,1040/n,700,0,0,slice.canvas.width,700);
      face(strip,0,0,silk?.023:.066,step,3.46,slice.canvas);
      return strip;
    });
    update(spread);
  }
  function unroll(to) {
    const from=spread;
    sound('scroll');
    s.tween(690,p=>update(from+(to-from)*ease(p)),null,'roll');
  }
  pick('surface',[['bamboo','竹简','Bamboo'],['silk','缣帛','Silk']],'bamboo',build);
  slider=range('spread',t('展开幅度','Unroll'),51,100,n=>{s.jobs.delete('roll');update(n/100);});
  actions(['unroll',t('展开','Open'),()=>unroll(1),true],['close',t('卷起','Roll up'),()=>unroll(0)]);
  let from,side;
  s.watch(roll,{
    start({point}) { s.jobs.delete('roll');from=spread;side=Math.sign(point.x)||1;sound('scroll'); },
    move({dx}) {update(from+dx*side/2.1);},
    tap(){unroll(spread>.95?0:1);},
  });
  build('bamboo');
}
