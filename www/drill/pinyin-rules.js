// The shared modules publish globals in a browser and CommonJS exports in Node.
import * as spelling from '../shared/pinyin-rules.js';
import * as readings from '../pinyin/reflex/words.js';
import * as recordings from '../shared/pinyin-audio.js';

const { LuccaPinyinRules: rules } = spelling.default ?? globalThis;
const { ReflexWords } = readings.default ?? globalThis;
const { LuccaPinyinAudio: audio } = recordings.default ?? globalThis;

export const topics = [
  ['py-single', 0, '单韵母', '看口形，听声调'],
  ['py-initial', 0, '声母', '听音节开头的声音'],
  ['py-two', 1, '两拼音节', '声母和韵母连成一个音节'],
  ['py-three', 1, '三拼音节', '带上介母，一口读出'],
  ['py-compound', 2, '复韵母', '换口形时声音别断'],
  ['py-nasal', 3, '鼻韵母', '听清韵尾 n 和 ng'],
  ['py-whole', 4, '整体认读', '看到完整音节就读出来'],
  ['py-tone', 4, '标调规则', '声调应该标在哪里'],
].map(([id, level, name, description]) => ({ id, level, name, description }));

// Each row ends with demonstration, additional practice and held-out recordings.
// The last set must never be used as an earlier demonstration or audio distractor.
const lessons = [
  ['single', 'single-vowels', '单韵母', 'a o e · i u ü',
    '张大嘴 a，圆圆嘴 o。读 i 再把嘴唇拢圆，就变成 ü。',
    '先听清六个韵母，再看声调。一声平，二声扬，三声拐弯，四声降。这里练单个韵母，i、u、ü 独立成音节时写 yi、wu、yu。',
    'a1 o1 e2 yi1 wu3 yu2', 'a4 o2 e4 yi4 wu1 yu3', 'a2 a3 e1 o4'],

  ['initial', 'start', '听开头', 'b p · d t',
    '把手心放到嘴前。读 p、t 时，气流比 b、d 强。',
    '先听整个音节，再找开头的声母。b、p、m 先合嘴唇，f 用上牙轻碰下唇。n 让气流从鼻腔走，l 从舌头两侧走。听完点出声母。',
    'ba1 pa2 ma1 fa3 da4 tu3 ni3 la1', 'ba4 pa4 ma3 fa1 da3 ta1 ni2 li2', 'pi2 tan2 mu4 ti2'],
  ['initial', 'middle', '舌头往哪儿放', 'g k · j q',
    'g、k、h 用舌根。读 j、q、x 时，舌尖靠近下牙。',
    '用手心比较 g 与 k、j 与 q 的送气。听完整个音节，选出开头的声母。别在声母后拖一个长长的韵母。',
    'ge1 ke3 he2 ji1 qi1 xi1', 'gu3 ku1 hu2 ji2 qi2 xi4', 'ke4 he1 ji3 qi4'],
  ['initial', 'flat', '平舌音', 'z · c · s',
    '舌尖向前，靠近上门牙背。试试 sān。',
    'z、c、s 发音位置靠前。c 送气比 z 强，s 可以把气流持续送出来。听 sān 和 shān，注意舌尖移动了没有。',
    'zu2 ca1 se4', 'san1 can1 zao3', 'cai4 zuo2 sen1 sao3'],
  ['initial', 'curl', '翘舌音', 'zh ch sh r',
    '舌尖往上抬一点。听 shān 和 sān 的开头。',
    '舌尖靠近上牙床后面的硬腭前部。zh、ch、sh 都用两个字母写一个声母，看清有没有 h。r 是一个字母。',
    'zhu1 che1 shu1 ru4', 'zhu2 shan1 ran2 chan2', 'zhen1 chang2 sheng1 ren2'],
  ['initial', 'yw', '找开头的字母', 'y · w',
    '小 i 带出 y，小 u 带出 w。看 yá、wā，开头写谁？',
    '按教材把 y、w 放在声母区辨认。没有声母时，i、u 起头的韵母常用 y、w 开头，如 ia 写 ya，ua 写 wa。别把 y、w 和后面的音分开念。',
    'ya1 wa1 ya2 wo3', 'wan1 wei3 wai4 yang2', 'yao3 wen4 you4 wang2'],

  ['two', 'two-simple', '两拼成一声', 'b + à',
    '开头轻短，后面响亮。看到 bà 就一口读出来。',
    '刚开始可以把声母和带调韵母靠近，听熟后直接读整个音节。点选时要看清声调。别把读字母的呼读音夹在中间。',
    'ba4 ma3 tu4 lu4', 'bi3 li3 da2 du2 fa1 bu4', 'mi3 ku4 po1 gu1'],
  ['two', 'two-dots', 'ü 的两点', 'nü · lü · ju',
    'ü 遇到 j、q、x 就摘帽子，遇到 n、l 要留两点。',
    'j、q、x 后的 ü 省写两点，仍读 ü。n、l 后既有 u 又有 ü，不能省。比较 lù 和 lǜ。“绿”选 lǜ，“去”选 qù。',
    'nv3 lv4 ju1 qu4 xu1', 'lv2 ju3 qu1 xu3', 'lv3 ju2 qu3 xu4'],

  ['three', 'three-i', '中间的 i', 'j + i + ā',
    '让 i 很快地滑过去，jiā 一口读完。',
    'i 在中间做介母。先比较 jī 和 jiā，再直接认读 jiā、tiān 等完整音节。分块用来检查有没有漏掉 i，练熟后不用逐块读。',
    'jia1 xiao3 tian1 liang3', 'xia4 tiao2 qian2 jiang1', 'jia3 niao3 nian2 xiang4'],
  ['three', 'three-round', '圆嘴滑过去', 'u · ü',
    '读 huā 时嘴唇先拢圆。别丢了中间的小 u。',
    '三拼中的介母很短，一口气连读。huā 的介母是 u，xuǎn 的介母是 ü，跟在 x 后面省写两点。比较 huā、hā 和 hū。',
    'hua1 guo3 kuai4 xuan3 shuang1', 'gua1 duo1 guan1 juan3 huang2', 'hua2 chuan2 huan1 quan2'],

  ['compound', 'pairs', '口形滑一滑', 'ai ei · ao ou',
    '从第一个口形滑到第二个口形，只发一声。',
    '复韵母只有一个音节的节拍。先听 bái 和 bēi，再听 dāo 和 dōu。口形有变化，中间没有停顿。',
    'bai2 fei1 dao1 gou3', 'kai1 mei3 lao3 shou3', 'lai2 bei3 pao3 tou2'],
  ['compound', 'iu', '先展嘴，再拢圆', 'iu',
    '读 niú，从 i 的口形开始，再把嘴拢圆。',
    'iou 跟声母相拼时缩写为 iu。听 liú 的收尾，和 ui 区分。对比 liú 和 duì，看看最后一个字母是谁。',
    'liu2 jiu3 qiu1 niu2', 'diu1 xiu1 liu3 jiu4', 'niu3 qiu2 xiu4 liu1'],
  ['compound', 'ui', '先拢圆，再展嘴', 'ui',
    '读 shuǐ，嘴唇先拢圆，再向两边展开。',
    'uei 跟声母相拼时缩写为 ui。用手势提示先圆后展，听 duì 的收尾，再试试 iu 的相反次序。',
    'shui3 dui4 gui1 hui2', 'tui1 sui4 zui4 zhui1', 'cui4 chui1 dui1 kui2'],
  ['compound', 'ie', '听清起点', 'ie · üe · er',
    'ie 展嘴起，üe 圆嘴起。er 要把舌尖抬起来。',
    '比较 xiě 和 xuě。üe 在 j、q、x 后写成 ue，在 n、l 后保留两点。er 是特殊韵母，能独立成音节，如 ér。',
    'xie3 jie3 lve4 xue2 er2', 'bie2 lie4 jue2 xue3 er3', 'tie1 mie4 que4 er4'],

  ['nasal', 'front', '前鼻韵母', 'an · in',
    '读到 n，舌尖轻轻抵住上牙床。',
    'an、en、in、un、ün 收尾在嘴巴前面。un 在 chūn 中是 uen 的省写，在 jūn 中是 ün 省掉了两点。',
    'ban1 ben3 xin1 chun1 jun1', 'san1 men2 jin1 cun1 qun2', 'lan2 fen1 lin2 xun2'],
  ['nasal', 'back', '后鼻韵母', 'ang · ing',
    '读到 ng，抬起舌根，舌尖放松。',
    '比较 xīn、xīng，bān、bāng。ang、eng、ing、ong 里的 ng 一起表示一个后鼻音，声音从鼻子出来，末尾不要再加一声“哥”。',
    'bang1 feng1 xing1 dong1', 'tang2 peng2 ming2 hong2', 'mang2 deng1 ping2 chong2'],

  ['whole', 'whole-tip', '一眼读出', 'zhi · zi',
    '看到 zhī 就直接读。尾巴上的 i 不读成“衣”。',
    'zhi、chi、shi、ri、zi、ci、si 里的 i 表示的声音和 yī 不同。先比较平舌、翘舌，再一眼认出整个音节，看清结尾的 i。',
    'zhi1 chi1 shi1 ri4 zi3 ci2 si1', 'zhi3 chi3 shi2 zi4 ci4 si4', 'zhi2 chi2 shi4 ci3'],
  ['whole', 'whole-zero', '开头有 y 或 w', 'yi · wu · yu',
    '把音节整个记住。小 ü 变成 yu，两点藏起来。',
    '这一组有 yi、wu、yu、ye、yue、yuan、yin、yun、ying。独立成音节时要按这些形式拼写。随机点一个，不看汉字就读，最后再听录音核对。',
    'yi1 wu3 yu2 ye4 yue4 yuan2 yin1 yun2 ying3', 'yi3 wu2 yu3 ye3 yuan4 yun4 ying1', 'ye2 yuan3 yin2 ying2'],

  ['tone', 'tone-vowel', '调号坐在哪儿', 'a · o · e',
    '先找 a。没有 a，再找 o 或 e。',
    '调号放在主要元音上。qiáo 虽有三个元音字母，也先找 a。huǒ 标在 o 上，xiě 标在 e 上。轻声不标调。选拼音时既要看声调，也要看调号的位置。',
    'bao1 huo3 xie3 qiao2 hou4', 'hao3 zhuo1 dian3 shuo1 mei4', 'mao1 guo2 tian2 zou3'],
  ['tone', 'tone-iu', '调号跟着后一个', 'iú · uǐ',
    'i、u 并排，调号标在后。给 i 标调，先去掉点。',
    '比较 liù 和 huì。iu、ui 是缩写，标调时看两者最后的字母。ü 自己带的两点要保留，如 nǚ。',
    'liu4 hui4 jiu3 shui3', 'dui4 qiu1 gui4 xiu1', 'sui1 xiu3 kui1 zhui4']
];

