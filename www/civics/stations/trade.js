import { C, group, box, ball, cyl, rod, ring, paint, gold, glow, sea, island, tree, flag, cottage, car, citizen } from '../toys.js'
import { trade } from '../civics-core.js'
import { smooth, spring } from '../studio.js'

function load(p, fruit, x, y, z, size = 1) {
  const cargo = group(p, x, y, z, size)
  if (fruit) {
    box(cargo, C.brown, 0, .212, 0, .951, .421, .662)
    for (let i = 0; i<3; i++) for (const side of [-1, 1])
      box(cargo, C.oak, 0, .092+i*.151, side*.332, 1, .125, .04)
    for (let i = 0; i<8; i++) ball(cargo, i%3 ? C.orange : C.red, ((i%3)-1)*.277, .493+Math.floor(i/6)*.193, (i%2-.5)*.286, .164)
  } else {
    for (let i = 0; i<3; i++) {
      const py = .145+(i === 2 ? .259 : 0), pz = [-.15, .15, 0][i]
      cyl(cargo, C.brown, 0, py, pz, .158, 1.119, .158, 12).rotation.z = Math.PI/2
      for (const side of [-1, 1]) cyl(cargo, C.sand, side*.564, py, pz, .129, .029).rotation.z = Math.PI/2
    }
    for (const x of [-.329, .329]) ring(cargo, C.dark, x, .215, 0, .319, .03).rotation.z = Math.PI/2
  }
  return cargo
}

function stall(p, fruit) {
  box(p, C.oak, 0, .331, 0, 1.67, .638, .79)
  for (const x of [-.786, .786]) cyl(p, C.brown, x, .799, 0, .058, 1.597)
  for (let i = 0; i<7; i++) {
    const color = i%2 ? C.cream : fruit ? C.red : C.teal
    box(p, color, (i-3)*.272, 1.511, 0, .284, .107, 1.188).rotation.x = .14
    ball(p, color, (i-3)*.272, 1.427, .57, .139, .182, .091)
  }
}

function tent(p) {
  for (const side of [-1, 1]) {
    box(p, C.butter, side*.38, .48, 0, 1.331, .08, 1.402).rotation.z = -side*.927
    rod(p, C.brown, [side*.813, 0, .711], [-side*.152, 1.22, .711], .046)
  }
  box(p, C.sand, 0, .075, 0, 1.15, .11, 1.32)
}

function boat(root, fruit) {
  const ship = group(root)
  ship.userData.tap = 'boat'
  const hull = group(ship)
  hull.scale.z = .482
  cyl(hull, C.brown, 0, .197, 0, .827, .381, 1.07, 10)
  cyl(hull, C.oak, 0, .4, 0, 1.12, .083, 1.137, 10)
  cyl(hull, C.cream, 0, .305, 0, 1.051, .067, 1.066, 10)
  box(ship, fruit ? C.red : C.blue, -.49, .732, 0, .574, .588, .641)
  box(ship, C.glass, -.49, .855, 0, .591, .244, .653)
  box(ship, C.cream, -.49, 1.039, 0, .681, .087, .754)
  cyl(ship, C.navy, -.593, 1.211, 0, .121, .303)
  cyl(ship, C.coral, -.593, 1.343, 0, .141, .098)
  flag(ship, -.21, 1.088, 0, fruit ? C.butter : C.coral, .753)
  load(ship, fruit, .344, .444, 0, .833)
  ring(ship, glow, .344, .491, 0, .44, .034)
  for (let i = 0; i<3; i++) ball(ship, C.foam, -1.12-i*.247, .033, 0, .154, .034, .141-i*.026)
  return ship
}

function beacon(p) {
  const light = group(p, 0, -.327, -3.251)
  light.userData.tap = 'boat'
  cyl(light, C.stone, 0, .176, 0, .837, .378, .66)
  for (let i = 0; i<5; i++) cyl(light, i%2 ? C.red : C.white, 0, .603+i*.431, 0, .521-i*.042, .432, .48-i*.042)
  cyl(light, C.navy, 0, 2.59, 0, .554, .126)
  cyl(light, glow, 0, 2.994, 0, .354, .705)
  for (let i = 0; i<5; i++) cyl(light, C.navy, .357*Math.sin(i*1.257), 2.951, .357*Math.cos(i*1.257), .03, .715)
  cyl(light, C.red, 0, 3.559, 0, .561, .497, .06)
  ball(light, gold, 0, 3.852, 0, .092)
  const beam = group(light, 0, 2.993, 0)
  cyl(beam, paint('#ffda59', 'glass'), 1.399, 0, 0, .079, 2.696, .547).rotation.z = -Math.PI/2
  return beam
}

