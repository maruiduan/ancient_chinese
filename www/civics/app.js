import '../shared/voice.js'
import '../shared/guides.js'
import '../shared/voice/civics.js'
import { services, events, initialLevels, allocate, remaining, emergency, moods, shuffle, decide,
  balanced, scenarios, balance, trade } from './civics-core.js'
import { studio } from './studio.js'
import { createAudio } from './audio.js'
import { budgetStation } from './stations/budget.js'
import { decisionStation } from './stations/decision.js'
import { rulesStation } from './stations/rules.js'
import { tradeStation } from './stations/trade.js'

const $ = selector => document.querySelector(selector)
const all = selector => document.querySelectorAll(selector)
const audio = createAudio()
const stage = studio($('#stage'), tap)
const stations = {
  budget: {
    build: budgetStation, initial: () => ({levels: {...initialLevels}, event: null, next: 0}),
    question: ['金币怎么分？', 'How to share?'], hint: ['点建筑，分金币', 'Tap to move coins'],
  },
  decision: {
    build: decisionStation, initial: () => ({counts: shuffle(), round: 0, mode: 'vote', leader: 9}),
    question: ['听谁的？', 'Who decides?'], hint: ['点一位小朋友做决定', 'Tap a child to choose'],
  },
  rules: {
    build: rulesStation, initial: () => ({rules: {...balanced}}),
    question: ['谁先走？', 'Who goes first?'], hint: ['拨动开关', 'Tap a lever'],
  },
  trade: {
    build: tradeStation, initial: () => ({mode: 'wall', friction: 0}),
    question: ['怎样过海？', 'How to cross?'], hint: ['点小岛，换种走法', 'Tap an island'],
  },
}
const states = {}
const serviceNames = { roads: ['道路', 'Roads'], hospital: ['医院', 'Hospital'], fire: ['消防', 'Fire crew'], park: ['公园', 'Park'] }
const plans = [['恐龙公园', 'Dino Park'], ['图书馆', 'Library'], ['游泳池', 'Pool']]
const alerts = {fire: ['小火警', 'Tiny fire'], flu: ['流感来啦', 'Flu wave'], rush: ['假日出行', 'Holiday rush']}
const ruleStories = {
  balanced: ['轮流通行', 'Taking turns', '大家按信号灯轮流走。试试关掉一个开关，看看谁需要帮忙。', 'The cars take turns. Turn off a switch. Who needs help?'],
  chaos: ['堵车啦', 'Traffic jam', '没有约好谁先走，大家挤在一起了。我们来定个规矩吧。', 'Without a rule, everyone tries to go first. Can we agree on a turn?'],
  biased: ['只让红车走', 'Red only', '只让红车过，别的车要等多久呢？一起改改规矩吧。', 'Only red cars can go. How long will the others wait? Can you change the rule?'],
  stalled: ['灯在闪', 'Lights stuck', '说好了轮流走，可是谁来让信号灯按时换颜色呢？', 'We agreed on turns. Who will make the lights change on time?'],
  unchecked: ['紫车闯灯', 'Running red', '紫车闯红灯啦！谁来看看发生了什么，吹哨叫它停下？', 'Purple ran a red light. Who can check what happened and blow the whistle?'],
}
let active, state, language, story
const t = (zh, en) => language === 'en' ? en : zh
const label = (el, text) => el.setAttribute('aria-label', text)
const press = (el, value) => el.setAttribute('aria-pressed', value)
const reading = $('#reading')
function element(tag, text = '') {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

const funds = {}
for (const row of all('[data-service]')) {
  const key = row.dataset.service
  const slider = element('input'), value = element('output')
  Object.assign(slider, {id: key, type: 'range', min: 0, max: 5, step: 1})
  value.setAttribute('for', key)
  const minus = element('button', '−'), plus = element('button', '+')
  row.append(value, minus, slider, plus)
  minus.addEventListener('click', () => fund(key, state.levels[key]-1))
  plus.addEventListener('click', () => fund(key, state.levels[key]+1))
  slider.addEventListener('input', () => fund(key, slider.valueAsNumber))
  funds[key] = {row, minus, plus, slider, value}
}
for (let i = 0; i<10; i++) $('#wallet').append(element('i'))

function drawBudget() {
  const {levels, event} = state
  const left = remaining(levels)
  const result = event && emergency(levels, event)
  $('#coins').textContent = left
  all('#wallet i').forEach((el, i) => el.classList.toggle('coin', i<left))
  for (const key of services) {
    const {row, slider, value, minus, plus} = funds[key]
    const amount = levels[key]
    slider.value = amount
    slider.style.setProperty('--fill', amount*20+'%')
    value.value = amount
    minus.disabled = amount === 0
    plus.disabled = amount === 5 || !left
    const name = t(...serviceNames[key])
    label(minus, t(name+'减一枚', 'Take a coin from '+name))
    label(plus, t(name+'加一枚', 'Give a coin to '+name))
    row.classList.toggle('needed', !!result?.missing.includes(key))
  }
  $('#calm').hidden = !event
  if (event) {
    const title = t(...alerts[event])
    const needs = result.missing.map(k => t(...serviceNames[k])).join(' + ')
    reading.replaceChildren(element('strong', title), element('b', result.resolved ? t('能应对', 'Ready'): needs+' ↑'))
    reading.dataset.warn = !result.resolved
    const good = {
      fire: ['消防车沿着路来喷水，把小火扑灭了。', 'The fire truck can use the road to reach the fire and spray water.'],
      flu: ['医院有足够的床位照顾大家啦。', 'There are enough beds for the neighbours who need care.'],
      rush: ['路够宽，公园也有地方玩，大家顺利到达了。', 'The roads are wide and the park has space for the visitors.'],
    }
    story = title+t('！', '! ')+(result.resolved ? t(...good[event]) : t('还得帮帮'+needs+'。试试从别处挪一枚金币。', 'We need more for '+needs+'. Try moving a coin.'))
  } else {
    const dots = element('span')
    dots.className = 'dots'
    for (const mood of moods(levels)) {
      const dot = element('i')
      dot.className = mood
      dots.append(dot)
    }
    reading.replaceChildren(element('strong', t('岛民心情', 'Feelings')), dots)
    story = t('大家一起决定，十枚金币怎么花，这就是政治的一部分。绿色是开心，黄色在犹豫，红色在担心。试试移动一枚金币。',
      'Deciding together how to spend ten coins is part of politics. Green means happy, yellow means unsure and red means worried. Try moving a coin.')
  }
}

function drawDecision() {
  const {mode, counts, leader} = state
  const result = decide(counts, mode, leader)
  const title = mode === 'consensus' ? t('复合乐园', 'All-in-one park'): mode === 'reps' ? t('共享方案', 'Shared plan'): t(...plans[result.plan])
  all('[data-decision]').forEach(b => press(b, b.dataset.decision === mode))
  all('.preferences b').forEach((el, i) => {el.textContent = counts[i]})
  for (const key of ['speed', 'fairness', 'happiness']) $('#'+key).value = result[key]
  const n = result.happy.filter(Boolean).length
  reading.replaceChildren(element('strong', title), element('b', t('开心 ', 'Happy ')+n+' / 12'))
  story = {
    single: t('这次一个人拍板，选了'+title+'。决定得快，其他人也想要这个吗？', 'One person chose the '+title+'. That was quick. Did the others want it too?'),
    vote: t('每人一票，数一数，'+title+'得票最多。没选它的小朋友想要什么呢？', 'One vote each. The '+title+' got the most votes. What did the others want?'),
    reps: t('每一组选一个人来商量。大家都分到一块地方，有人还想要更大一点。', 'Each group sends one speaker. Each gets some space. Some children wanted more.'),
    consensus: t('慢慢听完大家的想法，滑梯、书和水池都放下了！这次每个人都喜欢。', 'Everyone listened. There is room for a slide, books and a pool. This time everyone likes the plan.'),
  }[mode]
}

function drawRules() {
  const {rules} = state
  const { status } = balance(rules)
  all('[data-rule]').forEach(b => b.setAttribute('aria-checked', rules[b.dataset.rule]))
  all('[data-scenario]').forEach(b => {
    const preset = scenarios[b.dataset.scenario]
    press(b, Object.keys(preset).every(k => preset[k] === rules[k]))
  })
  $('#rule-type').textContent = rules.fair ? t('公平规矩', 'Fair'): t('偏心规矩', 'Red only')
  const [zh, en, more, english] = ruleStories[status]
  const indicator = element('i')
  indicator.className = status === 'balanced' ? 'happy' : 'unsure'
  reading.dataset.warn = status !== 'balanced'
  reading.replaceChildren(indicator, element('strong', t(zh, en)), element('b', status === 'balanced' ? t('平衡', 'Level'): t('倾斜', 'Tilted')))
  story = t(more, english)
}

function stockIcon(fruit) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 32 32')
  label(svg, fruit ? t('水果', 'Fruit'): t('木头', 'Wood'))
  const shapes = fruit ? [
    ['coral', 'M16 10C0 2 2 28 12 28l4-1 4 1c10 0 12-26-4-18Z'],
    ['mint', 'M16 9Q16 1 26 3q-3 7-10 6ZM16 11l-4-8'],
  ] : [
    ['gold', 'M3 16 20 5q8-3 10 9L13 27Z'],
    ['ivory', 'M13 27Q7 31 3 22t3-7q10 3 7 12Z'],
    ['', 'M8 19q5 5 1 5m8-8 9-6'],
  ]
  for (const [name, d] of shapes) {
    const path = document.createElementNS(ns, 'path')
    path.setAttribute('d', d)
    path.setAttribute('class', name)
    svg.append(path)
  }
  return svg
}
function drawTrade() {
  const {mode, friction} = state
  const flow = trade(mode, friction)
  all('[data-route]').forEach(b => press(b, b.dataset.route === mode))
  all('.stock b').forEach((el, i) => {
    const goods = i ? flow.wood : flow.fruit
    el.replaceChildren(stockIcon(true), String(goods.fruit), stockIcon(false), String(goods.wood))
  })
  const pie = element('i')
  pie.className = 'pie'
  pie.style.setProperty('--share', flow.prosperity*10+'%')
  reading.replaceChildren(pie, element('strong', t('共同蛋糕', 'Shared pie')), element('b', flow.prosperity+' / 10'))
  $('#friction').value = friction
  $('#friction').style.setProperty('--fill', friction*50+'%')
  $('.friction output').value = friction
  $('.friction b').textContent = mode === 'wall' ? t('隔开', 'Closed'): t(['顺畅', '慢一点', '很慢'][friction], ['Clear', 'Slower', 'Slow'][friction])
  story = {
    wall: t('水果岛缺木头，木头岛缺水果。高墙挡住了船。我们能用什么办法换一换？', 'One island needs wood. One needs fruit. A wall blocks the boats. How could they trade?'),
    boats: t('一船水果，一船木头。两座岛都收到了需要的东西。多一个路障，船会怎样？', 'One boat carries fruit and the other carries timber. Both islands get something they need. What if we add a barrier?'),
    bridge: t('两座岛合力修了桥。货车能多运一些东西。试试减少路障，看看大家的蛋糕。', 'The islands built a bridge together. Trucks can carry more goods. Remove a barrier and watch the shared pie.'),
  }[mode]
}

