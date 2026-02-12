import { ChatSession, ChatMessage, MultiChatMessage, ChatComparisonSession, ModelInfo } from '@/types'
import { generateUUID } from '../crypto-polyfill'
// 🟢 核心改变：引入 Server Actions
import { 
  getChats, 
  getChat, 
  createChat, 
  deleteChat, 
  saveMessage, 
  clearAllChats 
} from '@/app/actions/chat'

export class ChatStorage {
  // === 单聊 (Single Chat) 核心方法 ===

  async getChatSessions(): Promise<ChatSession[]> {
    try {
      // 从云端获取所有会话
      const allChats = await getChats()
      // 过滤：只返回模式为 'single' 的单聊会话
      return allChats.filter(session => session.mode === 'single')
    } catch (error) {
      console.warn('Failed to fetch chats from server:', error)
      return []
    }
  }

  async getChatSession(id: string): Promise<ChatSession | null> {
    try {
      return await getChat(id)
    } catch (error) {
      console.warn('Failed to fetch chat from server:', error)
      return null
    }
  }

  // 旧方法的适配器 (为了兼容老代码调用)
  async createChatSession(title: string, providerId: string, model: string): Promise<ChatSession> {
    // 构造一个临时的 ModelInfo 对象
    const tempModel: ModelInfo = { 
      id: `${providerId}::${model}`, 
      name: model, 
      providerId, 
      providerName: providerId,
      displayName: model 
    }
    // 调用云端创建
    const newChat = await createChat(title, 'single', [tempModel])
    if (!newChat) throw new Error('Failed to create chat on server')
    return newChat
  }

  // 新方法的适配器 (支持多模型)
  async createChatSessionWithModels(
    title: string,
    selectedModels: ModelInfo[],
    mode: 'single' | 'comparison' = 'single'
  ): Promise<ChatSession> {
    const newChat = await createChat(title, mode, selectedModels)
    if (!newChat) throw new Error('Failed to create chat on server')
    return newChat
  }

  // 保存会话：在数据库模式下，这个方法其实不需要做什么
  // 因为每次 addMessage 都会自动更新数据库
  async saveChatSession(session: ChatSession): Promise<void> {
    // 留空即可，或者打印日志
    // console.log('Session is managed by Server Actions now')
  }

  async deleteChatSession(id: string): Promise<boolean> {
    return await deleteChat(id)
  }

