---
title: "多格式文件转换架构设计文档"
date: 2026-12-11
category: ENB 与跨端文件互通
description: "以统一中间模型支持白板文件的多格式解析、生成与转换。"
keywords: [ENB, 跨端, 文件互通]
---

### **1. 概述**

#### **1.1 项目背景**

当前 \`@maxu/board-file-parser\` 库主要支持 ENB 格式的板书文件解析和生成。为了满足更广泛的使用场景,需要扩展支持以下格式:



\- **ENB** - 现有格式,ZIP + XML 结构

\- **IWB** - 交互式白板格式

\- **ENBX** - ENB 的新版本格式

\- **Notebook** - 笔记本格式

\- **Flipchart** - 电子白板格式



#### **1.2 设计目标**



1. **多格式互转** - 支持任意格式之间的双向转换

2. **数据完整性** - 保留原始数据,确保往返转换零损失

3. **架构清晰** - 每个格式独立,易于维护和扩展

4. **平台兼容** - 支持 Web 和 Node/Electron 环境

5. **性能优化** - 大文件处理和并发操作优化



#### **1.3 核心设计原则**



\- **星型架构** - 所有格式通过统一的中间格式(EnbBoardDocument)转换

\- **独立处理器** - 每个格式有独立的处理器,互不影响

\- **数据保留** - 通过 \`\_raw\` 字段保留原始数据

\- **混合映射** - 通用字段用配置,复杂逻辑用代码



---



### **2. 整体架构**



#### **2.1 架构分层**



\> **图例**：实线自上而下为「应用 → API → 路由 → 处理器」；处理器与 \`EnbBoardDocument\` 之间 **双向箭头** 表示 \`parseFile\`（入中间格式）与 \`generateFile\`（出目标文件）均经同一处理器。




```mermaid
flowchart TB
    subgraph APP["应用层 Application Layer"]
        WIN[win-note]
        WEB[Web 应用]
        ELEC[Electron 应用]
    end

    subgraph API["统一 API 层 Unified API Layer"]
        PARSER["BoardFileParser<br/>importFile · exportFile · convertFile"]
    end

    subgraph ROUTER_LAYER["格式路由层 Format Router Layer"]
        ROUTER_COMP["FormatRouter + FormatDetector<br/>detectFormat · getProcessor · registerProcessor"]
    end

    subgraph PROC["格式处理层 Format Processor Layer"]
        ENB[EnbProcessor]
        IWB[IwbProcessor]
        ENBX[EnbxProcessor]
        NOTE_P[NotebookProcessor]
        FLIP[FlipchartProcessor]
    end

    subgraph DATA["统一中间格式 Unified Data Format"]
        DOC["EnbBoardDocument<br/>documentVersion · sceneEnb · fileList · _raw"]
    end

    WIN --> PARSER
    WEB --> PARSER
    ELEC --> PARSER
    PARSER --> ROUTER_COMP
    ROUTER_COMP --> ENB
    ROUTER_COMP --> IWB
    ROUTER_COMP --> ENBX
    ROUTER_COMP --> NOTE_P
    ROUTER_COMP --> FLIP

    ENB <-->|parse / generate| DOC
    IWB <-->|parse / generate| DOC
    ENBX <-->|parse / generate| DOC
    NOTE_P <-->|parse / generate| DOC
    FLIP <-->|parse / generate| DOC

    style APP fill:#e1f5fe
    style API fill:#fff9c4
    style ROUTER_LAYER fill:#f3e5f5
    style PROC fill:#e8f5e9
    style DATA fill:#fce4ec
```




#### **2.2 数据流转**



##### **导入流程**




```mermaid
sequenceDiagram
    autonumber
    participant User as 用户
    participant API as BoardFileParser
    participant Router as FormatRouter
    participant Proc as FormatProcessor
    participant Data as EnbBoardDocument

    User->>API: 上传文件 / importFile
    API->>Router: detectFormat(file)
    Router-->>API: formatType

    API->>Proc: getProcessor + parseFile(file)

    Note over Proc: ZIP → 资源 · XML→JSON<br/>映射为 EnbBoardDocument<br/>原始数据写入 _raw

    Proc-->>API: EnbBoardDocument
    API-->>User: 统一格式数据
```




##### **格式互转流程**


```mermaid
sequenceDiagram
    autonumber
    participant User as 用户
    participant API as BoardFileParser
    participant Src as 源格式处理器
    participant Tgt as 目标格式处理器
    participant Doc as EnbBoardDocument

    User->>API: convertFile(file, targetFormat)
    API->>Src: parseFile(file)
    Src-->>API: Doc（含 _raw）

    Note over API: 若 _raw 含目标格式原始数据<br/>可优先走可逆路径

    API->>Tgt: generateFile(doc)
    Note over Tgt: _raw 恢复 / 逆向映射<br/>生成 XML · 打包 ZIP

    Tgt-->>API: 目标格式 Blob/File
    API-->>User: 转换结果
```




##### **导出流程**


```mermaid
sequenceDiagram
    autonumber
    participant User as 用户
    participant API as BoardFileParser
    participant Router as FormatRouter
    participant Proc as FormatProcessor
    participant Doc as EnbBoardDocument

    User->>API: exportFile(doc, targetFormat)
    API->>Router: getProcessor(targetFormat)
    Router-->>API: Processor

    Note over API: 检查 doc._raw 是否含<br/>目标格式原始数据

    API->>Proc: generateFile(doc)

    Note over Proc: 1. 检查 _raw 可复用性<br/>2. 逆向映射或原样还原<br/>3. 生成目标 XML<br/>4. 重新打包资源 ZIP

    Proc-->>API: Blob/File
    API-->>User: 目标格式文件
```






##### **格式转换关系图**



\> **图例**：每种文件格式与 \`EnbBoardDocument\` 均为 **parse ↔ generate** 星型关系；任意互转 = 先 parse 再换处理器 generate。






```mermaid
flowchart LR
    subgraph FORMATS["文件格式层"]
        ENB_FILE["ENB (.enb)"]
        IWB_FILE["IWB (.iwb)"]
        ENBX_FILE["ENBX (.enbx)"]
        NOTEBOOK_FILE["Notebook (.notebook)"]
        FLIPCHART_FILE["Flipchart (.flipchart)"]
    end

    subgraph UNIFIED["统一数据层"]
        DOC["EnbBoardDocument<br/>documentVersion · sceneEnb<br/>fileList · _raw"]
    end

    ENB_FILE <-->|parse / generate| DOC
    IWB_FILE <-->|parse / generate| DOC
    ENBX_FILE <-->|parse / generate| DOC
    NOTEBOOK_FILE <-->|parse / generate| DOC
    FLIPCHART_FILE <-->|parse / generate| DOC

    style ENB_FILE fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    style IWB_FILE fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
    style ENBX_FILE fill:#e8f5e9,stroke:#388e3c,stroke-width:2px
    style NOTEBOOK_FILE fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    style FLIPCHART_FILE fill:#fce4ec,stroke:#c2185b,stroke-width:2px
    style DOC fill:#fff9c4,stroke:#fbc02d,stroke-width:3px
    style FORMATS fill:#fafafa
    style UNIFIED fill:#ffffff
```






**转换路径说明:**



\- **单向转换**: 任何格式文件 → \`parse()\` → EnbBoardDocument

\- **反向转换**: EnbBoardDocument → \`generate()\` → 任何格式文件

\- **格式互转**: 源格式 → EnbBoardDocument → 目标格式

\- **往返转换**: 格式 A → EnbBoardDocument(保留 \_raw) → 格式 A = 零数据丢失



**支持的所有转换路径:**



共支持 5 种格式之间的任意互转，总计 20 种转换路径，全部可逆。完整的转换路径矩阵请参阅**附录 B: 格式转换路径表**。



---



### **3. 核心组件设计**



#### **3.1 格式检测流程**




```mermaid
flowchart TD
    START([用户上传文件]) --> DETECT{FormatDetector.detectFormat}

    DETECT -->|扩展名命中| ROUTER[FormatRouter.getProcessor]
    DETECT -->|扩展名未知| MAGIC{魔数 / 容器签名}
    DETECT -->|formatHint 指定| ROUTER

    MAGIC -->|ZIP| ZIP_CHECK{ZIP 内主 XML 特征}
    MAGIC -->|非 ZIP| ERROR[不支持的格式]

    ZIP_CHECK -->|metadata.xml| NOTEBOOK[NotebookProcessor]
    ZIP_CHECK -->|content.xml| IWB[IwbProcessor]
    ZIP_CHECK -->|Slides +<br/>SaveInfoMetadataFile| ENBX[EnbxProcessor]
    ZIP_CHECK -->|Slides 但无<br/>SaveInfoMetadataFile| ENB[EnbProcessor]
    ZIP_CHECK -->|lesson.xml| FLIPCHART[FlipchartProcessor]
    ZIP_CHECK -->|无匹配| ERROR

    ROUTER --> PROC[选中 Processor]
    ENB --> PROC
    IWB --> PROC
    ENBX --> PROC
    NOTEBOOK --> PROC
    FLIPCHART --> PROC

    PROC --> PARSE[parseFile]
    PARSE --> RESULT([EnbBoardDocument])

    style START fill:#e1f5fe
    style RESULT fill:#c8e6c9
    style ERROR fill:#ffcdd2
    style PROC fill:#fff9c4
