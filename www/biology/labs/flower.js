// Sweet cherry (Prunus avium). Flower anatomy, compatible pollen, fruit layers:
// https://doi.org/10.3390/plants11121531 (sections 2.1 and 3)
// https://yardandgarden.extension.iastate.edu/faq/do-i-need-plant-more-one-cherry-tree-pollination-and-fruit-set
// Australian Cherry Production Guide, p. 60 (usually one of two ovules develops).
// https://www.planthealthaustralia.com.au/wp-content/uploads/2024/01/australian_cherry_production_guide.pdf
// Follow a single successful cross between two compatible cultivars. The
// animation deliberately enlarges pollen and compresses unequal time intervals.

const tau = Math.PI*2;
const clamp = n => Math.max(0,Math.min(1,n));
const mix = (a,b,k) => a+(b-a)*k;

export function crossPollinate(source, flower) {
  if (flower!==0 && flower!==1) return {source, delivered:false};
  return {source:source ?? flower, delivered:source!=null && source!==flower};
}

export function development(delivered, time) {
  if (!delivered) return {stage:'flower',tube:0,fruit:0};
  const tube=clamp((time-.08)/.44), fruit=clamp((time-.67)/(1-.67));
  const stage=time>=1 ? 'seed' : fruit>0 ? 'fruit' : time>=.56 ? 'fertilized' : tube ? 'tube' : 'pollen';
  return {stage,tube,fruit};
}

function paint(c,path,fill,edge,width=1) {
  const p=typeof path==='string' ? new Path2D(path) : path;
  if (fill) { c.fillStyle=fill; c.fill(p); }
  if (edge) { c.lineWidth=width; c.strokeStyle=edge; c.stroke(p); }
}
function oval(c,x,y,rx,ry,fill,edge,width,rotation=0) {
  const p=new Path2D();
  p.ellipse(x,y,rx,ry,rotation,0,tau);
  paint(c,p,fill,edge,width);
}
function line(c,path,color,width) { paint(c,path,null,color,width); }
function place(c,x,y,size,angle=0) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(size,size);
}

function leaf(c,x,y,size,angle) {
  place(c,x,y,size,angle);
  for (const side of [1,-1]) {
    c.scale(1,side);
    const rim=u=>22*Math.sin(u*Math.PI)**.78*(1.26-.57*u);
    const half=new Path2D();
    half.moveTo(0,0);
    for (let i=1;i<=23;i++) {
      const u=i/23;
      half.lineTo(u*100,rim(u));
      half.lineTo(u*100-1,rim(u)*.9);
    }
    half.closePath();
    paint(c,half,side===1?'#47693c':'#64864a','#375936',.6);
    for (let i=1;i<9;i++) {
      const a=i*9, end=a+16;
      line(c,`M${a} 0Q${a+11} 3 ${end} ${rim(end/100)*.89}`,'#c6cb7c95',.9);
    }
  }
  line(c,'M-6 0H95','#d8ce85',1.15);
  c.restore();
}

function petal(c,angle,size,width) {
  place(c,0,0,size,angle);
  c.scale(width,1);
  // Curled edges, translucent folds and branching veins in a single petal.
  const face=new Path2D('M0 1C-13-15-48-39-40-73C-37-89-19-106-3-97Q0-94 3-97C18-107 38-94 40-75C46-36 13-18 0 1Z');
  paint(c,face,'#fffaf4','#ca8e84',.85);
  c.clip(face);
  paint(c,'M-42-94Q-23-91-23-66Q-29-54 1-10L-40-45Z','#e9aeaf46');
  paint(c,'M-22-55Q-12-77 2-100L22-97Q4-92-22-55','#fff');
  paint(c,'M-30-33Q7-53 32-80Q18-55 40-71L35-30L0 1Z','#f9d7cd90');
  paint(c,'M10-6Q38-58 35-85L45-70L28-19Z','#c65d6a3a');
  for (let i=-7;i<=7;i++) {
    const x=i*4.9, y=-94+Math.abs(i)**2*.52+Math.sin(i*3)*4;
    line(c,`M0 0 Q${x*.54} -45 ${x} ${y}`,'#c6606e3a',.6);
    line(c,`M0 0 Q${x*.25} -19 ${x*.92} ${y*.56}`,'#c1545c44',1.1);
    if (i%2) line(c,`M${x*.57} ${y*.57} l${i*.16-4} -18`,'#be53673b',.55);
  }
  paint(c,'M-23-42Q-11-39-2-26L4-44Q16-25 30-47L8-4H-12Z','#d84d6047');
  c.restore();
}

