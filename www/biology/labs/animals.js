// Everyday group names. Birds also belong to the wider reptile branch.
// https://australian.museum/learn/dinosaurs/
// NOAA, bottlenose dolphin, nursing, blowhole and flukes:
// https://www.fisheries.noaa.gov/species/common-bottlenose-dolphin
// https://oceanservice.noaa.gov/facts/dolphin.html
// https://seaworld.org/animals/all-about/bottlenose-dolphin/characteristics/
// Monterey Bay Aquarium and NOAA, Pacific bluefin gills, fins and coloration:
// https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/pacific-bluefin-tuna
// https://www.fisheries.noaa.gov/species/pacific-bluefin-tuna
// https://utmsi.utexas.edu/science-and-the-sea/radio-program/how-fish-swim/
// Australian Antarctic Program, swimming, feathers and insulation:
// https://www.antarctica.gov.au/about-antarctica/animals/penguins/
// https://www.antarctica.gov.au/about-antarctica/animals/penguins/emperor-penguin/
// NOAA and SeaWorld, green turtle shell, respiration, laying and flippers:
// https://www.fisheries.noaa.gov/species/green-turtle
// https://seaworld.org/animals/all-about/sea-turtles/characteristics/

const groups = {
  fish:['鱼类','Fish'], mammal:['哺乳类','Mammal'], bird:['鸟类','Bird'], reptile:['爬行类','Reptile'],
};

// The coordinates on each illustration are the centres of the three close-ups.
export const swimmers = [
  {
    name:['瓶鼻海豚','Bottlenose dolphin'], draw:dolphin, group:'mammal', choices:['fish','mammal','reptile'],
    clues:[
      [95,80,['呼吸孔','Blowhole'],['露出头顶的呼吸孔，用肺吸气','It surfaces to breathe air with lungs']],
      [309,198,['小海豚','Calf'],['小海豚喝妈妈的奶长大','A calf drinks milk from its mother']],
      [476,130,['尾鳍','Flukes'],['尾鳍上下拍，推着身体向前游','Its tail beats up and down to swim']],
    ],
    key:1, result:['海豚妈妈给宝宝喂奶','Mothers feed their young milk'],
  },
  {
    name:['帝企鹅','Emperor penguin'], draw:penguin, group:'bird', choices:['mammal','fish','bird'],
    clues:[
      [232,170,['翅膀','Wing'],['翅膀像桨，在水里划水','Its wings act like paddles underwater']],
      [331,80,['羽毛','Feathers'],['一层层短羽毛，能防水又保暖','Feathers trap heat and shed water']],
      [481,135,['脚蹼','Webbed feet'],['脚和尾巴像船舵，帮它转弯','Its feet and tail help it steer']],
    ],
    key:1, result:['帝企鹅有羽毛，会游不会飞','It has feathers, yet cannot fly'],
  },
  {
    name:['太平洋蓝鳍金枪鱼','Pacific bluefin'], draw:tuna, group:'fish', choices:['fish','bird','mammal'],
    clues:[
      [398,101,['小鳍','Finlets'],['尾巴前有一排排黄色小鳍','Yellow finlets line the base of its tail']],
      [123,127,['鳃盖','Gill cover'],['水流过鳃，鳃从水中吸收氧气','Gills take oxygen from water']],
      [486,118,['尾鳍','Tail fin'],['新月形的尾鳍左右摆，游得快','A crescent tail sweeps from side to side']],
    ],
    key:1, result:['金枪鱼用鳃从水中吸收氧气','Tuna take oxygen from water with gills'],
  },
  {
    name:['绿海龟','Green sea turtle'], draw:turtle, group:'reptile', choices:['mammal','reptile','fish'],
    clues:[
      [190,182,['前肢','Front flipper'],['前肢像长桨，拍水游向前','Its front flippers push it forward']],
      [352,80,['背甲','Shell'],['背上有硬甲，妈妈上岸产卵','A hard shell and eggs laid on land']],
      [45,105,['鼻孔','Nostrils'],['探出水面，像我们一样用肺呼吸','It breathes air with lungs like us']],
    ],
    key:1, result:['绿海龟身披硬甲，上岸产卵','It wears a shell and lays eggs on land'],
  },
];

