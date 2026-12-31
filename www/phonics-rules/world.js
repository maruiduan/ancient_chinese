import * as T from '../shared/three/three.module.js';
import { models, random, slope } from './map-models.js';

const tau = 2*Math.PI;
const phonics = ['a','sh','bl','e','ee','R','c','ck','oi','?'];
const pinyin = ['ā','b','mā','guā','ai','an','zhī','ǎ'];

// The same winding voyage folds to a fourth row in portrait. Project the
// island centres and their labels together so their targets never drift apart.
function chart(w,h,n) {
  const portrait = w/h < 1.12, wide = w/h > 1.85;
  const glyphs = n === 8 ? pinyin : phonics;
  let positions, area;
  if (n === 8 && portrait) {
    area = [11.9,21.45];
    positions = [[.234,.163],[.73,.173],[.771,.403],[.265,.412],
      [.226,.646],[.715,.632],[.762,.87],[.289,.878]];
  } else if (wide) {
    const step = 2/n;
    area = [n*2.95,11.5];
    positions = Array.from({length:n}, (_,i) => {
      const top = i<n/2, u = step*((top ? i : n-i-1)+(top ? .44 : .56));
      return [u,(top ? .327 : .763)+Math.sin(2.3*i)*.043];
    });
  } else if (n === 8) {
    area = [19.5,15.62];
    positions = [[.17,.229],[.479,.214],[.809,.237],[.684,.536],
      [.338,.513],[.157,.826],[.482,.804],[.823,.832]];
  } else if (portrait) {
    area = [15.9,21.4];
    positions = [[.262,.173],[.707,.158],[.832,.397],[.503,.385],[.164,.414],
      [.31,.646],[.724,.624],[.835,.862],[.496,.877],[.155,.874]];
  } else {
    area = [22.3,15.9];
    positions = [[.181,.226],[.511,.204],[.818,.23],[.877,.531],[.631,.516],
      [.357,.507],[.12,.55],[.223,.836],[.543,.805],[.819,.837]];
  }
  const unit = Math.min(w/area[0], h/area[1]);
  const width = w/unit, height = h/unit;
  const sites = positions.map(([u,v],i) => ({x:width*u, y:height*v, glyph:glyphs[i]}));
  return { width,height,unit,sites };
}

function oval(ctx,x,y,w,h,color) {
  ctx.beginPath();
  ctx.ellipse(x,y,w,h,0,0,tau);
  ctx.fillStyle = color;
  ctx.fill();
}

