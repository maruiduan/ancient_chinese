import * as T from '../shared/three/three.module.js';
export { releaseObject as dispose } from '../shared/three-loader.js';

export { T };
export const tau = Math.PI * 2;
export const vec = (...xyz) => new T.Vector3(...xyz);
export const clamp = x => T.MathUtils.clamp(x, 0, 1);
export const smooth = x => T.MathUtils.smoothstep(x, 0, 1);
export const mix = T.MathUtils.lerp;
export const sample = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1), i));
export const brass = { color: 0xba925c, metalness: .64, roughness: .26 };
export const enamel = { color: 0xefe5cb, roughness: .28 };
export const glass = (color, opacity) => ({ color, opacity, transparent: true, depthWrite: false, roughness: .17 });
export const lit = (color, intensity = .6) => ({ color, emissive: color, emissiveIntensity: intensity });

function add(parent, node, p) {
  parent.add(node);
  node.position.set(...p);
  return node;
}
export function group(parent, p = [0,0,0], id) {
  const g = add(parent, new T.Group(), p);
  g.userData.id = id;
  return g;
}
export function mesh(parent, geometry, paint, p = [0,0,0]) {
  const material = paint.isMaterial ? paint : new T.MeshStandardMaterial({
    roughness: .56, envMapIntensity: .52, ...(typeof paint === 'object' ? paint : { color: paint }),
  });
  const m = add(parent, new T.Mesh(geometry, material), p);
  m.castShadow = !material.transparent && !material.isMeshBasicMaterial;
  m.receiveShadow = !material.isMeshBasicMaterial;
  return m;
}
export function ball(g, color, p, x, y=x, z=x) {
  const segments = Math.max(x,y,z) < .18 ? 14 : 36;
  const m = mesh(g, new T.SphereGeometry(1, segments, segments * .67 | 0), color, p);
  m.scale.set(x,y,z);
  return m;
}
export function drum(g, color, p, r, h, base = r, sides = 64) {
  return mesh(g, new T.CylinderGeometry(r,base,h,sides), color, p);
}
export function ring(g, color, p, r, thickness, horizontal = false) {
  const m = mesh(g, new T.TorusGeometry(r,thickness,10,72), color, p);
  if (horizontal) m.rotation.x = Math.PI/2;
  return m;
}
export function tube(g, color, points, radius, closed = false) {
  const curve = new T.CatmullRomCurve3(points.map(p => vec(...p)), closed);
  return mesh(g, new T.TubeGeometry(curve, Math.max(12,points.length*2), radius, radius < .06 ? 7 : 12, closed), color);
}
export function rod(g, color, a, b, radius, endRadius = radius) {
  const axis = vec(...b).sub(vec(...a));
  const m = drum(g, color, vec(...a).lerp(vec(...b),.5).toArray(),endRadius,axis.length(),radius,16);
  m.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize());
  return m;
}

// A curved two-sided sheet, used for fins, leaves and folded membranes.
export function sheet(g, color, fn, columns = 24, rows = 12) {
  const geo = new T.PlaneGeometry(1,1,columns,rows);
  const pos = geo.attributes.position;
  for (let i=0; i<pos.count; i++) pos.setXYZ(i,...fn((i%(columns+1))/columns, Math.floor(i/(columns+1))/rows));
  geo.computeVertexNormals();
  const m = mesh(g, geo, color);
  m.material.side = T.DoubleSide;
  m.userData.sheet = true;
  return m;
}
export function gradient(m, low, high, amount) {
  const colors = [], pos = m.geometry.attributes.position;
  const a = new T.Color(low), b = new T.Color(high);
  for (let i=0; i<pos.count; i++) {
    const f = amount(pos.getX(i),pos.getY(i),pos.getZ(i));
    colors.push(...a.clone().lerp(b,clamp(f)).toArray());
  }
  m.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  m.material.vertexColors = true;
  m.userData.tint = high;
  return m;
}

