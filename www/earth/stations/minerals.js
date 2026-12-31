import {T, tau, vec, random, clamp, smoothstep, texture, paint, rock, group, mesh, box,
  drum, disc, ball, contact, bake, brass, walnut, bronze, hitBox, particles} from '../craft.js';

// Mohs index minerals and the direction of a scratch test:
// https://www.nps.gov/articles/mohs-hardness-scale.htm
// https://4cs.gia.edu/en-us/blog/mohs-scale/
// A soft point can leave loose powder on a harder surface:
// https://www2.tulane.edu/~sanelson/eens211/physprop.htm
// Crystal habits and colours (golden calcite, green fluorite, amethyst):
// https://nhmu.utah.edu/articles/what-is-calcite
// https://commonminerals.esci.umn.edu/minerals-f/fluorite
// https://commonminerals.esci.umn.edu/minerals-o-s/quartz
const spacing=3.42;
const labelFont='bold 119px "PingFang SC","Noto Sans CJK SC","Lucca Han",sans-serif';
const stones=[
  {name:['方解石','Calcite'],mohs:3,colour:'#d38226',dark:'#743812',light:'#fff3cf'},
  {name:['萤石','Fluorite'],mohs:4,colour:'#289d8c',dark:'#153a59',light:'#b9f6dc'},
  {name:['石英','Quartz'],mohs:7,colour:'#8252aa',dark:'#36135c',light:'#ede3fd'},
];

// Impressions of internal fracture planes and growth zoning below the glossy
// faces. Build these once so the inclusions turn with each specimen.
function crystalMap(index,rand) {
  const {colour,dark,light}=stones[index];
  return texture(512,512,(c,w,h)=>{
    c.fillStyle=colour;
    c.fillRect(0,0,w,h);
    for (let i=0;i<840;i++) {
      const x=w*rand(),y=h*rand(),s=5+138*rand()**4;
      c.globalAlpha=.04+rand()**3*.16;
      c.fillStyle=i%2 ? light:dark;
      c.beginPath();
      c.moveTo(x,y);
      c.lineTo(x-s*rand(),y+s*.64);
      c.lineTo(x-s*.75,y+s*.75);
      c.lineTo(x-s*rand()*1.7,y+s*rand());
      c.fill();
    }
    // Square bands in cubic fluorite, fine horizontal striae on quartz.
    for (let i=0;i<124;i++) {
      c.strokeStyle=rand()>.5 ? light:dark;
      c.lineWidth=rand()**7*(index===2?5:48)+.6;
      c.globalAlpha=.01+rand()**3*.23;
      const d=rand()*105;
      if (index===1) c.strokeRect(d,d,w-d*2,h-d*2);
      else {
        const y=h*rand();
        c.beginPath();
        c.moveTo(0,y);
        c.lineTo(w*rand(),y-(index===0?d:0));
        c.stroke();
      }
    }
    for (let i=0;i<3000;i++) {
      c.fillStyle=i%4 ? '#fff':dark;
      c.globalAlpha=rand()**2*.58;
      const size=rand()**5*3+.5;
      c.fillRect(w*rand(),h*rand(),size,size*rand());
    }
    c.globalAlpha=.7;
    c.strokeStyle=light;
    c.lineWidth=5;
    c.strokeRect(0,0,w,h);
  });
}

