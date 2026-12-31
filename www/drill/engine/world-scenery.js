// Coordinates are in blocks. A floor includes the exposed lip and the gallery above it.
export const pitch = 6;
const iron = 0x495060, walnut = 0x75422d, oak = 0xb86b37, pine = 0xe39c58;
const strata = [0xa15b3d, 0x736567, 0x586375, 0x785454, 0x41577a, 0x423760];
const seams = [0x51e4cc, 0xa6d9ed, 0xff9a68, 0xffc233, 0x4dd9f6, 0xe696ff];

function lamp(box, x, y, z, shine) {
  const band = 0x653526;
  box(band, x, y + .3, z, .065, .55, .065);
  for (const side of [-1, 1]) {
    box(band, x, y + side * .24, z, .44, .09, .42);
    box(oak, x + side * .15, y, z, .05, .44, .32);
  }
  box(0xffb339, x, y, z, .36, .45, .36);
  box(0xfff8aa, x, y, z, .23, .38, .38);
  shine(x, y, z + .29, 0xff941e, 1.9);
}

function gate(box, x, y, z, w, h) {
  for (const side of [-1, 1]) {
    const post = x + side * w / 2;
    box(walnut, post, y + h / 2, z, .37, h, .4);
    box(oak, post - .05, y + h / 2, z + .16, .2, h, .11);
    box(iron, post, y + .2, z, .44, .4, .45);
    box(iron, post, y + h - .44, z, .42, .17, .49);
    box(oak, post - side * .55, y + h - .67, z, .23, 1.45, .3, -side * .78);
    box(iron, post, y + h, z + .275, .18, .18, .09);
  }
  box(oak, x, y + h, z, w + 1, .42, .5);
  box(pine, x, y + h + .16, z + .02, w + 1, .095, .51);
}

function tree(box, x, y, z, size, fir) {
  const part = (color, dx, dy, dz, w, h, d) =>
    box(color, x + dx * size, y + dy * size, z + dz * size, w * size, h * size, d * size);
  part(walnut, 0, 1, 0, .56, 2, .57);
  part(oak, -.1, .9, .03, .18, 1.8, .54);
  if (fir) {
    [2.7, 2.15, 1.68, 1.1, .55].forEach((w, i) => {
      part([0x22664c, 0x277854, 0x34925c, 0x56a760, 0x7abc64][i], 0, 1.5 + i * .72, 0, w, .87, w);
    });
  } else {
    part(0x3d873e, 0, 2, 0, 2.6, 1.26, 2.45);
    part(0x5fa63c, -.5, 2.76, .12, 2.55, 1.26, 2.4);
    part(0x95c93c, -.4, 3.47, .2, 1.5, .88, 1.36);
    part(0x75b53f, 1.2, 2.74, 0, 1.25, 1.37, 1.35);
    part(0x82c740, .6, 3.45, -.25, 1.37, 1.05, 1.3);
    part(0x438b36, .67, 2.55, 1.07, 1.36, 1.14, .79);
    part(0x7fc346, .56, 3.17, 1.1, .75, .53, .77);
    part(0x8bbd33, -.72, 2.72, 1.31, .93, .68, .65);
    for (const [dx, dy, dz] of [[.74, 2.06, 1.46], [-.54, 2.84, 1.63], [1.82, 2.71, .33]]) {
      part(0xe73e1c, dx, dy, dz, .23, .24, .21);
      part(0x843718, dx, dy + .15, dz, .04, .13, .05);
    }
  }
}

function surface({ box, random, shine, tint }) {
  // Distant silhouettes are below world Y=0 because of the elevated camera.
  for (let i = -15; i < 10; i++) {
    const top = .3 + 1.23 * Math.cos(i * .86) + random();
    box(0x457ba5, i * 1.4, top - 5, -9, 1.42, 10, 2);
    box(0x599d78, i * 1.4, top - 5.2, -7.4, 1.44, 8, 1.5);
  }
  for (const [x, y] of [[-7, 3.3], [.25, 3.99], [-3.1, 2.9], [5.2, 2.3]]) {
    box(0xfffdeb, x, y, -5.9, 2.5, .32, .75);
    box(0xffffff, x - .2, y + .23, -5.8, 1.23, .6, .83);
  }
  for (let i = -10; i <= 10; i++) {
    box(tint(0x69b344), i, -.25, -3, 1, .5, 5);
    const bank = (Math.abs(i) > 4 ? .96 : .26) + .17 * (i % 2);
    box(tint(0x4c943e), i, (bank - 1) / 2, -4.7, 1, bank + 1, 2);
    if (i % 2) tree(box, i, bank, -4.7, .21 + random() * .19, true);
  }
  tree(box, -5, .1, -1.72, 1.23, false);
  tree(box, 5.5, .05, -2.6, .95, true);
  tree(box, 7.3, .05, -1.8, .76, false);
  for (let i = 0; i < 120; i++) {
    const x = random() * 18 - 9, z = random() * 4.6 - 3;
    if (Math.abs(x) < 2 || (x > 1 && z < 1)) continue;
    const h = .09 + random() * .32;
    box(tint(0x80b637), x, h / 2, z, .09, h, .09);
    if (i % 4 === 0) box(i % 8 ? 0xff5441 : 0xffde4b, x, h, z, .18, .14, .16);
    else box(0x97cd42, x - .09, h * .4, z, .08, h * .7, .08, .32);
  }
  // A little pithead, a signal flag, and the winding wheel.
  gate(box, 2.87, 0, -2.15, 2.48, 3.5);
  box(walnut, 1.63, 4.24, -2.2, .11, 1.78, .11);
  box(0xf43e21, 2.18, 4.73, -2.2, 1.08, .63, .085);
  box(0xcf2e1c, 2.84, 4.61, -2.05, .5, .64, .084, 0, -.4);
  box(0xffc339, 1.63, 5.14, -2.2, .18, .18, .18);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    box(iron, 2.5 + .46 * Math.cos(angle), 3.46 + .46 * Math.sin(angle), -1.75, .15, .41, .22, angle);
    if (i < 4) box(walnut, 2.5, 3.46, -1.75, .102, .89, .14, angle);
  }
  box(0xd18c48, 2.5, 3.46, -1.62, .26, .26, .17);
  box(walnut, 2.1, 2.45, -1.75, .06, 2, .06);
  lamp(box, 3.4, 2.65, -1.73, shine);
  for (let i = 0; i < 12; i++) {
    const x = 2 + i * .62;
    box(oak, x, .05, -.2, .32, .1, 1.6);
  }
  for (const z of [-.78, .38]) box(iron, 5.5, .17, z, 7.5, .13, .17);
}

