import * as T from '/shared/three/three.module.js';
import { clamp, ease, lerp, spring } from './bench.js';

export function plaque(b, parent, label, x, y, z, w, h) {
  b.shade(parent, x, y - .04, z, w * 1.6, h * 1.7);
  b.box(parent, b.brass, x, y, z + .044, w, h, .082, h * .24, .036);
  b.box(parent, b.ivory, x, y, z + .083, w - .098, h - .092, .032, h * .15);
  b.label(parent, label, x, y, z + .102, w - .19, h * .81);
}

// A counter has a fixed hinge pin on either side of the split. Turn each
// changed drum independently, leaving the other digits undisturbed.
export function counter(b, x, y, z, size, digits, value) {
  const g = b.group(b.root, x, y, z);
  g.scale.setScalar(size);
  const w = digits * .8 + .42;
  b.shade(g, 0, -.08, .01, w * 1.7, 2.3);
  b.box(g, b.bronze, 0, 0, .11, w + .04, 1.34, .22, .18, .06);
  b.box(g, b.gold, 0, 0, .215, w, 1.29, .13, .15, .055);
  b.box(g, b.ink, 0, 0, .28, w - .18, 1.1, .075, .095);
  const wheels = Array.from({ length: digits }, (_, i) => {
    const cx = (i - (digits - 1) / 2) * .8;
    const drum = b.group(g, cx, 0, .335);
    b.box(drum, b.ivory, 0, 0, 0, .756, .98, .09, .063, .025);
    const faces = Array.from({ length: 10 }, (_, j) => b.label(drum, j, 0, 0, .05, .64, 1.04, '#30251e'));
    b.box(drum, b.bronze, 0, 0, .054, .75, .012, .009, .004);
    for (const side of [-1, 1]) b.box(g, b.ink, cx + side * .362, 0, .391, .064, .11, .038, .013);
    let previous;
    return digit => {
      if (digit === previous) return;
      const change = () => faces.forEach((face, j) => { face.visible = j === digit; });
      if (previous === undefined) change();
      else b.tween(drum, .28, p => {
        drum.rotation.x = (p < .5 ? -p : 1 - p) * 2.35;
        if (p >= .5) change();
      });
      previous = digit;
    };
  });
  const sync = n => {
    const text = String(clamp(n, 0, 10 ** digits - 1)).padStart(digits, '0');
    wheels.forEach((wheel, i) => wheel(Number(text[i])));
  };
  sync(value);
  return sync;
}

// The lever pivots at the ball socket. The grip and brass shank share the
// same local axis, including while dragged between the two detents.
export function toggle(b, x, y, scale, action, read) {
  const g = b.group(b.root, x, y, .01);
  g.scale.setScalar(scale);
  b.shade(g, .04, -.075, .008, 1.85, 1.77);
  b.disk(g, b.edge, 0, 0, .04, .53, .08, .51);
  b.disk(g, b.brass, 0, 0, .09, .51, .085, .468);
  b.ring(g, b.gold, 0, 0, .13, .455, .026);
  b.disk(g, b.ink, 0, 0, .128, .4, .043);
  b.disk(g, b.gold, 0, 0, .17, .366, .105, .321, 6);
  b.ring(g, b.bronze, 0, 0, .227, .249, .042);
  b.ball(g, b.ink, 0, 0, .215, .24, .24, .166);
  const shaft = b.group(g, 0, 0, .22);
  b.disk(shaft, b.brass, 0, 0, .35, .105, .68, .09);
  b.disk(shaft, b.gold, 0, 0, .49, .15, .085, .185);
  b.disk(shaft, b.red, 0, 0, .69, .185, .32, .212);
  b.ball(shaft, b.red, 0, 0, .841, .212, .212, .146);
  b.ring(shaft, b.gold, 0, 0, .574, .187, .018);
  b.disk(shaft, b.gold, 0, 0, .98, .063, .02, .047);
  const angle = () => read() ? -.81 : .81;
  shaft.rotation.x = angle();
  const settle = () => {
    const from = shaft.rotation.x, to = angle();
    b.tween(shaft, .39, p => { shaft.rotation.x = lerp(from, to, spring(p)); });
  };
  b.target(action, g, 0, -.11, .85, 1.52, 1.94, {
    cursor: 'ns-resize',
    start() { b.motions.delete(shaft); },
    drag({ local, moved }) {
      if (moved) shaft.rotation.x = clamp((y - local.y) * 1.8 / scale, -.94, .94);
    },
    end({ moved, dy }, cancelled) {
      if (!cancelled && (!moved || Math.abs(dy) > 4 && (dy < 0) !== !!read())) b.dispatch(action);
      settle();
    },
  });
  return settle;
}

