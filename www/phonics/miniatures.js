import * as T from '../shared/three/three.module.js';
import { ball, box, brass, cut, cylinder, disc, glow, group, material, mesh, pipe, ring, rod, star } from './parts.js';

const red = 0xe73821, rose = 0xff8376, yellow = 0xffb31a, orange = 0xff781f, mint = 0x1eac92;
const leaf = 0x7db833, cream = 0xfff5d8, blue = 0x2477c5, sky = 0x80d8ea, navy = 0x23384c;
const brown = 0x904420, tan = 0xefaa54, black = 0x301b18, white = 0xfffcf4;
const { sin, cos, PI } = Math;
const both = [-1, 1];

function eyes(p, y, z, space, r, closed = false) {
  for (const s of both) {
    const x = s * space;
    if (closed) pipe(p, black, [[x-r, y, z], [x, y-r*.5, z], [x+r, y, z]], r * .28);
    else {
      ball(p, black, x, y, z, r, r * 1.24, r);
      ball(p, white, x - .27*r, y + .43*r, z + .82*r, .31*r);
    }
  }
}

function cap(p) {
  const hat = group(p);
  hat.rotation.set(.044, -.72, .024);
  hat.scale.set(1.167, 1.177, 1);
  const cloth = material(0xe01a11, .02, .59), piping = material(0x9e1008);
  const crown = mesh(hat, new T.SphereGeometry(1, 48, 24, 0, PI*2, 0, PI/2), cloth);
  crown.scale.set(1, .955, 1.056);
  cylinder(hat, piping, 0, -.036, 0, 1, .081, .983, 64).scale.z = 1.055;
  for (let i = 0; i < 6; i++) {
    const a = (i + .5) * PI / 3;
    const seam = Array.from({ length: 13 }, (_, j) => {
      const t = PI / 2 * j / 12;
      return [sin(a) * cos(t), .956 * sin(t), 1.056 * cos(a) * cos(t)];
    });
    pipe(hat, piping, seam, .012);
    const eyelet = group(hat);
    eyelet.rotation.y = i * PI / 3;
    const vent = group(eyelet, 0, .726, .65 * (1 + .056 * cos(eyelet.rotation.y) ** 2));
    vent.rotation.x = -.89;
    disc(vent, brown, 0, 0, 0, .041, .015);
    ring(vent, piping, 0, 0, .014, .044, .01);
  }
  ball(hat, piping, 0, .967, 0, .116, .069, .116);
  const brim = group(hat, 0, -.04, .989);
  brim.rotation.x = .077;
  const visor = ball(brim, red, 0, 0, 0, .975, .077, .807);
  const points = [];
  for (let i = 0; i <= 36; i++) {
    const a = i * PI / 36;
    points.push([.935*cos(a), .021, .781*sin(a)]);
  }
  pipe(brim, piping, points, .022);
  for (let i = 0; i < visor.geometry.attributes.position.count; i++) {
    const pos = visor.geometry.attributes.position;
    pos.setY(i, pos.getY(i) - .095 * pos.getX(i) ** 2);
  }
  visor.geometry.computeVertexNormals();
  const badge = group(hat, 0, .414, .939);
  badge.rotation.x = -.43;
  disc(badge, goldThread(), 0, 0, 0, .337, .05);
  disc(badge, cream, 0, 0, .028, .298, .046);
  star(badge, red, 0, .004, .061, .216);
}

function goldThread() { return material(0xffc24b, .23); }

function cape(p) {
  const cloth = group(p);
  const geo = new T.PlaneGeometry(2.3, 1.84, 48, 28);
  const pos = geo.attributes.position, base = pos.array.slice();
  const silk = material(red, .11);
  silk.side = T.DoubleSide;
  mesh(cloth, geo, silk);
  function fold(t) {
    for (let i = 0; i < pos.count; i++) {
      const x = base[i*3], y = base[i*3+1], f = .5 - y/1.84;
      const ripple = sin(11*x + 2*f + t*1.8);
      pos.setXYZ(i, x * (.32 + .69*f) + .49*f*f, y + .073*f*ripple, (.054 + .114*f)*ripple);
    }
    geo.computeVertexNormals();
    pos.needsUpdate = true;
  }
  fold(0);
  const collar = ring(p, red, 0, .96, 0, .35, .121);
  collar.rotation.x = 1.1;
  disc(p, brass(), 0, .79, .32, .162, .092);
  star(p, yellow, .121, .19, .184, .316);
  return time => fold(time);
}

