import {clamp} from '../chemistry-core.js';
import {disc, ellipse, box, line, label, jade, paper, ink} from '../illustration.js';
import {sound} from '../audio.js';

// Royal Society of Chemistry, the rusty nail experiment and barrier coatings:
// https://edu.rsc.org/experiments/what-causes-iron-to-rust/434.article
// https://edu.rsc.org/experiments/preventing-rust/1763.article
// https://openstax.org/books/chemistry-atoms-first/pages/16-6-corrosion
// Water and O₂ must reach the metal. The two speeds control a picture of
// spreading patches, not a measured rate, mass loss or fraction corroded.
const samples={
  dry:   {name:['干空气','Dry air'], oxygen:true},
  sealed:{name:['无氧水','No O₂'], water:true},
  water: {name:['清水','Water'], water:true, oxygen:true},
  salt:  {name:['淡盐水','Salt water'], water:true, oxygen:true, salt:true},
  paint: {name:['涂漆铁钉','Painted'], water:true, oxygen:true, salt:true, paint:true},
};
const days=7;
export function tarnish(id,day) {
  const {water,oxygen,paint,salt}=samples[id];
  if (!water || !oxygen || paint) return 0;
  return Math.sqrt(clamp(day/days))*(salt?1:.52);
}

export function guide(t) {
  return [t('水里也有氧气吗？','Can there be oxygen in water?'),t(
    '点时间条的起点，猜猜哪根铁钉会生锈。先看清水，再换成无氧水。无氧水去掉了溶在水里的氧气（O₂），水分子（H₂O）里的氧原子还在。油层和瓶塞用来隔绝空气。铁接触水和氧气才容易生锈。淡盐水通常让它锈得更快，完整的漆层能把铁和盐水隔开。点下方按钮，会换上放了同样多天的另一瓶样品。锈斑和天数只作示意。尖钉实验只在屏幕上做。',
    'Rewind and predict which nails will rust. Compare water containing dissolved oxygen (O₂) with water from which the O₂ has been removed. Each H₂O molecule still contains its oxygen atom. Oil and a stopper keep air out. Rusting needs water and oxygen at the iron surface. Mild salt water usually speeds it up. Intact paint keeps the salt water off the metal. Each choice swaps in a different sample of the same age. The timing and patches are illustrative. Keep sharp nails on screen.'
  )];
}

// Fixed pits grow outwards as the timeline advances. Use the same pits on
// each nail and on rewind so that the samples can be compared side by side.
function rustTexture() {
  const w=52,h=480, image=new ImageData(w,h), cache=new Map();
  const field=new Float32Array(w*h);
  let seed=47;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const pits=Array.from({length:62},()=>[w*random(),h*random(),7+26*random()]);
  for (let i=0;i<field.length;i++) {
    const x=i%w,y=Math.floor(i/w);
    let d=Infinity;
    for (const [a,b,r] of pits) d=Math.min(d,((x-a)**2+(y-b)**2)/(r*r));
    const grit=random()-.5;
    field[i]=Math.sqrt(d)+.23*grit+.06*Math.sin(x*.7+y*.3)+.08*Math.cos(y*.45);
    const depth=clamp(.4+grit+field[i]*.25);
    image.data[i*4]=99+139*depth;
    image.data[i*4+1]=36+94*depth;
    image.data[i*4+2]=14+34*depth;
  }
  return progress=>{
    if (cache.has(progress)) return cache.get(progress);
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    for (let i=0;i<field.length;i++) image.data[i*4+3]=255*clamp((progress-field[i])*9);
    canvas.getContext('2d').putImageData(image,0,0);
    cache.set(progress,canvas);
    return canvas;
  };
}

function finish(c,r,colors) {
  const g=c.createLinearGradient(-r,0,r,0);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}

