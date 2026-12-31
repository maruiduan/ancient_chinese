// Load a station only when selected. Keep the charts independent of WebGL.
import { element, svgElement } from './ui.js';

export const missions = {
  falcon:   { load: () => import('./labs/falcon.js'), webgl: true },
  starship: { load: () => import('./labs/starship.js'), webgl: true },
  docking:  { load: () => import('./labs/docking.js'), webgl: true },
  apollo:   { load: () => import('./labs/apollo.js'), webgl: true },
  thrust:   { load: () => import('./labs/thrust.js') },
  webb:     { load: () => import('./labs/webb.js'), webgl: true },
  relay:    { load: () => import('./labs/relay.js') },
  rovers:   { load: () => import('./labs/rovers.js'), webgl: true },
  voyager:  { load: () => import('./labs/voyager.js') },
  nightsky: { load: () => import('./labs/nightsky.js') },
  comet:    { load: () => import('./labs/comet.js') },
};

// The middle column is the engraved line work, the last is the accent.
const sections = {
  flight: [
    ['falcon','猎鹰 9','Falcon 9','M15 4h6v19h-6zM15 18l-6 10m12-10 6 10M3 28h30l-4 4H7zM12 8h12','M14 4h8v5h-8zm2 19h4l-2 4z'],
    ['starship','星舰','Starship','M3 3h5v29H3zM3 11l5-7M3 21l5-8M3 31l5-8M16 14Q16 5 21 2q5 3 5 12v17H16zM16 13h10M16 20H8m18 0h6','M16 7l-5 6v3l5-2zm10 0 5 6v3l-5-2zM15 23l-5 7h5zm12 0 5 7h-5z'],
    ['docking','对接','Dock','M2 6h8v13H2zm24 0h8v13h-8zM10 13h16M15 7h6v11h-6zM13 30l2-5h6l2 5v3H13z','M17 20h2v4h-2zm0-12h2v9h-2zM3 12h6v2H3zm24 0h6v2h-6z'],
    ['apollo','登月','Apollo','M4 31q14-5 28 0M14 24V12l4-6 4 6v12zM18 1v5M14 12h8M14 18h8M14 21l-4 4h4m8-4 4 4h-4','M15 24h6l-3 7zM27 4a5 5 0 1 0 5 7q-7 2-5-7'],
    ['thrust','推力','Thrust','M17 4v24m-6-18 6-6 6 6M7 17v10m-4-4 4 4 4-4M2 32h32','M23 18h4V9h3v9h4l-5.5 6z'],
  ],
  explore: [
    ['webb','韦布','Webb','M10 4h6l3 5-3 5h-6L7 9zm9 5h6l3 5-3 5h-6l-3-5m-6 0-3 5 3 5h6l3-5M2 28l15-3 17 3-17 5z','M11 6h4l2 3-2 3h-4L9 9zm9 5h4l2 3-2 3h-4l-2-3zm-9 5h4l2 3-2 3h-4l-2-3z'],
    ['relay','鹊桥','Relay','M10 10a11 11 0 1 0 14 14Q9 25 10 10zM20 4a12 12 0 0 1 12 12M20 9a7 7 0 0 1 7 7','M23 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
    ['rovers','火星车','Rovers','M5 16h26l-3 6H8zM11 16V7M8 4h9v5H8zM5 27l9-5 4 5 5-5 8 5M23 16l6-7 4 2','M9 28a4 4 0 1 1-8 0 4 4 0 0 1 8 0m13 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0m13 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
    ['voyager','旅行者','Voyager','M4 4a13 13 0 0 0 18 18zM9 24l-5 8m9-8 7 8m-1-9 15 4M11 11l10-7-4 13','M24 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 23l7 2-2 5-7-3z'],
    ['nightsky','星空','Stars','M3 8l10 12 8-11 10 12M13 20l1 11M21 9l6-6','M6 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0m10 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0m8-11a3 3 0 1 1-6 0 3 3 0 0 1 6 0m7 6 1.7 4 4.3 2-4.3 1.7L31 27l-1.7-4.3L25 21l4.3-2z'],
    ['comet','彗星','Comets','M4 20Q12 9 33 3L16 21m1-6 8-6M4 20a8 8 0 1 0 12 1M21 21l9-6','M14 25a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
  ],
};

// Local to this browser, like the language preference. Resetting a simulation
// lets the child retry it while keeping the discovery star.
const tabs = new Map();
const progressKey = id => 'lucca-astrophysics-star-' + id;
export function earnStar(id) {
  const tab = tabs.get(id);
  if (!tab || tab.hasAttribute('data-star')) return;
  tab.setAttribute('data-star','');
  try { localStorage.setItem(progressKey(id),'1'); } catch { /* Private browsing */ }
}

export function missionMenu(labs, groups) {
  for (const [section, items] of Object.entries(sections)) {
    for (const [id,zh,en,d,accent] of items) {
      const tab = element('button');
      tab.dataset.lab = id;
      tab.dataset.section = section;
      tabs.set(id,tab);
      try {
        if (localStorage.getItem(progressKey(id)) === '1') tab.setAttribute('data-star','');
      } catch { /* Private browsing */ }
      const svg = svgElement('svg', { viewBox:'0 0 36 36', 'aria-hidden':true });
      svg.append(svgElement('path',{d}),svgElement('path',{d:accent,class:'accent'}));
      const label = element('span','',zh);
      label.dataset.en = en;
      tab.append(svg,label);
      labs.append(tab);
    }
  }
  const last = { basics:'orbits', flight:'falcon', explore:'webb' };
  for (const b of groups.children) {
    b.onclick = () => labs.querySelector('[data-lab="' + last[b.dataset.section] + '"]').click();
  }
  return id => {
    const tab = labs.querySelector('[data-lab="' + id + '"]');
    const section = tab.dataset.section || 'basics';
    last[section] = id;
    labs.dataset.section = section;
    for (const b of groups.children) b.setAttribute('aria-pressed', b.dataset.section === section);
    for (const b of labs.children) b.hidden = (b.dataset.section || 'basics') !== section;
  };
}
