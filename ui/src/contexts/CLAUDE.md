# src/contexts/ CLAUDE.md

> **导航**: [根目录](../../../../CLAUDE.md) > [ui/](../../CLAUDE.md) > src/contexts/

## 📦 模块概述

`src/contexts/` 包含所有 React Context 定义，用于全局状态管理。Context 提供了跨组件的状态共享机制，避免了 Props 层层传递的问题。

## 📁 文件列表

```
contexts/
├── chat-context.tsx          # 聊天状态管理
├── providers-context.tsx     # Provider 管理状态
└── i18n-context.tsx          # 国际化状态
```

## 🔧 Context 详解

### 1. Chat Context (`chat-context.tsx`)

管理聊天相关的全局状态，包括会话、消息、流式响应等。

**状态结构**:
```typescript
interface ChatState {
  sessions: ChatSession[]           // 聊天会话列表
  currentSessionId: string | null    // 当前会话 ID
  isLoading: boolean                 // 加载状态
  error: string | null               // 错误信息
  streamingMessages: Map<string, ChatMessage>  // 流式消息映射
}
```

**主要方法**:
- `sendMessage()` - 发送消息
- `createSession()` - 创建新会话
- `deleteSession()` - 删除会话
- `updateStreamingMessage()` - 更新流式消息
- `completeStreamingMessage()` - 完成流式消息

**使用示例**:
```typescript
import { useChatContext } from '@/contexts/chat-context'

function ChatComponent() {
  const { sessions, sendMessage, isLoading } = useChatContext()
  // ...
}
```

**依赖**:
- `@/lib/services/chat-service` - 聊天服务
- `@/lib/storage/chat-storage` - 聊天数据存储
- `@/types/chat` - 聊天类型定义

### 2. Providers Context (`providers-context.tsx`)

管理 AI Provider 的配置和状态。

**状态结构**:
```typescript
interface ProvidersContextType {
  providers: Provider[]              // Provider 列表
  loading: boolean                    // 加载状态
  error: string | null                // 错误信息
  activeProviders: Provider[]         // 启用的 Provider
  providersWithModels: Provider[]     // 包含模型的 Provider
}
```

**主要方法**:
- `refreshProviders()` - 刷新 Provider 列表
- `createProvider()` - 创建新 Provider
- `updateProvider()` - 更新 Provider
- `deleteProvider()` - 删除 Provider
- `testProvider()` - 测试 Provider 连接
- `toggleProvider()` - 启用/禁用 Provider
- `getProviderById()` - 根据 ID 获取 Provider

**使用示例**:
```typescript
import { useProvidersContext } from '@/contexts/providers-context'

function ProviderComponent() {
  const { providers, createProvider, loading } = useProvidersContext()
  // ...
}
```

**依赖**:
- `@/lib/storage/provider-storage` - Provider 存储
- `@/types/provider` - Provider 类型定义

### 3. I18n Context (`i18n-context.tsx`)

管理国际化（多语言）状态。

**状态结构**:
```typescript
interface I18nContextType {
  language: string                    // 当前语言
  setLanguage: (lang: string) => void // 设置语言
  t: (key: string) => string          // 翻译函数
}
```

**支持的语言**:
- `zh` - 中文
- `en` - 英文

**使用示例**:
```typescript
import { useI18n } from '@/contexts/i18n-context'

function MyComponent() {
  const { t, language, setLanguage } = useI18n()
  
  return <div>{t('nav.chat')}</div>
}
```

**依赖**:
- `@/lib/i18n/*` - 国际化语言文件

## 🎯 设计模式

### 1. Provider 模式

每个 Context 都提供对应的 Provider 组件：

```typescript
export function ChatProvider({ children }: { children: ReactNode }) {
  // Context 逻辑
  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  )
}
```

### 2. Custom Hook 模式

提供自定义 Hook 用于访问 Context：

```typescript
export function useChatContext() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error('useChatContext must be used within ChatProvider')
  }
  return context
}
```

### 3. 状态管理

使用 `useReducer` 或 `useState` 管理复杂状态：

- **Chat Context**: 使用 `useReducer` 管理复杂的状态转换
- **Providers Context**: 使用 `useState` 管理简单状态
- **I18n Context**: 使用 `useState` 管理语言状态

### 4. 数据持久化

Context 与存储层集成，自动同步数据：

- Chat Context ↔ `chat-storage.ts`
- Providers Context ↔ `provider-storage.ts`
- I18n Context ↔ `local-storage.ts` (用户偏好)

## 📝 使用指南

### 在组件中使用 Context

1. 导入自定义 Hook:
```typescript
import { useChatContext } from '@/contexts/chat-context'
```

2. 在组件中调用:
```typescript
function MyComponent() {
  const { sessions, sendMessage } = useChatContext()
  // 使用状态和方法
}
```

### 在布局中提供 Context

在 `app/layout.tsx` 或 `app/layout-client.tsx` 中包裹 Provider:

```typescript
import { ChatProvider } from '@/contexts/chat-context'
import { ProvidersProvider } from '@/contexts/providers-context'

export default function Layout({ children }) {
  return (
    <ProvidersProvider>
      <ChatProvider>
        {children}
      </ChatProvider>
    </ProvidersProvider>
  )
}
```

## 🔗 相关模块

- [components/](../components/CLAUDE.md) - 使用这些 Context 的组件
- [hooks/](../hooks/CLAUDE.md) - 可能封装 Context 逻辑的 Hooks
- [lib/storage/](../lib/CLAUDE.md#存储层) - 数据持久化层

---

> 💡 **提示**: 查看具体 Context 的实现细节，请直接查看对应的 `.tsx` 文件。