```




\> **格式识别指纹说明**：

\>

\> | 格式 | 识别特征 | 说明 |

\> |:-----|:---------|:-----|

\> | **ENB** | 存在 \`Slides/\` 文件夹 且 **不存在** \`SaveInfoMetadataFile.xml\` | ENB 格式的标准结构 |

\> | **ENBX** | 存在 \`Slides/\` 文件夹 且 **存在** \`SaveInfoMetadataFile.xml\` | ENBX 相比 ENB 多了元数据文件 |

\> | **IWB** | 存在 \`content.xml\` | IWB 格式的内容定义文件 |

\> | **Notebook** | 存在 \`metadata.xml\` | Notebook 格式的元数据文件 |

\> | **Flipchart** | 存在 \`lesson.xml\` | Flipchart 格式的课程文件 |



#### **3.2 格式处理器架构**


```mermaid
classDiagram
    class IFormatProcessor {
        <<interface>>
        +formatName string
        +extensions string[]
        +mimeTypes string[]
        +parseFile(file) EnbBoardDocument
        +generateFile(doc) Blob
        +validateFormat(file) bool
    }

    class BaseFormatProcessor {
        <<abstract>>
        #platformAdapter IPlatformAdapter
        #resourceHandler IResourceHandler
        #parseFile(file) EnbBoardDocument
        #generateFile(doc) Blob
        #extractResources(zip) ResourceMap
        #packageResources(zip, resources) void
        #parseXmlFile(zip, path) JSON
        #generateXmlFile(data) string
    }

    class EnbProcessor {
        +formatName enb
        +extensions .enb
        #parseXml(zip) EnbBoardDocument
        #generateXml(doc) JSON
    }

    class IwbProcessor {
        +formatName iwb
        +extensions .iwb
        #parseXml(zip) EnbBoardDocument
        #generateXml(doc) JSON
    }

    class EnbxProcessor {
        +formatName enbx
        +extensions .enbx
        #parseXml(zip) EnbBoardDocument
        #generateXml(doc) JSON
    }

    class NotebookProcessor {
        +formatName notebook
        +extensions .notebook
        #parseXml(zip) EnbBoardDocument
        #generateXml(doc) JSON
    }

    class FlipchartProcessor {
        +formatName flipchart
        +extensions .flipchart
        #parseXml(zip) EnbBoardDocument
        #generateXml(doc) JSON
    }

    IFormatProcessor <|.. BaseFormatProcessor
    BaseFormatProcessor <|-- EnbProcessor
    BaseFormatProcessor <|-- IwbProcessor
    BaseFormatProcessor <|-- EnbxProcessor
    BaseFormatProcessor <|-- NotebookProcessor
    BaseFormatProcessor <|-- FlipchartProcessor
```




\> **说明**：\`generateFile\` 在 Web 为 \`Blob\`、Node 为 \`Buffer\`；图中统一为 \`Blob\` 以兼容 Mermaid 类图解析（避免 \`|\` 等字符）。



##### **3.2.1 统一元素映射层**



在 FormatProcessor 内部集成**元素映射层**，用于磨平不同格式之间的字段命名和数据结构差异。


```mermaid
flowchart TB
    subgraph PROCESSOR["FormatProcessor 内部流程"]
        XML[原始格式 XML] --> PARSE[解析 XML]
        PARSE --> ORIG[原始元素数据]

        ORIG --> MAPPER["元素映射层"]
        MAPPER --> STD["标准 ENB 元素"]

        STD --> BUILD[构建 EnbBoardDocument]
    end

    subgraph MAPPER_DETAIL["元素映射层详细结构"]
        MAPPER --> BASE["BaseElementMapper"]
        BASE --> TEXT["TextMapper"]
        BASE --> IMG["ImageMapper"]
        BASE --> SHAPE["ShapeMapper"]
        BASE --> INK["InkMapper"]

        TEXT --> CONFIG["映射配置"]
        IMG --> CONFIG
        SHAPE --> CONFIG
        INK --> CONFIG

        CONFIG --> JSON["字段映射配置"]
        CONFIG --> CODE["自定义转换器"]
    end

    style MAPPER fill:#e3f2fd,stroke:#1976d2,stroke-width:3px
    style CONFIG fill:#fff9c4,stroke:#f57c00,stroke-width:2px
```






**核心设计原则**：



| 原则 | 说明 |

|:-----|:-----|

| **以 ENB 为基准** | ENB 元素定义作为"标准格式"，其他格式向 ENB 对齐 |

| **按元素类型组织** | Text/Image/Shape/Ink 等各自独立映射器 |

| **配置 + 代码** | 简单映射用配置，复杂逻辑用代码，支持覆盖 |

| **按需转换** | 默认字段一致，只配置差异部分 |

| **数据保留** | 无法映射的属性保留到 \`\_raw\` 字段 |



**字段映射示例**：

```Java
// IWB 文本元素映射配置
{
  fieldMapping: {
    'iwb-text-content': 'content',      // 字段名不同
    'iwb-fill-color': 'color',          // 字段名不同
  },
  valueTransformers: {
    'iwb-text-size': 'parseFontSize',   // 值转换：24pt → 24
    'iwb-fill-color': 'parseColor',     // 值转换：#FF0000 → rgb(255,0,0)
  },
  consistentFields: [
    'x', 'y', 'width', 'height', 'angle'  // 默认一致，无需配置
  ]
}
```



**数据流转**：

```YAML
IWB 文本元素
  { iwb-text-content: "Hello", iwb-text-size: "24pt", x: 100, y: 200 }
    ↓ 元素映射层
ENB 标准文本元素
  { content: "Hello", fontSize: 24, x: 100, y: 200, _raw: {...} }

```



📎 **详细设计**：参见 \[统一元素转换层设计文档\](./统一元素转换层设计文档.md)



#### **3.3 统一 API 入口**



````Java
```typescript
class BoardFileParser {
  private router: FormatRouter;
  private detector: FormatDetector;
  private options: ParserOptions;

  constructor(options: ParserOptions) {
    this.options = options;
    this.detector = new FormatDetector();
    this.router = new FormatRouter(options.processors || []);
  }

  /**
   * 导入文件 - 自动检测格式
   * @param file 文件对象(Web) 或 Buffer(Node)
   * @param formatHint 可选的格式提示
   * @returns 统一的 EnbBoardDocument
   */
  async importFile(
    file: File | Buffer,
    formatHint?: string
  ): Promise<EnbBoardDocument> {
    // 1. 检测格式
    const format = await this.detector.detectFormat(file, formatHint);

    // 2. 获取对应的处理器
    const processor = this.router.getProcessor(format);
    if (!processor) {
      throw new FormatNotSupportedError(format);
    }

    // 3. 解析文件
    return await processor.parseFile(file);
  }

  /**
   * 导出文件 - 指定目标格式
   * @param doc EnbBoardDocument
   * @param format 目标格式
   * @returns 文件对象(Web) 或 Buffer(Node)
   */
  async exportFile(
    doc: EnbBoardDocument,
    format: FormatType
  ): Promise<File | Blob | Buffer> {
    const processor = this.router.getProcessor(format);
    if (!processor) {
      throw new FormatNotSupportedError(format);
    }

    return await processor.generateFile(doc);
  }

  /**
   * 格式转换 - 一行搞定
   * @param file 源文件
   * @param targetFormat 目标格式
   * @returns 转换后的文件
   */
  async convertFile(
    file: File | Buffer,
    targetFormat: FormatType
  ): Promise<File | Blob | Buffer> {
    const doc = await this.importFile(file);
    return await this.exportFile(doc, targetFormat);
  }

  /**
   * 注册自定义格式处理器
   */
  registerProcessor(processor: IFormatProcessor): void {
    this.router.register(processor);
  }

