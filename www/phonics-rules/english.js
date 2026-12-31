// Each row is an authored grapheme–sound contrast. The last two columns of
// listen() reserve new words and pretend words for decoding only.
// Anchor words have playable audio. A child need not know the IPA to answer.
import { pairs, teams, magnets } from '../phonics/data.js';
import { endingRules, endingItems, matchesEnding } from './endings.js';
import { heartRules, heartItems, matchesHeart } from './heart.js';

const split = text => text.trim().split(/\s+/).filter(Boolean);
const example = (word, focus, sound, hint) => ({ word, focus, sound, hint });
const show = (words, focus, sound, hint) => split(words).map(word => example(word, focus, sound, hint));
const vowel = '元音听起来像哪个词里的元音？';
const first = '开头的音和哪个一样？';
const last = '收尾的音和哪个一样？';

function listen(prompt, anchors, practice, real = '', pseudo = '') {
  const options = split(anchors);
  const [answer, ...decoys] = options;
  const choiceAudio = Object.fromEntries(options.map(audioText => [audioText, { audioText }]));
  function cards(words, transfer) {
    return split(words).map((word, i) => ({
      kind: i % 2 ? 'sort' : 'pick', prompt, word, answer, decoys, choiceAudio, audioText: word, transfer,
    }));
  }
  return [...cards(practice), ...cards(real, 'real'), ...cards(pseudo, 'pseudo')];
}

function odd(prompt, choices, hint) {
  const [answer, ...decoys] = split(choices);
  return { kind: 'odd', prompt, word: '', answer, decoys, audioText: answer, hint };
}

// Disambiguate common homophones in a spoken phrase before asking for print.
const contexts = {
  red: 'A red hat', sun: 'The bright sun', which: 'Which one', whale: 'A blue whale',
  wheel: 'A bike wheel', white: 'A white cat', whole: 'A whole pie',
  ring: 'A gold ring', sail: 'Sail a boat', rain: 'I like the rain',
  tail: 'A long tail', day: 'A sunny day', bee: 'A buzzing bee', bread: 'Fresh bread',
  feet: 'My two feet', road: 'On the road', pie: 'An apple pie', tie: 'Tie a knot',
  nose: 'My nose', bike: 'A red bike', bite: 'Take a bite', night: 'At night',
  blue: 'The color blue', new: 'A new toy', high: 'Jump high', few: 'A few ducks',
  cent: 'One cent', cell: 'A cell phone', gym: 'Run in the gym',
  cot: 'A cot to sleep on', surf: 'Surf the waves', light: 'Turn on the light',
};

export const englishRules = [];
export const englishItems = [];
const patterns = new Map();

function teach({ match, contrasts, questions, ...rule }) {
  englishRules.push(rule);
  patterns.set(rule.id, match);
  // Each row gives the spoken target, then two near misses for this rule.
  const matches = contrasts.map(row => {
    const [word, ...decoys] = split(row);
    const phrase = contexts[word];
    return {
      kind: 'match', cue: 'audio', word, prompt: '听音，选出正确的拼法', answer: word, decoys,
      audioText: phrase ? `${word}. ${phrase}. ${word}.` : word,
    };
  });
  for (const item of [...matches, ...questions]) {
    englishItems.push({
      id: `${rule.id}-${item.kind}-${item.word || item.answer}`,
      group: rule.group, ruleId: rule.id, hint: rule.tip, ...item,
    });
  }
}

// The cat, big dog, frog and ship vocabulary continues Lucca's decodable
// readers. A short vowel is a sound category, not an instruction to rush.
const shorts = { a: '/æ/', e: '/ɛ/', i: '/ɪ/', o: '/ɑ/', u: '/ʌ/' };
const shortExamples = words => split(words).map(word => {
  const letter = word[1];
  return example(word, letter, shorts[letter],
    letter === 'e' ? '像 red，嘴巴打开一点。' : letter === 'i' ? '像 sit，舌头比短 e 高一点。' : undefined);
});
const cvc = '把三个音连起来，中间不加别的音。一个元音字母被末尾辅音关住时，常读短音。';

