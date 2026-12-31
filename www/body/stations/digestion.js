// Route, peristalsis, saliva, stomach mixing, water and stool
// https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works
// Villi and the route of glucose into capillaries
// https://openstax.org/books/anatomy-and-physiology-2e/pages/23-5-the-small-and-large-intestines
// https://openstax.org/books/anatomy-and-physiology-2e/pages/23-7-chemical-digestion-and-absorption-a-closer-look
// The six intervals are drawing and playback coordinates, not transit times.
const stops = [
  ['口腔','Mouth','牙齿嚼碎米饭，唾液开始分解淀粉','Saliva starts breaking down starch'],
  ['食管','Esophagus','肌肉一段段收紧，把食团推向胃','Muscles push food to the stomach'],
  ['胃','Stomach','胃壁挤压，把食物和胃液混成糊','Muscles mix food with stomach juice'],
  ['小肠','Small intestine','葡萄糖穿过绒毛表面，进入血液','Glucose crosses into the blood'],
  ['大肠','Large intestine','再吸收一些水，便便成形了','More water leaves. Stool forms.'],
  ['直肠','Rectum','便便在这里等着，再从肛门排出','Stool waits here, then exits the anus'],
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,u)=>a+(b-a)*u;

// A single rounded centreline for painting, picking and animating each organ.
// Resample by distance so short turns in the bowel don't slow down playback.
function trace(knots) {
  let prev=knots[0], length=0;
  const points=[[0,...prev]];
  for (let i=1;i<knots.length;i++) {
    const a=knots[i-2]||knots[0], b=knots[i-1], c=knots[i], d=knots[i+1]||c;
    for (let j=1;j<=16;j++) {
      const t=j/16;
      const p=b.map((v,n)=>{
        const m=(c[n]-a[n])/2, k=(d[n]-v)/2;
        return v+m*t+((3-2*t)*(c[n]-v)+(t-2)*m+(t-1)*k)*t*t;
      });
      length+=Math.hypot(p[0]-prev[0],p[1]-prev[1]);
      points.push([length,...p]);
      prev=p;
    }
  }
  let j=1;
  return Array.from({length:Math.ceil(length)+1},(_,i)=>{
    const s=i*length/Math.ceil(length);
    while (j<points.length-1 && points[j][0]<s) j++;
    const [l,x,y]=points[j-1], [end,u,v]=points[j];
    const f=(s-l)/(end-l);
    return [lerp(x,u,f),lerp(y,v,f)];
  });
}
const route=[
  [[81,78],[99,77],[119,79],[130,90]],
  [[130,90],[131,115],[128,148],[132,174],[140,191]],
  [[140,191],[156,202],[163,218],[153,231],[133,231],[116,225]],
  [[116,225],[101,227],[98,241],[108,248],[132,249],[135,268],[161,273],
   [166,288],[138,290],[129,278],[92,277],[84,290],[108,295],[114,309],
   [128,312],[140,304],[163,308],[161,329],[141,331],[127,339],[108,334],
   [99,310],[85,312],[82,328],[63,333]],
  [[63,333],[60,318],[64,287],[61,260],[70,249],[96,257],[130,260],
   [164,256],[186,245],[190,265],[185,294],[187,330],[177,348],[145,352],[125,359]],
  [[125,359],[121,370],[126,385],[125,394]],
].map(trace);

export function mealAt(progress) {
  const p=clamp(progress,0,6), organ=Math.min(Math.floor(p),5), part=p-organ;
  const line=route[organ], index=Math.round(part*(line.length-1));
  return {organ,part,point:line[index]};
}

export function nearestMeal(x,y) {
  let best=Infinity, progress=0;
  route.forEach((line,organ)=>line.forEach(([u,v],index)=>{
    const distance=(u-x)**2+(v-y)**2;
    if (distance<best) {
      best=distance;
      progress=organ+index/(line.length-1);
    }
  }));
  return {progress,distance:Math.sqrt(best)};
}