function anther(c,x,y,size,angle) {
  place(c,x,y,size,angle);
  for (const dy of [-1.45,1.45]) {
    oval(c,0,dy,4.25,2.05,'#e69419','#854407',.6);
    oval(c,-.75,dy-.5,2.7,.81,'#ffdf62');
  }
  c.restore();
}

function stamen(i) {
  const a=i*tau/30, d=30+9*(i%2)+4*Math.sin(i*5.2);
  return [Math.cos(a)*d,Math.sin(a)*d,a];
}
function blossom(c,x,y,r,side) {
  place(c,x,y,r/100);
  for (let i=0;i<5;i++) petal(c,i*tau/5+side*.31,1-.055*(i%3),.94+.075*(i%4));
  oval(c,0,0,19,17,'#a74746');
  oval(c,0,0,12,12,'#c78d39');
  for (let i=0;i<30;i++) {
    const [x,y,a]=stamen(i);
    const f=`M0 0 Q${x*.55+3} ${y*.52-6} ${x} ${y}`;
    line(c,f,'#aa5748',2);
    line(c,f,'#ffe7ba',1.25);
    anther(c,x,y,.9,a+1.2);
  }
  line(c,'M0 2Q-2-4 2-16','#567139',7);
  line(c,'M-1 2Q-3-4 1-16','#b6c463',3);
  oval(c,2,-16,7,5,'#b3c849','#46642c',1.2);
  oval(c,1,-18,4,1.1,'#e6e99d');
  c.restore();
}

function grain(c,x,y,r) {
  oval(c,x,y,r,r,'#ffc736','#9a4c0d',Math.max(.8,r*.2));
  oval(c,x-r*.2,y-r*.36,r*.47,r*.28,'#fff0a4');
}

function bee(c,x,y,size,face,wing,loaded) {
  place(c,x,y,size);
  c.scale(face,1);
  const black='#38291e';
  // Translucent paired wings. Their hinge and all six legs meet the thorax.
  for (const side of [-1,1]) {
    place(c,2,-7,1,wing+side*.29);
    paint(c,'M0 0C-9-33-30-43-35-31Q-39-15 0 0Z','#e6f1f4bb','#697877',1.2);
    line(c,'M-1-2Q-11-13-33-30M-18-17L-12-17L-13-26M-29-27L-26-19L-20-16L-13-8','#718c90',.83);
    c.restore();
    const bend=side*6;
    for (const [i,dx] of [-18,0,16].entries()) {
      const knee=dx*.68+bend;
      const leg=`M${(i-1)*5} 6 L${knee} 11 L${dx+bend} ${18+side} l${i===0?-4:5} 3`;
      line(c,leg,black,2.2);
      line(c,`M${knee} 11L${dx+bend} ${18+side}`,'#8c5724',i===0?4:1);
    }
  }
  const abdomen=new Path2D('M-8-7C-23-16-40-7-44 5C-31 17-12 16-8 4Z');
  paint(c,abdomen,'#d68a2b',black,1.4);
  c.save();
  c.clip(abdomen);
  for (let i=0;i<4;i++) {
    const x=-16-i*9;
    line(c,`M${x} -12q-9 11-1 25`,black,i===3?7:4.9);
  }
  paint(c,'M-41 4Q-19 11-8 1V18H-40Z','#44251269');
  line(c,'M-36-3Q-26-10-15-6','#ffedbf6b',2);
  c.restore();
  oval(c,0,0,13,12,'#79502b',black,1.5);
  for (let i=0;i<86;i++) {
    const a=i*2.39996, r=11*Math.sqrt(i/86);
    const x=r*Math.cos(a), y=r*Math.sin(a);
    line(c,`M${x} ${y} l${x*.24-2} ${y*.32}`,i%3?'#efb653':'#fff1b5',.9);
  }
  line(c,'M21-4L25-14L33-18M23-3L32-11L39-10',black,1.5);
  oval(c,18,.6,9.6,10.6,'#543925',black,1.45);
  oval(c,19,0,5.5,7.8,'#1e2220',null,0,-.34);
  oval(c,20,-3,1.6,2,'#b4c3ba');
  line(c,'M25 6L28 11L35 14',black,1.6);
  if (loaded) for (let i=0;i<13;i++)
    grain(c,Math.sin(i*2.4)*15-7,6+Math.cos(i*2.35)*3+i*.68,2.8);
  c.restore();
}