// Additional minimal pairs and transfer characters beyond the Grade 1 reader.
const chars = new Map([...ReflexWords].reverse().map(({ key, char }) => [key, char]));
for (const entry of `
喔o1 啊a4 哦o2 啊a2 啊a3 婀e1 哦o4 谈tan2 擦ca1 扫sao3 然ran2 蝉chan2 咬yao3
米mi3 裤ku4 坡po1 姑gu1 旅lv3 橘ju2 序xu4 甲jia3 卷juan3 滑hua2 欢huan1 全quan2
休xiu1 扭niu3 球qiu2 秀xiu4 溜liu1 龟gui1 推tui1 岁sui4 追zhui1 翠cui4 吹chui1
葵kui2 决jue2 贴tie1 灭mie4 雀que4 分fen1 糖tang2 灯deng1 直zhi2 池chi2 此ci3
远yuan3 银yin2 赢ying2 猫mao1 走zou3 贵gui4 虽sui1 朽xiu3 亏kui1 坠zhui4
`.trim().split(/\s+/)) chars.set(entry.slice(1), entry[0]);

const vowels = { yi: 'i', wu: 'u', yu: 'ü' };
function card(audioKey, group) {
  const audioText = chars.get(audioKey);
  if (!audioText || !audio.has(audioKey)) throw new Error('缺少例字或录音 ' + audioKey);
  const key = audioKey.slice(0, -1);
  // i, u and ü alone use the same recordings as their whole-syllable spellings.
  const base = (group === 'py-single' && vowels[key]) || key.replace('v', 'ü');
  const tone = Number(audioKey.at(-1));
  const { i: onset, f: final } = rules.split(base);
  const word = rules.mark(base, tone);
  return { audioKey, audioText, base, tone, onset, final, word };
}

