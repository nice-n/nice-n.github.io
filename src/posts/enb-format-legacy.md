---
title: "ENB 数据格式规范文档"
date: 2026-12-11
category: ENB 与跨端文件互通
description: "ENB 旧版规范：基础文件结构、XML、资源引用、元素类型与坐标入门。"
keywords: [ENB, 跨端, 文件互通]
---

### 1. 概述



#### 1.1 文档目的



本文档定义了 win-note 白板应用的数据交换格式（ENB），供第三方开发者将数据转换为 ENB 格式后导入到 win-note 画板。



#### 1.2 目标读者



有技术背景的开发者，熟悉以下技术：

- TypeScript / JavaScript
- XML 格式
- ZIP 压缩包结构

#### 1.3 版本说明



| 版本 | 说明 |
|-|-|
| 1.0.0.00 | 当前版本 |

#### 1.4 测试文件

[note-enb-全量元素.enb](/assets/enb-imports/note-enb-all-elements.enb)

(更改为zip格式可解压)

使用地址：note.bytello.com，“打开” OR “保存”



---



### 2. ENB 文件结构



ENB 文件是一个 ZIP 压缩包，包含 XML 配置文件、页面数据和资源文件。



#### 2.1 ZIP 包结构



```text
board.enb
├── Config.xml               # 配置文件
├── Document.xml             # 文档元信息
├── Board.xml                # 画板信息
├── Slides/                  # 页面目录
│   ├── Slide_0.xml          # 第 1 页数据
│   ├── Screenshot_0.png     # 第 1 页缩略图（可选）
│   ├── Slide_1.xml          # 第 2 页数据
│   └── ...
└── Resources/               # 资源文件目录
    ├── image1.png           # 图片资源
    ├── video1.mp4           # 视频资源
    └── ...
```



#### 2.2 文件清单说明



| 文件 | 必填 | 说明 |
|-|-|-|
| Config.xml | 是 | 配置文件，当前为空 |
| Document.xml | 是 | 文档元信息（创建者、版本等） |
| Board.xml | 是 | 画板信息（页面数量、页面 ID 列表） |
| Slides/Slide_N.xml | 是 | 页面数据，N 从 0 开始 |
| Slides/Screenshot_N.png | 否 | 页面缩略图 |
| Resources/\* | 否 | 资源文件（图片、视频、音频等） |



---



### 3. XML 文件规范



#### 3.1 通用 XML 结构



所有 XML 文件使用统一的 `<Package>` 结构：



```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="类型标识">
  <Data>
    <!-- 数据内容 -->
  </Data>
</Package>
```



#### 3.2 Document.xml（文档信息）



```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="DocumentInfo">
  <Data>
    <Creator>Windows</Creator>
    <LastModifiedBy>Windows</LastModifiedBy>
    <CreatedDateTime>2026-03-10T08:00:00.000Z</CreatedDateTime>
    <ModifiedDateTime>2026-03-10T08:00:00.000Z</ModifiedDateTime>
    <CreatedDocumentVersion>1.0.0.00</CreatedDocumentVersion>
    <DocumentVersion>1.0.0.00</DocumentVersion>
    <CreatedAppVersion>1.0.0</CreatedAppVersion>
  </Data>
</Package>
```



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| Creator | string | 是 | 创建者标识，固定值 "Windows" |
| LastModifiedBy | string | 是 | 最后修改者标识 |
| CreatedDateTime | string | 是 | 创建时间，ISO 8601 格式 |
| ModifiedDateTime | string | 是 | 修改时间，ISO 8601 格式 |
| CreatedDocumentVersion | string | 是 | 创建时的文档版本 |
| DocumentVersion | string | 是 | 当前文档版本 |
| CreatedAppVersion | string | 是 | 创建应用版本 |



#### 3.3 Board.xml（画板信息）



```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Board">
  <Data>
    <slideCount>2</slideCount>
    <Slides>page-id-001;page-id-002;</Slides>
  </Data>
</Package>
```



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| slideCount | number | 是 | 页面总数 |
| Slides | string | 是 | 页面 ID 列表，用分号分隔，末尾带分号 |



#### 3.4 Config.xml（配置信息）



```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Config">
  <Data/>
</Package>
```



当前版本 Config.xml 为空配置。



#### 3.5 Slide_N.xml（页面数据）



```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Slide">
  <Data>
    <Id>page-id-001</Id>
    <elementCount>2</elementCount>
    <width>1920</width>
    <height>1080</height>
    <backgroundType>SolidColorBrush</backgroundType>
    <backgroundValue>#FFFFFFFF</backgroundValue>
    <planet>false</planet>
    <Packages>
      <!-- 元素列表 -->
      <Package Type="HardPenStroke">
        <Data>...</Data>
      </Package>
      <Package Type="Picture">
        <Data>...</Data>
      </Package>
    </Packages>
  </Data>
</Package>
```

##### 字段说明

| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| Id | string | 是 | 页面唯一标识，UUID 格式 |
| elementCount | number | 是 | 页面内元素数量 |
| width | number | 是 | 页面宽度（像素） |
| height | number | 是 | 页面高度（像素） |
| backgroundType | string | 是 | 背景类型：SolidColorBrush（纯色）或 ImageBrush（图片） |
| backgroundValue | string | 否 | 纯色背景颜色值，如 `#FFFFFFFF` |
| res_BackgroundImage | string | 否 | 图片背景资源文件名（ImageBrush 时必填） |
| planet | boolean | 否 | 是否显示星球效果 |
| screenshot | string | 否 | 页面缩略图（base64 或 URL） |
| Packages | element | 否 | 元素容器，包含多个 Package 子元素 |



---



---



### 4. TypeScript 类型定义



#### 4.1 顶层结构



```TypeScript
// 文档版本
enum DocumentVersion {
  v1 = '1.0.0.00',
}

// ENB 白板文档
interface EnbBoardDocument {
  documentVersion: DocumentVersion;  // 文档版本
  sceneEnb: SceneEnbData;            // 场景数据
  fileList: string[];                // 资源文件路径列表
}
```



#### 4.2 场景与页面



```TypeScript
// 场景数据
interface SceneEnbData {
  type: 'scene';
  data: {
    slideCount: number;        // 页面数量
    slides: PageEnbData[];     // 页面列表
  };
}

// 背景类型
enum BackgroundType {
  ImageBrush = 'ImageBrush',           // 图片背景
  SolidColorBrush = 'SolidColorBrush', // 纯色背景
}

// 背景数据
interface BackgroundEnbData {
  backgroundType: BackgroundType;
  backgroundValue?: string;          // SolidColorBrush 时为颜色值
  res_BackgroundImage?: string;      // ImageBrush 时为图片路径
  backgroundImageStretch?: string;   // 未使用
  backgroundImageTileMode?: string;  // 未使用
  planet?: boolean;                  // 是否显示星球
  planetPerspective?: string;        // 星球视角
}

// 页面数据
interface PageEnbData {
  type: 'page';
  data: {
    id: string;                      // 页面唯一标识
    elementCount: number;            // 元素数量
    width: number;                   // 页面宽度（像素）
    height: number;                  // 页面高度（像素）
    backgroundType: BackgroundType;  // 背景类型
    backgroundValue?: string;        // 背景颜色值
    res_BackgroundImage?: string;    // 背景图片路径
    planet?: boolean;                // 是否显示星球
    screenshot?: string;             // 页面缩略图（URL 或 base64）
    elements: ElementEnbData[];      // 元素列表
  } & BackgroundEnbData;
}
```