function short(letter, tip, parent, demos, contrasts, questions) {
  const target = 'ei'.includes(letter) ? '[ei]' : letter;
  teach({
    group: 'short', id: 'short-' + letter, title: '短元音 ' + letter, label: letter,
    tip, parent: cvc + parent, examples: shortExamples(demos),
    match: new RegExp(`^[^aeiou]${target}[^aeiou]$`), contrasts, questions,
  });
}
short('a', '读 cat，听中间张嘴的短 a。', '先慢慢连读 c、a、t，再一口气读 cat。对比 cap 和 cape，词尾 e 会改变这个规律。',
  'cat hat mat bag', ['cat cot cut', 'hat hot hut', 'mat met mitt', 'bag beg big',
    'jam gem jet', 'map mop mat', 'sad mad said', 'fan fun fin'], [
    ...listen(vowel, 'bat red sun', 'cat hat map sad bag', 'rag van', 'zab jad'),
  ]);
short('e', '读 bed、bid。短 e 比短 i 张口大。', '先练 bed，再对比 bid，只换中间一个音。部分美式口音在鼻音前不分 pen 和 pin，可改用 bed 和 bid。',
  'bed bid pen pin ten tin', ['bed bid bad', 'red rid ride', 'leg lag log', 'pet pat pit',
    'net nut neat', 'hen hat hand', 'wet wit wait', 'ten tan tent'], [
    ...listen(vowel, 'hen sit cat', 'bed net leg wet', 'peg vet', 'zep'),
    ...listen(vowel, 'sit hen cat', 'bid lid', 'rib', 'fip'),
  ]);
short('i', '读 sit，找短 i。它和 bed 的 e 不一样。', '短 i 的舌位比短 e 略高，和长音 ee 也不同。依次对比 bit、bet、beet，再打乱顺序。',
  'bid bed pin pen tin ten', ['sit set sat', 'big bag beg', 'pig pug pit', 'fit fat feet',
    'lip lap leap', 'dig dog dug', 'fin fan fun', 'tip tap top'], [
    ...listen(vowel, 'pig bed hot', 'sit fit dig lip fin', 'zip rim', 'vib'),
    ...listen(vowel, 'bed pig hot', 'pet met', 'hem', 'keb'),
  ]);
short('o', '读 hot，嘴张开，听短 o。', '这里用常见美式 hot 的元音。地区口音会影响 dog、log 等词，它们不作元音对比分数的标准。',
  'hot mop pot top', ['hot hat hut', 'mop map mope', 'pot pat pit', 'top tap tip',
    'hop hope hip', 'job jab jog', 'nod need nut', 'dot date dog'], [
    ...listen(vowel, 'pop hat mud', 'mop hot top nod job', 'rod sob', 'zot lom'),
  ]);
short('u', '读 sun，嘴巴放松，听短 u。', '先把 sun 和 fun 放到一起读。put 的 u 不同，和 book 一样，要另记。',
  'sun cup mud bus', ['sun sin soon', 'cup cap cop', 'mud mad mid', 'bus buzz boss',
    'bug bag big', 'run ran rain', 'jug jog jig', 'rug bug rig'], [
    ...listen(vowel, 'hug cat sit', 'sun bus cup mud run', 'rub bud', 'nup'),
    odd('哪个 u 和 sun 不一样？', 'put cup mud bug', 'put 的 u 像 book，单独记。'),
  ]);

