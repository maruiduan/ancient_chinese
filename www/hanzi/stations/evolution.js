import { group, box, drum, ball, ring, lathe, tube, bench, shell, sheet, face, label,
  clamp, ease, spring, dispose } from '../model.js';
import { square, glyph } from '../glyphs.js';
import { sound } from '../audio.js';
import { prop } from '../props.js';

export const evolution=[
  ['scripts','书体演变','Scripts',scripts],
  ['brush','毛笔书法','Brush',ui=>brushDesk(ui,true)],
];

const eras=[
  ['甲骨文','Oracle','龟甲很硬，刀尖一划就是一条细细的直线，你能从尖角找出原来的图画吗？'],
  ['金文','Bronze','把字铸在青铜器上，线条就像一根根圆润结实的小铜棒！'],
  ['小篆','Seal','小篆把字拉得高高的，每一根线都像一样粗细的丝带！'],
  ['隶书','Clerical','为了写得快，隶变让弯线变直、字变扁，长横还翘起了小燕尾！'],
  ['楷书','Regular','楷书站得方方正正，每一笔都看得清，大家学着写就容易认啦！'],
  ['行书','Running','行书的笔尖像滑冰，上一笔带着下一笔，连起来写得飞快！'],
];

function tablet(g,char,era) {
  const c=sheet(768);
  let size=2.72;
  if (era===0) {
    const bone=shell(g);
    bone.scale.setScalar(.901);
    bone.position.z=.12;
    size=2.29;
  } else if (era===1) {
    box(g,'bronze',0,0,-.1,3.18,3.24,.47,.17);
    for (const k of [-1,1]) {
      ring(g,'brass',k*1.573,.512,0,.243,.069);
      box(g,'gold',0,k*1.435,.138,2.89,.047,.035);
      box(g,'gold',k*1.441,0,.138,.051,2.89,.044);
      for (const j of [-1,1]) ball(g,'brass',k*1.311,j*1.297,.142,.071);
    }
    c.shadowColor='#231606';c.shadowOffsetY=6;c.shadowBlur=5;
  } else if (era===2) {
    box(g,'jade',0,0,-.067,2.926,3.735,.396,.18);
    ring(g,'gold',0,1.604,.137,.119,.039);
    size=2.99;
  } else if (era===3) {
    for (let i=-4;i<=4;i++) box(g,i%2?'oak':'bamboo',i*.372,0,0,.358,2.97,.254,.042);
    for (const k of [-1,1]) box(g,'dark',0,k*1.264,.132,3.444,.095,.057);
    size=3.16;
  } else {
    box(g,'dark',0,0,-.073,3.303,3.624,.289);
    box(g,'paper',0,0,.093,3.127,3.466,.073);
    for (const k of [-1,1]) drum(g,'brass',0,k*1.767,.015,.108,3.546).rotation.z=Math.PI/2;
    if (era===5) {
      c.save();c.translate(-29,5);glyph(c,char,era,'#72392a24');c.restore();
    }
  }
  glyph(c,char,era,['#55301c','#ffdb82','#fff6d5','#311807','#211d1a','#211d1a'][era]);
  face(g,0,0,.174,size,size,c.canvas);
}

