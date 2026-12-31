// OpenStax Biology 2e, §§8.1–8.3 (gas exchange, splitting water, carbon fixation)
// https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis
// https://openstax.org/books/biology-2e/pages/8-2-the-light-dependent-reactions-of-photosynthesis
// §30.5 (transpiration, xylem and phloem)
// https://openstax.org/books/biology-2e/pages/30-5-transport-of-water-and-solutes-in-plants
// Qualitative steady states. The particles trace routes, not amounts or rates.
export function leafFlows({light, water, co2}) {
  const transpiring=light && water;
  const producing=transpiring && co2;
  return {transpiring, producing};
}

const tau=2*Math.PI;
const waterPath=[[82,310],[113,294],[141,272],[174,268],[186,247],[184,211],
  [181,178],[182,146],[187,120],[210,100],[228,87],[249,65],[267,56],[271,41],[270,15]];
const sugarPath=[[132,81],[151,98],[174,109],[194,128],[189,164],[193,208],
  [195,238],[203,262],[231,275],[260,279],[277,293],[293,320]];

function along(points,f) {
  const u=f*(points.length-1), i=Math.min(Math.floor(u),points.length-2);
  const [x,y]=points[i], [a,b]=points[i+1];
  return [x+(u-i)*(a-x),y+(u-i)*(b-y)];
}

function drawPath(c,path,fill,stroke,width=1) {
  if (typeof path==='string') path=new Path2D(path);
  if (fill) {c.fillStyle=fill; c.fill(path);}
  if (stroke) {c.strokeStyle=stroke; c.lineWidth=width; c.stroke(path);}
}
function line(c,color,width,...points) {
  const path=new Path2D();
  for (const p of points) path.lineTo(...p);
  drawPath(c,path,null,color,width);
}
function disc(c,x,y,r,fill,stroke,width) {
  const path=new Path2D();
  path.arc(x,y,r,0,tau);
  drawPath(c,path,fill,stroke,width);
  return path;
}

// A blade in its own coordinates, from petiole to tip. Grow the secondary
// veins from the central rib and clip finer branches to the serrated edge.
function blade(c,rand,x,y,length,angle,side,young,dry) {
  c.save();
  c.translate(x,y);
  c.scale(side,1);
  c.rotate(angle+(dry ? .73:0));
  c.scale(length/100,length/100);
  const mid=p=>-60*p*(1-p)+p*p*7;
  const edge=(p,k)=>mid(p)+k*Math.sin(Math.PI*p)**.81*(37-19*p+3*k+1.4*Math.sin(67*p+k));
  const top=young?'#95ae4d':'#588343', bottom=young?'#64893b':'#34623d';
  const blade=new Path2D();
  for (let i=0;i<=100;i++) blade.lineTo(i,edge(i/100,-1));
  for (let i=100;i>=0;i--) blade.lineTo(i,edge(i/100,1));
  drawPath(c,blade,bottom,'#355534',1.1);
  c.clip(blade);
  const lit=new Path2D();
  lit.rect(0,-70,100,10);
  for (let i=0;i<=100;i++) lit.lineTo(i,mid(i/100));
  lit.lineTo(100,-70);
  drawPath(c,lit,top);
  for (let i=0;i<170;i++) {
    disc(c,rand()*100,rand()*80-50,.3+rand()*1.6,i%2?'#f3eaa61c':'#112f3618');
  }
  for (const k of [-1,1]) {
    for (let j=0;j<8;j++) {
      const p=.045+j*.108+rand()*.025, q=p+.18*(1-p)+.055;
      const a=mid(p), b=edge(q,k);
      c.save();
      c.translate(p*100,a);
      const dx=(q-p)*100, dy=b-a;
      c.beginPath();
      c.moveTo(0,0);
      c.quadraticCurveTo(dx*.38,dy*.78,dx,dy);
      c.strokeStyle='#f0e9848f';
      c.lineWidth=1.3-.09*j;
      c.stroke();
      for (let i=1;i<5;i++) {
        const f=i/5;
        line(c,'#fcf2a458',.52,[dx*f*(.76+.24*f),dy*f*(1.56-.56*f)],
          [dx*f+(i%2 ? 11:-4),dy*f+9*k]);
      }
      c.restore();
    }
  }
  drawPath(c,'M0 -2 Q50 -29 100 7 Q50 -26 0 2Z','#daea91');
  c.restore();
}

