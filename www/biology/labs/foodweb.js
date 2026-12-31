// A small grassland web, with arrows pointing along the flow of energy.
// https://www.noaa.gov/education/resource-collections/marine-life-education-resources/aquatic-food-webs
// Both rabbit (Oryctolagus cuniculus) and field vole (Microtus agrestis)
// in the diet of red foxes on a Wiltshire farm, Wildlife Biology 12 (2006).
// https://doi.org/10.2981/0909-6396(2006)12[39:TPIORF]2.0.CO;2
// https://www.wildlifetrusts.org/wildlife-explorer/mammals/rabbit
// https://www.mammalweb.org/en/learn-dropdown/learn-about-animals (Field Vole)
const names=[['青草','Grass'],['兔子','Rabbit'],['田鼠','Vole'],['赤狐','Fox']];
const links=[[0,1],[0,2],[1,3],[2,3]];

// An omitted species breaks all its incident links. Mark a link beyond the
// break as food for its predator, but don't animate grass energy through it.
export function routes(found,missing=-1) {
  const fed=new Set(missing===0?[]:[0]);
  return links.map(([from,to],index)=>{
    if (!found.includes(index) || from===missing || to===missing) return 'off';
    if (!fed.has(from)) return 'unfed';
    fed.add(to);
    return 'fed';
  });
}

export function connect(found,from,to) {
  const index=links.findIndex(([a,b])=>from===a && to===b);
  if (index===-1) return links.some(([a,b])=>from===b && to===a)?'reverse':'other';
  if (found.includes(index)) return 'repeat';
  found.push(index);
  return 'new';
}

function random(seed) {
  return ()=> (seed=seed*16807%2147483647)/2147483647;
}

function oval(c,color,x,y,rx,ry=rx,a=0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,a,0,Math.PI*2);
  c.fillStyle=color;
  c.fill();
}

function path(c,color,d,width) {
  const p=new Path2D(d);
  if (width) {
    c.strokeStyle=color;
    c.lineWidth=width;
    c.stroke(p);
  } else {
    c.fillStyle=color;
    c.fill(p);
  }
  return p;
}

// Fine dry-brush marks, clipped to one patch of fur at a time.
function fur(c,p,x,y,w,h,length,angle) {
  const rand=random(43);
  c.save();
  c.clip(p);
  for (let i=0;i<w*h/5;i++) {
    const a=angle+rand()-.5, l=length*(rand()+.3);
    oval(c,i%3?'#ffe3b036':'#28180638',x+w*rand(),y+h*rand(),l,.16+rand()*.46,a);
  }
  c.restore();
}

function eye(c,x,y,r) {
  oval(c,'#e9c598',x,y+.13*r,1.38*r,1.1*r);
  oval(c,'#32241d',x,y,r*1.25,r);
  oval(c,'#895931',x,y,r*.9);
  oval(c,'#201915',x-.13*r,y-.12*r,r*.78);
  oval(c,'#fffdf2',x-.37*r,y-.44*r,.25*r);
}

