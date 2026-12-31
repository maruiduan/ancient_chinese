// Word ferry. The moving pieces share the original phonics gallery's model tools.
import * as T from '../shared/three/three.module.js';
import {
  ball, box, cut, cylinder, disc, group, mesh, pipe, ring, rod, shade, star, texture,
} from '../phonics/parts.js';

const coral = 0xf05237, gold = 0xffb826, cream = 0xfff3d6, navy = 0x153454;
const teal = 0x078d91, brown = 0x7b4024, white = 0xfffcf3, rose = 0xff8368;
const both = [-1, 1];
const { PI } = Math;

export function lettering(parent, text, width, height, z, color = navy) {
  // Centre printed ink including the full tone mark, descender or Chinese glyph.
  const h = 320, w = Math.round(h * width / height);
  const map = texture(w, ctx => {
    ctx.font = '700 240px "Lucca Pinyin", "Noto Sans CJK SC", sans-serif';
    const b = ctx.measureText(text);
    const advance = b.actualBoundingBoxLeft + b.actualBoundingBoxRight;
    const ascent = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent;
    const k = Math.min(1.78, .97*w/advance, .96*h/ascent);
    ctx.translate(w/2, h/2);
    ctx.scale(k, k);
    ctx.fillStyle = 'white';
    ctx.fillText(text, b.actualBoundingBoxLeft-advance/2, b.actualBoundingBoxAscent-ascent/2);
  }, h);
  const paint = new T.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false });
  return mesh(parent, new T.PlaneGeometry(width, height), paint, 0, 0, z);
}

export function buildHull(scene) {
  const hull = group(scene);
  // An extruded hull in gently tapering layers, like painted bands on a tin ferry.
  function layer(w, d, y, h, c) {
    const shape = new T.Shape();
    shape.moveTo(-w+1.02, -d);
    shape.lineTo(w-1.02, -d);
    shape.bezierCurveTo(w+.25, -d, w+.25, d, w-1.02, d);
    shape.lineTo(-w+1.02, d);
    shape.bezierCurveTo(-w-.25, d, -w-.25, -d, -w+1.02, -d);
    const piece = cut(hull, c, shape, h, .035);
    piece.rotation.x = -PI/2;
    piece.position.y = y;
  }
  layer(4.22, 1.33, .08, .34, coral);
  layer(4.34, 1.37, .238, .08, cream);
  layer(4.45, 1.42, .49, .41, navy);
  layer(4.54, 1.51, .748, .14, teal);
  layer(4.52, 1.51, .84, .052, cream);
  layer(4.44, 1.44, .90, .11, 0xf2b567);
  for (let i = -2; i <= 2; i++) {
    box(hull, 0xbb702d, 7.71, .015, .022, 0, .994, i*.51, 0);
  }
  for (const s of both) {
    // Tiny mooring bollards, round life preservers and portholes.
    for (const z of [-.7, .7]) {
      cylinder(hull, navy, s*3.95, 1.04, z, .094, .15);
      cylinder(hull, gold, s*3.95, 1.135, z, .135, .06);
    }
    const buoy = group(hull, s*3.26, .59, 1.64);
    ring(buoy, cream, 0, 0, 0, .307, .099);
    for (let k = 0; k < 4; k++) {
      ring(buoy, coral, 0, 0, 0, .307, .104, .7).rotation.z = k*PI/2-.35;
    }
    pipe(hull, cream, [[s*3.09, .8, 1.68], [s*2.53, .62, 1.57], [s*1.93, .8, 1.56]], .03);
    for (const x of [.76, 1.35, 1.94, 2.53]) {
      disc(hull, gold, x*s, .471, 1.428, .146, .052);
      disc(hull, 0x267598, x*s, .471, 1.458, .111, .048);
      disc(hull, 0xbceffd, x*s-.03, .508, 1.486, .038, .01);
    }
  }
  disc(hull, cream, 0, .549, 1.589, .373, .12);
  disc(hull, teal, 0, .549, 1.66, .315, .043);
  star(hull, gold, 0, .554, 1.707, .219);
  return hull;
}

export function wizard(tile) {
  const hat = group(tile, .25, .79, 0);
  hat.rotation.z = -.25;
  const blue = 0x3349ac;
  cylinder(hat, blue, 0, 0, 0, .60, .075);
  cylinder(hat, blue, 0, .34, 0, .044, .70, .48);
  cylinder(hat, gold, 0, .115, 0, .39, .105, .464);
  star(hat, gold, 0, .69, 0, .176);
  star(hat, cream, -.026, .31, .338, .091, 4);
  for (const s of both) {
    const wing = group(tile, s*.8, -.055, -.015);
    for (let i = 0;i < 3;i++) {
      ball(wing, white, s*(.191-i*.045), .14-i*.139, 0, .29-.045*i, .119, .123).rotation.z = s*(.74-i*.208);
    }
  }
  return tile.children.slice(-2);
}

