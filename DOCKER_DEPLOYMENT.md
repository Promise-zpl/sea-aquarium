# SeaGlyph Docker 部署指南

本文档详细介绍如何使用 Docker 部署 SeaGlyph AI 图像生成平台。

## 📋 目录

- [系统架构](#系统架构)
- [前置要求](#前置要求)
- [快速开始](#快速开始)
- [详细配置](#详细配置)
- [服务管理](#服务管理)
- [故障排查](#故障排查)
- [性能优化](#性能优化)

## 🏗️ 系统架构

SeaGlyph 采用微服务架构，包含以下组件：

```
┌─────────────────────────────────────────────────────────┐
│                    SeaGlyph Platform                    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Frontend   │  │   Backend    │  │   ComfyUI    │ │
│  │   (Next.js)  │◄─┤   (FastAPI)  │◄─┤  (AI Engine) │ │
│  │   Port:3000  │  │   Port:9101  │  │   Port:9200  │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 服务说明

1. **ComfyUI** - AI 图像生成核心引擎
   - 基于 `yanwk/comfyui-boot:cu128-slim` 镜像
   - 支持 GPU 加速（CUDA 12.8）和 CPU 模式
   - 提供 Stable Diffusion、Flux 等多种模型支持

2. **Backend** - FastAPI 服务
   - 工作流解析和管理
   - 前端请求转换为 ComfyUI 工作流
   - API 接口封装

3. **Frontend** - Next.js 用户界面
   - 响应式 Web UI
   - 实时图像预览
   - 参数配置界面

## 📦 前置要求

### 必需软件

- **Docker**: >= 20.10.0
- **Docker Compose**: >= 2.0.0

### GPU 支持（可选，推荐）

- NVIDIA GPU 驱动
- NVIDIA Container Toolkit
- CUDA 兼容的显卡

### 系统要求

#### GPU 模式
- **CPU**: 4 核心以上
- **内存**: 16GB 以上（推荐 32GB）
- **显存**: 8GB 以上（推荐 12GB+）
- **磁盘**: 50GB 以上可用空间（用于模型存储）

#### CPU 模式
- **CPU**: 8 核心以上
- **内存**: 32GB 以上
- **磁盘**: 50GB 以上可用空间

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd seaglyph
```

### 2. 一键启动

使用自动检测脚本启动：

```bash
./scripts/start.sh
```

脚本会自动：
- ✅ 检测 Docker 和 Docker Compose
- ✅ 检测 GPU 支持
- ✅ 创建必要目录
- ✅ 选择合适的配置（GPU/CPU）
- ✅ 启动所有服务

### 3. 访问服务

启动完成后，访问以下地址：

- **前端界面**: http://localhost:3000
- **后端 API**: http://localhost:9101
- **API 文档**: http://localhost:9101/docs
- **ComfyUI**: http://localhost:9200

## ⚙️ 详细配置

### 环境变量配置

创建并编辑 `backend/.env` 文件：

```bash
cp backend/.env.example backend/.env
nano backend/.env
```

主要配置项：

```env
# 服务器配置
SERVER_HOST=0.0.0.0
SERVER_PORT=9101
DEBUG=false

# ComfyUI配置
COMFYUI_HOST=comfyui  # Docker网络内部主机名
COMFYUI_PORT=8188
COMFYUI_TIMEOUT=300

# 路径配置
WORKFLOWS_DIR=./workflows
OUTPUT_DIR=./outputs

# 生成参数
DEFAULT_WIDTH=1024
DEFAULT_HEIGHT=1024
DEFAULT_STEPS=20
```

### 手动启动服务

#### GPU 模式

```bash
# 创建必要目录
mkdir -p storage storage-models/{models,hf-hub,torch-hub} \
         storage-user/{input,output,workflows} \
         backend/{outputs,workflows}

# 启动服务
docker-compose up -d --build

# 查看日志
docker-compose logs -f
```

#### CPU 模式

```bash
# 使用 CPU 配置文件
docker-compose -f docker-compose.cpu.yml up -d --build
```

### 目录结构

```
seaglyph/
├── docker-compose.yml          # GPU版本配置
├── docker-compose.cpu.yml      # CPU版本配置
├── backend/
│   ├── Dockerfile             # Backend镜像定义
│   ├── .env                   # 环境变量配置
│   ├── workflows/             # 工作流定义文件
│   └── outputs/               # 后端输出目录
├── ui/
│   └── Dockerfile             # Frontend镜像定义
├── storage/                   # ComfyUI根目录
├── storage-models/
│   ├── models/                # AI模型文件
│   ├── hf-hub/                # HuggingFace缓存
│   └── torch-hub/             # PyTorch模型缓存
└── storage-user/
    ├── input/                 # 输入文件
    ├── output/                # 生成的图像
    └── workflows/             # 用户工作流
```

## 🔧 服务管理

### 查看服务状态

```bash
docker-compose ps
```

### 查看日志

```bash
# 所有服务
docker-compose logs -f

# 特定服务
docker-compose logs -f backend
docker-compose logs -f comfyui
docker-compose logs -f frontend
```

### 重启服务

```bash
# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend
```

### 停止服务

```bash
# 使用脚本（推荐）
./scripts/stop.sh

# 或手动停止
docker-compose down
```

### 完全清理

```bash
# 停止并删除容器、网络
docker-compose down

# 同时删除卷（会删除生成的图像和模型）
docker-compose down -v

# 删除未使用的镜像
docker image prune -f
```

## 🐛 故障排查

### ComfyUI 无法启动

**问题**: ComfyUI 容器启动失败

**解决方案**:
```bash
# 1. 检查GPU驱动
nvidia-smi

# 2. 检查Docker GPU支持
docker run --rm --gpus all nvidia/cuda:12.0-base nvidia-smi

# 3. 使用CPU模式
docker-compose -f docker-compose.cpu.yml up -d
```

### Backend 无法连接 ComfyUI

**问题**: Backend 显示 "ComfyUI connection failed"

**解决方案**:
```bash
# 1. 检查ComfyUI健康状态
curl http://localhost:9200/

# 2. 检查Docker网络
docker network inspect seaglyph-network

# 3. 重启ComfyUI
docker-compose restart comfyui
```

### 内存不足

**问题**: 服务因内存不足被杀死

**解决方案**:
```bash
# 1. 增加Docker内存限制（在docker-compose.yml中）
services:
  comfyui:
    deploy:
      resources:
        limits:
          memory: 16G

# 2. 使用更小的模型
# 3. 减少批处理大小
```

### 端口冲突

**问题**: 端口已被占用

**解决方案**:
```bash
# 1. 查看端口占用
sudo lsof -i :3000
sudo lsof -i :9101
sudo lsof -i :9200

# 2. 修改端口映射（在docker-compose.yml中）
ports:
  - "3001:3000"  # 使用其他端口
```

### 权限问题

**问题**: 无法写入目录

**解决方案**:
```bash
# 修复目录权限
sudo chown -R $USER:$USER storage storage-models storage-user backend/outputs
chmod -R 755 storage storage-models storage-user backend/outputs
```

## 🚀 性能优化

### GPU 优化

1. **使用最新的 CUDA 版本**:
   ```yaml
   image: yanwk/comfyui-boot:cu128-slim  # CUDA 12.8
   ```

2. **启用 xformers**（如果支持）:
   ```yaml
   environment:
     - CLI_ARGS=""  # 移除 --disable-xformers
   ```

3. **调整批处理大小**:
   - 在工作流中增加 `batch_size` 参数
   - 权衡速度和显存使用

### 内存优化

1. **限制服务内存**:
   ```yaml
   deploy:
     resources:
       limits:
         memory: 8G
   ```

2. **启用模型缓存**:
   - 确保 `storage-models` 目录被正确挂载
   - 模型会自动缓存，避免重复下载

### 存储优化

1. **使用 SSD 存储模型**:
   - 将 `storage-models` 目录放在 SSD 上

2. **定期清理输出**:
   ```bash
   # 清理30天前的输出
   find storage-user/output -type f -mtime +30 -delete
   ```

3. **压缩日志**:
   ```yaml
   logging:
     driver: "json-file"
     options:
       max-size: "10m"
       max-file: "3"
   ```

## 📊 监控和维护

### 健康检查

所有服务都配置了健康检查：

```bash
# 检查服务健康状态
docker-compose ps

# 手动检查
curl http://localhost:9101/health
curl http://localhost:9200/
curl http://localhost:3000/
```

### 日志管理

```bash
# 查看最近100行日志
docker-compose logs --tail=100

# 实时跟踪日志
docker-compose logs -f --tail=50

# 按时间过滤日志
docker-compose logs --since 2024-01-01T00:00:00
```

### 备份和恢复

#### 备份模型和数据

```bash
# 备份脚本
tar -czf backup-$(date +%Y%m%d).tar.gz \
    storage-models/models \
    storage-user/workflows \
    backend/.env

# 恢复
tar -xzf backup-20240101.tar.gz
```

## 🔒 安全建议

1. **更改默认密钥**:
   ```env
   SECRET_KEY=your-secure-random-key-here
   ```

2. **限制 CORS 来源**:
   ```env
   CORS_ORIGINS=https://your-domain.com
   ```

3. **使用反向代理**（生产环境）:
   - 配置 Nginx 或 Traefik
   - 启用 HTTPS
   - 添加认证

4. **不要暴露内部端口**:
   - 只暴露必要的端口
   - 使用防火墙规则

## 📝 附录

### 常用命令速查

```bash
# 启动
./scripts/start.sh

# 停止
./scripts/stop.sh

# 查看状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 重启服务
docker-compose restart

# 进入容器
docker-compose exec backend bash
docker-compose exec comfyui bash

# 更新镜像
docker-compose pull
docker-compose up -d --build
```

### 支持的模型类型

- Stable Diffusion 1.5/2.0/XL
- Flux
- Qwen Image
- ControlNet
- LoRA
- 自定义模型

### 相关链接

- [ComfyUI 文档](https://github.com/comfyanonymous/ComfyUI)
- [FastAPI 文档](https://fastapi.tiangolo.com/)
- [Next.js 文档](https://nextjs.org/docs)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

请参阅 LICENSE 文件。
