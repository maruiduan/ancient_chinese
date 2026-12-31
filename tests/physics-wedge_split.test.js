'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const sceneModule=import('../www/subjects/scenes/wedge_split.js')

async function bench() {
  const {default:station}=await import('../www/subjects/data/wedge_split.js')
  const {default:create}=await sceneModule
  const T=await import('../www/shared/three/three.module.js')
  const root=new T.Group()
  const state=Object.fromEntries(station.controls.map(c=>[c.key,c.value]))
  const changes=[]
  const sim=create(root,state,key=>changes.push(key))
  return {T,state,sim,changes,node:name=>root.getObjectByName(name)}
}

test('both wedges store the same work in two springs for every gap', async()=>{
  const {wedgeReading}=await sceneModule
  for(let gap=0;gap<=60;gap++) {
    const a=wedgeReading({gap,long:true}), b=wedgeReading({gap,long:false})
    assert.equal(a.travel,2*b.travel)
    assert.equal(a.push*2,b.push)
    assert.equal(a.sideForce,b.sideForce)
    // The force increases linearly from zero, so use half the final force.
    const stored=2*.5*400*(gap/2000)**2
    for(const r of [a,b]) assert.ok(Math.abs(r.push/2*r.travel/1000-stored)<1e-10)
  }
})

test('swapping wedges keeps the two jaws and their spring seats in place',async()=>{
  const {T,state,sim,node}=await bench()
  const x=name=>node(name).getWorldPosition(new T.Vector3()).x
  const rest=node('RightSpring').scale.x
  sim.action('press')
  sim.update(.6)
  assert.equal(state.gap,40)
  sim.update(.6)
  assert.equal(state.gap,60)
  assert.equal(x('RightBlock'),-x('LeftBlock'))
  assert.ok(node('RightSpring').scale.x<rest)
  const gap=x('RightBlock')-x('LeftBlock')
  const tip=node('Wedge').position.y
  assert.match(sim.hud.text,/120 mm.*6 N/)
  sim.action('short')
  assert.equal(state.long,false)
  assert.equal(gap,x('RightBlock')-x('LeftBlock'))
  assert.ok(Math.abs(node('Wedge').position.y-tip-gap)<1e-9)
  assert.match(sim.hud.text,/60 mm.*12 N/)
  sim.action('lift')
  sim.update(1.2)
  assert.equal(state.gap,0)
  assert.equal(x('RightBlock')-x('LeftBlock'),0)
  assert.match(sim.hud.text,/0 mm.*0 N/)
})

test('dragging the grip also works from the back, clamps and cancels',async()=>{
  const {T,state,sim,changes}=await bench()
  const grip=sim.getGrabbables()[0]
  const ray=y=>new T.Ray(new T.Vector3(0,y,-6),new T.Vector3(0,0,1))
  const start=state.gap
  grip.onStart({ray:ray(4),hit:{point:new T.Vector3(0,4,-.6)}})
  grip.onDrag({ray:ray(3.64),dx:0,dy:18})
  assert.equal(state.gap,start+10)
  grip.onDrag({ray:ray(-8),dx:0,dy:170})
  assert.equal(state.gap,60)
  grip.onEnd({cancelled:true})
  assert.equal(state.gap,start)
  assert.deepEqual(changes,['gap','gap','gap'])
})

test('the red handle catches a downward drag in both starting views',async()=>{
  const {framing}=await import('../www/subjects/scenes/framing.js')
  const {sim,T,state}=await bench()
  for(const [width,height] of [[361,397],[701,575]]) {
    const camera=new T.PerspectiveCamera(sim.fov,width/height,.03,100)
    const {target,orbit}=framing(sim,camera.aspect,camera.fov)
    camera.position.setFromSpherical(orbit).add(target)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    const grip=sim.getGrabbables()[0], caster=new T.Raycaster()
    caster.setFromCamera(new T.Vector2(0,.52),camera)
    const [hit]=caster.intersectObject(grip.object)
    assert.equal(hit.object.parent.name,'RedGrip')
    grip.onStart({ray:caster.ray,hit})
    caster.setFromCamera(new T.Vector2(0,.2),camera)
    grip.onDrag({ray:caster.ray,dx:0,dy:.16*height})
    assert.ok(state.gap>40)
    grip.onEnd({cancelled:true})
  }
})
