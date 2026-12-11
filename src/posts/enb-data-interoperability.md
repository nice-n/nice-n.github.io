---
title: "数据互通模块设计"
date: 2026-12-11
category: ENB 与跨端文件互通
description: "格式解析、业务转换与宿主适配的职责划分和数据互通设计。"
keywords: [ENB, 跨端, 文件互通]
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

<table><colgroup><col/><col/><col/><col/></colgroup><tbody><tr><td>项目</td><td>应该负责的职责</td><td>当前实际职责</td><td>存在的问题</td></tr><tr><td><b>board-file-parser</b></td><td>✅ ENB/IWB 文件格式解析和生成<br/>✅ XML ↔ JSON 转换<br/>✅ 资源文件提取和写入<br/>✅ 协议转换（IWB → ENB）<br/>❌ 当前缺少：业务元素转换逻辑</td><td>✅ ENB 文件解析<br/>✅ XML ↔ JSON 转换<br/>❌ IWB 转换逻辑在 framework<br/>❌ 缺乏统一的转换器抽象</td><td rowspan="3"><h4><b>问题1：职责边界模糊</b></h4><h4><b>问题2：代码重复</b></h4><ul><li>IWB 的 <code>ElementParser</code> 和 <code>Converter</code> 在 framework 中实现</li><li><code>board-file-parser</code> 应该包含这些逻辑，但实际缺失</li><li>导致不同项目对同一协议有不同的实现</li><li>维护成本高，bug 修复需要同步多个地方</li></ul><h4><b>问题3：扩展性差</b>：</h4><ul><li>新增元素类型需要在 <code>win-note</code> 中添加 Transformer</li><li>无法在不同项目间复用转换逻辑</li><li>缺乏统一的转换器注册机制</li><li>每个项目都要实现一遍相同的转换逻辑</li></ul><h4><b>问题4：测试困难</b></h4><ul><li>转换逻辑分散在多个项目（framework、win-note）</li><li>难以进行单元测试和集成测试</li><li>缺乏清晰的测试边界</li><li>测试需要模拟多个项目的环境</li></ul></td></tr><tr><td><b>maxhub-work-framework</b></td><td>✅ Node/Electron 环境适配<br/>✅ 文件系统操作封装<br/>✅ API 暴露给前端</td><td>✅ Node/Electron 适配<br/>❌ 包含 IWB ElementParser/Converter<br/>❌ 与 board-file-parser 职责重叠<br/>❌ 业务逻辑与容器层耦合<br/>❌ 当前越界：IWB ElementParser/Converter 实现在这里</td></tr><tr><td><b>win-note</b></td><td>✅ 画板业务逻辑（UI、交互、状态）<br/>✅ 业务模型（ElementData/NotePageData）<br/>✅ 使用 board-transformer 转换数据</td><td>✅ UI 渲染 + 业务逻辑<br/>❌ 20+ Transformer 实现过于复杂<br/>❌ Transformer 与业务模型强耦合<br/>❌ 无法被其他项目复用</td></tr></tbody></table>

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

#### 3.1 分层划分情况

![数据互通模块架构图](/assets/enb-imports/data-interoperability-architecture.jpg)



#### **3.2模块依赖关系**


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




#### **3.3 模块依赖详细划分**


```mermaid
graph TB
    %% ========== 第一层：应用层 ==========
    subgraph APP["应用层 (Application Layer)"]
        WIN["win-note<br/>UI渲染 + 业务逻辑"]
        WEB["web-whiteboard<br/>UI渲染 + 业务逻辑"]
        OTHER["其他项目..."]
    end

    %% ========== 第二层：业务转换层 ==========
    subgraph TRANSFORMER["board-transformer (业务转换层)"]
        TRANSFORM_ENGINE["TransformerEngine"]
        STD_TRANSFORMER["标准转换器"]
        UNKNOWN_TRANSFORMER["unknown转换器"]
        EXT_HANDLER["扩展字段处理"]
    end

    %% ========== 第三层：统一数据模型（核心中介）==========
    UNIFIED_OUTPUT["统一数据输出<br/>EnbBoardDocument"]

    %% ========== 第四层：文件解析层 ==========
    subgraph PARSER["board-parser (文件解析层)"]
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

    %% ========== 数据流向 ==========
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

    %% ========== 样式 ==========
    style APP fill:#e1f5ff
    style TRANSFORMER fill:#fff4e1
    style PARSER fill:#e8f5e9
    style UNIFIED_OUTPUT fill:#ffeb3b,stroke:#333,stroke-width:2px
```


安卓端使用，flichart和notebook适配，数据转换流程，以及使用适配

#### **3.4 核心类关系（UML）**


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

##### **4.1.1 数据流序列图**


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
graph TB
    subgraph BROWSER["浏览器进程"]
        subgraph MAIN["主线程"]
            UI["UI 渲染"]
            STATE["状态管理"]
            LOGIC["业务逻辑"]
            TRANSFORMER["board-transformer<br/>元素转换"]
        end

        subgraph WORKER["Web Worker (可选)"]
            PARSER_W["board-parser<br/>文件解析与打包"]
        end
    end

    subgraph NETWORK["网络层"]
        CDN["CDN 服务器"]
        API["后端 API"]
    end

    UI <--> STATE
    UI <--> LOGIC
    STATE <--> LOGIC
    LOGIC --> TRANSFORMER


    PARSER_W -->|"下载资源"| CDN
    PARSER_W -->|"API 调用"| API

    LOGIC -->|"文件解析请求"| PARSER_W
    PARSER_W -->|"返回<br/>EnbBoardDocument"| LOGIC

    LOGIC -->|"输入<br/>EnbBoardDocument"| TRANSFORMER
    TRANSFORMER -->|"返回<br/>BusinessData"| LOGIC

    style BROWSER fill:#e3f2fd
    style NETWORK fill:#fff3e0
    style PARSER_W fill:#c8e6c9
    style TRANSFORMER fill:#fff9c4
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



