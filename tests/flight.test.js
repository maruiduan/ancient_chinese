'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {
  windTunnel, airfoil, profile, stepWing, sailboat, sailForces, tack, bearing, buoys, stepBoat,
  boatLimits, steer, depths, submarine, ballast, stepSub, subGuide,
  balloon, hotAir, layer, stepBalloon, pad, balloonGuide, releaseHeight,
} = require('../www/flight/flight-core.js')
const { T, vec } = require('../www/flight/model.js')
const { boat } = require('../www/flight/stations/boat.js')
const { frameCamera, hitsBuoy } = require('../www/flight/studio.js')
const { windArrow } = require('../www/flight/canvas.js')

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
  close(state.x, 4.47 - 1.37)
  close(state.y, .9)
  close(state.speed, 0)
})

test('First contact stops both axes. Turning away from a rail frees the boat', () => {
  for (const heading of [-48, 48, 132, -132, 180]) {
    // Aim for the last mark so the first buoy cannot moor the 132° run.
    const start = steer({ ...sailboat(), mark:2, x:0, y:0 }, heading)
    let s = start
    for (let i = 0; i < 1200; i++) s = stepBoat(s, 1 / 60)
    const a = heading * Math.PI / 180
    close(s.x * Math.cos(a) - s.y * Math.sin(a), 0)
    assert.ok(s.blocked)
    close(s.speed, 0)
    assert.deepEqual(stepBoat(s, .1), s)
    if (heading === 180) {
      assert.ok(s.y - 1.19 * 1.12 > -3.85)
      const turned = steer(s, 48)
      assert.ok(stepBoat(turned, .1).y > turned.y)
    }
  }
})

// Only texture painting needs a DOM. Test the real meshes and orthographic camera.
function basin(t, width, height) {
  const context = {
    createImageData: (w, h) => ({ data:new Uint8ClampedArray(w * h * 4) }),
    putImageData() {}, fillRect() {}, fillText() {}, translate() {}, rotate() {},
    beginPath() {}, moveTo() {}, lineTo() {}, fill() {},
  }
  globalThis.document = { createElement:() => ({ getContext:() => context }) }
  t.after(() => { delete globalThis.document })
  const exhibit = boat(new T.Group())
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 80)
  frameCamera(camera, exhibit.view, width, height)
  return { ...exhibit, camera }
}

for (const [width, height] of [[802, 576], [368, 424]]) {
  test(`Sailing stays north-up with minimal foreshortening at ${width}×${height}`, t => {
    const { camera } = basin(t, width, height)
    const origin = vec(0, 0, 0).project(camera)
    const north = vec(0, 0, -1).project(camera).sub(origin)
    const east = vec(1, 0, 0).project(camera).sub(origin)
    close(north.x, 0)
    close(east.y, 0)
    assert.ok(north.y > 0 && east.x > 0)
    assert.ok(north.y * height / (east.x * width) >= .95)
  })

  test(`All numbered buoy faces including the top rim steer to the right bearing at ${width}×${height}`, t => {
    const { marks, camera, update } = basin(t, width, height)
    for (const [i, { face }] of marks.entries()) for (const time of [0, .7, 2]) {
      update({ ...sailboat(), mark:i }, time, 0)
      face.updateWorldMatrix(true, false)
      const pos = face.geometry.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const p = vec().fromBufferAttribute(pos, j).applyMatrix4(face.matrixWorld).project(camera)
        // Include ten pixels of finger padding around the face's outer edge.
        for (const dy of [-10, 0, 10]) {
          const hit = marks.findIndex(mark => hitsBuoy(mark, camera, width, height, .5 + p.x / 2, .5 - p.y / 2 + dy / height))
          assert.equal(hit, i)
        }
      }
    }
    assert.ok(!marks.some(mark => hitsBuoy(mark, camera, width, height, .1, .5)))
  })

  test(`The moving vessel clears all four rails and the heading, badge, reset and hint at ${width}×${height}`, t => {
    const { body, camera, update } = basin(t, width, height)
    const p = vec(), matrix = new T.Matrix4()
    for (const heading of [-48, 48, 0, 45, -90, 90, 135, 180, -135]) {
      const { left, right, bottom, top } = boatLimits(heading)
      for (const x of [left, right]) for (const y of [bottom, top]) {
        for (const [wind, trim, time] of [[0, 24, 0], [heading - 95, 0, 1.55], [heading + 95, 0, 0], [heading - 150, 90, .5]]) {
          update({ ...sailboat(), heading, wind, trim, x, y }, time, 0)
          body.updateMatrixWorld(true)
          const screen = new T.Box3(), hull = new T.Box3()
          body.traverse(mesh => {
            if (!mesh.isMesh) return
            const pos = mesh.geometry.attributes.position
            for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
              if (mesh.isInstancedMesh) {
                mesh.getMatrixAt(i, matrix)
                matrix.premultiply(mesh.matrixWorld)
              } else matrix.copy(mesh.matrixWorld)
              for (let j = 0; j < pos.count; j++) {
                p.fromBufferAttribute(pos, j).applyMatrix4(matrix)
                if (p.y <= .22) hull.expandByPoint(p)
                screen.expandByPoint(p.project(camera))
              }
            }
          })
          assert.ok(hull.min.x >= -4.5 && hull.max.x <= 4.5 && hull.min.z >= -3.85 && hull.max.z <= 3.85)
          assert.ok(screen.min.x > -1 && screen.max.x < 1)
          assert.ok((1 - screen.max.y) * height / 2 >= (width < 550 ? 58 : 68))
          assert.ok((1 + screen.min.y) * height / 2 >= (width < 550 ? 38 : 48))
        }
      }
    }
  })
}