#### 4.3 元素通用结构



```TypeScript
// 元素基础结构
interface EnbBaseData<T = Record<string, any>> {
  type: string;
  data: T & {
    id: string;              // 元素唯一标识
    elementLock?: string;    // 是否锁定，"true" 或 "false"
    groupId?: string;        // 所属分组 ID
  };
}

// 元素数据结构
interface ElementEnbData<T = Record<string, any>> extends EnbBaseData<T & {
  extraWinData?: Partial<ElementData>;  // Win 扩展数据
}> {}

// Win 扩展数据
interface ElementData {
  id?: string;
  type?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  angle?: number;
  zIndex?: string;
  lock?: boolean;
  visible?: boolean;
  groupIds?: string[];
  pageId?: string;
  createdTime?: number;
  updatedTime?: number;
  creatorId?: string;
  updaterId?: string;
}
```



---



### 5. 元素类型定义





#### 5.1 Ink（笔迹）



笔迹元素用于表示手绘线条，支持多种笔类型。



##### TypeScript 类型定义



```TypeScript
// 笔迹类型枚举
enum InkEnbType {
  HardPenStroke = 'HardPenStroke',        // 普通笔
  BambooPenStroke = 'BambooPenStroke',    // 毛笔
  PressurePenStroke = 'PressurePenStroke', // 压感笔
  HighlightPen = 'HighlightPen',          // 荧光笔/透明笔
  SmartBrushStroke = 'SmartBrushStroke',  // 智能笔刷
}

// 笔迹数据
interface Ink {
  id: string;
  foregroundColor: string;     // 笔迹颜色，十六进制格式
  thickness: number;           // 笔迹粗细
  points: string;              // 点坐标序列
  inkType: InkEnbType;         // 笔迹类型
  stylusTipTransform?: string; // 笔尖变换
  widthInfo?: string;          // 宽度信息（压感笔）
  rawPoints?: string;          // 原始点数据
}

// 笔迹 ENB 数据
interface InkEnbData extends ElementEnbData<Ink> {}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | InkEnbType | 是 | 笔迹类型，见枚举值 |
| data.id | string | 是 | 笔迹唯一标识 |
| data.foregroundColor | string | 是 | 笔迹颜色，如 `#FF000000` |
| data.thickness | number | 是 | 笔迹粗细（像素） |
| data.points | string | 是 | 点坐标，格式：`x1,y1;x2,y2;...` |
| data.inkType | InkEnbType | 是 | 与 type 相同 |
| data.stylusTipTransform | string | 否 | 笔尖变换矩阵 |
| data.widthInfo | string | 否 | 压感笔的宽度信息 |
| data.rawPoints | string | 否 | 原始点数据 |



##### XML 示例



```XML
<Package Type="Ink">
  <Data>
    <Id>ink-001</Id>
    <foregroundColor>#FF000000</foregroundColor>
    <Thickness>2</Thickness>
    <points>100,100;150,120;200,110;250,130</points>
    <inkType>HardPenStroke</inkType>
    <isClosed>false</isClosed>
    <lineType>normal</lineType>
    <ElementLock>false</ElementLock>
    <GroupId/>
  </Data>
</Package>
```



---



#### 5.2 Picture（图片）



图片元素用于显示位图图像。



##### TypeScript 类型定义



```TypeScript
// 图片类型
enum ImageShapeType {
  Picture = 'Picture',
}

// 图片 ENB 数据
interface PictureEnbData extends ElementEnbData<{
  res_SourcePath: string;      // 资源路径
  transform: string;           // 变换矩阵
  primaryWidth: number;        // 初始宽度（裁剪前）
  primaryHeight: number;       // 初始高度（裁剪前）
  bitmapWidth: number;         // 最终分辨率宽度
  bitmapHeight: number;        // 最终分辨率高度
  bitmapBright?: number;       // 亮度值
  bitmapContrast?: number;     // 对比度值
  cropRegion?: string;         // 裁剪区域 "x,y,width,height"
  cropImageWidth?: number;     // 原始图片宽度
  cropImageHeight?: number;    // 原始图片高度
  rahmenStyle?: string;        // 边框样式
  hasMask?: boolean;           // 是否有遮罩
  cropMode?: 'Rect' | 'Ellipse'; // 裁剪模式
}> {
  type: ImageShapeType.Picture;
}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | string | 是 | 固定值 "Picture" |
| data.id | string | 是 | 图片唯一标识 |
| data.res_SourcePath | string | 是 | 图片资源文件名 |
| data.transform | string | 是 | 变换矩阵，6 个数值逗号分隔 |
| data.primaryWidth | number | 是 | 元素初始宽度 |
| data.primaryHeight | number | 是 | 元素初始高度 |
| data.bitmapWidth | number | 是 | 最终图片分辨率宽度 |
| data.bitmapHeight | number | 是 | 最终图片分辨率高度 |
| data.bitmapBright | number | 否 | 亮度调整值 |
| data.bitmapContrast | number | 否 | 对比度调整值 |
| data.cropRegion | string | 否 | 裁剪区域 |
| data.cropMode | string | 否 | 裁剪模式：Rect 或 Ellipse |



##### XML 示例



```XML
<Package Type="Picture">
  <Data>
    <Id>image-001</Id>
    <res_SourcePath>photo.png</res_SourcePath>
    <transform>1,0,0,1,100,200</transform>
    <primaryWidth>800</primaryWidth>
    <primaryHeight>600</primaryHeight>
    <bitmapWidth>800</bitmapWidth>
    <bitmapHeight>600</bitmapHeight>
    <ElementLock>false</ElementLock>
    <GroupId/>
  </Data>
</Package>
```



---



#### 5.3 Shape（形状）



形状元素包括平面图形、3D 图形和手绘图形。



##### TypeScript 类型定义



```TypeScript
// 形状类型枚举
enum EnbShapeType {
  // 平面形状
  IsoscelesTriangle = 'IsoscelesTriangle',  // 等腰三角形
  Parallelogram = 'Parallelogram',          // 平行四边形
  Pentagon = 'Pentagon',                    // 五边形
  Rectangle = 'Rectangle',                  // 矩形
  Trapezoidal = 'Trapezoidal',              // 梯形
  Diamond = 'Diamond',                      // 菱形
  Ellipse = 'Ellipse',                      // 椭圆
  RightTriangle = 'RightTriangle',          // 直角三角形
  Flag = 'Flag',                            // 旗帜

