---
title: "Codex 自动工作总结与 Jira 工时登记"
date: 2026-12-11
category: AI 辅助研发
description: "Codex 工作总结、Jira 工时登记与团队部署流程。"
keywords: [AI, 研发, 实践]
---

> 这版文档已经按当前自动化链路完整重写：Codex 自动化负责总结、Jira 子任务创建/复用、worklog 写入和飞书发送；Mac 快捷指令只负责刷新并打开本地 HTML 看板。团队成员复制“一键部署提示词”给 Codex 后，应能在自己的本机生成同类自动化。


## 一、这套自动化到底做什么

![Codex 自动化总链路图](/assets/ai-development-imports/codex-work-summary-jira-time-01.png)

目标不是简单生成日报，而是把日常工作证据自动沉淀到真实 Jira 子任务中，并同步给飞书。它按上午、下午两个窗口运行。

- 采集来源：Git 提交、Codex 会话、Jira MCP issue 与 worklog。
- 处理方式：按真实事项拆分，查找或创建具体 Jira 子任务，再登记 worklog。
- 输出结果：飞书私聊工作总结、本地 HTML 工时看板、可追踪的 Jira worklog。
- 禁止行为：不写 fallback worklog，不直接写父 Jira，不编造空白时间，不把多个独立事项打包。

```mermaid
flowchart LR
  A[Git commits] --> D[Codex cron automation]
  B[Codex sessions] --> D
  C[Jira MCP] --> D
  D --> E[Work item splitting]
  E --> F[Parent route table]
  F --> G[Search or create real Jira subtask]
  G --> H[Add and confirm worklog]
  H --> I[Feishu private summary]
  H --> J[Refresh local dashboard HTML]
  K[Mac Shortcut] --> J
  K --> L[Open today.html]
```

## 二、当前职责边界

| 组件 | 负责什么 | 不负责什么 |
|-|-|-|
| Codex cron 自动化 | 采集 Git/Codex/Jira，拆分事项，创建或复用真实 Jira 子任务，写 worklog，发送飞书总结，刷新看板。 | 不负责人工确认弱证据事项，不为了凑工时编造工作。 |
| Jira MCP bridge | 在自动化环境没有直接暴露 Jira MCP 工具时，提供本机 MCP 调用入口。 | 不绕过 MCP 做浏览器自动化，不打印凭证。 |
| HTML 看板脚本 | 只读聚合当天 Jira worklog，生成 today.html 和按日期命名的 HTML。 | 不写 Jira，不改 worklog。 |
| Mac 快捷指令 | 点击后运行看板脚本并打开 today.html。 | 不是自动总结和自动登记工时的主链路。 |

## 三、父 Jira 路由表

创建真实子任务时必须直接使用标准 Jira parent 字段。下面这些父 Jira 只作为 parent，不作为 worklog 直接写入目标。

| 业务归属 | 父 Jira | 关键词 |
|-|-|-|
| win-note 表格 / Sheet | SEEWOOS-235829 | 表格、Sheet、整表、单元格、拖拽、拖动、缩放、协同、remote draft、draft preview、handoff、附着、笔迹、手指选择 |
| win-note 背景 / 词条 | SEEWOOS-236444 | 背景、ThemeModal、PatternBackground、viewport background、Background layer、背景导出、纹理、点阵、线型、足球场、漂浮 |
| win-note 文本 / 脑图 | SEEWOOS-235141 | 文本、extend-editor、TextBox、smartPen、OCR、hover 框、Hoveror、划线删除、漫游 hover |
| win-note 其他 / AI / 联调 | SEEWOOS-243818 | davinci docs、登录联调、Einstein、Selection AI、AI Canvas、Dify BFF，以及不属于上面三类的 win-note 工作 |
| spark / newNewton | SEEWOOS-243819 | spark、newNewton、AirClass、bytello-native-js、share token、x-auth-app、Bridge、资源菜单、认证治理 |
| spark-3d / GLB | SEEWOOS-244342 | spark-3d、GLB、GLB Tools、GLB 压缩、空间校正、批量压缩 |
| e-creator / activity | SEEWOOS-244341 | e-creator、ecreator、activity 链路、活动预览、活动编辑、AI 生成语言、活动类型 |
| bloom / en-bloom | SEEWOOS-243820 | bloom、en-bloom、oversea、overseas、海外、课件导入、对话练习、metadata、frameworkType |
| 提效 / 自动化 / 工具 | SEEWOOS-244325 | Jira 工时、Codex 自动化、飞书总结、看板、Mermaid、Skill、提示词、周报 |
| 无法归类但证据充分 | SEEWOOS-244110 | 真实工作证据明确、事项边界清楚，但无法判断业务父级时使用；不是 fallback worklog 桶 |


