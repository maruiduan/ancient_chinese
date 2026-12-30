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

test('Eight interactive exhibits have bilingual copy, safe lab labels and controls', async () => {
  const { HALLS } = await catalogue
  const all = await exhibits
  assert.deepEqual(HALLS.map(h => h.id), ['physics', 'chemistry'])
  assert.equal(new Set(all.map(x => x.id)).size, 8)
  assert.deepEqual(all.map(e=>e.id), ['prism_rainbow','marble_coaster','lever_balance','circuit_board','pulley_hoist','buoyancy_tank','chem_lab','flame_colors'])
  for (const hall of HALLS) {
    assert.equal(hall.available, true)
    assert.equal(hall.exhibits.length, hall.id === 'physics' ? 6 : 2)
    assert.deepEqual(hall.rooms.map(room => hall.exhibits.filter(x => x.room === room.id).length),
      hall.id === 'physics' ? [1,4,1] : [2])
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
    'scenes/lever.js', 'scenes/circuit.js', 'scenes/labels.js', 'scenes/pulley.js', 'scenes/tank.js', 'scenes/flame.js']) {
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
  const { Vector3 }=await import('../www/shared/three/three.module.js')
  for(const part of ['FP_Wheel','MP_Wheel','FP_Groove','MP_Groove']) {
    const axle=new Vector3(0,1,0).applyQuaternion(node(part).quaternion)
    assert.ok(axle.z>.999,part+' stays in the rope plane')
  }
  const [min,max]=sim.polarRange
  assert.ok(min>=.35 && max<Math.PI/2 && min<max)
})

