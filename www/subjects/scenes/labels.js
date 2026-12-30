import * as T from '../../shared/three/three.module.js'

// Billboards keep small lettering facing the reader as the camera orbits.
export function label(parent,position,width,height,background='#152339') {
  const sprite=new T.Sprite(new T.SpriteMaterial({depthWrite:false}))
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