// Wooden animals share facial proportions, with different silhouettes,
// muzzles, tails and ears for each word.
function animal(p, kind) {
  const rabbit = kind === 'hop', cat = kind === 'cat' || kind === 'sat';
  const pup = kind === 'pug', bear = kind === 'cub', mouse = kind === 'rat';
  const color = rabbit ? cream : bear ? 0xb5622c : mouse ? 0x8c99aa : pup ? 0xeab167 : orange;
  const body = group(p);
  body.rotation.y = -.26;
  ball(body, color, 0, .45, 0, .47, .52, .43);
  ball(body, cream, 0, .412, .19, .36, .412, .29);
  const head = group(body, 0, 1.013, .03);
  ball(head, color, 0, 0, 0, .663, .544, .551);
  for (const s of both) {
    const ear = group(head, s * .419, .358, -.061);
    ear.rotation.z = -s * (rabbit ? .31 : .51);
    if (cat) {
      cylinder(ear, color, 0, .05, 0, .034, .58, .294, 12);
      cylinder(ear, rose, 0, .074, .082, .025, .335, .149);
    } else {
      const r = rabbit ? .158 : .222;
      ball(ear, pup ? brown : color, 0, rabbit ? .31 : 0, 0, r, rabbit ? .512 : .243, .123);
      ball(ear, pup || bear ? black : rose, 0, rabbit ? .34 : 0, .081, r * .719, rabbit ? .385 : .167, .066);
    }
    ball(body, color, s*.307, .13, .28, .195, .135, .204);
    ball(body, color, s*.386, .485, .247, .133, .217, .145).rotation.z = -s * .374;
    if (cat || mouse) for (const dy of [-.06,.05]) {
      rod(head, brown, [s*.266,-.109,.505], [s*.77,-.109+dy,.495], .013);
    }
    if (pup) ball(head, brown, s*.254, .076, .45, .197, .203, .127);
    ball(head, pup ? brown : cream, s*.095, -.115, .49, .163, .131, .114);
  }
  eyes(head, .066, pup ? .579 : .508, .254, .064);
  ball(head, rabbit || mouse ? rose : black, 0, -.054, .607, .083, .063, .043);
  if (cat) for (const x of [-.14, 0, .14]) ball(head, 0xa63b19, x, .388, .376, .047, .122, .055).rotation.x = -.84;
  if (cat || mouse) pipe(body, mouse ? rose : color, [[.251,.143,0],[.731,.16,-.071],[.9,.59,-.08],[.835,.776,.033]], mouse ? .033 : .083);
  if (rabbit) ball(body, cream, .507, .409, -.261, .192);
  if (bear) {
    ring(body, mint, 0, .676, 0, .411, .104).rotation.x = PI/2;
    box(body, mint, .169, .387, .093, .123, .467, .481).rotation.z = .26;
  }
  if (kind === 'sat') {
    box(p, blue, 1.36, .182, 1.13, 0, -.064, .047, .073);
    for (const x of both) for (const z of both) {
      cylinder(p, tan, .515*x, -.428, .365*z, .092, .658);
    }
    box(p, blue, 1.24, .629, .209, 0, .419, -.484, .088);
  }
  return time => {
    head.rotation.z = sin(time * 2.4) * .069;
    if (rabbit) body.position.y = .41 * Math.max(0, sin(time * 4));
  };
}

function kit(p) {
  p.rotation.y = -.36;
  box(p, red, 2.05, .876, 1.066, 0, .453, 0, .114);
  box(p, navy, 2.06, .072, 1.06, 0, .671, 0);
  box(p, red, 2.055, .313, 1.069, 0, .851, 0, .107);
  pipe(p, navy, [[-.385,.99,0],[-.35,1.254,0],[0,1.296,0],[.35,1.254,0],[.385,.99,0]], .077);
  for (const s of both) box(p, brass(), .24, .362, .086, s*.656, .668, .551);
  box(p, cream, .452, .148, .054, 0, .453, .543);
  box(p, cream, .148, .452, .06, 0, .453, .543);
}

function kite(p) {
  const diamond = group(p, 0, .352);
  const corners = [[0,1],[.867,.189],[0,-.974],[-.867,.189]];
  corners.forEach((point, i) => cut(diamond, [yellow, red, mint, blue][i],
    [[0,.189], point, corners[(i+1)%4]], .056));
  rod(diamond, tan, [0,1,.054], [0,-.974,.054], .022);
  rod(diamond, tan, [-.855,.189,.054], [.855,.189,.054], .022);
  pipe(diamond, brown, [[0,-.955,0],[-.107,-1.346,0],[.337,-1.657,0],[.38,-2,0]], .025);
  for (const s of both) {
    cut(diamond, red, [[-.1,-1.323],[s*.276-.1,-1.219],[s*.276-.1,-1.45]], .042);
  }
  return time => { diamond.rotation.z = .347 + .122 * sin(time * 3); };
}

function cube(p) {
  const cube = group(p);
  box(cube, blue, 1.45, 1.45, 1.45, 0, 0, 0, .119);
  const cap = brass();
  for (const s of both) for (const z of both) for (const t of both)
    ball(cube, cap, s*.642, t*.642, z*.642, .103);
  star(cube, yellow, 0, 0, .765, .429);
  cube.rotation.set(.21, -.539, 0);
  return time => { cube.rotation.y = -.539 + .323 * sin(time*2); };
}

function hope(p) {
  cylinder(p, red, 0, .292, 0, .536, .58, .339);
  cylinder(p, orange, 0, .589, 0, .559, .139);
  cylinder(p, brown, 0, .66, 0, .49, .028);
  const stem = group(p, 0, .651);
  rod(stem, leaf, [0,0,0], [0,.7,0], .046);
  for (const s of both) ball(stem, leaf, s*.274, .373, 0, .383, .164, .147).rotation.z = s*.561;
  const heart = new T.Shape();
  heart.moveTo(0, .538);
  heart.bezierCurveTo(-1.05,1.237,-.365,1.621,0,1.247);
  heart.bezierCurveTo(.365,1.621,1.05,1.237,0,.538);
  cut(stem, red, heart, .138, .056);
  return (time, live, pop) => { stem.scale.y = .38 + .62*T.MathUtils.smoothstep(pop, 0, .74); };
}

function tap(p) {
  const chrome = material(0xc9e2ec, .72, .212);
  cylinder(p, chrome, -.592, .456, 0, .158, .845);
  cylinder(p, chrome, -.592, .092, 0, .328, .18);
  pipe(p, chrome, [[-.593,.65,0],[-.592,1.042,0],[-.353,1.128,0],[.591,1.128,0],[.746,.959,0]], .16);
  cylinder(p, chrome, .748, .887, 0, .215, .207);
  cylinder(p, brass(), -.116, 1.334, 0, .137, .353);
  box(p, red, .882, .159, .243, -.116, 1.553, 0, .078);
  for (const x of [-.556, .324]) ball(p, red, x, 1.552, 0, .129);
  const drop = ball(p, blue, .748, .174, 0, .117, .17, .114);
  p.rotation.y = .18;
  return time => { drop.position.y = .68 - .509 * (time * 1.51 % 1) ** 2; };
}

