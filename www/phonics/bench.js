import * as T from '../shared/three/three.module.js';
import { ball, box, brass, bronze, cut, cylinder, disc, glow, group, material, mesh, pipe, ring, rod,
  screw, shade, star, teal, texture, wood, woodGrain } from './parts.js';

// A strip-lit studio. Bright panels and a dark horizon stay visible in the
// curved edges of polished metal even without a network or an HDR loader.
function reflections() {
  const width = 256, height = 128;
  const pixels = new Uint16Array(width * height * 4);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const u = i / width, v = j / height;
    let power = v > .55 ? .72 : v > .46 ? .045 : .41;
    if (v > .71 && v < .82 || v > .39 && v < .7 &&
      (Math.abs(u - .18) < .045 || Math.abs(u - .76) < .025 || Math.abs(u - .52) < .03)) power = 4.5;
    const rgb = v > .53 ? [.94, .98, 1] : [1, .72, .47];
    pixels.set([...rgb.map(c => T.DataUtils.toHalfFloat(c * power * .37)), T.DataUtils.toHalfFloat(1)], (j * width + i) * 4);
  }
  const map = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

export function lightStudio(scene, renderer) {
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const software = /swiftshader|llvmpipe|software/i.test(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  if (gl.getExtension('EXT_color_buffer_float')) scene.environment = reflections();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .89;
  const key = new T.DirectionalLight(0xfff1df, 2.17);
  key.position.set(-5, 10, 5);
  key.target.position.y = 2.3;
  key.castShadow = true;
  key.shadow.mapSize.setScalar(software ? 512 : 1024);
  Object.assign(key.shadow.camera, { top: 5.8, bottom: -5.8, left: -6, right: 6, far: 25 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .014;
  key.shadow.bias = -.00038;
  const rim = new T.DirectionalLight(0xffecd0, 1.66);
  rim.position.set(4, 4, -5);
  scene.add(key, key.target, rim, new T.HemisphereLight(0xfff9ed, 0xe5c5a7, .64));
  const ground = mesh(scene, new T.PlaneGeometry(11.2, 7.4), new T.ShadowMaterial({ color: 0x814922, opacity: .1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.material.onBeforeCompile = shader => {
    // Fade the cast shadow before the edge of the camera's shadow map.
    shader.vertexShader = 'varying vec2 benchXZ;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nbenchXZ = position.xy;');
    shader.fragmentShader = 'varying vec2 benchXZ;\n' + shader.fragmentShader.replace(
      '#include <tonemapping_fragment>',
      'gl_FragColor.a *= 1.0 - smoothstep(0.64, 1.0, length(benchXZ / vec2(5.6, 3.7)));\n#include <tonemapping_fragment>');
  };
  shade(scene, 10, 6.4, .15, .004, -.04, .32);
  shade(scene, 9, 4.8, 0, .009, 0, .61);
}

function cog(parent, metal, radius, teeth, x, y, z) {
  const profile = new T.Shape();
  const polar = (a, r) => [Math.sin(a) * radius * r, Math.cos(a) * radius * r];
  for (let i = 0; i < teeth; i++) {
    for (const [offset, r] of [[0, .81], [.11, 1], [.45, 1], [.56, .81]]) {
      const p = polar((i + offset) * 2 * Math.PI / teeth, r);
      if (i || offset) profile.lineTo(...p);
      else profile.moveTo(...p);
    }
  }
  profile.closePath();
  for (let i = 0; i < 6; i++) {
    const hole = new T.Path();
    hole.absarc(...polar(i * Math.PI / 3, .53), radius * .155, 0, Math.PI * 2);
    profile.holes.push(hole);
  }
  const gear = cut(parent, metal, profile, .135, .014);
  gear.position.set(x, y, z);
  return gear;
}

function nameplate(root, gold, brown) {
  const front = group(root, 0, .66, 1.769);
  box(front, brown, 1.97, .445, .08, 0, 0, 0, .04);
  box(front, gold, 1.9, .394, .072, 0, 0, .046, .035);
  const map = texture(512, ctx => {
    ctx.font = '700 122px "Lucca Pinyin", sans-serif';
    ctx.fillStyle = '#622c0a';
    ctx.textAlign = 'center';
    ctx.fillText('Lucca', 256, 110);
  }, 144);
  mesh(front, new T.PlaneGeometry(1.48, .415), new T.MeshBasicMaterial({
    map, transparent: true, depthWrite: false,
  }), 0, .012, .085);
  for (const s of [-1, 1]) {
    star(front, brown, s * .72, 0, .085, .095);
    box(front, brown, 1.68, .039, .018, s * 2.14, 0, .014, .008);
    for (const dx of [1.18, 3.1]) disc(front, gold, dx * s, 0, .026, .046, .04);
    screw(front, gold, s * 3.43, 0, .017, .114);
  }
}

// The rear bearing assembly travels up two telescoping posts in portrait.
export function buildBench(scene) {
  const base = group(scene);
  const grain = woodGrain();
  const walnut = wood(0x674231, grain), oak = wood(0xbc9366, grain);
  const gold = brass(), green = teal(), brown = bronze(), deep = material(0x144c45, .21);
  for (const s of [-1, 1]) {
    for (const z of [-1.2, 1.2]) {
      cylinder(base, brown, s * 3.08, .12, z, .28, .24, .24);
      cylinder(base, gold, s * 3.08, .078, z, .265, .058);
      shade(base, 1.75, 1.4, s * 3.08, .014, z, .42);
    }
  }
  box(base, walnut, 7.59, .255, 3.65, 0, .285, 0, .119);
  box(base, gold, 7.49, .089, 3.56, 0, .414, 0, .04);
  box(base, oak, 7.51, .526, 3.56, 0, .68, 0, .126);
  box(base, walnut, 7.08, .053, 3.17, 0, .938, 0, .025);
  box(base, deep, 6.94, .042, 3.02, 0, .963, 0, .02);
  nameplate(base, gold, brown);

  const track = group(base);
  for (const z of [.06, 1.04]) {
    rod(track, gold, [-3.48, 1.16, z], [3.48, 1.16, z], .083);
    for (const s of [-1, 1]) {
      box(track, brown, .255, .38, .36, s * 3.405, 1.124, z, .065);
      cylinder(track, gold, s * 3.405, 1.317, z, .106, .049);
    }
  }
  for (const s of [-1, 1]) {
    box(track, green, .23, .4, 1.36, s * 3.41, 1.15, .56, .092);
    screw(track, gold, s * 3.41, 1.155, 1.242);
  }
  // A scale along the front lip and a stop at each end.
  const scale = texture(1024, (ctx, w, h) => {
    ctx.fillStyle = '#ffda84';
    for (let i = 0; i <= 60; i++) ctx.fillRect(1 + i * 17, 0, i % 5 ? 2 : 4, i % 5 ? h * .49 : h);
  }, 48);
  const ruler = mesh(base, new T.PlaneGeometry(6.52, .256),
    new T.MeshBasicMaterial({ map: scale, transparent: true }), 0, .988, 1.337);
  ruler.rotation.x = -Math.PI / 2;

  const head = group(base, 0, 0, -.93);
  const gears = [], legs = [], lamps = [];
  const housing = teal();
  box(head, deep, 3.77, 1.3, .49, 0, -.97, 0, .22);
  box(head, housing, 3.67, 1.19, .51, 0, -.935, .038, .215);
  const gauge = group(head, 0, -1.094, .301);
  box(gauge, gold, 2.211, .468, .132, 0, 0, 0, .065);
  box(gauge, deep, 2.105, .369, .125, 0, 0, .052, .061);
  for (let i = -2; i <= 2; i++) {
    const x = i * .381;
    disc(gauge, brown, x, 0, .124, .146, .037);
    ring(gauge, gold, x, 0, .149, .124, .016);
    const lamp = material(0xbc5012, .13, .21);
    lamp.emissive.setHex(0xff8a05);
    ball(gauge, lamp, x, 0, .157, .107, .107, .067);
    lamps.push({ lamp, halo: glow(gauge, x, 0, .244, .56) });
  }
  for (const s of [-1, 1]) {
    const leg = group(base, 2.096 * s, .98, -.91);
    legs.push(leg);
    cylinder(leg, green, 0, .5, 0, .232, 1, .276);
    for (const y of [.05, .87]) cylinder(leg, gold, 0, y, 0, .3, .08);
    cylinder(head, brown, s * 2.096, -1.27, 0, .32, .29);
    pipe(head, gold, [[2.1*s,-1.1,0],[2.07*s,-.61,0],[1.89*s,-.37,0],[1.34*s,-.32,0]], .09);
    const x = s * 2.096;
    const bearing = group(head, 0, 0, .127);
    disc(bearing, brown, x, -.966, 0, .682, .39);
    disc(bearing, deep, x, -.966, .21, .654, .07);
    ring(bearing, gold, x, -.966, .239, .646, .046);
    const gear = cog(bearing, gold, .556, 13, x, -.966, .327);
    gears.push(gear);
    disc(bearing, brown, x, -.966, .43, .157, .085);
    screw(bearing, gold, x, -.966, .484, .107);
    const cap = group(head, x, -.238, 0);
    cylinder(cap, gold, 0, 0, 0, .158, .129);
    ball(cap, material(0xae563a, .16, .43), 0, .111, 0, .134, .142, .134);
  }
  cylinder(head, gold, 0, -.537, 0, 1.24, .23, .84);
  cylinder(head, walnut, 0, -.404, 0, 1.48, .182, 1.22);
  cylinder(head, green, 0, -.236, 0, 1.5, .246);
  cylinder(head, gold, 0, -.093, 0, 1.53, .09);
  cylinder(head, oak, 0, -.041, 0, 1.45, .08);
  ring(head, gold, 0, -.338, 0, 1.49, .046).rotation.x = Math.PI / 2;
  for (let i = -4; i <= 4; i++) {
    const a = i * .286;
    ball(head, gold, 1.496 * Math.sin(a), -.23, 1.496 * Math.cos(a), .041);
  }
  shade(head, 2.96, 2.6, 0, .006, 0, .43);

  return {
    head, track, grain,
    configure(machine) {
      housing.color.setHex({ 'bossy-r': 0x8b4738, 'vowel-teams': 0x456579, 'tumbler': 0x86573b, 'magic-e': 0x345f58 }[machine]);
      track.visible = machine !== 'tumbler';
    },
    lift(y) {
      head.position.y = y;
      for (const leg of legs) leg.scale.y = y - 2.2;
    },
    turn(position) {
      const angle = position * 1.76;
      gears[0].rotation.z = angle;
      gears[1].rotation.z = -angle;
      lamps.forEach(({ lamp, halo }, i) => {
        const lit = T.MathUtils.smoothstep(Math.abs(position), (4 - i) * .18, (5 - i) * .18);
        lamp.emissiveIntensity = .025 + lit * 1.6;
        halo.material.opacity = lit * .23;
      });
    },
  };
}
