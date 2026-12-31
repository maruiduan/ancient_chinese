// Map the regular sounds first, then notice the part to remember.
// The characters are memory cues. They do not claim to explain word origins.
function character(word, focus, sound, name, hint) {
  return { word, focus, sound, character: name, hint };
}

export const heartRules = [
  {
    id: 'heart-v', group: 'heart', title: '站岗的 e', label: 'have · give',
    tip: '词尾的 v 常请 e 来站岗。这两个词的元音都读短音。',
    parent: '英语单词很少以字母 v 收尾，常用 ve 来写末尾的 /v/。试着对读 have 和 save、give 和 five。都带着 e，前面的元音有时短，有时长。',
    examples: [
      character('have', 've', '/v/', '小卫兵', 'e 悄悄守着 v，a 还像 cat 里的 a。'),
      character('give', 've', '/v/', '快递员', '给 v 送一个安静的 e，i 还像 pig 里的 i。'),
    ],
  },
  {
    id: 'heart-ome', group: 'heart', title: '两颗小鼓', label: 'come · some',
    tip: '跟着鼓声念 come、some、drum。三个词押韵！',
    parent: '让孩子先读出 c 或 s，再找出结尾的 /m/。这两个词的 o 都读 /ʌ/，e 不出声。拿 home 对比，帮孩子记牢两种读法。',
    examples: [
      character('come', 'o', '/ʌ/', '小向导', '跟我来！记住 o 发 cup 里的短音。'),
      character('some', 'o', '/ʌ/', '分果师', '分一些给你。记住 some 和 come 同韵。'),
    ],
  },
  {
    id: 'heart-oo', group: 'heart', title: '三个长音', label: 'do · you · two',
    tip: '读 do、you、two，尾音都像 moon 里的 oo。',
    parent: '分别找出开头的 /d/、/j/、/t/，再看 /uː/ 写在哪儿。two 的 w 已经不发音，和 twin、twice 放在一起记。听音点选时用词义分开 two、too 和 to。',
    examples: [
      character('do', 'o', '/uː/', '运动员', '做个动作！记住 do 里的 o 像 zoo 里的 oo。'),
      character('you', 'ou', '/uː/', '小镜子', '镜子里是你。记住 ou 拉长，和 blue 押韵。'),
      character('two', 'o', '/uː/', '双胞胎', 'two 和 twin 都有 tw。two 的 w 躲起来了！'),
    ],
  },
  {
    id: 'heart-small', group: 'heart', title: '轻声小队', label: 'the · of · was',
    tip: '把小词放回句子里。听听哪里轻，哪里让喉咙振动。',
    parent: '常用小词在句子里常轻读。the cat 常读 /ðə/ 开头，the apple 常读 /ði/ 开头，强调时也可拉长。of 常读 /əv/。was 的元音随口音、重音而变，词尾是 /z/。',
    examples: [
      { ...character('the', 'e', '/ə/', '耳语者', 'the cat 里的 e 轻轻读。单独读也能听到长音。'), audioText: 'the cat' },
      character('of', 'f', '/v/', '小裁缝', '缝出 a cup of milk。记住 f 发 vest 的开头音。'),
      character('was', 's', '/z/', '小闹钟', '记住 a 不像 cat 里的 a，s 像 zoo 的开头。'),
    ],
  },
  {
    id: 'heart-odd', group: 'heart', title: '藏起来的音', label: 'said · one',
    tip: '这两个词要特别记。先找你认得的音。',
    parent: 'said 保留 /s/ 和 /d/，中间的 ai 读 /ɛ/。one 和 won 在常见美式英语里同音，起头有 /w/，结尾能看见 n。边读边指，再听音选出正确的词。',
    examples: [
      character('said', 'ai', '/ɛ/', '小喇叭', '记住 ai 发 red 里的短音。said 和 bed 押韵！'),
      character('one', 'o', '/wʌ/', '独角兽', '记住数字一。听得到 win 的开头，却看不见 w。'),
    ],
  },
];

export function matchesHeart(ruleId, word) {
  return heartRules.some(rule => rule.id === ruleId && rule.examples.some(ex => ex.word === word));
}

// A short phrase disambiguates homophones in audio cues. In a decoding
// question the reference words can be heard without playing the target.
const contrasts = {
  have: ['hav hive'],
  give: ['giv gave'],
  come: ['com came'],
  some: ['sum som', '一些', 'Some. Some milk.'],
  do: ['due dew', '做', 'Do. Do a dance.'],
  you: ['yew ewe', '你', 'You. I see you.'],
  two: ['to too', '两个', 'Two. Two cats.'],
  the: ['thuh thee', '', 'The. The cat.'],
  of: ['off ov'],
  was: ['wuz waz'],
  said: ['sed sad'],
  one: ['won wun', '一个', 'One. One hat.'],
};

