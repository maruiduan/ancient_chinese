// White oak (Quercus alba). In this example the radicle emerges in autumn,
// before the spring shoot. The cotyledons stay in the nut and supply reserves.
// USDA Forest Service, Silvics of North America, "White Oak"
// https://www.srs.fs.usda.gov/pubs/misc/ag_654/volume_2/quercus/alba.htm
// https://taes.tennessee.edu/recs/forestry/plants-whiteoak.htm
// Rounded lobes, shallow knobbly cup and bark of open-grown white oak:
// https://texastreeid.tfs.tamu.edu/content/TreeDetails/?id=89
// Moisture, oxygen and germination: https://open.lib.umn.edu/horticulture/chapter/9-2-seed-physiology/
// The slider marks illustrations, not equal time steps or measured sizes.
const stages=[
  [0,'橡果是果实，种子藏在壳里','A seed inside the acorn'],
  [8,'秋天，胚根先从尖端钻出','Autumn · The root comes out first'],
  [34,'春天，嫩芽向上钻出土','Spring · The shoot grows up'],
  [49,'叶子展开，开始用阳光造糖','Leaves open and use light to make sugar'],
  [68,'小树分出枝条，根也向外伸展','Branches grow and roots spread out'],
  [90,'许多年后，白橡树也能结橡果了','Years later · Acorns on the oak'],
];
const clip=x=>Math.max(0,Math.min(1,x));

export function oakStage(value,soil) {
  // Compare fresh acorns in three seedbeds. Only the moist, aerated sample
  // can germinate here. Actual outcomes depend on severity and duration.
  const at=soil==='moist' ? Math.max(0,Math.min(value,100)) : 0;
  const grow=(a,b)=>{
    const u=clip((at-a)/(b-a));
    return u*u*(3-2*u);
  };
  return {
    at, phase:stages.findLastIndex(([start])=>at>=start),
    root:grow(7,37), shoot:grow(33,55), leaves:grow(48,63),
    wood:grow(67,96), crown:grow(72,99),
  };
}

function random(seed) {
  return ()=>((seed=seed*16807%2147483647)-1)/2147483646;
}
function stroke(c,path,color,width) {
  c.lineWidth=width;
  c.strokeStyle=color;
  c.stroke(path);
}
function oval(c,x,y,rx,ry,angle,paint) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  c.fillStyle=paint;
  c.fill();
}
function paint(c,path,fill) {
  c.fillStyle=fill;
  c.fill(path);
}

// Draw from the point towards the cup. Fine longitudinal ribs follow the shell.
function acorn(c,x,y,length,angle,cup=false,cut=false) {
  const rand=random(123);
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(length/100,length/100);
  const shell=new Path2D('M0 0Q-4 -1 -8 -6 C-23 -26 -59 -36 -81 -28 Q-103 -22 -99 8 C-96 40 -42 35 -15 14 Q-6 7 0 0Z');
  paint(c,shell,'#6e3c1e');
  c.save();
  c.clip(shell);
  const shade=c.createLinearGradient(0,-31,-1,31);
  for (const [d,color] of [[0,'#996239'],[.29,'#dea15b'],[.45,'#c68841'],[.83,'#8e4822'],[1,'#60341e']])
    shade.addColorStop(d,color);
  c.fillStyle=shade;
  c.fillRect(-102,-33,104,68);
  for(let i=0;i<38;i++) {
    const v=rand()*2-1;
    const rib=new Path2D();
    rib.moveTo(-100,v*23);
    rib.bezierCurveTo(-81,v*39,-25,v*31,-4,1);
    stroke(c,rib,i%3?'#682e111c':'#ffe79b42',.28+rand()*.9);
  }
  oval(c,-66,-15,17,4,.03,'#ffe6ab41');
  oval(c,-56,-14,8,1,.14,'#fff0c68a');
  if (cut) {
    c.translate(-4,0);
    c.scale(.91,.82);
    paint(c,shell,'#ebc180');
    stroke(c,shell,'#854a21',2);
    paint(c,new Path2D('M-8 -2Q-57 -6 -96 -1 Q-102 -37 -58 -29 Q-22 -24 -8 -2'),'#fff0bd');
    stroke(c,new Path2D('M-10 -1 Q-51 -6 -98 0'),'#ac672f',1.5);
    oval(c,-12,-1,10,3,-.12,'#fbeaba');
  }
  c.restore();
  stroke(c,shell,'#713c23',1);
  if(cup) {
    stroke(c,new Path2D('M-102 0Q-111 0 -121 5'),'#5b4531',5);
    const cap=new Path2D('M-73 -32C-100 -33 -111 -13 -109 3Q-108 31 -78 34 Q-68 34 -72 29 Q-83 -2 -71 -29Q-70 -32 -73 -32');
    paint(c,cap,'#6f5333');
    c.save();
    c.clip(cap);
    for(let i=0;i<5;i++) for(let j=-6;j<7;j++) {
      const u=j*6+3*(i%2), xx=-72-i*8-u*u*.006;
      oval(c,xx,u,5.3,3.5,-u/70,'#49301f');
      oval(c,xx-1,u-.8,4.5,3,-u/70,u>8?'#8d704a':'#aa895e');
      oval(c,xx-1,u-2,2.9,.9,-u/70,'#ecd39780');
    }
    c.restore();
    stroke(c,cap,'#58391c',1.1);
  }
  c.restore();
}

