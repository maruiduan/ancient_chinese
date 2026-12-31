// NOAA light zones, approximate 1 atmosphere per 10 m and the Challenger Deep (~10,935 m).
// https://oceanservice.noaa.gov/facts/light_travel.html
// https://oceanservice.noaa.gov/facts/pressure.html
// https://oceanservice.noaa.gov/facts/oceandepth.html
// Representative animals, not exclusive ranges. Lanternfish photophores, female
// anglerfish lure, deep swimming octopuses and amphipods recorded on the trench floor.
// https://www.whoi.edu/ocean-learning-hub/ocean-facts/lanternfishes/
// https://www.mbari.org/animal/deep-sea-anglerfish/
// https://ndsf.whoi.edu/seeking-an-abundance-of-abyssal-life/
// https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0042727
const marks=[0,200,1000,4000,6000,10900];
const zones=[
  [['阳光带','Sunlight'],['海龟','Sea turtle'],turtle],
  [['微光带','Twilight'],['灯笼鱼','Lanternfish'],lanternfish],
  [['午夜带 · 无阳光','Midnight · No sunlight'],['黑海魔鬼','Anglerfish'],angler],
  [['深渊带 · 无阳光','Abyssal · No sunlight'],['小飞象章鱼','Dumbo octopus'],octopus],
  [['超深渊带 · 无阳光','Hadal · No sunlight'],['钩虾','Amphipod'],amphipod],
];

// Stretch the shallower layers so even a small finger can explore each one.
// The instrument and automatic dive use equal space/time per zone, the range
// control and pressure readout always use physical metres.
export function profile(metres) {
  const i=zones.findIndex((_,j)=>metres<marks[j+1]);
  const zone=i<0?zones.length-1:i;
  const fraction=(metres-marks[zone])/(marks[zone+1]-marks[zone]);
  return {zone,level:(zone+fraction)/zones.length,atm:Math.round(1+metres/10)};
}
export function depthAt(level) {
  const p=Math.max(0,Math.min(1,level))*zones.length;
  const i=Math.min(Math.floor(p),zones.length-1);
  return Math.round((marks[i]+(marks[i+1]-marks[i])*(p-i))/10)*10;
}

const paths=new Map();
function ink(c,d,fill,stroke,width=1.5) {
  if (!paths.has(d)) paths.set(d,new Path2D(d));
  const path=paths.get(d);
  if (fill) { c.fillStyle=fill; c.fill(path); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(path); }
}
function oval(c,x,y,rx,ry,fill,angle=0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  c.fillStyle=fill;
  c.fill();
}
function label(c,text,x,y,size) {
  c.font='600 '+size+'px "Noto Sans CJK SC","Lucca Han",sans-serif';
  c.textBaseline='middle';
  c.textAlign='center';
  c.lineWidth=4;
  c.strokeStyle='#062d42';
  c.strokeText(text,x,y);
  c.fillStyle='#fffcf1';
  c.fillText(text,x,y);
}