test('Fallback wind markers travel in the direction of their arrowheads', () => {
  for (let wind = -180; wind <= 180; wind += 15) {
    const [x, y, dx, dy] = windArrow(wind, 3, .2)
    const [x1, y1] = windArrow(wind, 3, 1.4)
    close(x1 - x, dx)
    close(y1 - y, dy)
    close(dx, -.6 * Math.sin(wind * Math.PI / 180))
    close(dy, .6 * Math.cos(wind * Math.PI / 180))
  }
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

test('Green means let go, even at the displayed target or when approaching from below', () => {
  for (const target of ['reef', 'wreck']) for (const valve of [-1, 1]) for (const hz of [30, 60, 120]) {
    let s = { ...submarine(target), depth:valve > 0 ? 0 : 20 }
    let green = 0, atLine = false
    for (let i = 0; i < hz * 8; i++) {
      const action = subGuide(s)
      const onLine = Number(s.depth.toFixed(1)) === depths[target]
      if (onLine) {
        assert.equal(action, 'release')
        atLine = true
      }
      if (action === 'release') {
        green++
        const settled = run(s, stepSub, 4, 0, hz)
        assert.ok(settled.done && Math.abs(settled.depth - depths[target]) <= 1)
      } else if (green) {
        assert.equal(action, valve > 0 ? 'rise' : 'dive')
        break
      }
      s = stepSub(s, valve, 1 / hz)
    }
    assert.ok(atLine && green >= hz, 'Allow a full second to react')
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

test('The original 46 m changeover still lands safely at multiple time steps', () => {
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

test('The Vent prompt allows a delayed reaction and never promises a landing after overshoot', () => {
  for (const hz of [30, 60, 120]) {
    let prompt = balloon()
    for (let i = 0; i < 20 * hz && balloonGuide(prompt) === 'heat'; i++) prompt = stepBalloon(prompt, 1, 1 / hz)
    assert.equal(balloonGuide(prompt), 'vent')
    for (const delay of [0, .6, 1.25, 1.75]) {
      let s = run(prompt, stepBalloon, delay, 1, hz)
      assert.equal(balloonGuide(s), 'vent')
      for (let i = 0; i < 12 * hz && s.altitude > releaseHeight; i++) s = stepBalloon(s, -1, 1 / hz)
      assert.equal(balloonGuide(s), 'release')
      assert.equal(run(s, stepBalloon, 6, 0, hz).landing, 'safe')
    }
    const late = run(prompt, stepBalloon, 2.5, 1, hz)
    assert.equal(balloonGuide(late), 'past')
    const dropping = run(late, stepBalloon, 6, -1, hz)
    assert.equal(balloonGuide(dropping), 'past')
  }
})

test('A short burner tap cools to exact ambient and lets reduced motion rest', () => {
  const warm = run(balloon(), stepBalloon, .48, 1)
  assert.ok(warm.temperature > 20)
  assert.deepEqual(run(warm, stepBalloon, 120), balloon())
})

test('Flight uses subject names, a pure core, local modules, bilingual controls and a closed parent guide', () => {
  const root = path.join(__dirname, '../www/flight')
  const read = file => fs.readFileSync(path.join(root, file), 'utf8')
  const html = read('index.html')
  assert.match(html, /<h1 data-en="Flight &amp; Sailing">飞行与航海<\/h1>/)
  assert.doesNotMatch(html, /工坊|Workshop|\b3D\b/i)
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
