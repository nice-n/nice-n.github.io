---
title: React 学习笔记
date: 2026-12-14
category: 学习记录
description: React 学习笔记，涵盖 JSX、组件通信、Hooks、Redux、路由、MobX、TypeScript、性能优化与错误边界。
keywords: [React, JSX, Hooks, Redux, React Router, MobX, TypeScript]
---

{% raw %}
## React介绍

React由Meta公司开发，是一个用于 构建Web和原生交互界面的库

### React的优势

相较于传统基于DOM开发的优势

1. 组件化的开发方式
2. 不错的性能

相较于其它前端框架的优势

1. 丰富的生态
2. 跨平台支持

## 开发环境创建

create-react-app是一个快速创建React开发环境的工具，底层由Webpack构件，封装了配置细节，开箱即用  
执行命令：

```bash
npx create-react-app react-basic
```

1. npx -  Node.js工具命令，查找并执行后续的包命令
2. create-react-app - 核心包（固定写法），用于创建React项目
3. react-basic  React项目的名称（可以自定义）

> 创建React项目的更多方式  
> [https://zh-hans.react.dev/learn/start-a-new-react-project](https://zh-hans.react.dev/learn/start-a-new-react-project)

### 按照业务规范整理项目目录（重点src目录）

![这张图片展示了React项目src目录下各子文件夹的作用说明表格，清晰列出了多个核心文件夹的具体用途：apis文件夹对应接口相关内容，assets文件夹用于存放静态资源，components文件夹承担通用组件的功能，pages文件夹存放页面级组件，router文件夹对应路由Router，store文件夹用于管理Redux状态，utils文件夹则存放各类工具函数。该图片是对文档中“按照业务规范整理项目目录（重点src目录）”这一内容的补充说明，帮助使用者明确src目录下各子模块的定位。](/assets/react-notes/react-01.png)

### 项目中接入scss

安装依赖包

npm install sass -D

这个依赖包的作用如下图所示

![这张图展示了SCSS依赖包的核心作用，内容是从左到右的流程：左侧标注的是style.scss文件，箭头指向中间标注为sass的菱形，再由箭头指向右侧标注的style.css文件，清晰呈现了sass能够将SCSS格式的样式文件转换为CSS格式文件的过程，该图用于辅助说明文档中安装sass依赖包的作用。](/assets/react-notes/react-02.png)

## JSX基础

### 什么是JSX

> 概念：JSX是JavaScript和XMl(HTML)的缩写，表示在JS代码中编写HTML模版结构，它是React中构建UI的方式

```jsx
const message = 'this is message'

function App(){
  return (
    <div>
      <h1>this is title</h1>
      {message}
    </div>
  )
}
```

优势：

1. HTML的声明式模版写法
2. JavaScript的可编程能力

### JSX的本质

> JSX并不是标准的JS语法，它是 JS的语法扩展，浏览器本身不能识别，需要通过解析工具做解析之后才能在浏览器中使用

### JSX高频场景-JS表达式

> 在JSX中可以通过 `大括号语法{}` 识别JavaScript中的表达式，比如常见的变量、函数调用、方法调用等等

1. 使用引号传递字符串
2. 使用JS变量
3. 函数调用和方法调用
4. 使用JavaScript对象

> 注意：if语句、switch语句、变量声明不属于表达式，不能出现在{}中

```jsx
const message = 'this is message'

function getAge(){
  return 18
}

function App(){
  return (
    <div>
      <h1>this is title</h1>
      {/* 字符串识别 */}
      {'this is str'}
      {/* 变量识别 */}
      {message}
      {/* 变量识别 */}
      {message}
      {/* 函数调用 渲染为函数的返回值 */}
      {getAge()}
    </div>
  )
}
```

### JSX高频场景-列表渲染

（图片：assets/04.png）

> 在JSX中可以使用原生js种的`map方法` 实现列表渲染

```jsx
const list = [
  {id:1001, name:'Vue'},
  {id:1002, name: 'React'},
  {id:1003, name: 'Angular'}
]

function App(){
  return (
    <ul>
      {list.map(item=><li key={item.id}>{item}</li>)}
    </ul>
  )
}
```

### JSX高频场景-条件渲染

> 在React中，可以通过逻辑与运算符&&、三元表达式(?:) 实现基础的条件渲染

```jsx
const flag = true
const loading = false

function App(){
  return (
    <>
      {flag && <span>this is span</span>}
      {loading ? <span>loading...</span>:<span>this is span</span>}
    </>
  )
}
```

### JSX高频场景-复杂条件渲染

> 需求：列表中需要根据文章的状态适配  
> 解决方案：自定义函数 + 判断语句

```jsx
const type = 1  // 0|1|3

function getArticleJSX(){
  if(type === 0){
    return <div>无图模式模版</div>
  }else if(type === 1){
    return <div>单图模式模版</div>
  }else(type === 3){
    return <div>三图模式模版</div>
  }
}

function App(){
  return (
    <>
      { getArticleJSX() }
    </>
  )
}
```

## Model / Service / VM / View

**Model / Service / VM 是组织业务代码的一种分层方式，不是 React 内置功能。** VM 是 ViewModel，负责连接业务数据和页面展示。

- **Model**：数据是什么，有什么业务规则。
- **Service**：业务操作怎么完成，例如请求接口、保存数据。
- **VM**：页面需要什么状态，用户操作后如何更新页面。
- **View**：React 组件，负责展示和交互入口。

### 1.Model：描述业务数据

这里定义了用户的数据结构，不关心页面怎么展示、有没有加载中。

```Plain Text
export interface UserModel {
  id: number;
  name: string;
  email: string;
}
```

Model 不一定只是 TypeScript 类型；业务复杂时，也可以是包含业务规则的类，例如订单金额计算、订单状态校验。

**和type的区别**：`types` 通常只描述“数据是什么结构”，Model（模型）通常还负责“保存数据、操作数据”，是“类型描述”和“实际实现”的关系

```TypeScript
// 类型：规定用户数据长什么样
type UserData = {
  name: string;
  age: number;
};

// Model：用这个类型约束自己保存的数据
class UserModel {
  user: UserData = { name: '张三', age: 18 };

  growUp() {
    this.user.age++;
  }
}
```

### 2.Service：获取和处理业务数据

```TypeScript
import axios from 'axios';
import type { UserModel } from './UserModel';

export const userService = {
  async getUser(id: number): Promise<UserModel> {
    const response = await axios.get<UserModel>(`/api/users/${id}`);
    return response.data;
  },
};
```

业务操作是对项目具体功能逻辑的统称，常见的有：

- **加载列表**：请求接口、保存结果、更新 loading。
- **提交表单**：校验数据、调用保存接口、更新提交状态。
- **删除列表项**：请求后端删除，成功后更新本地列表。
- **退出登录**：清除用户信息、Token，以及相关缓存。

### 3.VM：管理页面状态和操作

```TypeScript
// 用 MobX 实现一个 ViewModel
import { makeAutoObservable, runInAction } from 'mobx';
import type { UserModel } from './UserModel';
import { userService } from './UserService';

export class UserVM {
  user: UserModel | null = null;
  loading = false;
  error = '';

  constructor() {
    makeAutoObservable(this);
  }

  async loadUser(id: number) {
    this.loading = true;
    this.error = '';

    try {
      const user = await userService.getUser(id);

      runInAction(() => {
        this.user = user;
      });
    } catch {
      runInAction(() => {
        this.error = '用户信息加载失败';
      });
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }
}
```

VM 把一次页面操作组织起来：

1. 开启加载状态。
2. 调用 Service。
3. 成功时保存用户数据。
4. 失败时设置错误提示。
5. 结束加载状态。

Service 负责拿到数据，VM 负责让页面反映这次操作的过程和结果

### 4.View：读取 VM，展示界面

```JavaScript
// UserPage.tsx
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { UserVM } from './UserVM';

export const UserPage = observer(function UserPage() {
  const [vm] = useState(() => new UserVM());

  return (
    <div>
      <button
        disabled={vm.loading}
        onClick={() => void vm.loadUser(1)}
      >
        {vm.loading ? '加载中...' : '加载用户'}
      </button>

      {vm.error && <p role="alert">{vm.error}</p>}

      {vm.user && (
        <div>
          <p>姓名：{vm.user.name}</p>
          <p>邮箱：{vm.user.email}</p>
        </div>
      )}
    </div>
  );
});
```

这里通过 `useState` 保持 VM 实例稳定，不会每次渲染都重新创建。

### 5.分层时怎么判断放在哪里？

- 用户、订单等业务数据和规则 → Model。
- 请求、持久化、跨接口业务操作 → Service。
- loading、选中项、弹窗状态、页面操作流程 → VM。
- JSX、样式、DOM 交互 → View。

**不要为了分层而强行拆文件**。简单页面直接使用组件状态就够了；当页面业务逻辑较多、需要复用或测试时，这种组织方式才更有价值。

## React的事件绑定

### 基础实现

> React中的事件绑定，通过语法 `on + 事件名称 = { 事件处理程序 }`，整体上遵循驼峰命名法

```jsx
function App(){
  const clickHandler = ()=>{
    console.log('button按钮点击了')
  }
  return (
    <button onClick={clickHandler}>click me</button>
  )
}
```

### 使用事件参数

> 在事件回调函数中设置形参e即可

```jsx
function App(){
  const clickHandler = (e)=>{
    console.log('button按钮点击了', e)
  }
  return (
    <button onClick={clickHandler}>click me</button>
  )
}
```

### 传递自定义参数

> 语法：事件绑定的位置改造成箭头函数的写法，在执行clickHandler实际处理业务函数的时候传递实参

```jsx
function App(){
  const clickHandler = (name)=>{
    console.log('button按钮点击了', name)
  }
  return (
    <button onClick={()=>clickHandler('jack')}>click me</button>
  )
}
```

> 注意：不能直接写函数调用，这里事件绑定需要一个函数引用

### 同时传递事件对象和自定义参数

> 语法：在事件绑定的位置传递事件实参e和自定义参数，clickHandler中声明形参，注意顺序对应

```jsx
function App(){
  const clickHandler = (name,e)=>{
    console.log('button按钮点击了', name,e)
  }
  return (
    <button onClick={(e)=>clickHandler('jack',e)}>click me</button>
  )
}
```

## React组件基础使用

### 组件是什么

概念：一个组件就是一个用户界面的一部分，它可以有自己的逻辑和外观，组件之间可以互相嵌套，也可以服用多次

### 组件基础使用

> 在React中，一个组件就是**首字母大写的函数**，内部存放了组件的逻辑和视图UI, 渲染组件只需要把组件当成标签书写即可

```jsx
// 1. 定义组件
function Button(){
  return <button>click me</button>
}

// 2. 使用组件
function App(){
  return (
    <div>
      {/* 自闭和 */}
      <Button/>
      {/* 成对标签 */}
      <Button></Button>
    </div>
  )
}
```

## useRef的使用

不会触发组件重新执行/渲染

不会被组件重新执行/渲染所影响

1. 保存数据 不被组件重新执行影响
2. 获取到真实DOM

```Plain Text
//里面传入的参数为初始值，可以是任意类型的数据
//执行之后会返回一个对象，这个对象有唯一的属性current，该属性一开始包含的是所传入的数据
//若ref中的数据改变，组件重新渲染之后ref改变后的值不会改变
const testRef=useRef(initialVal)
//获取数据
testRef.current
//可以直接对它赋值
testRef.current=100
```

```Plain Text
//非必要情况下不使用真实dom
//一般用ref获取元素的dom时，都会传入一个null
const domRef=useRef(null)
//这样使用，domRef的current就会自动赋值为这个元素的真实DOM，把原来初始值给覆盖掉
<div ref={domRef} className={`title`}>
</div>

```

使用细节

1. useRef的执行逻辑
2. 把ref对象 传给子组件
3. ref对象设置数据的时机

```JavaScript
export default function Component(){
  const ref=useRef(null)    //初始化
  const [state,setState] =useState(1)    //初始化之后的函数体中
    return (    //在某些事件回调中
        <div>好奇代码</div>    
    ）
}
```

## useState基础使用

useState是一个ReactHook(函数)，它允许我们向组件添加一个状态变量，从而控制影响组件的渲染结果

和普通JS变量不同的是，状态变量一旦发生变化组件的视图UI也会跟着变化(数据驱动视图)

```Plain Text
const [count,setCount]=useState(0)

const handleClick=()=>{
  setCount(count+1)
}
return (
  <div className="App">
    <button onClick={handleClick}>{count}</button>
  </div>
);
```

1.useState是一个函数，返回值是一个数组

2.数组中的第一个参数是状态变量，第二个参数是set函数用来修改状态变量

3.useState的参数将作为count的初始值

### **修改状态的规则**

状态不可变：在React中，状态被认为是只读的，我们应该始终替换它而不是修改它，直接修改状态不能引发视图更新

修改对象状态：对于对象类型的状态变量，应该始终传给set方法一个全新的对象来进行修改

```Plain Text
const [form,setForm]=useState({name:'Bob'})
const changeform=()=>{
    setForm({
      //展开是为了在更新一个字段时，把其余字段一并带上，如果不展开，还有其他字段的话就会丢失
      ...form,
      //写在后面，会覆盖原来的 name 字段。
      name:'job'
    })
  }
<div className="App">
   <button onClick={changeform}>修改form{form.name}</button>
</div>
```







## 组件的基础样式处理

> React组件基础的样式控制有俩种方式，行内样式和class类名控制

```jsx
<div style={{ color:'red'}}>this is div</div>
```

```css
.foo{
  color: red;
}
```

```jsx
import './index.css'

function App(){
  return (
    <div>
      <span className="foo">this is span</span>
    </div>
  )
}
```



## React表单控制

### 受控绑定

> 概念：使用React组件的状态（useState）控制表单的状态

```jsx
function App(){
  const [value, setValue] = useState('')
  return (
    <input 
      type="text" 
      //通过value属性绑定react状态
      value={value} 
      //绑定onChange事件，通过事件参数e拿到输入框最新的值反向修改到react状态
      onChange={e => setValue(e.target.value)}
    />
  )
}
```

### 非受控绑定

> 概念：通过获取DOM的方式获取表单的输入数据

在React组件中获取/操作DOM，需要使用useRef钩子函数，分为两步:

1.使用useRef创建ref对象，并于jsx绑定

```Plain Text
const inputRef = useRef(null)
<input type="text" ref={inputRef} />
```

2.在DOM可用时，通过inputRef.current拿到DOM对象

```Plain Text
//渲染完毕之后dom生成之后才可用
console.log(inputRef.current)
```

```jsx
function App(){
  const inputRef = useRef(null)

  const onChange = ()=>{
    console.log(inputRef.current.value)
  }
  return (
    <input 
      type="text" 
      ref={inputRef}
      onChange={onChange}
    />
  )
}
```

## React组件通信

> 概念：组件通信就是`组件之间的数据传递`, 根据组件嵌套关系的不同，有不同的通信手段和方法

1. A-B 父子通信
2. B-C 兄弟通信
3. A-E 跨层通信

### 父子通信-父传子

#### 基础实现

\*\*实现步骤 \*\*

1. 父组件传递数据 - 在子组件标签上绑定属性
2. 子组件接收数据 - 子组件通过props参数接收数据

```jsx
function Son(props){
  //props：对象里面包含了父组件传递过来的所有数据
  return <div>{ props.name }</div>
}


function App(){
  const name = 'this is app name'
  return (
    <div>
       <Son name={name}/>
    </div>
  )
}
```

#### props说明

**props可以传递任意的合法数据**，比如数字、字符串、布尔值、数组、对象、函数、JSX  
**props是只读对象**  
子组件只能读取props中的数据，不能直接进行修改, 父组件的数据只能由父组件修改

#### 特殊的prop-chilren

> 场景：当我们把内容嵌套在组件的标签内部时，组件会自动在名为children的prop属性中接收该内容
> 
> ```Plain Text
> <Son>
>     <span>this is span</span>
> </Son>
> ```

#### 父子通信-子传父

> 核心思路：在子组件中调用父组件中的函数并传递参数

```tsx
function Son({ onGetMsg }){
  const sonMsg = 'this is son msg'
  return (
    <div>
      {/* 在子组件中执行父组件传递过来的函数 */}
      <button onClick={()=>onGetMsg(sonMsg)}>send</button>
    </div>
  )
}

function App(){
  const getMsg = (msg)=>console.log(msg)
  return (
    <div>
      {/* 传递父组件中的函数到子组件 */}
       <Son onGetMsg={ getMsg }/>
    </div>
  )
}
```

### 兄弟组件通信

> 实现思路: 借助 `状态提升` 机制，通过共同的父组件进行兄弟之间的数据传递
> 
> 1. A组件先通过子传父的方式把数据传递给父组件App
> 2. App拿到数据之后通过父传子的方式再传递给B组件

```jsx

// 1. 通过子传父 A -> App
// 2. 通过父传子 App -> B

import { useState } from "react"

function A ({ onGetAName }) {
  // Son组件中的数据
  const name = 'this is A name'
  return (
    <div>
      this is A compnent,
      <button onClick={() => onGetAName(name)}>send</button>
    </div>
  )
}

function B ({ name }) {
  return (
    <div>
      this is B compnent,
      {name}
    </div>
  )
}

function App () {
  const [name, setName] = useState('')
  const getAName = (name) => {
    setName(name)
  }
  return (
    <div>
      this is App
      <A onGetAName={getAName} />
      <B name={name} />
    </div>
  )
}

export default App
```

### 跨层组件通信

**实现步骤：**

1. 使用 `createContext`方法创建一个上下文对象Ctx
2. 在顶层组件（App）中通过 `Ctx.Provider` 组件提供数据
3. 在底层组件（B）中通过 `useContext` 钩子函数获取消费数据

```jsx
// App -> A -> B

import { createContext, useContext } from "react"

// 1. createContext方法创建一个上下文对象

const MsgContext = createContext()

function A () {
  return (
    <div>
      this is A component
      <B />
    </div>
  )
}

function B () {
  // 3. 在底层组件 通过useContext钩子函数使用数据
  const msg = useContext(MsgContext)
  return (
    <div>
      this is B compnent,{msg}
    </div>
  )
}

function App () {
  const msg = 'this is app msg'
  return (
    <div>
      {/* 2. 在顶层组件 通过Provider组件提供数据 */}
      <MsgContext.Provider value={msg}>
        this is App
        <A />
      </MsgContext.Provider>
    </div>
  )
}

export default App
```

## React副作用管理-useEffect

### 概念理解

useEffect是一个React Hook函数，用于在React组件中创建不是由事件引起而是由渲染本身引起的操作（副作用）, 比 如发送AJAX请求，更改DOM等等

React 组件本职是「算 UI、返回 JSX」。但现实中很多操作不归它管，比如：

- 发网络请求（fetch 数据）
- 操作 DOM（改标题、聚焦输入框）
- 设定时器 / 监听事件
- 订阅数据（比如你之前学的 Redux `store.subscribe`）

这些都不是「算 UI」，就放进 `useEffect`。

![图片展示了React组件渲染流程。左侧为组件结构，包含title和article两个部分，右侧为渲染后的组件。当组件渲染完毕后，会向服务器发送请求，服务器回复“hi!组件渲染完毕，我需要一些数据”，表明组件渲染完毕后需从服务器获取数据。该图与上下文紧密相关，直观呈现了组件渲染完毕后从服务器获取数据这一操作，是对“只由渲染引起的操作”概念的可视化说明。](/assets/react-notes/react-03.png)



> 说明：上面的组件中没有发生任何的用户事件，组件渲染完毕之后就需要和服务器要数据，整个过程属于“只由渲染引起的操作”

### 基础使用

> 需求：在组件渲染完毕之后，立刻从服务端获取平道列表数据并显示到页面中

说明：

1. 参数1是一个函数，可以把它叫做副作用函数，在函数内部可以放置要执行的操作
2. 参数2是一个数组（可选参），在数组里放置依赖项，不同依赖项会影响第一个参数函数的执行，当是一个空数组的时候，副作用函数只会在组件渲染完毕之后执行一次

> 接口地址：http://geek.itheima.net/v1_0/channels

### useEffect依赖说明

useEffect副作用函数的执行时机存在多种情况，根据传入依赖项的不同，会有不同的执行表现

| **依赖项** | **副作用功函数的执行时机** |
|-|-|
| 没有依赖项 | 组件初始渲染 + 组件更新时执行 |
| 空数组依赖 | 只在初始渲染时执行一次 |
| 添加特定依赖项 | 组件初始渲染 + 依赖项变化时执行 |

### 清除副作用

> 概念：在useEffect中编写的由渲染本身引起的对接组件外部的操作，社区也经常把它叫做副作用操作，比如在useEffect中开启了一个定时器，我们想在组件卸载时把这个定时器再清理掉，这个过程就是清理副作用

> 说明：清除副作用的函数最常见的执行时机是在组件卸载时自动执行
> 
> 比如一个需求会用到这个场景：在Son组件渲染时开启一个定时器，卸载时清除这个定时器

`useEffect` 里 `return` 出去的那个函数叫清理函数（cleanup），return函数执行时间有两种情况：

1. 下一次 effect 运行之前
2. 组件卸载时

```jsx
import { useEffect, useState } from "react"

function Son () {
  // 1. 渲染时开启一个定时器
  useEffect(() => {
    const timer = setInterval(() => {
      console.log('定时器执行中...')
    }, 1000)
       
    return () => {
      // 清除副作用(组件卸载时)
      clearInterval(timer)
    }
  }, [])
  return <div>this is son</div>
}

function App () {
  // 通过条件渲染模拟组件卸载
  const [show, setShow] = useState(true)
  return (
    <div>
      {show && <Son />}
      <button onClick={() => setShow(false)}>卸载Son组件</button>
    </div>
  )
}

export default App
```

## 自定义Hook实现

> 概念：自定义Hook是以 `use打头的函数`，通过自定义Hook函数可以用来`实现逻辑的封装和复用`

```jsx
// 封装自定义Hook

// 问题: 布尔切换的逻辑 当前组件耦合在一起的 不方便复用

// 解决思路: 自定义hook

import { useState } from "react"

function useToggle () {
  // 可复用的逻辑代码
  const [value, setValue] = useState(true)

  const toggle = () => setValue(!value)

  // 哪些状态和回调函数需要在其他组件中使用 return
  return {
    value,
    toggle
  }
}

// 封装自定义hook通用思路

// 1. 声明一个以use打头的函数
// 2. 在函数体内封装可复用的逻辑（只要是可复用的逻辑）
// 3. 把组件中用到的状态或者回调return出去（以对象或者数组）
// 4. 在哪个组件中要用到这个逻辑，就执行这个函数，解构出来状态和回调进行使用


function App () {
  const { value, toggle } = useToggle()
  return (
    <div>
      {value && <div>this is div</div>}
      <button onClick={toggle}>toggle</button>
    </div>
  )
}

export default App
```

## React Hooks使用规则

1. 只能在组件中或者其他自定义Hook函数中调用，不能在组件外使用
2. 只能在组件的顶层调用，不能嵌套在if、for、其它的函数中





## Redux介绍

> Redux 是React最常用的集中状态管理工具，类似于Vue中的Pinia（Vuex），可以独立于框架运行  
> 作用：通过集中管理的方式管理应用的状态
> 
> ![图片展示了React组件树中组件发起状态变化的两种情况。左侧“Without Redux”图中，组件树中蓝色标记的组件发起状态变化，状态变化在组件间循环传递。右侧“With Redux”图中，同样蓝色标记的组件发起状态变化，但变化通过蓝色虚线框的“Store”集中管理，状态变化在组件间传递更为有序。此图直观呈现了Redux在集中管理组件状态变化中的作用，与上下文介绍的Redux通过集中管理方式管理应用状态相呼应。](/assets/react-notes/react-04.png)

**为什么要使用Redux？**

1. 独立于组件，无视组件之间的层级关系，简化通信问题
2. 单项数据流清晰，易于定位bug
3. 调试工具配套良好，方便调试

### Redux快速体验

#### 1. 实现计数器

> 需求：不和任何框架绑定，不使用任何构建工具，使用纯Redux实现计数器

使用步骤：

1. 定义一个 reducer 函数 （根据当前想要做的修改返回一个新的状态）
2. 使用createStore方法传入 reducer函数 生成一个store实例对象
3. 使用store实例的 subscribe方法 订阅数据的变化（数据一旦变化，可以得到通知）
4. 使用store实例的 dispatch方法提交action对象 触发数据变化（告诉reducer你想怎么改数据）
5. 使用store实例的 getState方法 获取最新的状态数据更新到视图中

代码实现：

```html
<button id="decrement">-</button>
<span id="count">0</span>
<button id="increment">+</button>

<script src="https://unpkg.com/redux@latest/dist/redux.min.js"></script>

<script>
  // 1.定义reducer函数 
  // 内部主要的工作是根据不同的action 返回不同的state
  //state：管理数据的初始状态
  //action：对象type标记当前想要做什么样的修改
  function counterReducer (state = { count: 0 }, action) {
      //数据不可变：基于原始状态生成一个新的状态
    switch (action.type) {
      case 'INCREMENT':
        return { count: state.count + 1 }
      case 'DECREMENT':
        return { count: state.count - 1 }
      default:
        return state
    }
  }
  // 2.使用reducer函数生成store实例
  const store = Redux.createStore(counterReducer)

  // 3.订阅数据变化
  store.subscribe(() => {
    console.log(store.getState())
    document.getElementById('count').innerText = store.getState().count

  })
  //4.通过store实例的dispatch函数提交action更改状态
  // 增
  const inBtn = document.getElementById('increment')
  inBtn.addEventListener('click', () => {
    store.dispatch({
      type: 'INCREMENT'
    })
  })
  // 减
  const dBtn = document.getElementById('decrement')
  dBtn.addEventListener('click', () => {
    store.dispatch({
      type: 'DECREMENT'
    })
  })
</script>
```

#### 2. Redux数据流架构

> Redux的难点是理解它对于数据修改的规则, 下图动态展示了在整个数据的修改中，数据的流向
> 
> ![图片展示了Redux数据流架构。左侧为Action，中间是Reducer，右侧是Store，包含多个state。下方是View（视图）。箭头表示数据流向：Action传递给Reducer，Reducer更新Store中的state，Store的state再传递给View。此图与上下文紧密相关，直观呈现了Redux中Action、Reducer、Store、View这四个核心概念之间的数据流动关系，帮助理解Redux对于数据修改的规则。](/assets/react-notes/react-05.png)

为了职责清晰，Redux代码被分为三个核心的概念，我们学redux，其实就是学这三个核心概念之间的配合，三个概念分别是:

1. state:  一个对象 存放着我们管理的数据
2. action:  一个对象 用来描述你想怎么改数据
3. reducer:  一个函数 根据action的描述更新state

## Redux与React 

### 环境准备

> Redux虽然是一个框架无关可以独立运行的插件，但是社区通常还是把它与React绑定在一起使用，以一个计数器案例体验一下Redux + React 的基础使用

#### 1. 配套工具

> 在React中使用redux，官方要求安装俩个其他插件 - Redux Toolkit 和 react-redux

1. Redux Toolkit（RTK）- 官方推荐编写Redux逻辑的方式，是一套工具的集合集，简化书写方式

   - 简化store的配置方式
   - 内置immer支持可变式状态修改
   - 内置thunk更好的异步创建
2. react-redux - 用来 链接 Redux 和 React组件 的中间件

![图片展示了Redux与React组件的交互流程。左侧为绿色的Redux，中间是蓝色的react-redux，右侧是蓝色的React组件。箭头表示信息流动方向，从Redux指向react-redux，标注“获取状态”，再从react-redux指向React组件，标注“更新状态”。该图与文档中介绍Redux与React基础使用的内容相关，直观呈现了Redux通过react-redux与React组件交互，获取和更新状态的过程。](/assets/react-notes/react-06.png)

#### 2. 配置基础环境

1. 安装配套工具

```bash
npm i @reduxjs/toolkit  react-redux 
```

#### 3. store目录结构设计

1. 通常集中状态管理的部分都会单独创建一个单独的 `store` 目录
2. 应用通常会有很多个子store模块，所以创建一个 `modules` 目录，在内部编写业务分类的子store
3. store中的入口文件 index.js 的作用是组合modules中所有的子模块，并导出store

## Redux与React - 实现counter

### 1. 整体路径熟悉

![图片展示了Redux store配置与React组件间的关系。左侧为Redux store配置，包含配置counterStore模块、配置根store并组合counterStore模块；右侧为React组件，包含注入store（react-redux）、使用store中的数据、修改store中的数据。该图与文档中“Redux与React - 实现counter”部分内容相关，直观呈现了配置store与React组件使用store数据、修改数据的流程。](/assets/react-notes/react-07.png)

### 2. 使用React Toolkit 创建 counterStore

```javascript
import { createSlice } from '@reduxjs/toolkit'

const counterStore = createSlice({
  // 模块名称独一无二
  name: 'counter',
  // 初始数据
  initialState: {
    count: 1
  },
  // 修改数据的同步方法
  reducers: {
    increment (state) {
      state.count++
    },
    decrement(state){
      state.count--
    }
  }
})
// 结构出actionCreater函数
const { increment,decrement } = counter.actions

// 获取reducer函数
const counterReducer = counterStore.reducer

// 以按需导出的方式导出actionCreater
export { increment, decrement }
// 以默认导出的方式导出reducer
export default counterReducer
```

```javascript
import { configureStore } from '@reduxjs/toolkit'

import counterReducer from './modules/counterStore'

export default configureStore({
  reducer: {
    // 注册子模块
    counter: counterReducer
  }
})
```

### 3. 为React注入store

> react-redux负责把Redux和React 链接 起来，内置 Provider组件 通过 store 参数把创建好的store实例注入到应用中，链接正式建立

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
// 导入store
import store from './store'
// 导入store提供组件Provider
import { Provider } from 'react-redux'

ReactDOM.createRoot(document.getElementById('root')).render(
  // 提供store数据
  <Provider store={store}>
    <App />
  </Provider>
)
```

### 4. React组件使用store中的数据

> 在React组件中使用store中的数据，需要用到一个钩子函数 - useSelector，它的作用是把store中的数据映射到组件中，使用样例如下：
> 
> ```Plain Text
> const {count}=useSelector(state=>state.counter)
> ```

### 5. React组件修改store中的数据

> React组件中修改store中的数据需要借助另外一个hook函数 - useDispatch，它的作用是生成提交action对象的dispatch函数，使用样例如下：
> 
> ```JavaScript
> import { useDispatch, useSelector } from "react-redux"
> //导入actionCreater
> import { inscrement,decrement } from "./store/modules/counterStore"
> 
> const App = () => {
>   const {count}=useSelector(state=>state.counter)
>   const dispatch = useDispatch()
>   return (
>     <div className="app">
>         <button onClick={()=>dispatch(inscrement())}>
>           +
>         </button>
>         {count}
>         <button onClick={()=>dispatch(decrement())}>
>           -
>         </button>
>     </div>
>   )
> }
> 
> export default App
> ```

## Redux与React - 提交action传参

> 需求：组件中有俩个按钮 `add to 10` 和 `add to 20` 可以直接把count值修改到对应的数字，目标count值是在组件中传递过去的，需要在提交action的时候传递参数

实现方式：在reducers的同步修改方法中添加action对象参数，在调用actionCreater的时候传递参数，参数会被传递到action对象payload属性上

```Plain Text
addToNum(state,action){
    state.count=action.payload
}

//index.js

<button onClick={()=>dispatch(addToNum(10)}>add to 10</button>
```

## Redux与React - 异步action处理

**需求理解**

![图片展示了Redux Store与React组件之间的交互关系。左侧为Redux Store，包含配置store、同步修改、异步修改三个部分，其中异步修改以红色突出显示。右侧为React组件，包含消费使用store中的数据、dispatch action更新store两个部分。该图与文档中“Redux与React - 异步action处理”部分内容相关，直观呈现了异步action处理中Redux Store与React组件的交互流程。](/assets/react-notes/react-08.png)

**实现步骤**

1. 创建store的写法保持不变，配置好同步修改状态的方法
2. 单独封装一个函数，在函数内部return一个新函数，在新函数中  
2.1 封装异步请求获取数据  
2.2 调用同步actionCreater传入异步数据生成一个action对象，并使用dispatch提交
3. 组件中dispatch的写法保持不变

**代码实现**

> 测试接口地址：  [http://geek.itheima.net/v1_0/channels](http://geek.itheima.net/v1_0/channels')

```javascript
import { createSlice } from '@reduxjs/toolkit'
import axios from 'axios'

const channelStore = createSlice({
  name: 'channel',
  initialState: {
    channelList: []
  },
  reducers: {
    setChannelList (state, action) {
      state.channelList = action.payload
    }
  }
})


// 创建异步
const { setChannelList } = channelStore.actions
const url = 'http://geek.itheima.net/v1_0/channels'
// 封装一个函数 在函数中return一个新函数 在新函数中封装异步
// 得到数据之后通过dispatch函数 触发修改
const fetchChannelList = () => {
  return async (dispatch) => {
    const res = await axios.get(url)
    dispatch(setChannelList(res.data.data.channels))
  }
}

export { fetchChannelList }

const channelReducer = channelStore.reducer
export default channelReducer
```

```jsx
import { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { fetchChannelList } from './store/channelStore'

function App () {
  // 使用数据
  const { channelList } = useSelector(state => state.channel)
  useEffect(() => {
    dispatch(fetchChannelList())
  }, [dispatch])

  return (
    <div className="App">
      <ul>
        {channelList.map(task => <li key={task.id}>{task.name}</li>)}
      </ul>
    </div>
  )
}

export default App
```

## Redux调试 - devtools

> Redux官方提供了针对于Redux的调试工具，支持实时state信息展示，action提交信息查看等

## 美团小案例

### 1. 案例演示

> 基本开发思路：使用 RTK（Redux Toolkit）来管理应用状态, 组件负责 数据渲染 和 dispatch action

### 2. 准备并熟悉环境

1. 克隆项目到本地（内置了基础静态组件和模版）

```bash
git clone http://git.itcast.cn/heimaqianduan/redux-meituan.git 
```

1. 安装所有依赖

```bash
npm i 
```

1. 启动mock服务（内置了json-server）

```bash
npm run serve 
```

1. 启动前端服务

```bash
npm run start 
```

### 3. 分类和商品列表渲染

1- 编写store逻辑

```javascript
// 编写store
import { createSlice } from "@reduxjs/toolkit"
import axios from "axios"

const foodsStore = createSlice({
  name: 'foods',
  initialState: {
    // 商品列表
    foodsList: []
  },
  reducers: {
    // 更改商品列表
    setFoodsList (state, action) {
      state.foodsList = action.payload
    }
  }
})

// 异步获取部分
const { setFoodsList } = foodsStore.actions
const fetchFoodsList = () => {
  return async (dispatch) => {
    // 编写异步逻辑
    const res = await axios.get('http://localhost:3004/takeaway')
    // 调用dispatch函数提交action
    dispatch(setFoodsList(res.data))
  }
}

export { fetchFoodsList }

const reducer = foodsStore.reducer

export default reducer
```

2- 组件使用store数据

```jsx
// 省略部分代码
import { useDispatch, useSelector } from 'react-redux'
import { fetchFoodsList } from './store/modules/takeaway'
import { useEffect } from 'react'

const App = () => {
  // 触发action执行
  // 1. useDispatch -> dispatch 2. actionCreater导入进来 3.useEffect
  const dispatch = useDispatch()
  useEffect(() => {
    dispatch(fetchFoodsList())
  }, [dispatch])

  return (
    <div className="home">
      {/* 导航 */}
      <NavBar />

      {/* 内容 */}
      <div className="content-wrap">
        <div className="content">
          <Menu />
          <div className="list-content">
            <div className="goods-list">
              {/* 外卖商品列表 */}
              {foodsList.map(item => {
                return (
                  <FoodsCategory
                    key={item.tag}
                    // 列表标题
                    name={item.name}
                    // 列表商品
                    foods={item.foods}
                  />
                )
              })}
            </div>
          </div>
        </div>
      </div>
      {/* 购物车 */}
      <Cart />
    </div>
  )
}

export default App
```

### 4. 点击分类激活交互实现

1- 编写store逻辑

```javascript
// 编写store

import { createSlice } from "@reduxjs/toolkit"
import axios from "axios"

const foodsStore = createSlice({
  name: 'foods',
  initialState: {
    // 菜单激活下标值
    activeIndex: 0
  },
  reducers: {
    // 更改activeIndex
    changeActiveIndex (state, action) {
      state.activeIndex = action.payload
    }
  }
})

// 导出
const { changeActiveIndex } = foodsStore.actions

export { changeActiveIndex }

const reducer = foodsStore.reducer

export default reducer
```

2- 编写组件逻辑

```jsx
const Menu = () => {
  const { foodsList, activeIndex } = useSelector(state => state.foods)
  const dispatch = useDispatch()
  const menus = foodsList.map(item => ({ tag: item.tag, name: item.name }))
  return (
    <nav className="list-menu">
      {/* 添加active类名会变成激活状态 */}
      {menus.map((item, index) => {
      return (
        <div
          // 提交action切换激活index
          onClick={() => dispatch(changeActiveIndex(index))}
          key={item.tag}
          // 动态控制active显示
          className={classNames(
            'list-menu-item',
            activeIndex === index && 'active'
          )}
          >
          {item.name}
        </div>
      )
    })}
    </nav>
  )
}
```

### 5. 商品列表切换显示

```jsx
<div className="list-content">
  <div className="goods-list">
    {/* 外卖商品列表 */}
    {foodsList.map((item, index) => {
      return (
        activeIndex === index && <FoodsCategory
          key={item.tag}
          // 列表标题
          name={item.name}
          // 列表商品
          foods={item.foods}
        />
      )
    })}
  </div>
</div>
```

### 6. 添加购物车实现

1- 编写store逻辑

```javascript
// 编写store

import { createSlice } from "@reduxjs/toolkit"
import axios from "axios"

const foodsStore = createSlice({
  name: 'foods',
  reducers: {
    // 添加购物车
    addCart (state, action) {
      // 是否添加过？以action.payload.id去cartList中匹配 匹配到了 添加过
      const item = state.cartList.find(item => item.id === action.payload.id)
      if (item) {
        item.count++
      } else {
        state.cartList.push(action.payload)
      }
    }
  }
})

// 导出actionCreater
const { addCart } = foodsStore.actions

export { addCart }

const reducer = foodsStore.reducer

export default reducer
```

2- 编写组件逻辑

```jsx
<div className="goods-count">
  {/* 添加商品 */}
  <span 
    className="plus" 
    onClick={() => dispatch(addCart({
    id,
    picture,
    name,
    unit,
    description,
    food_tag_list,
    month_saled,
    like_ratio_desc,
    price,
    tag,
    count
  }))}></span>
</div>
```

### 7. 统计区域实现

实现思路

1. 基于store中的cartList的length渲染数量
2. 基于store中的cartList累加price \* count
3. 购物车cartList的length不为零则高亮

```jsx
// 计算总价 
const totalPrice = cartList.reduce((a, c) => a + c.price * c.count, 0)

{/* fill 添加fill类名购物车高亮*/}
{/* 购物车数量 */}
<div onClick={onShow} className={classNames('icon', cartList.length > 0 && 'fill')}>
  {cartList.length > 0 && <div className="cartCornerMark">{cartList.length}</div>}
</div>
```

### 8. 购物车列表功能实现

1-控制列表渲染

```jsx
const Cart = () => {
  return (
    <div className="cartContainer">
      {/* 添加visible类名 div会显示出来 */}
      <div className={classNames('cartPanel', 'visible')}>
        {/* 购物车列表 */}
        <div className="scrollArea">
          {cartList.map(item => {
            return (
              <div className="cartItem" key={item.id}>
                <img className="shopPic" src={item.picture} alt="" />
                <div className="main">
                  <div className="skuInfo">
                    <div className="name">{item.name}</div>
                  </div>
                  <div className="payableAmount">
                    <span className="yuan">¥</span>
                    <span className="price">{item.price}</span>
                  </div>
                </div>
                <div className="skuBtnWrapper btnGroup">
                  {/* 数量组件 */}
                  <Count
                    count={item.count}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default Cart
```

2- 购物车增减逻辑实现

```javascript
// count增
increCount (state, action) {
  // 关键点：找到当前要修改谁的count id
  const item = state.cartList.find(item => item.id === action.payload.id)
  item.count++
},
// count减
decreCount (state, action) {
  // 关键点：找到当前要修改谁的count id
  const item = state.cartList.find(item => item.id === action.payload.id)
  if (item.count === 0) {
    return
  }
  item.count--
}
```

```jsx
<div className="skuBtnWrapper btnGroup">
  {/* 数量组件 */}
  <Count
    count={item.count}
    onPlus={() => dispatch(increCount({ id: item.id }))}
    onMinus={() => dispatch(decreCount({ id: item.id }))}
    />
</div>
```

3-清空购物车实现

```javascript
// 清除购物车
clearCart (state) {
  state.cartList = []
}
```

```jsx
<div className="header">
  <span className="text">购物车</span>
  <span 
    className="clearCart" 
    onClick={() => dispatch(clearCart())}>
    清空购物车
  </span>
</div>
```

### 9. 控制购物车显示和隐藏

```jsx
// 控制购物车打开关闭的状态
const [visible, setVisible] = useState(false)

const onShow = () => {
  if (cartList.length > 0) {
    setVisible(true)
  }
}


{/* 遮罩层 添加visible类名可以显示出来 */}
<div
	className={
     classNames('cartOverlay', visible && 'visible')
  }
	onClick={() => setVisible(false)}
/>
```





## 路由快速上手

### 1. 什么是前端路由

一个路径 path 对应一个组件 component 当我们在浏览器中访问一个 path 的时候，path 对应的组件会在页面中进行渲染

### 2. 创建路由开发环境

```bash
# 安装最新的ReactRouter包
npm i react-router-dom
```

### 3. 快速开始

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'

const router = createBrowserRouter([
  {
    path:'/login',
    element: <div>登录</div>
  },
  {
    path:'/article',
    element: <div>文章</div>
  }
])

ReactDOM.createRoot(document.getElementById('root')).render(
  <RouterProvider router={router}/>
)
```

## 抽象路由模块

### 路由导航

#### 1. 什么是路由导航

路由系统中的多个路由之间需要进行路由跳转，并且在跳转的同时有可能需要传递参数进行通信

#### 2. 声明式导航

> 声明式导航是指通过在模版中通过 `<Link/> ` 组件描述出要跳转到哪里去，比如后台管理系统的左侧菜单通常使用这种方式进行

语法说明：通过给组件的to属性指定要跳转到路由path，组件会被渲染为浏览器支持的a链接，如果需要传参直接通过字符串拼接的方式拼接参数即可

**一般在菜单中使用**

#### 3. 编程式导航

编程式导航是指通过 `useNavigate` 钩子得到导航方法，然后通过调用方法以命令式的形式进行路由跳转，比如想在登录请求完毕之后跳转就可以选择这种方式，更加灵活

语法说明：通过调用navigate方法传入地址path实现跳转

**通常会写到逻辑代码中**

```JavaScript
import { Link ,useNavigate} from 'react-router-dom'
const Login=()=>{
    const navigate=useNavigate()
    return (
    <div>
        我是登录页
        {/* 声明式写法 */}
        <Link to="/article">跳转到文章页</Link>
        {/* 命令式写法 */}
        <button onClick={()=>navigate('/article')}></button>
    </div>
    )
}
```

### 导航传参

1. searchParams传参
2. params传参需要在路由中配置占位符

   ```Plain Text
   {
     path:'/article/:id/:name',
     element:<Article></Article>
   }
   ```

![这张图展示了React路由中两种导航传参方式，左侧是searchParams传参，包含两部分内容：上方为调用navigate方法跳转的代码，路径中通过问号拼接id和name参数；下方为通过useSearchParams钩子获取参数的代码，通过get方法提取id参数。右侧是params传参，上方为navigate跳转的代码，路径中以占位符形式的路径段传递id参数；下方为通过useParams钩子获取参数的代码，直接从params对象中提取id属性。这两种传参方式对应文档中提到的导航传参的两种类型，分别展示了编程式导航中不同的传参语法。](/assets/react-notes/react-09.png)

### 嵌套路由配置

#### 1. 什么是嵌套路由

在一级路由中又内嵌了其他路由，这种关系就叫做嵌套路由，嵌套至一级路由内的路由又称作二级路由，例如：

![图片展示了嵌套路由配置中一级路由与二级路由的关系。左侧为一级路由，包含“看板”和“关于”两个二级路由，右侧是二级路由出口。该图与文档中嵌套路由配置的上下文相关，直观呈现了在一级路由中嵌套二级路由的结构，帮助理解一级路由与二级路由的层级关系，以及二级路由在一级路由中的位置。](/assets/react-notes/react-10.png)

#### 2. 嵌套路由配置

> 实现步骤
> 
> 1. 使用 `children`属性配置路由嵌套关系
> 
> ```JavaScript
> {
>         path:'/',
>         element:<Layout></Layout>,
>         children:[
>             {
>                 path:'board',
>                 element:<Board></Board>
>             },
>             {
>                 path:'about',
>                 element:<About></About>
>             }
>         ]
>     },
> ```
> 
> 1. 使用 `<Outlet/>` 组件配置二级路由渲染位置
> 
> ```JavaScript
> import {Link,Outlet} from 'react-router-dom'
> 
> const Layout=()=>{
>     return (
>         <div>
>             我是一级路由Layout
>            
>             <Link to="/board">面板</Link>
>             <Link to="/about">关于</Link>
>             {/* 配置二级路由出口 */}
>             <Outlet></Outlet>
>         </div>
>     )
> }
> export default Layout
> ```

#### 3. 默认二级路由

当访问的是一级路由时，默认的二级路由组件可以得到渲染，只需要在二级路由的位置去掉path，设置index属性为true

```Plain Text
{
  element:<About></About>,
  index:true
}
```

#### 4. 404路由配置

场景：当浏览器输入url的路径在整个路由配置中都找不到对应的 path，为了用户体验，可以使用 404 兜底组件进行渲染

实现步骤：

1. 准备一个NotFound组件
2. 在路由表数组的末尾，以\*号作为路由path配置路由

```Plain Text
{
  path:'*',
  element:<NotFound></NotFound>
}
```

#### 5. 两种路由模式-Hash&Browser

各个主流框架的路由常用的路由模式有俩种，history模式和hash模式, ReactRouter分别由 createBrowerRouter 和 createHashRouter 函数负责创建

| 路由模式 | url表现 | 底层原理 | 是否需要后端支持 | ReactRouter |
|-|-|-|-|-|
| history | url/login | history对象 + pushState事件 | 需要 | createBrowerRouter |
| hash | url/#/login | 监听hashChange事件 | 不需要 | createHashRouter |

| **场景** | **建议** | **原因** |
|-|-|-|
| 正常网站，能配置 Nginx、CDN 或托管平台 | **Browser** | 地址干净，可以配置刷新时返回应用入口 |
| 后台管理系统 | **两者都可以** | 能配置服务器就选 Browser；部署限制多就选 Hash |
| 静态托管，不支持页面路径回退 | **Hash** | 避免直接打开或刷新子页面时返回 404 |
| Electron 等通过 file:// 加载的桌面应用 | **通常选 Hash** | 更方便在同一个本地 HTML 中切换页面 |

##### Hash 路由

使用 URL 中 `#` 后面的内容表示路由

```Plain Text
https://example.com/#/users
https://example.com/#/settings
```

使用方式

```JavaScript
import { HashRouter, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/users" element={<Users />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </HashRouter>
  );
}
```

关键在于：**`#` 后面的内容不会发送给服务器。**

访问或刷新

```Plain Text
https://example.com/#/users
```

服务器收到的请求路径是 `/`，服务器先把整个前端应用给浏览器，浏览器里的 React 再决定显示哪个页面

##### Browser 路由

使用正常的 URL 路径表示路由

```Plain Text
https://example.com/users
https://example.com/settings
```

使用方式

```JavaScript
import { BrowserRouter, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/users" element={<Users />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </BrowserRouter>
  );
}
```

它基于浏览器的 **History API** 管理地址和导航。

使用 React Router 的 `Link` 或 `navigate()` 切换页面时，可以更新 URL，而不整页刷新。

但**直接访问或刷新 `/users` 时，浏览器会向服务器请求 `/users`**。服务器需要返回前端应用入口，否则可能出现 404。



## 配置@别名路径

背景：在业务开发过程中文件夹的嵌套层级可能会比较深，通过传统的路径选择会比较麻烦也容易出错，设置路径别名可以简化这个过程

通过@替代src路径，方便开发过程中的路径查找访问

配置方法与步骤：针对路径转换，修改webpack别名路径配置craco

1. 安装craco工具包

```Plain Text
npm i @craco/craco -D
```

1. 增加craco.config.js配置文件

```Java
//在项目文件夹下增加craco.config.js配置文件
//扩展webpack的配置
const path =require('path')

module.exports={
    //webpack配置
    webpack:{
        //配置别名
        alias:{
            //约定：使用@表示src文件所在路径
            '@':path.resolve(__dirname,'src')
        }
    }
}
```

1. 修改scripts命令

```JSON
"scripts": {
    "start": "craco start",
    "build": "craco build",
    "test": "craco test",
    "eject": "react-scripts eject",
    "serve": "json-server db.json --port 3004"
  },
```

4.增加路径映射

```JSON
////在项目文件夹下增加jsconfig.json
{
    "compilerOptions":{
        "baseUrl":"./",
        "paths":{
            "@/*":[
                "src/*"
            ]
        }
    }
}
```

## Axios请求拦截器注入Token

Token作为用户的一个标识数据，后端很多接口都会以它作为接口权限判断的依据;请求拦截器注入Token之后，所有用到Axios实例的接口请求都自动携带了Token

![图片展示了axios请求拦截器注入token的流程。左侧为“utils/request.js”，指向中间的“axios”圆圈，圈内标注“token统一注入”。从“axios”出发，分别指向右侧的“获取用户信息接口”“文章发布接口”“获取频道接口”三个方框。该图与文档中“请求拦截器注入token”部分内容对应，直观呈现了通过axios将token统一注入到多个接口请求中的操作流程。](/assets/react-notes/react-11.png)





## token持久化

> 业务背景: Token数据具有一定的时效时间，通常在几个小时，有效时间内无需重新获取，而基于Redux的存储方式又是基于内存的，刷新就会丢失，为了保持持久化，我们需要单独做处理

### 封装存取方法

```javascript
// 封装存取方法

const TOKENKEY = 'token_key'

function setToken (token) {
  return localStorage.setItem(TOKENKEY, token)
}

function getToken () {
  return localStorage.getItem(TOKENKEY)
}

function clearToken () {
  return localStorage.removeItem(TOKENKEY)
}

export {
  setToken,
  getToken,
  clearToken
}
```

### 实现持久化逻辑

```javascript
import { getToken, setToken } from '@/utils'
const userStore = createSlice({
  name: 'user',
  // 数据
  initialState: {
    token: getToken() || ''
  },
  // 同步修改方法
  reducers: {
    setUserInfo (state, action) {
      state.token = action.payload
      // 存入本地
      setToken(state.token)
    }
  }
})
```

刷新浏览器，通过Redux调试工具查看token数据  

![Redux 调试工具中的状态（令牌值已隐藏）](/assets/react-notes/react-12.png)

## 请求拦截器注入token

> 业务背景: Token作为用户的数据标识，在接口层面起到了接口权限控制的作用，也就是说后端有很多接口都需要通过查看当前请求头信息中是否含有token数据，来决定是否正常返回数据

> 拼接方式：config.headers.Authorization = `Bearer ${token}}`

![图片展示了axios请求流程。左侧“utils/http.js”模块通过箭头指向中间的“axios”模块，下方标注“token注入”。右侧有三个绿色矩形框，分别写着“获取用户信息”“提交文章发布”“获取频道列表”。该图与文档中“请求拦截器注入token”部分内容相关，说明在axios请求中，通过utils/http.js模块将token注入axios，再通过axios发起请求，实现获取用户信息、提交文章发布、获取频道列表等功能。](/assets/react-notes/react-13.png)

`utils/request.js`

```javascript
// 添加请求拦截器
request.interceptors.request.use(config => {
  // if not login add token
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
```

## 路由鉴权实现(权限控制）

> 业务背景：封装 `AuthRoute` 路由鉴权高阶组件，实现未登录拦截，并跳转到登录页面  
> 实现思路：判断本地是否有token，如果有，就返回子组件，否则就重定向到登录Login
> 
> ![图片展示了路由鉴权实现的流程。从路由组件出发，先判断是否有Token，若无Token则强制跳回登录，有Token则正常返回路由组件，进而返回路由组件或跳回登录。该图对应文档中封装`AuthRoute`路由鉴权高阶组件的实现思路，直观呈现了判断Token、路由组件返回及跳转登录等关键步骤，与上下文代码实现相呼应，帮助理解未登录拦截及重定向到登录页面的逻辑。](/assets/react-notes/react-14.png)

**实现步骤**

1. 在 components 目录中，创建 `AuthRoute/index.jsx` 文件
2. 登录时，直接渲染相应页面组件
3. 未登录时，重定向到登录页面
4. 将需要鉴权的页面路由配置，替换为 AuthRoute 组件渲染

**代码实现**  
`components/AuthRoute/index.jsx`

```jsx
import { getToken } from '@/utils'
import { Navigate } from 'react-router-dom'

const AuthRoute = ({ children }) => {
  const isToken = getToken()
  if (isToken) {
    return <>{children}</>
  } else {
    return <Navigate to="/login" replace />
  }
}

export default AuthRoute
```

`src/router/index.jsx`

```jsx
import { createBrowserRouter } from 'react-router-dom'

import Login from '@/pages/Login'
import Layout from '@/pages/Layout'
import AuthRoute from '@/components/Auth'


const router = createBrowserRouter([
  {
    path: '/',
    element: <AuthRoute><Layout /></AuthRoute>,
  },
  {
    path: '/login',
    element: <Login />,
  },
])

export default router
```

## API模块封装

解决思路：把项目中的所有接口按照业务模块以函数的形式统一封装到apis模块中

```JavaScript
//用户相关的所有请求
import { request } from '@/utils'

//登录请求
export function loginAPI(fromData){
    return request({
        url:'/authorizations',
        method:'POST',
        data:fromData
    })
}
//2.获取用户信息
export function getProfileAPI(){
    return request({
        url:'/user/profile',
        method:'GET'
    })
}
```

## 项目打包

```bash
npm run build
```

### 项目本地预览

**实现步骤**

1. 全局安装本地服务包 `npm i -g serve`  该包提供了serve命令，用来启动本地服务器
2. 在项目根目录中执行命令 `serve -s ./build`  在build目录中开启服务器
3. 在浏览器中访问：`http://localhost:3000/` 预览项目

### 优化-路由懒加载

**使用步骤**

1. 使用 lazy 方法导入路由组件
2. 使用内置的 Suspense 组件渲染路由组件

**代码实现**  
`router/index.js`

```jsx
import { createBrowserRouter } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import Login from '@/pages/Login'
import Layout from '@/pages/Layout'

import AuthRoute from '@/components/Auth'
// 1.lazy函数对组件进行导入
const Publish = lazy(() => import('@/pages/Publish'))
const Article = lazy(() => import('@/pages/Article'))
const Home = lazy(() => import('@/pages/Article'))

//配置路由实例
const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <AuthRoute>
        <Layout />
      </AuthRoute>
    ),
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={'加载中'}>
            <Home />
          </Suspense>
        )
      },
      {
        path: 'article',
        element: (
          <Suspense fallback={'加载中'}>
            <Article />
          </Suspense>
        )
      },
      {
        path: 'publish',
        element: (
          <Suspense fallback={'加载中'}>
            <Publish />
          </Suspense>
        )
      },
    ],
  },
  {
    path: '/login',
    element: <Login />,
  },
])

export default router
```

**查看效果**  
我们可以在打包之后，通过切换路由，监控network面板资源的请求情况，验证是否分隔成功

### 打包-打包体积分析

**业务背景**  
通过分析打包体积，才能知道项目中的哪部分内容体积过大，方便知道哪些包如何来优化  
**使用步骤**

1. 安装分析打包体积的包：`npm i source-map-explorer`
2. 在 package.json 中的 scripts 标签中，添加分析打包体积的命令
3. 对项目打包：`npm run build`（如果已经打过包，可省略这一步）
4. 运行分析命令：`npm run analyze`
5. 通过浏览器打开的页面，分析图表中的包体积

**核心代码**：

```json
"scripts": {
  "analyze": "source-map-explorer build/static/js/*.js",
}
```

### 优化-配置CDN

**分析说明**：通过 craco 来修改 webpack 配置，从而实现 CDN 优化  
**核心代码**  
`craco.config.js`

```javascript
// 添加自定义对于webpack的配置

const path = require('path')
const { whenProd, getPlugin, pluginByName } = require('@craco/craco')

module.exports = {
  // webpack 配置
  webpack: {
    // 配置别名
    alias: {
      // 约定：使用 @ 表示 src 文件所在路径
      '@': path.resolve(__dirname, 'src')
    },
    // 配置webpack
    // 配置CDN
    configure: (webpackConfig) => {
      let cdn = {
        js:[]
      }
      whenProd(() => {
        // key: 不参与打包的包(由dependencies依赖项中的key决定)
        // value: cdn文件中 挂载于全局的变量名称 为了替换之前在开发环境下
        webpackConfig.externals = {
          react: 'React',
          'react-dom': 'ReactDOM'
        }
        // 配置现成的cdn资源地址
        // 实际开发的时候 用公司自己花钱买的cdn服务器
        cdn = {
          js: [
            'https://cdnjs.cloudflare.com/ajax/libs/react/18.1.0/umd/react.production.min.js',
            'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.1.0/umd/react-dom.production.min.js',
          ]
        }
      })

      // 通过 htmlWebpackPlugin插件 在public/index.html注入cdn资源url
      const { isFound, match } = getPlugin(
        webpackConfig,
        pluginByName('HtmlWebpackPlugin')
      )

      if (isFound) {
        // 找到了HtmlWebpackPlugin的插件
        match.userOptions.files = cdn
      }

      return webpackConfig
    }
  }
}
```

`public/index.html`

```html
<body>
  <div id="root"></div>
  <!-- 加载第三发包的 CDN 链接 -->
  <% htmlWebpackPlugin.options.files.js.forEach(cdnURL => { %>
    <script src="<%= cdnURL %>"></script>
  <% }) %>
</body>
```



## useReducer基础使用

作用: 和useState的作用类似，让 React 管理多个**相对关联**的状态数据

```jsx
import { useReducer } from 'react'

// 1. 定义reducer函数，根据不同的action返回不同的新状态
function reducer(state, action) {
  switch (action.type) {
    case 'INC':
      return state + 1
    case 'DEC':
      return state - 1
    case 'SET':
      return action.payload
    default:
      return state
  }
}

function App() {
  // 2. 使用useReducer分派action，useReducer(reducer, 0)=>[state,dispatch]
  //调用dispatch({type:'INC'})=>通知reducer产生一个新的状态 使用这个新状态更新UI
  //传入reducer函数和状态的初始值
  const [state, dispatch] = useReducer(reducer, 0)
  return (
    <>
      {/* 3. 调用dispatch函数传入action对象 触发reducer函数，分派action操作，使用新状态更新视图 */}
      //dispatch中必须传入对象
      <button onClick={() => dispatch({ type: 'DEC' })}>-</button>
      {state}
      <button onClick={() => dispatch({ type: 'INC' })}>+</button>
      <button onClick={() => dispatch({ type: 'SET',payload:100 })}>update</button>
    </>
  )
}

export default App
```

### 更新流程

![示意图](/assets/react-notes/react-15.png)

## useMemo

**React 的规则：任何 state 变化 → 整个组件函数重新执行。**

作用：它在每次重新渲染的时候能够缓存计算的结果

### 看个场景

![图片展示了组件Component中count1和count2与fn（斐波那契数列之和）的关系。count1和count2分别指向fn，箭头旁标注“count2变化也会执行fn”。这与上下文提到的场景相呼应，说明原本基于count的变化计算斐波那契数列之和时，修改num状态会导致fn函数执行，是一种浪费。使用useMemo做缓存后，只有count依赖项发生变化时才重新计算，避免了这种浪费。](/assets/react-notes/react-16.png)

下面我们的本来的用意是想**基于count的变化计算斐波那契数列之和**，但是当我们修改num状态的时候，斐波那契求和函数也会被执行，显然是一种浪费

```jsx
// useMemo
// 作用：在组件渲染时缓存计算的结果

import { useState } from 'react'

function factorialOf(n) {
  console.log('斐波那契函数执行了')
  return n <= 0 ? 1 : n * factorialOf(n - 1)
}

function App() {
  const [count, setCount] = useState(0)
  // 计算斐波那契之和
  const sumByCount = factorialOf(count)

  const [num, setNum] = useState(0)

  return (
    <>
      {sum}
      <button onClick={() => setCount(count + 1)}>+count:{count}</button>
      <button onClick={() => setNum(num + 1)}>+num:{num}</button>
    </>
  )
}

export default App
```

### useMemo缓存计算结果

> 思路: 只有count发生变化时才重新进行计算
> 
> 使用useMemo做缓存之后可以保证之后count依赖项发生变化时才会重新计算
> 
> **与useEffect的区别**：useEffect发请求,useMemo将请求结果存储

```jsx
import { useMemo, useState } from 'react'

function fib (n) {
  console.log('计算函数执行了')
  if (n < 3) return 1
  return fib(n - 2) + fib(n - 1)
}

function App() {
  const [count, setCount] = useState(0)
  // 计算斐波那契之和
  // const sum = fib(count)
  // 通过useMemo缓存计算结果，只有count发生变化时useMemo中的函数才重新计算
  // useMemo中为计算函数，[count]为依赖数组
  const sum = useMemo(() => {
    return fib(count)
  }, [count])

  const [num, setNum] = useState(0)

  return (
    <>
      {sum}
      <button onClick={() => setCount(count + 1)}>+count:{count}</button>
      <button onClick={() => setNum(num + 1)}>+num:{num}</button>
    </>
  )
}

export default App
```

## React.memo

作用：允许组件在props没有改变的情况下跳过重新渲染

![这张图片展示了React组件渲染相关的示例图示，包含标注为App和Son的两个矩形框，分别对应应用中的顶层组件和子组件。箭头从App组件指向Son组件，代表组件间的层级关联。App组件右侧标注有“update”，表示App组件处于更新状态；Son组件的右侧同样标注有“update”，说明当顶层App组件更新时，未做优化的Son组件也会默认触发重新渲染，这和React中组件默认的渲染机制相对应，也就是顶层组件重新渲染时，其下的子组件都会被重新渲染。](/assets/react-notes/react-17.png)

### 组件默认的渲染机制

> **默认机制：顶层组件发生重新渲染，这个组件树的子级组件都会被重新渲染**

```jsx
// memo
// 作用：允许组件在props没有改变的情况下跳过重新渲染

import { useState } from 'react'

function Son() {
  console.log('子组件被重新渲染了')
  return <div>this is son</div>
}

function App() {
  const [, forceUpdate] = useState()
  console.log('父组件重新渲染了')
  return (
    <>
      <Son />
      <button onClick={() => forceUpdate(Math.random())}>update</button>
    </>
  )
}

export default App
```

### 使用React.memo优化

> 机制：只有props发生变化时才重新渲染  
> 下面的子组件通过 memo 进行包裹之后，返回一个新的组件MemoSon, 只有传给MemoSon的props参数发生变化时才会重新渲染

**props变化重新渲染**

```jsx
import {memo, useState } from 'react'

const MemoSon = memo(function Son() {
  console.log('子组件被重新渲染了')
  return <div>this is span</div>
})

function App() {
  console.log('父组件重新渲染了')

  const [count, setCount] = useState(0)
  return (
    <>
      <MemoSon count={count} />
      <button onClick={() => setCount(count + 1)}>+{count}</button>
    </>
  )
}

export default App
```

### props的比较机制

> 对于props的比较，进行的是‘浅比较’，底层使用 `Object.is` 进行比较，针对于对象数据类型，只会对比俩次的引用是否相等，如果不相等就会重新渲染，React并不关心对象中的具体属性
> 
> 机制：在使用memo缓存组件之后，React会对每一个prop使用Object.is比较新值和老值，返回true，表示没有变化

```Plain Text
//prop是简单类型
Object.is(3,3)=>true    没有变化
//prop是引用类型(对象/数组)
Object([], []) => false    有变化，React只关心引用是否变化
//保证引用稳定->useMemo组件渲染的过程中缓存一个值
```

```jsx
//当父组件的函数重新执行时，实际上形成的是新的数组引用
import {memo, useState } from 'react'

const MemoSon = React.memo(function Son() {
  console.log('子组件被重新渲染了')
  return <div>this is span{list}</div>
})

function App() {
  
  const [count, setCount] = useState(0)
  const list=[1,2,3]
  return (
    <>
      <MemoSon list={list} />
      <button onClick={() => setCount(count+1)}>
      </button>
    </>
  )
}

export default App
```

说明：虽然俩次的list状态都是 `[1,2,3]` , 但是因为组件App俩次渲染生成了不同的对象引用list，所以传给MemoSon组件的props视为不同，子组件就会发生重新渲染

### 自定义比较函数

> 如果上一小节的例子，我们不想通过引用来比较，而是完全比较数组的成员是否完全一致，则可以通过自定义比较函数来实现

```jsx
import React, { useState } from 'react'

// 自定义比较函数
function arePropsEqual(oldProps, newProps) {
  console.log(oldProps, newProps)
  return (
    oldProps.list.length === newProps.list.length &&
    oldProps.list.every((oldItem, index) => {
      const newItem = newProps.list[index]
      console.log(newItem, oldItem)
      return oldItem === newItem
    })
  )
}

const MemoSon = React.memo(function Son() {
  console.log('子组件被重新渲染了')
  return <div>this is span</div>
}, arePropsEqual)

function App() {
  console.log('父组件重新渲染了')
  const [list, setList] = useState([1, 2, 3])
  return (
    <>
      <MemoSon list={list} />
      <button onClick={() => setList([1, 2, 3])}>
        内容一样{JSON.stringify(list)}
      </button>
      <button onClick={() => setList([4, 5, 6])}>
        内容不一样{JSON.stringify(list)}
      </button>
    </>
  )
}

export default App
```

## useCallback

作用：在组件多次重新渲染的时候缓存函数

### 看个场景

![图片展示了一个React组件代码示例，用于说明传递回调函数给子组件时，若想避免子组件渲染，可使用`useCallback`缓存回调函数。代码中`Input`组件接收`onChange`属性，`App`组件将`changeHandler`函数作为`onChange`属性传给`Input`组件。`changeHandler`函数用于打印输入框值，`Input`组件通过`onChange`属性触发`changeHandler`。此示例与上文提到的传递回调函数给子组件，使用`useCallback`缓存函数以避免子组件渲染的内容相呼应。](/assets/react-notes/react-18.png)

上一小节我们说到，当给子组件传递一个`引用类型`prop的时候，即使我们使用了`memo` 函数依旧无法阻止子组件的渲染，其实传递prop的时候，往往传递一个回调函数更为常见，比如实现子传父，此时如果想要避免子组件渲染，可以使用 `useCallback`缓存回调函数

### useCallback缓存函数

> useCallback缓存之后的函数可以在组件渲染时保持引用稳定，也就是返回同一个引用

```jsx
// useCallBack

import { memo, useCallback, useState } from 'react'

const Input = memo(function Input({onChange}) {
  console.log('Son组件渲染了')
  return <input type="text" onChange={(e)=>onChange(e.target.value}/>
})

function App() {
  console.log('父组件重新渲染了')
  //使用useCallback包裹函数之后，函数可以保证在App重新渲染的时候保持稳定
  const changeHandler = useCallback((message) => {
    console.log(message)
  }, [])
  const [count,setCount]=useState(0)
  return (
    <div>
      <Input onChange={changeHandler} />
      <button onClick={() => setCount(count+1)}>{count}</button>
    </div>
  )
}

export default App
```

## forwardRef

![这张图展示了React中forwardRef的使用场景示意图，对应文档里对forwardRef作用的说明。图中呈现了父组件与子组件的层级结构，子组件内部包含一个input元素，图上方标注的文字明确说明：父组件能够通过ref获取到子组件内部的input元素，进而让该input元素实现聚焦。该图直观对应文档中forwardRef的作用，forwardRef允许组件借助ref将内部DOM节点暴露给父组件，帮助父组件获取并操作子组件的DOM元素。](/assets/react-notes/react-19.png)

作用：允许组件使用ref将一个DOM节点暴露给父组件（通过父组件去获取子组件的东西）

```jsx
import { forwardRef, useRef } from 'react'

//这两个参数都必不可少
//{...props} 是 JSX 的展开语法，作用是把父组件传进来的所有属性，「原封不动」地转交给内部的原生 <input>。
//Input(props, ref) 的第一个参数 props，是父组件写在标签上的所有东西：
//<MyInput placeholder="请输入" value={text} onChange={handleChange} className="my-input" />
//那么 props 就是：
//{ placeholder: "请输入", value: text, onChange: handleChange, className: "my-input" }
//而 {...props} 展开后等价于手写：
//<input placeholder="请输入" value={text} onChange={handleChange} className="my-input" type="text" ref={ref} />

const MyInput = forwardRef(function Input(props, ref) {
  return <input {...props} type="text" ref={ref} />
})

function App() {
  const ref = useRef(null)

  const focusHandle = () => {
    console.log(ref.current.focus())
  }

  return (
    <div>
      <MyInput ref={ref} />
      <button onClick={focusHandle}>focus</button>
    </div>
  )
}

export default App
```

## useImperativeHandle

作用：如果我们并不想暴露子组件中的DOM而是想暴露子组件内部的方法

![图片展示了父组件通过ref调用子组件内部的focus方法实现聚焦的场景。上方文字说明“父组件 通过ref调用子组件内部的focus方法实现聚焦”，下方是一个子组件示例，包含红色“focus”字样和一个<input/>标签。该图片与文档中介绍useImperativeHandle作用的内容相关，用于说明如果我们并不想暴露子组件中的DOM而是想暴露子组件内部的方法时，可以使用useImperativeHandle，此图通过示例直观呈现了这一用法。](/assets/react-notes/react-20.png)



```jsx
import { forwardRef, useImperativeHandle, useRef } from 'react'

const MyInput = forwardRef(function Input(props, ref) {
  // 实现内部的聚焦逻辑
  const inputRef = useRef(null)
  const focus = () => inputRef.current.focus()

  // 暴露子组件内部的聚焦方法
  useImperativeHandle(ref, () => {
    return {
    //需要暴露的方法，可以是一个也可以是多个
      focus
    }
  })

  return <input {...props} ref={inputRef} type="text" />
})

function App() {
  const ref = useRef(null)

  const focusHandle = () => ref.current.focus()

  return (
    <div>
      <MyInput ref={ref} />
      <button onClick={focusHandle}>focus</button>
    </div>
  )
}

export default App
```

## Class类组件-基础结构

顾名思义，Class API就是使用ES6支持的原生Class API来编写React组件

### 基础体验

通过一个简单的 Counter 自增组件看一下组件的基础编写结构

1. 通过类属性state定义状态数据 
2. 通过setState方法来修改状态数据 
3. 通过render来写UI模版(JSx语法一致)

```jsx
// class API
import { Component } from 'react'

class Counter extends Component {
  // 通过类属性state定义状态数据 
  state = {
    count: 0,
  }

  // 事件回调
  clickHandler = () => {
    // 通过setState方法来修改状态数据  触发UI组件渲染
    this.setState({
      count: this.state.count + 1,
    })
  }

  // 通过render来写UI模版(JSx语法一致)
  render() {
    return <button onClick={this.clickHandler}>+{this.state.count}</button>
  }
}

function App() {
  return (
    <div>
      <Counter />
    </div>
  )
}

export default App
```

### 组件生命周期函数

组件从创建到销毁的各个阶段自动执行的函数就是生命周期函数

![这是一张React类组件生命周期的示意图，清晰展示了组件从挂载、更新到卸载的完整流程。左侧标注了“Render阶段”（纯净无副作用，可能被React暂停）和“Commit阶段”（可使用DOM、运行副作用）两个核心阶段：挂载时从constructor开始，经过render后进入Commit阶段，执行componentDidMount；更新时由New props、setState()或forceUpdate()触发，经过render后执行componentDidUpdate；卸载时在Commit阶段执行componentWillUnmount。该图直观呈现了文档中“组件从创建到销毁的各个阶段自动执行的函数就是生命周期函数”这一内容，对应生命周期函数的运行流程。](/assets/react-notes/react-21.png)

1. componentDidMount:组件挂载完毕自动执行 - 异步数据获取（比如获取后端数据）
2. componentWillUnmount:组件卸载时自动执行 - 清理副作用

```JavaScript
import { Component } from 'react'

class Counter extends Component {
  // 生命周期函数
  //组件渲染完毕执行一次 发送网络请求
  componentDidMount(){
      console.log('组件渲染完毕了，请求发送起来')
      //声明定时器
      this.timer=setInterval(()=>{
          console.log('定时器运行中')
      },1000)
  }
  //组件卸载掉时候自动执行 副作用清理的工作，例如： 清除定时器 清除事件绑定
  componentWillUnmount(){
      console.log('组件Counter被卸载了')
      //清除定时器
      clearInterval(this.timer)
  }
  render() {
    return <div>i am Son</div>
  }
}

function App() {
  const [show,setShow]=useState(true)
  return (
    <div>
      {show&&<Counter/>}
      <button onClick={()=>setShow(false)}>unmount</button>
    </div>
  )
}

export default App
```



### 类组件的组件通信

类组件和Hooks编写的组件在组件通信的思想上完全一致

1. 父传子:通过prop绑定数据
2. 子传父:通过prop绑定父组件中的函数，子组件调用
3. 兄弟通信:状态提升，通过父组件做桥接

#### 父传子

```jsx
// class API
import { Component } from 'react'

class Son extends Component {
  render() {
    const { count } = this.props
    return <div>this is Son, {count}</div>
  }
}

class App extends Component {
  // 状态变量
  state = {
    count: 0,
  }

  setCount = () => {
    this.setState({
      count: this.state.count + 1,
    })
  }

  // UI模版
  render() {
    return (
      <>
        <Son count={this.state.count} />
        <button onClick={this.setCount}>+</button>
      </>
    )
  }
}

export default App
```

#### 子传父

```jsx
// class API
import { Component } from 'react'

class Son extends Component {
  render() {
    const { msg, onGetSonMsg } = this.props
    return (
      <>
        <div>this is Son, {msg}</div>
        <button onClick={() => onGetSonMsg('this is son msg')}>
          changeMsg
        </button>
      </>
    )
  }
}

class App extends Component {
  // 状态变量
  state = {
    msg: 'this is initail app msg',
  }

  onGetSonMsg = (msg) => {
    this.setState({ msg })
  }

  // UI模版
  render() {
    return (
      <>
        <Son msg={this.state.msg} onGetSonMsg={this.onGetSonMsg} />
      </>
    )
  }
}

export default App
```

总结

1. 思想保持一致
2. 类组件依赖this

更多阅读  
[Component – React 中文文档](https://zh-hans.react.dev/reference/react/Component)

## zustand快速上手

[Zustand Documentation](https://docs.pmnd.rs/zustand/getting-started/introduction)

### store/index.js - 创建store

```javascript
import { create } from 'zustand'

const useStore = create((set) => {
  return {
    count: 0,
    inc: () => {
      set(state => ({ count: state.count + 1 }))
    }
  }
})

export default useStore
```

### app.js - 绑定组件

```jsx
import useStore from './store/useCounterStore.js'

function App() {
  const { count, inc } = useStore()
  return <button onClick={inc}>{count}</button>
}

export default App
```

### 异步支持

对于异步操作的支持不需要特殊的操作，直接在函数中编写异步逻辑，最后把接口的数据放到set函数中返回即可

#### store/index.js - 创建store

```javascript
import { create } from 'zustand'

const URL = 'http://geek.itheima.net/v1_0/channels'

const useStore = create((set) => {
  return {
    count: 0,
    ins: () => {
      return set(state => ({ count: state.count + 1 }))
    },
    channelList: [],
    fetchChannelList: async () => {
      const res = await fetch(URL)
      const jsonData = await res.json()
      set({channelList: jsonData.data.channels})
    }
  }
})

export default useStore
```

#### app.js - 绑定组件

```jsx
import { useEffect } from 'react'
import useChannelStore from './store/channelStore'

function App() {
  const { channelList, fetchChannelList } = useChannelStore()

  useEffect(() => {
    fetchChannelList()
  }, [fetchChannelList])

  return (
    <ul>
      {channelList.map((item) => (
        <li key={item.id}>{item.name}</li>
      ))}
    </ul>
  )
}

export default App
```

### 切片模式

场景：当我们单个store比较大的时候，可以采用一种`切片模式`进行模块拆分再组合

#### 拆分并组合切片

```javascript

import { create } from 'zustand'

// 创建counter相关切片
const createCounterStore = (set) => {
  return {
    count: 0,
    setCount: () => {
      set(state => ({ count: state.count + 1 }))
    }
  }
}

// 创建channel相关切片
const createChannelStore = (set) => {
  return {
    channelList: [],
    fetchGetList: async () => {
      const res = await fetch(URL)
      const jsonData = await res.json()
      set({ channelList: jsonData.data.channels })
    }
  }
}

// 组合切片
const useStore = create((...a) => ({
  ...createCounterStore(...a),
  ...createChannelStore(...a)
}))
```

#### 组件使用

```jsx
function App() {
  const {count, inc, channelList, fetchChannelList } = useStore()
  return (
    <>
      <button onClick={inc}>{count}</button>
      <ul>
        {channelList.map((item) => (
          <li key={item.id}>{item.name}</li>
        ))}
      </ul>
    </>
  )
}

export default App
```

### 对接DevTools

> 简单的调试我们可以安装一个 名称为 simple-zustand-devtools 的调试工具

#### 安装调试包

```bash
npm i simple-zustand-devtools -D
```

#### 配置调试工具

```javascript
import create from 'zustand'

// 导入核心方法
import { mountStoreDevtool } from 'simple-zustand-devtools'

// 省略部分代码...


// 开发环境开启调试
if (process.env.NODE_ENV === 'development') {
  mountStoreDevtool('channelStore', useChannelStore)
}


export default useChannelStore
```

#### 打开 React调试工具

![示意图](/assets/react-notes/react-22.png)

## Mobx

### Mobx介绍

1. Mobx是一个功能强大，上手非常容易的状态管理工具。
2. Mobx背后的哲学很简单:任何源自应用状态的东西都应该自动地获得。
3. Mobx利用getter和setter来收集组件的数据依赖关系，从而在数据发生变化的时候精确知道哪些组件需要重绘，在界面的规模变大的时候，往往会有很多细粒度更新。

![这张图是Mobx的核心工作机制及代码示例示意图。它展示了Mobx的运作流程：事件触发Actions，Actions可修改State；State更新后会生成Computed values，最终触发Reactions，且Actions还可调用事件。图中还对应给出了各环节的代码示例：标注@action的代码定义了修改State的方法，@observable标记了可观察的todo数据，@computed定义了衍生计算值，@observer修饰的组件则实现了数据变化后的视图响应，清晰呈现了Mobx的运行逻辑与实际代码实现方式。](/assets/react-notes/react-23.png)

Mobx与redux的区别

- IMobx写法上更偏向于OOP
- 对一份数据直接进行修改操作，不需要始终返回一个新的数据
- 并非单一store,可以多store。
- Redux默认以avaScript原生对象形式存储数据，而Mobx使用可观察对象.

### Mbox的使用

#### observable和autorun

> observable ：把一个普通变量/对象/类属性变成可观察状态  
> autorun：传入一个函数，MobX 会立刻执行一次，并在这个过程中自动记录它读取了哪些 `observable`。之后只要其中任意一个 `observable` 变了，`autorun` 里的函数就自动重跑。

```Thrift
import { observable, autorun } from 'mobx'

//对普通数据类型的监听
const value = observable.box(0);
const number = observable.box(100);
//第一次执行，之后在函数体中跟自己相关的数据每次改变也会执行
autorun(() => {
    console.log(value.get());
    //也可以直接传入对象，不用get方法
    //console.log(value);
};

//取消订阅
//销毁autorun，可以设置一个变量，之后在useEffect中的return函数中调用
var unsubscirbe = autorun(() => {
    console.log(number.get());
};

//

value.set(1);
value.set(2);
number.set(101);
//0,1,2。//autorun 使用到才能被执行
//只能是同步，异步需要处理

//观察对象，通过map
const myobj = observable.map({ key: "value"});
//map.set("key","new value");
//也可以直接改变对象中的属性值    myobj.key="jack"
//map.get("key")

//观察对象，不通过map
const map = observable({ key: "value"});

//map.key map.key="xiaoming"

//观察数组
const list = observable([1, 2, 4]);
list[2] = 3;
```

#### action，runInAction和严格模式

> `action` / `runInAction`：唯一允许改状态的地方（同步用 action，异步回调用 runInAction）

```TypeScript
import {observable, action, configure,runInAction} from 'mobx';
import axios from 'axios'
//开启严格模式，必须写action
configure({enforceActions:'always'})
//如果是never，可以不写action，
//最好设置always，防止任意地方修改值， 降低不确定性。
const store = observable({
    isTabbarShow:true,
    list:[],
    cityName:"北京"，
    changeShow(){
        this.isTabbarShow = true
    },
    changeHide(){
        this.isTabbarShow = false
    },
    getList(){
        axios({
            通过API请求获取后端数据
        }).then(res=>{
            //对于异步事件，在严格模式下，会被认为更新列表数据的时候不是在store中改的
            //需要引入runInAction解决这个问题，以支持回调函数
            runInAction(()=>{
                this.list=res.data.list
            })
        }
        
    },
 },{
        changeHide:action,
        changeShow:action //标记两个方法是action，专门修改可观测的value
 })
 
//另一种写法,需要安装npm包以支持装饰器
class store {
    @observable isTabbarShow = true;
    @observable list = [];
    @action changeShow(){
        this.isTabbarShow = true
    }
    @action changeHide(){
        this.isTabbarShow = false
    }
    @action add =（）=> {
        this.number++;
    }//action只能影响正在运行的函数，而无法影响当前函数调用的异步操作
    @action load = async()=>(
        const data = await getData();
        runInAction(() => {
            this.name = data.name;
        });
    }//runInAction 解决异步问题
}
const newStore = new store()
export default newStore
```

#### mobx-react的使用

`mobx-react` 是 MobX 官方的 React 绑定库，核心就解决一件事：让 React 组件"看得见" observable，observable 一变，组件自动重渲染。下面用当前主流的 **MobX 6 + 函数组件（mobx-react-lite）** 写法讲，附带完整可抄的示例。

##### 一、核心 API

| API | 作用 |
|-|-|
| `observer(Component)` | 把组件变成响应式：组件内部读到的 observable 一变，自动重渲染 |
| `<Observer>{() => <JSX>}</Observer>` | 局部响应式片段，只让这一小块随 observable 变，不必整组件 observer |
| `Provider` / `inject` | 老写法（mobx-react 4/5），现在不推荐，改用 React Context 传 store |

> 现在函数组件统一从 `mobx-react-lite` 拿 `observer`（它也包含在 `mobx-react` 里）。类组件才用 `mobx-react` 的 `observer`。

##### 二、安装

```bash
npm install mobx mobx-react-lite
```

##### 三、先写一个 store（MobX 6 标准写法）

```js
// store.js
import { makeObservable, observable, action, runInAction, computed } from "mobx";
import { configure } from "mobx";
import axios from "axios";

configure({ enforceActions: "always" }); // 严格模式：改状态必须走 action

class CounterStore {
  count = 0;
  list = [];
  loading = false;

  constructor() {
    // MobX 6 必须显式声明哪些字段是 observable / action
    //makeObservable用来声明：对象里哪些数据需要被追踪，哪些是计算值，哪些方法负责修改数据
    makeObservable(this, {
      count: observable,
      list: observable,
      loading: observable,
      increment: action,
      decrement: action,
      fetchList: action,   // 注意：异步 action 本身也要标 action
      double: computed,    // 派生值
    });
  }

  increment = () => { this.count++; };
  decrement = () => { this.count--; };

  // 派生状态：自动随 count 变化，且带缓存
  get double() { return this.count * 2; }

  fetchList = async () => {
    this.loading = true;            // 在 action 内（同步部分）
    try {
      const res = await axios.get("/api/list");
      runInAction(() => {           // 异步回调里用 runInAction 包修改
        this.list = res.data;
      });
    } finally {
      runInAction(() => { this.loading = false; });
    }
  };
}

export const store = new CounterStore();
```

##### 四、用 React Context 把 store 传下去（替代老的 inject）

```jsx
// StoreContext.js
import { createContext, useContext } from "react";
import { store } from "./store";

export const StoreContext = createContext(store);
export const useStore = () => useContext(StoreContext);
```

##### 五、组件用 `observer` 包裹 —— 关键一步

```jsx
// Counter.jsx
import { observer } from "mobx-react-lite";
import { useStore } from "./StoreContext";

// 必须用 observer 包裹，组件才会随 store 自动重渲染
const Counter = observer(() => {
  const store = useStore();

  return (
    <div>
      <p>count: {store.count}</p>
      <p>double: {store.double}</p>      {/* computed 自动更新 */}
      <button onClick={store.increment}>+1</button>
      <button onClick={store.decrement}>-1</button>
    </div>
  );
});

export default Counter;
```

```jsx
// List.jsx
import { observer } from "mobx-react-lite";
import { useStore } from "./StoreContext";

const List = observer(() => {
  const store = useStore();

  return (
    <div>
      <button onClick={store.fetchList}>加载列表</button>
      {store.loading && <span>加载中…</span>}
      <ul>
        {store.list.map((item) => (
          <li key={item.id}>{item.name}</li>
        ))}
      </ul>
    </div>
  );
});

export default List;
```

```jsx
// App.jsx
import { StoreContext } from "./StoreContext";
import { store } from "./store";
import Counter from "./Counter";
import List from "./List";

export default function App() {
  return (
    // 在根组件把 store 提供出去
    <StoreContext.Provider value={store}>
      <Counter />
      <List />
    </StoreContext.Provider>
  );
}
```

##### 六、局部响应式：`<Observer>`

只想让某一小块随 observable 变，而不想整组件 observer 时：

```jsx
import { Observer } from "mobx-react-lite";
import { useStore } from "./StoreContext";

function Footer() {
  const store = useStore();
  return (
    <footer>
      <Observer>
        {() => <span>当前计数：{store.count}</span>}
      </Observer>
    </footer>
  );
}
```

##### 七、几个最容易踩的坑

1. **必须 `observer` 包裹才响应**：没包裹的组件，即使读了 `store.count`，值变了也不会重渲染。
2. **不要解构 store**：`const { count, increment } = store` 会把值"拷"出来，失去响应性。要用 `store.count` 这种"通过点访问"的方式在 render 里读取。
3. **严格模式下改状态要在 action 里**：组件里直接 `store.count++` 在 `enforceActions:'always'` 下会报错——要么点按钮调 action 方法，要么用 `runInAction`。
4. **`observer` 放在最靠近读取位置的组件上**最好，避免整棵大树无谓重渲染。
5. **`computed` 是只读派生值**，不要在里面改状态；它随依赖自动算、且带缓存。

##### 八、和前面概念的对应关系（串起来）

- `observable` / `action` / `runInAction`：在 **store 层**管状态和修改（你上一段的代码）
- `observer` / `<Observer>`：在 **视图层**把"读 observable"和"重渲染"绑起来——这就是 React 里替代 `autorun` 干"状态变 → UI 变"那件事的机制（autorun 更多用于非 UI 的副作用）
- `makeObservable`：让 MobX 能追踪这些数据
- `Context`：让组件拿到同一个 store，**Context 不是 MobX 必需的**，组件也可以直接 `import {store}`；使用 Context，主要是为了更方便地控制 store 的提供范围和替换实例
- 直接 import 是“组件自己指定用哪个 store”；Context 是“上层给哪个，组件就用哪个”

## useState

### 简单场景

> 简单场景下，可以使用TS的自动推断机制，不用特殊编写类型注解，运行良好；
> 
> 通常React会根据传入useState的默认值来自动推导类型，不需要显式标注类型

```typescript
const [val, toggle] =useState(false)

// `val` 会被自动推断为布尔类型
// `toggle` 方法调用时只能传入布尔类型
```

### 复杂场景

> 复杂数据类型，useState支持通过`泛型参数`指定初始参数类型以及setter函数的入参类型

```typescript
//限制useState函数参数的初始值必须满足类型为:User|()=>User
//限制setUser函数的参数必须满足类型为:User|()=> User|undefined
//user状态数据具备User类型相关的类型提示
type User = {
  name: string
  age: number
}
const [user, setUser] = useState<User>({
  name: 'jack',
  age: 18
})
// 执行setUser
setUser(newUser)
// 这里newUser对象只能是User类型
```

### 没有具体默认值

> 实际开发时，有些时候useState的初始值可能为null或者undefined，按照泛型的写法是不能通过类型校验的，此时可以通过完整的类型联合null或者undefined类型即可

```typescript
type User = {
  name: String
  age: Number
}
const [user, setUser] = useState<User>(null)
// 上面会类型错误，因为null并不能分配给User类型

const [user, setUser] = useState<User | null>(null)
// 上面既可以在初始值设置为null，同时满足setter函数setUser的参数可以是具体的User类型

//为了类型安全 可选链做类型守卫
//只有user不为null(不为空值)的时候才进行点运算
return <>this is app {user?.age}</>
```

## 为Props添加类型

> props作为React组件的参数入口，添加了类型之后可以限制参数输入以及在使用props有良好的类型提示

### 使用interface接口

```tsx
interface Props {
  className: string
}

//说明:限制作用，Button组件只能传入名称为className的prop参数，类型为string，且为必填
export const Button = (props:Props)=>{
  const { className } = props
  return <button className={ className }>Test</button>
}
```

### 使用自定义类型Type

```tsx
type Props =  {
  className: string
}

export const Button = (props:Props)=>{
  const { className } = props
  return <button className={ className }>Test</button>
}
```

## 为Props的chidren属性添加类型

> children属性和props中其他的属性不同，它是React系统中内置的，其它属性我们可以自由控制其类型，children属性的类型最好由React内置的类型提供，兼容多种类型

```tsx
type Props = {
  children: React.ReactNode
}

export const Button = (props: Props)=>{
   const { children } = props
   return <button>{ children }</button>
}
```

> 说明：React.ReactNode是一个React内置的联合类型，包括 `React.ReactElement`、`string`、`number`、`React.ReactFragment`、`React.ReactPortal`、`boolean`、`null`、`undefined`，children可以是以上多种类型。

## 为事件prop添加类型

组件经常执行类型为函数的prop实现子传父，这类prop重点在于函数参数类型的注解

说明:

1. 在组件内部调用时需要遵守类型的约束，参数传递需要满足要求
2. 绑定prop时如果绑定内联函数直接可以推断出参数类型，否则需要单独注解匹配的参数类型

```tsx
// props + ts
type Props = {
  onGetMsg?: (msg: string) => void
}

function Son(props: Props) {
  const { onGetMsg } = props
  const clickHandler = () => {
    onGetMsg?.('this is msg')
  }
  return <button onClick={clickHandler}>sendMsg</button>
}

function App() {
  const getMsgHandler = (msg: string) => {
    console.log(msg)
  }
  return (
    <>
      <Son onGetMsg={(msg) => console.log(msg)} />
      <Son onGetMsg={getMsgHandler} />
    </>
  )
}

export default App
```

## 为事件handle添加类型

> 为事件回调添加类型约束需要使用React内置的泛型函数来做，比如最常见的鼠标点击事件和表单输入事件：

```tsx
function App(){
  const changeHandler: React.ChangeEventHandler<HTMLInputElement> = (e)=>{
    console.log(e.target.value)
  }

  const clickHandler: React.MouseEventHandler<HTMLButtonElement> = (e)=>{
    console.log(e.target)
  }

  return (
    <>
      <input type="text" onChange={ changeHandler }/>
      <button onClick={ clickHandler }> click me!</button>
    </>
  )
}
```

## axios安装配置

### 安装axios

```bash
npm i axios
```

### 简易封装

```typescript
import axios from 'axios'

const requestInstance = axios.create({
  baseURL: 'http://geek.itheima.net/v1_0',
  timeout: 5000,
})
//请求拦截器
requestInstance.interceptors.request.use(
  (config) => {
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)
//响应拦截器
requestInstance.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    return Promise.reject(error)
  }
)

export default requestInstance
```

```typescript
import requestInstance from './http'

export { requestInstance as http }
```

## API模块测试使用

axios提供了request泛型方法，方便我们传入类型参数推导出接口返回值的类型

说明:泛型参数Type的类型决定了res.data的类型

1. 根据接口文档创建一个通用的泛型接口类型(多个接口返回值的结构是相似的)
2. 根据接口文档创建特有的接口数据类型(每个接口有自己特殊的数据格式)
3. 组合1和2的类型，得到最终传给request泛型的参数类型

接口通用泛型是最外层

具体接口类型中：ChannelItem是内层，ChannelRes是外层

![图片展示了API模块测试中获取所有频道列表接口的响应数据结构。数据包含channels数组，数组中每个对象有id（频道id，integer类型）和name（频道名字，string类型）两个属性；还包含message（响应消息，string类型）。该图片与文档中API模块测试内容相关，说明了接口返回数据的结构，帮助理解泛型接口类型创建时的数据格式，是接口通用泛型创建的基础。](/assets/react-notes/react-24.png)



![示意图](/assets/react-notes/react-25.png)

### 封装泛型

[获取-所有频道列表 - 黑马前端](https://apifox.com/apidoc/shared-fa9274ac-362e-4905-806b-6135df6aa90e/api-23348775)

```typescript
export type ResType<T> = {
  message: string
  data: T
}
```

### 封装请求函数

```tsx
import { http } from '@/utils'
import type { ResType } from './shared'

type ChannelRes = {
  channels: { id: number; name: string }[]
}
//上面分开写的话可以这样写
type ChannelItem={
    id:number
    name: string
}
type ChannelRes = {
    channels: ChannelItem[]
}

export function fetchChannelAPI() {
  return http.request<ResType<ChannelRes>>({
    url: '/channels',
  })
}
```

### 测试API函数

```typescript
fetchChannelAPI().then((res) => {
  console.log(res.data.data.channels)
})
```

## Fiber

背景

如果渲染一个复杂的组件树，主线程会被长时间占用，导致:

- 用户输入无响应:打字输入迟迟不显示。
- 动画效果卡顿:CSS动画、页面滚动掉帧。

**同步渲染的阻塞问题**

![图片展示了React同步渲染阻塞问题的流程。用户触发状态更新后，浏览器主线程开始冗长的同步渲染任务，计算VDOM Diff不可中断，任务仍在进行，用户感到页面卡顿。此图与上下文紧密相关，直观呈现了同步渲染阻塞导致主线程被长时间占用，进而影响用户输入无响应、动画效果卡顿等问题，为理解React Fiber拆解更新任务、避免阻塞提供可视化参考。](/assets/react-notes/react-26.png)

**核心思想：**将一个庞大的更新任务，拆解成许多微小的工作单元(Fiber)。

React 可以在每完成一个工作单元后，将控制权交还给浏览器，检查是否有更高优先级的任务(如用户输入)。

这个过程是可中断、可恢复的。

**Fiber的两个阶段**

为了实现“可中断”更新，React将工作流划分为两个阶段。

1. 渲染/调和阶段(Render/Reconciliation Phase)，这是一个可中断的异步阶段。

- 构建“工作中”的Fiber树(work-in-progresstree).
- 计算出所有节点的变更。
- 此过程可以被暂停、重做、丢弃，不会产生用户可见的副作用。

2.提交阶段(Commit Phase)，这是一个不可中断的同步阶段。

- 一旦调和阶段完成，进入提交阶段。
- 将计算出的所有变更一次性应用到DOM上。
- 此过程必须同步，以确保UI的一致性，避免出现渲染了一半的界面。

**解决问题**

1. 增量渲染，避免主线程阻塞：核心价值。

通过将任务拆分到多个浏览器帧中执行，Fiber极大地减少了单次IS执行时间，让应用保持流畅响应。

1. 实现更新的优先级调度：任务可中断，React能为不同更新赋予不同优先级。

- 最高优先级:用户输入(打字、点击)
- 中等优先级:动画更新
- 低优先级:网络请求返回的数据更新

1. 为并发特性铺平道路：Fiber是一种底层架构，它为React未来的诸多新特性提供了可能性。

我们今天熟知的 Suspense 、useTransition 和 useDeferredValue 等并发特性，都建立在 Fiber 可中断和可调度的能力之上。

**Fiber 是 React 内部机制，不需要手动使用。** 如果想利用它的优先级调度，可以用下面两个 Hook。

#### 1. `useTransition`：让某次更新不那么紧急

假设搜索结果列表很大，更新列表比较耗时，我们希望输入框始终保持流畅

```Plain Text
import { memo, useState, useTransition } from 'react';
//这是TypeScript 中“参数解构 + 类型标注”的写法。在这个 React 示例里，它表示接收组件的 props。
const ResultList = memo(function ResultList({
  query,
  items,
}: {
//这是对象解构，从传入的 props 对象中取出 query 和 items
  query: string;
  items: string[];
}) {
  const results = items.filter(item => item.includes(query));

  return (
    <ul>
      {results.map(item => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
});

export default function Search({ items }: { items: string[] }) {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  //isPending 是 useTransition 返回的一个布尔值，表示过渡更新是否还在进行中
  //它由 React 自动维护，不需要你手动设置
  const [isPending, startTransition] = useTransition();

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;

    // 紧急更新：输入框立即响应
    setInput(value);

    // 非紧急更新：列表渲染可以被更紧急的更新打断
    startTransition(() => {
      setQuery(value);
    });
  }

  return (
    <>
      <input value={input} onChange={handleChange} />

      {isPending && <span>正在更新结果...</span>}

      <ResultList query={query} items={items} />
    </>
  );
}
```

用户连续输入时：

- `input` 优先更新，输入框及时显示文字。
- `query` 触发的列表更新属于非紧急更新。
- 如果列表还没渲染完又有新输入，React 可以优先处理输入，再处理新的列表结果。

`memo` 用来避免列表在仅 `input` 变化、`query` 还没变化时跟着重新计算

#### 2. `useDeferredValue`：让某个值延后用于渲染

输入框使用最新的 `input`，列表可以暂时显示旧结果，再更新为最新结果。这里的 `SlowList` 通常配合 `memo`，避免输入变化时发生不必要的渲染。

```JavaScript
const [input, setInput] = useState('');
const deferredInput = useDeferredValue(input);

return (
  <>
    <input value={input} onChange={e => setInput(e.target.value)} />
    <SlowList query={deferredInput} />
  </>
);
```

简单记：一个让状态延后更新，一个让值延后更新

- **`useTransition`：标记一次非紧急的状态更新。**
- **`useDeferredValue`：给部分 UI 使用一个延后的值。**

## 虚拟列表

**一种长列表性能优化方式：只渲染可视区域附近的数据，而不是把全部数据都渲染成 DOM。**

比如列表有 10 万条数据，但屏幕一次只能显示 10 条，就只渲染这 10 条及上下少量缓冲项。滚动时，再替换成对应位置的数据，如果这些数据都渲染，就可能创建 10 万个列表项 DOM，增加渲染、内存、布局和绘制开销。

下面是一个固定行高的示例，加了上下各 3 条缓冲，避免滚动时边缘容易露白：

```JavaScript
import { useState } from 'react';

const ROW_HEIGHT = 30;
const VIEW_HEIGHT = 300;
const BUFFER = 3;

const items = Array.from({ length: 100_000 }, (_, id) => ({
  id,
  name: `第 ${id + 1} 条数据`,
}));

export default function VirtualList() {
  const [scrollTop, setScrollTop] = useState(0);

  const start = Math.max(
    0,
    Math.floor(scrollTop / ROW_HEIGHT) - BUFFER,
  );
  const end = Math.min(
    items.length,
    Math.ceil((scrollTop + VIEW_HEIGHT) / ROW_HEIGHT) + BUFFER,
  );

  return (
    <div
      style={{ height: VIEW_HEIGHT, overflowY: 'auto' }}
      onScroll={event => setScrollTop(event.currentTarget.scrollTop)}
    >
      {/* 撑起完整高度，让滚动条代表全部数据 */}
      <div style={{ height: items.length * ROW_HEIGHT, position: 'relative' }}>
        {/* 将当前这段数据放到对应位置 */}
        <div style={{ position: 'absolute', top: start * ROW_HEIGHT, width: '100%' }}>
          {items.slice(start, end).map(item => (
            <div key={item.id} style={{ height: ROW_HEIGHT }}>
              {item.name}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

这里有三个关键点：

1. **外层容器**：固定高度，负责滚动。
2. **占位容器**：撑起全部数据应有的高度。
3. **实际列表项**：只渲染可视区域及缓冲区域，随滚动更新位置。

实际项目通常使用 `react-window`、`@tanstack/react-virtual` 等库，处理动态行高、滚动定位等细节。另外，列表项滚出区域后可能被卸载，需要保留的勾选、编辑状态应放在列表外部，并按数据 ID 保存。

## lazy代码分割

**把组件代码拆成独立的包，等需要渲染时再加载，减少首屏需要下载和执行的 JavaScript，常用于路由页面、大型弹窗、图表、编辑器等组件。**

使用 `lazy` 声明懒加载组件，再用 `Suspense` 提供加载时的占位内容：

**`import()`**：动态导入模块，让构建工具能够进行代码分割。

**`lazy()`**：把异步加载的模块作为 React 组件使用。

**`Suspense`**：组件尚未准备好时显示占位内容。

```JavaScript
import { lazy, Suspense, useState } from 'react';

// 在组件外声明
const Report = lazy(() => import('./Report'));

export default function App() {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <button onClick={() => setVisible(true)}>
        查看报表
      </button>

      {visible && (
      //fallback是 Suspense 的一个 prop（属性），用来指定等待期间显示什么内容。也可以传入自定义组件：
      //<Suspense fallback={<Loading />}>
      //    <Report />
      //</Suspense>
      
        <Suspense fallback={<div>加载中...</div>}>
          <Report />
        </Suspense>
      )}
    </div>
  );
}
```

**执行过程**

1. **构建时**：Vite、Webpack 等工具识别动态 `import()`，将相关代码拆分为独立的 chunk。
2. **打开页面**：`visible` 为 `false`，React 不会调用 `Report` 的加载函数。
3. **点击按钮**：开始渲染 `<Report />`，React 调用 `import('./Report')`。
4. **加载期间**：`Suspense` 显示“加载中...”。
5. **加载完成**：显示报表组件，React 缓存加载结果。

关闭后再次打开，不会因为重新挂载组件就重新调用这个加载函数；但组件自身的状态仍可能因卸载而重置。

**注意事项：**不要在组件函数内部声明 `lazy`

```Plain Text
// ❌ 每次渲染都会创建新的组件类型，可能导致状态重置
function App() {
  const Report = lazy(() => import('./Report'));
}
```

此外

- 按首次渲染触发加载，不是自动等滚动进入可视区域才加载。
- 如果首屏直接渲染懒加载组件，它就会立即开始加载。
- `Suspense` 不处理加载失败；网络错误等失败情况需要由错误边界（Error Boundary）提供兜底。

## Error Boundary

用于捕获子组件在渲染等过程中出现的错误，并显示备用界面，避免整个页面因为局部错误而崩溃。例如报表组件报错，可以只显示“报表加载失败”，导航栏和其他内容仍然正常使用。

如果项目已经安装了 `@sentry/react`（SDK），直接使用它提供的 `ErrorBoundary`，不用自己写类组件。如果没有的话需要自己实现这个`ErrorBoundary`类组件

使用时包住可能出错的组件：

```JavaScript
function Report() {
  throw new Error('报表渲染失败');
  return <div>报表内容</div>;
}

function App() {
  return (
    <div>
      <nav>导航栏</nav>

      <ErrorBoundary fallback={<div>报表出了点问题，请稍后再试</div>}>
        <Report />
      </ErrorBoundary>
    </div>
  );
}
```

`Report` 渲染时抛出错误，错误边界会显示 `fallback`，外面的导航栏不受影响。

**哪些错误捕获不到？**

普通错误边界不捕获以下场景：

- **事件处理函数里的错误**，例如点击按钮时抛错。
- **普通异步回调里的错误**，例如 `setTimeout`、独立的 Promise 或请求回调。
- **服务端渲染期间的错误**。

**哪些错误能捕获到？**

主要能捕获它下方组件树中，React 执行组件过程中抛出的错误

- **渲染错误**：函数组件执行、计算 JSX 时出错。
- **类组件构造函数错误**：`constructor` 中抛错。
- **生命周期错误**：例如 `componentDidMount`、`componentDidUpdate` 中抛错。
- **Effect 同步错误**：`useEffect`、`useLayoutEffect` 的执行或清理函数中同步抛错。
- **`lazy` 加载失败**：动态导入失败后，React 会把加载错误交给最近的错误边界。
{% endraw %}