> 无法判断业务归属但工作证据充分时，才建到 SEEWOOS-244110。SEEWOOS-213449 只用于历史看板识别或人工明确指定，不作为自动归集目标。


## 四、自动写 Jira 的决策流

![Jira 工时写入决策流](/assets/ai-development-imports/codex-work-summary-jira-time-02.png)

自动化的核心判断是：先确认真实工作证据，再定位具体 Jira，最后写入可确认的 worklog。

```mermaid
flowchart TD
  A[Work evidence found] --> B{Has concrete Jira key?}
  B -->|Yes| C[Read issue and worklog]
  B -->|No| D{Can classify parent route?}
  D -->|Yes| E[Search children under routed parent]
  D -->|No but evidence is clear| F[Search children under SEEWOOS-244110]
  D -->|Evidence weak| X[Draft only]
  E --> G{Existing matching child?}
  F --> G
  G -->|Yes| H[Reuse child]
  G -->|No| I[Create real subtask]
  C --> J{Duplicate marker?}
  H --> J
  I --> J
  J -->|No| K[Add worklog]
  J -->|Yes| L[Skip duplicate]
  K --> M[Read back and confirm]
  M -->|Confirmed| N[Report success]
  M -->|Unconfirmed| O[Report attempted but do not retry]
```

- 已有明确 Jira key：读取 issue 和 worklog，确认与本人工作强相关后写入。
- 没有 Jira key 但事项清楚：按路由表选择 parent，先查重，再复用或创建真实子任务。
- 证据不足或事项边界不清：只生成草稿，不创建 Jira，不写 worklog。
- 写入后必须读回确认稳定标记；未确认不得重复写。

## 五、团队成员使用前准备

| 准备项 | 说明 | 缺失时处理 |
|-|-|-|
| Codex Desktop / Codex CLI | 需要能创建本地文件、运行脚本、配置 Codex cron 自动化。 | 让 Codex 先检查能力；不能创建 cron 时生成手动脚本。 |
| Jira MCP | 优先使用 mcp-atlassian/Jira MCP。 | 没有 MCP 时先安装或配置；不要改用浏览器自动化。 |
| lark-cli | 用于飞书私聊发送。建议用显式 profile。 | 没有 profile 时由 Codex 引导配置，禁止打印 app secret。 |
| Git 作者身份 | 用于过滤“我的提交”。 | Codex 可从 git config 和近期 commit 推断，不能确认再问。 |
| 飞书收件人 | 通常是自己的 open_id 或机器人可发的用户。 | 不能确认时先部署 Jira 与看板，飞书发送降级为草稿。 |

## 六、一键部署提示词


> 团队成员只需要把下面整段复制给自己的 Codex。Codex 应该按本机环境部署，而不是照抄你的绝对路径。


