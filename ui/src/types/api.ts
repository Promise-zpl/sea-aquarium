export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: {
    message: string
    code?: string
    details?: any
  }
}

export interface CreateChatRequest {
  // Legacy fields (deprecated, kept for backward compatibility)
  providerId?: string // Optional when provider info is passed directly
  model?: string // Optional when provider info is passed directly

  // New model selection fields
  modelIds?: string[] // Array of model IDs in format "providerId::modelName"

  // Common fields
  messages: Array<{
    role: 'user' | 'assistant' | 'system'
    content: string
  }>
  temperature?: number
  max_tokens?: number
  stream?: boolean

  // Provider information passed from client (new format)
  providers?: Array<{
    id: string
    name: string
    baseUrl: string
    apiKey: string
    models: string[] // Array of model names
    enabled?: boolean
  }>

  // Legacy provider information (kept for backward compatibility)
  provider?: {
    id: string
    name: string
    baseUrl: string
    apiKey: string
    models: Array<{
      id: string
      name: string
      description?: string
    }>
  }
}

export interface StreamChunk {
  id?: string
  object?: string
  created?: number
  model?: string
  choices?: Array<{
    index: number
    delta?: {
      content?: string
      role?: string
    }
    finish_reason?: string
  }>
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
  providerId?: string
  error?: string
}

export interface PaginationParams {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}