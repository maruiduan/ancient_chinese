import { simulation,trackCurve } from './coaster.js'
import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { playGentleChime, unlockAudio } from '../stars.js'
import { trace } from './optics.js'

const v=(...p)=>new T.Vector3(...p)
const {clamp,degToRad}=T.MathUtils
const spectrum=['#ff1908','#ff7300','#ffeb00','#11ff45','#00efff','#235aff','#9d26ff']
const up=v(0,1,0)
const bounds=o=>new T.Box3().setFromObject(o,true)

function projection(screen) {
  const box=bounds(screen), size=box.getSize(v())
  const canvas=document.createElement('canvas')
  canvas.width=1536
  canvas.height=1024
  const ctx=canvas.getContext('2d'), texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  // Blender's plane has baked vertex offsets. Derive the UVs from the
  // same world coordinates used to clip rays against its finite area.
  const pos=screen.geometry.attributes.position, uv=[]
  for(let i=0;i<pos.count;i++) {
    const p=screen.localToWorld(v().fromBufferAttribute(pos,i)).sub(box.min)
    uv.push(p.z/size.z,p.y/size.y)
  }
  screen.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  screen.material=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide})
  return {
    hit(origin,dir) {
      const distance=(box.min.x-origin.x)/dir.x
      if(distance<=0 || !isFinite(distance)) return
      const p=origin.clone().addScaledVector(dir,distance)
      if(p.z>=box.min.z && p.z<=box.max.z && p.y>=box.min.y && p.y<=box.max.y) return p
    },
    paint(spots) {
      const {width:w,height:h}=canvas
      ctx.fillStyle='#344155'
      ctx.fillRect(0,0,w,h)
      ctx.fillStyle='#8c9bae'
      ctx.font='24px monospace'
      for(let i=-65;i<=65;i++) {
        const x=w*(.5+i*.01/size.z)
        ctx.fillRect(x,h-100,2,i%5?17:35)
        ctx.fillRect(x,65,2,i%5?17:35)
        if(!(i%10)) ctx.fillText(i,x-13,h-30)
      }
      ctx.fillText('mm',w-60,h-30)
      if(spots.length) {
        const x=p=>w*(p.z-box.min.z)/size.z
        const y=h*(box.max.y-spots[0].p.y)/size.y
        spots.sort((a,b)=>a.p.z-b.p.z)
        const left=x(spots[0].p)-9,right=x(spots.at(-1).p)+9
        const gradient=ctx.createLinearGradient(left,0,right,0)
        for(const {p,color} of spots) gradient.addColorStop((x(p)-left)/(right-left),color)
        ctx.fillStyle=gradient
        ctx.filter='blur(32px)'
        ctx.fillRect(left,y-215,right-left,430)
        ctx.filter='blur(6px)'
        ctx.fillRect(left,y-174,right-left,348)
        ctx.filter='none'
      }
      texture.needsUpdate=true
    }
  }
}

function beam(root,color,radius) {
  const group=new T.Group()
  for(const [scale,power] of [[1,2.2],[2.5,.065]]) {
    const mesh=new T.Mesh(new T.CylinderGeometry(radius*scale,radius*scale,1,10),
      new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),
        blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
    group.add(mesh)
  }
  root.add(group)
  return (a,b)=>{
    group.visible=!!b
    if(!b) return
    group.position.lerpVectors(a,b,.5)
    group.scale.y=a.distanceTo(b)
    group.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
  }
}

