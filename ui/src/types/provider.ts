export interface Provider {
  id: string
  name: string
  baseUrl: string
  apiKey: string
  models: string[]
  enabled: boolean
  description?: string
  createdAt: number
  updatedAt: number
}

export enum ModelCapability {
  TEXT_GENERATION = 'text_generation',
  CODE_GENERATION = 'code_generation',
  ANALYSIS = 'analysis',
  MULTILINGUAL = 'multilingual',
  VISION = 'vision'
}

export interface Model {
  id: string                    // 格式: "providerId::modelName"
  name: string                  // 模型标识名 (如 "gpt-4")
  displayName: string           // 显示名称 (如 "GPT-4")
  providerId: string            // 所属提供商ID
  providerName: string          // 提供商名称
  maxTokens?: number            // 最大token数
  isAvailable: boolean          // 是否可用
  description?: string          // 模型描述
  capabilities?: ModelCapability[] // 模型能力标签
  contextWindow?: number        // 上下文窗口大小
  pricing?: {
    input: number               // 每1k tokens输入价格
    output: number              // 每1k tokens输出价格
  }
  lastUsed?: Date              // 最后使用时间
  usageCount?: number           // 使用次数
}

export interface ModelInfo {
  id: string
  name: string
  displayName: string
  providerName: string
  providerId: string
  capabilities?: string[]
  contextWindow?: number
  description?: string
  lastUsed?: Date
  usageCount?: number
}

export interface ModelSelection {
  modelId: string
  isSelected: boolean
  isAvailable: boolean
  reason?: string               // 不可用的原因
}

export interface CreateProviderRequest {
  name: string
  baseUrl: string
  apiKey: string
  models?: string[]
  enabled?: boolean
  description?: string
}

export interface UpdateProviderRequest {
  name?: string
  baseUrl?: string
  apiKey?: string
  models?: string[]
  enabled?: boolean
  description?: string
}