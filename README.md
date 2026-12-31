# 典籍

按原书次序读经典。先读《古文观止》：十二卷、二百二十二篇，从卷一《郑伯克段于鄢》开始。点开字，看带声调的拼音、《说文解字》本义和本句意思；卷一十八篇另有系统讲解。接着是唐诗三十六首、宋词二十三首，从《静夜思》和《水调歌头》读起。学习进度记在浏览器本地。

发布后是纯静态网站。首页按书目选书，阅读时点署名可以展开作者介绍，底部可以查注释、赏析、背景和作者。

## 本地运行

先生成隔离的预览目录，再启动静态服务器。仓库内首页可能还引用上一版哈希；直接服务原目录不会展示未发布的源码修改。不要直接双击 `index.html`，否则浏览器会拦截 `fetch` 本地文件。

```bash
python3 -m pip install -r scripts/requirements-fonts.txt
python3 scripts/stage_site.py /tmp/dianji-preview
python3 -m http.server 8765 --directory /tmp/dianji-preview
```

打开 <http://127.0.0.1:8765/> 。电脑上读《古文观止》的某一卷时，这一卷的篇目在左侧。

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

正式站点只发布到阿里云 OSS（`guwen.lucca.top`）；GitHub Pages 已停用，不再作为发布目标。
`Audit and release` 在 `master` 上先执行 Python、Node 回归和三项内容审计，再生成并校验同一份打过戳的站点产物。读取上一版公开 OSS（`https://guwen.lucca.top/`）时，如果下载过程中站点被换掉，会等到这一版稳定后再继续，然后才发布。只有审计成功才把同一份产物上传到 OSS，并与公开字节逐一核对。`codex/reader-fixes-*` 分支仅运行检查和打包，不发布；PR 同样只检查。工作流不再修改或回推源码。

```bash
python3 -m pip install -r requirements-dev.txt
python3 -m unittest discover -s tests -p 'test_*.py' -v
node --test tests/*.test.js
python3 scripts/audit_content.py
python3 scripts/verify_sources.py
python3 scripts/verify_glosses.py
python3 scripts/stage_site.py /tmp/site-new
node tests/e2e/browser.cjs /tmp/site-new
```

Python 依赖版本锁定在 `requirements-dev.txt`；CI 使用 Python 3.12 和 Node 22。前端单元测试按入口顺序组装全部阅读器源码，以最小 DOM/存储/网络桩验证竞态、跨标签页、断网、存储失败和音频反馈。浏览器测试使用本机 Chrome（可设置 `CHROME_BIN`），通过临时本地服务器检查桌面和手机视口的阅读流程和拼音闪练。CI 明确检查 `tests/app.test.js` 存在，避免通配符未匹配时误报零测试通过。

`stage_site.py` 只写新的输出目录。它按 `js/app.js` 的 include 顺序将 `js/reader/` 模块合并到同一个私有作用域，由 `scripts/split_reader_data.py` 从完整 JSON 生成唐诗、宋词、课文的目录、逐篇正文、注释和共享作者资料，再统一打戳。生成文件无需提交。构建时校验拆分内容及其资源映射，同时校验哈希、入口引用、文章目录和音频 manifest 中的真实录音。OSS 先完成全部资源上传，再依次上传首页和 `version.json`；任何资源失败都不会切换入口，旧远端哈希不删除。音频缺失时显示“暂无录音”，不生成虚构音频。

发布产物保留**上一版成功发布的活动哈希资源**，不递归积累更早版本。发布前从公开 OSS 入口读取当前版本、资源映射及真实资源，逐文件验证 SHA-256，并再次检查版本以防下载期间发生切换；不读取或扩展任何凭据权限。第一次迁移若没有公开版本文件，则使用 checkout 的活动哈希。仅在哈希一致时，才能从真实 canonical 文件恢复 checkout 中缺失的哈希副本。`compatibility.json` 记录兼容版本和文件列表，审核产物保留 90 天供追溯。

本地复现两版兼容：

