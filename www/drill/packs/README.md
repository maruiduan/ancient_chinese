# 题包怎么改

## 先在浏览器里试题

1. 在「家长 → 自编题」选组，填题目、标准答案和实际按键。比如“女”对应 `nǚ`、`nv`，带数字时输入 `nv3`。打开「调整选项与拼块」可手改干扰项。自动生成后也请检查多音字、同音词和误读。
2. 在「家长 → 选题」标记重点或跳过。单题优先于整组，选「跟随分组」恢复继承。更换浏览器前，先在「家长 → 设置」导出 JSON。
3. 备份按题包分开。导入会替换本题包的本地设置、自编题和进度。`overrides.groups`、`overrides.items` 用 ID 对应 `normal`、`focus` 或 `skip`。`overrides.custom` 里的题可以原样复制到正式题包的 `items` 中。保留 ID 和内容，下次加载时相同的自编题会自动去重，并保留进度。提交题包时请把孩子的进度留在本地。

## 加一个题包

把下面的示例存为 `www/drill/packs/times.json`，再在 [registry.js](registry.js) 的数组中加一行 `{ id: 'times', name: '乘法口诀' },`。修改已有题目时保留 ID。替换为全新的题目时另取 ID，以免沿用旧题的熟练度。

```json
{
  "id": "times",
  "name": "乘法口诀",
  "lang": "zh-CN",
  "targetMs": 3000,
  "modes": ["type", "read", "tiles"],
  "labels": {"type": "输入得数", "read": "看得数，选算式", "tiles": "拼出得数"},
  "groups": [
    {"id": "twos", "name": "乘二", "level": 0, "focus": ["3", "4"]}
  ],
  "items": [
    {
      "id": "two-three", "group": "twos", "difficulty": 1, "tags": ["3"],
      "prompt": {"text": "2 × 3", "speech": "二乘三"},
      "answer": "6", "keys": "6", "tiles": [["6", "4", "8"]],
      "choices": ["2 × 2", "2 × 4", "2 × 5"], "decoys": ["4", "8", "10"]
    },
    {
      "id": "two-four", "group": "twos", "difficulty": 2, "tags": ["4"],
      "prompt": {"text": "2 × 4", "speech": "二乘四"},
      "answer": "8", "keys": "8", "tiles": [["8", "6", "9"]],
      "choices": ["2 × 2", "2 × 3", "2 × 5"], "decoys": ["4", "6", "10"]
    }
  ]
}
```

## 字段和约定

| 字段 | 填法 |
| --- | --- |
| `id` | 题包、组和题各用稳定的 ID。限 1–64 个小写英文字母、数字、连字符、下划线。题包 ID 必须与文件名和注册项一致。 |
| `name`、`lang`、`targetMs` | 显示名、朗读语言和默认单题用时目标。用毫秒，取 500–30000 的整数。 |
| `modes`、`labels` | 按顺序列出启用的题型。可在 `labels` 给各题型配一句提示。 |
| `groups` | 按摸底顺序排列。每组有 `id`、`name`、矿层 `level`（0–4）和对比点 `focus`（如 `["b","d","p","q"]`）。每组至少一道常规题，建议准备不同难度和对比点。 |
| `group`、`difficulty`、`tags` | 每题归属一个组 ID，难度 1–5。首个标签放本题的主要对比点，便于和同组另一项配对，如 `b` 与 `d`。其余标签可补充易错点。 |
| `prompt` | `text` 是题面。可加提示词 `context`、朗读文本 `speech`、站内录音 `audio`。录音相对于答题页，如 `../pinyin/audio/ba1.8247d4ade76b.mp3`，也可用站内根路径。没有录音时使用设备语音。 |
| `answer`、`keys` | 展示的答案和键盘实际按键。按键只用小写字母和数字，如 `qù` 与 `qu`。可另填 `numbered` 给带数字模式，如 `qu4`。拼音包中轻声用 5。 |
| `tiles`、`keyMap` | 每排 2–5 个不同拼块，正确项放第一位，显示时打乱。各排首项顺次相连应等于答案，或经题包的可选键位映射后等于 `keys` 或 `numbered`。如 `{"ü":"v"}` 让 `n`、`ü`、`3` 对应 `nv3`。 |
| `choices`、`decoys` | 前者是 3 个错误题面，后者是 3 个错误答案。各自不能重复，也不能有其他合理解。所有题型共用同一份题目结构。 |
| `transfer` | 常规题省略该字段。迁移检查的新题填 `unseen`，按规律编的假词填 `pseudo`。请把新材料留到检查时才展示，避免提前用作普通题的干扰项。 |

`read` 看答案选题面，`type` 看题面输入，`listen` 听后输入，`oral` 直接读出并核对。`tiles` 用拼块，`choice` 选答案，`contrast` 对比同组易混项。现有的[拼音包](pinyin.json)和[自然拼读演示包](phonics.json)展示了两种语言如何共用这些题型。

## 校验

编辑器可以关联 [JSON Schema](schema.json)（Draft 2020-12）。[运行时校验器](../engine/packs.js)也会检查重复 ID、组引用、选项冲突和拼块能否组成答案。加载题包、保存自编题和导入备份都会校验。请再人工试听，检查答案、标调和干扰项。仓库根目录运行 `node --test tests/drill.test.js` 可检查已注册的题包。
