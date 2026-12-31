// Angles refer to the centres of the spheres. Radii and lengths are enlarged
// for play. Salt is a repeating ionic crystal, never a two-atom molecule.
export const atoms = {
  H:  { name:['氢','Hydrogen'], color:0xfffaf0, ink:'#46372d', radius:.68 },
  O:  { name:['氧','Oxygen'], color:0xb2372a, radius:.97 },
  C:  { name:['碳','Carbon'], color:0x34363a, radius:.90 },
  N:  { name:['氮','Nitrogen'], color:0x365a91, radius:.88 },
  Na: { name:['钠','Sodium'], color:0xb2a3c7, ink:'#30223e', radius:.79 },
  Cl: { name:['氯','Chlorine'], color:0x287354, radius:1 },
};

export const clamp = (x, lo=0, hi=1) => Math.min(hi, Math.max(lo,x));
export const tau = Math.PI*2;
const half = 104.5*Math.PI/360;
export const waterSites = [[0,0,0], ...[-1,1].map(s=>[s*Math.sin(half),-Math.cos(half),0])];
const tetrahedron = [[0,0,0],[1,1,1],[-1,1,-1],[1,-1,-1],[-1,-1,1]];
export const recipes = {
  H2O: { name:['水','Water'], symbols:['O','H','H'], angle:104.5, order:1,
    sites:waterSites.map(([x,y,z])=>[x*2.35,y*2.35+.61,z]) },
  CO2: { name:['二氧化碳','Carbon dioxide'], symbols:['C','O','O'], angle:180, order:2,
    sites:[[0,0,0],[-2.6,0,0],[2.6,0,0]] },
  CH4: { name:['甲烷','Methane'], symbols:['C','H','H','H','H'], angle:109.5, order:1,
    sites:tetrahedron.map(site=>site.map(x=>x*1.32)) },
  NaCl: { name:['食盐','Salt'], symbols:['Na','Cl'], order:0,
    sites:[[-1,0,0],[1,0,0]] },
};

export function crystal() {
  const ions=[];
  for (let x=0;x<4;x++) for (let y=0;y<4;y++) for (let z=0;z<4;z++) {
    const positive=(x+y+z)%2===0;
    ions.push({ site:[x-1.5,y-1.5,z-1.5], symbol:positive?'Na':'Cl', charge:positive?1:-1 });
  }
  return ions;
}

export function formula(symbols) {
  return [...new Set(symbols)].map(s=>{
    const n=symbols.filter(a=>a===s).length;
    return s+(n===1?'':'₀₁₂₃₄₅₆₇₈₉'[n]);
  }).join('');
}

// A child can start with either end of a bond. Match each input to just
// one free socket, including repeated H and O sockets.
export function sockets(recipe, pieces) {
  const slots=recipe.symbols.map(()=>false);
  for (const piece of pieces) {
    const slot=recipe.symbols.findIndex((s,i)=>s===piece && !slots[i]);
    if (slot===-1) return null;
    slots[slot]=true;
  }
  return slots;
}

export function addAtom({target,pieces},symbol) {
  if (!Object.hasOwn(atoms,symbol)) return {target,pieces};
  if (target && pieces.length===recipes[target].symbols.length || pieces.length===5) {
    target=null;
    pieces=[];
  }
  const next=[...pieces,symbol];
  if (target && !sockets(recipes[target],next)) return {target,pieces};
  // Recognise a completed model even during open play.
  target ??= Object.keys(recipes).find(id=>recipes[id].symbols.length===next.length &&
    sockets(recipes[id],next)) ?? null;
  return {target,pieces:next};
}

export function freeModel(pieces) {
  const n=pieces.length;
  let sites=[[0,0,0]];
  if (n===2) sites=[[-1.14,0,0],[1.14,0,0]];
  if (n===3) sites=recipes.H2O.sites;
  if (n===4) sites=[[0,0,0],[0,2.27,0],[-1.96,-1.135,0],[1.96,-1.135,0]];
  if (n===5) sites=recipes.CH4.sites;
  return {symbols:pieces,sites,order:n===2 && pieces.join('')==='NN'?3:1};
}

export const phases = { ice:['固态冰','Ice'], liquid:['液态水','Water'], gas:['气态水蒸气','Steam'] };
export const phase = t=> t<0?'ice':t>100?'gas':'liquid';
export const ceiling = compression=>3.9-1.8*clamp(compression);
export const chamberRadius=1.94;
export const waterBond=.23, hydrogenRadius=.1;
// The simulation tracks oxygen centres. Allow for a hydrogen pointing
// straight at the wall, plus clearance above the base plate.
const margin=waterBond+hydrogenRadius+.025;

