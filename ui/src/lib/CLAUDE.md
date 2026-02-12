# src/lib/ CLAUDE.md

> **导航**: [根目录](../../../../CLAUDE.md) > [ui/](../../CLAUDE.md) > src/lib/

## 📦 模块概述

`src/lib/` 包含所有工具库、服务、存储和工具函数，是项目的核心基础设施层。这些模块提供可复用的功能，被其他模块广泛使用。

## 📁 目录结构

```
lib/
├── api/                      # API 客户端和服务
│   ├── client.ts            # API 客户端封装
│   ├── error-handler.ts     # 错误处理
│   ├── index.ts             # 导出索引
│   ├── model-utils.ts       # 模型工具函数
│   ├── provider-service.ts  # Provider 服务
│   └── retry.ts             # 重试机制
├── storage/                  # 数据存储层
│   ├── index.ts             # 存储模块导出
│   ├── indexed-db.ts       # IndexedDB 封装
│   ├── local-storage.ts     # LocalStorage 封装
│   ├── chat-storage.ts      # 聊天数据存储
│   ├── provider-storage.ts # Provider 配置存储
│   ├── settings-storage.ts  # 设置存储
│   ├── text-to-image-storage.ts  # 文生图历史存储
│   ├── image-to-image-storage.ts  # 图生图历史存储
│   └── text-to-video-storage.ts  # 文生视频历史存储
├── services/                 # 业务服务
│   ├── chat-service.ts      # 聊天服务
│   └── model-service.ts     # 模型服务
├── i18n/                     # 国际化
│   ├── config.ts            # 国际化配置
│   ├── en.ts                # 英文翻译
│   └── zh.ts                # 中文翻译
├── migration/                # 数据迁移
│   └── data-migration.ts    # 数据迁移脚本
├── utils/                    # 工具函数
│   ├── model-utils.ts       # 模型相关工具函数
│   └── utils.ts             # 通用工具函数
├── crypto-polyfill.ts       # 加密 Polyfill
└── global-polyfill.ts       # 全局 Polyfill
```

## 🔧 模块详解

### 1. API 客户端 (`api/`)

#### `client.ts` - API 客户端

提供统一的 HTTP 客户端封装，支持重试、熔断、超时等功能。

**主要类**:
- `APIClient` - 通用 API 客户端类

**功能**:
- HTTP 方法封装（GET, POST, PUT, DELETE, PATCH）
- 流式请求支持
- 重试机制
- 熔断器（Circuit Breaker）
- 超时控制
- 统一错误处理

**使用示例**:
```typescript
import { apiClient } from '@/lib/api/client'

const data = await apiClient.post('/chat', {
  messages: [...],
  model: 'gpt-4'
})
```

#### `retry.ts` - 重试机制

提供请求重试功能，支持指数退避策略。

**主要功能**:
- 自动重试失败的请求
- 指数退避策略
- 最大重试次数限制
- 熔断器支持

#### `error-handler.ts` - 错误处理

统一的错误处理机制，定义错误类型和处理逻辑。

**错误类型**:
- `ExternalServiceError` - 外部服务错误
- `ValidationError` - 验证错误
- `NetworkError` - 网络错误

#### `provider-service.ts` - Provider 服务

Provider 相关的服务函数。

**主要功能**:
- 获取所有 Provider
- 根据模型 ID 查找 Provider
- Provider 验证

#### `model-utils.ts` - 模型工具函数

模型相关的工具函数，用于模型解析和格式化。

**主要功能**:
- `resolveLegacyRequest()` - 解析新旧格式的模型请求
- `prepareChatRequest()` - 准备聊天请求
- `formatChatResponse()` - 格式化聊天响应
- `formatStreamChunk()` - 格式化流式响应块

### 2. 存储层 (`storage/`)

#### `indexed-db.ts` - IndexedDB 封装

IndexedDB 的封装类，提供统一的数据库操作接口。

**主要功能**:
- 数据库初始化和升级
- 对象存储管理
- 数据 CRUD 操作
- 事务支持

**数据库结构**:
- `providers` - Provider 配置
- `chatSessions` - 聊天会话
- `messages` - 消息记录
- `images` - 图像数据
- `videos` - 视频数据

