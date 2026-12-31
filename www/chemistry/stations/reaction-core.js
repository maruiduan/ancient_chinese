import {clamp, waterSites} from '../chemistry-core.js';

// Net equation 2 H₂ + O₂ → 2 H₂O. We count whole sets of model pieces.
// https://www.acs.org/content/dam/acsorg/education/resources/highschool/chemmatters/articlesbytopic/equilibrium/chemmatters-sept2005-equilibrium.pdf
// Gas-phase equilibrium distances (Å), with the hall's 104.5° water angle.
// https://cccbdb.nist.gov/exp2x.asp?casno=1333740  (H₂)
// https://cccbdb.nist.gov/exp2x.asp?casno=7782447  (O₂)
// https://cccbdb.nist.gov/exp2x.asp?casno=7732185  (H₂O)
const lengths={H:.7414,O:1.2075,OH:.9578};

export function products(h2,o2) {
  const sets=Math.min(Math.floor(h2/2),o2);
  return {sets,water:2*sets,h2:h2-2*sets,o2:o2-sets};
}

// Each frame retains the same atom indices. A bond fades before the pieces
// move, and the new bonds appear as they land. This is a way to follow the
// atoms between endpoints, not a simulation of a molecular reaction path.
export function rearrange(h2,o2,progress,swirl) {
  const atoms=[],bonds=[],left=products(h2,o2);
  const u=clamp((progress-.14)/.72);
  const k=u*u*(3-2*u);
  const old=clamp(1-progress/.22),fresh=clamp((progress-.78)/.22);

  function pair(symbol,group,x,y,angle,opacity=1) {
    const first=atoms.length,r=lengths[symbol]/2;
    for (const sign of [-1,1]) {
      atoms.push({symbol,group,x:x+sign*r*Math.cos(angle),y:y+sign*r*Math.sin(angle)});
    }
    bonds.push({a:first,b:first+1,order:symbol==='H'?1:2,opacity});
    return first;
  }
  function slide(index,x,y) {
    const p=atoms[index];
    p.x+=(x-p.x)*k;
    p.y+=(y-p.y)*k;
  }
  for (let row=0;row<left.sets;row++) {
    const s=row?-swirl:swirl;
    const oxygen=pair('O',row,0,0,-.28*s,old);
    for (const sign of [-1,1]) {
      const o=oxygen+(sign+1)/2,x=sign*.96;
      const h=pair('H',row,sign*1.79,sign*.46*s,Math.PI/2+.54*s,old);
      slide(o,x,0);
      // Turn the two waters to face outward, mirroring one about the y axis.
      for (let j=0;j<2;j++) {
        const [dy,dx]=waterSites[j+1];
        slide(h+j,x-sign*dx*lengths.OH,dy*lengths.OH);
        bonds.push({a:o,b:h+j,order:1,opacity:fresh});
      }
    }
  }
  const count=left.h2+left.o2;
  for (let j=0;j<count;j++) {
    pair(j<left.h2?'H':'O',left.sets,(j-(count-1)/2)*2.08,0,(j?-.44:.44)*swirl);
  }
  return {atoms,bonds};
}