  /**
   * 获取支持的格式列表
   */
  getSupportedFormats(): string[] {
    return this.router.getAll().map(p => p.formatName);
  }
}
```
````



---



### **4. 数据模型和转换策略**



#### **4.1 数据转换流程**


```mermaid
flowchart TD
    %% 定义样式
    classDef importStyle fill:#e3f2fd,stroke:#333,stroke-width:1px;
    classDef exportStyle fill:#fff3e0,stroke:#333,stroke-width:1px;
    classDef finalStyle fill:#c8e6c9,stroke:#333,stroke-width:1px;

    subgraph IMPORT["导入 parse 路径"]
        direction TB
        FILE[原始文件] --> UNZIP[ZIP 解析]
        UNZIP --> XML_RES[XML + 资源]
        XML_RES --> PARSE[XML → JSON]
        PARSE --> MAP[字段映射]
        MAP --> MERGE{标准 / 扩展}

        MERGE -->|标准字段| STD[sceneEnb 等]
        MERGE -->|扩展 / 无损| EXT[_raw]

        STD --> FINAL[EnbBoardDocument]
        EXT --> FINAL
    end

    subgraph EXPORT["导出 generate 路径"]
        direction TB
        DOC_IN[EnbBoardDocument] --> CHECK{_raw 可复用？}
        CHECK -->|是 | RESTORE[按原格式还原]
        CHECK -->|否 | TRANSFORM[逆向映射]

        RESTORE --> GEN[目标 XML / 资源]
        TRANSFORM --> GEN

        GEN --> ZIP_OUT[打包]
        ZIP_OUT --> OUT[目标文件]
    end

    %% 应用样式
    class IMPORT importStyle;
    class EXPORT exportStyle;
    class FINAL,OUT finalStyle;
```


#### **4.2 统一中间格式定义 EnbBoardDocument**



\> **数据层次结构**：从文档到元素的层次关系，每个层级都包含标准字段和原始数据保留。


```mermaid
flowchart LR
    subgraph ROOT["📄 EnbBoardDocument - 顶层文档"]
        direction LR
        VER["documentVersion:<br/>DocumentVersion"]
        SCENE["sceneEnb:<br/>SceneEnbData"]
        FILES["fileList:<br/>string[]"]
        RAW["_raw:<br/>原始数据保留"]
    end

    subgraph SCENE_LVL["📑 SceneEnbData - 场景数据"]
        STYPE["type: 'scene'"]
        SDATA["data: SceneData"]
    end

    subgraph DATA_LVL["📊 SceneData - 场景内容"]
        SCOUNT["slideCount:<br/>number"]
        SLIDES["slides:<br/>PageEnbData[]"]
    end

    subgraph PAGE_LVL["📄 PageEnbData - 页面"]
        PTYPE["type: 'page'"]
        PDATA["data: PageData"]
    end

    subgraph PAGE_DATA["📝 PageData - 页面内容"]
        ID["id: string"]
        DIM["width × height:<br/>number"]
        BG["backgroundType:<br/>backgroundColor"]
        ELEMS["elements:<br/>ElementEnbData[]"]
        SHOT["screenshot:<br/>string"]
    end

    subgraph ELEM_LVL["🎨 ElementEnbData - 元素"]
        ETYPE["type: string<br/>(text/image/shape/ink)"]
        EDATA["data: object"]
        ERAW["_raw:<br/>元素原始数据"]
    end

    subgraph ELEM_DATA["📦 元素数据结构"]
        STD["标准字段:<br/>id, x, y, width,<br/>height, angle, opacity"]
        EXT["扩展字段:<br/>_iwb_* / _enbx_* /<br/>_notebook_* / _flipchart_*"]
    end

    ROOT --> SCENE_LVL
    SCENE_LVL --> DATA_LVL
    DATA_LVL --> PAGE_LVL
    PAGE_LVL --> PAGE_DATA
    PAGE_DATA --> ELEM_LVL
    ELEM_LVL --> ELEM_DATA

    style ROOT fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    style SCENE_LVL fill:#fff9c4,stroke:#f57c00,stroke-width:2px
    style DATA_LVL fill:#fff3e0,stroke:#f57c00,stroke-width:2px
    style PAGE_LVL fill:#c8e6c9,stroke:#388e3c,stroke-width:2px
    style PAGE_DATA fill:#e8f5e9,stroke:#388e3c,stroke-width:2px
    style ELEM_LVL fill:#f8bbd0,stroke:#c2185b,stroke-width:2px
    style ELEM_DATA fill:#fce4ec,stroke:#c2185b,stroke-width:2px
```




> **类型定义参考**：



````YAML
```typescript
// 核心类型接口（简化版）
interface EnbBoardDocument {
  documentVersion: DocumentVersion;
  sceneEnb: SceneEnbData;
  fileList: string[];
  _raw: object; // 原始数据保留
}

interface SceneEnbData {
  type: 'scene';
  data: {
    slideCount: number;
    slides: PageEnbData[];
  };
}

interface PageEnbData {
  type: 'page';
  data: {
    id: string;
    elementCount: number;
    width: number;
    height: number;
    backgroundType: BackgroundType;
    elements: ElementEnbData[];
    screenshot?: string;
  };
}

interface ElementEnbData {
  type: string;  // 'text' | 'image' | 'shape' | 'ink' | 'unknown'
  data: {
    // 标准字段
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    angle: number;
    opacity: number;
    // 扩展字段（各格式私有）
    _iwb_?: any;
    _enbx_*?: any;
    _notebook_?: any;
    _flipchart_*?: any;
  };
  _raw: object; // 元素级别原始数据保留
}
```
````



#### **4.3 原始数据保留机制**



````C++
```typescript
interface EnbBoardDocument {
  documentVersion: DocumentVersion;
  sceneEnb: SceneEnbData;
  fileList: string[];

  // 🔑 核心:保留各格式的原始数据
  _raw: {
    sourceFormat: 'enb' | 'iwb' | 'enbx' | 'notebook' | 'flipchart';

    // 保留原始 XML 文档(用于可逆转换)
    originalXml?: {
      documentXml?: any;  // Document.xml 的原始 JSON
      boardXml?: any;     // Board.xml 的原始 JSON
      slidesXml?: Map<string, any>;  // Slides/*.xml 的原始 JSON
    };

    // 保留格式特定的元数据
    metadata?: {
      [format: string]: {
        version?: string;
        creator?: string;
        createdAt?: string;
        modifiedAt?: string;
        customProperties?: Record<string, any>;
      };
    };

    // 保留无法映射到统一格式的数据
    unmappedData?: {
      elements?: Map<string, any>;  // elementId → 原始数据
      resources?: Map<string, any>; // resourceId → 原始数据
    };
  };
}
```
````



#### **4.4 XML 映射配置**



````C++
```typescript
// core/element-mappers/text/config/iwb-text-mapping.config.ts
export const iwbTextMapping = {
  // 元素类型映射
  typeMapping: {
    'image': 'image',
    'text': 'text',
    'shape': 'shape',
    'line': 'line',
    'handwriting': 'ink',
    'iwb-video': 'video',
    'iwb-audio': 'audio',
    'iwb-widget': 'widget',
  },

  // 字段映射配置
  fieldMapping: {
    position: {
      x: (xml: any) => parseFloat(xml.$.x || '0'),
      y: (xml: any) => parseFloat(xml.$.y || '0'),
      width: (xml: any) => parseFloat(xml.$.width || '0'),
      height: (xml: any) => parseFloat(xml.$.height || '0'),
      rotation: (xml: any) => parseFloat(xml.$.rotation || '0'),
    },

    style: {
      fillColor: (xml: any) => this.parseColor(xml.$.fillColor),
      strokeColor: (xml: any) => this.parseColor(xml.$.strokeColor),
      strokeWidth: (xml: any) => parseFloat(xml.$.strokeWidth || '1'),
      opacity: (xml: any) => parseFloat(xml.$.opacity || '1'),
    },
  },

  // 保留原始字段
  rawFields: [
    'iwb-specific-attr',
    'custom-property',
    'metadata-*',
  ],
};
```
````



---



### **5. 平台适配和实现细节**

#### **5.1 统一平台适配架构**



多格式转换器提供统一的 \`BoardFileParser\` 入口，自动适配运行平台（Web / Electron / Node），消除代码重复并简化集成。


```mermaid
flowchart TB
    subgraph API["统一 API 层"]
        PARSER["BoardFileParser<br/>统一入口"]
    end

    subgraph DETECT["平台检测层"]
        DETECTOR["PlatformDetector<br/>自动检测"]
        REGISTRY["AdapterRegistry<br/>适配器注册"]
    end

    subgraph ADAPTER["文件适配层"]
        WEB_A["WebPlatformAdapter<br/>浏览器环境"]
        NODE_A["NodePlatformAdapter<br/>Node/Electron"]
    end

    subgraph ROUTER["格式路由层"]
        ROUTER_COMP["FormatRouter<br/>格式分发"]
    end

    subgraph PROCESSOR["格式处理层"]
        ENB["EnbProcessor"]
        IWB["IwbProcessor"]
        ENBX["EnbxProcessor"]
        NOTE["NotebookProcessor"]
        FLIP["FlipchartProcessor"]
    end

    PARSER --> DETECTOR
    PARSER --> ROUTER_COMP
    DETECTOR --> REGISTRY
    REGISTRY --> WEB_A
    REGISTRY --> NODE_A

    ROUTER_COMP --> ENB
    ROUTER_COMP --> IWB
    ROUTER_COMP --> ENBX
    ROUTER_COMP --> NOTE
    ROUTER_COMP --> FLIP

    WEB_A --> ENB
    WEB_A --> IWB
    WEB_A --> ENBX
    WEB_A --> NOTE
    WEB_A --> FLIP

    NODE_A --> ENB
    NODE_A --> IWB
    NODE_A --> ENBX
    NODE_A --> NOTE
    NODE_A --> FLIP

    style PARSER fill:#e3f2fd,stroke:#1976d2,stroke-width:3px
    style DETECTOR fill:#fff9c4,stroke:#f57c00,stroke-width:2px
    style ROUTER_COMP fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
