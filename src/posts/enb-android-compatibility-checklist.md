---
title: "ENB 协议升级互通核查及 Android 确认清单"
date: 2026-12-11
category: ENB 与跨端文件互通
description: "ENB 跨端互通核查、版本证据、Android 链路边界及确认清单。"
keywords: [ENB, 跨端, 文件互通]
---

同一份 ENB 在 Android 原生 Note 与 win-note 打开后是否一致，需要逐项核对文件字段、转换过程、打开后的模型和实际画面。本文只记录当前 Windows 仓库中已核实的输入、处理和输出，以及历史 ENB 中实际存在的字段；Android 原生尚未核实的内容统一列为确认问题，不写成已发生的跨端差异。

本文与《Android 原生 ENB 核查清单与反馈模板》配套。Android 侧需要逐项提交实现、版本及文件证据，Windows 侧再据此形成双方已确认的差异清单。本轮不修改业务代码或制定新协议实现。

## 证据范围与版本

| 项目 | 本次事实 |
|-|-|
| 核查日期 | 2026 年 10 月 12 日 |
| 仓库及提交 | maxu/win-note；dev-3.8.4；ae402f33449a7bff8c1fec509a400f204d964c18 |
| Windows 证据 | 业务编解码、平台适配、背景渲染、导入后处理、Android WebView 调用路径 |
| 文件证据 | 仓库内 12 个历史 ENB，读取 Document.xml、各页 XML、资源条目；没有改写样本 |
| Android 原生证据 | 当前没有原生源码、成对保存文件或本轮实机结果 |
| 用户提供的现象 | Android 调整视口时会调整全部元素大小；修改阶段、字段及适用版本尚未核实 |
| 本轮验证 | 静态源码核查、历史包字段检查、XML 解析器对照；没有运行双端实机或构建 |
| 结论用语 | “源码事实”只说明代码路径；“文件事实”只说明包内数据；“静态计算”不等于运行生成新文件 |

Windows 与 Android WebView 在本文中分别命名。Android WebView 运行的是本仓库的模型和转换代码，不能以其行为代替 Android 原生实现。

### 依赖副本与实际发布包的边界

| 依赖 | package.json / yarn.lock 声明 | 本地 node_modules 副本 |
|-|-|-|
| @davinci/sdk | 3.8.3-beta.4 | 3.8.2-beta.15 |
| @maxu/board-file-parser | 3.8.3-beta.5 | 1.0.2-beta.14 |

当前运行态代码引用 generateEnbBoardXml、generateEnbSlideXml、relocateEnbSlideXml 等 API，本地旧 parser 副本没有这些实现。本文不据此描述新版 API 最终生成的 XML。Electron 最终 XML、ZIP 及资源处理经 WORK_SDK 请求完成，实际容器实现也不在该转发代码中。

本地副本的解析、命名或倍率限制仅记为该副本的行为，不能直接作为 Windows 发布包结论。Android 清单 A-IO-10 要求补齐对应发布版本。