function draw() {
  const tab = stations[active]
  $('#question').textContent = t(...tab.question)
  $('#hint').textContent = t(...tab.hint)
  label($('#stage canvas'), $('#question').textContent+' '+$('#hint').textContent+t('。拖动可旋转。', '. Drag to turn.'))
  reading.dataset.warn = false
  const displays = {budget: drawBudget, decision: drawDecision, rules: drawRules, trade: drawTrade}
  displays[active]()
  $('#listen').title = story
}
function change(action, sound, explain = true) {
  stage.sync(action)
  draw()
  audio.sound(sound)
  if (explain) audio.speak(story, language)
}

function fund(key, value) {
  const previous = state.levels[key]
  state.levels = allocate(state.levels, key, value)
  if (previous === state.levels[key]) {
    drawBudget()
    return
  }
  change(key, 'coin', !!state.event)
}
function choose(mode, leader = state.leader) {
  Object.assign(state, {mode, leader})
  change(mode, {single: 'gavel', vote: 'ballot', reps: 'pop', consensus: 'cheer'}[mode])
}
function switchRules(rules) {
  const stop = !state.rules.referee && rules.referee && rules.maker
  state.rules = {...rules}
  change(stop ? 'stop' : 'switch', stop ? 'whistle' : balance(rules).jam ? 'honk' : 'gavel')
}
function route(mode) {
  state.mode = mode
  change(mode, mode === 'bridge' ? 'cheer' : mode === 'boats' ? 'boat' : 'pop')
}