  // 3D 形状
  Globe = 'Globe',                          // 球体
  Hemispheroid = 'Hemispheroid',            // 半球体
  Cylinder = 'Cylinder',                    // 圆柱体
  CircularTruncatedCone = 'CircularTruncatedCone', // 圆台
  CircularCone = 'CircularCone',            // 圆锥体
  RectangularPyramid = 'RectangularPyramid', // 矩形底金字塔
  TriangularPyramid = 'TriangularPyramid',  // 三角底金字塔
  Cube = 'Cube',                            // 立方体
  Dihedron = 'Dihedron',                    // 二面体

  // 手绘形状
  SketchShape = 'SketchShape',              // 手绘图形
  IrregularPolygon = 'IrregularPolygon',    // 不规则多边形
}

// 描边类型
enum EnbShapeLineType {
  None = 'None',
  Normal = 'Normal',
  Dash = 'Dash',           // 短虚线
  DotDash = 'DotDash',     // 点划线
  LongDash = 'LongDash',   // 长虚线
  StartArrow = 'StartArrow',
  EndArrow = 'EndArrow',
  DoubleArrow = 'DoubleArrow',
  DoubleDotArrow = 'DoubleDotArrow',
  StartDotArrow = 'StartDotArrow',
  EndDotArrow = 'EndDotArrow',
}

// 多边形数据
interface PolygonEnbData extends ElementEnbData<{
  foregroundColor: string;           // 描边颜色
  backgroundColor?: string;          // 填充颜色
  thickness: number | null;          // 描边宽度
  transform: string;                 // 变换矩阵
  lineType?: EnbShapeLineType;       // 描边类型
  points: string;                    // 顶点坐标
  isClosed?: boolean;                // 是否闭合
  isCircumcircleVisible?: boolean;   // 等腰三角形：显示外接圆
  isInCircleVisible?: boolean;       // 等腰三角形：显示内切圆
}> {
  type: EnbShapeType;
}

// 椭圆数据
interface EllipseEnbData extends ElementEnbData<{
  foregroundColor: string;
  backgroundColor?: string;
  thickness: number | null;
  transform: string;
  lineType?: EnbShapeLineType;
  startPoint: string;                // 起点 "x,y"
  endPoint: string;                  // 终点 "x,y"
  isCenterVisible: boolean;          // 显示圆心
  isRadiusVisible: boolean;          // 显示半径
}> {
  type: EnbShapeType.Ellipse;
}

// 手绘图形数据
interface SketchShapeEnbData extends ElementEnbData<{
  foregroundColor: string;
  thickness: number | null;
  transform: string;
  sketch_name: string;               // 图形名称
  pathGroup: string;                 // 路径数据
}> {
  type: EnbShapeType.SketchShape;
}
```



##### 字段说明（多边形）



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | EnbShapeType | 是 | 形状类型 |
| data.id | string | 是 | 形状唯一标识 |
| data.foregroundColor | string | 是 | 描边颜色 |
| data.backgroundColor | string | 否 | 填充颜色 |
| data.thickness | number | 否 | 描边宽度 |
| data.transform | string | 是 | 变换矩阵 |
| data.lineType | EnbShapeLineType | 否 | 描边样式 |
| data.points | string | 是 | 顶点坐标，格式：`x1,y1;x2,y2;...` |



##### XML 示例



```XML
<!-- 矩形 -->
<Package Type="Rectangle">
  <Data>
    <Id>shape-001</Id>
    <foregroundColor>#FF000000</foregroundColor>
    <backgroundColor>#FFFFFFFF</backgroundColor>
    <Thickness>2</Thickness>
    <transform>1,0,0,1,100,100</transform>
    <lineType>Normal</lineType>
    <points>0,0;200,0;200,100;0,100</points>
    <isClosed>true</isClosed>
    <isCircumcircleVisible>false</isCircumcircleVisible>
    <ElementLock>false</ElementLock>
    <GroupId/>
  </Data>
</Package>

<!-- 椭圆 -->
<Package Type="Ellipse">
  <Data>
    <Id>ellipse-001</Id>
    <foregroundColor>#FF000000</foregroundColor>
    <backgroundColor/>
    <Thickness>2</Thickness>
    <transform>1,0,0,1,300,200</transform>
    <lineType>Normal</lineType>
    <startPoint>300,200</startPoint>
    <endPoint>500,300</endPoint>
    <isCenterVisible>false</isCenterVisible>
    <isRadiusVisible>false</isRadiusVisible>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.4 RichText（文本/文本框）



文本元素用于显示富文本内容。



##### TypeScript 类型定义



```TypeScript
// 文本类型
enum TextEnbType {
  Text = 'RichText',
}

// 文本 ENB 数据
interface TextEnbData extends ElementEnbData<{
  x: number;              // x 坐标
  y: number;              // y 坐标
  width: number;          // 原始宽度
  height: number;         // 原始高度
  richText_HTML: string;  // 富文本 HTML 内容
  transform: string;      // 变换矩阵
  text: string;           // 纯文本内容
  typeFace: string;       // 字体类型
}> {
  type: TextEnbType.Text;
}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | string | 是 | 固定值 "RichText" |
| data.id | string | 是 | 文本唯一标识 |
| data.x | number | 是 | 文本框左上角 x 坐标 |
| data.y | number | 是 | 文本框左上角 y 坐标 |
| data.width | number | 是 | 文本框宽度 |
| data.height | number | 是 | 文本框高度 |
| data.richText_HTML | string | 是 | 富文本 HTML 内容 |
| data.transform | string | 是 | 变换矩阵 |
| data.text | string | 是 | 纯文本内容（用于搜索） |
| data.typeFace | string | 否 | 字体名称 |



##### XML 示例



```XML
<Package Type="RichText">
  <Data>
    <Id>text-001</Id>
    <x>100</x>
    <y>200</y>
    <width>300</width>
    <height>50</height>
    <richText_HTML>&lt;p&gt;Hello &lt;b&gt;World&lt;/b&gt;&lt;/p&gt;</richText_HTML>
    <transform>1,0,0,1,0,0</transform>
    <text>Hello World</text>
    <typeFace>Arial</typeFace>
    <ElementLock>false</ElementLock>
    <GroupId/>
  </Data>
</Package>
```



---



#### 5.5 Video（视频）



视频元素用于播放视频文件。



##### TypeScript 类型定义



```TypeScript
// 视频类型
enum VideoEnbType {
  Video = 'Video',
  video = 'video',
}

// 视频 ENB 数据
interface VideoEnbData extends ElementEnbData<{
  id: string;
  groupId: string;
  x: string;
  y: string;
  width: string;
  height: string;
  transform: string;
  title: string;
  res_SourcePath: string;  // 视频资源路径
}> {}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | string | 是 | "Video" 或 "video" |
| data.id | string | 是 | 视频唯一标识 |
| data.x | string | 是 | x 坐标 |
| data.y | string | 是 | y 坐标 |
| data.width | string | 是 | 宽度 |
| data.height | string | 是 | 高度 |
| data.transform | string | 是 | 变换矩阵 |
| data.title | string | 否 | 视频标题 |
| data.res_SourcePath | string | 是 | 视频资源文件名 |