function digraph(key, title, tip, parent, examples, contrasts, questions) {
  teach({ id: 'digraph-' + key, group: 'digraph', title, label: key, tip, parent, examples,
    match: new RegExp(key), contrasts, questions });
}
digraph('sh', '轻轻嘘', 's 和 h 合在一起，像请人安静的“嘘”。',
  '在 ship、fish 里，sh 只占一个音的位置。伸出手指，一音一指，ship 一共三个音。注意不要在嘘声后面加元音。',
  show('ship shop dish fish', 'sh', '/ʃ/'), ['ship chip sip', 'shop chop stop', 'dish ditch disk', 'fish wish fist',
    'shut cut shot', 'shell sell chill', 'rush rich rust'], [
    ...listen(first, 'shoe chin sun', 'ship shop shut shell', 'shed', 'shab'),
    ...listen(last, 'brush much bus', 'dish fish rush', 'ash', 'zish'),
  ]);
digraph('ch', '小火车', 'ch 像小火车起步，先挡住气，再放开。',
  'chip 只有三个音。让孩子试着拖长 sh，再发短促的 ch。ch 还有别的读法，如 school 里的 /k/ 和 chef 里的 /ʃ/。',
  show('chip chick chin much', 'ch', '/tʃ/'), ['chip ship sip', 'chick check kick', 'chin shin thin', 'much mush mug',
    'rich ridge rush', 'chop shop cop', 'chat hat cat'], [
    ...listen(first, 'cheese ship sun', 'chip chick chop chat', 'chess', 'chob'),
    ...listen(last, 'beach fish bus', 'much rich', 'such', 'vuch'),
    odd('哪个 ch 和 chip 开头不同？', 'chef chin chop chat', 'chef 是借来的词，开头像 ship。'),
  ]);
digraph('th', '舌尖小风扇', '舌尖轻碰上牙。thin 只吹风，this 还要让嗓子振动。',
  'th 可代表两种音，每次只读一个。轻摸喉咙，比较 thin 和 this。很多常用指示词读浊音，如 this、that，具体单词仍要听记。',
  [...show('thin moth', 'th', '/θ/', '吹气，喉咙不振。'), ...show('this that', 'th', '/ð/', '吹气，喉咙也振。')],
  ['thin tin fin', 'moth moss math', 'this hiss thus', 'that bat sat',
    'bath bat math', 'then ten den', 'thick tick sick'], [
    ...listen('th 的声音像谁的 th？', 'thumb they', 'thin bath thick moth', 'thorn teeth'),
    ...listen('th 的声音像谁的 th？', 'they thumb', 'this that then', 'them those'),
    odd('哪个 th 要让嗓子振动？', 'this thin bath moth', 'this 的 th 和 they 一样会振动。'),
  ]);
digraph('wh', '圆嘴小风', '读 when，两个字母一起圆嘴起音。who 却先吹气。',
  '许多美式口音里，wh 的起音和 w 相同，有些口音会加一点气声。who、whole 的开头像 hat，别只看字母数。',
  [...show('when which whip', 'wh', '/w/'), ...show('who whole', 'wh', '/h/', '这里 wh 只读 h 的音。')],
  ['when hen wet', 'which wish whip', 'whip hip lip', 'whale while wall',
    'wheel heel well', 'white wide right', 'whole wheel home'], [
    ...listen(first, 'wet hat fish', 'when which whip whale', 'whisk', 'whib'),
    ...listen(first, 'hat wet fish', 'whole who', 'whose'),
    odd('哪个 wh 的开头像 hat？', 'who when whip wheel', 'who 的 w 躲起来了，单独记。'),
  ]);
digraph('ck', '一声短敲', '短元音后，c 和 k 常一起收尾，只敲一声。',
  '数 duck 的三个音，最后只听到一次 /k/。这个拼法常在单音节词尾紧跟短元音。milk 中间隔了 l，末尾只写 k。',
  show('duck back neck sock', 'ck', '/k/'), ['duck dock dust', 'back bake bag', 'neck nick net', 'sock sick song',
    'kick pick kit', 'rock lock rot', 'pick pack pig', 'sick kick sit'], [
    ...listen(last, 'milk bag hat', 'duck back neck sock kick', 'deck tuck', 'jick veck'),
  ]);