function tape(p) {
  p.rotation.y = -.534;
  for (const [r, color, width] of [[.736, yellow, .314], [.437, cream, .064]]) {
    const shape = new T.Shape();
    shape.absarc(0, 0, r, 0, PI*2);
    const hole = new T.Path();
    hole.absarc(0, 0, r - width, 0, PI*2);
    shape.holes.push(hole);
    cut(p, color, shape, .567, .015);
  }
  box(p, yellow, 1.49, .062, .556, .708, -.698, 0);
  box(p, orange, .29, .069, .561, 1.439, -.648, 0).rotation.z = .413;
}

function mat(p, word) {
  const rug = group(p);
  const rugColor = word === 'rug' ? red : blue;
  rug.rotation.set(.494, -.339, .119);
  box(rug, rugColor, 2, .073, 1.364);
  for (const x of both) {
    for (let j = -5; j <= 5; j++) box(rug, cream, .197, .054, .048, x*1.049, -.01, j*.115);
    for (const dx of [.65, .78]) box(rug, cream, .066, .019, 1.36, x*dx, .04, 0);
  }
  star(rug, yellow, 0, .063, 0, .435).rotation.x = -PI / 2;
}

function mate(p, word) {
  for (const s of both) {
    const pal = group(p, s*(word === 'hug' ? .401 : .551));
    pal.rotation.z = s * .133;
    ball(pal, s > 0 ? orange : mint, 0, .58, 0, .501, .529, .479);
    eyes(pal, .626, .449, .15, .046);
    pipe(pal, black, [[-.083,.503,.468],[0,.464,.48],[.083,.503,.468]], .019);
    for (const side of both) {
      ball(pal, brown, side*.198, .082, .123, .161, .092, .219);
      ball(pal, yellow, side*.462, .489, .16, .118, .229, .121).rotation.z = -side * .655;
    }
  }
}

function pin(p) {
  p.rotation.z = -.48;
  cylinder(p, material(0xd2e6ea, .73), 0, .355, 0, .049, .91, .01);
  cylinder(p, red, 0, 1, 0, .253, .462, .358);
  for (const y of [.796, 1.271]) cylinder(p, red, 0, y, 0, .416, .146);
}

function pine(p) {
  cylinder(p, brown, 0, .212, 0, .143, .425);
  for (let i = 0; i < 3; i++) {
    cylinder(p, [0x0d6958, 0x149864, leaf][i], 0, .849+i*.471, 0, .041, 1.12, .876-i*.135, 11);
  }
}

function tub(p) {
  ball(p, mint, 0, .48, 0, 1.057, .522, .615);
  const rim = ring(p, cream, 0, .74, 0, .774, .079);
  rim.scale.set(1.299, .777, 1);
  rim.rotation.x = PI / 2;
  ball(p, sky, 0, .739, 0, .949, .133, .532);
  for (const s of both) ball(p, brass(), .628*s, .113, .213, .123);
  for (let i = 0; i < 6; i++) ball(p, white, .396 + .278*sin(i*4), .877+ .226*sin(i), .023, .157);
  ball(p, yellow, -.341, .968, .117, .269, .143, .174);
  ball(p, yellow, -.451, 1.159, .162, .178);
  ball(p, orange, -.611, 1.117, .236, .125, .05, .089);
  ball(p, black, -.476, 1.189, .318, .037);
}

function tube(p) {
  const bend = new T.CatmullRomCurve3([[-.967,0,.389],[-.37,0,.282],[.284,.52,0],[.783,.791,.482],[.79,.793,.992]]
    .map(v => new T.Vector3(...v)));
  const outside = material(blue);
  outside.side = T.DoubleSide;
  mesh(p, new T.TubeGeometry(bend, 42, .331, 32, false), outside);
  for (const t of [0, 1]) {
    const end = ring(p, yellow, ...bend.getPoint(t).toArray(), .336, .058);
    end.quaternion.setFromUnitVectors(new T.Vector3(0,0,1), bend.getTangent(t));
  }
}

function bat(p) {
  const wings = both.map(s => {
    const wing = group(p, s*.23, .67);
    wing.scale.x = s;
    const edge = new T.Shape();
    edge.moveTo(0, 0);
    edge.quadraticCurveTo(.613,.88,1.16,.295);
    edge.quadraticCurveTo(.767,.337,.824,-.12);
    edge.quadraticCurveTo(.462,.092,.469,-.313);
    edge.quadraticCurveTo(.213,-.172,0,-.443);
    cut(wing, 0x554585, edge, .074);
    pipe(wing, navy, [[0,0,.044],[.585,.458,.044],[1.15,.294,.044]], .042);
    return wing;
  });
  ball(p, navy, 0, .344, 0, .294, .356, .237);
  ball(p, navy, 0, .728, .104, .407, .319, .24);
  for (const s of both) {
    cylinder(p, navy, s*.236, .994, .084, .017, .346, .158);
    ball(p, cream, s*.16, .767, .309, .09, .103, .06);
  }
  eyes(p, .762, .369, .164, .041);
  ball(p, rose, 0, .656, .339, .057);
  return t => wings.forEach(wing => { wing.rotation.z = sin(6*t)*.25*wing.scale.x; });
}

function hat(p) {
  cylinder(p, navy, 0, .762, 0, .77, 1.344, .654);
  cylinder(p, navy, 0, .139, 0, 1.087, .154);
  cylinder(p, red, 0, .392, 0, .697, .305, .677);
  ring(p, navy, 0, 1.429, 0, .742, .05).rotation.x = PI/2;
  box(p, brass(), .343, .266, .05, 0, .385, .693);
  box(p, red, .233, .138, .05, 0, .385, .701);
}

