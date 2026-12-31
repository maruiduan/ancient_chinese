// This illustrated field uses micrometres throughout. The three depths are
// focus-wheel positions in the game, not measured properties of a species.
// Paramecium caudatum, ~200 µm, cilia, oral groove and paired radial vacuoles:
// https://www.eneuro.org/content/8/3/ENEURO.0018-21.2021/tab-figures-data
// https://www.nies.go.jp/chiiki1/protoz/morpho/ciliopho/parameci.htm
// Spirogyra example, 90–110 × 40–50 µm per cell, spiralling chloroplasts:
// https://www.jircas.go.jp/project/aquacult_Thailand/data/spirogyra_sp1.html
// Navicula viridula, 50–70 × 11.2–13.5 µm and 8–9 striae per 10 µm:
// https://diatoms.org/species/navicula_viridula
// https://diatoms.org/what-are-diatoms
const pond = [
  { name:['草履虫','Paramecium'], focus:50, length:200, width:64,
    feature:['一圈纤毛帮它划水','Cilia help it swim'],
    detail:['伸缩泡一鼓一缩，排出多余的水','Pulsing sacs pump out extra water'],
    voice:['草履虫只有一个细胞。看，边缘的小纤毛像一排排小桨，在一起划水。',
      'A paramecium is a single cell. Look along the edge. Rows of tiny hairs called cilia paddle together.'] },
  { name:['水绵','Spirogyra'], focus:80, length:100, width:44,
    feature:['绿色的叶绿体绕成螺旋','Green chloroplasts spiral'],
    detail:['一格就是一个细胞','Each section is a single cell'],
    voice:['水绵的细胞一个接一个，连成长丝。找找看，每一格里都绕着绿色的叶绿体。',
      'Spirogyra cells join end to end in a thread. Can you find the green ribbon of a chloroplast in each cell?'] },
  { name:['舟形藻','Navicula'], focus:20, length:70, width:13,
    feature:['一个细胞，形状像小船','One cell shaped like a little boat'],
    detail:['硅质壳上有一道道细纹','Fine stripes on a silica shell'],
    voice:['这种硅藻叫舟形藻。它的壳像一条小船。放大看看，壳上有一道道细纹。',
      'This diatom is called Navicula. Its shell looks like a little boat. Zoom in to see the fine stripes.'] },
];
const tau=Math.PI*2;
const cell=(kind,x,y,a)=>({kind,x,y,a, ...pond[kind]});
const specimens=[
  cell(0,0,0,-.43), cell(1,-108,-53,-.8), cell(2,63,55,-.61),
  cell(2,-55,87,.23), cell(2,138,-49,1.15), cell(2,-195,39,-.54), cell(2,-220,15,-.52),
  cell(1,211,20,1.06), cell(2,136,133,.64), cell(2,20,-104,-.33),
];
for (const thread of specimens.filter(item=>item.kind===1)) {
  for (let i=-5;i<=5;i++) if (i) {
    const {x,y,length,a}=thread;
    specimens.push(cell(1,x+i*length*Math.cos(a),y+i*length*Math.sin(a),a));
  }
}

export function pixelsPerMicron(w,h,zoom) {
  return Math.min(w*.93,h*1.5)/300*zoom;
}

// Distance to an oriented specimen in slide coordinates. Allow a fingertip
// near the outline to catch the narrow diatom even when it is out of focus.
export function specimenAt(x,y,margin=12) {
  let best, distance=Infinity;
  for (const part of specimens) {
    const {a,length,width}=part, dx=x-part.x, dy=y-part.y;
    const u=Math.abs(dx*Math.cos(a)+dy*Math.sin(a));
    const v=Math.abs(dy*Math.cos(a)-dx*Math.sin(a));
    const d=part.kind===1 ? Math.max(u/(length/2),v/(width/2+margin)) :
      Math.hypot(u/(length/2+margin),v/(width/2+margin));
    if (d<=1 && d<distance) { best=part; distance=d; }
  }
  return best;
}
export function defocus(depth,setting) {
  return Math.min(6,Math.max(0,Math.abs(setting-depth)-5)*.086);
}

function random(seed) {
  return ()=>((seed=seed*16807%2147483647)/2147483647);
}
function paint(c,fill,stroke,width=.6) {
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}
function ellipse(c,x,y,rx,ry,fill,stroke,width,angle=0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,tau);
  paint(c,fill,stroke,width);
}
function line(c,x1,y1,x2,y2,color,width=.6) {
  c.beginPath();
  c.moveTo(x1,y1);
  c.lineTo(x2,y2);
  paint(c,null,color,width);
}