function demo(c, group) {
  const { word, onset, base, audioKey, audioText } = c;
  const end = word.slice(onset.length);
  let focus = end, parts = [onset, end].filter(Boolean);
  let hint = '';
  if (group === 'py-single' || group === 'py-whole') {
    parts = [word];
    focus = word;
  } else if (group === 'py-initial') {
    focus = onset;
  } else if (group === 'py-three') {
    focus = end[0];
    parts = [onset, focus, end.slice(1)];
  } else if (group === 'py-tone') {
    const at = [...word].findIndex((ch, i) => ch !== base[i]);
    focus = word[at];
    parts = [word.slice(0, at), focus, word.slice(at + 1)].filter(Boolean);
    hint = '调号标在 ' + base[at] + ' 上。';
  }
  if (/^[jqxy]u/.test(base)) hint = '这里的 u 读 ü，两点省掉了。';
  if (base.includes('ü')) hint = '看清 ü 上的两点，嘴唇要拢圆。';
  return { word, focus, parts, sound: audioText, audioKey, audioText, hint };
}

const contrasts = [
  ['b', 'p'], ['d', 't'], ['n', 'l'], ['g', 'k'], ['j', 'q'],
  ['z', 'zh'], ['c', 'ch'], ['s', 'sh'], ['an', 'ang'], ['en', 'eng'], ['in', 'ing'],
  ['u', 'ü'], ['iu', 'ui'], ['ei', 'ie'], ['ai', 'ei'], ['ao', 'ou'],
];
const closePair = (a, b) => a !== b && contrasts.some(pair => pair.includes(a) && pair.includes(b));