function cake(p) {
  cylinder(p, mint, 0, .068, 0, .976, .098);
  cylinder(p, tan, 0, .503, 0, .832, .747);
  for (const y of [.426, .836]) cylinder(p, cream, 0, y, 0, .851, .149);
  for (let i = 0; i < 12; i++) {
    const x = .706 * sin(i*PI/6), z = .706*cos(i*PI/6);
    ball(p, cream, x, .914, z, .164, .114, .159);
    if (i%2) ball(p, red, x, 1.034, z, .108);
  }
  cylinder(p, blue, 0, 1.192, 0, .082, .592);
  const flame = ball(p, orange, 0, 1.688, 0, .103, .202, .101);
  glow(p, 0, 1.716, 0, .679);
  return t => { flame.scale.y = .196 + .027*sin(11*t); };
}

function bake(p) {
  p.rotation.y = -.298;
  box(p, blue, 2, .514, 1.04, 0, .306, 0, .158);
  box(p, navy, 2.185, .13, 1.149, 0, .519, 0);
  box(p, tan, 1.855, .593, .968, 0, .679, 0, .284);
  for (const x of [-.49,0,.49]) {
    ball(p, tan, x, .874, 0, .397, .292, .46);
    ball(p, cream, x, 1.155, 0, .049, .024, .277).rotation.y = -.388;
    pipe(p, cream, [[x,1.34,0],[x-.056,1.45,0],[x+.019,1.57,0],[x,1.65,0]], .028);
  }
}

function lake(p) {
  ball(p, blue, 0, .083, 0, 1.315, .135, .943);
  for (const s of both) {
    cylinder(p, mint, s*.474, .615, -.433, .066, 1.061, .649, 7);
    cylinder(p, cream, s*.474, 1.046, -.433, .048, .275, .219, 7);
    ball(p, sky, s*.38, .212, .364*s, .253, .031, .048);
  }
  ball(p, yellow, 0, 1.084, -.592, .346);
  for (const x of [-.54, .219]) ball(p, white, x, .191, .499, .218, .027, .037);
}

function tool(p, word) {
  const item = group(p);
  item.rotation.z = word === 'make' ? -.457 : .346;
  cylinder(item, tan, 0, 0, 0, .083, 1.86);
  if (word === 'make') {
    cylinder(item, red, 0, -.713, 0, .139, .723);
    box(item, navy, 1.114, .363, .339, 0, .864, 0, .064);
    disc(item, material(0xc9cfca, .38), 0, .856, .183, .1, .05);
    cylinder(item, navy, -.57, .864, 0, .254, .21).rotation.z = PI/2;
  } else {
    const sweep = word === 'sweep';
    box(item, red, 1.32, .175, .251, 0, -.709, 0);
    for (let j = -5; j <= 5; j++) {
      const x = j*.12;
      if (sweep) cylinder(item, yellow, x, -1.09, 0, .057, .632, .079, 8);
      else pipe(item, mint, [[x,-.727,0],[x,-1.069,0],[x,-1.144,.127]], .035);
    }
  }
}

function snake(p) {
  const body = pipe(p, leaf, [[-.871,.099,0],[-.54,.182,.14],[.333,.166,.078],[.668,.4,0],[.398,.714,0],[-.254,.901,.012],[-.25,1.44,0]], .197);
  body.rotation.y = .245;
  ball(p, leaf, -.226, 1.414, .132, .481, .33, .331);
  eyes(p, 1.492, .424, .194, .054);
  pipe(p, red, [[-.23,1.362,.446],[-.23,1.271,.559],[-.319,1.197,.546]], .023);
  for (let i = 0; i < 5; i++) ball(p, yellow, -.458+i*.164, .169, .282, .05);
}

function light(p) {
  const bulb = material(yellow, .13, .193);
  bulb.emissive.setHex(0xffb11d);
  ball(p, bulb, 0, .991, 0, .541, .568, .529);
  cylinder(p, bulb, 0, .537, 0, .421, .397, .217);
  cylinder(p, navy, 0, .18, 0, .228, .358);
  for (let i = 0; i < 3; i++) cylinder(p, brass(), 0, i*.11+.07, 0, .259, .055);
  for (let i = -3; i <= 3; i++) {
    const a = i*.588;
    rod(p, orange, [.735*sin(a), .991+.735*cos(a), 0], [.962*sin(a), .991+.962*cos(a), 0], .044);
  }
  glow(p, 0, 1, 0, 1.877);
  return t => { bulb.emissiveIntensity = .635 + .233*sin(t * 3); };
}

function moon(p, word) {
  const disk = group(p);
  if (word === 'night') ball(p, navy, 0, 0, -.186, 1.19, 1.14, .194);
  const crescent = new T.Shape();
  crescent.moveTo(.108, .953);
  crescent.bezierCurveTo(-1.31,1.004,-1.217,-1.129,.174,-.918);
  crescent.quadraticCurveTo(.607,-.884,.785,-.376);
  crescent.bezierCurveTo(-.22,-.734,-.549,.508,.108,.953);
  const moon = material(yellow);
  moon.emissive.setHex(0xff9819);
  cut(disk, moon, crescent, .172, .066);
  star(disk, word === 'night' ? cream : orange, .61, .472, .053, .312);
  star(disk, yellow, .832, .04, .03, .108, 4);
  const light = glow(disk, -.04, 0, -.128, 2.11);
  return (t, live) => {
    light.visible = live;
    moon.emissiveIntensity = live ? .295 + .19*sin(3*t) : 0;
    disk.rotation.z = live ? .141*sin(t*2.32) : 0;
  };
}

