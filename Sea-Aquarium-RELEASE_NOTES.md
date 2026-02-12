# SeaAquarium 发布说明

---

## Version 1.0.1 (2025-12-15)

**发布日期**: 2025 年 12 月 15 日

**版本类型**: 功能更新 (Feature Release)

---

### 🎉 新功能

#### 图像生视频 (Image-to-Video)

全新的图生视频功能，支持将静态图像转换为动态视频：

- **单图生视频**: 上传一张图片，AI 自动生成动态效果
- **首尾帧生视频**: 上传首尾两帧图像，AI 生成平滑过渡动画
- **多工作流支持**: 可选择不同的生成工作流
- **实时进度追踪**: 查看视频生成进度和状态
- **视频预览下载**: 生成完成后可预览和下载视频

#### 聊天多模态支持

聊天功能现已支持多模态输入：

- **图片上传**: 在对话中附加图片，与 AI 进行视觉问答
- **图片预览**: 上传后可预览已选择的图片
- **格式兼容**: 支持 JPG、PNG、WebP 等常见图片格式

---

### 🐛 问题修复

| 问题 | 修复内容 |
|------|---------|
| 文件上传 | 修复容器环境下文件上传失败的问题 |
| 流式响应 | 修复流式响应完成状态处理异常 |
| 聊天保存 | 修复聊天消息显示和保存的多个问题 |
| API Key 安全 | 遮蔽文本生图日志中的 API Key 信息 |
| 图生视频 | 修复类型定义与上传参数的键入错误 |
| 文件路由 | 统一文件上传响应 URL 使用 API 路由 |

---

### 🎨 界面优化

- 优化聊天界面交互体验
- 改进 UI/UX 整体视觉效果
- 修复聊天页面的多个显示问题

---

### ⚡ 性能优化

- 优化图生视频请求处理和错误日志输出
- 改进文本生图请求体的覆盖设置逻辑
- 优化工作流参数的默认值和自定义处理

---

### 🔨 代码改进

- 统一字符串引号和代码格式化规范
- 重构 API 接口以提高一致性
- 改进错误处理和日志记录机制

---

### 📦 版本升级

从 v1.0.0 升级到 v1.0.1：

```bash
# Docker 部署用户
docker compose pull
docker compose up -d

# 本地开发用户
cd ui
npm install
npm run build
```

---

## Version 1.0.0 (2025-11-28)

**发布日期**: 2025 年 11 月 28 日

**版本类型**: 首次发布 (Initial Release)

---

### 欢迎使用 SeaAquarium

SeaAquarium 是一个类似 Google AI Studio 的 AI 平台，支持 Text-to-Text、Text-to-Image、Text-to-Video 功能，使用 API 提供天然支持多种 AI 服务提供商。

---

### 🎉 核心功能

#### 多 AI Provider 支持

- 支持 OpenAI、Claude、本地模型等多种 AI 服务提供商
- 动态添加、编辑、删除 AI Provider 配置
- API Key 安全存储和管理
- 自动获取可用模型列表
- Provider 连接测试功能

#### 智能对话系统

- **单 AI 对话模式**: 传统的一对一对话，支持流式响应
- **多 AI 对比模式**: 同时向多个 AI Provider 提问并实时对比回答
- 完整的聊天历史记录和会话管理
- Markdown 渲染和代码高亮显示
- 消息评价和收藏功能

#### 图像生成

- **Text-to-Image**: 基于提示词生成图像
  - 支持正向和负面提示词
  - 可配置图像尺寸、采样步数、CFG Scale 等参数
  - 实时任务状态查询和进度跟踪
- **Image-to-Image**: 基于输入图像和提示词生成新图像
  - 支持图像上传和预览
  - 可调节降噪强度
  - 完整的生成历史记录

#### 视频生成

- **Text-to-Video**: 基于提示词生成视频
- 任务监控和状态查询
- 视频预览和下载功能

#### 数据管理

- 基于 IndexedDB 的本地数据存储（聊天记录、图像、视频）
- LocalStorage 存储用户设置和配置
- 数据导入/导出功能
- 生成历史记录管理

#### 用户体验

- 响应式设计，支持桌面和移动端
- 国际化支持（中文和英文界面）
- 现代化 UI 设计（基于 Radix UI + Tailwind CSS）
- 实时反馈和进度显示
- 错误处理和重试机制

---

### 🔧 技术架构

#### 前端技术栈

