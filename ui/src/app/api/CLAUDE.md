# src/app/api/ CLAUDE.md

> **导航**: [根目录](../../../../CLAUDE.md) > [ui/](../../CLAUDE.md) > src/app/api/

## 📦 模块概述

`src/app/api/` 是 Next.js App Router 的 API 路由模块，提供所有后端 API 接口。所有路由遵循 RESTful 设计原则，使用 Next.js 的 Route Handler 约定。

## 📁 目录结构

```
api/
├── chat/                    # 聊天相关 API
│   ├── route.ts            # 主聊天接口（支持单/多 AI 模式）
│   ├── evaluate/           # 消息评价接口
│   │   └── route.ts
│   └── favorites/          # 收藏管理接口
│       └── route.ts
├── providers/              # Provider 管理 API
│   ├── route.ts           # Provider CRUD 接口
│   ├── [id]/              # 单个 Provider 操作
│   │   ├── route.ts       # GET/PUT/DELETE
│   │   ├── test/          # Provider 测试接口
│   │   │   └── route.ts
│   │   └── models/        # 获取 Provider 模型列表
│   │       └── route.ts
│   └── fetch-models/       # 获取模型列表（备选接口）
│       └── route.ts
├── models/                 # 模型相关 API
│   ├── route.ts           # 模型列表接口
│   └── validate/          # 模型验证接口
│       └── route.ts
├── text-to-image/         # 文生图 API
│   ├── generate/          # 生成图像
│   │   └── route.ts
│   ├── status/            # 查询生成状态
│   │   └── [job_id]/
│   │       └── route.ts
│   ├── cancel/            # 取消生成任务
│   │   └── [job_id]/
│   │       └── route.ts
│   └── upload/            # 上传图像
│       └── route.ts
├── image-to-image/        # 图生图 API
│   ├── generate/          # 生成图像
│   │   └── route.ts
│   ├── status/            # 查询生成状态
│   │   └── [job_id]/
│   │       └── route.ts
│   ├── cancel/            # 取消生成任务
│   │   └── [job_id]/
│   │       └── route.ts
│   └── upload/            # 上传图像
│       └── route.ts
├── text-to-video/         # 文生视频 API
│   ├── generate/          # 生成视频
│   │   └── route.ts
│   ├── status/            # 查询生成状态
│   │   └── [job_id]/
│   │       └── route.ts
│   └── cancel/            # 取消生成任务
│       └── [job_id]/
│           └── route.ts
├── upload_image/          # 图像上传接口
│   └── route.ts
└── workflows/             # 工作流管理接口
    └── route.ts
```

## 🔌 API 接口列表

### 聊天相关 API

#### `POST /api/chat`

主聊天接口，支持单 AI 和多 AI 对比模式。

**请求体**:
```typescript
{
  messages: Array<{role: string, content: string}>,
  providers?: Array<Provider>,  // 新格式
  provider?: Provider,          // 旧格式（兼容）
  model?: string,               // 旧格式
  stream?: boolean,
  temperature?: number,
  max_tokens?: number
}
```

**响应**: 
- 流式响应（SSE）: `text/event-stream`
- 非流式响应: JSON

**关键文件**: `chat/route.ts`

#### `POST /api/chat/evaluate`

对 AI 回答进行评分。

**请求体**:
```typescript
{
  messageId: string,
  rating: number,  // 1-5 stars
  feedback?: string
}
```

**关键文件**: `chat/evaluate/route.ts`

#### `GET/POST/DELETE /api/chat/favorites`

管理收藏的消息。

**关键文件**: `chat/favorites/route.ts`

### Provider 管理 API

#### `GET /api/providers`

获取所有 Provider 列表。

**关键文件**: `providers/route.ts`

#### `POST /api/providers`

创建新 Provider。

**请求体**:
```typescript
{
  name: string,
  baseUrl: string,
  apiKey: string,
  models?: Array<Model>
}
```

**关键文件**: `providers/route.ts`

#### `GET/PUT/DELETE /api/providers/[id]`

获取、更新、删除指定 Provider。

**关键文件**: `providers/[id]/route.ts`

#### `POST /api/providers/[id]/test`