```text
请在我的本机完整部署一套 Codex 自动化：每天自动生成工作总结、自动创建或复用真实 Jira 子任务、自动登记 Jira worklog、自动发送飞书总结，并提供一个可点击刷新的本地 HTML 工时看板。

任务类型：complex_dev。请先搜索本机环境和现有配置，再实现。不要只给方案，直接完成部署、验证和交付说明。

一、真实目标
- 上午和下午各有一个 Codex cron 自动化。
- 自动化采集 Git 提交、Codex 会话、Jira MCP 数据，生成工作总结。
- 对高置信真实工作，先查找或创建真实 Jira 子任务，再把 worklog 写到该具体子任务。
- 不允许把工时直接写到父 Jira，不允许写 fallback 桶，不允许为了凑满 8h 编造或重复登记。
- 自动化发送一条简短飞书私聊总结。
- 本地提供一个 HTML 工时看板，Mac 快捷指令点击后只负责刷新并打开看板。

二、先做环境发现
请自动检查这些信息，能自动发现就不要问我：
- OS、shell、HOME、CODEX_HOME、Codex automations 目录。
- lark-cli 路径和版本；优先使用显式 --profile，不要切换全局 profile。
- Jira MCP 工具是否直接暴露；如果没有，检查本机 mcp-atlassian 或可用 MCP bridge。
- Git 作者身份：从 git config、近期 commit、Codex 会话里推断；不能确认时再问。
- 飞书收件人 open_id、lark-cli profile、机器人或用户发送方式；不能确认时再问。
- Jira 项目 key、issue type、assignee；默认 project_key=SEEWOOS、issue_type=Subtask，assignee 尽量使用当前 Jira 用户。

三、部署文件
请在一个固定本地目录创建或更新以下文件，目录可按我的环境选择，建议为 ~/Documents/Codex/jira-worklog-automation：
- scripts/jira_mcp_worklog.py：Jira MCP bridge，支持 get-issue、search、get-worklog、route-parent、create-issue、ensure-worklog。
- scripts/generate_jira_worklog_dashboard.py：只读生成 HTML 看板，输出 outputs/jira-worklog-dashboard-today.html 和按日期命名的 HTML。
- scripts/jira_worklog_dashboard_shortcut.sh：Mac 快捷指令可调用，负责刷新并 open today.html。
- scripts/test_parent_routing.py：最小路由测试。
- config/routes.json 或脚本内等价配置：保存父级路由表。
- README.md：写明如何运行、如何创建 Mac 快捷指令、如何排错。

四、父级路由表
创建真实子任务时必须直接使用标准 Jira parent 字段。路由如下：
- win-note 表格 / Sheet / 整表 / 单元格 / 拖拽 / 拖动 / 缩放 / 协同 / remote draft / draft preview / handoff / 附着 / 笔迹 / 手指选择 -> SEEWOOS-235829。
- win-note 背景 / ThemeModal / PatternBackground / viewport background / Background layer / 背景导出 / 纹理 / 点阵 / 线型 / 足球场 / 漂浮 -> SEEWOOS-236444。
- win-note 文本 / extend-editor / TextBox / smartPen / OCR / hover 框 / Hoveror / 划线删除 / 漫游 hover -> SEEWOOS-235141。
- win-note 其他 / davinci docs / 登录联调 / Einstein / Selection AI / AI Canvas / Dify BFF -> SEEWOOS-243818。
- spark / newNewton / AirClass / bytello-native-js / share token / x-auth-app / Bridge / 资源菜单 / 认证治理 -> SEEWOOS-243819。
- spark-3d / GLB / GLB Tools / GLB 压缩 / 空间校正 / 批量压缩 -> SEEWOOS-244342。
- e-creator / ecreator / activity 链路 / 活动预览 / 活动编辑 / AI 生成语言 / 活动类型 -> SEEWOOS-244341。
- bloom / en-bloom / oversea / overseas / 海外 / 课件导入 / 对话练习 / metadata / frameworkType -> SEEWOOS-243820。
- 提效 / Jira 工时 / Codex 自动化 / 飞书总结 / 看板 / Mermaid / Skill / 提示词 / 周报 -> SEEWOOS-244325。
- 无法判断业务归属但真实工作证据充分 -> SEEWOOS-244110。

五、自动化行为
请创建或更新两个 Codex cron 自动化；如果当前环境有 automation_update 工具，优先使用工具创建或更新，不要只写本地文件。没有工具时，按本机 Codex automations 目录格式创建。
- 上午自动化：工作日 11:40，时间范围为前一日 18:00 到当前运行时间，标题为【上午工作总结】。
- 下午自动化：工作日 17:40，时间范围为当日 11:40 到当前运行时间，标题为【下午工作总结】。
- 两个自动化都使用 local 执行环境，cwd 指向部署目录或一个稳定工作目录。
- 自动化 prompt 必须自包含，不依赖我记得规则。

六、Jira 写入规则
- 使用 Jira MCP：jira_search、jira_get_issue、jira_get_issue_dates、jira_get_worklog、jira_add_worklog、jira_create_issue。
- 如果当前自动化环境没有直接暴露 Jira MCP 工具，使用本机 scripts/jira_mcp_worklog.py bridge；bridge 只能启动本机 Jira MCP，不得绕过为浏览器自动化。
- 创建前必须先查重：先查目标 parent 下最近子任务，再查所有业务父级和 SEEWOOS-244110。
- 同一真实事项、同一 issue、同一时间窗口最多写一条 worklog。
- worklog comment 使用稳定标记：[codex-worklog:YYYY-MM-DD:上午|下午:ISSUE]。
- 写入前读取 worklog 查重，写入后再次读取确认包含稳定标记。
- 确认失败时不得重复写，只能在飞书总结里标为已尝试但未确认。
- 不允许直接写父 Jira worklog，不允许写 SEEWOOS-213449 或其他 fallback 桶。
- 不允许把多个独立事项打包到一个 Jira 或一条 worklog。
- 不允许编造工时，不允许为了凑满 8h 扩大时长；只按真实证据和时间窗口估算。

七、飞书发送规则
- 只发送最终总结正文，不发送采集过程、raw JSON、diff、密钥或长日志。
- 如果 lark-cli profile 不存在，优先让用户配置或使用环境变量；不得打印 app secret、token、cookie。
- 如果飞书发送失败，保留正文并汇报“总结已生成但未发送”，不要降级为随便的授权方式。
- 私聊正文控制在 800 字以内，包含：时间、工作事项、工时建议、Jira 工时结果、风险/后续、数据来源。

八、Mac 快捷指令
- 创建一个 shell 脚本供快捷指令调用，例如 ~/.local/bin/codex-jira-dashboard.sh。
- 该脚本只做三件事：进入部署目录、运行 generate_jira_worklog_dashboard.py、open outputs/jira-worklog-dashboard-today.html。
- 快捷指令不是自动总结和自动登记 Jira 的主链路，只是看板刷新入口。

九、验证标准
部署完成前必须运行并汇报：
- python3 -m py_compile 通过。
- scripts/test_parent_routing.py 通过。
- route-parent 样例通过：win-note/表格 -> SEEWOOS-235829；win-note/背景 -> SEEWOOS-236444；win-note/TextBox -> SEEWOOS-235141；GLB -> SEEWOOS-244342；e-creator/activity -> SEEWOOS-244341。
- dashboard 生成成功，today.html 存在，无外部脚本，无敏感词命中。
- Codex 自动化处于 ACTIVE，上午/下午时间正确。
- 如果 Jira MCP 或飞书不可用，明确说明缺什么，不要假装成功。

十、交付
最后请输出：
- 部署目录。
- 两个自动化名称、状态、时间。
- Mac 快捷指令脚本路径。
- 看板 HTML 路径。
- 验证结果。
- 仍需我补充的配置。
```

