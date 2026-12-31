import { Studio } from './studio.js';
import { font, sheet } from './model.js';
import { sound, speak, quiet } from './audio.js';
import { origins } from './stations/origins.js';
import { evolution } from './stations/evolution.js';
import { radicals } from './stations/radicals.js';
import { pinyin } from './stations/pinyin.js';
import { printing } from './stations/printing-seal.js';

const $=selector=>document.querySelector(selector);
const en=document.documentElement.lang==='en';
const t=(zh,english)=>en && english ? english : zh;
const studio=new Studio($('#stage'));
const stations={origins,evolution,radicals,pinyin,printing};
const selected={};

function element(parent,tag,className,text='') {
  const el=document.createElement(tag);
  el.className=className;
  el.textContent=text;
  parent.append(el);
  return el;
}
function row(parent,style,caption) {
  const section=element(parent,'div','');
  if (caption) element(section,'div','caption',caption);
  return element(section,'div','row '+style);
}
function pick(parent,key,items,initial,choose,style='',caption) {
  const container=row(parent,style,caption);
  container.dataset.group=key;
  const mark=value=>{
    for (const b of container.children) b.setAttribute('aria-pressed',b.dataset.value===String(value));
  };
  for (const item of items) {
    const [value,zh,english]=Array.isArray(item)?item:[item,item];
    const b=element(container,'button','',t(zh,english));
    b.dataset.value=value;
    if (style==='tiles') {
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const use=document.createElementNS(svg.namespaceURI,'use');
      use.setAttribute('href','#'+value);
      svg.append(use);
      b.prepend(svg);
    }
    b.onclick=()=>{ mark(value); sound('click'); choose(value); };
  }
  mark(initial);
  return mark;
}
const ui={
  s:studio,t,
  title(zh,english,hint,hintEn,words) {
    $('#title').textContent=t(zh,english);
    $('#hint').textContent=t(hint,hintEn);
    studio.canvas.setAttribute('aria-label',t(zh,english)+' · '+t(hint,hintEn));
    ui.cue(words);
  },
  cue(words) {
    $('#listen').onclick=()=>speak(typeof words==='function'?words():words);
  },
  read(text) { $('#reading').textContent=text; },
  pick(...args) { return pick($('#controls'),...args); },
  actions(...buttons) {
    const container=row($('#controls'),'actions');
    for (const [key,text,handler,primary] of buttons) {
      const b=element(container,'button',primary?'primary':'',text);
      b.id=key;
      b.onclick=handler;
    }
    return Object.fromEntries([...container.children].map(b=>[b.id,b]));
  },
  range(key,title,value,max,change) {
    const input=element(row($('#controls'),'track'),'input','');
    input.type='range';input.min=0;input.max=max;input.value=value;input.id=key;
    input.setAttribute('aria-label',title);
    input.oninput=()=>change(+input.value);
    return input;
  },
};

let selection=0;
async function mount(station,mode=selected[station] || stations[station][0][0]) {
  const ticket=++selection;
  const modes=stations[station];
  const [,,,build,letters]=modes.find(([id])=>id===mode);
  // The textures and raised type are made once. Shape the lesson text first
  // so the browser requests only slices missing from the local font stack.
  if (letters) {
    const probe=sheet(1);
    probe.font='bold 32px '+font;
    probe.measureText(letters);
    if (document.fonts.status==='loading') {
      await document.fonts.ready;
      if (ticket!==selection) return;
    }
  }
  selected[station]=mode;
  quiet();
  studio.clear();
  const article=$('article');
  article.dataset.station=station;
  article.dataset.mode=mode;
  for (const tab of document.querySelectorAll('[data-station]:is(button)')) {
    tab.setAttribute('aria-pressed',tab.dataset.station===station);
  }
  $('#modes').replaceChildren();
  $('#controls').replaceChildren();
  $('#practice').hidden=station!=='pinyin';
  if ($('#practice').hidden) $('#practice').open=false;
  const first=station==='origins';
  pick($('#modes'),'mode',modes,mode,next=>mount(station,next),first?'tiles':'',
    first?t('换个载体','Choose a surface'):null);
  build(ui);
}
for (const tab of document.querySelectorAll('nav button')) tab.onclick=()=>{
  sound('click');
  mount(tab.dataset.station);
};
$('#why').onclick=()=>speak('马铭，学会汉字，你就能读懂路牌和故事书，还能给未来的自己写一封秘密信！');
$('#reason').onclick=()=>speak('拼音是汉字的声音地图，有了它，你能读新书里的生字、查字典，还能在电脑上打字！');
mount('origins');