function sub(c,time,on) {
  const dark='#1a3441', steel='#a7c1bd', yellow='#f6b833';
  // Landing runners, ballast tanks and aft thruster in its protective cage.
  ink(c,'M-54 27L-65 50H52L65 43M-20 30V50M32 33L41 49',null,dark,8);
  ink(c,'M-67 48H52L64 42M-54 28L-62 48M31 32L40 47',null,steel,3);
  ink(c,'M-79 -5L-94 -27H-82L-61 -21L-49 -12V15L-75 22L-92 23L-80 7Z',yellow,dark,2);
  ink(c,'M-89 -14H-67V13H-89Z','#235267',dark,2);
  ink(c,'M-101 0H-68',null,steel,5);
  oval(c,-95,0,3,3+18*Math.abs(Math.sin(time*7)),steel,.09);
  ink(c,'M-101 -20H-74M-101 19H-74',null,dark,5);
  ink(c,'M-101 -20H-75M-101 19H-76',null,'#b6c9c4',2);
  ink(c,'M-48 -20L-40 -40H19L41 -23',yellow,dark,3);
  ink(c,'M-34 -39V-51H-9V-39M1 -31V-56M13 -36V-50H21',null,dark,4);
  ink(c,'M-34 -42V-50H-10V-42',null,steel,2);
  oval(c,1,-57,4,4,'#ef553d');
  ink(c,'M-69 -23Q-61 -32 -35 -32H27C83 -32 81 32 33 36H-43Q-74 33 -74 10Z',yellow,dark,3);
  ink(c,'M-71 7Q-26 19 53 8L43 33L-42 34Q-73 31 -71 7','#ce7427');
  ink(c,'M-62 -20Q-55 -27 -26 -27H18',null,'#ffde72',4);
  ink(c,'M-69 6H18V16H-66Z','#fbedd3');
  ink(c,'M-59 7H-43V16H-59Z','#df4a2e');
  for (let j=0;j<5;j++) {
    c.fillStyle=dark;
    c.fillRect(-58+j*6,-13,3.5,11);
  }
  ink(c,'M-17 -21V3M-17 19V29',null,'#985824',1.3);
  // Titanium viewport, retaining bolts, headlight, articulated collector.
  oval(c,32,1,36,35,dark);
  oval(c,32,0,33,33,steel);
  oval(c,32,-2,30,29,'#e3ebe2');
  for (let i=0;i<12;i++) oval(c,32+29*Math.cos(i*Math.PI/6),29*Math.sin(i*Math.PI/6),1.55,1.55,dark);
  oval(c,32,0,25.5,25.5,dark);
  oval(c,32,-1,21,21,'#19556a');
  ink(c,'M14 2Q13 -22 37 -19L23 2ZM26 3L40 -18L46 -15L34 3Z','#73c0c9');
  ink(c,'M59 -10H76V10H59Z',dark,steel,1);
  oval(c,76,0,3.7,10,on?'#fff6be':'#507182');
  ink(c,'M50 25L72 35L83 18M84 18L94 14L99 18M84 19L94 24L99 21',null,dark,6);
  ink(c,'M50 24L72 34L83 17M84 17L94 13L99 17M84 19L94 24L99 21',null,steel,2.8);
  oval(c,72,34,6,6,dark);
  oval(c,72,34,3,3,yellow);
}

