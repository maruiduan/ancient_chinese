import { exhibitAsset } from './assets.js'
import { HALLS, BRANCHES } from './data/halls.js'
import { setLang, t, pick } from './i18n.js'
import { countStars, isLit, lightStar, playGentleChime, unlockAudio } from './stars.js'

const main = document.querySelector('main')
const header = document.querySelector('header')
const active = HALLS.filter(h => h.available)
const idsOf = h => h.exhibits.map(item => item.id)
const allIds = active.flatMap(idsOf)
const counter = (ids = allIds) => '★ ' + countStars(ids) + ' / ' + ids.length
let hall, ids, labPanel
const number = i => String(i + 1).padStart(2, '0')
let room = '', current, stage, state, revealed, loading, failed

function renderHeader() {
  header.innerHTML = `<div class="bar">
    <a class="brand" href="#tree">Lucca · ${t('学科馆', 'Science Halls')}</a>
    <nav><a href="/index.html">${t('首页','Home')}</a>
    <a href="/astro/index.html">${t('天文馆','Planetarium')}</a>
    <a href="/history/index.html">${t('时间长河','River of Time')}</a></nav>
    <strong class="score" aria-live="polite">${counter()}</strong>
    <button id="lang">${t('EN','中文')}</button></div>`
  header.querySelector('button').addEventListener('click', () => {
    stopNarration()
    setLang(t('en','zh'))
    render()
  })
}

function tree() {
  const [physics, chemistry, biology] = active
  main.innerHTML = `<section class="intro"><small>LUCCA · SCIENCE HALLS</small>
    <h1>${t('知识树','Knowledge Tree')}</h1>
    <p>${t('选一座馆，动手做实验，点亮你的星星。','Pick a hall, try an experiment and light up a star.')}</p></section>
    <div class="garden">
    <img src="./assets/tree.svg" width="440" height="430" alt="">
    <a class="hall-card" data-hall="physics" href="#physics">
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
      ${[0,60,120].map(a => `<ellipse rx="44" ry="17" transform="rotate(${a})"/>`).join('')}
      <circle r="8" fill="currentColor"/><circle cx="32" cy="-12" r="5" fill="#efb449"/></svg>
      <h2>${pick(physics)}</h2>
      <strong>${counter(idsOf(physics))}</strong><p>${t(`${physics.exhibits.length} 件 3D 展品`,`${physics.exhibits.length} interactive exhibits`)}</p>
      <b>${t('进入物理馆','Explore physics')} →</b></a>
    <a class="hall-card chemistry" data-hall="chemistry" href="#chemistry">
      <svg viewBox="-50 -50 100 100" aria-hidden="true"><path d="M-16-39H16M-11-39V-9L-36 28Q-42 39-28 39H28Q42 39 36 28L11-9V-39"/>
      <path d="M-23 9Q-11 4 0 9T23 9L36 28Q42 39 28 39H-28Q-42 39-36 28Z" fill="#efb449"/>
      <circle cy="-5" r="4"/><circle cx="22" cy="-22" r="6"/></svg>
      <h2>${pick(chemistry)}</h2>
      <strong>${counter(idsOf(chemistry))}</strong><p>${t(`${chemistry.exhibits.length} 件 3D 化学魔术`,`${chemistry.exhibits.length} chemistry tricks`)}</p>
      <b>${t('进入化学馆','Explore chemistry')} →</b></a>
    <a class="hall-card biology" data-hall="biology" href="#biology">
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <path d="M2 3Q-2-32 40-37Q44 4 2 3Z" fill="#b8d5a0"/>
      <path d="M0 15Q-34 19-39-15Q-7-17 0 15Z" fill="#efc361"/>
      <path d="M0 34Q-4-5 25-23M0 20Q-8 7-24-3M-32 39Q0 27 32 39"/></svg>
      <h2>${pick(biology)}</h2>
      <strong>${counter(idsOf(biology))}</strong><p>${t(`${biology.exhibits.length} 件 3D 展品`,`${biology.exhibits.length} interactive exhibit${biology.exhibits.length === 1 ? '' : 's'}`)}</p>
      <b>${t('进入生物馆','Explore biology')} →</b></a></div>
    <div class="branches">${BRANCHES.map(b => `<span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${b.icon}"/></svg>${pick(b)}</span>`).join('')}</div>`
}

