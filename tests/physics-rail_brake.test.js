'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')

async function train() {
  const {default:station} = await import('../www/subjects/data/rail_brake.js')
  const {default:create} = await import('../www/subjects/scenes/rail_brake.js')
  const state = Object.fromEntries(station.controls.map(c => [c.key,c.value]))
  const updated = []
  const scene = create(state,key=>updated.push(key))
  return {scene,state,updated}
}

test('railway braking distance scales with speed squared and inversely with deceleration',async()=>{
  const {scene,state} = await train()
  for (const [speed,force,metres] of [
    ['slow','firm',50],['fast','firm',200],['fast','gentle',400],['slow','gentle',100]
  ]) {
    scene.action(speed)
    scene.action(force)
    assert.equal(state.slow,!state.fast)
    assert.equal(state.firm,!state.gentle)
    assert.equal(scene.motion().distance,0)
    scene.action('run')
    assert.equal(scene.tick(12),false)
    assert.equal(state.run,false)
    assert.deepEqual(scene.motion(),{velocity:0,distance:metres,stopped:true})
  }
})

test('train integrates to rest without reversing, and pause and replay preserve the setup',async()=>{
  const {scene,state,updated} = await train()
  scene.action('run')
  assert.equal(scene.tick(1),true)
  // Five simulated seconds after braking from 10 m/s at 1 m/s².
  assert.deepEqual(scene.motion(),{velocity:5,distance:37.5,stopped:false})
  scene.action('run')
  assert.equal(scene.tick(5),false)
  assert.equal(scene.motion().distance,37.5)
  scene.action('run')
  scene.tick(1.01)
  assert.deepEqual(scene.motion(),{velocity:0,distance:50,stopped:true})
  assert.deepEqual(updated,['run','run','run','run'])
  scene.action('run')
  assert.equal(state.run,true)
  assert.equal(scene.motion().distance,0)
  state.target=50
  scene.action('target')
  assert.equal(state.run,false)
  scene.action('run')
  scene.tick(2)
  assert.equal(scene.motion().distance,state.target)
})

test('dragging the platform sets a prediction and tapping the cab tests it',async t=>{
  const {scene,state,updated} = await train()
  // Lay out the same CSS pixel coordinates as a phone, with no browser.
  const path=globalThis.Path2D
  globalThis.Path2D=class {}
  t.after(()=>{ if (path) globalThis.Path2D=path; else delete globalThis.Path2D })
  const ctx={}
  for (const method of ['fillRect','fillText','fill','stroke','beginPath','roundRect',
    'arc','save','translate','scale','restore']) ctx[method]=()=>{}
  scene.draw(ctx,361,363)
  scene.down(104,257)
  scene.move(180,257)
  scene.up(180,257,false)
  assert.equal(state.target,200)
  assert.deepEqual(updated,['target'])
  scene.action('fast')
  scene.down(184,165)
  scene.up(184,165,false)
  assert.equal(state.run,true)
  scene.tick(4)
  assert.equal(scene.motion().distance,state.target)
  assert.equal(state.run,false)
})
