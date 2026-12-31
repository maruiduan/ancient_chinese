import { exhibit as layers } from './stations/layers.js';
import { exhibit as minerals } from './stations/minerals.js';
import { exhibit as water } from './stations/water.js';
import { exhibit as clouds } from './stations/clouds.js';
import { exhibit as air } from './stations/air.js';
import { exhibit as climate } from './stations/climate.js';
import { exhibit as tides } from './stations/tides.js';
import { exhibit as river } from './stations/river.js';
import { exhibit as maps } from './stations/maps.js';
import { exhibit as depths } from './stations/depths.js';

export const exhibits=[layers,minerals,water,air,clouds,climate,river,tides,depths,maps];

const topics=[
  ['岩石与地心','Solid Earth',['volcano','quake','layers','fossils','minerals']],
  ['天空与天气','Weather',['air','clouds','rain','climate']],
  ['山河与海洋','Land & sea',['maps','river','water','tides','depths']],
];
const icons={
  layers:'<path fill="#69a8b9" d="M23 2a18 18 0 1 0 18 18H23Z"/><path fill="#8eb472" d="M10 8l7 2 1 6-5 2 2 3 5 1-3 10-3-8-4-6-4-1Z"/><path fill="#e58552" d="M23 2a18 18 0 0 1 18 18H23Z"/><path fill="#f6c35f" d="M23 10a10 10 0 0 1 10 10H23Z"/><circle cx="23" cy="20" r="4" fill="#ffe8bd"/>',
  minerals:'<path fill="#84bcb3" d="M11 34 5 19l3-9 8 5 7 19Z"/><path fill="#a79bc5" d="M14 34V11L22 2l8 9v23Z"/><path fill="#dcd2e7" d="M14 11 22 2v14Z"/><path fill="#fdf5dd" d="M22 34l5-14 10-6 2 11-6 9Z"/><path d="M22 34V16l8-5M28 34l5-10 4-10m-4 10-6-4"/><path fill="#c4975f" d="M5 34q17-5 34-1l-2 4H5Z"/>',
  water:'<path fill="#ddb27b" d="M2 18h40v18H2z"/><path fill="#83b7bc" d="M2 27q10 3 20 2t20-5v12H2z"/><path fill="#f9ecd7" d="M17 13h10v20H17z"/><path fill="#ac6350" d="M11 11 22 3l11 8Z"/><path d="M14 11v7m16-7v7m-8-7v9m-3 2h6l-1 5h-4Z"/><path d="M4 18h10m16 0h10" stroke="#54724f" stroke-width="3"/>',
  air:'<path fill="#8fc6c8" d="M9 38a13 13 0 0 1 26 0Z"/><path stroke="#3b7375" d="M3 34a20 20 0 0 1 12-14m17 2a20 20 0 0 1 9 12"/><path fill="#e8985a" d="M16 11a8 8 0 1 1 16 0q0 4-6 10h-4q-6-6-6-10Z"/><path fill="#fae1a0" d="M24 3q6 6 0 18-6-12 0-18Z"/><path d="M22 24h4"/>',
  clouds:'<path fill="#d0e3e3" d="M9 25a7 7 0 0 1 0-14 10 10 0 0 1 19-1 6 6 0 0 1 7 4 6 6 0 1 1 0 11Z"/><path stroke="#46888e" d="M9 36h13a3 3 0 1 0-3-3M2 31h9a8 8 0 0 0 4-1M29 30h9a3 3 0 1 1-3 3"/>',
  climate:'<circle fill="#f9bc4e" cx="32" cy="11" r="8"/><circle fill="#87b7c3" cx="18" cy="23" r="15"/><path fill="#8eb472" d="M5 16q13 6 26 0 4 7 0 14-13 6-26 0-4-7 0-14Z"/><path d="M3 22q15 7 30 0M18 8q-15 14 0 30 15-14 0-30"/>',
  river:'<path fill="#9cb481" d="m2 22 8-13 8 6 8-12 16 20v12H2Z"/><path fill="#fdf6e4" d="m19 13 7-10 8 10-5-2-3 3-3-3Z"/><path fill="#88c4cf" d="M19 16q-10 5 5 6c22 1 6 9-4 14H7c45-14-16-6 12-20Z"/>',
  tides:'<path fill="#efbf61" d="M18 3a11 11 0 1 0 12 13A11 11 0 0 1 18 3Z"/><path fill="#80b9c6" d="M2 29q6 0 12-3 10 6 17-4t11 1q-9-1-6 6l6 4v3H2Z"/><path d="M6 33q5 0 8-2 9 6 17-1"/>',
  depths:'<path fill="#f3b856" d="M6 24q0-11 15-11h7a11 11 0 0 1 0 22h-7Q6 35 6 24Z"/><circle cx="28" cy="24" r="7" fill="#a0d0d5"/><path d="M18 12V5h8v4h-4v3M2 18v12m0-6h4m6-2h4m-4 4h4"/><circle cx="36" cy="6" r="3" fill="#cce4db"/>',
  maps:'<path fill="#f1da9e" d="M3 8l12-4 13 4 13-4v28l-13 4-13-4-12 4Z"/><path d="M15 4v28M28 8v28"/><circle fill="#fdf8e9" cx="22" cy="20" r="13"/><path fill="#c25842" d="m17 23 10-12v7Z"/><path fill="#73a6b0" d="m17 23 10-5-10 11Z"/>',
};

// Keep the same markup, localization and controls for original and new stations.
export function register($) {
  const nav=$('nav');
  for (const {id,title,readings,controls,guide,credits} of exhibits) {
    nav.insertAdjacentHTML('beforeend',`<button data-station="${id}"><svg aria-hidden="true" viewBox="0 0 44 40">${icons[id]}</svg><span data-en="${title[1]}">${title[0]}</span></button>`);
    $('#stage').insertAdjacentHTML('beforeend',`<div hidden class="readings" data-for="${id}">${readings}</div>`);
    $('#controls').insertAdjacentHTML('beforeend',`<div hidden data-for="${id}">${controls}</div>`);
    const p=document.createElement('p');
    p.hidden=true;
    p.dataset.for=id;
    const explanation=document.createElement('span');
    explanation.textContent=guide[0];
    explanation.dataset.en=guide[1];
    p.append(explanation);
    for (const [label,url] of credits ?? []) {
      const a=document.createElement('a');
      a.href=url;
      a.textContent=label;
      p.append(' ',a);
    }
    $('#guide').append(p);
  }
  const groups=document.createElement('div');
  groups.id='topics';
  groups.setAttribute('role','group');
  groups.setAttribute('aria-label','实验主题');
  groups.dataset.label='Topics';
  nav.before(groups);
  const sections=topics.map(([zh,en,ids])=>{
    const button=document.createElement('button');
    button.textContent=zh;
    button.dataset.en=en;
    groups.append(button);
    const members=ids.map(id=>$('[data-station="'+id+'"]'));
    nav.append(...members);
    let last=members[0];
    button.onclick=()=>last.click();
    return active=>{
      const selected=ids.indexOf(active);
      if (selected!==-1) last=members[selected];
      button.setAttribute('aria-pressed',selected!==-1);
      for (const member of members) member.toggleAttribute('data-current',selected!==-1);
    };
  });
  return active=>sections.forEach(update=>update(active));
}
