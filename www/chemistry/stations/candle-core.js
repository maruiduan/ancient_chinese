// Dry air is about 21% oxygen by volume. Around 14% is an *example*
// extinction point, not a universal limit or a way to measure oxygen.
// https://www.nesdis.noaa.gov/news/peeling-back-the-layers-of-the-atmosphere
// https://edu.rsc.org/in-search-of-more-solutions/the-candle-in-the-bell-jar/605.article
// https://pubs.acs.org/doi/10.1021/ed076p914 (local depletion and CO₂ buildup)
export const fresh = 21, limit = 14;

// Use the profile of each bell to compare air volumes (frusta, less a
// cylindrical candle). The same wax, wick and starting air in both.
// https://www.rigb.org/learning/activities-and-resources/candle-chemistry
export const waxRadius = .46, waxHeight = 1.39;
function bell(radius, height) {
  const profile = [[radius+.09, .04], [radius+.09, .11], [radius, .18],
    [radius, .36], [radius, height*.48], [radius, height-.68]];
  for (let i=1; i<=10; i++) {
    const a = Math.PI*i/20;
    profile.push([radius*Math.cos(a), height-.68+.68*Math.sin(a)]);
  }
  let volume = -(waxRadius**2) * waxHeight;
  for (let i=1; i<profile.length; i++) {
    const [a,y] = profile[i-1], [b,z] = profile[i];
    volume += (a*a+a*b+b*b)*(z-y)/3;
  }
  return {radius, height, profile, air:Math.PI*volume};
}
export const jars = {small:bell(1.02, 2.99), large:bell(1.44, 3.67)};

export function newCandle(covered=false) {
  return {covered, oxygen:fresh, lit:true};
}

// Time is compressed. Compare equal nominal consumption rates in well-
// mixed jars, with ventilation when lifted. Ignore convection and the
// small amount of wax lost during this brief trial.
export function advance(candle, jar, dt, sealed) {
  if (!sealed) {
    candle.oxygen = Math.min(fresh, candle.oxygen+dt*6);
  } else if (candle.lit) {
    const consumed = (fresh-limit)*dt/2.25 * jars.small.air/jar.air;
    candle.oxygen = Math.max(limit, candle.oxygen-consumed);
    if (candle.oxygen<=limit) candle.lit = false;
  }
}
