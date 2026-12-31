import { C, tau, group, box, ball, cyl, rod, ring, gold, glow, paint, tree, citizen, flag } from '../toys.js'
import { decide } from '../civics-core.js'
import { clamp, smooth, spring } from '../studio.js'

const colors = ['#5a935e', '#5078a6', '#398d89']

function dino(p) {
  const green = colors[0]
  ball(p, green, -.29, .861, 0, .729, .696, .59)
  ball(p, C.mint, -.27, .84, .337, .524, .551, .273)
  for (const s of [-1, 1]) for (const x of [-.65, .09]) {
    cyl(p, green, x, .325, s*.353, .163, .65)
    ball(p, green, x, .105, s*.374, .218, .11, .194)
  }
  rod(p, green, [-.68, .85, 0], [-.95, 1.88, 0], .315)
  ball(p, green, -1.006, 1.875, 0, .467, .436, .438)
  ball(p, green, -1.35, 1.751, 0, .441, .264, .388)
  for (const s of [-1, 1]) {
    ball(p, C.white, -1.136, 2.029, .363*s, .131)
    ball(p, C.ink, -1.168, 2.034, .46*s, .061)
    ball(p, C.pine, -1.602, 1.946, .132*s, .04)
  }
  for (let i = 0; i<4; i++) cyl(p, C.butter, -.443+i*.203, 1.59-i*.041, 0, .136, .278, .015, 6)
  box(p, C.butter, .963, .72, 0, 1.98, .105, .64).rotation.z = -.714
  for (const s of [-1, 1]) {
    rod(p, C.coral, [.227, 1.47, s*.31], [1.737, .175, s*.31], .088)
    rod(p, C.gold, [-.36, 0, -.83+s*.23], [-.36, 1.32, -.31+s*.23], .046)
  }
  for (let i = 0; i<5; i++) box(p, C.oak, -.34, .187+i*.243, -.958+i*.127, .55, .064, .184)
}

function library(p, corner = false) {
  box(p, C.cream, 0, .886, -.422, 2.72, 1.66, .388)
  for (const s of [-1, 1]) {
    box(p, C.brown, s*.97, .794, .045, .704, 1.535, .679)
    for (let j = 0; j<3; j++) for (let i = 0; i<5; i++) {
      box(p, [C.red, C.blue, C.butter, C.teal][(i+j)%4], s*.97+(i-2)*.116, .291+j*.45, .302, .094, .3+(i%2)*.08, .22)
    }
    cyl(p, C.cream, s*.523, .599, .421, .125, 1.2)
    cyl(p, C.gold, s*.523, .153, .421, .163, .223)
  }
  for (let j = 0; j<12; j++) {
    const a = Math.PI*(j+.5)/12
    box(p, C.cream, .529*Math.cos(a), 1.168+.523*Math.sin(a), .421, .202, .231, .242).rotation.z = a
  }
  if (corner) {
    for (const x of [-.312, .312]) ball(p, C.coral, x, .184, .988, .302, .182, .302)
  }
  for (const s of [-1, 1]) box(p, colors[1], s*.747, 2.047, 0, 1.695, .174, 1.775).rotation.z = -s*.35
  for (const s of [-1, 1]) box(p, C.white, s*.208, 2.068, .92, .418, .438, .066).rotation.z = s*.235
}

function pool(p) {
  cyl(p, C.blue, 0, .172, 0, 1.48, .344, 1.55, 48)
  cyl(p, colors[2], 0, .339, 0, 1.432, .069, 1.432, 48)
  ring(p, C.white, 0, .384, 0, 1.469, .117)
  for (const x of [-1.02, -.779]) {
    rod(p, C.cream, [x, .22, 0], [x, 1.086, 0], .077)
    rod(p, C.navy, [x, 1.13, -.12], [x, 1.545, -.12], .036)
  }
  box(p, C.butter, -.613, 1.126, 0, 1.402, .11, .524)
  ring(p, C.coral, .66, .429, .35, .35, .1)
  for (let i = 0; i<6; i++) ball(p, C.foam, -.71+.276*i, .389, -.663, .112, .019, .037)
  ball(p, C.gold, .655, .641, -.499, .264)
}

function plan(p, result) {
  if (typeof result === 'number') [dino, library, pool][result](p)
  else {
    dino(group(p, -.785, 0, .242, .524))
    library(group(p, .47, 0, -.69, .645), true)
    pool(group(p, .767, 0, .629, .51))
  }
}

