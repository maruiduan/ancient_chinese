// Ideal, incompressible rubber, equal initial area and temperature. MIT 10.467,
// eq. 4: https://ocw.mit.edu/courses/10-467-polymer-science-laboratory-fall-2005/6591df3ba8911d7991288ba6e03c0fe1_7.pdf
// Compare two illustrative network densities in relative units. This is not
// calibrated to a particular band, and the drawing is not an atomistic model.
export function pull(stretch,dense) {
  return (dense?2:1)*(stretch-1/stretch**2);
}

// The slider stops at twice the initial length. Both samples experience
// the same load when latched, even when switching between them.
export function heldLength(dense) {
  let low=1,high=2;
  const load=pull(high,false);
  for (let i=0;i<24;i++) {
    const mid=(low+high)/2;
    if (pull(mid,dense)<load) low=mid;
    else high=mid;
  }
  return high;
}

// Polymer coils align under tension while backbone bonds hardly stretch.
// MIT 3.014, Fig. 1: https://ocw.mit.edu/courses/3-014-materials-laboratory-fall-2006/2f38f39cbcfa3cb79a08be8565790cb9_a1_rubbrelastcty.pdf
// Model this in projection by preserving the contour length of *each* arc.
// Adjust its bending amplitude, including the backwards turn inside a loop.
const profiles=Array.from({length:15},(_,k)=>Array.from({length:33},(_,i)=>{
  const u=i/32, a=Math.PI*u;
  const curl=.38+.24*Math.cos(5*k);
  const tilt=.33*Math.sin(7*k);
  return [u,curl*Math.sin(2*a),Math.sin(a)**2+tilt*Math.sin(2*a)];
}));

function arc(chain,profile,x,y,dx,dy,side) {
  const span=Math.hypot(dx,dy);
  function trace(scale,save=false) {
    let length=0,lastX=0,lastY=0;
    for (const [u,bend,lift] of profile) {
      const a=u*span+scale*bend, b=side*scale*lift;
      length+=Math.sqrt((a-lastX)**2+(b-lastY)**2);
      lastX=a;
      lastY=b;
      if (save && u>0) chain.push([x+(a*dx-b*dy)/span,y+(a*dy+b*dx)/span]);
    }
    return length;
  }
  let low=0,high=1.4;
  for (let i=0;i<13;i++) {
    const mid=(low+high)/2;
    if (trace(mid)<2.2) low=mid;
    else high=mid;
  }
  trace((low+high)/2,true);
}

// The gold dots mark crosslinks. At unmarked crossings one strand passes
// behind another. The same segments can be tracked between both states.
const heights=[[-1,-.57,-1.02,-.49,-1.03,-.87],[.09,-.57,.5,-.49,.49,.12],[1.04,.88,.5,1.08,.49,.94]];
const turns=[[-1,-1,-1,-1,-1],[1,-1,1,-1,-1],[1,1,1,1,1]];
export function network(stretch,dense) {
  const width=Math.sqrt(stretch);
  const chains=heights.map((row,j)=>{
    const chain=[[-2.5*stretch,row[0]/width]];
    for (let i=0;i<5;i++) {
      arc(chain,profiles[j*5+i],(i-2.5)*stretch,row[i]/width,
        stretch,(row[i+1]-row[i])/width,turns[j][i]);
    }
    return chain;
  });
  return {chains,links:(dense?[1,2,3,4]:[1,4]).map(i=>chains[1][32*i])};
}
