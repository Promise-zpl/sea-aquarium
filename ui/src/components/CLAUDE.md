# src/components/ CLAUDE.md

> **导航**: [根目录](../../../../CLAUDE.md) > [ui/](../../CLAUDE.md) > src/components/

## 📦 模块概述

`src/components/` 包含所有 React 组件，按功能模块组织。组件使用函数式编程和 React Hooks，遵循 Next.js 和 React 最佳实践。

## 📁 目录结构

```
components/
├── chat/                    # 聊天相关组件
│   ├── chat-mode-toggle.tsx    # 聊天模式切换（单/多 AI）
│   ├── markdown-renderer.tsx    # Markdown 渲染组件
│   ├── message-bubble.tsx       # 消息气泡组件
│   ├── message-input.tsx        # 消息输入框
│   ├── message-list.tsx         # 消息列表
│   ├── model-selector.tsx       # 模型选择器
│   ├── provider-selector.tsx    # Provider 选择器
│   ├── sidebar.tsx              # 侧边栏（聊天历史）
│   └── stop-button.tsx          # 停止生成按钮
├── text-to-image/           # 文生图组件
│   ├── advanced-settings.tsx   # 高级设置
│   ├── api-settings.tsx        # API 设置
│   ├── generate-button.tsx      # 生成按钮
│   ├── image-display.tsx        # 图像展示
│   ├── prompt-input.tsx         # 提示词输入
│   └── simple-history.tsx       # 简单历史记录
├── image-to-image/          # 图生图组件
│   ├── advanced-settings.tsx   # 高级设置
│   ├── api-settings.tsx        # API 设置
│   ├── generate-button.tsx     # 生成按钮
│   ├── image-display.tsx       # 图像展示
│   ├── image-upload.tsx        # 图像上传
│   └── prompt-input.tsx        # 提示词输入
├── text-to-video/           # 文生视频组件
│   ├── advanced-settings.tsx   # 高级设置
│   ├── api-settings.tsx        # API 设置
│   ├── generate-button.tsx     # 生成按钮
│   ├── prompt-input.tsx        # 提示词输入
│   ├── simple-history.tsx      # 简单历史记录
│   └── video-display.tsx       # 视频展示
├── provider/                # Provider 管理组件
│   ├── delete-confirm-dialog.tsx # 删除确认对话框
│   ├── model-selector.tsx        # 模型选择器
│   ├── provider-form.tsx        # Provider 表单
│   └── provider-list.tsx        # Provider 列表
├── ui/                      # 共享 UI 组件（基于 Radix UI）
│   ├── badge.tsx
│   ├── button.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   ├── dropdown-menu.tsx
│   ├── input.tsx
│   ├── label.tsx
│   ├── language-selector.tsx    # 语言选择器
│   ├── select.tsx
│   ├── slider.tsx
│   ├── switch.tsx
│   ├── tabs.tsx
│   ├── textarea.tsx
│   ├── toast.tsx
│   └── toaster.tsx
├── navigation.tsx           # 主导航组件
└── storage-sync-provider.tsx # 存储同步 Provider
```

## 🎨 组件分类

### 1. 功能组件

按业务功能组织的组件，位于对应的功能目录：

#### 聊天组件 (`chat/`)

- **`message-list.tsx`**: 消息列表容器，管理消息的显示和滚动
- **`message-bubble.tsx`**: 单个消息气泡，支持用户和 AI 消息的不同样式
- **`message-input.tsx`**: 消息输入框，支持发送和停止操作
- **`markdown-renderer.tsx`**: Markdown 渲染，支持代码高亮和数学公式
- **`provider-selector.tsx`**: Provider 选择器，支持单选和多选
- **`model-selector.tsx`**: 模型选择器，根据选中的 Provider 显示可用模型
- **`chat-mode-toggle.tsx`**: 聊天模式切换（单 AI / 多 AI 对比）
- **`sidebar.tsx`**: 侧边栏，显示聊天历史会话列表
- **`stop-button.tsx`**: 停止生成按钮，用于中断流式响应

#### 图像生成组件

**文生图** (`text-to-image/`):
- **`prompt-input.tsx`**: 提示词输入（正向和负面提示词）
- **`advanced-settings.tsx`**: 高级参数设置（分辨率、步数、CFG 等）
- **`api-settings.tsx`**: API 配置（URL、Key）
- **`generate-button.tsx`**: 生成按钮，处理生成逻辑
- **`image-display.tsx`**: 图像展示，支持预览和下载
- **`simple-history.tsx`**: 简单历史记录列表

