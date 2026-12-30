'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {
  windTunnel, airfoil, profile, stepWing, sailboat, sailForces, tack, bearing, buoys, stepBoat,
  depths, submarine, ballast, stepSub, balloon, hotAir, layer, stepBalloon, pad,
} = require('../www/flight/flight-core.js')

function close(value, expected, epsilon = 1e-8) {
  assert.ok(Math.abs(value - expected) <= epsilon, value + ' ≠ ' + expected)
}
function run(state, step, seconds, input = 0, hz = 60) {
  for (let i = 0; i < Math.round(seconds * hz); i++) state = step(state, input, 1 / hz)
  return state
}

test('Each carved wing closes at both ends. Camber raises the mean line without changing thickness', () => {
  for (const bend of [0, 1, 2]) {
    for (const x of [0, 1]) close(profile(x, bend, 1), profile(x, bend, -1))
    for (let i = 1; i < 100; i++) {
      const x = i / 100
      const upper = profile(x, bend, 1), lower = profile(x, bend, -1)
      assert.ok(upper > lower)
      close(upper - lower, 2 * profile(x, 0, 1))
      close(upper + lower, 2 * profile(x, bend, 0))
    }
  }
  assert.ok(profile(.5, 2, 1) > profile(.5, 1, 1))
})

test('Still air and a level symmetric wing cannot lift. Reversing incidence reverses flow contrast', () => {
  const wing = { ...windTunnel(), angle:0, camber:0 }
  const level = airfoil(wing)
  close(level.lift, 0)
  close(level.upper, level.lower)
  const positive = airfoil({ ...wing, angle:8 })
  const negative = airfoil({ ...wing, angle:-8 })
  close(positive.lift, -negative.lift)
  close(positive.drag, negative.drag)
  assert.ok(positive.upper > positive.lower && negative.upper < negative.lower)
  const stopped = airfoil({ ...wing, speed:0, angle:26 })
  assert.equal(stopped.stalled, false)
  assert.deepEqual([stopped.lift, stopped.drag, stopped.upper, stopped.lower], [0, 0, 0, 0])
})

test('Lift and drag scale with dynamic pressure, and more camber increases attached lift', () => {
  const wing = Object.freeze(windTunnel())
  const slow = airfoil(wing), fast = airfoil({ ...wing, speed:2 * wing.speed })
  close(fast.lift, 4 * slow.lift)
  close(fast.drag, 4 * slow.drag)
  const lifts = [0, 1, 2].map(camber => airfoil({ ...wing, camber }).lift)
  assert.ok(lifts[0] < lifts[1] && lifts[1] < lifts[2])
  assert.deepEqual(airfoil({ ...wing, angle:44, speed:53 }), airfoil({ ...wing, angle:26, speed:30 }))
})

test('Every airfoil stalls between 16 and 18 degrees with a lift drop and drag spike', () => {
  for (const camber of [0, 1, 2]) {
    const wing = { ...windTunnel(), camber, speed:20 }
    const stall = airfoil(wing).stallAngle
    assert.ok(stall >= 16 && stall <= 18)
    const peak = airfoil({ ...wing, angle:stall })
    const separated = airfoil({ ...wing, angle:26 })
    assert.equal(peak.stalled, false)
    assert.equal(separated.stalled, true)
    assert.ok(separated.lift < .5 * peak.lift)
    assert.ok(separated.drag > 2 * peak.drag)
    close(separated.separation, 1)
    close(separated.upper, separated.lower)
  }
})

test('The gauge needles stay on scale, including maximum downforce and peak lift', () => {
  for (const camber of [0, 1, 2]) for (let angle = -8; angle <= 26; angle++) {
    const f = airfoil({ speed:30, camber, angle })
    assert.ok(f.liftDial > 0 && f.liftDial < 1)
    assert.ok(f.dragDial > 0 && f.dragDial < 1)
    close(f.liftDial * 300 - 85, f.lift)
    close(f.dragDial * 80, f.drag)
  }
})

test('A wing clears its stop only above its weight, then settles back as the fan stops', () => {
  const s = windTunnel()
  assert.equal(airfoil(s).airborne, false)
  const fast = Object.freeze({ ...s, speed:20 })
  assert.equal(airfoil(fast).airborne, true)
  const raised = stepWing(fast, .2)
  assert.ok(raised.rise > 0 && raised.rise < airfoil(fast).height)
  assert.ok(stepWing({ ...raised, speed:0 }, 2).rise < .001)
  assert.equal(fast.rise, 0)
})

