import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AU, DAY, YEAR, EARTH_MU, EARTH_RADIUS, LAUNCH_RADIUS, SUN_MU, MARS_AU, MARS_SOI,
  DEG, SYNODIC_DAYS, gravityStep, orbitalEnergy, cannonOrbit, samplePath, sweptArea,
  circularSpeed, escapeSpeed, hohmann, phaseAfter, marsTransfer, starAt, remnant,
  lifetime, luminosity, blackbody, lightRay, clockRate, B_CRIT, schwarzschild,
  lunarGeometry, seasonAt, PERIHELION, scales, logScale, scaleMetres, routes, pulseAt, lightSeconds,
} from '../www/astrophysics/physics-core.js';

function near(actual, expected, tolerance) {
  assert.ok(Math.abs(actual-expected) <= tolerance, actual+' differs from '+expected+' by more than '+tolerance);
}

test('RK4 conserves energy around eccentric Earth orbits and converges at fourth order', () => {
  const initial = [LAUNCH_RADIUS,0,0,9.6];
  let state = initial;
  for (let i=0; i<5000; i++) {
    state = gravityStep(state,10);
    near(orbitalEnergy(state),orbitalEnergy(initial),1e-7);
  }
  function closure(steps) {
    const r = LAUNCH_RADIUS, v = circularSpeed(r);
    let point = [r,0,0,v];
    for (let i=0;i<steps;i++) point=gravityStep(point,2*Math.PI*r/v/steps,EARTH_MU);
    return Math.hypot(point[0]-r,point[1]);
  }
  assert.ok(closure(100)/closure(200)>14);
});

test('the four cannon presets separate impact, circular, bound and escaping trajectories', () => {
  near(circularSpeed(LAUNCH_RADIUS),7.9,1e-10);
  near(escapeSpeed(LAUNCH_RADIUS),Math.SQRT2*7.9,1e-10);
  const fall=cannonOrbit(5.5), orbit=cannonOrbit(7.9);
  assert.equal(fall.kind,'suborbital');
  near(Math.hypot(...fall.path.at(-1).slice(0,2)),EARTH_RADIUS,1e-5);
  assert.equal(orbit.kind,'circular');
  near(orbit.eccentricity,0,1e-12);
  near(samplePath(orbit,orbit.period/2)[0],-LAUNCH_RADIUS,1e-4);
  assert.equal(cannonOrbit(9.6).kind,'ellipse');
  assert.equal(cannonOrbit(11.2).kind,'escape');
  assert.ok(orbitalEnergy(cannonOrbit(11.2).path[0])>0);
});

test('grazing suborbital shots reach Earth even after the first 720 seconds', () => {
  const grazingSpeed = Math.sqrt(2*EARTH_MU*EARTH_RADIUS/(LAUNCH_RADIUS*(LAUNCH_RADIUS+EARTH_RADIUS)));
  for (const speed of [7.88, grazingSpeed - 1e-9]) {
    const flight = cannonOrbit(speed);
    assert.equal(flight.kind, 'suborbital');
    assert.ok(flight.duration > 720 && flight.duration <= flight.period/2);
    near(Math.hypot(...flight.path.at(-1).slice(0,2)), EARTH_RADIUS, 1e-6);
    near(Math.hypot(...samplePath(flight, flight.duration).slice(0,2)), EARTH_RADIUS, 1e-6);
  }
});

test('Kepler areas match angular momentum × time / 2 even as the speed changes', () => {
  const {path,dt} = cannonOrbit(9.6);
  const expected = LAUNCH_RADIUS*9.6*120*dt/2;
  for (let i=0;i<1440;i+=120) near(sweptArea(path.slice(i,i+121))/expected,1,.000025);
  assert.ok(Math.abs(path[720][3])<path[0][3]/2);
});

test('solar Hohmann transfer reaches the opposite side with Mars there only in the window', () => {
  const transfer=hohmann();
  near(transfer.phase,44.3,.1);
  near(transfer.duration/DAY,258.9,.1);
  near(transfer.deltaV,2.946,.001);
  near(SYNODIC_DAYS,780,1);
  near(phaseAfter(transfer.phase,transfer.duration),180-360*transfer.duration/(365.257*DAY)+360,0.01);
  const launch=marsTransfer(transfer.phase,transfer.deltaV);
  const end=samplePath(launch,transfer.duration);
  near(end[0]/AU,-MARS_AU,1e-6);
  near(end[1]/AU,0,1e-6);
  near(orbitalEnergy(end,SUN_MU),-SUN_MU/(2*transfer.semiMajor),.0001);
  assert.ok(launch.intercept && launch.closest<MARS_SOI);
  assert.ok(launch.closest<.1);
  assert.ok(marsTransfer(44.3,2.94).intercept);
  assert.ok(!marsTransfer(95,2.94).intercept);
  assert.ok(!marsTransfer(44.3,1.5).intercept);
});

test('stellar mass controls luminosity, blackbody colour, surface temperature and lifetime', () => {
  const sun=starAt(1,50);
  near(sun.temperature,5772,1);
  assert.equal(sun.light,1);
  assert.equal(sun.radius,1);
  assert.equal(lifetime(1),1e10);
  near(lifetime(8)/lifetime(1),8**-2.5,1e-12);
  assert.ok(luminosity(.2)<.02 && luminosity(25)>50000);
  assert.ok(blackbody(3100)[0]>blackbody(3100)[2]);
  assert.ok(blackbody(20000)[0]<blackbody(20000)[2]);
  for (const m of [.2,1,8,25,30]) for(const age of [0,75,86,94,97,100]) {
    const star=starAt(m,age);
    near(star.radius**2*(star.temperature/5772)**4,star.light,Math.max(1,star.light)*1e-8);
  }
});