function nail(c,height,width,paint,texture) {
  c.save();
  // The tip rests on the bottom, the head against the left wall.
  const length=Math.hypot(height,width);
  c.rotate(-Math.atan2(width,height));
  c.scale(length/180,length/180);
  const metal=paint?['#17514e','#75bbaf','#37877d','#24605d','#143f42']:
    ['#494e50','#e4eded','#a1afb5','#707e85','#424346'];
  const edge=metal[4];
  const shaft=new Path2D('M-9 -176H9V-27L0 0 -9 -27Z');
  c.fillStyle=finish(c,9,metal);c.fill(shaft);
  c.lineWidth=1;c.strokeStyle=edge;c.stroke(shaft);
  c.save();c.clip(shaft);
  c.fillStyle='#0003';c.fill(new Path2D('M-3 -22L9 -28V0H0Z'));
  c.fillStyle='#fff7';c.fill(new Path2D('M-10 -28L-3 -22L0 0H-10Z'));
  for (let i=0;i<5;i++) {
    const y=-163+i*4.2;
    line(c,-9,y,9,y+1,'#15161288',1.1);
    line(c,-9,y+1,9,y+2,'#ffffff88',1);
  }
  if (texture) {
    c.drawImage(texture,-9,-173,18,173);
    c.fillStyle=finish(c,9,['#371b0d55','#ffc58926','#ffffff00','#371b0d33','#371b0d99']);
    c.fill(shaft);
  }
  c.restore();
  box(c,-21,-180,42,9,2,finish(c,21,metal),edge,.9);
  if (texture) c.drawImage(texture,0,211,52,12,-20,-180,40,9);
  ellipse(c,0,-180,21,4,metal[2],edge,.9);
  c.save();c.clip();
  if (texture) c.drawImage(texture,0,198,52,12,-21,-184,42,8);
  for(let x=-22;x<30;x+=3) {
    line(c,x,-185,x-6,-175,'#0004',.7);
    line(c,x,-185,x+6,-175,'#fff7',.7);
  }
  c.restore();
  c.restore();
}

function jar(c,x,bottom,r,height,sample,progress,texture) {
  c.save();
  c.translate(x,bottom);
  c.scale(r/50,r/50);
  const h=height*50/r, top=24-h;
  const wall='#54716e',cap=!sample.water||!sample.oxygen;
  const body=new Path2D();
  body.moveTo(-39,top);body.lineTo(-39,top+12);
  body.bezierCurveTo(-39,top+19,-50,top+18,-50,top+31);
  body.lineTo(-50,-9);
  body.bezierCurveTo(-50,5,50,5,50,-9);
  body.lineTo(50,top+31);
  body.bezierCurveTo(50,top+18,39,top+19,39,top+12);
  body.lineTo(39,top);body.closePath();
  ellipse(c,4,1,53,6,'#45280e62');
  ellipse(c,0,-8,49,8,'#94aba633',wall,.9);
  ellipse(c,0,-11,44,6,'#e5f2ec77','#fff9',1.6);
  c.fillStyle=finish(c,50,['#40686c55','#ffffff88','#edf9ee66','#ffffffe0','#527f8544']);
  c.fill(body);
  c.strokeStyle=wall;c.lineWidth=1;c.stroke(body);
  const level=top+42;
  if(sample.water) {
    box(c,-46,level,92,-9-level,3,finish(c,46,['#679ea9a6','#b0eded99','#8ad1d699','#72b3c3b0']));
    ellipse(c,0,level,46,6,'#b7e9e8','#477078',.9);
    ellipse(c,0,-11,46,6,'#56858455','#50797b',.8);
    if (!sample.oxygen) {
      box(c,-46,level-10,92,10,0,'#dfa445ac');
      ellipse(c,0,level-10,46,5,'#efd080','#9e7235',.95);
    }
  }
  if (progress>0) {
    // Fine detached flakes collect on the bottom of the jar.
    for(let i=0;i<90*progress;i++) {
      ellipse(c,41*Math.sin(i*13.6),-11+3*Math.cos(i*1.5),.5+i%3,.5+i%2,'#a74213ae');
    }
  }
  c.save();c.translate(30,-11);
  const length=-level-26;
  nail(c,length,73-.11*length,sample.paint,progress>0?texture(progress):null);
  c.restore();
  if(sample.water) {
    c.beginPath();c.ellipse(0,level,46,6,0,0,Math.PI);
    c.strokeStyle='#fcffff';c.lineWidth=1.6;c.stroke();
    c.beginPath();c.ellipse(0,level+1.5,46,6,0,0,Math.PI);
    c.strokeStyle='#28617299';c.lineWidth=1;c.stroke();
  }
  // Broad window reflections along the curves of the glass.
  line(c,-42,top+34,-42,-19,'#ffffffad',4.4);
  line(c,-37,top+32,-37,top+79,'#ffffffb3',1.8);
  line(c,45,top+32,45,-16,'#ffffffaf',2.5);
  line(c,41,top+34,41,-16,'#3c65683a',1.8);
  ellipse(c,0,top,42,6,'#e6ffff99',wall,1.1);
  if(cap) {
    box(c,-36,top-16,72,25,3,finish(c,36,['#8e502d','#cc8c53','#ab7649','#805537']), '#6a4428');
    for(let i=0;i<130;i++) {
      const x=32*Math.sin(i*47),y=top-14+20*(i*.371%1);
      ellipse(c,x,y,i%3*.61+.4,.49,i%4?'#723e1a99':'#ffe9c47d');
    }
    ellipse(c,0,top-16,36,5,'#dea76b','#774c2c');
  } else ellipse(c,0,top,37,3.4,'#6b807d66',wall,.8);
  c.beginPath();c.ellipse(0,top+1,42,6,0,0,Math.PI);
  c.strokeStyle='#396669';c.lineWidth=3.8;c.stroke();
  c.strokeStyle='#fff';c.lineWidth=2.3;c.stroke();
  c.restore();
}

