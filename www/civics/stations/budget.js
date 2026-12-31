import { C, tau, group, box, ball, cyl, rod, ring, paint, gold, brass, glow, sea, island, tree, flower, citizen, car, cottage, flag } from '../toys.js'
import { smooth, spring } from '../studio.js'
import { services, remaining, emergency, moods } from '../civics-core.js'

function cross(p, x, y, z, size) {
  box(p, C.red, x, y, z, size, size*.31, .064)
  box(p, C.red, x, y, z, size*.31, size, .068)
}

function hospital(plot, level) {
  if (!level) return
  const building = group(plot, 0, 0, 0, level === 1 ? .68 : 1)
  const floors = level === 1 ? 1 : level === 2 ? 2 : 3
  const h = .43*floors+.21
  box(building, C.white, 0, h/2, 0, 1.77, h, 1.16)
  box(building, C.coral, 0, h, 0, 1.9, .12, 1.27)
  box(building, C.white, 0, h+.075, 0, 1.68, .07, 1.04)
  for (let i = 0; i<floors; i++) for (const s of [-1, 1]) {
    for (const x of [.44, .71]) box(building, C.glass, x*s, .32+.42*i, .585, .197, .25, .037)
    for (const z of [-.28, .15]) box(building, C.glass, s*.89, .32+.42*i, z, .03, .24, .33)
  }
  box(building, C.glass, 0, .27, .61, .42, .54, .05)
  box(building, C.coral, 0, .58, .732, .84, .08, .37)
  box(building, C.cream, 0, h, .624, .63, .68, .13)
  cross(building, 0, h, .701, .46)
  if (level >= 4) {
    box(building, C.white, -.7, h*.67, -.33, .61, h*1.34, .93)
    for (let i = 0; i<4; i++) box(building, C.glass, -.7, .42+i*.42, .14, .4, .2, .04)
    cyl(building, C.navy, .27, h+.16, -.02, .48, .1)
    ring(building, C.butter, .27, h+.22, -.02, .38, .025)
    for (const x of [.15, .39]) box(building, C.white, x, h+.22, -.02, .064, .023, .43)
    box(building, C.white, .27, h+.22, -.02, .3, .024, .069)
    for (let i = 0; i<6; i++) flower(building, -.9+i*.085, .73, i%2 ? C.pink : C.butter)
    if (level === 5) flag(building, -.7, h*1.34, -.33, C.red, .8)
  }
}

function firehouse(plot, level) {
  if (!level) return
  const b = group(plot, 0, 0, 0, level === 1 ? .63 : 1)
  box(b, C.red, 0, .49, 0, 1.7, .98, 1.22)
  box(b, C.cream, 0, .956, 0, 1.8, .13, 1.29)
  box(b, '#963a2d', 0, 1.058, 0, 1.86, .112, 1.36)
  for (const x of [-.389, .389]) {
    box(b, C.cream, x, .39, .62, .69, .78, .05)
    box(b, C.navy, x, .36, .65, .596, .71, .03)
    for (let i = 0; i<4; i++) box(b, '#9eaec1', x, .665-i*.12, .67, .565, .106, .03)
  }
  for (const z of [-.32, 0, .32]) box(b, C.glass, .854, .54, z, .045, .35, .21)
  if (level === 1) {
    cyl(b, C.red, -.9, .31, 1.1, .15, .58)
    ball(b, C.red, -.9, .6, 1.1, .16)
    cyl(b, C.cream, -.9, .44, 1.1, .17, .072)
    return
  }
  const h = level === 2 ? 1.48 : 1.82
  const tower = group(b, .514, 0, -.26)
  box(tower, C.red, 0, h/2, 0, .68, h, .73)
  for (const s of [-1, 1]) for (const j of [-1, 1]) cyl(tower, C.cream, s*.256, h+.31, j*.254, .045, .66)
  cyl(tower, gold, 0, h+.275, .117, .205, .314, .091)
  ball(tower, glow, 0, h+.108, .117, .07)
  cyl(tower, '#983929', 0, h+.803, 0, .641, .398, .074, 4).rotation.y = Math.PI/4
  ball(tower, gold, 0, h+1.024, 0, .074)
  if (level >= 4) {
    for (const x of [-1.13, -.69]) for (const z of [-.88, -.36]) cyl(b, C.brown, x, .64, z, .045, 1.28)
    cyl(b, C.glass, -.91, 1.55, -.62, .45, .8)
    for (const y of [1.26, 1.81]) cyl(b, C.cream, -.91, y, -.62, .463, .066)
    cyl(b, C.navy, -.91, 2.09, -.62, .52, .3, .017)
    if (level === 5) flag(b, .5, 2.84, -.26, C.butter, .7)
  }
}

