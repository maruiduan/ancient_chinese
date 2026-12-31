// Orders are independent. Never use an English placement result to skip a pinyin skill.
import { englishRules, englishItems } from './english.js';
import { pinyinRules, pinyinItems } from './pinyin.js';

export const rules = [...englishRules, ...pinyinRules];
export const items = [...englishItems, ...pinyinItems];
export const groups = [
  ['short', '短元音', '听清中间的短元音'],
  ['digraph', '辅音搭档', '两个字母，合成一个音'],
  ['blend', '辅音连缀', '滑着读，每个音都在'],
  ['magic', '魔法 e', '让元音念出自己的名字'],
  ['team', '元音搭档', '同一对字母也能发不同的音'],
  ['bossy', '掌舵的 R', '跟着 r，听元音怎么变'],
  ['soft', '软硬音', '看看 c 和 g 后面站着谁'],
  ['end', '词尾拼法', '看词尾，找拼写线索'],
  ['glide', '滑音词缀', '滑动的元音和词尾的变化'],
  ['heart', '例外词', '找出单词里要特别记的地方'],
  ['py-single', '单韵母', '看口形，听声调'],
  ['py-initial', '声母', '听音节开头的声音'],
  ['py-two', '两拼音节', '声母和韵母连成一个音节'],
  ['py-three', '三拼音节', '带上介母，一口读出'],
  ['py-compound', '复韵母', '换口形时声音别断'],
  ['py-nasal', '鼻韵母', '听清韵尾 n 和 ng'],
  ['py-whole', '整体认读', '看到完整音节就读出来'],
  ['py-tone', '标调规则', '声调应该标在哪里'],
].map(([id, name, description]) => ({
  id, name, description, course: id.startsWith('py-') ? 'py' : 'en',
  rules: rules.filter(rule => rule.group === id),
}));
