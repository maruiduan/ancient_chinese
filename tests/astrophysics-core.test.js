import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AU, DAY, YEAR, EARTH_MU, EARTH_RADIUS, LAUNCH_RADIUS, SUN_MU, MARS_AU, MARS_SOI,
  DEG, SYNODIC_DAYS, gravityStep, orbitalEnergy, cannonOrbit, samplePath, sweptArea,
  circularSpeed, escapeSpeed, hohmann, phaseAfter, marsTransfer, starAt, remnant,
  lifetime, luminosity, blackbody, lightRay, clockRate, B_CRIT, schwarzschild,
  lunarGeometry, seasonAt, PERIHELION, scales, logScale, scaleMetres, routes, pulseAt, lightSeconds,
  rocketFlight, rocketPresets, rocketOrbit, giantAt, giants, assistFlight, HOST_RADIUS, transitAt, transitPeriod,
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

test('rocket consumes propellant at thrust/exhaust speed and conserves velocity through dry-mass drops', () => {
  const flight = rocketFlight(rocketPresets.escape);
  const { path,separations,burnout } = flight;
  assert.deepEqual(path[0].state,[0,EARTH_RADIUS,0,0]);
  near(path[0].mass,6000+27000+5800+1500+.79*400000,1e-8);
  near(path[0].mass-path[1].mass,6400/3.12,1e-8);
  near(path[1].state[3],3.12*Math.log(path[0].mass/path[1].mass)-EARTH_MU/EARTH_RADIUS**2,1e-7);
  assert.equal(separations.length,3);
  for (const [i,event] of separations.entries()) {
    const after = path.find(p=>p.time===event.time);
    assert.equal(after.stage,i+1);
    near(event.mass-after.mass,event.dry,1e-6);
    assert.deepEqual(after.state,event.state);
  }
  near(path[burnout].mass,6000,1e-6);
  assert.ok(path[35].angle > path[20].angle);
  assert.ok(path[burnout-1].angle > 85*DEG);
});

test('rocket presets reach their outcomes by energy and perigee, including an unpowered orbit', () => {
  for (const [kind,config] of Object.entries(rocketPresets)) {
    const {path,burnout,energy,perigee} = rocketFlight(config);
    const cutoff = path[burnout].state, end = path.at(-1).state;
    assert.equal(rocketOrbit(cutoff).kind,kind);
    near(orbitalEnergy(end),energy,1e-6);
    if (kind==='orbit') {
      near(Math.hypot(...cutoff.slice(2)),7.9,.02);
      assert.ok(energy<0 && perigee>EARTH_RADIUS+200);
      end.forEach((n,i)=>near(n,cutoff[i],.001));
    } else if (kind==='escape') {
      near(Math.hypot(...cutoff.slice(2)),11.2,.02);
      assert.ok(energy>0 && Math.hypot(end[0],end[1])>=5*EARTH_RADIUS);
    } else {
      assert.ok(energy<0 && perigee<EARTH_RADIUS);
      near(Math.hypot(end[0],end[1]),EARTH_RADIUS,1e-7);
    }
  }
});

test('fuel, steering and losing a stage change the flight even at the same launch site', () => {
  for (const settings of [{stages:1},{pitch:0},{fuel:40}])
    assert.equal(rocketFlight({...rocketPresets.orbit,...settings}).kind,'fall');
  const r = EARTH_RADIUS+350;
  assert.equal(rocketOrbit([0,r,0,circularSpeed(r)]).kind,'fall');
  assert.equal(rocketOrbit([0,r,circularSpeed(r),0]).kind,'orbit');
  assert.equal(rocketOrbit([0,r,0,escapeSpeed(r)+.01]).kind,'escape');
});

test('powered impacts end on the attached stage without a final separation or coast', () => {
  for (const [fuel,released] of [[100,0],[92,1]]) {
    const {kind,path,burnout,separations} = rocketFlight({stages:3,fuel,pitch:18});
    const impact = path.at(-1);
    assert.equal(kind,'fall');
    near(Math.hypot(...impact.state.slice(0,2)),EARTH_RADIUS,1e-7);
    assert.equal(burnout,path.length-1);
    assert.equal(separations.length,released);
    assert.equal(impact.stage,released);
    assert.equal(impact.stage,path.at(-2).stage);
    near(impact.angle,path.at(-2).angle,DEG);
  }
});

