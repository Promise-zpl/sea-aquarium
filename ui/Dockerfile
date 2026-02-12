# 使用官方Node.js 22作为基础镜像
FROM node:22-alpine AS base

# =========================================
# 1. 安装依赖阶段
# =========================================
FROM base AS deps
# 检查https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine了解为什么可能需要libc6-compat
RUN apk add --no-cache libc6-compat
WORKDIR /app

# 复制依赖文件
COPY package.json package-lock.json* ./

# 安装依赖
# 注意：这里我们使用 npm ci 安装确定的版本
RUN npm ci

# =========================================
# 2. 构建阶段
# =========================================
FROM base AS builder
WORKDIR /app

# 从deps阶段复制node_modules
COPY --from=deps /app/node_modules ./node_modules
# 复制源代码
COPY . .

# ⚠️【新增关键步骤】生成 Prisma Client
# 必须在 build 之前运行，否则 Next.js 找不到数据库代码
RUN npx prisma generate

# 设置构建环境变量
ENV NODE_ENV=production
# 下一个构建注释暂时忽略
ENV NEXT_TELEMETRY_DISABLED=1

# 构建应用
RUN npm run build

# =========================================
# 3. 运行阶段
# =========================================
FROM base AS runner
WORKDIR /app
RUN apk add --no-cache openssl libc6-compat

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Enable crypto polyfill for environments where crypto.randomUUID is not available
ENV NODE_OPTIONS="--experimental-global-webcrypto"

# 创建非root用户
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# 复制构建产物（非 standalone 运行模式）
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
# 复制依赖和元数据
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/package-lock.json ./package-lock.json
COPY --from=builder /app/node_modules ./node_modules

# ⚠️【新增建议步骤】复制 prisma 文件夹
# 虽然运行不一定强依赖它，但保留 schema 结构是好习惯
COPY --from=builder /app/prisma ./prisma

# 创建上传目录并设置权限
RUN mkdir -p ./public/uploads/chat && \
    chown -R nextjs:nodejs ./public/uploads

# 确保next start命令可用
RUN npx next telemetry disable

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# 启动应用
CMD ["npx", "next", "start"]

