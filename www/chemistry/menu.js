// Keep the extra experiments off the initial load. Only these local modules
// can be selected, including when the fragment came from a shared link.
const additions = {
  elements:['元素表','Elements',`
    <rect x="4" y="4" width="25" height="30" rx="3" fill="#b3dfd2"/>
    <path d="M10 11l2-2v5M13 17v11m8-11v11m-8-6h8"/>
    <path d="M29 12h9v22h-9z" fill="#f5c178"/><path d="M29 23h9"/>`],
  reaction:['变成水','React',`
    <path d="M5 19h30m-5-5 6 5-6 5"/>
    <circle cx="11" cy="8" r="5" fill="#ed704d"/><circle cx="21" cy="8" r="5" fill="#ed704d"/>
    <g fill="#fffdf4"><circle cx="8" cy="30" r="4"/><circle cx="16" cy="30" r="4"/></g>
    <path d="M32 24q-10 10 0 13 10-3 0-13" fill="#78bada"/>`],
  solution:['溶解','Dissolve',`
    <path d="M5 11h29l3 3-4 2v17q0 3-3 3H9q-3 0-3-3V14z" fill="#fffef7"/>
    <path d="M7 21q8-3 13 0t12 0v12q0 2-2 2H9q-2 0-2-2" fill="#95ced5" stroke="none"/>
    <path d="M6 16h7m-7 5h5m-5 5h7m13-1 9-22" stroke-width="2.6"/>
    <path fill="#fff" d="M17 30h4v4h-4zM23 26h4v4h-4zM17 19h3v3h-3z"/>`],
  ink:['分颜色','Inks',`
    <path d="M9 3h24v34H9z" fill="#fffdf6"/>
    <path d="M10 30h22v6H10" fill="#96d3dc" stroke="none"/><path d="M9 27h24" stroke-dasharray="3,3"/>
    <g stroke="none"><path d="M15 13v9m12-8v5" stroke="#5fae9d" stroke-width="6"/><path d="M21 12v9" stroke="#df724b" stroke-width="5"/>
    <circle cx="15" cy="9" r="3.5" fill="#e8be47"/><circle cx="27" cy="23" r="3" fill="#59509d"/></g>`],
  candle:['罩蜡烛','Candle',`
    <path d="M7 34V17a14 14 0 0 1 28 0v17" fill="#d4e7e4"/>
    <path d="M11 19q-1-8 6-11" stroke="#fff" stroke-width="3"/>
    <path d="M16 34V23h10v11z" fill="#fff7d3"/><path d="M21 10q-8 11 0 11t0-11Z" fill="#ee993d"/>
    <path d="M21 20v3M4 35h34" stroke-width="2.6"/>`],
  rust:['铁生锈','Rust',`
    <path d="m22 11-15 18-2 7 7-3 15-18" fill="#b1b9ba"/>
    <path d="m19 8 4-4 12 10-4 4z" fill="#dddcd6"/>
    <path d="M33 22q-11 13 0 14 11-1 0-14Z" fill="#87c8d7"/>
    <path d="m16 20 3 2m0-6 2 2m-11 10 3 2" stroke="#ad4c20" stroke-width="4"/>`],
  crystal:['长晶体','Crystal',`
    <path d="M21 2 4 18l17 20 17-20z" fill="#cae6e9"/>
    <path d="M4 18l14 6 3 14 17-20-20 6" fill="#7cb8c4"/>
    <path d="M4 18 21 2l-3 22z" fill="#f5fffa"/>`],
  rubber:['拉橡皮筋','Rubber',`
    <g transform="rotate(-27 21 20)">
      <rect x="2" y="11" width="38" height="18" rx="9" fill="#d97548"/>
      <rect x="6" y="15" width="30" height="10" rx="5" fill="#fff5da"/>
      <path d="M12 13h18" stroke="#ffe097"/>
    </g>`],
  kitchen:['油和水','Oil',`
    <rect x="9" y="8" width="24" height="28" rx="5" fill="#fffdf8"/>
    <rect x="8" y="4" width="26" height="6" rx="2" fill="#77aa9a"/>
    <path d="M11 16h20v9H11z" fill="#f5bc45" stroke="none"/>
    <path d="M11 25h20v6q0 3-4 3H15q-4 0-4-3" fill="#80becf" stroke="none"/>
    <circle cx="17" cy="24" r="3" fill="#f4b238"/><circle cx="25" cy="28" r="2" fill="#f4b238"/>`],
  safety:['安全检查','Safety',`
    <path d="M3 18 8 7h5l-2 11m28 0L34 7h-5l2 11" fill="#d9a063"/>
    <path d="M2 15q19-4 38 0v9q0 9-8 9h-3q-5 0-6-6h-4q-1 6-6 6h-3q-8 0-8-9z" fill="#97cece"/>
    <path d="M12 18 7 23m10-5-9 10m26-10-6 7" stroke="#fffdf2" stroke-width="2.4"/>`],
};

export function menu(nav,button) {
  for (const [id,[zh,en,icon]] of Object.entries(additions)) {
    const b=button(nav,zh);
    b.dataset.station=id;
    b.querySelector('span').dataset.en=en;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 42 40');
    svg.setAttribute('aria-hidden','true');
    svg.innerHTML=icon;
    b.prepend(svg);
  }
  const tabs=[...nav.querySelectorAll('[data-station]')];
  const open=nav.querySelector('#all');
  const dialog=document.querySelector('#experiments');
  open.onclick=()=>dialog.showModal();
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclick=e=>{ if (e.target===dialog) dialog.close(); };
  const choices=tabs.map(tab=>{
    const choice=tab.cloneNode(true);
    choice.dataset.choice=tab.dataset.station;
    delete choice.dataset.station;
    choice.onclick=()=>{dialog.close(); tab.click()};
    dialog.querySelector('div').append(choice);
    return choice;
  });

  return id=>{
    const index=tabs.findIndex(b=>b.dataset.station===id);
    // One row at a time on phones. Keep each experiment in the same
    // position when the child compares two experiments in a row.
    const row=[0,4,8,11];
    const start=row.findLast(i=>i<=index),end=row.find(i=>i>index)??tabs.length;
    for (const [i,tab] of tabs.entries()) {
      tab.setAttribute('aria-pressed',i===index);
      tab.toggleAttribute('data-near',i>=start && i<end);
      choices[i].setAttribute('aria-pressed',i===index);
    }
    return tabs[index].innerText;
  };
}

export function loadExperiment(id) {
  if (Object.hasOwn(additions,id)) return import(`./stations/${id}.js`);
}