// One clear face of each large crystal is reserved for testing. Give the
// stylus and the groove its local coordinate frame, even on a tilted face.
function grow(parent,index,mat,pos,size,angles,height) {
  const shape=group(parent,pos);
  shape.rotation.set(...angles);
  const face=group(shape);
  if (index===2) {
    const radius=size/2;
    const body=new T.CylinderGeometry(radius,radius,height,6,1,true,-tau/12);
    const tip=new T.ConeGeometry(radius,radius*1.08,6,1,true,-tau/12);
    for (const g of [body,tip]) {
      const uv=g.attributes.uv;
      for (let i=0;i<uv.count;i++) uv.setX(i,uv.getX(i)*6);
    }
    mesh(shape,body,mat);
    mesh(shape,tip,mat,[0,(height+radius*1.08)/2,0]);
    face.position.z=radius*Math.cos(tau/12);
  } else {
    const {geometry}=box(shape,mat,[0,0,0],size,size,size,size*.009);
    if (index===0) {
      // Turn equal cube edges into rhombohedral axes, keeping x horizontal.
      const shear=new T.Matrix4().set(
        1,.259,-.259,0,
        0,.966, .337,0,
        0,   0, .905,0,
        0,   0,    0,1);
      geometry.applyMatrix4(shear);
      face.position.set(0,0,size/2).applyMatrix4(shear);
    } else face.position.z=size/2;
  }
  return face;
}

function specimen(root,i) {
  const rand=random(358+i*11), stand=group(root,[(i-1)*spacing,0,0]);
  const base=group(stand);
  contact(stand,[.09,.05,.06],4.5,4.8);
  box(base,walnut,[0,.401,0],3.17,.72,3.27,.087);
  box(base,brass,[0,.764,0],3.14,.063,3.25,.03);
  box(base,0x344640,[0,.815,0],3.03,.065,3.13,.03);
  box(base,brass,[0,.41,1.625],2.96,.633,.052,.02);
  for (const side of [-1,1]) disc(base,bronze,[side*1.39,.41,1.659],.053,.025);

  // A low, uneven bed of host rock and smaller intergrown crystals.
  const matrix=[0x5d5552,0x978675,0xb4aaa0,0x77716e].map(rock);
  ball(base,matrix[0],[0,1.046,0],1.44,.64,1.31,true);
  for (let k=0;k<98;k++) {
    const a=tau*rand(),d=1.29-rand()*.38,r=.103+rand()*.216;
    const pebble=ball(base,matrix[k%4],[Math.cos(a)*d,1.006+rand()*.13,Math.sin(a)*d],r,r*1.28,r,true);
    pebble.rotation.set(rand(),rand(),rand());
  }
  const material=paint(0xffffff,{map:crystalMap(i,rand),flatShading:true,roughness:.25});
  const face=grow(base,i,material,...[
    [[.035,2.332,-.018],2.08,[-.295,-.151,.15]],
    [[0,2.484,-.13],2.375,[.168,.264,-.153]],
    [[0,2.556,-.095],2.05,[-.05,.052,-.08],2.642],
  ][i]);
  // bake() merges the geometry, so keep the face transform separately.
  stand.attach(face);
  for (const side of [-1,1]) {
    const angle=rand()*.38;
    grow(base,i,material,[side*.79,1.948,-.67],1.24,[.22,side*.67,-side*angle],1.78);
    grow(base,i,material,[side*1.02,1.484,.44],.943,[.28,-side*.41,-side*.29],1.47);
  }
  for (let k=0;k<17;k++) {
    const a=k/16*Math.PI, d=1.127+rand()*.153, s=.215+rand()*.32;
    grow(base,i,material,[Math.cos(a)*d,1.18+rand()*.19,Math.sin(a)*d],
      s,[rand()*.6,rand(),-.5+rand()],s*1.064);
  }
  bake(base);

  // Inset enamel nameplate. The lettering follows the bench on rotation.
  const map=texture(768,156,()=>{});
  const label=mesh(stand,new T.PlaneGeometry(2.59,.55),
    new T.MeshBasicMaterial({map,toneMapped:false}),[0,.41,1.654]);
  let last;
  function identify(text,selected,repaint) {
    if (!repaint && last===text+selected) return;
    last=text+selected;
    const c=map.image.getContext('2d');
    c.fillStyle=selected?'#245e52':'#fff7df';
    c.fillRect(0,0,768,156);
    c.fillStyle=selected?'#fff7df':'#352918';
    c.font=labelFont;
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillText(text+'  '+stones[i].mohs,384,83,734);
    label.material.map.needsUpdate=true;
  }
  const targets=[];
  base.traverse(o=>{if (o.isMesh) targets.push(o);});
  targets.push(label);
  const pad=hitBox(stand,[0,2,.1],3.26,3.95,2.6);
  return {stand,face,material,identify,targets,pad};
}

