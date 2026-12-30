// Spaces mark the tiles a reader can sound out. Keep each sound of a blend
// separate, but put both letters of a digraph on one tile.
function word(spelling, zh, en) {
  const parts = spelling.split(' ');
  return { word: parts.join(''), parts, meaning: [zh, en] };
}

function pair(short, zh, en, longZh, longEn) {
  const base = word(short, zh, en);
  base.long = { ...word(short + ' e', longZh, longEn), magic: true };
  return base;
}

export const stages = [
  {
    name: ['短元音', 'Short vowels'], lesson: ['短元音拼读', 'Short vowels'], pattern: 'CVC',
    words: [
      word('c a t', '猫', 'a pet that meows'), word('b a t', '蝙蝠', 'a flying mammal'),
      word('m a p', '地图', 'a guide to places'), word('s u n', '太阳', 'our star'),
      word('d o g', '狗', 'a pet that barks'), word('p i g', '猪', 'a farm animal'),
      word('r e d', '红色', 'the color of a rose'), word('s i t', '坐下', 'rest on a seat'),
      word('h o p', '单脚跳', 'jump on one foot'), word('b u g', '小虫', 'a little insect'),
      word('f a n', '扇子', 'a tool to move air'), word('n e t', '网', 'a mesh for catching fish'),
      word('c u p', '杯子', 'a small drinking vessel'), word('j a m', '果酱', 'a sweet fruit spread'),
      word('b o x', '盒子', 'a container'), word('w e b', '蜘蛛网', 'a spider’s trap'),
      word('z i p', '拉上拉链', 'close a zipper'), word('v a n', '厢式车', 'a large car'),
    ],
  },
  {
    name: ['辅音连缀', 'Blends'], lesson: ['辅音连缀', 'Consonant blends'], pattern: 'bl · st · tr',
    words: [
      word('b l a ck', '黑色', 'the color of coal'), word('s t o p', '停下', 'come to a halt'),
      word('t r ee', '树', 'a plant with a trunk'), word('f l a g', '旗帜', 'a banner'),
      word('f r o g', '青蛙', 'a jumper that croaks'), word('c r a b', '螃蟹', 'an animal with claws'),
      word('s p i n', '旋转', 'turn around fast'), word('s w i m', '游泳', 'move through water'),
      word('c l a p', '拍手', 'hit your hands together'), word('d r u m', '鼓', 'a beat maker'),
      word('s l e d', '雪橇', 'a ride on snow'), word('s t ar', '星星', 'a light in the night sky'),
      word('g r i n', '咧嘴笑', 'a big smile'),
    ],
  },
  {
    name: ['双字母', 'Digraphs'], lesson: ['双字母辅音', 'Consonant digraphs'], pattern: 'sh · ch · th',
    words: [
      word('sh i p', '轮船', 'a large boat'), word('sh o p', '商店', 'a store'),
      word('f i sh', '鱼', 'an animal with fins'), word('ch i n', '下巴', 'below your mouth'),
      word('ch a t', '聊天', 'talk together'), word('r i ch', '富有的', 'having lots of money'),
      word('th i n', '薄的', 'not thick'), word('th i s', '这个', 'the one here'),
      word('p a th', '小路', 'a way to walk'), word('wh i p', '鞭子', 'a long lash'),
      word('d u ck', '鸭子', 'a bird that quacks'), word('b a ck', '背部', 'behind your chest'),
      word('r i ng', '戒指', 'a band for a finger'), word('k i ng', '国王', 'a royal ruler'),
      word('s o ng', '歌曲', 'music to sing'),
    ],
  },
  {
    name: ['Magic E', 'Magic E'], lesson: ['神奇的 e', 'Silent e'], pattern: 'CVCe',
    words: [
      pair('c a p', '帽子', 'a hat', '披风', 'a cloak'),
      pair('k i t', '工具包', 'a set of tools', '风筝', 'a toy flown on a string'),
      pair('h o p', '单脚跳', 'jump on one foot', '希望', 'a wish'),
      pair('c u b', '幼兽', 'a young animal', '立方体', 'a solid with six square faces'),
      pair('m a d', '生气的', 'angry', '做了', 'created'),
      pair('p i n', '别针', 'a small fastener', '松树', 'an evergreen tree'),
      pair('t u b', '浴缸', 'a bath', '管子', 'a hollow pipe'),
      pair('t a p', '轻敲', 'hit gently', '胶带', 'a sticky strip'),
      pair('f i n', '鱼鳍', 'helps a fish swim', '很好的', 'very good'),
      pair('r o d', '杆子', 'a long stick', '骑过', 'went on a ride'),
    ],
  },
  {
    name: ['元音组合', 'Vowels + r'], lesson: ['元音组合与卷舌音', 'Vowel teams and r'], pattern: 'ai · ee · ar',
    words: [
      word('r ai n', '雨', 'water from clouds'), word('p l ay', '玩耍', 'have fun'),
      word('d ay', '白天', 'when the sun is up'), word('t r ee', '树', 'a plant with a trunk'),
      word('r ea d', '阅读', 'look at words'), word('b oa t', '小船', 'a ride on water'),
      word('s n ow', '雪', 'frozen flakes'), word('m oo n', '月亮', 'our natural satellite'),
      word('b oo k', '书', 'pages to read'), word('c ar', '汽车', 'a ride on wheels'),
      word('s t ar', '星星', 'a light in the night sky'), word('f or k', '叉子', 'a tool for eating'),
      word('c or n', '玉米', 'a grain on a cob'), word('f er n', '蕨类植物', 'a plant with fronds'),
      word('b ir d', '鸟', 'an animal with feathers'),
    ],
  },
];

