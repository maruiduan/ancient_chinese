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

test('Six interactive exhibits have bilingual copy, safe lab labels and controls', async () => {
  const { HALLS } = await catalogue
  const all = await exhibits
  assert.deepEqual(HALLS.map(h => h.id), ['physics', 'chemistry'])
  assert.equal(new Set(all.map(x => x.id)).size, 6)
  assert.deepEqual(all.map(e=>e.id), ['prism_rainbow','marble_coaster','pulley_hoist','buoyancy_tank','chem_lab','flame_colors'])
  for (const hall of HALLS) {
    assert.equal(hall.available, true)
    assert.equal(hall.exhibits.length, hall.id === 'physics' ? 4 : 2)
    assert.deepEqual(hall.rooms.map(room => hall.exhibits.filter(x => x.room === room.id).length),
      hall.id === 'physics' ? [1,3] : [2])
  }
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
      if(c.activeLabel) copy.push(c.activeLabel)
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
    assert.ok(file.length < 1500000, id)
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
    assert.match(model.asset.generator, /Blender/, id)
    assert.equal(file.readUInt32LE(end) + end + 8, file.length)
  }
})

test('exhibit links lead to existing history entries', async () => {
  const { CARD_MAP } = await import('../www/history/data/index.js')
  const linked = (await exhibits).filter(x => x.historyLink)
  assert.equal(linked.length, 1)
  for (const { historyLink } of linked) assert.ok(Object.hasOwn(CARD_MAP, historyLink.id), historyLink.id)
})

