---
title: "AI生成模板代码"
date: 2026-12-11
category: AI 辅助研发
description: "通过 AI Agent 创建常用组件及重复模板代码。"
keywords: [AI, 研发, 实践]
---

## 目标

常用重复性的代码和文件创建可以通过ai agent来实现

## 使用

### 创建新的画板元素

快速生成画板元素所需的视图组件、数据模型、元素创建工具、工具栏业务类、配置文件等的模板文件。  Agent prompt实例：


> 创建新的编辑器元素，名称为倒计时，功能暂时为空


Cursor rule规则文件：.cursor/rules/editor/create-editor-element.mdc



### 创建新的业务模块

快速生成modules模块的data、Server、module文件。  Agent prompt实例：


> 创建一个新的业务模块，名称为Theme，功能暂时为空


Cursor rule规则文件：.cursor/rules/modules/create-modules.mdc



### 创建新的React 视图组件模板

快速生成通用的react组件模板文件，建议使用prompt：


> 在目录下，创建新的react组件，名称为Footer


Cursor rule规则文件：.cursor/rules/components/create-react-ui-component.mdc

---

原文来源：[AI生成模板代码](https://cvte.feishu.cn/wiki/DG7Jw9vhdihJGXkxlwfcAyZRnbh)