function ground(c,rand,half,wet) {
  const earth=new Path2D();
  const left=190-half, right=190+half;
  for (let x=left;x<right;x+=4) earth.lineTo(x,238+3*Math.sin(x/32)+rand()*5);
  earth.quadraticCurveTo(right+1,310,190+.78*half,335);
  earth.bezierCurveTo(190+.5*half,360,190-.6*half,361,190-.81*half,335);
  earth.quadraticCurveTo(left,309,left,242);
  c.save();
  c.clip(earth);
  drawPath(c,earth,wet?'#815a41':'#b88e61');
  drawPath(c,'M-300 301 Q40 279 130 311 T900 300 V390 H-300Z','#e4b9874d');
  for (let i=0;i<1250;i++) {
    const x=left+rand()*2*half, y=236+rand()*120, r=.3+rand()**4*3.5;
    c.beginPath();
    c.ellipse(x,y,r*1.4,r*.7,rand()*2,0,tau);
    c.fillStyle=i%3?'#3f291d42':'#ffdd9959';
    c.fill();
  }
  drawPath(c,earth,null,'#51362988',6);
  const roots=[
    'M190 236 C190 269 173 279 187 310 Q201 328 189 346',
    'M189 238 Q187 266 162 269 T115 293 Q101 308 84 308',
    'M191 237 Q195 271 228 274 T276 292 Q280 313 294 323',
    'M185 264 Q167 294 148 302 T122 331',
    'M188 289 Q201 300 226 304 T251 338',
    'M183 303 Q161 322 169 343',
    'M195 249 Q211 260 242 257 T301 279',
  ];
  for (const [i,path] of roots.entries()) {
    drawPath(c,path,null,'#46290e70',i<3?7:4);
    drawPath(c,path,null,'#e7c38c',i<3?5:2);
  }
  // Fine laterals fan out from the primary root and the two traced routes.
  for (let i=0;i<58;i++) {
    const sign=i%2?1:-1;
    const [x,y]=sign>0 ? along(sugarPath,.59+rand()*.4) : along(waterPath,rand()*.28);
    const dx=Math.max((80-x)/1.5,sign*(rand()-.4)*60);
    const dy=Math.min(13+rand()*53,335-y+rand()*5);
    const path=new Path2D();
    path.moveTo(x,y);
    path.bezierCurveTo(x+dx*.4,y+dy*.4,x+dx*1.2,y+dy*.4,x+dx,y+dy);
    drawPath(c,path,null,'#f3d19ac9',.6+rand()*.9);
    line(c,'#ffdcab9e',.7,[x+dx*.73,y+dy*.43],[x+dx+sign*9,y+dy*.6],[x+dx*1.5,y+dy*.77]);
  }
  c.restore();
}

function plant(c,w,sx,sy,{light,water}) {
  let seed=119;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  c.translate(w/2-190*sx,0);
  c.scale(sx,sy);
  c.lineJoin=c.lineCap='round';
  ground(c,rand,w*.48/sx,water);
  // Young leaves inside the crown partly hide behind the older ones.
  blade(c,rand,187,130,61,-.9,-1,true,!water);
  blade(c,rand,188,170,62,-.89,1,false,!water);
  const stems=[
    ['M190 239 C190 197 178 181 190 120',14],
    ['M190 120 Q200 77 182 61',8],
    ['M187 166 Q157 149 144 146 M187 177 Q204 147 228 146',6],
    ['M190 120 Q169 104 152 100 M191 120 Q217 89 232 84',7],
    ['M191 84 Q201 57 216 53',4],
  ];
  for (const [path,size] of stems) {
    drawPath(c,path,null,'#395934',size);
    drawPath(c,path,null,'#86a04a',size*.74);
    c.translate(-1,0);
    drawPath(c,path,null,'#cbd778',size*.21);
    c.translate(1,0);
  }
  const leaves=[
    [182,62,60,-1.02,-1,true],[213,54,57,-.72,1,true],
    [229,86,74,-.49,1,false],[154,100,70,-.4,-1,false],
    [146,146,64,.23,-1,false],[225,146,76,-.05,1,false],
    [187,171,53,.39,1,true],
    [185,170,48,.3,-1,true],
  ];
  for (const args of leaves) blade(c,rand,...args,!water);
  if (!light) {
    c.globalCompositeOperation='source-atop';
    c.fillStyle='#19304962';
    c.fillRect(-300,0,1200,360);
  }
}