// A single recording for a rapid same/different check. Do not show a matching
// character or require a child to read three Chinese words to decode one syllable.
function reading(c, pool, match) {
  function rank(p) {
    const sameOnset = c.onset === p.onset, sameFinal = c.final === p.final;
    const contrast = (sameOnset && closePair(c.final, p.final))
      || (sameFinal && closePair(c.onset, p.onset));
    return Number(contrast) * 8 + Number(c.tone === p.tone) * 3 + Number(c.base === p.base) * 2
      + Number(sameOnset) * 2 + Number(sameFinal) * 2;
  }
  let probe = c;
  if (!match) {
    let best = -1;
    for (const p of pool) {
      if (p.audioKey === c.audioKey) continue;
      const score = rank(p);
      if (score > best) { best = score; probe = p; }
    }
  }
  return {
    kind: 'pick', word: c.word, prompt: '一口读出，和录音一样吗？',
    answer: match ? '一样' : '不一样', decoys: [match ? '不一样' : '一样'],
    probeKey: probe.audioKey, probeText: probe.audioText, probeWord: probe.word,
    hint: match ? '读作 ' + c.word + '。' : '录音是 ' + probe.word + '。再听 ' + c.word + '。',
  };
}

const contexts = {
  du2: '读书', lv4: '绿色', qu1: '小区', tiao2: '面条', tou2: '头发', liu1: '溜冰',
  bie2: '别人', hong2: '红色', yu3: '下雨', ying1: '应该', hui4: '开会', hao3: '好人',
};
const initialSets = [
  'b p m f', 'd t n l', 'g k h', 'j q x', 'z zh c ch', 's sh r', 'y w i u',
].map(row => row.split(' '));

