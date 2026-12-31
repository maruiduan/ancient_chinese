import { Color, Group } from '../../shared/three/three.module.js';

function joint(parent, x, y, z) {
  const g = new Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

const sides = [-1, 1];
const steel = 0x254458, ink = 0x132b3e, brass = 0xffb428, gold = 0xffd553, leather = 0x834325;

// Keep the boots planted. The shoulders, helmet, eyes and tool each move as
// a single batch, independent of how many pixels make up the model.
export function makeMiner(parent, blocks) {
  const feet = blocks(parent);
  const torso = joint(parent, 0, 0, 0), coat = blocks(torso);
  const head = joint(torso, 0, 2.1, 0), cap = blocks(head);
  const eyes = joint(head, 0, .04, .598), lens = blocks(eyes);
  const grip = joint(torso, .93, 1.09, .43), tool = blocks(grip);

  for (const s of sides) {
    const x = .298 * s, z = -.065 * s;
    feet(ink, x, .06, z + .06, .478, .12, .698, 0, s * .12);
    feet(0xe86d1c, x, .20, z + .05, .469, .177, .66, 0, s * .12);
    feet(0xff9b25, x, .306, z, .445, .09, .474);
    feet(steel, x, .45, z, .374, .213, .36);
    coat(0x1c6e70, x * .72, .632, z, .412, .313, .44);
    coat(0x118684, s * .53, 1.10, 0, .326, .376, .398);
    coat(steel, s * .284, 1.062, .294, .121, .337, .065);
    coat(gold, s * .284, .981, .34, .084, .087, .053);
  }
  coat(0x27a5a1, 0, .968, 0, .828, .632, .573);
  coat(leather, 0, .69, 0, .899, .146, .634);
  coat(brass, 0, .69, .337, .229, .155, .059);
  coat(0x9d4a20, -.659, .706, .126, .335, .35, .418, -.15);
  coat(brass, -.637, .905, .086, .37, .113, .408, -.15);
  coat(steel, .745, 1.03, .186, .434, .26, .329, 0, -.79);
  coat(brass, .816, 1.059, .26, .119, .315, .34, 0, -.79);

  // The two scarf ends carry the silhouette beyond the shoulder.
  coat(0xad2322, -.82, 1.279, -.339, .978, .226, .111, .15);
  coat(0xef4226, -.74, 1.399, -.251, .933, .253, .14, -.12);
  coat(0xff5931, -1.259, 1.445, -.238, .182, .281, .158, .01);
  coat(0xb62324, 0, 1.317, 0, 1.007, .226, .752);
  coat(0xfb4427, 0, 1.445, 0, 1.083, .183, .789, .044);
  coat(0xf34b2c, -.292, 1.254, .418, .307, .264, .137, .24);

  // A stepped enamel housing frames a dark glass display.
  cap(steel, 0, -.024, -.019, 1.464, .891, 1.104);
  cap(0x357580, 0, -.417, .057, 1.268, .182, .991);
  cap(ink, 0, -.008, .521, 1.344, .666, .12);
  cap(ink, 0, -.01, .517, 1.179, .792, .124);
  cap(0x224257, 0, .302, .583, 1.148, .091, .008);
  for (const s of sides) {
    cap(ink, .753 * s, -.01, -.053, .147, .488, .592);
    cap(0xee8423, .828 * s, -.018, -.059, .105, .369, .448);
    cap(0xff855c, .514 * s, -.126, .596, .143, .073, .032);
    lens(0x49ecea, s * .317, 0, 0, .162, .294, .034);
    lens(0xc3fffb, s * .317, .026, .013, .132, .213, .025);
    cap(0x67ffff, s * .115, -.142, .597, .055, .067, .035);
  }
  cap(0x67ffff, 0, -.194, .597, .206, .056, .035);

  cap(0xe48b1e, 0, .414, .028, 1.841, .127, 1.401);
  cap(gold, 0, .484, .032, 1.826, .074, 1.392);
  cap(brass, 0, .626, -.024, 1.644, .258, 1.197);
  cap(gold, 0, .812, -.021, 1.333, .13, .972);
  cap(0xffbd26, 0, .863, -.022, .254, .121, 1.005);
  cap(leather, 0, .571, -.008, 1.673, .106, 1.211);
  cap(steel, 0, .694, .685, .481, .489, .244);
  cap(0xff9d15, 0, .691, .803, .379, .379, .094);
  cap(0xfff9bd, 0, .693, .869, .301, .301, .058);
  cap(0xffffff, 0, .694, .905, .216, .224, .024);

  tool(0xa64d20, 0, .577, 0, .141, 2.03, .152);
  tool(leather, 0, -.175, 0, .169, .571, .188);
  tool(brass, 0, -.463, 0, .204, .093, .221);
  tool(0x964322, 0, 0, 0, .371, .365, .388);
  tool(0xbf612b, -.145, .089, .13, .163, .175, .186);
  tool(steel, 0, 1.351, 0, .237, .34, .236);
  tool(brass, 0, 1.217, 0, .274, .094, .264);
  tool(brass, 0, 1.549, 0, .264, .277, .321, .785);

  const blade = joint(grip, 0, 1.522, 0), metal = blocks(blade);
  const grades = [
    [0x64472f, 0xd58439, 0xffcf74], [0x43566b, 0x8aa5b7, 0xe0ede8],
    [0x435778, 0xbdd8ed, 0xfaffff], [0xad501b, 0xffaf21, 0xfff593],
    [0x046186, 0x15ddd7, 0xadffff], [0x7344a5, 0xc887ff, 0xffe5ff],
  ];
  const tones = [];
  for (const sign of sides) {
    for (let n = 0; n < 4; n++) {
      const x = sign * (.103 + n * .188), y = .04 - n * (n + 1) * .03;
      for (const tone of [0, 1, 2]) {
        metal(grades[0][tone], x, y + (tone - 1) * .093, 0, .189, .096, .241 - n * .018);
        tones.push(tone);
      }
    }
  }

  let lastLevel = 0;
  return {
    pose(t, hit, level) {
      const swing = Math.sin(2.65 * t);
      torso.position.y = swing * .019 - hit * .037;
      torso.rotation.z = -.089 * hit;
      head.rotation.set(-.113 + hit * .118, .097 + hit * .204, .04 + .015 * swing);
      eyes.scale.y = Math.min(1, .11 + 17 * Math.abs(t % 5.23 - 3.92));
      grip.rotation.z = -.62 - swing * .025 - hit * .913;
      grip.position.x = .93 + hit * .146;
      grip.position.y = 1.09 + swing * .024 + hit * .184;
      if (level !== lastLevel) {
        const batch = blade.children[0], shade = new Color();
        tones.forEach((tone, i) => batch.setColorAt(i, shade.setHex(grades[level][tone])));
        batch.instanceColor.needsUpdate = true;
        lastLevel = level;
      }
    },
  };
}