// A movable sun inside a small horizon. Pulling it below the hills brings night.
function sky(c,x,y,r,elevation) {
  c.save();
  c.translate(x,y);
  c.scale(r/50,r/50);
  const day=elevation>.3;
  c.clip(disc(c,0,0,49,day?'#f9e1a0':'#344e67',day?'#b18035':'#233c54',1.6));
  if (!day) {
    drawPath(c,'M3 -34 A16 16 0 1 0 16 -10 Q-1 -12 3 -34','#f9ebbf');
    for (const [x,y] of [[-32,-19],[-27,-8],[26,-24],[18,-32],[37,-4]]) disc(c,x,y,1.5,'#fff6dd');
  }
  const v=49-elevation*61;
  disc(c,0,v,18,'#e8991a','#ca6e1b',1.3);
  for (let j=0;j<12;j++) {
    const t=j*tau/12, u=Math.cos(t), z=Math.sin(t);
    line(c,'#c27f17',2.2,[u*23,v+z*23],[u*29,v+z*29]);
  }
  drawPath(c,'M-55 4 Q-22 -3 5 20 Q33 2 55 2 V56 H-55Z',day?'#929859':'#213d4d');
  drawPath(c,'M-55 29 Q-19 1 55 29 V56 H-55Z',day?'#657443':'#152f39');
  c.restore();
  const a=x-r-7;
  line(c,'#795422',1.5,[a,y-13],[a,y+13]);
  for (const k of [1,-1]) line(c,'#795422',1.5,[a-3,y+9*k],[a,y+13*k],[a+3,y+9*k]);
}

function drop(c,x,y,r) {
  c.save();
  c.translate(x,y);
  c.scale(r,r);
  drawPath(c,'M0 -1.5 Q.94 -.32 .94 .15 A.94 .94 0 1 1 -.94 .15 Q-.94 -.32 0 -1.5',
    '#248dbd','#f3fdfd',.14);
  drawPath(c,'M-.44 .02 Q-.58 .45 -.19 .59',null,'#daf7fd',.16);
  c.restore();
}
function sugar(c,x,y,r) {
  const path=new Path2D();
  for (let j=0;j<6;j++) path.lineTo(x+r*Math.sin(tau*j/6),y+r*Math.cos(tau*j/6));
  path.closePath();
  drawPath(c,path,'#f5b441','#70410d',1.3);
  disc(c,x-r*.24,y-r*.33,r*.23,'#fff3ae');
}
function molecule(c,x,y,r,carbon) {
  const atom=(u,color)=>{
    disc(c,u,y,r,color,'#5a372980',1);
    disc(c,u-r*.27,y-r*.36,r*.22,'#ffffffa3');
  };
  const spread=r*(carbon?1.67:.79);
  for (const sign of [-1,1]) atom(x+sign*spread,'#bd5540');
  if (carbon) atom(x,'#42413c');
}

function arrow(c,from,to,color,phase) {
  const dx=to[0]-from[0], dy=to[1]-from[1];
  c.save();
  c.translate(...from);
  c.rotate(Math.atan2(dy,dx));
  const len=Math.hypot(dx,dy);
  c.setLineDash([4,6]);
  c.lineDashOffset=-phase*20;
  line(c,color,2.4,[0,0],[len-5,0]);
  c.setLineDash([]);
  line(c,color,2.7,[len-6,-4],[len,0],[len-6,4]);
  c.restore();
}

