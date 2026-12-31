// Four stages of Danaus plexippus, milkweed host, egg ridges, larval bands,
// hanging chrysalis and visible wing colours just before the adult emerges.
// https://monarchjointventure.org/monarch-biology/life-cycle/
// Rana temporaria, spawn jelly, gills, order of limb emergence and tail resorption.
// https://www.nhm.ac.uk/discover/frogspawn-tadpoles-and-froglets.html
// https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/reptiles-and-amphibians/common-frog/
const stages = {
  butterfly: [
    [['卵','Egg'], ['乳草叶上的卵里，幼虫在长大','A caterpillar grows inside the egg'], egg],
    [['幼虫','Larva'], ['毛毛虫吃乳草，蜕皮长大','It eats milkweed and sheds its skin'], caterpillar],
    [['蛹','Pupa'], ['快出蛹时，能透过蛹壳看见翅膀','Wing colours show through the pupa'], chrysalis],
    [['成虫','Adult'], ['雌蝶在乳草上产卵，新一代开始了','Females lay eggs on milkweed'], monarch],
  ],
  frog: [
    [['蛙卵','Spawn'], ['一团团蛙卵，外面裹着胶状物','Jelly surrounds each egg'], spawn],
    [['蝌蚪','Tadpole'], ['蝌蚪用鳃呼吸，摆尾巴游泳','Gills for breathing, a tail for swimming'], tadpole],
    [['长后腿','Hind legs'], ['先看见后腿，尾巴还很长','Hind legs appear before front legs'], (c,a)=>tadpole(c,a,true)],
    [['幼蛙','Froglet'], ['前腿也露出来了，尾巴慢慢被吸收','Front legs show and the tail shrinks'], (c,a)=>frog(c,a,true)],
    [['成蛙','Adult'], ['成蛙回到水里繁殖，开始新一代','Adults return to water to breed'], frog],
  ],
};

// Each stop is an observation, not a fixed number of days. The same stops
// drive the draggable rail, the keyboard stepper and the time-lapse.
export function stageAt(kind, position) {
  const series=stages[kind];
  const last=series.length-1;
  const index=Math.round(Math.max(0,Math.min(last,position)));
  const [name,fact]=series[index];
  return {index, last, name, fact, next:index===last?0:index+1};
}

function oval(c,x,y,rx,ry,fill,angle=0) {
  c.fillStyle=fill;
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  c.fill();
}
function line(c,d,color,width=1) {
  c.lineWidth=width;
  c.strokeStyle=color;
  c.stroke(new Path2D(d));
}
function shape(c,d,color,edge,width=1) {
  c.fillStyle=color;
  const p=new Path2D(d);
  c.fill(p);
  if (edge) {
    c.lineWidth=width;
    c.strokeStyle=edge;
    c.stroke(p);
  }
  return p;
}
const ink='#292523', cream='#fff7dc';
const wave=a=>Math.sin(a*Math.PI);
const ease=a=>a*a*(3-2*a);