// Each row targets a sound in one word, checks it from a second angle,
// then asks the reader to find it among words with a similar spelling.
const questions = {
  have: [
    ['a 听起来像哪个词里的 a？', 'cat', 'save', 'car'],
    ['结尾的 e 在做什么？', '守着 v', '让 a 读名字', '自己出声'],
    ['哪个词的 a 没读字母名？', 'wave', 'cave', 'save'],
  ],
  give: [
    ['i 听起来像哪个词里的 i？', 'pig', 'five', 'bird'],
    ['最后一个音和哪个词一样？', 'wave', 'leaf', 'fish'],
    ['哪个词的 i 没读字母名？', 'five', 'dive', 'hive'],
  ],
  come: [
    ['哪个词和它押韵？', 'drum', 'dome', 'ham'],
    ['中间的音和哪个词一样？', 'sun', 'home', 'cat'],
    ['哪个词的 o 没读字母名？', 'home', 'dome', 'bone'],
  ],
  some: [
    ['哪个词和它押韵？', 'gum', 'home', 'jam'],
    ['中间的音和哪个词一样？', 'cup', 'rose', 'sit'],
    ['哪个词的 o 没读字母名？', 'nose', 'stone', 'rope'],
  ],
  do: [
    ['哪个词和它押韵？', 'blue', 'go', 'dog'],
    ['o 的声音像哪个词的元音？', 'moon', 'book', 'boat'],
    ['哪个词的 o 和 zoo 里的 oo 同音？', 'go', 'no', 'so'],
  ],
  you: [
    ['哪个词和它押韵？', 'zoo', 'cow', 'toe'],
    ['开头的音和哪个词一样？', 'yes', 'out', 'we'],
    ['哪个词的 ou 和 moon 里的 oo 同音？', 'out', 'loud', 'house'],
  ],
  two: [
    ['哪个词和它押韵？', 'shoe', 'snow', 'ten'],
    ['哪个字母藏着没出声？', 'w', 't', 'o'],
    ['哪个词的 w 没有发音？', 'twin', 'twist', 'twice'],
  ],
  the: [
    ['开头的音和哪个词一样？', 'this', 'thin', 'sun'],
    ['平常说 the cat，e 怎么读？', '轻轻带过', '像 cat 的 a', '像 bed 的 e'],
    ['哪个词的 th 像 this 的开头？', 'thin', 'three', 'thumb'],
  ],
  of: [
    ['最后一个音和哪个词一样？', 'love', 'off', 'on'],
    ['f 的声音像哪个词的开头？', 'vest', 'fox', 'zoo'],
    ['哪个词的 f 会让喉咙振动？', 'if', 'leaf', 'off'],
  ],
  was: [
    ['最后一个音和哪个词一样？', 'is', 'bus', 'wish'],
    ['s 的声音像哪个词的开头？', 'zoo', 'sun', 'shoe'],
    ['哪个词的 s 读起来像蜜蜂嗡嗡？', 'gas', 'yes', 'bus'],
  ],
  said: [
    ['哪个词和它押韵？', 'bed', 'paid', 'kid'],
    ['ai 的声音像哪个词的元音？', 'red', 'rain', 'sit'],
    ['哪个词里的 ai 和 rain 读法不同？', 'train', 'paint', 'tail'],
  ],
  one: [
    ['哪个词和它押韵？', 'sun', 'stone', 'on'],
    ['开头的音和哪个词一样？', 'win', 'open', 'nose'],
    ['哪个词开头像 win，却没有 w？', 'only', 'old', 'on'],
  ],
};

export const heartItems = heartRules.flatMap(({ id: ruleId, group, examples }) =>
  examples.flatMap(({ word, hint }) => {
    const base = { group, ruleId, word, audioText: word, hint };
    const [alternatives, meaning, audioText = word] = contrasts[word];
    const [sound, detail, [prompt, ...decoys]] = questions[word];
    const pick = (id, [prompt, answer, ...decoys]) => {
      const choices = [answer, ...decoys];
      const item = { ...base, id, kind: 'pick', prompt, answer, decoys };
      if (choices.every(choice => /^[a-z]{2,}$/.test(choice))) {
        item.choiceAudio = Object.fromEntries(choices.map(choice => [choice, { audioText: choice }]));
      }
      return item;
    };
    return [
      { ...base, id: `heart-${word}-match`, kind: 'match', cue: 'audio', audioText,
        prompt: meaning ? `听音，选出「${meaning}」的拼法` : '听音，选出正确的拼法',
        answer: word, decoys: alternatives.split(' ') },
      pick(`heart-${word}-sound`, sound),
      pick(`heart-${word}-detail`, detail),
      { ...base, id: `heart-${word}-odd`, kind: 'odd', prompt, word: '', answer: word, decoys },
    ];
  })
);
