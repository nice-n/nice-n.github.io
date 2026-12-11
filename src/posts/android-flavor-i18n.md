---
title: Android Flavor 客户语料动态加载
date: 2026-12-11
category: 学习记录
description: 根据 Android Native Bridge 返回的 Flavor 动态加载客户语料，涵盖参数解析、即时更新、缓存隔离、开发调试与降级策略。
keywords: [Android, Flavor, i18next, 国际化, Native Bridge, 缓存]
---

## 背景

Android 客户端访问 Web 白板时，会通过 Native Bridge 接口 `nGetPlatformInfo` 返回平台信息，其中 `flavor` 表示客户或产品渠道。

本次改造目标：

- 获取 Android 返回的 `flavor`。
- 根据 `flavor` 请求对应客户语料。
- 不依赖 `theme.tsx` 客户主题配置。
- 不同 Flavor 的语料缓存相互隔离。
- Flavor 获取失败时不影响原有默认语料。

## 整体流程

```text
i18n 刷新远程语料
    ↓
调用 androidBridge.initializePlatformInfo()
    ↓
Native 执行 nGetPlatformInfo
    ↓
读取 platformInfo.flavor
    ↓
去除首尾空格并校验格式
    ↓
生成语料名称 resourceName
    ↓
请求 /{locale}/{resourceName}
    ↓
按 resourceName + locale 缓存
    ↓
立即更新 i18next
```

例如 Native 返回：

```text
{
  "platform": "android",
  "nativeVersion": "1.0.0",
  "version": "v1",
  "flavor": "everestedla"
}
```

当前语言为日语时，请求地址为：

```text
${PUBLIC_I18N_RESOURCE_URL}/ja-JP/everestedla
```

## Flavor 解析

Flavor 解析逻辑位于 `src/config/i18nFlavor.ts`。

核心逻辑：

```text
const platformInfo = await androidBridge.initializePlatformInfo();
const flavor = (platformInfo?.flavor || '').trim();

return VALID_FLAVOR_PATTERN.test(flavor) ? flavor : 'default';
```

处理规则：

- 去除首尾空格。
- 保留原始大小写。
- 支持字母、数字、下划线和连字符。
- Flavor 缺失或格式非法时返回 `default`。
- 不固定写入 `everestedla`，语料名称由 Native 返回值动态决定。

| Native Flavor | 语料名称 |
| --- | --- |
| everestedla | everestedla |
| STK | STK |
| customer_a | customer_a |
| customer-a | customer-a |
| 空值或非法值 | default |

## 远程语料请求

语料请求逻辑位于 `src/i18n.ts`。

```text
const locale = getRemoteLocale(lang);
const resourceName = await resolveI18nResourceName();

const resp = await fetch(
  getI18nResourceUrl(locale, resourceName),
  requestInit,
);
```

地址生成规则：

`${baseUrl}/${getRemoteLocale(lang)}/${resourceName}`

示例：

```text
/ja-JP/everestedla
/en-US/everestedla
/zh-CN/default
```

Native Bridge 不存在、接口失败或超时时，最终使用默认语料：

```text
/{locale}/default
```

## 语料即时更新

远程语料请求成功后，通过 `addResourceBundle` 写入 i18next：

```text
this.i18n.addResourceBundle(
  localeKey,
  'translation',
  resource,
  true,
  true,
);
```

如果更新的是当前正在使用的语言，则重新触发语言切换：

```text
void this.i18n.changeLanguage(this.currentLanguage);
```

因此远程客户语料返回后，当前页面会立即更新，不需要手动刷新。中文语料更新时还会重新生成中文文案到 i18n Key 的反向映射。

## 缓存隔离

语料缓存逻辑位于 `src/base/storage/index.ts`。

原缓存 Key：

`i18nResource_{语言}`

新缓存 Key：

`i18nResource_{resourceName}_{语言}`

例如：

```text
i18nResource_everestedla_ja-JP
i18nResource_STK_ja-JP
i18nResource_default_ja-JP
```

这样可以避免不同 Flavor 使用相同语言时读取到其他客户的缓存语料。

默认语料保留旧缓存兼容：

```text
resourceName === 'default'
  ? this.localStorage.getSync(`i18nResource_${lang}`)
  : null
```

升级后，如果新的默认缓存不存在，仍可读取旧版本保存的默认语料。

## 开发调试支持

`src/runtime/env.ts` 增加了：

`PUBLIC_DEBUG_FLAVOR`

该变量只在非生产环境生效，可以跳过 Native 接口并模拟指定 Flavor。

目前本地调试文件已经删除，因此默认不会启用模拟逻辑。需要临时调试时，可以在被 Git 忽略的 `config/.env.local` 中配置：

`PUBLIC_DEBUG_FLAVOR=everestedla`

调试结束后删除该文件即可。

## 降级策略

以下情况统一使用 `default`：

- 当前环境不存在 Android Native Bridge。
- `nGetPlatformInfo` 调用失败。
- Native 两秒内没有返回平台信息。
- 返回结果没有 `flavor`。
- `flavor` 为空。
- `flavor` 包含不支持的字符。
- 本地没有配置调试 Flavor。

降级后的请求为：

\${PUBLIC_I18N_RESOURCE_URL}/{locale}/default

保证普通 Web、Electron 和旧版本 Android 客户端不受影响。

## 验证方式

Android 环境下打开页面，在浏览器 Network 面板搜索语料请求。

当 Native 返回：

`flavor = everestedla`

预期请求：

`/{当前语言}/everestedla`

同时可以在 Local Storage 中确认缓存 Key：

`i18nResource_everestedla_{当前语言}`

若 Native 未返回 Flavor，预期请求和缓存分别为：

```text
/{当前语言}/default
i18nResource_default_{当前语言}
```

