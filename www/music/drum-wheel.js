import { point, polygon } from './music-core.js';
import { reduced } from './ui.js';
import { T, mesh, board, group, cylinder, ring, box, screw, ball, decal, shade, glow, texture, finish, ink,
  walnut, oak, spruce, brass, bronze, enamel, release, seconds, spring, impact, tau, touchRadius, tapTolerance, wake } from './stage3d.js';

export const tracks = ['drum', 'snare', 'block', 'chime'];
export const largePegs = matchMedia('(any-pointer: coarse), (max-width: 620px)');
const colors = { drum: '#df4d30', snare: '#ffad18', block: '#039983', chime: '#6661d1' };
const pegLift = .253;

// Four little instruments sit just outside the disk, each with a pivoted beater.
function percussion(root, track, i, socket) {
  const side = i % 2 ? 1 : -1;
  const part = group(root, 4.06 * side, .76, i < 2 ? -2.57 : 2.57);
  const paint = finish(colors[track], { roughness: .33 });
  const face = group(part);
  let surface;
  cylinder(part, walnut, 0, .05, 0, .856, .15, .9, 48);
  ring(part, brass, 0, .14, 0, .81, .045);
  if (track === 'drum' || track === 'snare') {
    cylinder(face, paint, 0, .49, 0, .752, .6);
    for (const y of [.25, .77]) ring(face, brass, 0, y, 0, .747, .059);
    const skin = cylinder(face, finish(0xffeed0), 0, .77, 0, .695, .068);
    surface = skin.position.y + skin.geometry.parameters.height / 2;
    ring(face, bronze, 0, .81, 0, .657, .012);
    for (let i = 0; i < 12; i++) {
      const [x, z] = point(i, 12, .75);
      cylinder(face, brass, x, .5, z, .032, .61, .032, 8);
    }
    if (track === 'snare') {
      const wire = .012;
      for (let k = -2; k <= 2; k++) box(face, bronze, 1.3, wire, .013, 0, surface + wire / 2, k * .056, 0);
      surface += wire;
    }
  } else if (track === 'block') {
    box(face, paint, 1.42, .55, 1.16, 0, .44, 0, .16);
    const top = box(face, oak, 1.47, .26, 1.14, 0, .71, 0, .127);
    surface = top.position.y + top.geometry.parameters.height / 2;
    box(face, socket, 1.125, .035, .122, 0, .837, .13, .016);
    for (const x of [-.51, .51]) cylinder(face, socket, x, .836, .13, .097, .025);
  } else {
    cylinder(face, paint, 0, .23, 0, .777, .17);
    const profile = [[.77,.3],[.74,.37],[.615,.46],[.61,.52],[.53,.77],[.36,.93],[.15,.98],[0,.98]];
    mesh(face, new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), 56), brass);
    ring(face, bronze, 0, .49, 0, .615, .024);
    cylinder(face, bronze, 0, 1, 0, .12, .08);
    const knob = ball(face, paint, 0, 1.1, 0, .136);
    surface = knob.position.y + knob.geometry.parameters.radius;
  }
  const toward = i < 2 ? 1 : -1;
  const pivot = surface + .12, reach = track === 'block' ? 1.05 : 1.15;
  const headRadius = .207;
  // At impact the head centre is exactly one radius above the face.
  const contact = Math.asin((surface + headRadius - pivot) / reach);
  const pivotZ = toward * (reach * Math.cos(contact) + (track === 'block' ? .1 : 0));
  cylinder(part, brass, 0, pivot / 2, pivotZ, .16, pivot, .23);
  const hammer = group(part, 0, pivot, pivotZ);
  screw(hammer, 0, .035, 0, .138);
  cylinder(hammer, walnut, 0, 0, -toward * reach / 2, .063, reach, .08).rotation.x = Math.PI / 2;
  ball(hammer, paint, 0, 0, -toward * reach, headRadius);
  const light = glow(part, 0xffc347, 0, 1.3, 0, 2.76);
  return {
    pulse: 0,
    pose(now, still) {
      const t = this.elapsed?.(now) ?? 10;
      const pulse = t < 0 ? 0 : still ? Number(t < .32) : Math.max(0, 1 - t / .44);
      this.pulse = pulse;
      light.material.opacity = pulse;
      light.visible = pulse > 0;
      paint.emissive.setHex(0xff982d).multiplyScalar(pulse * .52);
      face.position.y = still ? 0 : -.12 * pulse * Math.sin(32 * t);
      hammer.rotation.x = toward * (still || !pulse ? .81 : contact + (.81 - contact) * spring(t, 15, 21));
      return pulse > 0;
    },
  };
}

