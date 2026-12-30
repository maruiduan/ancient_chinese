import * as T from '../../shared/three/three.module.js'
import { pick, t } from '../i18n.js'
import { FLAME_SALTS } from '../data/chemistry.js'

const salts={
  Na:[0xffbe0b,'金黄','gold'],Cu:[0x10b981,'翠绿','emerald'],
  K:[0xc084fc,'淡紫','lilac'],Sr:[0xf43f5e,'深红','crimson'],
  Ba:[0xa3e635,'苹果绿','apple green'],Li:[0xec4899,'玫红','rose']
}
const v=(...xyz)=>new T.Vector3(...xyz)
const {clamp,lerp,smoothstep}=T.MathUtils

function flame(parent,y,height) {
  const group=new T.Group()
  group.position.y=y
  parent.add(group)
  const light=new T.PointLight(0xffffff,1,1.6)
  light.position.y=height*.36
  group.add(light)
  const profile=[[0,0],[.1,.04],[.16,.2],[.14,.41],[.08,.62],[.035,.79],[0,1]]
  const geometry=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),24)
  const layers=[1.65,1,.55].map((width,i)=>{
    const layer=new T.Mesh(geometry,new T.MeshBasicMaterial({transparent:true,opacity:[.13,.86,.92][i],
      depthWrite:false,blending:T.AdditiveBlending}))
    layer.scale.set(width,1-i*.17,width)
    layer.renderOrder=i+2
    group.add(layer)
    return layer
  })
  return (time,color,power)=>{
    const flicker=1+.05*Math.sin(15*time)+.04*Math.sin(23*time)
    group.visible=power>0
    group.scale.setScalar(height*power)
    light.color.setHex(color)
    light.intensity=.46*height*power*flicker
    layers.forEach((layer,i)=>{
      layer.rotation.z=.09*Math.sin(time*7+i)+.04*Math.cos(time*13)
      layer.scale.y=(1-i*.22)*flicker
      layer.material.color.copy(light.color).multiplyScalar(i===2?4:1.55)
      if(i===2) layer.material.color.addScalar(.48)
    })
  }
}

function labelDish(dish,key) {
  if(!globalThis.document) return
  const canvas=document.createElement('canvas')
  canvas.width=192
  canvas.height=112
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#20273a'
  ctx.fillRect(0,0,192,112)
  ctx.fillStyle='#fff6da'
  ctx.font='bold 90px sans-serif'
  ctx.textAlign='center'
  ctx.fillText(key,96,87)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const label=new T.Mesh(new T.PlaneGeometry(.32,.187),new T.MeshBasicMaterial({map}))
  label.position.set(0,.05,.34)
  label.rotation.x=-.32
  dish.add(label)
}