function rack(c,x,y,w) {
  const left=x-w/2;
  ellipse(c,x+3,y+45,w/2,10,'#41220655');
  box(c,left,y-15,w,62,9,'#744528','#5e412c');
  box(c,left,y-17,w,24,8,'#c28b52','#784822');
  box(c,left,y+8,w,35,5,'#915a36');
  for(let i=0;i<30;i++){
    const gy=y+9+i;
    line(c,left+3+(i*7%15)*w/30,gy,x+(i*11%17)*w/35,gy+.7,i%3?'#49200536':'#ffe6bd30',.8);
  }
  line(c,left+7,y+6,left+w-7,y+6,'#f3c38a',2);
  line(c,left+7,y+42,left+w-7,y+42,'#c18d5f',1);
}

function nameplate(c,x,y,w,name,selected) {
  const width=Math.min(169,w-11);
  box(c,x-width/2,y-16,width,32,6,'#3b2116');
  box(c,x-width/2,y-17,width,31,6,selected?jade:'#fff3d9','#e4bc7f',2);
  if(width>115) {
    for(const side of [-1,1]) {
      const tx=x+side*(width/2-8);
      disc(c,tx,y-1,3,'#ddb97a','#795423');
      line(c,tx-1,y-2,tx+1,y,'#704217');
    }
  }
  label(c,name,x,y-1,selected?paper:ink,width>135?17:width>101?14:12);
}

function timeline(c,y,x1,x2,day,playing) {
  const px=x1-47;
  box(c,px-25,y-26,x2-px+48,55,15,'#52372055');
  box(c,px-25,y-28,x2-px+48,55,15,'#fffaf0','#a67d49',1.1);
  disc(c,px,y,19,jade);
  c.save();c.translate(px,y);
  if(playing) {
    box(c,-6,-7,4,14,1,paper);box(c,2,-7,4,14,1,paper);
  } else {
    c.fillStyle=paper;
    c.fill(new Path2D('M-5 -8L8 0 -5 8Z'));
  }
  c.restore();
  const x=x1+day/days*(x2-x1);
  line(c,x1,y-7,x2,y-7,'#ccc1ae',5);
  line(c,x1,y-7,x,y-7,jade,5);
  for(let d=0;d<=days;d++){
    const tx=x1+d/days*(x2-x1);
    disc(c,tx,y-7,3,d<day?jade:'#897755');
    label(c,d,tx,y+13,d===day?jade:ink,d===day?16:13,d===day?800:500);
  }
  disc(c,x,y-7,11,paper,jade,2.4);
  for(const dx of [-3,0,3]) line(c,x+dx,y-11,x+dx,y-3,jade,1.4);
}

