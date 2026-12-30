// Instrument miniatures share an enamel and brass palette.
const drawings = {
  binary: `<path d="M16 1v2M4 6l2 2m22-2-2 2M1 16h3m24 0h3" stroke="#e8a02f" stroke-width="2.4"/>
    <path fill="#ffd65d" d="M11 23c0-3-4.7-4.9-4.7-10a9.7 9.7 0 1 1 19.4 0c0 5.1-4.7 7-4.7 10z"/>
    <path d="M10 13q0-4 4-6" stroke="white" stroke-width="3"/>
    <path d="M16 23v-7l-3-3m3 3 3-3"/><rect fill="#f7ecd3" x="11" y="22" width="10" height="5" rx="1.5"/>
    <path d="M14 29h4"/> `,
  gates: `<path d="M9 2v28m7 0V2m7 0v28M2 9h28m0 7H2m0 7h28" stroke-width="3"/>
    <rect x="5" y="5" width="22" height="22" rx="4" fill="#56afa2"/><rect x="9" y="9" width="14" height="14" rx="2" fill="#ddf4dc"/>
    <path d="M13 13h3a3 3 0 0 1 0 6h-3zm6 3h3" fill="#f8bd44"/>`,
  origins: `<rect x="2" y="4" width="28" height="24" rx="3" fill="#d28a4c"/><path fill="#fff1c6" d="M5 7h22v18H5z"/>
    <path d="M10 7v18m6-18v18m6-18v18M5 13h22"/>
    <path d="M8.8 10h2.4m3.6 0h2.4m3.6 0h2.4M8.8 17h2.4m3.6 5h2.4m3.6-6h2.4" stroke-width="3.2" stroke="#d2522d"/>
    <path d="M8.8 22h2.4m3.6-5h2.4m3.6 4h2.4" stroke-width="3.2" stroke="#288379"/>`,
  search: `<rect x="3" y="3" width="26" height="25" rx="3" fill="#e7a157"/>
    <path d="M16 4v24M3 15.5h26M7 9h4m10 0h4M7 21h4m10 0h4M7 29v1m18-1v1"/>
    <path d="M8 6h4m8 0h4M8 18h4m8 0h4" stroke="#ffde88"/>`,
  silicon: `<path fill="#7dbacd" d="M2 14h28v12H2z"/><path fill="#418492" d="M2 22h28v5H2z"/>
    <path fill="#ffcc65" d="M3 10h6v7H3zm20 0h6v7h-6z"/><path d="M7 19h18" stroke="#fffbd1"/>
    <rect x="12" y="8" width="8" height="6" rx="1" fill="#ef7445"/><path d="M16 8V3m-3 0h6"/> `,
  chip: `<path d="M3 8v16m26-16v16M8 2h16M8 30h16" stroke-width="3" stroke-dasharray="1 6" stroke="#bc7527"/>
    <rect x="5" y="4" width="22" height="24" rx="4" fill="#fff1cf"/>
    <rect x="8" y="7" width="16" height="18" rx="2" fill="#53bcae"/><path d="M8 16h16m-10 1v8"/>
    <path d="M16 7h8v9h-8z" fill="#ffa54b"/>`,
  machine: `<rect x="2" y="3" width="28" height="21" rx="4" fill="#ffecb6"/>
    <rect x="5" y="6" width="22" height="14" rx="2" fill="#38918d"/>
    <path d="M12 10v1m8-1v1m-8 3q4 5 8 0" stroke="#fffbd6"/>
    <path d="M12 24v3m8-3v3M6 29h20"/><path d="M24 22h2" stroke="#ce5525"/>`,
  target: `<circle cx="15" cy="17" r="13" fill="#e96544"/><circle cx="15" cy="17" r="9" fill="#fff7df"/>
    <circle cx="15" cy="17" r="4.5" fill="#ec6146"/><path d="m15 17 11-11m-4 4 1-5 5-4v4h3l-4 4z" fill="#52ac9d"/>`,
};
export function miniature(name) {
  return `<svg class="mini" viewBox="0 0 32 32" fill="none" stroke="#533821" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[name]}</svg>`;
}

const icons = {
  power: '<path d="M12 2v10M7 5a9 9 0 1 0 10 0"/>',
  send: '<path d="m2 10 20-8-8 20-3-9zM11 13 22 2"/>',
  key: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1m4 0h.1m4 0h.1m4 0h.1M7 15h10"/>',
  flag: '<path d="M5 22V3c5-5 9 4 16 0v11c-7 4-11-5-16 0"/><path fill="currentColor" d="M6 4h4v4H6zm5 6h4v4h-4zm5-4h4v4h-4z" stroke="none"/>',
  sound: '<path d="M3 9v6h4l5 4V5L7 9zm13-1q3 4 0 8m3-11q6 7 0 14"/>',
  muted: '<path d="M3 9v6h4l5 4V5L7 9zm13 1 5 5m0-5-5 5"/>',
  lamps: '<path d="M9 17c0-3-4-4-4-9a7 7 0 1 1 14 0c0 5-4 6-4 9zM9 20h6m-4 3h2M12 17v-6l-2-2m2 2 2-2"/>',
  pixels: Array.from({length: 9}, (_, i) => `<rect x="${2 + i % 3 * 7}" y="${2 + Math.floor(i / 3) * 7}" width="5" height="5" fill="currentColor" rx="1.3" stroke="none"/>`).join(''),
  reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
  book: '<path d="M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
  star: '<path d="m12 2 3 6.4 7 .9-5 5 1.2 7L12 18l-6.2 3.3 1.2-7-5-5 7-.9z" fill="#ffce3e"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  up: '<path d="m5 15 7-7 7 7"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  play: '<path d="m6 4 13 8-13 8z" fill="currentColor"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  step: '<path d="m5 4 11 8-11 8zM20 4v16"/>',
  feed: '<path d="M12 2v12m-5-5 5 5 5-5M3 14v6h18v-6"/>',
  link: '<path d="M8 5H4v15h15v-4M10 14 21 3m-8 0h8v8"/>',
  heart: '<path d="M12 21 3 12C-3 4 8-2 12 6c4-8 15-2 9 6Z" fill="#eb654c"/>',
  smiley: '<circle cx="12" cy="12" r="10" fill="#ffd85c"/><path d="M9 8v2m6-2v2m-7 4q4 6 8 0"/>',
  rocket: '<path fill="#f48a4e" d="m5 17-2 4 4-2M6 13V8l-4 4zm5 5h5l-4 4z"/><path fill="#79c9c3" d="M6 13Q11 2 22 2q0 11-11 16z"/><circle cx="15" cy="9" r="2" fill="#fff"/>',
  clear: '<path d="m3 12 10-10 9 9-10 10H9l-6-6ZM7 8l9 9m-4 4h10"/>',
  diamond: '<path d="M12 2 22 12 12 22 2 12z" fill="#66c7b2"/><path d="M9 12h6"/>',
  arrow: '<path d="M2 12h19M13 4l8 8-8 8"/>',
};
export const icon = name => `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true">${icons[name]}</svg>`;