const tau=Math.PI*2;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));

function shape(c,d,fill,stroke,width=1) {
  const path=new Path2D(d);
  if (fill) { c.fillStyle=fill; c.fill(path); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(path); }
  return path;
}
function oval(c,x,y,w,h,color,angle=0) {
  c.beginPath();
  c.ellipse(x,y,w,h,angle,0,tau);
  c.fillStyle=color;
  c.fill();
}
function shade(c,y,h,...colors) {
  const gradient=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color));
  return gradient;
}
function eye(c,x,y,r,iris) {
  oval(c,x,y,r*1.25,r*1.08,'#0c1d27');
  oval(c,x,y,r,r,iris);
  oval(c,x-.08*r,y,r*.8,r*.83,'#061317');
  oval(c,x-.35*r,y-.42*r,r*.21,r*.17,'#ffffec');
  oval(c,x+.49*r,y+.36*r,r*.09,r*.1,'#b2d6d8');
}

// Displace the tail stock and flukes together. A smaller calf follows in the
// slipstream, its position below the adult distinct from the adult's flippers.
function dolphin(c,time,calf=false) {
  const beat=Math.sin(time*3.2), dy=18*beat;
  const dark='#2d4859';
  const fin=shade(c,16,82,'#273e53','#5c7586','#859ea4');
  shape(c,'M198 78 C250 64 241 15 316 10 Q287 53 347 85Z',fin,dark);
  shape(c,'M220 69 Q249 58 264 34 Q280 18 303 14 Q270 29 265 51 Q260 63 295 74Z','#a9bfc64a');
  shape(c,'M128 133 Q127 170 178 196 Q160 168 177 140Z',dark);
  c.save();
  c.translate(468,129+dy);
  c.rotate(beat*.12);
  shape(c,'M-25 7 Q-17 -28 69 -33 Q44 -20 34 -6 L28 -4 Q62 5 81 26 Q4 32 -25 7Z',
    shade(c,-44,70,'#3a5266','#7f959e','#365365'),dark);
  shape(c,'M-17 3 Q1 -19 52 -29 Q13 -7 30 -6 Q2 -4 7 10Z','#bfd1d251');
  c.restore();

  const body=shape(c,`M15 112 Q29 109 41 108 Q48 84 84 81
    C134 74 139 56 208 56 C327 53 397 ${111+dy} 471 ${120+dy}
    Q485 ${128+dy} 474 ${138+dy} C400 ${126+dy} 340 154 251 161
    C156 170 78 153 51 134 Q36 129 15 126 Q5 125 11 120 Q6 115 15 112Z`,
    shade(c,56,107,'#3c576d','#7896a8','#819cac','#a6b7b9','#dae2d9','#b6c8c8'),dark);
  c.save();
  c.clip(body);
  shape(c,'M2 118 C25 126 52 111 75 122 Q116 118 171 135 Q290 155 435 122 L463 178 H8Z','#fbf5e24f');
  shape(c,`M14 105 Q35 126 70 111 C165 74 192 131 350 113 Q435 ${151+dy} 500 ${127+dy} L500 25 H14Z`,'#34516d44');
  shape(c,'M49 102 C75 71 187 61 239 65 Q166 63 119 81 Q62 88 49 102Z','#cfe0dc95');
  shape(c,'M126 87 Q185 65 219 70 Q182 72 126 87Z','#cbe0e366');
  shape(c,'M109 153 C214 173 357 126 442 130 Q264 168 109 153Z','#64778250');
  shape(c,'M79 118 Q95 112 174 128 Q139 134 79 118Z','#4c637a6a');
  c.restore();
  // The blowhole is a closed slit when submerged.
  shape(c,'M84 81 Q91 76 105 78 Q97 80 84 81Z','#203645');
  shape(c,'M85 82 Q93 83 104 79',null,'#dbefdf',1.3);
  shape(c,'M11 120 Q44 119 59 115 Q67 113 72 116',null,'#193548',1.6);
  shape(c,'M15 122 Q44 122 60 117',null,'#e9e4d9',1.1);
  oval(c,84,116,11,5,'#3f5564a3',-.15);
  eye(c,82,116,3.6,'#a97a49');
  c.save();
  c.translate(148,129);
  c.rotate(.05*beat);
  shape(c,'M0 3 Q32 64 105 68 C77 48 59 3 37 -2 Q9 -9 0 3Z',
    shade(c,0,67,'#77909c','#455f72','#294559'),dark,.9);
  shape(c,'M7 4 Q44 9 78 49 Q32 11 7 4Z','#d2dfdb47');
  c.restore();
  if (!calf) {
    c.save();
    c.translate(261,161);
    c.scale(.35,.35);
    dolphin(c,time*1.35+.8,true);
    c.restore();
  }
}