export function flameColors(root,node,state,onChange) {
  const burner=node('BunsenBurner'), station=node('CandleStation')
  const jar=node('BellJar'), loop=node('WireLoop'), home=loop.position.clone(), hud={}
  const fire=flame(burner,.88,.7), wick=flame(station,.62,.31)
  const target=burner.position.clone().add(v(0,1.12,0))
  const dishes=Object.keys(salts).map(key=>({key,point:node('SaltDish_'+key).getWorldPosition(v()).add(v(0,.115,0))}))
  for(const {key} of dishes) labelDish(node('SaltDish_'+key),key)
  const salt=new T.Mesh(new T.SphereGeometry(.043),new T.MeshBasicMaterial())
  salt.position.x=.4
  loop.add(salt)
  const grip=new T.Mesh(new T.BoxGeometry(1.16,.22,.2),new T.MeshBasicMaterial({visible:false}))
  grip.position.x=-.11
  loop.add(grip)
  const sparks=new T.InstancedMesh(new T.SphereGeometry(.011,6,5),new T.MeshBasicMaterial(),26)
  sparks.frustumCulled=false
  burner.add(sparks)
  const matrix=new T.Matrix4()
  // The exported brass saucer has a solid top at y=.08.
  const pool=node('SaucerWater')
  pool.position.y=.067
  pool.material.transmission=0
  pool.material.color.setHex(0x168dff)
  pool.material.opacity=.94
  node('WireStem').material.emissive.setHex(0x787d87)
  const water=new T.Mesh(new T.CylinderGeometry(.382,.382,1,64),
    new T.MeshStandardMaterial({color:0x168dff,emissive:0x063b78,transparent:true,opacity:.8,roughness:.2}))
  water.name='RisingWater'
  station.add(water)
  const smoke=Array.from({length:13},()=>{
    const puff=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({
      color:0xf4faff,transparent:true,depthWrite:false}))
    station.add(puff)
    return puff
  })
  let sample,hot=false,holding=false,initial,pixels,seconds=0,auto
  const open=jar.position.y, closed=.078
  function cover(value) {
    state.cover=value
    onChange('cover')
  }
  function place(point) {
    loop.position.copy(point)
    loop.position.x-=.4
  }
  const tip=()=>loop.position.clone().add(v(.4,0,0))
  const offset=new T.Vector2()
  const items=[{object:jar,cursor:'ns-resize',
    onStart({camera,height}){
      initial=jar.position.y
      holding=true
      pixels=height*camera.projectionMatrix.elements[5]/(2*camera.position.distanceTo(jar.position))
    },
    onDrag({dy}){jar.position.y=clamp(initial-dy/pixels,closed,open)},
    onEnd({cancelled,dy}){
      holding=false
      if(!cancelled) cover(Math.abs(dy)<5?!state.cover:jar.position.y<(open+closed)/2)
    }
  },{object:loop,
    onStart({camera,pointer}){
      auto=null
      offset.copy(tip().project(camera)).sub(pointer)
    },
    onDrag({camera,pointer,width,height}){
      const aim=pointer.clone().add(offset)
      const distance=(point,p)=>{
        const q=point.clone().project(camera)
        return Math.hypot((q.x-p.x)*width/2,(q.y-p.y)*height/2)
      }
      // Accept either the loop tip or the fingertip on the target.
      const near=point=>Math.min(distance(point,aim),distance(point,pointer))
      hot=near(target)<Math.max(23,width*.052)
      if(hot) return place(target)
      const dish=dishes.reduce((a,b)=>near(a.point)<near(b.point)?a:b)
      if(near(dish.point)<Math.max(16,width*.043)) {
        sample=dish.key
        place(dish.point)
      } else {
        const point=v(aim.x,aim.y,tip().project(camera).z).unproject(camera)
        place(point.clamp(v(-1.5,.16,-.4),v(1.6,2,.88)))
      }
    }
  }]
  return {boutique:true,view:[5.8,4.15,.82,.035,.39],
    portrait:[5.24,4.1,.87,.035,.49,-.09],hud,getGrabbables:()=>items,
    action(key) {
      if(key==='cover') cover(!state.cover)
      else if(key==='clean') {
        auto=sample=null
        hot=false
        loop.position.copy(home)
      } else {
        auto={dish:dishes.find(d=>d.key===key),from:tip(),time:0}
        hot=false
      }
    },
    update(dt,time) {
      if(auto) {
        auto.time+=dt
        const {dish,from,time:u}=auto
        if(u<.35) place(from.clone().lerp(dish.point,smoothstep(u,0,.35)))
        else {
          sample=dish.key
          const f=smoothstep(u,.5,1.1)
          place(dish.point.clone().lerp(target,f).add(v(0,.32*Math.sin(Math.PI*f),0)))
          if(f===1) {hot=true;auto=null}
        }
      }
      const entry=salts[sample], active=hot && entry
      salt.visible=!!entry
      if(entry) salt.material.color.setHex(entry[0])
      fire(time,active?entry[0]:0x208aff,active?1.45:.95)
      sparks.visible=!!active
      if(active) {
        sparks.material.color.setHex(entry[0]).multiplyScalar(3)
        for(let i=0;i<sparks.count;i++) {
          const f=(i*.37+time*(.65+i*.011))%1
          matrix.makeScale(1-f,3*(1-f),1-f)
          matrix.setPosition(.32*f*Math.sin(i*19),1.08+f*.96,.19*f*Math.cos(i*13))
          sparks.setMatrixAt(i,matrix)
        }
        sparks.instanceMatrix.needsUpdate=true
      }
      if(!holding) jar.position.y+=clamp((state.cover?closed:open)-jar.position.y,-dt*2.6,dt*2.6)
      const sealed=jar.position.y<=closed+.02
      seconds=sealed?seconds+dt:0
      wick(time,0xff9225,1-smoothstep(seconds,.25,3))
      water.scale.y=.19*smoothstep(seconds,.8,3.6)
      water.visible=water.scale.y>0
      water.position.y=.088+water.scale.y/2
      smoke.forEach((puff,i)=>{
        const f=(seconds-3-i*.068)/1.4
        puff.visible=f>0&&f<1
        if(!puff.visible) return
        puff.position.set(.06*Math.sin(9*f+seconds*2),.62+.37*f,0)
        puff.scale.setScalar(.012+.046*f)
        puff.material.opacity=.32*(1-f)
      })
      hud.text=entry?(active?t('烟花','Fireworks'):t('已蘸','Dipped'))+' · '+pick(FLAME_SALTS[sample])+' · '+t(entry[1],entry[2]):t('焰色反应 · 选一种盐','Flame test · Pick a salt')
      hud.hint=seconds>=3?t('火灭了 · 水上升','Out · Water up'):sealed?t('氧气变少','Less oxygen'):t('↓ 罩住蜡烛','↓ Cover candle')
    }}
}
