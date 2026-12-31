import { clamp } from '../chemistry-core.js';

// Merck LabTools, "Solubility of selected inorganic compounds in water",
// NaCl at 20 °C: 35.9 g per 100 g H₂O. Round to 36 g for the child's scale.
// https://owd.tcnj.edu/~hunt/www/Lab%20Tools%20-%20Merck.pdf
// Each spoon and change in water mass is a choice of step, not measured data.
export const spoon = 9, portion = 25;
export const minWater = 50, maxWater = 150, maxSalt = 54;

export function brine(water, salt) {
  const capacity = water * 36 / 100;
  const dissolved = Math.min(capacity, salt);
  return {
    water, salt, dissolved, excess: salt - dissolved,
    saturated: salt >= capacity,
    // Mass fraction of the liquid only. Crystals are outside the solution.
    percent: 100 * dissolved / (water + dissolved),
  };
}

export function changeSample({water, salt}, action, steps = 1) {
  if (action === 'salt') salt = Math.min(maxSalt, salt + spoon);
  if (action === 'water' || action === 'evaporate')
    water = clamp(water + (action === 'water' ? 1 : -1) * portion * steps, minWater, maxWater);
  return brine(water, salt);
}