function park(plot, level) {
  if (!level) return
  tree(plot, -.994, .049, .72, level >= 4 ? 'bloom' : 'oak')
  tree(plot, -.753, -.432, .57, level >= 4 ? 'bloom' : 'oak')
  box(plot, C.oak, -.83, .195, .69, .79, .09, .26)
  box(plot, C.oak, -.83, .362, .58, .79, .19, .07)
  for (const x of [-1.11, -.56]) box(plot, C.brown, x, .096, .66, .066, .19, .19)
  if (level<2) return
  const pond = group(plot, .48, .015, .21)
  cyl(pond, C.sand, 0, .005, 0, .883, .06).scale.z = .65
  cyl(pond, C.sea, 0, .045, 0, .793, .05).scale.z = .56
  for (const x of [-.23, .29]) {
    ball(pond, C.butter, x, .15, .16, .13, .081, .084)
    ball(pond, C.butter, x+.077, .235, .16, .081)
    ball(pond, C.orange, x+.159, .219, .17, .057, .025, .047)
  }
  const slide = group(plot, .24, 0, -.53, .81)
  for (const z of [-.128, .128]) {
    rod(slide, C.red, [-.39, 0, z], [-.24, .79, z], .039)
    rod(slide, C.coral, [-.29, .74, z], [.63, .09, z], .057)
  }
  box(slide, C.gold, .167, .361, 0, 1.14, .074, .32).rotation.z = -.599
  if (level >= 3) for (let i = 0; i<7; i++) flower(plot, -.17+.15*i, .96, i%2 ? C.coral : C.butter)
  if (level<4) return
  const ride = group(plot, -.32, 0, .08, .79)
  cyl(ride, C.red, 0, .1, 0, .67, .16)
  cyl(ride, C.butter, 0, .19, 0, .69, .085)
  cyl(ride, brass, 0, .78, 0, .085, 1.26)
  for (let i = 0; i<6; i++) {
    const horse = group(ride)
    horse.rotation.y = i*tau/6
    cyl(horse, gold, .48, .68, 0, .023, 1)
    ball(horse, i%2 ? C.coral : C.white, .48, .51, 0, .105, .113, .17)
    ball(horse, i%2 ? C.coral : C.white, .48, .625, .151, .101)
    cyl(horse, i%2 ? C.red : C.cream, .37, 1.225, 0, .235, .29, .033, 6)
  }
  cyl(ride, C.red, 0, 1.35, 0, .778, .416, .081, 12)
  ring(ride, gold, 0, 1.154, 0, .737, .049)
  flag(ride, 0, 1.54, 0, C.butter, .66)
  const jets = []
  for (let i = 0; i<12; i++) jets.push(ball(pond, C.foam, 0, 0, 0, .038))
  return time => {
    ride.rotation.y = time*1.05
    jets.forEach((jet, i) => {
      const f = (time*1.6+i/12)%1
      jet.position.set(.31+.28*f*Math.sin(i*4), .1+(level === 5 ? 2.4 : 1.72)*f*(1-f), -.18+.24*f*Math.cos(i*4))
    })
  }
}

const radius = 3.43
function roads(plot, level) {
  const color = level ? C.road : '#c49762', wide = level >= 3
  const width = wide ? .964 : .697
  cyl(plot, color, 0, .018, 0, radius+width/2, .04, radius+width/2, 96)
  cyl(plot, C.grass, 0, .038, 0, radius-width/2, .038, radius-width/2, 96)
  for (const side of [-1, 1]) ring(plot, level ? C.cream : C.sand, 0, .043, 0, radius+side*width/2, .03)
  if (!level) return
  for (let i = 0; i<48; i++) {
    const a = tau*i/48
    box(plot, wide ? C.butter : C.cream, radius*Math.sin(a), .05, radius*Math.cos(a), .234, .015, .043, false).rotation.y = a
  }
  if (!wide) return
  for (let i = 0; i<8; i++) {
    const post = group(plot)
    post.rotation.y = tau*(i+.33)/8
    cyl(post, C.navy, 0, .463, 3.99, .036, .926)
    cyl(post, C.navy, 0, .161, 3.99, .079, .32)
    ball(post, glow, 0, .981, 3.99, .113, .143, .113)
    cyl(post, C.navy, 0, 1.129, 3.99, .148, .122, .025)
  }
  for (let i = 0; i<4; i++) {
    const crossing = group(plot)
    crossing.rotation.y = i*Math.PI/2
    for (let j = -2; j <= 2; j++) box(crossing, C.cream, j*.122, .064, radius, .075, .018, .806, false)
  }
}

