// Share the geometry primitives with Biology.
import { T, group, mesh, rod, shade, vec, tau, sample } from '../biology/shapes.js';
export { T, group, mesh, rod, vec, tau, sample };
export { glass, lit, halo, dispose } from '../biology/shapes.js';

export const brass={color:0xb59965,roughness:.46,metalness:.54};
export const gold={color:0xdbb878,roughness:.41,metalness:.50};
export const bronze={color:0x916143,roughness:.47,metalness:.62};
export const bone={color:0xf6eddb,roughness:.52};
export const jade={color:0x435e5c,roughness:.56,metalness:.16};
export const vein=0x487590, artery=0xb54d45;
export const clear=(color,opacity)=>new T.MeshBasicMaterial({
  color,transparent:true,opacity,depthWrite:false,toneMapped:false,side:T.DoubleSide,
});

export function texture(width,height,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  draw(canvas.getContext('2d',{willReadFrequently:true}),width,height);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
export function walnut() {
  const map=texture(512,192,(c,w,h)=>{
    c.fillStyle='#ffecd6';
    c.fillRect(0,0,w,h);
    for (let i=0;i<270;i++) {
      c.strokeStyle='rgba(85,32,9,'+(.13+.1*Math.sin(i*11))+')';
      c.lineWidth=.6+Math.sin(i*1.3)**2*2;
      c.beginPath();
      for (let x=0;x<=w;x+=3) {
        const u=x*tau/w;
        c.lineTo(x,i-34+Math.sin(u+i*.021)*9+3*Math.sin(u*3-i*.13)+1.2*Math.cos(12*u+i));
      }
      c.stroke();
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return {color:0x8c674f,roughness:.56,map};
}

// Scale tessellation to the size of the part. The many tiny rivets and
// blood beads need far fewer triangles than a lens or a lung.
export function ball(parent,paint,p,x,y=x,z=x) {
  const r=Math.max(x,y,z);
  const sides=r<.14?10:r<.45?18:36;
  const m=mesh(parent,new T.SphereGeometry(1,sides,Math.ceil(sides*.63)),paint,p);
  m.scale.set(x,y,z);
  return m;
}
export function ring(parent,paint,p,r,width,horizontal=false) {
  const m=mesh(parent,new T.TorusGeometry(r,width,width<.04?6:10,r<.31?24:r<.8?40:72),paint,p);
  if (horizontal) m.rotation.x=Math.PI/2;
  return m;
}
export function drum(parent,paint,p,r,h,bottom=r,sides=r<.34?24:48) {
  return mesh(parent,new T.CylinderGeometry(r,bottom,h,sides),paint,p);
}
export function tube(parent,paint,points,radius,closed=false) {
  const curve=points.isCatmullRomCurve3 ? points : new T.CatmullRomCurve3(points.map(p=>vec(...p)),closed);
  const count=Math.max(12,Math.min(80,curve.points.length*(curve.points.length>12?2:5)));
  return mesh(parent,new T.TubeGeometry(curve,count,radius,radius<.04?6:12,closed),paint);
}
export function lathe(parent,paint,p,profile,sides=48) {
  return mesh(parent,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),sides),paint,p);
}
function along(part,a,b) {
  const start=vec(...a), axis=vec(...b).sub(start);
  part.position.copy(start).addScaledVector(axis,.5);
  part.scale.y=axis.length();
  part.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize());
  return part;
}
export function link(parent,paint,r,r2=r) {
  const part=drum(parent,paint,[0,0,0],r2,1,r,12);
  return (a,b)=>along(part,a,b);
}

// Surface between sampled rings. The outline also describes the section
// seen by the Canvas painter, including concavities in the heart walls.
export function surface(parent,paint,rows,outline=rows[0]) {
  const geometry=new T.BufferGeometry(), positions=[], indices=[], uv=[];
  const n=rows[0].length;
  rows.forEach((row,j)=>row.forEach((p,i)=>{
    positions.push(...p);
    uv.push(i/(n-1),j/(rows.length-1));
    if (i && j) {
      const k=j*n+i;
      indices.push(k-n-1,k-n,k,k-n-1,k,k-1);
    }
  }));
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const part=mesh(parent,geometry,paint);
  part.material.side=T.DoubleSide;
  part.userData.outline=outline;
  return part;
}
export function plate(parent,paint,points,depth,bevel=.035) {
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geo=new T.ExtrudeGeometry(path,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
  geo.translate(0,0,-depth/2);
  const part=mesh(parent,geo,paint);
  part.userData.outline=points.map(([x,y])=>[x,y,depth/2]);
  return part;
}
export function disc(g,paint,p,r,h) {
  const m=drum(g,paint,p,r,h);
  m.rotation.x=Math.PI/2;
  return m;
}
export function bolt(g,p,r=.09) {
  disc(g,bronze,p,r,.05);
  const [x,y,z]=p;
  ball(g,gold,[x,y,z+.03],r*.84,r*.84,r*.34);
  rod(g,bronze,[x-r*.5,y-r*.22,z+.03+r*.31],[x+r*.5,y+r*.22,z+.03+r*.31],r*.09);
}
export function handle(g,p,r) {
  // Fill the hole for picking only. The target stays large on touch screens.
  return ball(g,new T.MeshBasicMaterial({visible:false}),p,r);
}

// Layered, turned edge, fine brass stringing and recessed brass fasteners.
export function base(g,y,width,depth=2.55) {
  const mount=group(g,[0,y,0]);
  const wood=walnut();
  const layer=(paint,dy,w,d,h,r)=>{
    const points=[];
    for (let i=0;i<4;i++) for (let j=0;j<=8;j++) {
      const a=(i+j/8)*Math.PI/2;
      points.push([(w/2-r)*[1,-1,-1,1][i]+r*Math.cos(a),(d/2-r)*(i<2?1:-1)+r*Math.sin(a)]);
    }
    const m=plate(mount,paint,points,h,Math.min(h*.27,.045));
    m.position.y=dy;
    m.rotation.x=-Math.PI/2;
    m.userData.slab={w,d,h,r};
    const {position,uv}=m.geometry.attributes;
    for (let i=0;i<position.count;i++) {
      uv.setXY(i,position.getX(i)*.27,(position.getY(i)+position.getZ(i)*2)*.54);
    }
  };
  shade(mount,[.15,-.5,0],width*1.66,depth*2.7,.46);
  shade(mount,[0,-.49,0],width*1.28,depth*1.91,.65);
  layer(0x553e32,-.385,width-.1,depth-.14,.1,.39);
  layer(brass,-.32,width,depth,.048,.4);
  layer(wood,-.189,width-.13,depth-.1,.205,.36);
  layer(bronze,-.064,width-.03,depth,.05,.4);
  layer(wood,-.008,width,depth,.068,.4);
  layer(gold,.043,width-.37,depth-.34,.017,.32);
  layer(jade,.06,width-.43,depth-.4,.028,.28);
  for (const x of [-1,1]) {
    for (const z of [-1,1]) ball(mount,gold,[x*(width/2-.43),.08,z*(depth/2-.42)],.077,.038,.077);
    bolt(mount,[x*(width/2-.64),-.183,depth/2-.03],.06);
  }
  return mount;
}
export function post(g,x,y,z,h,r=.13) {
  const p=group(g,[x,y,z]);
  drum(p,brass,[0,h/2,0],r,h);
  for (const [dy,scale] of [[.07,2.7],[.15,2],[.21,1.46],[h-.15,1.3],[h-.06,1.8]]) {
    drum(p,brass,[0,dy,0],r*scale,.085);
    ring(p,gold,[0,dy+.033,0],r*scale,.018,true);
  }
  return p;
}