export const builderWords = stages.map(stage => stage.words.map(item => item.long || item));

export const alphabet = Object.fromEntries(
  'apple bat cat dog egg fan goat hat ink jam kite leg map net ox pig queen red sun top up van web box yes zip'
    .split(' ').map((example, i) => [String.fromCharCode(97 + i), example])
);

function chain(zh, en, sequence) {
  const steps = sequence.split(' ').map(word => ({
    word, parts: word.match(/sh|ch|th|ck|ai|oa|ea|oo|ar|or|ir|./g), magic: /^[^aeiou][aiou][^aeiou]e$/.test(word),
  }));
  return { name: [zh, en], steps };
}

export const chains = [
  chain('混合挑战', 'Mixed sounds', 'cat hat hot hop hope rope rode ride hide side'),
  chain('短元音', 'Short vowels', 'map mat sat sit sip lip lap tap top pop'),
  chain('辅音连缀', 'Blends', 'stem step stop slop slip clip clap flap flat'),
  chain('双字母辅音', 'Digraphs', 'ship shop chop chip chin thin thick sick sock rock'),
  chain('神奇的 e', 'Magic E', 'cap cape tape tap tip rip ripe ride side'),
  chain('元音组合', 'Vowel teams', 'rain pain paid raid road load loaf leaf leak peak'),
  chain('长元音 o 和 oo', 'Long o and oo', 'coat boat boot book cook cool pool fool food mood'),
  chain('卷舌元音', 'R-controlled vowels', 'car far farm form fork fort sort short shirt'),
];

export function changeAt(from, to) {
  const slot = from.parts.findIndex((part, i) => part !== to.parts[i]);
  return slot === -1 ? from.parts.length : slot;
}

export const decks = [
  'the a I you your are was were is of to do said says have has one two come some',
  'they their there where here who whose what any many give live love from does done gone once friend people',
  'put pull full could would should want wash four eight buy build busy both only other mother brother every pretty',
  'again against always because water word work world through though thought enough great break bread head eye learn been laugh',
].map(words => words.split(' '));

export const isVowel = tile => /^[aeiou]/.test(tile);
