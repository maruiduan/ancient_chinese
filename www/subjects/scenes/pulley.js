import * as T from '../../shared/three/three.module.js'
import { t } from '../i18n.js'
import { label } from './labels.js'

export function pulley(root,node,state,onChange) {
  const handle=node('PullHandle'), crate=node('CargoCrate'), moving=node('MovablePulley')
  const fixed=node('FixedPulley'), hud={}
  // Groove centre lines. The right strand of the lower wheel is also
  // the left strand of the upper wheel, so both remain vertical.
  const R=.235, r=.213, strand=fixed.position.x-R, top=fixed.position.y
  const metre=.83, rest=2, bottom=.42
  handle.position.x=strand+2*R
  moving.position.x=strand-r
  const pullLabel=label(handle,[.565,-.1,.1],.79,.21,'#784216')
  const loadLabel=label(crate,[-.87,0,.12],.92,.21,'#194b70')
  const fibre=new T.MeshStandardMaterial({color:0xffcd65,roughness:.65,emissive:0x482300})
  function segment() {
    const rope=new T.Mesh(new T.CylinderGeometry(.018,.018,1,12),fibre)
    root.add(rope)
    return (x,a,b)=>{
      rope.scale.y=b-a
      rope.position.set(x,(a+b)/2,0)
    }
  }
  const left=segment(), right=segment()
  function arc(parent,radius,angle) {
    const bend=new T.Mesh(new T.TorusGeometry(radius,.018,10,48,Math.PI),fibre)
    bend.rotation.z=angle
    parent.add(bend)
    // Offset dots make the spin of the round, polished wheels visible.
    const marker=new T.Mesh(new T.SphereGeometry(.026,12,8),new T.MeshStandardMaterial({color:0x33233c}))
    marker.position.set(0,radius*.59,.046)
    parent.add(marker)
    return marker
  }
  const upper=arc(fixed,R,0), lower=arc(moving,r,Math.PI)
  const anchor=new T.Mesh(new T.CylinderGeometry(.018,.018,1,12),fibre)
  root.add(anchor)
  function wheel(prefix,marker,radius) {
    const parts=[node(prefix+'_Wheel'),node(prefix+'_Groove')]
    // Spin about the gantry's Z axis after the model's quarter turn about X.
    for(const part of parts) part.rotation.order='ZXY'
    return angle=>{
      for(const part of parts) part.rotation.z=angle
      marker.position.set(-Math.sin(angle)*radius*.59,Math.cos(angle)*radius*.59,.046)
    }
  }
  const spinFixed=wheel('FP',upper,R), spinMoving=wheel('MP',lower,r)
  let pulled=0, goal=0, initial, pixels
  const ratio=()=>state.double?2:1
  function draw() {
    const distance=pulled*metre, rise=distance/ratio()
    handle.position.y=rest-distance
    crate.position.set(state.double?moving.position.x:strand,bottom+rise,0)
    moving.position.y=crate.position.y+.68
    moving.visible=anchor.visible=state.double
    anchor.position.set(strand-2*r,(moving.position.y+2.7)/2,0)
    anchor.scale.y=2.7-moving.position.y
    left(strand,state.double?moving.position.y:crate.position.y+.42,top)
    right(handle.position.x,handle.position.y+.29,top)
    spinFixed(-distance/R)
    spinMoving(rise/r)
    const force=t('拉力','Pull')+' '+10/ratio()+' N'
    pullLabel(force)
    loadLabel(t('箱重','Load')+' 10 N')
    hud.text=force+'  ·  '+t('拉绳长度','Rope')+' '+pulled.toFixed(2)+' m  ·  '+t('箱子升高','Lift')+' '+(pulled/ratio()).toFixed(2)+' m'
    hud.hint=t('箱重 10 N · 下拉圆环','10 N box · Pull ring')
  }
  draw()
  // Include the gap inside the ring and a finger's width around the brass.
  const grip=new T.Mesh(new T.SphereGeometry(.36,16,12),new T.MeshBasicMaterial({visible:false}))
  grip.position.y=-.1
  handle.add(grip)
  const gripMesh=node('HandleGrip'), brass=gripMesh.material, restEmissive=brass.emissive.clone()
  gripMesh.scale.setScalar(1.2)
  const items=[{object:handle,cursor:'ns-resize',onStart({camera,height}){
    gripMesh.material.emissive.setHex(0xff940d)
    initial=goal=pulled
    pixels=metre*height*camera.projectionMatrix.elements[5]/(2*camera.position.distanceTo(handle.position))
  },onDrag({dy}){
    pulled=goal=T.MathUtils.clamp(initial+dy/pixels,0,ratio())
    draw()
  },onEnd(){brass.emissive.copy(restEmissive)}}]
  return {boutique:true,view:[5.05,4.15,1.38,.08,.14],
    portrait:[4.88,4.48,1.41,.085,.155],polarRange:[.55,Math.PI/2-.04],hud,getGrabbables:()=>items,
    action(key) {
      if(key==='pull') goal=Math.min(ratio(),goal+1)
      if(key==='lower') goal=0
      if(key==='fixed'||key==='double') {
        state.double=key==='double'
        state.fixed=!state.double
        onChange('fixed')
        onChange('double')
        goal=pulled=0
        draw()
      }
    },
    update(dt) {
      pulled+=T.MathUtils.clamp(goal-pulled,-dt*1.6,dt*1.6)
      draw()
    }}
}
