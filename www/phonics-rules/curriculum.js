import { englishRules as rules, englishItems as items } from './english.js';
export { rules, items };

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
].map(([id, name, description]) => ({
  id, name, description, rules: rules.filter(rule => rule.group === id),
}));
