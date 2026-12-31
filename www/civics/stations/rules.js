import { C, group, box, ball, cyl, rod, ring, gold, brass, paint, flag, cottage, tree, citizen, car } from '../toys.js'
import { balance, traffic } from '../civics-core.js'
import { spring, smooth } from '../studio.js'

function scale(root) {
  const plinth = group(root, 0, 0, -2.53)
  box(plinth, C.dark, 0, .306, 0, 7.97, .644, 2.145)
  box(plinth, C.oak, 0, .636, 0, 8.174, .16, 2.323)
  box(plinth, brass, 0, .753, 0, 8.044, .075, 2.246)
  for (let i = -1; i <= 1; i++) {
    const post = group(plinth, i*2.677, .768, 0)
    post.userData.tap = ['maker', 'executor', 'referee'][i+1]
    const h = i ? .81 : 2.81
    cyl(post, C.brown, 0, h/2, 0, .322, h, .255)
    for (const y of [.071, h-.025]) {
      cyl(post, brass, 0, y, 0, .436, .164)
      cyl(post, gold, 0, y+.082, 0, .367, .057)
    }
    if (!i) {
      cyl(post, brass, 0, h+.327, 0, .286, .68, .098)
      ball(post, gold, 0, h+.697, 0, .146)
    }
  }
  const beam = group(plinth, 0, 3.728, 0)
  beam.userData.tap = 'fair'
  box(beam, brass, 0, 0, 0, 5.579, .212, .233)
  box(beam, gold, 0, .092, 0, 5.63, .088, .271)
  const pans = []
  for (const side of [-1, 1]) {
    const x = side*2.68
    rod(beam, gold, [0, .328, 0], [x, 0, 0], .061)
    ball(beam, brass, x, 0, 0, .194)
    const pan = group(beam, x, 0, 0)
    pan.userData.tap = side === -1 ? 'maker' : 'referee'
    for (const a of [0, 2.094, 4.189]) rod(pan, C.brass, [0, 0, 0], [.853*Math.cos(a), -1.023, .853*Math.sin(a)], .028)
    cyl(pan, brass, 0, -1.181, 0, .381, .302, .885, 48)
    ring(pan, gold, 0, -1.009, 0, .851, .058)
    cyl(pan, C.butter, 0, -1.025, 0, .806, .037)
    pans.push(pan)
  }
  cyl(beam, C.dark, 0, 0, .184, .414, .199).rotation.x = Math.PI/2
  ring(beam, gold, 0, 0, .289, .378, .051).rotation.x = 0
  const indicator = ball(beam, C.leaf, 0, 0, .272, .288, .288, .145)
  const keys = ['maker', 'executor', 'referee']
  const levers = keys.map((key, i) => {
    const body = group(plinth, (i-1)*2.511, .871, 1.109)
    body.userData.tap = key
    box(body, C.brown, 0, -.049, 0, 1.584, .3, 1.02)
    box(body, C.sand, 0, .097, 0, 1.496, .07, .966)
    box(body, C.dark, 0, .155, 0, .44, .088, .836)
    for (let j = 0; j <= i; j++) ball(body, C.butter, (j-i/2)*.194, -.034, .515, .053)
    const knob = group(body, 0, .177, 0)
    cyl(knob, brass, 0, .377, 0, .11, .754)
    const handle = box(knob, C.pine, 0, .757, 0, 1.073, .354, .377)
    for (const side of [-1, 1]) cyl(knob, gold, side*.5, .757, 0, .193, .113).rotation.z = Math.PI/2
    return {key, knob, handle}
  })
  let velocity = 0
  return (dt, rules) => {
    const {tilt} = balance(rules)
    // Integrate the damped pivot in small steps and keep the pans plumb.
    for (let left = dt; left>0; left -= 1/120) {
      const h = Math.min(left, 1/120)
      velocity += ((tilt-beam.rotation.z)*64-velocity*8)*h
      beam.rotation.z += h*velocity
    }
    for (const pan of pans) pan.rotation.z = -beam.rotation.z
    indicator.material = paint(Math.abs(beam.rotation.z)<.018 ? '#4aaf79' : Math.abs(tilt)>.22 ? C.red : C.gold, 'lit')
    for (const {key, knob, handle} of levers) {
      const target = rules[key] ? -.586 : .828
      knob.rotation.x += (target-knob.rotation.x)*(1-Math.exp(-dt*12))
      handle.material = paint(rules[key] ? '#357c5e' : C.red)
    }
  }
}

