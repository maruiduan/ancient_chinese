import { studio } from './studio.js';
import { sound, mute } from './audio.js';
import { build } from './stations/build.js';
import { thermal } from './stations/thermal.js';
import { acid } from './stations/acid.js';
import { flame } from './stations/flame.js';
import { menu, loadExperiment } from './menu.js';

const $=selector=>document.querySelector(selector);
const mount=studio($('#stage')), stations={build,thermal,acid,flame};
const controls=$('#controls'),targets=$('#targets'),assemble=$('#assemble');
const states=new Map();
let lang=new URL(location.href).searchParams.get('lang'),muted=false;
try {
  if (!['en','zh'].includes(lang)) lang=localStorage.getItem('lucca-lang');
  muted=localStorage.getItem('chemistry-muted')==='true';
} catch { /* Private browsing can disable storage. */ }
const t=(zh,en)=>lang==='en'?en:zh;

function el(tag,parent,text='') {
  const node=document.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
}
function button(parent,text,action,icon) {
  const btn=el('button',parent);
  if (icon) {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
    use.setAttribute('href','#'+icon);svg.setAttribute('aria-hidden','true');
    svg.append(use);btn.append(svg);
  }
  if (text) el('span',btn,text);
  if (action) btn.addEventListener('click',action);
  return btn;
}
// Native buttons provide keyboard and screen reader access to the 3D props.
// Pointer gestures, including taps, are handled once by the stage.
function target(kind,key,text,action) {
  const btn=button(targets,text,e=>{if (!e.detail) action(key)});
  btn.value=key;
  btn.dataset[kind]=key;
  btn.position=(x,y,w,h)=>{
    w=Math.max(44,w);h=Math.max(44,h);
    btn.style.left=(x-w/2)+'px';btn.style.top=(y-h/2)+'px';
    btn.style.width=w+'px';btn.style.height=h+'px';
  };
  return btn;
}
function reading(title,value,hint) {
  $('#title').textContent=title;
  $('#value').textContent=value;
  $('#hint span').textContent=hint;
}
const select=menu($('nav'),button);
const guide=$('#guide'), basics=guide.querySelector('aside'), note=el('aside',guide);
let revision=0;
async function show() {
  const hash=location.hash.slice(1),ticket=++revision;
  const module=await loadExperiment(hash);
  if (ticket!==revision) return;
  const id=(module || Object.hasOwn(stations,hash))?hash:'build';
  const label=select(id);
  if ($('#lab').dataset.active!==id) guide.open=false;
  basics.hidden=!!module;
  note.hidden=!module;
  note.replaceChildren();
  if (module) {
    const [question,detail]=module.guide(t);
    const card=el('section',note);
    el('h2',card,question);
    el('p',card,detail);
  }
  $('#lab').dataset.active=id;
  targets.replaceChildren();controls.replaceChildren();
  assemble.onclick=null;
  assemble.hidden=id!=='build';
  if (!states.has(id)) states.set(id,{});
  mount(view=>{
    const station=(module??stations)[id]({...view,state:states.get(id),t,controls,el,button,target,reading,assemble});
    $('#reset').onclick=()=>{sound();station.reset();view.request()};
    return station;
  },label);
}
function language(next) {
  lang=next==='en'?'en':'zh';
  document.documentElement.lang=t('zh-CN','en');
  for (const n of document.querySelectorAll('[data-en],[data-label]')) {
    if (n.dataset.label) {
      n.dataset.zh??=n.ariaLabel;
      n.setAttribute('aria-label',t(n.dataset.zh,n.dataset.label));
    } else {
      const key=n.tagName==='META'?'content':'textContent';
      n.dataset.zh??=n[key];n[key]=t(n.dataset.zh,n.dataset.en);
    }
  }
  $('#home').href=t('/','/?lang=en');
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed',b.dataset.lang===lang);
  try { localStorage.setItem('lucca-lang',lang) } catch {}
  show();
}
function setMute(value) {
  mute(muted=value);
  $('#mute').setAttribute('aria-pressed',value);
  $('#mute use').setAttribute('href',value?'#quiet':'#speaker');
  try { localStorage.setItem('chemistry-muted',String(value)) } catch {}
}
$('#mute').onclick=()=>{setMute(!muted);sound()};
for (const b of document.querySelectorAll('[data-lang]')) b.onclick=()=>{
  const url=new URL(location.href);
  url.searchParams.set('lang',b.dataset.lang);
  history.replaceState(null,'',url);
  language(b.dataset.lang);
};
for (const b of document.querySelectorAll('[data-station]')) b.onclick=()=>{
  history.replaceState(null,'','#'+b.dataset.station);
  sound();
  show();
};
window.addEventListener('hashchange',show);
setMute(muted);
language(lang);
