# ComfyUI API Server - API文档

## 概览

ComfyUI API Server 提供RESTful API接口，用于动态加载workflow和执行文生图任务。

**基础URL**: `http://localhost:8000`

## 认证

当前版本不需要认证，未来版本将支持API Key认证。

## 错误处理

API使用标准HTTP状态码：
- `200` - 成功
- `400` - 请求参数错误
- `404` - 资源不存在
- `422` - 验证错误
- `500` - 服务器内部错误
- `503` - 服务不可用

错误响应格式：
```json
{
  "detail": "错误描述"
}
```

## 图像生成 API

### 生成图像

**POST** `/api/generate`

生成图像的主要接口。服务端会根据Workflow模板动态替换提示词、尺寸等参数，并将最终Workflow直接提交给ComfyUI，返回`prompt_id`供后续查询。

#### 请求参数

```json
{
  "prompt": "a beautiful landscape, masterpiece",
  "negative_prompt": "low quality, blurry",
  "workflow": "text2img_basic",
  "width": 512,
  "height": 512,
  "steps": 20,
  "cfg_scale": 7.0,
  "seed": -1,
  "sampler_name": "euler",
  "batch_size": 1,
  "output_format": "png",
  "custom_params": {
    "scheduler": "normal",
    "denoise": 1.0
  }
}
```

| 参数 | 类型 | 必需 | 描述 |
|------|------|------|------|
| prompt | string | ✅ | 正面提示词 (1-2000字符) |
| negative_prompt | string | ❌ | 负面提示词 (0-2000字符，默认为空) |
| workflow | string | ✅ | 工作流名称 |
| input_image | string | ❌ | 输入图像文件名（需先上传到ComfyUI input目录）或base64编码的图像数据 |
| denoise | number | ❌ | 降噪强度 (0.0-1.0)，图生图时使用，0.0=完全保留原图，1.0=完全重绘 |
| width | integer | ❌ | 图像宽度 (64-2048, 必须是8的倍数) |
| height | integer | ❌ | 图像高度 (64-2048, 必须是8的倍数) |
| steps | integer | ❌ | 采样步数 (1-100) |
| cfg_scale | float | ❌ | CFG Scale (1.0-20.0) |
| seed | integer | ❌ | 随机种子 (-1为随机，默认为-1) |
| sampler_name | string | ❌ | 采样器名称 |
| batch_size | integer | ❌ | 批次大小 (1-4) |
| output_format | string | ❌ | 输出格式 (png/jpeg/webp，默认为png) |
| custom_params | object | ❌ | 自定义节点参数，将直接覆盖Workflow节点输入 |

#### 响应示例

```json
{
  "prompt_id": "2432eafa-3821-47e9-ad39-14b2c28aa237",
  "workflow": "text2img_basic",
  "status": "submitted",
  "message": "workflow submitted to ComfyUI",
  "client_id": "14d8750c-5b0b-4e71-bfb0-9eeb061b127b",
  "metadata": {}
}
```

| 字段 | 类型 | 必需 | 描述 |
|------|------|------|------|
| prompt_id | string | ✅ | ComfyUI 的任务ID，用于后续查询状态 |
| workflow | string | ✅ | 使用的工作流名称 |
| status | string | ✅ | 生成状态，默认为 "submitted" |
| message | string | ✅ | 状态消息 |
| client_id | string | ❌ | ComfyUI 客户端ID |
| metadata | object | ❌ | 元数据，用于前端后续处理 |

> 返回的 `prompt_id` 即 ComfyUI 的任务ID，可通过 `GET /api/generate/{prompt_id}` 接口查询任务状态和结果。

### 查询生成状态

**GET** `/api/generate/{prompt_id}`

查询指定 `prompt_id` 的执行状态以及输出文件信息。

#### 路径参数

| 参数 | 类型 | 必需 | 描述 |
|------|------|------|------|
| prompt_id | string | ✅ | 生成任务ID（从生成接口返回） |

#### 响应示例