function turtle(c,time) {
  ink(c,'M-18 3Q-61 40 -65 25Q-51 3 -28 -12M26 3Q38 22 62 16L46 -2','#38664e','#184d48');
  ink(c,'M-20 7Q-49 4 -56 -3Q-66 -15 -49 -19Q-37 -21 -33 -12L-15 -8M-23 -3L46 4Q31 25 -19 14Z','#dbcd87','#264e44',2);
  ink(c,'M-57 -10Q-56 -21 -41 -17L-27 -6Q-50 -1 -57 -10','#739750');
  ink(c,'M-55 -8Q-54 -6 -48 -7M-40 -12L-36 -11M-32 -8L-30 -6',null,'#384f33');
  oval(c,-49,-12,3.2,3.2,'#172728');
  oval(c,-50,-13,1,1,'white');
  ink(c,'M-31 -3C-19 -39 25 -43 52 3Q24 13 -31 -3Z','#826137','#294737',2.5);
  ink(c,'M-29 -4L-15 -13L-1 -7L16 -11L33 -2L50 1Q28 10 -29 -4','#5b542e');
  ink(c,'M-25 -10Q-5 -39 26 -21L14 -24L4 -20L-12 -21Z','#c7934a');
  ink(c,'M-26 -4L-15 -13L-1 -7L16 -11L33 -2L47 -1M-15 -13L-13 -21M-1 -7L4 -24M16 -11L23 -22M33 -2L36 -11M-30 -3Q9 6 51 3',null,'#d3ad64',1.6);
  c.save();
  c.rotate(.29*Math.sin(time*1.7));
  ink(c,'M-20 2Q-8 -4 -1 11C4 26 15 31 21 41Q-8 38 -20 15Q-24 7 -20 2Z','#69934e','#244939',2);
  ink(c,'M-18 6L-13 10M-12 5L-8 10M-14 16L-8 20M-5 15L-2 20M-5 25L1 29M5 28L9 32',null,'#3c683a',3);
  c.restore();
}
function lanternfish(c,time) {
  ink(c,'M-12 -11L-5 -25L15 -12M2 13L26 23L26 6M34 -5L39 -14L43 -4','#a3c6bf','#284354');
  ink(c,'M-63 0Q-42 -29 11 -14L39 -6L62 -22L56 -1L64 20L39 6Q-50 39 -63 0Z','#41788c','#162f45',2);
  ink(c,'M-60 3Q-32 11 39 1L11 9Q-40 30 -60 3','#a2beb7');
  ink(c,'M-58 2L-40 7M-28 -14Q-20 -4 -28 9M-22 -4L-4 1L-15 5Z',null,'#203746',1.7);
  oval(c,-42,-4,9.5,9.5,'#9dd5c7');
  oval(c,-43,-4,7.8,7.8,'#122937');
  oval(c,-46,-7,2,2,'#f5fff7');
  c.globalAlpha=.91+.09*Math.sin(time*2);
  for (let i=0;i<10;i++) {
    oval(c,-30+7*i,13-i*.82,1.9,1.9,'#77fff7');
    if(i>3) oval(c,-30+7*i,-2,1.4,1.4,'#a4faf3');
  }
}
function angler(c,time) {
  ink(c,'M29 5L40 -17L62 -25L59 0L64 24L37 13ZM5 -13Q26 -39 40 -14L26 3','#293643','#96a9a3');
  ink(c,'M-47 -6C-38 -49 20 -40 34 -1L46 10C17 12 15 49 -34 30Q-45 24 -49 18L-32 7Z','#303949','#9bb4b6',2);
  ink(c,'M-17 28Q13 28 24 8L4 11L-9 11ZM-5 -2Q17 -4 24 9Q9 11 1 5','#65727a');
  ink(c,'M-46 -6L-17 15L-48 18L-39 8Z','#261d26','#c49980',2);
  ink(c,'M-45 -7L-43 6L-40 -3L-36 7L-34 1L-30 10L-30 4 M-46 17L-44 9L-41 17L-36 9L-36 16L-30 10L-30 15','#fff0cf');
  oval(c,-22,-13,6.5,6.5,'#c6ac80');
  oval(c,-23,-13,5,5,'#0d1727');
  oval(c,-25,-15,1.6,1.6,'#ecfff6');
  c.translate(-15,-31);
  c.rotate(.07*Math.sin(time*2));
  ink(c,'M0 0Q-25 -32 -41 7',null,'#9ebcb8',2);
  c.globalAlpha=1;
  oval(c,-41,7,5,5,'#87ffef');
  oval(c,-42,6,3,3,'#e5fffa');
}
function octopus(c,time) {
  for (const sign of [1,-1]) {
    c.save();
    c.scale(sign,1);
    c.translate(20,-16);
    c.rotate(.35*Math.sin(time*2.8));
    ink(c,'M-6 4C19 -36 50 -25 30 -11Q11 9 -6 4Z','#f09771','#f8d1ad');
    ink(c,'M3 1Q14 -10 30 -14',null,'#c56253',2);
    c.restore();
  }
  ink(c,'M-25 5C-39 -53 38 -59 26 4C27 19 43 24 56 32Q35 33 26 39Q6 38 -4 44Q-29 33 -55 35Q-30 18 -25 5Z','#e47a63','#ffd2a1',2);
  ink(c,'M-24 -6C-23 -40 4 -41 16 -28C-8 -31 -12 -14 -24 -6M-8 10Q8 5 15 -3Q7 11 23 33Q4 16 -8 10','#fab481');
  ink(c,'M-19 15L-28 34M-6 17L-5 40M20 11L35 32',null,'#af4e49',2.5);
  oval(c,-16,-2,8,9,'#f9b774');
  oval(c,-17,-2,6,7,'#251c29');
  oval(c,-19,-4,2,2,'#fffcf2');
}
function amphipod(c,time) {
  ink(c,'M-37 -1Q-53 4 -68 31M-36 -5Q-58 -7 -71 16M24 32L8 36L-4 25L2 41L17 45Z',null,'#f8d9b4',1.7);
  for (let i=0;i<7;i++) {
    c.save();
    c.translate(-33+i*9,0);
    c.rotate(-.45+i*.17+.18*Math.sin(i+time*3));
    ink(c,'M0 -4L0 11L-6 18L4 28L3 31',null,'#eccbad',2.5);
    c.restore();
  }
  ink(c,'M-45 -5C-33 -44 32 -42 46 -7Q59 29 14 42C33 23 31 0 8 9Q-20 16 -45 -5Z','#ebc6a6','#fcf1d7',2);
  ink(c,'M-42 -5C-17 -31 39 -35 40 16Q24 -9 5 3Q-19 7 -42 -5','#bd8c77');
  ink(c,'M-31 -22L-23 5M-20 -27L-14 9M-8 -29L-5 9M5 -31L4 9M19 -28L13 7M32 -22L22 8M42 -12L27 12M48 1L28 18M45 16L28 23M37 28L25 29',null,'#fff4d7',1.6);
}

