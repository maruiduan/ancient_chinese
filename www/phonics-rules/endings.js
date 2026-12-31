// The two later districts. Each row names a contrast a child can actually hear.
// English answers double as playable sound models, including on transfer trials.
export const endingRules = [];
export const endingItems = [];
const patterns = new Map();

export function matchesEnding(ruleId, word) {
  return typeof word === 'string' && /^[a-z]+$/.test(word) && !!patterns.get(ruleId)?.test(word);
}

function example(word, focus, sound, hint) {
  return { word, focus, sound, hint };
}

const pick = (prompt, groups) => ({ kind: 'pick', prompt, groups });
const sort = (prompt, groups) => ({ kind: 'sort', prompt, groups });
const rhyme = groups => pick('读一读，和谁押韵？', groups);
const vowel = groups => pick('中间的元音像谁？', groups);

// Each row starts with the word to match by ear. Each choice group maps a
// single correct label to its words. An empty list is a distractor-only label.
function station(rule, pattern, { contrasts, checks, odd = [], real, pseudo = '' }) {
  const { id, group } = rule;
  patterns.set(id, pattern);
  endingRules.push(rule);
  const heldOut = real.split(' ');
  const invented = pseudo.split(' ');
  function add(kind, prompt, word, answer, decoys, hint, choiceAudio) {
    const item = {
      id: [id, kind, word].join('-'), group, ruleId: id, kind, prompt, word: kind === 'odd' ? '' : word,
      answer, decoys, audioText: word,
      hint: hint || rule.examples.find(ex => ex.word === word)?.hint || rule.tip,
    };
    if (kind === 'match') item.cue = 'audio';
    if (heldOut.includes(word)) item.transfer = 'real';
    if (invented.includes(word)) item.transfer = 'pseudo';
    if (choiceAudio) item.choiceAudio = choiceAudio;
    endingItems.push(item);
  }
  for (const row of contrasts) {
    const [word, ...decoys] = row.split(' ');
    add('match', '听音，选出正确的拼法', word, word, decoys);
  }
  for (const { kind, prompt, groups } of checks) {
    const labels = Object.keys(groups);
    const audio = labels.every(label => /^[a-z]+$/.test(label))
      ? Object.fromEntries(labels.map(label => [label, { audioText: label }])) : null;
    for (const [answer, words] of Object.entries(groups)) {
      for (const word of words.split(' ').filter(Boolean)) {
        add(kind, prompt, word, answer, labels.filter(other => other !== answer), null, audio);
      }
    }
  }
  for (const [prompt, row, hint] of odd) {
    const [answer, ...decoys] = row.split(' ');
    add('odd', prompt, answer, answer, decoys, hint);
  }
}

station({
  id: 'vowel-y', group: 'end', title: '词尾的元音', label: 'y',
  tip: '拍手读！一拍的 fly 像 I，多拍的 happy 末尾轻轻读 ee。',
  parent: '词尾 y 单独作元音时，单音节词常读 /aɪ/，多音节词的非重读词尾常读 /i/。重音落在末尾的 July 是另一种情况。day 和 boy 里的 y 是元音组合的一部分。',
  examples: [
    example('fly', 'y', '/aɪ/', '飞一下，一拍，像 I。'),
    example('happy', 'y', '/i/', 'hap · py 两拍，最后轻轻笑出 ee。'),
    example('sky', 'y', '/aɪ/', 'sky 和 fly 押韵。'),
    example('bunny', 'y', '/i/', 'bun · ny，小兔跳两拍。'),
  ],
}, /[^aeiou]y$/, {
  contrasts: ['fly fli flie', 'happy hapy happie', 'sky skie ski', 'bunny buny bunnie', 'dry drie dri', 'puppy pupy puppie'],
  checks: [
    sort('拍手读，拍几下？', { '一拍': 'spy cry fly', '两拍': 'candy sunny happy' }),
    pick('最后的 y 像哪个词的元音？', { pie: 'dry fry sly', bee: 'puppy funny foggy plimmy' }),
  ],
  odd: [['哪个 y 读得不一样？', 'baby my try sky', 'baby 有两拍，最后是轻轻的 ee。']],
  real: 'sly foggy', pseudo: 'plimmy',
});