function penguin(c,time) {
  const beat=Math.sin(time*2.9);
  const dark='#112531';
  // A rigid wing, pivoted at the shoulder. The far wing is foreshortened.
  c.save();
  c.translate(179,99);
  c.rotate(.12*beat);
  shape(c,'M0 0 Q29 -70 139 -87 Q145 -82 94 -54 L39 7Z','#223d4b',dark);
  c.restore();
  shape(c,'M414 110 Q470 68 526 77 L531 76 L521 87 L526 87 L508 97 L513 98 Q494 106 449 122Z',dark);
  for (const offset of [-13,8]) {
    c.save();
    c.translate(443,122+offset);
    c.rotate(.08+.06*beat);
    shape(c,'M0 -11 Q43 -14 81 -18 L94 -24 Q88 -3 98 1 Q87 8 92 22 Q39 24 0 10Z',
      shade(c,-20,42,'#182b37','#52575c','#132934'),dark);
    shape(c,'M17 -4 L85 -15 M17 -3 L92 1 M15 -3 L85 19',null,'#111d29',3);
    shape(c,'M17 -5 L85 -16 M17 -4 L92 0 M15 -4 L85 18',null,'#a5886b',.8);
    c.restore();
  }
  const body=shape(c,`M12 121 L82 98 Q110 62 145 73 Q167 76 186 72
    C278 38 382 59 455 89 Q490 106 452 139 Q429 155 396 153
    C296 186 228 172 171 153 Q121 138 85 124 L14 123Z`,
    shade(c,58,114,'#20333d','#344c58','#122c3c','#fcf6d9','#f9efdc','#9ab3b9'),dark);
  c.save();
  c.clip(body);
  shape(c,'M150 124 Q235 114 304 112 C376 111 437 110 464 100 Q465 155 405 165 H166Z',
    shade(c,109,62,'#fffef1','#f9f6e7','#cee0d9','#adc5c7'));
  shape(c,'M19 89 Q113 55 150 71 Q173 89 179 122 Q213 135 274 118 L169 146 L21 130Z','#101e29');
  shape(c,'M146 80 Q198 93 165 123 Q163 131 205 125 L313 117 Q230 166 123 143 Q100 139 86 119 Q148 138 158 112 Q164 98 146 80Z',
    shade(c,80,62,'#ef951b','#ffd64e','#ffdc76','#ffefb5'));
  shape(c,'M123 124 Q144 128 148 114 Q155 99 132 84 Q163 85 161 105 Q158 131 123 124Z','#fcbd2a');
  for (let row=0;row<9;row++) {
    for (let i=0;i<20;i++) {
      const x=181+i*14+(row%2)*7, y=56+row*7+.00055*(x-275)**2;
      shape(c,`M${x} ${y} q10 6 15 0`,null,row<5?'#e5f1ef34':'#bad3d638',1.2);
    }
  }
  c.restore();
  shape(c,'M9 123 Q22 114 49 103 L95 94 L79 111 L91 124 L22 125Z','#18222b');
  shape(c,'M14 122 Q36 119 66 113 Q87 108 77 120Q41 121 14 122Z','#f07a3c');
  shape(c,'M15 121 Q26 111 76 104',null,'#abb6bb',.9);
  eye(c,106,99,4.4,'#9a6f43');
  c.save();
  c.translate(178,112);
  c.rotate(.11*beat);
  shape(c,'M4 3 Q1 44 56 81 Q116 119 163 120 C136 98 114 96 76 42 Q31 -14 4 3Z',
    shade(c,-1,120,'#293d48','#0c212e','#263d50'),dark);
  shape(c,'M6 16 Q35 89 155 117 Q59 105 6 16Z','#e5e7de');
  shape(c,'M22 4 Q45 13 72 52 Q35 14 22 4Z','#7795a654');
  c.restore();
}