// A rounded front, tapered rear and a shallow oral groove on one side.
function edge(a) {
  const u=Math.cos(a), v=Math.sin(a);
  const dent=v>0 ? 6*Math.exp(-((u+.17)**2)/.06) : 0;
  return [100*u,32*v*(1-.22*u)-dent+4*u*u];
}
function shell(c) {
  c.beginPath();
  for (let i=0;i<240;i++) c.lineTo(...edge(i*tau/240));
  c.closePath();
}
function cilia(c,time) {
  c.beginPath();
  for (let i=0;i<180;i++) {
    const a=i*tau/180,[x,y]=edge(a),[x1,y1]=edge(a+.002);
    const direction=Math.atan2(x-x1,y1-y), wave=Math.sin(i*.48-time*9);
    const length=8+1.3*Math.sin(i*9)+6*Math.cos(a/2)**160;
    const b=direction+.48*wave;
    c.moveTo(x,y);
    c.quadraticCurveTo(x+length*.64*Math.cos(b),y+length*.64*Math.sin(b),
      x+length*Math.cos(b+.25),y+length*Math.sin(b+.25));
  }
  paint(c,null,'#244f52c9',.52);
}
function vacuoles(c,time) {
  for (const [x,y,phase] of [[-61,-6,0],[55,-4,.5]]) {
    const age=(time*.34+phase)%1;
    const r=3+6*Math.min(age/.84,(1-age)/.16);
    for (let j=0;j<8;j++) {
      const a=j*tau/8+.22;
      ellipse(c,x+9*Math.cos(a),y+9*Math.sin(a),7+2*Math.sin(j),1.45,'#d7f6e9','#2d706e',.54,a);
    }
    ellipse(c,x,y,r,r,'#d8f7ee','#36726a',1);
    ellipse(c,x-1,y-r*.4,r*.64,r*.27,'#fffde8');
  }
}
function paramecium(c) {
  const rand=random(57);
  shell(c);
  paint(c,'#a7c9b2','#336664',1.3);
  c.save();
  c.clip();
  // Translucent cortex with many rows of puncta.
  paint(c,null,'#4068698c',12);
  paint(c,null,'#e9ffdbbf',6);
  paint(c,null,'#356264',2);
  for (let i=0;i<750;i++) {
    const x=rand()*198-99,y=rand()*68-34;
    const r=.3+rand()**4*1.7;
    ellipse(c,x,y,r,r*.85,i%3?'#42766866':'#ffffd699');
  }
  for (let i=0;i<130;i++) {
    const [x,y]=edge(tau*i/130);
    ellipse(c,x*.97,y*.9,.87,.79,'#235e58ac','#fffee488',.4);
  }
  for (const [x,y,r] of [[-77,10,7],[-40,-16,5],[-48,15,5],[21,-18,6],[39,9,8],
    [58,13,4],[23,16,5],[78,4,5],[-15,12,4],[1,18,3]]) {
    ellipse(c,x,y,r,r,'#e3e9b8','#497c63',.85);
    for (let i=0;i<12;i++) {
      const a=i*2.4, d=rand()*.64*r;
      ellipse(c,x+d*Math.cos(a),y+d*Math.sin(a),.31*r,.17*r,
        i%2?'#8b8b3fa6':'#876629a6',null,0,a);
    }
  }
  // Macronucleus and adjacent micronucleus, tinted for visibility.
  ellipse(c,-9,-7,23,12,'#647f8a','#364f63',.8,.19);
  ellipse(c,-9,-8,21,10,'#8e9ba6','#ccddcf',.6,.19);
  for (let i=0;i<130;i++) {
    const a=i*2.4, r=Math.sqrt(rand());
    const u=19*r*Math.cos(a);
    ellipse(c,-9+u,-8+u*.18+9*r*Math.sin(a),.88,.71,i%2?'#3249648c':'#c3d9bf99');
  }
  ellipse(c,13,-14,4,4,'#516775','#d1f0dd',1);
  c.beginPath();
  c.moveTo(-97,5);
  c.bezierCurveTo(-73,28,-16,29,4,8);
  c.bezierCurveTo(12,4,15,14,-4,19);
  c.bezierCurveTo(-31,38,-86,38,-97,5);
  paint(c,'#519285b8','#2c756d',.9);
  for (let i=0;i<42;i++) {
    const p=i/42;
    line(c,-83+89*p,12+11*Math.sin(p*3.7),-81+89*p,19+11*Math.sin(p*3.6),'#e3f2d5',.72);
  }
  c.restore();
}