station({
  id: 'ck-k', group: 'end', title: '小鸭和牛奶', label: '-ck · -k',
  tip: '一拍词，短元音紧挨着末尾的 /k/，常写 ck。milk 隔着 l，只写 k。',
  parent: '比较 duck、milk 和 book。短元音后直接接 /k/ 常写 ck。中间有辅音，或前面是元音组合时，常写 k。还要区分 bike 的 k 加不发音的 e。它是单音节词的常见规律，yak 等词是例外。',
  examples: [
    example('duck', 'ck', '/k/', '短 u 后面是 ck，两块只发一个音。'),
    example('milk', 'k', '/k/', 'l 挡在 i 和 k 中间。'),
    example('book', 'k', '/k/', '前面有 oo 这一对，只写 k。'),
    example('snack', 'ck', '/k/', '短 a 后紧跟 ck。'),
  ],
}, /(?:[aeiou]ck|[lnrs]k|ook|^yak)$/, {
  contrasts: ['duck duk duc', 'milk milck mik', 'book boock bok', 'snack snak snac', 'neck nek nekk', 'desk desck dek'],
  checks: [
    sort('最后的 /k/ 紧挨着谁？', { '短元音': 'sock lock', '辅音': 'pink desk', '元音组合': 'look cook' }),
    rhyme({ duck: 'luck pluck', neck: 'peck pleck', milk: 'silk' }),
    pick('最后一个音和谁一样？', { bike: 'tusk clock', fish: '', bag: '' }),
  ],
  odd: [['谁紧跟短元音却只写了 k？', 'yak sack rack pack', 'yak 是牦牛，它的 k 单独站，特别记住。']],
  real: 'pluck tusk', pseudo: 'pleck',
});

station({
  id: 'floss', group: 'end', title: '双胞胎读一次', label: 'ff · ll · ss · zz',
  tip: '一拍词，短元音后收尾，f、l、s、z 常写两次，只读一次。',
  parent: 'FLOSS 指短元音后紧接词尾 /f/、/l/、/s/ 常双写，/z/ 也常双写。每对表示一个音。比较 puff 和 shelf，shelf 的 f 前隔着 l，只写一次。if、bus 和 yes 要单独记。',
  examples: [
    example('puff', 'ff', '/f/', '吹一口气，两个 f 一起发音。'),
    example('hill', 'll', '/l/', '爬上小山，只读一次 l。'),
    example('kiss', 'ss', '/s/', '两个 s，合成一声嘶。'),
    example('buzz', 'zz', '/z/', '小蜜蜂嗡嗡叫，摸摸喉咙，有振动。'),
    example('bus', 's', '/s/', '例外！公交车的 s 独自坐一排。'),
  ],
}, /(?:[aeiou](?:ff|ll|ss|zz)|^(?:bus|if|yes))$/, {
  contrasts: ['puff puf pufe', 'hill hil hile', 'kiss kis kizz', 'buzz buz bus', 'mess mes mezz', 'bell bill bele'],
  checks: [
    sort('最后的音和谁相同？', { leaf: 'sniff stiff', tail: 'well fill' }),
    pick('最后的音像哪个词的开头？', { fan: 'cliff', leg: 'grill', sun: 'pass pliss' }),
    pick('读词尾，喉咙振动吗？', { '振动': 'fizz jazz', '不振动': 'miss hiss' }),
  ],
  odd: [
    ['谁没有按双写规律拼？', 'bus fuss miss mess', 'bus 是例外，末尾只有一个 s。'],
    ['谁没有按双写规律拼？', 'if puff off sniff', 'if 只写一个 f，特别记住。'],
  ],
  real: 'cliff grill', pseudo: 'pliss',
});