function tuna(c,time) {
  const wave=Math.sin(time*4), dark='#183747';
  // The tail sweeps *across* our view, so the lobes foreshorten together.
  c.save();
  c.translate(451,121);
  c.scale(1-.21*wave**2,1);
  shape(c,'M0 9 Q31 12 87 104 C76 62 42 31 41 0 Q41 -24 88 -105 Q61 -89 23 -26 Q12 -11 0 -9Z',
    shade(c,-107,214,'#192e44','#608290','#28485a','#7d908c','#254457'),dark);
  for (let i=0;i<5;i++) for (const sign of [-1,1]) {
    shape(c,`M8 0 Q${30+i*2} ${20*sign} ${78-7*i} ${sign*(90-12*i)}`,null,'#ebd8a357',.9);
  }
  c.restore();
  shape(c,'M151 69 Q178 25 214 28 L210 33 L221 33 L220 37 Q257 45 290 65Z',
    shade(c,28,42,'#254256','#617c85','#1a354d'),dark);
  for (let i=0;i<10;i++) shape(c,`M${161+i*11} 67 l${32-i*2} ${-34+2*i}`,null,'#f1e89382');
  shape(c,'M282 66 Q323 51 362 44 Q341 55 347 83 M300 177 Q336 195 371 197 Q351 186 354 162 M132 172 Q160 190 212 210 Q193 199 183 178',
    shade(c,42,154,'#926b31','#dbb058','#c48c33'),dark);
  for (let i=0;i<9;i++) {
    const x=344+i*13, y=43-i*4.1, r=14-i*.7;
    for (const sign of [-1,1]) {
      shape(c,`M${x} ${121+y*sign} l${1.2*r} ${sign*r*.74} l${-.35*r} ${-sign*r*1.28}Z`,'#e5b944',dark,.95);
    }
  }
  const body=shape(c,'M15 115 C108 58 156 49 228 54 C318 58 406 113 472 115 L472 128 C398 131 323 182 212 189 Q125 196 20 133 L15 129 L34 124 L15 120Z',
    shade(c,54,137,'#102840','#21466d','#2f7490','#7fb5b4','#c3d6c7','#f9f5e0','#809ba6'),dark);
  c.save();
  c.clip(body);
  shape(c,'M33 109 Q182 44 373 112 Q248 80 140 95Z','#7fd9cb40');
  shape(c,'M120 86 C229 80 331 121 459 121',null,'#d4e2cbad',1.6);
  shape(c,'M138 104 Q314 108 417 121 Q247 106 138 115Z','#e6edca62');
  for (let i=0;i<24;i++) {
    const x=142+i*12;
    for (let j=0;j<6;j++) {
      oval(c,x+j*.65,119+j*9+.007*(x-182),1.7-j*.1,2.4,'#34576d51');
    }
  }
  c.restore();
  shape(c,'M111 76 Q156 116 119 175 Q94 170 66 154 Q110 147 111 76',
    shade(c,73,96,'#173a56','#598a97','#b2cac3','#e1e7d7'),dark);
  shape(c,'M93 85 Q138 111 108 152 Q87 165 61 151',null,'#476775',2);
  shape(c,'M123 95 Q146 123 120 171',null,'#233344',3);
  shape(c,'M123 105 Q138 128 116 161',null,'#d6e6d9',2);
  shape(c,'M16 117 L67 135 L94 132 M19 132 L67 135 L55 146',null,'#183444',1.9);
  eye(c,74,108,9.4,'#cfc590');
  shape(c,'M129 113 Q180 109 254 139 Q186 125 139 135Z',
    shade(c,112,27,'#7097a8','#203c5c','#6a818f'),dark);
  for (let i=0;i<4;i++) shape(c,`M136 ${118+4*i} Q174 ${118+i*3} 230 134`,null,'#ecf4d86e',.9);
  shape(c,'M429 120 L478 116 L488 121 L477 125Z','#173142');
}