#### `local-storage.ts` - LocalStorage 封装

LocalStorage 的封装，提供类型安全的数据存储。

#### 功能存储模块

- **`chat-storage.ts`**: 聊天数据存储（会话、消息）
- **`provider-storage.ts`**: Provider 配置存储
- **`settings-storage.ts`**: 用户设置存储
- **`text-to-image-storage.ts`**: 文生图历史存储
- **`image-to-image-storage.ts`**: 图生图历史存储
- **`text-to-video-storage.ts`**: 文生视频历史存储

**存储策略**:
- 小数据（设置、配置）→ LocalStorage
- 大数据（聊天记录、图像、视频）→ IndexedDB

### 3. 业务服务 (`services/`)

#### `chat-service.ts` - 聊天服务

聊天相关的业务逻辑服务。

**主要功能**:
- 发送聊天消息
- 处理流式响应
- 消息格式化

#### `model-service.ts` - 模型服务

模型相关的业务逻辑服务。

**主要功能**:
- 获取模型列表
- 模型验证
- 模型信息格式化

### 4. 国际化 (`i18n/`)

#### `config.ts` - 国际化配置

国际化配置和语言映射。

#### `en.ts` / `zh.ts` - 语言文件

英文和中文的翻译文件，包含所有 UI 文本的翻译。

**使用方式**:
```typescript
import { useI18n } from '@/hooks/useI18n'

const { t } = useI18n()
const text = t('nav.chat')  // 获取翻译文本
```

### 5. 工具函数 (`utils/`)

#### `utils.ts` - 通用工具函数

通用的工具函数集合。

**主要功能**:
- 字符串处理
- 日期格式化
- 数据转换
- 类型检查

#### `model-utils.ts` - 模型工具函数

模型相关的工具函数（与 `api/model-utils.ts` 可能重复，需要确认）。

### 6. Polyfill (`crypto-polyfill.ts`, `global-polyfill.ts`)

提供浏览器兼容性的 Polyfill，确保在旧版浏览器中也能正常运行。

## 🎯 设计模式

### 1. 单例模式

存储类使用单例模式，确保全局只有一个实例：

```typescript
export class IndexedDBManager {
  private static instance: IndexedDBManager
  
  static getInstance(): IndexedDBManager {
    if (!IndexedDBManager.instance) {
      IndexedDBManager.instance = new IndexedDBManager()
    }
    return IndexedDBManager.instance
  }
}
```

### 2. 工厂模式

API 客户端使用工厂模式创建实例：

```typescript
export const apiClient = new APIClient('/api')
export const providerClient = new APIClient('/api/providers')
```

### 3. 适配器模式

存储层使用适配器模式，统一不同存储方式的接口。

### 4. 策略模式

错误处理和重试机制使用策略模式，支持不同的处理策略。

## 📝 使用指南

### 使用 API 客户端

```typescript
import { apiClient } from '@/lib/api/client'

// GET 请求
const data = await apiClient.get('/providers')

// POST 请求
const result = await apiClient.post('/chat', {
  messages: [...]
})

// 流式请求
const stream = await apiClient.stream('/chat', {
  messages: [...]
})
```

### 使用存储层

```typescript
import { chatStorage } from '@/lib/storage'

// 保存聊天会话
await chatStorage.saveSession(session)

// 获取聊天会话
const session = await chatStorage.getSession(sessionId)

// 获取所有会话
const sessions = await chatStorage.getAllSessions()
```

### 使用服务

```typescript
import { chatService } from '@/lib/services/chat-service'

// 发送消息
const response = await chatService.sendMessage({
  provider: {...},
  model: 'gpt-4',
  messages: [...]
})
```

## 🔗 相关模块

- [app/api/](../app/api/CLAUDE.md) - API 路由（使用 API 客户端）
- [contexts/](../contexts/CLAUDE.md) - Context（使用存储层）
- [hooks/](../hooks/CLAUDE.md) - Hooks（使用服务和存储）

---

> 💡 **提示**: 查看具体模块的实现细节，请直接查看对应的文件。

