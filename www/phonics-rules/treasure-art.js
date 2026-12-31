// The wardrobe and the puffin share the same vector pieces. Coordinates in
// the dressing scene match captain.svg so the chart and wings stay aligned.
const outline = 'fill="none" stroke="#183449" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const star = '<path fill="#ffcf44" stroke-width="2" d="M0-13 4-4 14-3 7 4 9 14 0 9-9 14-7 4-14-3-4-4Z"/>';

const hat = `
  <g transform="rotate(-9 158 42)">
    <path fill="#305b83" d="M99 53C80 43 74 27 97 21 122 15 136 4 159 4s40 11 62 16q33 9 0 32Z"/>
    <path stroke="#6094af" stroke-width="4" d="M99 29q8-1 22-7m9-3 4-2"/>
    <path fill="#eb6542" d="M99 37q61-14 122 0l-4 19H99Z"/>
    <path stroke="#ffcc52" stroke-width="4" d="M105 44q51-13 110 0"/>
    <path fill="#132f49" d="M96 50q54-13 124-3l13 11q-8 10-64 6-36-4-71 1-11-9-2-15Z"/>
    <path stroke="#ffc34e" d="M100 57q51-9 86 0t39-1"/>
    <circle cx="160" cy="32" r="22" fill="#ffbc32"/>
    <circle cx="160" cy="32" r="17" fill="#fff0a8" stroke-width="2"/>
    <g transform="translate(160 31)">${star}</g>
  </g>`;

const pickaxe = `
  <rect x="-7" y="-19" width="14" height="115" rx="5" fill="#d88a49"/>
  <path stroke="#ffe19b" d="M-3 10v38"/>
  <rect x="-9" y="56" width="18" height="37" rx="6" fill="#ef6549"/>
  <path stroke="#a83d37" d="m-7 71 14-8m-14 20 14-8"/>
  <rect x="-10" y="90" width="20" height="10" rx="4" fill="#ffcf44"/>
  <path fill="#73f2dc" d="M-57 30Q-46-11 0-11 21-11 39 0L31 19Q-9 0-57 30Z"/>
  <path fill="#229fbc" stroke="none" d="M-51 24Q-15-9 34 8L30 17Q-8 0-51 24"/>
  <path stroke="#f9fffa" stroke-width="4" d="M-37 5q5-5 14-8M20-3l5 2"/>
  <rect x="-12" y="-14" width="24" height="29" rx="5" fill="#ffbe44"/>
  <path fill="#fff4af" stroke-width="2" d="M0-9 7 0 0 10-7 0Z"/>`;

const boat = `
  <path fill="#ee573c" d="M50 176Q180 150 310 176q-10 43-46 70H96q-36-27-46-70Z"/>
  <path fill="#c73e34" stroke="none" d="M180 166q66 0 127 12-11 43-46 66h-81Z"/>
  <path fill="#fff6ce" d="M53 175q127-37 254 0l-4 12q-123-32-246 0Z"/>
  <path fill="#225877" d="M78 229q102-21 204 0l-18 17H96Z"/>
  <path fill="#ffbd33" d="M47 171q133-35 266 0l-4 10q-129-33-258 0Z"/>
  <g fill="#205674" stroke="#ffdd7e" stroke-width="5">
    <circle cx="98" cy="204" r="10"/><circle cx="131" cy="200" r="10"/>
    <circle cx="262" cy="204" r="10"/><circle cx="229" cy="200" r="10"/>
  </g>
  <path stroke="#a5eee8" d="m94 204 4-4m29 0 4-4m94 4 4-4m29 8 4-4"/>
  <circle cx="180" cy="193" r="24" fill="#215472" stroke="#ffda66" stroke-width="5"/>
  <g transform="translate(180 192) scale(1.25)">${star}</g>`;

export function captain(equipped = []) {
  return `<svg class="captain-scene" width="360" height="240" viewBox="0 0 360 240"
    preserveAspectRatio="xMidYMid slice" aria-hidden="true" ${outline}>
    <image href="./captain.svg" width="360" height="240"/>
    ${equipped.includes('hat') ? hat : ''}
    ${equipped.includes('pickaxe') ? `<g transform="translate(99 134) rotate(-14) scale(.92)">${pickaxe}</g>
      <path fill="#254e64" d="M94 197q9-12 25-13 17 0 18 16 0 13-20 14-21 1-23-17"/>
      <path stroke="#45748b" d="M101 196q4-5 12-5"/>` : ''}
    ${equipped.includes('boat') ? `
      <path fill="#45bcbf" stroke="none" d="M0 175h360v65H0Z"/>
      <path stroke="#c8fff7" d="M0 191h25m-6 8h23m265 3h24m-5-12h34"/>
      ${boat}
      <path fill="#254e64" d="M109 159q15-13 29-4t-3 24q-14 8-24 1t-2-21Zm142 0q-15-13-29-4t3 24q14 8 24 1t2-21Z"/>
      <path stroke="#45748b" d="M114 163q5-5 13-5m119 5q-5-5-13-5"/>
      <path fill="#3297a0" stroke="#ebffff" stroke-width="6" d="M-10 218q26-9 51 3t50 3 50 1 50 3 50-1 50-4 50-2 50 4v21H-10"/>` : ''}
  </svg>`;
}

