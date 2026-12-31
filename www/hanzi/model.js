// All exhibits share the same units, Y-up tabletop and finishes.
import * as T from '/shared/three/three.module.js';
export { T };
export const tau = Math.PI * 2;
export const clamp = (n, min=0, max=1) => Math.max(min, Math.min(n,max));
export const ease = t => t*t*(3-2*t);
export const spring = t => 1 - Math.exp(-6*t)*Math.cos(10*t)*(1-t);
export const v = (...xyz) => new T.Vector3(...xyz);

export function sheet(w=512, h=w) {
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  return canvas.getContext('2d');
}

function texture(canvas) {
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function finish(kind) {
  const c=sheet(384), pixels=c.createImageData(384,384);
  let seed=9;
  for (let y=0; y<384; y++) for (let x=0; x<384; x++) {
    const random=(seed=seed*16807%2147483647)/2147483647;
    const wave=y+4*Math.sin(x*.032+y*.05)+2*Math.sin(.007*x+.3*y);
    const marble=Math.sin(.067*x+.105*y+3*Math.sin(x*.031-y*.02));
    const level={
      wood:219+18*Math.sin(.86*wave)+7*Math.sin(wave*2.27)+19*random,
      stone:230+10*marble+15*random,
      silk:212+14*(x%2)+15*(y%2)+12*random,
      hemp:177+30*Math.cos(.52*x+.19*y)+50*random,
      clay:220+30*random+5*Math.sin(.54*y),
      paper:237+18*random,
    }[kind];
    pixels.data.set([level,level,level,255],(y*384+x)*4);
  }
  c.putImageData(pixels,0,0);
  return texture(c.canvas);
}
const surfaces={
  // base colour, roughness, metalness, grain
  oak:['#c29971',.58,0,'wood'], walnut:['#754c35',.54,0,'wood'], dark:['#50342a',.58,0,'wood'],
  bamboo:['#dbc18a',.51,0,'wood'], gold:['#c9a36a',.41,.72], brass:['#b78c55',.43,.77],
  bronze:['#46645b',.49,.59,'stone'], jade:['#527d70',.39,.1,'stone'], ivory:['#f4eadb',.53,.04],
  paper:['#f5efdd',.95,0,'paper'], silk:['#ebd9bc',.49,.13,'silk'], shell:['#dfc9a8',.65,0,'stone'],
  clay:['#b06448',.88,0,'clay'], cord:['#e5c698',.88,0,'hemp'], red:['#a0382c',.41,.09],
  ink:['#27201c',.63,0], seal:['#ac5139',.39,.06,'stone'], pond:['#6b9eac',.36,.11],
};
const mats=new Map(), grains=new Map();
export function material(key) {
  if (key.isMaterial) return key;
  if (!mats.has(key)) {
    const [color,roughness,metalness,grain]=surfaces[key] || [key,.43,0];
    const mat=new T.MeshStandardMaterial({color,roughness,metalness});
    if (grain) {
      if (!grains.has(grain)) grains.set(grain,finish(grain));
      mat.map=mat.bumpMap=grains.get(grain);
      mat.bumpScale=grain==='hemp' ? .025 : .007;
    }
    mat.userData.shared=true;
    mats.set(key,mat);
  }
  return mats.get(key);
}
export function dispose(root) {
  root.removeFromParent();
  root.traverse(o=>{
    o.geometry?.dispose();
    if (o.material && !o.material.userData.shared) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
}
function place(parent,o,x,y,z) {
  o.position.set(x,y,z);
  parent.add(o);
  return o;
}
export const group=(parent,x=0,y=0,z=0)=>place(parent,new T.Group(),x,y,z);
function solid(parent,mat,x,y,z,geometry,shape) {
  const o=new T.Mesh(geometry,material(mat));
  o.castShadow=o.receiveShadow=true;
  o.userData.shape=shape;
  return place(parent,o,x,y,z);
}

// Project a subdivided box onto a smaller box plus a spherical bevel. UVs
// still follow the grain across the curved lip of each wooden piece.
export function box(parent,mat,x,y,z,w,h,d,r=.065) {
  r=Math.min(r,w*.48,h*.48,d*.48);
  const n=r ? 5 : 1, geo=new T.BoxGeometry(w,h,d,n,n,n);
  if (r) {
    const {position,normal}=geo.attributes;
    const half=v(w,h,d).multiplyScalar(.5), inner=half.clone().subScalar(r);
    const p=v(), core=v();
    for (let i=0; i<position.count; i++) {
      p.fromBufferAttribute(position,i).divide(half);
      for (const axis of ['x','y','z']) {
        const k=p[axis];
        p[axis]=Math.sign(k)*(inner[axis]+r*(Math.abs(k)-.2)/.8);
        core[axis]=clamp(p[axis],-inner[axis],inner[axis]);
      }
      p.sub(core);
      if (p.lengthSq()<1e-9) p.fromBufferAttribute(normal,i);
      p.normalize();
      normal.setXYZ(i,p.x,p.y,p.z);
      p.multiplyScalar(r).add(core);
      position.setXYZ(i,p.x,p.y,p.z);
    }
  }
  return solid(parent,mat,x,y,z,geo,{type:'box',w,h,d});
}
export function ball(parent,mat,x,y,z,rx,ry=rx,rz=rx) {
  const o=solid(parent,mat,x,y,z,new T.SphereGeometry(1,24,16),{type:'ball'});
  o.scale.set(rx,ry,rz);
  return o;
}
export function drum(parent,mat,x,y,z,r,h,bottom=r) {
  return solid(parent,mat,x,y,z,new T.CylinderGeometry(r,bottom,h,48),
    {type:'lathe',profile:[[bottom,-h/2],[r,h/2]]});
}
export function lathe(parent,mat,x,y,z,profile) {
  return solid(parent,mat,x,y,z,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),56),{type:'lathe',profile});
}
export function tube(parent,mat,points,r=.035,steps=0) {
  const line=new T.CatmullRomCurve3(points.map(p=>v(...p)));
  const n=steps || Math.max(6,points.length*4);
  return solid(parent,mat,0,0,0,new T.TubeGeometry(line,n,r,8),{type:'path',points:line.getPoints(n),r});
}
export function ring(parent,mat,x,y,z,r,width=.035) {
  const points=Array.from({length:49},(_,i)=>v(r*Math.cos(i*tau/48),r*Math.sin(i*tau/48),0));
  return solid(parent,mat,x,y,z,new T.TorusGeometry(r,width,10,48),{type:'path',points,r:width});
}
export function face(parent,x,y,z,w,h,canvas) {
  const map=texture(canvas);
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const panel=solid(parent,mat,x,y,z,new T.PlaneGeometry(w,h),{type:'face',w,h});
  panel.castShadow=panel.receiveShadow=false;
  return panel;
}
// Extrude the edges of an ink mask down to the printing surface. Keeping the
// original high-res front avoids aliasing on the tiny counters inside 铭.
export function relief(panel,depth,side) {
  const {w,h}=panel.userData.shape;
  const n=128, c=sheet(n);
  c.drawImage(panel.material.map.image,0,0,n,n);
  const pixels=c.getImageData(0,0,n,n).data;
  const raised=(x,y)=>x>=0 && x<n && y>=0 && y<n && pixels[4*(x+n*y)+3]>128;
  const points=[];
  function wall(x,y,i,j) {
    const a=(x/n-.5)*w,b=(.5-y/n)*h,u=(i/n-.5)*w,l=(.5-j/n)*h;
    points.push(a,b,0, u,l,0, u,l,-depth, a,b,0, u,l,-depth, a,b,-depth);
  }
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) if (raised(x,y)) {
    if (!raised(x,y-1)) wall(x,y,x+1,y);
    if (!raised(x+1,y)) wall(x+1,y,x+1,y+1);
    if (!raised(x,y+1)) wall(x+1,y+1,x,y+1);
    if (!raised(x-1,y)) wall(x,y+1,x,y);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.computeVertexNormals();
  solid(panel,new T.MeshStandardMaterial({color:side,side:T.DoubleSide}),0,0,0,geo);
  return panel;
}
export const font='"Songti SC","Noto Serif CJK SC","STSong","Lucca Han",serif';
export function label(parent,text,x,y,z,w,h,color='#381b12',mirror=false) {
  const c=sheet(Math.round(256*w/h),256);
  c.translate(c.canvas.width/2,128);
  if (mirror) c.scale(-1,1);
  c.textAlign='center';
  c.textBaseline='middle';
  c.fillStyle=color;
  c.font='bold 214px '+font;
  c.fillText(text,0,0,c.canvas.width*.96);
  return face(parent,x,y,z,w,h,c.canvas);
}

export function bench(root,w=6.3,d=2.4) {
  const base=group(root);
  box(base,'dark',0,-.33,0,w-.25,.18,d-.2,.08);
  box(base,'walnut',0,-.18,0,w,.27,d,.095);
  box(base,'oak',0,-.04,0,w-.04,.095,d-.035,.04);
  box(base,'gold',0,-.17,d/2,w-.19,.025,.016,.005);
  for (const side of [-1,1]) {
    const x=side*(w/2-.33);
    for (const k of [-1,1]) {
      box(base,'brass',x,-.13,k*(d/2-.06),.3,.29,.15,.04);
      ball(base,'gold',x,-.15,k*(d/2+.02),.055,.055,.026);
    }
    box(base,'dark',x,-.46,0,.48,.16,d-.53);
  }
  return base;
}

export function shell(root) {
  const g=group(root);
  // Paired scutes, splayed bridge and a notched tail.
  const side=[[0,1.91],[.32,2.02],[.78,1.83],[.98,1.4],[1.35,1.18],
    [1.49,.8],[1.55,.11],[1.45,-.84],[1.31,-1.09],[1.05,-1.2],[.86,-1.75],[.46,-2.02],[0,-1.86]];
  const outline=side.concat(side.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
  const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)));
  const geo=new T.ExtrudeGeometry(shape,{depth:.2,bevelSize:.065,bevelThickness:.07,bevelSegments:4});
  const uv=geo.attributes.uv, pos=geo.attributes.position;
  for (let i=0;i<uv.count;i++) uv.setXY(i,pos.getX(i)/3.3+.5,pos.getY(i)/4.2+.5);
  solid(g,'shell',0,0,-.25,geo,{type:'shell',outline});
  for (const k of [-1,1]) {
    tube(g,'#c0905d',[[0,1.39,.02],[k*.72,1.23,.02],[k*1.04,1.36,.02]],.018);
    tube(g,'#c0905d',[[0,-1.36,.02],[k*.62,-1.24,.02],[k*1.12,-1.18,.02]],.018);
    for (const y of [-.92,.74]) {
      tube(g,'#c59b69',[[k*1.44,y,.02],[k*1.14,y+.07,.02],[k*1.06,y+.46,.02]],.016);
    }
    for (let i=0;i<4;i++) ball(g,'#b98852',k*1.33,i*.32-.55,.019,.065,.11,.018);
  }
  tube(g,'#c69a6b',[[0,1.95,.02],[.02,.88,.02],[-.01,-.7,.02],[0,-1.89,.02]],.011);
  return g;
}