```




**核心类型定义**：

```TypeScript

// 三种平台类型（简化版）
type PlatformType = 'web' | 'electron' | 'node';
type FormatType = 'enb' | 'iwb' | 'enbx' | 'notebook' | 'flipchart';
type FileInput = File | Buffer;

// 类型守卫
function isFile(input: FileInput): input is File {
  return typeof (input as File).arrayBuffer === 'function';
}
```



#### **5.2 平台检测策略**



采用**混合检测模式**：构建时环境变量优先，运行时能力检测兜底。支持三种平台类型（Web / Electron / Node）。


```mermaid
flowchart TD
    START([检测平台]) --> ENV{构建时<br/>环境变量?}
    ENV -->|有| USE_ENV[使用 process.env.PLATFORM]
    ENV -->|无| RUNTIME{运行时检测}

    RUNTIME --> ELEC{process.versions.electron?}
    ELEC -->|是| E_RET[electron<br/>使用 Node 适配器]
    ELEC -->|否| WEB{window 对象?}

    WEB -->|是| W_RET[web]
    WEB -->|否| NODE{process.versions.node?}

    NODE -->|是| N_RET[node]
    NODE -->|否| ERR[无法检测<br/>抛出异常]

    USE_ENV --> END([返回平台类型])
    E_RET --> END
    W_RET --> END
    N_RET --> END
    ERR --> END

    style START fill:#e3f2fd
    style END fill:#c8e6c9
    style ERR fill:#ffcdd2
```




> **关键特性**：

> \- **构建时优先**：通过 \`process.env.PLATFORM\` 强制指定

> \- **运行时检测**：自动识别 Electron → Web → Node

> \- **Electron 统一处理**：渲染进程和主进程均使用 Node 适配器（fs 模块）



📎 **详细实现**：参见 \[附录 C: 平台检测详细实现\](#附录-c-平台检测详细实现)



#### **5.3 文件适配层**



通过 \`IPlatformAdapter\` 接口抽象文件 I/O 操作，实现跨平台统一。


```mermaid
classDiagram
    class IPlatformAdapter {
        <<interface>>
        +platform: PlatformType
        +readFile(file) Promise~ArrayBuffer~
        +writeFile(path, data) Promise~void~
        +getTempPath() string
        +canHandle(input) boolean
    }

    class WebPlatformAdapter {
        +platform = 'web'
        +readFile(file) Promise~ArrayBuffer~
        +writeFile(path, data) Promise~void~
    }

    class NodePlatformAdapter {
        +platform = 'node'
        +readFile(file) Promise~ArrayBuffer~
        +writeFile(path, data) Promise~void~
    }

    IPlatformAdapter <|.. WebPlatformAdapter
    IPlatformAdapter <|.. NodePlatformAdapter
```




> **设计特点**：

> \- **接口统一**：所有平台使用相同的 \`File | Buffer\` 输入类型

> \- **类型守卫**：通过 \`isFile()\` 函数区分 File 和 Buffer

> \- **平台隔离**：Web 使用 File/Blob API，Node/Electron 使用 fs 模块



📎 **核心实现**：参见 \[附录 D: 文件适配层核心实现\](#附录-d-文件适配层核心实现)



#### **5.4 资源管理层**



资源管理与文件 I/O 分离，采用**配置优先 + 动态扫描兜底**策略。


```mermaid
flowchart LR
    subgraph STRATEGY["策略选择"]
        HAS_CONFIG{有格式配置?}
    end

    subgraph EXECUTE["执行处理"]
        CONFIG["使用配置路径"]
        SCAN["动态扫描"]
        WEB["WebResourceManager"]
        NODE["NodeResourceManager"]
    end

    HAS_CONFIG -->|是| CONFIG
    HAS_CONFIG -->|否| SCAN
    CONFIG --> WEB
    CONFIG --> NODE
    SCAN --> WEB
    SCAN --> NODE

    style STRATEGY fill:#fff9c4
    style EXECUTE fill:#c8e6c9
```




> **双策略模式**：

> \- **配置优先**：对于已知格式（ENB、IWB、ENBX、Notebook、Flipchart），使用预配置的资源路径

> \- **动态扫描兜底**：对于未知格式或路径不确定的情况，通过扫描 ZIP 文件结构自动识别资源文件夹

> **资源类型**：支持图片、音频、视频、字体四种资源类型的管理



📎 **详细实现**：参见 \[附录 F: 资源管理层详细实现\](#附录-f-资源管理层详细实现)



#### **5.5 错误处理策略**



定义三种核心错误类型，支持多种处理模式。



**错误类型**：

\- \`FormatNotSupportedError\` - 格式不支持错误

\- \`FileCorruptedError\` - 文件损坏错误

\- \`ResourceMissingError\` - 资源缺失错误



**处理模式**：

\- \`strict\` - 严格模式，任何错误立即抛出

\- \`tolerant\` - 容错模式，跳过错误继续处理

\- \`fallback\` - 降级模式，使用默认值替代



\> **配置能力**：支持自定义资源缺失回调和转换错误回调。



📎 **详细定义**：参见 \[附录 E: 错误处理策略详解\](#附录-e-错误处理策略详解)



#### **5.6 性能优化**



1. **流式处理大文件** - 增量解析,避免内存溢出

2. **Web Worker 并行** - 利用多核 CPU 并行处理

3. **缓存机制** - 缓存解析结果,避免重复计算

4. **资源池管理** - 复用资源,减少重复加载



---



### **6. 实施计划**



#### **6.1 排期概览：22 天**



\> **三大加速引擎**：设计文档指导 + 复用现有逻辑（70-75%） + AI 全面辅助（50-60%）


```mermaid
gantt
    title 实施计划工期（总计22天）
    dateFormat  X
    axisFormat %d

    section 阶段一 架构搭建
    结构调整1d           :a1, 0, 1d
    核心接口定义2d        :a2, after a1, 2d
    格式检测路由1d        :a3, after a2, 1d
    统一API入口1d         :crit, a4, after a3, 1d

    section 阶段二 映射层
    迁移data-transform2d  :b1, after a4, 2d
    字段映射配置1d        :b2, after b1, 1d
    映射器适配1d         :crit, b3, after b2, 1d

    section 阶段三 处理器
    ENB处理器2d          :c1, after b3, 2d
    IWB处理器3d          :crit, c2, after c1, 3d
    Notebook处理器3d     :c3, after c2, 3d
    Flipchart处理器3d    :crit, c4, after c3, 3d

    section 阶段四 发布
    集成测试1d           :d1, after c4, 1d
    文档发布1d           :crit, d2, after d1, 1d
```




**支持范围**：

\- 4 种格式：ENB、IWB、Notebook、Flipchart

\- 20+ 种元素类型（复用 data-transform）

\- 12 种转换路径（4×3）



**核心优势**：

| 优势 | 说明 |

|:-----|:-----|

| **设计驱动** | 严格按照本文档架构实施 |

| **大量复用** | 70-75% 代码从现有项目迁移 |

| **AI 加速** | 整体效率提升 50-60% |



---



#### **6.2 实施阶段**



##### **阶段一：架构搭建（5 天）**

**目标**：基于现有 board-file-parser 项目改造



```Markdown
Day 1: 结构调整（AI 80%）
- 调整现有目录结构，添加 processors/、core/、api/
- 更新 TypeScript 和 Vite 配置