```json
{
  "prompt_id": "2432eafa-3821-47e9-ad39-14b2c28aa237",
  "status": "completed",
  "completed": true,
  "message": "Generation completed",
  "files": [
    "http://localhost:8000/view?filename=ComfyUI_00001_.png"
  ],
  "error": null,
  "elapsed_time": 12.5
}
```

| 字段 | 类型 | 描述 |
|------|------|------|
| prompt_id | string | 任务ID |
| status | string | 当前状态（如 "pending", "running", "completed", "failed"） |
| completed | boolean | 任务是否完成 |
| message | string | 状态消息 |
| files | string[] | 生成的输出文件URL列表 |
| error | string \| null | 错误信息（如果有） |
| elapsed_time | number \| null | 执行耗时（秒） |

#### 使用示例

```bash
# 查询指定 prompt_id 的状态
curl "http://localhost:8000/api/generate/2432eafa-3821-47e9-ad39-14b2c28aa237"
```

> 也可以通过 ComfyUI 代理接口访问原生接口：`GET /api/comfy/history/{prompt_id}` 或 `GET /api/comfy/queue`

## 文件上传 API

### 上传文件

**POST** `/api/upload_files`

上传图像或视频到ComfyUI input目录，用于图生图/图生视频工作流。

#### 请求参数

- `file`: 图像或视频文件 (multipart/form-data)
  - 图像格式：PNG, JPEG, WEBP 等
  - 视频格式：mp4, mov, avi, mkv, webm 等
- `keep_filename`: 是否保留原文件名 (query参数，可选，默认false)

#### 响应示例

```json
{
  "filename": "abc123.png",
  "message": "File uploaded successfully"
}
```

#### 使用示例

```bash
# 上传图像文件
curl -X POST "http://localhost:8000/api/upload_files?keep_filename=false" \
  -F "file=@image.png"

# 上传并保留原文件名
curl -X POST "http://localhost:8000/api/upload_files?keep_filename=true" \
  -F "file=@my_image.png"
```

> 上传后的文件名可以在生成请求的 `input_image` 参数中使用。

## Workflow管理 API

### 获取工作流列表

**GET** `/api/workflows`

获取所有可用的工作流列表。

#### 响应示例

```json
{
  "workflows": [
    {
      "name": "text2img_basic",
      "type": "text2img", 
      "nodes_count": 7,
      "input_params": {
        "prompt": {
          "type": "string",
          "description": "正面提示词",
          "default": ""
        },
        "steps": {
          "type": "integer",
          "description": "采样步数",
          "default": 20,
          "min": 1,
          "max": 100
        }
      },
      "description": "A text2img workflow with 7 nodes"
    }
  ],
  "total": 1
}
```

| 字段 | 类型 | 描述 |
|------|------|------|
| workflows | array | 工作流信息列表 |
| total | integer | 工作流总数量 |

### 获取工作流详情

**GET** `/api/workflows/{workflow_name}`

获取指定工作流的详细信息，包括节点结构和参数。

#### 响应示例

```json
{
  "name": "text2img_basic",
  "type": "text2img",
  "description": "A text2img workflow with 7 nodes",
  "nodes_count": 7,
  "input_params": {
    "prompt": {
      "type": "string",
      "description": "正面提示词",
      "default": ""
    },
    "steps": {
      "type": "integer", 
      "description": "采样步数",
      "default": 20,
      "min": 1,
      "max": 100
    }
  },
  "nodes": [...],
  "raw_data": {...}
}
```

### 上传工作流

**POST** `/api/workflows/upload`

上传新的工作流JSON数据。

#### 请求参数

```json
{
  "name": "my_workflow",
  "workflow_data": {...},
  "description": "我的自定义工作流",
  "overwrite": false
}
```

| 参数 | 类型 | 必需 | 描述 |
|------|------|------|------|
| name | string | ✅ | 工作流名称 (1-100字符) |
| workflow_data | object | ✅ | 工作流JSON数据 |
| description | string | ❌ | 工作流描述 |
| overwrite | boolean | ❌ | 是否覆盖已存在的工作流（默认false） |

#### 响应示例