function spirogyra(c) {
  const rand=random(288);
  c.fillStyle='#bdd5a6';
  c.fillRect(-50,-22,100,44);
  for (const side of [-1,1]) {
    line(c,-50,side*21,50,side*21,'#386134',2);
    line(c,-50,side*19,50,side*19,'#f4ffd8',1.3);
    line(c,side*49,-21,side*49,21,'#618654',1.6);
    line(c,side*47,-19,side*47,19,'#dfeabe',1.6);
  }
  // Project a spiralling chloroplast through a transparent cylinder.
  // The portions farther from the viewer appear paler.
  for (const near of [false,true]) {
    if (near) {
      for (let i=0;i<8;i++) line(c,0,0,42*Math.cos(i*.78),18*Math.sin(i*.78),'#74926e',.51);
      ellipse(c,0,0,6.4,5,'#a7b480','#527348',.7);
      ellipse(c,1,0,2.6,2,'#717e54');
    }
    for (let j=0;j<4;j++) {
      if (Boolean(j%2)!==near) continue;
      const mid=-33+22*j, sign=near?1:-1;
      const point=p=>[mid+22*(p-.5),16*sign*Math.cos(p*Math.PI)];
      c.beginPath();
      for (let i=0;i<=36;i++) c.lineTo(...point(i/36));
      paint(c,null,near?'#29552d':'#527f47',8.5);
      paint(c,null,near?'#638c2c':'#91af64',7);
      for (let i=0;i<120;i++) {
        const [x,y]=point(rand());
        ellipse(c,x+rand()*6-3,y+rand()*3-1.5,.83,.61,i%2?'#cce17399':'#295f2588');
      }
      for (let i=1;i<=4;i++) {
        const [x,y]=point(i/5);
        ellipse(c,x,y,2.4,2.4,near?'#2d5f26':'#5f8a49','#d3de81',.6);
        ellipse(c,x-.48,y-.53,1.1,1.1,'#a3c34c');
      }
    }
  }
}
function diatom(c) {
  c.beginPath();
  c.moveTo(-35,0);
  for (const side of [1,-1]) {
    c.bezierCurveTo(-35*side,-2.8*side,-31*side,-2.1*side,-28*side,-3*side);
    c.bezierCurveTo(-11*side,-7.65*side,11*side,-7.65*side,28*side,-3*side);
    c.bezierCurveTo(31*side,-2.1*side,35*side,-2.8*side,35*side,0);
  }
  c.closePath();
  paint(c,'#ffefb3','#704723',.77);
  c.save();
  c.clip();
  for (const side of [-1,1]) {
    ellipse(c,0,4.9*side,29,3.5,'#c3923b','#93571e',.38);
    ellipse(c,-4,5*side,14,1,'#e7b843');
    for (let j=-28;j<=28;j++) {
      const x=j*1.2,y=side*(Math.abs(x)<4?2.8:.75);
      line(c,x,y,x+Math.sin(x*.17)*1.65,side*7,'#754d24',.32);
    }
  }
  for (const side of [-1,1]) line(c,side*.84,0,side*33,0,'#7b502b',.44);
  ellipse(c,0,0,1.02,1.35,'#fffae4','#9e6523',.32);
  c.restore();
}

function debris(c) {
  const rand=random(137);
  for (let i=0;i<940;i++) {
    const x=rand()*1200-600,y=rand()*700-350,r=.45+rand()**6*2.6;
    ellipse(c,x,y,r,r*.7,i%3?'#456a4a42':'#8e773666',null,0,i);
  }
  for (let i=0;i<75;i++) {
    const x=rand()*1200-600,y=rand()*700-350,r=1+rand()**4*9;
    ellipse(c,x,y,r,r,'#feffe929','#4d807268',.58);
    ellipse(c,x-r*.44,y-r*.44,r*.32,r*.15,'#fffef4b8',null,0,-.8);
  }
}

// Render fine detail once. The same cell repeats along each filament.
function artwork(draw,w,h,density=4) {
  const canvas=document.createElement('canvas');
  canvas.width=w*density;
  canvas.height=h*density;
  const c=canvas.getContext('2d');
  c.translate(canvas.width/2,canvas.height/2);
  c.scale(density,density);
  draw(c);
  return {canvas,w,h};
}
function prepare() {
  return {
    page:document.createElement('canvas'),
    layer:document.createElement('canvas'),
    dust:artwork(debris,1200,700,1),
    parts:[artwork(paramecium,204,76),artwork(spirogyra,100,44),artwork(diatom,74,16)],
  };
}

