# lucca.top 学科目录与古文阅读器

主站按十个学科分组，所有页面使用同一个域名。

| 入口 | 仓库源码 |
| --- | --- |
| [学科目录](https://lucca.top/) | `www/index.html` |
| [古文](https://lucca.top/guwen/index.html) | 根目录的阅读器，构建到 `site/guwen/` |
| [英语跟读与生词本](https://lucca.top/en/index.html) | `www/en/`，含五篇演讲的原声与逐句数据 |
| [拼读绘本](https://lucca.top/en/decodable/index.html) | `www/en/decodable/`，含十本绘本 |
| [AI 专题](https://lucca.top/ai/index.html) | `www/ai/`，含十九篇文章和互动演示 |

## 古文阅读器

按原书次序读经典。先读《古文观止》：十二卷、二百二十二篇，从卷一《郑伯克段于鄢》开始。点开字，看带声调的拼音、《说文解字》本义和本句意思；卷一十八篇另有系统讲解。接着是唐诗三十六首、宋词二十三首，从《静夜思》和《水调歌头》读起。学习进度记在浏览器本地。

古文首页按书目选书，阅读时点署名可以展开作者介绍，底部可以查注释、赏析、背景和作者。

## 本地运行

先生成隔离的预览目录，再启动静态服务器。仓库内首页可能还引用上一版哈希；直接服务原目录不会展示未发布的源码修改。不要直接双击 `index.html`，否则浏览器会拦截 `fetch` 本地文件。

```bash
python3 -m pip install -r scripts/requirements-fonts.txt
python3 scripts/stage_site.py /tmp/dianji-preview --unified
python3 -m http.server 8765 --directory /tmp/dianji-preview
```

打开 <http://127.0.0.1:8765/> 进入学科目录，或直接访问 <http://127.0.0.1:8765/guwen/index.html>。电脑上读《古文观止》的某一卷时，这一卷的篇目在左侧。

## 阅读字体

首页只预载刊名和九本书名所用的宋体字。各书目录按书加载 Noto Serif SC 子集，涵盖卷名、篇名和作者索引。相邻六篇共用一份小型篇题子集，首页有「继续读」时复用上次的篇题字体。打开文章后，按卷读取带版本号的字体索引，按当前简繁加载霞鹜文楷。拼音和罕字分别按需取 Andika 和 Plangothic。译注用系统黑体。所有浏览器字体请求均在本站，详见[版权、许可及私用区字形](css/fonts/licenses/README.md)。

常规构建离线使用 `sources/fonts/{kai,title}.woff2`，从正文、诗行和表格提取用字，在预览目录生成按篇子集。简繁字集相同时共用同一文件。早期资源表缺少哈希字体副本，`sources/fonts/89ce83859183/` 保留该版实际引用的原件，供构建时验证和恢复。不要在工作树根目录运行 `stamp_assets.py`。

修改正文、字典、目录或界面后运行以下检查。第一条核对实际字形、CSS 范围和全站用字，第二条额外核对打戳后的每一篇和简繁索引。第三条在 Chrome 中核对实际渲染的字体、注音间距、查字和罕字回退。

```bash
python3 scripts/font_slices.py
python3 scripts/font_slices.py --site /tmp/dianji-preview
node tests/e2e/reader-fonts.cjs /tmp/dianji-preview
```

若新增字超出已收录字库，按 `scripts/fonts.lock.json` 下载四份原版字体，解压 Andika，按锁文件中的文件名放在同一目录。运行 `python3 scripts/build_fonts.py /path/to/ttfs` 刷新字库、固定分片和 CSS，然后重新检查、在新目录预览。原版 TTF 和预览目录中的逐篇字体、索引、哈希副本均无需提交。锁文件分别记录上游许可和统一行尾后的许可摘要。

## 怎么读

- 首页是典籍。进入《古文观止》后按卷选择，再点开篇目。唐诗、宋词各是一份篇目，点开就能读。
- 拼音默认显示在字的上方。文白对照是卷一的默认读法；系统讲解在篇末的「看系统讲解」。简繁、隐藏拼音和「这篇读完了」也放在篇末，不挡正文。诗词页可以切换简繁和拼音，不记入古文观止的已读篇数。
- 点原文中的字：弹出该字在本句中的读音和义项；下面附《说文》字头的今读参考、反切和本义。未做逐句审定的篇目和诗词，弹出的是《说文》本义，并标明还不是核定过的句中义。诗词字上的拼音是现代汉语今读。
- 「这篇读完了」和上次读到的篇目存在 `localStorage`（保留旧键 `gwgz-progress-v1`，新变更按字段写入 `gwgz-progress-v2:*`），只留在这台浏览器里。
- 底本是繁体，简体由 OpenCC 转换。宋词上游文本是简体，繁体由 OpenCC 转出。

## 验证和发布

工作流 `audit-content.yml` 并行执行两组检查。`checks` 跑回归测试和内容审计，`audit` 构建站点并用 Chrome 检查手机和桌面页面。PR 只做检查。`master` 的两组检查都通过后，`publish-www.yml` 解开同一份 `site.tar.zst`，由 `scripts/publish_homepage.py site` 发布到阿里云 OSS 的 `lucca-www` 桶。同一分支的新检查会取代旧检查。发布时只允许一个任务写入 OSS，新任务替换排队中的旧任务，正在上传的任务会继续完成。新版已经发布时跳过旧任务。各栏目没有独立的推送触发器。

```bash
python3 -m pip install -r requirements-dev.txt
python3 -m unittest discover -s tests -p 'test_*.py' -v
node --test tests/*.test.js
node --test server/test/*.test.js
python3 scripts/audit_content.py
python3 scripts/verify_sources.py
python3 scripts/verify_glosses.py
python3 scripts/stage_site.py site --unified
node tests/e2e/browser.cjs site
node tests/e2e/directory.cjs
```

构建需要新的输出目录。CI 使用 Python 3.12 和 Node 22。两项 Chrome 检查分别覆盖核心阅读流程和手机、桌面页面打开情况。可用 `CHROME_BIN` 指定 Chrome，或用 `LUCCA_SITE` 指定目录检查要使用的站点路径。各学科的深入交互测试仅供本地按需运行，历史和天文的扩展操作可在本地加 `node tests/e2e/browser.cjs site --extended`。

- `--unified` 将 `www/` 放到站点根目录。英语的逐词时间戳保留在源码，发布时只去掉播放器不用的逐词数组，保留句子时间、词汇和原声。五篇演讲可以自选录音回听，完成练习只需点选。AI 页面通过外部脚本运行互动。安全响应头按路径设置，见 `scripts/oss_headers.py`。
- `scripts/stage_site.py` 在 `guwen/` 下组装阅读器。它按 `js/app.js` 的顺序合并 `js/reader/`，拆分逐篇正文与注释，生成字体和资源哈希，校验目录、正文、资源映射和录音清单。`annotations/` 是生成文章数据的 Python 源码。阅读器数据和音频在 Git 中只保留一份。省略 `--unified` 可单独构建阅读器。
- CI 缓存按篇生成的字体。每次构建仍从正文计算字集，逐份核对源字体、生成脚本、工具版本、字集和缓存文件的摘要，重建缺失或不匹配的子集，再生成全部字体索引。首次构建或缓存过期时需要完整打包。本地可给 `LUCCA_FONT_CACHE` 指定独立于站点输出的缓存目录。
- `scripts/deploy_oss.py` 将审计产物中每个文件的 SHA-256 和响应头策略与桶内的 `.deploy/manifest.json` 比较。首次缺少清单时全量上传，之后只上传新增或有变化的对象。最多 32 个线程并行上传资源，所有资源成功后再发布嵌套页面、栏目入口、阅读器入口及其 `guwen/version.json`，最后发布首页。旧哈希文件继续保留。
- 发布时从 OSS 公开地址核对有变化的 HTML、首页、古文和拼音入口及版本文件。根目录 `version.json` 记录已核验的提交和 UTC 发布时间，最后才写入新清单。`.deploy/pending.json` 记录本次可能覆盖的旧对象，发布中断后下次会重传这些对象，即使内容已回退。单独发布阅读器、拼音或共享资源也使用同一桶内的清单。
- 发布构建用 `--previous-url` 匿名读取公开的 `guwen/` 版本、入口和资源表。上一版引用的文件（含卷内字体）优先从新构建中按哈希匹配，只下载新构建缺少的旧文件。校验通过且前后版本一致才生成 `guwen/compatibility.json`。首次发布使用仓库中可验证的资源。若上一版公开资源无法恢复，手动发布时可选 `reset-compatibility`。本地可用 `python3 scripts/stage_site.py /tmp/next --unified --previous-site site` 检查相邻两版。浏览器本地进度按来源隔离，旧子域名的访客记录不会自动转移到主站。

## 数据从哪里来

| 内容 | 来源 | 许可 |
| --- | --- | --- |
| 十二卷二百二十二篇原文 | [维基文库《古文观止》](https://zh.wikisource.org/wiki/古文觀止) | 古籍原文已进入公有领域。维基文库页面文本依其站点条款，使用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。抓取记录在 `sources/wikisource/vol01.wikitext` 至 `vol12.wikitext`。 |
| 字头、今读参考、反切、本义 | [shuowenjiezi/shuowen](https://github.com/shuowenjiezi/shuowen) | [Apache-2.0](https://github.com/shuowenjiezi/shuowen/blob/master/LICENSE)。站点只编入正文里出现的字，见 `data/dict.json`。 |
| 卷一逐句义、白话和系统讲解 | 本仓库 `annotations/v1_01.py` 至 `v1_18.py` | 与本仓库代码一起提供。句中义按该句语境写，不把《说文》本义直接当成句中义。 |
| 唐诗三十六首、宋词二十三首 | [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry) commit `b8594f81` | 古籍原文为公有领域。JSON 汇编为 [MIT](sources/poetry/chinese-poetry-LICENSE.txt)，Copyright (c) 2016 JackeyGao。篇目清单在 `sources/poetry/selection.json`。正文保持该提交的用字，不改成课本通行本。 |

维基文库个别篇目的引号不完整。导入时只补标点，不改汉字。卷一标注与底本逐字对齐，由 `scripts/build_site.py` 在生成时检查。

## 安全更新原文和讲解

已发布的 `data/` 包含后续章节的译文、校订和逐句释义，不能从最初的卷一生成器直接覆盖。默认 `python3 scripts/build_site.py` 保留既有篇目、其他典籍、字典扩展和哈希文件；输入变化会明确失败。`data/build-inputs.json` 保存每篇原文和 annotations 的输入摘要，初始基准为 `b789040e52e9d81a1c0cd7647e5eedb239942c07`；不要删除或自动重建该文件来绕过检查。

更新流程：

1. 修改 `sources/wikisource/` 或 `annotations/` 后，运行 `python3 scripts/build_site.py --plan-update /tmp/guwen-review`。它不修改发布数据，只生成变化篇目的 `.published.json`（现有校订）、`.generated.json`（生成器草稿）、`.reviewed.json`（待人工合并）和 `plan.json`。
2. 对照原文和两份版本，编辑 `.reviewed.json`。它默认从现有发布数据开始，保留后续章节译注；不要把缺少译注的 generated 草稿整份覆盖进去。原文与卷一标注不对齐时，生成计划即失败。
3. 运行 `python3 scripts/build_site.py --summarize-update /tmp/guwen-review/plan.json`。核对输出对应的实际差异，再把该篇的 `reviewed_sha256`、`approved_field_changes` 填入 `plan.json`，填写 `review_note`。输出仅帮助核对，不会自动批准或修改计划。每个变更的既有顶层字段都要求前后摘要，包括正文、译注、讲解和自定义校订字段；仅新增字段无需覆盖批准。
4. 运行 `python3 scripts/build_site.py --apply-update /tmp/guwen-review/plan.json`。输入或发布数据在审阅后又变化、正文无效、摘要不符、译注变更未批准，都会在写入前失败。通过后同步更新文章、目录和输入基线。再次执行默认构建应稳定。
5. 运行本页的回归、三项内容审计和打包命令，审阅 Git 差异，再提交。

删除篇目不会自动应用，必须同时审阅目录及输入基线。审阅更新中新引入的字才需要 `build_dict.py` 的既有《说文》数据来源；已有字典条目和其他典籍用字保持不变。已发布文章没有输入变更时，不调用外部字典，也不自动填补既有字典缺口。写入前会序列化并解析全部输出，单文件替换是原子的；它不是跨文件系统事务，磁盘故障后应先检查 Git 差异再重试。

`build_poetry.py` 是单独的诗词生成流程，读取 `/tmp/poetry/` 外部底本和 `sources/poetry/selection.json`；本次输入保护只覆盖 `build_site.py` 的古文观止流程。不要将多个生成器未经审查的输出直接部署。

## 目录

- `index.html`、`css/app.css`、`js/app.js`：阅读界面。
- `data/books.json`：站点上的书。
- `data/catalog.json`：古文观止十二卷目录。
- `data/tang.json`、`data/songci.json`：唐诗、宋词这一批。
- `data/articles/`：古文观止每篇一篇 JSON。
- `data/dict.json`：正文用字的《说文》索引。
- `annotations/`：卷一讲解。
- `scripts/`：抓取、解析和构建。
- `sources/wikisource/`：维基文库原始维基文本。
- `sources/poetry/`：唐诗宋词的选篇清单，以及 chinese-poetry 的 MIT 许可文本。
- `legacy/`：本仓库原先的词典爬虫。新站点不使用它。

## 关于旧代码

这个仓库原来是一套古代汉语词典爬虫。它和现在的学习站点不是同一件事，所以整目录移到了 `legacy/`，没有在它上面继续改。词典改用 Apache-2.0 的《说文》开源数据。

## 学科目录与本地检查

首页 `www/index.html` 和实验目录 `/subjects/index.html#tree` 的学科编号一致。前四组是天文与航天、物理与工程、数学和计算机科学。「古文」在第 09 组「语文与人文」的首位，英语在第 10 组。中文和英文共用同一套地址，站内英文链接带 `?lang=en`，实验位置保留在 URL 的片段里。「基础物理」直接打开物理实验，「火箭与航天」直达猎鹰 9 号任务。

「田字格写字」用点选笔画练笔顺，描红和自由写都可选。「拼音矿场」的「换模式 → 拼音规律」收录了原拼读群岛的八组拼音题，和日练共用错题本与星星。「拼读规律」专练英语，学汉语拼音可直接跳转到矿场。原有的拼音闯关、拼音闪练和龙语群岛仍可从「汉字探源」的声调页进入。

儿童练习只需辨认并点选答案。导入新题时，把打字、屏幕键盘和逐字拼写题改成完整选项，保留原题要区分的声调、标调位置、字母组合或音节顺序。拼音闪练按点选用时和准确度安排复习。龙语群岛会把旧存档中未完成的拼写题转成选择题。`node tests/e2e/recognition.cjs` 在手机和桌面视口下用触摸事件验证答题与进度记录。

新增学科页时，同步更新首页、`www/sitemap.xml` 和 `scripts/publish_homepage.py` 里的资源清单。中文字体的重建步骤见 [字体说明](www/shared/fonts/README.md)。`python3 scripts/font_slices.py` 同时检查阅读器和各学科页面的字形。

`node tests/e2e/directory.cjs` 通过 Chrome DevTools 检查桌面和手机布局。可加一个空目录参数保存截图。英语和 AI 的标题字体工具分别在 `tools/en/` 和 `tools/ai/`。几何平面实验用 Canvas 直接绘制，立体与展开图按需加载 Three.js。生物和人体模型存放在各自的 `assets/models/`，原作链接、作者、修改说明与许可见页面内折叠说明。加载失败时仍可操作示意模型。
