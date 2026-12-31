import { studio } from './studio.js';
import { speak, setMuted, silence, sound } from './audio.js';
import { tree } from './labs/tree-of-life.js';
import { cell } from './labs/cell-factory.js';
import { dna } from './labs/dna-heredity.js';
import { immune } from './labs/virus-immune.js';
import { fieldGuide, illustrate } from './field.js';

const $ = selector=>document.querySelector(selector);
const labs={ tree,cell,dna,immune };
const plates=['scope','seed','leaf','flower','animals','cycles','foodweb','fossil'];
const states=new Map();
const controls=$('#controls'), modes=$('#modes'), badges=$('#badges'), lab=$('#lab');
let lang=new URL(location.href).searchParams.get('lang'), voice, muted=false;
try {
  if (!['zh','en'].includes(lang)) lang=localStorage.getItem('lucca-lang');
  muted=localStorage.getItem('biology-muted')==='true';
} catch { /* Both switches work without storage. */ }
const t=(zh,en)=>lang==='en'?en:zh;
let stage;
const selectGuide=fieldGuide(t);

function el(tag,text='',className='') {
  const node=document.createElement(tag);
  node.textContent=text;
  node.className=className;
  return node;
}
function button(parent,text,action,icon) {
  const b=el('button',text);
  if (icon) {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg'), use=document.createElementNS(ns,'use');
    svg.setAttribute('aria-hidden','true');
    use.setAttribute('href','#'+icon);
    svg.append(use);
    b.prepend(svg);
  }
  b.addEventListener('click',action);
  parent.append(b);
  return b;
}
function choices(items,selection,select) {
  const row=el('div','','choices');
  controls.append(row);
  for (const item of items) {
    const b=button(row,t(...(item.group || item.short || item.name)),()=>select(item.id),item.id);
    b.dataset.item=item.id;
    b.setAttribute('aria-label',t(...(item.group||item.name)));
  }
  function mark(id) {
    for (const b of row.children) b.setAttribute('aria-pressed',b.dataset.item===id);
  }
  mark(selection);
  return mark;
}
function segments(items,selected,change) {
  lab.dataset.mode=selected;
  for (const [id,zh,en] of items) {
    const b=button(modes,t(zh,en),()=>{
      if (id!==selected) {
        sound();
        change(id);
        mount();
        modes.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      }
    });
    b.className='segment';
    b.dataset.mode=id;
    b.setAttribute('aria-pressed',selected===id);
  }
}
function caption(title,role,line,number) {
  $('#eyebrow').textContent=role;
  if (number) $('#eyebrow').prepend(el('b',number));
  $('#title').textContent=title;
  voice=line;
  $('#listen').title=line;
  stage?.label(title+' · '+role);
}
function badge(text,yes) {
  const span=el('span',text);
  if (yes!==undefined) {
    span.prepend(el('b',yes?'✓':'×',yes?'yes':'no'));
    span.setAttribute('aria-label',text+' '+(yes?t('有','yes'):t('无','no')));
  }
  badges.append(span);
}
function hear(cue) {
  sound(cue);
  speak(voice);
}
function mount() {
  silence();
  const hash=location.hash.slice(1);
  const id=Object.hasOwn(labs,hash)||plates.includes(hash)?hash:'cell';
  for (const tab of document.querySelectorAll('[data-lab]')) tab.setAttribute('aria-pressed',tab.dataset.lab===id);
  lab.dataset.active=id;
  lab.dataset.mode='';
  if (!states.has(id)) states.set(id,{});
  for (const block of [controls,badges,modes]) block.replaceChildren();
  const guide=selectGuide(plates.includes(id)?id:null);
  if (guide) {
    $('#hint').hidden=true;
    return illustrate({stage,guide,s:states.get(id),caption,sound},
      import(`./labs/${id}.js`).then(module=>module[id]));
  }
  $('#hint').hidden=false;
  stage ??= studio($('#stage'),mount);
  stage.mount(view=>{
    const model=labs[id]({ ...view,state:states.get(id),controls,badges,modes,
      el,t,button,choices,segments,caption,badge,hear });
    $('#hint').hidden=!!model.fixed;
    return model;
  });
}
function language(next) {
  lang=next==='en'?'en':'zh';
  document.documentElement.lang=t('zh-CN','en');
  for (const n of document.querySelectorAll('[data-en],[data-label]')) {
    if (n.dataset.label) {
      n.dataset.zh ??= n.getAttribute('aria-label');
      n.setAttribute('aria-label',t(n.dataset.zh,n.dataset.label));
    } else {
      const key=n.tagName==='META'?'content':'textContent';
      n.dataset.zh ??= n[key];
      n[key]=t(n.dataset.zh,n.dataset.en);
    }
  }
  $('#home').href=t('/','/?lang=en');
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed',b.dataset.lang===lang);
  try { localStorage.setItem('lucca-lang',lang); } catch {}
  mount();
}
function mute(value) {
  muted=value;
  setMuted(value);
  $('#mute').setAttribute('aria-pressed',value);
  $('#mute use').setAttribute('href',value?'#quiet':'#speaker');
  $('#listen').disabled=value;
  try { localStorage.setItem('biology-muted',String(value)); } catch {}
}
$('#mute').onclick=()=>{ mute(!muted); sound(); };
$('#listen').onclick=()=>hear('pop');
$('#reset').onclick=()=>{
  const state=states.get(lab.dataset.active);
  states.set(lab.dataset.active,{ mode:state.mode });
  sound();
  mount();
};
for (const tab of document.querySelectorAll('[data-lab]')) tab.onclick=()=>{
  history.replaceState(null,'','#'+tab.dataset.lab);
  sound();
  mount();
};
for (const b of document.querySelectorAll('[data-lang]')) b.onclick=()=>{
  const url=new URL(location.href);
  url.searchParams.set('lang',b.dataset.lang);
  history.replaceState(null,'',url);
  language(b.dataset.lang);
};
window.addEventListener('hashchange',mount);
window.addEventListener('pagehide',silence);
mute(muted);
language(lang);