function right(p) {
  cut(p, mint, [[-1,.22],[.215,.22],[.215,.563],[1,0],[.215,-.563],[.215,-.22],[-1,-.22]], .362, .076);
  for (let i = 0; i < 3; i++) ball(p, cream, -.71+i*.258, 0, .254, .071);
}

function fight(p) {
  for (const s of both) {
    const glove = group(p, s*.606);
    glove.rotation.z = s*.436;
    const color = s > 0 ? blue : red;
    ball(glove, color, 0, .487, 0, .463, .512, .38);
    ball(glove, color, s*-.205, .29, .258, .184, .321, .184);
    box(glove, cream, .674, .37, .594, 0, -.076, 0, .093);
    box(glove, color, .435, .14, .086, 0, -.076, .295);
  }
  star(p, yellow, 0, 1.287, 0, .25, 4);
}

function sight(p) {
  ball(p, cream, 0, 0, 0, .993, .658, .531);
  disc(p, mint, 0, 0, .48, .464, .13);
  disc(p, navy, 0, 0, .553, .281, .081);
  ball(p, white, -.121, .16, .609, .087);
  for (let i = -2; i <= 2; i++) {
    rod(p, navy, [.39*i,.62-.061*i*i,0],[.482*i,.864-.075*i*i,0], .041);
  }
}

function knight(p) {
  const steel = material(0x9ebccd, .54);
  ball(p, steel, 0, .723, 0, .666, .723, .63);
  cylinder(p, steel, 0, .439, 0, .651, .779, .716);
  box(p, navy, 0.997, .163, .202, 0, .801, .502, .079);
  for (let i=-2;i<=2;i++) box(p, navy, .051, .323, .116, i*.141, .429, .654-.014*i*i);
  for (const s of both) disc(p, brass(), s*.555, .792, .348, .102, .06);
  pipe(p, red, [[0,1.382,0],[.23,1.702,0],[.729,1.706,0],[.991,1.478,-.15]], .171);
  p.rotation.y = -.333;
}

function mop(p) {
  p.rotation.z = .218;
  cylinder(p, tan, 0, .654, 0, .065, 1.699);
  cylinder(p, red, 0, -.167, 0, .275, .267);
  for (let i = 0; i < 14; i++) {
    const a = i*PI/7;
    pipe(p, i%2 ? mint : sky, [[.203*sin(a),-.252,.203*cos(a)],[.333*sin(a),-.618,.333*cos(a)],
      [.691*sin(a),-.753,.569*cos(a)]], .083);
  }
}

function top(p) {
  const spin = group(p);
  cylinder(spin, red, 0, .446, 0, .867, .884, .046);
  cylinder(spin, blue, 0, 1.01, 0, .278, .3, .87);
  cylinder(spin, yellow, 0, 1.339, 0, .122, .549);
  for (const y of [.64, .853]) cylinder(spin, yellow, 0, y, 0, y+.061, .091, y-.025);
  for (let i=0;i<8;i++) ball(spin, white, .499*sin(i*PI/4), .55, .499*cos(i*PI/4), .08);
  return t => { spin.rotation.set(0, t*5.4, .152*cos(3.12*t), 'ZXY'); };
}

function pop(p) {
  ball(p, red, 0, 1.236, 0, .616, .729, .617);
  ball(p, cream, -.306, 1.56, .458, .071, .147, .039).rotation.z = -.4;
  cylinder(p, red, 0, .47, 0, .039, .172, .125);
  pipe(p, brown, [[0,.543,0],[.121,.244,0],[-.09,0,0]], .021);
  for (let i = -2; i <= 2; i++) rod(p, orange, [.84*sin(i), 1.234+.911*cos(i), 0], [1.065*sin(i), 1.234+1.12*cos(i), 0], .034);
}

function shop(p) {
  box(p, tan, 1.936, 1.32, 1, 0, .671, 0);
  box(p, mint, .541, .988, .071, -.484, .511, .51);
  ball(p, yellow, -.293, .43, .553, .048);
  box(p, sky, .829, .668, .067, .396, .602, .522);
  for (let i=-3;i<=3;i++) {
    const col = i%2 ? red : cream;
    box(p, col, .308, .308, 1.361, i*.305, 1.329, .178).rotation.x = .163;
    disc(p, col, i*.305, 1.121, .819, .153, .123);
  }
  p.rotation.y = -.175;
}

function stop(p) {
  rod(p, navy, [0,0,0], [0,1,0], .076);
  for (const [r, z, color] of [[.813,0,white],[.73,.098,red]]) {
    const sign = cylinder(p, color, 0, 1.285, z, r, .11, r, 8);
    sign.rotation.x = PI/2;
    sign.rotation.y = PI/8;
  }
  box(p, white, 1.042, .242, .053, 0, 1.288, .168);
}

function mug(p, word) {
  const jug = word === 'jug', color = jug ? mint : red;
  ring(p, color, .694, .664, 0, .346, .114);
  cylinder(p, color, 0, .663, 0, jug ? .382 : .651, 1.276, .597);
  if (jug) {
    ball(p, color, 0, .532, 0, .653, .583, .653);
    ball(p, color, -.421, 1.264, 0, .231, .104, .223);
  }
  cylinder(p, brown, 0, 1.307, 0, jug ? .342 : .635, .012);
  ring(p, cream, 0, 1.28, 0, jug ? .374 : .627, .048).rotation.x = PI/2;
  star(p, yellow, 0, .602, .646, .314);
  p.rotation.y = -.236;
}

