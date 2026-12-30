import * as T from '../shared/three/three.module.js';
import { mergeGeometries } from '../shared/three/addons/utils/BufferGeometryUtils.js';

export { T };
export const tau = Math.PI * 2;
export const { clamp, lerp, smoothstep } = T.MathUtils;
export const front = 1.8;
export const vec = (...p) => new T.Vector3(...p);
export function random(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
}

// The grain and inclusions stay fixed as rocks fold and plates move.
export function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

const grain = texture(1024, 256, (c,w,h) => {
  const rand = random(134);
  c.fillStyle = '#fff4de';
  c.fillRect(0,0,w,h);
  for (let i=0; i<540; ++i) {
    const y = rand()*(h+48)-24;
    c.strokeStyle = 'rgba(105,47,11,'+(.035+rand()*.19)+')';
    c.lineWidth = .3+rand()**5*4;
    c.beginPath();
    for (let x=0; x<=w; x+=4) {
      const a = x/w*tau;
      c.lineTo(x,y+8*Math.sin(a+y*.02)+2*Math.sin(a*3-y*.04)+.6*Math.sin(a*14+y*.2)+rand());
    }
    c.stroke();
  }
});

const grit = texture(512,256,(c,w,h) => {
  const rand = random(32);
  c.fillStyle='#fff8ef';
  c.fillRect(0,0,w,h);
  for (let i=0; i<17000; i++) {
    const r = rand()**6 * (i<450 ? 6 : 1.9)+.3;
    c.fillStyle = i%4 ? 'rgba(78,41,28,'+(.04+rand()*.26)+')' : '#fffdf9';
    c.beginPath();
    c.ellipse(w*rand(),h*rand(),r,r*(.23+rand()*.52),rand()-.5,0,tau);
    c.fill();
  }
});
grit.repeat.set(.27,.54);

export const paint = (color, options) => new T.MeshStandardMaterial({ color, roughness:.6, envMapIntensity:.65, ...options });
export const brass = paint(0xe2a754,{metalness:.73, roughness:.29, envMapIntensity:1.15});
export const bronze = paint(0x864022,{metalness:.58, roughness:.36});
export const oak = paint(0xe2a268,{map:grain, roughness:.44});
export const walnut = paint(0x99522a,{map:grain, roughness:.45});
export const enamel = paint(0xffefd1,{roughness:.32});
export const rock = color => paint(color,{map:grit, roughness:.88});
export const fire = (color, strength=.6) => paint(color,{emissive:color, emissiveIntensity:strength, roughness:.46});
const colors = new Map();
function material(color) {
  if (color.isMaterial) return color;
  if (!colors.has(color)) colors.set(color,paint(color));
  return colors.get(color);
}
function add(parent, node, pos) {
  parent.add(node);
  node.position.set(...pos);
  return node;
}
export function group(parent, pos=[0,0,0]) {
  return add(parent,new T.Group(),pos);
}
export function mesh(parent, geometry, color, pos=[0,0,0]) {
  const node = add(parent,new T.Mesh(geometry,material(color)),pos);
  node.castShadow = !node.material.transparent && !node.material.isMeshBasicMaterial;
  node.receiveShadow = !node.material.isMeshBasicMaterial;
  return node;
}

// Raycast these directly. They inherit the part's transforms but never render.
const unitBox = new T.BoxGeometry(), invisible = new T.MeshBasicMaterial();
export function hitBox(parent, pos, w,h,d) {
  const target = mesh(parent,unitBox,invisible,pos);
  target.scale.set(w,h,d);
  target.visible = false;
  return target;
}