function paint(c,path,fill,stroke,width=1) {
  const p=typeof path==='string'?new Path2D(path):path;
  if (fill) { c.fillStyle=fill; c.fill(p); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
}
function oval(c,x,y,a,b,fill,stroke,width,angle=0) {
  const path=new Path2D();
  path.ellipse(x,y,a,b,angle,0,Math.PI*2);
  paint(c,path,fill,stroke,width);
}
function line(c,path,color,width=1) { paint(c,path,null,color,width); }
function ridge(c,points,width,color,dx=0,dy=0) {
  const path=new Path2D();
  for (const [x,y] of points) path.lineTo(x+dx,y+dy);
  line(c,path,color,width);
}

function profile(c) {
  // Side profile meeting a front view of the abdomen, as in a teaching plate.
  paint(c,'M33 401Q47 358 37 301C31 273 29 251 31 217L25 264L2 264Q1 213 5 181Q9 147 44 141C77 136 101 124 103 106Q103 99 93 99Q77 100 80 88L76 83L78 79L75 75L78 69Q62 68 70 60Q78 52 77 40C81 -2 153 -9 170 32C183 70 155 74 155 110Q156 130 206 140Q243 145 245 181Q249 213 248 264L225 264L219 217Q222 272 211 302Q205 333 219 401',
    '#e8d8be','#ae8965',1.15);
  paint(c,'M38 398Q52 332 44 297Q28 234 34 196Q24 151 81 141L124 162L169 137Q220 147 218 198L208 295Q199 360 215 398',
    '#f1e6d2');
  paint(c,'M5 264Q-1 159 37 149Q3 190 13 263M233 264Q242 158 207 149Q247 156 245 264','#f2e3cb');
  line(c,'M31 218Q26 195 41 183M219 218Q224 195 209 183M16 164Q27 155 40 153M210 153Q223 155 234 164','#b89670',1);
  paint(c,'M80 40Q82 13 119 7C167 5 173 44 145 67L130 94L107 97L89 95L78 79L80 67L69 64Q82 50 80 40','#f3e7d1');
  line(c,'M82 39Q95 32 105 42M84 47Q92 44 97 47M84 47L93 50M77 68L85 66M106 102Q126 96 138 80M102 106Q117 128 119 146M151 97Q132 130 133 145M51 147Q85 143 112 160M139 160Q165 144 199 147M34 207Q45 220 47 231M216 207Q205 220 203 231','#b89670',1.1);
  oval(c,89,47,1.7,2.1,'#614638');
  line(c,'M86 40Q91 37 102 41M86 47L98 48M73 66L80 66M80 87Q87 87 90 90','#795b41',1.2);
  line(c,'M154 73Q138 82 136 109M86 125Q92 124 95 119M46 150Q68 145 85 151','#dec59d',1.8);
  paint(c,'M136 57Q143 44 151 53Q157 60 146 73Q139 80 137 71M140 61Q147 53 149 59L142 68','#e5c8a5','#b48f69',1);
  paint(c,'M77 77Q84 65 113 71Q132 68 136 85L136 105L125 104Q125 92 114 88L84 86Z','#863a36','#b96551');
  paint(c,'M82 82Q96 75 106 79Q120 76 122 90Q93 87 82 82','#d87c68','#efab90');
  for (let i=0;i<4;i++) oval(c,84+5*i,74-i*.4,2.5,3,'#fff5d9');
  line(c,'M77 75L84 77M78 82L85 82','#b25c52',2.4);
}

// Offset strokes keep the light on the upper left through every bend.
function bowel(c,points,w,large=false) {
  ridge(c,points,w+1.5,'#7e3a32');
  ridge(c,points,w,'#bc6757');
  ridge(c,points,w*.8,'#e89c7b',-.5,-w*.07);
  ridge(c,points,w*.36,'#f6bd97',-w*.11,-w*.17);
  if (!large) return;
  // Rounded sacculations of the colon.
  for (let i=1;i<points.length-1;i+=13) {
    const [x,y]=points[i], [u,v]=points[i+1], a=Math.atan2(v-y,u-x);
    oval(c,x,y,10,12,'#b36555','#883e36',.7,a);
    oval(c,x-.9,y-1.3,9,10,'#d58671',null,0,a);
    oval(c,x-2,y-3,7,7,'#e69c85');
    oval(c,x-4,y-5,4,2,'#f9b9a0',null,0,a+.6);
  }
  ridge(c,points,1.3,'#f5bea090',-2,-1);
}

function stomach(c) {
  paint(c,'M133 184L145 181L150 190C165 172 189 189 185 211C182 239 153 257 131 240Q118 231 111 233L110 219Q124 217 132 222C147 230 132 197 133 184',
    '#b95748','#883831',1.3);
  paint(c,'M138 190Q147 201 154 190C175 175 190 204 175 225Q157 250 133 234Q122 226 111 229L111 222C142 223 147 239 138 190','#e88e70');
  paint(c,'M151 193C168 180 183 195 176 214C177 191 165 188 156 196Q147 202 151 193','#ffc5a0');
  line(c,'M144 195Q151 212 146 223M158 200C163 213 152 234 138 231M168 207Q167 231 145 235M113 224L113 229','#ad4f43',1.2);
  line(c,'M174 220Q168 232 158 235M121 225Q130 228 135 232','#f7ae8c',1.4);
}

function anatomy(c) {
  profile(c);
  bowel(c,route[1],11);
  line(c,'M64 336C54 343 65 358 56 356Q52 354 53 360','#964937',6);
  line(c,'M63 336C53 343 64 357 56 355Q51 354 53 360','#dfa283',3);
  bowel(c,route[5],15);
  bowel(c,route[3],14);
  bowel(c,route[4],19,true);
  stomach(c);
  paint(c,'M43 228Q41 188 83 181Q113 176 151 193C147 207 122 206 105 214C81 231 78 237 54 239Q44 241 43 228',
    '#873e31','#6c352d',1.2);
  paint(c,'M45 222Q46 173 113 185C108 204 61 242 48 231Z','#a9513b');
  paint(c,'M51 210Q57 184 101 186C70 190 69 202 51 210','#c47355');
  line(c,'M110 185Q107 202 98 213','#e39a74',1.2);
  line(c,'M80 226Q80 210 101 218L106 228','#586238',2.8);
  oval(c,79,225,5.1,9,'#828443','#495432',1,.58);
  oval(c,77,222,1.5,4,'#c3b06b',null,0,.5);
}

function grains(c,x,y,scale) {
  for (let i=0;i<15;i++) {
    const a=i*2.4, r=Math.sqrt(i)*5*scale;
    oval(c,x+r*Math.cos(a),y+.58*r*Math.sin(a),6*scale,3.5*scale,
      i%2?'#fff5d6':'#f7e7ba','#c6a574',.65*scale,a*.6);
  }
}

// Each lens is an animated cutaway in a circle of radius 100.
function mouth(c,u) {
  c.fillStyle='#7f3935';
  c.fillRect(-101,-101,202,202);
  const bite=Math.sin(Math.PI*u*3)**2;
  paint(c,'M-110 60C-100 -17 -38 8 0 8Q69 0 107 40L100 115L-100 115Z','#d07064','#f0a483',2);
  for (let i=0;i<50;i++)
    oval(c,Math.sin(i*1.3)*71,18+i%20,2,1,'#ad5348');
  for (const side of [-1,1]) {
    c.save();
    c.scale(1,side);
    if (side===1) c.translate(-4,-bite*26);
    paint(c,'M-114 112L-109 53Q-62 74 0 59Q67 49 112 60L114 132Z','#ce6b5b','#ef9783',3);
    for (let i=0;i<5;i++) {
      c.save();
      c.translate((i-2)*43,26+2*i);
      c.rotate((i-2)*.08);
      paint(c,'M-19 31Q-26 5 -14 0Q-9 -4 -3 1Q4 3 9 -1C21 -4 25 13 18 30Q0 40 -19 31',
        '#dfc7a0','#906447',1.4);
      paint(c,'M-15 28Q-23 6 -12 1Q-8 1 -3 4Q4 6 11 1Q19 3 16 22Q3 37 -15 28','#fff1d2');
      line(c,'M-13 7L-12 20M5 9Q9 6 12 7','#fffcf3',3);
      line(c,'M-20 28Q-1 40 19 27','#ef927e',4);
      c.restore();
    }
    c.restore();
  }
  c.save();
  c.translate(0,-bite*13);
  c.scale(1+u*.3,1-bite*.55);
  for (const branch of [-1,0,1]) grains(c,branch*32,Math.cos(branch*2)*4,1.13-.44*u);
  c.restore();
}

function swallow(c,u) {
  c.fillStyle='#834039';
  c.fillRect(-101,-101,202,202);
  const y=-64+128*u;
  for (const side of [-1,1]) {
    const edge=[];
    c.save();
    c.scale(side,1);
    for (let j=-105;j<=105;j+=2) {
      const x=30-25*Math.exp(-(((j-y+43)/23)**2))+10*Math.exp(-(((j-y)/30)**2));
      edge.push([x,j]);
      if ((j+105)%10===0) {
        line(c,`M${x} ${j}Q69 ${j+13} 108 ${j}`,'#bb6956',17);
        line(c,`M${x} ${j-2}Q69 ${j+10} 108 ${j-2}`,'#ea9677',4);
      }
    }
    ridge(c,edge,20,'#a04c45');
    ridge(c,edge,12,'#e68d74');
    ridge(c,edge,4,'#ffd0a6',-4);
    c.restore();
  }
  grains(c,0,y,1.21);
}

function mixing(c,u) {
  c.save();
  c.scale(2.05,2.05);
  c.translate(-150,-210);
  bowel(c,route[1],11);
  bowel(c,route[3].slice(0,30),12);
  stomach(c);
  const cavity=new Path2D('M144 197Q180 172 178 209C177 238 147 248 126 229Q151 240 144 197');
  paint(c,cavity,'#963c30','#ffc6a1',1.4);
  c.clip(cavity);
  c.translate(155,219);
  c.rotate(.25*Math.sin(u*17));
  paint(c,'M-40 -10Q-29 -17 0 -9T37 -12L39 30H-40Z','#d58f3e','#f3c478',1);
  for (let i=0;i<47;i++) {
    const a=i*1.26+u*13;
    oval(c,Math.sin(a)*(i%21),3+Math.cos(a)*(i%13),2.1-1.25*u,1,
      i%3?'#ffe4ad':'#bc6b2e',null,0,a);
  }
  c.restore();
}

function absorption(c,u,water) {
  c.fillStyle=water?'#a3774a':'#f3dfb4';
  c.fillRect(-101,-101,202,202);
  if (water) {
    // Fragments of fibre stay in the lumen while water crosses the wall.
    for (let j=0;j<66;j++) {
      const x=Math.sin(j*14)*98,y=-106+(j*13)%122+u*7;
      oval(c,x,y,3+j%8,2+j%3,j%2?'#be935d':'#805638',null,0,j*.7);
    }
  }
  const wall=new Path2D('M-120 120V36H120V120Z');
  // Only the small intestine has villi.
  if (!water) for (const x of [-61,0,61]) {
    const y=x===0?-49:-25;
    wall.addPath(new Path2D(`M${x-22} 48V${y+21}a22 22 0 0 1 44 0V48Z`));
  }
  // The silhouettes meet below the capillary loops.
  paint(c,wall,'#e99a7b','#a85944',4);
  c.fillStyle='#e99a7b';
  c.fillRect(-111,39,222,70);
  if (water) for (let x=-110;x<110;x+=11) {
    const cell=new Path2D();
    cell.roundRect(x,35,11,22,5);
    paint(c,cell,'#eeab84','#b86754',1);
    oval(c,x+5,49,2.8,4,'#b45b47');
  }
  for (let i=0;i<2;i++) {
    line(c,`M-110 ${64+i*15}h220`,i?'#634e67':'#9f3540',11);
    line(c,`M-110 ${62+i*15}h220`,i?'#a07883':'#e0655b',3);
  }
  for (const x of [-61,0,61]) {
    const y=x===0?-37:-13;
    if (!water) {
      const loop=`M${x-10} 64V${y+10}a10 10 0 0 1 20 0V79`;
      line(c,loop,'#9f3540',6);
      line(c,loop,'#e68367',1.4);
      for (const k of [-1,1]) for (let j=y+9;j<33;j+=9)
        oval(c,x+k*16.5,j,1.6,2.9,'#bc624b');
    }
    for (let j=0;j<3;j++) {
      const f=(u*1.65+j/3+Math.abs(x)*.002)%1;
      const yp=water?lerp(-83,64,Math.min(1,f/.83)):f<.5?lerp(-83,y+12,f*2):lerp(y+12,64,(f-.5)*2);
      const xp=x-10+Math.max(0,f-.86)*140;
      if (water) {
        c.save();
        c.translate(xp,yp);
        paint(c,'M0 -11Q-14 8 0 8Q14 8 0 -11','#8ad5e0','#306984',1.5);
        oval(c,-2,0,1.7,2.7,'#dcf2f7');
        c.restore();
      } else {
        oval(c,xp,yp,5.3,5.3,'#f9bc27','#814713',1.4);
        oval(c,xp-1.4,yp-1.6,1.8,1.6,'#ffef8d');
      }
    }
  }
}

function rectum(c,u) {
  c.fillStyle='#f5e2be';
  c.fillRect(-101,-101,202,202);
  const opening=Math.sin(Math.PI*clamp((u-.32)/.68,0,1));
  const neck=10+opening*24;
  const channel=`M-35 -120C-31 -65 -74 -41 -48 12Q-${neck} 34 -${neck} 67L-${neck} 95H${neck}V67Q${neck} 34 48 12C74 -41 31 -65 35 -120`;
  for (const [width,color] of [[33,'#834339'],[28,'#c67861'],[14,'#ef9d80']])
    line(c,channel,color,width);
  paint(c,channel,'#8d4236');
  for (const k of [-1,1]) {
    oval(c,k*(neck+14),65,12,24,'#af5744','#973f38',2);
    oval(c,k*(neck+11),63,5,16,'#dc8a68');
  }
  c.clip(new Path2D(channel));
  const offset=Math.max(0,u-.35)*286;
  for (let i=0;i<8;i++) {
    oval(c,Math.sin(i)*8,-62+i*11+offset,26-opening*7,20,'#75442c');
    oval(c,Math.sin(i)*8-2,-63+i*11+offset,23-opening*7,17,'#9f693c');
  }
  for (let i=0;i<60;i++)
    oval(c,Math.sin(i)*13,-73+i*1.5+offset,3,2,i%2?'#bd8750':'#86532e',null,0,i*.4);
}

function layout(w,h) {
  const wide=w>=655 && w/h>1.55;
  const scale=Math.min((h-18)/400,w*(wide?.28:.52)/250);
  const cx=w*(wide?.405:.271), x=cx-125*scale, y=(h-400*scale)/2;
  const lx=w*(wide?.737:.762);
  const r=Math.min(w*(wide?.195:.204),h*(wide?.421:.245));
  const ly=wide?h/2:Math.max(r+6,h*.285);
  const step=wide?Math.min(66,h*.157):Math.min(59,(h-ly-r-8)/3);
  const width=wide?Math.min(192,w*.235):Math.min(w*.207,119);
  const labels=stops.map((_,i)=>({
    x:wide?w*.161:lx+(i%2-.5)*(width+5),
    y:wide?h/2+(i-2.5)*step:ly+r+8+(Math.floor(i/2)+.5)*step,
    width,height:Math.min(46,step-5),
  }));
  return {x,y,scale,lx,ly,r,labels,wide};
}

function lens(c,{lx,ly,r},organ,part) {
  oval(c,lx,ly,r+4,r+4,'#b9965f','#745431');
  oval(c,lx,ly,r+2,r+2,'#66563f','#fbe6b6',1.25);
  c.save();
  c.translate(lx,ly);
  c.scale(r/100,r/100);
  c.beginPath();
  c.arc(0,0,100,0,Math.PI*2);
  c.clip();
  c.fillStyle='#f9e9c8';
  c.fillRect(-101,-101,202,202);
  if (organ===3 || organ===4) absorption(c,part,organ===4);
  else [mouth,swallow,mixing,null,null,rectum][organ](c,part);
  c.restore();
}

function diagram(c,view,{organ,part,point},t) {
  const {x,y,scale,labels,wide,lx,ly}=view;
  c.save();
  c.lineJoin=c.lineCap='round';
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  anatomy(c);
  // Trace the route already travelled. The marker follows contents, which
  // change from a bite of rice to a slurry and finally to what is left.
  for (let i=0;i<=organ;i++) {
    const p=i<organ?route[i]:route[i].slice(0,Math.round(part*(route[i].length-1))+1);
    ridge(c,p,4.4,'#773f2ac9');
    ridge(c,p,2.4,'#ffdb79');
  }
  c.restore();

  const px=x+point[0]*scale, py=y+point[1]*scale;
  const start=labels[organ];
  const path=new Path2D();
  if (wide) {
    path.moveTo(start.x+start.width/2,start.y);
    path.bezierCurveTo(x-5,start.y,x+10,py,px,py);
  }
  path.moveTo(px,py);
  if (!wide && py>ly+view.r) path.lineTo(labels[0].x-labels[0].width/2-7,ly+view.r*.8);
  path.lineTo(lx,ly);
  line(c,path,'#fff6d2',3.25);
  line(c,path,'#715335',1.25);
  const radius=Math.min(15,y+scale*400-py+7);
  oval(c,px,py,radius,radius,'#ffe296','#513c22',1.5);
  oval(c,px,py,radius-3,radius-3,organ<4?'#e6a020':'#966036','#a8631d');
  if (organ<2) grains(c,px,py,.42);
  else if (organ<4) for (let i=0;i<6;i++)
    oval(c,px+Math.cos(i)*5,py+Math.sin(i)*4,2,2,'#ffee9a');
  lens(c,view,organ,part);

  c.textAlign='center';
  c.textBaseline='middle';
  labels.forEach(({x,y,width,height},i)=>{
    const selected=organ===i;
    const path=new Path2D();
    path.roundRect(x-width/2,y-height/2,width,height,height*.36);
    paint(c,path,selected?'#1c594b':'#fcf8ed',selected?'#144233':'#cfbfa3');
    c.fillStyle=selected?'#fffef5':'#443727';
    const full=stops[i][1];
    const en=wide?full:['Mouth','Food pipe','Stomach','Small gut','Large gut','Rectum'][i];
    const label=t(stops[i][0],en);
    const size=Math.min(wide?18:16,t(19,wide?width/10.4:width/5.25));
    c.font='600 '+size+'px "PingFang SC", "Noto Sans CJK SC", "Lucca Han", system-ui, sans-serif';
    c.fillText(label,x,y+1);
  });
  c.restore();
}

export function digestion({s,t,caption,status,note,button,slider,sound}) {
  s.progress??=0;
  s.playing??=false;
  caption(t('米饭去哪儿了','A bite of rice'),t('拖动金色圆点，或点器官名','Drag the gold dot or tap a name'));
  note(t('米饭怎么变成身体能用的糖？','How can rice become sugar?'),
    t('下次吃饭时，留意米饭在嘴里怎样变软。牙齿把米饭磨碎，唾液里的酶开始分解淀粉。吞咽后，食管的肌肉一段接一段收紧，把食团推入胃。胃把食物和胃液混成糊，分批送入小肠。',
      'At dinner, notice how rice softens as you chew. Teeth crush the grains and enzymes in saliva start breaking down starch. After you swallow, waves of muscle contraction push the food down the esophagus. The stomach mixes it with digestive juices and releases small amounts into the small intestine.'),
    t('胰腺和小肠的酶接着把淀粉的分解产物变成葡萄糖。小肠内壁有许多绒毛，能增大吸收面积。黄点代表葡萄糖，穿过绒毛表面的细胞，进入毛细血管。小肠也吸收水，大肠接着吸收一些水。剩下的残渣和细菌等形成粪便，暂存在直肠。金色圆点跟踪食物和残渣的位置。图里的肠道缩短了，每段用时只为方便观察。',
      'Enzymes from the pancreas and small intestine finish breaking starch fragments into glucose. Fingerlike villi add surface area for absorption. Yellow dots show glucose passing through the surface cells into tiny blood vessels. The small intestine absorbs water, and the large intestine absorbs some more. Leftover material and bacteria form stool, held in the rectum. The gold marker follows the contents. The intestines are shortened here and playback time is illustrative.'));
  let view,drag,last=-1;
  const play=button('',()=>{
    if (s.progress>=6) s.progress=0;
    s.playing=!s.playing;
    update();
  },true);
  const range=slider(t('消化旅程','Digestive journey'),0,600,1,s.progress*100,v=>seek(v/100));
  button(t('下一站','Next'),()=>seek((mealAt(s.progress).organ+1)%6+.35));
  function update() {
    const {organ}=mealAt(s.progress);
    const [zh,en,detail,explanation]=stops[organ];
    const label=s.playing?t('暂停','Pause'):s.progress>=6?t('重播','Replay'):t('播放','Play');
    if (play.textContent!==label) play.textContent=label;
    const value=Math.round(s.progress*100);
    if (range.valueAsNumber!==value) range.value=value;
    if (last!==organ) {
      status(t(zh+' · '+detail,explanation));
      range.setAttribute('aria-valuetext',t(zh,en));
      last=organ;
    }
  }
  function seek(p) {
    s.progress=clamp(p,0,6);
    s.playing=false;
    update();
  }
  function pick(x,y) {
    return nearestMeal((x-view.x)/view.scale,(y-view.y)/view.scale);
  }
  update();
  return {
    draw(c,w,h,dt) {
      if (s.playing) {
        s.progress=Math.min(6,s.progress+dt/3.8);
        if (s.progress===6) s.playing=false;
        update();
      }
      view=layout(w,h);
      diagram(c,view,mealAt(s.progress),t);
      return s.playing;
    },
    down(x,y) {
      if (!view) return;
      const {labels,lx,ly,r,scale}=view;
      const i=labels.findIndex(b=>Math.abs(x-b.x)<b.width/2+2 && Math.abs(y-b.y)<b.height/2+2);
      if (i>=0) {
        sound();
        seek(i+.35);
        return;
      }
      if (Math.hypot(x-lx,y-ly)<r) {
        // Scrub a magnified action without having to trace a tiny loop.
        drag={organ:mealAt(s.progress).organ};
        seek(drag.organ+clamp((x-lx+r)/(r*2),0,.999));
        return;
      }
      const {distance,progress}=pick(x,y);
      if (distance*scale<=28) {
        drag={route:true};
        seek(progress);
      }
    },
    move(x,y) {
      if (!drag) return;
      if (drag.route) seek(pick(x,y).progress);
      else seek(drag.organ+clamp((x-view.lx+view.r)/(view.r*2),0,.999));
    },
    up() { drag=null; },
    cancel() { drag=null; },
  };
}