function plaza(root) {
  cyl(root, C.brown, 0, -.46, 0, 5.205, .406, 5.456, 84)
  cyl(root, C.sand, 0, -.236, 0, 5.469, .17, 5.477, 84)
  cyl(root, '#dfcfad', 0, -.08, 0, 5.466, .16, 5.387, 84)
  for (const r of [2.32, 4.53, 5.154]) ring(root, C.cream, 0, 0, 0, r, .046)
  for (let i = 0; i<36; i++) {
    const path = group(root)
    path.rotation.y = i*tau/36
    box(path, '#cdb893', 0, .006, 3.431, .023, .012, 2.11, false)
    if (i%3 === 0) {
      box(path, C.cream, 0, .025, 4.853, .67, .05, .378)
      ball(path, C.leaf, .233, .119, 4.853, .246, .204, .173)
      ball(path, C.grass, -.198, .132, 4.865, .264, .244, .211)
      if (i>6 && i<30) tree(path, 0, 4.91, i%2 ? .899 : 1.11, i%2 ? 'oak' : 'bloom')
    }
  }
}

function votingBox(p) {
  box(p, C.blue, 0, .093, 0, 1.696, .188, 1.297)
  box(p, paint('#91bbc5', 'glass'), 0, .741, 0, 1.62, 1.176, 1.181)
  for (const s of [-1, 1]) for (const k of [-1, 1]) box(p, C.cream, s*.78, .757, k*.562, .072, 1.118, .074)
  box(p, C.blue, 0, 1.374, 0, 1.729, .164, 1.294)
  box(p, C.navy, 0, 1.461, 0, .971, .026, .157)
  box(p, C.cream, 0, .745, .608, .617, .637, .057)
  rod(p, C.pine, [-.201, .71, .664], [-.07, .56, .664], .044)
  rod(p, C.pine, [-.07, .56, .664], [.198, .916, .664], .044)
}

function crown(p) {
  const cap = group(p, 0, 1.044, 0)
  cyl(cap, gold, 0, .086, 0, .235, .19, .282)
  for (let i = 0; i<6; i++) {
    const a = i*tau/6
    cyl(cap, gold, .225*Math.sin(a), .235, .225*Math.cos(a), .091, .214, .015, 5)
    ball(cap, glow, .225*Math.sin(a), .344, .225*Math.cos(a), .038)
  }
  ball(cap, C.red, 0, .112, .262, .067)
  return cap
}

function placard(arm, choice) {
  const badge = group(arm, .049, -.336, .081)
  cyl(badge, colors[choice], 0, 0, 0, .188, .074).rotation.x = Math.PI/2
  ring(badge, C.cream, 0, 0, .043, .17, .016).rotation.x = 0
  if (choice === 0) {
    // Dinosaur footprint.
    ball(badge, C.cream, 0, -.032, .041, .072, .067, .022)
    for (const toe of [-1, 0, 1]) ball(badge, C.cream, toe*.074, .071-.028*Math.abs(toe), .044, .03, .046, .021)
  } else if (choice === 1) {
    for (const side of [-1, 1]) box(badge, C.cream, side*.057, 0, .051, .1, .148, .024).rotation.z = .19*side
  } else {
    ring(badge, C.white, 0, 0, .05, .085, .029).rotation.x = 0
  }
  return badge
}

