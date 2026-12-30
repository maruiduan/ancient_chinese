import { T, vec, tau, drawGlow } from './shapes.js';

// The cylinder rims, the vertices of a capsule and a hemisphere can project
// to nested contours. Keep only their outer tangent points.
function silhouette(points) {
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function chain(list) {
    const hull=[];
    for (const p of list) {
      while (hull.length>1) {
        const a=hull.at(-2), b=hull.at(-1);
        if ((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0])) break;
        hull.pop();
      }
      hull.push(p);
    }
    hull.pop();
    return hull;
  }
  return [...chain(points),...chain(points.reverse())];
}

// Painter's algorithm for the same scene graph and orthographic camera.
// Project analytic silhouettes instead of rasterizing thousands of triangles.
export function paintCanvas(c, scene, w, h, unit, dpr) {
  c.setTransform(dpr,0,0,dpr,0,0);
  c.clearRect(0,0,w,h);
  c.lineCap = c.lineJoin = 'round';
  scene.updateMatrixWorld();
  const commands = [];
  scene.traverseVisible(m => {
    if (!m.isMesh && !m.isSprite) return;
    const { matrixWorld: matrix, material, geometry, userData } = m;
    if (!material.opacity) return;
    const project = point => {
      const {x,y,z} = point.clone().applyMatrix4(matrix);
      return [w/2+x*unit,h/2-y*unit,z];
    };
    const [x,y,z] = project(vec());
    const scale = vec().setFromMatrixScale(matrix).multiplyScalar(unit);
    if (scale.x < .001 || scale.y < .001) return;
    const add = (depth, draw) => commands.push({ depth, alpha: material.opacity, draw });
    if (m.isSprite) {
      if (userData.halo) add(z,()=>drawGlow(c,x,y,scale.x,scale.y,'#'+material.color.getHexString()));
      else add(z,()=>c.drawImage(material.map.image,x-scale.x/2,y-scale.y/2,scale.x,scale.y));
      return;
    }
    const color = new T.Color(userData.tint ?? material.color);
    const tint = k => color.clone().multiplyScalar(k).getStyle();
    const base = tint(1), light = color.clone().lerp(new T.Color(0xffffff),.4).getStyle();
    const params = geometry.parameters;
    if (userData.shade) {
      const rw = params.width*scale.x/2, rh = params.height*scale.y*.13;
      add(z-.1,()=>{
        c.save();
        c.translate(x,y); c.scale(rw,rh);
        const wash=c.createRadialGradient(0,0,.05,0,0,1);
        wash.addColorStop(0,base); wash.addColorStop(1,'#69390400');
        c.fillStyle=wash; c.fillRect(-1,-1,2,2);
        c.restore();
      });
    } else if ((geometry.type === 'SphereGeometry' && params.thetaLength===Math.PI) || geometry.type === 'IcosahedronGeometry') {
      // Eigenvectors of the projected ellipsoid give the axes of its ellipse.
      const e=matrix.elements;
      const a=e[0]**2+e[4]**2+e[8]**2, b=e[1]**2+e[5]**2+e[9]**2, d=e[0]*e[1]+e[4]*e[5]+e[8]*e[9];
      const diff=Math.hypot(a-b,2*d);
      const radius = params.radius*unit;
      const rx=radius*Math.sqrt((a+b+diff)/2), ry=radius*Math.sqrt(Math.max(.000001,(a+b-diff)/2));
      const angle=Math.atan2(-2*d,a-b)/2;
      add(z,()=>{
        const grad=c.createRadialGradient(x-rx*.32,y-ry*.45,0,x,y,rx);
        grad.addColorStop(0,light); grad.addColorStop(.55,base); grad.addColorStop(1,tint(.47));
        c.beginPath(); c.ellipse(x,y,rx,ry,angle,0,tau);
        c.fillStyle=grad; c.fill();
      });
    } else if (geometry.type === 'CylinderGeometry' && params.height > params.radiusTop * 2) {
      const [a,b] = [-1,1].map(s=>project(vec(0,s*params.height/2,0)));
      const line=Math.max(1,scale.x*(params.radiusTop+params.radiusBottom));
      add(z,()=>stroke([a,b],base,line));
    } else if (geometry.type === 'TubeGeometry' || geometry.type === 'TorusGeometry') {
      const points = params.path ? params.path.getPoints(params.tubularSegments) :
        Array.from({length:65},(_,i)=>vec(Math.cos(tau*i/64)*params.radius,Math.sin(tau*i/64)*params.radius,0));
      const line=Math.max(.6,2*scale.x*(params.tube || params.radius));
      const path=points.map(project);
      for (let i=0; i<path.length-1; i+=5) {
        const part=path.slice(i,i+6);
        add(part[Math.floor(part.length/2)][2],()=>{
          stroke(part,base,line);
          if (line>5) stroke(part,light,line*.16,-line*.23);
        });
      }
    } else {
      const pos=geometry.attributes.position;
      const point=i=>project(vec().fromBufferAttribute(pos,i));
      let points=[];
      if (userData.sheet) {
        const cols=params.widthSegments, rows=params.heightSegments;
        for (let i=0; i<cols; i++) points.push(point(i));
        for (let j=0; j<rows; j++) points.push(point(j*(cols+1)+cols));
        for (let i=cols; i>0; i--) points.push(point(rows*(cols+1)+i));
        for (let j=rows; j>0; j--) points.push(point(j*(cols+1)));
      } else if (geometry.type === 'ExtrudeGeometry') {
        for (const p of params.shapes.getPoints()) points.push(project(vec(p.x,p.y,0)));
      } else {
        for (let i=0; i<pos.count; i++) points.push(point(i));
        points=silhouette(points);
        if (points.length<3) return;
      }
      const ys=points.map(p=>p[1]);
      const depth=userData.sheet?points.reduce((s,p)=>s+p[2],0)/points.length:z;
      add(depth,()=>{
        const grad=c.createLinearGradient(0,Math.min(...ys),0,Math.max(...ys));
        grad.addColorStop(0,light); grad.addColorStop(.53,base); grad.addColorStop(1,tint(.58));
        c.beginPath();
        for (const p of points) c.lineTo(p[0],p[1]);
        c.fillStyle=grad; c.fill();
      });
    }
  });
  function stroke(points,color,width,dy=0) {
    c.beginPath();
    for (const p of points) c.lineTo(p[0],p[1]+dy);
    c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  commands.sort((a,b)=>a.depth-b.depth);
  for (const {alpha,draw} of commands) { c.globalAlpha=alpha; draw(); }
  c.globalAlpha=1;
}
