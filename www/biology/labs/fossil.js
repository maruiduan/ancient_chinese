// Berlin Archaeopteryx, Late Jurassic. Anatomy and age:
// Museum für Naturkunde Berlin, https://artsandculture.google.com/story/archaeopteryx-lithographica-%E2%80%93-the-berlin-specimen-museum-fuer-naturkunde-berlin/1AVxj85ySOZ4JQ
// https://www.nhm.ac.uk/discover/dino-directory/Archaeopteryx.html
// https://www.nhm.ac.uk/discover/what-is-a-fossil.html
// https://www.museumfuernaturkunde.berlin/museum/services/presse/pressemitteilung/aussen-dunkel-innen-hell-neue-untersuchungen-zeigen-farbmuster-des-urvogels-archaeopteryx/
// Daderot, CC0, Wikimedia Commons (1920 px rendition, credit in parent notes).
// Use original photo coordinates for everything, including the brush strokes,
// so changing screen size or language does not shift the evidence.
const source = 'https://commons.wikimedia.org/wiki/File:Berlin_Archaeopteryx_-_Museum_fur_Naturkunde,_Berlin_-_DSC00067.JPG';
export const clues = [
  {
    x:323, y:435, name:['羽印','Feathers'],
    detail:['翅膀上，长羽毛留下了一道道印子。','Long wing feathers left marks.'],
    trace:'M657 426 Q450 285 161 222 M712 517 Q434 389 121 338 M684 560 Q422 470 115 472 M648 648 Q368 574 173 596 M584 699 Q417 660 210 723',
  },
  {
    x:1507, y:827, name:['指爪','Claws'],
    detail:['翅膀前端的三根手指都长着弯爪。','Three clawed fingers on a wing.'],
    trace:'M1231 815 L1379 797 Q1449 806 1427 757 M1237 815 L1455 833 L1504 843 Q1527 847 1527 820 M1244 839 L1451 851 L1545 866 Q1600 898 1610 853',
  },
  {
    x:627, y:1690, name:['尾骨','Tail'],
    detail:['一节一节的骨头排成了长尾巴。','Many bones make a long tail.'],
    trace:'M876 1302 Q711 1474 626 1690 T463 2145',
  },
];
const skull = {x:626,y:1114};
const clamp = (x,min,max) => Math.max(min,Math.min(x,max));

// A sweep can cross more than one find between consecutive pointer events.
export function swept(a,b,r) {
  const dx=b.x-a.x, dy=b.y-a.y, length2=dx*dx+dy*dy;
  return clues.filter(({x,y})=>{
    const t=length2 ? clamp(((x-a.x)*dx+(y-a.y)*dy)/length2,0,1) : 0;
    return Math.hypot(a.x+t*dx-x,a.y+t*dy-y)<=r;
  });
}

export function specimenLayout(w,h) {
  const wide=w>h*2;
  const scale=Math.min((w-22)/(wide?4500:2240),(h-24)/1800);
  const left=wide ? w/2-2150*scale : w/2-1120*scale;
  const top=h/2-900*scale;
  const radius=wide ? scale*726 : Math.min(w,h)*.16;
  return {
    scale,wide,radius,
    lens:{x:wide ? w/2+1130*scale : w-radius-12, y:wide ? h*.46 : radius+11},
    point:({x,y})=>({x:left+(y-60)*scale, y:top+(1860-x)*scale}),
    sample:(x,y)=>({x:1860-(y-top)/scale, y:60+(x-left)/scale}),
  };
}

function circle(c,x,y,r,fill,line,width) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (line) { c.strokeStyle=line; c.lineWidth=width; c.stroke(); }
}

// One persistent, erasable layer of loose grains. Render it through the lens
// too. The underlying photograph always stays untouched.
function driftLayer() {
  const layer=document.createElement('canvas');
  layer.width=960;
  layer.height=1256;
  const c=layer.getContext('2d',{willReadFrequently:true});
  c.scale(.5,.5);
  let seed=783;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for (const {x,y} of clues) {
    const grains=c.createImageData(340,340), phase=rand()*6;
    for (let i=0; i<340*340; i++) {
      const u=i%340-170, v=Math.floor(i/340)-170;
      const a=Math.atan2(v,u)+phase;
      const edge=104+11*Math.cos(3*a)+13*Math.sin(5*a);
      const d=Math.sqrt(u*u+v*v);
      if (d>edge+rand()**7*40) continue;
      const light=rand()*116-58+(u-v)*.28;
      grains.data.set([194+light,135+light,73+light,255],4*i);
    }
    c.putImageData(grains,x/2-170,y/2-170);
  }
  return layer;
}

