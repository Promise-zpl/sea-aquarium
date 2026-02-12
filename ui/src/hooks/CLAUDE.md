# src/hooks/ CLAUDE.md

> **导航**: [根目录](../../../../CLAUDE.md) > [ui/](../../CLAUDE.md) > src/hooks/

## 📦 模块概述

`src/hooks/` 包含所有自定义 React Hooks，用于封装可复用的业务逻辑和状态管理。Hooks 遵循 React Hooks 规范，提供清晰的 API 接口。

## 📁 文件列表

```
hooks/
├── index.ts                    # Hooks 导出索引
├── use-confirm.tsx             # 确认对话框 Hook
├── use-toast.ts                # Toast 通知 Hook
├── useChatHistory.ts           # 聊天历史管理 Hook
├── useClientStorage.ts         # 客户端存储 Hook
├── useI18n.ts                  # 国际化 Hook
├── useImageToImage.ts          # 图生图 Hook
├── useMessageEvaluation.ts    # 消息评价 Hook
├── useModelSelector.ts         # 模型选择 Hook
├── useMultiChat.ts             # 多 AI 聊天 Hook
├── useProviders.ts             # Provider 管理 Hook
├── useProvidersContext.ts      # Provider Context Hook（包装器）
├── useSettings.ts               # 设置管理 Hook
├── useSingleChat.ts            # 单 AI 聊天 Hook
├── useTextToImage.ts           # 文生图 Hook
└── useTextToVideo.ts           # 文生视频 Hook
```

## 🔧 Hooks 详解

### 聊天相关 Hooks

#### `useSingleChat.ts`

单 AI 聊天 Hook，处理单一 Provider 的对话逻辑。

**功能**:
- 发送消息
- 接收流式响应
- 管理聊天历史
- 错误处理

**使用示例**:
```typescript
import { useSingleChat } from '@/hooks/useSingleChat'

function ChatComponent() {
  const { sendMessage, messages, isLoading, error } = useSingleChat({
    providerId: 'openai',
    modelId: 'gpt-4'
  })
  
  // ...
}
```

#### `useMultiChat.ts`

多 AI 对比聊天 Hook，处理多个 Provider 的并行对话。

**功能**:
- 并行发送消息到多个 Provider
- 实时接收多个流式响应
- 对比结果管理

**使用示例**:
```typescript
import { useMultiChat } from '@/hooks/useMultiChat'

function ComparisonComponent() {
  const { sendMessage, responses, isLoading } = useMultiChat({
    providers: [
      { providerId: 'openai', modelId: 'gpt-4' },
      { providerId: 'claude', modelId: 'claude-3' }
    ]
  })
  
  // ...
}
```

#### `useChatHistory.ts`

聊天历史管理 Hook。

**功能**:
- 加载聊天历史
- 保存聊天记录
- 删除历史记录
- 搜索历史

#### `useMessageEvaluation.ts`

消息评价 Hook，用于对 AI 回答进行评分。

**功能**:
- 提交评价
- 获取评价历史

### 图像生成 Hooks

#### `useTextToImage.ts`

文生图 Hook，处理文本到图像的生成逻辑。

**功能**:
- 提交生成任务
- 查询任务状态
- 取消任务
- 管理生成历史

**使用示例**:
```typescript
import { useTextToImage } from '@/hooks/useTextToImage'

function TextToImageComponent() {
  const { generate, status, result, cancel } = useTextToImage()
  
  const handleGenerate = async () => {
    await generate({
      prompt: 'a beautiful landscape',
      workflow: 'text2img_basic',
      apiUrl: '...',
      apiKey: '...'
    })
  }
  
  // ...
}
```

#### `useImageToImage.ts`

图生图 Hook，处理图像到图像的生成逻辑。

**功能**:
- 上传输入图像
- 提交生成任务
- 查询任务状态
- 取消任务

### 视频生成 Hooks

#### `useTextToVideo.ts`