function festival(p) {
  for (const x of [-1.64, 1.64]) cyl(p, C.oak, x, 1.267, 0, .046, 2.534)
  const y = x => 2.191+.108*x*x
  for (let i = 0; i<9; i++) {
    const x = (i-4)*.36
    rod(p, C.brown, [x-.18, y(x-.18), 0], [x+.18, y(x+.18), 0], .019)
    cyl(p, [C.butter, C.red, C.blue][i%3], x, y(x)-.17, 0, .01, .35, .176, 4).rotation.y = .785
  }
}

const deck = x => .104+.76*(1-(x/2.81)**2)
function bridge(p) {
  p.userData.tap = 'wall'
  for (let i = -11; i <= 11; i++) {
    const x = i*.244
    box(p, i%2 ? C.oak : '#ce9e6a', x, deck(x), 0, .257, .176, 1.482).rotation.z = -.182*x
    for (const side of [-1, 1]) {
      const z = side*.694
      box(p, C.brown, x, deck(x)-.141, z, .262, .232, .089).rotation.z = -.182*x
      if ((i+11)%2 === 0) {
        box(p, C.cream, x, deck(x)+.275, z, .114, .557, .117)
        ball(p, gold, x, deck(x)+.557, z, .078)
        if (i<11) rod(p, C.red, [x, deck(x)+.491, z], [x+.488, deck(x+.488)+.491, z], .057)
      }
    }
  }
  for (const side of [-1, 1]) {
    box(p, C.stone, side*1.826, -.025, 0, .572, .978, 1.581)
    box(p, C.cream, side*1.826, .315, 0, .702, .16, 1.677)
  }
}

function barrier(root) {
  const wall = group(root)
  wall.userData.tap = 'wall'
  for (let i = 0; i<10; i++) {
    const z = (i-4.5)*.716
    for (let j = 0; j<(i%2 ? 5 : 6); j++) box(wall, j%2 ? '#baad96' : '#d5cab1', 0, -.139+j*.443, z, .593, .441, .712)
    box(wall, C.cream, 0, i%2 ? 1.963 : 2.402, z, .681, .146, .716)
  }
  return wall
}

function shore(root, side) {
  const fruit = side === -1
  const land = island(root, side*4.04, 0, 3.027, 3.475)
  land.userData.tap = 'island'
  for (let i = 0; i<9; i++) {
    const a = i*.391-1.934
    const x = 2.195*Math.cos(a)*side, z = 2.51*Math.sin(a)
    tree(land, x, z, .828+.221*(i%4), fruit ? i%2 ? 'apple' : 'orange' : 'pine')
  }
  const surplus = group(land, -side*.602, 0, 2.026)
  for (let i = 0; i<3; i++) load(surplus, fruit, (i-1)*.737, 0, i%2*.544, .723).rotation.y = side*.363
  const basic = group(land), upgrades = []
  const market = group(land, .366*side, 0, 1.119)
  stall(market, fruit)
  if (fruit) tent(group(basic, .504, 0, -.6, 1.102))
  const mill = group(land, .615, 0, -1.098)
  if (!fruit) {
    cottage(mill, 0, 0, 1.47, C.teal)
    const saw = group(mill, -.461, .71, .825)
    cyl(saw, C.navy, 0, 0, 0, .45, .117).rotation.x = Math.PI/2
    for (let i = 0; i<9; i++) {
      const a = i*Math.PI/9
      box(saw, C.cream, 0, 0, .085, .043, .886, .065).rotation.z = a
    }
    ball(saw, gold, 0, 0, .171, .125)
    mill.userData.saw = saw
  }
  const house = group(land, fruit ? -.538 : -1.014, 0, fruit ? -.699 : -.998)
  cottage(house, 0, 0, fruit ? 1.566 : 1.071, fruit ? C.red : C.gold)
  upgrades.push(house)
  const wares = group(market)
  load(wares, true, -.327, .658, 0, .625)
  load(wares, false, .357, .655, 0, .561)
  upgrades.push(wares)
  const people = group(land)
  for (let i = 0; i<3; i++) {
    const {person} = citizen(people, i+(fruit ? 2 : 4), [C.blue, C.red, C.butter][i], .719)
    person.position.set(-side*(i*.33+.521), 0, .332+i*.53)
  }
  upgrades.push(people)
  const party = group(land, 0, 0, .639)
  festival(party)
  upgrades.push(party)
  return (t, age, deliveries, connected) => {
    basic.visible = !deliveries
    market.visible = !fruit || deliveries>0
    if (!fruit) mill.userData.saw.rotation.z = t*(deliveries ? .8 : .18)
    upgrades.forEach((g, i) => {
      g.visible = i === 3 ? connected : deliveries>i
      g.scale.setScalar(.001+Math.max(0, spring((age-.178*i)*1.5)))
    })
    people.children.forEach((person, i) => { person.position.y = .095*Math.abs(Math.sin(t*3+i)) })
  }
}