test('giants follow circular solar orbits and flyby energy is nearly invariant in the planet frame', () => {
  for (const [target,boost,brake] of [['jupiter',10,36],['saturn',5,20]]) {
    const { mu,orbit,radius } = giants[target];
    const [x,y,vx,vy] = giantAt(target,DAY*30);
    near(Math.hypot(x,y),orbit,1e-5);
    near(Math.hypot(vx,vy),circularSpeed(orbit,SUN_MU),1e-9);
    near(x*vx+y*vy,0,.00001);
    for (const angle of [boost,brake]) {
      const {path,closest,encounter,impact,deltaV} = assistFlight({target,angle,speed:21});
      assert.ok(!impact && closest>radius && closest<600000);
      assert.ok(path.at(-1).planet[1]>path[0].planet[1]+1e6);
      const [px,py,pvx,pvy] = encounter.planet;
      const side = (encounter.x-px)*pvx+(encounter.y-py)*pvy;
      assert.ok(angle===boost ? side<0 && deltaV>5 : side>0 && deltaV < -6);
      near(deltaV,path.at(-1).speed-path[0].speed,1e-10);
      const relative = p=>orbitalEnergy([p.x-p.planet[0],p.y-p.planet[1],p.vx-p.planet[2],p.vy-p.planet[3]],mu);
      near(relative(path.at(-1)),relative(path[0]),.01);
      near(relative(encounter),relative(path[0]),.01);
    }
  }
});

test('free aim can hit Jupiter, miss widely, or make a second encounter with Saturn', () => {
  const hit = assistFlight({target:'jupiter',speed:21,angle:22});
  assert.ok(hit.impact && hit.closest<=giants.jupiter.radius);
  const miss = assistFlight({target:'jupiter',speed:12,angle:-25});
  assert.ok(!miss.impact && miss.closest>2e6);
  const tour = assistFlight({target:'both',speed:21,angle:10});
  assert.ok(tour.closest<600000 && !tour.impact);
  const outer = tour.path.reduce((a,b)=>a.outer<b.outer?a:b);
  assert.ok(outer.outer<350000 && outer.outer>giants.saturn.radius);
  assert.ok(outer.time>300*DAY && outer.time<YEAR);
  assert.equal(tour.encounter.distance,Math.min(...tour.path.map(p=>p.distance)));
  assert.ok(tour.encounter.time < outer.time && tour.encounter.distance > outer.outer);
  assert.equal(tour.closest,outer.outer);
  assert.ok(tour.deltaV>6);
});

test('a Saturn impact counts as the closest pass after clearing Jupiter', () => {
  const {path,encounter,impact,closest} = assistFlight({target:'both',speed:12.5,angle:19.5});
  assert.ok(encounter.distance>giants.jupiter.radius && encounter.time<path.at(-1).time);
  assert.ok(impact && closest<=giants.saturn.radius);
  assert.equal(closest,path.at(-1).outer);
});

test('transit depth follows projected area, with one foreground passage per Kepler period', () => {
  near(transitPeriod(8)/transitPeriod(4),Math.sqrt(8),1e-12);
  near(transitPeriod(5)/3600,12.43,.01);
  for (const radius of [1,3.9,11.2,15]) {
    const front = transitAt(0,radius,5,0), back = transitAt(Math.PI,radius,5,0);
    near(front.depth,(radius*EARTH_RADIUS/HOST_RADIUS)**2,1e-12);
    near(front.flux+front.depth,1,1e-12);
    assert.equal(back.flux,1);
    assert.equal(transitAt(Math.PI/2,radius,5,0).flux,1);
    near(transitAt(2*Math.PI,radius,5,0).flux,front.flux,1e-12);
    assert.ok(front.z>0 && back.z<0);
  }
});

test('partial overlap is continuous at both contacts and tilted misses stay flat', () => {
  const k = transitAt(0,11.2,5,0).k;
  const dip = b=>transitAt(0,11.2,5,Math.asin(b/5)/DEG).depth;
  near(dip(1-k+1e-6),k*k,1e-8);
  near(dip(1+k-1e-6),0,1e-8);
  assert.ok(dip(1)>0 && dip(1)<k*k/2);
  for (let i=1;i<20;i++) assert.ok(dip(1-k+i*k/10)<dip(1-k+(i-1)*k/10));
  for (let i=0;i<=360;i++) {
    const p = transitAt(i*DEG,11.2,5,24);
    assert.equal(p.flux,1);
    near(Math.hypot(p.x,p.y,p.z),5,1e-12);
  }
  assert.ok(transitAt(0,1,4,12).depth>0);
  assert.equal(transitAt(0,1,7,12).depth,0);
});