Day 2-3: 核心接口定义（AI 90%）
- IFormatProcessor、BaseFormatProcessor
- IPlatformAdapter、BaseElementMapper
- 依据 3.2 节类图生成代码

Day 4: 格式检测和路由（AI 70%）
- FormatDetector（4 种格式指纹识别）
- 依据 3.1 节流程和附录 B 实现
- FormatRouter 和 AdapterRegistry

Day 5: 统一 API 入口（AI 90%）
- BoardFileParser 主类
- 依据 3.3 节实现 importFile/exportFile/convertFile
```



##### **阶段二：映射层（4 天）**

**目标**：按 3.2.1 节设计实现统一元素映射层



```TypeScript
Day 6-7: 迁移 data-transform（复用 70%）
- 从 win-note/data-transform 迁移 20+ 转换器
- 适配 BaseElementMapper 接口

Day 8: 字段映射配置（AI 60%）
- 对比 4 种格式元素结构
- AI 生成字段映射配置

Day 9: 映射器适配（AI 50%）
- Text/Image/Shape/Ink Mapper 适配
- 配置加载机制
```



##### **阶段三：格式处理器（11 天）**

**目标**：迁移现有 4 种格式的解析代码



```Markdown
Day 10-11: ENB 处理器迁移（复用 60%）
- 从 src/enb/EnbFileProcessor 迁移
- 适配到 BaseFormatProcessor
- 集成元素映射层

Day 12-14: IWB 处理器迁移（复用 50%）
- 从 framework 迁移 IWB 解析代码
- 配置 IWB → ENB 字段映射

Day 15-17: Notebook 处理器迁移（复用 50%）
- 从 win-note 迁移 Notebook 代码
- 配置字段映射

Day 18-20: Flipchart 处理器迁移（复用 50%）
- 从 win-note 迁移 Flipchart 代码
- 配置字段映射
```

##### **阶段四：测试发布（2 天）**

**目标**：验证功能并发布

```TypeScript
Day 21: 集成测试（AI 70%）
- AI 生成单元测试和测试矩阵
- 人工执行往返转换测试
- 修复发现的问题

Day 22: 文档和发布（AI 80%）
- AI 生成 API 文档和使用示例
- 执行发布流程
```



---



#### **6.3 AI 辅助策略**



##### **适用场景**



| 任务类型 | AI 适用度 | 预计加速 |

|:--------|:--------|:--------|

| 架构搭建 | ⭐⭐⭐⭐⭐ | 80-85% |

| 元素映射层 | ⭐⭐⭐⭐ | 60-70% |

| 处理器迁移 | ⭐⭐⭐ | 40-50% |

| 测试文档 | ⭐⭐⭐⭐⭐ | 70-80% |



**整体加速**：约 **50-60%**

##### **Prompt 策略**



**引用设计文档**：

```TypeScript
✅ 根据《2025-03-20-multi-format-conversion-design.md》第 3.2 节类图，
生成 IFormatProcessor 和 BaseFormatProcessor 代码。
```



**结合现有代码**：

```TypeScript
✅ 分析 src/enb/EnbFileProcessor.ts 代码结构，
适配到新架构，保留 XML 解析逻辑，
集成 platformAdapter 和 resourceManager。
```



#### **6.4 复用策略**



| 现有代码 | 来源 | 复用方式 |

|:--------|:-----|:--------|

| ENB 解析 | board-file-parser/src/enb | 直接迁移适配 |

| IWB 解析 | framework | 迁移适配 |

| Notebook 解析 | win-note | 迁移适配 |

| Flipchart 解析 | win-note | 迁移适配 |

| 20+ 元素转换器 | win-note/data-transform | 直接迁移 |

| 工具函数 | 现有项目 | 直接复用 |



**总复用量**：约 **70-75%**



---



#### **6.5 风险控制**



| 风险 | 缓解措施 |

|:-----|:---------|

| 设计理解偏差 | 严格按设计文档实施 |

| 代码迁移遗漏 | AI 辅助分析 + 人工验证 |

| AI 生成质量 | 按 6.3.3 检查清单审查 |

| 格式兼容性 | 真实文件测试 + 往返转换验证 |



---



#### **6.6 验收标准**



| 里程碑 | 验收标准 |

|:-------|:---------|

| **Day 5** 架构完成 | 目录结构、接口、检测、API 全部实现 |

| **Day 9** 映射层完成 | data-transform 迁移 + BaseElementMapper 实现 |

| **Day 20** 处理器完成 | 4 个处理器全部实现 + 往返转换测试通过 |

| **Day 22** 发布就绪 | 12 种转换路径可用 + 测试覆盖率 >70% |



---



#### **6.7 总结**



**最快排期：22 天（4.5 周）**



\- 📐 按设计文档实施

\- ♻️ 复用 70-75% 现有代码

\- 🤖 AI 加速 50-60%

\- ✅ 支持 4 种格式、20+ 元素类型

\- ✅ 12 种转换路径全部可用



---



### **7. API 使用示例**

#### **7.1 基础用法**

```JavaScript
import { BoardFileParser } from '@maxu/board-file-parser';

// Web 环境
const parser = new BoardFileParser({
  platform: 'web',
  uploadHandler: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    return (await res.json()).url;
  },
});

// 1. 导入任意格式文件
const doc = await parser.importFile(file);

// 2. 导出为指定格式
const iwbFile = await parser.exportFile(doc, 'iwb');

// 3. 格式转换
const converted = await parser.convertFile(file, 'notebook');
```



#### **7.2 高级用法**

```JavaScript
// 检查数据来源
if (doc._raw.sourceFormat === 'enb') {
  console.log('原始数据完整,可逆转换');
}

// 访问原始 XML
const originalXml = doc._raw.originalXml?.documentXml;

// 批量转换
const formats = ['enb', 'iwb', 'enbx', 'notebook', 'flipchart'];
for (const format of formats) {
  const output = await parser.convertFile(file, format);
  // 保存文件...
}
```



### **附录 A: 项目目录结构**

```Python
board-file-parser/
├── 📁 src/
│   ├── 📁 api/                    # 统一 API 层
│   │   ├── BoardFileParser.ts     # ✨ 主入口类
│   │   ├── types.ts               # API 类型定义
│   │   └── index.ts               # 导出
│   │
│   ├── 📁 core/                   # 核心功能层
│   │   ├── 📁 routing/            # 路由和检测
│   │   │   ├── FormatRouter.ts
│   │   │   ├── FormatDetector.ts
│   │   │   └── FormatRegistry.ts
│   │   │
│   │   ├── 📁 base/               # 基础抽象
│   │   │   ├── BaseFormatProcessor.ts
│   │   │   ├── IFormatProcessor.ts
│   │   │   └── BaseResourceHandler.ts
│   │   │
│   │   ├── 📁 element-mappers/    # 统一元素映射层
│   │   │   ├── 📁 base/
│   │   │   │   ├── BaseElementMapper.ts
│   │   │   │   ├── MappingConfig.ts
│   │   │   │   └── TransformerRegistry.ts
│   │   │   │
│   │   │   ├── 📁 text/           # 文本元素映射
│   │   │   │   ├── TextMapper.ts
│   │   │   │   └── config/
│   │   │   │       └── text-mapping.config.ts
│   │   │   │
│   │   │   ├── 📁 image/          # 图片元素映射
│   │   │   │   ├── ImageMapper.ts
│   │   │   │   └── config/
│   │   │   │
│   │   │   ├── 📁 shape/          # 形状元素映射
│   │   │   ├── 📁 ink/            # 笔迹元素映射
│   │   │   ├── 📁 video/          # 视频元素映射
│   │   │   ├── 📁 audio/          # 音频元素映射
│   │   │   └── 📁 utils/          # 映射工具
│   │   │       ├── colorUtils.ts
│   │   │       ├── unitUtils.ts
│   │   │       └── transformUtils.ts
│   │   │
│   │   └── 📁 utils/              # 通用工具
│   │       ├── xmlHelper.ts
│   │       ├── zipHelper.ts
│   │       └── dataMapper.ts
│   │
│   ├── 📁 processors/             # 格式处理器层
│   │   ├── 📁 enb/                # ✅ ENB 格式处理器
│   │   │   ├── EnbProcessor.ts
│   │   │   ├── 📁 parsers/        # XML 解析器
│   │   │   │   ├── documentParser.ts
│   │   │   │   ├── boardParser.ts
│   │   │   │   └── slideParser.ts
│   │   │   ├── 📁 resources/
│   │   │   │   ├── EnbResourceHandler.ts
│   │   │   │   ├── webAdapter.ts
│   │   │   │   └── nodeAdapter.ts
│   │   │   └── types.ts
│   │   │
│   │   ├── 📁 iwb/                # 🆕 IWB 格式处理器
│   │   │   ├── IwbProcessor.ts
│   │   │   ├── 📁 parsers/
│   │   │   │   ├── contentParser.ts
│   │   │   │   └── customConverters.ts
│   │   │   ├── 📁 resources/
│   │   │   │   ├── IwbResourceHandler.ts
│   │   │   │   ├── webAdapter.ts
│   │   │   │   └── nodeAdapter.ts
│   │   │   └── types.ts
│   │   │
│   │   ├── 📁 notebook/           # 🆕 Notebook 格式处理器
│   │   │   ├── NotebookProcessor.ts
│   │   │   ├── 📁 parsers/
│   │   │   │   └── metadataParser.ts
│   │   │   ├── 📁 resources/
│   │   │   └── types.ts
│   │   │
│   │   └── 📁 flipchart/          # 🆕 Flipchart 格式处理器
│   │       ├── FlipchartProcessor.ts
│   │       ├── 📁 parsers/
│   │       │   └── lessonParser.ts
│   │       ├── 📁 resources/
│   │       └── types.ts
│   │
│   ├── 📁 models/                 # 数据模型
│   │   ├── EnbBoardDocument.ts
│   │   ├── SceneEnbData.ts
│   │   └── PageEnbData.ts
│   │
│   └── index.ts                   # 统一导出
│
├── 📁 tests/                      # 测试
│   ├── 📁 unit/
│   │   ├── 📁 core/
│   │   └── 📁 processors/
│   ├── 📁 integration/
│   └── 📁 fixtures/
│
├── 📁 docs/                       # 文档
│   ├── 📁 api/
│   ├── 📁 guides/
│   └── 📁 format-specs/           # 格式规范文档
│       ├── enb-spec.md
│       ├── iwb-spec.md
│       ├── enbx-spec.md
│       ├── notebook-spec.md
│       └── flipchart-spec.md
│
└── 📁 examples/                   # 示例代码
    ├── basic-usage.ts
    └── format-conversion.ts