// Fresnel edges, warm glass absorption and the reflected rectangular studio
// lights. A transparent shell keeps both support wires and the filament visible.
function glassMaterial(b) {
  return b.own(new T.ShaderMaterial({
    uniforms: { power: { value: 0 } },
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec3 normalV;
      varying vec3 eye;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.);
        normalV = normalMatrix * normal;
        eye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 normalV;
      varying vec3 eye;
      uniform float power;
      void main(){
        vec3 n = normalize(normalV);
        float edge = pow(1.-clamp(dot(n, normalize(eye)),0.,1.), 1.5);
        vec2 p = n.xy;
        float key = 1.-smoothstep(.75, 1., length(vec2(p.x+.56+.55*(p.y-.42), (p.y-.42)*.56)*6.3));
        float strip = 1.-smoothstep(.45, 1., length(vec2(p.x-.78+.19*p.y, (p.y-.13)*.27)*13.));
        float glint = pow(max(0., dot(n,normalize(vec3(-.35,.82,.3)))), 95.);
        float gloss = min(1., key*.92 + strip*.77 + glint + .5*pow(max(0.,n.y),4.));
        vec3 unlit = mix(vec3(.82,.92,.93), vec3(.37,.23,.11), smoothstep(.35,.82,edge));
        vec3 lit = mix(vec3(1.,.41,.05),vec3(1.,.28,.006), edge);
        vec3 c = mix(mix(unlit,lit,power), vec3(1.,.99,.91), gloss);
        float opacity = .28 + edge*.8 + gloss*.72 + .07*power;
        gl_FragColor = vec4(c, min(1.,opacity));
        #include <colorspace_fragment>
      }`,
  }));
}

export function bulb(b, x, y, scale) {
  const g = b.group(b.root, x, y, .018);
  g.scale.setScalar(scale);
  b.shade(g, .13, .22, .001, 2.05, 1.4);
  b.disk(g, b.bronze, 0, 0, .065, .43, .12, .41);
  b.ring(g, b.gold, 0, 0, .117, .38, .035);
  const socket = b.group(g, 0, -.08, .29);
  socket.rotation.x = .13;
  function turned(mat, points) {
    const geometry = b.shared('turned' + points, () =>
      new T.LatheGeometry(points.map(p => new T.Vector2(...p)), 48));
    return b.mesh(socket, geometry, mat, 0, 0, 0);
  }
  turned(b.ivory, [[0, -.1], [.38, -.1], [.41, -.065], [.41, .01], [.38, .06],
    [.31, .09], [.29, .17], [.32, .19], [.32, .25], [.29, .27], [0, .27]]);
  turned(b.ink, [[0, .23], [.285, .23], [.285, .55], [0, .55]]);
  for (let i = 0; i < 4; i++) {
    const band = b.ring(socket, i === 3 ? b.gold : b.brass, 0, .295 + i * .079, 0, .276, .04);
    band.rotation.x = Math.PI / 2;
    if (i !== 3) band.rotation.y = .083;
  }
  const shell = glassMaterial(b);
  const glass = turned(shell, [[.26, .5], [.29, .63], [.34, .728], [.41, .82],
    [.51, .94], [.59, 1.07], [.638, 1.21], [.65, 1.35], [.635, 1.49], [.59, 1.62],
    [.523, 1.736], [.429, 1.836], [.323, 1.91], [.19, 1.967], [0, 1.994]]);
  glass.castShadow = glass.receiveShadow = false;
  glass.renderOrder = 2;
  const filament = b.finish(0x5c341a, { emissive: 0xffd15a });
  for (const i of [-1, 1]) {
    b.wire(socket, b.bronze, [[.08 * i, .51, 0], [.09 * i, .8, 0], [.234 * i, 1.24, 0], [.243 * i, 1.37, 0]], .021);
    b.ball(socket, b.gold, .243 * i, 1.37, 0, .036);
  }
  b.wire(socket, filament, Array.from({ length: 9 }, (_, i) =>
    [(i - 4) * .061, 1.37 - (i % 2) * .118, .01]), .026);
  turned(b.gold, [[.09, .51], [.065, .73], [0, .76]]);
  const halo = b.halo(socket, 0, 1.33, .06, 2.96);
  const core = b.halo(socket, 0, 1.34, .04, 1.62, 0xffca35);
  const spill = b.halo(g, 0, .77, .05, 2.53, 0xff8a16);
  return power => {
    filament.emissiveIntensity = power * 9;
    shell.uniforms.power.value = power;
    halo.material.opacity = power * .46;
    core.material.opacity = power * .58;
    spill.material.opacity = power * .49;
  };
}

// A moving bead and its halo follow the arc length of the same copper
// centreline that was used to extrude the pipe.
export function track(b, points) {
  const path = b.wire(b.root, b.copper, points, .052);
  const g = b.group(b.root);
  const bead = b.finish(0xffdd6d, { emissive: 0xffb620, emissiveIntensity: 2.6 });
  b.ball(g, bead, 0, 0, .045, .1);
  b.halo(g, 0, 0, .1, .72);
  g.visible = false;
  return (t, live) => {
    g.visible = t > 0 && t < 1;
    if (g.visible) {
      path.getPointAt(t, g.position);
      bead.emissiveIntensity = live ? 2.6 : .05;
      g.children[1].visible = !!live;
    }
  };
}

export function gear(b, parent, x, y, z, r, teeth = 12) {
  const wheel = b.group(parent, x, y, z);
  const shape = new T.Shape();
  for (let i = 0; i <= 4 * teeth; i++) {
    const a = Math.PI * i / (2 * teeth);
    const radius = r * (i % 4 < 2 ? .85 : 1);
    shape[i ? 'lineTo' : 'moveTo'](radius * Math.cos(a), radius * Math.sin(a));
  }
  for (let i = 0; i < 6; i++) {
    const hole = new T.Path(), a = i * Math.PI / 3;
    hole.absarc(.55 * r * Math.cos(a), .55 * r * Math.sin(a), .17 * r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geom = b.shared('gear' + [r, teeth], () => new T.ExtrudeGeometry(shape,
    { depth: .08, bevelThickness: .018, bevelSize: .014, bevelSegments: 2, curveSegments: 6 }));
  b.mesh(wheel, geom, b.brass, 0, 0, 0);
  b.disk(wheel, b.bronze, 0, 0, .11, .31 * r, .12);
  b.screw(wheel, 0, 0, .18, r * .18);
  return wheel;
}

export function lightPeg(b, parent, x, y, z, r, color = 0xff250b) {
  const g = b.group(parent, x, y, z);
  b.disk(g, b.bronze, 0, 0, .025, r, .07, r * .97);
  b.ring(g, b.gold, 0, 0, .06, .87 * r, r * .09);
  const off = b.shared('pearl', () => b.finish(0xd4c3a1, { roughness: .25 }));
  const on = b.shared('light' + color, () => b.finish(color, { emissive: color, emissiveIntensity: .72, roughness: .22 }));
  const lens = b.ball(g, off, 0, 0, .065, .79 * r, .79 * r, .54 * r);
  const light = b.halo(g, 0, 0, .95 * r, r * 3.6, color);
  light.material.opacity = .45;
  return bit => {
    lens.material = bit ? on : off;
    light.visible = !!bit;
  };
}

// Press on contact, release on a spring. The dock and keyboard can strike
// the same cap without a pointer, including during its return stroke.
export function push(b, action, cap, w, h, z, disabled) {
  const rest = cap.position.z;
  const depth = Math.min(.115, h * .14);
  let held = false;
  const release = () => {
    const from = cap.position.z;
    b.tween(cap, .28, p => { cap.position.z = lerp(from, rest, spring(p)); });
  };
  b.target(action, cap, 0, 0, z, w, h, {
    disabled,
    start() {
      held = true;
      b.motions.delete(cap);
      cap.position.z = rest - depth;
    },
    end({ moved, dx, dy }, cancelled) {
      if (!cancelled && (!moved || Math.hypot(dx, dy) < 20) && !disabled?.()) b.dispatch(action);
      held = false;
      release();
    },
  });
  return () => {
    if (held) return;
    b.tween(cap, .29, p => {
      cap.position.z = rest - depth * (p < .24 ? ease(p / .24) : 1 - spring((p - .24) / .76));
    });
  };
}

// All buses on a machine share a single moving packet, with three beads
// following at fixed distances, even around corners and on the return trip.
export function packet(b, parent, size = .13) {
  const group = b.group(parent);
  const core = b.finish(0xfff8cc, { emissive: 0xffcc4a, emissiveIntensity: 3 });
  const beads = [1, .7, .46, .28].map(scale => {
    const bead = b.group(group);
    b.ball(bead, core, 0, 0, size, size * scale);
    const halo = b.halo(bead, 0, 0, size * 1.3, size * scale * 8, 0xff9514);
    halo.material.opacity = .86;
    return bead;
  });
  group.visible = false;
  return (path, progress, reverse = false) => {
    group.visible = !!path && progress > 0 && progress < 1;
    if (!group.visible) return;
    beads.forEach((bead, i) => {
      const p = progress - i * size * 1.9 / path.getLength();
      bead.visible = p >= 0;
      if (bead.visible) path.getPointAt(reverse ? 1 - p : p, bead.position);
    });
  };
}

export function phase(seq, seconds) {
  return clamp((seconds * 1000 - seq.start) / seq.ms, 0, 1);
}