// Cache the slide between gestures. Each depth has its own focal blur.
// Browsers without canvas filters soften a layer by reducing its resolution.
function slide({page,layer,dust,parts},w,h,dpr,scale,s) {
  const width=Math.round(w*dpr),height=Math.round(h*dpr);
  if (page.width!==width || page.height!==height) {
    page.width=width;
    page.height=height;
  }
  const c=page.getContext('2d'), g=layer.getContext('2d');
  c.fillStyle='#dcebe0';
  c.fillRect(0,0,page.width,page.height);
  function world(ctx) {
    ctx.translate(ctx.canvas.width/2,ctx.canvas.height/2);
    ctx.scale(ctx.canvas.width/w*scale,ctx.canvas.height/h*scale);
    ctx.translate(-s.x,-s.y);
  }
  c.save();
  world(c);
  c.drawImage(dust.canvas,-dust.w/2,-dust.h/2,dust.w,dust.h);
  c.restore();
  for (const kind of [1,2,0]) {
    const blur=defocus(pond[kind].focus,s.focus)*scale*dpr;
    const density='filter' in c ? (blur>2 ? .5 : 1) : 1/Math.max(1,blur);
    const lw=Math.ceil(width*density), lh=Math.ceil(height*density);
    if (layer.width!==lw || layer.height!==lh) {
      layer.width=lw;
      layer.height=lh;
    } else g.clearRect(0,0,lw,lh);
    g.save();
    world(g);
    const sprite=parts[kind];
    for (const part of specimens) {
      if (part.kind!==kind || Math.abs(part.x-s.x)>w/scale/2+part.length ||
          Math.abs(part.y-s.y)>h/scale/2+part.length) continue;
      g.save();
      g.translate(part.x,part.y);
      g.rotate(part.a);
      g.drawImage(sprite.canvas,-sprite.w/2,-sprite.h/2,sprite.w,sprite.h);
      if (kind===0 && blur) { cilia(g,0); vacuoles(g,0); }
      g.restore();
    }
    g.restore();
    c.save();
    if (blur && 'filter' in c) c.filter='blur('+blur+'px)';
    c.drawImage(layer,0,0,page.width,page.height);
    c.restore();
  }
}
function frame(c,w,h,scale,s,pad) {
  c.save();
  c.translate(w/2,h-18);
  const x0=-w/2+pad+18, x1=w/2-pad-18;
  const length=scale>2.25?25:50;
  const end=x0+scale*length;
  line(c,x0,0,end,0,'#fff7d9',2);
  for (let i=0;i<=5;i++) {
    const x=x0+(end-x0)*i/5;
    line(c,x,-5,x,i===0||i===5?5:0,'#fff7d9',1.5);
  }
  c.fillStyle='#fffae9';
  c.font='600 13px "PingFang SC", "Noto Sans CJK SC", "Lucca Han", system-ui, sans-serif';
  c.textAlign='left';
  c.textBaseline='middle';
  c.fillText(length+' µm',end+8,0);
  c.textAlign='right';
  c.fillText(s.found.filter(Boolean).length+' / 3',x1,0);
  for (let i=0;i<3;i++) {
    const x=x1-78+i*18;
    ellipse(c,x,0,5,5,s.found[i]?'#f7cf7e':'#283733','#edce8c',1);
    if (s.found[i]) ellipse(c,x-1,-1,1.7,1.7,'#ffeabb');
  }
  c.restore();
}

