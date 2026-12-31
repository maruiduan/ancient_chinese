import {clamp} from '../chemistry-core.js';

// Vegetable oil floats and mixes very little with water (ACS, lesson 5.7).
// https://www.acs.org/middleschoolchemistry/lessonplans/chapter5/lesson7.html
// Phospholipids can stabilize the interface and inhibit droplet coalescence.
// https://extension.okstate.edu/fact-sheets/food-emulsifiers
// https://smile.oregonstate.edu/sites/smile.oregonstate.edu/files/gibson_m_newsham_p_rheology.pdf
// An illustrated sequence, not a rate law. Age 0 is just after shaking and
// 1 is the end of our observation window. The coated drops can still rise.
export function sample(age, coated) {
  if (age < 0) return {layer:1, drops:[]};
  const t=clamp(age), r=22;
  const drops=[];
  // Follow four drops in the lens. Two successive, pairwise mergers
  // conserve volume (r³), not projected area. They then join the oil layer.
  if (coated || t < .28) {
    const offset=coated ? 40 : 40-18*t/.28;
    for (const row of [-1,1]) for (const side of [-1,1])
      drops.push([side*offset+row*5, row*34-t*8, r]);
  } else if (t < .56) {
    const f=(t-.28)/.28;
    for (const row of [-1,1])
      drops.push([row*5*(1-f),row*(34-6*f)-t*8,r*Math.cbrt(2)]);
  } else if (t < .86) {
    drops.push([0,-t*8-89*((t-.56)/.3)**2,r*Math.cbrt(4)]);
  }
  return {layer:coated ? 0 : clamp((t-.35)/.65),drops};
}
