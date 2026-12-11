---
title: "DeepHarness 原安卓链路与 Note 链路对比（流程图版）"
date: 2026-12-11
category: AI 辅助研发
description: "DeepHarness 安卓与 Note 链路的业务分析、上下文、验证和交付对比。"
keywords: [AI, 研发, Harness]
---

**两条链路共用 DeepHarness 执行底座，区别主要在业务分析、上下文、验证方式、交付和复盘。**

### 1 入口与共享底座

人工 @ 入口共用，Note 根据标签确定业务归属。日批仍使用同一套触发器代码，但分别运行原安卓实例和 Note 实例。

```mermaid
flowchart TB
    J["Jira 评论 @机器人"] --> L{"同时有 NOTE版本标签
和 WinNote 业务标签？"}
    L -->|是| N["Note 模板
note_defect_fix"]
    L -->|否| C["原模板选择
模型分类或规则匹配"]
    C --> A["原缺陷修复、需求实现等模板"]
    AD["原安卓日批实例"] --> A
    ND["Note 独立日批实例"] --> N
    A --> S["共享执行底座
排队 → 准备工作区 → 启动 Agent"]
    N --> S
    S --> B["按选中模板
加载对应 Skills 和业务流程"]
```

例如标签 NOTE3.8.3＋win-note，正常评论“@机器人 帮忙分析一下”即可进入 Note；不需要额外写“winnote修复”口令，也不看解决版本。当前支持 NOTE+x.y.z，大小写不敏感，版本数字不限于示例；WinNote 业务标签也支持 win-note、winnote、win_note 等完整写法。

入口校验在触发器和后端都会执行；明确属于 Note 却缺少可用模板时，不回退到安卓流程。

### 2 主处理流程

下图对比需要继续研读和处理的主要路径。原安卓模板按固件、日志和设备环境展开；Note 将工作类型、执行范围和多仓交付单元分别记录。

```mermaid
flowchart TB
    S["共享平台启动对应业务任务"] --> A1["安卓：读取 Jira、日志和附件"]
    S --> N1["Note：读取 Jira 和本次指令"]
    A1 --> A2["核对固件、manifest
App 职责和历史经验"]
    A2 --> A3["源码定位与方案分析"]
    A3 --> A4{"允许且能安全实施？"}
    A4 -->|是| A5["修改代码、独立预审
提交分支和 MR"]
    A5 --> A6["按支持条件编译 APK
真机、MockingBoard 或替代验证"]
    A6 --> A7["Jira 报告、在线报告
原业务通知"]
    A4 -->|仅分析或无法实施| A7
    N1 --> N2["判断缺陷、需求或混合工作
另行判断执行范围"]
    N2 --> N3["WISE 关系与案例、目标源码
核对分支、实际包和锁文件"]
    N3 --> N4{"全部交付单元可实施？"}
    N4 -->|是| N5["按依赖逐单元修改
允许的静态、类型和局部检查"]
    N5 --> N6["独立 Web 预审
逐仓提交分支和 MR"]
    N6 --> N7["Jira 完整交接、WISE 案例
Note 飞书简报"]
    N4 -->|仅分析、已实现或待确认| N7
    A7 --> F["保留本次处理结果与待验收项"]
    N7 --> F
```

**两边的“分析一下”都不等于“只分析”。** Note 会先判断问题性质，再判断是否允许实施；明确要求“不改代码”才限制实施。虽然模板叫 note_defect_fix，它也支持需求、改进和混合工作。

**Note 没有自动运行验证，不代表不验证。** 它仍执行目标仓库允许的静态、类型、局部检查和独立预审，并写清人工自测步骤。原安卓链路有构建、设备验证能力，也要按实际条件说明验证覆盖范围。

Note 普通日批 SKIP 在初筛时静默结束；人工 @ 即使仅分析、已经实现或受阻，也应得到答复。存在部分已交付 MR 时保留实际成果，不把部分完成写成全部完成。

### 3 关键规则与例子

| 对比点 | 原安卓链路 | Note 链路 |
|-|-|-|
| 版本与源码定位 | 固件、manifest、App 画像和维护分支 | Jira 标签版本＋WISE 仓库关系，再核对真实 refs、依赖及锁文件 |
| 跨仓处理 | 沿 App、Framework、系统层追查，也可以涉及多仓 | 显式拆成交付单元，记录每仓、每目标分支、依赖及完成状态 |
| SDK、组件兼容 | 按对应安卓契约检查 | 重点核对旧消费者、公开 API/类型、默认行为、历史数据和扩展入口 |
| MR 审查 | 使用原 mr_audit.yaml，按项目加载规则 | 仍复用同一模板，增加 Web 缺陷、性能和五仓上下文；服务端 Web 审查保留 |
| 最终交接 | Jira 摘要、详细报告、构建和运行验证结果 | Jira 本身保留原因、方案、复现、自测步骤、影响范围、各仓 MR 和待办 |
| 通知 | 原企微、飞书通知配置 | Note 独立飞书配置，简报 @ 当前经办人，详细内容留在 Jira |

Note 五仓覆盖 Web 应用、Davinci SDK、Electron/Node 桌面宿主、Galileo 组件与学科工具，以及 Einstein Node 后端。按实际职责和调用链选择本次需要研读的仓库，不要求每单全扫五仓。

**例子：公式乘号变星号。** 如果 Galileo 已有修复，而 WinNote 仍锁着旧包，Note 应识别为“库已修复、应用尚未采用”，只调整必要的依赖和锁文件；需要同时改库与应用时，再按依赖拆成不同交付单元。