function tray(root) {
  const tray = group(root, 0, .028, 4.666)
  tray.userData.tap = 'coin'
  box(tray, C.brown, 0, 0, 0, 2.57, .23, 1.06)
  box(tray, C.oak, 0, .112, 0, 2.48, .114, .98)
  for (const s of [-1, 1]) {
    box(tray, C.brown, s*1.204, .195, 0, .098, .15, .97)
    box(tray, C.brown, 0, .195, s*.442, 2.4, .15, .086)
  }
  return Array.from({length: 10}, (_, i) => {
    const coin = group(tray, [0, -.684, .684][Math.floor(i/4)], .263+(i%4)*.174, 0)
    cyl(coin, gold, 0, 0, 0, .312, .16, .312, 32)
    cyl(coin, glow, 0, .062, 0, .32, .04, .32, 32)
    ring(coin, C.butter, 0, .089, 0, .248, .019)
    box(coin, C.brass, 0, .092, 0, .18, .018, .18).rotation.y = .785
    return coin
  })
}

function incident(root) {
  const flame = group(root, 1.83, .91, 1.39)
  flame.userData.tap = 'fire'
  for (const s of [-1, 0, 1]) {
    const lick = group(flame, s*.187, 0, 0, 1-Math.abs(s)*.41)
    lick.rotation.z = s*-.42
    ball(lick, C.red, 0, .3, 0, .34, .41, .34)
    cyl(lick, C.orange, 0, .845, 0, .32, .988, .024)
    ball(lick, glow, 0, .308, .22, .23, .319, .209)
  }
  const smoke = Array.from({length: 7}, () => ball(flame, '#e7dbca', 0, 0, 0, .21))
  const spray = Array.from({length : 32}, (_, i) => ball(root, i%3 ? C.glass : C.foam, 0, 0, 0, .065))
  const bugs = Array.from({length: 4}, (_, i) => {
    const bug = group(root, -1.59+i*.71, 1.53, .1)
    bug.userData.tap = 'hospital'
    ball(bug, '#91ad46', 0, 0, 0, .188)
    for (let j = 0; j<6; j++) ball(bug, C.leaf, Math.sin(j*1.047)*.198, Math.cos(j*1.047)*.198, 0, .051)
    for (const s of [-1, 1]) ball(bug, C.ink, s*.071, 0, .166, .026)
    return bug
  })
  return (event, t, age, ok) => {
    const out = ok ? smooth((age-2.65)/1.05) : 0
    flame.visible = event === 'fire' && out<1
    flame.scale.set(1-out, (1-out)*(.89+.149*Math.sin(t*12)), 1-out)
    smoke.forEach((p, i) => {
      const f = (t*.57+i/7)%1
      p.position.set(.4*f+.1*Math.sin(i+t), 1.1+f*1.38, 0)
      p.scale.setScalar(.22*(1-f)+.062)
    })
    spray.forEach((p, i) => {
      p.visible = event === 'fire' && ok && age>1.3 && age<3.7
      const f = (t*1.91+i/32)%1
      p.position.set(.81+f*1.02, .58+f*.67+3.4*f*(1-f), .91+f*.48+.11*Math.sin(i*8))
    })
    bugs.forEach((b, i) => {
      b.visible = event === 'flu' && out<1
      b.position.y = 1.3+.33*Math.cos(t*3+i*1.9)
      b.scale.setScalar(1-out)
    })
  }
}