const treasures = {
  hat: `<g transform="translate(-38 27) scale(.55)" stroke-width="5">${hat}</g>`,
  pickaxe: `<g transform="translate(61 33) rotate(42) scale(.74)" stroke-width="4">${pickaxe}</g>`,
  boat: `
    <path fill="#fff8d8" d="M23 58Q30 37 43 23v35Zm26-33q21 10 26 30H49Z"/>
    <path d="M48 61V10"/>
    <path fill="#ef6345" d="M48 10l22 7-22 6Z"/>
    <g transform="translate(-6 9) scale(.30)" stroke-width="7">${boat}</g>
    <path stroke="#158e9e" stroke-width="5" d="M11 81q9-6 18 0t18 0 18 0 18 0"/>`,
  shell: `
    <path fill="#ff987f" d="M32 65 10 47q-8-10 3-17-1-12 13-12Q36 7 48 14q12-7 22 4 14 0 13 12 11 7 3 17L64 65Z"/>
    <path fill="#ffc9ae" stroke="none" d="M48 17 39 53 28 21Q37 10 48 17M68 21 56 54 80 30Q79 20 68 21M16 31 36 58 11 44Q6 34 16 31"/>
    <path stroke="#bf555e" d="m15 31 20 20m-8-31 13 26m8-30v25m21-21L56 46m25-15L61 51"/>
    <path fill="#f37f86" d="M13 59q35-22 70 0 0 20-21 21-14 9-28 0-21-1-21-21Z"/>
    <ellipse fill="#a24961" cx="48" cy="60" rx="32" ry="10" stroke="none"/>
    <circle fill="#fff7d9" cx="48" cy="52" r="17"/>
    <path stroke="#addfe9" stroke-width="5" d="M39 60q11 10 19-3"/>
    <circle fill="#fff" cx="43" cy="46" r="5" stroke="none"/>
    <path fill="#ffc338" stroke="none" d="M82 45q0 9 9 10-9 1-9 10-1-9-10-10 9-1 10-10Z"/>`,
  whale: `
    <path stroke="#37bdd6" stroke-width="5" d="M34 32q0-18-13-12m13 12q3-24 16-19"/>
    <path fill="#4ea6de" d="M67 52Q53 25 30 30C3 35-5 74 36 78q42 4 45-32 11-3 9-19-10 0-15 9-5-8-14-7-3 13 10 17l-1 7Z"/>
    <path fill="#c5eef3" stroke="none" d="M13 63q22 8 45 0l11 1q-9 13-33 12-16-1-23-13"/>
    <path fill="#3683c0" d="M45 59q25 2 21 17-12 8-22-7"/>
    <path stroke="#b2e7f4" stroke-width="4" d="M19 43q4-6 11-6"/>
    <path d="M10 58q6 6 13 0"/>
    <ellipse fill="#ff937b" stroke="none" cx="33" cy="59" rx="6" ry="3"/>
    <circle fill="#183449" cx="29" cy="50" r="3"/>
    <circle fill="white" stroke="none" cx="30" cy="49" r="1.6"/>`,
  lighthouse: `
    <circle stroke="none" fill="#ffda69" cx="48" cy="45" r="36"/>
    <path fill="#fff5d8" d="M34 37h28l6 44H28Z"/>
    <path fill="#f56545" stroke="none" d="m35 44 27 8 1 9-29-8Zm-2 19 32 9 1 8H31Z"/>
    <path fill="#e85639" d="M27 24 48 9l21 15Z"/>
    <path fill="#ffe794" d="M33 24h30v14H33Z"/>
    <path fill="#275269" d="M42 81V70a6 6 0 0 1 12 0v11ZM26 38h44v5H26Z"/>
    <path d="M48 5v4M43 24v14m10-14v14"/>
    <path stroke="#fffefa" stroke-width="4" d="M15 30h10m46 0h10M18 38l7-4m46 0 7 4"/>
    <path fill="#40c2bf" d="M7 81q10-7 20 0t21 0 21 0 20 0q-10 9-20 7H26Q17 89 7 81Z"/>`,
  turtle: `
    <path fill="#82ce8e" d="M55 41C74-7 112 51 78 57q-11 1-16-3L33 68Q7 88 15 61L8 55Z"/>
    <path fill="#35ae8b" d="M12 54c3-36 46-40 56-7Z"/>
    <path fill="#9ddf83" d="m23 40 11-13 15 3 5 12-10 11-14 1Z"/>
    <path d="M14 41l9-1m31 2 10-3"/>
    <path fill="#ffdf85" d="M9 53q44-1 57-11 9 3 5 11-19 20-60 10-8-4-2-10Z"/>
    <path fill="#89d597" d="M37 58q-3 24 19 19 8-2 1-9l-7-10"/>
    <circle fill="#183449" cx="73" cy="38" r="3"/>
    <circle fill="white" stroke="none" cx="74" cy="37" r="1.6"/>
    <path d="M80 47q4 4 9 0"/>
    <ellipse fill="#ff9c83" stroke="none" cx="70" cy="46" rx="5" ry="3"/>
    <circle cx="18" cy="22" r="5" fill="#aeedf1" stroke="#3297a0"/>
    <circle cx="29" cy="13" r="2" fill="#aeedf1" stroke="#3297a0"/>`,
};

export function treasureArt(id) {
  return `<svg class="treasure-art" width="64" height="64" viewBox="0 0 96 96" aria-hidden="true" ${outline}>
    ${treasures[id]}
  </svg>`;
}