```



---



### **附录 B: 格式转换路径表**



本节详细列出了所有支持的格式转换路径。5 种格式之间支持任意互转，总计 20 种转换路径。



#### **完整转换路径矩阵**



| 源格式 | 目标格式 | 是否可逆 | 说明 |
|-|-|-|-|
| ENB | IWB | ✅ | ENB 格式转换为 IWB 格式 |
| ENB | ENBX | ✅ | ENB 格式转换为 ENBX 格式 |
| ENB | Notebook | ✅ | ENB 格式转换为 Notebook 格式 |
| ENB | Flipchart | ✅ | ENB 格式转换为 Flipchart 格式 |
| IWB | ENB | ✅ | IWB 格式转换为 ENB 格式 |
| IWB | ENBX | ✅ | IWB 格式转换为 ENBX 格式 |
| IWB | Notebook | ✅ | IWB 格式转换为 Notebook 格式 |
| IWB | Flipchart | ✅ | IWB 格式转换为 Flipchart 格式 |
| ENBX | ENB | ✅ | ENBX 格式转换为 ENB 格式 |
| ENBX | IWB | ✅ | ENBX 格式转换为 IWB 格式 |
| ENBX | Notebook | ✅ | ENBX 格式转换为 Notebook 格式 |
| ENBX | Flipchart | ✅ | ENBX 格式转换为 Flipchart 格式 |
| Notebook | ENB | ✅ | Notebook 格式转换为 ENB 格式 |
| Notebook | IWB | ✅ | Notebook 格式转换为 IWB 格式 |
| Notebook | ENBX | ✅ | Notebook 格式转换为 ENBX 格式 |
| Notebook | Flipchart | ✅ | Notebook 格式转换为 Flipchart 格式 |
| Flipchart | ENB | ✅ | Flipchart 格式转换为 ENB 格式 |
| Flipchart | IWB | ✅ | Flipchart 格式转换为 IWB 格式 |
| Flipchart | ENBX | ✅ | Flipchart 格式转换为 ENBX 格式 |
| Flipchart | Notebook | ✅ | Flipchart 格式转换为 Notebook 格式 |



#### **转换路径分类**



##### **按源格式分类**



**从 ENB 格式转换 (4 种):**

\- ENB → IWB

\- ENB → ENBX

\- ENB → Notebook

\- ENB → Flipchart



**从 IWB 格式转换 (4 种):**

\- IWB → ENB

\- IWB → ENBX

\- IWB → Notebook

\- IWB → Flipchart



**从 ENBX 格式转换 (4 种):**

\- ENBX → ENB

\- ENBX → IWB

\- ENBX → Notebook

\- ENBX → Flipchart



**从 Notebook 格式转换 (4 种):**

\- Notebook → ENB

\- Notebook → IWB

\- Notebook → ENBX

\- Notebook → Flipchart



**从 Flipchart 格式转换 (4 种):**

\- Flipchart → ENB

\- Flipchart → IWB

\- Flipchart → ENBX

\- Flipchart → Notebook



##### **按转换复杂度分类**



**同系列格式转换 (推荐):**

\- ENB ↔ ENBX: 同一系列，转换效果最佳

\- IWB ↔ Notebook: 同一厂商，兼容性好



**跨系列格式转换:**

\- ENB ↔ IWB: 不同厂商格式，功能可能受限

\- ENB ↔ Flipchart: 跨平台转换，部分功能可能降级

\- ENBX ↔ Notebook: 新旧格式互转



**往返转换测试:**

建议定期进行往返转换测试（格式 A → 格式 B → 格式 A），验证数据完整性。

---

### **附录 C: 平台检测详细实现**



#### **C.1 PlatformDetector 完整代码**

```C++
class PlatformDetector {
  /**
   * 检测当前运行平台
   * 优先使用构建时环境变量，失败则使用运行时检测
   */
  detect(): PlatformType {
    // 1. 优先使用构建时环境变量
    if (process.env.PLATFORM) {
      const platform = process.env.PLATFORM as PlatformType;
      if (['web', 'electron', 'node'].includes(platform)) {
        return platform;
      }
      console.warn(`Invalid PLATFORM env var: ${platform}, falling back to runtime detection`);
    }

    // 2. 运行时检测
    return this.detectAtRuntime();
  }

  /**
   * 运行时平台检测
   * 检测顺序：Electron → Web → Node
   */
  private detectAtRuntime(): PlatformType {
    // Electron - 优先检测（Electron 环境也包含 process 对象）
    if (typeof process !== 'undefined' && process.versions?.electron) {
      return 'electron';  // Electron 使用 Node 适配器
    }

    // Web - 浏览器环境
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      return 'web';
    }

    // Node - 纯 Node.js 环境
    if (typeof process !== 'undefined' && process.versions?.node) {
      return 'node';
    }

    throw new Error('无法检测平台环境，请手动设置 process.env.PLATFORM');
  }
}
```



#### **C.2 使用示例**



```TypeScript

// 自动检测
const detector = new PlatformDetector();
const platform = detector.detect(); // 'web' | 'electron' | 'node'

// 手动指定（构建时）
// process.env.PLATFORM = 'web';
```



---



### **附录 D: 文件适配层核心实现**



#### **D.1 类型守卫**

```Python
// 类型定义
type PlatformType = 'web' | 'electron' | 'node';
type FileInput = File | Buffer;

// 类型守卫：判断是否为 File 对象
function isFile(input: FileInput): input is File {
  return typeof (input as File).arrayBuffer === 'function';
}

// 类型守卫：判断是否为 Buffer
function isBuffer(input: FileInput): input is Buffer {
  return Buffer.isBuffer(input);
}
```



#### **D.2 WebPlatformAdapter 完整实现**

```TypeScript

/**
 * Web 浏览器环境适配器
 * 使用 File API 和 Blob API 进行文件操作
 */
class WebPlatformAdapter implements IPlatformAdapter {
  readonly platform: PlatformType = 'web';

  /**
   * 读取文件内容
   * 支持 File 对象和 Buffer（虽然 Web 环境通常不会遇到 Buffer）
   */
  async readFile(file: FileInput): Promise<ArrayBuffer> {
    if (isFile(file)) {
      return await file.arrayBuffer();
    }
    // 兜底处理（理论上 Web 环境不会传入 Buffer）
    return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  }