##### XML 示例



```XML
<Package Type="Video">
  <Data>
    <Id>video-001</Id>
    <groupId/>
    <x>100</x>
    <y>100</y>
    <width>640</width>
    <height>480</height>
    <transform>1,0,0,1,0,0</transform>
    <title>演示视频</title>
    <res_SourcePath>demo.mp4</res_SourcePath>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.6 Audio（音频）



音频元素用于播放音频文件。



##### TypeScript 类型定义



```TypeScript
// 音频类型
enum AudioEnbType {
  Audio = 'Audio',
}

// 音频 ENB 数据
interface AudioEnbData extends ElementEnbData<{
  id: string;
  groupId: string;
  x: string;
  y: string;
  width: string;
  height: string;
  transform: string;
  title: string;
  res_SourcePath: string;  // 音频资源路径
}> {}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | string | 是 | 固定值 "Audio" |
| data.id | string | 是 | 音频唯一标识 |
| data.x | string | 是 | x 坐标 |
| data.y | string | 是 | y 坐标 |
| data.width | string | 是 | 宽度 |
| data.height | string | 是 | 高度 |
| data.transform | string | 是 | 变换矩阵 |
| data.title | string | 否 | 音频标题 |
| data.res_SourcePath | string | 是 | 音频资源文件名 |



##### XML 示例



```XML
<Package Type="Audio">
  <Data>
    <Id>audio-001</Id>
    <groupId/>
    <x>100</x>
    <y>100</y>
    <width>200</width>
    <height>50</height>
    <transform>1,0,0,1,0,0</transform>
    <title>背景音乐</title>
    <res_SourcePath>bgm.mp3</res_SourcePath>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```





---



#### 5.7 PPT（幻灯片）



PPT 元素用于嵌入 PowerPoint 幻灯片内容。



##### TypeScript 类型定义



```TypeScript
// PPT 类型
enum PptEnbType {
  PPT = 'ppt',
}

// PPT ENB 数据
interface PptEnbData extends ElementEnbData<{
  slides: Array<{
    // 幻灯片页面数据
  }>;
}> {
  type: PptEnbType.PPT;
}
```



##### XML 示例



```XML
<Package Type="ppt">
  <Data>
    <Id>ppt-001</Id>
    <slides>...</slides>
    <ElementLock>false</ElementLock>
    <GroupId/>
  </Data>
</Package>
```



---



#### 5.8 Mind（脑图）



脑图元素用于显示思维导图结构。



##### TypeScript 类型定义



```TypeScript
// 脑图类型
enum MindEnbType {
  Mind = 'Mind',
}

// 节点内容类型
enum MindNodeCtxType {
  Text = 'Text',
  Ink = 'Ink',
}

// 节点位置
enum SideType {
  Left = 'LEFT',
  Right = 'RIGHT',
}

// 文本项
interface TextItem {
  text: string;
  foregroundColor: string;
  typeFace?: string;
}

// 脑图节点
interface EnbMindNode {
  expanded: string;                  // 是否被展开，"true" 或 "false"
  side: SideType;                    // 节点所在侧
  nodeType: MindNodeCtxType;         // 内容类型
  ink?: Ink[] | null;                // 笔迹数据（Ink 类型时）
  textItem?: TextItem | TextItem[];  // 文本数据（Text 类型时）
  children?: {
    node?: EnbMindNode[] | EnbMindNode;
  };
}

// 脑图 ENB 数据
interface MindEnbData extends ElementEnbData<{
  mindType?: string;
  foregroundColor?: string;
  x?: number;
  y?: number;
  transform: string;
  children: {
    node?: EnbMindNode[] | EnbMindNode;
  };
  node: EnbMindNode;
}> {
  type: MindEnbType.Mind;
}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | string | 是 | 固定值 "Mind" |
| data.id | string | 是 | 脑图唯一标识 |
| data.transform | string | 是 | 变换矩阵 |
| data.node | EnbMindNode | 是 | 根节点数据 |
| data.children | object | 是 | 子节点容器 |



##### XML 示例



```XML
<Package Type="Mind">
  <Data>
    <Id>mind-001</Id>
    <MindType>MindMap</MindType>
    <X>2809.87</X>
    <Y>378.94</Y>
    <transform>1,0,0,1,500,300</transform>
    <node>
      <expanded>true</expanded>
      <side>RIGHT</side>
      <nodeType>Text</nodeType>
      <textItem>
        <text>中心主题</text>
        <foregroundColor>#FF000000</foregroundColor>
      </textItem>
    </node>
    <children>
      <node>...</node>
    </children>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.9 Section（区域）



信息块元素用于在画板上创建分区区域。



##### TypeScript 类型定义



```TypeScript
// 信息块类型
enum SectionEnbType {
  Section = 'section',
}

// 信息块 ENB 数据
interface SectionEnbData extends ElementEnbData<{
  x: string;
  y: string;
  width: string;
  height: string;
  fill?: string;
  sectionRatio: number;   // 显示比例
}> {}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | string | 是 | 固定值 "section" |
| data.id | string | 是 | 信息块唯一标识 |
| data.x | string | 是 | x 坐标 |
| data.y | string | 是 | y 坐标 |
| data.width | string | 是 | 宽度 |
| data.height | string | 是 | 高度 |
| data.fill | string | 否 | 填充颜色 |
| data.sectionRatio | number | 是 | 显示比例 |



##### XML 示例



```XML
<Package Type="section">
  <Data>
    <Id>section-001</Id>
    <x>100</x>
    <y>100</y>
    <width>800</width>
    <height>600</height>
    <sectionRatio>1.0</sectionRatio>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.10 Table（表格）



表格元素用于显示表格数据。



##### TypeScript 类型定义



```TypeScript
// 表格类型
enum SheetType {
  Table = 'Table',
  Cell = 'Cell',
}

// 表格 ENB 数据
interface SheetEnbData extends ElementEnbData<{
  foregroundColor: string;  // 前景色
  headColor: string;        // 表头颜色
  frameColor: string;       // 边框颜色
  points: string;           // 表格顶点坐标
  verticalLine: string;     // 垂直分割线
  horizontalLine: string;   // 水平分割线
  miniCellPoints: string;   // 单元格坐标
  contentIds: any;          // 内容 ID 映射
}> {
  type: SheetType.Table;
}
```



##### XML 示例