function chassis(root) {
  shade(root, 14.25, 11.5, 0, .003, .3, .6);
  for (const x of [-4.47, 4.47]) for (const z of [-3.26, 3.26]) {
    cylinder(root, bronze, x, .11, z, .32, .22);
    shade(root, 2.62, 2.46, x, .009, z);
  }
  box(root, walnut, 10.53, .36, 8.48, 0, .32, 0, .164);
  box(root, brass, 10.4, .07, 8.37, 0, .496, 0);
  box(root, oak, 10.32, .32, 8.29, 0, .63, 0, .146);
  box(root, walnut, 9.99, .05, 7.95, 0, .78, 0);
  box(root, spruce, 9.88, .05, 7.84, 0, .797, 0);
  for (const x of [-4.94, 4.94]) for (const z of [-3.9, 3.9]) screw(root, x, .82, z, .098);
  cylinder(root, walnut, 0, .952, 0, 3.965, .313, 4, 96);
  for (const y of [.93, 1.09]) ring(root, brass, 0, y, 0, 3.965, .055);
  cylinder(root, brass, 0, 1.125, 0, 3.91, .125, 3.95, 96);
  cylinder(root, enamel, 0, 1.185, 0, 3.64, .075, 3.65, 96);
  const dial = group(root);
  const scale = texture(1024, 1024, (c, w) => {
    c.translate(w / 2, w / 2);
    c.fillStyle = '#623916';
    for (let i = 0; i < 96; i++) {
      c.fillRect(-1.5, -507, i % 4 === 0 ? 5 : 3, i % 4 === 0 ? 23 : 11);
      c.rotate(tau / 96);
    }
  });
  decal(dial, scale, 7.8, 7.8, 0, 1.195, 0);
  return dial;
}

function spindle(root) {
  const arm = group(root, 0, 1.885);
  cylinder(root, bronze, 0, 1.48, 0, .516, .54, .612);
  ring(root, brass, 0, 1.747, 0, .51, .05);
  cylinder(root, brass, 0, 1.787, 0, .33, .23);
  box(arm, bronze, .167, .095, 4.08, 0, -.04, -1.55);
  box(arm, brass, .12, .077, 4.08, 0, .025, -1.55);
  ball(arm, brass, 0, .012, -3.61, .172, .08);
  ball(arm, finish(0xde4327), 0, .083, -3.61, .111, .087);
  cylinder(arm, brass, 0, .07, 0, .38, .15, .43);
  cylinder(arm, enamel, 0, .16, 0, .327, .084);
  screw(arm, 0, .224, 0, .189);
  return arm;
}

function chord(parent, track, points) {
  if (!points.length) return;
  // A two-peg chord needs only one edge.
  const count = points.length === 2 ? 1 : points.length;
  const rim = ink(colors[track]);
  const core = ink(0xfff3ba);
  for (let i = 0; i < count; i++) {
    const [x, z] = points[i], [u, v] = points[(i + 1) % points.length];
    const edge = group(parent, (x + u) / 2, 1.284 + .009 * tracks.indexOf(track), (z + v) / 2);
    edge.rotation.y = Math.atan2(z - v, u - x);
    const len = Math.hypot(u - x, v - z);
    box(edge, rim, len, .014, .093, 0, 0, 0, 0);
    box(edge, core, len, .012, .024, 0, .01, 0, 0);
  }
}

// If several pegs fit under a fingertip, require a half-radius lead to
// edit directly. The displayed centres include the lift of raised pegs.
function ambiguous(key, x, y, positions) {
  const distance = ([u, v]) => Math.hypot(x - u, y - v);
  const limit = Math.min(touchRadius, distance(positions[key]) + touchRadius / 2);
  return Object.entries(positions).some(([name, p]) => name !== key && distance(p) < limit);
}

