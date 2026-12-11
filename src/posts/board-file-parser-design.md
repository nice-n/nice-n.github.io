---
title: "board-file-parser 设计文档[详细版本]"
date: 2026-12-11
category: ENB 与跨端文件互通
description: "board-file-parser 的扩展字段机制、异构数据保留及详细架构设计。"
keywords: [ENB, 跨端, 文件互通]
---

### **目录**



1. \[背景与目标\](#一背景与目标)
2. \[现状分析\](#二现状分析)
3. \[整体架构设计\](#三整体架构设计)
4. \[部署场景架构\](#四部署场景架构)
5. \[文件格式处理流程\](#五文件格式处理流程)
6. \[数据结构设计\](#六数据结构设计)
7. \[board-parser 功能设计\](#七board-parser-功能设计)
8. \[board-transformer 功能设计\](#八board-transformer-功能设计)
9. \[扩展字段机制\](#九扩展字段机制)
10. \[使用示例\](#十使用示例)
11. \[实施策略\](#十一实施策略)

---



### **一、背景与目标**



#### **1.1 背景**



当前项目需要支持 **三种文件格式**：




```mermaid
graph LR
    subgraph ENB["ENB 格式"]
        E1["标准白板文件"]
        E2["严格定义"]
    end

    subgraph IWB["IWB 格式"]
        I1["交互式白板"]
        I2["需要协议转换"]
    end

    subgraph ENBX["ENBX 格式"]
        X1["完全独立格式"]
        X2["元素定义不同"]
    end

    ENB --> UNIFIED["统一输出: EnbBoardDocument"]
    IWB --> UNIFIED
    ENBX --> UNIFIED
```




**核心挑战**：



- IWB 和 ENBX 都有特有的元素类型和属性
- 需要在保持 ENB 格式严格性的同时，支持扩展字段
- 需要统一的转换层，让多个项目能复用转换逻辑

#### **1.2 目标**



**核心目标**：



1. ✅ 支持 ENB、IWB、ENBX 三种文件格式解析
2. ✅ 输出统一的 `EnbBoardDocument` 中间格式
3. ✅ 通过扩展字段保留原始格式的特有功能
4. ✅ board-transformer 只需要处理一种中间格式
5. ✅ 多项目共享转换逻辑

**设计原则**：



\- **统一中间格式**：所有格式都输出 \`EnbBoardDocument\`

\- **扩展字段规范**：使用 \`\_format_field\` 统一前缀

\- **信息不丢失**：原始格式的特有功能完整保留

\- **向后兼容**：ENB 标准字段严格不变



---



### **二、现状分析**



#### **2.1 三个项目的当前职责**



当前系统由三个核心项目组成，但职责边界模糊，导致代码重复和维护困难。


```mermaid
graph TB
    subgraph PROJECTS["当前项目结构"]
        direction TB
        P1["board-file-parser<br/>文件格式层"]
        P2["maxhub-work-framework<br/>容器层"]
        P3["win-note<br/>应用层"]
    end

    subgraph RESPONSIBILITY["实际职责"]
        direction TB
        R1["✅ ENB/IWB 文件解析<br/>✅ XML ↔ JSON 转换<br/>❌ 缺少业务转换逻辑"]
        R2["✅ Node/Electron 适配<br/>❌ 包含 IWB 转换逻辑<br/>❌ 与 board-parser 重叠"]
        R3["✅ UI 渲染 + 业务逻辑<br/>❌ 20+ Transformer 过于复杂<br/>❌ 与业务模型强耦合"]
    end

    P1 -.-> R1
    P2 -.-> R2
    P3 -.-> R3

    style PROJECTS fill:#e3f2fd
    style RESPONSIBILITY fill:#fff3e0
```




##### **2.1.1 项目职责对比表**



| 项目 | 应该负责的职责 | 当前实际职责 | 存在的问题 |
|-|-|-|-|
| **board-file-parser** | ✅ ENB/IWB 文件格式解析和生成  <br/>✅ XML ↔ JSON 转换  <br/>✅ 资源文件提取和写入  <br/>✅ 协议转换（IWB → ENB） | ✅ ENB 文件解析  <br/>✅ XML ↔ JSON 转换  <br/>❌ IWB 转换逻辑在 framework  <br/>❌ 缺乏统一的转换器抽象 | 功能不完整，IWB 职责分散 |
| **maxhub-work-framework** | ✅ Node/Electron 环境适配✅ 文件系统操作封装  <br/>✅ API 暴露给前端 | ✅ Node/Electron 适配  <br/>❌ 包含 IWB ElementParser/Converter  <br/>❌ 与 board-file-parser 职责重叠  <br/>❌ 业务逻辑与容器层耦合 | 职责越界，代码重复 |
| **win-note** | ✅ 画板业务逻辑（UI、交互、状态）  <br/>✅ 业务模型（ElementData/NotePageData）  <br/>✅ 使用 board-transformer 转换数据 | ✅ UI 渲染 + 业务逻辑  <br/>❌ 20+ Transformer 实现过于复杂  <br/>❌ Transformer 与业务模型强耦合  <br/>❌ 无法被其他项目复用 | 过于复杂，缺乏复用性 |

#### **2.2 核心问题识别**



##### **问题1：职责边界模糊**


```mermaid
graph LR
    subgraph IDEAL["理想的职责划分"]
        direction TB
        I1["board-file-parser<br/>文件格式 + 协议转换"]
        I2["framework<br/>环境适配"]
        I3["win-note<br/>业务逻辑"]
    end

    subgraph CURRENT["当前的实际情况"]
        direction TB
        C1["board-file-parser<br/>❌ 缺少协议转换"]
        C2["framework<br/>❌ 包含协议转换"]
        C3["win-note<br/>❌ 包含业务转换"]
    end

    IDEAL -->|"应该"| CURRENT
    CURRENT -->|"需要重构"| IDEAL

    style IDEAL fill:#c8e6c9
    style CURRENT fill:#ffcdd2
```




**详细说明**：

```text
board-file-parser 应该负责：
✅ ENB/IWB 文件格式的解析和生成
✅ XML ↔ JSON 的转换
✅ 资源文件的提取和写入
✅ IWB → ENB 的协议转换
❌ 当前缺少：业务元素转换逻辑

maxhub-work-framework 应该负责：
✅ Node/Electron 环境适配
✅ 文件系统操作封装
✅ API 暴露给前端
❌ 当前越界：IWB ElementParser/Converter 实现在这里

win-note 应该负责：
✅ 画板业务逻辑（UI、交互、状态管理）
✅ 业务模型（ElementData/NotePageData）
✅ 使用 board-transformer 进行数据转换
❌ 当前过重：20+ 个 Transformer 实现过于复杂
```



##### **问题2：代码重复**


```mermaid
graph TB
    subgraph DUPLICATION["代码重复问题"]
        direction TB
        DUP1["IWB 转换逻辑"]
        DUP2["协议转换实现"]
        DUP3["元素解析器"]
    end

    subgraph LOCATIONS["重复出现的位置"]
        direction TB
        L1["framework<br/>ElementParser/Converter"]
        L2["win-note<br/>部分转换逻辑"]
    end

    subgraph MISSING["应该存在但缺失"]
        direction TB
        M1["board-file-parser<br/>❌ 应该包含但缺失"]
    end

    DUP1 --> L1
    DUP2 --> L1
    DUP3 --> L1

    DUP1 -.->|"应该移至"| M1
    DUP2 -.->|"应该移至"| M1
    DUP3 -.->|"应该移至"| M1

    style DUPLICATION fill:#ffcdd2
    style LOCATIONS fill:#fff9c4
    style MISSING fill:#f8bbd0
```




**具体表现**：



- IWB 的 `ElementParser` 和 `Converter` 在 framework 中实现
- `board-file-parser` 应该包含这些逻辑，但实际缺失
- 导致不同项目对同一协议有不同的实现
- 维护成本高，bug 修复需要同步多个地方

##### **问题3：扩展性差**


```mermaid
graph LR
    subgraph CURRENT["当前扩展方式"]
        direction TB
        C1["新增元素类型"]
        C2["在 win-note 添加 Transformer"]
        C3["其他项目无法复用"]
    end

    subgraph DESIRED["期望的扩展方式"]
        direction TB
        D1["新增元素类型"]
        D2["在 board-transformer 注册"]
        D3["所有项目自动支持"]
    end

    CURRENT -->|"问题"| C3
    DESIRED -->|"优势"| D3

    style CURRENT fill:#ffcdd2
    style DESIRED fill:#c8e6c
```




**具体问题**：



- 新增元素类型需要在 `win-note` 中添加 Transformer
- 无法在不同项目间复用转换逻辑
- 缺乏统一的转换器注册机制
- 每个项目都要实现一遍相同的转换逻辑

##### **问题4：测试困难**


```mermaid
graph TB
    subgraph ISSUES["测试问题"]
        direction TB
        I1["转换逻辑分散"]
        I2["难以单元测试"]
        I3["难以集成测试"]
        I4["测试边界不清晰"]
    end

    subgraph CAUSES["原因"]
        direction TB
        C1["逻辑在多个项目"]
        C2["职责耦合严重"]
        C3["依赖关系复杂"]
    end

    CAUSES --> ISSUES

    style ISSUES fill:#ffcdd2
    style CAUSES fill:#fff9c4
```




**具体表现**：



- 转换逻辑分散在多个项目（framework、win-note）
- 难以进行单元测试和集成测试
- 缺乏清晰的测试边界
- 测试需要模拟多个项目的环境

#### **2.3 问题影响分析**


```mermaid
mindmap
    root((问题影响))
        开发效率
            代码重复
            维护成本高
            新功能开发慢
        代码质量
            职责不清
            耦合严重
            难以测试
        项目扩展
            无法复用
            重复造轮子
            技术债务积累
        团队协作
            职责边界模糊
            协作困难
            知识分散
```




#### **2.4 重构目标**


```mermaid
graph TB
    subgraph BEFORE["重构前"]
        direction TB
        B1["board-file-parser<br/>❌ 功能不完整"]
        B2["framework<br/>❌ 职责越界"]
        B3["win-note<br/>❌ 过于复杂"]
    end

    subgraph AFTER["重构后"]
        direction TB
        A1["board-file-parser<br/>✅ 文件格式 + 协议转换"]
        A2["board-transformer<br/>✅ 业务转换共享层"]
        A3["framework/win-note<br/>✅ 职责清晰"]
    end

    BEFORE -->|"重构"| AFTER

    style BEFORE fill:#ffcdd2
    style AFTER fill:#c8e6c9
```




**重构后的目标状态**：



1. **board-file-parser** - 完整的文件格式处理

- ✅ ENB 文件解析和生成
- ✅ IWB 文件解析和协议转换
- ✅ ENBX 文件解析和强制映射
- ✅ 统一的 `EnbBoardDocument` 输出

2. **board-transformer** - 共享的业务转换层

- ✅ 可复用的转换器
- ✅ 插件化架构
- ✅ 多项目共享

3. **framework/win-note** - 清晰的职责边界

- ✅ framework: 环境适配
- ✅ win-note: 业务逻辑和 UI
- ✅ 依赖 board-parser 和 board-transformer

---



### **三、整体架构设计**



#### **3.1 三层架构**


```mermaid
graph TB
    subgraph APP["应用层 (Application Layer)"]
        WIN["win-note<br/>UI渲染 + 业务逻辑"]
        WEB["web-whiteboard<br/>UI渲染 + 业务逻辑"]
        OTHER["其他项目..."]
    end

    subgraph TRANSFORMER["board-transformer (业务转换层)"]
        TRANSFORM_ENGINE["TransformerEngine"]
        STD_TRANSFORMER["标准转换器"]
        UNKNOWN_TRANSFORMER["unknown转换器"]
        EXT_HANDLER["扩展字段处理"]
    end

    subgraph PARSER["board-parser (文件解析层)"]
        UNIFIED_OUTPUT["统一输出<br/>EnbBoardDocument"]

        subgraph FORMATS["格式解析器"]
            ENB_P["ENB Parser"]
            IWB_P["IWB Parser<br/>含协议转换"]
            ENBX_P["ENBX Parser<br/>含强制映射"]
        end

        subgraph PLATFORM["平台适配"]
            WEB_A["WebAdapter"]
            NODE_A["NodeAdapter"]
        end
    end

    WIN -->|"调用 API"| TRANSFORM_ENGINE
    WEB -->|"调用 API"| TRANSFORM_ENGINE
    OTHER -->|"调用 API"| TRANSFORM_ENGINE

    TRANSFORM_ENGINE --> STD_TRANSFORMER
    TRANSFORM_ENGINE --> UNKNOWN_TRANSFORMER
    TRANSFORM_ENGINE --> EXT_HANDLER

    STD_TRANSFORMER -->|"依赖"| UNIFIED_OUTPUT
    UNKNOWN_TRANSFORMER -->|"依赖"| UNIFIED_OUTPUT
    EXT_HANDLER -->|"依赖"| UNIFIED_OUTPUT

    UNIFIED_OUTPUT --> ENB_P
    UNIFIED_OUTPUT --> IWB_P
    UNIFIED_OUTPUT --> ENBX_P

    ENB_P --> WEB_A
    ENB_P --> NODE_A
    IWB_P --> WEB_A
    IWB_P --> NODE_A
    ENBX_P --> WEB_A
    ENBX_P --> NODE_A

    style APP fill:#e1f5ff
    style TRANSFORMER fill:#fff4e1
    style PARSER fill:#e8f5e9
    style UNIFIED_OUTPUT fill:#ffeb3b
```




#### **3.2 模块依赖关系**


```mermaid
graph LR
    subgraph PROJECTS["应用项目"]
        WIN_NOTE["win-note"]
        WEB_WHITE["web-whiteboard"]
        FRAMEWORK["maxhub-work-framework"]
    end

    subgraph LIBS["核心库"]
        PARSER["@maxu/board-parser<br/>文件解析"]
        TRANSFORMER["@maxu/board-transformer<br/>业务转换"]
    end

    WIN_NOTE --> PARSER
    WIN_NOTE --> TRANSFORMER

    WEB_WHITE --> PARSER
    WEB_WHITE --> TRANSFORMER

    FRAMEWORK --> PARSER
    FRAMEWORK --> TRANSFORMER

    TRANSFORMER -->|"依赖"| PARSER

    style PROJECTS fill:#e3f2fd
    style LIBS fill:#f3e5f5
```




#### **3.3 核心类关系（UML）**


```mermaid
classDiagram
    class BoardParser {
        -enbProcessor: EnbFileProcessor
        -iwbProcessor: IwbFileProcessor
        -enbxProcessor: EnbxFileProcessor
        -formatDetector: FileFormatDetector
        +parseFile(file): Promise~EnbBoardDocument~
        -detectFileFormat(file): FileFormat
    }

    class FileFormatDetector {
        +detect(file): FileFormat
        -detectByExtension(name): FileFormat
        -detectByContent(data): FileFormat
    }

    class EnbFileProcessor {
        +generateDocumentData(zip): Promise~EnbBoardDocument~
    }

    class IwbFileProcessor {
        -converter: IwbToEnbConverter
        +generateDocumentData(zip): Promise~EnbBoardDocument~
    }

    class EnbxFileProcessor {
        -mapper: EnbxToEnbMapper
        +generateDocumentData(zip): Promise~EnbBoardDocument~
    }

    class IwbToEnbConverter {
        -elementConverters: Map
        +convert(iwbData): Promise~EnbBoardDocument~
        +registerConverter(type, converter)
    }

    class EnbxToEnbMapper {
        -typeMapping: Map
        +mapElement(enbxElement): ElementEnbData
        -createUnknownElement(enbxElement): ElementEnbData
    }

    BoardParser --> FileFormatDetector
    BoardParser --> EnbFileProcessor
    BoardParser --> IwbFileProcessor
    BoardParser --> EnbxFileProcessor

    IwbFileProcessor --> IwbToEnbConverter
    EnbxFileProcessor --> EnbxToEnbMapper
```




---



### **四、部署场景架构**



#### **4.1 纯浏览器场景**



##### **5.1.1 数据流序列图**


```mermaid
sequenceDiagram
    participant User as 👤 用户
    participant Browser as 🌐 浏览器
    participant App as 📱 Web应用<br/>(win-note/web-whiteboard)
    participant Parser as 📦 board-parser
    participant Transformer as 🔄 board-transformer
    participant CDN as ☁️ CDN服务器

    User->>Browser: 选择文件
    Browser->>App: File对象

    Note over App: 在渲染进程中直接处理<br/>无需IPC通信

    App->>Parser: parseFile(file)

    Parser->>Parser: 检测文件格式<br/>(扩展名/内容)

    alt ENB格式
        Parser->>Parser: ENB解析器
    else IWB格式
        Parser->>Parser: IWB解析器<br/>+ 协议转换
    else ENBX格式
        Parser->>Parser: ENBX解析器<br/>+ 强制映射
    end

    Parser-->>App: EnbBoardDocument

    App->>Transformer: toBusiness(enbDoc)
    Transformer-->>App: BusinessData

    Note over App: 渲染UI<br/>处理业务逻辑

    App->>CDN: 上传资源文件
    CDN-->>App: 返回URL

    App-->>Browser: 显示页面
```




##### **4.1.2 浏览器架构图**


```mermaid
graph TB
    subgraph BROWSER["浏览器进程"]
        subgraph MAIN["主线程"]
            UI["UI渲染"]
            STATE["状态管理"]
            LOGIC["业务逻辑"]
        end

        subgraph WORKER["Web Worker (可选)"]
            PARSER_W["board-parser<br/>大文件解析"]
        end
    end

    subgraph NETWORK["网络层"]
        CDN["CDN服务器"]
        API["后端API"]
    end

    UI <--> STATE
    UI <--> LOGIC
    STATE <--> LOGIC

    LOGIC -->|"文件解析"| PARSER_W
    LOGIC -->|"资源上传"| CDN
    LOGIC -->|"数据同步"| API

    PARSER_W -->|"返回"| LOGIC

    style BROWSER fill:#e3f2fd
    style NETWORK fill:#fff3e0
```




##### **4.1.3 Web 环境使用代码示例**

```TypeScript
import { BoardParser } from '@maxu/board-parser';
import { BoardTransformer } from '@maxu/board-transformer';

// 1. 创建解析器实例
const parser = new BoardParser({
  platform: 'web',
  uploadHandler: async (file) => {
    // 上传文件到 CDN
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    return data.url;
  },
});

// 2. 解析文件（自动识别格式）
async function handleFileUpload(file: File) {
  try {
    // 自动检测格式并解析
    const enbDoc = await parser.parseFile(file);

    console.log('解析成功:', enbDoc);
    return enbDoc;
  } catch (error) {
    console.error('解析失败:', error);
    throw error;
  }
}

// 3. 转换为业务数据
const transformer = new BoardTransformer();
const businessData = await transformer.toBusiness(enbDoc);

// 4. 渲染 UI
function renderDocument(data: BusinessData) {
  data.pages.forEach((page, index) => {
    console.log(`页面 ${index + 1}:`, page);
    // 渲染页面...
  });
}
```



#### **4.2 Electron 场景**



##### **5.2.1 数据流序列图**


```mermaid
sequenceDiagram
    participant User as 👤 用户
    participant Renderer as 🖥️ 渲染进程
    participant Main as ⚙️ 主进程
    participant Parser as 📦 board-parser
    participant Transformer as 🔄 board-transformer
    participant FS as 📁 文件系统

    User->>Renderer: 选择文件

    Note over Renderer: 文件导入时使用IPC

    Renderer->>Main: ipc.invoke('read-file', path)
    Main->>FS: 读取文件
    FS-->>Main: Buffer
    Main-->>Renderer: Buffer

    Note over Renderer: 解析在渲染进程完成<br/>无需再使用IPC

    Renderer->>Parser: parseFile(buffer)
    Parser-->>Renderer: EnbBoardDocument

    Renderer->>Transformer: toBusiness(enbDoc)
    Transformer-->>Renderer: BusinessData

    Note over Renderer: 数据转换和业务处理<br/>都在渲染进程完成

    Renderer-->>User: 显示内容
```




##### **5.2.2 Node 环境使用代码示例**



```TypeScript
import { BoardParser } from '@maxu/board-parser';
import { BoardTransformer } from '@maxu/board-transformer';
import fs from 'fs';

// 1. 创建解析器实例
const parser = new BoardParser({
  platform: 'node',
  readHandler: async (url) => {
    // 读取本地文件
    return fs.readFileSync(url);
  },
});

// 2. 解析文件
async function parseFile(filePath: string) {
  const buffer = fs.readFileSync(filePath);

  try {
    const doc = await parser.parseFile(buffer, filePath);
    console.log('解析成功:', doc);
    return doc;
  } catch (error) {
    console.error('解析失败:', error);
    throw error;
  }
}

// 3. 使用
const enbDoc = await parseFile('./presentation.enb');
const transformer = new BoardTransformer();
const businessData = await transformer.toBusiness(enbDoc);
```



#### **4.3 场景对比**


```mermaid
graph LR
    subgraph WEB["纯浏览器场景"]
        W1["直接使用<br/>board-parser"]
        W2["渲染进程处理"]
        W3["无需IPC"]
    end

    subgraph ELECTRON["Electron场景"]
        E1["文件读取用IPC"]
        E2["解析在渲染进程"]
        E3["转换在渲染进程"]
    end

    subgraph COMMON["共同点"]
        C1["统一API"]
        C2["相同数据结构"]
        C3["共享转换逻辑"]
    end

    WEB --> COMMON
    ELECTRON --> COMMON

    style WEB fill:#c8e6c9
    style ELECTRON fill:#ffccbc
    style COMMON fill:#b3e5fc
```




---



### **五、文件格式处理流程**



#### **5.1 ENB 格式处理**


```mermaid
flowchart TD
    START([输入: ENB文件]) --> LOAD[JSZip.loadAsync<br/>解析ZIP]
    LOAD --> READ[读取核心文件<br/>Document.xml<br/>Board.xml]
    READ --> PARSE_XML[XML → JSON<br/>xml2js解析]
    PARSE_XML --> PARSE_SLIDES[逐页解析<br/>Slides/Slide_N.xml]
    PARSE_SLIDES --> ASSEMBLE[组装EnbBoardDocument]
    ASSEMBLE --> OUTPUT([输出: EnbBoardDocument<br/>纯标准格式])

    style START fill:#e1f5fe
    style OUTPUT fill:#c8e6c9
```




##### **5.1.1 ENB 处理代码示例**



```TypeScript
class EnbFileProcessor {
  async parseFile(zipData: Buffer | File): Promise<EnbBoardDocument> {
    // 1. ZIP 解析
    const zip = await JSZip.loadAsync(zipData);

    // 2. 读取核心文件
    const documentXml = await zip.file('Document.xml').async('string');
    const boardXml = await zip.file('Board.xml').async('string');

    // 3. XML → JSON 转换
    const documentData = await this.parseXmlToJson(documentXml);
    const boardData = await this.parseXmlToJson(boardXml);

    // 4. 逐页解析
    const slides = [];
    for (let i = 0; i < boardData.data.slideCount; i++) {
      const slideXml = await zip.file(`Slides/Slide_${i}.xml`).async('string');
      const slideData = await this.parseXmlToJson(slideXml);
      slides.push(slideData);
    }

    // 5. 组装返回（纯标准格式，无扩展字段）
    return {
      documentVersion: documentData.data.documentVersion,
      sceneEnb: {
        type: 'scene',
        data: {
          slideCount: slides.length,
          slides,
        },
      },
      fileList: [],
    };
  }
}
```



#### **5.2 IWB 格式处理**


```mermaid
flowchart TD
    START([输入: IWB文件]) --> LOAD[JSZip.loadAsync<br/>解析ZIP]
    LOAD --> READ[读取content.xml]
    READ --> PARSE_XML[解析IWB XML结构]
    PARSE_XML --> CONVERT{协议转换<br/>IWB → ENB}

    CONVERT -->|页面| PAGE[转换页面数据<br/>width, height, background]
    CONVERT -->|元素| ELEMENT{元素类型}

    ELEMENT -->|svg:image| IMG[ImageConverter<br/>提取标准字段<br/>添加_iwb_扩展字段]
    ELEMENT -->|svg:rect| RECT[RectConverter]
    ELEMENT -->|svg:ellipse| ELLIPSE[EllipseConverter]
    ELEMENT -->|svg:textarea| TEXT[TextConverter]
    ELEMENT -->|svg:polyline| INK[InkConverter]

    IMG --> ASSEMBLE[组装EnbBoardDocument]
    RECT --> ASSEMBLE
    ELLIPSE --> ASSEMBLE
    TEXT --> ASSEMBLE
    INK --> ASSEMBLE
    PAGE --> ASSEMBLE

    ASSEMBLE --> OUTPUT([输出: EnbBoardDocument<br/>标准字段 + _iwb_扩展字段])

    style START fill:#e1f5fe
    style OUTPUT fill:#fff9c4
    style IMG fill:#c8e6c9
```




##### **5.2.1 IWB 图片转换器代码示例**



```TypeScript
class IwbImageConverter {
  convert(iwbElement: IwbElementData): ElementEnbData {
    const attrs = iwbElement.attributes;

    // 1. 提取标准 ENB 字段
    const result: ElementEnbData = {
      type: 'image',
      data: {
        id: this.generateId(),
        x: parseFloat(attrs.x) || 0,
        y: parseFloat(attrs.y) || 0,
        width: parseFloat(attrs.width),
        height: parseFloat(attrs.height),
        angle: 0,
        res_File: this.extractFileName(attrs.href),
        stretch: this.mapStretch(attrs['xlink:stretch']),
        isFlip: attrs['xlink:flip'] === 'true',
      },
    };

    // 2. 解析并保存 IWB 特有字段到扩展字段
    if (attrs.transform) {
      const transform = this.parseTransform(attrs.transform);

      // 更新角度
      if (transform.angle !== undefined) {
        result.data.angle = transform.angle;
      }

      // 保留原始 transform
      result.data._iwb_transform = attrs.transform;
      result.data._iwb_scaleX = transform.scaleX;
      result.data._iwb_scaleY = transform.scaleY;
    }

    // 保留 filter
    if (attrs.filter) {
      result.data._iwb_filter = attrs.filter;
    }

    // 保留 opacity
    if (attrs.opacity) {
      result.data._iwb_opacity = parseFloat(attrs.opacity);
    }

    return result;
  }
}
```



##### **5.2.2 IWB 输出示例**



```TypeScript
// IWB 文件解析后的输出结构
{
  documentVersion: "1.0.0.00",
  sceneEnb: {
    type: "scene",
    data: {
      slideCount: 1,
      slides: [{
        type: "page",
        data: {
          id: "page-001",
          width: 1920,
          height: 1080,
          elements: [{
            type: "image",
            data: {
              // 标准 ENB 字段
              id: "img-001",
              width: 400,
              height: 300,
              x: 100,
              y: 100,
              angle: 45,
              res_File: "image1.png",

              // IWB 扩展字段（统一前缀 _iwb_）
              _iwb_transform: "rotate(45)",
              _iwb_filter: "drop-shadow(2px 2px)",
              _iwb_opacity: 0.8
            }
          }]
        }
      }]
    }
  },
  fileList: ["image1.png"]
}
```



#### **5.3 ENBX 格式处理**


```mermaid
flowchart TD
    START([输入: ENBX文件]) --> LOAD[JSZip.loadAsync<br/>解析ZIP]
    LOAD --> READ[读取content.xml<br/>manifest.xml]
    READ --> PARSE_XML[解析ENBX XML结构]
    PARSE_XML --> MAP{强制映射<br/>ENBX → ENB}

    MAP -->|页面| PAGE[映射页面数据<br/>width, height, background]
    MAP -->|元素| ELEMENT{查询映射表}

    ELEMENT -->|可映射| MAPPED[使用映射类型<br/>card→rectangle<br/>button→rectangle]
    ELEMENT -->|不可映射| UNKNOWN[创建unknown类型<br/>完整保留原始数据]

    MAPPED --> EXT[添加_enbx_扩展字段<br/>_enbx_originalType<br/>_enbx_data]
    UNKNOWN --> PRESERVE[保留完整数据<br/>_enbx_type<br/>_enbx_data]

    EXT --> ASSEMBLE[组装EnbBoardDocument]
    PRESERVE --> ASSEMBLE
    PAGE --> ASSEMBLE

    ASSEMBLE --> OUTPUT([输出: EnbBoardDocument<br/>标准类型 + unknown类型<br/>+_enbx_扩展字段])

    style START fill:#e1f5fe
    style OUTPUT fill:#f8bbd0
    style UNKNOWN fill:#ffccbc
    style MAPPED fill:#c8e6c9
```




##### **9.3.1 ENBX 元素映射代码示例**



```TypeScript
class EnbxToEnbMapper {
  // 元素映射：ENBX → ENB
  async mapElementToEnb(enbxElement: any): Promise<ElementEnbData> {
    const enbxType = enbxElement.tagName;

    // 尝试映射到 ENB 类型
    const mappedType = this.getTypeMapping(enbxType);

    if (mappedType) {
      // 能映射：使用映射类型 + 扩展字段
      return this.convertMappedElement(enbxElement, mappedType);
    } else {
      // 不能映射：使用 unknown 类型 + 完整保留原始数据
      return this.createUnknownElement(enbxElement);
    }
  }

  // 能映射的元素转换
  private convertMappedElement(
    enbxElement: any,
    mappedType: string
  ): ElementEnbData {
    const attrs = enbxElement.attributes;

    return {
      type: mappedType,
      data: {
        // 标准 ENB 字段
        id: this.generateId(),
        x: parseFloat(attrs.x) || 0,
        y: parseFloat(attrs.y) || 0,
        width: parseFloat(attrs.width),
        height: parseFloat(attrs.height),
        angle: 0,

        // ENBX 扩展字段（统一前缀 _enbx_）
        _enbx_originalType: enbxElement.tagName,
        _enbx_data: this.extractEnbxFields(enbxElement),
      },
    };
  }

  // 不能映射的元素：创建 unknown 类型
  private createUnknownElement(enbxElement: any): ElementEnbData {
    const attrs = enbxElement.attributes;

    return {
      type: 'unknown',
      data: {
        // 最小化的标准字段（如果有的话）
        id: attrs.id || this.generateId(),
        x: parseFloat(attrs.x) || 0,
        y: parseFloat(attrs.y) || 0,
        width: parseFloat(attrs.width) || 100,
        height: parseFloat(attrs.height) || 100,

        // ENBX 原始数据完整保留
        _enbx_type: enbxElement.tagName,
        _enbx_data: {
          ...attrs,
          // ... 所有 ENBX 原始字段
        },
      },
    };
  }
}
```



##### **5.3.2 ENBX 输出示例**



```TypeScript
// ENBX 可映射元素输出示例
{
  type: "rectangle",  // ENBX 的 Card 映射为 Rectangle
  data: {
    // 标准 ENB 字段
    id: "card-001",
    x: 100,
    y: 100,
    width: 400,
    height: 300,
    angle: 0,

    // ENBX 扩展字段
    _enbx_originalType: "card",
    _enbx_data: {
      title: "Card Title",
      content: "Card Content",
      borderRadius: 8,
      shadow: "0 2px 8px rgba(0,0,0,0.1)"
    }
  }
}

// ENBX 不可映射元素输出示例
{
  type: "unknown",
  data: {
    // 最小化的标准字段
    id: "3dmodel-001",
    x: 100,
    y: 100,
    width: 400,
    height: 300,

    // ENBX 原始数据完整保留
    _enbx_type: "3DModel",
    _enbx_data: {
      modelUrl: "model.glb",
      scale: 1.5,
      rotation: { x: 0, y: 0, z: 0 },
      materials: ["metal", "wood"],
      autoPlay: true,
      interactions: {
        enableRotate: true,
        enableZoom: true
      }
    }
  }
}
```



#### **5.4 自动格式检测**



```text
flowchart TD
    START([输入文件]) --> HAS_EXT{有扩展名?}

    HAS_EXT -->|是| CHECK_EXT[检查扩展名<br/>.enb / .iwb / .enbx]
    CHECK_EXT --> KNOWN{已知格式?}

    HAS_EXT -->|否| CHECK_CONTENT
    KNOWN -->|是| RETURN[返回格式]

    KNOWN -->|否| CHECK_CONTENT[检查ZIP内容]
    CHECK_CONTENT --> TRY_IWB{有content.xml?<br/>IWB特征文件}

    TRY_IWB -->|是| IWB[格式: IWB]
    TRY_IWB -->|否| TRY_ENBX{有manifest.xml?<br/>ENBX特征文件}

    TRY_ENBX -->|是| ENBX[格式: ENBX]
    TRY_ENBX -->|否| ENB[默认: ENB]

    IWB --> RETURN
    ENBX --> RETURN
    ENB --> RETURN

    RETURN --> END([返回FileFormat])

    style START fill:#e1f5fe
    style END fill:#c8e6c9
    style IWB fill:#fff9c4
    style ENBX fill:#f8bbd0
    style ENB fill:#c8e6c9
```



##### **8.4.1 格式检测代码示例**



```TypeScript
class FileFormatDetector {
  private iwbDetector: IwbFileDetector;
  private enbxDetector: EnbxFileDetector;

  /**
   * 自动检测文件格式
   */
  async detect(file: Buffer | File, fileName?: string): Promise<FileFormat> {
    // 1. 先通过扩展名快速检测
    if (fileName) {
      const extResult = await this.detectByExtension(fileName);
      if (extResult !== FileFormat.UNKNOWN) {
        return extResult;
      }
    }

    // 2. 通过 ZIP 内容检测
    return this.detectByContent(file);
  }

  /**
   * 通过扩展名检测
   */
  private async detectByExtension(fileName: string): Promise<FileFormat> {
    const ext = fileName.toLowerCase();
    if (ext.endsWith('.enb')) return FileFormat.ENB;
    if (ext.endsWith('.iwb')) return FileFormat.IWB;
    if (ext.endsWith('.enbx')) return FileFormat.ENBX;
    return FileFormat.UNKNOWN;
  }

  /**
   * 通过内容检测
   */
  private async detectByContent(file: Buffer | File): Promise<FileFormat> {
    try {
      // 尝试 IWB
      const iwbResult = await this.iwbDetector.detectByContent(file);
      if (iwbResult === FileFormat.IWB) return FileFormat.IWB;

      // 尝试 ENBX
      const enbxResult = await this.enbxDetector.detectByContent(file);
      if (enbxResult === FileFormat.ENBX) return FileFormat.ENBX;

      // 默认认为是 ENB
      return FileFormat.ENB;
    } catch (error) {
      return FileFormat.UNKNOWN;
    }
  }
}
```



---



### **六、数据结构设计**



#### **6.1 EnbBoardDocument 结构图**



```text
graph TB
    DOC["EnbBoardDocument"]

    DOC --> VER["documentVersion:<br/>DocumentVersion"]
    DOC --> SCENE["sceneEnb:<br/>SceneEnbData"]
    DOC --> FILES["fileList:<br/>string[]"]

    SCENE --> STYPE["type: 'scene'"]
    SCENE --> SDATA["data"]

    SDATA --> SCOUNT["slideCount:<br/>number"]
    SDATA --> SLIDES["slides:<br/>PageEnbData[]"]

    SLIDES --> PAGE["PageEnbData"]
    PAGE --> PTYPE["type: 'page'"]
    PAGE --> PDATA["data"]

    PDATA --> ID["id: string"]
    PDATA --> DIM["width/height:<br/>number"]
    PDATA --> BG["backgroundType:<br/>backgroundColor"]
    PDATA --> ELEMS["elements:<br/>ElementEnbData[]"]

    ELEMS --> ELEM["ElementEnbData"]
    ELEM --> ETYPE["type: string<br/>或 'unknown'"]
    ELEM --> EDATA["data"]

    EDATA --> STD["标准ENB字段<br/>id, x, y, width<br/>height, angle"]
    EDATA --> EXT["扩展字段<br/>_iwb_* / _enbx_*"]

    style DOC fill:#e1f5fe
    style SCENE fill:#fff9c4
    style PAGE fill:#c8e6c9
    style ELEM fill:#f8bbd0
    style EXT fill:#ffccbc
```



#### **6.2 核心接口定义**



```TypeScript
/**
 * 统一的文档数据结构
 * 所有文件格式（ENB/IWB/ENBX）都输出此格式
 */
export interface EnbBoardDocument {
  documentVersion: DocumentVersion;
  sceneEnb: SceneEnbData;
  fileList: string[];
}

/**
 * 场景数据
 */
export interface SceneEnbData {
  type: 'scene';
  data: {
    slideCount: number;
    slides: PageEnbData[];
  };
}

/**
 * 页面数据
 */
export interface PageEnbData {
  type: 'page';
  data: {
    id: string;
    elementCount: number;
    width: number;
    height: number;

    // 背景信息
    backgroundType: BackgroundType;
    backgroundColor?: string;
    backgroundValue?: string;
    res_BackgroundImage?: string;

    // 页面元素
    elements: ElementEnbData[];

    // 可选：缩略图
    screenshot?: string;
  };
}

/**
 * 元素数据（支持扩展字段）
 */
export interface ElementEnbData {
  type: string;  // ENB 标准类型，或 "unknown"
  data: {
    // ========== 标准 ENB 字段 ==========
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    angle: number;

    // 类型特定字段
    // 例如：image 有 res_File, stretch
    //      text 有 text, fontSize

    // ========== 扩展字段 ==========
    // 所有扩展字段都使用下划线 + 格式前缀命名
    // IWB 特有：_iwb_*
    // ENBX 特有：_enbx_*

    // 索引签名（允许动态添加任意扩展字段）
    [key: string]: any;
  };
}
```



#### **6.3 扩展字段结构**


```mermaid
classDiagram
    class ElementData {
        +string id
        +number x
        +number y
        +number width
        +number height
        +number angle
        +类型特定字段...
    }

    class IwbExtensions {
        +string _iwb_transform
        +string _iwb_filter
        +number _iwb_opacity
        +string _iwb_clipPath
        +number _iwb_blur
        +number _iwb_scaleX
        +number _iwb_scaleY
    }

    class EnbxExtensions {
        +string _enbx_originalType
        +any _enbx_data
    }

    class UnknownExtensions {
        +string _enbx_type
        +any _enbx_data
        +string _iwb_type
        +any _iwb_data
    }

    ElementData <|-- IwbExtensions : IWB元素扩展
    ElementData <|-- EnbxExtensions : ENBX元素扩展
    ElementData <|-- UnknownExtensions : unknown元素
```




##### **9.3.1 扩展字段类型定义**



```TypeScript
/**
 * 扩展字段的命名规范
 */
export type ExtensionFieldPrefix = '_iwb_' | '_enbx_';

/**
 * IWB 扩展字段类型定义
 */
export interface IwbExtensions {
  _iwb_transform?: string;
  _iwb_filter?: string;
  _iwb_opacity?: number;
  _iwb_clipPath?: string;
  _iwb_blur?: number;
}

/**
 * ENBX 扩展字段类型定义
 */
export interface EnbxExtensions {
  _enbx_originalType?: string;  // 保留 ENBX 原始类型
  _enbx_data?: any;              // 保留 ENBX 原始数据
  _enbx_type?: string;           // ENBX 类型标识
}

/**
 * unknown 类型特殊字段
 */
export interface UnknownElementFields {
  _enbx_type?: string;
  _enbx_data?: any;
  _iwb_type?: string;
  _iwb_data?: any;
}
```



#### **6.4 三种格式的数据对比**


```mermaid
graph TB
    subgraph ENB_OUT["ENB 输出"]
        ENB_TYPE["type: 标准类型"]
        ENB_STD["标准字段"]
        ENB_EXT["无扩展字段"]
    end

    subgraph IWB_OUT["IWB 输出"]
        IWB_TYPE["type: 标准类型"]
        IWB_STD["映射后的标准字段"]
        IWB_EXT["_iwb_* 扩展字段"]
    end

    subgraph ENBX_MAPPED["ENBX 可映射输出"]
        ENBX_M_TYPE["type: 标准类型"]
        ENBX_M_STD["映射后的标准字段"]
        ENBX_M_EXT["_enbx_* 扩展字段"]
    end

    subgraph ENBX_UNKNOWN["ENBX 不可映射输出"]
        ENBX_U_TYPE["type: unknown"]
        ENBX_U_STD["最小标准字段"]
        ENBX_U_EXT["_enbx_data 完整数据"]
    end

    style ENB_OUT fill:#c8e6c9
    style IWB_OUT fill:#fff9c4
    style ENBX_MAPPED fill:#b3e5fc
    style ENBX_UNKNOWN fill:#f8bbd0
```




##### **8.4.1 三种格式对比表**



| 方面 | ENB | IWB | ENBX |
|-|-|-|-|
| **type** | 标准类型 | 标准类型 | 标准类型或 "unknown" |
| **标准字段** | 严格定义 | 映射后的标准字段 | 映射后的标准字段 |
| **扩展字段前缀** | 无 | `_iwb_` | `_enbx_` |
| **特有信息** | 无 | `_iwb_*` | `_enbx_*` 或 `_enbx_data` |

---



### **七、board-parser 功能设计**



#### **7.1 功能矩阵**


```mermaid
graph LR
    subgraph FORMATS["格式"]
        ENB["ENB"]
        IWB["IWB"]
        ENBX["ENBX"]
    end

    subgraph FUNCS["功能"]
        F1["ZIP解析"]
        F2["XML解析"]
        F3["资源提取"]
        F4["协议映射"]
        F5["扩展字段"]
    end

    ENB --> F1
    ENB --> F2
    ENB --> F3

    IWB --> F1
    IWB --> F2
    IWB --> F3
    IWB --> F4
    IWB --> F5

    ENBX --> F1
    ENBX --> F2
    ENBX --> F3
    ENBX --> F4
    ENBX --> F5

    style ENB fill:#c8e6c9
    style IWB fill:#fff9c4
    style ENBX fill:#f8bbd0
```




##### **7.1.1 功能对比表**

| 功能 | ENB | IWB | ENBX |
|-|-|-|-|
| **ZIP 解析** | ✅ | ✅ | ✅ |
| **XML 解析** | ✅ | ✅ | ✅ |
| **资源提取** | ✅ | ✅ | ✅ |
| **协议/映射** | 不需要 | ✅ IWB → ENB | ✅ ENBX → ENB |
| **扩展字段** | 无 | ✅ `_iwb_*` | ✅ `_enbx_*` |
| **输出格式** | EnbBoardDocument | EnbBoardDocument | EnbBoardDocument |

#### **7.2 IWB → ENB 元素映射**


```mermaid
graph LR
    subgraph IWB_TYPES["IWB 元素类型"]
        I1["svg:image"]
        I2["svg:rect"]
        I3["svg:ellipse"]
        I4["svg:polygon"]
        I5["svg:polyline"]
        I6["svg:line"]
        I7["svg:textarea"]
    end

    subgraph ENB_TYPES["ENB 元素类型"]
        E1["image"]
        E2["rectangle"]
        E3["ellipse"]
        E4["rectangle"]
        E5["ink"]
        E6["line"]
        E7["text"]
    end

    I1 ==>|"映射"| E1
    I2 ==>|"映射"| E2
    I3 ==>|"映射"| E3
    I4 ==>|"映射"| E4
    I5 ==>|"映射"| E5
    I6 ==>|"映射"| E6
    I7 ==>|"映射"| E7

    style IWB_TYPES fill:#fff9c4
    style ENB_TYPES fill:#c8e6c9
```




##### **7.2.1 IWB 元素映射表**



| IWB 标签 | ENB 类型 | 说明 |
|-|-|-|
| `svg:image` | `image` | 图片 |
| `svg:ellipse` | `ellipse` | 椭圆 |
| `svg:rect` | `rectangle` | 矩形 |
| `svg:polygon` | `rectangle` | 多边形（映射为矩形） |
| `svg:polyline` | `ink` | 笔迹 |
| `svg:line` | `line` | 线条 |
| `svg:textarea` | `text` | 文本 |



#### **7.3 ENBX → ENB 元素映射**


```mermaid
graph TB
    subgraph ENBX_TYPES["ENBX 元素类型"]
        direction TB
        MAPPED["可映射类型"]
        UNMAPPED["不可映射类型"]

        MAPPED --> M1["card"]
        MAPPED --> M2["button"]
        MAPPED --> M3["video"]
        MAPPED --> M4["audio"]

        UNMAPPED --> U1["3dmodel"]
        UNMAPPED --> U2["chart"]
        UNMAPPED --> U3["graph"]
    end

    subgraph ENB_TYPES["ENB 元素类型"]
        direction TB
        STANDARD["标准类型"]
        UNKNOWN["unknown"]

        STANDARD --> S1["rectangle"]
        STANDARD --> S2["video"]
        STANDARD --> S3["audio"]
    end

    M1 ==>|"映射"| S1
    M2 ==>|"映射"| S1
    M3 ==>|"映射"| S2
    M4 ==>|"映射"| S3

    U1 ==>|"unknown"| UNKNOWN
    U2 ==>|"unknown"| UNKNOWN
    U3 ==>|"unknown"| UNKNOWN

    style ENBX_TYPES fill:#f8bbd0
    style ENB_TYPES fill:#c8e6c9
    style MAPPED fill:#b3e5fc
    style UNMAPPED fill:#ffccbc
```




##### **9.3.1 ENBX 元素映射表**



| ENBX 类型 | ENB 类型 | 说明 |
|-|-|-|
| `card` | `rectangle` | 卡片 → 矩形 |
| `button` | `rectangle` | 按钮 → 矩形 |
| `video` | `video` | 视频 |
| `audio` | `audio` | 音频 |
| `3dmodel` | `unknown` | 3D 模型（无法映射） |
| `chart` | `unknown` | 图表（无法映射） |



#### **7.4 BoardParser API**


```mermaid
classDiagram
    class BoardParser {
        <<统一入口>>
        +BoardParser(options)
        +parseFile(file, fileName?) Promise~EnbBoardDocument~
        +parseEnbFile(file) Promise~EnbBoardDocument~
        +parseIwbFile(file) Promise~EnbBoardDocument~
        +parseEnbxFile(file) Promise~EnbBoardDocument~
    }

    class BoardParserOptions {
        +platform: 'web' | 'node'
        +uploadHandler?: Function
        +readHandler?: Function
        +preserveExtensions?: boolean
    }

    class EnbBoardDocument {
        +documentVersion: DocumentVersion
        +sceneEnb: SceneEnbData
        +fileList: string[]
    }

    BoardParser --> BoardParserOptions : 使用
    BoardParser --> EnbBoardDocument : 返回
```




##### **8.4.1 BoardParser 实现代码**



```TypeScript
/**
 * board-parser 统一入口
 */
export class BoardParser {
  private enbParser: EnbFileProcessor;
  private iwbParser: IwbFileProcessor;
  private enbxParser: EnbxFileProcessor;
  private formatDetector: FileFormatDetector;

  constructor(options: BoardParserOptions) {
    // 根据平台创建适配器
    this.enbParser = new EnbFileProcessor(options);
    this.iwbParser = new IwbFileProcessor(options);
    this.enbxParser = new EnbxFileProcessor(options);
    this.formatDetector = new FileFormatDetector();
  }

  /**
   * 自动识别文件格式并解析
   */
  async parseFile(file: File | Buffer, fileName?: string): Promise<EnbBoardDocument> {
    // 1. 检测文件格式
    const format = await this.formatDetector.detect(file, fileName);

    // 2. 选择对应的解析器
    switch (format) {
      case FileFormat.ENB:
        return this.enbParser.generateDocumentData(file);
      case FileFormat.IWB:
        return this.iwbParser.generateDocumentData(file);
      case FileFormat.ENBX:
        return this.enbxParser.generateDocumentData(file);
      default:
        throw new Error(`Unsupported file format: ${format}`);
    }
  }

  /**
   * 仅解析 ENB 格式
   */
  async parseEnbFile(file: File | Buffer): Promise<EnbBoardDocument> {
    return this.enbParser.generateDocumentData(file);
  }

  /**
   * 仅解析 IWB 格式
   */
  async parseIwbFile(file: File | Buffer): Promise<EnbBoardDocument> {
    return this.iwbParser.generateDocumentData(file);
  }

  /**
   * 仅解析 ENBX 格式
   */
  async parseEnbxFile(file: File | Buffer): Promise<EnbBoardDocument> {
    return this.enbxParser.generateDocumentData(file);
  }
}
```



---

### **八、board-transformer 功能设计**



#### **8.1 TransformerEngine 架构**


```mermaid
graph TB
    subgraph ENGINE["TransformerEngine"]
        REGISTRY["TransformerRegistry<br/>转换器注册表"]

        subgraph BUILTIN["内置转换器"]
            T1["ImageTransformer"]
            T2["TextTransformer"]
            T3["RectTransformer"]
            T4["UnknownTransformer"]
        end

        subgraph CUSTOM["自定义转换器"]
            C1["用户转换器1"]
            C2["用户转换器2"]
        end

        subgraph PLUGINS["插件系统"]
            P1["插件1"]
            P2["插件2"]
        end
    end

    ENGINE -->|"调用"| REGISTRY
    REGISTRY -->|"管理"| BUILTIN
    REGISTRY -->|"管理"| CUSTOM
    REGISTRY -->|"加载"| PLUGINS

    style ENGINE fill:#e1f5fe
    style REGISTRY fill:#fff9c4
    style BUILTIN fill:#c8e6c9
    style CUSTOM fill:#ffccbc
```




#### **8.2 数据转换流程**


```mermaid
sequenceDiagram
    participant App as 应用层
    participant Transformer as BoardTransformer
    participant Engine as TransformerEngine
    participant T as 转换器
    participant E as 扩展字段处理器

    App->>Transformer: toBusiness(enbDoc)
    Transformer->>Engine: decodeScene(sceneEnb)

    Engine->>Engine: 遍历页面
    Engine->>Engine: 遍历元素

    Engine->>T: 查找匹配的转换器

    alt 标准类型
        T->>T: decodeEnb()<br/>提取标准字段
        T->>E: 处理扩展字段
        E-->>T: 返回处理后的数据
    else unknown类型
        T->>T: decodeEnb()<br/>保留原始数据
        T->>E: 提取_enbx_data
        E-->>T: 返回原始数据
    end

    T-->>Engine: 返回业务元素
    Engine-->>Transformer: 返回BusinessData
    Transformer-->>App: 返回BusinessData
```




#### **8.3 标准转换器实现**


```mermaid
classDiagram
    class BaseTransformer {
        <<抽象基类>>
        #name: string
        #match: string | Function
        +decodeEnb(enbData, context) any
        +encodeEnb(element, context) any
    }

    class ImageTransformer {
        +decodeEnb(enbData, context) any
        +encodeEnb(element, context) any
    }

    class UnknownTransformer {
        +decodeEnb(enbData, context) any
        +encodeEnb(element, context) any
    }

    BaseTransformer <|-- ImageTransformer : 继承
    BaseTransformer <|-- UnknownTransformer : 继承
```




##### **9.3.1 图片转换器代码示例**



```TypeScript
/**
 * 图片转换器（处理所有格式）
 */
class ImageTransformer extends BaseTransformer {
  readonly name = 'image';
  readonly match = 'image';

  decodeEnb(enbData: any, context: ITransformContext) {
    const base = this.extractCommonFields(enbData);

    return {
      ...base,
      type: 'image',
      data: {
        url: this.handleResourcePath(enbData.res_File, context),
        fileId: enbData.res_File,
        stretch: enbData.stretch || 'fill',
        isFlip: enbData.isFlip || false,

        // ✅ 处理扩展字段（无论来自 IWB 还是 ENBX）
        filter: this.parseFilter(enbData._iwb_filter || enbData._enbx_filter),
        opacity: this.handleOpacity(
          enbData._iwb_opacity || enbData._enbx_opacity
        ),

        // 处理 ENBX 特有字段
        originalType: enbData._enbx_originalType,
        cardFields: enbData._enbx_cardFields,
      },
    };
  }

  encodeEnb(element: any, context: ITransformContext) {
    const base = this.buildCommonFields(element);

    const result = {
      ...base,
      res_File: context.resourceHandler.getFileId(element.data.url),
      stretch: element.data.stretch,
      isFlip: element.data.isFlip,
      angle: element.data.angle || 0,
    };

    // 恢复扩展字段
    if (element.data._iwb_filter) {
      result._iwb_filter = element.data._iwb_filter;
    }
    if (element.data._enbx_filter) {
      result._enbx_filter = element.data._enbx_filter;
    }

    return result;
  }
}
```



#### **8.4 unknown 类型转换器**


```mermaid
flowchart TD
    START([输入: unknown元素]) --> EXTRACT[提取原始数据]
    EXTRACT --> DETECT{检测原始格式}

    DETECT -->|有_enbx_type| ENBX_FMT[格式: ENBX]
    DETECT -->|有_iwb_type| IWB_FMT[格式: IWB]
    DETECT -->|其他| UNKNOWN_FMT[格式: 未知]

    ENBX_FMT --> BUILD1[构建业务对象]
    IWB_FMT --> BUILD2[构建业务对象]
    UNKNOWN_FMT --> BUILD3[构建业务对象]

    BUILD1 --> OUTPUT([输出: 业务对象])
    BUILD2 --> OUTPUT
    BUILD3 --> OUTPUT

    style START fill:#e1f5fe
    style OUTPUT fill:#c8e6c9
    style ENBX_FMT fill:#f8bbd0
    style IWB_FMT fill:#fff9c4
```




##### **8.4.1 unknown 转换器代码示例**



```TypeScript
/**
 * unknown 类型转换器
 */
class UnknownTransformer extends BaseTransformer {
  readonly name = 'unknown';
  readonly match = (data: any) => data.type === 'unknown';

  decodeEnb(enbData: any, context: ITransformContext) {
    // 保留原始数据，交给应用层处理
    return {
      type: 'unknown',
      data: {
        id: enbData.data.id,
        x: enbData.data.x,
        y: enbData.data.y,
        width: enbData.data.width,
        height: enbData.data.height,

        // 原始格式信息
        originalFormat: this.detectOriginalFormat(enbData),
        originalType: enbData.data._enbx_type || enbData.data._iwb_type,
        rawData: enbData.data._enbx_data || enbData.data._iwb_data,
      },
    };
  }

  encodeEnb(element: any, context: ITransformContext) {
    // unknown 类型不支持导出（或按需实现）
    throw new Error('unknown type cannot be exported');
  }

  private detectOriginalFormat(enbData: any): 'iwb' | 'enbx' | 'unknown' {
    if (enbData.data._enbx_type) return 'enbx';
    if (enbData.data._iwb_type) return 'iwb';
    return 'unknown';
  }
}
```



---



### **九、扩展字段机制**



#### **9.1 扩展字段命名规范**


```mermaid
graph TB
    subgraph PREFIX["前缀规范"]
        IWB_PRE["_iwb_"]
        ENBX_PRE["_enbx_"]
    end

    subgraph IWB_FIELDS["IWB 扩展字段示例"]
        I1["_iwb_transform"]
        I2["_iwb_filter"]
        I3["_iwb_opacity"]
        I4["_iwb_clipPath"]
        I5["_iwb_scaleX/Y"]
    end

    subgraph ENBX_FIELDS["ENBX 扩展字段示例"]
        E1["_enbx_originalType"]
        E2["_enbx_data"]
        E3["_enbx_type"]
    end

    IWB_PRE -.-> I1
    IWB_PRE -.-> I2
    IWB_PRE -.-> I3
    IWB_PRE -.-> I4
    IWB_PRE -.-> I5

    ENBX_PRE -.-> E1
    ENBX_PRE -.-> E2
    ENBX_PRE -.-> E3

    style PREFIX fill:#e1f5fe
    style IWB_FIELDS fill:#fff9c4
    style ENBX_FIELDS fill:#f8bbd0
```




#### **9.2 扩展字段工具类**


```mermaid
classDiagram
    class ExtensionFieldsUtil {
        <<工具类>>
        +isExtensionField(fieldName) boolean
        +getExtensionPrefix(fieldName) ExtensionFieldPrefix
        +extractExtensionFields(data) Record
        +removeExtensionFields(data) Record
        +mergeExtensionFields(data, ext) Record
    }

    class ExtensionFieldPrefix {
        <<enumeration>>
        _iwb_
        _enbx_
    }

    ExtensionFieldsUtil ..> ExtensionFieldPrefix : 使用
```




##### **8.2.1 扩展字段工具类代码**



```TypeScript
/**
 * 扩展字段工具类
 */
export class ExtensionFieldsUtil {
  /**
   * 所有支持的扩展字段前缀
   */
  private static readonly EXTENSION_PREFIXES: ExtensionFieldPrefix[] = ['_iwb_', '_enbx_'];

  /**
   * 检查是否为扩展字段
   */
  static isExtensionField(fieldName: string): boolean {
    return this.EXTENSION_PREFIXES.some(prefix => fieldName.startsWith(prefix));
  }

  /**
   * 获取扩展字段的前缀
   */
  static getExtensionPrefix(fieldName: string): ExtensionFieldPrefix | null {
    for (const prefix of this.EXTENSION_PREFIXES) {
      if (fieldName.startsWith(prefix)) {
        return prefix;
      }
    }
    return null;
  }

  /**
   * 从数据对象中提取所有扩展字段
   */
  static extractExtensionFields<T extends Record<string, any>>(
    data: T
  ): Record<string, any> {
    const result: Record<string, any> = {};

    for (const [key, value] of Object.entries(data)) {
      if (this.isExtensionField(key)) {
        result[key] = value;
      }
    }

    return result;
  }

  /**
   * 从数据对象中移除所有扩展字段
   */
  static removeExtensionFields<T extends Record<string, any>>(data: T): Record<string, any> {
    const result: Record<string, any> = {};

    for (const [key, value] of Object.entries(data)) {
      if (!this.isExtensionField(key)) {
        result[key] = value;
      }
    }

    return result;
  }
}
```



#### **9.3 扩展字段处理流程**


```mermaid
stateDiagram-v2
    [*] --> 解析器解析文件

    解析器解析文件 --> ENB格式: ENB
    解析器解析文件 --> IWB格式: IWB
    解析器解析文件 --> ENBX格式: ENBX

    ENB格式 --> 标准输出: 无扩展字段
    IWB格式 --> 提取IWB字段: 添加_iwb_前缀
    ENBX格式 --> 元素映射: 类型判断

    元素映射 --> 可映射: 添加_enbx_前缀
    元素映射 --> 不可映射: unknown+_enbx_data

    提取IWB字段 --> IWB输出
    可映射 --> ENBX输出
    不可映射 --> Unknown输出

    IWB输出 --> Transformer
    ENBX输出 --> Transformer
    Unknown输出 --> Transformer
    标准输出 --> Transformer

    Transformer --> 业务转换: 处理扩展字段
    业务转换 --> [*]
```




##### **9.3.1 扩展字段处理代码示例**



```TypeScript
// 使用示例
import { ExtensionFieldsUtil } from '@maxu/board-parser';

// 1. 检查是否为扩展字段
const isExt = ExtensionFieldsUtil.isExtensionField('_iwb_filter'); // true
const prefix = ExtensionFieldsUtil.getExtensionPrefix('_enbx_data'); // '_enbx_'

// 2. 提取扩展字段
const data = {
  id: 'img-001',
  width: 400,
  _iwb_filter: 'blur(5px)',
  _enbx_data: { title: 'Card' },
};

const extensions = ExtensionFieldsUtil.extractExtensionFields(data);
// { _iwb_filter: 'blur(5px)', _enbx_data: { title: 'Card' } }

// 3. 移除扩展字段
const clean = ExtensionFieldsUtil.removeExtensionFields(data);
// { id: 'img-001', width: 400 }
```



---



### **十、使用示例**



#### **10.1 Web 环境完整使用流程**


```mermaid
sequenceDiagram
    participant User as 用户
    participant Code as 应用代码
    participant Parser as BoardParser
    participant Transformer as BoardTransformer
    participant UI as UI组件

    User->>Code: 选择文件
    Code->>Parser: new BoardParser({platform: 'web'})
    Code->>Parser: parseFile(file)

    Parser->>Parser: 自动检测格式
    alt .enb
        Parser->>Parser: ENB解析
    else .iwb
        Parser->>Parser: IWB解析+转换
    else .enbx
        Parser->>Parser: ENBX解析+映射
    end

    Parser-->>Code: EnbBoardDocument

    Code->>Transformer: new BoardTransformer()
    Code->>Transformer: toBusiness(enbDoc)

    Transformer-->>Code: BusinessData

    Code->>UI: 渲染页面

    alt 有unknown元素
        UI->>UI: 自定义渲染
    end

    UI-->>User: 显示内容
```




##### **11.1.1 Web 环境完整代码**



```TypeScript
import { BoardParser } from '@maxu/board-parser';
import { BoardTransformer } from '@maxu/board-transformer';

// 1. 创建解析器
const parser = new BoardParser({
  platform: 'web',
  uploadHandler: async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    return data.url;
  },
});

// 2. 处理文件上传
async function handleFileUpload(file: File) {
  try {
    // 自动识别格式并解析
    const enbDoc = await parser.parseFile(file);

    // 转换为业务数据
    const transformer = new BoardTransformer();
    const businessData = await transformer.toBusiness(enbDoc);

    // 渲染
    renderDocument(businessData);

    return businessData;
  } catch (error) {
    console.error('处理失败:', error);
    throw error;
  }
}

// 3. 渲染文档
function renderDocument(data: BusinessData) {
  data.pages.forEach((page, pageIndex) => {
    console.log(`页面 ${pageIndex + 1}:`);

    page.elements.forEach((element, elemIndex) => {
      if (element.type === 'unknown') {
        // 处理 unknown 类型
        renderUnknownElement(element);
      } else {
        // 标准渲染
        renderElement(element);
      }
    });
  });
}

// 4. 渲染 unknown 元素
function renderUnknownElement(element: any) {
  const { originalFormat, originalType, rawData } = element.data;

  console.log(`Unknown element: ${originalFormat} - ${originalType}`);

  // 根据 ENBX 类型自定义渲染
  if (originalFormat === 'enbx' && originalType === '3DModel') {
    render3DModel(rawData);
  } else if (originalFormat === 'enbx' && originalType === 'chart') {
    renderChart(rawData);
  } else {
    // 通用占位符
    renderPlaceholder(originalType, rawData);
  }
}

// 5. 渲染 3D 模型
function render3DModel(data: any) {
  // 使用 Three.js 渲染
  const { modelUrl, scale, rotation } = data;
  console.log('渲染 3D 模型:', modelUrl);
}

// 6. 渲染图表
function renderChart(data: any) {
  // 使用 ECharts 渲染
  const { chartType, chartData, options } = data;
  console.log('渲染图表:', chartType);
}
```



#### **10.2 处理 unknown 类型**


```mermaid
flowchart TD
    START([获取元素列表]) --> FILTER{筛选元素}

    FILTER -->|标准元素| RENDER_STD[标准渲染流程]
    FILTER -->|unknown元素| CHECK_TYPE{检查类型}

    CHECK_TYPE -->|_enbx_type == 3dmodel| RENDER_3D["渲染3D模型<br/>使用Three.js"]
    CHECK_TYPE -->|_enbx_type == chart| RENDER_CHART["渲染图表<br/>使用ECharts"]
    CHECK_TYPE -->|其他| RENDER_FALLBACK["通用占位符<br/>显示类型信息"]

    RENDER_STD --> SHOW[显示]
    RENDER_3D --> SHOW
    RENDER_CHART --> SHOW
    RENDER_FALLBACK --> SHOW

    SHOW --> END([完成])

    style START fill:#e1f5fe
    style END fill:#c8e6c9
    style RENDER_3D fill:#fff9c4
    style RENDER_CHART fill:#fff9c4
```




##### **11.2.1 unknown 处理代码示例**



```TypeScript
/**
 * 处理 unknown 类型元素
 */
function handleUnknownElements(elements: ElementData[]) {
  const unknownElements = elements.filter(el => el.type === 'unknown');

  unknownElements.forEach(element => {
    const { originalFormat, originalType, rawData } = element.data;

    switch (originalFormat) {
      case 'enbx':
        handleEnbxUnknown(originalType, rawData);
        break;

      case 'iwb':
        handleIwbUnknown(originalType, rawData);
        break;

      default:
        console.warn('Unknown format:', originalFormat);
    }
  });
}

/**
 * 处理 ENBX unknown 元素
 */
function handleEnbxUnknown(type: string, data: any) {
  switch (type) {
    case '3DModel':
      render3DModel(data);
      break;

    case 'chart':
      renderChart(data);
      break;

    case 'graph':
      renderGraph(data);
      break;

    default:
      renderPlaceholder(type, data);
  }
}

/**
 * 渲染 3D 模型
 */
function render3DModel(data: any) {
  const { modelUrl, scale = 1, rotation = { x: 0, y: 0, z: 0 } } = data;

  // 使用 Three.js 渲染
  const loader = new THREE.GLTFLoader();
  loader.load(modelUrl, (gltf) => {
    const model = gltf.scene;

    // 应用变换
    model.scale.set(scale, scale, scale);
    model.rotation.x = rotation.x;
    model.rotation.y = rotation.y;
    model.rotation.z = rotation.z;

    // 添加到场景
    scene.add(model);
  });
}

/**
 * 渲染图表
 */
function renderChart(data: any) {
  const { chartType, chartData, options = {} } = data;

  // 使用 ECharts 渲染
  const chart = echarts.init(container);

  chart.setOption({
    type: chartType,
    data: chartData,
    ...options,
  });
}

/**
 * 渲染通用占位符
 */
function renderPlaceholder(type: string, data: any) {
  return (
    <div className="unknown-element-placeholder">
      <div className="type-info">Unknown Type: {type}</div>
      <pre className="raw-data">{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
}
```

---

原文来源：[board-file-parser 设计文档\[详细版本\]](https://cvte.feishu.cn/wiki/KrghwghaWi0MgMkYxhccgoePnAe)