digraph('ng', '鼻音小蜂', '读 sing，舌后部抬起，声音从鼻子出来。',
  '单词 sing 的 ng 是一个鼻音，收尾时不再弹出 g。听 sin 和 sing 的区别。finger 的 ng 后还能听到 /ɡ/，要分开听。',
  show('sing ring song wing', 'ng', '/ŋ/'), ['ring sing rig', 'sing sin sink', 'song son sung', 'wing win wig',
    'king kin kid', 'long log lost', 'hang hand hat', 'bang ban bank'], [
    ...listen(last, 'swing sun gum', 'ring sing song wing hang', 'lung fang', 'fing vung'),
  ]);
digraph('ph', '吹气搭档', 'ph 常借来 f 的声音，轻轻吹过下唇。',
  '在不少来自希腊语的词中，ph 保留了旧拼法，现在像 f。先认出整组，再读图像词 photo 和电话 phone。不要把 p、h 分开念。',
  show('phone photo graph dolphin', 'ph', '/f/'), ['phone pone bone', 'photo poto foto', 'graph grab graf', 'dolphin dolpin dolfin',
    'alphabet alphabit alpabet'], [
    ...listen('ph 的声音像哪个词的开头？', 'fan pig hat', 'phone photo graph dolphin alphabet', 'phantom trophy', 'pheb phom'),
  ]);

// A blend has separate phonemes even when the mouth moves quickly between
// them. Choose a whole onset, so skipping either consonant changes the answer.
const onset = '开头两个音，和哪个词一样？';
function blend(letter, label, tip, parent, examples, contrasts, questions) {
  const sounds = { c: 'k', r: 'ɹ', g: 'ɡ' };
  teach({
    id: 'blend-' + letter, group: 'blend', title: letter + ' 连缀', label, tip, parent,
    examples: split(examples).map(word => {
      const focus = word.slice(0, 2);
      return example(word, focus, '/' + [...focus].map(ch => sounds[ch] || ch).join('') + '/');
    }),
    match: { l: /^[bcfgps]l/, r: /^[bcdfgpt]r/, s: /^s[klmnptw]/ }[letter],
    contrasts, questions,
  });
}
blend('l', 'bl · fl · sl', '读 black，b 滑向 l，两个音都要到。',
  '先对读 back、black，在开头加进 l。把手指从前一个字母滑到 l，不能在两个辅音之间多塞一个元音。',
  'black flat sled clap plug glad', ['black back block', 'flat fat flap', 'sled led slid', 'clap cap clip',
    'plug pug plum', 'glad lad glass', 'slug lug snug', 'flag sag flap'], [
    ...listen(onset, 'blue brown glue', 'black block', 'blink', 'blim'),
    ...listen(onset, 'fly frog play', 'flat flag', 'flop', 'flib'),
    ...listen(onset, 'sleep stop snow', 'sled slug', 'slam', 'slep'),
  ]);
blend('s', 'st · sp · sk', '读 stop，嘶嘶声一路滑到 t，别漏掉任何一个。',
  '对比 stop 和 top。s 后的 t、p、k 在英语里送气很轻，但还是独立的音。在单词末尾也会连读，如 tent、gust 的最后两个音。',
  'stop spin skip swim snap smell', ['stop top step', 'spin pin skin', 'skip sip ship', 'swim slim swam',
    'snap nap snip', 'smell sell small', 'spot pot slot', 'stem step ten'], [
    ...listen(onset, 'star sky snow', 'stop stem', 'stick', 'steb'),
    ...listen(onset, 'spoon stone smile', 'spin spot', 'spill', 'spog'),
    ...listen(onset, 'sky stop sun', 'skip skin', 'skill', 'skeb'),
  ]);
