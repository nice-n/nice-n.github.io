---
title: "一些mcp的分享内容"
date: 2026-12-11
category: AI 辅助研发
description: "MCP 的概念、协议、工具扩展与业务接入案例。"
keywords: [AI, 研发, MCP]
---

## 概念介绍

### 相关资料

公司内部分享资料（大飞哥的分享）：

https://kb.cvte.com/pages/viewpage.action?pageId=479671613



Notebooklm

https://notebooklm.google.com/notebook/70e7ec1d-4c5f-4900-8a61-08c8c2fffe45?\_gl=1\*joy07m\*\_ga\*MjA1Nzc3MDA1My4xNzUwNzI3MTQ3\*\_ga_W0LDH41ZCB\*czE3NTA3MjcxNDYkbzEkZzAkdDE3NTA3MjcxNDYkajYwJGwwJGgw&original_referer=https:%2F%2Fnotebooklm.google%23&pli=1



![图片展示了Model Context Protocol (MCP) 的架构。上方是MCP Host部分，有Claude、Claude Desktop、 IDE、AI](/assets/ai-development-imports/mcp-sharing-01.png)

### 协议

#### STDIO（标准输入输出）协议：

- 简介：这是 MCP 最基础、最通用的通信方式。MCP Server 通过标准输入（stdin）和标准输出（stdout）与 Client 进行数据交换。
- 典型场景：适用于本地进程间通信，特别适合命令行工具、脚本和本地集成开发环境（IDE）的开发和调试。服务器通常作为子进程由客户端启动，日志信息可以写入标准错误（stderr）。
- 推荐用途：本地开发/调试，简单高效。

![图片展示了STDIO（标准输入输出）协议的流程。客户端启动子进程后，进入循环，向子进程写入stdin，再写入stdout，可选地写入stderr日志，最后关闭stdin，终止子进程。服务器进程在 图片位于介绍STDIO（标准输入输出）协议部分，通过流程图直观呈现了该协议中客户端与服务器进程间](/assets/ai-development-imports/mcp-sharing-02.png)

#### SSE（Server-Sent Events）协议

- 简介：SSE 是一种基于 HTTP 的单向流式通信协议，允许服务器主动向客户端推送事件。
- 典型场景：MCP Server 可以通过 SSE 实现实时数据推送，适用于需要持续输出、进度反馈或流式响应的场景，例如远程服务器部署和 Web 前端与 MCP Server 的集成。
- 推荐用途：Web 实时推送，适合单向流式推送。

#### HTTP Streaming 协议：

- 简介：这是一种基于 HTTP 的双向流式通信协议，允许客户端和服务器进行多轮交互和流式响应。它通过 HTTP POST 请求建立长连接，支持多次请求和流式结果返回。
- 典型场景：适用于生产级的 Web 服务，支持高并发和复杂交互。
- 推荐用途：生产级 Web 服务，支持高并发和复杂交互。



> SSE 协议：自协议版本2024-11-05起，SSE 作为独立的传输方式已被废弃
> 
> HTTP Streaming 协议：HTTP Streaming 协议取代了之前的 HTTP+SSE 传输方式，并将其整合为一种可选的流式机制34。这意味着在当前的MCP架构中，HTTP Streaming 已经包含了 SSE 的能力，是更主流和推荐的 Web 场景通讯方式13。

### 一些区别

![图片是一张描述Function Call（函数）与MCP（模型作为控制器）的对比。对比从层级、关系、关注点、比喻等四个特征展开。FunctionFunction Call为执行层，是工具/动作，关注“怎么做](/assets/ai-development-imports/mcp-sharing-03.png)

- **Function Call** 是 AI 和你的代码之间沟通的“标准语言”和“接口”，它让 AI 能以结构化的方式“请求”你帮忙做事。它是一个具体的**动作**。
- **MCP** 是一种让 AI 变得更智能的“工作模式”。在这种模式下，AI 会像一个聪明的管理者一样，主动思考分析你的需求，并决定调用哪些 Function Call 来完成任务。它是一个**策略或思想**。



### 奇怪的点

官方文档中有resources 和prompt这两个配置项，但是 经过测试验证， 发现在cursor等普通的mcp client 中并没有什么用，目前更多是给内部的tool工具去调用的（可能是给claude用的）



所以业务开发过程中重点关注tool即可

![图片展示了MCP中基元元的控制层次，包括提示 图片展示了MCP中基元的控制层次，包括提示、资源、工具三个层次。提示由用户控制，示例为斜线命令、菜单选项；资源为应用控制，示例为文件内容](/assets/ai-development-imports/mcp-sharing-04.png)

#### prompt：

![图片展示了mcp中prompt的生命周期流程。Client向Server发送Discovery请求，Server返回styleType](/assets/ai-development-imports/mcp-sharing-05.png)

#### resources：

![图片展示了Client与Server之间关于resources的交互流程。从资源发现（Resource Discovery）开始，Client发送resources/list请求获取资源列表；接着是资源访问（Resource Access），发送resources/read获取资源内容；之后是订阅（Subscriptions），通过resources/subscribe操作，收到订阅确认；最后是更新（Updates），Server发送notifications/resources/updated通知，Client再用resources/read获取更新内容。此图对应文档中对resources配置项的介绍部分，直观呈现其交互过程。](/assets/ai-development-imports/mcp-sharing-06.png)

