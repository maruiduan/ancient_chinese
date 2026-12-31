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
  return steer(state, wrap(state.wind + (state.moored && !state.mark ? 48 : turn)))
}

// Project the rounded hull and the narrower stern rudder onto each rail.
// Dimensions include the 1.19 model scale, heel and a little clearance.
export function boatLimits(heading) {
  const east = Math.sin(heading * rad), north = Math.cos(heading * rad)
  const reach = (along, across) => Math.max(Math.hypot(1.37 * along, .75 * across),
    -1.41 * along + .27 * Math.abs(across))
  return {
    left: -4.47 + reach(-east, north), right: 4.47 - reach(east, north),
    bottom: -3.85 + reach(-north, east), top: 3.85 - reach(north, east),
  }
}
export function steer(state, heading) {
  const { left, right, bottom, top } = boatLimits(heading)
  return { ...state, heading, moored: state.mark === buoys.length, blocked: false,
    x: clamp(state.x, left, right), y: clamp(state.y, bottom, top) }
}
export function stepBoat(state, dt) {
  if (state.moored || state.mark === buoys.length) return state
  const forces = sailForces(state)
  const speed = approach(state.speed, forces.speed, 3, dt)
  const { left, right, bottom, top } = boatLimits(state.heading)
  const dx = Math.sin(state.heading * rad), dy = Math.cos(state.heading * rad)
  const x0 = clamp(state.x, left, right), y0 = clamp(state.y, bottom, top)
  // Stop both components at the first contact. A rail cannot redirect
  // the boat straight upwind.
  const toRail = (v, low, high) => Math.abs(v) < 1e-10 ? Infinity : (v > 0 ? high : low) / v
  const limit = Math.min(toRail(dx, left - x0, right - x0), toRail(dy, bottom - y0, top - y0))
  const distance = Math.min(speed * dt, limit)
  const x = x0 + distance * dx, y = y0 + distance * dy
  const [east, north] = buoys[state.mark]
  // Capture the painter at the buoy. Wait here so a child has time to turn.
  if (Math.hypot(x - east, y - north) <= .43) {
    return { ...state, x: east, y: clamp(north, bottom, top), speed: 0, mark: state.mark + 1, moored: true }
  }
  const blocked = distance >= limit
  return { ...state, x, y, blocked, speed: blocked ? 0 : speed }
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
  // The trainer adds drag near the selected line, so there is time to let
  // go. A held valve still carries the boat through the target.
  const distance = Math.abs(state.depth - depths[state.target])
  const terminal = ballast(fill).net / 60 * clamp(distance, .3, 1)
  const velocity = approach(state.velocity, terminal, 5, dt)
  const depth = clamp(state.depth + velocity * dt, 0, 20)
  const hovering = Math.abs(depth - depths[state.target]) <= 1 &&
    Math.abs(velocity) < .18 && fill === .5
  const hover = hovering ? Math.min(2, state.hover + dt) : 0
  return { ...state, fill, velocity: depth === 0 || depth === 20 ? 0 : velocity,
    depth, hover, done: state.done || hover >= 2 - 1e-9 }
}

export function subGuide(state) {
  if (state.done) return 'done'
  if (state.hover > 0) return 'hover'
  const target = depths[state.target]
  // Run the same spring return and drag as the real craft. Even at full
  // ballast the boat settles in under two seconds and travels under 1.4 m.
  let coast = state
  if (Math.abs(state.depth - target) < 2.5) {
    for (let i = 0; i < 120 && (coast.fill !== .5 || Math.abs(coast.velocity) > .001); i++)
      coast = stepSub(coast, 0, 1 / 60)
  }
  if (Math.abs(coast.depth - target) <= .95) return 'release'
  return coast.depth < target ? 'dive' : 'rise'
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
  let temperature = clamp(state.temperature + (power * 29 - .061 * (state.temperature - 20)) * dt, 20, 120)
  if (!power && temperature < 20.1) temperature = 20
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

export const releaseHeight = 22
export function balloonGuide(state) {
  if (state.landing) return state.landing
  if (!state.altitude || state.x < pad.x - 40) return 'heat'
  // Forecast the entire descent, including drift back west near the sea.
  // Start prompting near the leading edge to allow time to change buttons.
  let forecast = state
  for (let i = 0; i < 15 * 60 && forecast.altitude; i++) {
    forecast = stepBalloon(forecast, forecast.altitude > releaseHeight ? -1 : 0, 1 / 60)
  }
  if (forecast.x > pad.x + pad.radius) return 'past'
  if (forecast.x < pad.x - pad.radius || !forecast.landing) return 'heat'
  if (forecast.landing === 'hard') return 'brake'
  return state.altitude > releaseHeight ? 'vent' : 'release'
}
