// 图生视频配置接口
export interface ImageToVideoConfig {
  apiUrl: string;      // API地址
  apiKey: string;      // API密钥
}

// 图生视频生成状态
export type ImageToVideoStatus = 'pending' | 'generating' | 'running' | 'completed' | 'failed' | 'cancelled' | 'success';

// 图生视频生成记录接口
export interface ImageToVideoGeneration {
  id: string;
  dbGenerationId?: string;
  jobId?: string;      // 任务ID
  prompt?: string;     // 可选的正向提示词
  negativePrompt?: string; // 可选的负面提示词
  startFrame: string;  // 首帧图片 base64
  endFrame: string;   // 尾帧图片 base64
  resultVideo: string; // 生成结果视频URL
  thumbnailUrl?: string;
  timestamp: number;   // 生成时间戳
  status: ImageToVideoStatus;
  progress?: number;   // 进度百分比 0-100
  currentStep?: number; // 当前步数
  totalSteps?: number;  // 总步数
  message?: string;    // 状态消息
  error?: string;
  elapsedTime?: number; // 已用时间(秒)
  estimatedTime?: number; // 预估剩余时间(秒)
  metadata?: {
    workflow?: string;
    width?: number;
    height?: number;
    steps?: number;
    cfgScale?: number;
    seed?: number;
    samplerName?: string;
    batchSize?: number;
    outputFormat?: string;
  }
}

// 图生视频历史记录接口
export interface ImageToVideoHistory {
  generations: ImageToVideoGeneration[]; // 最近10条记录
}

// 生成参数类型
export interface ImageToVideoGenerationParams {
  prompt?: string;
  negativePrompt?: string;
  startImage: string;  // 首帧图片文件名
  endImage: string;    // 尾帧图片文件名
  apiUrl: string;
  apiKey: string;
  workflow: string;
  width?: number;
  height?: number;
  steps?: number;
  cfgScale?: number;
  seed?: number;
  samplerName?: string;
  batchSize?: number;
  outputFormat?: string;
}

// 图片上传类型（支持两张图片）
export interface ImageUploadData {
  file: File;
  preview: string;     // 预览图片URL
  base64: string;      // base64编码（用于预览和存储）
  filename?: string;   // 上传后的文件名
  path?: string;       // 上传后的文件路径（用于生成请求的 input_image）
}

// IndexedDB 数据库名称和版本
export const IMAGE_TO_VIDEO_DB_NAME = 'AIImageToVideoDB';
export const IMAGE_TO_VIDEO_DB_VERSION = 1;

// IndexedDB 对象存储名称
export const IMAGE_TO_VIDEO_CONFIG_STORE = 'imageToVideoConfig';
export const IMAGE_TO_VIDEO_HISTORY_STORE = 'imageToVideoHistory';

// 默认配置
export const DEFAULT_IMAGE_TO_VIDEO_CONFIG: ImageToVideoConfig = {
  apiUrl: '',
  apiKey: ''
};