// Cross-section ruler. The gold index tracks the camera as it follows the craft.
function gauge(c,x,h,level,tail,y) {
  c.fillStyle='#0e3446';
  c.fillRect(0,0,x-4,h);
  c.textAlign='right';
  c.textBaseline='middle';
  c.font='600 '+(x<80?13:15)+'px system-ui,sans-serif';
  const step=(h-42)/zones.length;
  for (let i=0;i<marks.length;i++) {
    const y=21+i*step;
    if (i<zones.length) {
      c.fillStyle=['#78d5ce','#418ea9','#2f5b85','#243f60','#15243a'][i];
      c.fillRect(x-15,y,11,step);
    }
    c.fillStyle='#edfaf4';
    c.fillText(marks[i]+(i?'':' m'),x-22,y);
    c.fillRect(x-17,y-1,13,2);
  }
  c.save();
  const index=21+level*(h-42);
  c.strokeStyle='#ffd776';
  c.lineWidth=1.6;
  c.setLineDash([3,4]);
  c.beginPath();
  c.moveTo(x+7,index);
  c.bezierCurveTo(tail,index,x+7,y,tail,y);
  c.stroke();
  c.setLineDash([]);
  c.translate(x-5,index);
  ink(c,'M-12 -4H1L11 0L1 4H-12Z','#ffcb48','#412c16',1.3);
  c.restore();
}