  /**
   * 写入文件（触发浏览器下载）
   */
  async writeFile(fileName: string, data: ArrayBuffer): Promise<void> {
    const blob = new Blob([data], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);

    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /**
   * 获取临时路径（Web 环境返回虚拟路径）
   */
  getTempPath(): string {
    return `/tmp/${Date.now()}`;
  }

  /**
   * 判断是否能处理输入
   */
  canHandle(input: unknown): input is FileInput {
    return isFile(input) || isBuffer(input);
  }
}
```



#### **D.3 NodePlatformAdapter 完整实现**

```TypeScript

import fs from 'fs/promises';
import path from 'path';

/**
 * Node/Electron 环境适配器
 * 使用 fs 模块进行文件操作
 */
class NodePlatformAdapter implements IPlatformAdapter {
  readonly platform: PlatformType = 'node';

  /**
   * 读取文件内容
   * 仅支持 Buffer，Web File 对象会抛出错误
   */
  async readFile(file: FileInput): Promise<ArrayBuffer> {
    if (isBuffer(file)) {
      // 创建独立的 ArrayBuffer 视图，避免共享内存问题
      return file.buffer.slice(
        file.byteOffset,
        file.byteOffset + file.byteLength
      );
    }
    throw new Error('Node 环境不支持 File 对象，请使用 Buffer');
  }

  /**
   * 写入文件到文件系统
   */
  async writeFile(filePath: string, data: ArrayBuffer): Promise<void> {
    // 确保目录存在
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });

    // 写入文件
    await fs.writeFile(filePath, Buffer.from(data));
  }

  /**
   * 获取临时文件路径
   */
  getTempPath(): string {
    const os = require('os');
    return path.join(os.tmpdir(), `board-parser-${Date.now()}`);
  }

  /**
   * 判断是否能处理输入
   */
  canHandle(input: unknown): input is FileInput {
    return isBuffer(input);
  }
}
```

---



### **附录 E: 错误处理策略详解**



#### **E.1 错误类型定义**

```TypeScript

/**
 * 格式不支持错误
 */
class FormatNotSupportedError extends Error {
  constructor(
    public format: string,
    public file?: string
  ) {
    super(`Format '${format}' is not supported.${file ? ` File: ${file}` : ''}`);
    this.name = 'FormatNotSupportedError';
    // 保持原型链
    Object.setPrototypeOf(this, FormatNotSupportedError.prototype);
  }
}

/**
 * 文件损坏错误
 */
class FileCorruptedError extends Error {
  constructor(
    public file: string,
    public reason: string
  ) {
    super(`File '${file}' is corrupted: ${reason}`);
    this.name = 'FileCorruptedError';
    Object.setPrototypeOf(this, FileCorruptedError.prototype);
  }
}

/**
 * 资源缺失错误
 */
class ResourceMissingError extends Error {
  constructor(
    public resourceId: string,
    public resourceType?: 'image' | 'audio' | 'video' | 'font'
  ) {
    super(
      `Resource '${resourceId}' is missing or cannot be loaded.` +
      (resourceType ? ` Type: ${resourceType}` : '')
    );
    this.name = 'ResourceMissingError';
    Object.setPrototypeOf(this, ResourceMissingError.prototype);
  }
}
```





#### **E.2 错误处理配置**

```SQL

/**
 * 错误处理模式
 */
type ErrorHandlingMode = 'strict' | 'tolerant' | 'fallback';

/**
 * 错误处理配置接口
 */
interface ErrorHandlerConfig {
  /**
   * 处理模式
   * - strict: 严格模式，任何错误立即抛出
   * - tolerant: 容错模式，跳过错误继续处理
   * - fallback: 降级模式，使用默认值替代
   */
  mode: ErrorHandlingMode;

  /**
   * 资源缺失回调
   * 返回替代资源 URL 或 null（跳过）
   */
  onResourceMissing?: (resourceId: string) => string | null;

  /**
   * 转换错误回调
   * 返回修正后的元素或 undefined（跳过）
   */
  onTransformError?: (element: any, error: Error) => any | undefined;

  /**
   * 是否记录错误日志
   */
  logErrors?: boolean;

  /**
   * 自定义日志记录器
   */
  logger?: {
    error: (message: string, ...args: any[]) => void;
    warn: (message: string, ...args: any[]) => void;
  };
}
```



#### **E.3 错误处理器实现**

```TypeScript

/**
 * 统一错误处理器
 */
class ErrorHandler {
  constructor(private config: ErrorHandlerConfig) {}

  /**
   * 处理格式不支持错误
   */
  handleFormatNotSupported(format: string, file?: string): never {
    const error = new FormatNotSupportedError(format, file);
    this.logError('Format not supported', error);
    throw error;
  }

  /**
   * 处理文件损坏错误
   */
  handleFileCorrupted(file: string, reason: string): never {
    const error = new FileCorruptedError(file, reason);
    this.logError('File corrupted', error);
    throw error;
  }

  /**
   * 处理资源缺失错误
   */
  handleResourceMissing(resourceId: string, type?: 'image' | 'audio' | 'video' | 'font'): string | null {
    const error = new ResourceMissingError(resourceId, type);

    if (this.config.mode === 'strict') {
      this.logError('Resource missing', error);
      throw error;
    }

    if (this.config.mode === 'tolerant') {
      this.logWarn('Skipping missing resource', error);
      return null;  // 跳过该资源
    }

    // fallback 模式
    if (this.config.onResourceMissing) {
      const fallbackUrl = this.config.onResourceMissing(resourceId);
      this.logWarn(`Using fallback for resource: ${resourceId}`);
      return fallbackUrl;
    }

    this.logWarn('Skipping missing resource', error);
    return null;
  }

  /**
   * 处理元素转换错误
   */
  handleTransformError(element: any, error: Error): any | undefined {
    if (this.config.mode === 'strict') {
      throw error;
    }

    if (this.config.mode === 'tolerant') {
      this.logWarn('Skipping element due to transform error', error);
      return undefined;  // 跳过该元素
    }

    // fallback 模式
    if (this.config.onTransformError) {
      const fallbackElement = this.config.onTransformError(element, error);
      this.logWarn(`Using fallback for element: ${element?.id || 'unknown'}`);
      return fallbackElement;
    }

    this.logWarn('Skipping element due to transform error', error);
    return undefined;
  }

  private logError(message: string, error: Error) {
    if (this.config.logErrors !== false) {
      const logger = this.config.logger || console;
      logger.error(`[ErrorHandler] ${message}`, error);
    }
  }

  private logWarn(message: string, error: Error) {
    if (this.config.logErrors !== false) {
      const logger = this.config.logger || console;
      logger.warn(`[ErrorHandler] ${message}`, error);
    }
  }
}
```



#### **E.4 使用示例**

```JavaScript
// 创建错误处理器
const errorHandler = new ErrorHandler({
  mode: 'fallback',
  logErrors: true,
  onResourceMissing: (resourceId) => {
    // 返回默认占位图
    return '/assets/placeholder.png';
  },
  onTransformError: (element, error) => {
    // 返回默认文本元素
    return {
      type: 'text',
      data: { content: '[内容无法显示]', x: 0, y: 0 }
    };
  }
});

// 处理资源缺失
const imageUrl = errorHandler.handleResourceMissing('missing-img.png', 'image');
// 严格模式：抛出异常
// 容错模式：返回 null
// 降级模式：返回 '/assets/placeholder.png'
```

---



### **附录 F: 资源管理层详细实现**



#### **F.1 类型定义**

```ProtoBuf
/**
 * 资源路径配置
 */
interface ResourcePaths {
  images?: string;   // 图片资源文件夹路径
  audio?: string;    // 音频资源文件夹路径
  video?: string;    // 视频资源文件夹路径
  fonts?: string;    // 字体资源文件夹路径
}
```



#### **F.2 FormatResourceConfig 完整实现**

````Java
```typescript
/**
 * 格式资源配置管理器
 * 为每种文件格式提供预配置的资源路径
 */
class FormatResourceConfig {
  private static readonly DEFAULT_PATHS: Record<FormatType, ResourcePaths> = {
    enb: {
      images: 'Resources/',
      audio: 'Resources/audio/',
      video: 'Resources/video/',
      fonts: 'Resources/fonts/',
    },
    iwb: {
      images: 'assets/images/',
      audio: 'assets/audio/',
      video: 'assets/video/',
      fonts: 'assets/fonts/',
    },
    enbx: {
      images: 'media/images/',
      audio: 'media/audio/',
      video: 'media/video/',
      fonts: 'media/fonts/',
    },
    notebook: {
      images: 'images/',
      audio: 'audio/',
      video: 'video/',
      fonts: 'fonts/',
    },
    flipchart: {
      images: 'resources/images/',
      audio: 'resources/audio/',
      video: 'resources/video/',
      fonts: 'resources/fonts/',
    },
  };