function preview(id) {
  return `<img src="${exhibitAsset(id, true)}" width="340" height="240" loading="lazy" alt="">`
}

function menu() {
  main.innerHTML = `<a href="#tree">← ${t('知识树','Knowledge Tree')}</a>
    <h1>${pick(hall)}</h1><div class="filters">
    ${[{id:'',zh:'全部',en:'All'}, ...hall.rooms].map(r =>
      `<button data-room="${r.id}" aria-pressed="${room === r.id}">${pick(r)}</button>`).join('')}</div>
    <div class="grid">${hall.exhibits.map(({id,name,room:r},i) => room && r !== room ? '' :
      `<a class="card" href="#${hall.id}/${id}"><small>${number(i)}</small>
      <span class="star">${isLit(id) ? '★' : '☆'}</span>
      ${preview(id)}
      <h2>${pick(name)}</h2>${hall.exhibits[i].tagline ? `<p>${pick(hall.exhibits[i].tagline)}</p>` : ''}</a>`).join('')}</div>`
  for (const btn of main.querySelectorAll('[data-room]')) btn.addEventListener('click', () => {
    room = btn.dataset.room
    menu()
    main.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  })
}

const unit = c => typeof c.unit === 'string' ? c.unit : pick(c.unit)

function control(c) {
  const {key,type} = c, value = state[key], label = pick(c.label)
  if (type === 'button') return `<button name="${key}"${typeof value==='boolean' ? ` aria-pressed="${value}"` : ''}>${value && c.activeLabel ? pick(c.activeLabel) : label}</button>`
  if (type === 'toggle') return `<label><input name="${key}" type="checkbox" ${value?'checked':''}>${label}</label>`
  if (type === 'select') return `<label>${label}<select name="${key}">${Object.entries(c.options).map(([id,opt]) =>
    `<option value="${id}" ${value===id?'selected':''}>${pick(opt)}</option>`).join('')}</select></label>`
  return `<label class="slider">${label}<input name="${key}" type="range" min="${c.min}" max="${c.max}" value="${value}">
    <output>${value}${unit(c)}</output></label>`
}

function answer() {
  main.querySelector('.answer').innerHTML = revealed ?
    `<h3>★ ${t('答案','Answer')}</h3>${pick(current.answer)}` :
    `<button id="reveal">${t('揭晓答案并点亮星星 ★','Reveal the answer & light a star ★')}</button>`
}

let narration
function stopNarration() {
  if (!narration) return
  narration = null
  try { window.speechSynthesis?.cancel() } catch { /* Speech may be disabled. */ }
}

function narrate() {
  stopNarration()
  try {
    const synth = window.speechSynthesis
    if (!synth?.speak || !window.SpeechSynthesisUtterance) return
    const words = revealed ? pick(current.answer) : pick(current.question) + ' ' + pick(current.tryPrompt)
    const line = new window.SpeechSynthesisUtterance(words)
    line.lang = t('zh-CN','en-US')
    const child = synth.getVoices?.().find(v =>
      v.lang.startsWith(line.lang.slice(0,2)) && /child|kid|童声|儿童/i.test(v.name))
    if (child) line.voice = child
    else line.pitch = 1.18
    line.rate = .92
    line.onend = line.onerror = () => { if (narration === line) narration = null }
    narration = line
    synth.speak(line)
  } catch { narration = null } // Some browsers expose the API without a speech service.
}