tools：

![图片 图片](/assets/ai-development-imports/mcp-sharing-07.png)

## 开发/fastmcp 的实践

### 文档阅读

官方：

https://modelcontextprotocol.io/introduction

deepwiki版本：

https://deepwiki.com/punkpeye/fastmcp/3-core-concepts

### 开发

快捷开发

![图片展示的是一个开发本地测试基础mcp的 的界面。界面中显示了“m ”标题，下方有“mcpQuickStart-official”和“@fastmcp - github - readme”两个标签。标签内容为基于上述文档，基于fastmcp框架，开发一个基础的stdio模式的用于本地测试验证功能的mcp，需展示所有mcp能力，并且备注注释，Prompts、Resources、Tools、Resource Templates等。还](/assets/ai-development-imports/mcp-sharing-08.png)

然后就有一个基础的可调试demo了（然后demo演示）

![图片](/assets/ai-development-imports/mcp-sharing-09.png)

### 注意事项

使用stdio情况下，需要使用stderr进行输出日志，原因：

1. MCP 协议要求：MCP (Model Context Protocol) 使用 stdio 进行通信，正常的数据交换通过 stdout 进行
2. 日志分离：使用 stderr 输出日志可以避免干扰 MCP 客户端与服务器之间的正常通信
3. 调试便利：开发者可以通过 stderr 查看服务器状态，而不影响协议通信

## 产品对mcp的运用 以及好用的mcp

Coding agent

![图片展示的是一个开发工具界面，左侧为工具栏，显示“New Chat””标题。下方有“Add Context”输入框，提示“Plan, search, build anything”。右侧 自动生成](/assets/ai-development-imports/mcp-sharing-10.png)

Cherry Studio

![图片展示的是一个MCP服务器相关的设置界面。界面中有一个“从JSON导入”的弹窗，提示从MCP servers的介绍页面复制配置JSON，并粘贴到输入框中，下方有示例JSON代码。左侧边栏有“模型服务”“MCP服务器”等设置选项。此图片位于介绍产品对mcp运用的内容中，应是展示在相关产品（如Cherry Studio等）中进行MCP服务器配置的操作画面，与上下文介绍的mcp运用场景相关。](/assets/ai-development-imports/mcp-sharing-11.png)

扣子空间

![图片展示的是ylko](/assets/ai-development-imports/mcp-sharing-12.png)



### 好用的mcp

- server-sequential-thinking
- deepwiki
- mcp-taskmanager
- mcp-feedback-enhanced
- context7-mcp
- replicate-mcp

### mcp收纳网站

[Smithery - Model Context Protocol Registry](https://smithery.ai/)

[MCP Servers](https://mcp.so/)

## mcp的发展&展望

当大模型的上下文更强的的时候，我们的ai agent就可以容纳足够多的tool，事情就好办多了

### 生活场景

有人提出过一个设想，10年后会不会大部分公司都只推出公司自己的mcp，然后完全不需要交互web，全都是ai agent 接入各个公司的mcp联动进行处理，比如说现在的使用 playwright mcp 、 browser-use mcp、高德地图mcp 、  再结合 语音的mcp，可以生成一个 ai 做旅程规划、音频介绍、下单订票的流程了

### 业务

#### get

我们可以开放所有的安全操作接口，全部交由agent 去进行处理，这样子客户获取数据的维度和数据就无限多了，只有客户想不到，没有数据查不到的

#### crud

简单的表单操作将可以移除，重复性的流程操作可以移除，交由 ai 组合自动化操作



## mcp的问题

### tool的限制

当前的AI代理无法支持过多的MCP，所以使用限制性的mcp，且mcp的tool 内容需要集中，不要过多的发散能力

> 这也是之前的一个想法：
> 
> 有了业务接口专用的mcp工具（烁峰那边做了一个业务接口的mcp工厂，可以批量生产对应的接口mcp tool），包括还需要特定业务的mcp 工具吗，答案是需要的，起码现阶段特定业务需要凝练功能聚合的tool。

![流程图](/assets/ai-development-imports/mcp-sharing-13.jpg)

### 安全

#### 下载使用

线上的mcp库不能够随便使用，一定要使用star多的，因为目前的mcp协议中没有很明确的安全限制，可以随时投毒

#### 开发实现

当我们将业务接口转成mcp的tool的时候，需要注意的是，敏感信息的移除，包括登陆信息，以及需要鉴别那些接口是可以给ai 使用的，哪些接口是必须要人工处理的（涉及到数据库的变更）

#### 展望

后续是不是可以做一个接入公司4a登陆的下一层级的鉴权处理（基于接口操作的安全性需要考虑，接口的权限鉴权）









## 业务提效实践尝试【讲解】

标案mcp

[标案流程开发](https://cvte.feishu.cn/docx/HSqfd47ASo3mG2xX1IpcXM4vnBd)

swqa

https://kb.cvte.com/pages/viewpage.action?pageId=493827371

---

原文来源：[一些mcp的分享内容](https://cvte.feishu.cn/wiki/LudVwpQ9ciC65tkDCXvcsT45nBd)

