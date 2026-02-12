# Docker 部署指南

本指南说明如何使用Docker容器化部署 Sea Aquarium 应用。

## 🚀 快速开始

### 前置要求
- Docker 已安装（包含 Docker Compose 插件）
- 至少 2GB 可用内存

> **注意**：本指南使用新版本的 Docker Compose 命令语法 `docker compose`（无连字符）。如果您使用的是旧版本，请将 `docker compose` 替换为 `docker-compose`。

### 方式一：使用 Docker Compose（推荐）

1. **克隆项目并进入目录**
```bash
git clone <your-repo-url>
cd sea-playgroud
```

2. **构建并启动应用**
```bash
docker compose up -d
```

3. **访问应用**
http://localhost:3000

### 方式二：使用 Docker 命令

1. **构建镜像**
```bash
docker build -t sea-aquarium .
```

2. **运行容器**
```bash
docker run -p 3000:3000 --name sea-aquarium-container sea-aquarium
```

3. **访问应用**
```
http://localhost:3000
```

## 📁 文件结构

```
├── Dockerfile              # Docker镜像构建配置
├── docker-compose.yml      # Docker Compose编排配置
├── .dockerignore           # Docker忽略文件
└── DOCKER_DEPLOYMENT.md    # 本部署指南
```

## ⚙️ 配置说明

### 环境变量

可以在 `docker-compose.yml` 中配置以下环境变量：

```yaml
environment:
  - NODE_ENV=production
  - NEXT_TELEMETRY_DISABLED=1
  # 可选配置
  - API_KEY=your_api_key_here
  - DATABASE_URL=your_database_url_here
  - OPENAI_API_KEY=your_openai_key_here
```

### 端口配置

- **应用端口**：3000（内部）
- **外部端口**：3000

### 健康检查

应用容器配置了重启策略，会在异常退出时自动重启。

## 🛠️ 常用命令

### Docker Compose 命令

```bash
# 启动所有服务
docker compose up -d

# 停止所有服务
docker compose down

# 查看日志
docker compose logs -f ai-playground

# 重新构建并启动
docker compose up --build -d

# 仅启动应用服务
docker compose up -d ai-playground
```

### Docker 命令

```bash
# 查看运行中的容器
docker ps

# 查看容器日志
docker logs ai-playground-container

# 进入容器
docker exec -it ai-playground-container sh

# 停止容器
docker stop ai-playground-container

# 删除容器
docker rm ai-playground-container
```

## 🔧 自定义配置

### 数据持久化

如果需要持久化用户数据，可以挂载本地目录：

```yaml
volumes:
  - ./data:/app/data
```

### 自定义端口

如果需要更改外部端口，修改 `docker-compose.yml` 中的端口映射：

```yaml
ports:
  - "8080:3000"  # 将外部端口改为8080
```

## 📊 监控和日志

### 查看应用状态

```bash
# 查看容器状态
docker compose ps

# 查看健康检查状态
docker inspect ai-playground-app | grep Health
```

### 日志管理

```bash
# 实时查看日志
docker compose logs -f

# 查看特定服务日志
docker compose logs -f ai-playground

# 日志轮转（可选）
docker compose logs --tail=100 -f ai-playground
```

## 🚀 生产环境部署

### 安全配置

1. **移除开发工具**
```bash
# 在生产环境中，确保NODE_ENV=production
```

2. **使用反向代理**
```bash
# 可以在容器前部署反向代理（如 Nginx、Traefik 等）
```

3. **限制资源使用**
```yaml
deploy:
  resources:
    limits:
      memory: 2G
      cpus: '1'
```

### 性能优化

1. **设置适当的缓存头**
2. **使用CDN加速静态资源**
3. **启用 HTTP/2**（需配合反向代理）

## 🐛 故障排除

### 常见问题

1. **端口冲突**
   ```bash
   # 检查端口占用
   lsof -i :3000
   # 修改docker-compose.yml中的端口映射
   ```

2. **构建失败**
   ```bash
   # 清理Docker缓存
   docker system prune -a
   # 重新构建
   docker compose build --no-cache
   ```

3. **应用无法启动**
   ```bash
   # 查看详细日志
   docker compose logs ai-playground
   # 检查环境变量配置
   ```

4. **内存不足**
   ```bash
   # 增加Docker内存限制
   # 在Docker Desktop中调整内存设置
   ```

### 调试模式

如需调试，可以临时进入容器：

```bash
docker exec -it ai-playground-container sh
npm run dev
```

## 📝 更新部署

### 更新应用

```bash
# 1. 拉取最新代码
git pull

# 2. 重新构建并部署
docker compose down
docker compose up --build -d

# 3. 验证部署
curl http://localhost:3000
```

### 备份数据

```bash
# 备份数据目录（如果有）
tar -czf backup-$(date +%Y%m%d).tar.gz data/

# 备份容器配置
docker compose config > docker-compose-backup.yml
```

## 🆘 获取帮助

- 查看 [Docker官方文档](https://docs.docker.com/)
- 查看 [Next.js部署文档](https://nextjs.org/docs/deployment)
- 查看项目Issues页面