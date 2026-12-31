// USGS Water Science School, recharge through unsaturated sediment and
// local drawdown followed by recovery when pumping stops:
// https://www.usgs.gov/water-science-school/science/infiltration-and-water-cycle
// https://www.usgs.gov/water-science-school/science/aquifers-and-groundwater
// https://www.usgs.gov/water-science-school/science/groundwater-wells
// https://pubs.usgs.gov/circ/circ1186/html/gen_facts.html
//
// A teaching section through permeable gravel. Height in model coordinates
// (one unit = two metres). Rates are chosen for play, not field measurements.
export const wellX=2, cloudX=-2.4, ground=3, initialRain=.36;
const dx=.2, n=51, well=(wellX+5)/dx;
const recharge=Float64Array.from({length:n},(_,i)=>
  .4*Math.max(0,1-((i*dx-5-cloudX)/1.7)**2));

export function aquifer() {
  let h=new Float64Array(n).fill(1.7), next=new Float64Array(n);
  let soaking=initialRain, change=0;
  function advance(dt,rain,pumping,intake) {
    // Linearised lateral flow, closed sides. Use short explicit steps
    // to keep diffusivity * step / dx² <= .35 even on slow devices.
    if (dt<=0) return pumping && h[well]>intake;
    const count=Math.ceil(dt/.01), step=dt/count;
    for (let k=0;k<count;k++) {
      soaking+=(rain-soaking)*(1-Math.exp(-step));
      change=0;
      for (let i=0;i<n;i++) {
        const left=h[i-1]??h[i], right=h[i+1]??h[i];
        const flow=1.4*(left+right-2*h[i])/(dx*dx);
        // Slow natural discharge, with any excess above the top of
        // this gravel layer draining away out of the section.
        const loss=.055*Math.max(0,h[i]-1.1);
        const gain=flow+soaking*recharge[i]-loss;
        next[i]=Math.min(2.3,h[i]+step*gain);
        if (i===well && pumping) {
          if (h[i]>intake) next[i]-=Math.min(.67*step/dx,Math.max(0,next[i]-intake));
          if (h[i]<=intake || next[i]<=intake) pumping=false;
        }
        change=Math.max(change,Math.abs(next[i]-h[i])/step);
      }
      [h,next]=[next,h];
    }
    return pumping;
  }
  // Start with the water table already equilibrated under light rain.
  advance(80,initialRain,false,0);
  return {
    advance,
    settled:rain=>Math.abs(rain-soaking)<.002 && change<.0005,
    get soaking() { return soaking; },
    level(x=wellX) {
      const u=Math.max(0,Math.min(n-1,(x+5)/dx)), i=Math.min(Math.floor(u),n-2);
      return h[i]+(h[i+1]-h[i])*(u-i);
    },
  };
}
