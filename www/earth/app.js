import { T } from './craft.js';
import { studio } from './studio.js';
import { mute, sound } from './audio.js';
import { volcano } from './stations/volcano.js';
import { quake } from './stations/quake.js';
import { rain } from './stations/rain.js';
import { fossils } from './stations/fossils.js';

const $ = selector => document.querySelector(selector);
const tabs = [...document.querySelectorAll('[data-station]')];
const stations = {
  volcano: {build:volcano,title:['板块与火山剖面台','Plates & Volcanoes'],hint:['把两边的板块往中间推。','Drag the plates together.']},
  quake: {build:quake,title:['地震波与抗震建筑台','Quakes & Buildings'],hint:['点一下震源，看哪座楼摇得小。','Tap the red spot to shake the towers.']},
  rain: {build:rain,title:['地形雨与水循环沙盘','Mountain Rain'],hint:['上下拖动山峰，看看雨下在哪边。','Lift the peak to make rain.']},
  fossils: {build:fossils,title:['化石地层与岩石循环台','Fossils & Rocks'],hint:['刷一刷岩层，找出三件化石。','Brush away rock to find fossils.']},
};
const canvas=$('canvas');
const stage=studio(canvas,select);
let lang=new URL(location.href).searchParams.get('lang'), muted=false, active;
try {
  if (!['en','zh'].includes(lang)) lang=localStorage.getItem('lucca-lang');
  muted=localStorage.getItem('earth-muted')==='true';
} catch { /* Settings are optional. */ }
const t=(zh,en)=>lang==='en'?en:zh;
function showText(selector,value) {
  const node=$(selector);
  if (node.textContent!==value) node.textContent=value;
}
const announce=value=>showText('#status',value);
function select() {
  const id=location.hash.slice(1);
  active=Object.hasOwn(stations,id)?id:'volcano';
  const station=stations[active];
  const index=tabs.findIndex(tab=>tab.dataset.station===active);
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===index));
  $('article').dataset.active=active;
  const available=!!stage?.available;
  for (const item of document.querySelectorAll('[data-for]')) {
    item.hidden=item.dataset.for!==active || (!available && item.closest('#stage'));
  }
  showText('#number','0'+(index+1));
  showText('#title',t(...station.title));
  showText('#hint span',t(...station.hint));
  canvas.setAttribute('aria-label',t(...station.title));
  canvas.setAttribute('aria-hidden',!available);
  $('#controls').disabled=$('#reset').disabled=$('#mute').disabled=!available;
  $('#hint').hidden=!available;
  $('#unavailable').hidden=available;
  announce(available?'':$('#unavailable').textContent);
  if (!available) return;
  // Construct each model just once. Inactive assemblies are detached from
  // the scene and keep their controls and discoveries when Lucca returns.
  if (!station.model) {
    const root=new T.Group();
    station.model=station.build({root,$,showText,t,sound,announce});
    station.model.root=root;
    station.model.reset();
  }
  stage.show(station.model);
}
function language(next) {
  lang=next==='en'?'en':'zh';
  document.documentElement.lang=t('zh-CN','en');
  for (const node of document.querySelectorAll('[data-en],[data-label]')) {
    if (node.dataset.label) {
      node.dataset.zh ??= node.getAttribute('aria-label');
      node.setAttribute('aria-label',t(node.dataset.zh,node.dataset.label));
    } else {
      const key=node.tagName==='META'?'content':'textContent';
      node.dataset.zh ??= node[key];
      node[key]=t(node.dataset.zh,node.dataset.en);
    }
  }
  for (const button of document.querySelectorAll('[data-lang]')) button.setAttribute('aria-pressed',button.dataset.lang===lang);
  $('#home').href=t('/','/?lang=en');
  try { localStorage.setItem('lucca-lang',lang); } catch {}
  select();
}
function setMuted(value) {
  muted=value;
  mute(value);
  $('#mute').setAttribute('aria-pressed',value);
  $('#mute use').setAttribute('href',value?'#quiet':'#speaker');
  try { localStorage.setItem('earth-muted',String(value)); } catch {}
}
$('#mute').onclick=()=>{setMuted(!muted); sound();};
$('#reset').onclick=()=>{
  sound();
  stations[active].model?.reset();
  select();
};
for (const tab of tabs) tab.onclick=()=>{
  history.replaceState(null,'','#'+tab.dataset.station);
  if (stage?.available) sound();
  select();
};
for (const button of document.querySelectorAll('[data-lang]')) button.onclick=()=>{
  const url=new URL(location.href);
  url.searchParams.set('lang',button.dataset.lang);
  history.replaceState(null,'',url);
  language(button.dataset.lang);
};
window.addEventListener('hashchange',select);
setMuted(muted);
language(lang);
