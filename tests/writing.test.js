'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const lessons = import('../www/writing/lessons.js');
const outlines = import('../www/writing/strokes.js');
const matcher = import('../www/writing/match.js');

// Independent of the path data: dropping a stroke from both the guide and
// outline must not silently change what the child is taught.
const reference = {
  一:[1,'yī'], 二:[2,'èr'], 三:[3,'sān'], 四:[5,'sì'], 五:[4,'wǔ'], 六:[4,'liù'], 七:[2,'qī'],
  八:[2,'bā'], 九:[2,'jiǔ'], 十:[2,'shí'], 上:[3,'shàng'], 下:[3,'xià'], 左:[5,'zuǒ'], 右:[5,'yòu'],
  中:[4,'zhōng'], 大:[3,'dà'], 小:[3,'xiǎo'], 多:[6,'duō'], 少:[4,'shǎo'], 前:[9,'qián'], 后:[6,'hòu'],
  日:[4,'rì'], 月:[4,'yuè'], 水:[4,'shuǐ'], 火:[4,'huǒ'], 山:[3,'shān'], 石:[5,'shí'], 田:[5,'tián'],
  土:[3,'tǔ'], 风:[4,'fēng'], 云:[4,'yún'], 雨:[8,'yǔ'], 雪:[11,'xuě'], 木:[4,'mù'], 禾:[5,'hé'],
  光:[6,'guāng'], 星:[9,'xīng'], 天:[4,'tiān'], 白:[5,'bái'], 林:[8,'lín'], 森:[12,'sēn'], 竹:[6,'zhú'],
  人:[2,'rén'], 口:[3,'kǒu'], 手:[4,'shǒu'], 足:[7,'zú'], 耳:[6,'ěr'], 目:[5,'mù'], 舌:[6,'shé'],
  牙:[4,'yá'], 爸:[8,'bà'], 妈:[6,'mā'], 我:[7,'wǒ'], 你:[7,'nǐ'], 他:[5,'tā'], 女:[3,'nǚ'], 子:[3,'zǐ'],
  心:[4,'xīn'], 头:[5,'tóu'], 儿:[2,'ér'], 父:[4,'fù'], 母:[5,'mǔ'], 兄:[5,'xiōng'], 弟:[7,'dì'],
  马:[3,'mǎ'], 牛:[4,'niú'], 羊:[6,'yáng'], 鸟:[5,'niǎo'], 虫:[6,'chóng'], 鱼:[8,'yú'], 花:[7,'huā'],
  草:[9,'cǎo'], 树:[9,'shù'], 门:[3,'mén'], 窗:[12,'chuāng'], 书:[4,'shū'], 笔:[10,'bǐ'], 尺:[4,'chǐ'],
  刀:[2,'dāo'], 车:[4,'chē'], 舟:[6,'zhōu'], 狗:[8,'gǒu'], 猫:[11,'māo'], 兔:[8,'tù'], 米:[6,'mǐ'], 衣:[6,'yī'],
  来:[7,'lái'], 去:[5,'qù'], 出:[5,'chū'], 入:[2,'rù'], 开:[4,'kāi'], 关:[6,'guān'], 坐:[7,'zuò'],
  立:[5,'lì'], 走:[7,'zǒu'], 跑:[12,'pǎo'], 看:[9,'kàn'], 听:[7,'tīng'], 读:[10,'dú'], 写:[5,'xiě'],
  高:[10,'gāo'], 低:[7,'dī'], 长:[4,'cháng'], 短:[12,'duǎn'], 明:[8,'míng'], 暗:[13,'àn'], 好:[6,'hǎo'], 学:[8,'xué'],
};

test('five themed sets cover all 108 characters once, each with a reading, a cue and two words', async () => {
  const { themes } = await lessons;
  const { strokes } = await outlines;
  assert.equal(themes.length, 5);
  assert.equal(new Set(themes.map(t => t.title)).size, 5);
  for (const theme of themes) assert.ok(theme.title && theme.entries.length);
  const entries = themes.flatMap(t => t.entries);
  assert.equal(entries.length, 108);
  assert.deepEqual(entries.map(e => e[0]).sort(), Object.keys(reference).sort());
  assert.deepEqual(Object.keys(strokes).sort(), Object.keys(reference).sort());
  for (const [zi, pinyin, cue, words] of entries) {
    assert.equal(pinyin, reference[zi][1], zi);
    assert.match(cue, /^[^\n\r]*\p{Script=Han}[^\n\r]*$/u, zi);
    assert.equal(words.length, 2, zi);
    assert.notEqual(words[0], words[1], zi);
    for (const word of words) {
      assert.match(word, /^\p{Script=Han}{2,}$/u, zi);
      assert.ok(word.includes(zi), zi + ' ' + word);
    }
  }
});

test('every step offers three distinct taps, one matching the highlighted outline', async () => {
  const { themes, strokeChoices } = await lessons;
  const { strokes } = await outlines;
  const sequences = new Map(themes.flatMap(t => t.entries).map(e => [e[0], e[4].split(' ')]));
  for (const [zi, names] of sequences) {
    for (const [step, answer] of names.entries()) {
      const choices = strokeChoices(zi, names, step);
      assert.equal(choices.length, 3, zi);
      assert.equal(new Set(choices.map(c => c.name)).size, 3, zi);
      assert.deepEqual(choices.find(c => c.name === answer), { zi, name:answer, index:step });
      for (const choice of choices) {
        assert.equal(sequences.get(choice.zi)[choice.index], choice.name);
        assert.ok(strokes[choice.zi].paths[choice.index]);
      }
    }
  }
});

