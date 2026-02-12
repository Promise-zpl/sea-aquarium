# CLAUDE.md

> **最后更新**: 2025-11-25T01:16:58Z  
> **项目**: SeaAquarium - AI 多 Provider 对比平台

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 📋 项目概述

SeaAquarium 是一个类似 Google AI Studio 的 AI 平台，支持 Text-to-Text、Text-to-Image、Text-to-Video 功能，使用 API 提供天然支持 seabed 集成。

### 核心特性

- 🤖 **多 AI Provider 支持**: 支持 OpenAI、Claude、本地模型等多种 AI 服务提供商
- 💬 **智能对话系统**: 单 AI 对话和多 AI 对比模式
- 🎨 **图像生成**: Text-to-Image 和 Image-to-Image 功能
- 🎬 **视频生成**: Text-to-Video 功能
- 📊 **实时对比**: 并行请求多个 AI，实时对比响应结果
- 💾 **数据持久化**: 基于 IndexedDB 和 LocalStorage 的本地存储
- 🌐 **国际化**: 支持中文和英文界面

## 🏗️ 项目架构

### 技术栈

- **前端框架**: Next.js 15 (App Router)
- **UI 库**: Radix UI + Tailwind CSS
- **状态管理**: React Context + Custom Hooks
- **数据存储**: IndexedDB (浏览器) + LocalStorage
- **类型检查**: TypeScript (严格模式)
- **样式方案**: Tailwind CSS + CSS-in-JS (styled-jsx)

### 项目结构图

```mermaid
graph TB
    Root[sea-aquarium/] --> UI[ui/ - Next.js 应用]
    
    UI --> App[src/app/]
    UI --> Components[src/components/]
    UI --> Contexts[src/contexts/]
    UI --> Hooks[src/hooks/]
    UI --> Lib[src/lib/]
    UI --> Types[src/types/]
    
    App --> Pages[页面路由]
    App --> API[API 路由]
    
    Pages --> Home[page.tsx - 首页]
    Pages --> Chat[chat/ - 聊天页面]
    Pages --> TextToImage[text-to-image/ - 文生图]
    Pages --> ImageToImage[image-to-image/ - 图生图]
    Pages --> TextToVideo[text-to-video/ - 文生视频]
    Pages --> Providers[providers/ - Provider 管理]
    Pages --> Settings[settings/ - 设置]
    Pages --> History[history/ - 历史记录]
    
    API --> ChatAPI[chat/ - 聊天 API]
    API --> ProviderAPI[providers/ - Provider API]
    API --> TextToImageAPI[text-to-image/ - 文生图 API]
    API --> ImageToImageAPI[image-to-image/ - 图生图 API]
    API --> TextToVideoAPI[text-to-video/ - 文生视频 API]
    API --> ModelsAPI[models/ - 模型 API]
    
    Components --> ChatComp[chat/ - 聊天组件]
    Components --> TextToImageComp[text-to-image/ - 文生图组件]
    Components --> ImageToImageComp[image-to-image/ - 图生图组件]
    Components --> TextToVideoComp[text-to-video/ - 文生视频组件]
    Components --> ProviderComp[provider/ - Provider 组件]
    Components --> UIComp[ui/ - 共享 UI 组件]
    
    Contexts --> ChatContext[chat-context.tsx]
    Contexts --> ProvidersContext[providers-context.tsx]
    Contexts --> I18nContext[i18n-context.tsx]
    
    Hooks --> ChatHooks[聊天相关 Hooks]
    Hooks --> ImageHooks[图像相关 Hooks]
    Hooks --> VideoHooks[视频相关 Hooks]
    Hooks --> ProviderHooks[Provider 相关 Hooks]
    
    Lib --> API[api/ - API 客户端]
    Lib --> Storage[storage/ - 存储层]
    Lib --> Services[services/ - 业务服务]
    Lib --> I18n[i18n/ - 国际化]
    Lib --> Utils[utils/ - 工具函数]
    
    Storage --> IndexedDB[indexed-db.ts]
    Storage --> LocalStorage[local-storage.ts]
    Storage --> ChatStorage[chat-storage.ts]
    Storage --> ImageStorage[图像存储]
    Storage --> VideoStorage[视频存储]
    Storage --> ProviderStorage[provider-storage.ts]
    
    Types --> ChatTypes[chat.ts]
    Types --> ProviderTypes[provider.ts]
    Types --> ImageTypes[text-to-image.ts]
    Types --> VideoTypes[text-to-video.ts]
    Types --> APITypes[api.ts]
    
    style Root fill:#e1f5ff
    style UI fill:#fff4e1
    style App fill:#f3e5f5
    style Components fill:#e8f5e9
    style Contexts fill:#fff3e0
    style Hooks fill:#fce4ec
    style Lib fill:#e0f2f1
    style Types fill:#f1f8e9
```

