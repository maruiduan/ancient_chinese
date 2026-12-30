// Kilometres, seconds and solar masses unless a function specifies other units.
export const TAU = 2 * Math.PI;
export const DEG = Math.PI / 180;
export const DAY = 86400;
export const YEAR = 365.25 * DAY;
export const C = 299792.458;
export const AU = 149597870.7;
export const LY = C * YEAR;
export const EARTH_MU = 398600.4418;
export const SUN_MU = 132712440018;
export const EARTH_RADIUS = 6371;
// An ideal mountain 15.8 km high makes the rounded textbook v₁ exactly circular.
export const LAUNCH_RADIUS = EARTH_MU / 7.9 ** 2;
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const wrap = (x, period) => ((x % period) + period) % period;

function rk4(state, h, derivative) {
  const advance = (k, dt) => state.map((x, i) => x + k[i] * dt);
  const a = derivative(state);
  const b = derivative(advance(a, h / 2));
  const c = derivative(advance(b, h / 2));
  const d = derivative(advance(c, h));
  return state.map((x, i) => x + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6);
}

// A state is [x, y, vx, vy]. Use the same inertial solver for Earth and the Sun.
export function gravityStep(state, dt, mu = EARTH_MU) {
  return rk4(state, dt, ([x, y, vx, vy]) => {
    const f = -mu / Math.hypot(x, y) ** 3;
    return [vx, vy, f * x, f * y];
  });
}

export function orbitalEnergy([x, y, vx, vy], mu = EARTH_MU) {
  return (vx * vx + vy * vy) / 2 - mu / Math.hypot(x, y);
}

export function sweptArea(path) {
  let twice = 0;
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1], [u, v] = path[i];
    twice += x * v - y * u;
  }
  return Math.abs(twice) / 2;
}

export const circularSpeed = (r, mu = EARTH_MU) => Math.sqrt(mu / r);
export const escapeSpeed = (r, mu = EARTH_MU) => Math.sqrt(2 * mu / r);

export function cannonOrbit(speed) {
  const r = LAUNCH_RADIUS;
  const p = (r * speed) ** 2 / EARTH_MU;
  const eccentricity = Math.abs(p / r - 1);
  const a = r / (2 - p / r);
  const period = a > 0 ? TAU * Math.sqrt(a ** 3 / EARTH_MU) : Infinity;
  const kind = speed >= escapeSpeed(r) ? 'escape' : p / (1 + eccentricity) < EARTH_RADIUS
    ? 'suborbital' : eccentricity < 1e-7 ? 'circular' : 'ellipse';
  const path = [[r, 0, 0, speed]];
  // A suborbital launch starts at apogee. Even a grazing impact occurs by
  // perigee, half a period later. Keep the samples uniform for playback.
  const steps = 1440;
  const dt = kind === 'suborbital' ? period / (2 * steps) : Math.min(period / steps, 15);
  for (let i = 1; i <= steps; i++) {
    const last = path.at(-1);
    let next = gravityStep(last, dt);
    if (kind === 'suborbital' && Math.hypot(next[0], next[1]) <= EARTH_RADIUS) {
      let lo = 0, hi = dt;
      for (let n = 0; n < 32; n++) {
        const mid = (lo + hi) / 2;
        next = gravityStep(last, mid);
        if (Math.hypot(next[0], next[1]) < EARTH_RADIUS) hi = mid;
        else lo = mid;
      }
      path.push(gravityStep(last, lo));
      return { path, dt, duration: (i - 1) * dt + lo, eccentricity, kind, period };
    }
    path.push(next);
    if (Math.hypot(next[0], next[1]) > 9 * r) break;
  }
  return { path, dt, duration: dt * (path.length - 1), eccentricity, kind, period };
}

export function samplePath({ path, dt, duration, mu = EARTH_MU }, time) {
  const t = clamp(time, 0, duration);
  const i = Math.floor(t / dt);
  // A final short RK4 step preserves orbital energy between stored samples.
  return gravityStep(path[i], t - i * dt, mu);
}

export const MARS_AU = 1.524;
export const EARTH_RATE = circularSpeed(AU, SUN_MU) / AU;
export const MARS_RATE = EARTH_RATE / 1.881;
export const SYNODIC_DAYS = TAU / (EARTH_RATE - MARS_RATE) / DAY;

