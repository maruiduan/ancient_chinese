'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')

async function fixture() {
  const {default:create}=await import('../www/subjects/scenes/screw_jack.js')
  const {default:data}=await import('../www/subjects/data/screw_jack.js')
  const T=await import('../www/shared/three/three.module.js')
  const root=new T.Group(), changes=[]
  const state=Object.fromEntries(data.controls.map(c=>[c.key,c.value]))
  const sim=create(root,state,key=>changes.push(key))
  const node=name=>root.getObjectByName(name)
  function advance(seconds) {
    for(let i=0;i<seconds*60;i++) sim.update(1/60)
  }
  return {sim,action:sim.action,node,state,advance,T,changes}
}

test('the handwheel drives a single-start screw, with twice the force for half the radius',async()=>{
  const {sim,action,node,state,advance}=await fixture()
  const slide=node('Crosshead'), rest=slide.position.y
  const push=()=>Number(sim.hud.text.match(/([\d.]+) N/)[1])
  const initial=push()
  action('turn')
  advance(1)
  assert.equal(node('Spindle').rotation.y,-2*Math.PI)
  assert.equal(slide.position.y,rest+.2)
  state.radius='8'
  action('radius')
  assert.equal(slide.position.y,rest+.2)
  assert.equal(push(),initial*2)
  assert.equal(sim.getGrabbables()[0].object,node('Wheel8'))
  assert.equal(node('Wheel16').visible,false)
  state.pitch='1'
  action('pitch')
  assert.equal(node('Thread1').visible,true)
  assert.equal(node('Thread2').visible,false)
  assert.equal(push(),initial)
  action('turn')
  advance(1)
  assert.equal(slide.position.y,rest+.1)
  assert.ok(Math.abs(push()*2*Math.PI*8-100)<1)
})

test('the brake holds mid-turn and the automatic lift stops at both limits',async()=>{
  const {action,node,state,advance,changes}=await fixture()
  const slide=node('Crosshead'), rest=slide.position.y
  action('auto')
  advance(1)
  const midway=slide.position.y
  assert.ok(midway>rest && midway<rest+1.2)
  action('auto')
  advance(1)
  assert.equal(slide.position.y,midway)
  action('auto')
  advance(7)
  assert.equal(slide.position.y,rest+1.2)
  assert.equal(state.auto,false)
  action('auto')
  advance(7)
  assert.equal(slide.position.y,rest)
  assert.equal(state.auto,false)
  assert.deepEqual(changes,Array(6).fill('auto'))
})

test('a clockwise drag across the angle seam lifts the nut and cancellation restores it',async()=>{
  const {sim,node,T}=await fixture()
  const [wheel]=sim.getGrabbables(), slide=node('Crosshead'), rest=slide.position.y
  const point=angle=>new T.Vector3(1.6*Math.cos(angle),.67,1.6*Math.sin(angle))
  function drag(angle) {
    const origin=point(angle)
    origin.y+=3
    wheel.onDrag({ray:new T.Ray(origin,new T.Vector3(0,-1,0)),dx:25,dy:30})
  }
  wheel.onStart({hit:{point:point(3*Math.PI/4)}})
  drag(-3*Math.PI/4)
  assert.equal(slide.position.y,rest+.05)
  drag(-Math.PI/4)
  assert.equal(slide.position.y,rest+.1)
  wheel.onEnd({cancelled:true})
  assert.equal(slide.position.y,rest)
})

test('the crosshead follows the hand from an elevated view and stops at the top',async()=>{
  const {sim,node,T}=await fixture()
  const [,slider]=sim.getGrabbables(), slide=node('Crosshead'), rest=slide.position.y
  const eye=new T.Vector3(2,6,10)
  const camera=new T.PerspectiveCamera(23,1,.03,100)
  camera.position.copy(eye)
  camera.lookAt(slide.position)
  const mark=new T.Vector3(0,rest,.59)
  slider.onStart({camera,hit:{point:mark}})
  function lift(dy) {
    const direction=mark.clone().setY(rest+dy).sub(eye).normalize()
    slider.onDrag({ray:new T.Ray(eye,direction),dx:0,dy:-70*dy})
  }
  lift(.64)
  assert.ok(Math.abs(slide.position.y-rest-.64)<1e-8)
  lift(1.5)
  assert.equal(slide.position.y,rest+1.2)
  slider.onEnd({cancelled:false})
  assert.equal(node('Spindle').rotation.y,-12*Math.PI)
})