```XML
<Package Type="Table">
  <Data>
    <Id>table-001</Id>
    <foregroundColor>#FF000000</foregroundColor>
    <headColor>#FFE0E0E0</headColor>
    <frameColor>#FF000000</frameColor>
    <points>...</points>
    <verticalLine>...</verticalLine>
    <horizontalLine>...</horizontalLine>
    <miniCellPoints>...</miniCellPoints>
    <contentIds>...</contentIds>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.11 Line（线条）



线条元素包括直线、箭头、虚线、波浪线等。



##### TypeScript 类型定义



```TypeScript
// 线条类型
enum LineEnbType {
  StraightLine = 'StraightLine',   // 直线
  Arrow = 'Arrow',                 // 单箭头
  DoubleArrow = 'DoubleArrow',     // 双箭头
  DottedLine = 'DottedLine',       // 虚线
  WavyLine = 'WavyLine',           // 波浪线
}

// 线条描边类型
enum EnbShapeLineType {
  None = 'None',
  Normal = 'Normal',
  Dash = 'Dash',
  DotDash = 'DotDash',
  LongDash = 'LongDash',
  StartArrow = 'StartArrow',
  EndArrow = 'EndArrow',
  DoubleArrow = 'DoubleArrow',
  DoubleDotArrow = 'DoubleDotArrow',
  StartDotArrow = 'StartDotArrow',
  EndDotArrow = 'EndDotArrow',
}

// 线条 ENB 数据
interface LineEnbData extends ElementEnbData<{
  foregroundColor: string;       // 线条颜色
  thickness: number | null;      // 线条粗细
  lineType: EnbShapeLineType;    // 线条样式
  points: string;                // 点坐标
}> {
  type: LineEnbType;
}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | LineEnbType | 是 | 线条类型 |
| data.id | string | 是 | 线条唯一标识 |
| data.foregroundColor | string | 是 | 线条颜色 |
| data.thickness | number | 否 | 线条粗细 |
| data.lineType | EnbShapeLineType | 是 | 线条样式 |
| data.points | string | 是 | 起点;终点，格式：`x1,y1;x2,y2` |



##### XML 示例



```XML
<Package Type="Arrow">
  <Data>
    <Id>line-001</Id>
    <foregroundColor>#FF000000</foregroundColor>
    <Thickness>2</Thickness>
    <lineType>EndArrow</lineType>
    <points>100,100;300,100</points>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.12 RulerLine（尺规线）



尺规线是带有辅助线功能的直线。



##### TypeScript 类型定义



```TypeScript
// 尺规线类型
enum RulerLineEnbType {
  GuideStraightLine = 'GuideStraightLine',
}

// 尺规线样式
enum RulerLineTypeEnbType {
  Normal = 'Normal',
  Dash = 'Dash',
  None = 'None',
}

// 尺规线 ENB 数据
interface RulerLineEnbData extends ElementEnbData<{
  foregroundColor: string;
  thickness: number | null;
  lineType: RulerLineTypeEnbType;
  points: string;
  IsShowGuide: boolean;    // 是否显示辅助线
  guideLength: number;     // 辅助线长度
  transform: string;
}> {
  type: RulerLineEnbType;
}
```



##### XML 示例



```XML
<Package Type="GuideStraightLine">
  <Data>
    <Id>ruler-001</Id>
    <foregroundColor>#FF000000</foregroundColor>
    <Thickness>1</Thickness>
    <lineType>Normal</lineType>
    <points>0,0;200,0</points>
    <IsShowGuide>true</IsShowGuide>
    <guideLength>50</guideLength>
    <transform>1,0,0,1,100,200</transform>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.13 ArcShape（弧形）



弧形元素用于绘制圆弧。



##### TypeScript 类型定义



```TypeScript
// 弧形类型
enum ArcEnbType {
  ArcShape = 'ArcShape',
}

// 弧形样式
enum ArcTypeEnbType {
  Normal = 'Normal',
  Dash = 'Dash',
  None = 'None',
}

// 弧形 ENB 数据
interface ArcEnbData extends ElementEnbData<{
  _WL_cx: number;              // 圆心 x 坐标
  _WL_cy: number;              // 圆心 y 坐标
  _WL_arcStartAngle: number;   // 起始角度（度）
  _WL_arcSweepAngle: number;   // 扫描角度（度）
  _WL_r: number;               // 半径
  foregroundColor: string;
  thickness: number | null;
  transform: string;
  lineType: ArcTypeEnbType;
  isShowGuide: boolean;        // 是否显示辅助线
  arcType: string;             // 弧线类型
}> {
  type: ArcEnbType;
}
```



##### XML 示例



```XML
<Package Type="ArcShape">
  <Data>
    <Id>arc-001</Id>
    <_WL_cx>200</_WL_cx>
    <_WL_cy>200</_WL_cy>
    <_WL_arcStartAngle>0</_WL_arcStartAngle>
    <_WL_arcSweepAngle>90</_WL_arcSweepAngle>
    <_WL_r>100</_WL_r>
    <foregroundColor>#FF000000</foregroundColor>
    <Thickness>2</Thickness>
    <transform>1,0,0,1,0,0</transform>
    <lineType>Normal</lineType>
    <isShowGuide>false</isShowGuide>
    <arcType>Normal</arcType>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.14 Sticker（便签）



便签元素用于添加注释或备忘。



##### TypeScript 类型定义



```TypeScript
// 便签类型
enum MemoEnbType {
  Sticker = 'Sticker',
}

// 便签 ENB 数据
interface MemoEnbData extends ElementEnbData<{
  transform: string;
  text: string;       // 便签文本内容
  bgColor: number;    // 背景颜色（安卓带符号十进制）
}> {
  type: MemoEnbType.Sticker;
}
```



##### 字段说明



| 字段 | 类型 | 必填 | 说明 |
|-|-|-|-|
| type | string | 是 | 固定值 "Sticker" |
| data.id | string | 是 | 便签唯一标识 |
| data.transform | string | 是 | 变换矩阵 |
| data.text | string | 是 | 便签文本内容 |
| data.bgColor | number | 是 | 背景颜色（安卓带符号十进制整数） |



##### XML 示例



```XML
<Package Type="Sticker">
  <Data>
    <Id>memo-001</Id>
    <transform>1,0,0,1,200,200</transform>
    <text>记事便签</text>
    <bgColor>-256</bgColor>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



> **注意**: `bgColor` 使用安卓的带符号十进制颜色值。例如：黄色为 `-256`。



---



#### 5.15 Svg（SVG 矢量图）



SVG 元素用于嵌入矢量图形。



##### TypeScript 类型定义



```TypeScript
// SVG 类型
enum SvgType {
  SVG = 'Svg',
}

// SVG ENB 数据
interface SvgEnbData extends ElementEnbData<{
  text: string;       // SVG XML 内容
  transform: string;
}> {
  type: SvgType.SVG;
}
```



##### XML 示例



```XML
<Package Type="Svg">
  <Data>
    <Id>svg-001</Id>
    <text>&lt;svg viewBox="0 0 100 100"&gt;&lt;circle cx="50" cy="50" r="40"/&gt;&lt;/svg&gt;</text>
    <transform>1,0,0,1,100,100</transform>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.16 Template（四线三格）



四线三格模板用于英语书写练习。



##### TypeScript 类型定义



```TypeScript
// 四线三格类型
enum FourLinesEnbType {
  Template = 'Template',
}