// White oak leaves have rounded lobes, each with a lateral vein.
function leaf(c,x,y,length,angle,color,spread=1) {
  if (length<1) return;
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(length/100,length*spread/100);
  const blade=new Path2D(`M9 0 Q20 -5 24 -13 C32 -24 38 -19 34 -12
    Q31 -5 38 -8 C46 -12 50 -30 59 -24 C65 -20 55 -11 60 -11
    C67 -10 72 -28 81 -17 C85 -12 70 -5 80 -6 C92 -8 101 -5 100 0
    C98 8 92 9 81 7 C75 6 89 13 83 18 C75 25 68 14 63 12
    C56 10 70 21 59 26 C50 30 44 10 39 10 C34 10 43 18 35 20
    Q29 21 23 11 Q19 5 9 0`);
  paint(c,blade,color);
  stroke(c,blade,'#283a1f88',.75);
  c.save();
  c.clip(blade);
  paint(c,new Path2D('M0 1Q45 -3 103 0V33H0Z'),'#0d3a2c4f');
  for (const [a,b,v] of [[15,31,-17],[29,57,-22],[51,79,-16],[19,34,18],[35,58,23],[58,81,17]]) {
    const vein=new Path2D();
    vein.moveTo(a,0);
    vein.quadraticCurveTo(b-7,v*.4,b,v);
    stroke(c,vein,'#f1e484b5',.95);
    for (let n=0;n<3;n++) {
      const xx=a+(b-a)*(.37+n*.15), yy=v*(.34+n*.14);
      const fork=new Path2D();
      fork.moveTo(xx,yy);
      fork.lineTo(xx+12,yy+v*.2);
      stroke(c,fork,'#fff4bb82',.42);
    }
  }
  c.restore();
  stroke(c,new Path2D('M0 0 Q34 -1 97 0'),'#b2b85c',1.6);
  stroke(c,new Path2D('M0 -.4 Q34 -1.5 82 -.4'),'#f9e9aa',.55);
  c.restore();
}