// The whole cherry and its section show the same fruit.
function cherry(c,x,y,r,cut) {
  place(c,x,y,r/100);
  line(c,'M0-59Q5-105 54-159','#546432',7);
  line(c,'M-1-60Q4-105 53-159','#bac467',2.8);
  if (!cut) leaf(c,48,-149,1.16,2.92);
  const fruit=new Path2D('M0-62C-80-104-121 7-48 67C-11 98 29 88 64 52C114-1 78-98 0-62Z');
  paint(c,fruit,cut?'#f8b996':'#b91d36','#83192d',cut?6:1.5);
  if (!cut) {
    paint(c,'M-59 53C0 73 84 21 61-59C105-8 68 76 4 84Q-31 83-59 53Z','#81172f');
    paint(c,'M-80 13C-94-52-38-84-10-60C-60-56-67 13-80 13Z','#df3c45');
    line(c,'M-60-24Q-52-46-32-45','#ffc5ad',7);
    oval(c,-64,-10,4.2,5.4,'#fde1da');
    line(c,'M-11-60Q-1-49 14-62','#70152b',3.6);
  } else {
    c.save();
    c.clip(fruit);
    for (let i=0;i<67;i++) {
      const a=i*tau/67;
      line(c,`M0 2Q${40*Math.cos(a)} ${39*Math.sin(a)} ${116*Math.cos(a+.1)} ${105*Math.sin(a+.1)}`,'#bc3b384a',i%3?1:3);
    }
    c.restore();
    oval(c,0,4,34,42,'#b77e50','#804123',3);
    oval(c,-2,3,23,34,'#ffedb3','#7e4920',2);
    line(c,'M-6-29Q-24 17 0 37','#ba8134',1.5);
  }
  c.restore();
}

function section(c,x,y,r,tube,delivered,fertilized) {
  // Longitudinal section, with the front petals and stamens removed.
  place(c,x,y,r/100);
  line(c,'M0 86Q4 96 0 103','#526739',14);
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    place(c,29,24,1.12);
    petal(c,.77,1.03,.67);
    c.restore();
    paint(c,'M4 86Q34 72 44 29Q60 36 86 35Q46 30 38 16L4 68Z','#679050','#436035',1);
    for (let i=0;i<5;i++) {
      const x=22+i*7, y=-52+Math.sin(i*3.5)*15+i*5;
      const stem=`M38 27Q${x-11} -6 ${x} ${y}`;
      line(c,stem,'#b97260',3.8);
      line(c,stem,'#f5d99d',2);
      anther(c,x,y,1.4,i*.4);
    }
    c.restore();
  }
  paint(c,'M-5 5C-45 16-43 80 0 90C44 83 44 18 7 6L6-79H-6Z','#a9ba62','#416230',1.8);
  oval(c,0,46,26,34,'#ecedb0','#697930',1.3);
  for (const side of [-1,1]) {
    const active=fertilized && side>0;
    oval(c,side*11,46,9,19,active?'#e7a138':'#fffbdf','#976735',1.2,side*.18);
    oval(c,side*11,37,4,4,active?'#9b4219':'#d69955');
  }
  oval(c,0,-82,17,7,'#8dab49','#536932',1.4);
  line(c,'M-14-85Q0-89 14-85','#d3de80',2);
  if (delivered) {
    grain(c,0,-90,6.2);
    grain(c,-11,-88,4);
    grain(c,9,-89,4);
  }
  if (tube>0) {
    c.setLineDash([128*tube,200]);
    const route='M0-86V5Q0 16 10 22L11 37';
    line(c,route,'#924d0e',5);
    line(c,route,'#ffde67',2.5);
    c.setLineDash([]);
  }
  c.restore();
}

