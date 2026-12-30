import * as T from '../../shared/three/three.module.js'

export function trackCurve([a,b,c]) {
  // Shoulder points round the bottoms of steep valleys without moving the handles.
  return new T.CatmullRomCurve3([
    [-2.35,a+.045],[-2.2,a],
    [-1.38,.30+(a-.30)*.165],[-1,.30],[-.62,.30+(b-.30)*.165],
    [.2,b],
    [.9,.36+(b-.36)*.16],[1.2,.36],[1.5,.36+(c-.36)*.16],
    [2,c],[2.6,Math.max(.32,c-.08)]
  ]
    .map(([x,y])=>new T.Vector3(x,y,0)))
}

export function simulation(C,curve,radius) {
  const world=new C.World({gravity:new C.Vec3(0,-9.82,0)})
  Object.assign(world.defaultContactMaterial,{friction:.25,restitution:0,contactEquationStiffness:1e8})
  const points=[curve.points[0]]
  function refine(a,b) {
    if(curve.getTangent(a).angleTo(curve.getTangent(b))>.038 && b-a>.0005) {
      refine(a,(a+b)/2)
      refine((a+b)/2,b)
    } else points.push(curve.getPoint(b))
  }
  for(let i=0;i<96;i++) refine(i/96,(i+1)/96)
  // Group nearby segments to keep broad-phase and collision matrix costs low.
  let body
  for(let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i], delta=b.clone().sub(a)
    if((i-1)%12===0) {
      body=new C.Body({mass:0,position:new C.Vec3(a.x,a.y,0)})
      world.addBody(body)
    }
    const rotation=new C.Quaternion()
    rotation.setFromAxisAngle(new C.Vec3(0,0,1),Math.atan2(delta.y,delta.x))
    const half=delta.length()/2
    function box(y,z,depth,width) {
      const offset=rotation.vmult(new C.Vec3(0,y,z))
      offset.x+=(a.x+b.x)/2-body.position.x
      offset.y+=(a.y+b.y)/2-body.position.y
      body.addShape(new C.Box(new C.Vec3(half,depth,width)),offset,rotation)
    }
    box(-.024,0,.024,.16)
    for(const z of [-.16,.16]) box(.12,z,.16,.01)
  }
  const ball=new C.Body({mass:.08,shape:new C.Sphere(radius),linearDamping:.002,angularDamping:.002})
  world.addBody(ball)
  let accumulator=0
  function reset() {
    accumulator=0
    const p=curve.points[1]
    const heights=points.filter(q=>Math.abs(q.x-p.x)<radius)
      .map(q=>q.y+Math.sqrt(radius**2-(q.x-p.x)**2))
    ball.position.set(p.x,Math.max(...heights)+.001,0)
    ball.velocity.setZero()
    ball.angularVelocity.setZero()
    ball.quaternion.set(0,0,0,1)
    ball.aabbNeedsUpdate=true
  }
  reset()
  function step(dt) {
    accumulator+=dt
    while(accumulator>=1/120) {
      // Resolve faster contacts more finely. Smooth rolling resistance is
      // strongest at low speeds and always opposes spin.
      const slices=ball.velocity.lengthSquared()>12 ? 14 : 5
      for(let j=0;j<slices;j++) {
        ball.torque.z=-.028*ball.mass*9.82*radius*Math.tanh(ball.angularVelocity.z)/(1+ball.velocity.lengthSquared()*.25)
        world.step(1/(120*slices))
      }
      accumulator-=1/120
      if(ball.position.x>=2.35) break
    }
  }
  return {ball,reset,step}
}
