---
title: ADB 调试
date: 2026-12-18
category: 学习记录
description: Mac 连接安卓大屏的 ADB 调试笔记，涵盖应用安装、WebView 远程调试、日志与闪退排查、截图录屏、文件传输和基础性能检查。
keywords: [ADB, Android, Mac, WebView, 日志, 性能调试]
---

原文：[ADB调试](https://cvte.feishu.cn/wiki/DrEyw0yeri7yT8kcR10craR1nah)

ADB（Android Debug Bridge）用于连接安卓设备、安装应用和排查运行问题。本文以 Mac 和安卓大屏为例。

本文以 Mac 终端为例。示例设备地址为 `172.25.116.60:5555`；尖括号内容须替换为实际值，不保留尖括号。`<设备标识>` 取自 `adb devices -l`，可为 USB 序列号或 IP:端口；`<应用包名>` 不是 APK 文件名。文件路径使用完整路径，父目录须存在。

## 1. 连接设备

安装 Android SDK Platform-Tools 并配置 PATH 后，在终端执行：

```Plain Text
adb devices -l
```

输出以下内容表示adb安装成功并正常运行

![这是一段Mac终端的运行输出界面，对应ADB调试教程中验证adb安装运行状态的场景。界面顶部显示最近一次系统登录的时间信息，随后展示用户执行`adb devices -l`指令后的运行结果：首先提示ADB守护进程未运行，随即在tcp:5037端口启动进程，接着返回“daemon started successfully”的启动成功提示，之后输出“List of devices attached”且该行下方无任何设备条目，最后回到系统命令行提示符状态，直观演示了adb正常运行但未检测到已连接设备的典型状态。](/assets/adb-debugging/adb-01.png)

- `daemon started successfully`：电脑端 ADB 服务启动成功。
- `List of devices attached` 下方为空：没有发现设备。
- `tcp:5037` 是电脑端服务端口，不是设备连接地址。

1. **网络地址**：在网络设置里找到大屏的局域网 IP，让电脑和大屏处于同一局域网。大屏用网线、电脑用 Wi-Fi 也可以，但网络要允许设备互相访问。
2. **调试开关**：在设置或开发者选项中，找「无线调试」「网络 ADB」或「ADB 调试」。

网络连接前确认设备 IP、监听端口和调试开关。仅开启 USB debugging 不代表网络 ADB 可用；无线调试可能需要先配对。

**连接并确认状态**

开启网络 ADB 后，执行：

```bash
adb connect 172.25.116.60:5555
adb devices -l
```

出现以下状态表示连接可用：

```text
172.25.116.60:5555    device
```

## 2. 安装应用

将 APK 完整路径填入命令：

```bash
adb -s <设备标识> install "<APK完整路径>"
```

若需要覆盖更新已有应用，通常使用：

```bash
adb -s <设备标识> install -r "<APK完整路径>"
```

Mac 可将 APK 拖入终端自动填入路径；路径含空格时保留引号或自动转义。APK 需自行获取，ADB 不提供安装包。

返回 `Success` 表示安装成功，再打开应用确认运行情况。

![这张图片展示了Mac终端执行的adb安装命令及结果，命令为`adb -s 172.25.116.61:5555 install -r "/Users/gaojixiang/Downloads/EasiNote2015-3.8.0.011_function_20260819.apk"`，对应文档中提到的覆盖安装的相关命令要求。执行后终端显示“Performing Streamed Install”，最终输出“Success”，表明此次应用覆盖安装操作成功完成。](/assets/adb-debugging/adb-02.png)

### 2.1 常见安装失败

| 错误提示 | 含义 | 处理方式 |
|-|-|-|
| `Unknown option -l` | 不支持安装参数 -l | 去掉 -l，覆盖更新使用 -r |
| `INSTALL_FAILED_ALREADY_EXISTS` | 应用已存在 | 使用 install -r 覆盖安装 |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | 通常是新旧 APK 签名不一致 | 获取签名一致的 APK；-r 无法绕过签名校验 |
| `INSTALL_FAILED_VERSION_DOWNGRADE` | 安装包的内部版本号低于已安装版本 | 获取 versionCode 更高的安装包 |
| `INSTALL_FAILED_INSUFFICIENT_STORAGE` | 设备安装空间不足 | 清理已确认可删除的文件后重试 |
| `failed to stat` / `No such file or directory` | APK 路径错误或文件不存在 | 检查路径，或将 APK 拖入终端自动填入路径 |

**常用处理命令**

允许安装标记为 testOnly 的可信测试包：

```bash
adb -s <设备标识> install -r -t "<APK完整路径>"
```

查询设备支持的 CPU 架构：

```bash
adb -s <设备标识> shell getprop ro.product.cpu.abilist
```

查询设备 Android API 级别：

```bash
adb -s <设备标识> shell getprop ro.build.version.sdk
```

保留完整错误输出，按错误处理；卸载或清除数据前先备份并确认。

## 3. 日常调试

### 3.1 设备信息与连接排查

**1. 确认连接状态与选择设备**

```bash
adb devices -l
```

device 表示 ADB 连接可用；unauthorized 表示需要在设备上确认授权；offline 表示当前无法正常通信。多设备时，每条设备操作命令都加 -s &lt;设备标识&gt;，不要依赖默认选择。

```bash
adb -s <设备标识> get-state
```

**2. 查询型号、系统版本和分辨率**

```bash
adb -s <设备标识> shell getprop ro.product.model
adb -s <设备标识> shell getprop ro.build.version.release
adb -s <设备标识> shell wm size
adb -s <设备标识> shell wm density
```

依次输出型号、Android 版本、分辨率和密度。Physical 为物理配置，Override 为覆盖配置。CPU 架构和 API 级别查询见“常见安装失败”。

**3. 断线与重新连接**

网络设备先核实当前 IP、端口、调试开关及网络互通，再断开目标连接并重连：

```bash
adb disconnect <设备IP>:<端口>
adb connect <设备IP>:<端口>
adb devices -l
```

IP 变化时，用旧地址断开、新地址连接。Connection refused 检查监听端口和安全策略；超时检查路由、防火墙及网络隔离。USB 检查数据线与授权；配对式无线调试须先配对，并使用设备显示的连接端口。

仍异常时，可重启电脑端 ADB 服务。此操作影响所有设备连接和日志抓取，先保存日志并确认无其他调试任务：

```bash
adb kill-server
adb start-server
adb devices -l
```

重启后，网络设备可能需要重新执行 `adb connect`。

### 3.2 启动、重启与页面定位

**1. 启动应用**

```bash
adb -s <设备标识> shell monkey -p <应用包名> -c android.intent.category.LAUNCHER 1
```

尝试打开应用的桌面入口，执行后观察设备界面。

**2. 检查应用进程**

```bash
adb -s <设备标识> shell pidof <应用包名>
```

返回数字表示找到进程；没有输出表示未找到该名称的进程。进程存在不代表界面在前台或功能正常。

**3. 重启应用**

先保存内容，再强制停止应用：

```bash
adb -s <设备标识> shell am force-stop <应用包名>
```

重新启动：

```bash
adb -s <设备标识> shell monkey -p <应用包名> -c android.intent.category.LAUNCHER 1
```

强制停止不会清除应用数据，但可能丢失未保存的内容；这里重启的是应用，不是设备。

**4. 查询当前前台 Activity**

```bash
adb -s <设备标识> shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity'
```

输出中的“包名/Activity 类名”表示当前活动组件。多窗口可能出现多个结果；无匹配时，去掉 grep 查看完整输出。

![这是一段终端内的ADB调试命令执行结果展示，背景为深色调，命令行文字以亮色突出显示。图中首先呈现完整的ADB调试指令：`adb -s 172.25.116.60:5555 shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity'`，执行后输出的结果精准对应后文表格内的相关字段，提取出当前顶部Activity的所属应用包名、Activity类名、用户标识u0、任务标识t970四类关键信息，用于辅助定位当前安卓页面容器。](/assets/adb-debugging/adb-03.png)

| 字段 | 实际值 | 含义 |
|-|-|-|
| 应用包名 | `com.ifpdos.webclass.pro` | 当前顶部 Activity 所属的应用 |
| Activity 类名 | `com.ifpdos.webclass.activity.WebClassActivity` | 当前安卓页面组件 |
| 用户标识 | `u0` | Android 用户 ID 为 0 |
| 任务标识 | `t970` | 任务 ID 为 970，不是进程 PID |

该结果能定位安卓页面容器，不能直接确定其中 WebView 的网页地址或路由。

**5. 查询启动入口并定向启动**

```bash
adb -s <设备标识> shell cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER <应用包名>
```

将输出中的“包名/Activity 类名”填入 &lt;启动组件&gt;。无结果时检查包名及桌面启动入口。

```bash
adb -s <设备标识> shell am start -W -n <启动组件>
```

查看 Status、Activity 和启动耗时。已运行的 Activity 可能仅接收新 Intent，因此耗时不一定代表冷启动；未导出的组件可能拒绝启动。

### 3.3 配合 Edge 调试网页 / WebView

ADB 连接成功后，可使用 Edge DevTools 调试支持远程调试的网页或已开启调试的 WebView。

1. 在大板上打开目标页面，电脑端 Edge 访问 `edge://inspect/#devices`，勾选 `Discover USB devices`。
2. 在设备下按应用包名、页面标题和 URL 找到目标页面，点击 `inspect`。
3. 若提示远端浏览器版本较新且无法打开，尝试 `inspect fallback`。

图中已识别设备 `172.25.116.60:5555`，目标为 `com.ifpdos.webclass.pro` 下的 `Bytello Class Pro` 页面。无需填写“Connect to a remote Windows device”。

![这是Edge浏览器的DevTools远程设备调试页面，页面已勾选「Discover USB devices」和「Discover network targets」选项，未填写“Connect to a remote Windows device”相关输入框。页面的Remote Target区域识别出设备地址为172.25.116.60:5555，对应目标为com.ifpdos.webclass.pro下的Bytello Class Pro页面，页面弹出提示说明远端浏览器版本比当前客户端浏览器更新，标注了可尝试使用inspect fallback功能来完成调试。](/assets/adb-debugging/adb-04.png)

点击 `inspect` 后进入 DevTools。左侧显示远程页面画面，右侧 Console（控制台）用于查看网页日志和 JavaScript 报错，可按关键词或日志级别筛选。

![这张图展示了配合Edge进行网页/WebView调试时的DevTools界面，是完成ADB远程连接、点击inspect后进入的调试页面。界面左侧呈现远程设备上目标Bytello Class Pro页面的实时预览画面，右侧为Console控制台区域，其中展示了网页运行产生的多条日志、相关元素调用记录与JavaScript相关信息，可在此处查看网页运行日志与JS报错，支持按关键词或日志级别对内容进行筛选。](/assets/adb-debugging/adb-05.png)

### 3.4 日志与闪退排查

**1. 实时查看日志**

```bash
adb -s <设备标识> logcat -v threadtime
```

持续输出带时间、PID 和 TID 的日志；按 Control + C 停止，不会关闭应用。

**2. 保存日志并复现问题**

```bash
adb -s <设备标识> logcat -v threadtime > "<本地日志文件完整路径>"
```

保持命令运行，在设备上复现问题，记录时间和步骤，按 Control + C 停止并检查日志。

该命令会保存缓冲区中的已有日志及后续新日志。**> 会覆盖同名文件**，每次抓取建议使用不同文件名。

**3. 导出崩溃日志**

闪退后尽快执行：

```bash
adb -s <设备标识> logcat -b crash -d -v threadtime > "<本地崩溃日志文件完整路径>"
```

- `-b crash`：读取崩溃日志缓冲区。
- `-d`：导出已有日志后退出。

结合包名、进程和时间筛选；无输出也可能是日志已覆盖或退出原因不在 crash 缓冲区。

**4. 初步判断问题类型**

| 关键词 | 可能的问题 | 查看重点 |
|-|-|-|
| `FATAL EXCEPTION`、`AndroidRuntime` | Java/Kotlin 未捕获异常 | 异常类型、调用栈、Caused by |
| `Fatal signal`、`SIGSEGV`、`SIGABRT` | 原生代码崩溃 | 崩溃进程、原生堆栈，必要时提供匹配的符号文件 |
| `ANR in` | 应用无响应，不等同于闪退 | 主线程阻塞、锁等待或耗时操作 |
| `OutOfMemoryError` | 内存分配失败 | 异常堆栈及发生前的内存相关日志 |

首次排查优先保存完整日志，再筛选。不要只保留包含包名或 Error 的单行，以免遗漏系统信息和完整堆栈。

**5. 整理排查材料**

提供设备型号与 Android 版本、应用包名与版本、问题发生时间、复现步骤，以及日志文件。分享前检查并脱敏账号、令牌和其他敏感信息。

**6. 按进程、标签和级别过滤**

先用 pidof 查询目标进程 PID，再筛选日志：

```bash
adb -s <设备标识> logcat --pid=<进程PID> -v threadtime
```

进程重启后 PID 会变化，需要重新查询并启动过滤；按 PID 会漏掉系统进程和其他子进程的日志，不能代替完整日志。

![这张图片展示了ADB调试中日志排查的命令行界面，上方的命令是`adb -s 172.25.116.60:5555 logcat --pid=5886 -v threadtime`，箭头指向命令中的数字“5886”，将其标注为“替换查询到的pid”，该PID和下方日志中多处出现的“5886”对应，是输出日志的进程ID。界面中展示了多条日志记录，每条日志包含日期时间、PID、TID、日志级别、标签和正文内容，例如带有“TlsCipherFilter”标签的日志，记录了TLS相关算法被移除的具体内容，整体用于辅助说明通过指定PID查看对应进程的调试日志。](/assets/adb-debugging/adb-06.png)

| 字段 | 图中示例 | 含义 |
|-|-|-|
| 日期与时间 | 11-30 16:17:06.728 | 日志记录时间，用于与复现时间对应 |
| PID | 第一个 5886 | 输出日志的进程 ID，与过滤条件一致 |
| TID | 第二个 5886 | 输出日志的线程 ID；本例与 PID 相同 |
| 级别 | I / D / W | 信息 / 调试 / 警告；W 不等于闪退 |
| 标签 | TlsCipherFilter | 日志来源标签，不一定是应用包名 |
| 正文 | removed: TLS\_… | 冒号后的具体日志内容，需结合上下文分析 |

按实际日志标签筛选，下面表示只显示该标签的 Debug 及以上日志：

```bash
adb -s <设备标识> logcat -v threadtime "<日志标签>:D" "*:S"
```

只查看所有标签的 Warning 及以上日志：

```bash
adb -s <设备标识> logcat -v threadtime "*:W"
```

V/D/I/W/E/F：详细、调试、信息、警告、错误、致命；S：静默。星号需加引号，防止 shell 展开。

**7. 查询应用退出原因**

```bash
adb -s <设备标识> shell dumpsys activity exit-info <应用包名>
```

适用于支持该命令的 Android 11+ 设备。结合时间、进程、reason、status 和 description 判断退出原因；无记录或命令不支持时，继续检查 logcat 和 crash 日志。

### 3.5 截图与录屏

保存问题画面与复现过程。受保护内容或部分硬件图层可能无法捕获；分享前检查敏感信息。

**1. 截图并保存到 Mac**

```bash
adb -s <设备标识> exec-out screencap -p > "<Mac截图完整路径.png>"
```

在目标页面执行后，打开 PNG 检查画面。> 会覆盖同名文件。

![ADB 实际截图：当前大板白板页面，可见工具栏与右侧面板（2026-11-30）](/assets/adb-debugging/adb-07.png)

**2. 录制复现过程**

```bash
adb -s <设备标识> shell screenrecord --time-limit 60 /sdcard/Download/adb-repro.mp4
```

在设备上复现问题，60 秒后自动结束，或按 Control + C 提前停止并等待命令退出。通常不含声音；支持的时长、尺寸和编码以 screenrecord --help 为准，编码失败时尝试降低录制尺寸。

**3. 导出并检查录像**

```bash
adb -s <设备标识> pull /sdcard/Download/adb-repro.mp4 "<Mac录像完整路径.mp4>"
```

导出后播放确认。设备文件不会自动删除，重复录制请更换文件名；遗漏笔迹或硬件图层时可补充外部拍摄。

### 3.6 文件传输

`pull` 下载文件或目录，`push` 上传文件；用 `-s` 指定目标设备：

```bash
adb -s <设备标识> pull "<安卓文件完整路径>" "<Mac保存目录>"
adb -s <设备标识> push "<Mac文件完整路径>" "<安卓目标文件完整路径>"
```

push 上传到设备，目标目录须存在且可写。传输可能覆盖同名文件，执行前核对路径和方向。

传输后核对文件大小并打开检查。pull 不删除源文件；应用私有目录及受限目录可能无法访问，需由应用导出或使用受控调试方式。

### 3.7 基础性能排查

先固定应用版本、页面和复现步骤，记录空闲、操作中、操作后数据。以下命令用于初步定位：

**1. 查看应用内存**

```bash
adb -s <设备标识> shell dumpsys meminfo <应用包名>
```

重点看 TOTAL PSS（通常为 KB）及 Java/Native/Graphics 分类，在相同操作下多次比较。

![这张图片展示了在终端中执行ADB调试命令`adb shell dumpsys meminfo com.ifdaka.webclass.pro`后输出的目标进程内存统计结果。画面中清晰列出了Native Heap、Graphics、App Summary等多类内存项的对应数值，其中Java Heap为8744KB、Native Heap为134592KB、Graphics为243000KB，下方还标注了TOTAL PSS为464783KB、TOTAL RSS为663628KB、TOTAL SWAP PSS为203KB。该截图是ADB基础性能排查环节里，用于获取进程内存详情、核对文档中内存字段含义与对应数值的实际操作结果展示。](/assets/adb-debugging/adb-08.png)

| 字段 | 图中数值（KB） | 含义 |
|-|-|-|
| Java Heap | 8744 | Java/Kotlin 托管堆相关分类，不等于 JavaScript 堆 |
| Native Heap | 134592 | 原生堆相关分类，例如 C/C++ 分配 |
| Graphics | 243000 | 系统计入该进程的图形相关内存；不代表全部 GPU 内存 |
| TOTAL PSS | 464783（约 453.9 MiB） | 包含共享内存按比例分摊的总占用，适合相同环境下做趋势对比 |
| TOTAL RSS | 663628（约 648.1 MiB） | 驻留内存，共享页不按进程比例分摊；不能与 PSS 相加 |
| TOTAL SWAP PSS | 203 | 换出页按比例分摊后的统计，不是额外的常驻内存 |

**2. 查看进程 CPU**

```bash
adb -s <设备标识> shell top -b -n 1 -p <进程PID>
```

查看 %CPU 和进程名。PID 在应用重启后需重新查询；多核百分比口径随系统变化。参数不支持时查看 top --help。

**3. 查看界面帧耗时**

```bash
adb -s <设备标识> shell dumpsys gfxinfo <应用包名> reset
```

此命令重置该应用的图形统计，不清除应用数据；如需保留旧统计先导出。随后执行一段固定操作，再读取：

```bash
adb -s <设备标识> shell dumpsys gfxinfo <应用包名> framestats
```

查看总帧数、Janky frames 和帧时间，结合实际刷新率判断；60Hz 的单帧预算约 16.7ms，120Hz 约 8.3ms。

### 3.8 权限与应用数据（风险操作）

**1. 查询用户和应用权限（只读）**

```bash
adb -s <设备标识> shell am get-current-user
adb -s <设备标识> shell dumpsys package <应用包名>
```

在对应 User 区段查看 runtime permissions、granted 以及权限 flags；requested permissions 只说明应用申请过，不等同于已经授权。

**2. 调整运行时权限（会改变应用行为）**

```bash
adb -s <设备标识> shell pm grant --user <用户ID> <应用包名> <权限完整名称>
adb -s <设备标识> shell pm revoke --user <用户ID> <应用包名> <权限完整名称>
```

grant 授权，revoke 撤权，按需执行一条。仅支持应用已声明且允许修改的运行时权限，不能绕过系统策略。撤权可能终止进程；记录原状态并在测试后恢复。

**3. 清除应用数据（不可直接撤销）**

```bash
adb -s <设备标识> shell pm clear --user <用户ID> <应用包名>
```

清除指定用户的应用数据，包括登录状态、设置和未导出的内容，不只是缓存。确认用户 ID 和可恢复备份后再执行。

**4. 卸载应用（可能丢失数据）**

```bash
adb -s <设备标识> uninstall <应用包名>
```

卸载通常会删除应用数据，并可能影响多个用户，执行前确认备份。系统预装应用及更新包行为不同，应单独核实；不要将卸载作为签名冲突的默认解决方式。

## 4. 结束调试

**1. 停止日志抓取**

按 Control + C 停止抓取，确认日志已保存，分享前脱敏。

**2. 保存应用内容**

保存白板等编辑内容，按需正常退出应用；无需强制停止、卸载或清除数据。

**3. 断开电脑端的网络 ADB 连接**

```bash
adb disconnect <设备IP>:<端口>
```

检查连接列表：

```bash
adb devices -l
```

确认目标网络连接不再出现在列表中。此操作只断开电脑连接，**不会关闭设备上的网络 ADB 服务**。