test('Wind and keel vectors sum to a forward force for every bearing and trim', () => {
  for (let heading = -180; heading <= 180; heading += 12) {
    for (let wind = -180; wind <= 180; wind += 15) for (const trim of [0, 15, 35, 75, 90]) {
      const f = sailForces({ heading, wind, trim })
      for (const i of [0, 1]) close(f.sail[i] + f.keel[i], f.thrust[i])
      close(Math.hypot(...f.sail), f.force)
      close(Math.hypot(...f.thrust), f.drive)
      close(f.thrust[0] * f.keel[0] + f.thrust[1] * f.keel[1], 0)
      assert.ok(f.drive >= 0 && Math.abs(f.heel) <= .24)
    }
  }
})

test('Headwinds and an over-eased sail stop the boat. Changing tack reverses heel', () => {
  const boat = sailboat()
  const head = sailForces({ ...boat, wind:boat.heading })
  assert.ok(head.noGo && head.speed === 0)
  assert.equal(sailForces({ ...boat, heading:179, wind:-179 }).noGo, true)
  assert.equal(sailForces({ ...boat, trim:65 }).speed, 0)
  assert.ok(sailForces(boat).speed > sailForces({ ...boat, trim:5 }).speed)
  const other = sailForces({ ...boat, heading:-boat.heading })
  close(sailForces(boat).heel, -other.heel)
  close(sailForces(boat).speed, other.speed)
  assert.equal(bearing(boat, boat.x + 1, boat.y), 90)
})

test('Three real tacks reach the buoys in order and pause between legs', () => {
  let state = Object.freeze(sailboat())
  for (const [i, [x, y]] of buoys.entries()) {
    const start = state
    state = tack(state)
    assert.equal(state.heading, bearing(start, x, y))
    for (let j = 0; j < 60 * 5 && !state.moored; j++) state = stepBoat(state, 1 / 60)
    assert.equal(state.mark, i + 1)
    assert.ok(state.moored && state.y > start.y)
    close(state.x, x)
    close(state.y, y)
    assert.deepEqual(stepBoat(state, .1), state)
  }
})

test('Rudder cannot drive through the rim or collect a later buoy first', () => {
  let state = { ...sailboat(), moored:false, heading:90, y:.9, x:-1 }
  for (let i = 0; i < 600; i++) state = stepBoat(state, 1 / 60)
  assert.equal(state.mark, 0)
  close(state.x, 3.55)
  close(state.speed, 0)
})

test('Ballast changes weight, preserves displacement and balances at half full', () => {
  const [empty, half, full] = [0, .5, 1].map(ballast)
  close(empty.buoyancy, full.buoyancy)
  close(half.buoyancy, half.weight)
  assert.ok(empty.net < 0 && full.net > 0)
  assert.deepEqual(ballast(-.2), empty)
  assert.deepEqual(ballast(4), full)
})

test('Flooding, blowing and releasing change level, velocity and depth without crossing the tank', () => {
  const start = Object.freeze(submarine())
  const descending = run(start, stepSub, .4, 1)
  assert.ok(descending.fill > .5 && descending.velocity > 0 && descending.depth > 0)
  const bottom = run(descending, stepSub, 10, 1)
  assert.deepEqual([bottom.depth, bottom.fill, bottom.velocity, bottom.done], [20, 1, 0, false])
  const surface = run(bottom, stepSub, 11, -1)
  assert.deepEqual([surface.depth, surface.fill, surface.velocity], [0, 0, 0])
  assert.equal(run(surface, stepSub, 1).fill, .5)
  assert.equal(start.fill, .5)
})

test('Hover requires two continuous seconds on target and resets after motion', () => {
  const start = { ...submarine(), depth:depths.reef }
  const almost = run(start, stepSub, 119 / 60)
  assert.equal(almost.done, false)
  assert.equal(stepSub(almost, 0, 1 / 60).done, true)
  assert.equal(stepSub(almost, 1, 1 / 60).hover, 0)
  assert.equal(run({ ...start, depth:depths.wreck }, stepSub, 3).done, false)
  assert.equal(run({ ...start, velocity:1 }, stepSub, 2).done, false)
})

test('Both missions can be completed with a single held valve and release at different frame rates', () => {
  for (const [target, hold] of [['reef', 2.3], ['wreck', 5]]) for (const hz of [30, 60, 120]) {
    const sub = run(submarine(target), stepSub, hold, 1, hz)
    const hover = run(sub, stepSub, 4, 0, hz)
    assert.equal(hover.done, true)
    assert.ok(Math.abs(hover.depth - depths[target]) < .5)
    close(hover.fill, .5)
  }
})