// 四线三格 ENB 数据
interface FourLinesEnbData extends ElementEnbData<{
  x: number;
  y: number;
  richText_HTML: string;
  transform: string;
  typeface: string;
  foregroundColor: number;   // 四条线颜色（安卓带符号十进制）
  baseLine: number;          // 基线位置
  textSize: number;          // 字体大小
  stroke: number;            // 描边宽度
  backgroundColor: number;   // 背景颜色
  templateUnit: string;      // 模板单位
  expendWidth: number;       // 额外宽度
}> {
  type: FourLinesEnbType.Template;
}
```



##### XML 示例



```XML
<Package Type="Template">
  <Data>
    <Id>template-001</Id>
    <x>100</x>
    <y>100</y>
    <richText_HTML>&lt;p&gt;Hello&lt;/p&gt;</richText_HTML>
    <transform>1,0,0,1,0,0</transform>
    <typeface>Arial</typeface>
    <foregroundColor>-16777216</foregroundColor>
    <baseLine>30</baseLine>
    <textSize>24</textSize>
    <stroke>1</stroke>
    <backgroundColor>0</backgroundColor>
    <templateUnit>px</templateUnit>
    <expendWidth>0</expendWidth>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.17 PeriodicShape（元素周期表）



元素周期表元素用于化学教学。



##### TypeScript 类型定义



```TypeScript
// 元素周期表类型
enum PeriodicEnbType {
  Periodic = 'PeriodicShape',
}

// 元素周期表 ENB 数据
interface PeriodicEnbData extends ElementEnbData<{
  groupId: string;
  periodic_element_expand_height: string;  // 展开后高度
  periodic_element_expand_width: string;   // 展开后宽度
  periodic_element_height: string;         // 默认高度
  periodic_element_width: string;          // 默认宽度
  transform: string;
  x1: string;                              // x 坐标
  y1: string;                              // y 坐标
  periodic_element_text_color: string;     // 文本颜色
  periodic_element_background: string;     // 背景颜色
  periodic_element_type: string;           // 元素类型
  periodic_element_is_expand: string;      // 是否展开
  periodic_element_on_background: string;  // 线条颜色
  periodic_element_data_number: string;    // 原子序数
  periodic_element_data_symbol: string;    // 元素符号
  periodic_element_data_name: string;      // 元素名
  periodic_element_data_mass: string;      // 原子质量
  periodic_element_data_shells: string;    // 核外电子层
  periodic_element_data_structure: string; // 原子电子结构
}> {
  type: PeriodicEnbType.Periodic;
}
```



##### XML 示例



```XML
<Package Type="PeriodicShape">
  <Data>
    <Id>periodic-001</Id>
    <groupId/>
    <periodic_element_expand_height>150</periodic_element_expand_height>
    <periodic_element_expand_width>120</periodic_element_expand_width>
    <periodic_element_height>60</periodic_element_height>
    <periodic_element_width>50</periodic_element_width>
    <transform>1,0,0,1,100,100</transform>
    <x1>100</x1>
    <y1>100</y1>
    <periodic_element_text_color>#FF000000</periodic_element_text_color>
    <periodic_element_background>#FFFFFFFF</periodic_element_background>
    <periodic_element_type>1</periodic_element_type>
    <periodic_element_is_expand>false</periodic_element_is_expand>
    <periodic_element_on_background>#FF000000</periodic_element_on_background>
    <periodic_element_data_number>1</periodic_element_data_number>
    <periodic_element_data_symbol>H</periodic_element_data_symbol>
    <periodic_element_data_name>Hydrogen</periodic_element_data_name>
    <periodic_element_data_mass>1.008</periodic_element_data_mass>
    <periodic_element_data_shells>1</periodic_element_data_shells>
    <periodic_element_data_structure>1s1</periodic_element_data_structure>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.18 FormulaShape（公式）



公式元素用于显示数学公式。



##### TypeScript 类型定义



```TypeScript
// 公式 ENB 数据
interface FormulaEnbData extends ElementEnbData<{
  x: number;
  y: number;
  lateX: string;           // LaTeX 公式
  foregroundColor: string;
  transform: string;
}> {
  type: 'FormulaShape';
}
```



##### XML 示例



```XML
<Package Type="FormulaShape">
  <Data>
    <Id>formula-001</Id>
    <x>100</x>
    <y>100</y>
    <lateX>E=mc^2</lateX>
    <foregroundColor>#FF000000</foregroundColor>
    <transform>1,0,0,1,0,0</transform>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.19 FunctionShape（函数图像）



函数图像元素用于绘制数学函数曲线。



##### TypeScript 类型定义



```TypeScript
// 函数图像类型
enum FxEnbType {
  Fx = 'FunctionShape',
}

// 函数图像 ENB 数据
interface FxEnbData extends ElementEnbData<{
  x: string;
  y: string;
  width: string;
  height: string;
  transform: string;
  text: string;           // 图像 base64
  ids: string;            // 公式 ID 集合（分号分隔）
  lateX: string;          // LaTeX 公式集合（分号分隔）
  colors: string;         // 颜色集合（分号分隔）
}> {
  type: FxEnbType.Fx;
}
```



##### XML 示例



```XML
<Package Type="FunctionShape">
  <Data>
    <Id>fx-001</Id>
    <x>100</x>
    <y>100</y>
    <width>400</width>
    <height>300</height>
    <transform>1,0,0,1,0,0</transform>
    <text>data:image/png;base64,...</text>
    <ids>1;2</ids>
    <lateX>y=x^2;y=sin(x)</lateX>
    <colors>#FFFF0000;#FF00FF00</colors>
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```



---



#### 5.20 PDF（PDF 文档）



PDF 元素用于嵌入 PDF 文档内容。



##### TypeScript 类型定义



```TypeScript
// PDF 类型
enum PdfEnbType {
  Pdf = 'pdf',
}

// PDF ENB 数据（保留完整外存模型）
interface PdfEnbData extends ElementEnbData<any> {
  type: PdfEnbType.Pdf;
}
```



> **注意**: PDF 类型的完整结构较复杂，建议参考实际导出的 ENB 文件。



##### XML 示例



```XML
<Package Type="pdf">
  <Data>
    <Id>pdf-001</Id>
    <!-- PDF 特定字段 -->
    <ElementLock>false</ElementLock>
  </Data>
</Package>
```





---



### 6. 资源文件引用规范



#### 6.1 路径格式



资源文件存放在 `Resources/` 目录下，在 XML 中直接使用文件名引用：



```XML
<res_SourcePath>photo.png</res_SourcePath>
```



#### 6.2 资源路径字段映射



不同元素类型使用不同的资源路径字段：



| 元素类型 | 资源路径字段 | 说明 |
|-|-|-|
| Picture | res_SourcePath | 图片文件名 |
| Video | res_SourcePath | 视频文件名 |
| Audio | res_SourcePath | 音频文件名 |
| Page | res_BackgroundImage | 背景图片文件名 |