// The two wings overlap. Veins separate the coloured scales and the double
// row of pale marginal spots sits on the dark outer border.
function monarch(c,a) {
  const lift=wave(a);
  c.translate(0,2-6*lift);
  c.rotate(.1*lift);
  for (const side of [-1,1]) {
    c.save();
    const angle=.07+lift*(.66+.5*Math.cos(6*Math.PI*a));
    c.scale(side*Math.cos(angle),1);
    shape(c,'M4 -10 Q113 -29 106 31 Q103 59 87 75 Q81 84 72 86 Q65 93 56 93 Q42 101 34 98 C14 99 9 65 4 -10',ink);
    shape(c,'M8 1 Q79 -23 94 16 Q91 52 68 71 Q39 94 26 78 Q16 62 8 1','#df6d26');
    shape(c,'M11 7 Q79 -18 90 14 Q78 53 39 72 Q21 65 11 7','#f59836');
    line(c,'M13 10 Q27 51 43 45 Q55 42 56 15 M28 43 L32 84 M40 46 L54 81 M50 40 L78 67 M55 30 L91 49 M58 20 L96 27',ink,3.6);
    for (let i=0;i<10;i++) {
      const angle=.17+i*.16;
      for (const r of [1,.87]) {
        oval(c,34+69*r*Math.cos(angle),17+76*r*Math.sin(angle),r===1?1.6:2.2,1.6,cream,angle);
      }
    }
    shape(c,'M3 -17 C40 -70 108 -110 137 -103 C153 -99 136 -57 126 -39 C117 -16 106 2 100 14 Q95 26 79 23 Q44 17 2 7 Z',ink);
    shape(c,'M9 -17 Q51 -69 100 -81 C106 -77 94 -58 86 -52 Q112 -46 86 12 Q61 17 9 2 Z','#d76120');
    shape(c,'M15 -17 Q49 -55 88 -69 L82 -48 Q102 -30 80 5 L60 8 L16 -1','#f28826');
    shape(c,'M12 -13 Q42 -41 61 -49 L72 -38 L54 -24 Q34 -11 12 -13','#ffb03b');
    line(c,'M6 -12 Q31 -19 62 -55 L73 -39 Q54 -16 8 -6 M62 -55 L86 -78 M67 -48 L99 -64 M73 -39 L93 -52 M70 -34 L105 -38 M59 -24 L102 -21 M49 -19 L99 -5 M35 -14 L91 15 M9 -3 L68 16',ink,3.3);
    for (const [x,y,rx,ry] of [[113,-83,5,3],[118,-71,9,3],[112,-57,8,3],[102,-46,5,2.7],[100,-34,3,2.5]]) {
      oval(c,x,y,rx,ry,'#ffe5a2',-.68);
    }
    for (let i=0;i<13;i++) {
      const y=13-i*9.2;
      const x=139-43*Math.pow((12-i)/12,1.35);
      oval(c,x,y,2,2.3,cream,.38);
      if (i<6 || i>9) oval(c,x-6,y-1,1.5,1.8,cream);
    }
    c.restore();
    line(c,`M${side*2} -26 Q${side*10} -49 ${side*29} -62`,ink,1.5);
    oval(c,side*29,-62,4,1.7,ink,side*-.61);
  }
  oval(c,0,22,6,33,ink);
  oval(c,0,-8,8,19,ink);
  oval(c,0,-25,6,6,ink);
  for (const x of [-3.5,3.5]) {
    for (const y of [-27,-18,-12,3,13,20,27,34,41]) oval(c,x,y,1.1,1.5,cream);
  }
}

function milkweed(c) {
  const edge='M-142 3 Q-127 -3 -117 -2 C-92 -51 -10 -75 73 -44 Q106 -29 145 -8 C102 3 22 97 -83 48 Q-116 29 -119 6 L-142 8Z';
  c.save();
  c.clip(shape(c,edge,'#719659','#4d7549',2));
  shape(c,'M-147 9 Q-14 20 152 -11 L120 80 L-118 80Z','#548153');
  for (let i=0;i<13;i++) {
    const x=-109+i*18;
    const y=9-(x+119)**2/3900;
    line(c,`M${x} ${y} q12 -27 55 -71 M${x} ${y} q28 31 61 67`,'#d6e39794',1.7);
    for (let j=1;j<=6;j++) {
      line(c,`M${x-j+19} ${y-j*4} l-17 3 M${x+j*4+10} ${y+j*4+1} l22 1`,'#e7eac233',.8);
    }
  }
  line(c,'M-142 6 Q24 14 139 -8','#d3d994',4);
  line(c,'M-142 8 Q24 16 139 -6','#506840',1.3);
  c.restore();
}

function egg(c,a) {
  c.save();
  c.translate(0,38);
  c.rotate(-.25);
  milkweed(c);
  oval(c,10,-27,48,16,'#284d2e80');
  shape(c,'M-36 -34 C-45 -77 -18 -117 4 -117 C27 -119 48 -63 34 -31 Q-3 -19 -36 -34Z','#e9d9af','#997e51',1.8);
  shape(c,'M-34 -40 C-35 -80 -11 -111 -5 -113 Q15 -118 14 -38 Q-15 -30 -34 -40Z',cream);
  if (a>0) {
    c.save();
    c.globalAlpha*=.89*ease(a);
    oval(c,0,-89,19,22,'#584638');
    oval(c,-5,-101,8,4,'#948268',-.55);
    c.restore();
  }
  for(let i=-4;i<=4;i++) {
    const x=i*8;
    line(c,`M${i} -116 Q${x*1.22} -94 ${x} ${-27-i*i*.37}`,'#b48e5590',2.4);
    line(c,`M${i-1} -116 Q${x*1.22-1} -94 ${x-2} ${-28-i*i*.37}`,'#ffffeda0',1.4);
  }
  for(let i=0;i<8;i++) {
    const x=34-20*(i/8)**2;
    line(c,`M-${x} ${-37-i*10} q${x} 10 ${2*x} 1`,'#c59f5d85',1);
  }
  c.restore();
}