// Broken dark scales along the flippers and crown, each bordered by pale skin.
function scales(c,path,x0,y0,w,h,r) {
  c.save();
  c.clip(path);
  // Irregular polygonal scales, curving in rows across each flipper.
  for (let j=0;j*r<h+r;j++) for (let i=0;i*r<w+r;i++) {
    const phase=i*31.8+j*57.31;
    const x=x0+(i+.5*(j%2)+.07*Math.sin(phase))*r;
    const y=y0+(j+.15*Math.sin(x*.044)+.08*Math.cos(phase))*r;
    const a=r*(.4+.06*Math.cos(phase*3));
    c.beginPath();
    for (let n=0;n<6;n++) {
      const angle=(n+.5)*tau/6+Math.sin(phase+n)*.15;
      c.lineTo(x+a*Math.cos(angle),y+a*Math.sin(angle));
    }
    c.fillStyle=['#4a4734','#766947','#49452f','#5a5036'][(i*13+j*17)%4];
    c.fill();
  }
  c.restore();
}
function turtle(c,time) {
  const beat=Math.sin(time*2.2), edge='#534631';
  c.save();
  c.translate(184,106);
  c.rotate(.09*beat);
  const far=shape(c,'M-7 23 Q-95 -83 -11 -88 Q83 -86 123 -67 Q69 -57 32 -21 L2 35Z','#c2ad7b',edge);
  scales(c,far,-77,-89,200,125,15);
  c.restore();
  const hind=shape(c,'M404 96 Q465 88 522 130 Q490 123 489 136 Q532 150 539 178 Q474 193 391 137Z','#d6c690',edge);
  scales(c,hind,389,90,149,100,15);
  shape(c,'M95 94 L221 107 Q320 84 464 123 Q394 174 294 172 Q203 164 95 137Z',
    shade(c,93,79,'#786137','#bca067','#ebd895','#bca470'),edge);
  shape(c,'M248 145 L244 165 M303 147 L312 172 M352 142 L370 161 M392 132 L413 153',null,'#907741',2);
  // Side view of the near four lateral scutes and the crest's five midline scutes.
  const shell=shape(c,'M126 106 Q195 41 276 40 Q383 31 482 121 Q338 168 126 106Z',
    shade(c,40,111,'#a39058','#70613a','#433f2b','#836338'),edge,2);
  c.save();
  c.clip(shell);
  const borders=[[148,95,131,110],[211,67,187,129],[283,60,281,144],[359,73,382,139],[474,122,475,130]];
  for (let i=0;i<4;i++) {
    const [x,y,u,v]=borders[i], [a,b,f,g]=borders[i+1];
    const mx=(x+a)/2,my=(y+b)/2+14;
    const scute=shape(c,`M${x} ${y} Q${mx} ${my-3} ${a} ${b} L${f} ${g} Q${(f+u)/2} ${g} ${u} ${v}Z`,null,'#c9a46c',2);
    c.save();
    c.clip(scute);
    for (let j=0;j<37;j++) {
      const angle=j*2.4, r=23+32*Math.sin(j*25)**2;
      shape(c,`M${mx} ${my+12} l${r*Math.cos(angle)} ${r*Math.sin(angle)}`,null,
        j%2?'#ceb26c65':'#271e203f',.85+j%3);
    }
    c.restore();
  }
  shape(c,'M170 81 L177 52 M242 67 L231 37 M325 73 L316 38 M414 103 L421 69',null,'#c7aa72',2);
  shape(c,'M133 101 Q340 161 479 115',null,'#c6ad73',6);
  c.restore();
  shape(c,'M172 76 Q270 5 383 67 Q269 20 172 76Z','#e9d29870');
  const head=shape(c,'M35 125 Q35 90 75 86 Q104 82 147 109 L141 134 Q81 146 57 131 Q39 122 35 125Z',
    shade(c,88,48,'#b59e63','#c9b472','#ead89c','#a89465'),edge);
  scales(c,head,42,83,86,39,15);
  shape(c,'M38 123 Q45 116 62 122 Q69 127 83 124 M106 110 Q103 129 121 135 M118 108 Q117 127 131 130',null,edge,1.4);
  eye(c,74,108,8.8,'#99713d');
  oval(c,44,107,3.6,2.6,'#272e2a',-.17);
  c.save();
  c.translate(171,124);
  c.rotate(.16*beat);
  const fin=shape(c,'M-5 -7 Q-59 13 -27 64 Q6 112 131 103 C87 90 49 74 40 37 Q21 -8 -5 -7Z',
    shade(c,-10,117,'#b39d6b','#dfc887','#fae1a0'),edge);
  scales(c,fin,-45,-4,178,111,14);
  shape(c,'M-38 28 Q-46 99 121 102 Q-24 119 -38 28Z','#e8cb8e');
  c.restore();
}

