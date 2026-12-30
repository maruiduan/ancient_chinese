import { vec, tau } from './model.js';

// Project the actual moving meshes, so the controls, camera and ray hits
// are identical with WebGL disabled or after a lost WebGL context.
export function paint(c,root,camera) {
  const {width:w,height:h}=c.canvas;
  const unit=w/(camera.right-camera.left);
  const jobs=[];
  c.clearRect(0,0,w,h);
  c.lineCap=c.lineJoin='round';
  function path(points) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
  }
  const depth=ps=>ps.reduce((a,p)=>a+p[2],0)/ps.length;
  root.traverseVisible(part=>{
    const {geometry,material,userData:data,matrixWorld:m}=part;
    if (!geometry || !material?.visible || !material.opacity) return;
    const e=m.elements;
    const project=([x,y,z])=>{
      const p=vec(x,y,z).applyMatrix4(m);
      return [w/2+unit*p.x,unit*(camera.top-p.y),p.z];
    };
    const [x,y,z]=project([0,0,0]);
    const shade=k=>material.color.clone().multiplyScalar(k).getStyle();
    const highlight=material.color.clone().lerp({r:1,g:.95,b:.82},.43).getStyle();
    const put=(d,fn)=>jobs.push({d:d+(data.layer||0),alpha:material.opacity,fn});
    const scale=vec().setFromMatrixScale(m);
    const p=geometry.parameters;
    function polygon(points,d=depth(points),light=1) {
      const ys=points.map(p=>p[1]);
      const g=c.createLinearGradient(0,Math.min(...ys),0,Math.max(...ys));
      g.addColorStop(0,shade(light*1.48));
      g.addColorStop(.35,shade(light));
      g.addColorStop(1,shade(light*.53));
      put(d,()=>{
        path(points);
        c.closePath();
        c.fillStyle=g;
        c.fill();
        c.strokeStyle=shade(.52);
        c.lineWidth=unit*.009;
        c.stroke();
      });
    }
    function stroke(points,r,d=depth(points)) {
      put(d,()=>{
        path(points);
        c.lineWidth=Math.max(.65,r*unit*2);
        c.strokeStyle=shade(.54);
        c.stroke();
        c.lineWidth*=.79;
        c.strokeStyle=shade(1.03);
        c.stroke();
        if (r*unit>2) {
          c.save();
          c.translate(-r*unit*.23,-r*unit*.4);
          path(points);
          c.lineWidth=r*unit*.28;
          c.strokeStyle=highlight;
          c.stroke();
          c.restore();
        }
      });
    }
    if (data.shade || data.halo) {
      put(data.shade?-50:z,()=>{
        c.save();
        c.translate(x,y);
        c.scale(unit*scale.x*(p?.width||1)/2,unit*scale.y*(p?.height*.17||1)/2);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,shade(1));
        g.addColorStop(1,'#ffffff00');
        c.fillStyle=g;
        c.fillRect(-1,-1,2,2);
        c.restore();
      });
    } else if (data.screen) {
      const {w,h}=data.screen;
      const a=project([-w/2,h/2,0]), b=project([w/2,h/2,0]), d=project([-w/2,-h/2,0]);
      put(z,()=>{
        c.save();
        c.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
        c.drawImage(material.map.image,0,0,1,1);
        c.restore();
      });
    } else if (data.slab) {
      const {h}=data.slab;
      const low=data.outline.map(([u,v])=>project([u,v,-h/2])), high=data.outline.map(project);
      const level=-20+part.position.y;
      const [back,front]=e[10]>0?[low,high]:[high,low];
      polygon(back,level,.56);
      for (let i=0;i<low.length;i++) {
        const j=(i+1)%low.length;
        polygon([low[i],low[j],high[j],high[i]],level,.76);
      }
      polygon(front,level);
    } else if (data.outline) {
      polygon(data.outline.map(project));
    } else if (geometry.type==='SphereGeometry') {
      // Project an oriented ellipsoid onto its two screen-space principal axes.
      const a=e[0]**2+e[4]**2+e[8]**2, b=e[1]**2+e[5]**2+e[9]**2;
      const s=e[0]*e[1]+e[4]*e[5]+e[8]*e[9], diff=Math.hypot(a-b,2*s);
      const r=unit*p.radius, rx=r*Math.sqrt((a+b+diff)/2), ry=r*Math.sqrt(Math.max(.000001,(a+b-diff)/2));
      put(z,()=>{
        c.save();
        c.translate(x,y);
        c.rotate(Math.atan2(-2*s,a-b)/2);
        c.scale(rx,ry);
        const g=c.createRadialGradient(-.24,-.37,0,0,0,1);
        g.addColorStop(0,highlight);
        g.addColorStop(.42,shade(1.09));
        g.addColorStop(1,shade(.45));
        c.fillStyle=g;
        c.beginPath();
        c.arc(0,0,1,0,tau);
        c.fill();
        c.restore();
      });
    } else if (p?.path || geometry.type==='TorusGeometry') {
      data.samples ??= p.path ? p.path.getPoints(p.tubularSegments).map(v=>v.toArray()) :
        Array.from({length:61},(_,i)=>[Math.cos(tau*i/60)*p.radius,Math.sin(tau*i/60)*p.radius,0]);
      const points=data.samples.map(project);
      const radius=(p.tube||p.radius)*scale.x;
      // A single continuous stroke keeps highlights and transparent tubes
      // seamless. Split only rings wrapping around other parts in depth.
      if (p.path || Math.hypot(e[2],e[6])*p.radius<.24) stroke(points,radius);
      else {
        const edge=points.slice(0,60);
        const start=edge.reduce((best,q,i)=>q[2]<edge[best][2]?i:best,0);
        const loop=edge.concat(edge).slice(start,start+61);
        for (let i=0;i<60;i+=15) stroke(loop.slice(i,i+16),radius);
      }
    } else if (geometry.type==='CylinderGeometry' || geometry.type==='LatheGeometry') {
      const profile=p.points || [{x:p.radiusBottom,y:-p.height/2},{x:p.radiusTop,y:p.height/2}];
      const rows=profile.map(({x:r,y})=>Array.from({length:24},(_,i)=>
        project([r*Math.cos(i*tau/24),y,r*Math.sin(i*tau/24)])));
      const left=[], right=[];
      for (const row of rows) {
        const t=row.map(q=>q[0]*e[5]+q[1]*e[4]);
        left.push(row[t.indexOf(Math.min(...t))]);
        right.push(row[t.indexOf(Math.max(...t))]);
      }
      polygon([...left,...right.reverse()]);
      if (e[6]>.02) polygon(rows.at(-1),depth(rows.at(-1))+.002,1.2);
      if (e[6]<-.02) polygon(rows[0],depth(rows[0])+.002,.92);
    }
  });
  for (const job of jobs.sort((a,b)=>a.d-b.d)) {
    c.globalAlpha=job.alpha;
    job.fn();
  }
  c.globalAlpha=1;
}
