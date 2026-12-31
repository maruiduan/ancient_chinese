'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')

const station=import('../www/subjects/scenes/coil_crane.js')
async function bench() {
  const {default:create}=await station
  const {default:data}=await import('../www/subjects/data/coil_crane.js')
  const state=Object.fromEntries(data.controls.map(c=>[c.key,c.value]))
  const T=await import('../www/shared/three/three.module.js')
  const root=new T.Group(), changes=[]
  const sim=create(root,state,key=>changes.push(key))
  const advance=(n=60)=>{for(let i=0;i<n;i++) sim.update(1/60)}
  const node=name=>root.getObjectByName(name)
  return {T,state,changes,sim,node,advance,crate:node('Crate'),coil:node('Coil'),action:sim.action}
}

test('two pole faces give the expected holding force for equal ampere-turns',async()=>{
  const {holdingForce}=await station
  assert.equal(holdingForce(0,12),0)
  assert.ok(Math.abs(holdingForce(3,12)-2.606)<.001)
  assert.equal(holdingForce(2,16),holdingForce(4,8))
  assert.equal(holdingForce(3,16),4*holdingForce(3,8))
})

test('the crane needs both contact and sufficient current to pick up the load',async()=>{
  const {state,action,advance,crate,coil,node}=await bench()
  const start=coil.position.y
  action('lift')
  advance()
  assert.ok(coil.position.y>start+1)
  assert.equal(crate.position.y,0)
  action('power')
  advance()
  assert.equal(crate.position.y,0)
  state.amps=2
  action('amps')
  action('lift')
  advance()
  action('lift')
  advance()
  assert.equal(crate.position.y,0)
  action('lift')
  advance()
  const original=node('Winding').geometry
  state.turns=16
  action('turns')
  assert.notEqual(node('Winding').geometry,original)
  action('lift')
  advance()
  assert.ok(crate.position.y>1)
  assert.equal(crate.position.y+start,coil.position.y)
  action('iron')
  advance(8)
  assert.equal(node('Core').visible,false)
  assert.ok(crate.position.y>0 && crate.position.y<1.26)
  advance()
  assert.equal(crate.position.y,0)
  action('lift')
  advance()
  action('lift')
  advance()
  assert.equal(crate.position.y,0)
})

test('tapping the red rocker, dragging the head and switching off operates the crate',async()=>{
  const {T,sim,changes,crate,coil,advance}=await bench()
  const [rocker,head]=sim.getGrabbables()
  rocker.onEnd({dx:0,dy:0,cancelled:true})
  assert.deepEqual(changes,[])
  rocker.onEnd({dx:0,dy:0})
  const p=new T.Vector3(.93,coil.position.y+1,0)
  head.onStart({camera:new T.PerspectiveCamera(),hit:{point:p}})
  head.onDrag({ray:new T.Ray(p.clone().add(new T.Vector3(0,.8,1)),new T.Vector3(0,0,-1))})
  assert.ok(Math.abs(crate.position.y-.8)<1e-6)
  head.onEnd({dx:0,dy:-66})
  advance()
  assert.ok(Math.abs(crate.position.y-.8)<1e-6)
  rocker.onEnd({dx:0,dy:0})
  advance()
  assert.equal(crate.position.y,0)
  assert.deepEqual(changes,['power','lift','power'])
})
