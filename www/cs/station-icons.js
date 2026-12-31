// Enamel and brass miniatures, using the same 32-unit grid as icons.js.
const drawings = {
  all: `<rect x="3" y="3" width="11" height="11" rx="3" fill="#ebb34f"/>
    <rect x="18" y="3" width="11" height="11" rx="3" fill="#59b0a2"/>
    <rect x="3" y="18" width="11" height="11" rx="3" fill="#f3865d"/>
    <path d="M18 23.5h11M23.5 18v11" stroke-width="3"/>`,
  color: `<rect x="3" y="3" width="26" height="26" rx="4" fill="#fff0c9"/>
    <path d="M8 8h4v16H8z" fill="#dc5846"/><path d="M14 8h4v16h-4z" fill="#59bc80"/>
    <path d="M20 8h4v16h-4z" fill="#60a7da"/>`,
  packets: `<path d="M6 7h20v18H6zM6 25 26 7" stroke="#448f85" stroke-width="2.5"/>
    <rect x="1" y="2" width="12" height="10" fill="#ffcf7c" rx="2"/>
    <path d="m2 4 5 4 5-4"/><circle fill="#fff1c5" cx="26" cy="7" r="4"/>
    <circle fill="#fff1c5" cx="6" cy="25" r="4"/><rect x="19" y="19" width="12" height="10" rx="2" fill="#62beaf"/>
    <path d="m20 21 5 4 5-4"/>`,
  wheel: `<circle cx="16" cy="16" r="14" fill="#f3c06b"/><circle cx="16" cy="16" r="9" fill="#fff7dc"/>
    <path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2m0-20-2 2M8 24l-2 2"/>
    <path d="m12 20 4-9 4 9m-7-3h6" stroke="#9b3325" stroke-width="2.4"/>`,
  adder: `<rect x="2" y="4" width="28" height="24" rx="4" fill="#72b9a5"/>
    <rect x="6" y="8" width="20" height="8" rx="1" fill="#fff5ca"/>
    <path d="M10 11v2m5-2v2m5-2v2M7 22h6m-3-3v6m8-5h6m-6 4h6"/>`,
  memory: `<rect x="3" y="2" width="26" height="28" rx="3" fill="#499488"/>
    <path d="M6 6h20v7H6zm0 11h20v7H6z" fill="#fff6d7"/>
    <path d="M12 6v7m8-7v7m-8 4v7m8-7v7"/><path d="M13 18h6v5h-6z" fill="#e37442" stroke="none"/>
    <path d="M8 27h16" stroke="#ffc85a" stroke-dasharray="2 3"/>`,
  cpu: `<rect x="3" y="3" width="18" height="26" rx="3" fill="#ffebb7"/>
    <path d="M8 9h8m-8 6h8m-8 6h4"/><path d="M17 13v15l13-7.5z" fill="#49a89a"/>`,
  sort: `<path d="M2 28h28"/><rect x="3" y="19" width="7" height="8" rx="1" fill="#ed855f"/>
    <rect x="13" y="12" width="7" height="15" rx="1" fill="#f7c764"/><rect x="23" y="4" width="6" height="23" rx="1" fill="#65beaa"/>`,
  maze: `<rect x="3" y="3" width="26" height="26" rx="2" fill="#fff2ce"/>
    <path d="M10 29V17h6V9h7M3 10h7V3m12 26V16h7"/>
    <circle cx="7" cy="24" r="2" fill="#69bcaa"/><circle cx="25" cy="7" r="2.5" fill="#eb7b48"/>`,
  loops: `<path d="m5 21-2 8 8-2L29 9l-6-6z" fill="#f6c15c"/>
    <path d="m23 3 6 6-5 5-6-6z" fill="#ee8467"/><path d="m5 21 6 6M9 23l11-11"/>
    <path d="M12 4a10 10 0 0 0-9 11m5-4-5 4-2-6" stroke="#288379" stroke-width="2.5"/>`,
  robot: `<path d="M3 7v7m26 0V7M3 20v7m26 0v-7" stroke-width="4"/>
    <rect x="6" y="5" width="20" height="24" rx="5" fill="#f5b657"/>
    <rect x="9" y="7" width="14" height="11" rx="4" fill="#bfe7d9"/>
    <path d="M13 11v2m6-2v2m-6 10h6M16 5V2" stroke-width="2.6"/>`,
};

export function badge(id) {
  return drawings[id] && `<svg class="mini" viewBox="0 0 32 32" fill="none" stroke="#533821"
    stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[id]}</svg>`;
}