function caterpillar(c,a) {
  c.translate(-1,13);
  c.rotate(-.28);
  c.save();
  c.translate(0,32);
  c.scale(1,.87);
  milkweed(c);
  oval(c,-8,-27,100,10,'#25452e99');
  c.restore();
  // Side view. Three thoracic legs, four mid-abdominal prolegs and a
  // terminal proleg are visible on the near side.
  const crawl=wave(a)*8;
  c.translate(crawl,0);
  for (let i=0;i<13;i++) {
    const x=-107+16*i;
    const y=-16-13*Math.sin(i*Math.PI/13)+wave(a)*4*Math.sin(i*.9-10*a);
    if ([0,3,4,5,6].includes(i)) {
      oval(c,x,y*.46+4,7,17,ink,-.16);
      oval(c,x+1,8,6,6,cream);
      oval(c,x+3,14,7,3,ink);
    }
    if (i>=10) line(c,`M${x} -7 l8 10 l-4 9 l6 1`,ink,4);
    c.save();
    c.translate(x,y);
    const size=.78+.22*Math.sin(i*Math.PI/12);
    c.scale(1,size);
    oval(c,0,0,16,25,ink);
    oval(c,-2,-2,11,23,'#f5e7c8');
    oval(c,1,-1,7,25,ink);
    oval(c,1,-6,3,17,'#efb730');
    oval(c,1,-18,2,2,'#ffe795');
    oval(c,1,15,2,2,cream);
    c.restore();
  }
  line(c,'M-95 -28 Q-102 -47 -123 -57 M-98 -25 Q-122 -33 -130 -44 M77 -35 Q71 -65 104 -92 M83 -35 Q100 -60 131 -70',ink,3.9);
  c.translate(102,-11+9*wave(a)*Math.sin(a*16));
  c.rotate(-.41);
  oval(c,0,0,18,20,ink);
  line(c,'M-9 -16 Q2 -8 -8 12 M-3 -18 Q7 -8 0 3','#eed09c',3.5);
  oval(c,10,7,2.4,2.4,'#f1bb41');
  oval(c,13,12,5,4,'#442f25');
}

function chrysalis(c,a) {
  shape(c,'M-109 -76 Q-2 -108 89 -85 L102 -92 L115 -87 L95 -79 L98 -73 Q43 -86 -2 -80 L-106 -61Z','#866543','#583f2e',1.8);
  line(c,'M-103 -72 Q12 -102 90 -81 M-80 -71 Q-20 -86 38 -82','#cfa770',2);
  oval(c,0,-81,13,4,'#ecddbd');
  line(c,'M0 -80 Q-3 -71 0 -63',ink,6);
  const shell=shape(c,'M-1 -67 C-21 -66 -24 -47 -33 -28 C-47 -5 -44 24 -36 44 Q-27 86 -1 98 Q16 94 32 59 C45 19 48 -10 31 -32 Q20 -68 -1 -67Z','#58a67a','#386344',2);
  shape(c,'M-30 -19 Q-30 -48 -9 -61 Q15 -62 27 -28 Q-17 -9 -30 -19Z','#9ed393');
  shape(c,'M-37 -8 Q6 -1 30 -18 C24 26 2 76 -8 86 Q-37 65 -37 -8Z','#76bd81');
  for (let y=-57;y<-29;y+=9) line(c,`M${y*.34} ${y}q17 9 37 -1`,'#426e50',1.4);
  line(c,'M-33 -16 Q-6 -9 36 -21','#27493d',5);
  line(c,'M-30 -12 Q-6 -5 37 -17','#f3d26d',2.8);
  for (let i=-5;i<=5;i++) oval(c,i*6.5,-16-i*.5-i*i*.16,1.8,1.8,'#fce6a7');
  line(c,'M-37 -6 Q-43 35 -5 85 Q-16 49 -8 4 M-5 85 Q5 35 32 -13','#426d4f',1.6);
  if (a>0) {
    c.save();
    c.clip(shell);
    c.globalAlpha*=.91*ease(a);
    c.fillStyle=ink;
    c.fillRect(-46,-9,92,112);
    shape(c,'M-31 -3 Q-9 0 28 -6 L18 41 L-5 78 Q-35 43 -31 -3','#e58632');
    line(c,'M-22 -5 Q-18 36 -5 71 L0 -5 M-2 28 L21 18 M-2 48 L19 40 M-2 6 L26 1',ink,3);
    for(let i=0;i<6;i++) oval(c,33-i*i,9+i*12,2,3,cream);
    c.restore();
  }
  for (const x of [-21,-11,6,13]) oval(c,x,66-x*x*.012,2.2,2.8,'#fadb76');
  line(c,'M-20 -44 Q-23 -38 -24 -31 M-30 -2 Q-34 19 -28 35','#fffedb94',3);
}

