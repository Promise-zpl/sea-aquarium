export type AssetType = 
  | 'TEXT_TO_IMAGE' 
  | 'IMAGE_TO_IMAGE' 
  | 'TEXT_TO_VIDEO'  // 新增
  | 'IMAGE_TO_VIDEO'; // 新增

export type MediaType = 'IMAGE' | 'VIDEO';

export interface Asset {
  id: string;
  userId: string;
  teamId?: string;
  
  // --- 核心展示信息 ---
  url: string;           
  thumbnailUrl?: string; // 视频封面图
  width: number;         
  height: number;
  mediaType: MediaType;
  type: AssetType;       
  
  // --- 视频专用 ---
  duration?: string;     // 例如 "00:05"
  
  // --- 状态与时间 ---
  createdAt: string;     // ISO Date String
  isFavorite: boolean;
  
  // --- 核心配方 ---
  params: {
    prompt: string;
    negativePrompt?: string;
    model?: string;
    provider?: string;
    workflow?: string;
    seed?: number;
    steps?: number;
    cfg?: number;
    cfg_scale?: number;
    // 图生图/视频专用
    sourceImageUrl?: string;
    denoisingStrength?: number;
  };
}