test('Science Halls uses local modules and styles under a strict CSP', () => {
  const dir = path.join(www, 'subjects')
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  assert.match(page, /script-src 'self' 'sha256-wwWbWCnBG2hOgAdmqloXLlsUMvbjubi7EebO72NN99U=' 'wasm-unsafe-eval';/)
  assert.doesNotMatch(page, /<script(?![^>]+(?:src=|type="importmap"))|<style\b|\s(?:style|on\w+)=|unsafe-inline/i)
  for (const file of ['index.html', 'app.js', 'style.css', 'scenes/physics-scenes.js', 'data/physics.js', 'scenes/chemistry-scenes.js', 'data/chemistry.js',
    'scenes/pulley.js', 'scenes/tank.js', 'scenes/flame.js']) {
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
  const sim = await create(id, scene, state, key => changes.push(key))
  let elapsed = 0
  function advance(frames, dt = 1/60) {
    for (let i = 0; i < frames; i++) {
      elapsed += dt
      sim.update(dt, elapsed, state)
    }
  }
  return { sim, state, changes, advance, action: sim.action, node: name => scene.getObjectByName(name) }
}

test('same work lifts the crate in either mode', async () => {
  const {sim,node,advance,action}=await loadPhysics('pulley_hoist')
  const crate=node('CargoCrate'), handle=node('PullHandle')
  const start=crate.position.y, top=handle.position.y
  action('pull')
  advance(60)
  const lift=crate.position.y-start
  assert.ok(lift>0)
  assert.match(sim.hud.text,/10 N.*1.00 m.*1.00 m/)
  assert.equal(node('MovablePulley').visible,false)
  action('double')
  action('pull')
  advance(60)
  assert.match(sim.hud.text,/5 N.*1.00 m.*0.50 m/)
  assert.equal(node('MovablePulley').visible,true)
  assert.ok(Math.abs(crate.position.y-start-lift/2)<1e-6)
  action('pull')
  advance(60)
  assert.ok(Math.abs(top-handle.position.y-2*lift)<1e-6)
  assert.ok(Math.abs(crate.position.y-start-lift)<1e-6)
  assert.ok(node('FP_Wheel').rotation.z<0 && node('MP_Wheel').rotation.z>0)
})

test('buoyancy, floor contact, salt and reshaping clay change actual positions',async()=>{
  const {sim,node,advance,action}=await loadPhysics('buoyancy_tank')
  for(const key of ['cork','wood','apple','ice','clay','nut']) action(key)
  advance(15)
  const ice=node('Obj_ice'), clay=node('Obj_clay')
  assert.ok(ice.position.y>1.2)
  advance(300)
  assert.ok(Math.abs(clay.position.y-.22)<.002)
  assert.ok(Math.abs(node('Obj_nut').position.y-.14)<.002)
  assert.ok(node('Obj_cork').position.y>node('Obj_wood').position.y)
  assert.ok(node('Obj_apple').position.y>1 && ice.position.y>1)
  const fresh=ice.position.y
  action('salt')
  advance(300)
  assert.ok(ice.position.y>fresh+.03)
  action('boat')
  advance(300)
  assert.ok(clay.position.y>1.1 && node('ClayBoat').visible && !node('ClayBall').visible)
  assert.match(sim.hud.text,/1.25.*浮/)
  action('boat')
  advance(300)
  assert.ok(Math.abs(clay.position.y-.22)<.002)
})

test('all six samples reach the burner and the candle relights when uncovered',async()=>{
  const {sim,node,advance,action}=await loadChemistry('flame_colors')
  const burner=node('BunsenBurner').getObjectByProperty('type','PointLight')
  for(const [key,name,color] of [
    ['Na','钠',0xffbe0b],['Cu','铜',0x10b981],['K','钾',0xc084fc],
    ['Sr','锶',0xf43f5e],['Ba','钡',0xa3e635],['Li','锂',0xec4899]
  ]) {
    action(key)
    advance(25)
    assert.match(sim.hud.text,/已蘸/)
    advance(60)
    assert.equal(burner.color.getHex(),color)
    assert.ok(sim.hud.text.includes(name) && sim.hud.text.includes('烟花'))
  }
  const light=node('CandleStation').getObjectByProperty('type','PointLight')
  action('cover')
  advance(90)
  assert.ok(light.intensity>0)
  advance(165)
  assert.equal(light.intensity,0)
  assert.ok(node('RisingWater').scale.y>.18)
  action('cover')
  advance(40)
  assert.ok(light.intensity>0 && !node('RisingWater').visible)
})

test('updated models and menu thumbnails use matching cache revisions', async () => {
  const {exhibitAsset} = await import('../www/subjects/assets.js')
  for (const {id} of await exhibits) {
    const model = new URL(exhibitAsset(id))
    assert.ok(model.searchParams.get('v'))
    assert.equal(new URL(exhibitAsset(id,true)).search,model.search)
  }
  assert.equal(new URL(exhibitAsset('gyroscope')).search,'')
})

test('all reactions are bilingual, symmetric, safe to identify and conserve depicted atoms', async () => {
  const {substances,reactions,findReaction,quiet,cpk}=await import('../www/subjects/data/reactions.js')
  const ids=new Set(substances.map(s=>s.id))
  assert.equal(ids.size,14)
  for (const s of substances) {
    assert.ok(s.name.zh && s.name.en && s.formula && s.color, s.id)
    assert.equal(typeof s.labOnly, 'boolean', s.id)
  }
  for (const id of ['cuso4','agno3','limewater','h2o2','iodine']) {
    assert.equal(substances.find(s => s.id === id).labOnly, true, id)
  }
  assert.ok(reactions.length >= 16)
  for (const r of reactions) {
    const [a, b] = r.pair
    assert.ok(ids.has(a) && ids.has(b) && a !== b, r.id)
    assert.equal(findReaction(a, b), r, r.id)
    assert.equal(findReaction(b, a), r, r.id)
    for (const f of [r.title, r.kidSummary, r.wordEquation, r.realLife, r.molecules.caption]) {
      assert.ok(f.zh.trim() && f.en.trim(), r.id)
    }
    assert.ok(r.chemEquation.trim(), r.id)
    const sides = Object.values(r.molecules).filter(v => v && Array.isArray(v.atoms))
    assert.equal(sides.length, 2, r.id)
    assert.deepEqual(sides[0].atoms.map(x => x.element), sides[1].atoms.map(x => x.element), r.id)
    for (const atom of sides[0].atoms) assert.ok(atom.element in cpk, atom.element)
  }
  assert.equal(findReaction('vinegar', 'starch'), quiet)
  assert.ok(quiet.title.zh && quiet.title.en && quiet.kidSummary.zh && quiet.kidSummary.en)
})