## 七、自动化运行提示词必须包含的规则

部署提示词会要求 Codex 生成上午和下午两个 cron 自动化。它们的运行 prompt 至少必须覆盖以下规则。

```text
自动化运行提示词必须包含这些核心规则：
1. 采集 Git、Codex 会话、Jira MCP，生成工作总结。
2. 只把本人真实工作写入 Jira；候选 issue 必须与 Git/Codex/Jira 证据强相关。
3. 按父级路由表查找或创建真实子任务；不能直接写父 Jira worklog，不能写 fallback 桶。
4. 每个真实事项单独匹配/创建 Jira，单独登记工时；不同项目、模块、目标、验收结果不得打包。
5. 写入前查重，写入后确认；确认失败不重复写。
6. 飞书只发最终总结，不发原始日志、diff、token、cookie、raw JSON。
7. 完成写入或跳过重复后刷新 dashboard；看板失败不影响已确认的 Jira 结论。
8. 没有证据时不要编造工作，也不要为了让总时长达到 8h 而扩大时长。
```

| 自动化 | 建议时间 | 时间窗口 | 输出标题 |
|-|-|-|-|
| 上午自动化 | 工作日 11:40 | 前一日 18:00 到当前运行时间 | 【上午工作总结】 |
| 下午自动化 | 工作日 17:40 | 当日 11:40 到当前运行时间 | 【下午工作总结】 |

## 八、Mac 快捷指令看板

快捷指令只做看板刷新。它不负责采集工作内容、不负责创建 Jira、不负责写 worklog。