station({
  id: 'tch', group: 'end', title: '藏起一个 t', label: '-tch · -ch',
  tip: '一拍词，短元音后紧跟 ch 的声音，常写 tch。三个字母一个音。',
  parent: '单音节词末尾的 /tʃ/，紧接短元音常写 tch。前面有辅音或元音组合时常写 ch，如 lunch、beach。rich、much、which 都是常见例外。',
  examples: [
    example('match', 'tch', '/tʃ/', '短 a 后跟 tch，别多读一次 t。'),
    example('lunch', 'ch', '/tʃ/', '中间隔着 n，只写 ch。'),
    example('beach', 'ch', '/tʃ/', '前面有 ea 这一对。'),
    example('rich', 'ch', '/tʃ/', '例外！短 i 后只有 ch。'),
  ],
}, /(?:[aeiou]tch|[nl]ch|each|^(?:rich|much|such|which))$/, {
  contrasts: ['match mach matsh', 'lunch luntch lunsh', 'pitch pich pitsh', 'catch cach catsh', 'bench bentch bensh', 'patch pach patsh'],
  checks: [
    sort('最后的 ch 音紧挨着谁？', { '短元音': 'hatch itch', '辅音': 'inch lunch', '元音组合': 'teach beach' }),
    rhyme({ itch: 'stitch pitch', lunch: 'munch punch', catch: 'match fatch' }),
  ],
  odd: [['谁紧跟短元音却没写 tch？', 'rich pitch itch switch', 'rich 是例外，记住只写 ch。']],
  real: 'stitch munch', pseudo: 'fatch',
});

station({
  id: 'dge', group: 'end', title: '小桥的尾音', label: '-dge · -ge',
  tip: '一拍词，短元音后紧跟 j 的声音，常写 dge，像 bridge。',
  parent: '比较 badge、page、large。词尾 /dʒ/ 紧接短元音时常写 dge，d 不额外发音。长元音或其他辅音后常写 ge。末尾 e 提示 g 读软音。',
  examples: [
    example('badge', 'dge', '/dʒ/', '短 a 后面是 dge，像 jam 的开头。'),
    example('page', 'ge', '/dʒ/', 'a 说自己的名字，后面写 ge。'),
    example('bridge', 'dge', '/dʒ/', '短 i 和桥尾的 dge 紧紧挨着。'),
    example('large', 'ge', '/dʒ/', '有 r 隔开，最后写 ge。'),
  ],
}, /(?:[aeiou]dge|[nr]ge|age)$/, {
  contrasts: ['badge bage baj', 'page padge paj', 'bridge brige brij', 'cage cadge kaj', 'edge ege ej', 'fudge fuge fuj'],
  checks: [
    sort('最后的 j 音紧挨着谁？', { '短元音': 'wedge dodge', '长元音': 'stage cage', '辅音': 'large change' }),
    rhyme({ edge: 'hedge ledge', fudge: 'judge vudge', page: 'stage' }),
    pick('最后一个音像谁的开头？', { jam: 'hinge ridge', gum: '', chin: '' }),
  ],
  real: 'hedge hinge', pseudo: 'vudge',
});

station({
  id: 'oi-oy', group: 'glide', title: '硬币和玩具', label: 'oi · oy',
  tip: '嘴巴从圆到扁，coin 和 toy 滑出同一个音。词尾常用 oy。',
  parent: 'oi 和 oy 都常读 /ɔɪ/。在一个音节里，后面还有辅音时常写 oi，结尾常写 oy。toy 加 s 变成 toys，原来的一对仍在一起。',
  examples: [
    example('coin', 'oi', '/ɔɪ/', '硬币滚到 n 前面，这里写 oi。'),
    example('toy', 'oy', '/ɔɪ/', '玩具滑到了词尾，写 oy。'),
    example('point', 'oi', '/ɔɪ/', 'oi 后面还有 nt。'),
    example('joy', 'oy', '/ɔɪ/', '笑着读，跟 toy 押韵。'),
  ],
}, /(?:oi[a-z]*|oy)$/, {
  contrasts: ['coin coyn con', 'toy toi toye', 'point poynt pont', 'join joyn jon', 'boy boi boye', 'oil oyl ol'],
  checks: [
    sort('滑音后面还有辅音吗？', { '有': 'soil oil coin', '没有': 'toy joy boy' }),
    rhyme({ boil: 'foil soil', toy: 'boy soy', moist: 'hoist' }),
    vowel({ boy: 'zoip join', blue: '', cat: '' }),
  ],
  real: 'hoist soy', pseudo: 'zoip',
});

