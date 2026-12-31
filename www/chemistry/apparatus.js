import { tau } from './chemistry-core.js';
import { T, group, glass, flat, ball, drum, ring, tube, lathe, glow, brass, gold, bronze, steel, jade } from './model.js';

// Rolled lip, thick bottom, silhouette and long window reflections. Use
// alpha surfaces so moving particles remain visible through nested vessels.
export function vessel(g,profile) {
  const [r0,y0]=profile[0], [r1,y1]=profile.at(-1);
  const shell=lathe(g,glass,profile);
  shell.renderOrder=2;
  for (const [r,y] of [[r0,y0],[r1,y1]]) {
    ring(g,{...glass,color:0x5d8e94,opacity:.62},[0,y,0],r,r0*.029).renderOrder=3;
    ring(g,flat(0xfffdf2,.93),[0,y+.023*r0,0],r+.008*r0,.013*r0).renderOrder=4;
  }
  for (const sign of [-1,1]) {
    const edge=profile.map(([r,y])=>[sign*r,y,0]);
    tube(g,flat(0x487478,.6),edge,.012*r0).renderOrder=3;
    for (const k of [.76,.91]) {
      const line=profile.map(([r,y])=>[sign*k*r,y,Math.sqrt(1-k*k)*r]);
      const strip=tube(g,flat(0xffffff,k===.91?.76:sign<0?.61:.32),line,r0*(k===.91?.014:.028));
      strip.renderOrder=4;
      strip.userData.layer=r0;
    }
  }
}
export function graduations(g,r,y,step,n) {
  for (let i=0;i<n;i++) {
    const line=drum(g,flat(0xfffdf1,.92),[r*.43,y+i*step,r*.91],.013,i%2===0?.29:.15);
    line.rotation.z=Math.PI/2;
    line.renderOrder=5;
    line.userData.rod=true;
  }
}

// Three turned, translucent skins sway independently around the blue core.
export function plume(g,p,size) {
  const fire=group(g,p);
  fire.scale.setScalar(size);
  const aura=glow(fire,[0,1.18,-.45],2.9,3.9,0xffc32b,.4);
  const layers=[
    [[.17,0],[.38,.32],[.5,.86],[.46,1.22],[.29,1.8],[.19,2.08],[.09,2.38],[0,2.73]],
    [[.14,0],[.32,.35],[.36,.8],[.27,1.11],[.16,1.59],[.06,1.8],[0,2.08]],
    [[.17,0],[.23,.35],[.175,.7],[0,1.25]],
  ].map((knots,i)=>{
    const curve=new T.SplineCurve(knots.map(p=>new T.Vector2(...p)));
    const profile=curve.getPoints(32).map(v=>v.toArray());
    const skin=lathe(fire,flat(0x3997ff,[.93,.89,.96][i]),profile);
    skin.userData.flame=true;
    skin.renderOrder=i+4;
    const positions=skin.geometry.attributes.position;
    const rgba=[];
    for (let j=0;j<positions.count;j++) {
      const x=positions.getX(j), z=positions.getZ(j);
      const depth=Math.abs(z)/Math.max(.01,Math.hypot(x,z));
      rgba.push(1,1,1,.08+.92*depth);
    }
    skin.geometry.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    skin.material.vertexColors=true;
    return {skin,positions,original:positions.array.slice()};
  });
  const sparks=Array.from({length:18},(_,i)=>{
    const spark=ball(fire,flat(0xffffff,.8),[0,0,0],.02,.055,.02);
    spark.renderOrder=8;
    return spark;
  });
  function tint(color) {
    aura.material.color.setHex(color);
    layers[0].skin.material.color.setHex(color);
    layers[1].skin.material.color.setHex(color).lerp(new T.Color(0xfff7c6),.46);
    layers[2].skin.material.color.setHex(0x47cfff);
    for (const s of sparks) s.material.color.setHex(color);
  }
  function update(time) {
    layers.forEach(({skin,positions,original},i)=>{
      const wave=Math.sin(time*9+i)+.38*Math.sin(time*17+i);
      skin.scale.y=1+wave*.052;
      skin.rotation.z=.05*wave;
      skin.scale.x=1+.075*Math.sin(time*16+i);
      for (let j=0;j<positions.count;j++) {
        const y=original[3*j+1];
        positions.setX(j,original[3*j]+.046*y*Math.sin(4*y-time*8+i));
      }
      positions.needsUpdate=true;
    });
    sparks.forEach((s,i)=>{
      const u=(time*(.45+.057*(i%7))+i*.37)%1;
      const a=i*2.4+Math.sin(time*4+i)*.34;
      const r=.34+.3*u+.12*Math.cos(i);
      s.position.set(r*Math.cos(a),.48+2.72*u,r*Math.sin(a));
      s.material.opacity=.93*Math.sin(u*Math.PI);
    });
  }
  return {fire,tint,update};
}

export function burner(g) {
  drum(g,bronze,[0,.09,0],.8,.18,.87);
  drum(g,jade,[0,.22,0],.55,.18,.77);
  ring(g,gold,[0,.16,0],.73,.034);
  drum(g,brass,[0,.55,0],.39,.58,.45);
  for (let i=0;i<14;i++) {
    const a=tau*i/14;
    ball(g,0x40291a,[.415*Math.cos(a),.56,.415*Math.sin(a)],.055,.145,.055);
  }
  drum(g,steel,[0,1.33,0],.265,1.07);
  for (const y of [.37,.81,.91,1.8]) ring(g,gold,[0,y,0],y<.9?.423:.28,.041);
  drum(g,brass,[0,1.93,0],.346,.21,.31);
  ring(g,bronze,[0,2.04,0],.31,.038);
  drum(g,0x261815,[0,2.04,0],.28,.04);
  const valve=group(g,[.42,.49,.1]);
  valve.rotation.z=-Math.PI/2;
  drum(valve,brass,[0,.25,0],.11,.59);
  drum(valve,jade,[0,.52,0],.21,.23);
  for (let j=0;j<6;j++) ring(valve,brass,[0,.42+.04*j,0],.2,.012);
  return plume(g,[0,2.05,0],1);
}