export function budgetStation(root, s) {
  const water = sea(root, 6.04, 5.98)
  island(root, 0, 0, 5.1)
  const plots = { roads: group(root), hospital: group(root, -1.21, .063, -1.013),
    fire: group(root, 1.21, .063, -1.013), park: group(root, -.78, .063, 1.36) }
  const builds = { roads, hospital, fire: firehouse, park }
  const street = group(root, 0, .063, 0)
  street.userData.tap = 'roads'
  box(street, '#e6cc94', 0, .009, .03, 5.84, .017, .872, false)
  box(street, '#e6cc94', .196, .009, -1.5, .43, .017, 2.89, false)
  cottage(street, 1.82, 1.39, .84, C.blue).rotation.y = -.43
  tree(street, 1.153, 1.938, .612, 'pine')
  tree(street, 2.48, .782, .591)
  for (let i = 0; i<23; i++) {
    const a = 1.02+i*.19
    const x = 4.48*Math.sin(a), z = 4.48*Math.cos(a)
    if (i%6 === 3) cottage(root, x, z, .71, i === 9 ? C.gold : C.coral).rotation.y = a+Math.PI
    else tree(root, x, z, (.61+.24*(i%4))*(z>-.88 ? .66 : 1), i%3 ? 'oak' : 'pine')
  }
  for (let i = 0; i<34; i++) {
    const a = i*2.4
    if (Math.cos(a)>.95) continue
    flower(root, 4.62*Math.sin(a), 4.62*Math.cos(a), [C.white, C.butter, C.pink][i%3])
  }
  const coins = tray(root)
  const engine = car(root, C.red, .82, 'fire'), ambulance = car(root, C.white, .747, 'ambulance')
  engine.userData.tap = 'fire'
  ambulance.userData.tap = 'hospital'
  const cars = Array.from({length: 10}, (_, i) => {
    const vehicle = car(root, [C.butter, C.coral, C.blue, C.mint, C.plum][i%5], .664)
    vehicle.userData.tap = 'roads'
    return vehicle
  })
  const people = Array.from({length: 9}, (_, i) => {
    const { person, smile } = citizen(root, i, [C.red, C.blue, C.butter, C.teal, C.plum][i%5], .713)
    const orb = ball(person, C.leaf, 0, 1.34, 0, .153)
    person.userData.tap = services[i%4]
    return {person, smile, orb}
  })
  const respond = incident(root)
  let turn, changed, ok, angle = 0
  return {
    view: {span: [12.83, 9.1], elevation: .69, yaw: .188, center: .156, tray: true},
    sync(action) {
      changed = action
      const { levels, event } = s
      ok = !!event && emergency(levels, event).resolved
      for (const key of services) {
        const plot = plots[key]
        if (plot.userData.level === levels[key]) continue
        plot.clear()
        plot.userData.tap = key
        plot.userData.level = levels[key]
        if (key !== 'roads') {
          const tile = box(plot, levels[key] ? (key === 'park' ? '#b2c18e' : '#e5d7bb') : '#9eb481', 0, .008, 0, 2.17, .039, 1.63)
          if (key === 'park') tile.scale.x = 2.82
        }
        const animate = builds[key](plot, levels[key])
        if (key === 'park') turn = animate
      }
      coins.forEach((coin, i) => { coin.visible = i<remaining(levels) })
      const feelings = moods(levels, event)
      people.forEach(({orb, smile}, i) => {
        const mood = feelings[i]
        orb.material = paint({ happy: '#3da16a', unsure: '#d99539', worried: C.red }[mood], 'lit')
        smile.rotation.z = mood === 'worried' ? Math.PI : 0
        smile.visible = mood !== 'unsure'
      })
    },
    update(dt, t, age) {
      water(t)
      turn?.(t)
      const { event, levels } = s
      for (const key of services) {
        plots[key].scale.y = key === changed ? 1+.28*Math.exp(-6*age)*Math.sin(age*14) : 1
      }
      coins.forEach((coin, i) => {
        coin.scale.setScalar(.01+Math.max(0, spring(age*2-i*.04))*.99)
      })
      people.forEach(({person, orb}, i) => {
        const a = .435+i*.676+.096*Math.sin(t*.65+i)
        person.position.set(4.087*Math.sin(a), .062*Math.abs(Math.sin(t*3+i)), 4.087*Math.cos(a))
        person.rotation.y = .55*Math.sin(t*.65+i)
        orb.position.y = 1.56+.07*Math.sin(t*3+i)
      })
      const rush = event === 'rush', jam = rush && !ok
      angle += dt*(jam ? .046 : .25+levels.roads*.09)
      const count = rush ? 10 : levels.roads+1
      cars.forEach((vehicle, i) => {
        vehicle.visible = i<count && (rush || levels.roads>0)
        const lane = i%2 && levels.roads >= 3 && !jam ? -1 : 1
        const a = angle*lane+i*(jam ? .24 : tau/count)
        const r = radius+(levels.roads >= 3 ? .216*lane : 0)
        vehicle.position.set(r*Math.sin(a), .067, r*Math.cos(a))
        vehicle.rotation.y = a+(lane === 1 ? 0 : Math.PI)
      })
      const drive = ok ? smooth((age-.25)/1.13)-smooth((age-4.2)/1.65) : 0
      engine.visible = levels.fire >= 2 || (event === 'fire' && ok)
      engine.position.set(1.113-.31*(event === 'fire' ? drive : 0), .09, .14+.77*(event === 'fire' ? drive : 0))
      engine.rotation.y = Math.PI+(event === 'fire' ? drive*1.29 : 0)
      engine.scale.x = levels.fire >= 4 ? 1.08 : .82
      ambulance.visible = levels.hospital >= 2
      ambulance.position.set(-1.36+(event === 'flu' ? drive*1.5 : 0), .09, .107)
      respond(event, t, age, ok)
    },
  }
}