// Each four-way choice crosses one sound contrast with one tone contrast.
// Neither the repeated sound nor the repeated tone alone identifies the answer.
const soundSets = [
  'i ü u', 'a o e u', 'ba pa ma', 'tu du', 'lu lü', 'bi pi', 'li ni', 'da ba', 'fa ma',
  'bu pu', 'ku gu hu', 'nü nu', 'ju qu xu', 'jia xia', 'xiao jiao', 'tian dian', 'liang lian',
  'tiao qiao', 'qian qiang', 'jiang jian', 'niao liao', 'xiang xian', 'hua ha', 'guo gou duo',
  'kuai kai', 'xuan xian', 'shuang shang', 'gua ga', 'duo dou', 'guan gan', 'juan jian',
  'huang hang', 'chuan cheng', 'quan qian', 'bai pai', 'fei pei', 'dao dou', 'gou kou',
  'kai gai', 'mei mai', 'lao lou', 'shou sou', 'bei bai', 'tou hou', 'liu lou', 'jiu jiao',
  'qiu jiu liu', 'niu liu', 'diu jiu', 'xiu xie', 'shui sui', 'dui tui hui', 'gui hui', 'zui zhui sui',
  'chui zhui tui', 'kui hui', 'xie xue', 'jie jue', 'lüe lie jie', 'er e', 'bie jie', 'mie nie',
  'ban bang', 'ben beng', 'xin xing', 'chun cun', 'jun qun xun yun', 'san sang', 'men meng',
  'jin jing', 'fen feng peng', 'dong tong', 'tang teng', 'peng pen', 'ming min', 'hong heng',
  'deng ding', 'chong cong', 'zhi zi', 'chi ci si shi', 'shi si zi', 'ri zi', 'yi yu wu',
  'ye yue', 'yuan yun', 'yin ying yun', 'bao pao', 'huo hou', 'qiao jiao', 'hao hou',
  'zhuo zhao', 'shuo shou', 'zou zhou',
].map(row => row.split(' '));
const toneContrasts = [[4, 2, 3], [3, 1, 4], [2, 4, 1], [1, 3, 2]];
function recorded(base, tone) {
  const key = { i: 'yi', u: 'wu', ü: 'yu' }[base] || base.replace('ü', 'v');
  return audio.has(key + tone);
}

function soundDecoys(c) {
  let alternate;
  for (const set of soundSets) {
    if (!set.includes(c.base)) continue;
    for (const other of set) {
      if (other === c.base || !recorded(other, c.tone)) continue;
      for (const tone of toneContrasts[c.tone - 1]) {
        const choices = [rules.mark(c.base, tone), rules.mark(other, c.tone), rules.mark(other, tone)];
        if (choices.some(word => reserved.has(word)) || !recorded(other, tone)) continue;
        if (recorded(c.base, tone)) return choices;
        // Some bases, e.g. ri, only have one recorded tone. A wrong tone
        // still works as a visual contrast. Decoys are never read aloud.
        alternate ??= choices;
      }
    }
  }
  if (alternate) return alternate;
  throw new Error('缺少易混音节 ' + c.word);
}

function matchTask(c, group, visible) {
  if (group === 'py-initial') {
    const answer = c.onset;
    const decoys = initialSets.find(set => set.includes(answer)).filter(x => x !== answer);
    const prompt = /^[yw]/.test(answer) ? '听音节，选开头的字母' : '听音节，选声母';
    return {
      kind: 'match', cue: 'audio', word: c.word, prompt, answer, decoys,
      hint: c.word + ' 的开头是 ' + answer + '。',
    };
  }
  const single = group === 'py-single';
  const character = visible && !single;
  const context = character && contexts[c.audioKey];
  const prompt = single ? '听一听，选带调的单韵母'
    : context ? '选出“' + context + '”里这个字的拼音'
    : (character ? '看字' : '听音') + '，选带调的拼音';
  return {
    kind: 'match', cue: character ? 'character' : 'audio', word: character ? c.audioText : c.word,
    prompt, answer: c.word, decoys: soundDecoys(c),
    hint: single ? '这个韵母读 ' + c.word + '。' : c.audioText + ' 读 ' + c.word + '。',
  };
}

function toneTask(c) {
  const { base, word, tone } = c;
  const vowels = [...base].map((ch, i) => 'aeiouü'.includes(ch) ? i : -1).filter(i => i !== -1);
  const position = vowels.find(i => base[i] !== word[i]);
  const elsewhere = vowels.filter(i => i !== position)
    .map(i => base.slice(0, i) + rules.mark(base[i], tone) + base.slice(i + 1));
  if (elsewhere.length < 2) {
    const contrast = toneContrasts[tone - 1].map(t => rules.mark(base, t)).find(w => !reserved.has(w));
    if (!contrast) throw new Error('缺少易混声调 ' + word);
    elsewhere.push(contrast);
  }
  return {
    kind: 'pick', word: base, prompt: '选出标对了第' + '一二三四'[tone - 1] + '声的拼音',
    answer: word, decoys: elsewhere, hint: '调号标在 ' + base[position] + ' 上。',
  };
}

// Use familiar characters with distinct readings for the reverse direction.
const characterSets = [
  '爸八妈马', '你泥梨里', '七棋级', '三山双', '竹足猪', '鸭牙蛙', '路驴兔',
  '家下小', '花瓜果', '白飞美', '九就牛', '水对岁', '写雪学', '心星今',
  '班帮本', '纸尺子', '五无鱼', '夜月也', '云运原院',
];

