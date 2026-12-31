import { T, tau, clamp, lerp, random, texture, group, mesh, paint, brass, bronze,
  walnut, oak, box, ball, disc, drum, ring, rod, contact, bake, hitBox } from '../craft.js';

// PREM (Dziewonski & Anderson, 1981), Table I: radii 6371, 3480 and 1221.5 km.
// https://lweb.cfa.harvard.edu/~lzeng/papers/PREM.pdf
// Use one representative continental crust, not a global mean or an oceanic column.
// https://pubs.usgs.gov/gip/dynamic/inside.html
// https://www.usgs.gov/faqs/are-tectonic-plates-floating-magma
// https://www.iris.edu/app/earths_layers_poster/desktop/index.html
const radius = 6371, crust = 30, mantle = radius-3480, outer = Math.round(radius-1221.5);
const layers = [
  { name:['地壳','Crust'], state:['固态岩石','Solid rock'], color:0x5f4836, sample:15 },
  { name:['地幔','Mantle'], state:['大多是固体','Mostly solid'], color:0xb84929, sample:1400 },
  { name:['外核','Outer core'], state:['液态金属','Liquid metal'], color:0xff942c, sample:4000 },
  { name:['内核','Inner core'], state:['固态金属','Solid metal'], color:0xffe5a2, sample:5800 },
];
export function layerAt(depth) {
  return layers[depth<crust ? 0 : depth<mantle ? 1 : depth<outer ? 2 : 3];
}

// Widen only the crust at the expense of the mantle. The two core boundaries
// and the centre stay put, and both the ruler and the drag use this same map.
export function distanceIn(depth, factor) {
  if (depth<=crust) return depth*factor;
  if (depth>=mantle) return depth;
  return lerp(crust*factor,mantle,(depth-crust)/(mantle-crust));
}
export function depthAt(distance, factor) {
  if (distance<=crust*factor) return distance/factor;
  if (distance>=mantle) return distance;
  return lerp(crust,mantle,(distance-crust*factor)/(mantle-crust*factor));
}

const R=3.16, x=-1.77, y=3.83, edge=1.22;
const toWorld=R/radius;
function stand(root) {
  const g=group(root,[x,0,0]);
  contact(g,[0,.045,0],4.76,3.56);
  drum(g,walnut,[0,.13,0],1.57,.19,1.51,64);
  drum(g,brass,[0,.234,0],1.46,.035,1.45,64);
  drum(g,walnut,[0,.314,0],1.43,.13,1.14,64);
  drum(g,bronze,[0,.466,0],.5,.22,.3);
  drum(g,brass,[0,.601,0],.32,.087,.4);
  for (const s of [-1,1]) {
    drum(g,brass,[0,y+s*(R+.15),0],.072,.3);
    drum(g,bronze,[0,y+s*(R+.055),0],.2,.12);
    drum(g,brass,[0,y+s*(R+.125),0],.145,.06);
  }
  const arc=(r,tint,thickness)=>{
    const rim=mesh(g,new T.TorusGeometry(r,thickness,10,100,Math.PI),tint,[0,y,0]);
    rim.rotation.z=Math.PI/2;
  };
  const r=R+.25;
  arc(r,bronze,.084);
  arc(r-.07,brass,.037);
  arc(r+.068,brass,.04);
  for (let i=-17;i<=17;i++) {
    const angle=i*Math.PI/36;
    const at=d=>[-Math.cos(angle)*(r+d),y+Math.sin(angle)*(r+d),.089];
    rod(g,brass,at(-.09),at(i%3 ? -.016 : .096),.013);
  }
  ball(g,brass,[0,y+r+.075,0],.107);
  bake(g);
}

function surface(globe,refresh) {
  // Earth Day Map / Solar System Scope, CC BY 4.0. Reuse the site's resized,
  // compressed and colour-adjusted map, with the longitude span of the missing wedge removed.
  // https://www.solarsystemscope.com/textures/  https://creativecommons.org/licenses/by/4.0/
  const shell=paint(0x306f89,{roughness:.48});
  const shape=new T.SphereGeometry(R,144,96,Math.PI,Math.PI+edge);
  const cover=mesh(globe,shape,shell);
  const url=new URL('../../astro/assets/textures/earth.webp',import.meta.url);
  new T.TextureLoader().load(url.href,map=>{
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=T.RepeatWrapping;
    map.repeat.x=(Math.PI+edge)/tau;
    map.offset.x=.925;
    map.anisotropy=4;
    shell.color.set(0xffffff);
    shell.map=map;
    shell.needsUpdate=true;
    refresh();
  });
  return cover;
}