function scripts({s,t,title,read,actions,pick,range}) {
  s.view(7.9,6.5,1.69,.247,0);
  bench(s.root,7.14,2.86);
  drum(s.root,'walnut',-1.86,.172,-.13,1.352,.328);
  drum(s.root,'gold',-1.86,.346,-.13,1.298,.051);
  drum(s.root,'ivory',-1.86,.404,-.13,1.243,.087);
  const turn=group(s.root,-1.85,.45,-.133);
  const plate=group(s.root,1.574,2.104,-.304);
  box(s.root,'walnut',1.574,.174,-.291,2.322,.348,1.096);
  const slider=group(s.root,0,.266,1.26);
  slider.rotation.x=-.384;
  box(slider,'dark',0,0,0,6.264,.562,.326);
  box(slider,'brass',0,.014,.167,5.781,.104,.05);
  for (let i=0;i<6;i++) {
    const x=i*1.033-2.5825;
    box(slider,'gold',x,.133,.174,.038,.137,.046);
    ball(slider,'ivory',x,.015,.203,.082);
  }
  const knob=group(slider);
  drum(knob,'gold',0,0,.312,.353,.232).rotation.x=Math.PI/2;
  ball(knob,'red',0,0,.425,.269,.269,.089);
  ring(knob,'gold',0,0,.49,.161,.016);
  let char='山',era=0,angle=0,mark,rangeInput;
  function setEra(value) {
    era=+value;
    mark(era);rangeInput.value=era;
    knob.position.x=(era-2.5)*1.033;
    for (const o of [...plate.children]) dispose(o);
    tablet(plate,char,era);
    const [zh,en,words]=eras[era];
    title(zh,en,'转一转','Spin the model',words);
    read(char+' · '+(era===3?t('隶变','Straight strokes'):t(zh,en)));
    s.tween(400,p=>{plate.rotation.y=.54*(1-spring(p));},null,'era');
  }
  function choose(next) {
    for (const o of [...turn.children]) dispose(o);
    char=next;
    prop(turn,char,0,0,0,1.064);
    turn.rotation.y=-.24;
    setEra(era);
    s.tween(510,p=>turn.scale.setScalar(.7+.3*spring(p)),null,'pop');
  }
  function spin() {
    angle=turn.rotation.y;
    s.tween(1400,p=>turn.rotation.y=angle+2*Math.PI*ease(p),null,'spin');
  }
  pick('character',[...'山日月马水火鱼鸟木人雨门'],char,choose,'keys',t('象形小世界','Pictures to words'));
  mark=pick('era',eras.map(([zh,en],i)=>[i,zh,en]),era,setEra,'eras',t('时代推杆','Move through time'));
  rangeInput=range('era',t('时代推杆','Era'),0,5,n=>{sound('click');setEra(n);});
  actions(['spin',t('转一圈','Spin'),spin],['next',t('下一站','Next era'),()=>{sound('click');setEra((era+1)%6);},true]);
  choose(char);
  s.watch(turn,{
    start(){s.jobs.delete('spin');angle=turn.rotation.y;},
    move({dx}){turn.rotation.y=angle+dx*1.65;},
    tap:spin,
  });
  function slide({point}) {
    const next=clamp(Math.round(slider.worldToLocal(point).x/1.033+2.5),0,5);
    if (next!==era) {sound('click');setEra(next);}
  }
  s.watch(slider,{start:slide,move:slide});
  s.watch(plate,()=>{sound('click');setEra((era+1)%6);});
}

function brush(root) {
  const handle=group(root);
  lathe(handle,'ink',0,0,0,[[0,0],[.059,.104],[.102,.202],[.119,.316],[.105,.441],[.092,.493]]);
  drum(handle,'ivory',0,.523,0,.093,.17,.104);
  drum(handle,'bamboo',0,1.614,0,.075,2.106,.094);
  for (const y of [.627,.767,2.545,2.647]) drum(handle,'dark',0,y,0,.105,.085);
  for (const y of [.693,1.004,2.416]) drum(handle,'gold',0,y,0,.104,.024);
  tube(handle,'red',[[0,2.702,0],[-.058,2.867,0],[0,2.954,0],[.073,2.805,0],[0,2.692,0]],.021);
  handle.rotation.set(1.01,0,-.56);
  return handle;
}

