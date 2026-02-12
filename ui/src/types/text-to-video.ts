export interface TextToVideoConfig {
  apiUrl: string
  apiKey: string
}

export interface TextToVideoGenerationParams {
  apiUrl: string
  apiKey: string
  prompt: string
  negativePrompt?: string
  workflow: string
  width: number
  height: number
  steps: number
  cfgScale: number
  seed: number
  samplerName: string
  batchSize: number
  outputFormat: string
}

export interface TextToVideoGeneration {
  id: string
  dbGenerationId?: string
  jobId?: string      // API返回的job_id
  prompt: string
  negativePrompt?: string
  resultVideo: string
  thumbnailUrl?: string
  timestamp: number
  status: TextToVideoStatus
  progress?: number   // 进度百分比 0-100
  currentStep?: number // 当前步数
  totalSteps?: number  // 总步数
  message?: string    // 状态消息
  error?: string
  elapsedTime?: number // 已用时间(秒)
  estimatedTime?: number // 预估剩余时间(秒)
  metadata?: {
    workflow?: string
    width?: number
    height?: number
    steps?: number
    cfgScale?: number
    seed?: number
    samplerName?: string
    batchSize?: number
    outputFormat?: string
  }
}

export type TextToVideoStatus =
  | 'pending'
  | 'generating'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'success'

export interface TextToVideoStorage {
  // Config operations
  getConfig(): Promise<TextToVideoConfig>
  saveConfig(config: TextToVideoConfig): Promise<void>

  // Generation operations
  saveGeneration(generation: TextToVideoGeneration): Promise<void>
  getGeneration(id: string): Promise<TextToVideoGeneration | null>
  deleteGeneration(id: string): Promise<void>
  getRecentGenerations(limit?: number): Promise<TextToVideoGeneration[]>
  searchGenerations(query: string): Promise<TextToVideoGeneration[]>
  clearAllGenerations(): Promise<void>
  getGenerationCount(): Promise<number>
}
