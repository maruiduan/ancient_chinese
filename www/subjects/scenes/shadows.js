import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'

// Keep the high noon lamp just clear of the puppet in the opening view.
const presets={morning:[-1.55,.88],noon:[-.72,2.32],evening:[1.55,.88]}
const wall=-1.16
// World-space centreline of LampRails in physics_workshops.py.
const curvature=.27, railZ=x=>.84+curvature*x*x, travel=1.78
const {clamp}=T.MathUtils

// Flatten the *actual* triangles along rays from the bulb. The union of
// opaque triangles gives a hard silhouette, independent of shadow-map size.
function projection(root,figure,pedestal) {
  const vertices=[], indices=[], p=new T.Vector3()
  for(const object of [figure,pedestal]) object.traverse(mesh=>{
    if(!mesh.isMesh) return
    const {position}=mesh.geometry.attributes, index=mesh.geometry.index
    const offset=vertices.length
    for(let i=0;i<position.count;i++) {
      p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
      vertices.push(p.clone())
    }
    for(let i=0;i<(index?.count??position.count);i++) indices.push(offset+(index?index.getX(i):i))
  })
  // Clip in wall coordinates first. A triangle can gain at most one vertex
  // per clipping plane. Reuse both polygon buffers throughout a drag.
  const projected=vertices.map(()=>new T.Vector2())
  const polygon=()=>Array.from({length:7},()=>new T.Vector2())
  let points=polygon(), next=polygon(), count
  function clip(axis,edge,sign) {
    let n=0
    for(let i=0;i<count;i++) {
      const a=points[i], b=points[(i+1)%count]
      const u=a[axis]-edge, v=b[axis]-edge
      if(sign*u>=0) next[n++].copy(a)
      if(u*v<0) next[n++].lerpVectors(a,b,u/(u-v))
    }
    const swap=points
    points=next
    next=swap
    count=n
  }
  function surface(name,color,table=false) {
    const geo=new T.BufferGeometry()
    // A fan of up to five triangles for the paper, four for the table.
    const capacity=indices.length*(table?4:5)
    const positions=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',positions)
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}))
    mesh.name=name+figure.name
    mesh.frustumCulled=false
    root.add(mesh)
    let used
    function write(v) {
      if(table) positions.setXYZ(used++,v.x,.003,v.y)
      else positions.setXYZ(used++,v.x,v.y,wall+.004)
    }
    return light=>{
      mesh.visible=figure.visible
      if(!mesh.visible) return
      used=0
      for(let i=0;i<indices.length;i+=3) {
        const a=projected[indices[i]], b=projected[indices[i+1]], c=projected[indices[i+2]]
        const low=Math.min(a.y,b.y,c.y), high=Math.max(a.y,b.y,c.y)
        if(table ? low>=0 : high<.154 || low>3.205) continue
        points[0].copy(a)
        points[1].copy(b)
        points[2].copy(c)
        count=3
        if(table) {
          // Only rays below the wall base hit the table. Intersect those
          // rays with y=0, including the exact crossings at z=wall.
          if(high>0) clip('y',0,-1)
          for(let j=0;j<count;j++) {
            const v=points[j], f=light.y/(light.y-v.y)
            v.set(light.x+f*(v.x-light.x),light.z+f*(wall-light.z))
          }
        } else {
          if(low<.154) clip('y',.154,1)
          if(high>3.205) clip('y',3.205,-1)
        }
        // Floor intersections lie between the lamp and the wall in x.
        if(Math.min(a.x,b.x,c.x)<-2.75) clip('x',-2.75,1)
        if(Math.max(a.x,b.x,c.x)>2.75) clip('x',2.75,-1)
        for(let j=2;j<count;j++) {
          write(points[0])
          write(points[j-1])
          write(points[j])
        }
      }
      positions.count=used
      positions.clearUpdateRanges()
      positions.addUpdateRange(0,used*3)
      positions.needsUpdate=true
    }
  }
  const screen=surface('Shadow',0x402b25), floor=surface('Footprint',0x5c321e,true)
  return light=>{
    if(figure.visible) for(let i=0;i<vertices.length;i++) {
      const v=vertices[i]
      const k=(light.z-wall)/(light.z-v.z)
      projected[i].set(light.x+k*(v.x-light.x),light.y+k*(v.y-light.y))
    }
    screen(light)
    floor(light)
  }
}