#### 6.3 资源文件命名建议



- 使用 UUID 或哈希值命名，保留原始扩展名
- 示例：`a1b2c3d4e5f6.png`、`video_12345.mp4`

---



### 7. 字段校验规则



#### 7.1 通用必填字段



| 层级 | 字段 | 类型 | 说明 |
|-|-|-|-|
| 文档 | documentVersion | string | 固定值 "1.0.0.00" |
| 场景 | type | string | 固定值 "scene" |
| 场景 | slideCount | number | 页面数量 |
| 场景 | slides | array | 页面列表 |
| 页面 | type | string | 固定值 "page"（XML 中为 "Slide"） |
| 页面 | id | string | 页面唯一标识 |
| 页面 | elementCount | number | 元素数量 |
| 页面 | width | number | 页面宽度 |
| 页面 | height | number | 页面高度 |
| 页面 | backgroundType | string | 背景类型 |
| 元素 | type | string | 元素类型标识 |
| 元素 | id | string | 元素唯一标识 |



#### 7.2 格式约束



| 字段类型 | 格式 | 示例 |
|-|-|-|
| 颜色 | `#AARRGGBB` 十六进制 | `#FF000000`（不透明黑色） |
| 坐标点 | `x,y` 逗号分隔 | `100,200` |
| 点序列 | `x1,y1;x2,y2;...` 分号分隔 | `0,0;100,0;100,100` |
| 变换矩阵 | `m11,m12,m21,m22,dx,dy` | `1,0,0,1,100,200` |
| 时间 | ISO 8601 格式 | `2026-03-10T08:00:00.000Z` |
| ID 列表 | 分号分隔，末尾带分号 | `id1;id2;` |



#### 7.3 变换矩阵说明



变换矩阵格式为 6 个数值，逗号分隔：`m11,m12,m21,m22,dx,dy`



| 值 | 说明 |
|-|-|
| m11 | 水平缩放 |
| m12 | 垂直倾斜 |
| m21 | 水平倾斜 |
| m22 | 垂直缩放 |
| dx | 水平平移 |
| dy | 垂直平移 |



常用变换：

- **单位矩阵**: `1,0,0,1,0,0`
- **平移到 (100, 200)**: `1,0,0,1,100,200`
- **缩放 2 倍**: `2,0,0,2,0,0`
- **旋转 90°**: `0,1,-1,0,0,0`

#### 7.4 数据类型注意事项



1. **字符串类型的数值**：部分字段（如 Video 的 x、y、width、height）使用字符串格式
2. **安卓颜色值**：部分字段（如 Sticker 的 bgColor）使用带符号十进制整数
3. **布尔值**：XML 中使用 `"true"` 或 `"false"` 字符串
4. **空值**：使用空字符串或省略字段

---



### 8. 完整示例



#### 8.1 最小化示例



一个包含单个空白页面的 ENB 文件：



**Document.xml**

```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="DocumentInfo">
  <Data>
    <Creator>Windows</Creator>
    <LastModifiedBy>Windows</LastModifiedBy>
    <CreatedDateTime>2026-03-10T08:00:00.000Z</CreatedDateTime>
    <ModifiedDateTime>2026-03-10T08:00:00.000Z</ModifiedDateTime>
    <CreatedDocumentVersion>1.0.0.00</CreatedDocumentVersion>
    <DocumentVersion>1.0.0.00</DocumentVersion>
    <CreatedAppVersion>1.0.0</CreatedAppVersion>
  </Data>
</Package>
```



**Board.xml**

```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Board">
  <Data>
    <slideCount>1</slideCount>
    <Slides>page-001;</Slides>
  </Data>
</Package>
```



**Config.xml**

```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Config">
  <Data/>
</Package>
```



**Slides/Slide_0.xml**

```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Slide">
  <Data>
    <Id>page-001</Id>
    <elementCount>0</elementCount>
    <width>1920</width>
    <height>1080</height>
    <backgroundType>SolidColorBrush</backgroundType>
    <backgroundValue>#FFFFFFFF</backgroundValue>
    <planet>false</planet>
  </Data>
</Package>
```



#### 8.2 完整示例（多页面 + 多元素）



一个包含 2 个页面、多种元素类型的完整示例：



**Document.xml**

```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="DocumentInfo">
  <Data>
    <Creator>Windows</Creator>
    <LastModifiedBy>Windows</LastModifiedBy>
    <CreatedDateTime>2026-03-10T08:00:00.000Z</CreatedDateTime>
    <ModifiedDateTime>2026-03-10T08:30:00.000Z</ModifiedDateTime>
    <CreatedDocumentVersion>1.0.0.00</CreatedDocumentVersion>
    <DocumentVersion>1.0.0.00</DocumentVersion>
    <CreatedAppVersion>1.0.0</CreatedAppVersion>
  </Data>
</Package>
```



**Board.xml**

```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Board">
  <Data>
    <slideCount>2</slideCount>
    <Slides>page-001;page-002;</Slides>
  </Data>
</Package>
```



**Slides/Slide_0.xml**（第一页：包含笔迹、文本、矩形、图片）

```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Slide">
  <Data>
    <Id>page-001</Id>
    <elementCount>4</elementCount>
    <width>1920</width>
    <height>1080</height>
    <backgroundType>SolidColorBrush</backgroundType>
    <backgroundValue>#FFFFFFFF</backgroundValue>
    <planet>false</planet>
    <Packages>
      <!-- 笔迹 -->
      <Package Type="HardPenStroke">
        <Data>
          <Id>ink-001</Id>
          <foregroundColor>#FF000000</foregroundColor>
          <Thickness>2</Thickness>
          <points>100,100;200,150;300,120;400,180</points>
          <inkType>HardPenStroke</inkType>
          <isClosed>false</isClosed>
          <isCircumcircleVisible>false</isCircumcircleVisible>
          <isInCircleVisible>false</isInCircleVisible>
          <lineType>normal</lineType>
          <ElementLock>false</ElementLock>
          <GroupId/>
        </Data>
      </Package>
      <!-- 文本 -->
      <Package Type="RichText">
        <Data>
          <Id>text-001</Id>
          <x>500</x>
          <y>200</y>
          <width>400</width>
          <height>100</height>
          <richText_HTML>&lt;p&gt;&lt;span style="font-size:24px"&gt;欢迎使用 ENB 格式&lt;/span&gt;&lt;/p&gt;</richText_HTML>
          <transform>1,0,0,1,0,0</transform>
          <text>欢迎使用 ENB 格式</text>
          <typeFace>Arial</typeFace>
          <ElementLock>false</ElementLock>
          <GroupId/>
        </Data>
      </Package>
      <!-- 矩形 -->
      <Package Type="Rectangle">
        <Data>
          <Id>shape-001</Id>
          <foregroundColor>#FF0066CC</foregroundColor>
          <backgroundColor>#FFCCE5FF</backgroundColor>
          <Thickness>2</Thickness>
          <transform>1,0,0,1,100,400</transform>
          <lineType>Normal</lineType>
          <points>0,0;300,0;300,150;0,150</points>
          <isClosed>true</isClosed>
          <isCircumcircleVisible>false</isCircumcircleVisible>
          <ElementLock>false</ElementLock>
          <GroupId/>
        </Data>
      </Package>
      <!-- 图片 -->
      <Package Type="Picture">
        <Data>
          <Id>image-001</Id>
          <res_SourcePath>logo.png</res_SourcePath>
          <transform>1,0,0,1,500,400</transform>
          <primaryWidth>200</primaryWidth>
          <primaryHeight>200</primaryHeight>
          <bitmapWidth>200</bitmapWidth>
          <bitmapHeight>200</bitmapHeight>
          <ElementLock>false</ElementLock>
          <GroupId/>
        </Data>
      </Package>
    </Packages>
  </Data>
</Package>
```