blend('r', 'tr · fr · dr', '读 trip，t 轻轻滑进 r，别在中间停。',
  '对比 tip、trip。英语 r 和拼音 r 不一样。在不少美式口音里，tr 和 dr 会有一点像 ch 和 j 的声音，看拼法时别漏掉第二个辅音。',
  'trip frog drum crab brush grin', ['trip tip trap', 'frog fog dog', 'drum rum gum', 'crab cab grab',
    'brush rush blush', 'grin gin green', 'drift drip lift', 'drop drip top'], [
    ...listen(onset, 'tree drum green', 'trip trap', 'trim', 'trob'),
    ...listen(onset, 'free fly three', 'frog fresh', 'frost', 'frim'),
    ...listen(onset, 'dress train brush', 'drum drift', 'drink', 'drep'),
  ]);

const long = { a: '/eɪ/', i: '/aɪ/', u: '/juː/', o: '/oʊ/' };
function silentE(base, blocked = false) {
  const focus = base[1];
  const sound = blocked ? shorts[focus] : base === 'tub' ? '/uː/' : long[focus];
  const hint = blocked ? '隔着 p 和 s，a 还是短音。'
    : base === 'tub' ? '美式 tube 里的 u 像 moon 里的 oo。'
    : `e 跳过 ${base[2]}，${focus} 读自己的名字。`;
  return { ...example(base + 'e', focus, sound, hint), base, baseSound: shorts[focus], blocked };
}
teach({
  id: 'magic-e', group: 'magic', title: '会跳的 e', label: 'a_e · i_e',
  tip: '词尾 e 不出声，隔一个辅音，常让前面的元音读名字。',
  parent: '先读 cap，再看词尾加了 e 的 cape，读一读。试试 laps 和 lapse，隔着两个辅音，a 仍是短音。这是常见线索，并非绝对，paste 的 a 仍读长音。have、give 的 e 另有任务。u_e 可读 cube 或 tube 中的音。',
  examples: [silentE('cap'), silentE('laps', true), ...pairs.slice(1).map(pair => silentE(pair.short))],
  match: /^(?:[^aeiou][aiou][^aeiou]e|lapse)$/,
  contrasts: ['cape cap cake', 'kite kit bite', 'cube cub tube', 'hope hop home',
    'tape tap cape', 'mate mat made', 'pine pin pipe', 'tube tub cube',
    'cake take cape', 'bike big bake', 'home hope dome', 'nose note nod',
    'bite bit bike'],
  questions: [
    ...listen(vowel, 'day bag sun', 'cape cake mate tape', 'rake', 'zape'),
    ...listen(vowel, 'fly fish feet', 'kite pine ride bike', 'hike', 'pime'),
    ...listen(vowel, 'go hot sun', 'home hope nose mole', 'robe', 'vobe'),
    ...listen(vowel, 'moon cup cat', 'cube tube', 'tune'),
    odd('谁隔着两个辅音，a 没读字母名？', 'lapse cape tape cake', 'p 和 s 隔在中间，lapse 的 a 还是短音。'),
  ],
});

// Keep the same demonstration words as the phonics workbench for the
// common pairs; add counterexamples and alternative spellings here.
const fromBench = (bank, focus, sound, hint) => bank.filter(item => item.middle === focus)
  .map(item => example(item.label, focus, sound, hint));

function team(key, label, tip, parent, examples, contrasts, questions) {
  const match = new RegExp(label.split(' · ').join('|'));
  teach({ id: 'team-' + key, group: 'team', title: key + ' 搭档', label,
    tip, parent, examples, contrasts, match, questions });
}
team('ai', 'ai · ay', '想找长 a？词中常见 ai，词尾常见 ay。',
  '比较 rain 和 day。试试口诀 “When two vowels go walking, the first does the talking.” 两个元音一起走，常由第一个报名字。这只是一条线索，bread、book 都不适用，said 里的 ai 也要单独记。',
  [...fromBench(teams, 'ai', '/eɪ/'), ...show('day play', 'ay', '/eɪ/'), example('said', 'ai', '/ɛ/', '例外！和 bed 押韵。')],
  ['rain ran train', 'train rain chain', 'day dry die', 'play pay plan',
    'sail soil salt', 'tail tall tell', 'paint pant plant', 'stay say step'], [
    ...listen(vowel, 'cake cat bed', 'rain train day play paint', 'snail tray', 'laip zay'),
    odd('谁的 ai 没读长 a？', 'said rain sail tail', 'said 的 ai 和 bed 里的 e 一样。'),
  ]);