function water(canvas, {width,height,sites}, {selected,progress,unlocked}, flat) {
  const ctx = canvas.getContext('2d'), rand = random(120791);
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  ctx.fillStyle = '#35b7d0';
  ctx.fillRect(0,0,width,height);
  ctx.lineCap = 'round';

  // Offset, overlapping shelves of shallow water, then the little wave crests.
  function reef(x,y,r,phase,paint) {
    ctx.beginPath();
    for(let j=0; j<=60; j++) {
      const a = j*tau/60;
      const radius = r*(1+.06*Math.sin(5*a+phase)+.04*Math.sin(8*a-phase));
      ctx.lineTo(x+Math.cos(a)*radius,y+Math.sin(a)*radius*.62);
    }
    ctx.fillStyle = paint;
    ctx.fill();
  }
  for (let j=0; j<31; j++) reef(rand()*width,rand()*height,rand()*4+1,j,'#146bc611');
  for (let j=0; j<360; j++) {
    const x=rand()*width, y=rand()*height, len=.04+rand()*.44;
    oval(ctx,x,y,len,.015+rand()*.023,rand()>.6 ? '#e6ffff4a' : '#0669aa1c');
  }
  for(let i=0; i<sites.length; i++) {
    const {x,y} = sites[i];
    reef(x,y,3.2,i,'#66e7da4a');
    reef(x,y,2.86,i,'#66e7da86');
    reef(x,y,2.53,i,'#a2f3dea6');
    oval(ctx,x+.16,y-.05,2.43,1.28,'#16707c66');
    for (let j=0; j<14; j++) {
      const a = rand()*tau, r = 2.36+rand()*.44;
      ctx.beginPath();
      ctx.ellipse(x,y,r,r*.56,0,a,a+.07+.32*rand());
      ctx.lineWidth = .013+rand()*.037;
      ctx.strokeStyle = '#eefffeb5';
      ctx.stroke();
    }
  }
  for(let i=1; i<sites.length; i++) {
    const a = sites[i-1], b = sites[i];
    const dx = b.x-a.x, dy = b.y-a.y;
    // At the ends of the rows the trail bends seawards, around the town.
    const turning = Math.abs(dy)>Math.abs(dx)*.82;
    const margin = Math.min(a.x,b.x,width-a.x,width-b.x);
    const turn = turning ? Math.sign(width/2-a.x) * Math.min(.8,margin*1.34/dy)
      : Math.sign(dx)*(i%2 ? 1 : -1)*.18;
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.quadraticCurveTo(a.x+.5*dx-turn*dy, a.y+.5*dy+turn*dx, b.x,b.y);
    ctx.setLineDash([.2,.26]);
    ctx.lineWidth = .098;
    ctx.strokeStyle = unlocked[i] ? '#ffe16a' : '#fffafa';
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for(let i=0; i<sites.length; i++) {
    const {x,y,glyph} = sites[i], p = progress[i] || 0;
    if (i === selected || p) {
      const circle = (r,col,stroke,end) => {
        ctx.beginPath();
        ctx.ellipse(x,y,r,.578*r,0,-Math.PI/2,tau*end-Math.PI/2);
        ctx.strokeStyle = col;
        ctx.lineWidth = stroke;
        ctx.stroke();
      };
      if (i === selected) {
        circle(2.65,'#fffad9',.145,1);
        circle(2.65,'#ffcc30',.085,1);
      }
      if (p) circle(2.43,p===1 ? '#ffba0d' : '#167765',.13,p);
    }
    if (flat) {
      oval(ctx,x,y-.05,2.22,1.23,'#f3ca7d');
      oval(ctx,x,y-.28,2.13,1.19,'#9aca46');
      oval(ctx,x,y-.84,1.28,1.23,'#fff9eb');
      ctx.font='bold 1.18px sans-serif';
      ctx.textAlign='center';
      ctx.fillStyle='#175a5d';
      ctx.fillText(glyph,x,y-.55);
    }
  }
}

function release(root) {
  if(!root) return;
  root.removeFromParent();
  const materials = new Set();
  root.traverse(node => {
    node.geometry?.dispose();
    if(node.material) materials.add(node.material);
    if(node.isInstancedMesh) node.dispose();
  });
  for(const material of materials) {
    material.map?.dispose();
    material.dispose();
  }
}

export function createWorld(canvas, {onSelect,onLayout}) {
  const context = canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true});
  const renderer = context && new T.WebGLRenderer({canvas,context,antialias:true});
  const backdrop = renderer ? document.createElement('canvas') : canvas;
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.1,150);
  camera.position.set(0,50*slope,50);
  camera.lookAt(0,0,0);
  const sun = new T.DirectionalLight(0xffefcc,2.4);
  canvas.dataset.renderer = renderer ? 'webgl' : 'flat';
  if(renderer) {
    sun.position.set(-9,15,7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.normalBias = .025;
    sun.shadow.bias = -.0003;
    Object.assign(sun.shadow.camera,{near:.1,far:70,left:-19,right:19,bottom:-19,top:19});
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun,new T.HemisphereLight(0xfffbec,0xc1e1ff,1.9));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController(), opts = {signal:events.signal};
  let state,layout,art,frame,last=0,elapsed=0,paused=false,signature;
  const playing = () => renderer && layout && !document.hidden && !paused;
  function draw(time) {
    frame = 0;
    if(!playing()) return;
    if(!time || time-last>=1000/24) {
      if(last && time && !reduced.matches) elapsed += Math.min(.1,(time-last)*.001);
      art.animate(elapsed);
      renderer.render(scene,camera);
      last = time;
    }
    if(!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    draw(0);
  }
  function refresh(force=false) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if(!state || !w || !h) return;
    const ratio = Math.min(devicePixelRatio,2);
    const key = [w,h,ratio,state.count].join();
    if(signature !== key) {
      signature = key;
      layout = chart(w,h,state.count);
      const {width,height,sites} = layout;
      backdrop.width = Math.ceil(w*ratio);
      backdrop.height = Math.ceil(h*ratio);
      if(renderer) {
        release(art?.root);
        scene.background?.dispose();
        scene.background = new T.CanvasTexture(backdrop);
        scene.background.colorSpace = T.SRGBColorSpace;
        renderer.setPixelRatio(ratio);
        renderer.setSize(w,h,false);
        Object.assign(camera, {left:-width/2,right:width/2,top:height/2,bottom:-height/2});
        camera.updateProjectionMatrix();
        art = models(width,height,sites);
        scene.add(art.root);
        renderer.shadowMap.needsUpdate = true;
      }
    } else if(!force) return;
    water(backdrop,layout,state,!renderer);
    if(renderer) {
      scene.background.needsUpdate = true;
      art.mark(state.progress);
    }
    onLayout(layout.sites.map(({x,y}) => ({x:x*layout.unit,y:(y+1.44)*layout.unit})));
    sync();
  }

  function hit(event) {
    if(!layout) return -1;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX-bounds.left)/layout.unit, y = (event.clientY-bounds.top)/layout.unit;
    let index=-1, distance=Infinity;
    layout.sites.forEach((s,i) => {
      const dy = y-s.y;
      const d = Math.hypot((x-s.x)/2.33, dy/(dy<0 ? 2.9 : 1.44));
      if(d<=1 && d<distance) { index=i; distance=d; }
    });
    return index;
  }
  canvas.addEventListener('pointermove',event => {
    canvas.style.cursor = hit(event)>=0 ? 'pointer' : '';
  },opts);
  canvas.addEventListener('click',event => {
    const i = hit(event);
    if(i>=0) onSelect(i);
  },opts);
  document.addEventListener('visibilitychange',sync,opts);
  reduced.addEventListener('change',sync,opts);
  const resize = new ResizeObserver(() => refresh());
  resize.observe(canvas);
  return {
    update(next) { state = next; refresh(true); },
    pause(value) {
      if (paused === value) return;
      paused = value;
      sync();
    },
    dispose() {
      cancelAnimationFrame(frame);
      events.abort();
      resize.disconnect();
      release(art?.root);
      scene.background?.dispose();
      sun.shadow.dispose();
      renderer?.dispose();
    },
  };
}