function fox(c) {
  // Far legs and the brush, then body and near legs.
  path(c,'#493630','M80 88L109 80Q108 109 98 123L88 159Q74 161 77 167Q82 169 96 167L105 136Q115 116 118 98L159 85Q157 103 185 126L175 159Q163 159 165 167Q177 169 184 167L194 138Q200 133 197 125L185 111L193 76Z');
  const tail=path(c,'#ab4423','M181 46C230 44 229 105 269 116Q306 132 327 107C314 140 295 154 253 146C209 140 210 88 186 82Z');
  path(c,'#ce6526','M183 45C240 37 220 108 277 112L300 117L280 119L295 125L241 122L257 128Q226 120 217 82Z');
  path(c,'#ede2c8','M264 107Q305 124 328 98Q320 130 289 144Q292 125 264 107');
  fur(c,tail,183,46,143,102,6,.6);
  const trunk=path(c,'#c2531e','M50 56Q88 26 123 39C161 53 191 28 208 61Q222 86 203 103L218 128L214 139L210 167L189 168Q188 161 200 159L200 136Q184 121 173 97Q148 112 116 103L113 126L115 172L91 172Q90 166 102 163L93 125Q78 115 73 94L70 98Q55 80 50 56Z');
  path(c,'#e07727','M70 39Q90 24 130 40C158 47 211 28 209 73Q190 51 172 71L186 65Q179 80 146 81C116 81 105 48 70 39');
  path(c,'#9b381d','M116 73C137 95 158 84 175 77L173 97Q148 114 114 103M177 81Q185 89 203 82L200 90L208 86Q197 105 203 109L196 119Q180 103 177 81');
  path(c,'#e8cfa8','M107 92Q137 105 171 94Q163 101 168 101Q149 113 114 104Z');
  path(c,'#40322a','M91 110L102 128L105 121L108 130L114 111Q111 141 115 169Q112 174 91 172Q89 166 102 163L94 132ZM191 119L202 127L202 122L212 128L214 117Q220 129 215 132L210 165Q205 170 188 167Q186 161 200 159L200 136Z');
  path(c,'#fbefd8','M32 68Q49 66 62 61Q88 89 107 80L88 91L99 90L82 102L91 99L86 114Q81 111 75 100L73 106L67 89L66 95L50 75Z');
  fur(c,trunk,45,29,180,144,3,.8);
  path(c,'#502b1a','M27 35Q28 21 18 4Q32 4 52 23Z');
  path(c,'#e78a39','M28 32L22 11L39 24Z');
  const head=path(c,'#db6925','M5 58Q25 48 28 33Q30 21 51 19L73 2Q80 7 76 34L88 53L81 52L83 60L68 58Q48 72 36 71L12 67Z');
  path(c,'#ee8930','M6 58L24 42Q30 13 57 22L68 45L52 33L60 43Q41 36 6 58');
  path(c,'#542e20','M56 26Q56 16 73 2Q79 24 73 37Z');
  path(c,'#a26948','M60 26L70 9L69 20L73 15L69 31Z');
  path(c,'#f8e8cc','M7 58L45 50L38 54L63 43L55 51L80 47L73 55L81 57L59 65L56 72L40 70L42 72L16 69Z');
  fur(c,head,2,0,80,68,2.5,-.06);
  path(c,'#39231a','M9 60Q23 65 35 59M26 50L41 40',1.8);
  path(c,'#24201e','M2 57Q9 52 14 56Q10 59 9 64Q4 64 2 57Z');
  path(c,'#f3bd75','M31 37Q35 32 45 34',2.5);
  eye(c,38,41,3.45);
  path(c,'#3a241b','M32 42L46 38',1.2);
  path(c,'#493226aa','M19 59L1 62M19 60L3 66M22 60L11 71',.65);
}

function rabbit(c) {
  path(c,'#705442','M48 115L57 151Q41 152 45 158L72 158L74 114Z');
  const tail=path(c,'#ffefd5','M142 143Q163 149 179 128L177 135L181 133Q175 163 145 151Z');
  fur(c,tail,144,130,35,23,3,.06);
  const body=path(c,'#a3764a','M36 87L58 64Q101 69 128 86C165 103 172 145 143 154L127 161H93Q90 155 109 152L92 143L72 142L68 156Q57 157 56 163H41Q36 155 53 151L49 137Q32 125 36 87');
  path(c,'#74523a','M56 81Q118 99 143 86Q174 117 157 145L148 148Q157 117 138 111C106 100 93 144 125 155Q89 151 73 137Q60 87 56 81');
  path(c,'#f6e6c8','M22 103Q47 101 65 116Q73 136 99 137L108 152L66 148L44 129Z');
  path(c,'#c3915e','M79 119L70 151Q46 154 44 162L69 163Q89 143 79 119M121 129L107 152Q81 153 80 161Q137 169 147 150');
  path(c,'#664a36','M46 161L49 158M50 162L53 158M85 161L89 158M92 161L96 158',1.2);
  fur(c,body,34,65,122,95,2.8,.89);
  const ears=path(c,'#835835','M35 71C34 52 20 -1 33 3C51 10 53 44 52 63C64 25 85 0 94 6C101 25 73 52 60 71Z');
  path(c,'#dca68a','M39 59C38 33 24 6 34 10Q48 27 44 57M54 61C63 35 88 6 90 12Q93 28 54 61');
  fur(c,ears,26,2,70,65,1.8,-1.16);
  const head=path(c,'#b58a60','M5 95Q14 82 18 70Q25 54 44 58Q70 57 76 88Q64 110 17 111Q4 108 5 95');
  path(c,'#815f40','M25 99Q52 93 56 73Q74 82 72 91Q55 115 25 99');
  path(c,'#f8e6c5','M4 98Q5 86 28 92L20 96Q28 105 52 102L39 111Q20 116 8 108Z');
  fur(c,head,4,58,69,54,2.3,-.18);
  path(c,'#683e34','M4 97Q7 94 12 96L7 101L8 104L13 105L7 106Z');
  path(c,'#f5d6ad','M18 81Q25 66 42 75',3);
  eye(c,31,81,5.6);
  path(c,'#53402fb5','M17 96L1 91M18 97L1 98M17 98L1 103',.6);
}