function bug(p) {
  const insect = group(p);
  insect.rotation.y = -.61;
  ball(insect, navy, 0, .365, 0, .644, .378, .796);
  for (const s of both) {
    ball(insect, red, .278*s, .492, 0, .389, .437, .746);
    for (const z of [-.333,.061,.379]) ball(insect, black, s*.438, .857-.43*z*z, z, .091);
    for (const z of [-.43,0,.43]) ball(insect, navy, .563*s, .147, z, .153, .101, .095);
    pipe(insect, black, [[s*.123,.556,.687],[s*.241,.808,.701],[s*.419,.841,.824]], .021);
    ball(insect, orange, s*.419, .841, .824, .057);
  }
  ball(insect, navy, 0, .412, .681, .432, .36, .337);
  for (const s of both) ball(insect, cream, s*.152, .454, .97, .101);
  eyes(insect, .456, 1.065, .151, .043);
}

function sheep(p) {
  for (const s of both) for (const v of both) cylinder(p, navy, .386*s, .252, .267*v, .082, .451);
  ball(p, cream, 0, .681, 0, .759, .557, .536);
  for (let i = 0; i < 11; i++) ball(p, cream, .611*sin(i*PI*2/11), .689+.449*cos(i*PI*2/11), .215, .223);
  const head = group(p, -.371, .89, .563);
  ball(head, navy, 0, 0, 0, .343, .394, .274);
  for (const s of both) {
    ball(head, navy, s*.351, .135, 0, .181, .092, .077);
    ball(head, white, s*.11, .033, .247, .071);
  }
  for (const x of [-.16,0,.16]) ball(head, cream, x, .326, .14, .137);
  eyes(head, .029, .317, .111, .026);
  p.rotation.y = -.203;
}

function beep(p) {
  p.rotation.z = .189;
  cylinder(p, yellow, -.264, 0, 0, .189, 1.046, .552).rotation.z = -PI/2;
  cylinder(p, brown, -.798, 0, 0, .459, .034).rotation.z = -PI/2;
  ring(p, brass(), -.818, 0, 0, .529, .061).rotation.y = PI/2;
  ball(p, red, .634, 0, 0, .485, .411, .411);
  for (const y of [-.237,0,.237]) rod(p, orange, [-1.019,y,0], [-1.356,y*1.65,0], .04);
  p.rotation.y = .32;
}

function sleep(p) {
  box(p, sky, 1.976, .387, 1.067, 0, .18, 0, .19);
  ball(p, tan, 0, .79, 0, .692, .618, .552);
  for (const s of both) ball(p, tan, s*.508, 1.19, 0, .252);
  eyes(p, .782, .539, .24, .11, true);
  ball(p, black, 0, .621, .551, .096, .063, .059);
  box(p, blue, 2.082, .487, .452, 0, .27, .577, .145);
  for (const x of [-.612,0,.612]) star(p, yellow, x, .278, .81, .118);
}

function deep(p) {
  ball(p, blue, 0, .826, -.344, 1.05, 1.039, .352);
  ball(p, orange, -.182, .731, .065, .582, .36, .314);
  cut(p, yellow, [[.271,.714],[.762,1.178],[.762,.26]], .154);
  ball(p, navy, -.478, .8, .343, .059);
  ball(p, yellow, -.11, .69, .353, .196, .082, .068);
  for (let i=0;i<3;i++) ring(p, sky, -.793+i*.137, 1.021+.224*i, .129, .068+i*.015, .022);
}

function vehicle(p, word) {
  const car = word === 'car', train = word === 'train';
  const chassis = group(p), wheels = [];
  const paint = material(car ? red : train ? blue : mint, .12, .24);
  chassis.rotation.y = .416;
  box(chassis, navy, 2.327, .239, .95, 0, .337, 0, .087);
  if (train) {
    cylinder(chassis, blue, -.451, .772, 0, .387, 1.277).rotation.z = PI/2;
    cylinder(chassis, yellow, -1.091, .771, 0, .407, .147).rotation.z = PI/2;
    cylinder(chassis, navy, -.768, 1.343, 0, .166, .54);
    cylinder(chassis, red, -.768, 1.589, 0, .215, .143);
    box(chassis, red, .831, 1.22, .938, .658, 1.036, 0);
    box(chassis, yellow, 1.02, .139, 1.044, .658, 1.696, 0);
    box(chassis, sky, .478, .495, .966, .658, 1.223, 0);
  } else {
    box(chassis, paint, 2.266, .582, 1.043, 0, .542, 0, car ? .236 : .102);
    box(chassis, paint, 1.362, .747, .976, .242, .939, 0, car ? .242 : .076);
    box(chassis, sky, 1.191, .398, .988, .227, .986, 0, .121);
    box(chassis, sky, .111, .368, .796, -.416, .981, 0, .055);
    box(chassis, paint, .092, .476, 1.003, .223, .962, 0);
    box(chassis, cream, 2.396, .121, 1.065, 0, .341, 0);
    for (const s of both) ball(chassis, yellow, -1.119, .581, .293*s, .053, .122, .122);
    if (!car) {
      box(chassis, navy, 1.605, .17, 1.1, .231, 1.361, 0);
      for (const x of [-.223, .095, .41]) ball(chassis, cream, x, 1.476, .27, .09);
      cylinder(chassis, navy, 1.16, .951, 0, .392, .203).rotation.z = PI/2;
    }
  }
  for (const s of both) for (const x of train ? [-.794, 0, .794] : [-.689, .69]) {
    const w = group(chassis, x, .286, s*.527);
    disc(w, navy, 0, 0, 0, .293, .19);
    disc(w, train ? red : cream, 0, 0, s*.1, .175, .041);
    disc(w, brass(), 0, 0, s*.129, .084, .024);
    disc(w, navy, 0, .132, s*.128, .029, .024);
    wheels.push(w);
  }
  return (t, live) => {
    chassis.position.x = live ? .285*sin(3*t) : 0;
    for (const w of wheels) w.rotation.z = -chassis.position.x / .293;
  };
}

