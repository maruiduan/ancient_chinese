import { Studio } from './studio.js'
import { unlock, mute, ringBell } from './audio.js'
import { lights } from './stations/lights.js'
import { mirrors } from './stations/mirrors.js'
import { sun } from './stations/sun.js'
import { illusions } from './stations/illusions.js'

const $ = selector => document.querySelector(selector)
const all = selector => document.querySelectorAll(selector)
const studio = new Studio($('#scene'))
const stations = {lights,mirrors,sun,illusions}
const states = {}
const modes = $('#modes'), tools = $('#tools'), reading = $('#reading')
let language, active, muted = false
const t = (zh,en) => language === 'en' ? en : zh
const press = (node,value) => node.setAttribute('aria-pressed',value)
const label = (node,value) => node.setAttribute('aria-label',value)
function element(parent,tag,className='',text='') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  parent.append(node)
  return node
}
function icon(button,path) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns,'svg'), shape = document.createElementNS(ns,'path')
  svg.setAttribute('viewBox','0 0 28 28')
  svg.setAttribute('aria-hidden','true')
  shape.setAttribute('d',path)
  svg.append(shape)
  button.prepend(svg)
}
function section(parent,caption,style='') {
  const box = element(parent,'div',style)
  if (caption) element(box,'div','caption',caption)
  return box
}
function choose(parent,key,items,value,select) {
  const row = element(parent,'div','row')
  const mark = selected => {
    for (const b of row.children) press(b,b.dataset[key] === String(selected))
  }
  for (const [id,caption,path] of items) {
    const b = element(row,'button','',caption)
    b.dataset[key] = id
    if (path) icon(b,path)
    b.onclick = () => { mark(id); select(id) }
  }
  mark(value)
  return {mark, buttons:[...row.children]}
}
function range(parent,key,caption,min,max,step,value,change) {
  const slider = element(parent,'input')
  Object.assign(slider,{id:key,type:'range',min,max,step,value})
  label(slider,caption)
  slider.oninput = ()=>change(slider.valueAsNumber)
  return slider
}
function action(id,caption,path,fn,primary=false) {
  const b = element(tools,'button',primary ? 'action primary' : 'action',caption)
  b.id = id
  icon(b,path)
  b.onclick = fn
  return b
}
const ui = {
  t,studio,tools,modes,reading,element,section,choose,range,action,label,press,
  title(name,hint,notes=active) {
    $('#title').textContent = name
    $('#hint').textContent = hint
    for (const el of all('[data-notes]')) el.hidden = el.dataset.notes !== notes
  },
  sync:()=>studio.sync(), rebuild:()=>mount(active),
  ring:()=>{ if (!muted) ringBell() },
}
function mount(id,reset=false) {
  active = Object.hasOwn(stations,id) ? id : 'lights'
  const station = stations[active]
  if (reset || !states[active]) states[active] = station.initial(states[active])
  $('article').dataset.active = active
  all('[data-station]').forEach((tab,i)=>{
    const selected = tab.dataset.station === active
    press(tab,selected)
    if (selected) $('#number').textContent = '0'+(i+1)
  })
  const focus = document.activeElement
  const key = modes.contains(focus) && Object.keys(focus.dataset)[0]
  modes.replaceChildren()
  tools.replaceChildren()
  reading.replaceChildren()
  delete reading.dataset.hit
  delete reading.dataset.aligned
  studio.show(station.build,ui,states[active])
  label(studio.canvas,$('#title').textContent+' · '+$('#hint').textContent)
  if (key) modes.querySelector('[data-'+key+'][aria-pressed=true]')?.focus({preventScroll:true})
}
function setLanguage(lang) {
  language = lang === 'en' ? 'en' : 'zh'
  document.documentElement.lang = t('zh-CN','en')
  for (const el of all('[data-en],[data-en-label]')) {
    if (el.dataset.enLabel) {
      el.dataset.zh ??= el.getAttribute('aria-label')
      label(el,t(el.dataset.zh,el.dataset.enLabel))
    } else {
      const key = el.tagName === 'META' ? 'content' : 'textContent'
      el.dataset.zh ??= el[key]
      el[key] = t(el.dataset.zh,el.dataset.en)
    }
  }
  $('#home').href = t('/','/?lang=en')
  all('[data-lang]').forEach(b=>press(b,b.dataset.lang === language))
  try { localStorage.setItem('lucca-lang',language) } catch { /* URL still works */ }
  mount(active || location.hash.slice(1))
}
all('[data-lang]').forEach(b=>b.onclick = ()=>{
  const url = new URL(location.href)
  url.searchParams.set('lang',b.dataset.lang)
  history.replaceState(null,'',url)
  setLanguage(b.dataset.lang)
})
all('[data-station]').forEach(b=>b.onclick = ()=>{
  history.replaceState(null,'','#'+b.dataset.station)
  mount(b.dataset.station)
})
$('#reset').onclick = ()=>mount(active,true)
$('#mute').onclick = ()=>{
  muted = !muted
  press($('#mute'),muted)
  mute(muted)
}
for (const name of ['pointerdown','keydown']) document.addEventListener(name,()=>{
  if (!muted && active === 'mirrors') unlock()
},{capture:true})
window.addEventListener('hashchange',()=>mount(location.hash.slice(1)))
let lang = new URL(location.href).searchParams.get('lang')
try { lang ??= localStorage.getItem('lucca-lang') } catch { /* Default to Chinese */ }
setLanguage(lang)