function vole(c) {
  path(c,'#926959','M122 77Q151 99 177 89',4);
  path(c,'#dcad8b','M122 76Q151 97 177 88',1.6);
  path(c,'#a8735d','M60 86L48 100L28 99L31 96L46 94L49 84M122 84L107 101L84 102L90 98L103 97L110 86Z');
  const coat=path(c,'#8f7965','M4 75Q3 62 12 52Q24 38 34 28C77 5 133 8 141 62Q143 88 117 93L55 95L15 87Q5 85 4 75');
  path(c,'#5e5047','M19 50Q38 26 65 29Q114 21 133 43Q168 108 62 92Q70 71 19 50');
  path(c,'#cebba4','M5 77Q15 62 35 70L28 72L46 74L45 77L71 79L68 81L115 88Q74 109 10 86');
  path(c,'#7c6350','M110 51Q76 54 79 81L93 79L83 85Q91 99 125 86');
  fur(c,coat,4,12,141,85,2.8,.43);
  path(c,'#6c4f40','M45 43Q41 23 55 23Q69 27 52 48Z');
  path(c,'#bb886a','M47 42Q46 27 53 28Q61 27 56 39L48 38Z');
  eye(c,27,54,4.2);
  oval(c,'#744337',5,73,4,3);
  path(c,'#483931','M6 78L15 80M12 72L0 65M15 73L1 73M17 74L1 80M19 73L1 86',.84);
}

function grass(c) {
  const rand=random(105);
  for (let i=0;i<6;i++) {
    c.save();
    c.translate(52+rand()*80,146);
    c.rotate(rand()*.8-.42);
    const y=117+rand()*20;
    path(c,'#75722e','M0 0Q-4 -80 0 -'+y,1.6);
    for (let j=0;j<13;j++) {
      const side=j%2 ? 1:-1;
      oval(c,j%3?'#a58a2e':'#d7b94c',side*(2+j*.4),-y+2*j,2,6,side*(.25+j*.04));
    }
    c.restore();
  }
  const palette=['#416130','#73913a','#58792a','#94a737','#356335','#88982a'];
  for (let i=0;i<61;i++) {
    c.save();
    const x=rand();
    c.translate(45+x*100,141+rand()*10);
    c.rotate((x-.5)*.85+rand()*.95-.5);
    const side=rand()<.5?-1:1;
    const height=(rand()*.55+.45)*(116-i*1.14);
    c.scale(side*height/100,height/100);
    path(c,palette[i%6],'M-6 0Q-16 -79 23 -100Q-3 -72 5 0');
    path(c,'#fbeb8c67','M-1 0Q-9 -72 18 -95Q-3 -58 5 0');
    c.restore();
  }
}