function intersection(root) {
  cyl(root, C.dark, 0, -.49, 0, 5.479, .379, 5.643, 72)
  cyl(root, C.oak, 0, -.25, 0, 5.67, .219, 5.716, 72)
  cyl(root, C.grass, 0, -.093, 0, 5.653, .186, 5.55, 72)
  const plaza = group(root, 0, 0, 1.515)
  box(plaza, C.cream, 0, .019, 0, 10.014, .049, 2.105, false)
  box(plaza, C.cream, 0, .022, 0, 2.095, .052, 6.909, false)
  box(plaza, C.road, 0, .046, 0, 10, .039, 1.858, false)
  box(plaza, C.road, 0, .048, 0, 1.858, .042, 6.89, false)
  for (let i = 0; i<4; i++) {
    const road = group(plaza)
    road.rotation.y = i*Math.PI/2
    for (let j = -4; j <= 4; j++) box(road, C.white, .189*j, .081, 1.114, .104, .022, .383, false)
    for (let j = 0; j<(i%2 ? 7 : 4); j++) box(road, C.butter, 0, .081, 1.57+j*.502, .063, .022, .25, false)
  }
  for (const side of [-1, 1]) {
    cottage(root, side*2.76, 3.572, .934, side === 1 ? C.red : C.blue).rotation.y = side*-.54
    cottage(root, side*4.382, -.549, .89, side === 1 ? C.gold : C.coral)
    tree(root, side*3.594, 3.11, .831)
    tree(root, side*1.429, 4.438, .651, 'pine')
    tree(root, side*4.603, -1.726, .943, 'pine')
    tree(root, side*3.451, -.34, .88)
    tree(root, side*3.076, -3.962, 1.03)
  }
  return plaza
}

function lights(road) {
  const post = group(road, 1.149, 0, -1.213)
  post.userData.tap = 'executor'
  cyl(post, C.navy, 0, .641, 0, .064, 1.282)
  cyl(post, C.navy, 0, .13, 0, .144, .26)
  box(post, C.navy, 0, 1.363, 0, .378, .798, .266)
  const lenses = []
  for (const side of [-1, 1]) {
    const red = ball(post, C.red, 0, 1.547, side*.131, .133, .133, .06)
    const green = ball(post, C.leaf, 0, 1.198, side*.131, .133, .133, .06)
    lenses.push({ red, green })
  }
  return light => {
    lenses.forEach(({red, green}) => {
      red.material = light === 'red' ? paint('#ff362a', 'lit'): paint('#5c3132')
      green.material = light === 'green' ? paint('#3cff8a', 'lit'): paint('#274d45')
    })
  }
}

export function rulesStation(root, s) {
  const plaza = intersection(root)
  const pivot = scale(root)
  const lanes = [C.red, C.blue, C.butter, C.plum].map((color, i) => {
    const road = group(plaza)
    road.rotation.y = -i*Math.PI/2
    const vehicle = car(road, color, .889)
    vehicle.userData.tap = i === 3 ? 'referee' : 'fair'
    vehicle.rotation.y = -Math.PI/2
    const protest = flag(vehicle, 0, .548, .113, C.red, 1.107)
    return {vehicle, protest, setLight: lights(road)}
  })
  const judge = group(plaza, -1.912, 0, .927)
  judge.userData.tap = 'referee'
  const {person, arms} = citizen(judge, 4, C.navy, 1.073)
  cyl(person, C.navy, 0, .98, 0, .323, .137, .295)
  cyl(person, C.white, 0, 1.041, 0, .311, .047)
  ball(person, gold, 0, .983, .323, .067)
  const whistle = group(person, 0, .598, .308)
  ball(whistle, gold, 0, 0, 0, .083)
  box(whistle, gold, .079, .024, 0, .159, .08, .075)
  const sound = Array.from({length: 3}, (_, i) => ring(whistle, gold, 0, 0, .23+i*.166, .17+i*.08, .026))
  let clock = 0, stop = false
  return {
    view: {span: [12.25, 9.577], elevation: .522, yaw: .132, center: 1.03},
    sync(action) {
      stop = action === 'stop'
      if (stop) clock = 2.6
    },
    update(dt, t, age) {
      pivot(dt, s.rules)
      const { jam, runaway } = balance(s.rules)
      const stopping = stop && age<1.715
      if (!stopping) clock += dt
      const cars = traffic(s.rules, clock)
      lanes.forEach(({vehicle, protest, setLight}, i) => {
        const { light, travel, blocked, rebel } = cars[i]
        setLight(light)
        const target = (travel-.5)*(i%2 ? 9.885 : 6.848)
        // Settle into a queue instead of teleporting on a switch.
        const z = vehicle.position.z
        vehicle.position.z = age<.025 || target<z-2 && !jam && !blocked ? target :
          z+(target-z)*(1-Math.exp(-dt*(rebel ? 25 : 9)))
        vehicle.position.x = -.438
        vehicle.position.y = .092+(jam || blocked ? .038*Math.abs(Math.sin(6*t+i)) : 0)
        vehicle.scale.setScalar(.889*(jam || blocked ? 1 : .03+.97*smooth(Math.min(travel, 1-travel)*13)))
        protest.visible = blocked
        protest.rotation.x = .34*Math.sin(t*7)
      })
      judge.scale.setScalar(s.rules.referee ? (stopping ? .03+spring(age*2.97) : 1) : .001)
      arms[1].rotation.z = stopping ? 2.484 : .433
      arms[0].rotation.z = stopping ? -2.012 : -.437
      whistle.visible = stopping
      sound.forEach((hoop, i) => {
        hoop.rotation.x = 0
        hoop.scale.setScalar((.86+.19*Math.sin(t*14+i))*(.17+i*.08))
      })
      judge.visible = s.rules.referee && !runaway
    },
  }
}