// Rounded edges catch a thin reflected line even at phone scale.
export function box(parent, color, pos, w,h,d, r=0) {
  const n = r ? 5 : 1;
  const geo = new T.BoxGeometry(w,h,d,n,n,n);
  if (r) {
    r = Math.min(r,w*.49,h*.49,d*.49);
    const {position:p,normal,uv} = geo.attributes;
    const half = vec(w,h,d).multiplyScalar(.5);
    const v = vec(), anchor = vec(), direction = vec();
    for (let i=0; i<p.count; i++) {
      v.fromBufferAttribute(p,i);
      for (const axis of ['x','y','z']) {
        anchor[axis] = Math.sign(v[axis]) * (half[axis]-r);
        direction[axis] = v[axis] / half[axis] * 1.25 - Math.sign(v[axis])*.25;
      }
      direction.normalize();
      v.copy(anchor).addScaledVector(direction,r);
      p.setXYZ(i,v.x,v.y,v.z);
      // Project grain across the face instead of squeezing it into the bevel.
      if (normal.getX(i)) uv.setXY(i,.5+v.z/d,.5+v.y/h);
      else if (normal.getY(i)) uv.setXY(i,.5+v.x/w,.5+v.z/d);
      else uv.setXY(i,.5+v.x/w,.5+v.y/h);
      normal.setXYZ(i,direction.x,direction.y,direction.z);
    }
  }
  return mesh(parent,geo,color,pos);
}
const sphere = new T.SphereGeometry(1,24,16);
const pebble = new T.DodecahedronGeometry(1,0);
export function ball(parent, color, pos, x,y=x,z=x, faceted=false) {
  const node = mesh(parent,faceted ? pebble : sphere,color,pos);
  node.scale.set(x,y,z);
  return node;
}
export function drum(parent, color, pos, r,h, top=r, count=32) {
  return mesh(parent,new T.CylinderGeometry(top,r,h,count),color,pos);
}
export function disc(parent,color,pos,r,depth) {
  const node = drum(parent,color,pos,r,depth,r,56);
  node.rotation.x = Math.PI/2;
  return node;
}
export function ring(parent,color,pos,r,tube) {
  return mesh(parent,new T.TorusGeometry(r,tube,9,56),color,pos);
}
export function rod(parent,color,a,b,r,end=r) {
  const dir = vec(...b).sub(vec(...a));
  const node = drum(parent,color,vec(...a).lerp(vec(...b),.5).toArray(),r,dir.length(),end,10);
  node.quaternion.setFromUnitVectors(vec(0,1,0),dir.normalize());
  return node;
}
export function path(parent,color,points,r) {
  const curve = new T.CatmullRomCurve3(points.map(p=>vec(...p)));
  return mesh(parent,new T.TubeGeometry(curve,Math.max(12,points.length*3),r,8),color);
}
export function carve(parent,color,points,z,depth,bevel=.015) {
  const shape = new T.Shape(points.map(p=>new T.Vector2(...p)));
  const geometry = new T.ExtrudeGeometry(shape,{depth,bevelEnabled:!!bevel,
    bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
  return mesh(parent,geometry,color,[0,0,z-depth]);
}

// Bake a finished assembly in local coordinates, leaving only moving parts separate.
export function bake(parent) {
  const batches = new Map();
  parent.updateWorldMatrix(true,true);
  const inverse = parent.matrixWorld.clone().invert();
  parent.traverse(o=>{
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    if (!batches.has(o.material)) batches.set(o.material,[]);
    batches.get(o.material).push(geo);
  });
  parent.clear();
  for (const [color,geos] of batches) mesh(parent,mergeGeometries(geos),color);
  return parent;
}

// A closed slice with independent upper and lower boundaries. Reuse its vertex
// buffers when the experiment changes height, inclination or fold amplitude.
export function band(parent,color,x0,x1,low,high,z=front,depth=2*front,steps=56) {
  const geo = new T.BufferGeometry(), indices=[], uv=[], vertices=[];
  function face(start,end,sideA,sideB) {
    const base = vertices.length;
    for (let i=start; i<=end; i++) {
      for (const [top,back] of [sideA,sideB]) {
        vertices.push([i/steps,top,back]);
        uv.push((x1-x0)*i/steps+back*.7,top+back*.53);
      }
      const k = base + (i-start)*2;
      if (i<end) indices.push(k,k+2,k+1,k+2,k+3,k+1);
    }
  }
  face(0,steps,[0,0],[1,0]);
  face(0,steps,[1,1],[0,1]);
  face(0,steps,[1,0],[1,1]);
  face(0,steps,[0,1],[0,0]);
  for (const side of [0,1]) {
    const k=vertices.length;
    vertices.push([side,0,side],[side,1,side],[side,0,1-side],[side,1,1-side]);
    uv.push(0,0,0,1,depth,0,depth,1);
    indices.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  const p = new T.Float32BufferAttribute(vertices.length*3,3);
  geo.setAttribute('position',p);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  const slab = mesh(parent,geo,color);
  slab.reshape = (a=x0,b=x1)=>{
    for (let j=0; j<vertices.length; ++j) {
      const [u,top,back] = vertices[j], x = lerp(a,b,u), boundary = top ? high : low;
      const y = typeof boundary === 'function' ? boundary(x,u) : boundary;
      p.setXYZ(j,x,y,z-back*depth);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  };
  slab.reshape();
  return slab;
}

export function particles(parent,n,color,geo=pebble) {
  const cloud = new T.InstancedMesh(geo,material(color),n);
  const item = new T.Object3D();
  cloud.instanceMatrix.setUsage(T.DynamicDrawUsage);
  cloud.frustumCulled=false;
  cloud.count=0;
  parent.add(cloud);
  return {
    put(i,x,y,z,s,sy=s,sz=s,angle=0) {
      item.position.set(x,y,z);
      item.scale.set(s,sy,sz);
      item.rotation.z=angle;
      item.updateMatrix();
      cloud.setMatrixAt(i,item.matrix);
    },
    draw(count=n) {
      cloud.count=count;
      cloud.instanceMatrix.needsUpdate=true;
    },
  };
}

const contactMaterial=new T.MeshBasicMaterial({
  transparent:true, depthWrite:false,
  map:texture(96,96,c=>{
    const shade=c.createRadialGradient(48,48,1,48,48,47);
    shade.addColorStop(0,'#37200688');
    shade.addColorStop(.6,'#35230a3a');
    shade.addColorStop(1,'#422e0700');
    c.fillStyle=shade;
    c.fillRect(0,0,96,96);
  }),
});
export function contact(parent,pos,width,depth) {
  const shade=mesh(parent,new T.PlaneGeometry(width,depth),contactMaterial,pos);
  shade.rotation.x=-Math.PI/2;
}

export function pine(parent,x,y,z,h,tint=0) {
  const tree = group(parent,[x,y,z]);
  contact(tree,[h*.068,.013,-.024],h*.79,h*.51);
  drum(tree,walnut,[0,.22*h,0],h*.055,h*.44,h*.04,8);
  const shades = [[0x205146,0x2a7257,0x48916b],[0x4b6a38,0x638e49,0x89ad5e],[0x1e5041,0x2f6655,0x468463]][tint];
  for (let i=0; i<3; i++) {
    const radius=h*(.263-i*.049);
    const crown=drum(tree,shades[i],[0,h*(.406+i*.194),0],radius,.43*h,.008,9);
    crown.rotation.y=i*.4;
  }
  return tree;
}

export function boat(parent, x,y,z) {
  const boat = group(parent,[x,y,z]);
  contact(boat,[.038,-.009,0],1.21,.61);
  carve(boat,walnut,[[-.45,.12],[.48,.12],[.29,-.045],[-.28,-.045]],.12,.24,.025);
  box(boat,enamel,[0,.12,0],.93,.06,.26,.025);
  rod(boat,walnut,[0,.14,0],[0,1.03,0],.024);
  carve(boat,enamel,[[-.38,.23],[-.055,.23],[-.055,.89]],.02,.04);
  carve(boat,0xf8d19a,[[.05,.23],[.39,.23],[.05,.77]],.02,.04);
  carve(boat,0xb53421,[[0,.86],[0,1.02],[.26,.96]],.02,.03,.008);
  return bake(boat);
}

export function ripples(parent,x0,x1,y,count) {
  const rand=random(847);
  const foam=group(parent);
  for (let i=0; i<count; i++) {
    const x=lerp(x0+.23,x1-.23,rand()), z=lerp(-1.6,1.66,rand());
    ball(foam,0xb9f6ed,[x,y,z],.06+rand()*.18,.014,.025+rand()*.024);
  }
  return bake(foam);
}

function screw(g,x,y,z) {
  disc(g,bronze,[x,y,z],.071,.025);
  disc(g,brass,[x,y,z+.014],.054,.023);
  box(g,0x60391b,[x,y,z+.029],.077,.014,.01).rotation.z=(x+y)*2;
}

export function workbench(parent) {
  const g=group(parent);
  for (const x of [-4.57,4.57]) for (const z of [-1.52,1.52]) {
    drum(g,walnut,[x,-.79,z],.32,.22,.42);
    drum(g,brass,[x,-.85,z],.36,.05);
  }
  box(g,walnut,[0,-.63,0],10.8,.18,4.23,.077);
  box(g,brass,[0,-.538,0],10.7,.045,4.14,.02);
  box(g,oak,[0,-.35,0],10.57,.37,4.05,.055);
  box(g,walnut,[0,-.14,0],10.92,.16,4.34,.07);
  box(g,oak,[0,-.061,0],10.88,.12,4.28,.05);
  box(g,brass,[0,-.006,0],10.27,.065,3.85,.03);
  for (const side of [-1,1]) {
    box(g,brass,[side*4.98,-.354,1.994],.68,.366,.12,.03);
    box(g,brass,[side*5.267,-.354,1.72],.13,.36,.65,.03);
    for (const x of [4.76,5.18]) screw(g,x*side,-.35,2.058);
    for (const z of [-1.98,1.98]) {
      drum(g,brass,[side*5.22,.008,z],.078,.045);
    }
    box(g,brass,[side*2.55,-.35,2.03],2.85,.023,.02);
  }
  box(g,bronze,[0,-.35,2.052],2.19,.457,.15,.07);
  box(g,brass,[0,-.35,2.12],2.09,.397,.069,.033);
  for (const x of [-.886,.886]) screw(g,x,-.35,2.154);
  const trace=[[-.57,-.44],[-.32,-.31],[-.22,-.37],[.015,-.213],[.243,-.41],[.369,-.339],[.57,-.44]];
  for (let i=1;i<trace.length;i++) rod(g,bronze,[...trace[i-1],2.156],[...trace[i],2.156],.019);
  disc(g,bronze,[.28,-.251,2.156],.044,.017);
  bake(g);

  // A broad contact shadow keeps the plinth seated on the wood, including
  // devices where filtering a high resolution shadow map would be expensive.
  const shade = texture(512,256,(c,w,h)=>{
    c.filter='blur(16px)';
    c.fillStyle='#482105a8';
    c.fillRect(55,56,w-110,h-110);
    c.fillStyle='#371d0855';
    c.fillRect(44,44,w-95,h-94);
  });
  const shadow = mesh(parent,new T.PlaneGeometry(13.7,7.3),
    new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),[.3,-.91,-.08]);
  shadow.rotation.x=-Math.PI/2;
}
