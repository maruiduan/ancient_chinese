import * as T from '../shared/three/three.module.js';
import { mergeGeometries } from '../shared/three/addons/utils/BufferGeometryUtils.js';
import { group, mesh, cut, cylinder, pipe, rod, box } from '../phonics/parts.js';

// The same little sloop follows the learner around the islands, flying
// a different colour in each district. World units match the letter ferry.
const sails = {
  short: 0xff6647, digraph: 0x089688, blend: 0xff8841, magic: 0xffb438, team: 0x596fbb,
  bossy: 0xde6137, soft: 0x37a48a, end: 0xea6465, glide: 0x3c8bc3, heart: 0xf34b48,
};
const white = 0xfffbed, navy = 0x1c4c5e, red = 0xf25f45, gold = 0xffcb52;

function stone(root, color, x, y, z, w, h, d) {
  const pebble = mesh(root, new T.IcosahedronGeometry(1, 1), color, x, y, z);
  pebble.scale.set(w, h, d);
  return pebble;
}

// One draw call per independently moving assembly, even for the railings.
function finish(root, unlit = false) {
  const parts = [];
  root.updateMatrixWorld();
  for (const part of root.children) {
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    geometry.applyMatrix4(part.matrix);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) part.material.color.toArray(colors, i);
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(geometry);
    part.material.dispose();
    part.geometry.dispose();
  }
  root.clear();
  const Paint = unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial;
  mesh(root, mergeGeometries(parts), new Paint({ vertexColors: true }));
}

function lighthouse(scene) {
  const land = group(scene);
  stone(land, 0x46b5bd, .096, -.031, 0, 1.366, .068, 1.042);
  stone(land, 0xabeee3, 0, -.033, 0, 1.228, .089, .989);
  stone(land, 0xe4bd86, 0, -.15, 0, 1.15, .39, .84);
  stone(land, 0x9fc65c, -.06, .056, -.08, .96, .225, .7);
  for (const [x, z, s] of [[-.8,-.22,.82],[-.54,-.32,1.05],[.54,-.21,.95],[.73,-.13,.56]]) {
    cylinder(land, 0x99582b, x, .29, z, .045, .32, .044, 8);
    cylinder(land, 0x24816b, x, .37 + s*.17, z, .012, .43*s, .184*s, 9);
    cylinder(land, 0x41ac73, x, .37 + s*.31, z, .01, .4*s, .147*s, 9);
  }
  for (const [x, z, s] of [[-.69,.58,.16],[-.53,.67,.09],[.43,.54,.14],[.65,.32,.25],[1,.59,.1],[1.14,.58,.06]]) {
    stone(land, 0x81988f, x, .11, z, s, s*.79, s*.8);
  }

  cylinder(land, navy, 0, .321, 0, .34, .11, .39, 20);
  for (let i = 0; i < 5; i++) {
    cylinder(land, i%2 ? red : white, 0, .473 + i*.2, 0, .31-i*.022, .201, .332-i*.022, 24);
  }
  box(land, navy, .15, .261, .08, 0, .49, .289);
  stone(land, gold, .043, .474, .332, .012, .012, .012);
  for (const [x,y,z] of [[-.092,.88,.27],[.056,1.266,.209]]) {
    box(land, navy, .086, .124, .047, x, y, z);
  }
  cylinder(land, navy, 0, 1.432, 0, .36, .126, .239, 24);
  cylinder(land, gold, 0, 1.613, 0, .189, .259, .191, 12);
  for (let i = 0; i < 10; i++) {
    const x = Math.cos(i*Math.PI/5), z = Math.sin(i*Math.PI/5);
    cylinder(land, navy, .323*x, 1.553, .323*z, .01, .139, .01, 6);
    if (i%2) cylinder(land, navy, .193*x, 1.62, .193*z, .018, .285, .018, 6);
  }
  mesh(land, new T.TorusGeometry(.324,.012,4,24), navy, 0, 1.62, 0).rotation.x = Math.PI/2;
  cylinder(land, red, 0, 1.846, 0, .045, .245, .291, 20);
  stone(land, gold, 0, 1.998, 0, .046, .068, .046);
  finish(land);
  return land;
}

