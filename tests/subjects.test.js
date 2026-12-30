'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const www = path.resolve(__dirname, '../www')
const models = path.join(www, 'subjects/assets/models')
const catalogue = import('../www/subjects/data/halls.js')
const exhibits = catalogue.then(({ HALLS }) => HALLS.flatMap(h => h.exhibits))

test('Science Halls follows River of Time on the homepage', () => {
  const page = fs.readFileSync(path.join(www, 'index.html'), 'utf8')
  assert.match(page, /href="\/history\/index.html"[^]*?<\/a>\s*<a class="card live" href="\/subjects\/index.html">/)
})

test('70 interactive exhibits have bilingual copy, safe lab labels and controls', async () => {
  const { HALLS } = await catalogue
  const all = await exhibits
  assert.deepEqual(HALLS.map(h => h.id), ['physics', 'chemistry'])
  assert.equal(new Set(all.map(x => x.id)).size, 70)
  for (const hall of HALLS) {
    assert.equal(hall.available, true)
    assert.equal(hall.exhibits.length, hall.id === 'physics' ? 40 : 30)
    assert.deepEqual(hall.rooms.map(room => hall.exhibits.filter(x => x.room === room.id).length),
      hall.id === 'physics' ? [9,9,6,6,7,3] : [5,4,4,3,3,6,5])
  }
  const cola = all.find(x => x.id === 'coke_mentos')
  assert.match(cola.answer.zh, /物理成核.*不是化学反应/)
  assert.match(cola.answer.en, /physical nucleation.*not a chemical reaction/i)
  for (const exhibit of all) {
    const { id, name, question, tryPrompt, answer, parentNote, homeLab, controls } = exhibit
    assert.equal(typeof homeLab.adultNeeded, 'boolean', id)
    assert.ok(Array.isArray(controls) && controls.length, id)
    assert.equal(new Set(controls.map(c => c.key)).size, controls.length)
    const copy = [name, question, tryPrompt, answer, parentNote, homeLab.title, homeLab.steps]
    if (HALLS[1].exhibits.includes(exhibit)) copy.push(exhibit.tagline)
    if (exhibit.historyLink?.zh || exhibit.historyLink?.en) copy.push(exhibit.historyLink)
    for (const c of controls) {
      assert.ok(c.key.trim() && ['range', 'toggle', 'button', 'select'].includes(c.type), id)
      if (c.type === 'range') assert.ok(c.min < c.max && c.min <= c.value && c.value <= c.max, id)
      if (c.type === 'toggle') assert.equal(typeof c.value, 'boolean')
      if (c.type === 'select') {
        assert.ok(Object.hasOwn(c.options, c.value))
        copy.push(...Object.values(c.options))
      }
      copy.push(c.label)
    }
    for (const field of copy) {
      assert.match(field.zh, /\p{Script=Han}/u, id)
      assert.match(field.en, /[a-z]/i, id)
      assert.doesNotMatch(field.en, /\p{Script=Han}/u, id)
    }
  }
})

test('every exhibit GLB is a compact binary glTF 2 model', async () => {
  for (const { id } of await exhibits) {
    const preview = fs.readFileSync(path.join(models, '../previews', id + '.webp'))
    assert.equal(preview.toString('ascii', 0, 4), 'RIFF', id)
    assert.equal(preview.readUInt32LE(4) + 8, preview.length, id)
    assert.equal(preview.toString('ascii', 8, 12), 'WEBP', id)
    assert.match(preview.toString('ascii', 12, 16), /^VP8[ LX]$/, id)
    const file = fs.readFileSync(path.join(models, id + '.glb'))
    assert.ok(file.length < 600000, id)
    assert.equal(file.toString('ascii', 0, 4), 'glTF')
    assert.equal(file.readUInt32LE(4), 2)
    assert.equal(file.readUInt32LE(8), file.length)
    assert.equal(file.toString('ascii', 16, 20), 'JSON')
    const end = 20 + file.readUInt32LE(12)
    const model = JSON.parse(file.toString('utf8', 20, end))
    for (const asset of [...model.buffers, ...(model.images || [])]) {
      assert.ok(!asset.uri || asset.uri.startsWith('data:'), id)
    }
    assert.ok(model.meshes.length && model.scenes[model.scene].nodes.length, id)
    assert.ok(model.extensionsUsed.includes('EXT_meshopt_compression'), id)
    assert.equal(file.readUInt32LE(end) + end + 8, file.length)
  }
})