**Slides/Slide_1.xml**（第二页：包含视频、箭头、脑图）

```XML
<?xml version="1.0" encoding="utf-8" standalone="yes"?>
<Package Type="Slide">
  <Data>
    <Id>page-002</Id>
    <elementCount>3</elementCount>
    <width>1920</width>
    <height>1080</height>
    <backgroundType>SolidColorBrush</backgroundType>
    <backgroundValue>#FFF5F5F5</backgroundValue>
    <planet>false</planet>
    <Packages>
      <!-- 视频 -->
      <Package Type="Video">
        <Data>
          <Id>video-001</Id>
          <groupId/>
          <x>100</x>
          <y>100</y>
          <width>640</width>
          <height>360</height>
          <transform>1,0,0,1,0,0</transform>
          <title>演示视频</title>
          <res_SourcePath>demo.mp4</res_SourcePath>
          <ElementLock>false</ElementLock>
        </Data>
      </Package>
      <!-- 箭头 -->
      <Package Type="Arrow">
        <Data>
          <Id>arrow-001</Id>
          <foregroundColor>#FFFF0000</foregroundColor>
          <Thickness>3</Thickness>
          <lineType>EndArrow</lineType>
          <points>800,200;1000,200</points>
          <ElementLock>false</ElementLock>
        </Data>
      </Package>
      <!-- 脑图 -->
      <Package Type="Mind">
        <Data>
          <Id>mind-001</Id>
          <transform>1,0,0,1,1100,300</transform>
          <node>
            <expanded>true</expanded>
            <side>RIGHT</side>
            <nodeType>Text</nodeType>
            <textItem>
              <text>中心主题</text>
              <foregroundColor>#FF000000</foregroundColor>
            </textItem>
          </node>
          <children>
            <node>
              <expanded>true</expanded>
              <side>RIGHT</side>
              <nodeType>Text</nodeType>
              <textItem>
                <text>子主题1</text>
                <foregroundColor>#FF000000</foregroundColor>
              </textItem>
            </node>
            <node>
              <expanded>true</expanded>
              <side>RIGHT</side>
              <nodeType>Text</nodeType>
              <textItem>
                <text>子主题2</text>
                <foregroundColor>#FF000000</foregroundColor>
              </textItem>
            </node>
          </children>
          <ElementLock>false</ElementLock>
        </Data>
      </Package>
    </Packages>
  </Data>
</Package>
```



---



### 9. 附录



#### 9.1 元素类型速查表



| 类型标识 | 中文名称 | 说明 |
|-|-|-|
| HardPenStroke | 普通笔 | 笔迹 |
| BambooPenStroke | 毛笔 | 笔迹 |
| PressurePenStroke | 压感笔 | 笔迹 |
| HighlightPen | 荧光笔 | 笔迹 |
| SmartBrushStroke | 智能笔刷 | 笔迹 |
| Picture | 图片 | 位图 |
| Rectangle | 矩形 | 形状 |
| Ellipse | 椭圆 | 形状 |
| IsoscelesTriangle | 等腰三角形 | 形状 |
| RightTriangle | 直角三角形 | 形状 |
| Parallelogram | 平行四边形 | 形状 |
| Trapezoidal | 梯形 | 形状 |
| Diamond | 菱形 | 形状 |
| Pentagon | 五边形 | 形状 |
| Flag | 旗帜 | 形状 |
| Globe | 球体 | 3D 形状 |
| Cube | 立方体 | 3D 形状 |
| Cylinder | 圆柱体 | 3D 形状 |
| CircularCone | 圆锥体 | 3D 形状 |
| SketchShape | 手绘图形 | 形状 |
| IrregularPolygon | 不规则多边形 | 形状 |
| RichText | 文本 | 文本框 |
| Video | 视频 | 媒体 |
| Audio | 音频 | 媒体 |
| ppt | PPT | 文档 |
| Mind | 脑图 | 结构化 |
| section | 信息块 | 分区 |
| Table | 表格 | 数据 |
| StraightLine | 直线 | 线条 |
| Arrow | 箭头 | 线条 |
| DoubleArrow | 双箭头 | 线条 |
| DottedLine | 虚线 | 线条 |
| WavyLine | 波浪线 | 线条 |
| GuideStraightLine | 尺规线 | 辅助 |
| ArcShape | 弧形 | 辅助 |
| Sticker | 便签 | 标注 |
| Svg | SVG 矢量图 | 图形 |
| Template | 四线三格 | 模板 |
| PeriodicShape | 元素周期表 | 教学 |
| FormulaShape | 公式 | 数学 |
| FunctionShape | 函数图像 | 数学 |
| pdf | PDF | 文档 |



#### 9.2 颜色转换说明



**十六进制转安卓带符号十进制**：

```JavaScript
function hexToAndroidColor(hex) {
  // hex 格式: #AARRGGBB
  const value = parseInt(hex.slice(1), 16);
  // 转为带符号 32 位整数
  return value > 0x7FFFFFFF ? value - 0x100000000 : value;
}

// 示例
hexToAndroidColor('#FFFFFF00'); // -256 (黄色)
hexToAndroidColor('#FF000000'); // -16777216 (黑色)
```



**安卓带符号十进制转十六进制**：

```JavaScript
function androidColorToHex(android) {
  // 转为无符号 32 位整数
  const value = android < 0 ? android + 0x100000000 : android;
  // 格式化为 #AARRGGBB
  return '#' + value.toString(16).padStart(8, '0').toUpperCase();
}

// 示例
androidColorToHex(-256);       // '#FFFFFF00' (黄色)
androidColorToHex(-16777216);  // '#FF000000' (黑色)
```

#### 9.3 ExtraWinData

ExtraWinData为win-note内部逻辑，可忽略

---



**文档版本**: 1.0  

**最后更新**: 2026-03-10  

**数据来源**: win-note `data-transform` 模块

**数据整理**：claude code + zhipu GLM

---

原文来源：[ENB 数据格式规范文档](https://cvte.feishu.cn/wiki/JrjZwYnIaiupjVkS9Klc5Ef8nKc)

