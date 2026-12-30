import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { label } from './labels.js'
import { narrowBoard } from './nodes.js'

const v=(...args)=>new T.Vector3(...args)
const names=()=>({series:t('串联','Series'),parallel:t('并联','Parallel'),short:t('短路','Short')})

// 3 V source, two equal 6 Ω loads. For a fault, include the resistance
// of the cells and leads instead of dividing by an ideal zero resistance.
export function currents(mode,closed,installed) {
  const full=3/6
  if(!closed) return [0,0,0]
  if(mode==='short') return [3/.6,0,0]
  if(mode==='series') return Array(3).fill(installed.every(Boolean)?full/2:0)
  const [a,b]=installed.map(inPlace=>inPlace?full:0)
  return [a+b,a,b]
}

export function circuit(root,node) {
  const hud={}, blade=node('SwitchBlade'), knife=node('KnifeSwitch')
  narrowBoard(node,.89)
  knife.position.x=-.73
  blade.rotation.z=1.05
  let closed=false, mode='series', dragging=false
  const installed=[true,true]
  const battery=['BatPlus','BatMinus'].map(name=>node(name).material)
  label(root,[-1.88,.24,-.44],.26,.25,'#a82a22')('+')
  label(root,[-1.88,.24,.44],.26,.25,'#194b99')('−')
  const switchText=label(root,[-.73,.07,1.17],.74,.235)
  const bulbs=installed.map((_,i)=>{
    const socket=node('Bulb_'+i)
    socket.position.z=0
    socket.rotation.y=-Math.PI/2
    const glass=node('BulbGlass_'+i), filament=node('BulbFilament_'+i)
    const bulb=new T.Group()
    root.add(bulb)
    bulb.position.copy(socket.position)
    bulb.attach(glass)
    bulb.attach(filament)
    filament.material=filament.material.clone()
    filament.material.color.set(0x4e2e16)
    glass.material=glass.material.clone()
    const light=new T.PointLight(0xffab40,0,1.65)
    light.position.y=.44
    bulb.add(light)
    const draw=label(bulb,[0,.84,-.62],.68,.22)
    function illuminate(current) {
      const power=(current/.5)**2
      const warm=current<.5
      filament.material.emissive.set(warm?0xff7b12:0xffda78)
      filament.material.emissiveIntensity=power*18
      glass.material.emissive.copy(filament.material.emissive)
      glass.material.emissiveIntensity=power*4
      light.intensity=power*1.1
      draw(dragging?'':t('灯泡 ','Bulb ')+(i?'B':'A'))
    }
    function seat() {
      if(installed[i]) bulb.position.copy(socket.position)
      else bulb.position.set(i?1.99:-.73,-.14,.02)
    }
    return {bulb,socket,illuminate,seat}
  })

  // Back posts select series, front posts select parallel. Either battery
  // post connects the bypass. Show the targets only during a drag.
  const posts=[]
  for(let row=0;row<2;row++) for(let col=0;col<3;col++) {
    const position=node('Post_'+row+'_'+col).position
    const key=!col?'short':row?'series':'parallel'
    const target=new T.Group()
    root.add(target)
    target.position.copy(position)
    const ring=new T.Mesh(new T.TorusGeometry(.16,.022,8,36),
      new T.MeshBasicMaterial({color:!col?0xff5430:row?0xffc748:0x51e9ff}))
    ring.rotation.x=Math.PI/2
    target.add(ring)
    const draw=label(target,[0,.06,row?-.34:.35],.78,.21,!col?'#942416':'#16455c')
    posts.push({position,key,target,draw})
  }
  const wireMaterial=new T.MeshStandardMaterial({color:0xef854a,metalness:.68,roughness:.25,emissive:0xff1704})
  const wires=new T.Group()
  root.add(wires)
  const paths=[]
  function path(channel,curve) {
    const length=curve.getLength()
    paths.push({curve,channel,length,count:Math.max(1,Math.round(length/.27))})
  }
  function wire(channel,...points) {
    const curve=new T.CatmullRomCurve3(points.map(([x,z,y=.113])=>v(x,y,z)))
    const mesh=new T.Mesh(new T.TubeGeometry(curve,48,.032,10),wireMaterial)
    mesh.castShadow=true
    wires.add(mesh)
    path(channel,curve)
  }
  function connect(key) {
    mode=key
    paths.length=0
    for(const mesh of wires.children) mesh.geometry.dispose()
    wires.clear()
    const plus=[-1.45,-.78], minus=[-1.45,.78], clip=[-.45,.78,.21]
    const top=[0,-.78], bottom=[0,.78], farTop=[1.45,-.78], farBottom=[1.45,.78]
    path(0,new T.LineCurve3(v(-.45,.22,.78),v(-1.01,.22,.78)))
    wire(0,[-1.45,-.44,.22],plus)
    wire(0,[-1.01,.78,.21],minus,[-1.45,.44,.22])
    if(mode==='short') {
      wire(0,plus,[-.92,-.76],[-.58,-.5],[-.45,.35],clip)
      return
    }
    wire(0,plus,top)
    wire(0,bottom,clip)
    wire(1,top,[0,-.2,.14])
    wire(2,[1.45,.2,.14],farBottom,bottom)
    if(mode==='series') {
      wire(0,[0,.2,.14],[.18,.39],[.53,.31],[.92,-.31],[1.3,-.4],[1.45,-.2,.14])
    } else {
      wire(1,[0,.2,.14],bottom)
      wire(2,top,farTop,[1.45,-.2,.14])
    }
  }
  connect(mode)
  const beads=new T.InstancedMesh(new T.SphereGeometry(.046,10,8),
    new T.MeshBasicMaterial({color:new T.Color(.18,2.3,4)}),80)
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.026),
    new T.MeshBasicMaterial({color:new T.Color(7,2,.2)}),24)
  beads.frustumCulled=sparks.frustumCulled=false
  root.add(beads,sparks)
  const dot=new T.Object3D()
  let phase=0
  function flow(dt,time,current,hot) {
    phase+=dt*.95
    beads.count=0
    beads.material.color.setRGB(...(hot?[6,1.7,.12]:[.18,2.3,4]))
    dot.scale.setScalar(1)
    for(const {curve,channel,length,count} of paths) {
      const speed=current[channel]
      if(!speed) continue
      for(let i=0;i<count;i++){
        curve.getPointAt((i/count+phase*speed/length)%1,dot.position)
        dot.updateMatrix()
        beads.setMatrixAt(beads.count++,dot.matrix)
      }
    }
    beads.instanceMatrix.needsUpdate=true
    const pulse=.8+.2*Math.sin(13*time)
    wireMaterial.emissiveIntensity=hot?2.4*pulse:.035
    for(const m of battery) m.emissive.setRGB(hot?pulse*2:0,0,0)
    sparks.visible=hot
    if(!hot) return
    for(let i=0;i<sparks.count;i++){
      const age=(time*2+i*.37)%1
      dot.position.set(-.53+age*.48*Math.cos(i*7),.14+age*(1-age)*1.9,age*.7*Math.sin(i*7))
      dot.scale.set(1-age,3*(1-age),1-age)
      dot.updateMatrix()
      sparks.setMatrixAt(i,dot.matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
  }

  const board=new T.Plane(v(0,1,0),-.1)
  const items=bulbs.map(({bulb,socket,seat},i)=>{
    let before,original
    return {object:bulb,
      onStart(){before=installed[i];original=mode},
      onDrag({ray,dx,dy}){
        if(!dragging && Math.hypot(dx,dy)<6) return
        const p=ray.intersectPlane(board,v())
        if(!p) return
        dragging=true
        const post=posts.find(({position})=>position.distanceTo(p)<.39)
        if(post && mode!==post.key) connect(post.key)
        installed[i]=!!post || p.distanceTo(socket.position)<.32
        if(installed[i]) seat()
        else bulb.position.set(T.MathUtils.clamp(p.x,-2,2),.09,T.MathUtils.clamp(p.z,-1.25,1.25))
      },
      onEnd({cancelled}){
        if(cancelled){installed[i]=before;connect(original)}
        else if(!dragging) installed[i]=!before
        dragging=false
        seat()
      }}
  })
  let swing=0
  items.push({object:knife,cursor:'pointer',
    onStart(){swing=0},
    onDrag({dy,dx,height}){
      // The tip moves down and right as the blade enters the clip.
      swing=T.MathUtils.clamp((dy+dx)*10/height,-1,1)
    },
    onEnd({cancelled}){
      if(!cancelled) closed=Math.abs(swing)>.2?swing>0:!closed
      swing=0
    }
  })
  return {boutique:true,view:[5.75,4.65,.16,0,1.42],
    portrait:[4.85,4.38,.13,0,1.7],hud,getGrabbables:()=>items,
    action(key){
      if(key==='power') closed=!closed
      else connect(key)
    },
    update(dt,time){
      const opening=T.MathUtils.clamp((closed?0:1)-swing,0,1)
      blade.rotation.z=T.MathUtils.damp(blade.rotation.z,opening*1.05,16,dt)
      const contact=closed && opening===0
      const current=currents(mode,contact,installed)
      const hot=contact && mode==='short'
      flow(dt,time,current,hot)
      bulbs.forEach((b,i)=>b.illuminate(current[i+1]))
      switchText(t('开关','Switch'))
      const modes=names()
      for(const {target,draw,key} of posts) {
        target.visible=dragging
        if(dragging) draw(modes[key])
      }
      hud.danger=hot
      hud.text=hot?t('⚠ 短路啦！电流太大，电池会发烫！快断开开关！','⚠ Short circuit! Too much current — open the switch!'):
        modes[mode]+' · '+(contact?t('已合上','Closed'):t('已断开','Open'))+' · '+current[0]+' A'
      hud.hint=hot?t('快断开！','Open switch!'):t('亮灯 ','Bulbs lit ')+current.slice(1).filter(Boolean).length+' / 2'
    }}
}
