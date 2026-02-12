# Sea Aquarium - 项目需求文档

## 项目概述

基于 Next.js 15、TypeScript 和 Tailwind CSS 构建的 Sea Aquarium 项目，支持多个 AI Provider 的集成和管理。

## 技术栈

- **前端框架**: Next.js 15
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **API**: Next.js App Router
- **AI 接口**: OpenAI 兼容 API

## 核心功能需求

### 1. AI Provider 管理
- 添加 AI Provider（支持自定义 base URI）
- 设置 API Key
- 选择和配置模型
- 数据存储在浏览器本地（localStorage/IndexedDB）

### 2. 聊天界面
- 多轮对话支持
- **多AI并行对话**: 支持一个用户问题同时发送给多个AI Provider进行回答
- **AI回答对比**: 同一界面展示不同AI的回答，便于对比
- 消息历史记录
- Markdown 渲染支持
- 代码高亮显示
- 流式输出支持
- 回答质量评价和收藏功能

### 2.1. 文生图功能 (Text-to-Image) - MVP版本
- **正向提示词输入**: 支持正面描述文字输入
- **负面提示词输入**: 支持不希望出现的元素描述
- **简单的API设置**: 在文生图页面直接设置API URL和API Key
- **基本图片生成**: 固定512x512尺寸，生成单张图片
- **生成历史记录**: 使用IndexedDB保存最近10条生成记录，支持分页查询
- **图片预览和下载**: 支持图片预览和下载功能
- **基本状态显示**: 显示生成状态（空闲/生成中/完成/失败）

### 3. 模型配置
- 支持多个 AI Provider 同时配置
- 动态切换模型
- 模型参数设置（temperature、max_tokens 等）
- 自定义系统提示词

### 4. 用户界面
- 响应式设计
- 深色/浅色主题切换
- 侧边栏管理 Provider 和模型
- 设置面板

### 5. 数据持久化
- Provider 配置 IndexedDB 存储
- 聊天历史 IndexedDB 存储
- 文生图配置和历史 IndexedDB 存储
- 用户偏好设置 localStorage 存储
- 数据导入/导出功能

## 页面结构

### 1. 主页面 (`/`)
- 聊天界面
- **单AI对话模式**: 传统的一对一对话
- **多AI对比模式**: 同时向多个AI提问并对比回答
- AI Provider 选择器（支持多选）
- 模型选择器
- 消息输入框
- 回答对比视图
- **文生图功能入口**: 介绍文生图功能的板块

### 2. 文生图页面 (`/text-to-image`) - MVP版本
- **API设置区**: 简单的API URL和API Key输入框
- **提示词输入区**: 正向提示词和负面提示词输入框
- **生成按钮**: 触发图片生成
- **状态显示**: 基本的生成状态显示
- **图片展示区**: 简单展示生成的图片
- **基本图片操作**: 预览、下载、删除操作
- **简单历史记录**: 查看最近10条生成记录

### 3. 设置页面 (`/settings`)
- Provider 管理界面
- 模型配置界面
- 主题设置
- 数据管理

### 4. 历史记录页面 (`/history`)
- 聊天历史列表
- **文生图历史**: 生成的图片历史记录
- 搜索功能
- 删除/导出功能

## API 设计

### 1. AI Chat API - 单AI对话
```typescript
POST /api/chat
{
  provider: string,
  model: string,
  messages: Array<{role: string, content: string}>,
  stream: boolean,
  temperature?: number,
  max_tokens?: number
}
```

### 2. AI Multi-Chat API - 多AI对比对话
```typescript
POST /api/chat/multi
{
  providers: Array<{
    providerId: string,
    model: string,
    temperature?: number,
    max_tokens?: number
  }>,
  messages: Array<{role: string, content: string}>,
  stream: boolean,
  enableComparison: boolean
}
```