function exhibit() {
  const {id,name,question,tryPrompt,parentNote,homeLab:lab,historyLink,controls} = current
  const i = ids.indexOf(id)
  const link = offset => '#' + hall.id + '/' + ids[(i + offset + ids.length) % ids.length]
  // Keep the live canvas, orbit and loading indicator across language changes.
  const viewport = main.querySelector('.viewport')
  const hint = main.querySelector('.hint')
  const resetView = t('重置视角','Reset view')
  const expanded = main.querySelector('details')?.open
  main.innerHTML = `<div class="pager"><a href="#${hall.id}">← ${t('返回'+pick(hall),'Back to Hall')}</a>
    ${ids.length>1 ? `<span class="pages"><a href="${link(-1)}">‹ ${t('上一个','Prev')}</a>${number(i)} / ${ids.length}<a href="${link(1)}">${t('下一个','Next')} ›</a></span>` : ''}</div>
    <div class="exhibit-title"><h1>${pick(name)}</h1>
      <button id="listen" aria-label="${t('听一听','Listen')}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14"/></svg>
      </button></div><div class="experiment">
    <section class="bench"><div class="frame"><div class="viewport stage" data-model="${id}"></div>
      <div class="camera"><button id="in" aria-label="${t('放大','Zoom in')}">+</button><button id="out" aria-label="${t('缩小','Zoom out')}">−</button>
      <button id="reset" aria-label="${resetView}">↺ <span>${resetView}</span></button></div>
      <div class="status" ${loading || failed ? '' : 'hidden'}>${failed ?
        t('无法打开模型，请检查 WebGL 并刷新。','Check WebGL and reload to try again.') :
        '<progress max="1"></progress> <span></span>'}</div></div>
      <p>${pick(tryPrompt)}</p><fieldset ${!loading ? '' : 'disabled'}>${controls.map(control).join('')}</fieldset>
    </section>
    <aside>${id==='chem_lab'?'<section class="reaction" aria-live="polite"></section>':''}<section class="why"><h3>${t('为什么？','Why?')}</h3><h2>${pick(question)}</h2>
      <div class="answer" aria-live="polite"></div></section>
      <details ${expanded?'open':''}><summary>${t('讲给孩子听','Explain it to a child')}</summary>${pick(parentNote)}</details>
      <section class="lab"><h3>${t('在家也能做','Home lab')}<span class="${lab.adultNeeded?'adult':''}">${lab.adultNeeded?t('大人陪同','With an adult'):t('可独立尝试','Try solo')}</span></h3><b>${pick(lab.title)}</b><br>${pick(lab.steps)}</section>
      ${historyLink ? `<a href="/history/index.html#river/${historyLink.id}">${t('去时间长河看看','Visit the River of Time')} →</a>` : ''}
    </aside></div>`
  if (hint) main.querySelector('.camera').prepend(hint)
  if (viewport) main.querySelector('.viewport').replaceWith(viewport)
  if (id==='chem_lab') labPanel?.(main,state)
  answer()
}