##### **4.2.1 数据流序列图**


```mermaid
sequenceDiagram
    participant User as 👤 用户
    participant Renderer as 🖥️ 渲染进程
    participant Main as ⚙️ 主进程
    participant Parser as 📦 board-parser
    participant Transformer as 🔄 board-transformer
    participant FS as 📁 文件系统

    User->>Renderer: 选择文件

    Note over Renderer,Main: 文件导入使用 IPC

    Renderer->>Main: ipc.invoke('parse-file', path)
    Main->>FS: 读取文件
    FS-->>Main: Buffer

    Note over Main,Parser: 主进程直接调用 board-parser

    Main->>Parser: parseFile(buffer)
    Parser-->>Main: EnbBoardDocument

    Note over Main,Renderer: 通过 IPC 返回解析结果

    Main-->>Renderer: EnbBoardDocument

    Note over Renderer,Transformer: 渲染进程进行元素转换

    Renderer->>Transformer: toBusiness(enbDoc)
    Transformer-->>Renderer: BusinessData

    Renderer-->>User: 显示内容
```


##### **4.2.2 Electron 场景架构图**


```mermaid
graph TB
    subgraph ELECTRON["Electron 应用"]
        subgraph MAIN["主进程"]
            PARSER_M["board-parser<br/>文件解析"]
            FS["文件系统访问"]
            IPC["IPC 通信层"]
        end

        subgraph RENDERER["渲染进程<br/>(win-note)"]
            UI["UI 渲染"]
            STATE["状态管理"]
            LOGIC["业务逻辑"]
            TRANSFORMER["board-transformer<br/>业务转换"]
        end
    end

    subgraph STORAGE["本地存储"]
        LOCAL["本地文件系统"]
        CACHE["资源缓存"]
    end

    UI <--> STATE
    UI <--> LOGIC
    STATE <--> LOGIC
    LOGIC --> TRANSFORMER

    LOGIC -->|"ipc.invoke<br/>(文件路径)"| IPC
    IPC -->|"调用"| PARSER_M
    PARSER_M -->|"返回<br/>EnbBoardDocument"| IPC
    IPC -->|"返回结果"| LOGIC

    LOGIC -->|"输入<br/>EnbBoardDocument"| TRANSFORMER
    TRANSFORMER -->|"返回<br/>BusinessData"| LOGIC

    PARSER_M --> FS
    FS --> LOCAL

    LOGIC -->|"资源读取"| CACHE
    CACHE --> LOCAL

    style ELECTRON fill:#fff3e0
    style STORAGE fill:#e8f5e9
    style PARSER_M fill:#c8e6c9
    style TRANSFORMER fill:#fff9c4
```


##### **4.2.3 Node 环境使用代码示例**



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



### **五、数据结构设计**



#### **5.1 统一输出的EnbBoardDocument 数据结构**


```mermaid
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




#### **5.2 核心接口定义**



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



#### **5.3 扩展字段结构**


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




##### **三种格式对比表**



| 方面 | ENB | IWB | ENBX |
|-|-|-|-|
| **type** | 标准类型 | 标准类型 | 标准类型或 "unknown" |
| **标准字段** | 严格定义 | 映射后的标准字段 | 映射后的标准字段 |
| **扩展字段前缀** | 无 | `_iwb_` | `_enbx_` |
| **特有信息** | 无 | `_iwb_*` | `_enbx_*` 或 `_enbx_data` |

---



### **六、board-parser 功能设计**



#### **6.1 功能矩阵**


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




##### **6.1.1 功能对比表**

| 功能 | ENB | IWB | ENBX |
|-|-|-|-|
| **ZIP 解析** | ✅ | ✅ | ✅ |
| **XML 解析** | ✅ | ✅ | ✅ |
| **资源提取** | ✅ | ✅ | ✅ |
| **协议/映射** | 不需要 | ✅ IWB → ENB | ✅ ENBX → ENB |
| **扩展字段** | 无 | ✅ `_iwb_*` | ✅ `_enbx_*` |
| **输出格式** | EnbBoardDocument | EnbBoardDocument | EnbBoardDocument |

#### **6.2 IWB → ENB 元素映射**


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




##### **6.2.1 IWB 元素映射表**



| IWB 标签 | ENB 类型 | 说明 |
|-|-|-|
| `svg:image` | `image` | 图片 |
| `svg:ellipse` | `ellipse` | 椭圆 |
| `svg:rect` | `rectangle` | 矩形 |
| `svg:polygon` | `rectangle` | 多边形（映射为矩形） |
| `svg:polyline` | `ink` | 笔迹 |
| `svg:line` | `line` | 线条 |
| `svg:textarea` | `text` | 文本 |



#### **6.4 BoardParser API**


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




##### **6.4.1 BoardParser 实现代码**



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

### **七、board-transformer 功能设计**



#### **7.1 TransformerEngine 架构**

考虑到部分业务会存在特殊定义的元素需求，会提供一个插件api 给外部业务注册自定义转换器，或者覆盖原有解析器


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




#### **7.2 数据转换流程**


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




#### **7.3 标准转换器实现**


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




##### **7.3.1 图片转换器代码示例**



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

---

原文来源：[数据互通模块设计](https://cvte.feishu.cn/wiki/FrfJwYQXziq8U4kNAaLc2oj1n5f)