function ripples(c,y) {
  oval(c,0,y,141,28,'#609c9b33');
  oval(c,0,y,112,20,'#72a9a947');
  line(c,`M-112 ${y-14} q-70 18 35 35 M94 ${y+18} q75 -22 12 -28 M-41 ${y+26} q40 7 102 -1`,'#73a09c',1.8);
}

function spawn(c,a) {
  ripples(c,34);
  for (let i=0;i<23;i++) {
    const theta=2.4*i;
    const x=Math.cos(theta)*21*Math.sqrt(i), y=Math.sin(theta)*12*Math.sqrt(i);
    const r=22+4*Math.cos(i*2);
    oval(c,x,y,r,r,'#66978d99');
    oval(c,x-1,y-2,r-2,r-3,'#e5eee5bc');
    c.save();
    c.translate(x,y);
    c.rotate(theta+.18*wave(a));
    oval(c,0,0,8+5*ease(a),8,ink);
    oval(c,2,-3,4,2,'#665441');
    c.restore();
    oval(c,x-9,y-12,6.5,2.2,'#fffef4e6',-.61);
    oval(c,x-15,y-5,1.8,1.8,cream);
  }
}

function spots(c,x,y,w,h,count) {
  for (let i=0;i<count;i++) {
    const r=Math.sqrt((i+.5)/count);
    oval(c,x+w*r*Math.sin(i*2.4),y+h*r*Math.cos(i*2.4),.75+i%4*.4,1.1,'#e8b55c95',i);
  }
}

function eye(c,x,y,r) {
  oval(c,x,y,r+1,r+1,ink);
  oval(c,x,y,r*.85,r*.88,'#c7974e');
  oval(c,x,y-r*.25,r*.63,r*.5,'#f5db80');
  oval(c,x,y,r*.75,r*.34,'#1c1710');
  oval(c,x+r*.17,y-r*.35,r*.21,r*.18,cream);
}