export function shadows(root,node,state,onChange) {
  const stand=node('LampStand'), stem=node('LampStem'), head=node('LampHead')
  const aim=new T.Vector3(0,1.14,0), light=new T.Vector3(), hud={}
  const figures=['Cat','Robot','Pine'].map(node)
  root.updateMatrixWorld()
  const project=figures.map(figure=>projection(root,figure,node('Pedestal')))
  node('Parchment').traverse(o=>{o.receiveShadow=false})
  node('Bulb').material.emissive.set(0xffbd44).multiplyScalar(3)
  const glow=new T.PointLight(0xffc05a,2.6,5)
  head.add(glow)
  glow.position.z=.16
  // Paint the falloff across the paper, with the brightest patch on the
  // optical axis. Keep studio lighting off this projection surface.
  const paper=new T.PlaneGeometry(5.54,3.1,48,28)
  const screen=new T.Mesh(paper,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}))
  screen.position.set(0,1.68,wall+.002)
  root.add(screen)
  const positions=paper.attributes.position
  const colors=new T.BufferAttribute(new Float32Array(positions.count*3),3)
  paper.setAttribute('color',colors)
  const edge=new T.Color(0xcf914d), centre=new T.Color(0xfff2c9), color=new T.Color()
  const beam=new T.Mesh(new T.CylinderGeometry(.56,.29,1,48,1,true),new T.MeshBasicMaterial({
    color:0xffcb62,transparent:true,opacity:.08,blending:T.AdditiveBlending,depthWrite:false}))
  root.add(beam)
  const up=new T.Vector3(0,1,0), direction=new T.Vector3()
  function place(x,y) {
    light.set(x,y,railZ(x))
    stand.position.set(x,0,light.z)
    stem.scale.y=y-stem.position.y
    head.position.y=y
    head.lookAt(aim)
    direction.subVectors(aim,light)
    const distance=direction.length()
    direction.normalize()
    beam.quaternion.setFromUnitVectors(up,direction)
    beam.scale.y=distance-.32
    beam.position.copy(light).addScaledVector(direction,beam.scale.y/2)
    for(const figure of figures) figure.visible=figure.name===state.figure
    for(const cast of project) cast(light)
    const k=(light.z-wall)/light.z
    for(let i=0;i<positions.count;i++) {
      const dx=positions.getX(i)-x*(1-k), dy=positions.getY(i)+screen.position.y-y-(aim.y-y)*k
      color.lerpColors(edge,centre,Math.exp(-.165*(dx*dx+dy*dy)))
      colors.setXYZ(i,color.r,color.g,color.b)
    }
    colors.needsUpdate=true
  }

  let goal, start, progress
  function preset(key) {
    for(const name in presets) {
      state[name]=key===name
      onChange(name)
    }
    goal=presets[key]
    start=light.clone()
    progress=0
  }
  function action(key) {
    if(key==='reset') {
      state.figure='Cat'
      onChange('figure')
      preset('morning')
      goal=null
      place(...presets.morning)
    } else if(key==='figure') place(light.x,light.y)
    else preset(key)
  }
  const origin=new T.Vector3(), offset=new T.Vector3()
  const item={object:stand,
    onStart({hit}) {
      preset(null)
      offset.subVectors(light,hit.point)
    },
    onDrag({ray}) {
      // Intersect the offset ray with z=railZ(x). Solve for the change
      // in x so the nearer root stays on the grabbed branch in side views.
      origin.addVectors(ray.origin,offset)
      const d=ray.direction, horizontal=d.x*d.x+d.z*d.z
      if(horizontal<1e-8) return
      const a=curvature*d.x, b=2*a*light.x-d.z
      const c=d.x*(light.z-origin.z)-d.z*(light.x-origin.x)
      const disc=b*b-4*a*c
      // Beyond the curve's silhouette, stop at the tangent. The stable
      // root also covers a front-on ray (a=0) without a division by a.
      const dx=disc<=0 ? -b/(2*a) : -2*c/(b+(b<0?-1:1)*Math.sqrt(disc))
      const x=clamp(light.x+dx,-travel,travel)
      const t=((x-origin.x)*d.x+(railZ(x)-origin.z)*d.z)/horizontal
      place(x,clamp(origin.y+t*d.y,.78,2.62))
    }}
  place(...(state.noon?presets.noon:state.evening?presets.evening:presets.morning))
  return {darkStage:true,fov:22,view:[7.65,5.2,1.34,.012,.1,0,.38],portrait:[7.03,5.82,1.29,0,.2,0,.36],
    polarRange:[.65,1.51],hud,action,getGrabbables:()=>[item],
    update(dt) {
      if(goal) {
        progress=Math.min(1,progress+dt*2.1)
        const f=T.MathUtils.smoothstep(progress,0,1)
        place(T.MathUtils.lerp(start.x,goal[0],f),T.MathUtils.lerp(start.y,goal[1],f))
        if(progress===1) goal=null
      }
      hud.text=t('影子放大 ','Shadow ')+(1-wall/light.z).toFixed(2)+'×  ·  '+
        (light.y>1.85?t('高灯 · 短影','High lamp, short shadow'):t('低灯 · 长影','Low lamp, long shadow'))
      hud.hint=state.noon?t('影子更短','Shorter shadow'):
        light.x<-.2?t('影子向右','Shadow right'):light.x>.2?t('影子向左','Shadow left'):t('正后方','Straight back')
    }}
}