export function hohmann() {
  const semiMajor = AU * (1 + MARS_AU) / 2;
  const duration = Math.PI * Math.sqrt(semiMajor ** 3 / SUN_MU);
  const deltaV = circularSpeed(AU, SUN_MU) * (Math.sqrt(2 - AU / semiMajor) - 1);
  return { duration, deltaV, phase: (Math.PI - MARS_RATE * duration) / DEG, semiMajor };
}

export function phaseAfter(phase, seconds) {
  return wrap(phase + seconds * (MARS_RATE - EARTH_RATE) / DEG, 360);
}

// Initial axes rotate with the selected departure date, then stay inertial.
// A pass within Mars's approximate sphere of influence counts as an intercept,
// not a landing. The model ends before a second burn or capture by Mars.
export const MARS_SOI = 577000;
export function marsTransfer(phase, deltaV) {
  const dt = DAY / 8;
  const path = [[AU, 0, 0, circularSpeed(AU, SUN_MU) + deltaV]];
  const distances = [];
  let closest = Infinity, closestIndex = 0;
  for (let i = 0; i <= 340 * DAY / dt; i++) {
    if (i) path.push(gravityStep(path.at(-1), dt, SUN_MU));
    const angle = phase * DEG + i * dt * MARS_RATE;
    const [x, y] = path[i];
    const d = Math.hypot(x - AU * MARS_AU * Math.cos(angle), y - AU * MARS_AU * Math.sin(angle));
    distances.push(d);
    if (d < closest) {
      closest = d;
      closestIndex = i;
    }
  }
  // Refine the minimum between samples, including the exactly aligned case.
  const arc = { path, mu: SUN_MU, dt, duration: (path.length - 1) * dt };
  const distanceAt = t => {
    const [x, y] = samplePath(arc, t);
    const angle = phase * DEG + t * MARS_RATE;
    return Math.hypot(x - AU * MARS_AU * Math.cos(angle), y - AU * MARS_AU * Math.sin(angle));
  };
  let lo = Math.max(0, (closestIndex - 1) * dt);
  let hi = Math.min(arc.duration, (closestIndex + 1) * dt);
  for (let step = 0; step < 45; step++) {
    const third = (hi - lo) / 3;
    if (distanceAt(lo + third) < distanceAt(hi - third)) hi -= third;
    else lo += third;
  }
  const closestTime = (lo + hi) / 2;
  closest = distanceAt(closestTime);
  return { ...arc, closestTime, closest, distances, intercept: closest <= MARS_SOI };
}

// Approximate single-star tracks, not a stellar structure solver. Age is an
// exhibit scrub position. Short, late burning stages are stretched for viewing.
export const lifetime = mass => 1e10 * mass ** -2.5; // main sequence, years
export const remnant = mass => mass < 8 ? 'white' : mass < 20 ? 'neutron' : 'hole';
export function luminosity(mass) {
  if (mass < 0.43) return 0.43 ** 1.7 * mass ** 2.3;
  if (mass <= 2) return mass ** 4;
  return Math.SQRT2 * mass ** 3.5;
}