测试 Provider 连接和可用性。

**关键文件**: `providers/[id]/test/route.ts`

#### `GET /api/providers/[id]/models`

获取指定 Provider 的可用模型列表。

**关键文件**: `providers/[id]/models/route.ts`

### 图像生成 API

#### `POST /api/text-to-image/generate`

生成图像（Text-to-Image）。

**请求体**:
```typescript
{
  prompt: string,
  negative_prompt?: string,
  workflow: string,
  apiUrl: string,
  apiKey: string,
  width?: number,
  height?: number,
  steps?: number,
  cfg_scale?: number,
  seed?: number,
  // ... 其他参数
}
```

**响应**:
```typescript
{
  prompt_id: string,
  workflow: string,
  status: string,
  message: string
}
```

**关键文件**: `text-to-image/generate/route.ts`

#### `GET /api/text-to-image/status/[job_id]`

查询生成任务状态。

**关键文件**: `text-to-image/status/[job_id]/route.ts`

#### `POST /api/text-to-image/cancel/[job_id]`

取消生成任务。

**关键文件**: `text-to-image/cancel/[job_id]/route.ts`

#### `POST /api/image-to-image/generate`

图生图接口，类似文生图但需要输入图像。

**关键文件**: `image-to-image/generate/route.ts`

### 视频生成 API

#### `POST /api/text-to-video/generate`

生成视频（Text-to-Video）。

**关键文件**: `text-to-video/generate/route.ts`

#### `GET /api/text-to-video/status/[job_id]`

查询视频生成状态。

**关键文件**: `text-to-video/status/[job_id]/route.ts`

#### `POST /api/text-to-video/cancel/[job_id]`

取消视频生成任务。

**关键文件**: `text-to-video/cancel/[job_id]/route.ts`

## 🔧 设计模式

### 1. 统一错误处理

所有 API 路由使用统一的错误响应格式：

```typescript
{
  success: boolean,
  error?: {
    message: string,
    code?: string,
    details?: string
  },
  data?: any
}
```

### 2. 流式响应（SSE）

聊天 API 支持 Server-Sent Events (SSE) 流式响应：

```typescript
return new Response(
  new ReadableStream({
    async start(controller) {
      // 流式发送数据
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`))
    }
  }),
  {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    }
  }
)
```

### 3. 异步任务处理

图像和视频生成使用异步任务模式：
1. 提交任务 → 返回 `job_id`
2. 轮询状态 → `GET /api/.../status/[job_id]`
3. 取消任务 → `POST /api/.../cancel/[job_id]`

### 4. 模型解析

支持新旧两种格式的模型请求：
- 新格式: `{ providers: [...], models: [...] }`
- 旧格式: `{ provider: {...}, model: "..." }`

使用 `resolveLegacyRequest` 函数统一处理。

## 📝 关键依赖

### 内部依赖

- `@/lib/api/provider-service` - Provider 服务
- `@/lib/api/model-utils` - 模型工具函数
- `@/lib/storage` - 数据存储层
- `@/types` - TypeScript 类型定义

### 外部依赖

- `next/server` - Next.js 服务端 API
- `next/request` - Next.js 请求处理

## 🎯 开发指南

### 添加新 API 路由

1. 在 `api/` 目录下创建新的路由目录
2. 创建 `route.ts` 文件，导出 HTTP 方法函数
3. 使用统一的错误处理格式
4. 添加 TypeScript 类型定义

示例：

```typescript
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    // 处理逻辑
    return NextResponse.json({
      success: true,
      data: result
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: {
        message: error instanceof Error ? error.message : 'Unknown error'
      }
    }, { status: 500 })
  }
}
```

### 测试 API

使用以下工具测试 API：
- Postman
- curl
- 浏览器开发者工具
- Next.js 开发服务器（`npm run dev`）

## 🔗 相关模块

- [components/](../../components/CLAUDE.md) - 前端组件（调用这些 API）
- [lib/api/](../../lib/CLAUDE.md#api-客户端) - API 客户端封装
- [types/](../../types/CLAUDE.md) - API 类型定义

---

> 💡 **提示**: 查看具体 API 的实现细节，请直接查看对应的 `route.ts` 文件。