export function scope({s,t,caption,status,note,button,slider,sound}) {
  s.x??=0; s.y??=0; s.zoom??=1; s.focus??=50;
  s.found??=[false,false,false];
  note(t('一滴水里有几种生命？','Who lives in a drop of water?'),
    t('点一下生物让它居中、对焦，再试试改变滑杆的位置。同一视野里，不同深度的生物会轮流清晰。草履虫是一个细胞，两朵会伸缩的“小花”是排出多余水分的伸缩泡和周围的管道。舟形藻也是一个细胞。水绵却是许多细胞接成的长丝。看得出每一格的边界吗？',
      'Tap a living thing to center and focus it. Try changing the focus slider. Different depths come into view in turn. A paramecium is one cell. The two pulsing stars are contractile vacuoles and their canals, which remove extra water. The boat-shaped diatom is one cell too. Spirogyra is a chain of cells. Can you see the borders?'),
    t('1 毫米等于 1000 微米（µm）。看看尺子，图里这只约 200 微米长的草履虫，几只能排满 1 毫米？用纸画一画。放大时尺子也跟着变，生物本身没变大。画面用插图模拟淡水里的三个例子，颜色、运动和调焦程度都作了简化。',
      'One millimeter is 1,000 micrometers (µm). Our paramecium is about 200 µm long. Draw how many would fit end to end in a millimeter. Watch the scale bar change as you zoom. The living things stay the same size. This illustrated freshwater scene simplifies color, motion and focus.'));
  let art,cacheKey,time=0,drag,cx,cy,scale,previous;
  const zoom=button('',()=>{
    s.zoom=s.zoom===1?2:1;
    sound();
    update();
  });
  const focus=slider(t('调焦','Focus'),0,100,1,s.focus,v=>{
    s.focus=v;
    update();
  });
  button(t('换一个','Next'),()=>{
    const part=specimenAt(s.x,s.y);
    center(specimens[part?(part.kind+1)%3:0]);
  });
  function center(part) {
    s.x=part.x;
    s.y=part.y;
    sound();
    update();
  }
  function update() {
    const part=specimenAt(s.x,s.y);
    let title=t('一滴池水','A pond drop'), message=t('点一下生物，让它移到中间','Tap a living thing to center it');
    if (part) {
      title=t(...part.name);
      if (defocus(part.focus,s.focus)) {
        message=s.focus<part.focus?t('点它，或向右调焦 →','Tap it or focus right →'):t('← 点它，或向左调焦','← Tap it or focus left');
      } else {
        message=t(...(s.zoom===1?part.feature:part.detail));
        if (!s.found[part.kind] && s.found.some(Boolean)) sound('snap');
        s.found[part.kind]=true;
      }
    }
    const key=title+message+s.zoom;
    if (key===previous) return;
    previous=key;
    caption(title,t('点生物调焦，再点放大','Tap to focus, tap again to zoom'),part?t(...part.voice):message);
    status(message);
    zoom.textContent=s.zoom===1?t('放大','Zoom in'):t('缩小','Zoom out');
    focus.setAttribute('aria-valuetext',title+' · '+message);
  }
  update();
  return {
    draw(c,w,h,dt,reduced) {
      const pad=w>550?20:7, top=8;
      const width=w-2*pad, height=h-42;
      cx=w/2; cy=top+height/2;
      scale=pixelsPerMicron(width,height,s.zoom);
      const dpr=Math.min(c.getTransform().a,2);
      const key=[w,h,dpr,s.x,s.y,s.focus,s.zoom].join('/');
      if (cacheKey!==key) {
        art??=prepare();
        slide(art,width,height,dpr,scale,s);
        cacheKey=key;
      }
      if (!reduced) time+=dt;
      c.beginPath();
      c.roundRect(pad-5,top-6,width+10,height+39,16);
      paint(c,'#29413e','#263532',1);
      c.beginPath();
      c.roundRect(pad-1,top-1,width+2,height+2,12);
      paint(c,null,'#c0a375',1.6);
      c.save();
      c.beginPath();
      c.roundRect(pad,top,width,height,11);
      c.clip();
      c.drawImage(art.page,pad,top,width,height);
      const live=!defocus(pond[0].focus,s.focus) &&
        Math.abs(s.x)<width/(2*scale)+115 && Math.abs(s.y)<height/(2*scale)+90;
      if (live) {
        c.save();
        c.translate(cx-s.x*scale,cy-s.y*scale);
        c.scale(scale,scale);
        c.rotate(specimens[0].a);
        cilia(c,time);
        vacuoles(c,time);
        c.restore();
      }
      // The two engraved sight marks stay put as the slide moves.
      for (const sign of [-1,1]) {
        const y=cy+height/2*sign;
        c.beginPath();
        c.moveTo(cx-7,y); c.lineTo(cx,y-sign*10); c.lineTo(cx+7,y);
        paint(c,'#29413e');
      }
      c.restore();
      frame(c,w,h,scale,s,pad);
      return live&&!reduced;
    },
    down(x,y) { if (scale) drag={x,y,startX:s.x,startY:s.y}; },
    move(x,y) {
      if (!drag || Math.hypot(x-drag.x,y-drag.y)<4 && !drag.moved) return;
      drag.moved=true;
      s.x=Math.max(-222,Math.min(222,drag.startX-(x-drag.x)/scale));
      s.y=Math.max(-140,Math.min(140,drag.startY-(y-drag.y)/scale));
      update();
    },
    up(x,y) {
      if (drag && !drag.moved) {
        const part=specimenAt(s.x+(x-cx)/scale,s.y+(y-cy)/scale,Math.max(10,16/scale));
        if (part) {
          if (defocus(part.focus,s.focus)) {
            s.focus=part.focus;
            focus.value=s.focus;
          } else if (Math.hypot(part.x-s.x,part.y-s.y)<12) s.zoom=s.zoom===1?2:1;
          center(part);
        }
      }
      drag=null;
    },
    cancel() { drag=null; },
  };
}