function sailboat(scene) {
  const boat = group(scene);
  cut(boat, navy, [[-.69,.238],[.67,.215],[.42,.006],[-.43,.006]], .277, .027);
  rod(boat, 0xb26c3e, [.016,.179,0], [.016,1.619,0], .028);
  rod(boat, white, [-.68,.233,.13], [.68,.233,.13], .036);
  cut(boat, white, [[-.638,.35],[-.048,.35],[-.048,1.344]], .035, .016);
  cut(boat, red, [[.04,1.595],[.04,1.441],[-.314,1.522]], .023, .009);
  for (const x of [-.336,0,.336]) stone(boat, gold, x, .126, .151, .04, .04, .019);
  finish(boat);
  const sail = cut(boat, gold, [[.094,.355],[.721,.355],[.094,1.48]], .05);
  boat.rotation.y = -.36;
  return { boat, sail };
}

// The headlands and clouds sit just below and above the far waterline.
// Their softer colours simulate atmospheric distance without fogging letters.
function horizon(scene) {
  const skyline = group(scene);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = sign * (5.8 - i*.79);
      const h = .64 + .39*Math.cos(i*1.74+sign);
      stone(skyline, 0x90d3db, x, -.19, .06, .88, h, .39);
      stone(skyline, 0x78c4c6, x + sign*.2, -.17, .17, .8, h*.69, .53);
    }
    for (let i = 0; i < 8; i++) {
      const x = sign*(3.19+.31*i);
      const h = .31 + .16*Math.sin(i*4) + .15*Math.cos(i*5);
      cylinder(skyline, 0x74bab4, x, h*.5, .56, .011, h, .16, 8);
    }
  }
  for (const [x,y,s] of [[-3.26,1.05,.85],[1.32,.71,.5],[4.22,1.12,.72]]) {
    for (const [dx,dy,r] of [[-.57,0,.14],[-.33,.07,.24],[-.014,.137,.317],[.327,.078,.216],[.54,0,.12]]) {
      stone(skyline, 0xfffdf6, x + dx*s, y + dy*s, .01, r*1.3*s, r*s, .16);
    }
    stone(skyline, 0xeaf9ef, x, y-.083*s, .09, .646*s, .123*s, .139);
  }
  finish(skyline, true);
  return skyline;
}

// A faceted water surface. Keep its palette narrow so it never competes
// with the spelling, and jitter internal vertices only, preserving the horizon.
function sea(scene, random) {
  const grid = new T.PlaneGeometry(1, 1, 37, 46);
  const pos = grid.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getX(i)) < .5) pos.setX(i, pos.getX(i) + (random()-.5)*.021);
    if (Math.abs(pos.getY(i)) < .5) pos.setY(i, pos.getY(i) + (random()-.5)*.015);
  }
  const geometry = grid.toNonIndexed();
  const vertices = geometry.attributes.position;
  const colors = new Float32Array(vertices.count * 3);
  const near = new T.Color(0x42b6c7), far = new T.Color(0x96e7e0);
  for (let i = 0; i < vertices.count; i += 3) {
    const strength = .925+random()*.12;
    for (let j = i; j < i+3; j++) {
      const distance = .5 + vertices.getY(j);
      near.clone().lerp(far, distance**3).multiplyScalar(strength).toArray(colors, j*3);
    }
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  const water = mesh(scene, geometry, new T.MeshBasicMaterial({ vertexColors:true }));
  water.rotation.x = -Math.PI/2;
  water.position.y = -.008;
  return water;
}

function ripples(scene, random) {
  const marks = new T.InstancedMesh(new T.CircleGeometry(1, 8), new T.MeshBasicMaterial(), 183);
  const stroke = new T.Object3D();
  stroke.rotation.x = -Math.PI/2;
  for (let i = 0; i < marks.count; i++) {
    stroke.position.set(random()-.5, 0, random()-.5);
    stroke.scale.set(.004 + .022 * random()**2, .001 + random()*.0016, 1);
    stroke.updateMatrix();
    marks.setMatrixAt(i, stroke.matrix);
    marks.setColorAt(i, new T.Color([0x64d5d6,0x96eeea,0xd1fff2,0x40b1bb][i%4]));
  }
  scene.add(marks);
  return marks;
}