function wipe(layer,a,b,r) {
  const c=layer.getContext('2d');
  c.globalCompositeOperation='destination-out';
  if (a.x===b.x && a.y===b.y) {
    circle(c,a.x,a.y,r,'black');
    return;
  }
  c.lineCap='round';
  c.lineWidth=r*2;
  c.beginPath();
  c.moveTo(a.x,a.y);
  c.lineTo(b.x,b.y);
  c.stroke();
}

function brush(c,p,angle,k) {
  c.save();
  c.translate(p.x,p.y);
  c.rotate(angle);
  c.scale(k,k);
  c.shadowColor='#5a321b59';
  c.shadowBlur=5;
  c.shadowOffsetY=5;
  c.fillStyle='#8f431f';
  c.fill(new Path2D('M55 -9 Q150 -5 184 -8 C209 -10 207 10 184 8 Q150 5 55 9Z'));
  c.fillStyle='#d18a4a';
  c.fill(new Path2D('M65 -8 Q150 -4 181 -7 Q198 -8 198 -1 L65 -2Z'));
  c.shadowColor='transparent';
  c.lineCap='round';
  for (let i=-28; i<=28; i++) {
    c.beginPath();
    c.moveTo(47,i*.39);
    c.quadraticCurveTo(21,i*.43,Math.sin(i*17)*3,i*.9);
    c.lineWidth=3;
    c.strokeStyle=['#916039','#b6824d','#dfb06f','#f0cb91','#b07c40'][Math.abs(i*3)%5];
    c.stroke();
  }
  c.fillStyle='#634429';
  c.fillRect(37,-12,42,24);
  for (const [y,h,color] of [[-11,5,'#c59454'],[-6,5,'#ffe1a4'],[-1,8,'#ce9e5e'],[7,4,'#8b5b30']]) {
    c.fillStyle=color;
    c.fillRect(38,y,40,h);
  }
  for (const x of [40,45,72]) {
    c.fillStyle='#83542a';
    c.fillRect(x,-11,2,22);
    c.fillStyle='#f8d89b';
    c.fillRect(x+2,-11,1,22);
  }
  c.restore();
}

function magnifier(c,lens,r,wide,drawDetail) {
  c.save();
  c.translate(lens.x,lens.y);
  c.shadowColor='#5c41213b';
  c.shadowBlur=10;
  c.shadowOffsetY=6;
  if (wide) {
    c.save();
    c.rotate(.77);
    c.scale(r/126,r/126);
    c.fillStyle='#493422';
    c.fill(new Path2D('M118 -12 L164 -12 Q188 -11 226 -16 C248 -15 248 15 226 16 Q188 11 164 12 L118 12Z'));
    c.shadowColor='transparent';
    c.fillStyle='#905330';
    c.fill(new Path2D('M144 -11 L208 -13 Q240 -18 239 0 Q236 13 222 10 L144 7Z'));
    c.fillStyle='#c58b57';
    c.fill(new Path2D('M146 -9 L213 -11 Q238 -15 236 -6 L146 -4Z'));
    for (const x of [128,138,147,221]) {
      c.fillStyle='#d3a058';
      c.fillRect(x,-15,7,30);
      c.fillStyle='#ffe3ac';
      c.fillRect(x,-10,7,6);
    }
    c.restore();
  }
  circle(c,0,0,r+8,'#765631','#533619',1.5);
  c.shadowColor='transparent';
  circle(c,0,-2,r+5,'#ffdea1','#c8a05d',2);
  circle(c,0,0,r,'#d6b580','#624b2c',4);
  c.clip();
  drawDetail();
  c.restore();
}

