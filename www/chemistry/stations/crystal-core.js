// Potassium alum KAl(SO₄)₂·12H₂O can grow clear octahedra on slow evaporation.
// https://www.buffalo.edu/news/releases/2014/10/030.html
// https://www.iucr.org/what-we-do/education/pamphlets/crystals-handbook-school-teachers
// Ideal constant-temperature model with one surviving seed. At saturation,
// loss of a given amount of water deposits a proportional mass of solid.
// The fixed water of crystallization is included in each unit of solid.
// Model units only: keep 1 part as seed, transfer up to 26 more parts.
export function alumGrowth(evaporated) {
  const fraction=Math.max(0,Math.min(1,evaporated));
  const solid=1+26*fraction;
  return {solid, dissolved:54-26*fraction, radius:Math.cbrt(solid/27)};
}

// Each face joins one vertex from each opposite pair on the x, y, z axes.
// Wind every triangle so that its normal points away from the origin.
export const alumFaces=[];
for (const y of [1,-1]) for (const x of [1,-1]) for (const z of [1,-1]) {
  const a=[x,0,0], b=[0,0,z], top=[0,y,0];
  alumFaces.push(x*y*z>0?[top,b,a]:[top,a,b]);
}
