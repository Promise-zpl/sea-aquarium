# Sea Aquarium - 路由结构文档

## 项目概述

这是一个基于 Next.js 15 App Router 的 AI 多 Provider 对比平台。项目采用现代的路由设计，支持单AI对话、多AI对比、Provider管理等功能。

## 页面路由结构

### 根路由 (/)
- **路径**: `/`
- **文件**: `src/app/page.tsx`
- **功能**: 首页，展示平台特色功能，提供到主要页面的导航
- **特色**:
  - Hero section 介绍平台优势
  - 功能网格展示核心特性
  - 响应式设计，支持移动端
  - 直接导航到 Chat、Comparison、Providers 页面

### 主要功能页面

#### 1. 单 AI 聊天页面 (/chat)
- **路径**: `/chat`
- **文件**: `src/app/chat/page.tsx`
- **功能**: 单一AI Provider的对话界面
- **核心特性**:
  - 选择特定AI Provider进行对话
  - 支持流式响应
  - 完整的聊天历史记录
  - Markdown渲染和代码高亮

#### 2. 多 AI 对比页面 (/comparison)
- **路径**: `/comparison`
- **文件**: `src/app/comparison/page.tsx`
- **功能**: 同时向多个AI Provider提问并对比回答
- **核心特性**:
  - 并行请求多个AI
  - 实时对比响应结果
  - 评分和收藏功能
  - 响应式对比界面

#### 3. Provider 管理页面 (/providers)
- **路径**: `/providers`
- **文件**: `src/app/providers/page.tsx`
- **功能**: 管理AI Provider配置
- **核心特性**:
  - 添加/编辑/删除AI Provider
  - 配置API Key和Base URL
  - 测试Provider连接
  - 获取可用模型列表

#### 4. 设置页面 (/settings)
- **路径**: `/settings`
- **文件**: `src/app/settings/page.tsx`
- **功能**: 用户偏好设置
- **核心特性**:
  - 主题切换（深色/浅色模式）
  - 聊天设置
  - 数据管理
  - 其他应用配置

#### 5. 历史记录页面 (/history)
- **路径**: `/history`
- **文件**: `src/app/history/page.tsx`
- **功能**: 查看和管理聊天历史
- **核心特性**:
  - 搜索历史记录
  - 按Provider/日期筛选
  - 收藏的消息查看
  - 导出功能

## API 路由结构

### 聊天相关 API

#### 1. 通用聊天接口
- **路径**: `/api/chat`
- **方法**: `POST`
- **文件**: `src/app/api/chat/route.ts`
- **功能**: 通用聊天接口，自动判断单AI或多AI模式

#### 2. 单 AI 聊天接口
- **路径**: `/api/chat/single`
- **方法**: `POST`
- **文件**: `src/app/api/chat/single/route.ts`
- **功能**: 单一AI Provider聊天，支持流式响应

#### 3. 多 AI 对比接口
- **路径**: `/api/chat/multi`
- **方法**: `POST`
- **文件**: `src/app/api/chat/multi/route.ts`
- **功能**: 多AI并行对比聊天

#### 4. 多 AI 对比专用接口
- **路径**: `/api/chat/comparison`
- **方法**: `POST`
- **文件**: `src/app/api/chat/comparison/route.ts`
- **功能**: 专门用于多AI对比场景

#### 5. 消息评分接口
- **路径**: `/api/chat/evaluate`
- **方法**: `POST`
- **文件**: `src/app/api/chat/evaluate/route.ts`
- **功能**: 对AI回答进行评分

#### 6. 收藏管理接口
- **路径**: `/api/chat/favorites`
- **方法**: `GET`, `POST`, `DELETE`
- **文件**: `src/app/api/chat/favorites/route.ts`
- **功能**: 管理收藏的消息

### Provider 管理 API

#### 1. Provider CRUD 接口
- **路径**: `/api/providers`
- **方法**: `GET`, `POST`
- **文件**: `src/app/api/providers/route.ts`
- **功能**: 获取所有Provider列表、创建新Provider

#### 2. 单个Provider操作
- **路径**: `/api/providers/[id]`
- **方法**: `GET`, `PUT`, `DELETE`
- **文件**: `src/app/api/providers/[id]/route.ts`
- **功能**: 获取、更新、删除指定Provider

#### 3. Provider测试接口
- **路径**: `/api/providers/[id]/test`
- **方法**: `POST`
- **文件**: `src/app/api/providers/[id]/test/route.ts`
- **功能**: 测试指定Provider的连接和可用性

#### 4. 获取Provider模型列表
- **路径**: `/api/models/[providerId]`
- **方法**: `GET`
- **文件**: `src/app/api/models/[providerId]/route.ts`
- **功能**: 获取指定Provider的可用模型列表

#### 5. 获取Provider模型（备选接口）
- **路径**: `/api/providers/fetch-models`
- **方法**: `POST`
- **文件**: `src/app/api/providers/fetch-models/route.ts`
- **功能**: 另一种获取Provider模型的方式

## 路由设计特点

### 1. App Router 架构
- 使用 Next.js 15 的 App Router
- 支持嵌套布局和路由
- 服务端组件和客户端组件混合使用

### 2. RESTful API 设计
- 遵循 RESTful 设计原则
- 清晰的资源划分和HTTP方法使用
- 统一的错误处理和响应格式

### 3. 功能模块化
- 聊天功能模块化（单AI/多AI/对比）
- Provider管理独立模块
- 设置和历史记录分离

### 4. 响应式设计
- 所有页面支持移动端适配
- 使用 Tailwind CSS 实现响应式布局
- 统一的UI组件库

## 导航结构

### 主导航栏
根据 `src/components/navigation.tsx`，当前主导航包含：
- **Chat** (`/chat`) - 单AI聊天
- **Providers** (`/providers`) - Provider管理

### 首页导航
首页 `src/app/page.tsx` 提供更完整的导航：
- Chat (`/chat`)
- Compare (`/comparison`)
- Providers (`/providers`)
- Settings (`/settings`)

### 路由不一致问题
发现一个潜在问题：导航组件中的路由与实际页面路由不完全匹配：
- 导航组件中缺少 Comparison 和 Settings 的链接
- 首页导航更完整

## 建议优化

### 1. 统一导航结构
建议将首页的完整导航整合到主导航组件中，确保用户在任何页面都能方便访问所有功能。

### 2. 路由权限和中间件
考虑添加路由级别的权限控制和中间件，保护敏感功能。

### 3. 动态路由支持
未来可以考虑添加基于聊天的动态路由，如 `/chat/[id]` 支持特定聊天会话的直接访问。

### 4. API版本管理
为了更好的维护性，可以考虑在API路由中添加版本前缀，如 `/api/v1/chat`。

## 技术栈和依赖

- **框架**: Next.js 15 (App Router)
- **样式**: Tailwind CSS
- **组件**: 自定义UI组件库
- **状态管理**: React Hooks + 本地存储
- **类型安全**: TypeScript
- **API**: Next.js API Routes