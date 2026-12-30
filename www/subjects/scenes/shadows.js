import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'

const presets={morning:[-1.55,.88],noon:[-1.72,2.32],evening:[1.55,.88]}
const wall=-1.16
// World-space centreline of LampRails in physics_workshops.py.
const railZ=x=>.84+.27*x*x, travel=1.78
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
  function surface(name,color) {
    const geo=new T.BufferGeometry()
    geo.setIndex(indices)
    const positions=new T.BufferAttribute(new Float32Array(vertices.length*3),3).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',positions)
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}))
    mesh.name=name+figure.name
    mesh.frustumCulled=false
    root.add(mesh)
    return {mesh,positions}
  }
  const screen=surface('Shadow',0x402b25), floor=surface('Footprint',0x5c321e)
  return light=>{
    screen.mesh.visible=floor.mesh.visible=figure.visible
    if(!figure.visible) return
    for(let i=0;i<vertices.length;i++) {
      const v=vertices[i]
      const k=(light.z-wall)/(light.z-v.z)
      const x=light.x+k*(v.x-light.x), y=light.y+k*(v.y-light.y)
      screen.positions.setXYZ(i,clamp(x,-2.75,2.75),clamp(y,.154,3.205),wall+.004)
      // The floor intercepts rays that would cross the wall below the table.
      const f=y<0?light.y/(light.y-v.y):k
      floor.positions.setXYZ(i,light.x+f*(v.x-light.x),.003,light.z+f*(v.z-light.z))
    }
    screen.positions.needsUpdate=floor.positions.needsUpdate=true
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
  const plane=new T.Plane(), point=new T.Vector3(), offset=new T.Vector3()
  const item={object:stand,
    onStart({hit}) {
      preset(null)
      plane.setFromNormalAndCoplanarPoint(new T.Vector3(0,0,1),hit.point)
      offset.subVectors(light,hit.point)
    },
    onDrag({ray}) {
      if(!ray.intersectPlane(plane,point)) return
      point.add(offset)
      place(clamp(point.x,-travel,travel),clamp(point.y,.78,2.62))
    }}
  place(...presets.morning)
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
      hud.hint=light.x<-.2?t('影子向右','Shadow right'):light.x>.2?t('影子向左','Shadow left'):t('正后方','Straight back')
    }}
}