// Planckian locus in CIE xy (polynomial fit, 1667–25000 K), xyY → linear
// sRGB. Normalise before applying the display transfer curve.
export function blackbody(kelvin) {
  const t = clamp(kelvin, 1667, 25000);
  const x = t < 4000
    ? -2.661239e8 / t ** 3 - 234358 / t ** 2 + 877.6956 / t + 0.17991
    : -3.0258469e9 / t ** 3 + 2107037.9 / t ** 2 + 222.6347 / t + 0.24039;
  const y = t < 2222 ? -1.1063814 * x ** 3 - 1.3481102 * x ** 2 + 2.18555832 * x - 0.20219683
    : t < 4000 ? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867
    : 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
  const z = 1 - x - y;
  const rgb = [3.2406*x - 1.5372*y - 0.4986*z, -0.9689*x + 1.8758*y + 0.0415*z, 0.0557*x - 0.204*y + 1.057*z];
  return rgb.map(n => {
    const v = Math.max(0, n / Math.max(...rgb));
    return Math.round(255 * (v < 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  });
}

export const reactions = ['H → He', 'He → C/O', 'C/O → Ne/Si', 'Si → Fe'];
export function starAt(mass, age) {
  const massive = mass >= 8;
  const end = remnant(mass);
  const baseL = luminosity(mass), baseR = mass ** (mass <= 1 ? 0.8 : 0.57);
  let stage = mass < 0.5 ? 'red' : mass < 8 ? 'main' : 'blue';
  let radius = baseR, light = baseL, layers = 1, inert = false;
  if (age >= 99 || (!massive && age >= 96)) {
    stage = end;
    layers = 0;
    radius = end === 'white' ? 0.012 : end === 'neutron' ? 12 / 695700 : schwarzschild(mass * 0.3) / 695700;
    const temp = end === 'white' ? 24000 : end === 'neutron' ? 1e6 : 0;
    light = radius ** 2 * (temp / 5772) ** 4;
  } else if (age >= 96) {
    stage = 'supernova';
    layers = 0;
    radius = 1200 + 1800 * (age - 96);
    light = 1e9;
  } else if (age >= 75) {
    const progress = Math.min(1, (age - 75) / 12);
    if (mass < 0.5) {
      // A fully convective dwarf can exhaust its H without helium ignition.
      stage = 'hotDwarf';
      light *= 1 + 5 * progress;
      radius *= 1 - 0.6 * progress;
    } else {
      stage = mass >= 20 && age < 78 ? 'blueSupergiant' : massive ? 'supergiant' : 'giant';
      const finalRadius = massive ? 350 * Math.sqrt(mass / 8) : 100 * mass ** 0.45;
      radius *= (finalRadius / baseR) ** progress;
      const giantTemp = massive ? 3600 : 3300;
      light *= (finalRadius ** 2 * (giantTemp / 5772) ** 4 / baseL) ** progress;
      layers = massive && age >= 93 ? 4 : massive && age >= 89 ? 3 : age >= 81 ? 2 : 1;
      inert = age < 81 || (!massive && age >= 93);
    }
  }
  const temperature = 5772 * (light / radius ** 2) ** 0.25;
  return { stage, radius, light, temperature, lifetime: lifetime(mass), layers, inert, end,
    reaction: !layers || inert ? null : reactions[layers - 1], color: blackbody(temperature) };
}

// Schwarzschild geometry. Coordinates in units of r_s, u = r_s/r.
// At incoming infinity φ=0, u=0 and du/dφ=1/b. An outgoing ray crosses
// u=0 again. Interpolate that crossing to measure bending at infinity.
export const schwarzschild = solarMasses => 2 * SUN_MU * solarMasses / C ** 2;
export const clockRate = r => Math.sqrt(1 - 1 / r);
export const B_CRIT = 3 * Math.sqrt(3) / 2;
export function lightRay(b) {
  // The radial ray reaches the horizon at fixed φ, so du/dφ is undefined.
  if (b <= 0) return { path: [[-45, 0], [-1, 0]], outcome: 'captured', deflection: null };
  const h = 0.005, path = [];
  let state = [0, 1 / b];
  const slope = ([u, v]) => [v, 1.5 * u * u - u];
  for (let i = 1; i <= 8000; i++) {
    const before = state[0];
    state = rk4(state, h, slope);
    const u = state[0], phi = h * i;
    if (u <= 0) {
      const deflection = (phi - h * u / (u - before) - Math.PI) / DEG;
      return { path, outcome: deflection >= 180 ? 'loop' : 'deflected', deflection };
    }
    path.push([-Math.cos(phi) / u, Math.sin(phi) / u]);
    if (u >= 1) return { path, outcome: 'captured', deflection: null };
  }
  return { path, outcome: 'loop', deflection: Infinity };
}

// A fixed node line at quadrature makes the effect of inclination visible
// at both conjunctions. Use apparent angular radii for a near-perigee Moon.
// This is a geocentric observer, not a global eclipse-path prediction.
export const MOON_DISC = 0.277;
export const SUN_DISC = 0.267;
export const UMBRA = 0.75;
export const PENUMBRA = UMBRA + 2 * SUN_DISC;
export function lunarGeometry(angle, inclination) {
  const dot = Math.cos(angle * DEG) * Math.cos(inclination * DEG);
  const separation = Math.acos(clamp(Math.abs(dot), 0, 1)) / DEG;
  let eclipse = null;
  if (dot > 0) {
    if (separation <= MOON_DISC - SUN_DISC) eclipse = 'totalSolar';
    else if (separation < MOON_DISC + SUN_DISC) eclipse = 'partialSolar';
  } else if (separation <= UMBRA - MOON_DISC) eclipse = 'totalLunar';
  else if (separation < UMBRA + MOON_DISC) eclipse = 'partialLunar';
  else if (separation < PENUMBRA + MOON_DISC) eclipse = 'penumbral';
  return { phase: Math.round(wrap(angle, 360) / 45) % 8, lit: (1 - dot) / 2, separation, eclipse };
}

export const PERIHELION = 283; // solar ecliptic longitude in early January
export function seasonAt(longitude, tilt, latitude = 40) {
  const phi = latitude * DEG, e = 0.0167;
  const declination = Math.asin(Math.sin(tilt * DEG) * Math.sin(longitude * DEG));
  const altitude = 90 - Math.abs(latitude - declination / DEG);
  const distance = (1 - e * e) / (1 + e * Math.cos((longitude - PERIHELION) * DEG));
  const daylight = 24 / Math.PI * Math.acos(clamp(-Math.tan(phi) * Math.tan(declination), -1, 1));
  const sine = Math.max(0, Math.sin(altitude * DEG));
  return { altitude, daylight, distance, declination: declination / DEG,
    spread: sine > 0 ? 1 / sine : Infinity, intensity: 1361 * sine / distance ** 2 };
}

// Diameters or separations in metres. The last entry is a present-day
// comoving diameter, not the age of the universe multiplied by c.
export const scales = [1, 2 * EARTH_RADIUS * 1000, 384400000, 1391400000, AU * 1000,
  1e13, LY * 1000, 4.24 * LY * 1000, 1e21, 8.8e26];
export const logScale = metres => Math.log10(metres);
export const scaleMetres = exponent => 10 ** exponent;
export const lightSeconds = km => km / C;
// Representative distances, since planet–Sun distances vary around each orbit.
export const routes = [384400, AU, 226650000, 4497000000, 4.24 * LY, 1e5 * LY];
export function pulseAt(index, wallSeconds) {
  const duration = lightSeconds(routes[index]);
  const speed = index === 0 ? 1 : duration / 6;
  const elapsed = Math.min(wallSeconds * speed, duration);
  return { duration, speed, elapsed, fraction: elapsed / duration };
}

// Stages include the paired strap-ons in the first tank. Mass in kg, thrust
// in kN, exhaust speed in km/s. The payload stays attached at every staging.
const engines = [
  { dry: 27000, propellant: 300000, thrust: 6400, exhaust: 3.12 },
  { dry: 5800, propellant: 80000, thrust: 1350, exhaust: 4.2 },
  { dry: 1500, propellant: 20000, thrust: 415, exhaust: 4.42 },
];

export function rocketOrbit(state) {
  const [x,y,vx,vy] = state, energy = orbitalEnergy(state);
  const p = (x*vy-y*vx)**2/EARTH_MU;
  const eccentricity = Math.sqrt(Math.max(0, 1+2*energy*p/EARTH_MU));
  const perigee = p/(1+eccentricity);
  const kind = energy >= 0 && (x*vx+y*vy >= 0 || perigee > EARTH_RADIUS) ? 'escape' :
    perigee > EARTH_RADIUS ? 'orbit' : 'fall';
  return { energy, perigee, eccentricity, kind };
}

// Pitch is the kick from vertical after clearing the tower. Follow the velocity
// through the gravity turn, then steer towards horizontal insertion.
function thrustAngle([x,y,vx,vy], time, pitch, stage, remaining, acceleration) {
  const vertical = Math.atan2(x,y);
  if (time < 20) return vertical + pitch*DEG*clamp((time-4)/12,0,1);
  const prograde = Math.atan2(vx,vy);
  if (!stage || !pitch) return prograde;
  const r = Math.hypot(x,y);
  const radial = (x*vx+y*vy)/r, tangent = (y*vx-x*vy)/r;
  const correction = (EARTH_MU/r-tangent**2)/r - radial/Math.max(8,remaining*.65);
  return vertical + Math.acos(clamp(correction/acceleration,-.75,.75));
}

function impactTime(advance,dt) {
  let lo = 0, hi = dt;
  for (let i=0;i<36;i++) {
    const mid = (lo+hi)/2;
    const [x,y] = advance(mid);
    if (Math.hypot(x,y) > EARTH_RADIUS) lo = mid;
    else hi = mid;
  }
  return hi;
}

export function rocketFlight({stages, fuel, pitch}) {
  const stack = engines.slice(0,stages);
  let mass = stack.reduce((m,e) => m+e.dry+e.propellant*fuel/100,6000);
  let state = [0,EARTH_RADIUS,0,0], time = 0;
  const path = [], separations = [];
  for (const [stage,engine] of stack.entries()) {
    const rate = engine.thrust/engine.exhaust;
    const end = time+engine.propellant*fuel/100/rate;
    const heading = (vector,t,m) => thrustAngle(vector,t,pitch,stage,end-t,engine.thrust/m);
    const sample = () => ({ state, mass, time, stage, angle: heading(state,time,mass) });
    const derivative = ([x,y,vx,vy,m,t]) => {
      const angle = heading([x,y,vx,vy],t,m), acceleration = engine.thrust/m;
      const g = EARTH_MU/Math.hypot(x,y)**3;
      return [vx,vy,acceleration*Math.sin(angle)-g*x,acceleration*Math.cos(angle)-g*y,-rate,1];
    };
    while (time < end) {
      path.push(sample());
      let dt = Math.min(1,end-time);
      const advance = h => rk4([...state,mass,time],h,derivative);
      let next = advance(dt);
      const impact = Math.hypot(next[0],next[1]) <= EARTH_RADIUS;
      if (impact) {
        dt = impactTime(advance,dt);
        next = advance(dt);
      }
      mass = next[4];
      state = next.slice(0,4);
      time += dt;
      if (impact) {
        // The vehicle hits the ground still pointing along the current
        // thrust axis, with this stage and everything above it attached.
        const burnout = path.length;
        path.push(sample());
        return { path, burnout, separations, ...rocketOrbit(state), kind: 'fall' };
      }
    }
    separations.push({ time, state, mass, dry: engine.dry });
    mass -= engine.dry;
  }
  const burnout = path.length;
  const orbit = rocketOrbit(state);
  const coast = () => path.push({ state, mass, time, stage: stages, angle: Math.atan2(state[2],state[3]) });
  coast();
  const end = orbit.energy < 0 ? time + TAU*EARTH_MU/(-2*orbit.energy)**1.5 : Infinity;
  while (time < end && Math.hypot(state[0],state[1]) > EARTH_RADIUS) {
    const r = Math.hypot(state[0],state[1]);
    if (orbit.kind === 'escape' && r >= 5*EARTH_RADIUS) break;
    let dt = Math.min(end-time, .008*r/circularSpeed(r));
    let next = gravityStep(state,dt);
    if (Math.hypot(next[0],next[1]) <= EARTH_RADIUS) {
      dt = impactTime(t => gravityStep(state,t),dt);
      next = gravityStep(state,dt);
    }
    state = next;
    time += dt;
    coast();
  }
  return { path, burnout, separations, ...orbit };
}

export const rocketPresets = {
  fall: { stages: 1, fuel: 78, pitch: 15 },
  orbit: { stages: 2, fuel: 72, pitch: 6 },
  escape: { stages: 3, fuel: 79, pitch: 9 },
};

export const giants = {
  jupiter: { mu: 126686534, radius: 71492, orbit: 5.204*AU },
  saturn: { mu: 37931187, radius: 60268, orbit: 9.583*AU },
};

export function giantAt(name, time, phase = 0) {
  const r = giants[name].orbit, speed = circularSpeed(r,SUN_MU);
  const a = phase + time*speed/r;
  return [r*Math.cos(a), r*Math.sin(a), -speed*Math.sin(a), speed*Math.cos(a)];
}

// Restricted N-body model in the Sun's inertial frame. Carry time through
// every RK stage so that the force follows the planet even within one step.
export function assistFlight({ target, speed, angle }) {
  // This departure window lets the 10° boost reach Saturn about a year later.
  const phase = .17982;
  const primary = target === 'saturn' ? 'saturn' : 'jupiter';
  const scale = primary === 'saturn' ? .55 : 1;
  const names = target === 'both' ? ['jupiter','saturn'] : [primary];
  const position = (name,t) => giantAt(name,t,target === 'both' && name === 'saturn' ? phase : 0);
  const start = [giants[primary].orbit-4e6*scale,1e6*scale,speed*Math.cos(angle*DEG),speed*Math.sin(angle*DEG),0];
  const derivative = ([x,y,vx,vy,t]) => {
    const solar = SUN_MU/Math.hypot(x,y)**3;
    let ax = -solar*x, ay = -solar*y;
    for (const name of names) {
      const [u,v] = position(name,t);
      const g = giants[name].mu/Math.hypot(u-x,v-y)**3;
      ax += g*(u-x);
      ay += g*(v-y);
    }
    return [vx,vy,ax,ay,1];
  };
  const path = [];
  let state = start, closest = Infinity, encounter, impact = false;
  while (true) {
    const [x,y,vx,vy,time] = state;
    const planet = position(primary,time);
    const distance = Math.hypot(x-planet[0],y-planet[1]);
    const saturn = position('saturn',time);
    const outer = Math.hypot(x-saturn[0],y-saturn[1]);
    const sample = { x, y, vx, vy, time, planet, distance, saturn, outer, speed: Math.hypot(vx,vy) };
    // The first encounter sets the trail colour change, even when Saturn
    // is the closer pass on the two-planet route.
    if (!encounter || distance < encounter.distance) encounter = sample;
    closest = Math.min(closest,distance,target === 'both' ? outer : Infinity);
    path.push(sample);
    impact = distance <= giants[primary].radius || target === 'both' && outer <= giants.saturn.radius;
    if (impact || Math.hypot(x,y) < 695700) break;
    if (target === 'both') {
      if (time > 2.5*YEAR || Math.hypot(x,y) > giants.saturn.orbit+5e6) break;
    } else if (time >= 10*DAY*scale || distance > 5e6*scale) break;
    const step = Math.min(DAY, .02*Math.hypot(x,y)/sample.speed, distance/Math.hypot(vx-planet[2],vy-planet[3])*.025,
      target === 'both' ? outer/Math.hypot(vx-saturn[2],vy-saturn[3])*.025 : 1200*scale);
    state = rk4(state,step,derivative);
  }
  return { path, primary, scale, closest, encounter, impact, deltaV: path.at(-1).speed-speed };
}

// A small main-sequence star makes the silhouette of an Earth detectable.
// Distances in stellar radii, planet radii in Earth radii. Tilt is measured
// from edge-on and phase in radians from inferior conjunction.
export const HOST_RADIUS = .4*695700;
export const transitPeriod = distance => TAU*Math.sqrt((distance*HOST_RADIUS)**3/(.4*SUN_MU));

export function transitAt(phase, radius, distance, tilt) {
  const k = radius*EARTH_RADIUS/HOST_RADIUS;
  const x = distance*Math.sin(phase), y = distance*Math.cos(phase)*Math.sin(tilt*DEG);
  const z = distance*Math.cos(phase)*Math.cos(tilt*DEG);
  const d = Math.hypot(x,y);
  let depth = 0;
  if (z > 0 && d < 1+k) {
    if (d <= 1-k) depth = k*k;
    else {
      // Two circular segments, normalised by the uniformly bright stellar disc.
      const a = Math.acos(clamp((d*d+1-k*k)/(2*d),-1,1));
      const b = Math.acos(clamp((d*d+k*k-1)/(2*d*k),-1,1));
      depth = clamp((a+k*k*b-d*Math.sin(a))/Math.PI,0,k*k);
    }
  }
  return { x,y,z,k,depth,flux:1-depth };
}
