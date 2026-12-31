'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const model=import('../www/subjects/scenes/motor_dynamo.js')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, a+' ≠ '+b)

test('Generator polarity follows rotation, lamp power is even, and the load brakes the wheel',async()=>{
  const {machine}=await model
  const run=(speed,dt=0,open=false)=>machine(speed,dt,false,open,false)
  const cw=run(-8), ccw=run(8)
  near(cw.voltage,-ccw.voltage)
  near(cw.power,ccw.power)
  near(run(4).power,ccw.power/4)
  near(-ccw.current*ccw.voltage,ccw.power)
  // The power taken from the shaft goes to the filament and copper losses.
  near(-.18*8*ccw.current,ccw.power+4*ccw.current**2)
  const coasting=run(8,1,true)
  near(coasting.current,0)
  near(coasting.power,0)
  assert.ok(coasting.voltage>0 && coasting.omega>run(8,1).omega)
})

test('Reversing the battery changes the motor torque before the wheel reverses',async()=>{
  const {machine}=await model
  const run=(speed,dt,flip=false)=>machine(speed,dt,true,false,flip)
  const forward=run(0,2)
  assert.ok(forward.omega>0 && forward.current>0)
  near(forward.voltage,1.5)
  const braking=run(forward.omega,.05,true)
  assert.ok(braking.omega>0 && braking.current<0 && braking.omega<forward.omega)
  near(braking.voltage,-1.5)
  assert.ok(run(forward.omega,1,true).omega<0)
  const first=run(0,.35), second=run(first.omega,1.65)
  near(first.turn+second.turn,forward.turn)
  near(second.omega,forward.omega)
})

test('Dragging through the angle boundary, lifting the bulb and flipping the cell move the apparatus',async()=>{
  const {default:create}=await model
  const {default:data}=await import('../www/subjects/data/motor_dynamo.js')
  const T=await import('../www/shared/three/three.module.js')
  const root=new T.Group(), get=name=>root.getObjectByName(name)
  const state=Object.fromEntries(data.controls.map(c=>[c.key,c.value]))
  const changes=[]
  const scene=create(root,state,key=>changes.push(key))
  scene.update(0)
  const [grip,bulb]=scene.getGrabbables()
  const axis=get('Flywheel').getWorldPosition(new T.Vector3())
  const eventAt=(a,timeStamp)=>({
    event:{timeStamp},hit:{point:axis},
    ray:new T.Ray(axis.clone().add(new T.Vector3(Math.cos(a),Math.sin(a),1)),new T.Vector3(0,0,-1))
  })
  const before=get('Armature').rotation.z
  const now=performance.now()
  grip.onStart(eventAt(3,now))
  grip.onDrag(eventAt(-3,now+40))
  grip.onEnd({event:{timeStamp:now+42},dx:20,dy:0})
  scene.update(0)
  near(get('Armature').rotation.z-before,2*Math.PI-6)
  assert.ok(get('Filament').material.emissiveIntensity>0)
  bulb.onEnd({dx:0,dy:0})
  scene.update(.05)
  assert.ok(get('Lamp').position.y>0)
  near(get('Filament').material.emissiveIntensity,0)
  assert.ok(get('Voltmeter').rotation.z<0)
  scene.action('motor')
  scene.update(.1)
  assert.ok(get('Battery').visible && state.motor && !state.unplug)
  scene.getGrabbables()[1].onEnd({dx:0,dy:0})
  scene.update(.1)
  assert.ok(get('Voltmeter').rotation.z>0)
  scene.action('reset')
  scene.update(.1)
  near(get('Armature').rotation.z,before)
  near(get('Voltmeter').rotation.z,0)
  assert.ok(state.generator && !state.motor && !state.unplug)
  assert.ok(changes.includes('generator') && changes.includes('motor') && changes.includes('unplug'))
})
