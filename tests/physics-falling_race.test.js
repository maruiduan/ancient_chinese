'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const scene = import('../www/subjects/scenes/falling_race.js')
const entry = import('../www/subjects/data/falling_race.js')
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-9, x+' ≠ '+y)

test('free fall from rest is mass independent on both worlds',async()=>{
  const {fall} = await scene
  for (const [moon,g] of [[false,9.8],[true,1.62]]) {
    for (const h of [.4,1.6,2]) {
      const feather = fall(h,.001,false,moon)
      const hammer = fall(h,1,false,moon)
      near(feather.duration,Math.sqrt(2*h/g))
      near(hammer.duration,feather.duration)
      near(feather.distance(0),0)
      near(feather.distance(feather.duration/2),h/4)
      near(hammer.distance(hammer.duration*2),h)
    }
  }
})

test('quadratic drag slows the feather more and the timers stop exactly at impact',async()=>{
  const {fall} = await scene
  const feather = fall(1.6,.001,true,false)
  const hammer = fall(1.6,1,true,false)
  const vacuum = fall(1.6,1,false,false)
  assert.ok(feather.duration > hammer.duration && hammer.duration > vacuum.duration)
  for (const object of [feather,hammer]) {
    near(object.distance(0),0)
    near(object.distance(object.duration),1.6)
    assert.ok(object.distance(object.duration-.001)<1.6)
    near(object.distance(object.duration+1),1.6)
  }
  // Independent forward integration of m a = m g − ρ Cd A v²/2.
  let v=0, d=0
  for (let i=0;i<5000;i++) {
    v += (9.8 - 6*v*v)*.0001
    d += v*.0001
  }
  assert.ok(Math.abs(feather.distance(.5)-d)<.0002)
})

test('drag sets the release height, slow motion changes playback only, and a new world resets both timers',async t=>{
  const {default:create} = await scene
  const {default:{controls}} = await entry
  const state = Object.fromEntries(controls.map(c=>[c.key,c.value]))
  const changes = []
  const lab = create(state,k=>changes.push(k))
  const clocks = []
  const previous = globalThis.Path2D
  t.after(()=>{if (previous) globalThis.Path2D=previous; else delete globalThis.Path2D})
  globalThis.Path2D = class {}
  const ctx = new Proxy({fillText(text){if (/ s$/.test(text)) clocks.push(text)}},
    {get:(obj,key)=>obj[key] || (()=>{})})
  function read() {
    clocks.length = 0
    lab.draw(ctx,361,365)
    return clocks
  }
  assert.deepEqual(read(),['0.00 s','0.00 s'])
  lab.down(83,120)
  lab.move(83,80)
  assert.equal(state.height,200)
  assert.equal(changes.at(-1),'height')
  lab.up(83,80,false)
  assert.equal(lab.tick(.7),true)
  assert.deepEqual(read(),['0.70 s','0.64 s'])
  lab.action('moon')
  assert.deepEqual([state.air,state.vacuum,state.moon],[false,false,true])
  assert.deepEqual(read(),['0.00 s','0.00 s'])
  lab.action('slow')
  lab.action('drop')
  assert.equal(lab.tick(2),true)
  assert.deepEqual(read(),['1.00 s','1.00 s'])
  assert.equal(lab.tick(2),false)
  assert.deepEqual(read(),['1.57 s','1.57 s'])
  lab.down(83,250)
  lab.move(83,240)
  assert.equal(state.height,40)
  lab.up(83,240,true)
  assert.equal(state.height,200)
  assert.deepEqual(read(),['1.57 s','1.57 s'])
})