station({
  id: 'ou-ow', group: 'glide', title: '云朵和小牛', label: 'ou · ow',
  tip: '张大嘴再收圆！cloud 和 cow 都能滑。遇到 snow，试试长 o。',
  parent: '读 /aʊ/ 时，音节中常写 ou，音节末或 n、l 前也常用 ow，如 cow、brown、owl。ow 还可读 /oʊ/，ou 在 soup 里读 /uː/。先尝试读音，再放回句子核对词义。',
  examples: [
    example('cloud', 'ou', '/aʊ/', '抓一朵云，嘴巴慢慢收圆。'),
    example('cow', 'ow', '/aʊ/', '小牛的 ow 跟 cloud 里的 ou 同音。'),
    example('brown', 'ow', '/aʊ/', 'n 前也能见到滑音 ow。'),
    example('snow', 'ow', '/oʊ/', '换个声音！snow 和 go 押韵。'),
    example('soup', 'ou', '/uː/', '汤里的 ou 要记住，像 moon 里的 oo。'),
  ],
}, /(?:ou|ow)/, {
  contrasts: ['cloud clowd clod', 'cow cou caw', 'brown broun bron', 'mouth mowth moth', 'shout showt shaut', 'down doun dan'],
  checks: [
    sort('哪一个词的元音和它相同？', { cow: 'town loud out', go: 'snow slow grow', moon: 'soup group' }),
    rhyme({ shout: 'sprout out', owl: 'growl howl', snow: 'grow flow' }),
  ],
  odd: [['哪个词的 ow 和 cow 不同音？', 'blow how now wow', 'blow 和 go 押韵，ow 在这里读长 o。']],
  // An invented word with ow could have two legitimate readings.
  real: 'sprout growl',
});

station({
  id: 'au-aw', group: 'glide', title: '狮子的爪子', label: 'au · aw',
  tip: '读 sauce 和 paw，张嘴发同一个音。aw 能站在词尾。',
  parent: 'au 和 aw 在这些词里表示一个元音 /ɔ/。许多美式口音把它与 /ɑ/ 合并，两种口音都可以。au 常在词中，aw 常在词末，也可出现在 n、k 前。不要把所有 au 都读成这个音，如 aunt 有地区差异。',
  examples: [
    example('sauce', 'au', '/ɔ/', '酱汁中间藏着 au。'),
    example('paw', 'aw', '/ɔ/', '爪子伸到最后，写 aw。'),
    example('lawn', 'aw', '/ɔ/', '草坪上，aw 后面还站着 n。'),
    example('hawk', 'aw', '/ɔ/', '老鹰的 aw 后面有 k。'),
  ],
}, /(?:au|aw)/, {
  contrasts: ['sauce sawce sause', 'lawn laun lon', 'claw clau clow', 'draw drau drow', 'hawk hauk hok', 'straw strau strow'],
  checks: [
    sort('哪一对字母发 saw 里的元音？', { 'au 组合': 'launch fault sauce', 'aw 组合': 'jaw dawn hawk' }),
    vowel({ saw: 'haunt vault dawp', cow: '', go: '' }),
    rhyme({ lawn: 'yawn dawn', jaw: 'claw straw' }),
  ],
  real: 'haunt yawn', pseudo: 'dawp',
});

station({
  id: 'le', group: 'glide', title: '轻轻的最后一拍', label: '-le',
  tip: '辅音字母带上 le，常常多一拍。读 ap · ple，最后一拍轻一点。',
  parent: '通常把末尾辅音字母和 le 一起分出来，如 ta · ble、can · dle，末尾轻读 /əl/ 或成音节的 /l/。比较 pale，l 前是元音字母 a，末尾的 e 帮 a 读出名字。',
  examples: [
    example('apple', 'le', '/əl/', 'ap · ple，一颗苹果拍两下。'),
    example('table', 'le', '/əl/', 'ta · ble，最后一拍轻读。'),
    example('candle', 'le', '/əl/', 'can · dle，d 带着 le。'),
    example('pale', 'l', '/l/', '只有一拍！l 前面是 a。'),
  ],
}, /le$/, {
  contrasts: ['apple aple appel', 'table tabel tabul', 'candle candel candul', 'bubble buble bubbel', 'little litle littel', 'bottle botle bottel'],
  checks: [
    sort('le 前面站着什么字母？', { '辅音': 'apple table puzzle', '元音': 'pale sale scale' }),
    pick('拍手读，拍几下？', { '一拍': 'pale scale', '两拍': 'little dimple fumble skimple', '三拍': 'pineapple' }),
  ],
  real: 'dimple fumble', pseudo: 'skimple',
});