// A cutaway with the same grit and pebbles across trials. Water occupies
// the pore spaces in the flooded example. The dressing stays still on scrub.
function soilBlock(c,soil,half,depth) {
  const rand=random(257);
  const dry=soil==='dry', wet=soil==='flood';
  const bed=new Path2D();
  bed.moveTo(-half,0);
  for(let i=1;i<62;i++) bed.lineTo(half*(i/31-1),3*rand()-1.5);
  bed.lineTo(half,0);
  bed.lineTo(half*.935,depth*.88);
  bed.quadraticCurveTo(half*.93,depth,half*.86,depth);
  bed.lineTo(-half*.86,depth);
  bed.quadraticCurveTo(-half*.93,depth,-half*.935,depth*.88);
  bed.closePath();
  c.save();
  c.clip(bed);
  paint(c,bed,dry?'#b77f50':wet?'#695141':'#865a3e');
  for(let j=0;j<3;j++) {
    const layer=new Path2D();
    layer.moveTo(-half,-2);
    for(let i=0;i<=44;i++) {
      layer.lineTo(half*(i/22-1),depth*(.74-.29*j)+Math.sin(i*.38+j)*4+rand()*3);
    }
    layer.lineTo(half,-2);
    paint(c,layer,dry?'#f1ba773d':'#3e261a42');
  }
  for(let i=0;i<1120;i++) {
    const x=half*(rand()*2-1), y=depth*rand(), a=rand()-.5;
    const r=(i<34?2.2:0.4)+rand()**4*(i<34?7:2.2);
    oval(c,x,y,r,r*.57,a,['#2d171664','#ebc78455','#c494673b'][i%3]);
    if(i<34) oval(c,x,y-r*.27,r*.83,r*.36,a,i%2?'#e2bb865c':'#351e1b4c');
  }
  if(dry) {
    for(let i=-3;i<=3;i++) {
      const path=new Path2D(), x=i*half*.29+8;
      path.moveTo(x-6,0);
      path.lineTo(x+8,depth*.12);
      path.lineTo(x-3,depth*.32);
      path.lineTo(x+7,depth*.55);
      path.lineTo(x+3,depth*.3);
      path.lineTo(x+15,depth*.1);
      path.lineTo(x+4,0);
      paint(c,path,'#694328');
    }
  }
  c.restore();
  for(let i=0;i<175;i++) {
    const x=(half-5)*(rand()*2-1);
    oval(c,x,rand()*6,1+4*rand(),2+rand(),rand()-.5,dry?'#c7915c':i%2?'#593b2a':'#795437');
    if(i%2 || wet || Math.abs(x)<72) continue;
    const blade=new Path2D();
    blade.moveTo(x,0);
    blade.quadraticCurveTo(x+2,-8,x+rand()*17-8,-19*rand());
    blade.lineTo(x+2,1);
    paint(c,blade,dry?'#b28042':i%3?'#627938':'#819543');
  }
  if(wet) {
    const water=new Path2D();
    water.rect(-half,-14,half*2,28);
    paint(c,water,'#71babaaf');
    for(let i=0;i<23;i++) oval(c,(half-17)*(rand()*2-1),-14+14*rand(),rand()*17,1,0,'#f2f8de9f');
  }
}

function roots(c,age,depth,half) {
  const {root,wood,shoot}=age;
  if (!root) return;
  const rand=random(1738);
  const point=f=>[9*Math.sin(5*f)+3*Math.sin(17*f),f*depth*.92];
  for (let i=0;i<22;i++) {
    const fraction=(1-wood*.69)*(.035+i*.036);
    const growth=clip((root-fraction)*4);
    if(growth<=0) continue;
    const [x,y]=point(fraction);
    const width=(i%2?1:-1)*growth*(1-i*.027)*Math.min(half*.8,18+rand()*20+shoot*60+80*wood);
    const drop=growth*(depth-y)*(.17+rand()*.48);
    const path=new Path2D();
    for (let j=0;j<=14;j++) {
      const f=j/14, xx=x+f*width, yy=y+drop*f*(.48+.52*f)+Math.sin(f*14+i)*3*f;
      path.lineTo(xx,yy);
      if(!(j%3) && j>0) {
        const hair=new Path2D();
        hair.moveTo(xx,yy);
        hair.quadraticCurveTo(xx+.08*width,yy+5,xx+.13*width,Math.max(4,yy+(j%2?-1:1)*drop*.23));
        stroke(c,hair,'#e0be86',.85*growth);
      }
    }
    stroke(c,path,i%3?'#d8aa73':'#c39461',growth*(1.3+wood*2)*(1-i*.028));
  }
  for(const shaded of [false,true]) {
    const axis=new Path2D();
    for(let i=0;i<=108;i++) {
      const f=1-Math.abs(1-i/54), [x,y]=point(root*f);
      const r=(4+wood*6)*(1-f)+.4;
      axis.lineTo(x+(i<=54?-r:r)*(shaded?.64:1),y);
    }
    paint(c,axis,shaded?(wood>.5?'#d6aa73':'#f1d292'):'#b38455');
  }
}