export function drumWheel(slices, paintStep, selected, selectTrack) {
  const root = new T.Group(), targets = {};
  const dial = chassis(root), arm = spindle(root);
  const socket = finish(0x5e301c);
  const instruments = tracks.map((track, i) => percussion(root, track, i, socket));
  // On a phone, bring the edited track to the large outside row. Leave
  // space for a 44 px contact there, even on the 12-step wheel.
  const roomy = largePegs.matches;
  const radii = roomy ? [3.29, 2.27, 1.685, 1.1] : [3.23, 2.515, 1.8, 1.085];
  const pegs = [], rows = [];
  for (const [index, r] of radii.entries()) {
    const face = group(root);
    const large = roomy && index === 0;
    const half = large ? .35 : roomy ? .268 : .319;
    const color = finish(colors[tracks[index]], { roughness: .33 });
    const band = mesh(face, new T.RingGeometry(r - half, r + half, 112),
      finish(index % 2 ? 0xffd38c : 0xffebb7), 0, 1.241);
    band.rotation.x = -Math.PI / 2;
    ring(face, brass, 0, 1.251, 0, r + half, .021);
    ring(face, color, 0, 1.251, 0, r, large ? .07 : .029);
    const row = { face, r, material: color, large, pegs: [] };
    rows.push(row);
    for (let i = 0; i < slices; i++) {
      const [x, z] = point(i, slices, r);
      const seat = group(face, x, 0, z);
      if (large) seat.scale.set(1.55, 1, 1.55);
      cylinder(seat, bronze, 0, 1.26, 0, .233, .056, .246, 24);
      const peg = group(seat, 0, 1.29, 0);
      const cap = cylinder(peg, socket, 0, 0, 0, .193, .056, .219, 24);
      const body = group(peg);
      cylinder(body, color, 0, -.106, 0, .214, .205, .226, 24);
      ring(body, brass, 0, .012, 0, .199, .025);
      ball(body, brass, 0, .035, 0, .081, .035);
      const slot = { cap, peg, body, color, i, active: false, changed: -10 };
      pegs.push(slot);
      row.pegs.push(slot);
    }
  }
  let angle = 0, pattern, repeat;
  function arrange(first) {
    const order = [first, ...tracks.filter(track => track !== first)];
    const lengths = {};
    for (const [index, row] of rows.entries()) {
      const track = order[index];
      const moved = track !== row.track;
      row.track = track;
      row.material.color.set(colors[track]);
      const vertices = polygon(pattern[track], slices, row.r);
      if (row.lines) release(row.lines);
      row.lines = group(row.face);
      chord(row.lines, track, vertices);
      lengths[track] = vertices.length;
      for (const slot of row.pegs) {
        slot.track = track;
        slot.cap.name = track + slot.i;
        targets[slot.cap.name] = slot.cap;
        const active = pattern[track].includes(slot.i);
        if (moved) slot.changed = -10;
        else if (active !== slot.active) slot.changed = seconds();
        slot.active = active;
      }
    }
    return lengths;
  }
  return {
    root, targets, roomy, slices,
    view(aspect, width) {
      // A steeper view keeps the short axis of the 12-step ring playable.
      const view = width < 420 ? { w: 10.88, h: 8.66, tilt: 1.35, y: 1.02 }
        : { w: 11.14, h: 8.7, tilt: aspect < 1.35 ? 1.174 : 1.064, y: 1.02 };
      if (roomy) {
        // Keep the outside contact clear of the next row's centre, even
        // when a raised peg shifts towards it. Scale the inner rows as a
        // unit, stopping before the innermost pegs touch the spindle.
        const unit = Math.min(width / view.w, width / aspect / view.h);
        const gap = ((1.5 * touchRadius + 1) / unit + pegLift * Math.cos(view.tilt)) / Math.sin(view.tilt);
        const scale = T.MathUtils.clamp((radii[0] - gap) / radii[1], .89, 1);
        for (const row of rows) if (!row.large) row.face.scale.set(scale, 1, scale);
      }
      return view;
    },
    update(next) {
      if (next !== pattern) repeat = null;
      pattern = next;
      wake();
      return arrange(rows[0].track ?? (roomy ? selected() : tracks[0]));
    },
    preferredTrack() {
      if (roomy) return rows[0].track;
    },
    cancelRepeat() {
      repeat = null;
    },
    touch(key, stroke, x, y, positions) {
      // The last peg moved outside. Only a tap can edit it at its old
      // position. A drag must start on the peg now under the finger.
      if (!stroke.last && repeat && repeat.track === selected() &&
          stroke.timeStamp < repeat.until && Math.hypot(x - repeat.x, y - repeat.y) <= tapTolerance) {
        stroke.pendingTap = repeat;
        return;
      }
      repeat = null;
      const { track, i } = pegs.find(slot => slot.cap === targets[key]);
      if (!stroke.last && roomy && track !== rows[0].track) {
        const contact = { track, i, x, y };
        // An uncertain tap only selects the ring. Like a possible repeat,
        // it can still start a drag from this peg beyond the tap tolerance.
        if (ambiguous(key, x, y, positions)) {
          stroke.pendingTap = contact;
          return selectTrack(track);
        }
        repeat = contact;
      }
      paintStep(track, i, stroke);
    },
    endStrokes(tap) {
      if (!tap) repeat = null;
      if (repeat) {
        if (tap.pendingTap === repeat) paintStep(repeat.track, repeat.i, tap);
        repeat.until = performance.now() + 800;
      }
      if (roomy && rows[0].track !== selected()) wake();
    },
    strike(track, onset) {
      instruments[tracks.indexOf(track)].elapsed = impact(onset);
      wake();
      if (reduced.matches) setTimeout(wake, 330);
    },
    move(step) {
      angle = tau * step / slices;
      wake();
    },
    pose(now, still, held) {
      // Reassign rings and project their new handles together. Never move
      // the row under a finger that is still painting.
      if (roomy && !held && rows[0].track !== selected()) arrange(selected());
      let moving = false;
      for (const instrument of instruments) if (instrument.pose(now, still)) moving = true;
      arm.rotation.y = -angle;
      dial.rotation.y = angle / 4;
      for (const { peg, active, changed, cap, body, color } of pegs) {
        const t = now - changed, bounce = still ? 1 : spring(t, 13, 23);
        const level = active ? bounce : 1 - bounce;
        cap.material = level > .075 ? color : socket;
        body.visible = level > .075;
        peg.position.y = 1.29 + pegLift * Math.max(0, level);
        cap.scale.setScalar(1 + .145 * level);
        moving ||= t < .55;
      }
      return moving;
    },
    paint(c, positions, project) {
      const [cx, cy] = project(0, 1.3, 0);
      const unit = project(1, 1.3, 0)[0] - cx;
      function disc(x, y, radius, color) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y, radius * unit, 0, tau);
        c.fill();
      }
      board(c, cx - 5.18 * unit, cy - 3.91 * unit, unit * 10.36, unit * 8.1, '#d59456', .36 * unit);
      for (const [i, track] of tracks.entries()) {
        const u = cx + (i % 2 ? 4.1 : -4.1) * unit;
        const v = cy + (i < 2 ? -2.55 : 2.55) * unit;
        const { pulse } = instruments[i];
        if (pulse) {
          c.globalAlpha = pulse;
          disc(u, v, 1.15 - .18 * pulse, '#fff5ac');
          c.globalAlpha = 1;
        }
        disc(u, v, .79, '#81451a');
        disc(u, v, .69, '#f5c570');
        disc(u, v, .57, colors[track]);
        disc(u, v, .32 + pulse * .16, pulse ? '#fffde8' : '#fff0be');
      }
      disc(cx, cy + .21 * unit, 4.09, '#8b4b24');
      disc(cx, cy, 4.05, '#e9aa55');
      disc(cx, cy, 3.85, '#ffe4b0');
      for (const { face, r, track, large, pegs: row } of rows) {
        const scale = face.scale.x;
        c.beginPath();
        c.strokeStyle = colors[track];
        const top = positions[track + 0][1];
        c.ellipse(cx, cy, r * scale * unit, cy - top, 0, 0, tau);
        c.lineWidth = large ? 4 : 1;
        c.stroke();
        c.beginPath();
        c.strokeStyle = colors[track];
        c.lineWidth = 2;
        for (const p of row) if (p.active) c.lineTo(...positions[p.cap.name]);
        c.closePath();
        c.stroke();
        for (const p of row) {
          const [x, y] = positions[p.cap.name];
          disc(x, y, large ? .39 : .267 * scale, '#8b491c');
          disc(x, y, large ? .33 : .218 * scale, p.active ? colors[track] : '#fff6d6');
        }
      }
      c.strokeStyle = '#764621';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(...project(3.65 * Math.sin(angle), 1.3, -3.65 * Math.cos(angle)));
      c.stroke();
      disc(cx, cy, .405, '#b3661d');
      disc(cx, cy, .265, '#ffdc7c');
    },
  };
}