// Two sheets of fused hexagons with staggered depth. There are 14 distinct
// vertices in each sheet, since neighbours share an edge.
export function iceSites() {
  const sites=[], edges=[];
  for (const layer of [-1,1]) {
    for (let j=-1;j<=1;j++) {
      const hex=[];
      for (let i=0;i<6;i++) {
        const a=tau*(i+.5)/6;
        const x=.575*(j*Math.sqrt(3)+Math.cos(a))+.11*layer;
        const y=1.04+.575*Math.sin(a)+.09*layer;
        const z=.57*layer;
        let k=sites.findIndex(p=>Math.hypot(p.x-x,p.y-y,p.z-z)<.001);
        if (k<0) k=sites.push({x,y,z})-1;
        hex.push(k);
      }
      hex.forEach((a,i)=>{
        const b=hex[(i+1)%6];
        if (!edges.some(([u,v])=>a===v && b===u)) edges.push([a,b]);
      });
    }
  }
  return {sites,edges};
}
export const ice=iceSites();

export function makeParticles() {
  return ice.sites.map((p,i)=>{
    const a=i*2.4, vy=Math.sin(i*7.13+.4)*.65, r=Math.sqrt(1-vy*vy);
    return {...p, vx:Math.cos(a)*r,vy,vz:Math.sin(a)*r};
  });
}

// Relative pressure for a teaching dial. The phases use separate scales;
// the gas follows absolute temperature / volume. Hits give the needle a kick.
export function pressure(temp,compression) {
  const t=(temp+273.15)/393.15, volume=ceiling(compression)/3.9;
  return ({ice:.13,liquid:.28,gas:.53})[phase(temp)]*t/volume;
}

export function stepParticles(particles,temp,compression,time,dt) {
  const state=phase(temp), gas=state==='gas';
  const top=(gas?ceiling(compression):1.57+temp*.003)-margin;
  const radius=chamberRadius-margin;
  let hits=0;
  particles.forEach((p,i)=>{
    if (state==='ice') {
      const rest=ice.sites[i];
      p.x=rest.x+.018*Math.cos(time*17+i);
      p.y=rest.y+.019*Math.sin(time*19+i);
      p.z=rest.z+.015*Math.sin(time*16+i);
      return;
    }
    // Slow changing currents in the liquid, ballistic motion in the gas.
    if (!gas) {
      const a=dt*1.8*Math.sin(time*2+i), u=p.vx;
      p.vx=u*Math.cos(a)-p.vz*Math.sin(a);
      p.vz=u*Math.sin(a)+p.vz*Math.cos(a);
    }
    const distance=dt*(gas?5.6+(temp-100)*.04:.65+temp*.012);
    p.x+=distance*p.vx;
    p.y+=distance*p.vy*(gas?1:.65);
    p.z+=distance*p.vz;
    if (p.y>top || p.y<margin) {
      p.vy=(p.y>top?-1:1)*Math.abs(p.vy);
      p.y=clamp(p.y,margin,top);
      hits++;
    }
    const r=Math.hypot(p.x,p.z);
    if (r>radius) {
      const x=p.x/r,z=p.z/r;
      const dot=Math.max(0,p.vx*x+p.vz*z);
      p.vx-=2*dot*x;
      p.vz-=2*dot*z;
      p.x=x*radius;
      p.z=z*radius;
      hits++;
    }
  });
  return hits;
}

export const solutions = {
  lemon:   { name:['柠檬汁','Lemon'], ph:2.2, color:0xf21352, tint:0xffc10a },
  vinegar: { name:['白醋','Vinegar'], ph:3, color:0xd72d73, tint:0xe89d51 },
  water:   { name:['纯净水','Water'], ph:7, color:0x673396, tint:0x80c5ea },
  soda:    { name:['小苏打水','Baking soda'], ph:8.5, color:0x038f9f, tint:0x53b3b0 },
  soap:    { name:['肥皂水','Soap'], ph:10.5, color:0x67b92e, tint:0x86ba4c },
};
export function reacts(a,b) {
  return (a==='vinegar' && b==='soda') || (b==='vinegar' && a==='soda');
}

// Selected visible/red-edge features in nm. Close doublets blend on the
// small display. 622 is the centre of the orange CaOH band.
export const salts = {
  Na:{ name:['钠','Sodium'], hue:['金黄色','Gold'], color:0xffb000, lines:[588.995,589.592], label:'589' },
  Cu:{ name:['铜','Copper'], hue:['翠绿色','Emerald'], color:0x00bb73, lines:[510.55,515.32,521.82], label:'510–530' },
  Sr:{ name:['锶','Strontium'], hue:['洋红色','Crimson'], color:0xf51649, lines:[650.4,655.03,661.73,679.11], label:'650–680' },
  K: { name:['钾','Potassium'], hue:['淡紫色','Lilac'], color:0xb473ff, lines:[404.41,404.72,766.49,769.90], label:'404 / 766' },
  Ca:{ name:['钙','Calcium'], hue:['砖红色','Brick red'], color:0xec4911, lines:[622], label:'622', band:true },
};
export const spectrumX = nm=>clamp((nm-380)/400);