station({
  id: 'ed', group: 'glide', title: '昨天做了什么', label: '-ed',
  tip: '先听原来的尾音。t、d 后多一拍。其余不振动接 t，振动接 d。',
  parent: '规则动词过去式看原形的最后一个音。/t/、/d/ 后读 /ɪd/，其余清音后读 /t/，浊音和元音后读 /d/。摸着喉咙比较 wash 的 /ʃ/ 和 play 的 /eɪ/。注意有些词末的 ed 并非过去式，如 red。',
  examples: [
    example('jumped', 'ed', '/t/', 'jump 最后是 p，喉咙不振动，接 t。'),
    example('played', 'ed', '/d/', 'play 最后的元音会振动，接 d。'),
    example('wanted', 'ed', '/ɪd/', 'want 末尾是 t，want 加 ed 读两拍。'),
    example('landed', 'ed', '/ɪd/', 'land 末尾是 d，land 加 ed 读两拍。'),
  ],
}, /^(?:jump|play|want|land|help|clean|need|paint|fold|wash|hugg|fill|look|cook|whisk|vimp|call|smil|humm|zimm|rest|rent|start)ed$/, {
  contrasts: ['jumped jumpt jumpd', 'played playd plaid', 'wanted wantid wantd', 'landed landid landd', 'helped helpt helpd', 'cleaned cleand cleant'],
  checks: [
    sort('加上 ed，多一拍吗？', { '多一拍': 'needed painted folded', '拍数不变': 'washed hugged filled' }),
    pick('哪一个 ed 和它读法相同？', {
      jumped: 'looked cooked whisked vimped',
      played: 'called smiled hummed zimmed',
      wanted: 'rested rented',
    }),
  ],
  odd: [['哪个 ed 多了一拍？', 'started walked laughed missed', 'start 是 t 收尾，加了 ed 要多读一拍。']],
  real: 'whisked hummed rented', pseudo: 'vimped zimmed',
});

station({
  id: 's-es', group: 'glide', title: '一只变好多只', label: '-s · -es',
  tip: '嘶嘶、沙沙声后多一拍。其余不振动接 s，振动接 z。',
  parent: '规则复数和动词第三人称单数看原词的尾音。/s z ʃ ʒ tʃ dʒ/ 后加一拍 /ɪz/。其余清音后读 /s/，浊音和元音后读 /z/。听音和看拼写要分开，如 cakes 的末尾读 /s/，roses 读 /ɪz/。',
  examples: [
    example('cats', 's', '/s/', 'cat 的 t 不振动，接一声嘶。'),
    example('dogs', 's', '/z/', 'dog 的 g 有振动，接蜜蜂的嗡嗡声。'),
    example('buses', 'es', '/ɪz/', 'bus 已经有 s，再来一拍。'),
    example('dishes', 'es', '/ɪz/', 'dish 末尾是 sh，再来一拍。'),
  ],
}, /^(?:(?:cat|dog|cup|pig|book|egg|toy|duck|boat|grape|glep|pen|bug|hen|vob)s|(?:bus|dish|box|watch|brush|fox|match|bush|fesh|bench)es)$/, {
  contrasts: ['cats catz cates', 'dogs dogz doges', 'boxes boxis boxs', 'dishes dishs dishis', 'cups cupz cupes', 'pigs pigz piges'],
  checks: [
    sort('变成好多只，多一拍吗？', { '多一拍': 'boxes watches brushes', '拍数不变': 'books eggs toys' }),
    pick('哪个复数词尾读得一样？', {
      cats: 'ducks boats grapes gleps',
      dogs: 'pens bugs hens vobs',
      buses: 'foxes matches bushes feshes',
    }),
  ],
  odd: [['哪个词变成复数多了一拍？', 'benches frogs cups hats', 'bench 的 ch 后面要多读一拍。']],
  real: 'grapes hens bushes', pseudo: 'gleps vobs feshes',
});