// Quiet, receding layers behind the four specimens. Render once per size.
function meadow(c,w,h) {
  const rand=random(87), size=Math.min(h,w*.57);
  c.save();
  c.scale(w/1000,h/300);
  path(c,'#dde4d8','M0 4Q35 8 78 4Q184 0 230 6Q334 13 435 4Q555 0 634 8Q725 12 800 4Q930 1 1000 5V103H0Z');
  path(c,'#f6f2df','M35 30Q63 22 79 25Q105 11 125 25Q154 21 175 30M674 39Q709 32 723 35Q746 27 784 35L831 39');
  path(c,'#c7d4bc','M0 73Q171 39 312 75T719 65T1000 71V120H0Z');
  path(c,'#b5c5a6','M0 70Q192 57 293 82T701 83T1000 50V175H0Z');
  path(c,'#cad19c','M0 71Q338 116 531 84T1000 111V212H0Z');
  path(c,'#dce0af','M0 120Q225 81 571 127T1000 112V300H0Z');
  path(c,'#ced69f','M0 196Q190 174 276 196T641 187Q854 158 1000 186V300H0Z');
  path(c,'#b9c58a','M0 242Q301 211 542 255T1000 231V300H0Z');
  c.restore();

  for (let i=0;i<68;i++) {
    const x=rand()*w, y=h*(.263+.033*Math.sin(x/w*6.4)), height=rand()**3*size*.12+5;
    oval(c,'#85966760',x+height*.15,y,height*.54,height*.055);
    oval(c,'#74885e',x,y-height*.32,height*.039,height*.335);
    oval(c,'#879d75',x,y-height*.64,height*.44,height*.48);
    oval(c,'#94aa80',x+height*.23,y-height*.59,height*.32,height*.31);
    oval(c,'#a8ba87',x-height*.27,y-height*.72,height*.24,height*.315);
    oval(c,'#b3bf92',x-height*.13,y-height*.93,height*.24,height*.215);
  }
  for (let i=0;i<w*1.2;i++) {
    const x=rand()*w,y=h*(.3+.7*rand()), l=rand()*size*.09;
    oval(c,i%2?'#f4e5a14d':'#84995327',x,y,l,l*.068,(rand()-.5)*.13);
  }
  // Tufts and small flowers in the foreground.
  for (let i=0;i<w*.3;i++) {
    const x=rand()*w, y=h*(.42+.6*rand());
    const l=size*(.015+.05*rand())*(y/h)**2;
    for (let n=-1;n<=1;n++) {
      oval(c,i%2?'#738644ab':'#818c3b82',x+n*l*.24,y-l*.36,1,l*.59,n*.54);
    }
    if (i%6===0 && l>3) {
      oval(c,i%12?'#f4ca56':'#fff9de',x,y-l,2.4,1.9);
      oval(c,'#be8938',x,y-l+.3,.9);
    }
  }
}

const specimens=[[grass,190,154],[rabbit,185,166],[vole,180,106],[fox,330,175]];

function layout(w,h) {
  const wide=w>1.56*h;
  const poses=wide?
    [[.14,.536,.225,.54],[.46,.243,.21,.425],[.46,.758,.17,.32],[.805,.495,.34,.63]]:
    [[.50,.802,.39,.333],[.175,.488,.305,.325],[.83,.484,.28,.245],[.50,.162,.53,.284]];
  return poses.map(([x,y,r,b],i)=>{
    const [draw,iw,ih]=specimens[i];
    const k=Math.min(w*r/iw,h*b/ih);
    return { x:w*x,y:h*y,w:k*iw,h:k*ih,k,draw,flip:!wide && i===1 };
  });
}

function landscape(c,w,h,poses,missing) {
  meadow(c,w,h);
  poses.forEach((p,i)=>{
    c.save();
    c.translate(p.x,p.y);
    if (i===missing) c.globalAlpha=.21;
    oval(c,'#4f4c202a',0,p.h*.46,p.w*.51,p.h*.079);
    oval(c,'#413c1729',-p.w*.03,p.h*.48,p.w*.35,p.h*.046);
    if (p.flip) c.scale(-1,1);
    c.translate(-p.w/2,-p.h/2);
    c.scale(p.k,p.k);
    c.lineCap='round';
    p.draw(c);
    c.restore();
  });
}

