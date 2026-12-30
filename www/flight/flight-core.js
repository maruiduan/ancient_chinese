// Tabletop models. Distances, forces and times use m, N and s. Angles on the
// controls are degrees. Each step returns a new state and has no clock of its own.
export const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x))
const rad = Math.PI / 180
const gravity = 9.81
const air = 1.204
const approach = (value, target, rate, dt) => target + (value - target) * Math.exp(-rate * dt)
const wrap = angle => ((angle + 180) % 360 + 360) % 360 - 180

// Smooth rounded nose, sharp trailing edge, independent mean line and thickness.
// x, y are fractions of one chord. side is +1 on the upper skin, -1 below.
export function profile(x, camber, side) {
  const u = clamp(x)
  const mean = .037 * clamp(camber, 0, 2) * 4 * u * (1 - u)
  return mean + side * .2 * Math.sqrt(u) * (1 - u) * (1 - .25 * u)
}

export function airfoil({ speed, angle, camber }) {
  const v = clamp(speed, 0, 30)
  const a = clamp(angle, -8, 26)
  const bend = clamp(camber, 0, 2)
  const stallAngle = 18 - bend
  const separation = v ? clamp((a - stallAngle) / 7) : 0
  // The attached-flow slope levels off at stall. Detached flow keeps some
  // pressure lift, but costs much more drag. Illustrative, not measured polars.
  const cl = .084 * (Math.min(a, stallAngle) + 2.6 * bend) * (1 - .73 * separation)
  const cd = .026 + .007 * bend + .052 * cl * cl + .58 * separation
  const qArea = .5 * air * v * v * .22
  const lift = qArea * cl, drag = qArea * cd, weight = 3.2 * gravity
  // Representative speeds for the two smoke bands. Reverse for negative lift.
  const contrast = .23 * cl * (1 - separation)
  return {
    lift, drag, weight, stallAngle, separation, stalled: separation > 0,
    // The brass and panel needles share scales spanning the full control range.
    liftDial: clamp((lift + 85) / 300), dragDial: clamp(drag / 80),
    upper: v * (1 + contrast), lower: v * (1 - contrast),
    airborne: lift > weight, height: clamp((lift - weight) / 32),
  }
}

export function windTunnel() {
  return { speed: 15, angle: 8, camber: 1, rise: 0 }
}
export function stepWing(state, dt) {
  return { ...state, rise: approach(state.rise, airfoil(state).height, 6, dt) }
}

// Bearings clockwise from north. Wind indicates where the air comes FROM.
// The sail is eased to leeward. Its normal force resolves into drive and
// side load in the hull's frame. The keel cancels that load in steady motion.
export function sailForces({ wind, heading, trim }) {
  const relative = wrap(heading - wind)
  const offWind = Math.abs(relative)
  const sheet = clamp(trim, 0, 90)
  const incidence = clamp(offWind - sheet, 0, 180)
  const noGo = offWind <= 32
  const force = 18 * (incidence === 180 ? 0 : Math.sin(incidence * rad)) * clamp((offWind - 32) / 12)
  const drive = force * Math.sin(sheet * rad)
  const side = force * Math.cos(sheet * rad) * (relative < 0 ? -1 : 1)
  const forward = [Math.sin(heading * rad), Math.cos(heading * rad)]
  const lateral = [forward[1], -forward[0]]
  const thrust = forward.map(v => v * drive)
  const keel = lateral.map(v => -v * side)
  return {
    force, drive, side, thrust, keel, sail: thrust.map((v, i) => v - keel[i]),
    noGo, heel: clamp(side / 60, -.24, .24), sheet: relative < 0 ? -sheet : sheet,
    speed: .53 * Math.sqrt(drive),
  }
}