// A shallow open-water view with refracted surface ripples, a distant shoal
// and drifting specks. The background is cached at the visible pixel ratio.
function water(w,h,ratio) {
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(w*ratio);
  canvas.height=Math.ceil(h*ratio);
  const c=canvas.getContext('2d');
  c.scale(ratio,ratio);
  let seed=457;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  c.fillStyle=shade(c,0,h,'#b6e1db','#8ec9c7','#77b4b6','#508f9d','#427c8a');
  c.fillRect(0,0,w,h);
  for (let i=0;i<26;i++) {
    const x=rand()*(w+h*.4)-h*.4;
    shape(c,`M${x} 0 l${rand()*w*.07} 0 l${h*.5} ${h}Z`,'#e8ffed13');
  }
  for (let i=0;i<w*.5;i++) {
    const x=w*rand(), y=rand()**3*h*.14, r=10+45*rand();
    shape(c,`M${x} ${y} q${r*.3} ${-rand()*11} ${r} 0 q${-r*.48} ${rand()*3-7} ${-r} 0Z`,
      i%3?'#fffde684':'#4e929f66');
  }
  for (let i=0;i<22;i++) {
    const x=rand()*.47*w, y=h*(.77+.22*rand())-.09*x;
    c.save();
    c.translate(x,y);
    c.scale(.4+rand()*.9,.4+rand()*.7);
    shape(c,'M0 1 Q9 -6 19 0 L24 -4 L23 0 L24 4 L19 1 Q11 6 0 1Z','#1c535d52');
    c.restore();
  }
  for (let i=0;i<w*h/780;i++) oval(c,w*rand(),h*rand(),.5+rand(),rand(),'#f7ffeb7a');
  return canvas;
}

export function composition(w,h) {
  if (w>1.78*h) return {
    x:w*.36, y:h*.5, k:Math.min(w*.67/560,h*.94/256),
    lx:w*.833, ly:h*.44, r:Math.min(w*.128,h*.335),
    tx:w*.833, ty:h*.88,
  };
  return {
    x:w*.5, y:h*.72, k:Math.min(w*.95/560,h*.52/256),
    lx:w*.295, ly:h*.23, r:Math.min(w*.215,h*.18),
    tx:w*.716, ty:h*.215,
  };
}

export function nearest(clues,x,y) {
  const distance=([u,v])=>Math.hypot(u-x,v-y);
  return clues.reduce((best,p,i)=>distance(p)<distance(clues[best])?i:best,0);
}

function circle(c,x,y,r,stroke,width) {
  c.beginPath();
  c.arc(x,y,r,0,tau);
  c.strokeStyle=stroke;
  c.lineWidth=width;
  c.stroke();
}