function texture(w,h,draw) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function oak() {
  return { color: 0xb7855d, roughness: .52, map: texture(768,128,(c,w,h) => {
    c.fillStyle='#fff6e8'; c.fillRect(0,0,w,h);
    for (let i=0; i<145; i++) {
      c.strokeStyle='rgba(121,62,24,'+(.07+.06*Math.cos(i*33))+')';
      c.beginPath();
      for (let x=0; x<=w; x+=4) {
        const t = x/w*tau;
        c.lineTo(x,i-7+3*Math.sin(t+i*.07)+1.4*Math.cos(4*t+i*.24)+.3*Math.sin(16*t+i));
      }
      c.stroke();
    }
  }) };
}
// WebGL tints the white texture, while Canvas needs the tint in each stop.
export function drawGlow(c, x, y, width, height, color = '#ffffff') {
  c.save();
  c.translate(x,y);
  c.scale(width/2,height/2);
  const r = c.createRadialGradient(0,0,0,0,0,1);
  r.addColorStop(0,color);
  r.addColorStop(.38,color+'c9');
  r.addColorStop(.72,color+'40');
  r.addColorStop(1,color+'00');
  c.fillStyle=r; c.fillRect(-1,-1,2,2);
  c.restore();
}
function softMap() {
  return texture(128,128,(c,w,h)=>drawGlow(c,w/2,h/2,w,h));
}
export function shade(g, p, width, depth, opacity = .35) {
  const m = mesh(g, new T.PlaneGeometry(width,depth), new T.MeshBasicMaterial({
    map: softMap(), color: 0x6b3c1a, transparent: true, opacity, depthWrite: false, toneMapped: false,
  }), p);
  m.rotation.x = -Math.PI/2;
  m.userData.shade = true;
  return m;
}
export function halo(g, p, color, size, opacity = .65) {
  const glow = add(g, new T.Sprite(new T.SpriteMaterial({
    map: softMap(), color, opacity, depthWrite: false, toneMapped: false,
  })),p);
  glow.userData.halo = true;
  glow.scale.setScalar(size);
  return glow;
}
export function label(g, text, p, height, ink = '#fffdf3') {
  const aspect = Math.max(1,text.length*.72);
  const map = texture(Math.ceil(112*aspect),112,(c,w,h)=>{
    c.fillStyle=ink;
    c.font='bold 90px sans-serif';
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillText(text,w/2,h/2+5,w);
  });
  const m = add(g,new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false })),p);
  m.scale.set(height*aspect,height,1);
  return m;
}

export function pedestal(g, p, radius, small = false) {
  const base = group(g,p), h = small ? .16 : .44;
  if (!small) {
    shade(base,[.1,-h-.03,0],radius*3.3,radius*3,.38);
    shade(base,[0,-h-.02,0],radius*2.6,radius*2.5,.59);
  }
  drum(base,brass,[0,-h*.9,0],radius*.95,h*.2);
  drum(base,oak(),[0,-h*.5,0],radius,h*.77,radius*.995);
  ring(base,brass,[0,-h*.8,0],radius*.994,h*.045,true);
  drum(base,enamel,[0,-h*.1,0],radius,h*.2);
  ring(base,enamel,[0,-h*.065,0],radius,h*.068,true);
  ring(base,brass,[0,.002,0],radius*.93,h*.035,true);
  shade(base,[0,.013,0],radius*1.65,radius*1.4,.34);
  if (!small) {
    ring(base,brass,[0,.003,0],radius*.89,.009,true);
    for (let i=-2; i<=2; i++) {
      const stud = ball(base,brass,[i*.21,-h*.47,Math.sqrt(radius**2-(i*.21)**2)],i ? .035 : .08);
      if (!i) stud.scale.z*=.45;
    }
  }
  return base;
}

export function sunbeam(g, p) {
  const sun = group(g,p);
  ball(sun,lit(0xffbf22),[0,0,0],.25);
  halo(sun,[0,0,0],0xffdb52,1.36);
  for (let i=0; i<10; i++) {
    const c=Math.cos(i*tau/10), s=Math.sin(i*tau/10);
    rod(sun,lit(0xffba1c),[.32*c,.32*s,0],[.46*c,.46*s,0],.025);
  }
  rod(sun,glass(0xffdf52,.23),[0,0,0],p.map(v=>-v),.12,.62);
  return sun;
}

export function capsid(g, radius = 1) {
  const shell = group(g);
  shell.scale.setScalar(radius);
  mesh(shell,new T.IcosahedronGeometry(.84,3),{ color: 0x828580, roughness: .77 });
  const tips = [];
  // Spread glycoproteins over the sphere, with one spike pointing down.
  for (let i=0; i<26; i++) {
    const y=2*i/25-1, r=Math.sqrt(1-y*y), a=i*2.4;
    const dir=vec(r*Math.cos(a),y,r*Math.sin(a));
    const pos=k=>dir.clone().multiplyScalar(k).toArray();
    rod(shell,0x92422f,pos(.8),pos(1.09),.033,.095);
    const spike=group(shell,pos(1.065));
    spike.quaternion.setFromUnitVectors(vec(0,1,0),dir);
    for (const angle of [0,tau/3,-tau/3]) {
      ball(spike,0xc5573a,[.055*Math.cos(angle),0,.055*Math.sin(angle)],.059,.082,.059);
    }
    tips.push(pos(1.14));
  }
  return { shell, tips };
}