```bash
python3 scripts/stage_site.py /tmp/site-next --previous-site /tmp/site-previous
```

兼容窗口为前一版，连续发布两次后更早的标签页可能需要刷新。若上一版公开资源不可用或摘要不符，CI 明确失败；确认可以结束旧版兼容后，可手动运行工作流并选择 `reset-compatibility`，会使用 checkout 中仍可验证的哈希。默认不重置。源码与已审计产物是回滚依据：撤销问题提交后重新运行相同审计发布流程，不直接覆盖生产资源。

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

发布后 CI 会从公开 OSS 逐一读取入口、版本、哈希资源（含兼容窗口内旧资源）及录音样本，与通过审计的产物逐字节摘要比较。此检查不发送凭据，也不替代真实浏览器的视觉和交互验收。每次审计另产出 `repair-patches-*` 下载包，包含固定基准补丁、应用检查和 SHA256SUMS。

### Homepage, pinyin and reader publication

`Publish lucca homepage`, `Publish pinyin game` and the homepage job in `deploy-oss.yml` share the `lucca-www-publish` lock. All three run only on `master` and use [`queue: max`](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency) so a new job leaves the audit’s pending publish in the queue. GitHub allows up to 100 waiting jobs and cancels new arrivals when the queue is full. Each job fetches `origin/master` after acquiring the lock and publishes both the homepage and pinyin, even if an older commit triggered the run.

`python3 scripts/publish_homepage.py www` validates both sets of inputs, publishes and verifies shared files once, then uploads changed pinyin assets before the pinyin entry and verifies all pinyin ETags. It checks the public bytes of the remaining pages and their dependencies, with the homepage last. A failed upload or verification stops the job before the release stamp.

After both sites pass verification, the publisher writes and verifies [version.json](https://lucca.top/version.json) with the checkout’s `sha` and UTC `published_at`. If `master` advances during upload, the next job picks up the newer changes.

After a successful master audit, `deploy-oss.yml` starts the homepage and `guwen-lucca` jobs independently. Only the caller’s `site-${{ github.ref }}` group serializes the reader. Queue order can differ from commit order, so the audited reader’s `version.json` carries its source `sha` alongside the content-based `build`. The reader job skips upload and verification only when the live SHA is a strict descendant of the audited SHA. A first release, an older build-only stamp, or a retry of the same commit can deploy. Invalid versions and failed ancestry checks fail the job. Inspect each job separately before retrying. Do not expand bucket permissions automatically.

### 学科目录与本地检查

`www/index.html` 用八个学科分组，所有学习入口都是直接链接。中文和英文共用同一套地址，站内英文链接带 `?lang=en`，实验位置保留在 URL 的片段里。「汉字与拼音」的声调页可进入拼音闯关、拼音闪练和龙语群岛。「基础物理」和页脚的「实验目录」分别打开物理实验和原有的理化生目录。

儿童练习只需辨认并点选答案。导入新题时，把打字、屏幕键盘和逐字拼写题改成完整选项，保留原题要区分的声调、标调位置、字母组合或音节顺序。拼音闪练按点选用时和准确度安排复习。龙语群岛会把旧存档中未完成的拼写题转成选择题。`node tests/e2e/recognition.cjs` 在手机和桌面视口下用触摸事件验证答题与进度记录。

新增学科页时，同步更新首页、`www/sitemap.xml`、`scripts/publish_homepage.py` 里的资源清单和 `.github/workflows/publish-www.yml` 的触发路径。中文字体的重建步骤见 [字体说明](www/shared/fonts/README.md)。`python3 scripts/font_slices.py` 同时检查阅读器和各学科页面的字形。

`node tests/e2e/directory.cjs` 通过 Chrome DevTools 检查桌面和手机布局。可加一个空目录参数保存截图。几何平面实验用 Canvas 直接绘制，立体与展开图按需加载 Three.js。生物和人体的六个模型存放在各自的 `assets/models/`，原作链接、作者、修改说明与 CC BY 4.0 许可见页面内折叠说明。加载失败时仍可操作示意模型。