// The trunk and its lower limbs remain visible through gaps in the foliage.
// A seeded distribution keeps the clusters attached as the crown spreads.
function canopy(c,age) {
  const {wood,crown}=age;
  const rand=random(43);
  c.save();
  c.translate(0,-84);
  c.scale(.4+.6*crown,.34+.66*crown);
  const branches=[
    [-124,-22,37,25],[-85,-60,45,28],[-56,-90,33,22],[-19,-103,48,31],
    [34,-102,39,28],[72,-79,40,26],[96,-48,38,28],[126,-19,34,25],
    [74,-13,36,30],[22,-50,55,32],[-28,-72,45,27],[-66,-28,35,22],
  ];
  const palette=['#234c37','#355a33','#436c39','#567b3b','#789346','#9ea956','#b5ba60'];
  function foliage(x,y,w,h,shade) {
    const bunch=new Path2D();
    for(let i=0;i<26;i++) {
      const a=i*Math.PI/13, f=.73+rand()*.3;
      bunch.lineTo(x+w*Math.cos(a)*f,y+h*Math.sin(a)*f);
    }
    paint(c,bunch,palette[shade]);
    for(let i=0;i<110;i++) {
      const a=rand()*2*Math.PI, r=Math.sqrt(rand());
      const u=Math.cos(a)*r,v=Math.sin(a)*r;
      const index=shade+Math.floor(rand()*3.6-v*1.9-u*.65);
      oval(c,x+w*u,y+h*v,3+rand()*4,2+rand()*2,rand()*2-.85,palette[Math.max(0,Math.min(index,6))]);
    }
  }
  for (const [x,y,w,h] of branches) {
    foliage(x*.87,y+8,w,h,0);
    const limb=new Path2D();
    const fork=27*Math.abs(x)/125;
    limb.moveTo(1,fork);
    limb.bezierCurveTo(.17*x,fork-22,x*.79,y*.09+11,x,y);
    stroke(c,limb,'#4d3927',8*wood);
    stroke(c,limb,'#816248',4*wood);
    for(let i=0;i<3;i++) {
      const twig=new Path2D();
      twig.moveTo(x*.6,y*.47+10);
      twig.quadraticCurveTo(x*.7+i*7,y*.65,x+(i-1)*w*.61,y-h*.2);
      stroke(c,twig,'#513927',2.5);
    }
  }
  for(const [x,y,w,h] of branches) foliage(x,y,w,h,y<-50?2:1);
  c.restore();
}

function plant(c,age) {
  const {shoot,leaves,wood}=age;
  if(!shoot) return;
  const h=(87+46*wood)*shoot;
  const trunk=new Path2D('M-9 0 Q-1 -12 -6 -31 C-15 -66 21 -70 0 -100 C29 -74 2 -65 5 -35 Q5 -5 13 0Z');
  c.save();
  c.scale(.43+1.6*wood,h/100);
  paint(c,trunk,wood>.23?'#6c5139':'#69803e');
  c.clip(trunk);
  for(let i=-6;i<=10;i+=3) {
    const ridge=new Path2D();
    ridge.moveTo(i+4,0);
    ridge.bezierCurveTo(i-11,-41,i+16,-76,2,-100);
    stroke(c,ridge,i%2?'#3528196a':'#fae8a268',1.2);
  }
  c.restore();
  if(leaves<1) {
    oval(c,0,-h,4*shoot,9*shoot,.04,'#8d4d2e');
    oval(c,-1,-h,1.8*shoot,7*shoot,-.12,'#b5a052');
  }
  if(wood) {
    c.save();
    c.globalAlpha=clip(wood*3);
    canopy(c,age);
    c.restore();
  }
  const size=leaves*(1-clip(wood*3))*(.85+.15*leaves);
  const open=.33+.67*leaves;
  leaf(c,2,-h*.46,114*size,-.4,'#517f39',open);
  leaf(c,1,-h*.6,128*size,-2.84,'#48742e',open);
  leaf(c,5,-h*.76,83*size,-2.3,'#7c9735',open);
  leaf(c,1,-h,89*size,-.9,'#719538',open);
  leaf(c,1,-h*.92,83*size,-.26,'#94a448',open);
}