function tadpole(c,a,hind=false) {
  shape(c,'M-137 -28 Q-109 -58 -52 -56 Q-16 -85 18 -73 Q115 -82 138 -12 Q147 24 106 45 Q64 84 -50 76 Q-143 63 -137 -28','#7ab7af33');
  line(c,'M-88 -37 q25 -12 52 -9 M-45 61 q14 5 30 1 M78 42 q24 -7 42 -24 M-88 -31 l16 -4 M-51 65 l12 3','#70a399',1.8);
  for(const [x,y,r] of [[78,-55,6],[89,-65,3],[-71,52,4]]) {
    oval(c,x,y,r,r,'#76b1ad');
    oval(c,x+.4,y+.6,r-1,r-1,'#ecf7ef');
  }
  c.translate(7*Math.sin(2*Math.PI*a),-8*wave(a));
  c.rotate(-.15+.11*Math.sin(4*Math.PI*a));
  const sweep=28*wave(a)*Math.cos(5*Math.PI*a);
  shape(c,`M36 -31 C-16 -69 -55 6 -128 ${-5+sweep} C-102 ${62+sweep} -51 23 35 34 Z`,'#c8b882c5','#8c7957',1.5);
  shape(c,`M45 -26 C-24 -30 -58 26 -128 ${-5+sweep} C-87 ${38+sweep} -23 5 43 27 Z`,'#675537');
  line(c,`M21 -16 Q-59 18 -100 ${6+sweep*.8}`,'#a79160',2.3);
  for (let i=0;i<11;i++) line(c,`M${12-9*i} ${-9+2*i+sweep*i*i*.005} l-5 7 l9 5`,'#3729176b',1.5);
  if (hind) {
    line(c,'M32 5 L20 45 L-3 31 L-25 58','#52442e',12);
    line(c,'M-22 56 l-13 4 M-22 56 l-11 11 M-22 56 l-6 14','#52442e',3);
  }
  oval(c,64,0,58,42,'#4e4029');
  oval(c,67,11,51,31,'#857246');
  oval(c,65,24,39,17,'#c3a267');
  line(c,'M55 33 C34 31 41 11 59 11 C83 11 76 33 60 31 Q47 28 56 22','#765d36',2);
  spots(c,67,-9,50,28,65);
  eye(c,97,-14,7.7);
  line(c,'M104 20 Q108 14 116 13','#493827',2);
  if (hind) {
    c.save();
    c.translate(30,16);
    c.rotate(.15*wave(a)*Math.sin(6*Math.PI*a));
    line(c,'M0 0 Q-19 5 -30 29 L-65 7 L-91 31','#453725',14);
    line(c,'M0 0 Q-19 8 -30 29 L-65 7 L-91 31','#937543',9);
    for (let i=0;i<5;i++) line(c,`M-89 29 l${i*4-23} ${i*5-3}`,'#564729',3.6);
    c.restore();
  }
}

// Rana temporaria has a dark mask behind the eye, barred hind limbs and
// webbing between its long hind toes. A froglet retains a shrinking tail.
function frog(c,a,young=false) {
  ripples(c,67);
  shape(c,'M-101 68 C-130 35 34 19 119 61 Q128 73 77 82 L35 69 L52 87 C-31 96 -97 84 -101 68','#769558','#537547',1.5);
  line(c,'M29 67 L-70 58 M21 69 L-39 85 M31 68 L73 49','#bdd289',1.9);
  const jump=young?0:wave(a);
  c.translate(5+7*jump,8-32*jump);
  const size=young ? .79 : .91;
  c.scale(size,size);
  oval(c,-4,61+35*jump,92-14*jump,10,'#2945235f');
  if (young) {
    c.save();
    c.translate(-66,6);
    c.rotate(.21);
    const tail=1-.52*ease(a);
    c.scale(tail,tail);
    shape(c,'M8 -18 Q-27 -28 -102 7 Q-67 18 -47 15 L0 21Z','#8e774a','#493f26',2);
    line(c,'M-90 6 Q-32 -2 -9 -2','#5e5430',3);
    c.restore();
  }
  // Far leg, forearm and toes.
  line(c,'M43 9 L77 46 L93 57','#695333',16);
  line(c,'M90 55 L116 57 M91 56 L112 63 M89 58 L99 67','#675334',4);
  shape(c,'M-68 27 Q-80 0 -51 -19 Q-32 -43 29 -53 Q27 -74 53 -72 Q76 -76 82 -54 Q121 -35 115 -26 Q108 -5 76 6 Q57 57 -28 49Z','#878847','#4f4a2f',2.4);
  shape(c,'M-52 34 Q-20 36 22 17 Q28 8 60 3 Q89 -4 114 -26 C82 28 11 68 -52 34','#ebd498');
  shape(c,'M-56 11 Q-45 -22 64 -49 Q71 -57 84 -51 L109 -34 Q79 -35 36 -17 L11 2 Q0 8 -15 -9Z','#4d3d29');
  line(c,'M-55 1 Q-3 -39 47 -44','#d6c379',3.2);
  line(c,'M21 -3 Q52 -2 114 -25','#623e25',2.2);
  oval(c,103,-37,3.4,1.6,'#4d3d29');
  oval(c,24,-22,11,10,'#281f1b');
  oval(c,24,-22,9,8,'#775935');
  spots(c,0,-15,50,19,40);
  for(const [x,y,r] of [[-36,-21,7],[-18,-30,6],[4,-36,7],[17,-41,4],[43,-59,6],[7,1,5],[-10,13,7]]) {
    oval(c,x,y,r,r*.64,'#51452b',-.24);
  }
  eye(c,62,-51,16);
  line(c,'M44 -55 Q60 -78 79 -54','#c6b264',3);

  c.save();
  c.translate(-50,19);
  c.rotate(-jump*.26);
  // Folded hind leg and long foot.
  shape(c,'M-14 4 Q12 -11 53 29 Q57 43 27 39 L-42 40 L-20 16Z','#736a37','#483c26',2);
  shape(c,'M-40 38 L-6 44 L39 45 L27 55 L9 58 L-20 57 L-46 50Z','#c0a157','#665631',1.6);
  for(let i=0;i<5;i++) line(c,`M-27 46 l${71-8*i} ${4*i-4}`,'#957341',3.4);
  shape(c,'M-39 46 Q-63 1 -21 -19 Q6 -31 32 -14 Q45 -1 63 26 Q67 39 45 37 Q13 34 -22 1 L-22 40 Q-25 54 -39 46Z','#a2974c','#56482b',2);
  shape(c,'M-16 2 Q-3 -21 26 -13 Q45 3 60 32 Q20 31 -16 2Z','#7e8147');
  line(c,'M-41 13 L-27 12 M-41 27 L-27 26 M10 -12 L-2 4 M32 0 L22 17 M46 12 L41 25','#594828',6);
  spots(c,22,7,23,12,18);
  c.restore();

  c.save();
  c.translate(35,5);
  c.rotate(-jump*.42);
  shape(c,'M-7 -9 Q-18 2 -24 26 Q-25 37 18 51 L24 43 L-1 25 Q18 -12 -7 -9Z','#af9c51','#544729',2);
  line(c,'M-6 -4 Q-24 26 -17 30 L16 48','#d6be73',3);
  for(let i=0;i<4;i++) line(c,`M20 47 q${10+i*2} ${14-6*i} ${7+i*9} ${17-i*5}`,'#7e6538',4.5);
  c.restore();
}

