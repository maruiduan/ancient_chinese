// Local coordinates for the painted buildings. The map batches identically
// shaped parts, even when they belong to different islands.
const { PI, cos, sin, SQRT2 } = Math;
const sides = [-1, 1];
const white = 0xfff9e9, sand = 0xf7ca87, gold = 0xffb217, lemon = 0xffe375;
const navy = 0x193956, ocean = 0x2265a3, teal = 0x078480, mint = 0x38c3a6;
const coral = 0xe94028, rust = 0x972b28, oak = 0xb15b27, cocoa = 0x602f26;

function lighthouse({ box, cylinder, sphere }) {
  // The keeper's cottage adjoins the foot of the tower.
  box(sand, -.62,.28,.16, .83,.56,.79);
  for (const s of sides) box(coral, -.62,.68,.16+s*.24, 1.02,.11,.63, s*.57);
  box(navy, -.76,.19,.56, .22,.38,.04);
  box(white, -.8,.79,-.02, .16,.5,.17);
  const x = .22;
  const ring = (color, y, rt, rb, h) => cylinder(color, x,y,0, rt,rb,h, 16);
  ring(navy, .1,.63,.67,.2);
  for (let i = 0; i < 5; i++) ring(i%2 ? coral : white, .37+i*.34, .535-i*.055,.59-i*.055,.34);
  for (const s of sides) box(navy, x+s*.25,1.04,.33, .14,.22,.06, 0,s*.66);
  box(navy, x,.41,.56, .25,.44,.103);
  box(rust, x,.659,.56, .33,.064,.173);
  sphere(gold, x+.076,.406,.623,.031);
  ring(navy, 1.89,.54,.3,.18);
  ring(coral, 1.99,.55,.55,.09);
  ring(lemon, 2.245,.28,.28,.45);
  for (let i=0; i<6; i++) {
    const a = PI*(i+.5)/3;
    cylinder(navy, x+.29*sin(a),2.25,.29*cos(a), .026,.026,.5, 6);
    cylinder(navy, x+.48*sin(a),2.13,.48*cos(a), .021,.021,.2, 6);
    box(navy, x+.42*sin(PI*i/3),2.24,.42*cos(PI*i/3), .5,.035,.035, 0,PI*i/3);
  }
  ring(rust, 2.48,.44,.44,.09);
  ring(coral, 2.66,.08,.47,.3);
  sphere(gold, x,2.86,0,.096);
}

function windmill({ box, cylinder, sphere }) {
  const tower = (color, y, rt, rb, h) => cylinder(color, 0,y,-.12, rt,rb,h);
  tower(oak,.13,.79,.82,.26);
  tower(white,.97,.44,.75,1.5);
  tower(coral,.69,.68,.71,.12);
  tower(navy,1.73,.62,.62,.09);
  tower(ocean,1.96,.32,.63,.39);
  tower(ocean,2.22,.035,.33,.18);
  sphere(gold,0,2.32,-.12,.093);
  box(cocoa, 0,.28,.665, .34,.56,.117);
  sphere(gold, -.107,.286,.727,.037);
  for (const s of sides) box(navy,s*.42,1,.31, .17,.24,.05, 0,s*.72);
  cylinder(oak, 0,1.54,.56, .105,.105,.66, 10,PI/2);
  sphere(coral, 0,1.54,.83, .167);
  sphere(gold, 0,1.54,.974, .072);
}

// The windmill sails rotate around the z axis of the spindle.
export function sails({ box }) {
  for (let i=0; i<4; i++) {
    const a = i*PI/2+.56;
    const vane = (c,r,offset,w,h,z) => box(c, r*cos(a)-offset*sin(a),r*sin(a)+offset*cos(a),z, w,h,.054, 0,0,a);
    vane(white,.79,.123,.85,.31,0);
    vane(gold,1.09,.14,.12,.26,.042);
    vane(oak,.64,0,1.28,.09,.063);
  }
}

