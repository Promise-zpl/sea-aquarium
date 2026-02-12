# ui/ CLAUDE.md

> **导航**: [根目录](../../CLAUDE.md) > ui/

## 📦 模块概述

`ui/` 是 SeaAquarium 项目的主应用目录，基于 Next.js 15 (App Router) 构建的全栈 AI 应用。

### 技术栈

- **框架**: Next.js 15 (App Router)
- **语言**: TypeScript (严格模式)
- **UI 库**: Radix UI + Tailwind CSS
- **状态管理**: React Context + Custom Hooks
- **数据存储**: IndexedDB + LocalStorage
- **构建工具**: Next.js 内置构建系统

## 📁 目录结构

```
ui/
├── src/                    # 源代码目录
│   ├── app/               # Next.js App Router
│   │   ├── api/           # API 路由（服务端）
│   │   ├── chat/         # 聊天页面
│   │   ├── text-to-image/ # 文生图页面
│   │   ├── image-to-image/ # 图生图页面
│   │   ├── text-to-video/ # 文生视频页面
│   │   ├── providers/     # Provider 管理页面
│   │   ├── settings/      # 设置页面
│   │   └── history/       # 历史记录页面
│   ├── components/        # React 组件
│   ├── contexts/          # React Context
│   ├── hooks/             # 自定义 Hooks
│   ├── lib/               # 工具库和服务
│   └── types/             # TypeScript 类型定义
├── public/                # 静态资源
├── scripts/               # 构建和部署脚本
├── package.json           # 项目依赖配置
├── tsconfig.json          # TypeScript 配置
├── tailwind.config.ts     # Tailwind CSS 配置
└── next.config.js         # Next.js 配置
```

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 开发环境

```bash
npm run dev              # 启动开发服务器（端口 3000，自动检查端口占用）
npm run dev:force        # 强制启动（跳过端口检查）
```

### 构建和部署

```bash
npm run build           # 构建生产版本
npm run start           # 启动生产服务器
```

### 代码质量

```bash
npm run lint            # ESLint 检查
npm run type-check      # TypeScript 类型检查
npm run format          # Prettier 格式化
```

## 📦 核心依赖

### 主要依赖

- `next@^15.0.3` - Next.js 框架
- `react@^18.3.1` - React 库
- `typescript@^5.6.3` - TypeScript
- `tailwindcss@^3.4.15` - Tailwind CSS
- `@radix-ui/*` - Radix UI 组件库
- `idb@^8.0.3` - IndexedDB 封装
- `react-markdown@^10.1.0` - Markdown 渲染
- `highlight.js@^11.11.1` - 代码高亮

### 开发依赖

- `eslint@^8.57.1` - ESLint
- `prettier@^3.3.3` - Prettier
- `@types/*` - TypeScript 类型定义

## 🔧 配置文件

### `next.config.js`

Next.js 配置文件，包含：
- Standalone 输出模式（用于 Docker 部署）
- 允许的开发源配置

### `tsconfig.json`

TypeScript 配置：
- 严格模式启用
- 路径别名：`@/*` → `./src/*`
- 目标：ES2017
- 模块解析：bundler

### `tailwind.config.ts`

Tailwind CSS 配置，包含自定义主题和样式。

## 📚 子模块文档

| 模块 | 说明 | 文档链接 |
|------|------|---------|
| `src/app/api/` | API 路由模块 | [src/app/api/CLAUDE.md](./src/app/api/CLAUDE.md) |
| `src/components/` | React 组件模块 | [src/components/CLAUDE.md](./src/components/CLAUDE.md) |
| `src/contexts/` | React Context 模块 | [src/contexts/CLAUDE.md](./src/contexts/CLAUDE.md) |
| `src/hooks/` | 自定义 Hooks 模块 | [src/hooks/CLAUDE.md](./src/hooks/CLAUDE.md) |
| `src/lib/` | 工具库和服务模块 | [src/lib/CLAUDE.md](./src/lib/CLAUDE.md) |
| `src/types/` | TypeScript 类型定义 | [src/types/CLAUDE.md](./src/types/CLAUDE.md) |

## 🎯 关键入口文件

### 页面入口

- `src/app/page.tsx` - 首页（功能展示和导航）
- `src/app/layout.tsx` - 根布局组件
- `src/app/layout-client.tsx` - 客户端布局组件

### API 入口

- `src/app/api/chat/route.ts` - 聊天 API 主入口
- `src/app/api/providers/route.ts` - Provider 管理 API

## 🐳 Docker 部署

项目支持 Docker 部署，详细说明请参考：
- [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md)
- `docker-compose.yml` - Docker Compose 配置
- `Dockerfile` - Docker 镜像构建文件

## 📝 开发注意事项

1. **端口配置**: 默认使用端口 3000，可通过 `scripts/check-port.js` 检查端口占用
2. **环境变量**: 某些功能可能需要环境变量配置（如 API 密钥）
3. **数据存储**: 所有数据存储在浏览器本地，使用 IndexedDB 和 LocalStorage
4. **国际化**: 支持中文和英文，语言文件在 `src/lib/i18n/`

## 🔗 相关资源

- [Next.js 文档](https://nextjs.org/docs)
- [Tailwind CSS 文档](https://tailwindcss.com/docs)
- [Radix UI 文档](https://www.radix-ui.com/docs)

---

> 💡 **提示**: 查看各子模块的详细文档，请访问对应的 `CLAUDE.md` 文件。

