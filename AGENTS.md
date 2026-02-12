# SeaAquarium AGENTS.md
# 用途：提供给代理式编码的统一协作规范。

## 项目概览
- 产品：SeaAquarium，多 AI Provider 对比平台。
- 前端：Next.js 15 App Router + TypeScript 严格模式。
- UI 根目录：`ui/`，源码在 `ui/src/`。
- 样式：Tailwind CSS + Radix UI。
- 数据：PostgreSQL（主存储）+ MinIO（文件/生成物）。
- API：Next.js API routes（`ui/src/app/api/**/route.ts`）。

## 目录速查
- 页面路由：`ui/src/app/**`
- API 路由：`ui/src/app/api/**/route.ts`
- 组件：`ui/src/components/**`
- 上下文：`ui/src/contexts/**`
- Hooks：`ui/src/hooks/**`
- 工具与服务：`ui/src/lib/**`
- 类型：`ui/src/types/**`
- 国际化：`ui/src/lib/i18n/**`
- Prisma：`ui/prisma/schema.prisma`

## 关键配置
- Next.js：`ui/next.config.js`
- Tailwind：`ui/tailwind.config.ts`
- TypeScript：`ui/tsconfig.json`
- 端口检测：`ui/scripts/check-port.js`

## 关键依赖
- Next/React：`next`、`react`、`react-dom`
- 样式与格式化：`tailwindcss`、`prettier`、`prettier-plugin-tailwindcss`
- UI 组件：`@radix-ui/*`、`lucide-react`
- 表单：`react-hook-form`、`@hookform/resolvers`
- 校验：`zod`
- 数据库：`prisma`、`@prisma/client`
- 对象存储：`@aws-sdk/client-s3`

## 安全与日志
- 不记录用户敏感信息或密钥到客户端日志。
- 服务端日志避免重复记录同一错误。
- 客户端错误提示简洁明确，不暴露内部实现。
- 需要追踪时使用一致的错误格式。
- 不在客户端存储或传递数据库凭据。

## 构建 / Lint / 测试命令
### UI（在 `ui/` 目录执行）
- 安装依赖：`npm install`
- 开发：`npm run dev`
- 开发（跳过端口检查）：`npm run dev:force`
- 构建：`npm run build`
- 生产启动：`npm run start`
- ESLint：`npm run lint`
- 类型检查：`npm run type-check`
- 格式化：`npm run format`

### Docker（在仓库根目录执行）
- 启动：`docker compose up -d`
- 停止：`docker compose down`
- 日志：`docker compose logs -f <service>`

### 测试
- 当前未配置测试框架。
- 单测/单文件运行命令：暂不可用。
- 若引入测试框架，请补充：测试命令与单测运行方式。

## 代码风格与约定
### TypeScript
- 严格模式启用（`ui/tsconfig.json`）。
- 路径别名：`@/*` -> `ui/src/*`。
- 类型导入使用 `import type`。
- 避免 `any`，必要时说明原因并缩小范围。

### 导入顺序
1) 外部依赖
2) 内部别名导入（`@/`）
3) 相对路径导入
4) 样式或副作用导入（若有）
- 同组导入之间空一行。
- 类型导入与值导入分开。

### 命名规范
- React 组件：PascalCase。
- 组件文件：kebab-case（`ui/src/components/**`）。
- Hooks：`useXxx`，文件名 camelCase。
- 类型文件：kebab-case（`ui/src/types/**`）。
- 路由目录：kebab-case（`ui/src/app/**`）。
- 常量：`SCREAMING_SNAKE_CASE`。
- Context：`XxxContext` / `XxxProvider`。
- 事件处理：`handleXxx`。

### 格式化与 Lint
- 使用 Prettier（`npm run format`）。
- ESLint 使用 Next.js 官方规则（`npm run lint`）。
- 代码格式以 Prettier 输出为准。
- Tailwind 类名顺序交给 `prettier-plugin-tailwindcss`。

### 组件与样式
- 组件优先函数式写法。
- Tailwind 为主，Radix UI 为通用组件库。
- 需要客户端状态时添加 `use client`。
- 尽量复用 `ui/src/components/ui/**` 的基础组件。
- 页面布局优先放在 `ui/src/components/layout/**`。

### 类型与校验
- 类型定义集中在 `ui/src/types/**`。
- 跨模块类型需要统一导出（如存在 `index.ts` 则更新）。
- API 返回统一使用 `ApiResponse<T>`（`ui/src/types/api.ts`）。
- 用户输入优先使用 `zod` 进行运行时校验。
- Prisma 类型来自 `@prisma/client`，不要手写重复类型。

## API 与错误处理
- API 路由：`ui/src/app/api/**/route.ts`。
- 统一返回 `NextResponse.json({ success, data, error })`。
- 使用已有的错误处理工具（如 `handleAPIError` / `asyncHandler`）。
- 用户可见错误需清晰简洁。
- 不暴露堆栈或敏感信息到客户端。
- 服务端错误日志需包含上下文但避免敏感字段。

## 数据存储与边界
- 主数据存储：PostgreSQL（Prisma）。
- Prisma 客户端：`ui/src/lib/prisma.ts`。
- Schema：`ui/prisma/schema.prisma`。
- 文件/生成物：MinIO（`ui/src/lib/s3.ts`）。
- `ui/src/lib/storage/**` 为历史遗留的浏览器存储封装，避免新增依赖。
- 客户端组件不要处理敏感逻辑或密钥。
- API 路由仅在服务端运行。

## 国际化
- 语言文件：`ui/src/lib/i18n/**`。
- 文案新增需同步补齐中英文（如已支持双语）。
- 组件中使用统一的 i18n 接入方式。

## 前端与后端边界
- 服务端能力通过 API routes 或 Server Actions 提供。
- 客户端组件不要直接访问服务端密钥或敏感数据。
- 数据获取优先 Server Components，交互/状态才用 Client Components。
- Prisma 与 MinIO 仅在服务端使用。

## 可维护性要求
- 修改现有模块时保持风格一致。
- 提交前确保 `npm run lint` 与 `npm run type-check` 通过。
- 大功能请拆分为可复用组件或 hooks。
- 新增依赖需说明用途，并保持最小化。
- 新增数据表需更新 `ui/prisma/schema.prisma` 并补充迁移说明。

## Cursor / Copilot 规则
- 未发现 `.cursor/rules/`、`.cursorrules` 或 `.github/copilot-instructions.md`。

## 忽略项
- 忽略所有 `CLAUDE.md` 指导文件。

## 新功能落地检查
- 先参考相近模块的目录结构与命名风格。
- 新路由保持 REST 风格与错误处理一致。
- 新增类型/文案/样式需同步相关模块。
- 若引入测试框架，更新本文件的测试说明。

## 备注
- 本文件是当前仓库的代理协作规范。
- 若项目架构发生变化，请及时更新本文件。