function magnify(c,field,animal,time,point,label) {
  const {x,y,k,lx,ly,r,tx,ty}=field;
  // Follow the oscillating flukes instead of pointing at the water beside them.
  const tailOffset=animal.draw===dolphin?18*Math.sin(time*3.2):0;
  const level=p=>p[1]+(p===animal.clues[2]?tailOffset:0);
  const u=point[0], v=level(point), px=x+(u-280)*k, py=y+(v-125)*k;
  c.save();
  c.translate(x-280*k,y-125*k);
  c.scale(k,k);
  animal.draw(c,time);
  c.restore();

  const link=new Path2D();
  link.moveTo(px,py);
  link.lineTo(lx,ly);
  c.strokeStyle='#174651a6';
  c.lineWidth=3.5;
  c.stroke(link);
  c.strokeStyle='#fff6cd';
  c.lineWidth=1.6;
  c.stroke(link);

  for (const clue of animal.clues) {
    const a=clue[0], b=level(clue);
    if (Math.hypot((a-u)*k,(b-v)*k)<22) continue;
    const ex=x+(a-280)*k, ey=y+(b-125)*k;
    oval(c,ex,ey,8,8,'#163e42');
    circle(c,ex,ey,8,'#fff8d9',2);
    oval(c,ex,ey,3.6,3.6,'#ffc861');
  }
  circle(c,px,py,13,'#233d3e',5.5);
  circle(c,px,py,13,'#ffda72',3.2);
  circle(c,px,py,9,'#ffffed',1.2);
  oval(c,px,py,2,2,'#fffce8');

  c.save();
  oval(c,lx,ly,r,r,'#acd8d6');
  c.clip();
  const zoom=r/46;
  c.translate(lx-u*zoom,ly-v*zoom);
  c.scale(zoom,zoom);
  animal.draw(c,time);
  c.restore();
  // An enamel rim, a fine brass lip and a single reflected highlight.
  circle(c,lx,ly,r,'#153f42',11);
  circle(c,lx,ly,r+2,'#b48340',5);
  circle(c,lx,ly,r+1,'#fbda87',2);
  circle(c,lx,ly,r-4,'#fdf6dca1',1.7);
  c.beginPath();
  c.arc(lx,ly,r-11,3.65,4.45);
  c.lineWidth=3;
  c.strokeStyle='#fcffebae';
  c.stroke();
  // While the ring is between targets, the glass can show any detail.
  // Only name a feature when it is actually visible in the glass.
  if (!label) return;
  c.textAlign='center';
  c.textBaseline='middle';
  c.font='600 '+clamp(r*.24,15,20)+'px "PingFang SC","Noto Sans CJK SC","Lucca Han",system-ui,sans-serif';
  const labelWidth=Math.min(c.measureText(label).width,Math.abs(tx-lx)<1?2.1*r:1.74*r);
  c.fillStyle='#fff9e9';
  c.beginPath();
  c.roundRect(tx-labelWidth/2-14,ty-17,labelWidth+28,34,17);
  c.fill();
  c.fillStyle='#113f3b';
  c.fillText(label,tx,ty+1,labelWidth);
}