// Anchor each route on the near side of the two animals. Use a diamond on
// phones so both chains remain readable without intersecting the drawings.
function arrow(c,a,b,wide,upper,mode,phase) {
  const side=upper?-1:1;
  const toFox=b.draw===fox;
  let x,y,u,v;
  if (wide) {
    x=a.x+a.w*.49;
    y=a.y+side*a.h*(toFox ? -.1 : .16);
    u=b.x-b.w*.52;
    v=b.y+side*b.h*(toFox ? .17 : -.17);
  } else if (toFox) {
    x=a.x+side*a.w*.31;
    y=a.y-a.h*(upper ? .34 : .53);
    u=b.x+side*b.w*.33;
    v=b.y+b.h*.405;
  } else {
    x=a.x+side*a.w*.425;
    y=a.y-a.h*.2;
    u=b.x-side*b.w*.1;
    v=b.y+b.h*.5+6;
  }
  const bend=Math.min(26,Math.hypot(x-u,y-v)*.16);
  const midX=(x+u)/2+(wide?0:side*bend);
  const midY=(y+v)/2+(wide?side*bend:toFox?-bend:0);
  const track='M'+x+' '+y+'Q'+midX+' '+midY+' '+u+' '+v;
  const color=mode==='fed'?'#13604e':'#665840';
  c.save();
  c.lineJoin=c.lineCap='round';
  if (mode==='unfed') c.setLineDash([5,6]);
  path(c,'#fffbe7',track,wide?8:6.5);
  path(c,color,track,wide?4:3.2);
  c.setLineDash([]);
  if (mode==='fed') {
    const z=1-phase;
    const px=x*z*z+2*midX*z*phase+u*phase*phase;
    const py=y*z*z+2*midY*z*phase+v*phase*phase;
    oval(c,color,px,py,wide?7:5);
    oval(c,'#faca57',px,py,wide?4.7:3.5);
  }
  c.translate(u,v);
  c.rotate(Math.atan2(v-midY,u-midX));
  if (!wide) c.scale(.8,.8);
  path(c,'#fffae6','M-11 -8L0 0L-11 8',8);
  path(c,color,'M-11 -8L0 0L-11 8',4.6);
  c.restore();
}

function mark(c,p) {
  c.beginPath();
  c.ellipse(p.x,p.y+p.h*.46,p.w*.515,p.h*.08,0,0,Math.PI*2);
  c.strokeStyle='#fffbe4';
  c.lineWidth=6;
  c.stroke();
  c.strokeStyle='#125b48';
  c.lineWidth=3;
  c.stroke();
}

