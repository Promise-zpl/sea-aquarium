export interface ChatSettings {
  temperature?: number
  max_tokens?: number
  top_p?: number
  frequency_penalty?: number
  presence_penalty?: number
}

import { ModelInfo } from './provider'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  providerId: string
  providerName?: string        // 新增：提供商名称
  model: string
  modelId: string              // 新增：统一模型ID
  modelInfo?: ModelInfo        // 新增：模型详细信息
  tokens?: number
  rating?: number // 1-5 stars
  feedback?: string
  isFavorite?: boolean
  settings?: ChatSettings      // 新增：消息生成时的设置
  images?: string[]            // 新增：图片URL数组
  aiResponses?: Array<{        // 新增：对比模式下的AI响应
    id: string
    providerId: string
    providerName?: string
    model: string
    modelId?: string
    modelInfo?: ModelInfo
    content: string
    timestamp: Date
    tokens?: number
    rating?: number
    feedback?: string
    isFavorite?: boolean
    isStreaming?: boolean
    streamingText?: string
  }>
  userMessage?: string | {     // 新增：对比模式下的用户消息内容
    id?: string
    content: string
    timestamp?: Date
    images?: string[]
  }
}

export interface ChatSession {
  id: string
  title: string
  userId: string
  messages: ChatMessage[]
  mode: 'single' | 'comparison' // 对话模式
  createdAt: Date
  updatedAt: Date
  providerId?: string // 单AI模式下使用的provider (保持向后兼容)
  providerIds?: string[] // 多AI对比模式下使用的providers (保持向后兼容)
  selectedModels: ModelInfo[] // 新增：选择的模型列表
  settings?: ChatSettings      // 新增：会话级别的设置
}

export interface ChatCreateRequest {
  // 新的基于模型的接口
  modelIds: string[]                      // 选择的模型ID列表
  models?: ModelInfo[]                    // 模型详细信息

  // 保持向后兼容
  providerId?: string
  model?: string
  provider?: {
    id: string
    name: string
    baseUrl: string
    apiKey: string
    models: string[]
  }

  messages: Array<{
    role: string
    content: string
  }>
  stream?: boolean
  settings?: ChatSettings                // 新增：聊天设置
  temperature?: number                    // 保持向后兼容
  max_tokens?: number                     // 保持向后兼容
}

export interface ChatResponse {
  id: string
  content: string
  role: string
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}
