import * as T from '../shared/three/three.module.js';
import { ball, box, brass, bronze, cut, cylinder, disc, glow, group, material, mesh, pipe, ring,
  rod, screw, shade, star, teal, texture, wood } from './parts.js';

const halfTurn = Math.PI;
const cream = 0xfff0ce, red = 0xd6361f, amber = 0xffb31b, ink = 0x103d39;
const { lerp, clamp } = T.MathUtils;
const goldColor = new T.Color(amber), darkColor = new T.Color(0x77310a);

// Centre the ink, including any ascender or descender. Keep a and g in the
// same single-storey typeface on the drum, the sliders and the replay key.
function letter(parent, text, color, w, h, z) {
  const width = Math.round(512 * w / h);
  const map = texture(width, ctx => {
    ctx.font = '700 390px "Lucca Pinyin", sans-serif';
    const bounds = ctx.measureText(text);
    const widthInk = bounds.actualBoundingBoxLeft + bounds.actualBoundingBoxRight;
    const heightInk = bounds.actualBoundingBoxAscent + bounds.actualBoundingBoxDescent;
    const scale = Math.min(1.44, width * .85 / widthInk, 410 / heightInk);
    ctx.translate(width / 2, 256);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'white';
    ctx.fillText(text, bounds.actualBoundingBoxLeft - widthInk / 2, bounds.actualBoundingBoxAscent - heightInk / 2);
  }, 512);
  const mat = new T.MeshBasicMaterial({ color, map, transparent: true, toneMapped: false, depthWrite: false });
  mesh(parent, new T.PlaneGeometry(w, h), mat, 0, 0, z);
  return mat;
}

function chevron(parent, x, y, z, angle, size, mat) {
  const arrow = cut(parent, mat, [[.18, .5], [-.3, 0], [.18, -.5], [.35, -.33], [.04, 0], [.35, .33]], .13, .035);
  arrow.position.set(x, y, z);
  arrow.scale.setScalar(size);
  arrow.rotation.z = angle;
  return arrow;
}

function arc(root) {
  const path = new T.CubicBezierCurve3(new T.Vector3(2.09, 2.966, .58),
    new T.Vector3(2, 3.99, 1.34), new T.Vector3(-.44, 4.01, 1.3), new T.Vector3(-.706, 3.21, .86));
  const trail = group(root);
  const tubes = [[.094, 0xff9a00, .48], [.055, 0xffb900, 1], [.026, 0xfff9ae, 1]].map(([r, color, opacity]) => {
    const tube = mesh(trail, new T.TubeGeometry(path, 64, r, 8), new T.MeshBasicMaterial({
      color, transparent: true, opacity, depthWrite: false, toneMapped: false,
    }));
    tube.renderOrder = 2 - r;
    return tube;
  });
  const spark = group(trail);
  glow(spark, 0, 0, 0, .97, 0xffcf40);
  star(spark, 0xfffdaa, 0, 0, .14, .172, 4);
  return (progress, time) => {
    trail.visible = progress > 0;
    if (!trail.visible) return;
    for (const tube of tubes) tube.geometry.setDrawRange(0, Math.round(64 * progress) * 48);
    path.getPointAt(progress < 1 ? progress : time * .76 % 1, spark.position);
    spark.rotation.z = time * 4;
  };
}

function horseshoe(parent, gold) {
  const magnet = group(parent);
  const shape = new T.Shape();
  shape.moveTo(-.4, .75);
  shape.lineTo(.03, .75);
  shape.absarc(.03, 0, .75, halfTurn / 2, -halfTurn / 2, true);
  shape.lineTo(-.4, -.75);
  shape.lineTo(-.4, -.32);
  shape.lineTo(.03, -.32);
  shape.absarc(.03, 0, .32, -halfTurn / 2, halfTurn / 2, false);
  shape.lineTo(-.4, .32);
  shape.closePath();
  const enamel = material(0xef3524, .2, .24);
  cut(magnet, enamel, shape, .77, .048);
  const silver = material(0xe2ebed, .78, .22);
  for (const y of [-.536, .536]) {
    box(magnet, silver, .374, .53, .86, -.617, y, 0, .048);
    box(magnet, 0x6e4c3d, .059, .52, .86, -.422, y);
  }
  disc(magnet, gold, .21, 0, .425, .48, .083);
  disc(magnet, enamel, .21, 0, .492, .414, .07);
  letter(group(magnet, .21), 'r', 0xfff8dc, .81, .904, .535);
  return magnet;
}