export function brushDesk({s,t,title,read,actions,pick},practice) {
  title(practice?'提按运笔':'宣纸落墨',practice?'Brush pressure':'Ink on paper','慢按快提','Press or glide',
    practice?'毛笔一按就铺开，轻轻一提就收尖，方块字也能像你一样跳舞！':'软软的毛笔能转弯，宣纸会吸住墨汁，画一条弯弯的小河吧！');
  // Square the orthographic camera to the paper in both renderers.
  const pitch=1.017;
  s.flat(7.31,7.52,2.13,pitch);
  const desk=group(s.root,0,2.13,0);
  desk.rotation.x=-pitch;
  box(desk,'walnut',0,0,-.25,6.423,5.67,.38,.122);
  box(desk,'jade',0,0,-.064,6.202,5.431,.036);
  box(desk,'paper',-.274,0,0,4.996,4.996,.074);
  for (const k of [-1,1]) {
    box(desk,'brass',-2.841,k*1.264,.089,.336,1.632,.229,.063);
    ball(desk,'jade',-2.841,k*1.264,.207,.122,.328,.073);
  }
  const inkstone=group(desk,2.64,-.741,.128);
  box(inkstone,'#443e3c',0,0,0,.705,1.838,.239,.109);
  ball(inkstone,'ink',0,.382,.137,.271,.374,.048);
  const ink=sheet(1024), guide=sheet(768), board=group(desk,-.274,0,.042);
  const ghost=face(board,0,0,.003,4.97,4.97,guide.canvas);
  const paper=face(board,0,0,.009,4.97,4.97,ink.canvas);
  const pen=brush(board);
  pen.position.set(1.652,-1.496,.156);
  let char=practice?'铭':'山', water=practice, last, strokes=0;
  function update() {
    paper.material.map.needsUpdate=true;
    read((water?char+' · ':'')+strokes+t(' 笔',' strokes'));
    s.request();
  }
  function watermark() {
    guide.clearRect(0,0,768,768);
    if (water) {
      guide.strokeStyle='#a33a2b44';guide.lineWidth=2;guide.strokeRect(12,12,744,744);
      guide.setLineDash([11,10]);guide.beginPath();
      for (const [x,y] of [[12,12],[384,12],[756,12],[12,384]]) {
        guide.moveTo(x,y);guide.lineTo(768-x,768-y);
      }
      guide.stroke();guide.setLineDash([]);
      guide.save();guide.translate(60,60);guide.scale(.844,.844);
      glyph(guide,char,4,'#73533432');guide.restore();
    }
    ghost.material.map.needsUpdate=true;
    update();
  }
  function clear() {
    s.jobs.delete('demo');s.jobs.delete('press');
    last=null;strokes=0;
    ink.clearRect(0,0,1024,1024);update();
  }
  function nib(x,y,r) {
    // Wet core, a translucent fringe and soft capillary bleed.
    ink.fillStyle='#231b14c9';ink.shadowColor='#47271160';ink.shadowBlur=3.5;
    ink.beginPath();ink.ellipse(x,y,r*.88,r*1.19,-.44,0,Math.PI*2);ink.fill();
    ink.shadowBlur=0;
    pen.position.set((x/1024-.5)*4.97,(.5-y/1024)*4.97,.048-r*.002);
    pen.rotation.x=1.09-r*.009;
  }
  function line(x,y,r) {
    const n=last?Math.max(1,Math.ceil(Math.hypot(x-last.x,y-last.y)/4)):1;
    for (let i=1;i<=n;i++) {
      const f=i/n;
      if (last) nib(last.x+(x-last.x)*f,last.y+(y-last.y)*f,last.r+(r-last.r)*f);
      else nib(x,y,r);
    }
    last={x,y,r,dx:last?x-last.x:0,dy:last?y-last.y:0,time:performance.now()};
    update();
  }
  function glide(p) {
    const uv=p.on(paper)?.uv;
    if (!uv) return;
    const x=uv.x*1024,y=(1-uv.y)*1024;
    const speed=last?Math.hypot(x-last.x,y-last.y)/Math.max(1,performance.now()-last.time):0;
    const weight=last ? clamp(29/(1+speed*.95)+8*(p.pressure-.5),3,34) : 9;
    line(x,y,weight);
    s.tween(620,f=>{
      if (!last) return;
      nib(x,y,last.r=weight+(39-weight)*ease(f));update();
    },null,'press');
  }
  function lift() {
    s.jobs.delete('press');
    // Release the last bit of ink along the direction of travel. A pause
    // instead leaves the broad, round mark of a pressed brush.
    if (last && performance.now()-last.time<140) {
      const {x,y,r,dx,dy}=last, distance=Math.hypot(dx,dy);
      if (distance>1) {
        const k=Math.min(r*1.7,24)/distance;
        line(x+k*dx,y+k*dy,.65);
      }
    }
    last=null;pen.position.z=.19;
    pen.rotation.x=1.083;
    update();
  }
  s.watch(paper,{
    start(p){s.jobs.delete('demo');sound('brush');last=null;strokes++;glide(p);},
    move:glide,end:lift,
  });
  function demo() {
    clear();sound('brush');
    const path=square[char];
    let drawn=0;
    s.tween(380*path.length,p=>{
      // Traverse all missed samples too, including at reduced motion or low FPS.
      const end=Math.floor(p*path.length*52);
      for (;drawn<end;drawn++) {
        const stroke=path[Math.floor(drawn/52)], f=drawn%52/51;
        if (!f) {last=null;strokes++;}
        const k=f*(stroke.length/2-1),i=Math.min(Math.floor(k),stroke.length/2-2);
        const at=j=>(stroke[2*i+j]*(1-k+i)+stroke[2*i+2+j]*(k-i))*8.64+80;
        line(at(0),at(1),4+24*Math.sin((.05+.95*f)*Math.PI));
      }
    },lift,'demo');
  }
  if (practice) pick('watermark',[...'铭山龙永'],char,value=>{clear();char=value;water=true;watermark();toggle();},'glyph',t('选字帖','Trace a character'));
  const buttons=actions(['write',t('写一写','Watch'),demo,true],
    ...(practice?[['guide','',()=>{water=!water;watermark();toggle();}]]:[]),
    ['clean',t('清纸','Clear'),clear]);
  function toggle() {
    buttons.guide.textContent=water?t('藏字帖','Hide'):t('显字帖','Guide');
    buttons.guide.setAttribute('aria-pressed',water);
  }
  if (practice) toggle();
  watermark();
}
