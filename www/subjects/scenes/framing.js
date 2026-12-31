import * as T from '../../shared/three/three.module.js'

// Views specify the width and height at the focal plane, target height,
// direction (x, y, 1), then optional lateral and depth offsets of the target.
// Interpolate the composition using the actual canvas, including split views.
export function framing(scene,aspect,fov) {
  const {view,portrait=view,focus}=scene
  const wide=T.MathUtils.smoothstep(aspect,1,1.5)
  const fit=([width,height,y,x=.24,elevation=.38,cx=0,z=0])=>{
    const distance=Math.max(height,width/aspect)/(2*Math.tan(T.MathUtils.degToRad(fov/2)))
    const orbit=scene.overhead ? new T.Spherical(distance,0,0) :
      new T.Spherical().setFromVector3(new T.Vector3(x,elevation,1).setLength(distance))
    return {target:new T.Vector3(cx,y,z),orbit}
  }
  const home=fit(portrait.map((value,i)=>T.MathUtils.lerp(value,view[i]??0,wide)))
  if(!focus?.amount) return home
  const close=fit(focus.view)
  home.target.lerp(close.target,focus.amount)
  // Constant relative magnification through the middle of the push-in.
  home.orbit.radius*=(close.orbit.radius/home.orbit.radius)**focus.amount
  for(const key of ['theta','phi']) home.orbit[key]=T.MathUtils.lerp(home.orbit[key],close.orbit[key],focus.amount)
  return home
}