function magneticField(root) {
  const rings = [0, 1, 2].map(() => {
    const mat = new T.MeshBasicMaterial({ color: 0xff7622, transparent: true, depthWrite: false, toneMapped: false });
    const loop = ring(root, mat, 0, 2.13, 1.06, .58, .027);
    loop.rotation.y = 1.31;
    return loop;
  });
  return (from, to, time, energy) => {
    rings.forEach((loop, i) => {
      const p = (time * 1.14 + i / 3) % 1;
      loop.position.x = lerp(from, to, p);
      loop.scale.setScalar(.73 + .45 * p + energy * .66);
      loop.material.opacity = (.4 + .6 * Math.sin(p * halfTurn)) * (1 - energy * .65);
    });
  };
}

function makeDrum(root, view, grip, gold, brown, maple, green) {
  const angle = 2 * halfTurn / view.onsets.length;
  const x = -1.47, y = 2.24, z = .29;
  const wheel = group(root, x, y, z);
  rod(root, gold, [-3.27, y, z], [3.21, y, z], .23);
  for (const s of [-1, 1]) {
    const post = group(root, 3.046 * s, 0, z);
    box(post, maple, .48, 1.37, 1.17, 0, 1.65, 0, .135);
    box(post, green, .52, 1.26, 1.04, 0, 1.73, .06, .12);
    const bearing = cylinder(post, gold, 0, y, 0, .529, .53);
    bearing.rotation.z = halfTurn / 2;
    box(post, brown, .62, .2, 1.3, 0, 1.1, 0);
    screw(post, gold, 0, 1.5, .58, .107);
  }
  const core = cylinder(wheel, brown, 0, 0, 0, 1.199, 2.28, 1.199, 6);
  // CylinderGeometry starts on a vertex. Turn it to put a flat side
  // behind each letter, otherwise the spine pokes through the ink.
  core.rotation.set(0, angle / 2, halfTurn / 2, 'ZXY');
  const faces = [];
  for (const s of [-1, 1]) {
    const band = cylinder(wheel, gold, s * 1.013, 0, 0, 1.246, .232);
    band.rotation.z = halfTurn / 2;
    const lip = cylinder(wheel, brown, s * .893, 0, 0, 1.246, .059);
    lip.rotation.z = halfTurn / 2;
  }
  view.onsets.forEach((onset, i) => {
    const face = group(wheel);
    face.rotation.x = i * angle;
    box(face, maple, 1.742, 1.176, .19, 0, 0, 1.004, .092);
    box(face, cream, 1.604, 1.066, .099, 0, 0, 1.082, .049);
    faces.push(letter(face, onset, ink, 1.53, 1.079, 1.136));
    for (const s of [-1, 1]) {
      screw(face, brown, s * 1.012, 0, 1.252, .067);
      for (const k of [-1, 1]) box(face, brown, .12, .029, .018, s * 1.012, k * .254, 1.217, 0);
    }
  });
  const fixed = group(root, 1.237, y, .734);
  box(fixed, maple, 2.968, 1.858, 1.084, 0, 0, 0, .162);
  box(fixed, gold, 2.82, 1.697, .176, 0, 0, .496, .083);
  box(fixed, green, 2.726, 1.596, .149, 0, 0, .531, .074);
  letter(fixed, view.rime, 0xfff3ce, 2.552, 1.26, .61);
  for (const sign of [-1, 1]) chevron(root, -2.754, y + sign * .78, 1.05, -sign * halfTurn / 2, .373, gold);
  grip(wheel.parent, 'drum', 2.63, 2.58, .86, x, y, 1.019);
  return ({ position }) => {
    wheel.rotation.x = -position * angle;
    faces.forEach((mat, i) => {
      const turn = angle * (i - position);
      mat.opacity = .33 + .67 * T.MathUtils.smoothstep(Math.cos(turn), .64, .99);
    });
  };
}