export function decisionStation(root, s) {
  plaza(root)
  const pedestal = group(root)
  pedestal.userData.tap = 'vote'
  cyl(pedestal, C.stone, 0, .152, 0, 2.161, .304, 2.085, 60)
  cyl(pedestal, C.cream, 0, .344, 0, 2.117, .16, 2.098, 60)
  ring(pedestal, gold, 0, .416, 0, 1.979, .037)
  const winner = group(pedestal, 0, .426, 0)
  const podium = group(pedestal, -1.63, .374, .928)
  cyl(podium, C.red, 0, .237, 0, .46, .493, .404)
  cyl(podium, gold, 0, .501, 0, .432, .095)
  const council = group(pedestal, 0, .43, 0)
  cyl(council, C.brown, 0, .281, 0, .391, .562)
  cyl(council, C.oak, 0, .61, 0, 1.2, .162)
  ring(council, gold, 0, .687, 0, 1.155, .04)
  const ballot = group(pedestal, 0, .425, 0)
  votingBox(ballot)
  const bars = colors.map((color, i) => {
    const bar = group(pedestal, 1.148+i*.371, .421, .674)
    cyl(bar, color, 0, .5, 0, .164, 1)
    cyl(bar, glow, 0, 1, 0, .164, .037)
    return bar
  })
  let result
  const crowd = group(root)
  const members = []
  return {
    view: {span: [11.73, 8.08], elevation: .601, yaw: -.105, center: .334},
    sync() {
      result = decide(s.counts, s.mode, s.leader)
      crowd.clear()
      members.length = 0
      winner.clear()
      plan(winner, result.plan)
      const single = s.mode === 'single', reps = s.mode === 'reps'
      podium.visible = single
      council.visible = reps
      result.people.forEach((choice, i) => {
        const color = colors[choice], lead = single && i === s.leader
        const rep = reps ? result.reps.indexOf(i) : -1
        const { person, arms, smile } = citizen(crowd, i, color, 1.25)
        person.userData.tap = 'person'+i
        if (lead) crown(person)
        if (rep >= 0) {
          box(person, C.cream, 0, .29, .184, .077, .41, .052).rotation.z = -.831
          ball(person, gold, .123, .36, .184, .079)
        }
        const badge = placard(arms[1], choice)
        const thought = group(person, 0, lead ? 1.642 : 1.337, 0)
        ball(thought, result.happy[i] ? paint('#46ab6a', 'lit') : single ? C.coral : C.butter, 0, 0, 0, .181)
        for (const side of [-1, 1]) {
          ball(thought, C.navy, side*.064, .037, .163, .018, .032, .018)
          box(thought, C.navy, side*.031, -.053, .169, .072, .018, .024).rotation.z = side*(result.happy[i] ? .47 : -.47)
        }
        const tile = group(crowd)
        box(tile, paint(color, 'lit'), 0, 0, 0, .451, .335, .062)
        box(tile, C.white, 0, 0, .035, .23, .079, .02)
        const talk = ring(crowd, glow, 0, 0, 0, .498, .038)
        members.push({person, arms, badge, smile, thought, tile, lead, rep, talk})
      })
    },
    update(dt, t, age) {
      const vote = s.mode === 'vote', reps = s.mode === 'reps', together = s.mode === 'consensus'
      const reveal = vote ? 2.66 : reps ? 2.15 : together ? 1.456 : .15
      const growth = spring((age-reveal)*1.54)
      winner.visible = growth>0
      winner.position.y = reps ? 1.123 : .438
      winner.scale.setScalar(Math.max(.001, growth*(reps ? .528 : vote ? .846 : .94)))
      winner.position.x = vote ? -.216 : 0
      ballot.visible = vote
      const aside = smooth((age-2.187)/.58)
      ballot.scale.setScalar(1-aside*.547)
      ballot.position.set(-1.326*aside, .425, 1.384*aside)
      bars.forEach((bar, i) => {
        bar.visible = vote
        bar.scale.y = .008+s.counts[i]*.308*smooth((age-.648)/1.67)
        bar.position.x = 1.102+i*.345
      })
      members.forEach(({person, arms, badge, smile, thought, tile, lead, rep, talk}, i) => {
        const a = (i+.5)*tau/12+.27
        const move = smooth(age/(lead ? .46 : 1.18))
        const near = together ? 3.055 : 3.653
        let x = Math.sin(a)*near, z = Math.cos(a)*near, y = .035
        if (lead) { x = -1.63; z = .928; y = .927 }
        if (rep >= 0) {
          const turn = rep*tau/3+Math.PI
          x = Math.sin(turn)*1.685
          z = Math.cos(turn)*1.685
          y = .446
        }
        const happy = result.happy[i]
        const jump = age>reveal && !happy ? .171 : .064
        person.position.set(3.72*Math.sin(a)*(1-move)+x*move,
          y*move+jump*Math.abs(Math.sin(t*3+i))+.54*Math.sin(move*Math.PI), 3.72*Math.cos(a)*(1-move)+z*move)
        person.rotation.y = -.64*Math.sin(a)
        const f = (age-.105*i-.318)/.956
        const lift = vote ? smooth(age*3)*(1-smooth(f-.39)) :
          together ? .75+.115*Math.sin(t*3+i) : lead || rep >= 0 ? .659 : 0
        arms[0].rotation.z = -.39-lift*2.28
        arms[1].rotation.z = .73+lift*2.046
        badge.rotation.z = -arms[1].rotation.z
        smile.rotation.z = age >= reveal && !happy ? Math.PI : 0
        thought.visible = age >= reveal
        thought.position.y = (lead ? 1.665 : 1.358)+.055*Math.sin(t*2+i)
        tile.visible = vote && f >= 0
        const u = clamp(f)
        tile.position.set(person.position.x*(1-u)+ballot.position.x*u,
          1.06+.774*u+8.3*u*(1-u)-smooth((f-1)*4)*(.92-.036*i)-aside*.391,
          person.position.z*(1-u)+ballot.position.z*u)
        tile.rotation.set(u*Math.PI/2, 0, i*.313*(1-u)+i*.061)
        tile.scale.setScalar(1-aside*.54)
        talk.visible = rep >= 0 && Math.floor(t*1.56)%3 === rep
        talk.position.set(person.position.x, person.position.y+1.488, person.position.z)
        talk.scale.setScalar(.711+.163*Math.sin(t*9))
      })
    },
  }
}
