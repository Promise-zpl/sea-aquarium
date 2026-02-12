// 文生图配置接口 - 基于ComfyUI API
export interface TextToImageConfig {
  apiUrl: string;      // API地址
  apiKey: string;      // API密钥
}

// 文生图生成状态 - 对应ComfyUI API状态
// 新API可能返回的状态：pending, running, completed, failed, cancelled, submitted, unknown
export type TextToImageStatus = 'pending' | 'running' | 'success' | 'failed' | 'cancelled' | 'completed' | 'submitted' | 'unknown';

// 图像格式枚举
export type ImageFormat = 'png' | 'jpeg' | 'webp';

// 文生图生成记录接口 - 支持异步生成
export interface TextToImageGeneration {
  id: string;
  jobId?: string;      // ComfyUI API返回的job_id
  prompt: string;
  negativePrompt?: string;
  workflow: string;    // 使用的工作流
  inputImage?: string; // 输入图像文件名或base64
  denoise?: number;    // 降噪强度
  width?: number;      // 图像宽度
  height?: number;     // 图像高度
  steps?: number;      // 采样步数
  cfgScale?: number;   // CFG Scale
  seed?: number;       // 随机种子
  samplerName?: string; // 采样器名称
  batchSize?: number;  // 批次大小
  outputFormat?: ImageFormat; // 输出格式
  images: string[];    // 生成的图像URL列表
  timestamp: number;   // 生成时间戳
  status: TextToImageStatus;
  progress?: number;   // 进度百分比 0-100
  currentStep?: number; // 当前步数
  totalSteps?: number;  // 总步数
  message?: string;    // 状态消息
  error?: string;
  elapsedTime?: number; // 已用时间(秒)
  estimatedTime?: number; // 预估剩余时间(秒)
}

// 文生图历史记录接口 - MVP版本
export interface TextToImageHistory {
  generations: TextToImageGeneration[]; // 最近10条记录
}

// 生成参数类型 - 对应ComfyUI API
export interface TextToImageGenerationParams {
  prompt: string;
  negativePrompt?: string;
  workflow: string;       // 工作流名称 (必需)
  inputImage?: string;    // 输入图像文件名或base64编码数据
  denoise?: number;       // 降噪强度（图生图），0.0-1.0
  width?: number;         // 图像宽度 (必须是8的倍数)
  height?: number;        // 图像高度 (必须是8的倍数)
  steps?: number;         // 采样步数 (1-100)
  cfgScale?: number;      // CFG Scale (1.0-20.0)
  seed?: number;          // 随机种子，-1为随机
  samplerName?: string;   // 采样器名称，默认euler
  batchSize?: number;     // 批次大小 (1-4)
  outputFormat?: ImageFormat; // 输出格式，默认png
  customParams?: Record<string, any>; // 自定义参数
}

// ComfyUI API请求参数类型
export interface ComfyUIGenerateRequest {
  prompt: string;         // 正向提示词 (必需)
  negative_prompt?: string; // 负向提示词
  workflow: string;       // 工作流名称 (必需)
  input_image?: string;   // 输入图像的文件名或base64编码数据
  start_image?: string;   // 起始帧（图生视频场景）
  end_image?: string;     // 结束帧（图生视频场景）
  denoise?: number;       // 降噪强度（图生图），0.0=完全保留原图，1.0=完全重绘
  width?: number;         // 图像宽度 (64-2048, 8的倍数)
  height?: number;        // 图像高度 (64-2048, 8的倍数)
  steps?: number;         // 采样步数 (1-100)
  cfg_scale?: number;     // CFG Scale (1.0-20.0)
  seed?: number;          // 随机种子，-1为随机
  sampler_name?: string;  // 采样器名称，默认euler
  batch_size?: number;    // 批次大小 (1-4)
  output_format?: ImageFormat; // 输出格式，默认png
  custom_params?: Record<string, any>; // 自定义参数
}

// ComfyUI API生成响应类型
export interface ComfyUIGenerateResponse {
  prompt_id: string;      // 任务ID (新API返回的字段)
  workflow: string;       // 使用的工作流
  status: TextToImageStatus; // 生成状态
  message: string;        // 状态消息
  client_id: string;      // 客户端ID
  metadata?: Record<string, any>; // 生成元数据
  // 向后兼容字段（可选）
  job_id?: string;        // 任务ID (旧API字段，用于向后兼容)
  images?: string[];      // 生成的图像URL列表
  created_at?: string;    // 创建时间
  started_at?: string;    // 开始时间
  completed_at?: string;  // 完成时间
  progress?: number;      // 进度百分比 0-100
  current_step?: number;  // 当前步数
  total_steps?: number;   // 总步数
}