export function animals({s,t,button,status,note,sound,caption}) {
  s.index??=0;
  s.clue??=0;
  let animal,field,drag,focus,time=0,sea;
  const choices=[0,1,2].map(i=>button('',()=>answer(i)));
  button(t('换线索','Clue'),()=>{ look((s.clue+1)%animal.clues.length); sound(); });
  const next=button('',()=>{
    s.index=(s.index+1)%swimmers.length;
    s.clue=0;
    s.solved=false;
    mount();
    choices[0].focus({preventScroll:true});
    sound('pop');
  },true);

  note(t('都会游泳，为什么分成四类？','Four swimmers, four groups'),
    t('先比较海豚和太平洋蓝鳍金枪鱼的尾巴。海豚的尾鳍平展，上下拍水。金枪鱼的尾鳍竖起，左右摆动，从侧面看就像变短了。两者都有流线形的身体，能减小水的阻力。',
      'Compare the tails. A dolphin beats horizontal flukes up and down. A Pacific bluefin tuna sweeps a vertical tail from side to side, so the tail looks shorter as it turns. Both animals have streamlined bodies that reduce drag.'),
    t('再找一找，谁用鳃呼吸？谁要浮出水面换气？海豚用乳汁喂幼崽，企鹅有羽毛，绿海龟有硬甲和鳞片。图中只比较四种脊椎动物，大小和动作是示意。这里按日常说法把鸟类单列，按演化关系，鸟类也属于爬行动物这一大支。',
      'Which one breathes with gills? Which must come up for air? Dolphins nurse their young, penguins have feathers and green turtles have hard shells and scales. These four vertebrates are shown at different scales with simplified movements. We use familiar group names here. On the evolutionary tree, birds are also part of the reptile branch.'));
  function explain(text) {
    const title=t(...animal.name);
    const count=(s.index+1)+' / '+swimmers.length+'  ·  ';
    caption(title,count+(s.solved?t(...groups[animal.group]):t('拖动圆圈找线索，再分类','Drag the ring, then sort')),
      title+t('。','. ')+text);
    status(text);
  }
  function look(i) {
    s.clue=i;
    focus=animal.clues[i];
    explain(t(...focus[3]));
  }
  function mount() {
    animal=swimmers[s.index];
    drag=null;
    choices.forEach((b,i)=>{
      b.textContent=t(...groups[animal.choices[i]]);
      b.hidden=!!s.solved;
    });
    next.textContent=s.index===swimmers.length-1?t('再玩一次','Play again'):t('下一只','Next');
    next.hidden=!s.solved;
    look(s.clue);
  }
  function answer(i) {
    if (s.solved) return;
    if (animal.choices[i]!==animal.group) {
      look(animal.key);
      explain(t('再想想，','Try again. ')+t(...focus[3]));
      sound();
      return;
    }
    s.solved=true;
    mount();
    explain('✓ '+t(...animal.result));
    next.focus({preventScroll:true});
    sound('snap');
  }
  mount();
  function move(x,y) {
    if (!drag) return;
    const dx=(x-drag.x)/field.k, dy=(y-drag.y)/field.k;
    focus=[clamp(drag.u+dx,20,530),clamp(drag.v+dy,45,196)];
    const i=nearest(animal.clues,...focus);
    if (i!==s.clue) {
      s.clue=i;
      explain(t(...animal.clues[i][3]));
    }
  }
  return {
    draw(c,w,h,dt,reduced) {
      const ratio=c.canvas.width/w;
      if (!field || sea.width!==Math.ceil(w*ratio) || sea.height!==Math.ceil(h*ratio)) sea=water(w,h,ratio);
      field=composition(w,h);
      c.beginPath();
      c.roundRect(8,2,w-16,h-4,16);
      c.clip();
      c.drawImage(sea,0,0,w,h);
      if (!reduced && !drag) time+=dt;
      const [u,v,name]=animal.clues[s.clue];
      const label=Math.hypot(focus[0]-u,focus[1]-v)<26?t(...name):'';
      magnify(c,field,animal,time,focus,label);
      return !reduced && !drag;
    },
    down(x,y) {
      if (!field) return;
      const onGlass=Math.hypot(x-field.lx,y-field.ly)<field.r+10;
      const u=onGlass?focus[0]:280+(x-field.x)/field.k;
      const v=onGlass?focus[1]:125+(y-field.y)/field.k;
      drag={x,y,u,v,onGlass};
      if (!onGlass) move(x,y);
    },
    move,
    up(x,y) {
      if (!drag) return;
      move(x,y);
      const tap=drag.onGlass && Math.hypot(x-drag.x,y-drag.y)<6;
      drag=null;
      look(tap?(s.clue+1)%animal.clues.length:s.clue);
      sound();
    },
    cancel() { drag=null; look(s.clue); },
  };
}