// Four close-ups along a single route, each at its own magnification.
function detail(c,x,y,r,step,time) {
  c.save();
  c.translate(x,y);
  c.scale(r/50,r/50);
  disc(c,0,0,50,'#fffbee','#805a31',1.5);
  c.clip(disc(c,0,0,46,['#845d42','#b8bd6e','#61813a','#aac069'][step]));
  if (step===0) {
    for (let i=0;i<30;i++) {
      disc(c,38*Math.cos(i*1.8),42*Math.sin(i*1.5),3+i%6,'#b78b5b','#674730');
    }
    drawPath(c,'M-25 -50 L-19 -10 Q-17 -4 23 -10 Q37 -10 33 -5 Q31 -1 -18 5 L-15 50 H-60 V-50Z',
      '#f8dab0','#64432a',2);
    for (let i=0;i<3;i++) drop(c,35-64*((time*.6+i/3)%1),-4+2*i,4.5);
  } else if (step===1) {
    for (const x of [-37,0,37]) {
      c.fillStyle='#8ab4ae';
      c.fillRect(x-13,-50,26,100);
      for (const sign of [-1,1]) line(c,'#58662d',2.5,[x+14*sign,-50],[x+14*sign,50]);
      for (let j=-3;j<4;j++) line(c,'#edd895',4.5,[x-12,j*17+5],[x+12,j*17-5]);
      for (let i=0;i<4;i++) drop(c,x,49-98*((i/4+time*.43)%1),5.5);
    }
  } else if (step===2) {
    c.rotate(.42);
    for (const sign of [-1,1]) {
      for (let i=-1;i<=2;i++) {
        const a=i*24;
        line(c,'#c5d87c',3,[0,a],[sign*34,a-25],[sign*39,a-41]);
        for (let j=1;j<4;j++) {
          line(c,'#c5d87c',1,[sign*8*j,a-6*j],[sign*(11+8*j),a-6*j]);
        }
        const f=(.7*time+.16*i+1)%1;
        disc(c,sign*33*f,a-24*f,2.9,'#368cb6','#d6f2ff');
      }
    }
    line(c,'#e2de87',8,[0,49],[0,-49]);
    for (let i=0;i<4;i++) drop(c,0,49-98*((i/4+time*.43)%1),4.5);
  } else {
    drawPath(c,'M0 -32 Q-20 0 0 32 Q20 0 0 -32','#203922');
    for (const sign of [-1,1]) {
      c.save();
      c.scale(sign,1);
      drawPath(c,'M0 -29 C13 -8 13 8 0 29 C-3 36 9 42 24 23 C42 0 18 -48 2 -35Z',
        '#639340','#395629',2);
      for (let i=-2;i<=2;i++) disc(c,20-i*i*2.3,12*i,3.1,'#294b32');
      c.restore();
    }
    for (let i=0;i<8;i++) {
      const f=(i/8+time*.54)%1;
      disc(c,f*(i%2?-23:25),6-48*f,3.6,'#b0deee','#287191');
    }
  }
  c.restore();
}