// ComfyUI API任务状态响应类型
export interface ComfyUIJobStatusResponse {
  prompt_id: string;      // 任务ID (新API返回的字段)
  status: string;         // 任务状态 (如 "pending", "running", "completed", "failed")
  completed: boolean;     // 任务是否完成
  message: string;        // 状态消息
  files?: string[];       // 生成的输出文件URL列表 (新API返回的字段)
  error?: string | null;  // 错误信息（如果有）
  elapsed_time?: number | null; // 执行耗时（秒）
  // 向后兼容字段（可选）
  job_id?: string;        // 任务ID (旧API字段，用于向后兼容)
  images?: string[];      // 生成的图像URL (向后兼容，从 files 映射)
  progress?: number;      // 进度百分比 (向后兼容)
  current_step?: number;  // 当前步数 (向后兼容)
  total_steps?: number;   // 总步数 (向后兼容)
  estimated_time?: number | null; // 预估剩余时间(秒) (向后兼容)
  video?: string;         // 文生视频返回的视频URL (向后兼容)
}

// 工作流信息类型
export interface WorkflowInfo {
  name: string;           // 工作流名称
  type: string;           // 工作流类型
  nodes_count: number;    // 节点数量
  input_params: Record<string, any>; // 输入参数定义
  description: string;    // 工作流描述
}

// 图像上传响应类型
export interface ImageUploadResponse {
  success: boolean;
  filename?: string;      // 上传后的文件名
  message?: string;       // 响应消息
  error?: string;         // 错误信息
}

// API响应类型 (保持向后兼容)
export interface TextToImageApiResponse {
  success: boolean;
  data?: {
    images: string[];     // 生成的图像URL列表
    prompt: string;       // 使用的正向提示词
    negativePrompt?: string; // 使用的负向提示词
    timestamp: number;    // 生成时间戳
    metadata?: Record<string, any>; // 生成元数据
  };
  error?: string;         // 错误信息
}

// IndexedDB 数据库名称和版本
export const TEXT_TO_IMAGE_DB_NAME = 'AITextToImageDB';
export const TEXT_TO_IMAGE_DB_VERSION = 1;

// IndexedDB 对象存储名称
export const TEXT_TO_IMAGE_CONFIG_STORE = 'textToImageConfig';
export const TEXT_TO_IMAGE_HISTORY_STORE = 'textToImageHistory';

// 默认配置
export const DEFAULT_TEXT_TO_IMAGE_CONFIG: TextToImageConfig = {
  apiUrl: '',
  apiKey: ''
};

// 默认生成参数
export const DEFAULT_GENERATION_PARAMS: Partial<TextToImageGenerationParams> = {
  workflow: 'default',    // 默认工作流
  width: 1024,            // 默认宽度
  height: 1024,           // 默认高度
  steps: 20,              // 默认步数
  cfgScale: 7.0,          // 默认CFG Scale
  seed: -1,               // 随机种子
  samplerName: 'euler',   // 默认采样器
  batchSize: 1,           // 默认批次大小
  outputFormat: 'png'     // 默认输出格式
};

// 可用的采样器列表
export const AVAILABLE_SAMPLERS = [
  'euler',
  'euler_ancestral',
  'heun',
  'dpm_2',
  'dpm_2_ancestral',
  'lms',
  'dpm_fast',
  'dpm_adaptive',
  'dpmpp_2s_ancestral',
  'dpmpp_sde',
  'dpmpp_2m',
  'ddim',
  'uni_pc'
];

// 常用尺寸预设
export const SIZE_PRESETS = [
  { name: 'Square (512x512)', width: 512, height: 512 },
  { name: 'Portrait (512x768)', width: 512, height: 768 },
  { name: 'Landscape (768x512)', width: 768, height: 512 },
  { name: 'Large (768x768)', width: 768, height: 768 },
  { name: 'Wide (1024x512)', width: 1024, height: 512 },
  { name: 'Tall (512x1024)', width: 512, height: 1024 },
  { name: 'HD (1024x1024)', width: 1024, height: 1024 }
];