test('stroke names, outlines and guides agree with the independent count for every character', async () => {
  const { themes } = await lessons;
  const { strokes } = await outlines;
  const directions = {
    横: (x, y) => x > Math.abs(y),
    竖: (x, y) => y > Math.abs(x),
    撇: (x, y) => x < 0 && y > 0,
    捺: (x, y) => x > 0 && y > 0,
    点: (x, y) => y > 0,
    提: (x, y) => x > 0 && y < 0,
  };
  const compound = new Set([
    '横折', '横撇', '横钩', '横斜钩', '横折钩', '横折提', '横折弯钩', '竖折', '竖弯',
    '竖钩', '竖提', '竖弯钩', '竖折折钩', '撇折', '撇点', '弯钩', '斜钩', '卧钩',
  ]);
  for (const [zi, , , , sequence] of themes.flatMap(t => t.entries)) {
    const [count] = reference[zi];
    const names = sequence.split(' ');
    assert.equal(names.length, count, zi);
    assert.equal(strokes[zi].paths.length, count, zi);
    assert.equal(strokes[zi].medians.length, count, zi);
    for (const [i, name] of names.entries()) {
      if (Object.hasOwn(directions, name)) {
        const points = strokes[zi].medians[i];
        const [x, y] = points[0], [a, b] = points.at(-1);
        assert.ok(directions[name](a - x, b - y), zi + ' stroke ' + (i + 1) + ' ' + name);
      } else assert.ok(compound.has(name), zi + ' unknown stroke ' + name);
    }
  }
});

test('closed Bézier outlines and their nondegenerate guides share the 0–1000 square', async () => {
  const { strokes } = await outlines;
  for (const [zi, { paths, medians }] of Object.entries(strokes)) {
    for (const [i, path] of paths.entries()) {
      const label = zi + ' stroke ' + (i + 1);
      assert.match(path, /^M\d+ \d+(?: L\d+ \d+| Q\d+(?: \d+){3}| C\d+(?: \d+){5})+ Z$/, label);
      const coords = path.match(/\d+/g).map(Number);
      assert.ok(coords.every(n => n <= 1000), label);
      const points = medians[i];
      assert.ok(points.length >= 2, label);
      assert.notDeepEqual(points[0], points.at(-1), label);
      for (const point of points) assert.equal(point.length, 2, label);
      // Catch swapped stroke order or a missing Y-axis flip.
      for (const axis of [0, 1]) {
        const bounds = coords.filter((n, j) => j % 2 === axis);
        const low = Math.min(...bounds), high = Math.max(...bounds);
        assert.ok(high > low && points.every(p => Number.isFinite(p[axis]) &&
          p[axis] >= low && p[axis] <= high), label);
      }
    }
  }
});

// Sample unevenly with a deterministic wobble of about four pixels on a phone.
function childTrace(points) {
  const trace = [points[0]];
  for (let j = 1; j < points.length; j++) {
    const [x, y] = points[j - 1], [a, b] = points[j];
    const steps = Math.ceil(Math.hypot(a - x, b - y) / (j % 2 ? 23 : 36));
    for (let k = 1; k <= steps; k++) {
      trace.push([x + (a - x) * k / steps + 12 * Math.cos(j + k),
                  y + (b - y) * k / steps + 12 * Math.sin(j + k)]);
    }
  }
  return trace;
}

test('each stroke accepts a close tracing but rejects reversal, taps and other strokes of the character', async () => {
  const { strokes } = await outlines;
  const { matchesStroke } = await matcher;
  for (const [zi, { medians }] of Object.entries(strokes)) {
    for (const [i, guide] of medians.entries()) {
      const label = zi + ' stroke ' + (i + 1);
      assert.ok(matchesStroke(childTrace(guide), guide), label + ' wobble');
      assert.ok(!matchesStroke([...guide].reverse(), guide), label + ' reversed');
      assert.ok(!matchesStroke([guide[0], guide[0]], guide), label + ' tap');
      for (const [j, input] of medians.entries()) {
        assert.equal(matchesStroke(input, guide), i === j, label + ' given stroke ' + (j + 1));
      }
    }
  }
});

test('start and finish alone cannot excuse a detour, a skipped turn or scribbling', async () => {
  const { strokes } = await outlines;
  const { matchesStroke } = await matcher;
  const bar = strokes.一.medians[0];
  const a = bar[0], b = bar.at(-1);
  assert.ok(matchesStroke([a, b], bar));
  assert.ok(!matchesStroke([a, [500, 810], b], bar));
  for (const corner of [strokes.口.medians[1], strokes.四.medians[3], strokes.好.medians[0]]) {
    assert.ok(!matchesStroke([corner[0], corner.at(-1)], corner));
  }
  assert.ok(!matchesStroke([a, b, a, b], bar));
  assert.ok(!matchesStroke([a, [325, 520]], bar));
});