依据：[依赖声明](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/package.json#L42)、[SDK 锁定版本](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/yarn.lock#L1428)、[parser 锁定版本](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/yarn.lock#L1824)、[运行态 parser 接口](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRuntimeEnbSave.parser.ts#L1)、[容器转发](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/ContainerSDK/_enbFile.ts#L3)。

## 数据互通全链路

以下覆盖本仓库实际参与数据流转的入口、编解码、落板、保存、退出及取消分支。Native 内部实现未知的步骤明确停在接口边界，不补写其内部行为。

### Windows Electron 完整文件打开

文件路径 → IOService / EnbHandler.open → ElectronFileAdapter.parseEnbFile → EN3 检测分支 → 普通 ENB 调用 DataTransformService.openEnbFile → ContainerSDK.openEnbFile → WORK_SDK 返回 EnbBoardDocument → EnbParser.parseToScene → Scene、Page、背景、元素解码 → BoardLifecycle.openBoardData → 创建页面与元素、切第一页 → formatInkAfterImport、背景登记、封面接管。

EN3 检测成功时另交 En3Handler，本文的 ENB 事实不能直接代替 EN3 转换事实。插入已有文档另走 insertBoardData，也执行笔迹后处理和背景登记；它不执行完整文档替换。

依据：[Electron 解析与 EN3](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/adapters/electron/electron.adapter.ts#L21)、[公共解析](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/dataTransform.service.ts#L113)、[打开及插入分支](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/filesHandlers/enb.handler.ts#L622)、[落板](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/filesHandlers/enb.handler.ts#L693)。

### Windows Electron 保存与另存为

选取保存目标 → createSaveContext 选择 legacy → 抓取 Scene、页面、元素与排序、封面及截图视口快照 → 公共 Transformer 编码 → EnbBoardDocument → JSON 字符串 → ElectronFileAdapter.writeFile → ContainerSDK.saveAsEnbFile → WORK_SDK 请求。

业务转换器输出的字段在后文逐项记录。容器是否附加其他配置、如何打包和提取资源，需要其实际版本源码或输出文件确认。

依据：[保存模式](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/filesHandlers/enb.handler.ts#L206)、[数据快照](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/base.handler.ts#L50)、[Electron 写入](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/adapters/electron/electron.adapter.ts#L117)。

### 普通 Web 完整文件

WebFileAdapter 使用 EnbFileWebParser 读取文件及资源，再调用公共 parseEnbData。业务默认资源模式为 cstore；local-object-url 是保真验证专用模式，不能把它当作正式文件持久化路径。

普通 Web 保存使用公共编码和 EnbFileWebParser.generateFile；有 fileHandle 时 createWritable/write/close，无句柄时触发下载。EnbHandler 的下载分支返回 DOWNLOAD_STARTED，不确认恢复检查点已保存。

平台选择顺序为 Electron、Android WebView、普通 Web。Android 自动协同入口另有以下状态流，不是所有 Android 原生 ENB 打开的共同流程。

依据：[Web 写入](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/adapters/web/web.adapter.ts#L217)、[下载返回语义](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/filesHandlers/enb.handler.ts#L1102)、[平台选择](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/adapters/index.ts#L17)、[Web 模式](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/adapters/web/web.adapter.ts#L27)。

### Android WebView 自动协同来源选择

入口要求 Android WebView 且 URL 的 collab=true。先保存 URL currentPage / targetRect，再调用 nGetCurrentEnbFolderPath 探测运行目录。

| 探测结果 | Android WebView 的后续路径 |
|-|-|
| 有效 folderPath | runtime 运行目录分支 |
| 探测超时、非法响应、Native 错误或 Bridge 错误 | legacy 完整 ENB 分支 |
| 已选择 runtime，后续初始化失败 | 不再切换到 legacy |

依据：[来源探测](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/index.vm.ts#L297)、[入口及模式分支](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/index.vm.ts#L622)、[自动协同参数](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/utils/envDetect.ts#L21)。

### Android WebView legacy 完整导入

nGetCurrentEnb 提供文件标识和 backgroundFollowScale；nGetCurrentEnbWorkFilePath 提供正式工作路径 → Native HTTP 下载完整 ENB Blob → AndroidFileAdapter / EnbFileWebParser 解析并上传选定资源 → 公共 parseToScene → 完整落板及后处理 → 应用文件外的模板策略 → 清理协同不支持背景 → 登记正式工作路径 → 按 URL currentPage 选页并安排 targetRect 恢复 → 用本地画板建立协同。

该入口显式传 exclude-background-images。普通完整文件解析、这个主动过滤入口、协同清理是三个不同步骤。

依据：[文件与工作路径](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/index.vm.ts#L344)、[下载与导入](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/index.vm.ts#L379)、[过滤和策略](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/index.vm.ts#L417)、[Android 完整解析](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/adapters/android/android.adapter.ts#L61)。

### Android WebView runtime 逐页导入

folderPath → 读取 Board.xml、解析页面顺序 → 校验 URL 页索引，越界采用 0 → 创建页面骨架与恢复会话 → 登记原始文档、源页面索引及工作路径 → 建立协同 → 查询 nGetEnbResouces 并接收资源状态 → 页面 Finish 入队 → 优先首屏页，读取 Slide XML → parseEnbSlideXml → 公共 parseAndroidCollabPage，启用 strictDecodeErrors → 应用运行态背景策略并清理 → applyAndroidCollabPage → 标记 Loaded。

已脱离协同时入口提前返回，不安排初始 targetRect。首屏加载完成后，仅在仍处于最初页面等条件成立时安排初始 targetRect；传 expectedPageId，且不再用迟到页索引切回初始页。

依据：[runtime 启动](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRunTimeEnb.service.ts#L174)、[页面骨架](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRunTimeEnb.service.ts#L330)、[Finish 排队](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRunTimeEnb.service.ts#L627)、[逐页转换](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRunTimeEnb.service.ts#L797)、[首屏恢复条件](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/index.vm.ts#L648)。

### Android WebView legacy 正式保存与临时退出包

| 路径 | 公共模型之后的实际调用 |
|-|-|
| 正式 Save / SaveAs，无 runtimeFolder | EnbFileWebParser.generateFile → uploadFile 得到临时路径 → nCoverCurrentEnbFile，带 save/saveAs、srcFilePath、targetFilePath |
| prepareTemporaryEnb | outputFileContent → writeTemporaryFile → generateFile 与 uploadFile → 只返回临时 enbFilePath |
| 关闭窗口消费临时包 | 后续携带临时 enbFilePath 调用 nCloseWindow；临时准备本身未执行正式覆盖，Native 如何读取和恢复列入 A-IO-07/08 |

依据：[正式覆盖](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/adapters/android/android.adapter.ts#L211)、[临时写入](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/adapters/android/android.adapter.ts#L278)、[临时内容准备](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/filesHandlers/enb.handler.ts#L431)。

### Android WebView runtime 正式保存与目录同步

正式 Save / SaveAs 的 runtime 选择条件是 AndroidWebView 且 hasRuntimeFolder，不以 collabData.isStarted 为条件。

取得保存租约，暂停新页工作并等待当前工作 → 记录已加载页与源索引 → 未落板页加入 preservedPages → 为已落板缺封面页补封面，恢复原当前页 → 公共编码只处理重新编码页 → 回填原始保留页 → 下载资源和准备 XML / PNG / 类型映射 → 上传临时文件 → nCoverFile 覆盖各文件，Board.xml 最后覆盖。

| 页面或保存状态 | 当前处理 |
|-|-|
| 未落板，索引未变 | 不重写原页面文件 |
| 未落板，索引改变 | 读取原 XML、PNG、类型映射，经 relocate 迁移到新索引 |
| 已落板 | 从重新编码的 PageEnbData 生成 XML、PNG、类型映射 |
| 正式保存有 targetPath | 同步后调用 nPackageEnbFile |
| 仅 synchronize | 同步目录，不调用 nPackageEnbFile |

该服务显式同步 Board、Slide XML、PNG、类型映射和资源，没有显式改写 Document.xml / Config.xml。Native 打包是否补写或重写它们尚未确认。新版 generate / relocate 的内部实现也不在本地旧 parser 副本中。

依据：[租约](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRunTimeEnb.service.ts#L83)、[保留页](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRuntimeEnbSave.service.ts#L167)、[补封面](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/filesHandlers/enb.handler.ts#L236)、[原始页回填](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/io/handlers/base.handler.ts#L102)、[页面准备](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRuntimeEnbSave.service.ts#L395)、[同步与打包](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRuntimeEnbSave.service.ts#L237)、[Board 最后覆盖](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRuntimeEnbSave.service.ts#L480)。

### Android WebView 退出与取消

| 分支 | 保存准备 | nCloseWindow 的文件字段 |
|-|-|-|
| saveBeforeClose=false | preparation=none | helper 传路径或空字符串，空字符串经 Bridge 转为 none；不生成新包 |
| 已在协同、需要保存、有 runtimeFolder | 仅同步目录 | 省略 enbFilePath |
| 其他需要保存的退出 | 生成临时 ENB | 携带临时 enbFilePath |
| 取消自动协同初始化 | 取消任务与视口安排，不生成 ENB | 已获得源标识则携带；未获得则省略 |

普通退出先捕获逻辑 targetRect 与当前页。Bridge 将内部零起点页码加一；URL 恢复时减一。取消初始化使用原 URL 的视口和页码，不用新建文档状态替换它们。准备失败返回 false，不进入成功关窗路径。Native 对省略、空值、none、源标识和临时路径的具体消费规则列入 A-IO-07 至 A-IO-09。

Android 协同导出处理函数捕获指定断网错误且上下文仍有效时，保护当前画板、停止本机同步、解除 runtime 协同身份并保留绑定与未落板页来源。该处理函数不调用 nCloseWindow；后续正式保存的模式仍按 hasRuntimeFolder 判断。

依据：[导出断网处理](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/components/HomeFooter/SpaceTool/Collab/useAndroidCollabExport.ts#L63)、[解除协同身份](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRunTimeEnb.service.ts#L238)、[空值转 none](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/utils/androidBridge/utils.ts#L27)、[退出上下文](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/components/HomeFooter/SpaceTool/Collab/Start/useCloseAndroidWindow.ts#L86)、[关窗组参](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/components/HomeFooter/SpaceTool/Collab/Start/useCloseAndroidWindow.ts#L169)、[取消归还](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/index.vm.ts#L495)、[Bridge 转换](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/utils/androidBridge/index.ts#L288)。

## 视口与坐标的直接事实

| 编号 | 已核实的 Windows 输入与处理 | Android 对应确认项 |
|-|-|-|
| VP-01 | Scene 只编码 slideCount/slides；Page 未编解码 scale、scaledLogicX、scaledLogicY；业务 ENB 类型未定义逐页相机字段 | A-VP-01、09、10、13 |
| VP-02 | 重新编码页使用 screen.width/height × getDpi；Android WebView 改用原始 DPR；解码 PageData 不保留来源宽高；未落板保留页不走此编码 | A-VP-05、06、07；A-IO-05 |
| VP-03 | 本地 SDK 使用独立 viewport；业务跟随矩形位置和尺寸除以 scale；文本新版解码组合 ertScale 与 matrixScale；公共 Parser 未执行页级统一逆缩放 | A-VP-02 至 08、14 至 17 |
| VP-04 | targetRect 恢复只计算 W/(right-left)，平移来自 left/top；bottom-top 不参与倍率计算；协同跟随采用 min(W/w,H/h) | A-VP-11、12 |
| VP-05 | 一个目标倍率作用于全部现有页；当前页 setScaleAndPos，其余页 zoomByCenter；没有逐页 targetRect 入参 | A-VP-13 |
| VP-06 | UI 百分比与 getDpi 换算，100% 对应 1/getDpi；保存尺寸、Canvas DPR、visualDpi、Native 笔宽另有各自换算调用 | A-VP-05、07、08 |
| VP-07 | 截图视口快照用于封面合成；Page 只写截图引用，没有把该快照写为相机字段；导入封面转 Blob | A-VP-09、19 |
| VP-08 | 完整文档转换不保存 currentPageId，普通完整落板切第一页；currentPage/targetRect 通过 URL 与关闭 Bridge 单独传递 | A-VP-09 至 13 |

本地 SDK 副本的公式为：

```text
视口内 X = logicX × scale − scaledLogicX
视口内 Y = logicY × scale − scaledLogicY
逻辑可视宽高 = viewportWidth/Height ÷ scale
```

这是该副本的方法实现，不表示已核实 Android 原生公式或 Windows 发布 SDK。该副本 setScaleAndPos 与 zoomByCenter 的倍率限制路径也不同，发布版本是否一致交由版本核查。本文不据这些事实声称已实机发生重复缩放、漂移或内容落屏外。

依据：[Scene](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/scene/SceneTransformer.ts#L11)、[Page](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/page/PageTransformer.ts#L25)、[targetRect](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/useBoardDisplay.ts#L108)、[跟随矩形](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/viewport/viewport.service.ts#L48)、[文本倍率](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/textBox/TextBoxTransformer.ts#L171)、[UI 倍率](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/utils/scale.ts#L11)、[原始 DPR](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/capDevicePixelRatio.ts#L102)、[截图快照](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/page/pageScreenshot.ts#L3)、[完整导入选页](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/board/board.service.ts#L745)、本地 SDK 坐标（本地副本 node_modules/@davinci/model/dist/npm/cjs/model.js:16101）。

## 背景与纹路的直接事实

### 跟随策略与入口

| 编号 | 直接事实 |
|-|-|
| BG-01 | BgThemeTransformer 未输出 scaleAndTileWithCanvas；缺省格式化为 true；自定义纹路强制 true；插入以目标文档策略为输入，还受文档级自定义纹路强制规则约束 |
| BG-02 | WebView legacy 协同从文件外读取 backgroundFollowScale，缺失为 true；runtime 常量实值 false，随后清理；自定义纹路仍由格式化强制 true |

调用 applyDocumentScaleAndTilePolicy 时，若任一参与的可缩放模板页含 customTemplate，effectiveFollowCanvasScale 为 true，并应用到全部可缩放模板页；这条文档级规则约束完整导入、插入及 legacy 外部策略。

协同清理会去掉背景图片、planet 和不跟随画布的模板。runtime 已加载页经过这条处理；未落板页原始数据保留，不能概括为整个包所有页面都已用同一策略改写。

依据：[文档级强制规则](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/bgTheme/bgTheme.service.ts#L113)、[编码字段与注释](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/page/BgThemeTransformer.ts#L38)、[格式化](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/bgTheme/bgThemeTemplate.ts#L48)、[旧入口默认](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/pages/Home/index.vm.ts#L72)、[运行态值](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRunTimeEnb.types.ts#L18)、[运行态处理](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/androidRunTimeEnb/androidRunTimeEnb.service.ts#L840)、[协同清理](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/bgTheme/collabBackground.ts#L8)。

### 底色 自定义纹路颜色与布局

| 编号 | 输入与当前处理 |
|-|-|
| BG-03 | 编码有图片背景时仍写 backgroundValue；ImageBrush 解码没有读取该底色；ImageTexture 分支只恢复图片路径；格式化对空底色使用当前主题默认色 |
| BG-04 | 输入 codec 不复制 customGridColor；内部自定义纹路模型没有该字段；绘制颜色由底色深浅选择；输出固定 #FFAAAAAA |
| BG-07 | backgroundImageStretch、backgroundImageTileMode、planetPerspective 已在外存类型声明，但背景转换没有读取或输出；普通背景图为 viewport + fill，实时 planet 使用内置资源 + cover |
| BG-08 | catalog 模板编码 token，没有注册模板 SVG 为包资源；registry 按定制主题设置；未知模板 key 的 renderer 返回 null |
| BG-09 | ColorTexture 十进制 ARGB 转十六进制后用 f 补满八位；0 特判成不透明黑；纯色背景不走这条十进制转换 |

当前背景层序为 color → image → planet → pattern。浅底纹路颜色为 RGBA #78766EFF，深底为 #ffffffB3。#FFAAAAAA 是 ARGB 灰色，不能从历史包内该字段推定 Android 实际绘制采用它。

BG-09 的静态数值计算：ARGB 01FF0000 转整数再按当前代码补位成为 F1FF0000。这是函数输出的数学结果，没有在本轮创建低 Alpha 背景并检查新文件。

依据：[背景编码与解析](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/page/BgThemeTransformer.ts#L48)、[自定义输入与输出](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/page/customTemplateEnb.ts#L29)、[背景布局](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/bgTheme/background/model/resolveBoardBackgroundModel.tsx#L64)、[颜色常量](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/bgTheme/background/constants.ts#L1)、[布局字段](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/type.ts#L92)、[planet cover](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/components/Board/Background/planet/index.module.less#L16)、[未知模板](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/bgTheme/background/template/templatePatternRenderer.tsx#L55)、[背景层序](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/bgTheme/background/model/types.ts#L4)、[ARGB 补位](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/utils/color.ts#L149)。

### 间距 旧数量和轴映射

BG-05 / BG-06 的直接事实：当前标尺单位为 77；自定义参考尺寸 1920×1080，横边距 320、纵边距 280，有效宽 1280、高 520。旧数量与新间距转换使用 floor 和最小值 1。新间距整数化，线格范围 1 至 25，点阵范围 1 至 12。普通绘制步长为间距 × 77；内置非延展模板有 3840×2160 的 world size。

下表“回写数量”只是按当前代码进行静态计算，不表示运行并生成过新的 ENB。

| 历史样本 | 包内旧数量 Horizontal / Vertical | 包内新间距或当前导入计算 | 静态计算的旧数量 |
|-|-|-|-|
| new-line-1-1.enb | 26 / 47 | 新字段 1 / 1 | 6 / 16 |
| new-line-12-12.enb | 2 / 3 | 新字段 12 / 12 | 1 / 1 |
| old-line90x45.enb | 20 / 20 | 无新字段，计算 1 / 1 | 6 / 16 |
| old-line600x300.enb | 3 / 3 | 无新字段，计算 2 / 5 | 3 / 3 |

最后一行的 Windows 逻辑步长计算为 154 / 385。文件名不是实测间距。点阵与线格对字段的轴映射还应独立记录：

| 当前 Windows 网格类型 | tileWidth / X | tileHeight / Y |
|-|-|-|
| line，横纵线均开启 | verticalLinesSpacing × 77 | horizontalLinesSpacing × 77 |
| dot | horizontalLinesSpacing × 77 | verticalLinesSpacing × 77 |

线格单向开启时，tileWidth/tileHeight 按另一 step 兜底；上表 line 行只对应横纵线均开启。

现有新样本都是 1/1 或 12/12，不能用它们验证横纵不同间距的轴含义。Android 侧需提供非等间距 line/dot 文件；本文不写成“两端轴反转”。

依据：[单位与归一化](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/constants/bgTheme.ts#L97)、[旧数量公式](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/constants/bgTheme.ts#L141)、[参考范围](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/constants/bgTheme.ts#L224)、[编码数量](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/page/BgThemeTransformer.ts#L225)、[实际轴映射](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/bgTheme/background/pattern/resolveBoardBackgroundPattern.ts#L125)。

## 全部元素与实际路由

EnbParser 注册 22 个转换器。表中区分“输出格式”和“解码接受格式”，有转换器不作为 Android 支持证明。

| Windows 类型 | 当前 ENB 路径 | 直接核查项 |
|-|-|-|
| ink | Ink | 笔种、points、压感、rawPoints、widthInfo、笔尖变换；独立与附属路径不同 |
| textBox | RichText | 新 ert\\\_\\\* 与旧 HTML；版本判断、尺寸及文字数据 |
| shape | 下表 20 种；未覆盖类型回退 Common | 规范几何、轮廓、辅助显示、变换 |
| line | 接受 StraightLine / Arrow / DoubleArrow / DottedLine / WavyLine | 实际输出按首次匹配，详见 E-04 / E-05 |
| GuideStraightLine | GuideStraightLine | 端点及描边；解码不消费 transform |
| ArcShape | ArcShape | 圆心、半径、角度、类型及辅助显示；解码不消费通用 transform |
| sheet | Table | 表格结构、内容 IDs、样式及附件 |
| cell | Cell | 独立编解码均返回空数组，单元格由 Table 重建 |
| mindNode | Mind | 仅根节点导出整树，新旧文字、节点顺序及身份 |
| memo | Sticker | 便签；不是 SDK sticker 表情 |
| FourLinesThreeGrids | Template | 四线三格文字、基线、来源 DPR、矩阵 |
| image | Picture | 原图、裁剪、矩阵、source 及资源 |
| svg | Svg | 大小写值为 Svg；base64 内容及矩阵 |
| video | Video / video；YouTube 编码为 Web | 媒体与在线视频标记 |
| audio | Audio | 资源及外框 |
| link | Web / web | 旧链接及视频标记恢复 |
| webLink | WebLink | 新卡片字段及独立 icon/cover 资源 |
| fx | FunctionShape | 函数列表、SVG、几何精度 |
| periodic | PeriodicShape | 五种化学卡片，按 Galileo 重建 |
| formula | FormulaShape | LaTeX、颜色、来源框、MathJax 重渲染 |
| pdf | 遗留转换器输出 Picture | 正常 OfficeCreator 已将每页创建为 image |
| ppt | 遗留转换器输出 Picture | 同上，不输出原始 PPT 对象结构 |

当前活跃视图还包括 unknown 和 SDK sticker，但没有对应专用 ENB 转换器。当前 UI 工具形状集合与 SDK 枚举不同，不能把模型枚举都算成当前 UI 可创建。PartionBoard 枚举不作为常规 ENB 元素证据。

依据：[转换器注册](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/EnbParser.ts#L87)、[Line 实际路由](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/line/index.ts#L1)、[Svg 枚举值](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/svg/type.ts#L4)、[Office 页面图片](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/file/fileCreator/OfficeCreator.ts#L112)、[当前视图](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/extend-editor/extendEditor.service.ts#L104)、[当前形状工具](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/components/tools/ShapeSubTool/constants.ts#L19)。

### 形状 20 个子类型

| ENB 类型 | 实际 Windows 解码类型或数据 |
|-|-|
| Ellipse，包括圆 | 规范 Ellipse，点与矩阵 |
| IsoscelesTriangle | IrregularPolygon 轮廓 |
| Parallelogram | IrregularPolygon 轮廓 |
| Pentagon | IrregularPolygon 轮廓 |
| Rectangle | IrregularPolygon 轮廓 |
| Trapezoidal | IrregularPolygon 轮廓 |
| Diamond | IrregularPolygon 轮廓 |
| RightTriangle | IrregularPolygon 轮廓 |
| Flag | IrregularPolygon 轮廓 |
| Globe | 规范 Globe；已有非等比编码和无剪切旋转处理 |
| Hemispheroid | 规范半球 |
| Cylinder | 规范圆柱 |
| CircularCone | 规范圆锥 |
| CircularTruncatedCone | 规范圆台 |
| RectangularPyramid | 按点索引重建 IrregularPolygon 主线和辅助线 |
| TriangularPyramid | 同上 |
| Cube | 同上 |
| Dihedron | 同上 |
| SketchShape | pathGroup、矩阵；fill 使用 foregroundColor |
| IrregularPolygon | 轮廓点；角度与翻转标记归零 |

BasePolygon 匹配函数直接返回 false，规范多边形实际导入走轮廓转换，不能引用未生效的方法作为支持依据。上述专用形状输出数组，即便数组只含一个图形，通用 Parser 不自动附加完整 extraWinData；未覆盖 SDK 形状回退 Common 是另一条路径。

依据：[枚举与注册](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/type.ts#L6)、[Shape 路由](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/index.ts#L37)、[关闭的匹配](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/polygon/BasePolygon.ts#L38)、[轮廓转换](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/irregularPolygon/index.ts#L72)、[数组输出](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/BaseShape.ts#L59)。

## 元素字段与转换事实

### E-01 笔种 独立笔迹与附属笔迹

BambooPenStroke 输入映射为 HardPenStroke。Windows MarkerStroke 输出 HardPenStroke，编码默认 Alpha 为 3F，颜色自带 Alpha 时使用其值；解码 Alpha 恰为 3F 时设置 opacity=0.75，不将笔型改回 MarkerStroke。SmartBrushStroke 输出 PressurePenStroke，输入存在 widthInfo 时明确恢复 SmartBrushStroke。

inkToWriting / writingToInk 是形状、脑图、表格等附属笔迹路径，不包含独立 Ink 的全部 rawPoints、stylusTipTransform、widthInfo 分支。需要分别核查，不能由独立 Ink 字段推定附属笔迹能力。

依据：[笔种映射](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/ink/inkTypeMap.ts#L5)、[独立处理](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/ink/InkTransformer.ts#L84)、[附属转换](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/ink/InkTransformer.ts#L208)。

### E-02 多边形与立体轮廓

导入直接从 points 建 path，没有消费来源 transform；输出模型为 IrregularPolygon、angle=0、flip=false、scale=1，并在 Windows 内存 data.params.polygonName 中保留来源 type；输出再将其作为 ENB type。Windows 专用导出先把变换固化到 points。部分立体图形按特定点索引建立主线与辅助线。

这里记录模型类型和字段变化，不据此断言实机连接点、选框或编辑功能已失败。

依据：[点到轮廓](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/irregularPolygon/index.ts#L72)、[Windows 固化](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/polygon/BasePolygon.ts#L158)。

### E-03 辅助显示与 Sketch 填充

Ellipse 输出 isCenterVisible=false、isRadiusVisible=false，解码没有还原它们；多边形输出 isCircumcircleVisible=false、isInCircleVisible=false，轮廓解码不读取。SketchShape 的填充取 foregroundColor。Android 是否实际生成不同辅助开关或独立填充，由 A-E-02 / A-S 各行确认。

依据：[椭圆字段](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/ellipse/index.ts#L23)、[多边形辅助字段](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/polygon/BasePolygon.ts#L115)。

### E-04 虚线与直线路由

公共形状描边将 Dash、DotDash、LongDash 都还原为 [3×w,w]。尺规和弧线分别使用 [w,w]。LineTransformer 按 Arrow、StraightLine、DottedLine、DoubleArrow、WavyLine 首次匹配；StraightLine 不排除 strokeDash，所以无箭头普通直线带虚线时实际仍走 StraightLine，描边类型由共享工具填写。DottedLine 可被解码接受，不能称所有无箭头虚线都编码成 DottedLine。

依据：[虚线工具](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/utils/shape.ts#L13)、[尺规描边](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/rulerLine/base/RulerLineTransformer.ts#L44)、[弧线描边](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/arcShape/arcShapeTransform.ts#L45)、[LineTransformer](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/line/index.ts#L36)。

### E-05 单箭头与波浪线

Arrow 编码匹配起点或终点单箭头，BaseLine 保持两点顺序，没有写单箭头端字段；Arrow 解码固定 start=NONE、end=LINE。WavyLine 解码固定 strokeWidth=min(width,4)。这些是明确的输入输出规则，没有本轮双端箭头或大线宽画面对照。

依据：[Arrow](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/line/extendLine/Arrow.ts#L12)、[点顺序](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/line/extendLine/BaseLine.ts#L47)、[波浪线宽](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/line/extendLine/WavyLine.ts#L17)。

### E-06 旧文本与新版版本入口

旧 RichText 提取纯文本和一份 HTML 样式，正则取首处颜色、字号、text-style；旧导出使用全局属性、单 span、左对齐。新 ert_data 保存 TextData；新版选择只检查 ert_sv 是否存在且非空，没有按版本值分支。

旧格式样式处理与新版 TextData 保留分开记录。字体、RTL 和段落在 Android 原生的消费规则仍待回答。

依据：[旧格式](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/textBox/legacyFormat.ts#L244)、[旧样式处理](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/utils/text.ts#L31)、[新版识别](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/textBox/TextBoxTransformer.ts#L39)。

### E-07 文本高度与矩阵

新版用 ert_w/h 除 ert_scale 取逻辑尺寸，再按当前端字体及排版估算补高，最终取来源与本端高度的较大值；混合字号估算使用最大字号。矩阵 sx/sy 最终压缩为 sqrt(abs(sx×sy))。新旧路径均已有裁切高度保护。

这里只记录测量和字段结果，不将其写成已观察到的字号、基线或画面差距。

依据：[尺寸](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/textBox/TextBoxTransformer.ts#L192)、[补高](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/textBox/TextBoxTransformer.ts#L288)、[最大字号](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/textBox/TextBoxTransformer.ts#L349)、[矩阵](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/textBox/TextBoxTransformer.ts#L509)。

### E-08 图片缺字段回退

cropImageHeight 缺失或为假值时，containerHeight 回退 primaryWidth；cropImageWidth 缺失或为假值时，containerWidth 回退 primaryHeight。常规 Windows 输出两项 cropImage 尺寸。记录该条件下的宽高赋值，不将它推广到所有图片或断言 Android 当前一定省略这些字段。

依据：[回退](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/image/ImageTransformer.ts#L135)、[输出尺寸](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/image/ImageTransformer.ts#L111)。

### E-09 SVG 字节编码

Svg 编码直接 btoa(fileString)，解码直接 atob(text)，没有使用 UTF-8 字节转换；函数图形的 SVG 则使用 TextEncoder / TextDecoder。非 Latin-1 文本交给 btoa 的限制是该编码调用的边界。普通元素编码异常的返回值见 IO-01；Android 的 base64 字节协议待 A-E-07 回答。

依据：[Svg](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/svg/SvgTransformer.ts#L62)、[函数 SVG](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/fx/FxTransformer.ts#L66)。

### E-10 表格结构 样式与附件

表头和表体各取最多的颜色，编码公共颜色，解码为对应类别的统一填色；解码 colorARgbToRgb 只取 RGB，边框宽和虚线取 SDK 默认，mergeCell 重建为空，未消费 Table transform。编码使用 colorRgbToARgb，其输入校验不接受八位 #RRGGBBAA；该输入若到达此处会抛错，不能由此断言当前 UI 一定允许该输入。

附件完整支持清单为 ink、textBox、shape、formula、GuideStraightLine、ArcShape、image、svg。contentIds 与几何用于重关联，匹配不到则删除 attachableId。RichText 边界主要读旧字段；公式附件边界用 x/y/w/h，公式绘制 bounds 另使用 x−1、y−h+1。尚未通过源文件确认跨格匹配结果。

依据：[颜色归并](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/sheet/sheetStyle.ts#L4)、[编码](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/sheet/sheetEncode.ts#L129)、[解码](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/sheet/sheetDecode.ts#L22)、[颜色输入限制](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/utils/color.ts#L16)、[附件能力](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/table-content/core/tableContentCapabilityRegistry.ts#L33)、[重关联](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/sheet/tableContentInterop.ts#L64)、[附件边界](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/sheet/tableContentBounds.ts#L75)、[公式 bounds](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/formula/bounds.ts#L42)。

### E-11 脑图结构与落板后处理

只有根节点输出整树。导入节点新建 UUID，groupIds=[]，尺寸和描边取默认或根私有配置；矩阵导出只写等比 scale，导入主要取 scale 与顶层 x/y。根层子节点按 nodeIndex 排序，深层递归未做对应排序。旧 textItem 与新 ert_data 采用不同文字保留规则。

完整导入后，formatInkAfterImport 对书写 mindNode 按当前 DPI 阈值补宽高，并将笔迹点减节点 x/y。该后处理是实际落板链路的一部分，不能只检查 Parser 返回数据。

依据：[根节点输出](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/mindMap/MindMapTransformer.ts#L80)、[节点重建](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/mindMap/MindMapTransformer.ts#L219)、[深层顺序](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/mindMap/MindMapTransformer.ts#L401)、[新旧文字](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/mindMap/MindMapTransformer.ts#L439)、[落板后处理](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/board/board.service.ts#L990)。

### E-12 便签排版字段

Sticker 输出 text、bgColor、transform。导入用固定字体色和字号生成纯文本，宽度为默认值，高度按本端换行估算；配置有 trim、slop 和不同导入导出 inset。当前已有 sx/sy 非等比处理。没有本轮测得的双端行高差距。

依据：[编解码](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/memo/MemoTransformer.ts#L180)、[非等比](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/memo/MemoTransformer.ts#L219)、[配置](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/extend-editor/ElementViews/MemoView/config.ts#L8)。

### E-13 四线三格字段

Template 编码 angle=0，解码将 sx/sy 取几何平均。HTML 读取 span 文本与颜色，片段拼接、统一居中；输出去前导空格、颜色取 RGB。来源 DPR 已按 textSize/baseLine 恢复，不能重复列旧 DPR 问题。

依据：[变换及 DPR](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/fourLines/FourLinesTransformer.ts#L49)、[文字读取](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/fourLines/FourLinesTransformer.ts#L176)、[文字输出](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/fourLines/FourLinesTransformer.ts#L228)。

### E-14 媒体 链接与化学卡片

普通 Video / Audio 输出单位矩阵及 x/y/w/h、标题、资源。解码未显式返回 flip，因此已有 extraWinData 的 flip 可被外层合并保留，无私有字段来源没有这项恢复；不能写成所有 Windows 往返都丢 flip。部分名称、大小、状态和视频缩略图在解码中重置。

旧 Web 解码清空 icon/title 并设 preview；WebLink 另有专用字段与资源。YouTube 已有 Web + videoType 的输出与恢复。PeriodicShape 按元素编号及图类型从 Galileo 重新生成，未知类型回默认；五个映射为 DEFAULT、ATOMIC_NUMBER、RELATIVE_ATOMIC_MASS、ATOMIC_STRUCTURE、VALENCE_ELECTRONS。

依据：[Video](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/video/VideoTransformer.ts#L24)、[Audio](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/audio/AudioTransformer.ts#L22)、[Web 重置](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/link/LinkTransformer.ts#L101)、[新 WebLink](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/webLink/WebLinkTransformer.ts#L1)、[化学重建](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/periodic/PeriodicTransformer.ts#L131)。

### E-15 函数列表与精度

FunctionShape 输出 x/y/w/h 使用零位小数。latex、颜色、ID 用分号分别拼接，读取按 IDs 数量索引拆分，没有 LaTeX 分号转义；是否有实际可创建的此类输入交由样本确认，不推定函数数量自动增加。

依据：[精度](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/fx/FxTransformer.ts#L29)、[列表输出](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/fx/FxTransformer.ts#L71)、[按 ID 解码](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/fx/FxTransformer.ts#L132)。

### E-16 各元素矩阵与公式重渲染

多边形按 points，尺规按端点，弧形按圆心、半径和角度，表格按其坐标字段；这些解码不消费通用 transform。Windows 多边形、尺规和弧形导出已固化部分变换，不能将“不读矩阵”等同于所有 Windows 旋转几何丢失。零度弧解码明确返回空数组。

多数其他类型把矩阵拆为角度、翻转和宽高；Globe 无剪切列归一处理已存在。Formula 在来源宽高有效时保留来源框；缺失或非正尺寸采用本端内容尺寸回退，再用本端 MathJax 自然比例 contain 重渲染。Android 的六项/九项矩阵排列、作用顺序、是否固化及字体渲染需逐类型确认。

依据：[尺规](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/rulerLine/base/RulerLineTransformer.ts#L131)、[尺规固化](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/extend-model/Element/BuiltInElement/RulerLine/RulerLineModel.ts#L90)、[弧形](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/arcShape/arcShapeTransform.ts#L100)、[公共分解](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/utils/shape.ts#L160)、[Globe](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/shape/rotateSolid/3D/Globe.ts#L19)、[公式](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/formula/formulaTransformer.ts#L164)。

### E-17 笔迹字符串边界

pointsStrTo1dim 和 collectPressureValues 遇到分号才消费一个点；末尾未带分号的最后点不被消费。Windows 对应编码会补末尾分号。points1dimToStr 在偏移 x=y=0 的早返回分支直接返回 px/py，该分支不应用所传角度。记录函数输入条件，不断言 Android 当前输出该条件或界面已复现。

依据：[点字符串读取](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/utils/ink.ts#L85)、[压力读取](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/utils/ink.ts#L11)、[点字符串输出](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/utils/ink.ts#L285)。

## 公共模型和文件处理

| 编号 | 直接事实 | 需要补齐的对端证据 |
|-|-|-|
| IO-01 | 大多数编码异常返回 null；大多数普通整包解码异常返回空数组；WebLink 抛出，实时单页 strictDecodeErrors 抛出；背景编码空 catch、普通解码捕获后返回部分或空数据 | Android 异常策略、原始数据保留与提示、失败前后文件 |
| IO-02 | 普通整包页面共享元素 Map，重复 ID 直接 set；只有 strict 模式检查重复并抛错 | ID 唯一范围、重复处理及计数规则 |
| IO-03 | 单对象通常写 \_W\_ 前缀 extraWinData；数组输出不自动附加；导入外层与 data 分别浅合并，解码返回字段覆盖私有同名字段 | Android 是否保存、同步、删除私有字段；公共/私有冲突优先级 |
| IO-04 | 公共编码只写 groupIds[0]；锁定恢复为共享 true 或私有 true；空 groupIds 数组为真值并屏蔽后续 groupId 回退；缺 visible 默认 true；层级按数组及私有 zIndex | 组合、锁、隐藏、层级和嵌套关系的实际读写 |
| IO-05 | 未知类型走 Common；无 extraWinData 时 x/y/w/h 默认 0；未知 Windows 类型可原 type/data 输出 | 未知类型占位、资源与原始数据保留规则 |
| IO-06 | 本地旧 parser 打包资源用 basename；空资源跳过；Node 提取已有同名目标则跳过 | 实际发布容器/parser 与 Android 的资源 ID、冲突、缺失、路径规则 |
| IO-07 | 业务 DocumentVersion 固定 1.0.0.00，没有统一版本迁移入口；本地旧 parser 输出 Creator=Windows、CreatedAppVersion=1.0.0 并重建时间 | 实际生产端版本、Creator 分支、旧数据迁移与元数据保留 |
| IO-08 | 重新编码 Page 不保留未知来源字段；未落板原页另保留；本地旧 parser 不读 Config、生成空 Config，利用 Slide_Propertype_Map 恢复类型 | Native 配置、未知字段、类型映射及各出口最终文件 |

IO-03 的合并需按字段理解：解码没有返回 flip 时私有 flip 可以保留；解码重建 writing/text/decoration 时该字段会覆盖私有同名值；脑图等显式空 groupIds 不再回退共享 groupId。不能用一句“私有数据全部恢复”或“共享数据全部优先”概括。

依据：[编码容错与私有字段](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/EnbParser.ts#L521)、[解码容错](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/EnbParser.ts#L628)、[ID 检查](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/EnbParser.ts#L457)、[字段合并](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/EnbParser.ts#L673)、[Common](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/common/CommonTransformer.ts#L38)、[固定版本](https://gitlab.gz.cvte.cn/maxu/win-note/-/blob/ae402f33449a7bff8c1fec509a400f204d964c18/src/modules/data-transform/type.ts#L11)。以下只引用本地旧副本：资源打包（本地副本 node_modules/@maxu/board-file-parser/src/enb/EnbFileProcessor.ts:499）、Node 提取（本地副本 node_modules/@maxu/board-file-parser/src/enb/NodeParser.ts:77）、元数据（本地副本 node_modules/@maxu/board-file-parser/src/enb/EnbFileProcessor.ts:412）、Config 读取（本地副本 node_modules/@maxu/board-file-parser/src/enb/EnbFileProcessor.ts:94）、类型映射（本地副本 node_modules/@maxu/board-file-parser/src/enb/EnbFileProcessor.ts:154）。

## 历史文件事实

12 个文件共 26 页、444 个顶层 Package，统计不包括脑图内部节点。所有 DocumentVersion 标记为 1.0.0.00，各页 XML 未见独立 viewport、targetRect 或 currentPage 字段。这里只说明已读取文件的字段，不代表当前 Native 原生支持清单。

| 原始文件 | Creator 字段 | 页 / 顶层 Package | 本次实际字段 |
|-|-|-|-|
| docs/bg/enbs 下 6 个文件 | Android | 6 / 18 | 均 3840×2160，Ink；新旧间距、数量、line/dot；旧两份 CustomGridColor 空、新四份灰色 |
| docs/table/enb/0509-1250.enb | Android | 1 / 8 | Table、Ink、Ellipse、FormulaShape、Picture |
| docs/table/enb/0509-1534.enb | Android | 1 / 10 | Table、Ink、RichText、形状、公式、图片；Text 与 HTML 各有一个 U+0000 |
| 0331-2214 便签a-.enb | Android | 1 / 6 | Sticker 5 个、Rectangle 1 个，无 extraWinData |
| 各种数据.enb | Android | 2 / 17 | 文本、Template、函数、弧形、表格、公式、笔迹 |
| 四线三格_a\_.enb | Android | 1 / 4 | Template 3 个、RichText 1 个 |
| 14pages_nosvg【高清】.enb | Windows | 14 / 381 | 197 个 extraWinData；一页 3840×2064，其余 3840×2160 |

14pages_nosvg【高清】.enb 位于名为 android 的目录，但其 Creator 是 Windows。其余 11 个文件的 CreatedAppVersion 出现两个同名标签，xml2js 读取为两个 3.0.4.00 值。上述来源只按文件内标记记录，不推断生成设备。

含 U+0000 的文件被 Python 标准 XML 解析器拒绝，本地 xml2js 接受。本次没有 Android 解析结果，不将前者写为 Android 打开失败。

已读取样本不覆盖低 Alpha 背景、透明背景图底色、非空拉伸/铺贴/星球视角、非等间距 line/dot、所有元素边界或缩放前后成对文件。Android 应提交的样本与反馈字段在配套清单中逐项列出。

## 下一阶段交付与完成判据

Android 先完成配套清单，提交原生完整文件与 Bridge 两类实现证据。Windows 再按同一版本、同一原文件建立双向转换记录。每条最终差异应同时有来源字段、双方实际处理、转换后字段或模型、画面对照及可编辑结果；只完成一侧源码核查的条目不标为双端已确认。

流转记录需要分别保留：源文件 → Native 打开后的模型 → 只改视口或对象后的模型 → Native 保存文件 → WebView 接收目录/整包 → 已加载与未加载页 → 正式保存或仅目录同步 → nCloseWindow 参数 → Native 重新打开 → Windows 再次打开与保存。取消与失败分支也单独记录，不并入成功路径。

本轮的交付是核查事实与待答问题，不宣布已完成双端差异验证或协议升级。

## Android 原生 ENB 核查清单与反馈模板

本清单交给 Android 原生 Note 团队，逐项总结当前发布版本的 ENB 读写、画板模型、视口处理及 WebView Bridge 契约。每个问题目前均为“待 Android 回复”，不把待答事项当作已存在的跨端差异。

Windows 侧已核实的源码事实另见《ENB 互通源码核查与 Android 确认清单》。下列 Windows type 清单只定义本次核查范围，不作为 Android 原生支持或全部类型数量的结论。

### 反馈方式

每行分别填写读取、生成、编辑、再次保存四种能力。未查明就填“待核验”，不填推断。每个字段需给实际 XML 键名、类型、单位、默认值和读写方法；每个结果需关联具体版本及样本。

| 必填信息 | 要求 |
|-|-|
| 问题编号 | 使用本文 A-VP、A-IO、A-BG、A-E、A-S、A-C 编号 |
| 适用版本和入口 | 原生 Note 版本、构建/commit、设备；普通独立打开、插入、协同、WebView 交付各自适用范围 |
| 能力 | 可读取 / 可生成 / 可编辑 / 可再次保存，分别回答是、否或具体条件 |
| 字段契约 | 大小写敏感的 type/字段、数据类型、单位、默认值、合法范围、缺失/空/0/非法值处理 |
| 几何契约 | 坐标空间、points 是否已固化变换、transform 项数和排列、顺序、作用点、整体缩放具体修改字段 |
| 保留及优先级 | 未消费字段、未知 type、extraWinData/\_W\_ 字段的保存、修改和冲突处理 |
| 代码依据 | 对应 Android 源码路径、方法及行号；引用对应发布 commit |
| 文件及日志依据 | 原始 ENB/运行目录、页面 ID、元素 ID、相关 XML；保存前后差异；Bridge 实际参数与回执 |
| 核查结果 | 输入值 → Native 内存值 → 导出值 → 重新打开值；已核实结果与尚待验证项分别记录 |

所有元素都要回答 id、elementLock、groupId、层级顺序、可见性、attachableId/contentIds、资源及私有字段。不能只测带 Windows 私有模型且原样返回的文件；还需原生生成无 extraWinData，以及在 Android 修改带私有模型文件两类证据。

### 视口 坐标与整体缩放

| 编号 | Android 需要明确回答的问题 |
|-|-|
| A-VP-01 | 是否有独立 camera/viewport 模型？属性、默认值、逐页或全局归属、缩放和漫游实现是什么？ |
| A-VP-02 | “调整视口大小”分别指窗口变化、画板百分比、双指缩放还是页面逻辑尺寸变化？每种操作对应哪个方法？ |
| A-VP-03 | 只改视口不改对象时，Points、Transform、宽高、x/y、字号、笔宽、裁剪、单元格、脑图节点、背景间距分别是否修改？按所有类型给处理分支表。 |
| A-VP-04 | 若存在几何修改，发生于交互、显示计算、序列化还是打开文件？若不修改，说明观察变换的存储及应用位置；给模型、文件与撤销规则。 |
| A-VP-05 | 逻辑画板、Android dp、View px、物理屏幕 px、原图 px 分别在哪些字段使用？列完整转换表。 |
| A-VP-06 | Page Width/Height 定义、单位、默认值和用途是什么？是否参与元素缩放、截图或模板数量？打开即保存是否保持源值？ |
| A-VP-07 | 100% 的计算公式是什么？density、DPR、系统缩放、分辨率及 View 尺寸如何参与？给两种设备的实际值。 |
| A-VP-08 | 平移正负、锚点、缩放中心和变换顺序是什么？六项/九项 Transform 的排列是否按类型不同？ |
| A-VP-09 | ENB 是否有 camera、targetRect、currentPage 或同义字段？分别在 Document/Config/Board/Slide/其他文件哪里？给读取与输出源码。 |
| A-VP-10 | 独立打开的初始视角由哪个字段或模型恢复？列实际选择顺序及来源端分支。 |
| A-VP-11 | Native 生成 WebView URL 的 currentPage/targetRect 方法是什么？单位、页码基准、参考画板是否与元素坐标相同？给实际 URL。 |
| A-VP-12 | nCloseWindow 的 targetRect 如何应用？按宽、contain、cover、居中或左上角等实际规则是什么？包含哪些内容区、系统栏或工具栏？ |
| A-VP-13 | 每页视角是否独立？切页、停留第二页保存、Native↔WebView 后，各页倍率和平移如何恢复？给三页文件。 |
| A-VP-14 | 是否有已固化缩放标记、源倍率、参考尺寸及来源版本？无标记旧文件实际采用哪条代码规则？ |
| A-VP-15 | Creator、LastModifiedBy、CreatedAppVersion、DocumentVersion 是否触发坐标、字号或模板适配？逐个提供实际条件分支。 |
| A-VP-16 | Android 编辑 Windows 文件时，对每个 extraWinData/\_W\_ 字段是保留、同步还是删除？给整体缩放前后公共/私有字段对照。 |
| A-VP-17 | Table→Cell→ 内容、Mind→ 节点 → 笔迹、组合 → 子对象分别使用什么坐标层级？给分层变换及源几何。 |
| A-VP-18 | 底图、纹路、planet、元素是否共享相机？整体缩放及漫游时哪些背景字段改变？ |
| A-VP-19 | 封面来源、范围、尺寸和刷新时机是什么？是否存相机信息？与编辑画面恢复分别读什么数据？ |

### 原生文件与 WebView Bridge 全链路

该部分需要 Native 接口实现，不能只提供 WebView 调用声明。

| 编号 | Android 需要明确回答的问题 |
|-|-|
| A-IO-01 | nGetCurrentEnb 文件标识与 nGetCurrentEnbWorkFilePath 正式路径分别表示什么？未保存、已保存、临时协同各状态给实际响应。 |
| A-IO-02 | nGetCurrentEnbFolderPath 返回目录包含哪些文件？Board 页面 ID/顺序、Slide 索引和资源名称如何对应？给完整目录。 |
| A-IO-03 | nGetEnbResouces / 资源推送的每种状态代表什么？Finish 时 XML、图片及资源是否写入完成？给发布顺序和回调实例。 |
| A-IO-04 | nCoverFile 的 srcPath/targetPath 方向及回执完成语义是什么？能否覆盖正在读取的文件？如何处理失败和已执行的部分覆盖？ |
| A-IO-05 | nPackageEnbFile 原样打目录还是重新生成 XML？是否改写 Document/Config、页面尺寸、矩阵、资源或版本？给目录到最终 ZIP 对照。 |
| A-IO-06 | nCoverCurrentEnbFile 的 save/saveAs 是否重新解析上传包？是否执行来源或坐标适配？给上传包与最终文件的 diff。 |
| A-IO-07 | nCloseWindow 的 enbFilePath 省略、空值/none、临时路径、原稿标识四种情况分别如何处理？runtime 仅同步目录之后从哪里读数据？ |
| A-IO-08 | nCloseWindow 回执表示接受、读包、更新模型还是窗口关闭？重新显示何时读文件/目录？给顺序日志。 |
| A-IO-09 | 取消初始化带回原 targetRect/currentPage 时是否保持原稿？未取得源标识而省略文件字段时如何处理？给早期取消记录。 |
| A-IO-10 | 样本对应的 Native、WebView、Windows 容器、SDK、parser 实际发布版本是什么？不能只填仓库声明版本。 |
| A-IO-11 | 运行态已加载页重写、未加载页原样保留、未加载页重排迁移分别如何被原生读取？给三种状态及不同索引案例。 |
| A-IO-12 | 运行态同步成功但正式打包未成功、部分文件覆盖失败、Native 回执超时等状态如何识别和恢复？给源码和日志，不按“返回成功”推定事务完成。 |
| A-IO-13 | Board 与 Slide 数量、顺序、ID、类型映射和 PNG 不一致时，原生按什么验证与优先级读取？ |
| A-IO-14 | 原生完整打开、插入、保存、另存为、临时包、退出同步、正式打包和取消分别是否共用转换器？列差异分支。 |
| A-IO-15 | WebView 断网导出后保留画板和 runtime 目录、解除协同身份时，Native 是否有同步状态变化？后续正式保存、重入及关闭如何处理？ |

### 背景与纹路

| 编号 | Android 需要明确回答的问题 |
|-|-|
| A-BG-01 | 原生完整文件入口读取哪些背景文件、字段和 Brush 类型？缺字段默认值是什么？ |
| A-BG-02 | 原生保存写出哪些背景字段、资源及版本？打开即保存是否重建背景、保留来源字段？ |
| A-BG-03 | nGetCurrentEnb.backgroundFollowScale 来源是什么？文档级还是逐页？缺失、null、字符串和布尔各含义是什么？ |
| A-BG-04 | runtime 资源及页 XML 如何提供原生背景跟随状态？给实际响应及 Native 状态；Windows 当前 runtime 固定 false 另记为 Windows 事实。 |
| A-BG-05 | 哪些协同背景删除属于产品明确规则？何时清理、何时回写？创建失败、取消和不保存退出分别保留什么？ |
| A-BG-06 | 跟随开关是否落盘、存在哪里、缺省值、逐页/整文档作用域？自定义纹路是否有强制规则？一页 custom 是否影响其他内置模板页？ |
| A-BG-07 | backgroundValue 的颜色格式及 Alpha 是什么？ImageBrush 是否也用它？与 ColorTexture 颜色冲突时优先谁？ |
| A-BG-08 | ColorTexture 有符号 ARGB、正值、0、低 Alpha、缺 Alpha 和历史 EN3 零值分别怎样解释？ |
| A-BG-09 | CustomGridColor 是否读取和绘制、是否 ARGB、允许修改、与默认颜色优先级是什么？是否原样回写？ |
| A-BG-10 | HorizontalLines / VerticalLines 的数量基准、边距、轴定义和线数含义是什么？ |
| A-BG-11 | 新 spacing 与旧数量并存、冲突、缺失时，读写各优先哪组？是否保留原旧值？ |
| A-BG-12 | line / dot 的横纵字段分别对应 X/Y 哪个轴？间距单位、是否允许小数、范围及归一化规则是什么？给 2/7 和 7/2 样本。 |
| A-BG-13 | 横纵开关、false/false、数量 1 的意义是什么？dot 是否使用线格开关？当前与旧版分别回答。 |
| A-BG-14 | 缩放与漫游时纹路间距、锚点、原点、参考尺寸如何处理？给只改视口前后数据。 |
| A-BG-15 | 内置模板完整 token 清单、大小写、扩展名、资源、尺寸、边距和平铺/延展规则是什么？ |
| A-BG-16 | OneScreen catalog 的每个 token 是否识别、资源从哪里读取、是否跨定制共享？给全量映射。 |
| A-BG-17 | 纯图片、图片+内置模板、图片+CustomTemplate 的 ImageTexture 命名和解析规则是什么？ |
| A-BG-18 | Stretch / TileMode 全部合法值、缺省、坐标空间、锚点、参考尺寸和宽高比规则是什么？给非空字段文件。 |
| A-BG-19 | 透明图片区域采用哪个底色？是否保存 backgroundValue，是否使用定制默认值？给非默认底色+透明 PNG。 |
| A-BG-20 | Planet / PlanetPerspective 的类型及枚举是什么？Planet.png 是否固定？实际用内置还是包内资源？ |
| A-BG-21 | color、image、planet、pattern 哪些可共存？层序及每层坐标系是什么？ |
| A-BG-22 | 资源完整路径/basename、大小写、同名不同内容、特殊字符、名称含 ColorTexture/ImageTexture、资源缺失各怎样处理？ |
| A-BG-23 | 未知 Brush/token、非法颜色、缺 CustomTemplate、空节点及布尔字符串如何处理、提示与再次保存？ |
| A-BG-24 | 全部仍支持的历史背景版本、升级/降级保存规则和来源判断是什么？给旧生成 → 新读取 → 旧回读证据。 |

颜色样本分别覆盖 ARGB Alpha 00、01、0F、10、80、FF。新旧 line/dot、单向线开关、横纵不同间距、纯色/透明图片/纹路同色均分别提供文件；不只提交最终截图。

### 每一种元素分别填写

| 编号 | 实际 type / 载体 | 必须回答的字段与行为 |
|-|-|-|
| A-E-01 | Ink | 全部笔种、points/rawPoints/widthInfo/stylusTipTransform/inkType/thickness/foregroundColor；压力、末尾分号、独立/附属写出规则 |
| A-E-02 | Shape，见 20 行子表 | 规范类型、points、辅助显示、transform、附属 writing；原生全部额外类型清单 |
| A-E-03 | StraightLine / Arrow / DoubleArrow / DottedLine / WavyLine | 每个类型的读取与生成；点序、箭头端、lineType 全枚举、线宽；StraightLine+Dash/DotDash 是否接受 |
| A-E-04 | GuideStraightLine | points/transform/颜色/线宽/lineType/辅助标记/guideLength；长度单位与整体缩放 |
| A-E-05 | ArcShape | 圆心/半径/起止扫角/transform/arcType/辅助标记；扇形、角度、弧线、弓形；零扫角、负扫角与枚举值 |
| A-E-06 | Picture | 原图与 bitmap 尺寸、cropImage 尺寸、cropRegion、cropMode、资源、矩阵及多尺寸 source；缺失/0、点序、翻转 |
| A-E-07 | Svg | text 的 base64 字节编码、Unicode、width/height/viewBox、矩阵；是否接受 SVG 等别名，分别列实际 type |
| A-E-08 | RichText | 新旧文本分别填写下表，包含字段版本、HTML、TextData、字体和方向 |
| A-E-09 | Sticker 便签 | text/bgColor/transform；宽高、字号、字体、行高、换行宽、内边距、笔迹是否落盘；与表情贴纸区别 |
| A-E-10 | Template 四线三格 | HTML、typeface、textSize/baseLine、stroke/templateUnit/expendWidth、颜色、x/y、矩阵、DPR、分段空白 |
| A-E-11 | Table | points/verticalLine/horizontalLine/miniCellPoints/contentIds/颜色/transform；逐格样式、Alpha、合并、单元格身份及附件布局 |
| A-E-12 | Cell | 是否读取或独立生成 Cell Package？若由 Table 表示，ID、合并和样式实际写在哪里？ |
| A-E-13 | Mind | mindType/x/y/transform/ert_scale、节点/children/ID/side/expanded/type、textItem/ert_data/ink、顺序、概要和分支样式 |
| A-E-14 | Video / video；YouTube Web | 外框、资源、标题、旋转翻转、播放属性及缩略图；videoType=youtu 和 Web URL 标记的读取保存 |
| A-E-15 | Audio | 外框、矩阵、标题、资源、播放/时长、旋转翻转及未消费属性保留 |
| A-E-16 | Web / web | URL、资源、bitmap 尺寸/亮度/对比度、矩阵、框样式、mask；标题/icon/card/preview 是否另存 |
| A-E-17 | WebLink | url/userTitle/remoteTitle/displayMode、icon/cover 的 URL/path/source、矩阵、mask；CARD/TITLE、Resources/weblink 与未知类型保留 |
| A-E-18 | FunctionShape | ids/lateX/colors/text/几何/矩阵；分号转义、坐标精度、SVG UTF-8、函数身份和重新编辑 |
| A-E-19 | PeriodicShape | 全部 periodic\*element\*\\\* 字段、五类型、default 大小写、数据源版本、源图片/颜色/名称质量是否生效及保留 |
| A-E-20 | FormulaShape | LaTeX、颜色、位置/宽高/矩阵、绘制锚点/padding、字库、基线、透明色、重新编辑与保存几何 |
| A-E-21 | 正常 PDF 页面 Picture；遗留 pdf | 正常 Windows 每页为图片，Android 是否按 Picture 使用？是否另支持遗留 pdf，其字段与原始资源是什么？ |
| A-E-22 | 正常 PPT 页面 Picture；遗留 ppt | 正常 Windows 不输出原始 PPT 可编辑对象；Android 对 Picture 与遗留 ppt 分别如何读取、编辑、保存？ |

#### 全部笔种及四种载体

下列名称需按 Android 实际枚举和包内大小写确认，不能只回答“支持钢笔和毛笔”。

| ENB 名称 | Android 必须回答 |
|-|-|
| HardPenStroke | 原生笔型、第三列是否有压力、颜色 Alpha、透明笔支持、点格式 |
| BambooPenStroke | 原生绘制规则、压力列或占位、压力量纲、widthInfo 规则 |
| PressurePenStroke | 压力范围、历史编码版本、笔尖及原始点规则 |
| HighlightPen | 透明度来自笔型、ARGB 还是其他字段；与 HardPen+3F 的实际规则 |
| SmartBrushStroke | widthInfo 是否必需、点和宽度索引、笔尖/brushType、缺字段处理 |

另回答 Lasso、Laser、Eraser 是否会持久化为 ENB Ink；不能因 Windows 的类型映射表有分支就当作已有文件能力。

每种笔按独立 Ink、形状内 writing、Table 单元格、Mind 节点四种载体分别反馈。需要明确：

- 点分隔、结尾分号、压力第三列、压力单位、空点及非法点的读取规则。
- rawPoints、普通 points、widthInfo、stylusTipTransform 同时存在时优先级。
- 坐标原点为零且有旋转时，points 与矩阵分别代表什么。
- 带和不带 widthInfo 的独立/附属样本；标明父对象、节点或单元格 ID。
- Native 是否把点、笔宽、压力轮廓随整页缩放分别改写。

#### 新旧文本与字体方向

| 子格式 | Android 必须回答 |
|-|-|
| 旧 RichText | text/richText_HTML/typeFace/width/height/transform；逐段还是统一样式；多色多字号、字重、下划线/删除线、对齐、换行、RTL；转义与非法字符 |
| 新 RichText | ert_sv/ert_data/ert_w/ert_h/ert_transform/ert_scale/ert_mr/ert_bg_set/ert_bg；TextData 结构；新旧字段同时存在优先级；尺寸是否含对象及画板缩放 |
| Mind 新旧文本 | ert_data 与 textItem 优先级、nodeType、未知 JSON 键保留、节点文字与布局联系 |
| Windows 私有方向键 | ert_data.winNoteTextBox 等扩展键是否读取、修改或仅保留；列真实支持状态 |
| 字体和单位 | 字号用逻辑单位/px/sp/DPR 后值哪一种；缺字体映射、默认字体、换行宽度、行高和缩放规则 |
| HTML / JSON schema | 允许标签/属性、大小写、数组单项、版本值、未知属性和非法值的处理、再次保存保留方式 |

#### 20 个形状逐项反馈

所有行均需要读取/生成/编辑/回写四项能力，以及颜色、线宽、线型、点序、矩阵、组合、锁、附属笔迹和未知字段保留规则。

| 编号 | ENB type | 特别确认内容 |
|-|-|-|
| A-S-01 | Ellipse | 圆与椭圆、start/end 点、圆心/半径辅助开关 |
| A-S-02 | IsoscelesTriangle | 点序、规范参数、内外接圆开关 |
| A-S-03 | Parallelogram | 点序、形变参数和矩阵 |
| A-S-04 | Pentagon | 点序、规范约束和形变 |
| A-S-05 | Rectangle | 点序、旋转是否固化到点、规范类型保持 |
| A-S-06 | Trapezoidal | 点序、形变参数 |
| A-S-07 | Diamond | 点序、对角线约束 |
| A-S-08 | RightTriangle | 点序、直角位置、翻转 |
| A-S-09 | Flag | 点序、旗杆与旗面路径 |
| A-S-10 | Globe | 基础点是否要求正方形，非等比矩阵规则；确认 Windows 正方形基础点+比例矩阵输入 |
| A-S-11 | Hemispheroid | 两点含义、宽高及半球方向 |
| A-S-12 | Cylinder | 两点含义、椭圆和辅助线参数 |
| A-S-13 | CircularCone | 实际合法点数、点序、轮廓和辅助线，重复点如何处理 |
| A-S-14 | CircularTruncatedCone | 实际合法点数、点序、上下轮廓参数 |
| A-S-15 | RectangularPyramid | 顶点数/索引、实线虚线连接 |
| A-S-16 | TriangularPyramid | 顶点数/索引、实线虚线连接 |
| A-S-17 | Cube | 顶点数/索引、实线虚线连接 |
| A-S-18 | Dihedron | 顶点数/索引、路径顺序 |
| A-S-19 | SketchShape | sketch_name/pathGroup 分隔、独立填充和描边、路径与矩阵 |
| A-S-20 | IrregularPolygon | isClosed、points 与 transform 是否同时生效、原形状 type 如何保留及回写；额外类型字段列出实际键 |

再附 Android 原生完整 type 枚举和别名列表。Android 其他形状或元素逐个补行，不把上述 20 个当作原生全量。

#### 五种化学卡片

DEFAULT、ATOMIC_NUMBER、RELATIVE_ATOMIC_MASS、ATOMIC_STRUCTURE、VALENCE_ELECTRONS 逐一提交原生枚举、文件值、图样、数据源版本和读写方法；另回答小写 default。

字段至少包含编号、symbol/name/mass/shells/structure、periodic_element_resoucre（保留实际拼写）、背景/文字色、is_expand、基础与展开宽高、x1/y1/transform。对来源图片、自定义色、名称及质量是否消费或保留分别给结果。

### 公共字段 资源 版本与异常

| 编号 | Android 需要明确回答的问题 |
|-|-|
| A-C-01 | id 唯一范围是页还是整份文件？重复、缺失、重建 ID 如何处理，引用字段如何同步？ |
| A-C-02 | groupId 是否支持多层组合？组内锁定、解锁、空组、跨页组合分别如何保存？ |
| A-C-03 | elementLock 与私有 lock 冲突时优先谁？visible 或同义字段存在哪里？ |
| A-C-04 | 层级按 XML 数组、zIndex 还是其他字段恢复？一个对象输出多 Package 后怎样排序、回并？ |
| A-C-05 | extraWinData/\_W\_ 的未知键、对象、数组如何保留？编辑共享字段时哪些私有字段同步，冲突具体优先级是什么？ |
| A-C-06 | 未知 type、缺转换器、单元素失败、整页失败分别停止、跳过或保留什么？是否提示并阻止丢数据的保存？ |
| A-C-07 | 字符串允许哪些 XML 字符？U+0000、转义、空节点、布尔字符串、数字、单项数组和缺类型映射如何处理？ |
| A-C-08 | 矩阵项数、顺序、精度、NaN/Infinity、奇异矩阵、剪切、负缩放及零宽高怎样校验与读取？ |
| A-C-09 | 资源 ID/文件名、内容校验、去重、同名冲突、大小写、绝对/相对路径、特殊字符和缺资源的规则是什么？ |
| A-C-10 | 网络资源读取失败、离线、过期 URL、媒体不支持时保存是否成功？最终包是否验证引用资源完整？ |
| A-C-11 | Document/Config/Board/Slide/类型映射/PNG/Resources/内容类型表各有哪些必需及可选文件？不一致时谁优先？ |
| A-C-12 | Created/Modified 时间、Creator、LastModifiedBy、AppVersion、协议版本及未知扩展怎样保留、升级、降级和回写？ |
| A-C-13 | attachableId/contentIds、父子关系和元素删除/复制/移页时如何保持引用一致？ |
| A-C-14 | 当前不支持的字段或类型，原端保存回来能否恢复？用回传文件说明，不只回答“忽略”。 |

### 成对文件与流转记录

以下是应提交的验证输入，所有结果均待执行后填写。不能把计划表签为已通过。

| 编号 | 操作输入 | 需要保存的材料 |
|-|-|-|
| T-01 | 同一文件只将视口 100% 改为 200% | 修改前后内存模型、两份 ENB、viewport/字段 diff |
| T-02 | 同一文件只缩放一个元素 | 对象几何与画板状态、两份 ENB，区别于 T-01 |
| T-03 | 只漫游，不缩放 | 平移数据、可视矩形、两份 ENB |
| T-04 | 窗口/分屏尺寸变化，不操作对象 | View/屏幕/DPI 前后值、模型与文件 |
| T-05 | 三页不同倍率与位置，停第二页保存 | 三页相机、currentPage、独立打开和往返记录 |
| T-06 | Native → WebView legacy → 正式保存 → Native → Windows | 每次完整包、上传临时包、覆盖后的正式包、Bridge 参数及回执 |
| T-07 | Native → runtime，分别已加载、未加载、重排页 → 正式打包 | 原目录、同步后目录、最终包、页 ID/索引/Loaded 状态 |
| T-08 | runtime 仅目录同步后退出 | 同步后目录、无正式打包的调用记录、nCloseWindow 与 Native 恢复结果 |
| T-09 | 初始化早期取消、不保存退出、保存准备失败 | 原稿、初始显示参数、取消/错误日志及关闭后状态 |
| T-10 | 各类型无 extraWinData 与带私有模型后修改 | 读取 → 修改 → 输出 → 回原端，公共及私有字段逐项对照 |
| T-11 | 背景、字体、裁剪、表格、脑图和全部子类型 | 按本清单各行的非默认与缺字段输入；提供元素 ID 及预期归属 |
| T-12 | 旧端 → 新端 → 旧端及连续三次往返 | 每步实际文件，版本、字段、模型、画面和可编辑能力结果 |

每组记录设备、应用/构建版本、View 宽高、屏幕分辨率、DPI 数值、操作顺序、文件 SHA-256、页面/元素 ID、输入字段与输出字段。几何精度、字体栅格和截图差异的容差由双方按类型约定，当前没有预填数值。

交付完成时需附一张结果表：问题编号、Android 已答证据、Windows 对照证据、已确认差异、确认无差异、待核验原因。未答事项保留“待核验”，不得用总体“支持互通”覆盖。

## 本地依赖源码快照

以下文件属于已声明版本边界的本地依赖副本，未作为发布包源码引用。SHA-256 只标识本次读取副本。

| 本地路径 | SHA-256 |
|-|-|
| node_modules/@davinci/model/dist/npm/cjs/model.js | 0df7729b3ce526a023013c20d1ca9e3aa0fa62606adf640fa217a10fa2687f85 |
| node_modules/@maxu/board-file-parser/src/enb/EnbFileProcessor.ts | ea5d81d11642853ca3e0d2eba66595f0365142782dbbe498f9f44805c8979d0d |
| node_modules/@maxu/board-file-parser/src/enb/NodeParser.ts | 5d408145da72dfe27e335399254b5e643f4dee64c3338447f8160dd7f4c4d74e |

---

原文来源：[ENB 协议升级互通核查及 Android 确认清单](https://cvte.feishu.cn/wiki/FUfdwUHSgi1AncklGB8cU114nph)

