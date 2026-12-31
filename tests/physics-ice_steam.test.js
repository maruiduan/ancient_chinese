'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const experiment = import('../www/subjects/scenes/ice_steam.js')

async function setup() {
  const { default: create } = await experiment
  const { default: data } = await import('../www/subjects/data/ice_steam.js')
  const state = Object.fromEntries(data.controls.map(c => [c.key,c.value]))
  const synced = {}
  const sim = create(state, key => { synced[key]=state[key] })
  return { sim, state, synced }
}

test('100 g of water goes through two constant-temperature intervals at one atmosphere', async () => {
  const { sample, totalHeat } = await experiment
  assert.equal(totalHeat,305.04)
  for (const [kJ,temperature,ice,water,gas] of [
    [0,-20,1,0,0], [4.18,0,1,0,0], [20.88,0,.5,.5,0], [37.58,0,0,1,0],
    [58.51,50,0,1,0], [79.44,100,0,1,0], [192.24,100,0,.5,.5], [305.04,100,0,0,1],
  ]) assert.deepEqual(sample(kJ),{temperature,ice,water,gas})
})

test('heat, pause and cool preserve net energy and automatically stop at both limits', async () => {
  const { totalHeat } = await experiment
  const { sim, state, synced } = await setup()
  const initial = sim.heat
  sim.action('heat')
  assert.equal(sim.tick(1),true)
  const warmed = sim.heat
  assert.ok(warmed > initial)
  sim.action('heat')
  assert.equal(sim.tick(1),false)
  assert.equal(sim.heat,warmed)
  sim.action('cool')
  sim.tick(1)
  assert.ok(Math.abs(sim.heat-initial)<1e-10)
  sim.tick(10)
  assert.equal(sim.heat,0)
  assert.equal(synced.cool,false)
  sim.action('heat')
  sim.tick(25)
  assert.equal(sim.heat,totalHeat)
  assert.equal(synced.heat,false)
  assert.equal(synced.molecules,true)
  sim.action('reset')
  assert.equal(sim.heat,initial)
  assert.equal(state.molecules,false)
})

test('dragging pauses playback and sets heat continuously, tapping glass reveals molecules', async () => {
  const { sim, synced } = await setup()
  const { totalHeat } = await experiment
  // Default 360 × 360 scene coordinates before the first resize.
  sim.down(325,307)
  assert.equal(synced.heat,true)
  sim.down(74,300)
  assert.equal(synced.heat,false)
  sim.move(180,300)
  assert.equal(sim.heat,totalHeat/2)
  sim.move(20,300)
  assert.equal(sim.heat,0)
  sim.up()
  sim.move(180,300)
  assert.equal(sim.heat,0)
  sim.down(125,160)
  assert.equal(synced.molecules,true)
  sim.action('molecules')
  assert.equal(synced.molecules,false)
})