function tap(key) {
  if (active === 'budget') {
    const emptyTray = remaining(state.levels) === 0
    if (key === 'coin') {
      key = emptyTray ? services.find(k => state.levels[k] > 0) : services.find(k => state.levels[k] < 5)
    }
    if (key) {
      const level = state.levels[key]
      fund(key, level+(emptyTray || level === 5 ? -1 : 1))
    }
  } else if (active === 'decision') {
    if (key === 'vote') choose('vote')
    else choose('single', Number(key.slice(6)))
  } else if (active === 'rules') {
    switchRules({...state.rules, [key]: !state.rules[key]})
  } else {
    route(key === 'wall' ? (state.mode === 'wall' ? 'boats' : 'wall') : state.mode === 'boats' ? 'bridge' : 'boats')
  }
}

function mount(id, reset = false) {
  active = Object.hasOwn(stations, id) ? id : 'budget'
  if (!states[active] || reset) states[active] = stations[active].initial()
  state = states[active]
  $('article').dataset.active = active
  all('[data-station]').forEach((b, i) => {
    const selected = b.dataset.station === active
    press(b, selected)
    if (selected) $('#number').textContent = '0'+(i+1)
  })
  all('[data-panel]').forEach(el => {el.hidden = el.dataset.panel !== active})
  stage.show(stations[active].build, state)
  draw()
  audio.speak(story, language)
}