const outline='M91 223L241 108 408 123 428 149 655 85 858 130 1154 103 1283 195 1357 319 1622 493 1769 876 1844 1244 1760 1497 1625 1594 1572 1744 1338 1953 956 2018 701 2265 427 2171 248 1884 366 1571 250 1360 86 1123 125 844 80 598Z';

// A tracing of the major bones keeps the same clues available offline if
// the local photo fails to decode.
function drawing(c) {
  c.fillStyle='#dfc699';
  c.fillRect(0,0,1920,2511);
  c.lineJoin='round';
  c.strokeStyle='#815a38';
  c.lineWidth=20;
  c.stroke(new Path2D('M620 1022 Q740 724 893 833 L922 1304 M907 824 L588 835 763 611 599 371 M987 834 L1130 1096 1244 820 M929 1259 L1187 1274 1076 1615 1270 1844 M908 1282 L1019 1501 713 1648 816 1912 M506 1238 Q649 952 709 1073 Q698 1170 506 1238Z'));
  for (const {trace} of clues) c.stroke(new Path2D(trace));
}

function drawSpecimen(c,photo,s) {
  if (photo.naturalWidth) c.drawImage(photo,0,0,1920,2511);
  else drawing(c);
  if (s.trace) {
    c.lineCap='round';
    for (const {trace} of clues) {
      const path=new Path2D(trace);
      c.strokeStyle='#fff8d8';
      c.lineWidth=17;
      c.stroke(path);
      c.lineWidth=10;
      c.strokeStyle='#106554';
      c.stroke(path);
    }
  }
  c.drawImage(s.sand,0,0,1920,2512);
}