export const buoys = Object.freeze([[1, -.9], [-1, .9], [1, 2.7]].map(Object.freeze))
export function sailboat() {
  return { wind: 0, heading: 48, trim: 24, x: -1, y: -2.7, speed: 0, mark: 0, moored: true }
}
export function bearing({ x, y }, east, north) {
  return Math.round(Math.atan2(east - x, north - y) / rad)
}
export function tack(state) {
  const relative = wrap(state.heading - state.wind)
  const turn = relative > 0 ? -48 : 48
  return { ...state, moored: false, heading: wrap(state.wind + (state.moored && !state.mark ? 48 : turn)) }
}
export function stepBoat(state, dt) {
  if (state.moored || state.mark === buoys.length) return state
  const forces = sailForces(state)
  const speed = approach(state.speed, forces.speed, 3, dt)
  const dx = speed * dt * Math.sin(state.heading * rad)
  const dy = speed * dt * Math.cos(state.heading * rad)
  const x = clamp(state.x + dx, -3.55, 3.55)
  const y = clamp(state.y + dy, -3.1, 3.1)
  const [east, north] = buoys[state.mark]
  // Capture the painter at the buoy. Wait here so a child has time to turn.
  if (Math.hypot(x - east, y - north) <= .43) {
    return { ...state, x: east, y: north, speed: 0, mark: state.mark + 1, moored: true }
  }
  const stuck = Math.hypot(x - state.x, y - state.y) < 1e-9
  return { ...state, x, y, speed: stuck ? 0 : speed }
}

export const depths = Object.freeze({ reef: 7, wreck: 16 })
export function submarine(target = 'reef') {
  return { target, depth: 0, velocity: 0, fill: .5, hover: 0, done: false }
}
export function ballast(fill) {
  // A 100 litre hull, 80 kg dry plus at most 40 litres of ballast.
  const weight = (80 + 40 * clamp(fill)) * gravity
  const buoyancy = 100 * gravity
  return { weight, buoyancy, net: weight - buoyancy }
}
export function stepSub(state, valve, dt) {
  // Spring-return valves include automatic trim on release. Use terminal
  // speed with drag so reversing the valve does not reverse motion instantly.
  const fill = valve ? clamp(state.fill + clamp(valve, -1, 1) * dt * .82)
    : state.fill + clamp(.5 - state.fill, -dt * 1.2, dt * 1.2)
  const terminal = ballast(fill).net / 60
  const velocity = approach(state.velocity, terminal, 5, dt)
  const depth = clamp(state.depth + velocity * dt, 0, 20)
  const hovering = Math.abs(depth - depths[state.target]) <= 1 &&
    Math.abs(velocity) < .18 && fill === .5
  const hover = hovering ? Math.min(2, state.hover + dt) : 0
  return { ...state, fill, velocity: depth === 0 || depth === 20 ? 0 : velocity,
    depth, hover, done: state.done || hover >= 2 - 1e-9 }
}

// A short flight near sea level. Pressure and ambient temperature are fixed.
// The wind directions are meteorological. Easterlies carry the basket west.
export const pad = Object.freeze({ x: 78, radius: 10, safeSpeed: 9 })
export function balloon() {
  return { x: 12, altitude: 0, temperature: 20, velocity: 0, drift: 0, landing: '' }
}
export function hotAir(temperature) {
  const density = air * 293.15 / (273.15 + clamp(temperature, 20, 120))
  const volume = 1000, payload = 180
  return { density, net: ((air - density) * volume - payload) * gravity }
}
export function layer(altitude) {
  if (altitude < 32) return { id: 'low', wind: -2.8 }
  if (altitude < 62) return { id: 'mid', wind: 0 }
  return { id: 'high', wind: 8 }
}
export function stepBalloon(state, burner, dt) {
  if (state.landing === 'safe') return state
  const power = clamp(burner, -1, 1)
  const temperature = clamp(state.temperature + (power * 29 - .061 * (state.temperature - 20)) * dt, 20, 120)
  const terminal = clamp(hotAir(temperature).net / 74, -17, 17)
  // Ground crew cushions the last few metres when the vent is closed.
  const braking = state.altitude < 14 && power >= 0
  const velocity = approach(state.velocity, braking ? Math.max(terminal, -5) : terminal, 2.6, dt)
  const altitude = clamp(state.altitude + velocity * dt, 0, 100)
  const drift = altitude ? approach(state.drift, layer(altitude).wind, 3, dt) : 0
  const x = clamp(state.x + drift * dt, 0, 100)
  let landing = altitude ? '' : state.landing
  if (!altitude && state.altitude) {
    landing = Math.abs(x - pad.x) > pad.radius ? 'miss' : -velocity > pad.safeSpeed ? 'hard' : 'safe'
  }
  return { temperature, altitude, x, velocity: altitude === 0 || altitude === 100 ? 0 : velocity, drift, landing }
}
