// Black, water-soluble markers can hide different mixtures of dyes.
// https://www.acs.org/education/activities/mystery-markers.html
// https://edu.rsc.org/mixtures-and-separation/paper-chromatography-practical-videos-14-16-years/4018537.article
// Illustrative puzzles. Colors and Rf (dye distance / front distance from
// the pencil line) are chosen for legibility, not measurements of real pens.
const profiles={
  A:[[.16,'#008ba8'],[.42,'#7539ac'],[.73,'#eb5820']],
  B:[[.24,'#155cc9'],[.53,'#cd1868'],[.86,'#eda500']],
  C:[[.16,'#008ba8'],[.36,'#168367'],[.61,'#e34023'],[.82,'#783cac']],
};
export const pens=Object.keys(profiles);
const clamp=x=>Math.max(0,Math.min(x,1));

// Short-time Lucas–Washburn approximation (ignore gravity and evaporation).
// https://pmc.ncbi.nlm.nih.gov/articles/PMC6721703/
// Height zero is the starting line. The water level is below it by "gap".
export function frontAt(time,gap) {
  return Math.sqrt(clamp(time))*(1+gap)-gap;
}
export function timeAt(front,gap) {
  return clamp((front+gap)/(1+gap))**2;
}
export function bands(pen,front) {
  return profiles[pen].map(([rf,color])=>({distance:rf*clamp(front),color}));
}