main.addEventListener('input', ({target}) => {
  const c = current?.controls.find(c => c.key === target.name)
  if (!c) return
  state[c.key] = c.type === 'toggle' ? target.checked : c.type === 'range' ? target.valueAsNumber : target.value
  if (c.type === 'range') target.nextElementSibling.value = target.value + unit(c)

  stage?.action(c.key)
})
main.addEventListener('click', ({target}) => {
  if (target.closest('#listen')) narrate()
  if (target.id==='in' || target.id==='out') stage?.zoom(target.id==='in'?.8:1.25)
  if (target.closest('#reset')) stage?.resetCamera()
  if (target.matches('fieldset button')) {
    if (current.id !== 'sound_waves') unlockAudio()
    stage?.action(target.name)
    // On a phone the last rows of ingredients can be a full screen below
    // the glass. Bring the pour into view as soon as the pair is complete.
    if (target.closest('.chips') && state.selected.length===2) {
      main.querySelector('.frame').scrollIntoView({block:'nearest',
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
  }
  if (target.id === 'reveal') {
    stopNarration()
    if (lightStar(current.id) && state.sound !== false) playGentleChime()
    revealed = true
    answer()
    header.querySelector('.score').textContent = counter()
  }
})

function render() {
  renderHeader()
  document.title = (current ? pick(current.name) : hall && location.hash === '#' + hall.id ? pick(hall) : t('知识树','Knowledge Tree')) + ' · Lucca'
  if (current) exhibit()
  else if (hall && location.hash === '#' + hall.id) menu()
  else tree()
}

let revision = 0
async function route() {
  const ticket = ++revision
  stopNarration()
  stage?.dispose()
  stage = null
  main.replaceChildren()
  const nextHall = active.find(h => '#' + h.id === location.hash.split('/')[0])
  if (nextHall !== hall) room = ''
  hall = nextHall
  ids = hall && idsOf(hall)
  current = hall?.exhibits.find(x => location.hash === '#' + hall.id + '/' + x.id)
  labPanel=null
  if(hall && !current && location.hash.includes('/')) {
    const old=location.hash.split('/')[1]
    const chemistry=/^(cabbage_ph|iodine_starch|flame_test|soda_volcano|elephant_toothpaste|coke_mentos|fire_triangle|candle_jar|iron_rust|soap_oil|glow_stick|fire_extinguisher|apple_browning|yeast_balloon|firefly_glow|black_powder|lavoisier_oxygen|photosynthesis_leaf)$/
    if(hall.id==='chemistry' && chemistry.test(old)) current=hall.exhibits[0]
    history.replaceState(history.state,'','#'+hall.id+(current?'/'+current.id:''))
    room=''
  }
  if (current) {
    state = Object.fromEntries(current.controls.map(c => [c.key,c.value]))
    revealed = isLit(current.id)
    loading = true
    failed = false
  }
  render()
  window.scrollTo(0,0)
  if (!current) return
  try {
    const [{openStage}, createScene, panel] = await Promise.all([
      import('./scenes/stage.js'),
      hall.id === 'chemistry' ? import('./scenes/chemistry-scenes.js').then(m => m.chemistryScene)
        : hall.id === 'biology' ? import('./scenes/biology-scenes.js').then(m => m.biologyScene)
        : import('./scenes/physics-scenes.js').then(m => m.physicsScene),
      current.id==='chem_lab' ? import('./lab-panel.js') : null
    ])
    if (ticket !== revision) return
    labPanel=panel?.renderLab
    const next = ids[(ids.indexOf(current.id)+1)%ids.length]
    stage = openStage(createScene, main.querySelector('.viewport'), current.id, next, state, (ratio, bytes) => {
      if (ticket !== revision) return
      main.querySelector('progress').value = ratio
      if (bytes.loaded) main.querySelector('.status span').textContent = Math.ceil(bytes.loaded/1024) + ' KB'
    }, key => {
      if (labPanel) return labPanel(main,state)
      const input = main.querySelector(`fieldset [name="${key}"]`)
      if (input.tagName === 'BUTTON') {
        if (typeof state[key] === 'boolean') input.setAttribute('aria-pressed',state[key])
        const c=current.controls.find(c=>c.key===key)
        input.textContent=pick(state[key] && c.activeLabel || c.label)
      } else if (input.type === 'checkbox') input.checked = state[key]
      else input.value = state[key]
      if (input.type === 'range') input.nextElementSibling.value = input.value + unit(current.controls.find(c => c.key === key))
    })
    await stage.ready
    if (ticket !== revision) return
    labPanel?.(main,state)
    loading = false
    main.querySelector('.status').hidden = true
    main.querySelector('fieldset').disabled = false
  } catch (error) {
    if (ticket !== revision) return
    console.error(error)
    stage?.dispose()
    stage = null
    failed = true
    exhibit()
  }
}

window.addEventListener('hashchange', route)
window.addEventListener('pagehide', stopNarration)
route()