// Keep the section below the same tree while zooming out from nut to adult.
function specimen(c,x,y,unit,width,age,soil) {
  const {root,shoot,wood,at}=age;
  const surface=118-36*root+90*shoot+60*wood;
  const depth=318-surface;
  const length=145-42*root-40*shoot-50*wood;
  c.save();
  c.translate(x,y);
  c.scale(unit,unit);
  c.translate(0,surface);
  soilBlock(c,soil,width/unit/2,depth);
  c.translate(.45*length*(1-shoot),0);
  roots(c,age,depth,width/unit/2);
  if(at<79) {
    c.save();
    c.globalAlpha=clip((79-at)/10);
    oval(c,-length*.48,2,length*.58,length*.1,0,'#48201475');
    acorn(c,1,0,length,.2+root*.08,false,at<5 && soil==='moist');
    c.restore();
  }
  plant(c,age);
  if(soil==='flood') oval(c,-.47*length,-3,length*.65,.065*length,0,'#689da39b');
  c.restore();
}

function plates(c,w,h,t) {
  for(const left of [true,false]) {
    const cx=w*(left?.145:.855), scale=Math.min(w/930,h/340);
    c.save();
    c.translate(cx,h*.41);
    c.scale(scale,scale);
    if(left) {
      acorn(c,31,17,122,.88,true);
      acorn(c,92,69,118,.2,false,true);
    } else {
      const stem=new Path2D('M-76 54Q-28 3 -3 -8Q49 -31 81 -63');
      stroke(c,stem,'#583e28',5.5);
      stroke(c,stem,'#9d7341',2.6);
      leaf(c,15,-16,117,-1.94,'#526f33');
      leaf(c,-19,1,108,-2.75,'#799239');
      leaf(c,39,-32,95,.66,'#638436');
      acorn(c,-40,75,62,1.74,true);
      acorn(c,24,60,60,1.14,true);
    }
    c.restore();
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillStyle='#594630';
    c.font='600 '+Math.min(17,Math.max(13,w/78))+'px "PingFang SC", "Noto Sans CJK SC", "Lucca Han", system-ui, sans-serif';
    c.fillText(left?t('橡果里的种子','Inside an acorn'):t('枝头的新橡果','New acorns'),cx,h*.82);
  }
}