// Distinct grain for the stony mantle and the liquid metal in the outer core.
// Painted streaks are visual cues, not extra geological boundaries.
function sectionPaint(index) {
  const liquid=index===2;
  const map=texture(512,512,(c,w,h)=>{
    const rand=random(index+807);
    c.fillStyle='#fff7ed';
    c.fillRect(0,0,w,h);
    for (let i=0;i<(liquid ? 890 : 480);i++) {
      const a=rand()*tau,r=rand()*256;
      c.beginPath();
      c.strokeStyle=i%3 ? '#45140f22' : '#74341533';
      c.lineWidth=.5+rand()**4*(liquid ? 9 : 4);
      const slope=rand()-.5;
      for (let k=0;k<24;k++) {
        const b=a+k*.029;
        const d=r+Math.sin(6*b)*12+Math.sin(b*12+r*.04)*4+slope*k+rand();
        c.lineTo(256+d*Math.cos(b),256+d*Math.sin(b));
      }
      c.stroke();
    }
    const count=liquid?1200:13500;
    for (let i=0;i<count;i++) {
      c.fillStyle=i%2?'#ffecd0':'#6027105a';
      c.beginPath();
      c.ellipse(rand()*w,rand()*h,.33+rand()**5*2.8,.2+rand(),rand()*tau,0,tau);
      c.fill();
    }
  });
  return paint(layers[index].color,{map, roughness:liquid ? .34 : .79});
}

function cutaway(root,refresh) {
  const globe=group(root,[x,y,0]);
  const skin=surface(globe,refresh);
  const faces=[];
  const inks=[paint(layers[0].color),sectionPaint(1),sectionPaint(2),paint(layers[3].color)];
  // One closed orange-slice cut, with a broad front face and a foreshortened side face.
  // Rebuild just the two affected rings for the two possible crust widths.
  for (const side of [0,1]) {
    const panel=group(globe);
    panel.rotation.y=side ? edge : 0;
    const start=side ? Math.PI/2 : -Math.PI/2;
    // Leave the return face in partial shade even without a GPU shadow map.
    const paints=side ? inks.map(ink=>{
      const copy=ink.clone();
      copy.color.multiplyScalar(.64);
      return copy;
    }) : inks;
    function face(i,outer,inner,factor) {
      const geometry=new T.RingGeometry(inner,outer,96,1,start,Math.PI);
      const piece=mesh(panel,geometry,paints[i]);
      faces.push({piece,factor});
    }
    const core=(radius-mantle)*toWorld, centre=(radius-outer)*toWorld;
    for (const factor of [1,12]) {
      const base=R-crust*factor*toWorld;
      face(0,R,base,factor);
      face(1,base,core,factor);
    }
    face(2,core,centre);
    face(3,centre,0);
  }
  return {
    skin, globe,
    show(factor) {
      const targets=[skin];
      for (const {piece,factor:f} of faces) {
        piece.visible=!f || f===factor;
        if (piece.visible) targets.push(piece);
      }
      return targets;
    },
  };
}