文生视频 Hook，处理文本到视频的生成逻辑。

**功能**:
- 提交生成任务
- 查询任务状态
- 取消任务
- 管理生成历史

### Provider 管理 Hooks

#### `useProviders.ts`

Provider 管理 Hook，封装 Provider CRUD 操作。

**功能**:
- 获取 Provider 列表
- 创建/更新/删除 Provider
- 测试 Provider 连接
- 获取模型列表

#### `useProvidersContext.ts`

Provider Context Hook 的包装器，提供便捷的访问方式。

#### `useModelSelector.ts`

模型选择 Hook，根据 Provider 获取可用模型。

**功能**:
- 根据 Provider ID 获取模型列表
- 模型选择状态管理

### 工具类 Hooks

#### `useI18n.ts`

国际化 Hook，提供翻译功能。

**使用示例**:
```typescript
import { useI18n } from '@/hooks/useI18n'

function MyComponent() {
  const { t, language, setLanguage } = useI18n()
  
  return <div>{t('nav.chat')}</div>
}
```

#### `useSettings.ts`

设置管理 Hook，处理用户偏好设置。

**功能**:
- 加载设置
- 保存设置
- 重置设置

#### `useClientStorage.ts`

客户端存储 Hook，封装存储操作。

**功能**:
- 统一访问 LocalStorage 和 IndexedDB
- 数据同步

#### `use-confirm.tsx`

确认对话框 Hook，用于显示确认对话框。

**使用示例**:
```typescript
import { useConfirm } from '@/hooks/use-confirm'

function MyComponent() {
  const confirm = useConfirm()
  
  const handleDelete = async () => {
    const result = await confirm({
      title: '确认删除',
      description: '此操作不可恢复'
    })
    
    if (result) {
      // 执行删除
    }
  }
}
```

#### `use-toast.ts`

Toast 通知 Hook，用于显示提示消息。

**使用示例**:
```typescript
import { useToast } from '@/hooks/use-toast'

function MyComponent() {
  const { toast } = useToast()
  
  const handleSuccess = () => {
    toast({
      title: '成功',
      description: '操作已完成'
    })
  }
}
```

## 🎯 设计模式

### 1. 单一职责

每个 Hook 专注于一个特定的功能领域，保持职责清晰。

### 2. 组合使用

Hooks 可以组合使用，构建更复杂的逻辑：

```typescript
function ComplexComponent() {
  const chat = useSingleChat({ ... })
  const history = useChatHistory()
  const evaluation = useMessageEvaluation()
  
  // 组合使用多个 Hooks
}
```

### 3. 错误处理

所有 Hooks 都包含错误处理逻辑，提供 `error` 状态。

### 4. 加载状态

异步操作的 Hooks 都提供 `isLoading` 状态。

### 5. 类型安全

所有 Hooks 都使用 TypeScript 类型定义，确保类型安全。

## 📝 开发指南

### 创建新 Hook

1. 创建 Hook 文件，使用 `use` 前缀命名
2. 定义 Hook 的返回类型
3. 实现 Hook 逻辑
4. 在 `index.ts` 中导出

示例：

```typescript
// hooks/useMyHook.ts
import { useState, useEffect } from 'react'

interface UseMyHookReturn {
  data: any
  isLoading: boolean
  error: string | null
  refetch: () => void
}

export function useMyHook(): UseMyHookReturn {
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Hook 逻辑
  
  return { data, isLoading, error, refetch }
}
```

## 🔗 相关模块

- [contexts/](../contexts/CLAUDE.md) - Context（Hooks 可能使用的全局状态）
- [components/](../components/CLAUDE.md) - 组件（使用这些 Hooks）
- [lib/](../lib/CLAUDE.md) - 工具库（Hooks 调用的服务）

---

> 💡 **提示**: 查看具体 Hook 的实现细节，请直接查看对应的 `.ts` 或 `.tsx` 文件。