| 技术 | 说明 |
|------|------|
| Next.js 15 | App Router 架构 |
| TypeScript | 严格模式 |
| Radix UI + Tailwind CSS | UI 组件库 |
| React Context + Hooks | 状态管理 |
| IndexedDB + LocalStorage | 数据存储 |

#### 后端技术栈

| 技术 | 说明 |
|------|------|
| FastAPI | Python 3.9+ |
| asyncio + httpx | 异步处理 |
| websockets | 与 ComfyUI 通信 |
| pydantic-settings | 配置管理 |
| structlog + rich | 日志系统 |

---

### 🚀 部署方式

#### Docker 镜像（华为云）

所有镜像已推送到华为云容器镜像服务，可直接拉取使用：

> 拉取账号密码请私信联系或者邮件联系 zhengguangchun@metastonecorp.com 获取

```bash
# 拉取前端镜像
docker pull swr.cn-east-3.myhuaweicloud.com/cloud-mdgx/sea-aquarium-frontend:latest

# 拉取后端镜像
docker pull swr.cn-east-3.myhuaweicloud.com/cloud-mdgx/sea-aquarium-backend:latest

# 拉取 ComfyUI 镜像
docker pull swr.cn-east-3.myhuaweicloud.com/cloud-mdgx/sea-aquarium-comfyui:latest
```

#### Docker Compose 部署（推荐）

```bash
# 使用 Docker Compose 一键启动所有服务
docker compose up -d
```

包含服务：
- **ComfyUI**: AI 图像生成核心引擎（端口 9200）
- **Backend**: FastAPI 后端服务（端口 9101）
- **Frontend**: Next.js 前端应用（端口 3000）

#### 本地开发

```bash
# 前端开发
cd ui
npm install
npm run dev

# 后端开发
cd backend
pip install -r requirements.txt
python main.py
```

---

### 📦 包含的工作流

| 工作流 | 说明 |
|--------|------|
| `text2img_basic.json` | 基础文生图工作流 |
| `img2img_basic.json` | 基础图生图工作流 |
| `text2img_realistic.json` | 写实风格文生图工作流 |
| `text2video_basic.json` | 基础文生视频工作流 |

---

### 🔌 API 接口

#### 图像生成

| 接口 | 说明 |
|------|------|
| `POST /api/generate` | 提交生成任务 |
| `GET /api/generate/{prompt_id}` | 查询任务状态 |
| `POST /api/upload_files` | 上传输入文件 |

#### 工作流管理

| 接口 | 说明 |
|------|------|
| `GET /api/workflows` | 获取工作流列表 |
| `GET /api/workflows/{workflow_name}` | 获取工作流详情 |
| `POST /api/workflows/upload` | 上传工作流 |
| `DELETE /api/workflows/{workflow_name}` | 删除工作流 |

#### ComfyUI 代理

| 接口 | 说明 |
|------|------|
| `ANY /api/comfy/{path}` | 透传 ComfyUI 接口 |

详细 API 文档请参考：[API.md](./API.md)

---

### 📝 已知限制

| 限制 | 说明 |
|------|------|
| 数据存储 | 当前版本所有数据存储在浏览器本地，不支持云端同步 |
| 并发限制 | 图像生成任务有并发数量限制（默认 3 个） |
| 文件大小 | 上传的图像和视频文件大小受浏览器限制 |
| ComfyUI 依赖 | 需要独立的 ComfyUI 服务运行 |

---

### 📚 相关文档

- [用户指南](./USER_GUIDE.md) - 详细的使用说明
- [API 文档](./API.md) - 详细的 API 接口文档
- [Docker 部署指南](./DOCKER_DEPLOYMENT.md) - Docker 部署详细说明
- [开发者文档](./CLAUDE.md) - 项目架构和开发指南

---

## 版本历史

| 版本 | 发布日期 | 说明 |
|------|---------|------|
| 1.0.1 | 2025-12-15 | 问题修复和界面优化 |
| 1.0.0 | 2025-11-28 | 首次发布 |

---

### 🙏 致谢

感谢所有为 SeaAquarium 项目做出贡献的开发者！

---

### 📞 反馈与支持

如遇到问题或有功能建议，请通过以下方式反馈：

- 提交 Issue 到项目仓库
- 邮件联系：zhengguangchun@metastonecorp.com

---

> 📌 **注意**: 本项目处于活跃开发阶段，功能和 API 可能会有变化。建议关注最新版本的发布说明。