team('ee', 'ee · ea', 'ee 常常读长 e。ea 在 leaf 里也一样，bread 却是短音。',
  '把 tree、leaf 和 bread 分到两种声音里。ea 的读音常常需要结合已经会说的词来核对。steak 里的 ea 还像 cake 里的长 a。',
  [...fromBench(teams, 'ee', '/iː/'), ...fromBench(teams, 'ea', '/iː/'),
    example('bread', 'ea', '/ɛ/', '例外！面包和 red 押韵。')],
  ['tree try three', 'bee bed bay', 'leaf left lift', 'seal sell seat',
    'green grin grain', 'feet fit felt', 'leap lip lap', 'bread bead breed',
    'head heat had'], [
    ...listen(vowel, 'me bed pig', 'tree bee leaf seal green', 'cheek peach', 'feeg'),
    ...listen(vowel, 'bed me pig', 'bread head', 'deaf sweat'),
    odd('哪个 ea 的音和 leaf 不同？', 'bread seal team beach', 'bread 的 ea 是短音，听起来像 red 里的 e。'),
  ]);
team('oa', 'oa · ow', 'oa 常在词中，ow 常在词尾，都能读长 o。',
  '先读 boat，再读 snow。ow 还会在 cow 里滑向另一个音。只看字母猜不准时，读完整个词，核对它的意思。',
  [...fromBench(teams, 'oa', '/oʊ/'), ...show('snow grow', 'ow', '/oʊ/'),
    example('cow', 'ow', '/aʊ/', '牛叫起来，嘴巴从大到小。')],
  ['boat beat bat', 'goat got coat', 'road red load', 'snow now show',
    'grow grew gray', 'float flat coat', 'toast test coast', 'slow low show'], [
    ...listen(vowel, 'home hot cup', 'boat goat road snow grow', 'foam glow', 'foap'),
    ...listen(vowel, 'out home cup', 'cow now', 'plow'),
    odd('哪个 ow 没读长 o？', 'cow snow grow slow', 'cow 和 now 押韵，读的时候嘴巴会滑动。'),
  ]);
team('ie', 'ie · igh', '听 pie 和 night。ie 能读长 i，igh 三个字母合一个音。',
  '在一拍词的末尾常见 ie，如 tie。igh 是三个字母组成的整体，如 high 或 light。ie 还有别的读法，field 里听到长 e。',
  [...show('pie tie', 'ie', '/aɪ/'), ...show('night high', 'igh', '/aɪ/'),
    example('field', 'ie', '/iː/', '例外！ie 的音和 tree 里的 ee 相同。')],
  ['pie pea pig', 'tie tea toe', 'night light right', 'light lit late',
    'high he hay', 'bright bit bride', 'field fold filled'], [
    ...listen(vowel, 'bike bit bee', 'pie tie night high light', 'flight sigh', 'vight'),
    ...listen(vowel, 'bee bike bit', 'field', 'shield'),
    odd('哪个 ie 和 pie 的 ie 不同？', 'field tie lie die', 'field 的 ie 听起来像 bee 里的 ee。'),
  ]);