function wake(scene) {
  const froth = group(scene);
  // Flattened shadows follow the ferry's rounded waterline.
  box(froth, 0x289aa9, 6.52, .009, 4.01, .09, .005, 0, 0);
  for (const s of [-1,1]) {
    stone(froth, 0x289aa9, s*3.24+.09, .004, 0, 1.5, .014, 2.081);
    for (const [x,z,w,d] of [[.89,1.48,1.16,.16],[2.31,1.54,1.11,.154],[3.29,1.39,.541,.253],
      [3.65,1.26,.45,.227],[3.95,1.011,.383,.346],[4.16,.746,.31,.285],[4.21,.305,.211,.309],
      [4.244,-.08,.31,.27],[4.154,-.518,.216,.36]]) {
      stone(froth, 0xb9f6e7, s*x,.042,z,w,.046,d);
    }
    for (const [x,z,w] of [[.67,1.85,.397],[1.41,1.8,.162],[1.96,1.85,.19],
      [2.92,1.79,.587],[3.972,1.643,.255],[4.29,1.35,.141],[4.571,.712,.146],
      [2.53,2.435,.445],[2.052,2.382,.081],[3.751,2.136,.346]]) {
      stone(froth, 0x89e0df, s*x,.028,z,w,.014,.061);
    }
  }
  finish(froth, true);
  const trail = group(scene);
  stone(trail, 0x419fb6, .123, .004, 0, .84, .019, .427);
  for (const [x,z,w] of [[.28,.187,.39],[-.358,.134,.34],[-.725,.04,.317],[-1.166,.024,.121],[.94,.13,.17]]) {
    stone(trail, 0xc5fff6, x, .037, z, w, .022, .077);
  }
  finish(trail, true);
  return trail;
}

export function createLagoon(scene) {
  scene.background = new T.Color(0xc1edec);
  let seed = 97;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const water = sea(scene, random), marks = ripples(scene, random);
  const land = lighthouse(scene), { boat, sail } = sailboat(scene), distant = horizon(scene), trail = wake(scene);
  const birds = group(scene);
  for (const [x,y,s] of [[0,0,1],[.54,.21,.68]]) {
    for (const sign of [-1,1]) pipe(birds, 0x528e98,
      [[x, y, 0],[x + sign*.093*s, y+.092*s, 0],[x+sign*.24*s, y+.101*s, 0]], .023*s);
  }
  finish(birds, true);

  return {
    resize(width, height, centerY) {
      const end = -4*(centerY + height*.226);
      const front = 4*(height*.59-centerY);
      for (const layer of [water, marks]) layer.position.z = (end+front)*.5;
      water.scale.set(width*1.06, front-end, 1);
      marks.scale.set(width*1.045, 1, front-end);
      const unit = Math.min(height*.158, width*.092);
      distant.position.z = end;
      distant.scale.set(width/10, height/6, 1);
      land.position.set(-width*.428, 0, -4*(centerY + height*.044));
      land.scale.setScalar(unit);
      boat.position.set(width*.435, 0, -4*(centerY + height*.038));
      boat.scale.setScalar(unit*.8);
      trail.position.set(boat.position.x, 0, boat.position.z);
      trail.scale.copy(boat.scale);
      trail.rotation.y = boat.rotation.y;
      birds.position.set(-width*.157, centerY + height*.367 - 2, -8);
      birds.scale.setScalar(unit);
    },
    tick(t) {
      boat.position.y = .016 + .021*Math.sin(t*1.86);
      boat.rotation.z = .049*Math.sin(t*1.92);
      marks.position.x = .083*Math.sin(t*.91);
      birds.rotation.z = .064*Math.sin(t*1.54);
    },
    set(groupId) {
      sail.material.color.setHex(sails[groupId] || 0xe86f42);
    },
  };
}