## 📁 模块索引

### 核心模块

| 模块路径 | 说明 | 文档链接 |
|---------|------|---------|
| `ui/` | 主应用目录（Next.js 项目） | [ui/CLAUDE.md](./ui/CLAUDE.md) |
| `ui/src/app/api/` | API 路由模块 | [ui/src/app/api/CLAUDE.md](./ui/src/app/api/CLAUDE.md) |
| `ui/src/components/` | React 组件模块 | [ui/src/components/CLAUDE.md](./ui/src/components/CLAUDE.md) |
| `ui/src/contexts/` | React Context 模块 | [ui/src/contexts/CLAUDE.md](./ui/src/contexts/CLAUDE.md) |
| `ui/src/hooks/` | 自定义 Hooks 模块 | [ui/src/hooks/CLAUDE.md](./ui/src/hooks/CLAUDE.md) |
| `ui/src/lib/` | 工具库和服务模块 | [ui/src/lib/CLAUDE.md](./ui/src/lib/CLAUDE.md) |
| `ui/src/types/` | TypeScript 类型定义模块 | [ui/src/types/CLAUDE.md](./ui/src/types/CLAUDE.md) |

## 🚀 快速开始

### 环境要求

- Node.js 18+ 
- npm 或 yarn
- 现代浏览器（支持 IndexedDB）

### 开发环境启动

```bash
cd ui
npm install          # 安装依赖
npm run dev          # 启动开发服务器（端口 3000）
npm run dev:force    # 强制启动（跳过端口检查）
```

### 构建和部署

```bash
npm run build        # 构建生产版本
npm run start        # 启动生产服务器
```

### Docker 部署

```bash
# 在项目根目录
docker compose up -d  # 使用 Docker Compose 启动
```

## 🎯 核心功能模块

### 1. 聊天系统 (`src/app/chat/`, `src/app/api/chat/`)

- **单 AI 对话模式**: 传统的一对一对话，支持流式响应
- **多 AI 对比模式**: 同时向多个 AI Provider 提问并对比回答
- **聊天历史**: 完整的聊天历史记录和会话管理
- **消息评价**: 支持对 AI 回答进行评分和收藏

**关键文件**:
- `src/app/api/chat/route.ts` - 主聊天 API 路由
- `src/components/chat/` - 聊天相关组件
- `src/contexts/chat-context.tsx` - 聊天状态管理
- `src/hooks/useSingleChat.ts`, `src/hooks/useMultiChat.ts` - 聊天 Hooks

### 2. 图像生成 (`src/app/text-to-image/`, `src/app/image-to-image/`)

- **Text-to-Image**: 基于提示词生成图像
- **Image-to-Image**: 基于输入图像和提示词生成新图像
- **异步任务处理**: 支持任务状态查询和取消
- **生成历史**: 保存和管理生成的图像

**关键文件**:
- `src/app/api/text-to-image/generate/route.ts` - 文生图 API
- `src/app/api/image-to-image/generate/route.ts` - 图生图 API
- `src/components/text-to-image/` - 文生图组件
- `src/hooks/useTextToImage.ts`, `src/hooks/useImageToImage.ts` - 图像生成 Hooks

### 3. 视频生成 (`src/app/text-to-video/`)

- **Text-to-Video**: 基于提示词生成视频
- **任务监控**: 实时查询生成状态
- **结果预览**: 视频预览和下载

**关键文件**:
- `src/app/api/text-to-video/generate/route.ts` - 文生视频 API
- `src/components/text-to-video/` - 视频生成组件
- `src/hooks/useTextToVideo.ts` - 视频生成 Hook

### 4. Provider 管理 (`src/app/providers/`, `src/app/api/providers/`)