> 代码 MR 提交、包发布、应用升级、后台部署和人工场景验收，是不同的完成状态。SUBMITTED 只表示代码交付，不能用静态检查或 MR 合入替代真实界面验收。


### 4 复盘与知识闭环

复盘触发时机沿用原机制，但两条业务分别关联自己的原任务和知识记录。

```mermaid
flowchart TB
    T["Jira 转入待测试、测试中或已合入"] --> P["沿用状态轮询机制
按原任务归属分流"]
    P --> A["原安卓复盘
绑定原 defect_fix 任务"]
    A --> A1["比较 AI、人工 MR
以及最终处理结果"]
    A1 --> A2["Confluence 复盘报告
按场景处理被替代的 AI MR"]
    A2 --> A3["原定时经验提炼"]
    A3 --> A4["共享经验摘要与专题"]
    A4 -.后续任务读取.-> A5["原安卓分析"]
    P --> N["Note 独立复盘
精确绑定原 Note 任务"]
    N --> N1["逐单元核对采纳证据
与人工验收反馈"]
    N1 --> N2["WISE：问题处理记录"]
    N2 --> E{"有可靠反证
证明原结论或方案错误？"}
    E -->|有| N3["WISE：错题与经验
记录纠正和适用边界"]
    E -->|没有| N4["保留案例和真实状态
不强行判成错题"]
    N2 -.后续任务检索.-> N5["Note 分析"]
    N3 -.后续任务检索.-> N5
```

原安卓复盘会比较 AI 与人工处置结果，写入 Confluence；符合对应场景时可能关闭被替代的 AI MR，再由经验维护流程提炼共享摘要和专题。

Note 复盘只读工单、原任务和实际交付证据，不关闭或合并 MR，不流转 Jira。它接续 WISE 中同一工单的案例；只有可靠反证证明原理解或方案错误时，才额外沉淀错题与纠正。

“转测试”“MR 已合入”“还没人验收”都不能直接等同于验收通过或修复失败。采纳、运行验收与知识检索可用性分别记录；缺少最终证据时保持 unknown。

| WISE 目录 | 用途 |
|-|-|
| /01-仓库与版本关系/ | 读取仓库职责和动态版本关系，结合真实 refs、包与锁文件核实。 |
| /02-问题处理记录/ | 按 Jira 身份接续处理过程、证据、MR、逐单元采纳与验证状态。 |
| /03-错题与经验/ | 有可靠反证时记录错误方案、更正结论和适用边界。 |

Note 日批和复盘分别使用独立实例、独立状态卷；人工入口、队列、容器、提交工具、预审、报告发布和 MR 审查继续复用平台能力。状态轮询沿用原窗口与去重机制，不额外承诺跨窗口或进程重启后的事件补偿。

### 5 图表源码与代码依据

下列源码分别对应正文三张原生画板，保留于本文，便于后续修改和重新生成。画板本身支持在飞书中编辑。

**图 1：入口与共享执行底座**

> 该只读嵌入块未能导出，[查看原文嵌入块](https://cvte.feishu.cn/wiki/DStKwSDRlinBwQkoiSVcn8AVnyg#X0XpdbVLEo1LKIxEw4BcR0cRnCg)（需飞书访问权限）。正文流程图已保留。

**图 2：主处理流程对比**

> 该只读嵌入块未能导出，[查看原文嵌入块](https://cvte.feishu.cn/wiki/DStKwSDRlinBwQkoiSVcn8AVnyg#doxcnuGhR2hFADx1QsYgC2Oz29d)（需飞书访问权限）。正文流程图已保留。

**图 3：复盘与知识闭环**

> 该只读嵌入块未能导出，[查看原文嵌入块](https://cvte.feishu.cn/wiki/DStKwSDRlinBwQkoiSVcn8AVnyg#doxcnihEr7NiVGFPZCPaVNnoacJ)（需飞书访问权限）。正文流程图已保留。

**代码依据（固定到本次说明的提交）**

- [Note 入口和双标签边界：src/deepharness/core/note_jira.py](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/src/deepharness/core/note_jira.py)
- [Note 主流程模板：templates/note_defect_fix.yaml](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/templates/note_defect_fix.yaml)
- [原安卓主流程模板：templates/defect_fix.yaml](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/templates/defect_fix.yaml)
- [共享 MR 审查模板：templates/mr_audit.yaml](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/templates/mr_audit.yaml)
- [Note 独立复盘模板：templates/note_defect_fix_closeout.yaml](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/templates/note_defect_fix_closeout.yaml)
- [原安卓复盘模板：templates/defect_fix_closeout.yaml](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/templates/defect_fix_closeout.yaml)
- [原安卓经验维护模板：templates/defect_fix_experience_review.yaml](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/templates/defect_fix_experience_review.yaml)
- [Note 仓库职责与兼容性要求：skills/note_project_context/SKILL.md](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/skills/note_project_context/SKILL.md)
- [Note 接入与隔离边界说明：docs/note-jira-integration.md](https://gitlab.gz.cvte.cn/raojianxun/deepharness/-/blob/222ee7be71a204a62ac80e39fd1fa17698f1ce66/docs/note-jira-integration.md)

---

原文来源：[DeepHarness 原安卓链路与 Note 链路对比（流程图版）](https://cvte.feishu.cn/wiki/DStKwSDRlinBwQkoiSVcn8AVnyg)