function gallery({ box, shine, crystal, tint, random }, level) {
  const stone = strata[level], gem = seams[level], y = -level * pitch;
  for (let i = -12; i <= 12; i++) {
    for (let j = 0; j < 5; j++) {
      const front = Math.abs(i) > 4 || (Math.abs(i) === 4 && j % 3) ? 1.49 : -2.8;
      const z = front - random() * .48;
      box(tint(stone, front > 0 ? 1 : .33), i, y + j + .5, z - 1.9, 1, 1, 3.8);
      if (random() < .25 || Math.abs(i) < 4) continue;
      for (let n = 0; n < 5; n++) {
        const size = .13 + random() * .24;
        box(tint(n % 3 === 0 ? gem : stone), i + random() * .7 - .35,
          y + j + .18 + random() * .64, z, size, size, .16);
      }
    }
  }
  box(stone, 0, y - .41, -2, 11, .8, 4.2);
  gate(box, .3, y, .78, 6.55, 4.45);
  for (const x of [-2.24, 2.97]) lamp(box, x, y + 3.47, 1.08, shine);
  const lx = level % 2 ? 1.3 : -2.1;
  for (const dx of [-.53, .53]) {
    box(oak, lx + dx, y + 2.7, -1.86, .18, 5.4, .23);
  }
  for (let i = 0; i < 10; i++) {
    box(pine, lx, y + .43 + i * .54, -1.7, 1.25, .12, .18);
  }
  for (const side of [-1, 1]) {
    const x = side > 0 ? 4.1 : -3.45;
    for (let i = 0; i < 4; i++) {
      box(tint(stone), x + (i - 1.5) * .35, y + .17, 1.4, .57, .35 + random() * .4, .75);
    }
    crystal(x, y + .25, 1.43, side > 0 ? gem : seams[(level + 3) % 6], side > 0 ? 1.5 : 1.05);
  }
  if (level === 5) {
    crystal(1.1, y - .1, -1.25, gem, 3.1);
    shine(1.1, y + 1.5, -1, gem, 7);
    box(0x28233c, 0, y - 4.9, -2, 25, 8, 3);
    for (let i = -12; i <= 12; i++) {
      const h = 2.5 + Math.sin(i * 1.4) * .8 + random();
      box(tint(stone), i, y - 7 + h / 2, .65, 1, h, 2);
      if (i % 2 === 0) crystal(i, y - 7.1 + h, 1, i % 4 ? 0x62eaf5 : gem, 1 + random());
    }
    shine(0, y - 3.5, 1.8, gem, 5);
  }
}

export function buildFloor(api, level) {
  const { box, tint, random } = api;
  if (level === 0) surface(api);
  else gallery(api, level);
  const y = -level * pitch, stone = strata[level];
  for (let i = -12; i <= 12; i++) {
    const z = .58 + random() * .11;
    box(tint(stone), i, y - .57, z, 1, .91, 2.12);
    box(tint(level ? stone : 0x81bd33, 1.2), i, y - .14, z, 1, .28, 2.15);
    for (let n = 0; n < 6; n++) {
      const x = i - .4 + random() * .8, h = .08 + random() * .14;
      box(tint(stone), x, y - .38 - random() * .54, z + 1.06, .2, h, .05);
      if (!level && n < 4) box(tint(0x6eaf35), x, y - .24, z + 1.07, .24, h * 1.7, .06);
    }
  }
}

export function buildCart({ box, crystal }) {
  for (const side of [-1, 1]) {
    const x = side * .71;
    box(iron, x, .48, 0, .49, .47, 1.32);
    box(0x282439, x, .47, 0, .35, .35, 1.38, .785);
    box(0xffbe59, x, .48, 0, .17, .17, 1.42);
    box(0x344152, x, 1.08, 0, .15, .94, 1.35);
    for (const y of [.87, 1.32]) box(0xd9dcdc, x, y, .69, .07, .07, .06);
  }
  box(iron, 0, .71, 0, 1.93, .19, 1.29);
  box(oak, 0, .98, 0, 2, .32, 1.28);
  box(pine, 0, 1.3, 0, 2.12, .29, 1.29);
  box(iron, 0, 1.48, 0, 2.23, .15, 1.41);
  crystal(-.26, 1.45, 0, 0x38eee0, .92);
  crystal(.48, 1.46, .1, 0xffba33, .58);
}
