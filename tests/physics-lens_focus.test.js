'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const scene = import('../www/subjects/scenes/lens_focus.js')

test('a converging lens inverts the slide and puts the real image on the bench', async () => {
  const {projection}=await scene
  for(const [u,v,m] of [[150,300,-2],[180,225,-1.25],[200,200,-1],[300,150,-.5]]) {
    const image=projection(u,v)
    assert.equal(image.v,v)
    assert.equal(image.magnification,m)
    assert.equal(image.sharp,true)
    assert.equal(image.radius,0)
    for(const tip of [-31,31]) {
      for(const height of [-52,0,tip,52])
        assert.equal(image.heightAt(tip,height),m*tip)
    }
  }
})

test('at any screen position the centre ray stays straight and the parallel ray crosses the focus',async()=>{
  const {projection}=await scene
  for(let u=150;u<=300;u++) {
    const {v}=projection(u,120)
    assert.ok(v>=120 && v<=300)
    assert.equal(projection(u,Math.round(v)).sharp,true)
    for(const screen of [120,200,280]) {
      const {heightAt,radius}=projection(u,screen)
      assert.ok(Math.abs(heightAt(31,31)-31*(1-screen/100))<1e-10)
      assert.equal(heightAt(31,0),-31*screen/u)
      assert.ok(Math.abs(Math.abs(heightAt(31,52)-heightAt(31,0))-radius)<1e-10)
    }
  }
})

test('three rocket positions change the image size and refocusing brings the screen to it',async()=>{
  const {default:create,projection}=await scene
  const {default:{controls}}=await import('../www/subjects/data/lens_focus.js')
  const state=Object.fromEntries(controls.map(c=>[c.key,c.value]))
  const changed=new Set()
  const sim=create(state,key=>changed.add(key))
  function run(key) {
    sim.action(key)
    for(let i=0;i<40;i++) if(!sim.tick(1/60)) return
    assert.fail('motion did not settle')
  }
  for(const distance of [300,200,150]) {
    run('moveRocket')
    assert.equal(state.object,distance)
    assert.equal(projection(state.object,state.screen).sharp,false)
    run('focus')
    assert.equal(projection(state.object,state.screen).sharp,true)
  }
  sim.action('rays')
  assert.equal(state.rays,false)
  assert.deepEqual([...changed],['object','screen','rays'])
  sim.action('focus')
  sim.tick(.45)
  assert.equal(state.screen,240)
  sim.tick(.45)
  assert.equal(state.screen,300)
  sim.action('focus')
  state.screen=136
  sim.action('screen')
  assert.equal(sim.tick(.5),false)
  assert.equal(state.screen,136)
})