function station({ box, cylinder, sphere, beam }) {
  box(coral, 0,.39,-.04, 2.12,.78,1.08);
  for (const s of sides) {
    box(navy, s*.79,.4,.5, .27,.49,.04);
    box(mint, 0,.87,-.04+s*.31, 2.3,.13,.77, s*.39);
    box(white, s*.79,.67,.53, .34,.075,.085);
  }
  box(sand, 0,.88,0, .94,1.76,1.13);
  box(teal, 0,.32,.57, .42,.64,.08);
  box(white, 0,.84,0, 1,.14,1.25);
  box(navy, 0,1.79,0, 1.13,.13,1.32);
  cylinder(teal, 0,2.08,0, .27,.997,.5,4,0,PI/4);
  cylinder(mint, 0,2.43,0, .09,.29,.25,4,0,PI/4);
  sphere(gold, 0,2.62,0, .108);
  const face = (c,z,r) => cylinder(c, 0,1.34,z,r,r,.055,16,PI/2);
  face(navy,.58,.409);
  face(white,.624,.348);
  for (let j=0; j<4; j++) box(oak, .285*sin(j*PI/2),1.34+.285*cos(j*PI/2),.662,.052,.067,.03,0,0,j*PI/2);
  beam(navy, 0,1.34,.69, -.155,1.43,.69, .055);
  beam(navy, 0,1.34,.69, .132,1.55,.69, .055);
  sphere(coral, 0,1.34,.705,.054);
}

function castle({ box, cylinder, sphere }) {
  const plum = 0x542896, lilac = 0x9951d6;
  box(sand, 0,.42,0, 1.7,.84,1.08);
  box(plum, 0,.36,.565,.48,.72,.07);
  cylinder(plum, 0,.72,.565,.24,.24,.07, 12,PI/2);
  box(white, 0,1.04,-.1, .97,.42,.8);
  for (const s of sides) {
    box(white,s*.405,1.3,-.1,.16,.22,.85);
    box(white,s*.405,.55,.57,.15,1.1,.22);
  }
  const turret = (x,z,y,r,h) => {
    cylinder(white,x,y/2,z,r,r*1.08,y);
    cylinder(sand,x,y-.33,z,r*1.14,r,.135);
    box(plum, x,y-.2,z+r,.105,.18,.05);
    cylinder(plum,x,y,z,r*1.39,r*1.4,.1);
    cylinder(lilac,x,y+h*.31,z,r*.41,r*1.44,h*.56);
    cylinder(plum,x,y+h*.77,z,0,r*.42,h*.46);
    sphere(gold,x,y+h,z,.083);
  };
  turret(0,-.27,1.82,.414,1);
  for (const s of sides) {
    turret(s*.79,.3,1.3,.295,.74);
    box(plum,s*.79,.657,.608,.109,.227,.029);
  }
  // A raised five-point star over the arch.
  cylinder(gold, 0,1.31,.49,.159,.159,.1,10,PI/2);
  for (let i=0; i<5; i++) {
    const a = 2*PI*i/5;
    cylinder(gold, -.195*sin(a),1.31+.195*cos(a),.49,0,.101,.194,6,0,0,a);
  }
}