function stylus(parent) {
  const tool=group(parent), handle=group(tool);
  drum(handle,bronze,[0,.608,0],.245,.26,.226);
  drum(handle,walnut,[0,1.047,0],.232,.68,.186);
  for (const y of [.507,.715,1.328]) drum(handle,brass,[0,y,0],y<1?.256:.204,.069);
  ball(handle,walnut,[0,1.38,0],.197,.087,.197);
  bake(handle);
  const point=drum(tool,brass,[0,.261,0],.008,.522,.214,6);
  return {tool,point};
}

function minerals({root,$,showText,t,sound,announce,refresh}) {
  const samples=stones.map((_,i)=>specimen(root,i));
  // On devices without a Chinese system font, repaint the cached nameplates
  // when the same local Han slices used by the buttons have arrived.
  let repaint=false;
  const names=stones.map(stone=>stone.name[0]).join('');
  if (document.fonts && !document.fonts.check(labelFont,names)) {
    document.fonts.load(labelFont,names).then(()=>{repaint=true; refresh();});
  }
  const buttons=samples.map((_,i)=>$('#minerals-'+i)), swap=$('#minerals-swap');
  const {tool,point}=stylus(root);
  const groove=group(root);
  groove.rotation.z=-.754;
  groove.position.set(-.52,.49,.018);
  // Bright broken rim above the dark furrow, exaggerated at phone scale.
  box(groove,0x342636,[.5,0,.012],1,.097,.025);
  box(groove,0xfff7ec,[.5,.055,.025],1,.048,.02);
  const dust=particles(root,19,0xfff6df);
  let from,to,time,drag,approach;
  const name=i=>t(...stones[i].name);
  const caption=i=>name(i)+' '+stones[i].mohs;
  const outcome=()=>stones[from].mohs>stones[to].mohs;
  const result=()=>outcome()?t('有划痕','Scratched'):t('无划痕','No scratch');

  function choose(i) {
    from=i;
    to=drag=null;
    if (i!==null) {
      announce(t('用'+name(i)+'划哪一块？','Test '+name(i)+' on which stone?'));
      sound('clink');
    }
  }
  function test(a,b) {
    from=a;
    to=b;
    samples[b].face.add(groove);
    approach=drag?.position ?? samples[a].stand.position.clone().add(vec(0,2.86,1.72));
    drag=null;
    time=0;
    announce(name(a)+' → '+name(b)+' · '+result());
    sound('brush');
  }
  function tap(i) {
    if (from===null || to!==null) choose(i);
    else if (from===i) choose(null);
    else test(from,i);
  }
  buttons.forEach((b,i)=>b.onclick=()=>tap(i));
  swap.onclick=()=>{if (to!==null) test(to,from);};

  return {
    span:6.8,
    peak:vec(3.45,5,-.96),
    targets:samples.flatMap(s=>s.targets),
    fallbackTargets:samples.map(s=>s.pad),
    reset() {choose(null);},
    grab(part,hit) {
      const i=samples.findIndex(s=>s.pad===part || s.targets.includes(part));
      // Project the drag onto the front plane of a turned workbench.
      const p=root.worldToLocal(hit.clone()), m=root.matrixWorld.elements;
      return {
        tap:()=>tap(i),
        move(dx,dy) {
          if (!drag) choose(i);
          const x=p.x+dx/m[0], y=p.y+(dy-dx*m[1]/m[0])/m[5];
          const target=Math.round(x/spacing)+1;
          drag={
            position:vec(clamp(x,-4.86,4.86),clamp(y,.58,3.94),1.8),
            target:target!==i && samples[target] ? target:null,
          };
        },
        end(cancelled) {
          if (cancelled) choose(null);
          else if (drag?.target!=null) test(i,drag.target);
          drag=null;
        },
      };
    },
    moving:()=>to!==null && time<1,
    update(dt,reduced) {
      const active=to??drag?.target;
      const a=from===null ? t('莫氏硬度 1–10','Mohs scale 1–10'):caption(from)+' → '+(active==null?'?':caption(active));
      showText('#minerals-pair',a);
      showText('#minerals-result',to!==null ? result() :
        from===null?t('先选一块','Pick one'):drag?.target!=null?t('松手划一划','Release'):t('再选一块','Pick another'));
      swap.disabled=to===null;
      for (const [i,sample] of samples.entries()) {
        buttons[i].setAttribute('aria-pressed',i===from);
        sample.identify(name(i),i===from || i===active,repaint);
      }
      repaint=false;

      dust.draw(0);
      tool.visible=groove.visible=false;
      if (from===null) return;
      tool.visible=true;
      point.material=samples[from].material;
      if (to===null) {
        tool.position.copy(drag?.position??vec(samples[from].stand.position.x,2.62,1.69));
      } else {
        time=reduced?1:Math.min(1,time+dt*.98);
        const u=smoothstep(time,.29,.8), length=1.43;
        groove.scale.x=u*length;
        groove.visible=outcome() && u>0;
        const contact=groove.localToWorld(vec(1,0,.04));
        root.worldToLocal(contact);
        tool.position.lerpVectors(approach,contact,smoothstep(time,0,.29));
        tool.position.z+=.68*Math.sin(Math.PI*smoothstep(time,0,.29));
        tool.visible=time<1;
        // Loose grains can fall away in either direction of the test.
        // Only the harder point leaves a permanent furrow underneath.
        if (u>0 && !reduced && time<1) {
          for (let k=0;k<19;k++) {
            const f=clamp((time-.29-k*.025)*4.7,0,1);
            dust.put(k,contact.x-f*(.23+Math.cos(k)*.38),contact.y-f*f*.69,contact.z+f*.266,
              .048*Math.sin(f*Math.PI));
          }
          dust.draw();
        }
      }
      tool.rotation.set(.51,0,.64*clamp(tool.position.x,-1,1));
      tool.scale.setScalar(to===null?1:1-smoothstep(time,.82,1));
    },
  };
}

