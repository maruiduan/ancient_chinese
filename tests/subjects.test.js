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

test('48 interactive exhibits have bilingual copy, safe lab labels and controls', async () => {
  const { HALLS } = await catalogue
  const all = await exhibits
  assert.deepEqual(HALLS.map(h => h.id), ['physics', 'chemistry'])
  assert.equal(new Set(all.map(x => x.id)).size, 48)
  for (const hall of HALLS) {
    assert.equal(hall.available, true)
    assert.equal(hall.exhibits.length, hall.id === 'physics' ? 30 : 18)
    assert.deepEqual(hall.rooms.map(room => hall.exhibits.filter(x => x.room === room.id).length),
      hall.id === 'physics' ? [7,6,3,5,6,3] : [3,3,3,2,3,2,2])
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
  assert.equal(linked.length, 16)
  for (const { historyLink } of linked) assert.ok(Object.hasOwn(CARD_MAP, historyLink.id), historyLink.id)
})

test('Science Halls uses local modules and styles under a strict CSP', () => {
  const dir = path.join(www, 'subjects')
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  assert.match(page, /script-src 'self' 'sha256-wwWbWCnBG2hOgAdmqloXLlsUMvbjubi7EebO72NN99U=' 'wasm-unsafe-eval';/)
  assert.doesNotMatch(page, /<script(?![^>]+(?:src=|type="importmap"))|<style\b|\s(?:style|on\w+)=|unsafe-inline/i)
  for (const file of ['index.html', 'app.js', 'style.css', 'scenes/physics-scenes.js', 'data/physics.js']) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8')
    assert.doesNotMatch(source, /https?:\/\/|<style\b|\sstyle=["']/i, file)
  }
})

async function loadPhysics(id) {
  const { GLTFLoader } = await import('../www/shared/three/addons/loaders/GLTFLoader.js')
  const { MeshoptDecoder } = await import('../www/shared/three/addons/libs/meshopt_decoder.module.js')
  const { physicsScene } = await import('../www/subjects/scenes/physics-scenes.js')
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const data = fs.readFileSync(path.join(models, id + '.glb'))
  const { scene } = await loader.parseAsync(Uint8Array.from(data).buffer, '')
  const { controls } = (await exhibits).find(e => e.id === id)
  const state = Object.fromEntries(controls.map(c => [c.key, c.value]))
  const changes = []
  const sim = physicsScene(id, scene, state, key => changes.push(key))
  let frame = 0
  function advance(frames) {
    for (let i = 0; i < frames; i++) sim.update(1/60, ++frame/60, state)
  }
  return { state, changes, advance, action: sim.action, node: name => scene.getObjectByName(name) }
}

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