const bins = {
  'py-flat': ['平舌音', '翘舌音'], 'py-curl': ['翘舌音', '平舌音'],
  'py-front': ['前鼻韵母', '后鼻韵母'], 'py-back': ['后鼻韵母', '前鼻韵母'],
};

export const pinyinRules = [], pinyinItems = [];
const stations = lessons.map(([family, station, title, label, tip, parent, demoKeys, moreKeys, heldOut]) => {
  const group = 'py-' + family, id = 'py-' + station;
  const parse = keys => keys.split(' ').map(key => card(key, group));
  const examples = parse(demoKeys);
  pinyinRules.push({ id, group, title, label, tip, parent, examples: examples.map(c => demo(c, group)) });
  return { group, id, regular: [...examples, ...parse(moreKeys)], transfer: parse(heldOut) };
});
const regularSyllables = stations.filter(s => s.group !== 'py-single').flatMap(s => s.regular);
const reserved = new Set(stations.flatMap(s => s.transfer.map(c => c.word)));
for (const { group, id, regular, transfer } of stations) {
  function add(c, task, heldOut = false) {
    pinyinItems.push({
      id: [id, c.audioKey, task.kind, task.probeKey].filter(Boolean).join('-'), group, ruleId: id, ...task,
      audioKey: c.audioKey, audioText: c.audioText, ...(heldOut && { transfer: 'real' }),
    });
  }
  const pool = group === 'py-single' ? regular : regularSyllables;
  function decode(c, match) {
    return group === 'py-tone' ? toneTask(c) : reading(c, pool, match);
  }
  regular.forEach((c, i) => {
    // A familiar written syllable can be paired with either sound. Memorizing a
    // fixed yes/no response for the print alone would defeat the listening task.
    add(c, decode(c, true));
    if (group !== 'py-tone') add(c, decode(c, false));
    add(c, matchTask(c, group, i % 2 === 1));
    const set = characterSets.find(row => row.includes(c.audioText));
    if (set && group !== 'py-tone' && group !== 'py-single') {
      add(c, {
        kind: 'pick', cue: 'pinyin', word: c.word, prompt: '读拼音，选汉字',
        answer: c.audioText, decoys: [...set].filter(char => char !== c.audioText),
        hint: c.audioText + ' 读 ' + c.word + '。',
      });
    }
    if (bins[id]) {
      const [answer, other] = bins[id];
      const cue = group === 'py-initial' ? c.onset : /^[jqx]un$/.test(c.base) ? 'ün' : c.final;
      add(c, {
        kind: 'sort', word: c.word, prompt: '一口读出，再分一分',
        answer, decoys: [other], hint: cue + ' 是' + answer + '。',
      });
    }
  });
  // One direction per held-out syllable, so the other direction cannot prime it.
  transfer.forEach((c, i) => {
    add(c, i % 2 ? matchTask(c, group, i === 3) : decode(c, i === 0), true);
  });
}

export function recording({ word, audioKey, audioText }) {
  return { text: word, audio: audio.url(audioKey), speech: audioText };
}

// These prompts each teach a specific recognition task. Keep them out of the
// reversible, four-choice placement cards, but use the same scheduler, notebook
// and rewards. The original IDs distinguish two different sounds for one word.
export function withRuleDrills(pack) {
  if (pack.id !== 'pinyin') return pack;
  const groups = pinyinRules.map(rule => ({
    id: rule.id, name: rule.title, level: topics.find(t => t.id === rule.group).level,
    focus: rule.examples.map(x => x.focus),
  }));
  const items = pinyinItems.map(q => ({
    id: q.id, group: q.ruleId, tags: [q.word], difficulty: 1,
    prompt: recording(q), answer: q.answer, decoys: q.decoys,
    transfer: q.transfer ? 'unseen' : undefined,
    task: {
      mode: q.kind === 'match' ? 'choice' : 'read',
      question: q.prompt, hint: q.hint, audioOnly: q.cue === 'audio',
      // A comparison plays the probe first and the actual reading on correction.
      probe: q.probeKey && { text: q.probeWord, audio: audio.url(q.probeKey), speech: q.probeText },
    },
  }));
  return { ...pack, groups: pack.groups.concat(groups), items: pack.items.concat(items) };
}
