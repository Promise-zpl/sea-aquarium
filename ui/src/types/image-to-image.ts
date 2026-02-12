// 图生图配置接口
export interface ImageToImageConfig {
  apiUrl: string;      // API地址
  apiKey: string;      // API密钥
}

// 图生图生成状态 - 与 text-to-image 保持一致
export type ImageToImageStatus = 'pending' | 'running' | 'success' | 'failed' | 'cancelled';

// 图生图生成记录接口
export interface ImageToImageGeneration {
  id: string;
  jobId?: string;      // 任务ID
  prompt: string;
  negativePrompt?: string;
  sourceImage: string; // 原始图片 base64
  resultImage: string; // 生成结果图片 base64
  timestamp: number;   // 生成时间戳
  status: ImageToImageStatus;
  progress?: number;   // 进度百分比 0-100
  currentStep?: number; // 当前步数
  totalSteps?: number;  // 总步数
  message?: string;    // 状态消息
  error?: string;
}

// 图生图历史记录接口
export interface ImageToImageHistory {
  generations: ImageToImageGeneration[]; // 最近10条记录
}

// 生成参数类型
export interface ImageToImageGenerationParams {
  prompt: string;
  negativePrompt?: string;
  sourceImage: string;  // 原始图片 base64
  apiUrl: string;
  apiKey: string;
}

// API请求参数类型
export interface ImageToImageApiRequest {
  apiUrl: string;     // 用户设置的API地址
  apiKey: string;     // 用户设置的API Key
  prompt: string;     // 正向提示词
  negativePrompt?: string; // 负面提示词
  sourceImage: string; // 原始图片 base64
}

// API响应类型
export interface ImageToImageApiResponse {
  success: boolean;
  data?: {
    image: string;      // 生成结果图片 base64
    prompt: string;     // 使用的正向提示词
    negativePrompt?: string; // 使用的负向提示词
    timestamp: number   // 生成时间戳
  };
  error?: string;      // 错误信息
}

// 图片上传类型
export interface ImageUploadData {
  file: File;
  preview: string;     // 预览图片URL
  base64: string;      // base64编码（用于预览和存储）
  filename?: string;   // 上传后的文件名
  path?: string;       // 上传后的文件路径（用于生成请求的 input_image）
  minioUrl?: string;
}

// IndexedDB 数据库名称和版本
export const IMAGE_TO_IMAGE_DB_NAME = 'AIImageToImageDB';
export const IMAGE_TO_IMAGE_DB_VERSION = 1;

// IndexedDB 对象存储名称
export const IMAGE_TO_IMAGE_CONFIG_STORE = 'imageToImageConfig';
export const IMAGE_TO_IMAGE_HISTORY_STORE = 'imageToImageHistory';

// 默认配置
export const DEFAULT_IMAGE_TO_IMAGE_CONFIG: ImageToImageConfig = {
  apiUrl: '',
  apiKey: ''
};