function rain(p) {
  const cloud = material(0xb0dff4);
  for (const [x,y,r] of [[-.535,.51,.396],[.512,.56,.427],[0,.762,.523]]) ball(p, cloud, x, y, 0, r);
  box(p, cloud, 1.356, .463, .644, 0, .363, 0, .209);
  eyes(p, .567, .497, .162, .049);
  const drops = Array.from({ length: 7 }, (_, i) => {
    const d = group(p, (i - 3)*.217, -.205-.4*(i%3), 0);
    ball(d, blue, 0, -.04, 0, .078);
    cylinder(d, blue, 0, .035, 0, .008, .143, .078);
    return d;
  });
  return (t, live) => drops.forEach((drop, i) => {
    const phase = live ? (t*1.13+i*.371)%1 : .213 + (i % 3)*.18;
    drop.position.y = -.02 - phase**1.5*.987;
    drop.scale.setScalar(live ? .49 + .617*sin(PI*phase) : .736);
  });
}

function boat(p, word) {
  const surf = word === 'surf';
  const hull = group(p);
  for (let i = 0; i < 7; i++) {
    const x = (i-3)*.287;
    ball(p, i % 2 ? blue : sky, x, -.059, 0, .263, .141+ (surf ? .486*(i/7)**2 : 0), .309);
  }
  if (surf) {
    pipe(p, blue, [[.331,0,-.221],[.985,.802,-.221],[.43,1.61,-.242],[-.187,1.364,-.261]], .247);
    ball(hull, red, 0, .481, .177, 1.083, .131, .37);
    ball(hull, cream, 0, .547, .228, .922, .083, .177);
    hull.rotation.z = .28;
  } else {
    cut(hull, red, [[-1,.468],[1,.468],[.677,.033],[-.67,.033]], .501, .048);
    box(hull, yellow, 2.137, .098, .631, 0, .491, 0);
    for (const x of [-.399,0,.399]) disc(hull, cream, x, .285, .311, .083, .043);
    cylinder(hull, brown, 0, 1.302, 0, .039, 1.622);
    cut(hull, cream, [[-.075,.641],[-.836,.641],[-.075,1.875]], .064);
    cut(hull, mint, [[.085,.641],[.746,.641],[.085,1.532]], .064);
    cut(hull, red, [[0,2.095],[.397,1.969],[0,1.865]], .063);
  }
  return (t, live) => {
    hull.rotation.z = (surf ? .31 : 0) + (live ? sin(2.95*t)*.136 : 0);
    hull.position.y = live ? .058 * cos(3.93*t) : 0;
  };
}

function goat(p) {
  for (const s of both) for (const j of both) {
    cylinder(p, cream, .451*s,.338,.243*j,.087,.568);
    cylinder(p, brown, .451*s,.079,.243*j,.087,.116);
  }
  ball(p, cream, 0, .763, 0, .711, .408, .37);
  ball(p, cream, .671, .944, 0, .193, .091, .126).rotation.z = .565;
  const head = group(p, -.544, 1.144, .149);
  for (const s of both) {
    cylinder(head, tan, .214*s, .48, 0, .018, .492, .095).rotation.z = -.258*s;
    ball(head, tan, .341*s, .193, 0, .214, .072, .11).rotation.z = .337*s;
  }
  ball(head, cream, 0, 0, 0, .375, .446, .324);
  eyes(head, .033, .294, .152, .042);
  ball(head, tan, 0, -.163, .269, .22, .137, .162);
  cylinder(head, brown, 0, -.414, .192, .129, .317, .006);
  p.rotation.y = -.176;
  return (t, live) => { head.rotation.z = live ? .19*sin(t*3) : 0; };
}

function tree(p) {
  const tree = group(p);
  cylinder(tree, brown, 0, .744, 0, .122, 1.479, .213);
  for (const s of both) rod(tree, brown, [0,.681,0],[s*.52,1.253,0], .094);
  for (const [x,y,r,c] of [[-.488,1.438,.516,leaf],[.472,1.434,.59,0x2bad66],[0,1.881,.631,0x81c233]]) {
    ball(tree, c, x, y, 0, r);
  }
  for (const [x,y] of [[-.451,1.364],[.246,1.726],[.617,1.317],[-.271,2.071]]) ball(tree, red, x, y, .531, .117);
  return (t, live) => { tree.rotation.z = live ? .126*sin(3*t) : 0; };
}

function flyer(p, word) {
  const bee = word === 'bee', color = bee ? yellow : blue;
  const body = group(p, 0, .363);
  body.rotation.y = -.46;
  ball(body, color, 0, 0, -.145, .558, .517, .73);
  if (bee) {
    for (const z of [-.509,-.137]) ball(body, navy, 0, 0, z, z === -.509 ? .51 : .57, z === -.509 ? .467 : .524, .194);
  } else {
    ball(body, cream, 0, -.124, .13, .486, .401, .365);
    ball(body, navy, 0, .137, -.841, .187, .094, .414).rotation.x = .401;
  }
  const wings = both.map(s => {
    const wing = group(body, s*.39, .17, -.08);
    ball(wing, bee ? sky : mint, s*.424, 0, 0, .56, .107, .292);
    if (bee) {
      pipe(body, navy, [[s*.114,.49,.406],[s*.194,.772,.488],[s*.328,.842,.525]], .019);
      ball(body, navy, s*.328,.842,.525,.064);
    } else ball(body, orange, s*.144, -.526, .088, .1, .05, .121);
    return wing;
  });
  ball(body, color, 0, .212, .415, .487, .462, .426);
  eyes(body, .286, .811, .184, .058);
  if (!bee) ball(body, orange, 0, .157, .87, .144, .081, .151);
  else pipe(body, black, [[-.092,.139,.835],[0,.1,.849],[.092,.139,.835]], .018);
  return (t, live) => {
    body.position.y = live ? .513+.137*sin(5*t) : .363;
    wings.forEach((w, i) => { w.rotation.z = both[i]*((bee ? .883 : .167) + (live ? .58*sin(t*(bee ? 23 : 11)) : 0)); });
  };
}