function tallShip({ box, cylinder, sphere, beam }) {
  // A planked hull and two cloth sails, each curved towards the viewer.
  const hull = (color,y,w,h,d) => sphere(color, 0,y,0, w,h,d);
  hull(cocoa,.3,1.12,.36,.5);
  hull(oak,.43,1.16,.27,.53);
  hull(sand,.531,1.188,.182,.55);
  hull(ocean,.592,1.2,.143,.56);
  hull(oak,.67,1.138,.118,.53);
  for (const x of [-.74,-.37,0,.37,.74]) sphere(gold,x,.4,.53*Math.sqrt(1-x*x/1.34),.066);
  beam(cocoa, .6,.52,0, 1.34,1,0, .087);
  function mast(x,y,w,h,cloth) {
    cylinder(cocoa, x,y/2+.29,0, .036,.065,y-.4, 8);
    box(oak,x,y-.25,.025, w+.16,.07,.074);
    for (let j=0; j<7; j++) {
      const a = (j-3)*.226;
      box(cloth, x,y-.25-h*(.5-.65*sin(a)),.042+h*(.65*cos(a)-.43),
        w*(1-.17*a),h*.149,.073, -a);
    }
    box(coral,x-.16,y-.004,0, .35,.16,.065, 0,0,.1);
    sphere(gold,x,y+.087,0,.057);
  }
  mast(-.494,2.438,.92,1.31,white);
  cylinder(gold,-.49,1.57,.35,.204,.204,.061,12,PI/2);
  mast(.445,2.03,.81,.94,lemon);
}

function pagoda({ box, cylinder, sphere, beam }) {
  box(white, 0,.103,0, 1.62,.206,1.62);
  for (let level=0; level<3; level++) {
    const y = .744+level*.65, r = .88-.137*level;
    box(rust, 0,y-.28,0, 1.34*r,.634,1.34*r);
    for (const s of sides) {
      box(lemon, s*.31*r,y-.24,.67*r, .38*r,.35,.042);
      for (const t of sides) {
        const x = s*r, z = t*r;
        cylinder(coral,x*.68,y-.25,z*.68,.072,.086,.5,8);
        beam(teal, x*.66,y+.13,z*.66, x*1.02,y+.083,z*1.02, .104);
        sphere(gold,x*1.02,y+.13,z*1.02,.059);
      }
    }
    box(gold,0,y-.034,0,2*r,.085,2*r);
    cylinder(navy,0,y+.148,0,level===2?.08:r*.59,r*SQRT2,.313,4,0,PI/4);
  }
  box(rust,0,.447,.606,.25,.479,.136);
  box(sand,0,.118,.802,.584,.084,.252);
  cylinder(gold, 0,2.56,0, .014,.11,.46,8);
  sphere(lemon, 0,2.566,0,.091);
}

function observatory({ box, cylinder, sphere }) {
  const ring = (c,y,r,h) => cylinder(c, 0,y,0,r,r,h,16);
  ring(navy,.12,.927,.24);
  ring(sand,.66,.829,.852);
  ring(white,.36,.864,.122);
  for (let i=0; i<12; i++) {
    const a = i*PI/6;
    box(navy, .82*sin(a),.731,.82*cos(a), .217,.403,.052, 0,a);
  }
  ring(navy,1.13,.931,.15);
  sphere(teal, 0,1.21,0, .908,.933,.908);
  ring(gold,1.235,.941,.117);
  // The cylindrical telescope points up and out from the dome.
  const a = .775, b = -.549;
  const barrel = (color,d,r,h) =>
    cylinder(color, -d*sin(b),1.28+d*cos(a)*cos(b),d*sin(a)*cos(b), r,r,h, 16,a,0,b);
  barrel(navy,.842,.394,.285);
  barrel(gold,1.23,.329,.706);
  barrel(oak,1.222,.351,.105);
  barrel(navy,1.598,.381,.218);
  barrel(ocean,1.716,.292,.041);
  barrel(0x81e9fc,1.743,.162,.039);
  cylinder(gold,-.42,1.977,-.1,.031,.037,.726);
  sphere(gold,-.42,2.346,-.1,.126);
}