function heart(parent, x, y, z) {
  const t = new T.Shape();
  t.moveTo(0, -.24);
  t.bezierCurveTo(-.62, .18, -.08, .36, 0, .11);
  t.bezierCurveTo(.08, .36, .62, .18, 0, -.24);
  const h = cut(parent, coral, t, .082);
  h.position.set(x, y, z);
  h.scale.setScalar(.77);
}

// A different prop for each of the twelve memory hooks and each short vowel.
function costume(head, kind) {
  if (kind === 'bread') {
    box(head, 0xd88426, .86, .49, .687, 0, .578, 0, .219);
    box(head, cream, .736, .361, .659, 0, .578, .032, .153);
  } else if (kind === 'book') {
    for (const s of both) {
      const cover = group(head, s*.304, .534, 0);
      cover.rotation.z = s*.342;
      box(cover, coral, .67, .091, .666, 0, -.051, 0);
      box(cover, cream, .637, .128, .614, 0, .038, 0);
    }
  } else if (kind === 'one') {
    cylinder(head, gold, 0, .69, 0, .019, .58, .167);
    for (const s of both) cylinder(head, rose, s*.40, .43, 0, .02, .319, .146).rotation.z = -.48*s;
  } else if (kind === 'was') {
    for (const s of both) {
      ball(head, coral, s*.412, .39, 0, .228, .16, .183).rotation.z = -.51*s;
      ball(head, gold, s*.508, .523, .05, .059);
    }
    rod(head, brown, [0, .48, 0], [0, .71, 0], .022);
    ball(head, gold, 0, .73, 0, .07);
  } else if (kind === 'have' || kind === 'o') {
    box(head, navy, 1.1, .55, .93, 0, .534, 0, .188);
    box(head, coral, 1.124, .103, .95, 0, .425, 0, .047);
    star(head, gold, 0, .58, .487, .155);
  } else if (kind === 'give' || kind === 'do' || kind === 'i') {
    const cap = group(head, -.061, .36, 0);
    cap.rotation.set(0, -.265, .12);
    const color = kind === 'do'? coral : teal;
    ball(cap, color, 0, 0, 0, .531, .29, .518);
    ball(cap, color, 0, .298, 0, .07);
    ball(cap, color, 0, -.003, .431, .563, .056, .316);
    disc(cap, white, 0, .126, .467, .082, .027);
    if (kind === 'give') {
      box(head, 0xe6a75d, .512, .416, .45, .81, .09, 0);
      box(head, brown, .122, .443, .471, .81, .09, 0);
    }
  } else if (kind === 'two') {
    for (const s of both) {
      rod(head, navy, [s*.226, .29, 0], [s*.413, .637, 0], .026);
      ball(head, coral, s*.413, .637, 0, .152);
    }
  } else if (kind === 'some' || kind === 'a') {
    for (const s of both) {
      ball(head, coral, s*.091, .617, 0, .213, .226, .21);
    }
    rod(head, brown, [0, .687, 0], [0, .934, 0], .021);
    ball(head, 0x6fc646, .133, .891, 0, .157, .07, .08).rotation.z = .28;
  } else if (kind === 'said' || kind === 'the') {
    for (const s of both) {
      const ear = group(head, s*.60, .084, 0);
      if (kind === 'the') {
        ball(ear, coral, 0, 0, 0, .191, .288, .209);
        ball(ear, rose, s*.067, .032, .082, .136, .207, .155);
      } else {
        cylinder(ear, gold, 0, 0, 0, .277, .379, .081).rotation.z = -s*PI/2;
        cylinder(ear, brown, s*.209, 0, 0, .208, .048).rotation.z = -s*PI/2;
      }
    }
  } else if (kind === 'you' || kind === 'e') {
    for (const s of both) ring(head, navy, s*.266, .076, .472, .195, .035);
    rod(head, navy, [-.081, .076, .47], [.081, .076, .47], .028);
    star(head, white, .398, .214, .531, .097, 4);
  } else if (kind === 'of') {
    for (const s of both) ball(head, coral, s*.14, -.291, .502, .137, .116, .069);
    ball(head, navy, 0, -.291, .543, .078);
    cylinder(head, teal, 0, .59, 0, .194, .289);
    for (const y of [.457, .727]) cylinder(head, gold, 0, y, 0, .259, .079);
  } else {
    cylinder(head, cream, 0, .43, 0, .242, .285, .502);
    cylinder(head, navy, 0, .324, 0, .432, .084, .499);
    cylinder(head, gold, 0, .297, 0, .689, .065);
    if (kind === 'come') {
      rod(head, navy, [.735, -.25, 0], [.735, .674, 0], .035);
      box(head, coral, .546, .288, .056, .984, .438, 0);
    }
  }
}

