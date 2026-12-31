# 编写点选题包

每题有一个正确选项和三个干扰项。页面打乱顺序，孩子看题或听音后点选一次就能作答。练习以答对且反应快为目标，计时到点选为止。

## 给现有题包加题

家长可以在页面外准备一份 JSON 文件。文件最外层是题目数组，每道题用新 ID，`group` 指向已有分组。例如，给[拼音包](pinyin.json)的「声母 b d p q」组加一道题，可以把下面的内容存为 `extra.json`。

```json
[
  {
    "id": "extra-di1", "group": "bdpq", "difficulty": 2, "tags": ["d", "i"],
    "prompt": {"text": "低", "context": "高低", "audio": "../pinyin/audio/di1.11e879fae984.mp3"},
    "answer": "dī", "decoys": ["dí", "tī", "dū"], "choices": ["笛", "踢", "嘟"]
  }
]
```

1. 切到目标题包，点「家长 → 自编题 → 添加自编题」，选择文件。通过校验后会追加新题，保留原有记录。
2. 在「家长 → 选题」选择技能组，可以单练、摸底，或给整组和单题安排重点、跳过。单题优先，选「跟随分组」恢复继承。
3. 换设备前，在「家长 → 设置」导出 JSON。备份按题包分开，确认导入备份会替换当前题包的本地设置、自编题和进度。

要把自编题收录到正式题包，可把备份里 `overrides.custom` 中的题原样复制到对应题包的 `items` 数组。保留 ID 和内容，下次加载时会自动去重并保留进度。提交题包时请把孩子的进度留在本地。

## 加一个题包

把下面的完整题包存为 `www/drill/packs/times.json`，再在 [registry.js](registry.js) 的数组中加一行 `{ id: 'times', name: '乘法口诀' },`。修正已有题目时保留 ID，换成全新的题目时另取 ID。

```json
{
  "id": "times",
  "name": "乘法口诀",
  "lang": "zh-CN",
  "targetMs": 3000,
  "modes": ["choice", "read"],
  "labels": {"choice": "看算式，选得数", "read": "看得数，选算式"},
  "groups": [
    {"id": "twos", "name": "乘二", "level": 0, "focus": ["3", "4"]}
  ],
  "items": [
    {
      "id": "two-three", "group": "twos", "difficulty": 1, "tags": ["3"],
      "prompt": {"text": "2 × 3", "speech": "二乘三"},
      "answer": "6", "decoys": ["4", "8", "10"], "choices": ["2 × 2", "2 × 4", "2 × 5"]
    },
    {
      "id": "two-four", "group": "twos", "difficulty": 2, "tags": ["4"],
      "prompt": {"text": "2 × 4", "speech": "二乘四"},
      "answer": "8", "decoys": ["4", "6", "10"], "choices": ["2 × 2", "2 × 3", "2 × 5"]
    }
  ]
}
```

## 题型和选项

`modes` 按顺序列出启用的题型，摸底优先用前两种。`labels` 可为各题型指定中文提示。每个干扰项数组都要有三个不同的值，且只能有一个合理的正确答案。

| 题型 | 孩子看到或听到的内容 | 正确选项 | 干扰项 |
| --- | --- | --- | --- |
| `choice` | 题面，如「低」 | `answer` | `decoys` |
| `read` | 答案，如 `dī` | `prompt.text` | `choices` |
| `listen` | 听音选拼音或英文拼写 | `answer` | `decoys` |
| `hear` | 听音选汉字 | `prompt.text` | `choices` |
| `contrast` | 对比同组易混项，题面与答案相同时听音 | `answer` | `decoys` |
| `rule` | 单词和 `rule.question` | `rule.answer` | `rule.decoys` |

每题都要有 `prompt.text`、`answer` 和 `decoys`。启用 `read` 或 `hear` 时还要有 `choices`。看题时请避免题面和答案相同。拼音干扰项可换声调、声母或韵母，多音字要给能确定读音的词语。

[自然拼读演示包](phonics.json)中，听到 **bed** 要从 bed、bid、bad、red 中选出拼写。看到 **bed** 时，`rule` 问「哪个词的元音相同？」，正确项是 pet，干扰项是 pit、pat、pot。启用 `rule` 时请为每题准备这三个字段。若题包也启用了 `listen`，缺少 `rule` 的自编题会改为听音选拼写。

## 其他字段和校验

| 字段 | 填法 |
| --- | --- |
| `id` | 题包、组、题各用稳定的 ID，限 1–64 个小写英文字母、数字、连字符或下划线。题包 ID 与文件名和注册项一致。 |
| `name`、`lang`、`targetMs` | 显示名、朗读语言和默认单题用时目标。用毫秒，取 500–30000 的整数。 |
| `groups` | 按摸底顺序排列。每组有 `id`、`name`、矿层 `level`（0–4）和对比点 `focus`。每组至少一道常规题。 |
| `group`、`difficulty`、`tags` | 题目所属的组 ID、难度（1–5）、标签。首个标签放主要对比点，如 `b` 与 `d`，便于同组配对。 |
| `prompt` | 除 `text` 外可加提示词 `context`、朗读文本 `speech`、站内录音路径 `audio`。没有录音时由设备朗读 `speech` 或 `text`。 |
| `transfer` | 常规题省略。迁移新题填 `unseen`，按拼读规律编的假词填 `pseudo`。预留材料应避开普通题的题面和所有选项。 |

编辑器可以关联 [JSON Schema](schema.json)（Draft 2020-12）。[运行时校验器](../engine/packs.js)还会检查重复 ID、组引用和选项冲突。在仓库根目录运行 `node tests/drill.test.js` 检查题包，再人工试听并核对标调、多音字和同音词。