function gables({ box, cylinder }) {
  for (const i of [-1,1,0]) {
    const c = [teal,coral,0xffa31e][i+1];
    const x = i*.77, h = [1.2,1.83,1.49][i+1], z = i ? .45 : .665;
    box(c,x,h/2,z-.523,.733,h,1.046);
    box(white,x,h,z-.534,.771,.074,1.127);
    for (let j=0; j<3; j++) {
      box(navy,x,h+.071+j*.15,z-.55,.7-j*.216,.154,.98);
      box(c,x,h+.071+j*.15,z,.695-j*.217,.177,.138);
      box(white,x,h+.154+j*.15,z,.711-j*.217,.063,.176);
    }
    box(navy,x,.291,z,.31,.582,.073);
    for (const s of sides) {
      box(white,x+s*.168,h-.274,z, .236,.352,.083);
      box(ocean,x+s*.168,h-.274,z+.041,.15,.255,.041);
    }
    cylinder(lemon, x,h+.179,z+.074,.097,.097,.057,10,PI/2);
    if (i===0) {
      box(white,x,1.01,z, .58,.19,.087);
      for (let j=-2; j<3; j++) box(j%2?mint:white, x+j*.153,.758,z+.131,.154,.13,.39,.366);
    } else box(white,x,.604,z, .542,.096,.213);
  }
}

function bigTop({ box, cylinder, sphere }) {
  const segments = 16, radius = .98;
  for (let i=0; i<segments; i++) {
    const a = i*2*PI/segments;
    const x = radius*sin(a), z = radius*cos(a);
    box(i%2 ? white : coral,x,.514,z,.414,1.015,.095,0,a);
    sphere(i%2 ? gold : lemon, 1.057*x,.962,1.057*z,.218,.161,.106,0,a);
  }
  box(navy,0,.392,.997,.465,.787,.154);
  cylinder(navy,0,.767,.997,.232,.232,.154,12,PI/2);
  cylinder(coral,0,1.189,0,.664,1.2,.304,16);
  cylinder(white,0,1.472,0,.352,.669,.264,16);
  cylinder(coral,0,1.801,0,.074,.36,.4,16);
  cylinder(gold,0,2.22,0,.036,.052,.563,8);
  box(ocean,.323,2.32,0,.65,.297,.075,0,0,.094);
  sphere(gold,0,2.52,0,.081);
}

function treasury({ box, cylinder, sphere }) {
  box(cocoa,0,.463,0, 2,.844,1.236);
  for (let i=0; i<3; i++) box(oak,0,.214+i*.233,0, 2.023,.213,1.257);
  for (const y of [.115,.837]) box(gold,0,y,0, 2.12,.173,1.32);
  // The open lid has a curved top edge with a brass rim and red lining.
  box(oak,0,1.316,-.706, 2.022,1.131,.168, -.264);
  box(rust,0,1.364,-.627, 1.91,1.035,.074, -.264);
  box(gold,0,1.9,-.852,2.107,.147,.21, -.264);
  for (const s of sides) {
    box(gold,s*.946,.458,0,.175,.783,1.353);
    box(gold,s*.956,1.347,-.7,.16,1.146,.258,-.264);
    sphere(lemon,s*.946,.469,.68,.062);
  }
  box(lemon,0,.71,.701,.49,.49,.126);
  cylinder(cocoa,0,.772,.77,.086,.086,.037,10,PI/2);
  box(cocoa,0,.682,.77,.091,.172,.041);
  sphere(gold,0,.875,0, 1,.355,.6);
  for (let i=0; i<12; i++) {
    const a = i*PI/6;
    cylinder(lemon,.813*sin(a),1.065,.424*cos(a),.137,.137,.079,10,.67*sin(a*3),0,-.52*cos(a*4));
  }
  for (const i of [-1,0,1]) {
    const x = i*.51, y = i ? 1.235 : 1.448;
    cylinder([mint,0x51c9ff,0xff476c][i+1],x,y,0,.139,.309,.205,6,0,0,-i*.33);
    cylinder([teal,ocean,coral][i+1],x-.053*i,y-.19,0,.305,.058,.243,6,0,0,-i*.33);
  }
}

const buildings = [lighthouse, windmill, station, castle, tallShip, pagoda, observatory, gables, bigTop, treasury];
export function landmark(index, parts) {
  buildings[index](parts);
}