function water(c,w,h,zone,level,time,on) {
  const daylight=Math.max(0,1-level/.4);
  c.fillStyle='#071c2b';
  c.fillRect(0,0,w,h);
  if (daylight) {
    c.globalAlpha=daylight;
    c.fillStyle='#278699';
    c.fillRect(0,0,w,h);
    c.save();
    c.scale(w/1000,h/300);
    c.translate(Math.sin(time*.31)*8,0);
    ink(c,'M130 0H280L84 300H0ZM304 0H352L183 300H129ZM461 0H665L495 300H250ZM718 0H789L637 300H560ZM804 0H967L842 300H660Z','#8de2d333');
    ink(c,'M-12 0H1020V14Q880 7 750 18Q580 26 530 17T292 18T-12 14Z','#9ae7d433');
    c.restore();
    for (let i=0;i<35;i++) oval(c,(i*137.51)%w,5+(i*3.16)%28,5+(i%6)*3,1.2,'#a2e6df60');
    for (let i=0;i<19;i++) {
      c.save();
      const x=w*(.27+.6*(i*1.618%1))-.04*w*Math.sin(.25*time);
      c.translate(x,h*(.72+Math.sin(i*17+time*.21)*.12)+i);
      const s=Math.min(1.5,w/520)*(.65+.13*(i%5));
      c.scale(s,s);
      ink(c,'M-18 0Q-9 -6 6 -2L14 -6L12 0L14 6L6 2Q-11 6 -18 0','#0c405c85');
      c.restore();
    }
    c.globalAlpha=1;
  }
  // A receding shelf near the surface, steep walls below and a silty trench floor.
  c.save();
  c.scale(w/1000,h/300);
  c.translate(0,zone===0 ? -level*165 : (1-level)*102);
  c.globalAlpha=zone===0 ? .6 : on ? .66 : .08;
  ink(c,'M0 199L113 184L214 230L300 222L386 267L574 255L665 266L786 215L821 223L893 167L919 178L982 138L1000 130V500H0Z','#153e51');
  ink(c,'M0 256L166 213L304 271L393 266L550 287L723 276L824 249L892 201L949 194L966 144L1000 128V480H0Z','#132e3a');
  ink(c,'M796 278L852 246L900 229L978 211L973 171L1000 140V348H0V274L175 241L249 265L370 271L477 284Z',zone===0?'#164552':'#34515b');
  ink(c,'M90 285L283 279L480 294L784 282L918 259L1000 252V450H0Z','#223d46');
  c.restore();
  // Suspended particles move up relative to a descending camera.
  c.globalAlpha=on ? .52 : daylight*.36;
  for (let i=1;i<=w*.16;i++) {
    const x=w*(i*.754877%1)+4*Math.sin(i+time*.55);
    const y=h*((10+i*.56984+time*.02-level*(3+i%4))%1);
    oval(c,x,y,.65+i%4*.26,.68+i%3*.28,'#e3f3df');
  }
  c.globalAlpha=1;
}