function setLanguage(lang) {
  language = lang === 'en' ? 'en' : 'zh'
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN'
  for (const node of all('[data-en],[data-en-label]')) {
    if (node.dataset.enLabel) {
      node.dataset.zh ??= node.getAttribute('aria-label')
      label(node, t(node.dataset.zh, node.dataset.enLabel))
    } else {
      const key = node.tagName === 'META' ? 'content' : 'textContent'
      node.dataset.zh ??= node[key]
      node[key] = t(node.dataset.zh, node.dataset.en)
    }
  }
  all('[data-lang]').forEach(b => press(b, b.dataset.lang === language))
  $('#home').href = language === 'en' ? '/?lang=en' : '/'
  try { localStorage.setItem('lucca-lang', language) } catch { /* URL still works */ }
  if (active) {
    draw()
    audio.speak(story, language)
  }
}
all('[data-lang]').forEach(b => b.addEventListener('click', () => {
  const url = new URL(location.href)
  url.searchParams.set('lang', b.dataset.lang)
  history.replaceState(null, '', url)
  setLanguage(b.dataset.lang)
}))
all('[data-station]').forEach(b => b.addEventListener('click', () => {
  history.replaceState(null, '', '#'+b.dataset.station)
  audio.sound('pop')
  mount(b.dataset.station)
}))
$('#reset').addEventListener('click', () => {audio.sound('pop'); mount(active, true)})
$('#camera').addEventListener('click', () => {audio.sound('pop'); stage.resetView()})
$('#listen').addEventListener('click', () => {
  audio.speak(story, language, true)
})
$('#mute').addEventListener('click', () => {
  audio.mute(!audio.muted)
  $('#listen').disabled = audio.muted
  press($('#mute'), audio.muted)
  if (!audio.muted) audio.sound('pop')
})
$('#test-event').addEventListener('click', () => {
  state.event = events[state.next++%events.length]
  change('event', state.event === 'rush' ? 'honk' : 'pop')
})
$('#calm').addEventListener('click', () => {state.event = null; change('calm', 'chime')})
$('#shuffle').addEventListener('click', () => {
  state.counts = shuffle(++state.round)
  choose(state.mode)
})
all('[data-decision]').forEach(b => b.addEventListener('click', () => choose(b.dataset.decision)))
all('[data-rule]').forEach(b => b.addEventListener('click', () => tap(b.dataset.rule)))
all('[data-scenario]').forEach(b => b.addEventListener('click', () => switchRules(scenarios[b.dataset.scenario])))
all('[data-route]').forEach(b => b.addEventListener('click', () => route(b.dataset.route)))
$('#friction').addEventListener('input', e => {
  state.friction = e.target.valueAsNumber
  change('friction', 'pop', false)
})
window.addEventListener('hashchange', () => mount(location.hash.slice(1)))
window.addEventListener('pagehide', audio.cancel)
let lang = new URL(location.href).searchParams.get('lang')
try { lang ??= localStorage.getItem('lucca-lang') } catch { /* Use Chinese */ }
setLanguage(lang)
mount(location.hash.slice(1))