test('exhibit links lead to existing history entries', async () => {
  const { CARD_MAP } = await import('../www/history/data/index.js')
  const linked = (await exhibits).filter(x => x.historyLink)
  assert.equal(linked.length, 22)
  for (const { historyLink } of linked) assert.ok(Object.hasOwn(CARD_MAP, historyLink.id), historyLink.id)
})

test('Science Halls uses local modules and styles under a strict CSP', () => {
  const dir = path.join(www, 'subjects')
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  assert.match(page, /script-src 'self' 'sha256-wwWbWCnBG2hOgAdmqloXLlsUMvbjubi7EebO72NN99U=' 'wasm-unsafe-eval';/)
  assert.doesNotMatch(page, /<script(?![^>]+(?:src=|type="importmap"))|<style\b|\s(?:style|on\w+)=|unsafe-inline/i)
  for (const file of ['index.html', 'app.js', 'style.css', 'scenes/physics-scenes.js', 'data/physics.js', 'scenes/chemistry-scenes.js', 'data/chemistry.js']) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8')
    assert.doesNotMatch(source, /https?:\/\/|<style\b|\sstyle=["']/i, file)
  }
})

const loadPhysics = id => loadScene(id, 'physics')
const loadChemistry = id => loadScene(id, 'chemistry')

async function loadScene(id, hall) {
  const { GLTFLoader } = await import('../www/shared/three/addons/loaders/GLTFLoader.js')
  const { MeshoptDecoder } = await import('../www/shared/three/addons/libs/meshopt_decoder.module.js')
  const create = hall === 'physics' ? (await import('../www/subjects/scenes/physics-scenes.js')).physicsScene
    : (await import('../www/subjects/scenes/chemistry-scenes.js')).chemistryScene
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  // Node has no browser image decoder. Keep the actual meshes and transforms.
  loader.register(() => ({ name:'EXT_texture_webp', loadTexture:() => Promise.resolve(null) }))
  const data = fs.readFileSync(path.join(models, id + '.glb'))
  const { scene } = await loader.parseAsync(Uint8Array.from(data).buffer, '')
  const { controls } = (await exhibits).find(e => e.id === id)
  const state = Object.fromEntries(controls.map(c => [c.key, c.value]))
  const changes = []
  const sim = create(id, scene, state, key => changes.push(key))
  let elapsed = 0
  function advance(frames, dt = 1/60) {
    for (let i = 0; i < frames; i++) {
      elapsed += dt
      sim.update(dt, elapsed, state)
    }
  }
  return { state, changes, advance, action: sim.action, node: name => scene.getObjectByName(name) }
}

test('a fast pull leaves the dishes upright and a slow pull drags them until reset', async () => {
  const { state, node, action, advance } = await loadPhysics('inertia_tablecloth')
  const cup = node('Teacup'), cloth = node('TableCloth')
  const initial = cup.getWorldPosition(cup.position.clone())
  for (const speed of [65,64]) {
    state.pullSpeed = speed
    action('pull')
    advance(60)
    assert.ok(cloth.position.x < -1)
    const position = cup.getWorldPosition(initial.clone())
    const rotation = cup.getWorldQuaternion(cup.quaternion.clone())
    if (speed === 65) {
      assert.ok(Math.abs(position.x-initial.x) < .02)
      assert.ok(Math.abs(rotation.z) < .001)
    } else {
      assert.ok(position.x < initial.x-.5)
      assert.ok(Math.abs(rotation.z) > .2)
    }
  }
  advance(90)
  assert.ok(cup.getWorldPosition(initial.clone()).distanceTo(initial) < 1e-6)
  assert.ok(Math.abs(cloth.position.x+.05) < 1e-6)
})

test('generator handles an early animation timestamp and stops when cranking stops', async () => {
  const { state, node, advance } = await loadPhysics('hand_generator')
  // The first RAF timestamp can precede the initial performance.now() render.
  advance(1,-.005)
  advance(10)
  const bulb = node('LightBulb'), knob = node('CrankKnob')
  const position = () => knob.getWorldPosition(knob.position.clone())
  const moving = position()
  assert.ok(bulb.material.emissiveIntensity > 0)
  advance(10)
  const stopped = position()
  assert.ok(moving.distanceTo(stopped) > .1)
  state.crankSpeed = 0
  advance(10)
  assert.equal(bulb.material.emissiveIntensity,0)
  assert.ok(position().distanceTo(stopped) < 1e-6)
})

test('siphon drops reverse at equal head and stop with an empty tube or level water', async () => {
  const { state, node, advance } = await loadPhysics('siphon_water')
  const drops = node('FlowDrops')
  // Follow a drop on the horizontal section of the tube.
  const matrix = drops.matrix.clone()
  const x = () => {
    drops.getMatrixAt(6,matrix)
    return matrix.elements[12]
  }
  for (const [lowerHeight,primed,direction] of [[20,true,1],[80,true,0],[100,true,-1],[20,false,0]]) {
    Object.assign(state,{lowerHeight,primed})
    advance(1)
    assert.equal(drops.visible, direction !== 0)
    const start = x()
    advance(2)
    assert.equal(Math.sign(x()-start),direction)
  }
})

test('soap changes the slider on contact and the coin sinks below the water', async () => {
  const { state, changes, advance, action, node } = await loadPhysics('surface_tension_coin')
  action('addSoap')
  advance(8)
  assert.equal(state.tension, 85)
  assert.ok(node('Coin').position.y > .82)
  advance(100)
  assert.equal(state.tension, 10)
  assert.deepEqual(changes, ['tension'])
  assert.ok(node('Coin').position.y < .15)
  state.tension = 45
  advance(100)
  assert.ok(node('Coin').position.y > .82)
})

test('loading the ship increases displacement and a dropped ball settles on the floor', async () => {
  const { state, advance, action, node } = await loadPhysics('ship_buoyancy')
  advance(60)
  const before = node('WaterVol').position.y
  const height = node('SteelShip').position.y
  assert.equal(node('Cargo_2').visible, false)
  state.cargo = 3
  action('dropBall')
  assert.ok(node('SteelBall').position.y > 1.5)
  advance(150)
  assert.ok(node('SteelBall').position.y < .4)
  assert.ok(node('WaterVol').position.y > before)
  assert.ok(node('SteelShip').position.y < height)
  assert.equal(node('Cargo_3').visible, true)
})

test('pendulum period depends on length and is independent of bob weight', async () => {
  const { state, advance, node } = await loadPhysics('pendulum_clock')
  state.bobWeight = 3
  advance(60)
  assert.ok(Math.abs(node('PendVar').rotation.z - node('PendRef').rotation.z) < 1e-8)
  state.length = 64
  advance(96)
  assert.ok(Math.abs(node('PendVar').rotation.z + .136) < 1e-8)
  assert.ok(Math.abs(node('PendRef').rotation.z - node('PendVar').rotation.z) > .05)
})

test('gear rotation has a signed 2:1 ratio and reverses with the crate', async () => {
  const { state, advance, node } = await loadPhysics('gear_pulley')
  const drive = node('DriveGear'), driven = node('DrivenGear'), crate = node('CrateGroup')
  advance(1)
  const start = [drive.rotation.z, driven.rotation.z, crate.position.y]
  advance(60)
  assert.ok(crate.position.y > start[2])
  assert.ok(Math.abs(drive.rotation.z - start[0] + 2 * (driven.rotation.z - start[1])) < 1e-8)
  state.direction = 'lower'
  advance(60)
  assert.ok(Math.abs(crate.position.y - start[2]) < 1e-8)
})

test('metal melts ice faster and rewinding restores both cubes', async () => {
  const { state, advance, node } = await loadPhysics('heat_conduction')
  advance(1)
  assert.ok(node('IceMetal').scale.y < node('IceWood').scale.y)
  assert.ok(node('PuddleMetal').scale.x > node('PuddleWood').scale.x)
  state.elapsed = 100
  advance(1)
  assert.equal(node('IceMetal').visible, false)
  assert.equal(node('IceWood').visible, true)
  state.elapsed = 0
  advance(1)
  assert.equal(node('IceMetal').scale.y, node('IceWood').scale.y)
  assert.equal(node('PuddleMetal').visible, false)
})

test('each method puts out the flame and lemon protects only the right apple', async () => {
  const fire = await loadChemistry('fire_extinguisher')
  for (const method of ['co2','water','fuel']) {
    fire.state.method = method
    fire.state.spray = 0
    fire.advance(60)
    assert.ok(fire.node('FlameOuter').visible)
    fire.state.spray = 100
    fire.advance(60)
    assert.equal(fire.node('FlameOuter').visible, false)
    assert.equal(fire.node('Lever').rotation.z > 0, method !== 'fuel')
  }
  const { state, node, advance } = await loadChemistry('apple_browning')
  state.minutes = 60
  advance(60)
  assert.equal(node('AppleLeftFlesh').material.color.getHex(), 0x8f5928)
  assert.equal(node('AppleRightFlesh').material.color.getHex(), 0xf7edd0)
  state.lemon = false
  advance(60)
  assert.equal(node('AppleRightFlesh').material.color.getHex(), 0x8f5928)
})

test('yeast inflates the balloon in warm water with sugar', async () => {
  const { state, node, advance } = await loadChemistry('yeast_balloon')
  advance(120)
  const full = node('Balloon').scale.y
  for (const [warmth,sugar] of [[5,60],[60,60],[35,0]]) {
    Object.assign(state,{warmth,sugar})
    advance(120)
    const balloon = node('Balloon')
    assert.ok(balloon.scale.y < full/2)
    assert.ok(Math.abs(balloon.position.y-balloon.scale.y-node('BalloonNeck').position.y) < .025)
  }
})

test('firefly needs oxygen and the spark burst ends after 2.2 seconds', async () => {
  const fly = await loadChemistry('firefly_glow')
  fly.advance(30)
  assert.ok(fly.node('Lantern').material.emissiveIntensity > 0)
  fly.state.oxygen = 0
  fly.advance(60)
  assert.equal(fly.node('Lantern').material.emissiveIntensity, 0)
  const powder = await loadChemistry('black_powder')
  powder.action('spark')
  powder.advance(10)
  assert.ok(powder.node('SparkOrb').visible)
  powder.advance(123)
  assert.equal(powder.node('SparkOrb').visible, false)
})

test('water rises while the balance settles level and both predictions fit their slots', async () => {
  const jar = await loadChemistry('lavoisier_oxygen')
  const surface = () => jar.node('WaterLevel').position.y + jar.node('WaterLevel').scale.y/6
  const before = surface()
  jar.state.heat = 100
  jar.advance(100)
  assert.ok(Math.abs(surface()-before-.172) < .001)
  assert.ok(jar.node('ScaleBeam').rotation.z === 0)
  const { state, node, advance } = await loadChemistry('mendeleev_table')
  for (const [element,tile,slot] of [['ga','Pred_Ga','Slot_1_2'],['ge','Pred_Ge','Slot_2_4']]) {
    Object.assign(state,{element,snap:100})
    advance(60)
    assert.ok(node(tile).visible)
    assert.ok(node(tile).position.distanceTo(node(slot).position) < 1e-6)
  }
})

test('hot water speeds dissolution and each object settles at its density boundary', async () => {
  const sugar = await loadChemistry('sugar_dissolve')
  Object.assign(sugar.state,{stir:100,temp:10})
  sugar.advance(60)
  assert.ok(sugar.node('SugarCube').visible)
  sugar.state.temp = 80
  sugar.advance(60)
  assert.equal(sugar.node('SugarCube').visible, false)
  const tower = await loadChemistry('density_rainbow')
  for (const [object,height] of [['grape',.69],['lego',.97],['bolt',.25],['cork',1.57]]) {
    tower.state.object = object
    tower.advance(140)
    assert.equal(tower.node('DropObject').position.y, height)
    if (object === 'bolt') {
      const { Box3 } = await import('../www/shared/three/three.module.js')
      const nut = tower.node('Nut')
      nut.updateWorldMatrix(true, true)
      const bottom = new Box3().setFromObject(nut, true).min.y
      assert.ok(Math.abs(bottom - .135) < .001, `Nut bottom ${bottom} should touch the inner floor`)
    }
  }
})

test('series cells brighten the LED and sugar production needs both light and water', async () => {
  const battery = await loadChemistry('lemon_battery')
  let previous = 0
  for (let i = 1; i <= 4; i++) {
    battery.state.lemons = i
    battery.advance(60)
    const brightness = battery.node('LEDBulb').material.emissiveIntensity
    assert.ok(brightness > previous)
    assert.equal(battery.node('Lemon_4').visible,i === 4)
    previous = brightness
  }
  const { state, node, advance } = await loadChemistry('photosynthesis_leaf')
  for (const [sunlight,water] of [[70,true],[70,false],[10,true]]) {
    Object.assign(state,{sunlight,water})
    advance(120)
    assert.equal(node('SugarOutput').visible,water && sunlight > 10)
  }
})

test('only emulsified oil stays dispersed after shaking stops', async () => {
  const { state, node, advance } = await loadChemistry('oil_water_emulsion')
  for (const emulsifier of [false,true]) {
    Object.assign(state,{emulsifier,shake:100})
    advance(90)
    assert.equal(node('OilLayer').visible,false)
    state.shake = 0
    advance(300)
    assert.equal(node('OilLayer').visible,!emulsifier)
  }
})

test('the cradle transfers the selected number of balls to the opposite side', async () => {
  const {state,action,advance,node} = await loadPhysics('newtons_cradle')
  const pivots = [1,2,3,4,5].map(i=>node('BallPivot_'+i))
  const raised = () => pivots.filter(p=>Math.abs(p.rotation.z)>.1)
  for (let count=1;count<=3;count++) {
    state.ballsCount=count
    action('release')
    advance(1)
    assert.deepEqual(raised(),pivots.slice(0,count))
    advance(40)
    assert.deepEqual(raised(),pivots.slice(-count))
  }
})

test('the eye focuses before or behind the retina until corrected', async () => {
  const {state,advance,node} = await loadPhysics('eye_lens_focus')
  const retina=node('Retina').position
  for (const [vision,side] of [['normal',0],['near',-1],['far',1]]) {
    for (const glasses of [false,true]) {
      Object.assign(state,{vision,glasses})
      advance(1)
      assert.equal(node('GlassesLens').visible,glasses)
      const shapes = ['Diverging','Plano','Converging']
      assert.deepEqual(shapes.filter(name=>node(name).visible),[shapes[side+1]])
      const focus=node('FocalDot').position
      assert.equal(Math.sign(focus.x-retina.x),glasses ? 0 : side)
      assert.equal(focus.y,retina.y)
    }
  }
})

test('updated models and menu thumbnails use matching cache revisions', async () => {
  const {exhibitAsset} = await import('../www/subjects/assets.js')
  for (const id of ['newtons_cradle','eye_lens_focus','density_rainbow','lemon_battery']) {
    const model = new URL(exhibitAsset(id))
    assert.ok(model.searchParams.get('v'))
    assert.equal(new URL(exhibitAsset(id,true)).search,model.search)
  }
  assert.equal(new URL(exhibitAsset('gyroscope')).search,'')
})