function suspension(root, gold, green) {
  for (const s of [-1, 1]) {
    const x = s * 3.395;
    cylinder(root, green, x, 2.285, -.17, .106, 2.62, .154);
    for (const y of [1.4, 3.565]) cylinder(root, gold, x, y, -.17, .167, .135);
    ball(root, gold, x, 3.711, -.17, .154);
    pipe(root, gold, [[x, 3.59, -.17], [s*2.812, 3.152, -.17], [s*1.82, 2.723, -.17], [0, 2.423, -.17]], .041);
    for (const [dx, y] of [[2.812, 3.152], [1.82, 2.723]]) {
      rod(root, gold, [s*dx, y, -.17], [s*dx, 1.124, -.17], .025);
      ball(root, gold, s*dx, y, -.17, .061);
    }
  }
  const cable = [[-3.38, 1.315, 1.32], [-1.98, 1.083, 1.32], [0, 1.026, 1.32],
    [1.98, 1.083, 1.32], [3.38, 1.315, 1.32]];
  pipe(root, gold, cable, .032);
}

export function mechanism(scene, view, grain) {
  const root = group(scene), handles = [];
  const gold = brass(), brown = bronze(), green = teal(), maple = wood(0xffb968, grain);
  const hidden = new T.MeshBasicMaterial({ visible: false });
  function grip(parent, name, w, h, d, x = 0, y = 0, z = 0) {
    const target = mesh(parent, new T.BoxGeometry(w, h, d), hidden, x, y, z);
    target.castShadow = target.receiveShadow = false;
    target.name = name;
    handles.push(target);
  }
  if (view.machine === 'tumbler') {
    return { root, handles, travel: 1.14, pose: makeDrum(root, view, grip, gold, brown, maple, green) };
  }

  const rail = view.machine === 'magic-e', boss = view.machine === 'bossy-r';
  const { tiles, vowel: first, twins } = view;
  const next = first + 1, mover = rail ? 3 : next;
  const travel = rail ? .902 : boss ? .85 : .78;
  const widths = tiles.map((text, i) => boss && i === mover ? 1.68 : text.length > 1 ? 1.56 : 1.33);
  const gap = .065;
  const total = widths.reduce((a, w) => a + w, 0) + gap * (tiles.length - 1);
  const centers = widths.map((w, i) => widths.slice(0, i).reduce((a, n) => a + n + gap, 0) + (w - total) / 2);
  const spread = Math.min(1, 6.53 / (total + travel));
  const row = group(root);
  row.scale.x = spread;
  const light = new T.PointLight(0xffad26, 0, 3.8);
  root.add(light);
  const drawArc = rail && arc(row);
  const field = boss && magneticField(row);
  if (!boss && !rail) suspension(root, gold, green);

  const blocks = tiles.map((text, i) => {
    const w = widths[i], magnet = boss && i === next;
    const isE = rail && i === 3, leader = i === first, follower = !rail && !boss && i === next;
    const slide = group(row, 0, 1.234, .55);
    const pivot = group(slide, 0, .845);
    const shoe = isE || magnet || follower || leader ? gold : brown;
    box(slide, shoe, w - .062, .174, 1.232, 0, .01, 0, .071);
    box(slide, brown, w - .202, .12, 1.067, 0, -.105, 0);
    for (const sign of [-1, 1]) {
      const x = sign * (w / 2 - .24);
      disc(slide, gold, x, -.046, .593, .097, .088);
      disc(slide, brown, x, -.046, .641, .041, .02);
    }
    shade(slide, w * 1.65, 1.84, 0, -.246, 0, .51);
    if (magnet) horseshoe(pivot, gold);
    if (isE || magnet || leader && !rail || follower) {
      grip(pivot, isE ? 'e' : magnet ? 'r' : leader ? 'first' : 'second', w + .105, 2.01, 1.32);
    }
    if (magnet) return { slide, pivot };
    const faceColor = isE ? amber : leader ? red : follower ? 0x16887e : cream;
    const panel = material(faceColor, .04, .28);
    const body = isE ? gold : maple;
    box(pivot, body, w, 1.535, 1.086, 0, 0, 0, .149);
    box(pivot, isE ? brown : 0xc8793d, w - .099, 1.423, .172, 0, 0, .487, .084);
    box(pivot, panel, w - .137, 1.378, .178, 0, 0, .514, .088);
    const type = letter(pivot, text, leader || follower ? 0xfff9e4 : isE ? 0x703009 : ink, w - .214, 1.213, .61);
    const halo = glow(pivot, 0, .27, -.48, 3.15);
    if (isE || rail && leader) {
      cylinder(pivot, brown, 0, .77, .04, .173, .057);
      ball(pivot, gold, 0, .8, .04, .126, .106, .126);
    }
    return { slide, pivot, panel, type, halo, base: panel.color.clone() };
  });
  const hint = group(row, centers[mover] - travel / 2, 2.046, 1.031);
  if (rail) {
    grip(row, 'slot', .95, 1.96, 1.168, hint.position.x, 2.028, .55);
    for (const sign of [-1, 1]) chevron(hint, sign * .144, 0, 0, 0, .48, gold);
    box(root, green, 1.129, .102, 1.19, centers[3] - travel / 2, 1.102, .55);
  } else if (!boss) {
    for (const s of [-1, 1]) chevron(hint, s * .19, 0, 0, s > 0 ? 0 : halfTurn, .43, gold);
  }
  const sparks = [0, 1, 2].map(i => star(row, gold, 0, 0, 0, [.16, .095, .109][i], 4));
  const warm = new T.Color(0xfff9e4);
  function pose({ position, energy, time, arcProgress, held }) {
    const p = clamp(position, 0, 1), opened = travel * (1 - p);
    // Move with the finger immediately, then accelerate as the magnet gets close.
    const pull = boss ? lerp(p, T.MathUtils.smoothstep(p, .56, .96), .5) : p;
    // Hold the three short-word blocks still under the finger. Recentre the
    // joined row only after the spark reaches the vowel.
    if (rail) row.position.x = Math.min(.102, (clamp(energy, 0, 1) - p) * travel / 2);
    blocks.forEach(({ slide, pivot, panel, base, type, halo }, i) => {
      const leader = i === first, partner = !rail && !boss && i === next;
      const lightUp = leader || partner && twins;
      const side = i < mover ? -1 : 1;
      let x = centers[i] + side * opened / 2;
      if (boss && i < mover) x = centers[i] - travel / 2 * (1 - pull) + pull * .098;
      slide.position.x = x;
      pivot.position.y = .845;
      pivot.position.z = 0;
      if (panel) {
        panel.color.copy(base);
        panel.emissive.setHex(0xff9900);
        panel.emissiveIntensity = 0;
        halo.material.opacity = 0;
      }
      if (lightUp) {
        const lift = energy * (boss ? .055 : twins ? .132 : .234);
        pivot.scale.y = 1 + lift;
        pivot.position.y += lift * .793;
        pivot.position.z = energy * (rail ? .08 : .156);
        pivot.rotation.z = boss ? -.153 * pull : (partner ? .035 : -.044) * energy;
        pivot.rotation.y = -.081 * energy;
        panel.color.lerp(goldColor, clamp(energy, 0, 1));
        panel.emissiveIntensity = .174 * Math.max(0, energy);
        type.color.copy(warm).lerp(darkColor, clamp(energy, 0, 1));
        halo.material.opacity = .74 * Math.max(0, energy);
      } else if (partner) {
        pivot.scale.set(1 - .124 * energy, 1 - .218 * energy, 1);
        pivot.position.y -= .164 * energy;
        pivot.position.z -= .26 * energy;
        panel.color.multiplyScalar(1 - .5 * energy);
        type.color.copy(warm).multiplyScalar(1 - .38 * energy);
      } else if (rail && i === mover) {
        panel.emissiveIntensity = .21 + .065 * Math.sin(time * 4) + (held ? .164 : 0);
        halo.material.opacity = .55 + .09 * Math.sin(time * 3);
      }
    });
    hint.visible = p < .5;
    hint.position.x = (blocks[mover - 1].slide.position.x + blocks[mover].slide.position.x) / 2;
    hint.scale.setScalar(1 - p);
    const a = blocks[first].slide.position.x, b = blocks[mover].slide.position.x;
    light.position.set(row.position.x + (rail ? b : a) * spread, 3.19, .99);
    light.intensity = (rail ? .51 : 0) + Math.max(0, energy) * .85;
    if (field) field(b - .7, a + .55, time, p);
    if (drawArc) drawArc(arcProgress, time);
    sparks.forEach((spark, i) => {
      spark.visible = rail || energy > .12;
      spark.position.set((rail && energy < .24 ? b : a) + [-.55, .52, .31][i],
        [3.21, 3.26, 3.59][i] + .08 * Math.sin(time * 3 + i) + .23 * energy, .68);
      spark.rotation.z = .18 * Math.sin(time * 3 + i);
      spark.scale.setScalar((rail ? 1 : energy) * (.89 + .23 * Math.cos(time * 4 + i)));
    });
  }
  return { root, handles, travel: travel * spread, pose };
}