```json
{
  "message": "工作流上传成功",
  "name": "my_workflow",
  "file_path": "/app/workflows/my_workflow.json",
  "nodes_count": 10
}
```

### 上传工作流文件

**POST** `/api/workflows/upload_file`

通过文件上传工作流。

#### 请求参数

- `file`: 工作流JSON文件 (multipart/form-data，必需)
- `name`: 工作流名称 (query参数，可选，默认使用文件名)
- `overwrite`: 是否覆盖已存在的工作流 (query参数，可选，默认false)

### 删除工作流

**DELETE** `/api/workflows/{workflow_name}`

删除指定的工作流。

### 重新加载工作流

**POST** `/api/workflows/{workflow_name}/reload`

重新加载指定的工作流文件。

### 预览工作流结构

**GET** `/api/workflows/{workflow_name}/preview`

预览工作流的结构信息，用于调试和可视化。

#### 响应示例

```json
{
  "name": "text2img_basic",
  "type": "text2img",
  "stats": {
    "total_nodes": 7,
    "total_connections": 6,
    "node_types": {
      "CheckpointLoaderSimple": 1,
      "CLIPTextEncode": 2,
      "KSampler": 1
    }
  },
  "nodes": [...],
  "connections": [...],
  "input_params": {...}
}
```

## ComfyUI代理 API

### 透传ComfyUI接口

**ANY** `/api/comfy/{path}`

将请求直接转发到后端 ComfyUI，例如：

| 代理路径 | 等价的 ComfyUI 接口 |
|----------|----------------------|
| `/api/comfy/queue` | `GET http://{comfy}/queue` |
| `/api/comfy/history/{prompt_id}` | `GET http://{comfy}/history/{prompt_id}` |
| `/api/comfy/prompt` | `POST http://{comfy}/prompt` |

请求/响应 headers 会自动过滤掉 hop-by-hop 字段，body 将原样透传。若 ComfyUI 不可用会返回 `503` 或 `502`。

### 推荐流程

1. 调用 `POST /api/generate` 获得 `prompt_id`
2. 轮询 `GET /api/generate/{prompt_id}` 查询任务状态
3. 当 `completed` 为 `true` 时，从 `files` 字段获取生成的图像URL列表
4. 或使用 ComfyUI 代理接口：`GET /api/comfy/queue` 或 `GET /api/comfy/history/{prompt_id}`

> **注意**：推荐使用 `GET /api/generate/{prompt_id}` 接口查询状态，该接口返回格式更统一，包含 `files` 字段直接提供文件URL。

## 系统状态 API

### 健康检查

**GET** `/health`

检查服务器和ComfyUI的连接状态。

#### 响应示例

```json
{
  "status": "healthy",
  "comfyui_connected": true,
  "workflows_loaded": 5
}
```

### 服务信息

**GET** `/`

获取服务基本信息。

#### 响应示例

```json
{
  "message": "ComfyUI API Server",
  "version": "1.0.0",
  "docs_url": "/docs",
  "status": "running"
}
```

## 工作流类型

- `text2img` - 文生图
- `img2img` - 图生图
- `controlnet` - ControlNet
- `upscale` - 图像放大
- `custom` - 自定义工作流

## 使用示例

### 基础文生图

```bash
curl -X POST "http://localhost:8000/api/generate" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "a beautiful sunset over mountains",
    "workflow": "text2img_basic",
    "width": 768,
    "height": 512,
    "steps": 25
  }'
```

### 查询生成状态

```bash
# 使用新的状态查询接口
curl "http://localhost:8000/api/generate/2432eafa-3821-47e9-ad39-14b2c28aa237"

# 或使用ComfyUI代理接口
curl "http://localhost:8000/api/comfy/history/2432eafa-3821-47e9-ad39-14b2c28aa237"
```

### 上传工作流

```bash
curl -X POST "http://localhost:8000/api/workflows/upload_file" \
  -F "file=@my_workflow.json" \
  -F "name=my_custom_workflow"
```

## WebHooks (计划功能)

未来版本将支持WebHook，在任务完成时自动通知指定URL。

## 限流和配额 (计划功能)

未来版本将支持API限流和用户配额管理。
