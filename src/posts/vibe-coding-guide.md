---
title: "Vibe coding指南"
date: 2026-12-11
category: AI 辅助研发
description: "AI 编码工具配置、工作环境与实践入口参考。"
keywords: [AI, 研发, 实践]
---

> **阅读顺序：**先确认资源入口，再完成 Sub2api 中转配置，最后按场景选择 Claude Code / OpenCode / Codex 工具链。


| 模块 | 用途 | 建议动作 |
|-|-|-|
| 资源入口 | 购买、账号、配置文档 | 先确认可用渠道与对应说明 |
| Sub2api | 自建 Codex 中转与密钥导入 | 按截图顺序完成登录、建 key、导入 ccSwitch |
| Claude Code / OpenCode | 编码 Agent 工具链选择 | 按网络环境和多模型需求选择 |
| Codex | CLI / GUI / IDE 插件使用 | 配置后执行 source，让 alias 立即生效 |

---

## 一、资源入口与购买渠道


> **用途：**这里集中放购买渠道、账号来源和配套配置文档，避免散落在正文里。


[AItools 店铺](https://pay.ldxp.cn/shop/AItools)

![图片展示的是一个商品列表界面，上方有“主要”“chatgpt账号”“AI插件”“Outlook邮箱账号”“Pro”“Claude”“Google”等分类标签。列表中呈现了多个商品，每个商品有彩色图案、价格、购买数量等信息。其中，右侧有一个红色箭头指向的商品，其名称为“Claude MAX 10成品号（22-24注册）”，价格为¥1300，购买数量为1。该图片与文档中介绍相关配置文档及购买codex账号的内容相关，展示了可购买的商品信息。](/assets/ai-development-imports/vibe-coding-guide-01.png)

[低价店铺导航](https://a.lbtwwj.top/)

![图片展示的是AItools店铺中GPTCodes商品列表。上方有“全部”“GPTCodes”“Claude”“Gemini”“Grok”“其它”等分类选项，当前选中“GPTCodes”。商品列表按排名排序，显示商品名称、店铺、库存、价格及操作按钮。如“GPT20x pro（7天周卡）”库存7件，价格15.8元；“GPT20x pro（单卡月）”库存999件，价格198元等。该图与上下文介绍的购买codex账号相关，直观呈现了可购买的GPTCodes商品信息。](/assets/ai-development-imports/vibe-coding-guide-02.png)



购买codex账号：  
1、用安卓google play，绑国内信用卡（封号会退款到谷歌pay

2、用苹果 礼品卡，支付宝切换区（洛杉矶之类的），购买礼品卡，然后appStore兑换 ，然后美区苹果订阅chatgpt （如果封号退款会直接打回礼品卡，然后一个号只能用一个gpt，封了就不能再绑定了，只能充值别的服务了，比如说claude🐶





### 相关配置文档

要是想要使用codex oauth登陆的好处（fast、插件、自动化等）：

[Codex++配置官方登录+混用三方API](https://cvte.feishu.cn/wiki/OC51wBVEPid5vjk95VsckTixnRd)


> **自建方案：**Codex 中转使用 Sub2api + VPS，配置细节见下一节。


---

## 二、Sub2api 中转配置、部署链路与安全保障

### 0. 中转配置教程


> **配置路径：**登录中转平台 -> 创建密钥 -> 导入 ccSwitch。截图按操作顺序保留在对应步骤下方。


![图片展示的是中转平台中密钥管理界面。界面中列出了多个密钥信息，包括用户邮箱、](/assets/ai-development-imports/vibe-coding-guide-03.png)

**步骤 1：登录中转平台。**使用自己的企业邮箱登录；初始密码或临时凭据建议从私密渠道查看，不要在公开文档中明文保留。

**步骤 2：创建密钥。**进入平台后创建 API key，并记录对应用途、负责人和有效期。

![图片展示的是Codex平台中创建密钥的界面。界面上方显示“创建密钥”标题，下方有“名称”输入框，已输入“我的 API 密钥”；“分组”下拉框中选中“codexxxx 订单”；“自定义密钥”“IP 限制”“额度限制”“速率限制”](/assets/ai-development-imports/vibe-coding-guide-04.png)

**步骤 3：导入 ccSwitch。**把创建好的 key 导入 Codex 的 ccSwitch 配置，再切换到目标模型验证可用性。

![图片展示的是ccSwitch平台中API配置的“操作”栏部分。在“操作”栏中，有“使用密钥”“导入到CCS”“禁用”“编辑”“删除”五个选项，其中“导入到CCS”选项被红色框线突出显示。图片下方有红色文字标注“导入到ccSwitch”。该图片与文档中介绍API配置操作的内容相关，图片直观呈现了API配置中导入到ccSwitch的操作位置，辅助说明API配置操作步骤。](/assets/ai-development-imports/vibe-coding-guide-05.png)


> **当前结论：**sub2api 已部署在 VPS 的 Docker Compose 环境中，公网入口为 `https://api.102938.best`。当前访问链路已经经过 Cloudflare，源站 Web 端口只允许 Cloudflare 回源，应用容器端口仅绑定宿主机回环地址。sub2api 不是零接触数据的服务，它会处理完成订阅分配、鉴权、转发和审计所需的请求数据；当前安全目标是通过 HTTPS、Cloudflare、源站收口、鉴权和日志治理降低泄漏风险。


### 1. 当前部署位置

| 项目 | 当前状态 | 说明 |
|-|-|-|
| 部署目录 | `/opt/apps/sub2api` | VPS 上的 sub2api 项目目录，包含 Compose 配置、数据目录和备份文件。 |
| Compose 配置 | `/opt/apps/sub2api/docker-compose.yml` | 定义 sub2api、PostgreSQL、Redis 三个容器。 |
| 应用镜像 | `weishaw/sub2api:0.1.123` | 当前运行中的 sub2api 镜像版本。 |
| 应用容器 | healthy | `sub2api` 容器运行中，宿主机 `127.0.0.1:8081` 映射到容器内 `8080`。 |
| 数据组件 | healthy | `sub2api-postgres` 和 `sub2api-redis` 均在 Docker 内部网络运行，未对公网暴露数据库端口。 |
| 本地部署配置 | `~/.codex/skills/vps-deploy/config.json` | 记录 sub2api 的项目类型、域名和应用端口，未在文档中公开 VPS 地址或 SSH 信息。 |

### 2. 请求链路

1. 用户或 Codex 客户端访问 `https://api.102938.best`。
2. DNS 返回 Cloudflare 边缘地址；公网响应头可观察到 `server: cloudflare`、`cf-cache-status: DYNAMIC`、`cf-ray`。
3. Cloudflare 负责边缘 TLS、DDoS 缓解、WAF / Bot / Rate Limit 等边缘防护能力。
4. Cloudflare 回源到 VPS 的 OpenResty，OpenResty 监听 `80/443` 并使用 1Panel 管理的网站配置。
5. OpenResty 通过 `/opt/1panel/apps/openresty/openresty/www/sites/api.102938.best/proxy/root.conf` 代理到 `http://127.0.0.1:8081`。
6. Docker proxy 将宿主机回环端口 `8081` 转发到 `sub2api` 容器内 `8080`。
7. sub2api 根据用户、密钥、订阅分组和模型路由请求，访问内部 PostgreSQL / Redis，并按配置转发到上游模型服务。

```text
Client
  到 Cloudflare Edge
  到 VPS OpenResty 80/443
  到 127.0.0.1:8081
  到 Docker container sub2api:8080
  到 PostgreSQL / Redis / upstream model provider
```

### 3. 已确认的安全保护

| 保护点 | 状态 | 核实结果 |
|-|-|-|
| Cloudflare 接入 | 已确认 | `api.102938.best` 当前解析到 Cloudflare 边缘地址，HTTPS 响应头显示 Cloudflare。 |
| HTTPS 入口 | 已确认 | 公网入口使用 HTTPS；响应包含 HSTS、CSP、X-Frame-Options、X-Content-Type-Options、Referrer-Policy 等安全头。 |
| 源站证书 | 已确认 | 源站 OpenResty 配置了 `api.102938.best` 的 Let's Encrypt 证书，具备 Cloudflare Full strict 的源站证书条件。本次未通过 Cloudflare API 直接复核 SSL 模式。 |
| 源站 Web 端口收口 | 已确认 | UFW 已按 Cloudflare IPv4 / IPv6 回源网段放行 `80/443`；非 Cloudflare 直连源站测试超时，符合只允许 Cloudflare 回源的预期。 |
| 应用端口收口 | 已确认 | sub2api 发布端口为 `127.0.0.1:8081`，不是 `0.0.0.0` 公网监听。 |
| 注册入口 | 已确认 | `/api/v1/auth/register` 在 OpenResty 层返回 `403`，同时应用配置关闭注册。 |
| 接口鉴权 | 已确认 | 未携带凭据访问 `/api/v1/admin/users`、`/api/v1/auth/me`、`/v1/models` 返回 `401`。 |
| 数据库暴露面 | 已确认 | PostgreSQL 和 Redis 仅在 Docker 内部网络供 sub2api 使用，未对公网发布端口。 |

### 4. 数据处理与暴露边界


> **注意：**sub2api 作为中转服务会接触完成业务所需的数据，不能表述为“完全不接触敏感信息”或“绝对不会泄漏”。更准确的表述是：当前通过网络层、源站层、应用鉴权和运维规范降低泄漏概率。


| 位置 | 可能接触的数据 | 控制方式 |
|-|-|-|
| 客户端 | 订阅地址、API Key、请求内容、客户端 IP、User-Agent。 | 要求 HTTPS；密钥只通过私密渠道发放；避免在截图、群聊、公开文档中粘贴完整密钥。 |
| Cloudflare | 请求元数据、安全事件、边缘访问日志；根据产品配置可能包含路径和安全命中信息。 | 使用 Cloudflare 做边缘防护，但不把 Cloudflare 等同于应用层权限控制。 |
| OpenResty / 1Panel | 访问日志、错误日志、反代路径、来源 IP、状态码。 | 只允许 Cloudflare 回源；避免在日志中记录 Authorization、完整 Token 或完整请求体。 |
| sub2api 应用 | 用户、密钥编号、分组、模型、请求路径、用量、必要的转发请求体。 | 依赖登录鉴权、分组权限、上游账号路由和应用日志治理。 |
| 数据库 / Redis | 订阅分配、用户、密钥、用量、缓存和必要业务状态。 | 仅内部网络访问；控制备份文件、数据目录和数据库权限。 |
| 上游模型服务 | 被转发的模型请求内容、模型名、账号路由产生的必要元数据。 | 按账号和分组做最小权限分配；定期轮换上游凭据。 |

### 5. 已知风险与后续优化

- [ ] 通过 Cloudflare API 或控制台复核 SSL 模式是否已切到 `Full (strict)`；当前只能确认源站证书有效，不能在本次记录中替代 Cloudflare 控制台状态。

- [ ] 收口源站 TLS 协议，建议禁用 TLSv1 / TLSv1.1，仅保留 TLSv1.2 和 TLSv1.3。

- [ ] 梳理日志脱敏策略：避免完整请求体、Authorization、API Key、订阅链接、用户邮箱、上游凭据进入 OpenResty、应用和错误日志。

- [ ] 设置日志保留周期和访问权限，区分排障日志、审计日志和长期统计数据。

- [ ] 对登录、管理、订阅分配、批量操作接口配置 Cloudflare WAF / Rate Limit / 告警规则。

- [ ] 管理后台启用强密码、二次验证、最小管理员权限和操作审计；避免多人共用高权限账号。

- [ ] SSH、1Panel 或其他管理端口应单独做 IP 白名单、VPN 或堡垒机策略，Cloudflare Web 防护不能覆盖这些非 Web 管理入口。

- [ ] 定期轮换 sub2api 管理密钥、用户 API Key、Cloudflare API Token 和上游账号凭据。

### 6. 本次核实记录

| 检查项 | 结果 |
|-|-|
| 检查时间 | 2026-06-15 09:24，Asia/Shanghai。 |
| 容器状态 | `sub2api`、`sub2api-postgres`、`sub2api-redis` 均运行中且健康。 |
| 公网链路 | `https://api.102938.best/admin/subscriptions` 返回 `200` 页面响应，响应头显示 Cloudflare。 |
| 源站直连 | 从非 Cloudflare 来源直接访问源站 `80/443` 超时，符合源站 Web 端口只允许 Cloudflare 回源的预期。 |
| 接口鉴权 | 匿名访问管理和模型接口返回 `401`，匿名注册入口返回 `403`。 |

## 三、Claude Code / OpenCode 工具链

### 安装方式选择

| 工具 | 适合场景 | 注意事项 | 入口 |
|-|-|-|-|
| Claude Code | 标准 Claude Code 使用路径 | 可能需要稳定网络环境 | [安装文档](https://docs.bigmodel.cn/cn/coding-plan/tool/claude) |
| OpenCode | 不想依赖原版 Claude Code 时的平替 | 国产开源框架，适合快速上手 | [官网](https://opencode.ai/zh) |
| oh-my-opencode | 多模型协作，例如规划、执行、Review 分角色处理 | 功能更多，适合已有 OpenCode 使用经验的人 | [GitHub](https://github.com/code-yeongyu/oh-my-opencode) |

### 安装异常处理

![图片展示的是Claude Code安装异常处理时的提示信息。内容为“Welcome to Claude Code”后，出现“Unable to connect to Anthropic services”及“Failed to connect to api.anthropic.com: ERR_BAD_REQUEST”错误提示，还建议检查互联网连接和网络设置。最后提示Claude Code可能不在你的国家可用，并给出支持国家查询网址。该图片与文档中安装异常处理上下文](/assets/ai-development-imports/vibe-coding-guide-06.png)


> **处理方式：**如果安装或初始化卡住，先检查本地配置文件，再确认 onboarding 状态是否已写入。


在 `~/.claude.json` 中补齐 `hasCompletedOnboarding: true` 后再重试。

[参考说明](https://www.cnblogs.com/gordonMlxg/articles/19103691)

### 辅助工具

[cc-switch](https://github.com/farion1231/cc-switch)


> **用途：**集中管理 API key 与模型切换，适合多供应商、多席位共用的场景。


### Skills 生态

#### Skill 市场

| 站点 | 用途 | 链接 |
|-|-|-|
| skills.sh | Skill 市场与 find-skills 数据源 | [打开](https://skills.sh/) |
| skillsmp.com | 补充检索 Skill 资源 | [打开](https://skillsmp.com/) |


> 建议先安装 `find-skills`，后续可直接在控制台检索和安装常用 Skill。


#### 推荐 Skill


> **待补充：**这里后续只保留已验证好用的 Skill，建议按“名称 / 场景 / 安装方式 / 注意事项”补齐。


---

## 四、Codex 使用与配置


> **适用形态：**Codex 支持 CLI、GUI 和 IDE 插件。配置完成后记得刷新 shell 配置，否则 alias 不会立即生效。


### 购买入口

[Codex 购买地址](https://codexcn.com/)

### Shell 配置片段

```bash
code ~/.zshrc

alias ai='nvm use 18 && claude --dangerously-skip-permissions'
alias claude-yolo='claude --permission-mode dontAsk'
alias claude-auto='claude --permission-mode acceptEdits'

source ~/.zshrc
```

---

原文来源：[Vibe coding指南](https://cvte.feishu.cn/wiki/T3SmwGIkIioyH7kYqH8cBQmknth)