test('late burning shells, supernova and the three model remnants', () => {
  assert.equal(starAt(1,87).stage,'giant');
  assert.ok(starAt(1,87).radius>50);
  assert.equal(starAt(25,88).stage,'supergiant');
  assert.deepEqual([10,84,90,94].map(age=>starAt(25,age).reaction),['H → He','He → C/O','C/O → Ne/Si','Si → Fe']);
  assert.equal(starAt(8,97).stage,'supernova');
  for (const [mass,expected] of [[.2,'white'],[7.99,'white'],[8,'neutron'],[19.99,'neutron'],[20,'hole'],[30,'hole']]) {
    assert.equal(remnant(mass),expected);
    assert.equal(starAt(mass,100).stage,expected);
    assert.equal(starAt(mass,100).layers,0);
  }
});

test('Schwarzschild geodesics capture below critical b, wind near it and recover weak-field bending', () => {
  near(B_CRIT,2.598076,.000001);
  const ray=lightRay(B_CRIT-.0001);
  assert.equal(ray.outcome,'captured');
  assert.ok(Math.hypot(...ray.path.at(-1))<=1);
  assert.equal(lightRay(2.6).outcome,'loop');
  assert.ok(lightRay(2.6).deflection>360);
  assert.equal(lightRay(4).outcome,'deflected');
  near(lightRay(4).deflection,49.20,.02);
  near(lightRay(1000).deflection*DEG,.002,4e-6);
});

test('nonpositive impact parameters give a finite radial path to the horizon', () => {
  for (const b of [0, -1]) {
    const ray = lightRay(b);
    assert.equal(ray.outcome, 'captured');
    assert.equal(ray.deflection, null);
    assert.ok(ray.path.length >= 2 && ray.path.flat().every(Number.isFinite));
    near(Math.hypot(...ray.path.at(-1)), 1, 1e-12);
  }
});

test('stationary clocks redshift with radius, independent of mass in horizon units', () => {
  near(schwarzschild(10),29.53,.01);
  near(schwarzschild(50),10*schwarzschild(5),1e-10);
  near(clockRate(2),Math.SQRT1_2,1e-12);
  near(clockRate(1.05),1/Math.sqrt(21),1e-12);
  assert.equal(clockRate(1),0);
  assert.equal(clockRate(Infinity),1);
});

test('phases, orbital tilt and angular eclipse thresholds', () => {
  for(let phase=0;phase<8;phase++) assert.equal(lunarGeometry(phase*45,5.1).phase,phase);
  near(lunarGeometry(90,5.1).lit,.5,1e-12);
  assert.equal(lunarGeometry(0,0).lit,0);
  assert.equal(lunarGeometry(180,0).lit,1);
  assert.equal(lunarGeometry(360,0).eclipse,'totalSolar');
  assert.equal(lunarGeometry(0,.25).eclipse,'partialSolar');
  assert.equal(lunarGeometry(180,0).eclipse,'totalLunar');
  assert.equal(lunarGeometry(180,.8).eclipse,'partialLunar');
  assert.equal(lunarGeometry(180,1.2).eclipse,'penumbral');
  for (const a of [0,180]) assert.equal(lunarGeometry(a,5.1).eclipse,null);
});

test('northern summer receives higher flux even near aphelion, polar day and night stay finite', () => {
  const june=seasonAt(90,23.5), dec=seasonAt(270,23.5);
  near(june.altitude,73.5,1e-10);
  near(dec.altitude,26.5,1e-10);
  near(june.daylight,14.85,.01);
  assert.ok(june.distance>dec.distance && june.intensity>dec.intensity*1.9);
  near(1361/june.distance**2/june.spread,june.intensity,1e-8);
  near(seasonAt(PERIHELION,0).distance,.9833,1e-8);
  near(seasonAt(PERIHELION-180,0).distance,1.0167,1e-8);
  for (const a of [0,90,180,270]) near(seasonAt(a,0).daylight,12,1e-12);
  assert.equal(seasonAt(90,98).daylight,24);
  assert.equal(seasonAt(270,98).daylight,0);
  assert.equal(seasonAt(270,98).intensity,0);
});

test('logarithmic zoom and six light routes use actual light speed', () => {
  assert.equal(scales.length,10);
  for (const m of scales) near(scaleMetres(logScale(m))/m,1,1e-12);
  near(logScale(scales.at(-1)),26.9445,.001);
  const times = [1.28222,499.005,756.023,15000.377,4.24*YEAR,1e5*YEAR];
  for (const [i,d] of routes.entries()) {
    near(lightSeconds(d),times[i],.005);
    const mid=pulseAt(i,i?3:lightSeconds(d)/2);
    near(mid.fraction,.5,1e-10);
    near(mid.elapsed*299792.458/d,.5,1e-10);
    assert.equal(pulseAt(i,8).fraction,1);
  }
  assert.equal(pulseAt(0,1).speed,1);
});