// A captive sliding pointer on a brass rail. The centre pin marks the depth.
function probe(root) {
  const g=group(root,[0,y,.13]);
  disc(g,bronze,[0,0,0],.333,.083);
  disc(g,0xb52d1b,[0,0,.095],.31,.146);
  ring(g,0xde4228,[0,0,.164],.277,.045);
  ring(g,brass,[0,0,.182],.113,.027);
  disc(g,0xfffbe9,[0,0,.195],.088,.042);
  for (const side of [-1,1]) {
    for (const dir of [-1,1]) {
      rod(g,0xfffbe9,[side*.19,dir*.072,.191],[side*.25,0,.191],.018);
    }
  }
  bake(g);
  const rail=group(root,[0,y,.065]);
  rod(rail,bronze,[x,0,0],[2.39,0,0],.054);
  rod(rail,brass,[x,0,.036],[2.38,0,.036],.032);
  bake(rail);
  const marks=[1,12].map(scale=>{
    const ticks=group(rail);
    for (let d=0;d<radius;d+=250) {
      const xx=x+R-distanceIn(d,scale)*toWorld;
      box(ticks,0x654528,[xx,0,.067],.012,d%1000 ? .045 : .09,.01);
    }
    return bake(ticks);
  });
  return {
    g,knob:hitBox(g,[0,0,.15],1.15,1.18,.42),
    scale(factor) {
      marks[0].visible=factor===1;
      marks[1].visible=factor===12;
    },
  };
}

function keys(root,refresh) {
  const stand=group(root,[3.48,0,-.23]);
  contact(stand,[0,.045,.08],4.1,2.61);
  box(stand,walnut,[0,.18,0],3.31,.28,1.7,.09);
  box(stand,brass,[0,.33,0],3.18,.05,1.58,.023);
  box(stand,oak,[0,.4,0],3.06,.13,1.41,.05);
  for (const a of [-1,1]) {
    drum(stand,bronze,[a*.97,.85,0],.095,.89);
    drum(stand,brass,[a*.97,.51,0],.2,.12,.145);
  }
  box(stand,walnut,[0,y,0],3.28,5.26,.48,.18);
  box(stand,brass,[0,y,.237],3.13,5.12,.084,.04);
  box(stand,oak,[0,y,.278],3.04,5.02,.095,.046);
  for (const a of [-1,1]) {
    disc(stand,bronze,[1.24*a,y,.34],.068,.031);
    disc(stand,brass,[1.24*a,y,.36],.044,.02);
  }
  box(stand,bronze,[0,y,.34],1.65,.18,.084,.04);
  for (let i=-4;i<=4;i++) box(stand,brass,[i*.157,y,.386],.028,i%2 ? .057 : .122,.014);
  bake(stand);
  const font='bold 90px "Noto Sans CJK SC", "PingFang SC", "Lucca Han", sans-serif';
  let current;
  document.fonts.load(font,layers.map(l=>l.name[0]).join('')).then(()=>{ current=null; refresh(); });
  const keys=layers.map((layer,i)=>{
    const g=group(stand,[0,y+[1.8,.755,-.755,-1.8][i],.4]);
    box(g,bronze,[0,0,0],2.86,.984,.24,.105);
    box(g,brass,[0,0,.112],2.78,.909,.128,.061);
    disc(g,bronze,[-1,0,.23],.289,.16);
    disc(g,layer.color,[-1,0,.325],.233,.071);
    ring(g,brass,[-1,0,.346],.242,.024);
    bake(g);
    const face=box(g,paint(0xfff3d6),[0,0,.185],2.68,.826,.142,.07);
    const label=texture(384,144,()=>{});
    const ink=new T.MeshBasicMaterial({map:label,transparent:true,depthWrite:false,toneMapped:false});
    mesh(g,new T.PlaneGeometry(1.91,.716),ink,[.302,0,.266]);
    return {g,face,label,ink,target:hitBox(g,[0,0,.28],2.95,1.035,.15)};
  });
  return {
    targets:keys.map(k=>k.target),
    show(t,layer) {
      const lang=t(0,1);
      keys.forEach(({g,face,label,ink},i)=>{
        const selected=layer===layers[i];
        g.position.z=selected ? .32 : .42;
        face.material.color.set(selected ? 0x19594e : 0xfff4db);
        ink.color.set(selected ? 0xfff9ed : 0x382715);
        if (lang===current) return;
        const c=label.image.getContext('2d');
        c.clearRect(0,0,384,144);
        c.fillStyle='white';
        c.font=lang ? 'bold 76px sans-serif' : font;
        c.textAlign='center';
        c.textBaseline='middle';
        c.fillText(layers[i].name[lang],192,71,375);
        label.needsUpdate=true;
      });
      current=lang;
    },
  };
}