test('Hotter air is less dense and can support the payload', () => {
  const cold = hotAir(20), warm = hotAir(76), hot = hotAir(120)
  assert.ok(cold.density > warm.density && warm.density > hot.density)
  assert.ok(cold.net < 0 && warm.net > 0 && hot.net > warm.net)
  close(cold.density * 293.15, hot.density * 393.15)
})

test('An easterly carries the basket west, the middle is calm, and a westerly carries it east', () => {
  assert.ok(layer(31.99).wind < 0)
  close(layer(32).wind, 0)
  close(layer(61.99).wind, 0)
  assert.ok(layer(62).wind > 0)
  for (const altitude of [15, 48, 85]) {
    const start = { ...balloon(), x:50, altitude, temperature:72 }
    const next = run(start, stepBalloon, .5)
    assert.equal(Math.sign(next.x - start.x), Math.sign(layer(altitude).wind))
  }
})

test('Heating, cooling, venting and drift stay within the diorama', () => {
  const initial = Object.freeze(balloon())
  const top = run(initial, stepBalloon, 25, 1)
  assert.deepEqual([top.altitude, top.temperature, top.x], [100, 120, 100])
  const cooling = run(top, stepBalloon, 3)
  const venting = run(top, stepBalloon, 3, -1)
  assert.ok(venting.temperature < cooling.temperature && cooling.temperature < top.temperature)
  assert.ok(venting.altitude < cooling.altitude)
  const sea = run({ ...venting, x:0, altitude:12, drift:0 }, stepBalloon, 3, -1)
  assert.deepEqual([sea.altitude, sea.x, sea.landing], [0, 0, 'miss'])
  assert.equal(initial.temperature, 20)
})

test('Landing requires the pad and a gentle descent. A rough touchdown can be retried', () => {
  const drop = { ...balloon(), altitude:.1, velocity:-13, x:pad.x }
  const hard = stepBalloon(drop, -1, .02)
  assert.equal(hard.landing, 'hard')
  assert.ok(run(hard, stepBalloon, 5, 1).altitude > 0)
  const slow = stepBalloon({ ...drop, velocity:-5 }, 0, .03)
  assert.equal(slow.landing, 'safe')
  assert.deepEqual(stepBalloon(slow, 1, .1), slow)
})

test('A full flight following the on-screen prompts lands safely at multiple time steps', () => {
  for (const hz of [30, 60, 120]) {
    let s = balloon()
    const layers = new Set()
    for (let i = 0; i < 28 * hz && !s.landing; i++) {
      layers.add(layer(s.altitude).id)
      const input = s.x < 46 ? 1 : s.altitude > 22 ? -1 : 0
      s = stepBalloon(s, input, 1 / hz)
    }
    assert.deepEqual([...layers], ['low', 'mid', 'high'])
    assert.equal(s.landing, 'safe')
    assert.ok(Math.abs(s.x - pad.x) <= pad.radius)
  }
})

test('The workshop uses a pure core, local modules, bilingual controls and a closed parent guide', () => {
  const root = path.join(__dirname, '../www/flight')
  const read = file => fs.readFileSync(path.join(root, file), 'utf8')
  const html = read('index.html')
  assert.match(html, /script-src 'self'; style-src 'self'; img-src 'self' data:/)
  assert.doesNotMatch(html, /<style\b|\s(?:style|on\w+)=|<script(?![^>]*\bsrc=)/i)
  assert.match(html, /<details>\s*<summary>/)
  assert.deepEqual([...html.matchAll(/data-lang="(\w+)"/g)].map(m => m[1]), ['zh', 'en'])
  for (const attr of ['station', 'guide']) {
    assert.deepEqual([...html.matchAll(new RegExp('data-' + attr + '="(\\w+)"', 'g'))].map(m => m[1]),
      ['wing', 'boat', 'sub', 'balloon'])
  }
  assert.doesNotMatch(read('flight-core.js'), /\b(document|window|import|THREE)\b|Math\.random/)
  for (const file of fs.readdirSync(root, { recursive:true }).filter(f => f.endsWith('.js'))) {
    const js = read(file)
    assert.doesNotMatch(js, /\.innerHTML|from\s*['"]https?:|\beval\(/)
    for (const [, url] of js.matchAll(/\bfrom\s+'([^']+)'/g)) {
      assert.ok(fs.statSync(path.resolve(root, path.dirname(file), url.split('?')[0])).isFile())
    }
  }
})