export const exhibit={
  id:'minerals',title:['矿物硬度','Minerals'],
  hint:['依次点两块矿物，试硬度。','Tap two minerals to test hardness.'],
  guide:['试试用紫色的石英划绿色的萤石，再按「对调」。粉末落下后，哪次留下了沟？笔尖装着先选的矿物，每次都划在另一块矿物的干净表面。划痕放大了。莫氏硬度按抗划伤的能力从小到大排，方解石是 3，萤石是 4，石英是 7。数字表示顺序，不能用来算硬几倍。硬的矿物也可能摔碎。再找找看，哪块长得像方盒，哪块有六个侧面？',
    'Try purple quartz on green fluorite, then tap Swap. After the powder falls away, which way leaves a groove? A chip of the first mineral sits in the tip and tests a fresh face of the second. Scratches are enlarged. The Mohs scale ranks resistance to scratching. Calcite is 3, fluorite 4 and quartz 7. The steps vary in size. Even a hard mineral can break. Can you find a cube and a crystal with six sides around its point?'],
  readings:'<span><b id="minerals-pair"></b></span><span class="warm"><b id="minerals-result"></b></span>',
  controls:`<div class="strength" role="group" aria-label="依次选择两块矿物" data-label="Choose two minerals in order">
    ${stones.map((s,i)=>`<button id="minerals-${i}" data-en="${s.name[1]}">${s.name[0]}</button>`).join('')}
    </div><button class="green" id="minerals-swap" data-en="Swap">对调</button>`,
  build:minerals,
};
