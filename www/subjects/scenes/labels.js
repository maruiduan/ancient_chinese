import * as T from '../../shared/three/three.module.js'

// Billboards keep small lettering facing the reader as the camera orbits.
export function label(parent,position,width,height,background='#152339',tick=false) {
  const sprite=new T.Sprite(new T.SpriteMaterial({depthWrite:false,depthTest:false}))
  sprite.userData.caption={w:width,h:height,tick}
  sprite.renderOrder=5
  sprite.position.set(...position)
  sprite.scale.set(width,height,1)
  parent.add(sprite)
  let previous
  return text=>{
    if(text===previous || !globalThis.document) return
    previous=text
    sprite.visible=!!text
    if(!text) return
    const canvas=document.createElement('canvas')
    canvas.height=96
    canvas.width=Math.round(96*width/height)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle=background
    ctx.beginPath()
    ctx.roundRect(0,0,canvas.width,96,30)
    ctx.fill()
    ctx.fillStyle='#fff6dc'
    ctx.font='bold 72px system-ui'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillText(text,canvas.width/2,46,canvas.width-14)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    sprite.material.map?.dispose()
    sprite.material.map=map
    sprite.material.needsUpdate=true
  }
}

// Keep captions readable during orbit. Move a crowded caption by one line
// before suppressing it at grazing angles. Tick marks stay on their notches.
export function layoutLabels(root,pill,hint) {
  const labels=[]
  root.traverse(o=>{if(o.userData.caption) labels.push(o)})
  if(!labels.length) return
  labels.sort((a,b)=>a.userData.caption.tick-b.userData.caption.tick)
  const point=new T.Vector3(), scale=new T.Vector3(), boxes=[]
  let top,right,bottom
  // Measure on stage or HUD resize, outside the per-frame text updates.
  function measure() {
    top=pill.offsetTop+pill.offsetHeight+3
    right=pill.offsetLeft+pill.offsetWidth+3
    bottom=hint.parentElement.offsetTop-3
  }
  function arrange(camera,width,height) {
    boxes.length=0
    for(const sprite of labels) {
      if(!sprite.visible || !sprite.parent.visible) continue
      const {w,h,tick}=sprite.userData.caption
      sprite.material.visible=false
      sprite.getWorldPosition(point).applyMatrix4(camera.matrixWorldInverse)
      if(point.z>=0) continue
      const px=-height*camera.projectionMatrix.elements[5]/(2*point.z)
      point.applyMatrix4(camera.projectionMatrix)
      const x=(1+point.x)*width/2, y=(1-point.y)*height/2
      sprite.parent.getWorldScale(scale)
      const dy=T.MathUtils.clamp(h*px,tick?13:16,tick?24:32)
      const dx=w*dy/h
      if(x<dx/2+2 || x>width-dx/2-2) continue
      sprite.scale.set(dx/(px*scale.x),dy/(px*scale.y),1)
      for(const shift of tick?[0]:[0,-1,1]) {
        const cy=y+shift*(dy+2)
        if(cy-dy/2<(x-dx/2<right?top:3) || cy+dy/2>bottom) continue
        if(boxes.some(b=>Math.abs(x-b.x)<(dx+b.dx)/2+1 && Math.abs(cy-b.y)<(dy+b.dy)/2+1)) continue
        sprite.center.y=.5+(cy-y)/dy
        sprite.material.visible=true
        boxes.push({x,y:cy,dx,dy})
        break
      }
    }
  }
  return {measure,arrange}
}
