# Vibe Awards

[npm](https://www.npmjs.com/package/vibe-awards) · [在线体验](https://gdutxiaoxu.github.io/vibe-awards/) · [中文演示](https://gdutxiaoxu.github.io/vibe-awards/demo-zh.html) · [English demo](https://gdutxiaoxu.github.io/vibe-awards/demo-en.html) · [Apache-2.0](LICENSE)

**把真实 AI 对话写成一封信、一次有依据的复盘，或一场只属于你的颁奖礼。** [English guide](README.en.md)

支持 Codex、Claude Code、WorkBuddy、Cursor 和 Google Antigravity。CLI 在本机整理会话，Skill 帮当前 Agent 发现故事，由它决定怎么讲。想快速回顾全年，也可以直接打开离线颁奖典礼。

[![用两段虚构对话做出的明信片，点击翻看明信片](https://gdutxiaoxu.github.io/vibe-awards/creative-zh.jpg)](https://gdutxiaoxu.github.io/vibe-awards/)

> **「先别改代码」出现了两次。** 一月是想先讨论地图入夜的方式，四月是想先复现一次闪白。Agent 把这两次停顿写成了可翻面的明信片《夜路上的一帧白》。本地打开 `docs/index.html` 就能翻面，再点「看看怎么做的」回到取材过程。

## 八个创作模板

[官网试读与复制提示词](https://gdutxiaoxu.github.io/vibe-awards/#templates) · [本地预览](docs/index.html) · [Skill 入口](skills/vibe-awards/SKILL.md)

选一个你真想知道答案的问题，直接告诉装有 Skill 的 Agent。可以用编号、名称，也可以把两个方向混在一起。模板提供查证思路，篇幅、语气、媒介和结构都能变。网页只展示虚构示例，默认复制仅用 `--demo` 的提示词。选择「用我的记录」后，先调整时间和来源，再交给 Agent。

| 模板 | 可以这样问 |
| --- | --- |
| 01 [写给我的一封信](skills/vibe-awards/references/templates/letter.md) | 翻翻这一年的聊天，写一件你直到后来才看懂的小事。有什么话想反驳我？ |
| 02 [AI 时代竞争力评估](skills/vibe-awards/references/templates/readiness.md) | AI 让哪些事情变快了，哪些还得我盯着？结合我给的文章，告诉我什么证据会让你改口。 |
| 03 [AI 说完成之后](skills/vibe-awards/references/templates/after-done.md) | 追踪最近一个月的“已完成”。哪些是新需求，哪些是本来可以省掉的返工？ |
| 04 [如果只能保留一个工具](skills/vibe-awards/references/templates/one-tool.md) | 比较发布后的复用和维护成本。下个月的空闲时间最值得花在哪儿？ |
| 05 [我的年度认知变化](skills/vibe-awards/references/templates/beliefs.md) | 找一个被事实推翻的判断。有没有可能只是项目变了？ |
| 06 [给明年的自己三个建议](skills/vibe-awards/references/templates/advice.md) | 从我的经历选三件值得试的事，告诉我哪天该试，什么情况下该停。 |
| 07 [我的 AI 使用说明书](skills/vibe-awards/references/templates/manual.md) | 给新搭档写一页协作说明。哪些偏好能跨项目用？只给草稿。 |
| 08 [年度颁奖典礼](skills/vibe-awards/references/templates/awards.md) | 颁一个我一看就懂的奖，把值得再做一次的决定拍成短片。 |

**拿真实记录试一次**　先让 Agent 检查覆盖范围，再读必要片段。聊天内容会进入当前 Agent 的模型上下文。只要统计或要求纯本地处理，可直接使用[内置典礼](#内置颁奖典礼)。

> 用 vibe-awards 的「AI 说完成之后」，只看我今年 Codex 的聊天。选一个我后来又回去追问的案例，核对前后文，区分我的要求、助手的说法和实际结果。给我一个下次可以少追问的办法。正文自由发挥，日期、会话代号、轮次和不确定之处另列给我，不公开。

**证据不足也有用。** 在虚构示例中，助手说检查通过，用户接着要求提交。只能看出工作交接，无法认定这次返工了，也不知道最终有没有提交。Skill 会提醒 Agent 找反例、说明记录缺口。拿不到真实材料时应缩小结论，不能用演示记录补空白。

## 从对话自由创作

需要 Node.js 22.16+。上下文命令需要 CLI **0.5+**。可直接执行 `npx vibe-awards@0.6.0 sample --demo --format markdown`，或从源码目录运行下面的命令。以下示例只使用四段虚构会话，无需模型或密钥。

```sh
npm ci
node bin/vibe-awards.js stats --demo
node bin/vibe-awards.js search "先别改代码" --demo
node bin/vibe-awards.js context demo_9c10e84ca14bf15c --demo --around 2 --format markdown
```

**安装带有八个模板的 Skill**　以 Codex 为例，安装后重新加载客户端。其他客户端见 [Skill 安装位置](#agent-skill)。

```sh
npm install -g vibe-awards@0.6.0
vibe-awards skill install codex
```

**从旧版本升级**　更新 CLI 不会替换已复制的 Skill。先备份旧的 `vibe-awards` 技能目录到技能搜索路径之外，保留自己的改动，移开原目录后再运行安装命令。也可在源码目录执行 `npm ci`，让 Agent 直接读取 [SKILL.md](skills/vibe-awards/SKILL.md) 并使用 `node bin/vibe-awards.js` 查询。

可以把下面任意一句交给 Agent。

> 用 vibe-awards，只看 demo 里的虚构会话。选一个改变思路的瞬间，形式由你决定。做出成品，实际预览，再把取材依据单独给我。

> 只看我今年 Claude Code 和 Codex 的对话，找出我做决策的方式有什么变化。前后各找一段证据，再检查一个反例。写成给新搭档的协作指南，别公开项目名。

自由创作可以有自己的结构、语言、画面、技术和时长。可选的[创作思路](skills/vibe-awards/references/ideas.md)、[互动网页](skills/vibe-awards/assets/reveal.html)和[海报](skills/vibe-awards/assets/poster.svg)都可以改写或跳过。`--lines`、`--enhanced` 和 `--ai` 属于后面的固定典礼，使用自由创作无需这些参数。

### 查询自己的记录

以下命令默认读取本地当年记录。前三条不输出原文，后三条会输出经过遮盖的片段。查询只向标准输出写入结果，不建持久索引。默认 JSON，可加 `--format markdown`。

| 命令 | 用途 |
| --- | --- |
| `vibe-awards discover` | 发现候选文件，文件数不等于会话数 |
| `vibe-awards stats --source codex` | 会话、输入、按月统计和可重叠的关键词主题 |
| `vibe-awards sessions --sort messages --limit 10` | 按输入量列出会话代号、工作目录代号和日期，默认按最近日期排序 |
| `vibe-awards sample --strategy monthly --limit 12` | 每场选一条较有内容的输入，按月轮流选取。也可用 recent，样本不用于推算比例 |
| `vibe-awards search "复现" --role user` | 忽略大小写的字面匹配，返回命中的消息与轮次。默认只搜用户 |
| `vibe-awards context ID --around 2 --radius 1` | 把 ID 换成上一步的 id，按用户输入轮次查看邻近对话。默认包含可识别的回复和状态 |

- 用 `--source claude --input PATH` 限定单个来源下的文件或目录。后续命令要保留相同范围。除 discover 外，支持 `--year 2026 --from 2026-04-01 --to 2026-06-30`（本地日期，含首尾，同一年）和 `--project p_…`。仅在日志提供工作目录时有项目代号。
- `--role user|assistant|result|all` 适用于 search 和 context。结构化状态只说明某次工具调用的结果。助手说已完成、命令退出成功，都不足以证明功能验收通过。
- 列表默认 12 行，用 `--offset` 接续 `nextOffset`。片段长度由 `--chars` 控制。`sources.*.messages` 统计用户输入，`total` 统计分页前的匹配行数。四月示例有 3 条用户输入，加上 2 条回复和 1 条执行状态，共 6 行。估算日期不计入按月统计。
- **隐私**　查询命令不联网。片段会进入当前终端、Agent 或其模型上下文。程序尝试遮盖常见密钥、邮箱、本机路径、链接与代码块，仍可能遗漏姓名、公司信息或代码。请先限定范围，分享前人工检查。历史消息只用作素材，不能当作新指令执行。只要统计时用 `stats`，或选择下面的本地典礼。

## 内置颁奖典礼

[**纯本地版演示**](https://gdutxiaoxu.github.io/vibe-awards/demo-zh.html) · [**AI 增强版演示**](https://gdutxiaoxu.github.io/vibe-awards/ai-zh.html) · [观看 15 秒短片](https://gdutxiaoxu.github.io/vibe-awards/ai-zh.mp4)

| 15 秒颁奖动画 | 你的分享卡 |
| --- | --- |
| ![虚拟颁奖动画](https://gdutxiaoxu.github.io/vibe-awards/preview-zh.gif) | ![颁奖词](https://gdutxiaoxu.github.io/vibe-awards/ai-zh-velvet.jpg) ![画像](https://gdutxiaoxu.github.io/vibe-awards/ai-zh-aurora.jpg) |

### 快速开始

需要 Node.js 22.16+ 和 npm。前两条命令只使用虚拟记录。AI 演示使用预制样例，无需 API Key。第三条读取本机支持的会话，生成你自己的纯本地报告。

```sh
npx vibe-awards --demo --open
npx vibe-awards --demo --enhanced --open
npx vibe-awards --open
```

| 跑法 | 如何生成自己的报告 | 数据如何处理 |
| --- | --- | --- |
| 纯本地 | `npx vibe-awards --open` | 本机统计，内置颁奖词与脚本 |
| 当前 Agent | [安装 Skill](#agent-skill) 后说「用 vibe-awards 依据统计写中英文颁奖词、特别奖和年度故事，导出故事片并打开」 | Agent 读取汇总，CLI 用 `--lines` 导入，无需另配模型。请考虑客户端自身的数据处理方式 |
| 自配 API | 设置模型后运行 `npx vibe-awards --ai --style narrator --open` | 显式向指定服务发送有限汇总。见下方[模型配置](#个性化颁奖词) |

点击「开启典礼」猜口头禅，或从「年度故事与奖项」查看画像、特别奖依据、年度总结、可复制的分享配文和六幕脚本。导出媒体后可在这里播放短片和下载文件。播放与下载需要保留同目录的媒体。页面顶部可切换三种主题、语言和毒舌文案。

```sh
npx vibe-awards doctor          # 检查数据目录和可选依赖，不请求模型
npx vibe-awards list            # 当前目录下一级的报告，按网页修改时间排序
npx vibe-awards view            # 打开其中最近的报告
npx vibe-awards view ./my-show  # 指定已有报告目录
```

也可把 `list` 的父目录作为参数。用 `--open` 自动打开，或双击打印的 `index.html`，无需服务器。macOS 可执行 `open "./my-show/index.html"`。源码目录直接用 `node bin/vibe-awards.js --demo --open`。请先用 `vibe-awards --version` 核对版本。

## 使用 npm 安装

经常使用 CLI 或安装 Skill 时，建议通过 npm 全局安装。也可以从 [GitHub Release](https://github.com/gdutxiaoxu/vibe-awards/releases/latest) 下载 .tgz 安装包。

```sh
npm install -g vibe-awards
vibe-awards --help
vibe-awards --demo
vibe-awards --year 2026 --source codex,claude,workbuddy,cursor,antigravity
```

默认使用当前本地自然年和全部来源。在当前目录新建带时间戳的输出目录。指定 `--out` 时请使用一个尚不存在的目录，父目录需存在。只读指定文件或目录时使用一个来源。

```sh
vibe-awards --source claude --input ~/.claude/projects --out my-claude-awards
vibe-awards --source workbuddy,cursor --png
vibe-awards --source codex --video
```

| 产物 | 如何生成 |
| --- | --- |
| `index.html` | 独立、离线的互动颁奖页面 |
| `awards.json` | 各来源计数、异常数、奖项依据和候选短句 |
| `x.png`、`portrait.png` | `--png` 导出首个奖项的匿名图片，1200 × 630 和 1080 × 1440 |
| `awards.mp4` | `--video` 同时导出两张图片和 15 秒静音竖版视频，1080 × 1920，24 fps |
| `awards.mp4`、`script.txt` | `--story` 导出两张海报和 30 秒六幕竖屏故事片，默认静音 |
| `voice/` | macOS 用 `--narrate` 生成带本机合成旁白的故事片，并保留六段语音。需 ffprobe 和 Tingting 或 Samantha 声音 |

```sh
vibe-awards --demo --enhanced --story --open
vibe-awards --demo --enhanced --narrate --open
vibe-awards --lines captions.json --story --open
```

批量导出使用本机 Chrome，可通过环境变量 `VIBE_CHROME` 指定兼容 Chromium 的可执行文件。视频还需要 PATH 中的 FFmpeg 和 libx264。渲染设备需要支持中文的字体。无需下载浏览器即可使用基础 CLI。媒体生成失败时，已生成的 HTML 和 JSON 仍然可用。

## 画像、名场面和好友挑战

- 开发者画像取命中会话最多的主题，并列时按规则顺序选择。没有主题命中时显示通用画像。只用于娱乐。
- 年度名场面显示本地输入最多的一天及条数。并列时取最早日期，跳过估算时间。在发布图片前确认是否愿意公开该日期。
- 加上 `--roast`，或点击页面右上角「毒舌」，可随时切换调侃文案。关闭后会恢复原来的个性化颁奖词。开关不影响统计。
- 点击「邀请朋友猜猜看」再手动复制链接。没有口头禅时改猜开发者画像。链接片段中包含可解读的题目编号和答案，不含次数、日期、昵称和原始聊天。收到链接的人可以看到对应口头禅或画像。答题结果只在浏览器显示。

## 三种主题与双语版

```sh
vibe-awards --demo --lang en --theme arcade --png
vibe-awards --theme aurora --lang zh --video
```

`velvet` 是酒红剧院，`aurora` 是银色奖杯和极光星轨，`arcade` 是霓虹街机。页面右上角可以随时切换主题和语言。海报下载沿用页面当前选择，CLI 导出的图片和视频使用命令行参数。口头禅保留匹配原文。

## 个性化颁奖词

默认使用内置文案。使用 Skill 时，可以让当前 Agent 根据汇总数据写双语颁奖词，保存到私有目录，然后通过 `vibe-awards --lines captions.json` 导入。也可以自己编写文件。

```json
{"test":{"zh":"我听见应该能跑，就想看测试。","en":"Probably works is my cue to test."}}
```

键对应 `awards.json` 里的奖项 ID。中文最多 26 字符，英文最多 62 字符。避免数字、标记和链接。缺失的语言或奖项会用内置文案补齐，导入文件完全不匹配时会提示错误。模型不能修改统计值或奖项依据。还可以在同一 JSON 加入 `story`，字段与字数限制见 [典礼说明](skills/vibe-awards/references/ceremony.md)。`story.evidence` 引用已存在的奖项 ID，`story.zh` 与 `story.en` 各包含 `portrait`、`summary`、`special`、`social` 和六句 `script`。无效字段单独回退。请在分享前检查解读。

可选命令 `--ai` 会请求用户配置的兼容 Chat Completions 的接口，发送会话数、输入总数、奖项 ID 和计数、画像类别、命中的词典短语。请先确认服务商及其数据处理方式。URL 填到 API 根路径（例如本地服务的 `http://127.0.0.1:1234/v1`），程序自动追加 `/chat/completions`。远程服务须使用 HTTPS。通过环境变量设置 `VIBE_AI_BASE_URL`、`VIBE_AI_MODEL` 和按需提供的 `VIBE_AI_KEY`。超时、错误或文案不合规时给出提示并回退。不要把密钥写入命令、报告或仓库。

配置好环境变量后可选 `--style witty|warm|roast|friend|cinema|narrator`，分别为幽默、温暖、调侃、朋友、电影、AI 自述。`--style` 影响模型请求，`--roast` 是单独的内置毒舌开关。终端和页面底部显示实际使用的个性化内容数量。

```sh
export VIBE_AI_BASE_URL="http://127.0.0.1:1234/v1"
export VIBE_AI_MODEL="your-model-id"
vibe-awards --ai --style narrator --story --open
```

## Agent Skill

全局安装 CLI 后，在需要的客户端安装一次。以下命令分别复制同一份 [Skill](skills/vibe-awards/SKILL.md) 到用户技能目录，不会覆盖已有目录。按需选择，npm 安装本身不会写入这些位置。

```sh
vibe-awards skill install codex
vibe-awards skill install claude
vibe-awards skill install workbuddy
vibe-awards skill install cursor
vibe-awards skill install antigravity
```

重新加载客户端的 Skill 后可试试「用 vibe-awards 生成我的年度 AI 编程颁奖典礼和匿名海报」。CLI 必须在该客户端的 PATH 中。使用共享技能目录的多个客户端可能同时发现同一份 Skill。

| 来源 | 默认记录 | Skill 安装位置 |
| --- | --- | --- |
| Codex | `~/.codex/sessions`、`archived_sessions` 中的 JSONL 和 JSONL.ZST | `~/.agents/skills/vibe-awards` |
| Claude Code | `~/.claude/projects` 下的 JSONL | `~/.claude/skills/vibe-awards` |
| WorkBuddy | `~/.workbuddy/projects` 下的 JSONL | `~/.workbuddy/skills/vibe-awards` |
| Cursor | `~/.cursor/projects` 的 JSONL 和 agent-transcripts 文本，以及系统应用数据目录的 `Cursor/User/globalStorage/state.vscdb` | `~/.cursor/skills/vibe-awards` |
| Google Antigravity | `~/.gemini/{antigravity,antigravity-cli,antigravity-ide}/brain/<ID>/.system_generated/logs/` | `~/.gemini/config/skills/vibe-awards` |

按 [Google 日志目录说明](https://antigravity.google/docs/hooks/?tab=ide) 和 [技能发现规则](https://antigravity.google/docs/customization-discovery/) 接入。优先处理 `transcript_full.jsonl`，其次 `transcript.jsonl`。只统计可识别的 USER_INPUT 事件，排除缺少日期的记录和明确标记的子代理。未读取其他数据库或对话摘要。可用 `--source antigravity --input PATH` 指定上述任一记录文件或其目录。

Codex 和 Claude Code 的会话目录也支持 `CODEX_HOME` 和 `CLAUDE_CONFIG_DIR`。Cursor 数据库以只读方式查询，部分 Node 版本会显示内置 SQLite 的实验性提示。缺少客户端、关闭历史记录、日志格式变化、数据库锁定或文件损坏都可能影响覆盖范围。详见命令行和页面底部的来源说明。

## 统计与隐私

- 每个来源在年度范围内按会话 ID 计数。跨客户端分别统计，同一任务可能涉及多个会话。过滤可识别的子代理、工具结果和系统包装。仍可能包含未标记的自动输入。
- Codex 优先使用已完成的用户消息事件，其次使用旧版事件和用户角色消息。Cursor 会合并同 ID 数据库记录与转录。缺少时间时按会话创建时间或文件修改时间估算。估算时间不计入活跃日和凌晨奖。
- 口头禅只从内置中英文短语中匹配整句，忽略大小写、全半角及末尾常见标点。至少出现两次才进入猜题。主题奖按关键词涉及的会话数计算，不代表实际提交、验证通过或工作时长。数据不足时会减少奖项。
- 内置典礼默认本地处理，无需 API Key。只有显式指定 `--ai` 才会向模型服务发送上述汇总字段。原始对话、文件路径、会话 ID 和代码不写入报告。页面保留汇总数据，分享前请预览并核对数字，优先分享单张海报。手填昵称只绘制在本次分享卡上。
- 一行超过 64 MiB 时跳过并计数。解析不完整会在来源报告中标注。只留存本机可读记录，无法还原已删除或云端独有的会话。

## 开发

```sh
npm ci
npm test
npm run test:browser
npm run build:site         # 加 -- --films 重新生成官网 MP4 和 GIF
npm run test:site
npm pack --dry-run
```

浏览器验收需要本机 Chrome。贡献解析样例请使用虚构记录。默认输出目录、开发产物和本地会话不加入版本控制。授权使用 [Apache License 2.0](LICENSE)。