- **动态配置**: 添加、编辑、删除 AI Provider
- **API 密钥管理**: 安全的 API Key 存储
- **模型发现**: 自动获取 Provider 的可用模型列表
- **连接测试**: 测试 Provider 配置是否正确

**关键文件**:
- `src/app/api/providers/route.ts` - Provider CRUD API
- `src/components/provider/` - Provider 管理组件
- `src/contexts/providers-context.tsx` - Provider 状态管理
- `src/lib/api/provider-service.ts` - Provider 服务

### 5. 数据存储 (`src/lib/storage/`)

- **IndexedDB**: 存储大量数据（聊天记录、图像、视频）
- **LocalStorage**: 存储用户设置和配置
- **数据同步**: 支持数据备份和恢复

**关键文件**:
- `src/lib/storage/indexed-db.ts` - IndexedDB 封装
- `src/lib/storage/chat-storage.ts` - 聊天数据存储
- `src/lib/storage/provider-storage.ts` - Provider 配置存储

## 🔧 开发规范

### 代码风格

- 使用 TypeScript 严格模式
- 遵循 ESLint 和 Prettier 配置
- 组件使用函数式编程和 React Hooks
- API 路由使用 Next.js App Router 约定

### 文件命名

- 组件文件使用 PascalCase: `MessageBubble.tsx`
- Hook 文件使用 camelCase 并以 `use` 开头: `useSingleChat.ts`
- 工具函数使用 camelCase: `model-utils.ts`
- 类型定义文件使用 kebab-case: `chat.ts`

### 目录结构约定

- `app/` - Next.js App Router 路由和页面
- `components/` - React 组件，按功能模块组织
- `contexts/` - React Context 定义
- `hooks/` - 自定义 React Hooks
- `lib/` - 工具库、服务、工具函数
- `types/` - TypeScript 类型定义

### API 设计原则

- RESTful API 设计
- 统一的错误处理和响应格式
- 支持流式响应（SSE）
- 统一的认证和授权机制

## 📝 常用开发命令

### 开发环境

```bash
cd ui
npm run dev              # 检查端口占用后启动开发服务器（端口 3000）
npm run dev:force        # 强制启动开发服务器（跳过端口检查）
```

### 代码质量

```bash
npm run lint            # 运行 ESLint 检查
npm run type-check      # TypeScript 类型检查
npm run format          # 使用 Prettier 格式化代码
```

### 构建和部署

```bash
npm run build           # 构建生产版本
npm run start           # 启动生产服务器（端口 3000）
```

## 🔍 关键设计原则

### 模块化和可扩展性

- 每个功能模块独立，便于维护和扩展
- 统一的 API 接口设计，方便添加新的 AI 服务
- 组件库抽象，提高代码复用率

### 用户体验

- 响应式设计，支持桌面和移动端
- 国际化支持（中文/英文）
- 实时反馈和进度显示
- 错误处理和重试机制

### 性能优化

- Next.js 静态生成和服务端渲染
- 图像和视频的懒加载
- IndexedDB 分页存储
- 组件级别的代码分割

## 🛠️ 开发注意事项

### 1. 环境配置

- 开发服务器默认运行在端口 3000
- 使用 `scripts/check-port.js` 自动检测端口冲突
- Docker 部署需要配置适当的资源限制（建议 2GB 内存）

### 2. 数据存储

- 所有数据默认存储在浏览器本地
- 使用 IndexedDB 处理大量数据（如图像、视频）
- LocalStorage 存储用户设置和配置

### 3. API 集成

- 支持多种 AI 服务提供商的 API
- 统一的错误处理和重试逻辑
- 流式响应处理用于实时聊天

### 4. 国际化

- 使用 React Context 实现多语言切换
- 语言文件位于 `src/lib/i18n/`
- 支持中文和英文界面

## 📚 相关文档

- [API 文档](./API.md) - ComfyUI API Server 文档
- [路由文档](./ui/route.md) - 路由结构说明
- [需求文档](./ui/requirements.md) - 功能需求说明
- [Docker 部署指南](./ui/DOCKER_DEPLOYMENT.md) - Docker 部署详细说明

## 🔄 更新日志

- **2025-11-25**: 初始化项目 AI 上下文，生成根级和模块级 CLAUDE.md 文档

---

> 💡 **提示**: 查看各模块的详细文档，请访问对应的 `CLAUDE.md` 文件。