export function leaf({s,t,caption,status,note,button,sound}) {
  s.light ??= true;
  s.co2 ??= true;
  s.water ??= true;
  s.trace ??= -1;
  caption(t('叶子怎样造糖？','How leaves make sugar'),t('上下拖太阳，点土壤或叶子','Slide the sun. Tap soil or leaves.'),
    t('根吸水，叶子吸收二氧化碳。叶子用光的能量制造糖，还放出氧气。拖下太阳试试！',
      'Roots take up water. Leaves take in carbon dioxide and use light energy to make sugars, releasing oxygen. Pull the sun down!'));
  note(t('树长大，碳从哪儿来？','Where does the carbon in a tree come from?'),
    t('找一片叶子，顺着叶脉摸到叶柄。水从根进入木质部，沿着茎和叶脉上升。大部分水以水蒸气的形式从叶片的气孔散出，蒸腾产生的拉力帮助水向上走。试着关掉二氧化碳，水还能走吗？',
      'Follow the veins of a leaf back to its stalk. Water enters through roots and travels up the xylem in the stem and veins. Most escapes as water vapor through tiny pores called stomata. This loss pulls more water up. Can you still trace water with carbon dioxide switched off?'),
    t('叶绿体利用光能，用水和二氧化碳合成糖。糖里的碳来自二氧化碳，放出的氧气来自水。图中蓝色标水，金色标新造的糖经韧皮部送往根的一条路线。开关比较的是长期缺少一种条件的情形，夜晚只暂停展示白天的水流。植物昼夜都在呼吸，也能动用存糖。',
      'Chloroplasts use light energy to build sugars from water and carbon dioxide. The carbon comes from carbon dioxide, the released oxygen from water. Blue traces water. Gold traces one phloem route for new sugars to roots. Switches model sustained shortages. The daytime water trace is hidden at night. Plants respire day and night and can use stored sugars.'));

  let time=0,drag,layout,cache,cacheKey;
  const inputs=['light','water','co2'];
  const labels=[t('阳光','Light'),t('水','Water'),t('二氧化碳','CO₂')];
  const buttons=labels.map((text,i)=>button(text,()=>change(inputs[i])));
  const follow=button('',step,true);
  const parts=[t('根毛','Root hair'),t('导管','Xylem'),t('叶脉','Veins'),t('气孔','Stoma')];
  const stages=[
    t('根从土里吸水','Roots take up water from the soil'),
    t('水沿着茎里的导管上升','Water rises through the stem'),
    t('水顺着叶脉流进叶子','Water travels through leaf veins'),
    t('大部分水变成水蒸气，从气孔散出','Most escapes through pores as vapor'),
  ];
  function sync() {
    const {trace}=s;
    const {transpiring,producing}=leafFlows(s);
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',s[inputs[i]]));
    follow.disabled=!transpiring;
    follow.textContent=trace===-1 ? t('追水滴','Trace') : trace===3 ? t('返回','Back') : t('下一步','Next');
    if (trace!==-1) status(stages[trace]);
    else if (producing) status(t('叶子正在造糖，放出氧气','Making sugars and releasing oxygen'));
    else if (!s.light) status(t('天黑了，光合作用停了，呼吸还在继续','No light. Respiration continues.'));
    else if (!s.water) status(t('太干了，叶子蔫了，造不了糖','Too dry to keep making sugars'));
    else status(t('少了二氧化碳，叶子没法继续造糖','No CO₂ to keep making sugars'));
  }
  function change(key) {
    s[key]=!s[key];
    s.trace=-1;
    sync();
  }
  function step() {
    if (!leafFlows(s).transpiring) return;
    s.trace=s.trace===3 ? -1 : s.trace+1;
    sync();
  }
  sync();
  return {
    draw(c,w,h,dt,reduced) {
      const {trace}=s;
      if (!reduced) time+=dt;
      const {producing,transpiring}=leafFlows(s);
      const sx=Math.min(w/380,h/215), sy=h/360;
      const X=x=>w/2+sx*(x-190), Y=y=>y*sy;
      const unit=Math.min(sx,sy), size=Math.max(13,Math.min(w*.039,h*.055,21));
      const x=w*.134,r=Math.min(w*.09,h*.134),y=Y(54);
      layout={w,h,x,y,r};
      c.lineCap=c.lineJoin='round';
      c.font='600 '+size+'px "PingFang SC","Noto Sans CJK SC","Lucca Han",system-ui,sans-serif';
      c.textAlign='center';
      c.textBaseline='middle';
      function label(text,x,y,color='#3b3124') {
        c.fillStyle=color;
        c.fillText(text,x,y);
      }
      if (s.light) {
        for (let i=-1;i<=1;i++) {
          const start=[x+r*.76,y+r*.59*i], end=[X(160),Y(67+31*i)];
          line(c,'#cb932351',1.8,start,end);
          const f=(time*.75+i*.29+1)%1;
          disc(c,start[0]+(end[0]-start[0])*f,start[1]+(end[1]-start[1])*f,2.5,'#c58618');
        }
      }
      // Keep hundreds of minute veins, rootlets and soil grains out of the animation loop.
      const key=[w,h,s.water,s.light,c.canvas.width].join();
      if (cacheKey!==key) {
        cacheKey=key;
        cache ??= document.createElement('canvas');
        cache.width=c.canvas.width;
        cache.height=c.canvas.height;
        const p=cache.getContext('2d');
        p.scale(cache.width/w,cache.height/h);
        plant(p,w,sx,sy,s);
      }
      c.drawImage(cache,0,0,w,h);
      sky(c,x,y,r,drag?.elevation ?? +s.light);
      if (producing && trace===-1) {
        arrow(c,[x+3,Y(151)],[X(109),Y(125)],'#735343',time);
        arrow(c,[X(284),Y(39)],[w-x-size*1.3,Y(44)],'#246e55',time);
      }
      const atom=Math.min(size*.59,11);
      c.save();
      if (!s.co2) c.globalAlpha=.27;
      molecule(c,x,Y(168),atom,true);
      c.restore();
      if (!s.co2) line(c,'#91311a',2.6,[x-atom*2.2,Y(168)+atom*1.5],[x+atom*2.2,Y(168)-atom*1.5]);
      label(labels[2],x,Y(168)+size*1.52);
      if (s.water) {
        drop(c,x,Y(275),size*.81);
        line(c,'#c4e9f7',1.7,[x+size,Y(282)],[X(111),Y(292)]);
      }
      label(s.water ? labels[1] : t('干土','Dry soil'),x,Y(s.water?312:291),s.water?'#fff6e2':'#322014');
      if (producing && trace===-1) {
        molecule(c,w-x,Y(44),atom,false);
        label(t('氧气','Oxygen'),w-x,Y(44)+size*1.52);
        sugar(c,w-x,Y(180),size*.86);
        label(t('糖','Sugar'),w-x,Y(180)+size*1.52);
        line(c,'#976022',1.4,[w-x-size*1.2,Y(185)],[X(238),Y(212)],[X(193),Y(212)]);
        for (let i=0;i<5;i++) {
          const [x,y]=along(sugarPath,(i/5+time*.13)%1);
          sugar(c,X(x),Y(y),5.6*unit);
        }
      }
      if (transpiring && trace===-1) {
        for (let i=0;i<7;i++) {
          const [x,y]=along(waterPath,(i/7+time*.14)%1);
          if (x>=267) disc(c,X(x),Y(y),3.8*unit,'#66adca91','#3981a2');
          else drop(c,X(x),Y(y),4.8*unit);
        }
      }
      if (trace!==-1) {
        const [start,end]=[[0,4],[4,8],[8,12],[12,14]][trace];
        const segment=waterPath.slice(start,end+1).map(([x,y])=>[X(x),Y(y)]);
        const lensX=w*.87,lensY=Y(95),radius=Math.min(w*.102,h*.19);
        const anchor=along(segment,.52);
        c.setLineDash([4,4]);
        line(c,'#624227',1.5,anchor,[lensX,lensY]);
        c.setLineDash([]);
        detail(c,lensX,lensY,radius,trace,time);
        label(parts[trace],lensX,lensY+radius+size);
        line(c,'#fff9e8',7,...segment);
        line(c,'#217da8',4,...segment);
        const [u,v]=along(segment,reduced ? .55 : (time*.53)%1);
        if (trace===3) {
          for (let i=-1;i<=1;i++) disc(c,u+8*i,v+6*(i%2),5,'#b0deee','#287191',1.5);
        } else drop(c,u,v,12*unit);
      }
      return !reduced && s.light;
    },
    down(x,y) {
      if (!layout) return;
      const {x:u,y:v,r,w,h}=layout;
      if (Math.hypot(x-u,y-v)<r+13) drag={y,light:s.light,elevation:+s.light};
      else {
        if (y>h*.65) change('water');
        else if (x<w*.27 && y>h*.32) change('co2');
        else step();
        sound();
      }
    },
    move(x,y) {
      if (!drag) return;
      if (Math.abs(y-drag.y)>5) drag.moved=true;
      drag.elevation=Math.max(0,Math.min(1,+drag.light+(drag.y-y)/(layout.r*1.22)));
      s.light=drag.elevation>.3;
      s.trace=-1;
      sync();
    },
    up(x,y) {
      if (!drag) return;
      if (!drag.moved) s.light=!drag.light;
      drag=null;
      s.trace=-1;
      sound();
      sync();
    },
    cancel() {
      if (drag) s.light=drag.light;
      drag=null;
      sync();
    },
  };
}
