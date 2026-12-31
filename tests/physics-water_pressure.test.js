const test = require('node:test')
const assert = require('node:assert/strict')
const station = import('../www/subjects/scenes/water_pressure.js')

test('gauge pressure varies with depth and survives closing the outlet', async () => {
  const {readings} = await station
  const open = readings(100,50)
  assert.equal(open.depth,50)
  assert.equal(open.pressure,4.9)
  assert.equal(open.speed,Math.sqrt(9.8))
  const lower = readings(60,10)
  assert.equal(lower.pressure,open.pressure)
  assert.equal(lower.speed,open.speed)
  assert.ok(Math.abs(lower.duration-1/7)<1e-10)
  const closed = readings(100,50,false)
  assert.equal(closed.pressure,open.pressure)
  assert.equal(closed.speed,0)
  assert.equal(closed.reach,0)
  for(const height of [50,60]) {
    const dry = readings(50,height)
    assert.equal(dry.pressure,0)
    assert.equal(dry.speed,0)
    assert.equal(dry.reach,0)
  }
})

test('the lowest jet is faster but the middle one travels farthest', async () => {
  const {readings} = await station
  for(const water of [40,56,100]) {
    const high = readings(water,water*.75)
    const mid = readings(water,water/2)
    const low = readings(water,water*.25)
    assert.ok(high.speed < mid.speed && mid.speed < low.speed)
    assert.ok(low.duration < mid.duration && mid.duration < high.duration)
    assert.ok(Math.abs(low.reach-high.reach)<1e-10)
    assert.ok(Math.abs(mid.reach-water)<1e-10)
    for(let y=10;y<=90;y++) if(y!==water/2) assert.ok(readings(water,y).reach<mid.reach)
  }
})

test('moving the probe updates the slider, and a closed or dry jet rests', async () => {
  const {default:create} = await station
  const {default:item} = await import('../www/subjects/data/water_pressure.js')
  for(const [w,h] of [[361,363],[700,567]]) {
    const state = Object.fromEntries(item.controls.map(c => [c.key,c.value]))
    const changes = []
    const scene = create(state,key => changes.push(key))
    const c = new Proxy({}, {get:()=>()=>{}})
    scene.draw(c,w,h)
    scene.down(.23*w,.46*h)
    scene.move(.23*w,.65*h)
    scene.up(.23*w,.65*h,false)
    assert.ok(state.height<50 && state.height>25)
    assert.equal(changes.at(-1),'height')
    assert.equal(scene.tick(.02),true)
    scene.action('gate')
    assert.equal(changes.at(-1),'gate')
    assert.equal(scene.tick(.02),false)
    scene.action('guide')
    assert.equal(state.guide,true)
    scene.action('gate')
    state.water=20
    scene.action('water')
    assert.equal(scene.tick(.02),false)
    scene.draw(c,w,h)
  }
})