export function seed({s,t,caption,status,note,button,slider,sound}) {
  s.at??=62;
  s.soil??='moist';
  let width,wide,gesture;
  const soils={moist:['湿润','Moist'],flood:['积水','Flooded'],dry:['太干','Dry']};
  caption(t('橡果变大树','Acorn to oak'),t('左右拖动，看看谁先长出来','Drag sideways. What grows first?'),
    t('白橡树的橡果落在地上，根和芽谁先长出来？换一种土壤再试试。',
      'When a white oak acorn falls, which comes out first, the root or the shoot? Try changing the soil.'));
  note(t('还没长叶子，养分从哪儿来？','Where does the first root get food?'),
    t('橡果是果实。白橡树的种子里，两片肥厚的子叶储存着养分。秋天，胚根先从橡果尖端钻出，子叶留在壳里。嫩芽通常要等到第二年春天才钻出地面。展开的绿叶能用阳光制造糖。许多年后，树开花，授粉、受精后才能结出新的橡果。',
      'An acorn is a fruit. The two thick seed leaves inside, called cotyledons, store food. In white oak the first root emerges at the pointed end in autumn. The cotyledons stay in the shell. The shoot usually emerges in spring, and green leaves make sugars using light. Years later the tree can flower and produce acorns after pollination and fertilization.'),
    t('每次换土都用一颗新橡果，假设温度合适。土太干，种子吸不到足够的水。长时间积水，土中空气少，种子可能因缺氧无法萌发。画面只比较三种情况，时间和大小都经过缩放。散步时找找落地的橡果，哪一头尖？',
      'Each soil trial starts with a fresh acorn at a suitable temperature. A seed needs water and oxygen. Soil that stays flooded can leave too little oxygen for germination. These are three example outcomes. Both scale and time change during playback. On a walk, can you spot the pointed end of a fallen acorn?'));
  function sync() {
    const {phase}=oakStage(s.at,s.soil);
    const line=s.soil==='dry'?t('新橡果 · 太干，种子吸不到足够的水','New acorn · Too little water'):
      s.soil==='flood'?t('新橡果 · 长时间积水，氧气不够','New acorn · Flooded, too little oxygen'):
      t(...stages[phase].slice(1));
    range.disabled=s.soil!=='moist';
    range.value=Math.round(s.at);
    if(range.getAttribute('aria-valuetext')!==line) {
      range.setAttribute('aria-valuetext',line);
      status(line);
    }
    const label=s.soil==='dry'?t('浇水','Water'):s.soil==='flood'?t('排水','Drain'):
      s.playing?t('暂停','Pause'):s.at>=100?t('重播','Replay'):t('生长','Grow');
    if(play.textContent!==label) play.textContent=label;
    const soilLabel=t('土壤 · ','Soil · ')+t(...soils[s.soil]);
    if(bed.textContent!==soilLabel) bed.textContent=soilLabel;
  }
  function scrub(v) {
    s.at=oakStage(v,s.soil).at;
    s.playing=false;
    sync();
  }
  function grow() {
    s.soil='moist';
    if(s.at>=100) s.at=0;
    s.playing=!s.playing;
    sync();
    sound();
  }
  const bed=button('',()=>{
    s.soil=({moist:'flood',flood:'dry',dry:'moist'})[s.soil];
    scrub(0);
    sound();
  });
  const range=slider(t('橡树的生长阶段','Oak growth stage'),0,100,1,s.at,scrub);
  const play=button('',grow,true);
  sync();
  return {
    draw(c,w,h,dt) {
      width=w;
      wide=w>=720;
      if(s.playing) {
        s.at=Math.min(100,s.at+dt*9);
        if(s.at>=100) s.playing=false;
        sync();
      }
      const unit=Math.min(h/324,w/(wide?808:364));
      c.save();
      c.lineJoin=c.lineCap='round';
      if(wide) plates(c,w,h,t);
      specimen(c,w/2,(h-324*unit)/2,unit,Math.min(w*(wide?.435:.94),480*unit),oakStage(s.at,s.soil),s.soil);
      c.restore();
      return s.playing;
    },
    down(x,y) {
      gesture={x,y,at:s.at};
    },
    move(x,y) {
      if(!gesture || s.soil!=='moist') return;
      if(Math.hypot(x-gesture.x,y-gesture.y)>5) gesture.drag=true;
      if(gesture.drag) scrub(gesture.at+160*(x-gesture.x)/Math.min(width,660));
    },
    up(x) {
      if(gesture && !gesture.drag) {
        if(s.soil!=='moist') grow();
        else {
          const side=wide && Math.abs(x/width-.5)>.28;
          scrub(side?(x<width/2?0:100):[25,43,62,78,100].find(v=>v>s.at)??0);
          sound();
        }
      }
      gesture=null;
    },
    cancel() { gesture=null; },
  };
}