export function rust({state,t,reading,controls,button,target,request}) {
  const initial=()=>({jars:['dry','water','salt'],day:0,selected:1});
  if(!state.jars) Object.assign(state,initial(),{day:3});
  const texture=rustTexture();
  const positions=[];
  let bottom,r,height,spacing,x1,x2,y,playing=false,elapsed=0,inspecting=false;
  const jars=state.jars.map((_,i)=>target('jar',String(i),'',()=>select(i)));
  const play=target('rust','play','',toggle);
  const slider=target('rust','time','',()=>seek((state.day+1)%(days+1)));
  slider.setAttribute('role','slider');
  slider.setAttribute('aria-label',t('天数','Days'));
  slider.setAttribute('aria-valuemin','0');
  slider.setAttribute('aria-valuemax',days);
  slider.onkeydown=e=>{
    const d=state.day;
    const value={ArrowLeft:d-1,ArrowDown:d-1,ArrowUp:d+1,ArrowRight:d+1,Home:0,End:days}[e.key];
    if(value!==undefined) {e.preventDefault();seek(value)}
  };
  const choices=Object.entries(samples).map(([id,sample])=>{
    const b=button(controls,t(...sample.name),()=>{
      state.jars[state.selected]=id;
      inspecting=true;
      sound('glass');sync();request();
    });
    b.dataset.rust=id;
    return b;
  });
  function sync() {
    const {selected,day}=state;
    const id=state.jars[selected], score=tarnish(id,day);
    const date=day?t('第 '+day+' 天','Day '+day):t('刚放入','Start');
    const result=day===0?t('哪根会锈？','Which rusts?'):
      score===0?t('没生锈','No rust'):score<.55?t('有锈斑','Rust spots'):t('大片锈斑','More rust');
    const clue={
      dry:t('空气里缺了水','No moisture'),
      sealed:t('水中没有溶解的氧气','No O₂ in water'),
      water:t('清水里也溶有氧气','O₂ in water'),
      salt:t('淡盐水让铁锈得更快','Salt speeds it'),
      paint:t('漆把盐水挡在外面','Paint protects'),
    };
    reading(date,result,inspecting&&day?clue[id]:t('点瓶选样，点时间条选天数','Tap a jar and a day'));
    choices.forEach(b=>b.setAttribute('aria-pressed',b.dataset.rust===id));
    jars.forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===selected);
      b.setAttribute('aria-label',(i+1)+' · '+t(...samples[state.jars[i]].name));
    });
    play.setAttribute('aria-label',playing?t('暂停','Pause'):t('播放','Play'));
    slider.setAttribute('aria-valuenow',day);
    slider.setAttribute('aria-valuetext',date);
  }
  function select(i) {
    state.selected=i;
    inspecting=true;
    sound();sync();request();
  }
  function seek(day) {
    playing=false;state.day=clamp(day,0,days);
    sync();request();
  }
  function toggle() {
    playing=!playing;
    elapsed=0;
    if(playing&&state.day===days) state.day=0;
    sound('snap');sync();request();
  }
  function scrub(p) {
    const day=Math.round(days*clamp((p.x-x1)/(x2-x1)));
    if(day!==state.day||playing) seek(day);
  }
  sync();
  return {
    reset(){Object.assign(state,initial());inspecting=false;seek(0)},
    layout(w,h) {
      bottom=h-140;
      const sideRoom=w/2-(bottom-20)*.257*4;
      const top=sideRoom>248?20:w>780?117:96;
      height=Math.min(bottom-top,w*.76);
      r=Math.min((w-30)/7.1,height*.257);
      spacing=Math.min((w-18)/3,3*r);
      jars.forEach((b,i)=>{
        const x=positions[i]=w/2+(i-1)*spacing;
        b.position(x,bottom-height/2+23,spacing-6,height+46);
      });
      const half=Math.min(w/2-11,spacing*1.42);
      x1=w/2-half+72;x2=w/2+half-23;y=h-44;
      play.position(x1-47,y,46,48);
      slider.position((x1+x2)/2,y,x2-x1+40,50);
    },
    start(id,p){if(id==='time') scrub(p)},
    drag(id,p){if(id==='time') scrub(p)},
    end(id,p,moved,cancel) {
      if(cancel) return;
      if(id==='time') {scrub(p);sound()}
      else if(id==='play') toggle();
      else select(+id);
    },
    update(dt,time,reduced) {
      if(!playing) return false;
      elapsed+=dt;
      if(elapsed>=.77||reduced) {
        elapsed=0;
        state.day=reduced?days:state.day+1;
        if(state.day>=days) playing=false;
        sync();
      }
      return playing;
    },
    draw(c,w) {
      rack(c,w/2,bottom,3*spacing+8);
      state.jars.forEach((id,i)=>{
        const sample=samples[id];
        jar(c,positions[i],bottom-3,r,height,sample,tarnish(id,state.day),texture);
        nameplate(c,positions[i],bottom+26,spacing,t(...sample.name),i===state.selected);
      });
      timeline(c,y,x1,x2,state.day,playing);
    }
  };
}