  // 🟢 核心：发送消息直接存入数据库
  async addMessage(sessionId: string, message: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<ChatMessage> {
    const savedMessage = await saveMessage(sessionId, message)
    if (!savedMessage) throw new Error('Failed to save message to DB')
    return savedMessage
  }

  // === 对比模式 (Comparison Mode) 适配 ===

  async getComparisonSessions(): Promise<ChatComparisonSession[]> {
    try {
      const allChats = await getChats()
      // 筛选出对比会话，并强制转换为旧的 ChatComparisonSession 类型
      // 注意：这里为了前端不崩，message 暂时传空数组，因为数据库的 message 结构变了
      return allChats
        .filter(c => c.mode === 'comparison')
        .map(c => ({
          ...c,
          selectedProviders: c.selectedModels?.map(m => m.providerId) || [],
          messages: [] as MultiChatMessage[] // ⚠️ 暂时返回空消息以跑通流程
        })) as unknown as ChatComparisonSession[]
    } catch (error) {
      return []
    }
  }

  async getComparisonSession(id: string): Promise<ChatComparisonSession | null> {
    // 对比模式的详情暂时简化处理，确保不报错
    const chat = await getChat(id)
    if (!chat || chat.mode !== 'comparison') return null
    
    return {
      ...chat,
      selectedProviders: chat.selectedModels?.map(m => m.providerId) || [],
      messages: [] // 暂时返回空
    } as unknown as ChatComparisonSession
  }

  async createComparisonSession(title: string, selectedProviders: string[]): Promise<ChatComparisonSession> {
    // 构造临时 ModelInfo
    const models = selectedProviders.map(p => ({ 
      id: `${p}::default`, 
      name: 'default', 
      providerId: p, 
      providerName: p,
      displayName: 'Default' 
    }))
    
    const newChat = await createChat(title, 'comparison', models)
    if (!newChat) throw new Error('Failed')
    
    return {
      ...newChat,
      selectedProviders,
      messages: []
    } as unknown as ChatComparisonSession
  }

  async saveComparisonSession(session: ChatComparisonSession): Promise<void> {
    // 数据库模式下不需要手动保存整个 Session
  }

  async deleteComparisonSession(id: string): Promise<boolean> {
    return await deleteChat(id)
  }

  // 对比模式的消息发送：拆分成多条单消息存入数据库
  async addMultiMessage(sessionId: string, userMessage: string, aiResponses: Array<{
    providerId: string
    model: string
    content: string
    tokens?: number
  }>): Promise<MultiChatMessage> {
    // 1. 存用户消息
    await saveMessage(sessionId, { role: 'user', content: userMessage })
    
    // 2. 存 AI 回复
    for (const response of aiResponses) {
      await saveMessage(sessionId, {
        role: 'assistant',
        content: response.content,
        providerId: response.providerId,
        modelId: `${response.providerId}::${response.model}`
      })
    }

    // 返回伪造的对象以更新前端 UI 状态
    return {
      id: generateUUID(),
      sessionId,
      createdAt: new Date(),
      userMessage: { id: generateUUID(), content: userMessage, timestamp: new Date() },
      aiResponses: aiResponses.map(r => ({ ...r, id: generateUUID(), timestamp: new Date() }))
    }
  }

  // === 工具方法 ===

  async searchChatSessions(query: string): Promise<ChatSession[]> {
    // 复用 getChatSessions 获取所有数据，然后在内存中过滤
    // 优点：不用写额外的后端 API
    const sessions = await this.getChatSessions()
    const lowerQuery = query.toLowerCase()

    return sessions.filter(session =>
      session.title.toLowerCase().includes(lowerQuery) ||
      session.messages.some(msg => msg.content.toLowerCase().includes(lowerQuery))
    )
  }

  async searchComparisonSessions(query: string): Promise<ChatComparisonSession[]> {
    // 暂不支持对比模式的深度搜索，返回空以防报错
    return []
  }

  // 评价与收藏 (保持原有逻辑，或者你可以选择也移到 DB)
  async saveEvaluation(evaluation: {
    messageId: string
    rating: number
    feedback?: string
    timestamp: Date
  }): Promise<void> {
    const { settingsStorage } = await import('./settings-storage')
    await settingsStorage.saveEvaluation(evaluation)
  }

  async addToFavorites(messageId: string): Promise<void> {
    const { settingsStorage } = await import('./settings-storage')
    await settingsStorage.addToFavorites(messageId)
  }

  async removeFromFavorites(messageId: string): Promise<void> {
    const { settingsStorage } = await import('./settings-storage')
    await settingsStorage.removeFromFavorites(messageId)
  }

  async getSessionStats(): Promise<any> {
    // 简化版统计
    const sessions = await this.getChatSessions()
    return {
      totalSessions: sessions.length,
      singleSessions: sessions.length,
      comparisonSessions: 0,
      totalMessages: sessions.reduce((acc, s) => acc + s.messages.length, 0),
      byProvider: {},
      byModel: {}
    }
  }
  
  // 搜索接口适配
  async searchSessions(query: string): Promise<ChatSession[]> {
    const sessions = await this.getChatSessions();
    const lowerQuery = query.toLowerCase();
    return sessions.filter(session => 
      session.title.toLowerCase().includes(lowerQuery) ||
      session.messages.some(msg => msg.content.toLowerCase().includes(lowerQuery))
    );
  }

  async getSessionsByModel(modelId: string): Promise<ChatSession[]> {
     const sessions = await this.getChatSessions();
     return sessions.filter(session => 
       session.selectedModels?.some(m => m.id === modelId)
     );
  }

  async clearAllChatData(): Promise<void> {
    await clearAllChats()
  }
  
  // 🔴 移除或注释掉 migrateLegacyData，因为它依赖 IndexedDB，而我们已经把 IndexedDB 引用删了
  /* async migrateLegacyData() { ... } 
  */
}

export const chatStorage = new ChatStorage()