### 3. Provider Management API
```typescript
GET /api/providers - 获取所有 providers
POST /api/providers - 添加新 provider
PUT /api/providers/:id - 更新 provider
DELETE /api/providers/:id - 删除 provider
```

### 4. Models API
```typescript
GET /api/models/:providerId - 获取指定 provider 的可用模型
```

### 5. AI Response Evaluation API
```typescript
POST /api/chat/evaluate
{
  messageId: string,
  rating: number, // 1-5 stars
  feedback?: string
}
```

### 6. Text-to-Image Generation API - MVP版本
```typescript
POST /api/text-to-image/generate
{
  apiUrl: string,     // 用户设置的API地址
  apiKey: string,     // 用户设置的API Key
  prompt: string,     // 正向提示词
  negativePrompt?: string // 负面提示词
}

// 响应格式
{
  success: boolean,
  data?: {
    image: string,    // base64格式的图片
    prompt: string,   // 使用的正向提示词
    negativePrompt?: string, // 使用的负向提示词
    timestamp: number // 生成时间戳
  },
  error?: string      // 错误信息
}
```

## 数据模型

### Provider
```typescript
interface Provider {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  models: Model[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### Model
```typescript
interface Model {
  id: string;
  name: string;
  providerId: string;
  maxTokens?: number;
  isAvailable: boolean;
}
```

### Chat Message
```typescript
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  providerId: string;
  model: string;
  tokens?: number;
  rating?: number; // 1-5 stars
  feedback?: string;
  isFavorite?: boolean;
}
```

### Chat Session
```typescript
interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  mode: 'single' | 'comparison'; // 对话模式
  createdAt: Date;
  updatedAt: Date;
}
```

### Multi-Chat Message (多AI对比)
```typescript
interface MultiChatMessage {
  id: string;
  userMessage: {
    id: string;
    content: string;
    timestamp: Date;
  };
  aiResponses: Array<{
    id: string;
    providerId: string;
    model: string;
    content: string;
    timestamp: Date;
    tokens?: number;
    rating?: number;
    feedback?: string;
    isFavorite?: boolean;
  }>;
  sessionId: string;
  createdAt: Date;
}
```

### Chat Comparison Session
```typescript
interface ChatComparisonSession {
  id: string;
  title: string;
  messages: MultiChatMessage[];
  selectedProviders: string[]; // 参与对比的Provider IDs
  createdAt: Date;
  updatedAt: Date;
}
```

### Text-to-Image Config - MVP版本
```typescript
interface TextToImageConfig {
  apiUrl: string;      // API地址
  apiKey: string;      // API密钥
}
```

### Text-to-Image Generation - MVP版本
```typescript
interface TextToImageGeneration {
  id: string;
  prompt: string;
  negativePrompt?: string;
  image: string;       // base64格式的图片
  timestamp: number;   // 生成时间戳
  status: 'idle' | 'generating' | 'completed' | 'failed';
  error?: string;
}
```

### Text-to-Image History - MVP版本
```typescript
interface TextToImageHistory {
  generations: TextToImageGeneration[]; // 最近10条记录
}
```

## 安全考虑

1. **API Key 安全**:
   - 仅存储在浏览器本地
   - 传输时使用 HTTPS
   - 不在服务器端存储

2. **输入验证**:
   - 验证用户输入
   - 防止 XSS 攻击
   - 限制消息长度

3. **CORS 配置**:
   - 合理配置跨域访问
   - 限制 API 访问来源

## 性能优化

1. **流式响应**: 支持流式输出，提升用户体验
2. **缓存策略**: 合理缓存模型信息和配置
3. **懒加载**: 按需加载聊天历史
4. **代码分割**: 合理分割代码，减小初始包大小

## 浏览器兼容性

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 开发规范

1. **代码规范**: 使用 ESLint + Prettier
2. **类型安全**: 严格 TypeScript 模式
3. **测试**: 单元测试 + 集成测试
4. **Git 规范**: 使用 Conventional Commits