export function foodweb({s,t,caption,status,note,button,sound}) {
  s.found??=[0]; // a single worked example
  s.missing??=-1;
  s.selected??=-1;
  const complete=()=>s.found.length===links.length;
  const labels=names.map(pair=>t(...pair));
  const buttons=labels.map((name,i)=>button(name,()=>choose(i)));
  let poses=[],drag,phase=.3,background;
  note(t('草的能量能到达赤狐吗？','How does grass fuel a fox?'),
    t('青草用阳光的能量制造糖。箭头从食物指向吃它的动物，黄点表示食物中的能量沿箭头传递。每一步都有能量用于生命活动，最终以热等形式散失。真菌和细菌能分解遗体，让养分回到土里。能量和养分走的路不一样。',
      'Grass uses sunlight to make sugars. Arrows point from food to eater. Gold dots trace energy in food. At each step organisms use some energy to live and release heat. Fungi and bacteria break down dead matter, returning nutrients to soil. Nutrients can cycle, while energy flows through.'),
    t('这里选了英国草地上的四种生物，大小没有按比例画。连好后，试着先拿掉田鼠，再换成拿掉青草。虚线表示仍能捕食，但这条路没有新的青草能量传来。真实食物网里赤狐还吃其他食物，图中没画全，也不预测数量变化。散步时找一片有虫咬痕的叶子，想想箭头该怎么画。',
      'These four species share British grasslands and are shown at different scales. Once connected, try removing the vole, then the grass. A dashed line means predation is still possible but no new energy comes from grass. Foxes also eat other foods. This web is incomplete and does not predict animal numbers. Look for a nibbled leaf on a walk. Which way would its arrow point?'));
  function update(message) {
    const done=complete();
    caption(t('草地食物网','Meadow food web'),
      done?t('点一点，少了它会怎样？','Tap to remove or bring back'):
        t('先点食物，再点吃它的动物','Tap food, then its eater'),
      done?t('试着拿掉一种生物，看看青草的能量还能传给谁。','Take one away. Where can energy from grass still go?'):
        t('兔子吃草。点一下青草，再点另一种吃草的动物。想想看，谁吃兔子和田鼠？','Rabbits eat grass. Tap the grass, then another animal that eats it. Who eats rabbits and voles?'));
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===(done?s.missing:s.selected)));
      b.setAttribute('aria-label',done?
        (i===s.missing?t('放回','Restore '):t('移走','Remove '))+labels[i]:labels[i]);
    });
    if (done) {
      status([
        t('两条食物链，织成一张网','Two chains make a web'),
        t('没了草，两条链都断了','No grass, no new energy on either path'),
        t('没有兔子，赤狐还能吃田鼠','No rabbits? The fox can eat voles'),
        t('没有田鼠，赤狐还能吃兔子','No voles? The fox can eat rabbits'),
        t('没有赤狐，兔子和田鼠仍然吃草','No fox? Rabbits and voles still graze'),
      ][s.missing+1]);
    } else {
      if (s.selected!==-1) message=t('谁吃'+labels[s.selected]+'？','What eats '+['grass','rabbits','voles'][s.selected]+'?');
      else if (!message && s.found.includes(1)) message=t('赤狐吃什么？','What does the fox eat?');
      status((message||t('兔子吃草，谁还吃草？','Who else eats grass?'))+'  ·  '+s.found.length+'/4');
    }
  }
  function choose(i,from=s.selected) {
    if (complete() || from===-1 || from===i) sound();
    if (complete()) {
      s.missing=s.missing===i?-1:i;
      background=null;
      return update();
    }
    s.selected=-1;
    if (from===-1) {
      if (i===3) return update(t('从赤狐的食物开始','Start with the fox’s food'));
      s.selected=i;
      return update();
    }
    if (i===from) return update();
    const result=connect(s.found,from,i);
    if (result!=='new') sound();
    switch (result) {
      case 'new':
        sound(complete()?'win':'snap');
        phase=0;
        return update(t(labels[i]+'吃'+labels[from], labels[from]+' → '+labels[i]));
      case 'reverse':
        return update(t('方向反了，先选食物','Go the other way. Start with food'));
      case 'repeat':
        return update(t('已经连过啦，换一条路','Already linked. Try another pair'));
      case 'other':
        return update(t('找找谁吃草，谁吃小动物','Who grazes? Who hunts?'));
    }
  }
  update();
  function hit(x,y) {
    return poses.findIndex(p=>Math.abs(x-p.x)<=p.w*.54+6 && Math.abs(y-p.y)<=p.h*.53+6);
  }
  return {
    down(x,y) {
      const id=hit(x,y);
      if (id!==-1) drag={id,x,y};
    },
    move(x,y) {
      if (!drag || complete()) return;
      if (Math.hypot(x-drag.x,y-drag.y)>6) drag.point={x,y};
    },
    up(x,y) {
      if (!drag) return;
      const target=hit(x,y);
      if (target!==-1) {
        if (drag.id===target) choose(target);
        else if (!complete()) choose(target,drag.id);
      }
      drag=null;
    },
    cancel() { drag=null; },
    draw(c,w,h,dt,reduced) {
      const {width:bw,height:bh}=c.canvas;
      if (!background || background.width!==bw || background.height!==bh) {
        poses=layout(w,h);
        background=document.createElement('canvas');
        background.width=bw;
        background.height=bh;
        const ctx=background.getContext('2d');
        ctx.scale(bw/w,bh/h);
        landscape(ctx,w,h,poses,s.missing);
      }
      c.drawImage(background,0,0,w,h);
      if (!reduced) phase=(phase+dt*.64)%1;
      const energy=routes(s.found,s.missing);
      links.forEach(([a,b],i)=>{
        if (energy[i]!=='off') arrow(c,poses[a],poses[b],w>1.56*h,i%2===0,energy[i],reduced ? .38 : phase);
      });
      const focus=drag?.id??s.selected;
      if (focus!==-1) mark(c,poses[focus]);
      if (drag?.point) {
        const {x,y}=drag.point, start=poses[drag.id];
        const other=hit(x,y);
        if (other!==-1 && other!==drag.id) mark(c,poses[other]);
        const d='M'+start.x+' '+start.y+'L'+x+' '+y;
        c.setLineDash([7,6]);
        path(c,'#fffbea',d,6);
        path(c,'#164d40',d,3);
        c.setLineDash([]);
        oval(c,'#164d40',x,y,7);
        oval(c,'#f4ca56',x,y,4.5);
      }
      return !reduced && energy.includes('fed');
    },
  };
}