function specimen(c,paint,x,y,size,a) {
  c.save();
  c.translate(x,y);
  c.scale(size/300,size/300);
  paint(c,a);
  c.restore();
}

export function cycles({s,t,caption,status,note,button,sound}) {
  s.kind ??= 'butterfly';
  s.position ??= 3;
  let playing=false, paused=false, elapsed=2, layout, drag;
  const family='"PingFang SC", "Noto Sans CJK SC", "Lucca Han", system-ui, sans-serif';
  const current=()=>stageAt(s.kind,s.position);
  const species=['butterfly','frog'];
  const tabs=species.map((kind,i)=>button(i?t('青蛙','Frog'):t('蝴蝶','Butterfly'),()=>{
    s.kind=kind;
    choose(i?1:3);
    title();
  }));
  const step=button('',()=>choose(current().next));
  const play=button('',()=>{
    if (!playing && !paused) {
      if (s.position===current().last) s.position=0;
      elapsed=0;
    }
    playing=!playing;
    paused=!playing;
    read();
  },true);

  function title() {
    const insect=s.kind==='butterfly';
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',species[i]===s.kind));
    caption(insect?t('帝王蝶的一生','Monarch butterfly'):t('青蛙的一生','Common frog'),
      t('点小图，看每一步的变化','Tap a stage to see the change'),
      insect?t('毛毛虫在哪里变成蝴蝶？点点绿色的蛹，找一找翅膀。','Where does a caterpillar change into a butterfly? Tap the green pupa to look for wings.'):
        t('蝌蚪的后腿和前腿，哪一对先露出来？点下一步，看尾巴怎么变。','Which legs appear first? Tap Next to see what happens to the tail.'));
  }
  function read() {
    const {name,fact,index,last}=current();
    status(t(...fact));
    step.textContent=index===last?t('下一代','Next egg'):t('下一步','Next');
    step.setAttribute('aria-label',t(...name)+' · '+step.textContent);
    play.textContent=playing?t('暂停','Pause'):t('播放','Play');
  }
  function choose(position) {
    playing=paused=false;
    s.position=position;
    elapsed=0;
    read();
  }
  title();
  read();
  note(t('谁会变成蛹？','Which one has a pupa?'),
    t('帝王蝶的幼虫吃乳草，蜕皮长大，最后倒挂着化蛹。蛹里，身体重新组织。快羽化时，隔着蛹壳就能看到橙黑色的翅膀。成蝶访花吸蜜，雌蝶在乳草上产卵。',
      'Monarch caterpillars feed on milkweed and shed their skin as they grow. They hang upside down to pupate. Inside the pupa the body reorganises. Orange and black wings show through shortly before emergence. Adults sip nectar and females lay eggs on milkweed.'),
    t('再看看欧洲林蛙。它没有蛹期。蝌蚪先露出后腿，再露出前腿。尾巴的组织逐渐被身体吸收。试着遮住图名，只看腿和尾巴给它们排队。各阶段单独放大，间距不代表真实时长。',
      'The common frog (Rana temporaria) has no pupal stage. The hind legs appear before the front legs and the body gradually absorbs the tail. Cover the labels and use legs and tails to put the pictures in order. Magnification varies and spacing does not represent duration.'));

  function seek(x) {
    const {left,unit}=layout;
    const pos=Math.max(0,Math.min(current().last,(x-left)/unit));
    if (Math.round(pos)!==current().index) {
      sound();
      choose(pos);
    } else s.position=pos;
  }
  return {
    draw(c,w,h,dt,reduced) {
      const list=stages[s.kind], n=list.length;
      const compact=w<Math.max(610,h*1.85);
      const unit=w/n, left=unit*.5;
      const railY=h-42;
      const mini=Math.min(unit*.81,h*.18);
      const heroH=railY-24-(compact?mini:0);
      layout={left,unit,heroH,compact};
      const before=current().index;
      if (!paused) elapsed+=dt;
      if (playing) {
        s.position=Math.min(n-1,s.position+dt/2.3);
        if (before!==current().index) elapsed=0;
        if (s.position===n-1) playing=false;
        if (!playing || before!==current().index) read();
      }
      const active=current().index;
      const action=reduced?1:Math.min(1,elapsed/1.45);
      c.lineCap='round';
      c.lineJoin='round';
      if (compact) {
        specimen(c,list[active][2],w*.5,heroH*.5,Math.min(w*.93,heroH*1.33),action);
      }
      const green='#1c5948';
      const marker=left+s.position*unit;
      line(c,`M${left} ${railY}H${w-left}`,'#bfb49b',3);
      line(c,`M${left} ${railY}H${marker}`,green,3);
      for (const [i,[name,,paint]] of list.entries()) {
        const x=left+unit*i;
        const selected=active===i;
        const size=compact?mini:Math.min(unit*.98,heroH*1.31);
        const y=compact?heroH+mini*.5:heroH*.5;
        const emphasis=reduced?Number(selected):Math.max(0,1-Math.abs(i-s.position));
        specimen(c,paint,x,y,size*(.81+.19*emphasis),selected?action:0);
        oval(c,x,railY,6,6,i<=s.position?green:'#a29880');
        oval(c,x,railY,3,3,'#fffbed');
        c.textAlign='center';
        c.textBaseline='middle';
        c.fillStyle=selected?green:'#494335';
        c.font=(selected?'700 ':'500 ')+(compact?14:17)+'px '+family;
        c.fillText(t(...name),x,h-12,unit-5);
      }
      oval(c,marker,railY,15,15,'#fdf8e9');
      oval(c,marker,railY,13,13,green);
      line(c,`M${marker-3} ${railY-4} l-4 4 4 4 m6 0 4 -4 -4 -4`,cream,2);
      return playing || (!paused && !reduced && action<1);
    },
    down(x,y) {
      if (!layout) return;
      const hero=layout.compact && y<layout.heroH;
      drag={hero,x,initial:s.position};
      choose(s.position);
      if (!hero) seek(x);
    },
    move(x) {
      if (!drag) return;
      seek(drag.hero?layout.left+drag.initial*layout.unit+x-drag.x:x);
    },
    up() {
      if (drag) s.position=current().index;
      drag=null;
    },
    cancel() {
      if (drag) choose(Math.round(drag.initial));
      drag=null;
    },
  };
}