team('oo', 'oo', '同一对 oo，可以像 moon 拉长，也可以像 book 轻轻收住。',
  '读 moon 和 book，嘴形和舌位也有变化，不能只听长短。book、look、cook 常读 /ʊ/，但 spoon、food 常读 /uː/。food 和 good 也不一样。',
  [...fromBench(teams, 'oo', '/uː/'), ...show('book cook good', 'oo', '/ʊ/', '这里的 oo 像 book。')],
  ['moon men mood', 'spoon spin soon', 'book back cook', 'cook look coat',
    'look lock lake', 'good god food', 'food feed good', 'scoop scope shop'], [
    ...listen(vowel, 'blue put sun', 'moon spoon food scoop', 'boot tooth'),
    ...listen(vowel, 'put blue sun', 'book cook look good', 'foot wood'),
    odd('哪个 oo 的音和 moon 不同？', 'book spoon food zoo', 'book 要轻轻收住，和 look 押韵。'),
  ]);
team('ue', 'ue · ew', '词尾 ue 和 ew，能读 blue 的长音，也能读 cue 里的音。',
  '美式英语里，blue 和 grew 都有 /uː/，cue 和 few 有 /juː/。听听长音前有没有很轻的 y 音。new、news 等词不同口音会有差别。',
  [...show('blue glue', 'ue', '/uː/'), ...show('grew chew', 'ew', '/uː/'),
    example('cue', 'ue', '/juː/', '先滑过一个轻轻的 y 音。'),
    example('few', 'ew', '/juː/', '和 cue 一样，有轻轻的 y 音。')],
  ['blue glue blow', 'glue blue grew', 'true tree try', 'grew grow gray',
    'chew show shoe', 'few flew view', 'new now no'], [
    ...listen(vowel, 'moon book bus', 'glue blue true chew few', 'clue stew'),
    odd('哪组 ew 听起来像 snow 里的 ow？', 'sew few grew chew', 'sew 是缝，和 go 押韵。要特别记。'),
  ]);

const rSound = '元音和 r 连起来，像哪个词？';
function boss(key, label, tip, parent, examples, contrasts, questions) {
  teach({ id: 'r-' + key, group: 'bossy', title: key + ' 领航', label,
    tip, parent, examples, match: new RegExp(label.split(' · ').join('|')), contrasts, questions });
}
boss('ar', 'ar', '在 car 里，a 遇到 r，两个一起读。',
  '对读 cat 和 car。美式发音里要听出 r，元音不会像短 a。war 或 warm 里的 ar 听起来更像 or，要单独留意。',
  [...fromBench(magnets, 'ar', '/ɑr/'), ...show('park farm', 'ar', '/ɑr/'),
    example('warm', 'ar', '/ɔr/', '这里 ar 跟在 w 后，像 fork 里的 or。')],
  ['car cat card', 'star start stay', 'park pack bark', 'farm form far',
    'card cart car', 'dark duck park', 'hard hat yard'], [
    ...listen(rSound, 'arm fork bird', 'car star park farm card', 'shark harp', 'zarp'),
    odd('哪个 ar 和 car 的音不同？', 'warm park farm star', 'warm 里的 ar 听起来像 fork 里的 or。'),
  ]);
boss('or', 'or', '读 fork，把 o 和 r 连在一起。',
  '听 fork 和 corn 共同的声音。work、word 等词中的 or 前面有 w，常听起来像 bird 里的 ir。',
  [...fromBench(magnets, 'or', '/ɔr/'), ...show('horn storm', 'or', '/ɔr/'),
    example('work', 'or', '/ɝ/', 'work 的 or 像 bird 里的 ir。')],
  ['fork form fort', 'corn can horn', 'horn hot torn', 'storm stem story',
    'sport spot short', 'short shot shirt', 'work walk word'], [
    ...listen(rSound, 'horse arm turn', 'fork corn horn sport short', 'porch torch', 'norp'),
    ...listen(rSound, 'turn arm horse', 'work word', 'worm'),
    odd('哪个 or 和 fork 的音不同？', 'work corn storm short', 'work 里的 or 和 turn 里的 ur 读音相同。'),
  ]);
