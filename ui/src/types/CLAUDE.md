# src/types/ CLAUDE.md

> **导航**: [根目录](../../../../CLAUDE.md) > [ui/](../../CLAUDE.md) > src/types/

## 📦 模块概述

`src/types/` 包含所有 TypeScript 类型定义，为整个项目提供类型安全保障。类型定义遵循 TypeScript 最佳实践，确保类型安全和代码可维护性。

## 📁 文件列表

```
types/
├── index.ts                # 类型导出索引
├── api.ts                  # API 相关类型
├── chat.ts                 # 聊天相关类型
├── comparison.ts           # 对比相关类型
├── evaluation.ts           # 评价相关类型
├── provider.ts             # Provider 相关类型
├── text-to-image.ts        # 文生图相关类型
├── image-to-image.ts       # 图生图相关类型
└── text-to-video.ts        # 文生视频相关类型
```

## 🔧 类型定义详解

### 1. API 类型 (`api.ts`)

定义所有 API 请求和响应的类型。

**主要类型**:
- `ApiResponse<T>` - 通用 API 响应类型
- `CreateChatRequest` - 创建聊天请求
- `StreamChunk` - 流式响应块
- `ErrorResponse` - 错误响应

**示例**:
```typescript
interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: {
    message: string
    code?: string
    details?: string
  }
}
```

### 2. 聊天类型 (`chat.ts`)

定义聊天相关的所有类型。

**主要类型**:
- `ChatMessage` - 聊天消息
- `ChatSession` - 聊天会话
- `MessageRole` - 消息角色（user, assistant, system）
- `ChatSettings` - 聊天设置

**示例**:
```typescript
interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  providerId?: string
  modelId?: string
  timestamp: number
  rating?: number
  feedback?: string
}

interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
  providerId?: string
  modelId?: string
}
```

### 3. Provider 类型 (`provider.ts`)

定义 AI Provider 相关的类型。

**主要类型**:
- `Provider` - Provider 配置
- `Model` - 模型信息
- `CreateProviderRequest` - 创建 Provider 请求
- `UpdateProviderRequest` - 更新 Provider 请求

**示例**:
```typescript
interface Provider {
  id: string
  name: string
  baseUrl: string
  apiKey: string
  models: Model[]
  enabled: boolean
  createdAt: number
  updatedAt: number
}

interface Model {
  id: string
  name: string
  providerId: string
  contextLength?: number
  supportsStreaming?: boolean
}
```

### 4. 图像生成类型

#### `text-to-image.ts` - 文生图类型

**主要类型**:
- `TextToImageRequest` - 文生图请求
- `TextToImageResponse` - 文生图响应
- `ImageGenerationStatus` - 生成状态
- `ComfyUIGenerateRequest` - ComfyUI 生成请求
- `ComfyUIGenerateResponse` - ComfyUI 生成响应

**示例**:
```typescript
interface TextToImageRequest {
  prompt: string
  negative_prompt?: string
  workflow: string
  apiUrl: string
  apiKey: string
  width?: number
  height?: number
  steps?: number
  cfg_scale?: number
  seed?: number
  // ... 其他参数
}

interface ImageGenerationStatus {
  job_id: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress?: number
  result?: string
  error?: string
}
```

#### `image-to-image.ts` - 图生图类型

类似文生图类型，但包含输入图像相关字段。

**主要类型**:
- `ImageToImageRequest` - 图生图请求
- `ImageToImageResponse` - 图生图响应
- `DenoiseStrength` - 降噪强度

### 5. 视频生成类型 (`text-to-video.ts`)

**主要类型**:
- `TextToVideoRequest` - 文生视频请求
- `TextToVideoResponse` - 文生视频响应
- `VideoGenerationStatus` - 视频生成状态

### 6. 对比类型 (`comparison.ts`)

定义多 AI 对比相关的类型。

**主要类型**:
- `ComparisonRequest` - 对比请求
- `ComparisonResponse` - 对比响应
- `ProviderResponse` - Provider 响应

### 7. 评价类型 (`evaluation.ts`)

定义消息评价相关的类型。

**主要类型**:
- `EvaluationRequest` - 评价请求
- `EvaluationResponse` - 评价响应
- `MessageRating` - 消息评分

**示例**:
```typescript
interface EvaluationRequest {
  messageId: string
  rating: number  // 1-5
  feedback?: string
}
```

### 8. 通用类型 (`index.ts`)

导出所有类型，并提供一些通用类型定义。

**主要类型**:
- `Settings` - 用户设置
- `UserPreferences` - 用户偏好
- `ModelInfo` - 模型信息（通用）

**示例**:
```typescript
interface Settings {
  theme: 'light' | 'dark' | 'system'
  language: string
  defaultProvider?: string
  defaultModel?: string
  streamEnabled: boolean
  showTokenCount: boolean
}
```

## 🎯 类型设计原则

### 1. 类型安全

所有类型都使用 TypeScript 严格模式，确保类型安全。

### 2. 可扩展性

类型设计支持未来扩展，使用可选字段和联合类型。

### 3. 一致性

相似功能的类型保持一致的命名和结构。

### 4. 文档化

复杂类型添加 JSDoc 注释，说明用途和字段含义。

### 5. 复用性

通用类型提取到 `index.ts`，避免重复定义。

## 📝 使用指南

### 导入类型

```typescript
// 从索引文件导入
import { ChatMessage, ChatSession } from '@/types'

// 从具体文件导入
import { Provider, Model } from '@/types/provider'
import { TextToImageRequest } from '@/types/text-to-image'
```

### 定义新类型

1. 在对应的类型文件中定义
2. 在 `index.ts` 中导出（如果是通用类型）
3. 添加 JSDoc 注释

示例：

```typescript
/**
 * 新的请求类型
 */
export interface NewRequest {
  /** 请求 ID */
  id: string
  /** 请求数据 */
  data: any
}
```

### 类型扩展

使用 TypeScript 的交叉类型和工具类型：

```typescript
// 扩展现有类型
type ExtendedProvider = Provider & {
  customField: string
}

// 使用工具类型
type PartialProvider = Partial<Provider>
type RequiredProvider = Required<Provider>
```

## 🔗 相关模块

- [app/api/](../app/api/CLAUDE.md) - API 路由（使用这些类型）
- [components/](../components/CLAUDE.md) - 组件（使用这些类型）
- [contexts/](../contexts/CLAUDE.md) - Context（使用这些类型）
- [hooks/](../hooks/CLAUDE.md) - Hooks（使用这些类型）
- [lib/](../lib/CLAUDE.md) - 工具库（使用这些类型）

---

> 💡 **提示**: 查看具体类型的定义，请直接查看对应的 `.ts` 文件。

