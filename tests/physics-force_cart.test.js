'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')

async function sled() {
  const { default: exhibit } = await import('../www/subjects/data/force_cart.js')
  const { default: create } = await import('../www/subjects/scenes/force_cart.js')
  const state = Object.fromEntries(exhibit.controls.map(c => [c.key,c.value]))
  const changes = []
  return {state, changes, ...create(state,key => changes.push(key))}
}

test('a timed push produces FΔt/m, then zero net force preserves velocity',async () => {
  const sim = await sled()
  assert.equal(sim.tick(1),false)
  for(const m of [1,2]) {
    if(m===2) sim.action('load')
    assert.equal(sim.readings().v,0)
    sim.action('right')
    sim.tick(.5)
    assert.equal(sim.readings().v,1/m)
    sim.tick(.75)
    assert.equal(sim.readings().net,0)
    assert.equal(sim.readings().x,1.5/m)
    assert.equal(sim.tick(5),true)
    assert.equal(sim.readings().v,2/m)
    assert.equal(sim.readings().x,11.5/m)
  }
})

test('static friction balances a small push and sliding friction stops without reversal',async () => {
  const sim = await sled()
  sim.action('load')
  sim.action('friction')
  sim.action('left')
  assert.equal(sim.readings().friction,2)
  assert.equal(sim.tick(1),false)
  assert.equal(sim.readings().x,0)
  sim.state.strength=4
  sim.action('left')
  sim.tick(1.5)
  assert.equal(sim.readings().v,-.5)
  assert.equal(sim.tick(.8),false)
  assert.equal(sim.readings().x,-1)
  assert.equal(sim.readings().v,0)
})

test('friction changes direction at a reversal inside a single frame',async () => {
  const sim = await sled()
  sim.action('friction')
  sim.action('right')
  sim.tick(1)
  assert.equal(sim.readings().v,1)
  sim.state.strength=3
  sim.action('left')
  assert.equal(sim.readings().net,-4)
  sim.tick(.5) // First 0.25 s brakes at 4 m/s², then 0.25 s accelerates left at 2 m/s².
  assert.equal(sim.readings().v,-.5)
  assert.equal(sim.readings().net,-2)
  assert.equal(sim.readings().x,.5625)
})

test('drag shows the chosen force before release and cancel restores the previous selection',async () => {
  const sim = await sled()
  sim.draw(new Proxy({}, {get:()=>()=>{}}),360,390)
  sim.down(180,195)
  sim.move(60,195)
  assert.equal(sim.readings().push,-4)
  assert.equal(sim.tick(1),false)
  sim.up(60,195,true)
  assert.equal(sim.state.strength,2)
  assert.equal(sim.readings().push,0)
  sim.down(180,195)
  sim.up(60,195,false)
  assert.equal(sim.changes.at(-1),'strength')
  sim.tick(1)
  assert.equal(sim.readings().v,-4)
  sim.action('reset')
  assert.equal(sim.readings().x,0)
  assert.equal(sim.readings().v,0)
})

test('matching pulses stop the sled even when frames straddle the ends of pushes', async () => {
  const sim = await sled()
  sim.action('right')
  for(let i=0;i<53;i++) sim.tick(.019)
  sim.action('left')
  for(let i=0;i<61;i++) sim.tick(1/60)
  assert.equal(sim.tick(1),false)
  assert.equal(sim.readings().v,0)
})
