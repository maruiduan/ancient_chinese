import * as T from '../../shared/three/three.module.js'

// A soft radial falloff for small light sources on the bright studio stage.
export function glow(parent,color,size) {
  const pixels=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++) {
    const r=Math.hypot((i%64)-31.5,(i>>6)-31.5)/32
    pixels.set([255,255,255,255*Math.max(0,1-r)**2],i*4)
  }
  const map=new T.DataTexture(pixels,64,64)
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  const sprite=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false}))
  sprite.scale.setScalar(size)
  sprite.renderOrder=3
  parent.add(sprite)
  return sprite
}