export function tradeStation(root, s) {
  const water = sea(root, 7.535, 5.167)
  const islands = [shore(root, -1), shore(root, 1)]
  const wall = barrier(root)
  const link = group(root)
  bridge(link)
  const light = group(root)
  const beam = beacon(light)
  const vehicles = [true, false].map((fruit, i) => {
    const ship = boat(root, fruit)
    const truck = car(link, fruit ? C.red : C.blue, 1.027, 'truck')
    truck.userData.tap = 'boat'
    load(truck, fruit, -.184, .618, 0, .549)
    for (let j = -2; j <= 2; j++) {
      const x = j*.904, z = i ? 1.947 : -1.947
      cyl(root, C.red, x, -.24, z, .094, .32, .058)
      cyl(root, C.white, x, -.225, z, .098, .083)
      ball(root, glow, x, -.067, z, .057)
    }
    return {ship, truck}
  })
  let position = 0, flow, wallHeight = 1, deckHeight = 0
  return {
    view: {span: [15.9, 8.966], elevation: .579, yaw: -.24, center: .516,
      portrait: {span: [14.178, 11.85], elevation: .82, yaw: -.725}},
    sync(action) {
      flow = trade(s.mode, s.friction)
      if (action === 'start') {
        wallHeight = Number(s.mode === 'wall')
        deckHeight = Number(s.mode === 'bridge')
      }
    },
    update(dt, t, age) {
      water(t)
      const {speed, deliveries} = flow
      const bridgeMode = s.mode === 'bridge'
      const wallMode = s.mode === 'wall'
      wallHeight += (Number(wallMode)-wallHeight)*(1-Math.exp(-dt*5))
      deckHeight += (Number(bridgeMode)-deckHeight)*(1-Math.exp(-dt*4))
      wall.scale.y = Math.max(.001, wallHeight)
      wall.position.y = -.36*(1-wallHeight)
      wall.visible = wallHeight>.04
      link.scale.y = Math.max(.001, deckHeight)
      link.position.y = -.36*(1-deckHeight)
      link.visible = deckHeight>.081
      light.scale.y = Math.max(.001, deckHeight)
      light.position.y = -.36*(1-deckHeight)
      light.visible = deckHeight>.081
      beam.rotation.y = t*1.926
      islands.forEach(animate => animate(t, age, deliveries, bridgeMode))
      position += dt*speed
      vehicles.forEach(({ship, truck}, i) => {
        const phase = position*1.579+Math.PI*i
        const dir = Math.sin(phase)<0 ? -1 : 1
        const x = -Math.cos(phase)
        ship.visible = s.mode === 'boats'
        ship.scale.setScalar(Math.max(.001, .848 * (1 - wallHeight)))
        ship.position.set(x*1.185, -.391+.054*Math.sin(t*3+i), i ? 1.349 : -1.349)
        ship.rotation.y = dir<0 ? Math.PI : 0
        ship.rotation.z = .062*Math.sin(t*3+i)
        truck.position.set(x*2.757, deck(x*2.757)+.082, i ? .303 : -.303)
        truck.rotation.y = dir<0 ? Math.PI : 0
        truck.rotation.z = -dir*x*.489
        truck.scale.setScalar(.733+.294*smooth((1-Math.abs(x))*6))
      })
    },
  }
}