export function prism(root,node,state) {
  const glass=node('PrismGroup'), lamp=node('FlashlightGroup'), lens=node('LampLens')
  const grip=node('PrismGripRing')
  grip.material=grip.material.clone()
  grip.material.emissive.set(0xff810b)
  node('ScreenGroup').position.z+=.32
  root.updateMatrixWorld()
  const screen=projection(node('ProjectionScreen')), incident=beam(root,0xffffff,.012)
  const paths=spectrum.map(color=>Array.from({length:5},()=>beam(root,color,.004)))
  let grabbed=false, result
  const hud={}
  function draw() {
    glass.rotation.y=degToRad(state.angle)
    lamp.rotation.y=degToRad(state.lampAngle)
    lamp.position.set(-1.48,0,0).applyAxisAngle(up,lamp.rotation.y)
    root.updateMatrixWorld()
    const start=lens.getWorldPosition(v()), spots=[]
    result=trace(start,glass)
    incident(start,result.rays[0].points[0])
    result.rays.forEach(({points,out},i)=>{
      if(out) {
        const end=points.at(-1), p=screen.hit(end,out)
        if(p) spots.push({p,color:spectrum[i]})
        points.push(p || end.clone().addScaledVector(out,1.55))
      }
      paths[i].forEach((draw,j)=>draw(points[j],points[j+1]))
    })
    screen.paint(spots)
  }
  function sweet() {
    Object.assign(state,{angle:21,lampAngle:24})
    draw()
  }
  sweet()
  let initial
  const items=[{object:glass,onStart(){grabbed=true;initial=state.angle},
    onDrag({dx,width}){ state.angle=clamp(initial+180*dx/width,-55,55); draw() }},
    {object:lamp,onStart(){initial=state.lampAngle},
      onDrag({dx,dy,width}){state.lampAngle=clamp(initial+(dy+dx)*100/width,-26,26); draw() }}]
  return {boutique:true,darkStage:true,view:[5.45,4.46,.1,-.74,.83],
    portrait:[4.64,4.1,.27,-.68,.87,.14],hud,getGrabbables:()=>items,
    action(key){if(key==='sweet') sweet()},
    update(dt,time){
      grip.material.emissiveIntensity=grabbed?.12:.55+.42*Math.sin(time*3)
      // A ray exactly on a sharp edge has no unique surface normal.
      const outcome=result.edge ? t('光碰到棱了，转一点','On an edge · turn slightly')
        : result.reflected ? t('全反射','Total internal reflection') : 'Δθ '+result.spread.toFixed(1)+'°'
      hud.text='θ₁ '+result.incidence.toFixed(1)+'°  ·  '+outcome
      hud.hint=t('棱镜','Prism')+' '+Math.round(state.angle)+'° · '+t('灯','Lamp')+' '+Math.round(state.lampAngle)+'° ↔'
    }}
}