function dive({$,showText,t,sound,announce}) {
  const slider=$('#depths-range'), play=$('#depths-dive'), lamp=$('#depths-lamp');
  let level,clock,on,direction,playing,height,rail,subX,subY,size;
  function light() {
    on=!on;
    sound('clink');
    lamp.setAttribute('aria-pressed',on);
  }
  lamp.onclick=light;
  play.onclick=()=>{
    sound('water');
    playing=!playing;
  };
  slider.oninput=()=>{
    playing=false;
    level=profile(+slider.value).level;
    if (level===1 || level===0) direction=level?-1:1;
  };
  function report() {
    const metres=depthAt(level);
    const {zone,atm}=profile(metres);
    announce(t(...zones[zone][0])+' · '+metres+' m · ≈'+atm+' atm · '+t(...zones[zone][1]));
  }
  slider.onchange=report;
  return {
    reset() {
      clock=0;
      level=profile(40).level;
      on=true;
      lamp.setAttribute('aria-pressed',on);
      playing=false;
      direction=1;
    },
    moving:reduced=>playing || !reduced,
    grab(x,y) {
      const start=level;
      const scale=x<rail+10;
      const craft=Math.abs(x-subX)<110*size && Math.abs(y-subY)<65*size;
      const read=pos=>Math.min(1,Math.max(0,(pos-21)/(height-42)));
      if (scale) level=read(y);
      playing=false;
      return {
        move(_,pos) {
          level=scale?read(pos):Math.min(1,Math.max(0,start+(pos-y)/(height*.36)));
        },
        tap(_,pos) {
          if (craft) light();
          else { level=read(pos); sound('water'); }
        },
        end(cancelled) {
          if (level===1 || level===0) direction=level?-1:1;
          if (!cancelled) report();
        },
      };
    },
    draw(c,w,h,dt,reduced) {
      if (!reduced) clock+=dt;
      if (playing) {
        level=Math.max(0,Math.min(1,level+direction*dt/20));
        if (level===0 || level===1) {
          playing=false;
          direction=-direction;
          report();
        }
      }
      const metres=depthAt(level);
      const {zone,atm}=profile(metres);
      const [name,animal,illustrate]=zones[zone];
      if (+slider.value!==metres) slider.value=metres;
      const description=metres+' m · '+t(...name)+' · '+t(...animal);
      if (slider.getAttribute('aria-valuetext')!==description) slider.setAttribute('aria-valuetext',description);
      showText('#depths-depth',metres+' m');
      showText('#depths-pressure','≈'+atm+' atm');
      showText('#depths-dive',playing?t('暂停','Pause'):direction===1?t('下潜','Dive'):t('上浮','Rise'));
      showText('#depths-lamp',on?t('关灯','Light off'):t('开灯','Light on'));

      height=h;
      const wide=w>650;
      rail=wide?90:70;
      const space=w-rail;
      size=Math.min(space*.0021,h*.0048);
      subX=rail+space*.26;
      subY=h*(.31+.36*level);
      const animalSize=Math.min(space*.00255,h*.0039);
      const ax=rail+space*.74, ay=subY+Math.sin(clock*1.53)*3;
      c.beginPath();
      c.roundRect(3,2,w-6,h-4,12);
      c.clip();
      water(c,w,h,zone,level,clock,on);
      gauge(c,rail,h,level,subX-size*101,subY);
      if (on) {
        const origin=subX+size*75;
        const spread=animalSize*73;
        c.fillStyle=zone===0?'#fff7c144':'#bddcc343';
        c.beginPath();
        c.moveTo(origin,subY-8*size);
        c.lineTo(ax,subY-spread);
        c.ellipse(ax,subY,spread,spread,-Math.PI/2,0,Math.PI);
        c.lineTo(origin,subY+8*size);
        c.fill();
      }
      c.save();
      c.translate(subX,subY);
      c.scale(size,size);
      sub(c,clock,on);
      c.restore();
      if (!playing) {
        c.save();
        const down=level<.5;
        c.translate(subX,subY+(down?1:-1)*(size*60+11));
        c.scale(1,down?1:-1);
        ink(c,'M-9 -5L0 1L9 -5 M-9 3L0 9L9 3',null,'#fdf1c4',3);
        c.restore();
      }
      c.save();
      c.translate(ax,ay);
      c.scale(animalSize,animalSize);
      c.globalAlpha=on||zone===0 ? 1 : zone===1 ? .32 : 0;
      illustrate(c,clock);
      c.restore();
      const hidden=!on && zone>2;
      label(c,hidden?t('开灯看看','Light on?'):t(...animal),ax,subY+animalSize*51+16,wide?17:13);
      label(c,t(...name),rail+space*.5,25,wide?21:16);
    },
  };
}

export const exhibit={
  id:'depths',title:['深海探险','Deep sea'],flat:true,
  hint:['往下拖潜水器，试试关灯。','Drag down. Try lights off.'],
  readings:`<span><span data-en="Depth">深度</span><b id="depths-depth"></b></span>
    <span class="warm"><span data-en="Pressure">压强</span><b id="depths-pressure"></b></span>`,
  controls:`<button class="green" id="depths-dive"></button>
    <label><span data-en="Depth">深度</span><input id="depths-range" type="range" min="0" max="10900" step="10"></label>
    <button id="depths-lamp"></button>`,
  guide:[
    '试试在微光带和午夜带关灯。灯笼鱼身上的小光点和“黑海魔鬼”头顶的钓饵还亮着！阳光到约 200 米就很弱了，到约 1000 米几乎消失。海面压强约为 1 个大气压（atm），往下每 10 米约增加 1 个。试着潜到 10900 米，接近马里亚纳海沟最深处。左边的尺把每一带拉成同样长，动物是放大看的代表，实际活动范围会跨带。',
    'Turn off the light in the twilight and midnight zones. Look for the lights on a lanternfish and the lure of a female anglerfish. Sunlight is faint by about 200 m and virtually gone by 1,000 m. Start with one atmosphere (atm) at the surface and add roughly one for every 10 m. Dive to 10,900 m, close to the deepest part of the Mariana Trench. The ruler gives each zone equal space. Animals are enlarged examples and can range across zones.',
  ],
  build:dive,
};