const parts=[
  ['花药','Anther','雄蕊顶端的花药会产生花粉','The anther makes pollen'],
  ['柱头','Stigma','雌蕊顶端的柱头接住花粉','The stigma catches pollen'],
  ['子房','Ovary','雌蕊底部的子房里有胚珠','The ovary holds the ovules'],
  ['胚珠','Ovule','胚珠里有卵细胞','Each ovule contains an egg cell'],
  ['花瓣','Petal','彩色的花瓣能吸引传粉者','Petal colours can attract pollinators'],
  ['花柱','Style','花柱连着柱头和子房','The style joins the stigma to the ovary'],
];
const changes={
  pollen:['花粉到了柱头，授粉了！','Pollen on the stigma! Pollinated.'],
  tube:['花粉管沿着花柱向下长','A pollen tube grows down the style'],
  fertilized:['精细胞与卵细胞结合，受精了！','A sperm cell joins the egg!'],
  fruit:['子房长成果实，胚珠长成种子','Ovary to fruit, ovule to seed'],
  seed:['果核里面才是种子！','The seed is inside the hard pit!'],
};

export function flower({s,t,caption,status,note,controls,button,slider,sound}) {
  s.time ??= 0;
  s.index ??= 0;
  const family=getComputedStyle(document.body).fontFamily;
  let view, drag, flight, beeAt, labels, range, play, inside, stage;

  note(t('花粉到了，樱桃就来了吗？','Does every visit make a cherry?'),
    t('找一朵真花，看看花瓣里有没有一圈带花粉的雄蕊。这里是两个能互相授粉的甜樱桃品种。蜜蜂访花时，身上的毛会沾到花药上的花粉。花粉落到另一朵花的柱头上，就完成了异花授粉。许多甜樱桃品种需要其他合适品种的花粉才能结果。',
      'Look inside a real flower for stamens dusted with pollen. Here two sweet cherry varieties can pollinate each other. Grains from the anthers stick to a visiting bee’s hairs. When they reach the stigma of a flower on the other tree, cross-pollination has taken place. Many sweet cherry varieties need pollen from another compatible variety to set fruit.'),
    t('授粉后还要受精。这里放大了花粉，快进看一次成功的过程。花粉管穿过花柱，把精细胞送到胚珠里。受精后，两个胚珠中通常有一个发育成种子。子房壁长成果皮，其中包括多汁的果肉和包住种子的硬壳。最后两幅图是同一颗樱桃的外面和里面。',
      'Pollination comes before fertilization. We enlarge the grains and speed up one successful example. A pollen tube grows through the style and delivers sperm cells to an ovule. Usually one of the two ovules develops into a seed after fertilization. The ovary wall forms the skin, juicy flesh and hard shell around the seed. The last two views show one cherry outside and inside.'));

  function describe() {
    const next=development(s.delivered,s.time).stage;
    if (s.inside) {
      const [zh,en,a,b]=parts[s.index];
      status(s.delivered ? t(...changes[next]) : t(a,b));
      if (range) {
        range.value=Math.round(s.time*100);
        range.setAttribute('aria-valuetext',t(...changes[next]));
        play.textContent=s.playing ? t('暂停','Pause') : s.time>=1 ? t('重播','Replay') : t('播放','Play');
      } else inside.textContent=t(zh,en)+' ›';
    } else {
      status(s.delivered ? t(...changes.pollen) : s.source!=null ?
        t('沾到花粉了！飞去另一朵花','Got pollen! Visit the other flower') :
        t('花药上有金黄色的花粉','The anthers hold golden pollen'));
      for (const b of controls.children) if (b!==inside) b.disabled=!!s.delivered;
      inside.textContent=s.delivered ? t('看结果','See inside') : t('看花心','Flower parts');
      inside.classList.toggle('primary',!!s.delivered);
    }
    stage=next;
  }
  function setup() {
    flight=drag=range=labels=null;
    controls.replaceChildren();
    if (!s.inside) {
      caption(t('樱桃花授粉','Cherry blossoms'),t('依次点两朵花，引蜜蜂采花粉','Tap both flowers to guide the bee'),
        t('蜜蜂身上有细毛。点一朵花，再点另一朵，看蜜蜂把花粉带到了哪里。','Tap one flower, then the other. Where does the pollen on the bee’s hairs go?'));
      button(t('飞向左花','Fly left'),()=>fly(0));
      button(t('飞向右花','Fly right'),()=>fly(1));
      inside=button('',open);
    } else {
      caption(t('花心的秘密','Inside the flower'),s.delivered?t('点进度条，看花怎样结果','Tap the bar to watch fruit grow'):t('点一点，认识花的各部分','Tap to explore the parts'),
        t('柱头在雌蕊顶端。花粉管穿过花柱，把精细胞送到子房里的胚珠。','The stigma sits on top of the pistil. A pollen tube carries sperm cells to an ovule inside the ovary.'));
      button(t('回到花丛','Back'),()=>{s.inside=false; s.playing=false; setup();});
      if (s.delivered) {
        range=slider(t('从授粉到结果','From pollination to fruit'),0,100,1,s.time*100,v=>seek(v/100));
        play=button('',()=>{ if (s.time>=1) s.time=0; s.playing=!s.playing; describe(); },true);
      } else inside=button('',()=>{s.index=(s.index+1)%parts.length; describe();},true);
    }
    describe();
  }
  function open() { s.inside=true; s.playing=!!s.delivered && s.time<1; setup(); }
  function seek(v) { s.playing=false; s.time=clamp(v); describe(); }
  function land(i) {
    if (!s.delivered) {
      const transfer=crossPollinate(s.source,i);
      sound(transfer.delivered?'lock':'pop');
      Object.assign(s,transfer);
      describe();
    }
  }
  function fly(i) {
    if (!view || s.delivered) return;
    // A quick second tap should still complete both flower visits.
    if (flight) {
      if (flight.i===i) return;
      land(flight.i);
      flight=null;
      if (s.delivered) return;
    }
    flight={i,from:beeAt,progress:0};
  }

  function draw(c,w,h,dt,reduced) {
    c.lineCap=c.lineJoin='round';
    const middle=w/2, wide=w>2.1*h;
    const r=Math.min(w*.217,h*.449), span=Math.min(w*.241,h*.8);
    const y=h*.515, flowers=[middle-span,middle+span];
    const scale=Math.min(r/110,1.55);
    const beeScale=Math.max(.8,scale);
    view={w,h,r,flowers,y};
    if (s.inside) {
      if (s.playing) {
        s.time=clamp(s.time+dt/8);
        if (s.time>=1) s.playing=false;
        if (stage!==development(true,s.time).stage || !s.playing) describe();
        else range.value=Math.round(100*s.time);
      }
      const {tube,fruit}=development(s.delivered,s.time);
      labels=[];
      if (fruit>0) {
        const size=Math.min(w*.24,h*.354)*(.52+.48*fruit), gap=Math.min(w*.24,h*.65);
        const cy=h*.61;
        cherry(c,middle-gap,cy,size,false);
        cherry(c,middle+gap,cy,size,true);
        leader(t('果肉','Flesh'),middle+gap+size*.52,cy-size*.32,wide?w*.884:w*.925,wide?h*.19:h*.315);
        leader(t('种子','Seed'),middle+gap,cy,middle,h*.36);
        leader(t('硬壳','Shell'),middle+gap-size*.27,cy+size*.22,middle,h*.83);
      } else {
        const sz=Math.min(w*.31,h*.44), cy=h*.5;
        section(c,middle,cy,sz,tube,s.delivered,stage==='fertilized');
        const left=middle-Math.min(w*.37,sz*1.65), right=w-left;
        const anchors=[[-.22,-.52,left,.26],[.12,-.82,right,.12],[-.28,.42,left,.8],[.11,.48,right,.8]];
        if (!s.delivered) anchors.push([-.86,-.17,left,.53],[0,-.3,right,.4]);
        anchors.forEach(([u,v,x,y],i)=>leader(t(...parts[i]),middle+sz*u,cy+sz*v,x,h*y,!s.delivered&&i===s.index));
        if (tube>0) leader(t('花粉管','Pollen tube'),middle,cy-sz*Math.max(.28,.82-tube),right,h*.39);
      }
      return s.playing;
    }
    if (flight) {
      flight.progress=clamp(flight.progress+(reduced?1:dt/.61));
      if (flight.progress===1) { land(flight.i); flight=null; }
    }
    for (const [i,x] of flowers.entries()) {
      const sign=i?1:-1;
      c.save();
      c.translate(x,y);
      c.scale(sign*r/100,r/100);
      const base=(h-y)*100/r;
      const branch=`M0 0Q-11 78 42 ${base+10}`;
      line(c,branch,'#3a6034',7);
      line(c,branch,'#8c9b47',3);
      // Anchor the leaves along the curved stem, even on a tall phone.
      const branchLeaf=(u,length,angle)=>leaf(c,64*u*u-22*u,156*u*(1-u)+(base+10)*u*u,length,angle);
      branchLeaf(.64,Math.min(1.33,(w/2-span)/r-.13),i?-.61:-.73);
      branchLeaf(.68,Math.min(1.47,span/r-.06),i?3.56:3.48);
      if (base>160) branchLeaf(.87,.74,-.99);
      c.restore();
      blossom(c,x,y,r,sign);
      if (s.delivered && i!==s.source) for (let j=0;j<6;j++) {
        grain(c,x+Math.sin(j*2.4)*6*scale,y-.16*r+Math.cos(j*2.4)*4*scale,Math.max(3,3.3*scale));
      }
    }
    const here=s.delivered?1-s.source:s.source;
    function perch(i) {
      return i==null ? [middle,h*.26] :
        [flowers[i]+(i?-1:1)*r*.42,y-r*.38];
    }
    beeAt=perch(here);
    if (flight) {
      const {from,i,progress:k}=flight;
      const end=perch(i);
      beeAt=[mix(from[0],end[0],k),Math.max(51*beeScale,mix(from[1],end[1],k)-h*.25*Math.sin(Math.PI*k))];
    }
    if (drag) beeAt=[Math.max(45*beeScale,Math.min(w-45*beeScale,drag.x)),
      Math.max(51*beeScale,Math.min(h-23*beeScale,drag.y))];
    if (!drag && !flight) {
      const source=s.source ?? 0;
      for (const [i,x] of flowers.entries()) {
        const side=i?1:-1;
        const donor=source===i;
        const label=donor?t('花药','Anther'):t('柱头','Stigma');
        const [dx,dy]=donor?stamen(i?29:17):[2,-16];
        leader(label,x+r*dx/100,y+r*dy/100,
          wide?x+r*1.16*side:x+r*.58*side,wide?h*.25:Math.max(18,y-r-24));
      }
    }
    const [bx,by]=beeAt;
    const face=flight ? (flight.i?1:-1) : s.source===0 ? 1 : -1;
    bee(c,bx,by,beeScale,face,flight&&!reduced?Math.sin(flight.progress*40)*.4:0,s.source!=null);
    return !!flight;

    function leader(text,x,y,tx,ty,active=false) {
      const color=active?'#145745':'#57442e';
      const font=w>650?16:13;
      c.font='600 '+font+'px '+family;
      const half=c.measureText(text).width/2+9;
      tx=Math.max(half+4,Math.min(w-half-4,tx));
      const p=new Path2D();
      p.moveTo(x,y); p.lineTo(tx,ty);
      line(c,p,'#fffbed',3.2);
      line(c,p,color,1.25);
      oval(c,x,y,3.6,3.6,color,'#fffdfa',1.3);
      const box=new Path2D();
      box.roundRect(tx-half,ty-14,half*2,28,9);
      paint(c,box,active?color:'#fffdf1',active?color:'#cdbfa5',1);
      c.fillStyle=active?'white':color;
      c.textAlign='center';
      c.textBaseline='middle';
      c.fillText(text,tx,ty);
      labels?.push({x,y,tx,ty,half});
    }
  }

  setup();
  return {
    draw,
    down(x,y) {
      if (!view) return;
      if (s.inside) {
        if (s.delivered) {
          drag={start:y,time:s.time};
          seek(s.time);
        } else {
          const i=labels?.findIndex(p=>Math.abs(x-p.tx)<p.half+8 && Math.abs(y-p.ty)<22 || Math.hypot(x-p.x,y-p.y)<23) ?? -1;
          s.index=i<0 ? (s.index+1)%parts.length : i;
          describe();
        }
        return;
      }
      const i=view.flowers.findIndex(u=>Math.hypot(x-u,y-view.y)<view.r*1.05);
      if (s.delivered) { open(); return; }
      if (i>=0 && Math.hypot(x-beeAt[0],y-beeAt[1])>47) return fly(i);
      flight=null;
      drag={x,y};
    },
    move(x,y) {
      if (!drag) return;
      if (s.inside) return seek(drag.time+(y-drag.start)/(.73*view.h));
      drag.x=x; drag.y=y;
      const i=view.flowers.findIndex(u=>Math.hypot(x-u,y-view.y)<view.r*.62);
      if (i!==-1 && s.source!==i) land(i);
    },
    up(x,y) {
      if (drag && !s.inside) {
        const i=view.flowers.findIndex(u=>Math.hypot(x-u,y-view.y)<view.r*.86);
        if (i>=0 && i!==s.source) land(i);
      }
      drag=null;
    },
    cancel() { drag=null; },
  };
}