boss('er', 'er · ir · ur', '三扇门，同一间屋。读 fern、bird、surf，听里面的同一个音。',
  '在常见美式重读音节里，er、ir、ur 可以表示同一个带 r 的元音。听音不能猜准拼法，要看清整个单词再选。teacher 的末尾 er 轻读。',
  [...['er', 'ir', 'ur'].flatMap(pair => fromBench(magnets, pair, '/ɝ/')),
    example('shirt', 'ir', '/ɝ/'), example('her', 'er', '/ɝ/')],
  ['fern fan furn', 'bird berd born', 'surf surfed sirf', 'curl girl curle',
    'shirt short skirt', 'her here hair', 'turn torn town', 'girl gerl curl'],
  [...listen(rSound, 'nurse farm fork', 'fern bird surf curl shirt turn', 'term stir hurt', 'nerp zirb lurb')]);

function soft(letter, tip, parent, examples, contrasts, questions) {
  teach({ id: 'soft-' + letter, group: 'soft', title: '软硬 ' + letter, label: letter + ' + e i y',
    tip, parent, examples, match: new RegExp('^' + letter + '[aeiouy]'), contrasts, questions });
}
soft('c', '看看 c 后面。e、i、y 常让它轻轻嘶，a、o、u 常让它咔一声。',
  '先读 cat、cot、cup，再换成 cent、city、cycle。只比较第一个 c。这里的软硬表示 /s/ 或 /k/，不是音量大小。ch 要先看成组合。',
  [...show('cat cot cup', 'c', '/k/', '硬 c，像 kite 开头。'),
    ...show('cent city cycle', 'c', '/s/', '软 c，像 sun 开头。')],
  ['cat cot cut', 'cot cat coat', 'cup cap cop', 'cent bent can',
    'city kitty sitty', 'cycle circle cicle', 'cell call bell', 'cap cape cup'], [
    ...listen('第一个 c 的音像谁的开头？', 'kite sun', 'cat cot cup cap', 'cost cabin', 'cug'),
    ...listen('第一个 c 的音像谁的开头？', 'sun kite', 'cent city cycle cell', 'cider circus', 'cim'),
  ]);
soft('g', 'g 在 e、i、y 前常像 jam 开头。小心 get 和 give。',
  '读 gap、got、gum 的硬音 /ɡ/，再读 gem、giant、gym 的软音 /dʒ/。软 g 的规律没有软 c 稳定。常见的 get、give、girl 都要记成硬音。',
  [...show('gap got gum', 'g', '/ɡ/', '硬 g，像 go 开头。'),
    ...show('gem giant gym', 'g', '/dʒ/', '软 g，像 jam 开头。'),
    ...show('get give', 'g', '/ɡ/', '例外！这里还是硬 g。')],
  ['gap cap gas', 'got goat lot', 'gum gun gem', 'gem gum jam',
    'giant grant giand', 'gym gum jam', 'get got let', 'give gave five'], [
    ...listen('第一个 g 的音像谁的开头？', 'go jam', 'gap got gum get give', 'gold gift', 'gub'),
    ...listen('第一个 g 的音像谁的开头？', 'jam go', 'gem giant gym', 'gentle ginger'),
    odd('哪个 g 遇到 e，还是硬音？', 'get gem gel genius', 'get 是常见例外，g 的音像 go 开头。'),
  ]);

englishRules.push(...endingRules, ...heartRules);
englishItems.push(...endingItems, ...heartItems);

// A form check for content and pack tests. Sound membership is authored above,
// since spelling alone cannot distinguish e.g. bread from bead.
export function matchesEnglish(ruleId, word) {
  return typeof word === 'string' && /^[a-z]+$/.test(word)
    && (!!patterns.get(ruleId)?.test(word) || matchesEnding(ruleId, word) || matchesHeart(ruleId, word));
}