  /**
   * 获取指定格式的资源配置
   * @param format 文件格式类型
   * @returns 资源路径配置对象
   */
  get(format: FormatType): ResourcePaths {
    return this.DEFAULT_PATHS[format] || {};
  }

  /**
   * 设置或更新指定格式的资源配置
   * @param format 文件格式类型
   * @param paths 资源路径配置
   */
  set(format: FormatType, paths: ResourcePaths): void {
    this.DEFAULT_PATHS[format] = { ...this.DEFAULT_PATHS[format], ...paths };
  }

  /**
   * 检查格式是否已配置
   * @param format 文件格式类型
   */
  has(format: FormatType): boolean {
    return !!this.DEFAULT_PATHS[format];
  }
}
```
````



#### **F.3 ResourceScanner 完整实现**

```Java
import JSZip from 'jszip';

/**
 * 资源扫描器
 * 动态扫描 ZIP 文件结构，自动识别资源文件夹
 */
class ResourceScanner {
  /**
   * 扫描 ZIP 文件，识别资源文件夹
   * @param zip JSZip 对象
   * @returns 识别到的资源路径配置
   */
  async scan(zip: JSZip): Promise<ResourcePaths> {
    const paths: ResourcePaths = {};
    const files = Object.keys(zip.files);
    const folders = this.extractFolders(files);

    for (const folder of folders) {
      if (this.isImageFolder(folder, files)) {
        paths.images = folder;
      }
      if (this.isAudioFolder(folder, files)) {
        paths.audio = folder;
      }
      if (this.isVideoFolder(folder, files)) {
        paths.video = folder;
      }
      if (this.isFontFolder(folder, files)) {
        paths.fonts = folder;
      }
    }

    return paths;
  }

  /**
   * 从文件列表中提取文件夹列表
   * @param files ZIP 文件列表
   * @returns 文件夹路径数组
   */
  private extractFolders(files: string[]): string[] {
    const folderSet = new Set<string>();

    for (const file of files) {
      const parts = file.split('/');
      // 逐级构建文件夹路径
      for (let i = 0; i < parts.length - 1; i++) {
        const folderPath = parts.slice(0, i + 1).join('/') + '/';
        folderSet.add(folderPath);
      }
    }

    return Array.from(folderSet);
  }

  /**
   * 判断文件夹是否为图片资源文件夹
   * @param folder 文件夹路径
   * @param files 所有文件列表
   */
  private isImageFolder(folder: string, files: string[]): boolean {
    const imageExts = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.svg', '.webp'];
    return files.some(f =>
      f.startsWith(folder) && imageExts.some(ext => f.toLowerCase().endsWith(ext))
    );
  }

  /**
   * 判断文件夹是否为音频资源文件夹
   * @param folder 文件夹路径
   * @param files 所有文件列表
   */
  private isAudioFolder(folder: string, files: string[]): boolean {
    const audioExts = ['.mp3', '.wav', '.ogg', '.aac', '.m4a', '.flac'];
    return files.some(f =>
      f.startsWith(folder) && audioExts.some(ext => f.toLowerCase().endsWith(ext))
    );
  }

  /**
   * 判断文件夹是否为视频资源文件夹
   * @param folder 文件夹路径
   * @param files 所有文件列表
   */
  private isVideoFolder(folder: string, files: string[]): boolean {
    const videoExts = ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm', '.mkv'];
    return files.some(f =>
      f.startsWith(folder) && videoExts.some(ext => f.toLowerCase().endsWith(ext))
    );
  }

  /**
   * 判断文件夹是否为字体资源文件夹
   * @param folder 文件夹路径
   * @param files 所有文件列表
   */
  private isFontFolder(folder: string, files: string[]): boolean {
    const fontExts = ['.ttf', '.otf', '.woff', '.woff2', '.eot'];
    return files.some(f =>
      f.startsWith(folder) && fontExts.some(ext => f.toLowerCase().endsWith(ext))
    );
  }
}
```





#### **F.4 综合使用示例**

````C++
```typescript
// 初始化
const config = new FormatResourceConfig();
const scanner = new ResourceScanner();

// 方式1：使用配置（已知格式）
const format = 'enb';
const paths1 = config.get(format);
// 结果：{ images: 'Resources/', audio: 'Resources/audio/', ... }

// 方式2：动态扫描（未知格式或路径不确定）
const zip = await JSZip.loadAsync(fileBuffer);
const paths2 = await scanner.scan(zip);
// 结果：{ images: 'media/', audio: 'media/audio/', ... }

// 方式3：配置优先，扫描兜底
async function getResourcePaths(zip: JSZip, format: FormatType): Promise<ResourcePaths> {
  // 优先使用配置
  if (config.has(format)) {
    return config.get(format);
  }

  // 配置不存在，动态扫描
  console.warn(`No config for format '${format}', scanning...`);
  return await scanner.scan(zip);
}

// 使用示例
const paths = await getResourcePaths(zip, 'enb');
console.log(`Images: ${paths.images}`);
console.log(`Audio: ${paths.audio}`);
```
````



#### **F.5 资源管理器集成**



````Java
```typescript
/**
 * 资源管理器接口
 */
interface IResourceManager {
  /**
   * 处理 ZIP 文件中的资源
   * @param zip JSZip 对象
   * @param paths 资源路径配置
   * @param format 文件格式
   */
  handleResources(
    zip: JSZip,
    paths: ResourcePaths,
    format: FormatType
  ): Promise<ResourceMap>;
}

/**
 * 资源管理器基类
 */
abstract class BaseResourceManager implements IResourceManager {
  constructor(
    protected config: FormatResourceConfig,
    protected scanner: ResourceScanner
  ) {}

  /**
   * 处理资源（模板方法）
   */
  async handleResources(
    zip: JSZip,
    paths: ResourcePaths,
    format: FormatType
  ): Promise<ResourceMap> {
    // 配置优先，扫描兜底
    const resourcePaths = paths || await this.scanner.scan(zip);

    // 提取和上传/保存资源
    const resourceMap: ResourceMap = {};
    await this.extractResources(zip, resourcePaths, resourceMap);

    return resourceMap;
  }

  /**
   * 提取资源的抽象方法，由子类实现
   */
  protected abstract extractResources(
    zip: JSZip,
    paths: ResourcePaths,
    map: ResourceMap
  ): Promise<void>;
}

/**
 * Web 环境资源管理器
 */
class WebResourceManager extends BaseResourceManager {
  protected async extractResources(
    zip: JSZip,
    paths: ResourcePaths,
    map: ResourceMap
  ): Promise<void> {
    // 上传到 CDN/服务器
    for (const [type, folder] of Object.entries(paths)) {
      const files = Object.keys(zip.files).filter(f => f.startsWith(folder));
      for (const file of files) {
        const blob = await zip.files[file].async('blob');
        const url = await this.uploadToServer(blob, file);
        map[file] = url;
      }
    }
  }

  private async uploadToServer(blob: Blob, filename: string): Promise<string> {
    // 实现上传逻辑
    const formData = new FormData();
    formData.append('file', blob, filename);
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });
    const result = await response.json();
    return result.url;
  }
}

/**
 * Node 环境资源管理器
 */
class NodeResourceManager extends BaseResourceManager {
  constructor(
    config: FormatResourceConfig,
    scanner: ResourceScanner,
    private resourceDir: string
  ) {
    super(config, scanner);
  }

  protected async extractResources(
    zip: JSZip,
    paths: ResourcePaths,
    map: ResourceMap
  ): Promise<void> {
    // 保存到本地文件系统
    for (const [type, folder] of Object.entries(paths)) {
      const files = Object.keys(zip.files).filter(f => f.startsWith(folder));
      for (const file of files) {
        const buffer = await zip.files[file].async('nodebuffer');
        const localPath = path.join(this.resourceDir, file);
        await fs.mkdir(path.dirname(localPath), { recursive: true });
        await fs.writeFile(localPath, buffer);
        map[file] = `local-resource:///${localPath}`;
      }
    }
  }
}
```
````

---



**## 8. 总结**



本设计文档提出了一个支持多种白板文件格式互转的架构方案,核心特点包括:



1. **星型架构** - 通过统一的 EnbBoardDocument 中间格式简化转换逻辑

2. **独立处理器** - 每个格式独立维护,易于扩展

3. **数据保留** - \_raw 字段确保往返转换零损失

4. **混合映射** - 配置驱动 + 代码实现,平衡灵活性和可维护性

5. **平台兼容** - 统一适配器接口,支持 Web 和 Node



该架构在满足当前需求的同时,也为未来扩展新格式预留了空间。

---

原文来源：[多格式文件转换架构设计文档](https://cvte.feishu.cn/wiki/W6etwVELhi0ew3kIKDJcEojPn0e)