export function fossil({s,t,caption,status,note,button,sound,request}) {
  const photo=new Image();
  photo.onload=request;
  photo.src=new URL('../assets/archaeopteryx.jpg',import.meta.url).href;
  s.sand ??= driftLayer();
  s.found ??= new Set();
  s.focus ??= skull;
  s.trace ??= false;
  s.current ??= -1;
  const title=t('始祖鸟化石','Archaeopteryx');
  const guide=note(t('石头能留下羽毛吗？','Can a rock record a feather?'),
    t('大约一亿五千万年前，始祖鸟生活在今天的德国一带。细泥埋住了它的身体，日后形成石灰岩。除了骨骼，岩石里还留下了羽毛的印痕。始祖鸟有带羽毛的翅膀，也有带爪的手指和长长的骨质尾巴。今天的鸟类是恐龙家族中延续至今的一支。',
      'About 150 million years ago, Archaeopteryx lived in what is now Germany. Fine mud buried its body and later formed limestone. The rock preserved feather impressions as well as bones. Its wings had feathers and clawed fingers, and it had a long bony tail. Birds are the surviving branch of the dinosaur family.'),
    t('试着把一片叶子轻轻压进橡皮泥。拿开叶子，还能认出哪些细节？沙土和刷子模拟寻找线索，描线帮助辨认照片里的结构。真正的化石要由专业人员精细清理。',
      'Press a leaf gently into clay and lift it away. Which details remain? The sand and brush simulate a search for clues. The tracings help locate structures in the photograph. Fossil preparation requires specialist care.'));
  const credit=document.createElement('p');
  credit.className='credit';
  function link(url,text) {
    const a=document.createElement('a');
    a.href=url;
    a.textContent=text;
    return a;
  }
  credit.append(link(source,t('柏林始祖鸟化石照片','Berlin Archaeopteryx photograph')),
    ' · Daderot · Wikimedia Commons · ',link('https://creativecommons.org/publicdomain/zero/1.0/','CC0 1.0'));
  guide.append(credit);

  const picks=clues.map((clue,i)=>button(t(...clue.name),()=>{
    reveal(clue);
    focus(i);
    sound('snap');
  }));
  const ink=button(t('描线','Trace'),()=>{
    s.trace=!s.trace;
    sync();
  });
  function sync() {
    const clue=clues[s.current];
    const text=clue ? t(...clue.detail) : s.found.size===3 ?
      t('鸟类是恐龙家族的一支。','Birds belong to the dinosaur family.') :
      t('哪里像今天的鸟？','What looks like a bird?');
    const hint=s.found.size===3 ? t('拖动看细节，点描线对照','Drag to inspect. Try tracing.') :
      t('刷开沙土，找三条线索','Brush the sand for three clues');
    caption(title,hint,t('始祖鸟是一种长着羽毛的恐龙。','Archaeopteryx was a feathered dinosaur. ')+text);
    status(s.found.size+' / 3 · '+text);
    ink.setAttribute('aria-pressed',s.trace);
    picks.forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===s.current);
      b.textContent=(s.found.has(i)?'✓ ':'')+t(...clues[i].name);
    });
  }
  function reveal(clue) {
    s.found.add(clues.indexOf(clue));
    wipe(s.sand,clue,clue,366);
  }
  function focus(i) {
    s.current=i;
    s.focus=clues[i];
    sync();
  }
  sync();

  const slab=new Path2D(outline);
  let layout,prev,lastHit;
  function sweep(x,y) {
    if (!layout) return;
    const b=layout.sample(x,y), a=prev||b;
    const r=Math.max(144,22/layout.scale);
    wipe(s.sand,a,b,r);
    const hits=swept(a,b,r);
    if (!hits.length && s.current!==-1) {
      s.current=-1;
      sync();
    }
    for (const clue of hits) {
      const i=clues.indexOf(clue);
      if (!s.found.has(i)) {
        reveal(clue);
        sound('snap');
        lastHit=i;
      }
      if (i===s.current) continue;
      s.current=i;
      sync();
    }
    s.focus=prev=b;
  }
  function release() {
    prev=null;
    if (lastHit!==undefined) focus(lastHit);
    lastHit=undefined;
  }
  return {
    draw(c,w,h) {
      layout=specimenLayout(w,h);
      const {scale,point,lens,radius,wide}=layout;
      const origin=point({x:0,y:0});
      c.save();
      c.translate(origin.x,origin.y);
      c.scale(scale,scale);
      c.rotate(-Math.PI/2);
      c.shadowColor='#5137114f';
      c.shadowBlur=12;
      c.shadowOffsetY=8;
      c.fillStyle='#765334';
      c.fill(slab);
      c.shadowColor='transparent';
      c.strokeStyle='#8f693f';
      c.lineWidth=22;
      c.stroke(slab);
      c.clip(slab);
      drawSpecimen(c,photo,s);
      c.restore();

      const sampleRadius=wide?215:200;
      const focus={x:clamp(s.focus.x,68+sampleRadius,1855-sampleRadius),
        y:clamp(s.focus.y,76+sampleRadius,2390-sampleRadius)};
      const p=point(focus);
      if (!wide && Math.hypot(p.x-lens.x,p.y-lens.y)<radius+sampleRadius*scale+18)
        lens.y=h-radius-11;
      const a=Math.atan2(lens.y-p.y,lens.x-p.x), r=sampleRadius*scale;
      c.beginPath();
      c.moveTo(p.x+r*Math.cos(a),p.y+r*Math.sin(a));
      c.lineTo(lens.x,lens.y);
      c.lineWidth=1.5;
      c.strokeStyle='#503815';
      c.stroke();
      circle(c,p.x,p.y,r,null,'#fff6d6',4);
      circle(c,p.x,p.y,r,null,'#195b4c',2);
      magnifier(c,lens,radius,wide,()=>{
        c.scale(radius/sampleRadius,radius/sampleRadius);
        c.rotate(-Math.PI/2);
        c.translate(-focus.x,-focus.y);
        drawSpecimen(c,photo,s);
      });
      if (s.found.size<3 && (prev || !s.found.size)) {
        const tip=point(prev||clues[0]);
        if (!prev) tip.x-=27;
        const angle=tip.x>w*.5 ? (tip.y<h*.5 ? 2.48 : -2.48) : (tip.y<h*.5 ? .66 : -.66);
        const size=wide?Math.min(.94,h/360):.55;
        const rest=tip.y<h*.5 ? 2.78 : -2.78;
        brush(c,tip,!prev && wide && tip.x>210*size ? rest : angle,size);
      }
    },
    down:sweep,move:sweep,up:release,cancel:release,
  };
}