```zsh
#!/bin/zsh
set -u
set -o pipefail
PROJECT_DIR="$HOME/Documents/Codex/jira-worklog-automation"
GENERATOR="$PROJECT_DIR/scripts/generate_jira_worklog_dashboard.py"
DASHBOARD="$PROJECT_DIR/outputs/jira-worklog-dashboard-today.html"
LOG_DIR="$HOME/tmp"
LOG_FILE="$LOG_DIR/jira-worklog-dashboard-shortcut.log"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$HOME/.local/bin:$PATH"
mkdir -p "$LOG_DIR"
cd "$PROJECT_DIR" || exit 1
"$GENERATOR" >>"$LOG_FILE" 2>&1
open "$DASHBOARD"
```

1. 打开 macOS 快捷指令。
2. 新建快捷指令，添加“运行 Shell 脚本”。
3. Shell 选择 zsh，输入脚本路径，例如 \~/.local/bin/codex-jira-dashboard.sh。
4. 点击运行后应生成并打开 outputs/jira-worklog-dashboard-today.html。

## 九、部署验收清单

- [ ] scripts/test_parent_routing.py 通过。

- [ ] python3 -m py_compile 对所有 Python 脚本通过。

- [ ] route-parent 样例能正确返回 win-note 表格、背景、文本、GLB、e-creator 对应父 Jira。

- [ ] dashboard 能生成 today.html，且无外部脚本、无敏感词命中。

- [ ] 两个 Codex cron 自动化处于 ACTIVE。

- [ ] 飞书发送可用；不可用时能输出“总结已生成但未发送”。

- [ ] Jira 写入前能查重，写入后能读回确认稳定标记。

## 十、常见问题

### HTML 看板没有更新

- 先手动运行 generate_jira_worklog_dashboard.py，看输出里 today.html 是否存在。
- 确认 Jira MCP 或只读 Jira 查询可用。
- 确认快捷指令调用的是部署目录下的新脚本，而不是旧路径。

### 自动化没有写 Jira

- 检查是否有真实 Git/Codex/Jira 证据。只有弱语义相似或近期浏览线索时不会写。
- 检查 Jira MCP 是否暴露 jira_search、jira_get_worklog、jira_add_worklog、jira_create_issue。
- 查看飞书总结里的 Jira 工时结果：写入失败、待人工确认、已尝试未确认是不同状态。

### 工时低于 8h

- 这是允许的。自动化不会为了饱和工时编造工作。
- 如果确实漏采，应补充 Git/Codex/Jira 证据，或让 Codex 用明确日期重新分析。

### 新业务父 Jira 增加了

- 更新 route table。
- 更新 jira_mcp_worklog.py 的 route-parent 逻辑和测试。
- 更新上午/下午 Codex automation prompt。
- 更新 dashboard 默认父级列表。
- 更新团队文档。

## 十一、维护记录

| 日期 | 变更 | 影响 |
|-|-|-|
| 2026-06-18 | 废弃 fallback worklog；改为真实子任务创建/复用后写入。 | Jira 工时更细，避免写到父 Jira 或杂项桶。 |
| 2026-06-18 | 新增 spark-3d 与 e-creator 父级。 | GLB 与 activity/e-creator 不再混入 Spark/Bloom。 |
| 2026-06-18 | win-note 拆分为表格、背景、文本、其他。 | win-note 子 Jira 归属更贴近真实需求父级。 |

## 十二、部署时序图

![团队成员一键部署时序图](/assets/ai-development-imports/codex-work-summary-jira-time-03.png)

```mermaid
sequenceDiagram
  participant U as Team member
  participant C as Codex
  participant J as Jira MCP
  participant L as lark-cli
  participant M as macOS Shortcut
  U->>C: Paste deployment prompt
  C->>C: Detect local paths and configs
  C->>C: Create scripts and route tests
  C->>J: Validate read/search/create dry run if available
  C->>L: Validate Feishu profile or ask for missing config
  C->>C: Create morning and afternoon cron automations
  C->>M: Create dashboard shortcut script
  C->>U: Report paths and validation results
```

---

原文来源：[Codex 自动工作总结与 Jira 工时登记](https://cvte.feishu.cn/wiki/SS0twzskDi3GYCkrPA0cZHVynLe)

