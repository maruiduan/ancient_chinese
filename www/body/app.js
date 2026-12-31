import { studio } from './studio.js';
import { loadSpecimen } from './anatomy.js';
import { mute, unlock, sound } from './audio.js';
import { heart } from './stations/heart.js';
import { lungs } from './stations/lungs.js';
import { eye } from './stations/eye.js';
import { motion } from './stations/motion.js';
import { teeth } from './stations/teeth.js';
import { brain } from './stations/brain.js';
import { fieldGuide, illustrate } from '../biology/field.js';

const $=selector=>document.querySelector(selector);
const all=selector=>document.querySelectorAll(selector);
const additions={teeth,digestion:illustrate,brain,hygiene:illustrate};
const labs={heart,lungs,eye,motion,...additions};
const states=new Map(), specimens=new Map();
const mechanism={heart:['看血流','Flow'], lungs:['做实验','Experiment'], eye:['看对焦','Focus']};
const toggle=$('#specimen');
let stage;
const lab=$('#lab');
let lang=new URL(location.href).searchParams.get('lang'), muted=true;
try {
  if (!['zh','en'].includes(lang)) lang=localStorage.getItem('lucca-lang');
  muted=localStorage.getItem('body-muted')!=='false';
} catch { /* Storage is optional. */ }
const t=(zh,en)=>lang==='en'?en:zh;
const selectGuide=fieldGuide(t);
const pressed=(button,on)=>button.setAttribute('aria-pressed',on);
function caption(title,hint) {
  $('#title').textContent=title;
  $('#hint').textContent=hint;
  $('#stage canvas').setAttribute('aria-label',title+' · '+hint+' · '+t('拖动背景旋转','Drag the background to turn'));
}
function reading(value,unit='') {
  for (const [id,text] of [['#value',String(value)],['#unit',unit]]) {
    const node=$(id);
    if (node.textContent!==text) node.textContent=text;
  }
}
function key(...entries) {
  $('#key').replaceChildren(...entries.map(([color,title])=>{
    const span=document.createElement('span');
    span.className=color;
    span.textContent=title;
    return span;
  }));
}
function mount(reset=false) {
  const hash=location.hash.slice(1);
  const id=Object.hasOwn(labs,hash)?hash:'heart';
  if (!states.has(id) || reset) states.set(id,{
    mode:states.get(id)?.mode||'arm', anatomy:states.get(id)?.anatomy??(id==='heart'),
  });
  const state=states.get(id);
  const mode=id==='motion'?state.mode:id;
  for (const b of all('[data-lab]')) pressed(b,b.dataset.lab===id);
  for (const b of all('button[data-mode]')) pressed(b,b.dataset.mode===mode);
  for (const n of all('#notes section[id]')) n.hidden=n.id!==mode+'-notes';
  $('#pause-heart').hidden=id!=='heart';
  $('#trace').toggleAttribute('hidden',id!=='heart');
  $('#arm-controls').hidden=mode!=='arm';
  $('#hammer').hidden=mode!=='reflex';
  $('#number').textContent='0'+(Object.keys(labs).indexOf(id)+1);
  lab.dataset.active=id;
  lab.dataset.mode=mode;
  const guide=selectGuide(Object.hasOwn(additions,id)?id:null);
  if (labs[id]===illustrate) {
    for (const row of all('#controls > div')) row.hidden=row!==guide.controls;
    toggle.hidden=$('.instruments').hidden=true;
    lab.removeAttribute('data-anatomy');
    return illustrate({stage,guide,s:state,caption,sound},
      import(`./stations/${id}.js`).then(module=>module[id]));
  }
  toggle.onclick=()=>{ state.anatomy=!state.anatomy; mount(); };
  stage ??= studio($('#stage'));
  stage.mount(view=>{
    const available=view.webgl && specimens.has(id);
    const specimen=available && state.anatomy ? specimens.get(id).clone() : null;
    if (view.webgl && !available) loadSpecimen(id)?.then(model=>{
      if (!model || specimens.has(id)) return;
      specimens.set(id,model);
      if (lab.dataset.active!==id || $('#stage canvas').dataset.renderer!=='webgl') return;
      if (states.get(id).anatomy) mount();
      else toggle.hidden=false;
    });
    toggle.hidden=!available;
    toggle.textContent=specimen?t(...mechanism[id]):t('看结构','Anatomy');
    lab.toggleAttribute('data-anatomy',!!specimen);
    const eyeView=specimen && id==='eye';
    const controls=eyeView?'eye-angles':id+'-controls';
    for (const row of all('#controls > div')) row.hidden=row!==guide?.controls && row.id!==controls;
    guide?.controls.replaceChildren();
    $('.instruments').hidden=!!eyeView;
    $('#projection')?.remove();
    key();
    return labs[id]({...view,...guide,$,t,s:state,pressed,caption,reading,key,sound,specimen});
  });
}
function language(next) {
  lang=next==='en'?'en':'zh';
  document.documentElement.lang=t('zh-CN','en');
  for (const n of all('[data-en],[data-label]')) {
    if (n.dataset.label) {
      n.dataset.zh ??= n.getAttribute('aria-label');
      n.setAttribute('aria-label',t(n.dataset.zh,n.dataset.label));
    } else {
      const prop=n.tagName==='META'?'content':'textContent';
      n.dataset.zh ??= n[prop];
      n[prop]=t(n.dataset.zh,n.dataset.en);
    }
  }
  $('#home').href=t('/','/?lang=en');
  for (const b of all('[data-lang]')) pressed(b,b.dataset.lang===lang);
  try { localStorage.setItem('lucca-lang',lang); } catch {}
  mount();
}
function setMuted(value) {
  muted=value;
  mute(value);
  pressed($('#mute'),value);
  $('#mute use').setAttribute('href',value?'#quiet':'#speaker');
  try { localStorage.setItem('body-muted',String(value)); } catch {}
}
document.addEventListener('pointerdown',unlock,true);
document.addEventListener('keydown',unlock,true);
document.addEventListener('click',e=>{
  if (e.target.closest('button:not(#pulse,#hammer)')) sound();
  stage?.request();
});
lab.addEventListener('input',()=>stage?.request());
$('#mute').onclick=()=>{ setMuted(!muted); unlock(); };
$('#reset').onclick=()=>mount(true);
for (const tab of all('[data-lab]')) tab.onclick=()=>{
  history.replaceState(null,'','#'+tab.dataset.lab);
  mount();
};
for (const b of all('button[data-mode]')) b.onclick=()=>{
  states.get('motion').mode=b.dataset.mode;
  mount();
};
for (const b of all('[data-lang]')) b.onclick=()=>{
  const url=new URL(location.href);
  url.searchParams.set('lang',b.dataset.lang);
  history.replaceState(null,'',url);
  language(b.dataset.lang);
};
window.addEventListener('hashchange',()=>mount());
setMuted(muted);
language(lang);