test('pulley badges follow the handle and crate in both languages and modes', async t=>{
  const {setLang,getLang}=await import('../www/subjects/i18n.js')
  const original=getLang()
  t.after(()=>{delete globalThis.document; setLang(original)})
  globalThis.document={documentElement:{},createElement:()=>({
    getContext(){return {beginPath(){},roundRect(){},fill(){},fillText:text=>{this.text=text}}}
  })}
  setLang('zh')
  const {node,advance,action}=await loadPhysics('pulley_hoist')
  const badge=name=>node(name).children.find(o=>o.isSprite).material.map.image.text
  const read=()=>[badge('PullHandle'),badge('CargoCrate')]
  assert.deepEqual(read(),['拉力 10 N','箱重 10 N'])
  action('double')
  assert.deepEqual(read(),['拉力 5 N','箱重 10 N'])
  setLang('en')
  advance(1)
  assert.deepEqual(read(),['Pull 5 N','Load 10 N'])
  action('fixed')
  assert.deepEqual(read(),['Pull 10 N','Load 10 N'])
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
  assert.equal(substances.length,18)
  assert.equal(ids.size,18)
  for (const s of substances) {
    assert.ok(s.name.zh && s.name.en && s.formula && s.color, s.id)
    assert.equal(typeof s.labOnly, 'boolean', s.id)
  }
  for (const id of ['cuso4','agno3','limewater','h2o2','iodine','magnesium']) {
    assert.equal(substances.find(s => s.id === id).labOnly, true, id)
  }
  assert.equal(reactions.length,24)
  assert.equal(new Set(reactions.map(r=>r.id)).size,24)
  const colours=['vinegar','lemon','soap','baking_soda','limewater','co2_breath']
    .map(id=>findReaction('cabbage',id))
  assert.deepEqual(colours.map(r=>r.subtitle.en),
    ['Ruby red','Rose pink','Emerald green','Teal blue','Leaf green','Violet'])
  const malachite=findReaction('baking_soda','cuso4')
  assert.equal(malachite.title.en,'Green copper snow & fizz')
  assert.deepEqual(malachite.molecules.products.atoms.filter(a=>a.element==='Cu').map(a=>a.label),
    ['Cu²⁺','Cu²⁺'])
  assert.equal(findReaction('copper_wire','vinegar').title.en,'Green copper coat')
  const rust=findReaction('iron_nail','salt_water')
  assert.equal(rust.chemEquation,'4Fe + 3O₂ + 2H₂O → 4FeOOH')
  assert.equal(rust.chemEquation,rust.molecules.species)
  assert.equal(new Set(colours.map(r=>r.vfx.color)).size,6)
  assert.ok(colours.every(r=>r.id==='cabbage_ph' && r.title.en==='Red-cabbage pH rainbow'))
  assert.equal(reactions.filter(r=>r.pair.includes('cabbage')).length,1)
  for(const key of ['iodine+lemon','baking_soda+cuso4','iron_nail+agno3','copper_wire+vinegar','magnesium+agno3']) {
    assert.ok(reactions.includes(findReaction(...key.split('+'))),key)
  }
  for (const r of new Set([...reactions,...colours])) {
    assert.equal(r.pair.length,2)
    assert.match(r.vfx.color,/^#[0-9a-f]{6}$/i)
    assert.ok(Object.keys(r.vfx).length>1)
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
    for(const {atoms,bonds} of sides) {
      assert.ok(atoms.length>=6 && atoms.length<=24,r.pair.join('+'))
      assert.ok(atoms.some(atom=>atom.label))
      for(const {position} of atoms) {
        assert.ok([2,3].includes(position.length) && position.every(Number.isFinite))
      }
      for(const [i,j,order=1] of bonds) {
        assert.ok(i!==j && [i,j].every(k=>Number.isInteger(k) && atoms[k]))
        assert.ok([.5,1,2].includes(order))
      }
    }
    for (const atom of sides[0].atoms) assert.ok(atom.element in cpk, atom.element)
  }
  assert.equal(findReaction('vinegar', 'starch'), quiet)
  assert.ok(quiet.title.zh && quiet.title.en && quiet.kidSummary.zh && quiet.kidSummary.en)
})

test('CPK swatches separate every pair of elements shown together',async()=>{
  const {cpk,reactions,substances}=await import('../www/subjects/data/reactions.js')
  assert.deepEqual([cpk.Fe,cpk.Cu,cpk.Ag],[0x7d92ab,0xd96a36,0xdce5f0])
  for(const r of reactions) {
    const symbols=new Set(r.molecules.reactants.atoms.map(a=>a.element))
    // Include spectator ions that appear only on the reagent labels.
    for(const id of r.pair) {
      const {formula}=substances.find(s=>s.id===id)
      for(const symbol of formula.match(/[A-Z][a-z]?/g) || []) symbols.add(symbol)
    }
    for(const symbol of symbols) assert.ok(symbol in cpk,symbol)
    for(const a of symbols) for(const b of symbols) if(a<b) {
      // Catch near-identical hues even when the two hex codes are different.
      const delta=[0,8,16].map(k=>Math.abs((cpk[a]>>k&255)-(cpk[b]>>k&255)))
      assert.ok(Math.max(...delta)>=70,r.id+' '+a+' / '+b)
    }
  }
})

function loadLab(t) {
  const ctx={fillRect(){},clearRect(){},fillText(){},strokeText(){},createRadialGradient:()=>({addColorStop(){}})}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  globalThis.localStorage={getItem:()=> '["cabbage+soap","cabbage+lemon"]',setItem(){}}
  t.after(()=>{delete globalThis.document; delete globalThis.localStorage})
  return loadChemistry('chem_lab')
}

test('foam rises above liquid, steam clears the lip and suspended flakes settle', async t=>{
  const {action,advance,node}=await loadLab(t)
  function peak(name) {
    const mesh=node(name)
    assert.ok(mesh.visible && mesh.count>0 && mesh.count<=mesh.instanceMatrix.count,name)
    let max=-Infinity
    for(let i=0;i<mesh.count;i++) max=Math.max(max,mesh.instanceMatrix.array[16*i+13])
    return max
  }
  for(const acid of ['vinegar','lemon']) {
    action(acid)
    action('baking_soda')
    advance(20,.1)
    const start=peak('Foam')
    advance(12,.1)
    assert.ok(peak('Foam')>start+.2 && peak('Foam')>.92)
    assert.ok(node('GasBubbles').count>=150 && peak('GasBubbles')<.6)
    action('clear')
  }
  action('h2o2')
  action('yeast')
  advance(36,.1)
  assert.ok(peak('Foam')>2 && peak('Haze')>peak('Foam'))
  action('clear')
  assert.ok(!node('Haze').visible && !node('Foam').visible)
  for(const reagent of ['cuso4','baking_soda']) {
    action('limewater')
    action(reagent)
    advance(30,.1)
    assert.ok(peak('Precipitate')>.45 && node('Haze').visible)
    advance(55,.1)
    assert.ok(peak('Precipitate')<.15 && !node('Haze').visible)
    action('clear')
  }
})

test('clearing molecules restores the bench and growing crystals have invertible transforms', async t => {
  const { Matrix4 } = await import('../www/shared/three/three.module.js')
  const {state,action,advance,node}=await loadLab(t)
  assert.deepEqual(state.discovered,['cabbage_ph'])
  const coat=node('CopperCoat'), liquid=node('BeakerLiquid').material
  action('iron_nail')
  action('cuso4')
  advance(18,.1)
  const start=coat.scale.y
  assert.ok(liquid.color.b>liquid.color.g)
  advance(15,.1)
  assert.ok(coat.visible && coat.scale.y>start && coat.scale.y>.5)
  assert.ok(coat.material.metalness>.6 && coat.material.color.r>coat.material.color.g)
  assert.ok(liquid.color.g>liquid.color.b)
  for(const metal of ['copper_wire','iron_nail','magnesium']) {
    action('molecules')
    advance(1)
    action('clear')
    assert.equal(state.micro,false)
    assert.equal(coat.visible,false)
    action(metal)
    action('agno3')
    const matrix=new Matrix4()
    let branches=0
    for(let frame=0;frame<54;frame++) {
      advance(1,.1)
      node('BeakerGroup').traverseVisible(mesh=>{
        if(!mesh.isInstancedMesh) return
        assert.ok(mesh.count<=mesh.instanceMatrix.count)
        if(mesh.geometry.type==='CylinderGeometry') branches=mesh.count
        for(let i=0;i<mesh.count;i++) {
          mesh.getMatrixAt(i,matrix)
          const det=matrix.determinant()
          assert.ok(Number.isFinite(det) && det>0,metal)
        }
      })
      if(frame===24) assert.ok(branches>=112,metal+' branches by 2.5 seconds')
    }
    assert.equal(branches,272)
  }
})

test('lever stops at the mat, levels, and pivots about the displaced support', async () => {
  const {sim,advance,node,action}=await loadPhysics('lever_balance')
  const {Vector3,Box3,Ray}=await import('../www/shared/three/three.module.js')
  const beam=node('LeverBeam')
  advance(240)
  assert.ok(beam.rotation.z>0)
  beam.updateWorldMatrix(true,true)
  const bottom=new Box3().setFromObject(node('BeamPlank'),true).min.y
  assert.ok(bottom>=.015 && bottom<.02, `Bevel above mat at ${bottom}`)
  action('balance')
  advance(150)
  assert.equal(beam.rotation.z,0)
  assert.match(sim.hud.text,/4kg×2 = 8.*2kg×2.*1kg×4 = 8/)
  const [pivot,...weights]=sim.getGrabbables()
  function drag(item,x) {
    const camera={getWorldDirection:()=>new Vector3(0,0,-1)}
    item.onStart({hit:{point:new Vector3()},camera})
    item.onDrag({ray:new Ray(new Vector3(x,0,1),camera.getWorldDirection())})
  }
  drag(pivot,-3)
  advance(120)
  assert.equal(pivot.object.position.x,-1.68)
  assert.ok(beam.rotation.z<0)
  assert.ok(Math.abs(beam.localToWorld(new Vector3(-1.68,0,0)).x+1.68)<1e-6)
  for(const item of weights) {
    drag(item,-4)
    assert.equal(item.object.position.x,-2)
    assert.equal(new Set(weights.map(w=>w.object.position.x)).size,3)
  }
  action('reset')
  advance(1)
  assert.equal(pivot.object.position.x,0)
  assert.deepEqual(weights.map(w=>w.object.position.x),[-1.5,1.5,2])
})

test('circuit current splits at junctions and an open branch only breaks its own loop', async () => {
  const {currents}=await import('../www/subjects/scenes/circuit.js')
  const both=[true,true]
  assert.deepEqual(currents('series',true,both),[.25,.25,.25])
  assert.deepEqual(currents('parallel',true,both),[1,.5,.5])
  assert.deepEqual(currents('parallel',true,[true,false]),[.5,.5,0])
  assert.deepEqual(currents('series',true,[true,false]),[0,0,0])
  assert.deepEqual(currents('short',true,both),[5,0,0])
  for(const mode of ['short','series','parallel']) assert.deepEqual(currents(mode,false,both),[0,0,0])
})

test('switch, bulb removal, brightness and short warning follow the circuit', async () => {
  const {sim,advance,action,node}=await loadPhysics('circuit_board')
  const brightness=()=>[0,1].map(i=>node('BulbFilament_'+i).material.emissiveIntensity)
  const [a,,knife]=sim.getGrabbables()
  advance(1)
  assert.deepEqual(brightness(),[0,0])
  knife.onEnd({})
  advance(60)
  assert.ok(node('SwitchBlade').rotation.z<.001)
  const dim=brightness()[0]
  assert.ok(dim>0)
  a.onStart()
  a.onEnd({})
  advance(1)
  assert.deepEqual(brightness(),[0,0])
  action('parallel')
  advance(1)
  assert.deepEqual(brightness(),[0,dim*4])
  action('short')
  advance(1)
  assert.ok(sim.hud.danger)
  assert.deepEqual(brightness(),[0,0])
  action('power')
  advance(60)
  assert.ok(!sim.hud.danger && node('SwitchBlade').rotation.z>1)
  knife.onStart()
  knife.onDrag({dx:0,dy:45,height:400})
  advance(30)
  assert.ok(node('SwitchBlade').rotation.z<.01)
  knife.onEnd({cancelled:true})
  advance(30)
  assert.ok(!sim.hud.danger && node('SwitchBlade').rotation.z>1)
})