export async function coaster(root,node,state) {
  const C=await import('/shared/physics/cannon-es.js')
  const handles=[0,1,2].map(i=>node('Handle_'+i)), marble=node('Marble')
  const radius=bounds(marble).getSize(v()).x/2
  const bell=node('FinishBell'), flag=node('FinishFlag')
  const posts=node('FinishGate').children.filter(o=>o.name.startsWith('GatePost'))
  const arch=node('GateArch')
  const steel=new T.MeshStandardMaterial({color:0xe5edff,metalness:.88,roughness:.18})
  const rails=[-.085,.085].map(z=>{
    const rail=new T.Mesh(undefined,steel)
    rail.position.z=z
    rail.castShadow=true
    root.add(rail)
    return rail
  })
  const ties=new T.InstancedMesh(new T.BoxGeometry(.066,.044,.32),
    new T.MeshStandardMaterial({color:0x995132,roughness:.48}),80)
  ties.castShadow=true
  root.add(ties)
  const spark=new T.InstancedMesh(new T.OctahedronGeometry(.022),
    new T.MeshBasicMaterial({color:new T.Color(5,2.7,.3)}),36)
  root.add(spark)
  const dot=new T.Object3D()
  let sim,status,age
  const hud={energy:[0,0]}
  function reset(){
    sim.reset()
    status='ready'
    age=0
    marble.position.copy(sim.ball.position)
    marble.quaternion.copy(sim.ball.quaternion)
  }
  function rebuild() {
    const curve=trackCurve(handles.map(h=>h.position.y))
    const lift=Math.max(0,handles[2].position.y-.75)
    bell.position.y=1.3+lift
    flag.position.y=1.36+lift
    arch.position.y=lift
    for(const post of posts) {
      post.position.y=.68+lift/2
      post.scale.y=1+lift/1.35
    }
    for(const rail of rails) {
      rail.geometry.dispose()
      rail.geometry=new T.TubeGeometry(curve,180,.025,10)
    }
    const length=curve.getLength()
    ties.count=Math.floor(length/.22)+1
    for(let i=0;i<ties.count;i++) {
      const u=i*.22/length, tangent=curve.getTangentAt(u)
      dot.scale.setScalar(1)
      dot.position.copy(curve.getPointAt(u))
      dot.rotation.set(0,0,Math.atan2(tangent.y,tangent.x))
      dot.translateY(-.039)
      dot.updateMatrix()
      ties.setMatrixAt(i,dot.matrix)
    }
    ties.instanceMatrix.needsUpdate=true
    ties.computeBoundingSphere()
    sim=simulation(C,curve,radius)
    state.heights=handles.map(h=>h.position.y)
    reset()
  }
  rebuild()
  function release(){reset();status='rolling'}
  const plane=new T.Plane()
  let offset
  const items=handles.map(object=>({object,cursor:'ns-resize',
    onStart({camera,hit}){
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(v()),hit.point)
      offset=object.position.y-hit.point.y
    },
    onDrag({ray}){
      const p=ray.intersectPlane(plane,v())
      if(p){ object.position.y=clamp(p.y+offset,.35,2.05); rebuild() }
    }
  }))
  items.push({object:marble,onStart:unlockAudio,onDrag(){},onEnd({cancelled}){if(!cancelled)release()}})
  return {boutique:true,darkStage:true,view:[6.6,4.15,1.13,-.12,.35],
    portrait:[6.43,4.8,1.15,.52,.55,.32],hud,getGrabbables:()=>items,
    action(key){ if(key==='release') release(); if(key==='ready') reset() },
    update(dt){
      const {ball}=sim
      age+=dt
      if(status==='rolling'||status==='stall') {
        sim.step(dt)
        marble.position.copy(ball.position)
        marble.quaternion.copy(ball.quaternion)
        if(ball.position.x>=2.35 && status!=='win'){
          status='win'
          age=0
          playGentleChime(880)
        } else if(ball.velocity.x<-.04 || age>9) status='stall'
      }
      const win=status==='win', swing=win?Math.sin(age*14)*Math.exp(-age*2):0
      bell.rotation.z=.8*swing
      flag.rotation.y=1.4*swing
      spark.visible=win && age<1.1
      if(spark.visible) {
        for(let i=0;i<spark.count;i++){
          const a=i*2.4,r=age*(.45+i%6*.18)
          dot.position.set(2.45+Math.cos(a)*r,bell.position.y-.2+age*(1.8+i%5*.39)-3*age*age,Math.sin(a)*r)
          dot.scale.setScalar(1-age/1.1)
          dot.updateMatrix()
          spark.setMatrixAt(i,dot.matrix)
        }
        spark.instanceMatrix.needsUpdate=true
      }
      const pe=ball.mass*9.82*ball.position.y
      const ke=(ball.mass*ball.velocity.lengthSquared()+ball.inertia.x*ball.angularVelocity.lengthSquared())/2
      const max=ball.mass*9.82*(handles[0].position.y+radius)
      hud.energy=[pe/max,ke/max]
      hud.text=({ready:t('准备就绪','Ready'),rolling:t('冲刺中','Rolling!'),win:t('叮！到达终点！','Bell rung!'),
        stall:t('能量不够，滑回谷底了！','Not enough energy — rolled back!')})[status]+'\n'+
        t('势能 ','PE ')+pe.toFixed(2)+' J  ·  '+t('动能 ','KE ')+ke.toFixed(2)+' J'
      hud.hint=t('拖把手 · 点球','Drag handles · Tap ball')
      state.marbleX=ball.position.x
    }}
}