function build({root,$,showText,t,sound,announce,refresh}) {
  stand(root);
  const cut=cutaway(root,refresh), probePart=probe(root), panel=keys(root,refresh);
  const slider=$('#layers-depth'), scale=$('#layers-scale');
  let depth, factor, targets;
  function setScale(value) {
    factor=value;
    probePart.scale(factor);
    scale.setAttribute('aria-pressed',factor===12);
    scale.classList.toggle('green',factor===12);
    targets=[probePart.knob,...panel.targets,...cut.show(factor)];
  }
  function setDepth(value) {
    const next=clamp(Math.round(value),0,radius);
    if (layerAt(depth)!==layerAt(next)) sound('clink');
    slider.value=depth=next;
  }
  function selectLayer(index) {
    const layer=layers[index];
    setDepth(layer.sample);
    announce(t(...layer.name)+' · '+t(...layer.state));
  }
  function advance() { selectLayer((layers.indexOf(layerAt(depth))+1)%layers.length); }
  slider.oninput=()=>setDepth(+slider.value);
  scale.onclick=()=>{
    sound();
    setScale(factor===1 ? 12 : 1);
    announce(factor===1 ? t('地壳恢复原比例','Crust to scale') : t('地壳画厚了十二倍','Crust shown 12 times thicker'));
  };
  $('#layers-next').onclick=advance;
  return {
    span:9.13,
    get targets() { return targets; },
    reset() {
      setScale(12);
      depth=layers[1].sample;
      slider.value=depth;
    },
    grab(part,point) {
      const key=panel.targets.indexOf(part);
      if (key!==-1) return {tap:()=>selectLayer(key)};
      if (part===cut.skin) return {tap:()=>selectLayer(0)};
      const grip=part===probePart.knob;
      const start=grip ? distanceIn(depth,factor) : (R-cut.globe.worldToLocal(point.clone()).length())/toWorld;
      const dxScale=Math.max(.6,root.matrixWorld.elements[0]);
      const move=dx=>setDepth(depthAt(start-dx/(toWorld*dxScale),factor));
      return {move,tap:grip ? advance : ()=>move(0)};
    },
    moving:()=>false,
    update() {
      const layer=layerAt(depth);
      probePart.g.position.x=x+R-distanceIn(depth,factor)*toWorld;
      panel.show(t,layer);
      showText('#layers-name',t(...layer.name));
      showText('#layers-state',t(...layer.state));
      showText('#layers-value',depth+' km');
      slider.setAttribute('aria-valuetext',depth+' km · '+t(...layer.name));
    },
  };
}

export const exhibit={
  id:'layers',
  title:['地球内部','Layers'],
  hint:['点红钮，逐层往里看。','Tap the red pin to change layers.'],
  guide:[
    '点右边的“地壳”，再关掉“地壳 ×12”。按实际比例画，地壳有多薄？这里选了 30 千米厚的大陆地壳，海底的地壳通常更薄。地幔大多是固体，经过漫长岁月也能慢慢流动。外核主要是液态的铁，内核却因压力极大而保持固态。红钮是假想的探针，科学家靠研究地震波来了解地球内部。地表贴图经缩放、压缩和调色，来自',
    'Tap Crust, then switch off Crust ×12. How thin does it look at true scale? We used a 30 km thickness for continental crust. Oceanic crust is usually thinner. Mantle rock is mostly solid but flows slowly over millions of years. The iron-rich outer core is liquid. Immense pressure keeps the inner core solid. Our probe is imaginary. Scientists study seismic waves to discover these layers. Earth map resized, compressed and tinted from',
  ],
  credits:[['Solar System Scope','https://www.solarsystemscope.com/textures/'],['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']],
  readings:`<span><b id="layers-name"></b><span id="layers-state"></span></span>
    <span class="warm"><span data-en="Depth">深度</span><b id="layers-value"></b></span>`,
  controls:`<button id="layers-scale" data-en="Crust ×12">地壳 ×12</button>
    <input id="layers-depth" type="range" min="0" max="6371" value="1400" aria-label="地下深度（千米）" data-label="Depth in kilometres">
    <button class="green" id="layers-next" data-en="Next">下一层</button>`,
  build,
};