function foliage(p, word) {
  const frond = group(p);
  if (word === 'fern') {
    for (let k = -1; k <= 1; k++) {
      const stem = group(frond);
      stem.rotation.z = k*.672;
      rod(stem, mint, [0,0,0],[0,1.673,0], .029);
      for (let i=1;i<7;i++) for (const s of both) {
        const r = .327-i*.029;
        ball(stem, k ? leaf : mint, s*r*.83, i*.239+.137, .036, r, .076, .093).rotation.z = s*.534;
      }
    }
  } else {
    const shape = new T.Shape();
    shape.moveTo(0,0);
    shape.bezierCurveTo(-.7,.864,-.357,1.513,1.245,1.614);
    shape.quadraticCurveTo(1.468,.187,0,0);
    cut(frond, leaf, shape, .141, .035);
    rod(frond, mint, [-.267,-.244,.11],[1.059,1.421,.11], .043);
    for (let i = 0; i < 3; i++) {
      const x = i*.206+.095, y = .22+i*.26;
      for (const s of both) rod(frond, mint, [x,y,.11],[x+(s > 0 ? .463 : -.081),y+(s > 0 ? .09 : .417),.11], .019);
    }
  }
  return (t, live) => {
    frond.position.y = live ? .139+.138*sin(3*t) : 0;
    frond.rotation.z = live ? .166*sin(2*t) : 0;
  };
}

function seal(p) {
  const grey = 0x8eb5c4;
  const pup = group(p);
  ball(pup, grey, 0, .396, 0, .936, .417, .511);
  const face = group(pup, -.474, .919, .044);
  ball(face, grey, 0, 0, 0, .544, .555, .534);
  eyes(face, .091, .491, .217, .059);
  for (const s of both) {
    ball(face, cream, .102*s, -.092,.501,.169,.151,.122);
    for (const y of [-.112,-.056]) rod(face, navy, [s*.185,-.076,.578],[s*.542,y,.566],.008);
    ball(pup, grey, .89, .621, s*.147, .381,.105,.171).rotation.z = .651;
    ball(pup, grey, -.392, .194, s*.41, .272,.137,.234);
  }
  ball(face, navy, 0, 0, .623, .089,.056,.058);
  return (t, live) => { face.rotation.z = live ? .216*sin(t*3) : 0; };
}

function cutlery(p, word) {
  const tool = group(p);
  tool.rotation.z = -.398;
  const silver = material(0xd8e8fc, .68, .241);
  box(tool, silver, .145, 1.365, .122, 0, -.377, 0, .06);
  box(tool, mint, .21, .839, .159, 0, -.716, 0, .079);
  if (word === 'spoon') ball(tool, silver, 0, .71, 0, .391,.572,.14);
  else {
    box(tool, silver, .739, .269, .155, 0, .339, 0, .074);
    for (let j = 0; j < 4; j++) box(tool, silver, .113, .695, .142, (j-1.5)*.209, .768, 0, .055);
  }
  return (t, live) => { tool.rotation.y = live ? .619*sin(3*t) : 0; };
}

function spinningStar(p) {
  const sun = star(p, goldThread(), 0, 0, 0, 1);
  eyes(sun, .089, .206, .193, .056);
  pipe(sun, brown, [[-.109,-.065,.213],[0,-.136,.215],[.109,-.065,.213]], .028);
  return (t, live) => { sun.rotation.y = live ? t*3.1 : -.23; };
}

function corn(p) {
  const cob = group(p);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) {
    const a = 2*PI*i/9, r = j === 6 ? .185 : .279;
    ball(cob, (i+j)%3 ? yellow : orange, r*sin(a), .36+.222*j, r*cos(a), .121,.132,.116);
  }
  for (const s of both) ball(cob, leaf, s*.285,.513,.042,.233,.703,.341).rotation.z = -s*.369;
  return (t, live) => { cob.rotation.set(0, live ? t*2.35 : 0, -.25, 'ZXY'); };
}

function curl(p) {
  const points = Array.from({length:38}, (_, i) => {
    const r = .841 - i*.018;
    return [r*sin(i*.372), r*cos(i*.372), i*.006];
  });
  const coil = pipe(p, orange, points, .11);
  return (t, live) => { coil.rotation.z = live ? t*1.46 : 0; };
}

const toys = {
  cap, cape, kit, kite, cub: animal, cube, hop: animal, hope, tap, tape, mat, mate, pin, pine, tub, tube,
  cat: animal, bat, hat, rat: animal, sat: animal,
  cake, bake, lake, make: tool, rake: tool, snake,
  light, night: moon, right, fight, sight, knight,
  mop, top, pop, shop, stop,
  bug, mug, rug: mat, hug: mate, jug: mug, pug: animal,
  sheep, jeep: vehicle, beep, sleep, sweep: tool, deep,
  rain, train: vehicle, boat, goat, tree, bee: flyer, leaf: foliage, seal, moon, spoon: cutlery,
  car: vehicle, star: spinningStar, fork: cutlery, corn, fern: foliage, bird: flyer, surf: boat, curl,
};

export function miniature(parent, word) {
  const root = group(parent), model = group(root);
  const animate = toys[word](model, word);
  const bounds = new T.Box3().setFromObject(model, true);
  // Reserve the extra travel of the raised wings and rotating tips.
  if (word === 'bee') bounds.max.y += .29;
  if (word === 'moon' || word === 'curl') bounds.min.y -= .16;
  const center = bounds.getCenter(new T.Vector3());
  model.position.set(-center.x, -bounds.min.y, -center.z);
  return { root, size: bounds.getSize(new T.Vector3()), animate };
}
