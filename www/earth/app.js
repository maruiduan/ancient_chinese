import { T } from './craft.js';
import { studio } from './studio.js';
import { diagram } from './diagram.js';
import { exhibits, register } from './catalog.js';
import { mute, sound } from './audio.js';
import { volcano } from './stations/volcano.js';
import { quake } from './stations/quake.js';
import { rain } from './stations/rain.js';
import { fossils } from './stations/fossils.js';

const $ = selector => document.querySelector(selector);
const showTopic=register($);
const tabs = [...document.querySelectorAll('[data-station]')];
const stations = {
  volcano: {build:volcano,hint:['往中间推，看火山喷发。','Push the plates together.']},
  quake: {build:quake,hint:['点红圈，看哪座楼摇得轻。','Tap the red spot to shake the towers.']},
  rain: {build:rain,hint:['拖高山峰，雨下在哪边？','Lift the peak to make rain.']},
  fossils: {build:fossils,hint:['刷开岩层，找三件化石。','Brush away rock to find fossils.']},
  ...Object.fromEntries(exhibits.map(station=>[station.id,station])),
};
const solid=$('canvas'), paper=solid.cloneNode();
const flat=diagram(paper,$('#stage'));
let stage, lang=new URL(location.href).searchParams.get('lang'), muted=false, active;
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
  const next=Object.hasOwn(stations,id)?id:'volcano';
  if (active!==next) $('#guide').open=false;
  active=next;
  const station=stations[active];
  showTopic(active);
  const index=tabs.findIndex(tab=>tab.dataset.station===active);
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===index));
  $('article').dataset.active=active;
  const canvas=station.flat ? paper : solid;
  if (!canvas.isConnected) {
    (station.flat ? stage : flat)?.show(null);
    $('#stage canvas').replaceWith(canvas);
  }
  if (!station.flat && stage===undefined) stage=studio(solid,select);
  const view=station.flat ? flat : stage;
  const available=station.flat || !!stage?.available;
  for (const item of document.querySelectorAll('[data-for]')) {
    item.hidden=item.dataset.for!==active || (!available && item.closest('#stage'));
  }
  showText('#hint span',t(...station.hint));
  canvas.setAttribute('aria-label',tabs[index].textContent);
  canvas.setAttribute('aria-hidden',!available);
  $('#controls').disabled=$('#reset').disabled=$('#mute').disabled=!available;
  $('#hint').hidden=!available;
  $('#unavailable').hidden=available;
  announce(available?'':$('#unavailable').textContent);
  if (!available) return;
  // Construct each model just once. Inactive assemblies are detached from
  // the scene and keep their controls and discoveries when Lucca returns.
  if (!station.model) {
    const root=station.flat ? null : new T.Group();
    station.model=station.build({root,$,showText,t,sound,announce,refresh:view.refresh});
    station.model.root=root;
    station.model.reset();
  }
  view.show(station.model);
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
  if (stage?.available || stations[tab.dataset.station].flat) sound();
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
