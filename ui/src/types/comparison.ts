import { ChatMessage } from './chat'

export interface MultiChatMessage {
  id: string
  userMessage: {
    id: string
    content: string
    timestamp: Date
  }
  aiResponses: Array<{
    id: string
    providerId: string
    model: string
    content: string
    timestamp: Date
    tokens?: number
    rating?: number
    feedback?: string
    isFavorite?: boolean
  }>
  sessionId: string
  createdAt: Date
}

export interface ChatComparisonSession {
  id: string
  title: string
  userId: string
  messages: MultiChatMessage[]
  selectedProviders: string[] // 参与对比的Provider IDs
  createdAt: Date
  updatedAt: Date
}

export interface CreateMultiChatRequest {
  providers: Array<{
    providerId: string
    model: string
    temperature?: number
    max_tokens?: number
  }>
  messages: Array<{
    role: string
    content: string
  }>
  stream?: boolean
  enableComparison?: boolean
}

export interface MultiChatResponse {
  requestId: string
  responses: Array<{
    providerId: string
    content: string
    model: string
    usage?: {
      prompt_tokens: number
      completion_tokens: number
      total_tokens: number
    }
  }>
}