**图生图** (`image-to-image/`):
- 类似文生图组件，额外包含：
- **`image-upload.tsx`**: 图像上传组件

#### 视频生成组件 (`text-to-video/`)

- 类似文生图组件结构
- **`video-display.tsx`**: 视频展示组件

#### Provider 管理组件 (`provider/`)

- **`provider-list.tsx`**: Provider 列表展示
- **`provider-form.tsx`**: Provider 添加/编辑表单
- **`model-selector.tsx`**: 模型选择器（用于 Provider 配置）
- **`delete-confirm-dialog.tsx`**: 删除确认对话框

### 2. 共享 UI 组件 (`ui/`)

基于 Radix UI 构建的共享组件库，提供一致的设计系统：

- **基础组件**: `button.tsx`, `input.tsx`, `textarea.tsx`, `label.tsx`
- **布局组件**: `card.tsx`, `tabs.tsx`
- **交互组件**: `dialog.tsx`, `dropdown-menu.tsx`, `select.tsx`, `switch.tsx`, `slider.tsx`
- **反馈组件**: `toast.tsx`, `toaster.tsx`, `badge.tsx`
- **特殊组件**: `language-selector.tsx` - 语言选择器

### 3. 全局组件

- **`navigation.tsx`**: 主导航栏组件
- **`storage-sync-provider.tsx`**: 存储同步 Provider，用于数据同步

## 🔧 组件设计模式

### 1. 函数式组件

所有组件使用函数式组件和 React Hooks：

```typescript
'use client'

import { useState } from 'react'

export function MyComponent() {
  const [state, setState] = useState()
  // ...
  return <div>...</div>
}
```

### 2. TypeScript 类型

组件 Props 使用 TypeScript 接口定义：

```typescript
interface MyComponentProps {
  title: string
  onAction?: () => void
}

export function MyComponent({ title, onAction }: MyComponentProps) {
  // ...
}
```

### 3. 客户端组件标记

需要客户端交互的组件使用 `'use client'` 指令：

```typescript
'use client'

export function InteractiveComponent() {
  // 使用 useState, useEffect 等客户端 Hook
}
```

### 4. 样式方案

- 使用 Tailwind CSS 进行样式设计
- 使用 `cn()` 工具函数（来自 `tailwind-merge`）合并类名
- 响应式设计使用 Tailwind 的响应式前缀

### 5. 无障碍访问

- 使用 Radix UI 组件，自动提供无障碍访问支持
- 遵循 ARIA 标准
- 支持键盘导航

## 📝 关键依赖

### 内部依赖

- `@/contexts/*` - React Context（状态管理）
- `@/hooks/*` - 自定义 Hooks
- `@/lib/*` - 工具库和服务
- `@/types/*` - TypeScript 类型定义

### 外部依赖

- `react` - React 库
- `react-dom` - React DOM
- `@radix-ui/*` - Radix UI 组件库
- `lucide-react` - 图标库
- `react-markdown` - Markdown 渲染
- `highlight.js` - 代码高亮
- `tailwindcss` - CSS 框架

## 🎯 使用示例

### 聊天组件使用

```typescript
import { MessageList } from '@/components/chat/message-list'
import { MessageInput } from '@/components/chat/message-input'
import { useChatContext } from '@/contexts/chat-context'

export function ChatPage() {
  const { messages, sendMessage } = useChatContext()
  
  return (
    <div>
      <MessageList messages={messages} />
      <MessageInput onSend={sendMessage} />
    </div>
  )
}
```

### UI 组件使用

```typescript
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export function MyForm() {
  return (
    <Card>
      <Input placeholder="Enter text" />
      <Button>Submit</Button>
    </Card>
  )
}
```

## 🔗 相关模块

- [contexts/](../contexts/CLAUDE.md) - React Context（组件使用的状态）
- [hooks/](../hooks/CLAUDE.md) - 自定义 Hooks（组件使用的逻辑）
- [app/api/](../app/api/CLAUDE.md) - API 路由（组件调用的后端接口）

---

> 💡 **提示**: 查看具体组件的实现细节，请直接查看对应的 `.tsx` 文件。

