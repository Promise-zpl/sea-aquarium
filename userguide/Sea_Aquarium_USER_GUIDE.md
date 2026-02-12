# SeaAquarium 用户指南

> **版本**: 1.0.1  
> **最后更新**: 2025-12-15

---

## 目录

- [简介](#简介)
- [系统部署](#系统部署)
  - [环境要求](#环境要求)
  - [部署步骤](#部署步骤)
  - [启动服务](#启动服务)
- [快速开始](#快速开始)
  - [访问平台](#访问平台)
  - [配置 AI Provider](#配置-ai-provider)
  - [开始使用](#开始使用)
- [功能详解](#功能详解)
  - [AI 聊天](#ai-聊天)
  - [文本生图](#文本生图)
  - [图像生图](#图像生图)
  - [文本生视频](#文本生视频)
  - [图像生视频](#图像生视频)
  - [Provider 管理](#provider-管理)
- [高级功能](#高级功能)
- [运维与监控](#运维与监控)
- [常见问题](#常见问题)

---

## 简介

**SeaAquarium** 是一个功能强大的 AI 创作平台，类似于 Google AI Studio。平台支持多种 AI 服务提供商的接入，让您可以在一个统一的界面中体验和对比不同 AI 模型的能力。

![平台主页](1.png)

### 核心特性

| 特性 | 描述 |
|------|------|
| 🤖 **多 Provider 支持** | 接入 OpenAI、Claude、本地模型等多种 AI 服务 |
| 💬 **智能对话** | 支持单 AI 对话和多 AI 实时对比模式 |
| 🎨 **图像生成** | 文本生图 (Text-to-Image) 和图像变换 (Image-to-Image) |
| 🎬 **视频生成** | 文本生视频 (Text-to-Video) 和图像生视频 (Image-to-Video) |
| 💾 **本地存储** | 所有数据安全存储在您的浏览器本地 |
| 🌐 **双语支持** | 完整的中英文界面 |

---

## 系统部署

### 环境要求

#### 硬件要求

- **GPU 支持**: 
  - **Nvidia 方案**: NVIDIA GPU，已安装 nvidia-driver 与 nvidia-container-toolkit
  - **Metax 方案**: MX GPU，已安装对应驱动（含 `/opt/mxdriver/bin/mx-smi`）并映射 `/dev/dri`、`/dev/mxcd`

- **操作系统**: Linux x86_64（已在 Ubuntu 系中验证）

- **软件依赖**:
  - Docker >= 24.x（需启用 Buildx）
  - Docker Compose v2

- **端口要求**:
  - 前端: `3000`
  - ComfyUI 后端: `8188`（对外映射 `9100`）

- **存储空间**: 预留模型与输出目录空间，建议至少 **50GB+**

#### 浏览器要求（客户端）

- Chrome 90+
- Firefox 90+
- Safari 14+
- Edge 90+

### 部署步骤

#### 1. 登录私有 Docker Hub

联系元石 FAE: `support@metastonecorp.com` 获取登录容器云口令，进行登录。

```bash
docker login <registry-url>
```

出现 `Login Succeeded` 日志，即为登录成功，可以继续后续操作。

#### 2. 预部署准备

**创建部署目录**:

```bash
mkdir -p sea-aquarium
cd sea-aquarium
```

**下载对应平台的 docker-compose 文件**:

```bash
# Metax 平台
wget https://gitee.com/metastone-project/sea-aquarium/raw/master/installer/metax/docker-compose.yml

# 或 Nvidia 平台
wget https://gitee.com/metastone-project/sea-aquarium/raw/master/installer/nvidia/docker-compose.yml
```

**目录映射说明**:

在 `docker-compose.yml` 中配置了以下目录映射：

- `storage/`: ComfyUI 根目录（含缓存）
- `storage-models/models`: 模型目录挂载到 `/root/ComfyUI/models`
- `storage-models/hf-hub`: HuggingFace 缓存
- `storage-models/torch-hub`: torch 缓存
- `storage-user/input|output|workflows`: 用户输入、输出、ComfyUI 工作流

**可选配置修改**:

- **端口**: 默认 `9100:8188`（后端 ComfyUI）；`3000:3000`（前端）
- **环境变量**: `PIP_INDEX_URL`、`HF_ENDPOINT` 可按需调整加速源

### 启动服务

#### 1. 启动容器

```bash
# 进入部署目录
cd sea-aquarium/

# 默认拉取 latest 的 image
docker compose up -d

# 查看运行的容器信息
docker compose ps
```

#### 2. 下载模型（首次运行必须）

⚠️ **重要**: 首次运行前，需**手动**下载内置工作流所需的模型。模型文件较大，请提前预估容量和下载所需时间。

```bash
docker exec -it sea-aquarium-comfyui /root/user-scripts/download-models.sh
```

**模型大小参考**:

| 工作流 | 模型大小 |
|--------|---------|
| text2image_basic | 21G |
| img2img_basic | 31G |
| text2video_basic | 38G |
| img2video_首尾帧 | 11G |

#### 3. 验证部署

- 查看容器状态: `docker compose ps`
- 查看日志: `docker compose logs -f frontend` 或 `docker compose logs -f comfyui`
- 等待健康检查状态为 `healthy`

---

## 快速开始

### 访问平台

打开浏览器，访问 SeaAquarium 部署地址（默认 `http://localhost:3000`）。

您将看到平台主页，展示所有可用功能模块。

### 配置 AI Provider

首次使用前，您需要配置至少一个 AI 服务提供商。

#### 1. 进入 Provider 管理页面

点击导航栏的 **「Providers」** 或 **「提供商管理」**。

![Provider 管理页面](2.png)

#### 2. 添加新的 Provider

点击右上角的 **「添加提供商」** 按钮，填写以下信息：

![添加 Provider](3.png)

- **提供商类型**: 选择服务类型（如：通用提供商/聊天模型）
- **提供商名称**: 自定义名称（如 "OpenAI"、"本地模型"）
- **基础URL**: Provider 的 API 端点（如 `https://api.example.com`）
- **API密钥**: 您的 API 认证密钥
- **模型**: 指定可用的模型列表（可选）
- **描述**: 备注说明（可选）

#### 3. 测试连接

填写完成后，点击 **「测试连接」** 验证配置是否正确。

#### 4. 保存配置

测试成功后，点击 **「添加提供商」** 保存配置。

### 开始使用

配置完成后，您可以：

- 进入 **「聊天」** 页面与 AI 对话
- 进入 **「文本生图」** 页面创作图像
- 进入 **「文本生视频」** 页面生成视频

---

## 功能详解

### AI 聊天

聊天功能支持两种模式：**单 AI 对话** 和 **多 AI 对比**。

#### 单 AI 对话模式

![AI 对话界面](5.png)

**操作步骤**:

1. 进入聊天页面
2. 从顶部下拉菜单选择一个 AI 模型
3. 在底部输入框输入您的问题
4. 点击发送或按 `Enter` 键
5. AI 将实时流式返回回答

**功能特性**:

| 功能 | 操作说明 |
|------|---------|
| **附加图片** | 点击输入框旁的图片图标上传图片，支持多模态对话 |
| **多轮对话** | 自动保持上下文，支持连续对话 |
| **评价回答** | 点击消息下方的星级评分 |
| **收藏消息** | 点击消息旁的收藏图标 |
| **查看历史** | 点击左侧边栏查看历史会话 |
| **新建会话** | 点击 **「新建聊天」** 按钮 |
| **停止生成** | 点击 **「停止」** 按钮中断流式响应 |

#### 多 AI 对比模式

![AI 对比模式](4.png)

**操作步骤**:

1. 点击右上角的 **「已选择对比模式」** 开关
2. 在左右两侧分别选择不同的 AI 模型
3. 发送消息后，两个 AI 将并行回答
4. 左右分屏实时对比两个 AI 的回答质量

**对比模式优势**:

- 实时对比不同模型的回答质量
- 评估模型在特定任务上的表现
- 帮助选择最适合您需求的模型

---

### 文本生图

基于文本提示词生成图像（Text-to-Image）。

![文本生图界面](6.png)

#### 基本操作

**步骤**:

1. 进入 **「文本生图」** 页面
2. 配置 API 设置（首次使用）
3. 输入提示词：
   - **正向提示词**: 描述您想要的图像内容
   - **负向提示词**: 描述您不想要的元素
4. 点击 **「生成图像」** 按钮
5. 等待生成完成，查看结果

#### 高级参数

展开 **「高级设置」** 可调整以下参数：

| 参数 | 说明 | 建议值 |
|------|------|--------|
| **宽度** | 图像宽度（像素） | 512-1024 |
| **高度** | 图像高度（像素） | 512-1024 |
| **步数** | 生成迭代次数 | 20-50 |
| **CFG Scale** | 提示词遵循程度 | 7-12 |
| **种子** | 随机种子（-1 为随机） | -1 |

#### 工作流选择

右侧可选择不同的生成工作流，默认使用 `text2img_basic`。

#### 生成历史

- 所有生成记录自动保存在 **「生成的图像」** 区域
- 可查看提示词、参数和生成时间
- 支持下载图像或重新使用参数

---

### 图像生图

基于输入图像和提示词生成新图像（Image-to-Image）。

![图像生图界面](7.png)

#### 操作步骤

1. 进入 **「图像转图像」** 页面
2. **上传参考图像**：
   - 点击上传区域或拖拽图片
   - 支持 JPG、PNG、WebP 格式
3. 输入提示词描述您想要的变换效果
4. 输入负向提示词（可选）
5. 选择工作流（默认 `img2img_basic`）
6. 调整高级参数（可选）
7. 点击 **「转换图像」** 开始处理

#### 应用场景

- **图像风格转换**: 将照片转换为动漫风格、油画风格等
- **局部修改和增强**: 保留主体结构，改变细节
- **图像扩展和补全**: 扩展图像边界或修复缺失部分

#### 生成历史

页面下方显示历史生成记录，包含：

- **Original Image**: 原始上传的图像
- **Transformed Image**: 转换后的图像
- 提示词和参数信息

---

### 文本生视频

基于文本提示词生成视频（Text-to-Video）。

![文本生视频界面](8.png)

#### 操作步骤

1. 进入 **「文本生视频」** 页面
2. 配置 API 连接
3. 输入视频描述提示词（如 "夕阳下的海滩"）
4. 输入负向提示词（可选）
5. 选择工作流（默认 `text2video_basic`）
6. 点击 **「生成中...」** 按钮开始生成
7. 查看实时生成进度
8. 生成完成后预览和下载视频

#### 生成进度

- **当前状态**: 显示生成任务的当前状态
- **进度条**: 实时显示生成进度百分比
- **取消生成**: 可随时取消正在进行的任务

#### 注意事项

- 视频生成通常需要较长时间（几分钟到十几分钟）
- 确保有足够的磁盘空间存储视频文件
- 生成过程中可查看实时进度

---

### 图像生视频

基于输入图像生成动态视频（Image-to-Video）。

![图像生视频界面](9.png)

#### 操作步骤

1. 进入 **「图生视频」** 页面
2. **上传起始帧图像**（必需）
3. **上传结束帧图像**（可选，用于首尾帧生视频）
4. 输入描述提示词（如 "girl dance winter snow"）
5. 输入负向提示词（可选）
6. 选择生成工作流：
   - `img2video_基础`: 单图生视频
   - `img2video_首尾帧`: 首尾帧生视频
7. 点击 **「生成中...」** 开始生成

#### 工作流选项

**单图生视频**:
- 仅上传一张图像
- AI 自动生成动态效果

**首尾帧生视频**:
- 上传首帧和尾帧两张图像
- AI 生成平滑的过渡动画

#### 生成历史

页面下方显示历史视频生成记录，包含进度和状态信息。

---

### Provider 管理

管理和配置 AI 服务提供商。

![Provider 列表](2.png)

#### 添加 Provider

参见 [快速开始 - 配置 AI Provider](#配置-ai-provider) 部分。

#### 管理操作

| 操作 | 说明 |
|------|------|
| **编辑** | 点击 Provider 卡片右上角的 **「...」** 菜单，选择编辑 |
| **删除** | 点击 **「...」** 菜单，选择删除（需确认） |
| **启用/禁用** | 通过右上角的开关控制 Provider 是否可用 |
| **查看模型** | 查看 Provider 支持的模型列表 |

#### 支持的 Provider 类型

- **OpenAI 兼容接口**: OpenAI API、Azure OpenAI
- **Claude API**: Anthropic Claude 系列
- **本地部署模型**: Ollama、LocalAI 等
- **ComfyUI API Server**: 本地或远程 ComfyUI 服务
- **其他兼容 OpenAI 格式的服务**

---

## 高级功能

### 数据管理

所有数据存储在浏览器本地，保护您的隐私：

| 数据类型 | 存储位置 | 说明 |
|---------|---------|------|
| **聊天记录** | IndexedDB | 所有对话历史和消息 |
| **生成历史** | IndexedDB | 图像和视频生成记录 |
| **用户设置** | LocalStorage | 语言偏好、界面配置等 |
| **Provider 配置** | LocalStorage | AI 服务提供商信息 |

### 语言切换

1. 点击页面右上角的语言选择器（国旗图标）
2. 选择 **「中文」** 或 **「English」**
3. 界面立即切换语言

### 键盘快捷键

| 快捷键 | 功能 |
|--------|------|
| `Enter` | 发送消息 |
| `Shift + Enter` | 消息换行 |
| `Esc` | 关闭弹窗/取消操作 |

### 数据清理

如需清除所有本地数据：

1. 打开浏览器设置
2. 找到 **「隐私和安全」** 或 **「站点设置」**
3. 清除 SeaAquarium 站点的所有数据

⚠️ **警告**: 此操作不可恢复，请谨慎操作。

---

## 运维与监控

### 容器状态检查

```bash
# 查看所有容器状态
docker compose ps

# 查看前端日志
docker compose logs -f frontend

# 查看 ComfyUI 后端日志
docker compose logs -f comfyui
```

### GPU 可见性验证

**Nvidia GPU**:

```bash
docker exec -it sea-aquarium-comfyui nvidia-smi
```

**Metax GPU**:

```bash
docker exec -it sea-aquarium-comfyui mx-smi
```

### 健康检查

等待容器健康检查状态变为 `healthy`：

```bash
docker compose ps
# 查看 STATUS 列应显示 "healthy"
```

### 模型目录确认

确认模型已正确加载：

```bash
docker exec -it sea-aquarium-comfyui ls -lh /root/ComfyUI/models
```

### 重启服务

```bash
# 重启所有服务
docker compose restart

# 仅重启特定服务
docker compose restart comfyui
docker compose restart frontend
```

### 停止服务

```bash
# 停止所有服务
docker compose down

# 停止并删除卷（清除所有数据）
docker compose down -v
```

---

## 常见问题

### 部署相关

#### Q1: 镜像拉取/构建缓慢？

**A**: 配置国内镜像源，在 `docker-compose.yml` 中设置环境变量：

```yaml
environment:
  - PIP_INDEX_URL=https://mirrors.aliyun.com/pypi/simple/
  - HF_ENDPOINT=https://hf-mirror.com
```

#### Q2: GPU 未识别？

**A**: 请检查：

1. 宿主机驱动是否正常：`nvidia-smi` 或 `mx-smi`
2. container toolkit 是否已安装
3. 容器内 GPU 是否可见：`docker exec -it sea-aquarium-comfyui nvidia-smi`

#### Q3: 端口冲突？

**A**: 调整 `docker-compose.yml` 中的主机端口映射：

```yaml
ports:
  - "3001:3000"  # 将前端改为 3001 端口
  - "9101:8188"  # 将后端改为 9101 端口
```

#### Q4: 健康检查失败？

**A**: 

1. 查看日志：`docker compose logs comfyui` / `frontend`
2. 确认模型目录挂载正确
3. 确认网络可达性
4. 等待模型加载完成（首次启动可能需要较长时间）

#### Q5: 模型缺失？

**A**: 

1. 确认已执行模型下载脚本
2. 检查 `storage-models/models` 目录
3. 重启 ComfyUI 容器：`docker compose restart comfyui`

#### Q6: HuggingFace 访问失败？

**A**: 

1. 配置镜像站：设置 `HF_ENDPOINT` 环境变量
2. 或配置宿主机网络代理

### 使用相关

#### Q7: 为什么无法连接到 AI 服务？

**A**: 请检查：

1. API 地址是否正确
2. API Key 是否有效
3. 网络是否能访问目标服务
4. 使用「测试连接」功能验证

#### Q8: 生成的图像/视频保存在哪里？

**A**: 

- **浏览器端**: 所有生成内容保存在浏览器的 IndexedDB 中
- **服务器端**: 保存在 `storage-user/output` 目录中

#### Q9: 如何清除所有数据？

**A**: 

- **浏览器数据**: 清除浏览器的站点数据
- **服务器数据**: 删除挂载的目录或执行 `docker compose down -v`

#### Q10: 支持哪些图片格式？

**A**: 支持 JPG、PNG、WebP 格式，建议文件大小不超过 10MB。

#### Q11: 多 AI 对比模式最多支持几个模型？

**A**: 当前版本支持同时对比 **2 个** AI 模型。

#### Q12: 数据会上传到服务器吗？

**A**: 不会。所有聊天记录、生成历史等数据都存储在您的浏览器本地，不会上传到任何服务器。只有与 AI 服务交互时的请求会发送到对应的 API 服务。

#### Q13: 如何备份我的数据？

**A**: 

- **服务器端数据**: 定期备份挂载的目录（`storage-*`）
- **浏览器端数据**: 当前版本暂不支持数据导出功能，该功能计划在后续版本中添加

#### Q14: 视频生成失败或进度卡住？

**A**: 

1. 检查后端日志：`docker compose logs -f comfyui`
2. 确认 GPU 内存充足
3. 尝试减小视频分辨率或帧数
4. 重启 ComfyUI 服务

#### Q15: 如何更新到新版本？

**A**: 

```bash
# 拉取最新镜像
docker compose pull

# 重启服务
docker compose up -d
```

### 性能优化

#### Q16: 如何提高生成速度？

**A**: 

1. 使用更强大的 GPU
2. 减少生成步数
3. 降低图像/视频分辨率
4. 关闭不必要的高级功能

#### Q17: 如何减少显存占用？

**A**: 

1. 降低 batch size
2. 使用较小的模型
3. 减少图像分辨率
4. 启用模型卸载功能（如 ComfyUI 支持）

---

## 版本与配置建议

### 版本管理

建议使用 TAG 管理版本：

```bash
# 拉取特定版本
docker compose pull <tag>

# 在 docker-compose.yml 中指定版本
image: registry/sea-aquarium-frontend:v0.1.0
image: registry/sea-aquarium-comfyui:v0.1.0
```

### 生产环境建议

1. **使用固定版本标签**: 避免使用 `latest`
2. **定期备份数据**: 备份 `storage-*` 目录
3. **监控资源使用**: 监控 GPU、内存、磁盘使用情况
4. **配置日志轮转**: 防止日志文件占用过多磁盘空间
5. **设置访问控制**: 使用反向代理配置认证和 HTTPS

---

## 联系与支持

如遇到问题或有功能建议，请通过以下方式反馈：

- **技术支持**: support@metastonecorp.com
- **项目仓库**: 提交 Issue 到 Gitee/GitHub
- **用户社区**: 加入用户交流群

---

## 附录

### 工作流说明

| 工作流名称 | 功能 | 模型大小 | 推荐配置 |
|-----------|------|---------|---------|
| `text2img_basic` | 基础文本生图 | 21G | GPU 内存 8GB+ |
| `img2img_basic` | 基础图像转换 | 31G | GPU 内存 12GB+ |
| `text2video_basic` | 基础文本生视频 | 38G | GPU 内存 16GB+ |
| `img2video_首尾帧` | 首尾帧生视频 | 11G | GPU 内存 8GB+ |

### 目录结构

```
sea-aquarium/
├── docker-compose.yml          # Docker Compose 配置
├── storage/                    # ComfyUI 根目录
├── storage-models/
│   ├── models/                 # 模型文件
│   ├── hf-hub/                 # HuggingFace 缓存
│   └── torch-hub/              # PyTorch 缓存
└── storage-user/
    ├── input/                  # 用户输入文件
    ├── output/                 # 生成结果
    └── workflows/              # ComfyUI 工作流
```

---

> 💡 **提示**: 本指南会随版本更新而更新，请关注最新版本的文档。

> 📅 **文档版本**: v1.0.1 | **发布日期**: 2025-12-15