export function mascot(parent, kind, color) {
  const head = group(parent);
  ball(head, color, 0, 0, 0, .625, .531, .487);
  for (const s of both) {
    ball(head, color, s*.42, -.375, .44, .148, .123, .118);
    ball(head, navy, s*.225, .056, .452, .074, .092, .042);
    ball(head, white, s*.225-.023, .095, .492, .024);
    ball(head, rose, s*.332, -.092, .406, .095, .054, .034);
  }
  pipe(head, navy, [[-.11, -.066, .49], [0, -.139, .504], [.11, -.066, .49]], .024);
  costume(head, kind);
  if (kind === 'captain') heart(head, 0, .46, .549);
  return head;
}

export function room(parent, handles, focus) {
  const wall = group(parent, 0, 3.53, -.817);
  box(wall, 0xb87741, 4.79, 1.635, .58, 0, .134, 0, .12);
  box(wall, cream, 4.84, .107, .74, 0, -.636, .089);
  box(wall, teal, 5.02, .172, 1.062, 0, .929, 0);
  box(wall, coral, 4.7, .17, .812, 0, 1.081, 0);
  box(wall, 0xb87741, 4.52, .657, .53, 0, -.947, 0);
  const cabin = box(wall, navy, 4.356, 1.35, .138, 0, .11, .251);
  return ['er', 'ir', 'ur'].map((name, i) => {
    const x = (i-1)*1.491;
    const pivot = group(wall, x-.635, .116, .412);
    box(wall, gold, .085, 1.38, .137, x-.687, .09, .368);
    box(wall, gold, .085, 1.38, .137, x+.687, .09, .368);
    const door = group(pivot, .636, 0, 0);
    box(door, [teal, 0x5287cb, coral][i], 1.273, 1.28, .128);
    lettering(door, name, .952, .674, .079, white);
    ball(door, gold, .477, -.425, .071, .08);
    if (name === focus) star(door, gold, 0, .47, .089, .122);
    handles.push({ object: door, focus: name });
    const sign = group(wall, x+.04, .12, cabin.position.z+.081);
    lettering(sign, '/ɝ/', .986, .64, 0, name === focus ? gold : cream);
    handles.push({ object: sign, focus: name });
    return pivot;
  });
}

// The arch is a moving message from e to its vowel. On laps → lapse
// its path ends at the pair of consonants instead.
export function bridge(parent, x, vowel, blocked) {
  const arc = group(parent);
  const destination = blocked ? (x + vowel)/2 : vowel;
  const path = new T.QuadraticBezierCurve3(
    new T.Vector3(x-.38, 2.82, .78), new T.Vector3((x+destination)*.5, 5.22, .8),
    new T.Vector3(destination, 3.015, .78));
  const stripe = mesh(arc, new T.TubeGeometry(path, 48, .074, 8),
    new T.MeshBasicMaterial({ color: blocked ? coral : 0xffae16 }));
  const rider = star(arc, cream, 0, 0, 0, .219, 4);
  const end = group(arc, destination, 3.1, .81);
  if (blocked) {
    disc(end, coral, 0, 0, 0, .28, .143);
    for (const s of both) box(end, cream, .373, .078, .081, 0, 0, .089).rotation.z = s*PI/4;
  } else {
    const arrow = cut(end, gold, [[-.219, .035], [.214, .035], [0, -.224]], .108);
    arrow.rotation.z = -.205;
  }
  return (value, t) => {
    const k = T.MathUtils.smoothstep(value, .29, 1);
    arc.visible = k > 0;
    stripe.geometry.setDrawRange(0, 48*Math.round(48*k));
    path.getPointAt(k < 1 ? k : t*.88%1, rider.position);
    rider.position.z += .114;
    rider.rotation.z = t*2;
    end.visible = k > .91;
  };
}

export function slot(parent, x, w) {
  const holder = group(parent, x, 1.85, -.275);
  box(holder, 0x559aaf, w, 1.72, .216, 0, 0, 0, .108);
  box(holder, 0xc4eef0, w-.13, 1.583, .179, 0, 0, .077, .084);
  for (const s of both) {
    box(holder, teal, .584, .109, .092, s*.184, .008, .212).rotation.z = s*.65;
  }
  shade(parent, w*1.27, 1.51, x, 1.003, .316, .21);
  return holder;
}
