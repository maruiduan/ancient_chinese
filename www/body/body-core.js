// Normalized control travel and a clock in seconds. Distances are model units.
export const clamp = (value, min=0, max=1) => Math.max(min, Math.min(max, value));
export const mix = (a, b, t) => a + (b-a)*t;
export const smooth = t => clamp(t)**2 * (3-2*clamp(t));

export const activities = [
  { id:'sleep', name:['睡觉','Sleep'], bpm:60 },
  { id:'walk', name:['散步','Walk'], bpm:85 },
  { id:'run', name:['跑步','Run'], bpm:135 },
  { id:'sprint', name:['冲刺','Sprint'], bpm:175 },
];

export function heartCycle(beats) {
  const phase = beats-Math.floor(beats);
  // Brief closed intervals on either side of ejection. Both ventricles pump together.
  const gate = (a,b) => smooth((phase-a)/.055) * smooth((b-phase)/.055);
  const inlet = gate(.42,1), outlet = gate(.035,.365);
  const squeeze = smooth(phase/.31) * (1-smooth((phase-.39)/.52));
  return {
    phase, squeeze, systole:phase<.365,
    tricuspid:inlet, pulmonary:outlet, mitral:inlet, aortic:outlet,
  };
}

// Each colour travels from one exchange site to the next. One new pair of
// beads enters per beat. Cross each valve only during its open interval,
// even when the activity changes partway through the cycle.
export const circulation = [
  { from:'body', atrium:'right', inlet:'tricuspid', outlet:'pulmonary', to:'lungs' },
  { from:'lungs', atrium:'left', inlet:'mitral', outlet:'aortic', to:'body' },
];
export function bloodPosition(age, transit, total, pair=0) {
  // Two drops, half a beat apart in a vessel, bunch up around the
  // valves. Change spacing on the outer legs only, without jumping.
  const spacing=clamp(Math.max(transit+.42-age,age-transit-1.35));
  age=(age+pair*mix(.055,.25,spacing)+total)%total;
  const u = age-transit;
  if (u < .47) return { leg:0, t:age/(transit+.47) };  // vein to atrium
  if (u < .93) return { leg:1, t:(u-.47)/.46 };       // through inlet
  if (u < 1.06) return { leg:2, t:(u-.93)/.13 };      // around ventricle
  if (u < 1.34) return { leg:3, t:(u-1.06)/.28 };     // through outlet
  return { leg:4, t:(u-1.34)/(total-transit-1.34) }; // artery
}

// A compliant balloon follows the diaphragm with a short delay. Airway
// pressure (relative to room air) returns to zero once the ring is held.
export function breath(pull, inflation, dt) {
  const volume = clamp(pull);
  const fill = mix(clamp(inflation), volume, -Math.expm1(-4*Math.max(0,dt)));
  const flow = 4*(volume-fill);
  return { volume, fill, flow, pressure:-flow, gas:Math.abs(flow)<.028 ? null : flow>0 ? 'O₂' : 'CO₂' };
}
export const automaticPull = seconds => .5-.5*Math.cos(seconds*Math.PI/2.5);

// Paraxial ray tracing. At each thin optical surface the slope changes by
// -power * height. Propagation to the next surface changes height by slope * dx.
// Relative to the crystalline lens, the spectacle and cornea sit at -1.7 and -.85.
export const rail = { far:5.7, near:3.6, spectacle:1.7, cornea:.85 };
const cornealPower = .215;
function incident(distance, power) {
  const spectacle = distance-rail.spectacle;
  const slope = 1-power*spectacle;
  const cornea = spectacle+(rail.spectacle-rail.cornea)*slope;
  const refracted = slope-cornealPower*cornea;
  const lens = cornea+rail.cornea*refracted;
  return { spectacle, cornea, lens, vergence:refracted/lens };
}
const flat = incident(rail.far,0).vergence + 1/2.5;
const thick = incident(rail.near,0).vergence + 1/2.5;
// Solve backwards to fit a minus glass for the long eye at distance, and
// a plus reading glass for a relaxed lens viewing the near object.
function prescription(distance, retina) {
  const k = flat-1/retina;
  const slope = k/(1-rail.cornea*k)+cornealPower;
  return 1/(distance-rail.spectacle)-slope/(1-(rail.spectacle-rail.cornea)*slope);
}
const glasses = { none:0, concave:prescription(rail.far,3), convex:prescription(rail.near,2.5) };

export function optics(position, curvature, myopia=false, glass='none') {
  const distance = mix(rail.far,rail.near,clamp(position));
  const power = mix(flat,thick,clamp(curvature));
  const retina = myopia ? 3 : 2.5;
  const lensPower = Object.hasOwn(glasses,glass) ? glasses[glass] : 0;
  const ray = incident(distance,lensPower);
  const focus = 1/(power-ray.vergence);
  const error = focus-retina;
  const blur = Math.abs(1-retina/focus);
  const status = blur<.014 ? 'clear' : error<0 ? 'front' : 'behind';
  const path = [
    [-distance,0], [-rail.spectacle,ray.spectacle/ray.lens],
    [-rail.cornea,ray.cornea/ray.lens], [0,1], [focus,0],
  ];
  if (focus<retina) path.push([retina,1-retina/focus]);
  return { distance, retina, power, lensPower, path, focus, error, blur, status };
}

// The upper arm slopes 30 degrees forward from vertical. The biceps
// inserts on the radius. The triceps pulls behind the pivot on the ulna.
export function lever(contraction) {
  const t=clamp(contraction), angle=mix(-.32,1.06,t);
  const at=(x,y)=>[x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle)];
  const biceps=at(.73,.13), triceps=at(-.32,-.13);
  const shoulder=[-1.62,2.88];
  const flexorOrigin=[shoulder[0]+.18,shoulder[1]], extensorOrigin=[shoulder[0]-.25,shoulder[1]];
  const length=([x,y],[a,b])=>Math.hypot(x-a,y-b);
  return { angle, degrees:Math.round(60+angle*180/Math.PI), shoulder,
    biceps, triceps, flexorOrigin, extensorOrigin,
    flexorLength:length(biceps,flexorOrigin), extensorLength:length(triceps,extensorOrigin),
    flexorRadius:mix(.269,.465,t), extensorRadius:mix(.353,.238,t),
    hand:at(3.36,0) };
}

// The readout measures the illustrated signal delay, not the time taken
// by the hammer or the visible swing of the foot. Slow the arc 50-fold.
export const reflexTime = { impact:.3, sensory:10, synapse:2, motor:10, slow:50 };
export function reflex(elapsed) {
  const {impact,sensory,synapse,motor,slow}=reflexTime;
  const delay=sensory+synapse+motor;
  const ms=(elapsed-impact)*1000/slow;
  const after=(ms-delay)*slow/1000;
  const phase = elapsed<0 ? 'ready' : ms<0 ? 'swing' : ms<sensory ? 'sensory' :
    ms<sensory+synapse ? 'synapse' : ms<delay ? 'motor' : after<1 ? 'kick' : 'done';
  const hammer=smooth(elapsed/impact)*(1-smooth((elapsed-impact)/.29));
  const kick=smooth(after/.22)*(1-smooth((after-.23)/.77));
  const twitch=smooth(after/.095)*(1-smooth((after-.12)/.35));
  return { phase, hammer, kick, twitch, ms:Math.round(clamp(ms,0,delay)),
    sensory:clamp(ms/sensory), motor:clamp((ms-sensory-synapse)/motor),
    spark:smooth((ms-sensory+1)/1.4)*(1-smooth((ms-sensory-synapse)/2)) };
}
