/**
 * Chat service for handling AI conversations
 */

import { ChatMessage, ChatSession } from '@/types/chat'


export interface StreamingResponse {
  messageId: string
  providerId: string
  providerName: string
  model: string
  modelId?: string  // 新增：模型ID，用于区分同一提供商下的不同模型
  content: string
  isComplete: boolean
}

export class ChatService {
  private static instance: ChatService
  private activeStreams: Map<string, AbortController> = new Map()

  static getInstance(): ChatService {
    if (!ChatService.instance) {
      ChatService.instance = new ChatService()
    }
    return ChatService.instance
  }

  /**
   * Stop a specific streaming session
   */
  stopStreaming(sessionId: string): boolean {
    const controller = this.activeStreams.get(sessionId)
    if (controller) {
      controller.abort()
      this.activeStreams.delete(sessionId)
      return true
    }
    return false
  }

  /**
   * Stop all active streaming sessions
   */
  stopAllStreaming(): void {
    for (const [sessionId, controller] of this.activeStreams) {
      controller.abort()
    }
    this.activeStreams.clear()
  }

  /**
   * Check if a session is currently streaming
   */
  isStreaming(sessionId: string): boolean {
    return this.activeStreams.has(sessionId)
  }

  /**
   * Send a message to a single AI model
   */
  async sendSingleMessage(
    modelId: string,
    message: string | any, // 支持字符串或多模态消息对象
    sessionId?: string,
    modelInfo?: any
  ): Promise<Response> {
    // 如果 message 是对象，说明是多模态格式；否则是字符串
    const userMessage = typeof message === 'string' 
      ? { role: 'user', content: message }
      : message
    
    const requestBody: any = {
      messages: [userMessage],
      stream: true,
      modelIds: [modelId], // 使用新的模型ID格式
    }

    // 获取提供商信息并传递给API
    try {
      const { providerStorage } = await import('@/lib/storage')
      const parsed = await import('@/lib/utils/model-utils').then(m => m.parseModelId(modelId))
      if (parsed) {
        const provider = await providerStorage.getProvider(parsed.providerId)
        if (provider) {
          requestBody.providers = [provider]
        }
      }
    } catch (error) {
      console.warn('Failed to get provider info:', error)
    }

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      throw new Error(`Failed to send message: ${response.statusText}`)
    }

    return response
  }

  /**
   * Send a message to multiple AI models for comparison
   * This will make a single API call with multiple model IDs
   */
  async sendComparisonMessage(
    modelIds: string[],
    message: string | any, // 支持字符串或多模态消息对象
    sessionId?: string
  ): Promise<Response> {
    // 如果 message 是对象，说明是多模态格式；否则是字符串
    const userMessage = typeof message === 'string' 
      ? { role: 'user', content: message }
      : message
    
    const requestBody: any = {
      messages: [userMessage],
      stream: true,
      modelIds: modelIds, // 使用新的模型ID数组格式
    }

    // 获取所有提供商信息并传递给API
    try {
      const { providerStorage } = await import('@/lib/storage')
      const { parseModelId } = await import('@/lib/utils/model-utils')
      const uniqueProviders = new Set<string>()

      for (const modelId of modelIds) {
        const parsed = parseModelId(modelId)
        if (parsed) {
          uniqueProviders.add(parsed.providerId)
        }
      }

      const providers: any[] = []
      for (const providerId of uniqueProviders) {
        const provider = await providerStorage.getProvider(providerId)
        if (provider) {
          providers.push(provider)
        }
      }

      if (providers.length > 0) {
        requestBody.providers = providers
      }
    } catch (error) {
      console.warn('Failed to get provider info:', error)
    }

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      throw new Error(`Failed to send message: ${response.statusText}`)
    }

    return response
  }

  /**
   * Process streaming response from AI
   */
  async processStreamingResponse(
    response: Response,
    onChunk: (chunk: StreamingResponse) => void,
    sessionId: string
  ): Promise<void> {
    // Create AbortController for this session
    const abortController = new AbortController()
    this.activeStreams.set(sessionId, abortController)

    try {
      // Handle single response (both single and comparison modes now use single response)
      if (response instanceof Response) {
        await this.processSingleStream(response, onChunk, abortController)
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        console.log(`Streaming for session ${sessionId} was stopped by user`)
      } else {
        throw error
      }
    } finally {
      this.activeStreams.delete(sessionId)
    }
  }

  /**
   * Process a single streaming response
   */
  private async processSingleStream(
    response: Response,
    onChunk: (chunk: StreamingResponse) => void,
    abortController: AbortController
  ): Promise<void> {
    if (!response.body) {
      throw new Error('Response body is null')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    try {
      while (true) {
        // Check if streaming was aborted
        if (abortController.signal.aborted) {
          throw new DOMException('Streaming aborted', 'AbortError')
        }

        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (abortController.signal.aborted) {
            throw new DOMException('Streaming aborted', 'AbortError')
          }

          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') {
              return
            }

            try {
              const parsed = JSON.parse(data)
              onChunk(parsed)
            } catch (e) {
              console.error('Failed to parse chunk:', data, e)
            }
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }

  /**
   * Generate a session title based on the first message
   */
  generateTitle(firstMessage: string): string {
    const words = firstMessage.split(' ').slice(0, 5)
    return words.join(' ') + (firstMessage.split(' ').length > 5 ? '...' : '')
  }

  /**
   * Create a new chat session
   */
  createSession(
    mode: 'single' | 'comparison',
    providerIds: string | string[],
    firstMessage: string
  ): ChatSession {
    const session: ChatSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: this.generateTitle(firstMessage),
      userId: 'local',
      messages: [],
      mode,
      createdAt: new Date(),
      updatedAt: new Date(),
      selectedModels: [], // 添加空的selectedModels数组以满足接口要求
    }

    if (mode === 'single') {
      session.providerId = providerIds as string
    } else {
      session.providerIds = providerIds as string[]
    }

    return session
  }
}

export const chatService = ChatService.getInstance()
