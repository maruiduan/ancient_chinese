import { chemLab } from './boutique-chemistry.js'
import * as T from '../../shared/three/three.module.js'
import { findNode } from './nodes.js'

const {sin,cos,PI} = Math
const {damp} = T.MathUtils
const clamp = x => Math.max(0,Math.min(1,x))
const series = (n,fn) => Array.from({length:n},(_,i)=>fn(i))
const vec = (...xyz) => new T.Vector3(...xyz)
function add(parent,obj,x=0,y=0,z=0) {
  parent.add(obj)
  obj.position.set(x,y,z)
  return obj
}

function lamp(parent,x,y,z,hex) {
  return add(parent,new T.PointLight(hex,0,2.4),x,y,z)
}
// One draw call per cloud. Radius zero hides unused instances.
function cloud(parent,n,hex,bright=false,geometry=new T.SphereGeometry(1,10,8)) {
  const material = bright ? new T.MeshBasicMaterial({color:hex,toneMapped:false})
    : new T.MeshStandardMaterial({color:hex,roughness:.33})
  const mesh = add(parent,new T.InstancedMesh(geometry,material,n))
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const dot = new T.Object3D()
  return {mesh,material, draw(fn) {
    for (let i=0;i<n;i++) {
      dot.scale.setScalar(1)
      fn(dot,i)
      dot.updateMatrix()
      mesh.setMatrixAt(i,dot.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }}
}

function approach(value,target,dt,rate=9) {
  const next = damp(value,target,rate,dt)
  return Math.abs(next-target)<.001 ? target : next
}

const scenes = {
  chem_lab:chemLab,
  density_rainbow(root,node,state,onChange) {
    const layers = ['Honey','Soap','Water','Oil','Alcohol'].map(name=>node('Layer_'+name))
    for (const layer of layers) {
      for (const mesh of layer.children) {
        // Composite the liquids over the transparent glass foot at every viewing angle.
        mesh.renderOrder=1
        mesh.material=new T.MeshPhongMaterial({color:mesh.material.color,transparent:true,
          emissive:mesh.material.color,emissiveIntensity:.38,shininess:55,specular:0x555555,toneMapped:false})
      }
    }
    const drop = node('DropObject')
    const objects = {grape:[node('Grape'),.69],lego:[node('Brick'),.97],
      cork:[node('Cork'),1.57],bolt:[node('Nut'),.25]}
    // Keep enlarged dry samples by the glass for comparison.
    const samples=[]
    for (const [key,x] of [['grape',-.882],['cork',.882]]) {
      const sample=add(root,objects[key][0].clone(),x,.363,0)
      sample.scale.setScalar(1.68)
      const home=sample.position.clone()
      const plane=new T.Plane()
      samples.push({object:sample,
        onStart({camera}){plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(vec()),home)},
        onDrag({ray}){ray.intersectPlane(plane,sample.position)},
        onEnd({cancelled}){
          sample.position.copy(home)
          if(cancelled) return
          state.object=key
          selected=null
          onChange('object')
        }
      })
    }
    for (const [part] of Object.values(objects)) drop.add(part)
    // Stand the nut on a hex face at the inner floor, keeping the drop pivot unchanged.
    const [nut,nutHeight]=objects.bolt
    nut.rotation.x=PI/2
    const floor=.135
    nut.position.set(0,floor+.146*cos(PI/6)-nutHeight,.085)
    const shadow=add(root,new T.Mesh(new T.CircleGeometry(1,24),
      new T.MeshBasicMaterial({color:0x321909,transparent:true})),0,floor+.001,.12+nut.position.z)
    shadow.rotation.x=-PI/2
    shadow.scale.set(.146,.105,1)
    root.traverse(o=>{
      if (o.material?.transparent) {
        o.material.depthWrite=false
        o.material.side=T.FrontSide
      }
    })
    let selected, height, swirl = 0
    return {studio:true,darkStage:true,getGrabbables:()=>samples,view:[3.22,2.73,.8,-.165,.165],update(dt,t,s) {
      const [object,target] = objects[s.object]
      if (selected!==object) {
        selected = object
        height = 2
        for (const part of drop.children) part.visible = part===object
      }
      swirl = approach(swirl,1-s.settle/100,dt)
      height = approach(height,target,dt,object===nut ? 6 : 3.8)
      const y=height+.04*swirl*sin(t*3)
      drop.position.set(.08*swirl*cos(3*t),object===nut ? Math.max(nutHeight,y) : y,.12)
      shadow.visible=object===nut && y<nutHeight+.08
      shadow.position.x=drop.position.x
      shadow.material.opacity=.85*clamp(1-(y-nutHeight)/.08)
      layers.forEach((layer,i)=>{
        layer.rotation.z = .11*swirl*sin(t*3+i)
        layer.rotation.x = .09*swirl*cos(t*3+i)
        layer.scale.y = 1+.32*swirl
        for (const mesh of layer.children) {
          mesh.material.opacity = (i===0 ? .64 : .54)-.25*swirl
        }
      })
    }}
  },

  lemon_battery(root,node,state,onChange) {
    const fruit=node('Fruit'), socket=node('BulbSocket'), bulb=node('LEDBulb').material
    bulb.emissive.set(0xffc72e)
    const light = lamp(root,0,.91,-.29,0xffda37)
    const halo = add(root,new T.Sprite(new T.SpriteMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xffad0d
    })),0,.85,-.39)
    const glow=new Uint8Array(64*64*4)
    for (let i=0;i<4096;i++) {
      const r=Math.hypot(i%64-32,Math.floor(i/64)-32)/32
      glow.set([255,255,255,255*Math.max(0,1-r)**2],4*i)
    }
    halo.material.map=new T.DataTexture(glow,64,64)
    halo.material.map.needsUpdate=true
    const fruits=[]
    const cells=series(4,i=>{
      const cell=node('Lemon_'+(i+1))
      const lemon=add(cell,i ? fruit.clone() : fruit)
      fruits.push(lemon)
      lemon.rotation.x=-.07
      const shadow=add(cell,new T.Mesh(new T.PlaneGeometry(.9,.9),new T.MeshBasicMaterial({
        map:halo.material.map,color:0x240d02,transparent:true,depthWrite:false
      })),0,-.313,0)
      shadow.rotation.x=-PI/2
      return cell
    })
    const leads = [0xb41919,0x243848].map(color=>
      new T.MeshStandardMaterial({color,roughness:.32}))
    let wires=[], count, brightness=.2, phase=0
    function wire(a,b,rise,material) {
      const mid = vec().lerpVectors(a,b,.5)
      mid.y = Math.max(a.y,b.y)+rise
      if (rise<.2) {
        mid.z+=.28
        mid.y-=.21
      }
      const path = new T.CatmullRomCurve3([a,a.clone().add(vec(0,.078,0)),mid,
        b.clone().add(vec(0,.078,0)),b])
      const tube = add(root,new T.Mesh(new T.TubeGeometry(path,48,.018,8),material))
      const electrons = cloud(tube,5,0xffff51,true)
      wires.push({tube,path,electrons})
    }
    function connect(n) {
      for (const {tube,electrons} of wires) {
        root.remove(tube)
        tube.geometry.dispose()
        electrons.mesh.dispose()
        electrons.mesh.geometry.dispose()
        electrons.material.dispose()
      }
      wires=[]
      const terminal=(cell,sign)=>cell.position.clone().add(vec(.139*sign,.636,0))
      cells.forEach((cell,i)=>{
        cell.visible=i<n
        const x=(i-(n-1)/2)*(n===2 ? 1.03 : .733)
        cell.position.set(x,.566,.49-.38*x*x)
        fruits[i].rotation.y=x<0 ? -.77 : .77
        if (i && i<n) wire(terminal(cells[i-1],1),terminal(cell,-1),.11,leads[1])
      })
      // Electron flow along each lead is from zinc towards copper.
      wire(socket.position.clone().add(vec(-.265,.26,0)),terminal(cells[0],-1),.29,leads[0])
      wire(terminal(cells[n-1],1),socket.position.clone().add(vec(.265,.26,0)),.29,leads[1])
    }
    let initial
    const items=fruits.map(object=>({object,
      onStart(){initial=state.lemons},
      onDrag({dx,width}){
        state.lemons=T.MathUtils.clamp(initial+Math.round(7*dx/width),1,4)
        onChange('lemons')
      }
    }))
    return {studio:true,darkStage:true,getGrabbables:()=>items.slice(0,count),view:[3.96,2.83,.58,-.04,.63],update(dt,t,s) {
      if (count!==s.lemons) {
        count=s.lemons
        connect(count)
      }
      brightness = approach(brightness,[0,.025,.23,.64,1][count],dt)
      phase += dt*(.23+.34*brightness)
      for (const {path,electrons} of wires) electrons.draw((dot,i)=>{
        path.getPointAt((phase+i/5)%1,dot.position)
        dot.scale.setScalar(.026)
      })
      halo.material.opacity=brightness
      halo.scale.setScalar(.5+.75*brightness)
      bulb.emissiveIntensity = brightness*5
      light.intensity = brightness**2*1.8
    }}
  },

}

export function chemistryScene(id,root,state,onChange) {
  return scenes[id](root,name=>findNode(root,name),state,onChange)
}
