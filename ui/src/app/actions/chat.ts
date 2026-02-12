'use server'

import { auth } from '@/auth' // 引用你的鉴权配置
import { prisma } from '@/lib/prisma' // 确保你有这个文件导出 prisma 实例
import type { Prisma } from '@prisma/client'
import { ChatSession, ChatMessage, ModelInfo } from '@/types'
import { revalidatePath } from 'next/cache'

// 辅助函数：将数据库的 Chat 对象转换为前端需要的 ChatSession 格式
function mapChatToSession(chat: any): ChatSession {
  // 解析存储在 JSON 字段里的配置
  const config = (chat.sessionConfig as any) || {}
  
  return {
    id: chat.id,
    title: chat.title,
    mode: (chat.mode as 'single' | 'comparison') || 'single',
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
    userId: chat.userId, // 这一行是数据隔离的证明
    
    // 从 config 中恢复模型配置
    selectedModels: config.selectedModels || [],
    
    // 转换消息列表
    messages: chat.messages?.map((msg: any) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      images: msg.images || [], // 恢复图片数组
      timestamp: msg.createdAt,
      
      // 恢复元数据
      ...(msg.metadata as any || {}),
      // 确保 modelId 存在（如果是 assistant 回复）
      modelId: msg.modelId || (msg.metadata?.modelId),
      providerId: msg.providerId || (msg.metadata?.providerId),
    })) || []
  }
}

/**
 * 获取当前用户的所有会话列表
 */
export async function getChats(): Promise<ChatSession[]> {
  const session = await auth()
  if (!session?.user?.id) return []

  try {
    const chats = await prisma.chat.findMany({
      where: {
        userId: session.user.id // 🔒 核心：只查当前用户的数据
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' } // 按时间顺序加载消息
        }
      },
      orderBy: {
        updatedAt: 'desc' // 最近的会话排前面
      }
    })

    return chats.map(mapChatToSession)
  } catch (error) {
    console.error('Failed to fetch chats:', error)
    return []
  }
}

/**
 * 获取单个会话详情
 */
export async function getChat(chatId: string): Promise<ChatSession | null> {
  const session = await auth()
  if (!session?.user?.id) return null

  try {
    const chat = await prisma.chat.findUnique({
      where: {
        id: chatId,
        userId: session.user.id // 🔒 安全检查：防止访问别人的会话
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    })

    if (!chat) return null
    return mapChatToSession(chat)
  } catch (error) {
    console.error('Failed to fetch chat:', error)
    return null
  }
}

/**
 * 创建新会话
 */
export async function createChat(
  title: string, 
  mode: 'single' | 'comparison', 
  selectedModels: ModelInfo[]
): Promise<ChatSession | null> {
  const session = await auth()
  if (!session?.user?.id) throw new Error('Unauthorized')

  try {
    const newChat = await prisma.chat.create({
      data: {
        title,
        userId: session.user.id, // 🔒 绑定到当前用户
        mode,
        sessionConfig: JSON.parse(
          JSON.stringify({
            selectedModels // 把模型配置存进 JSON 字段
          })
        ) as Prisma.InputJsonValue
      },
      include: {
        messages: true
      }
    })

    revalidatePath('/chat') // 通知 Next.js 刷新页面缓存
    return mapChatToSession(newChat)
  } catch (error) {
    console.error('Failed to create chat:', error)
    return null
  }
}

/**
 * 删除会话
 */
export async function deleteChat(chatId: string): Promise<boolean> {
  const session = await auth()
  if (!session?.user?.id) return false

  try {
    await prisma.chat.delete({
      where: {
        id: chatId,
        userId: session.user.id // 🔒 只能删自己的
      }
    })
    
    revalidatePath('/chat')
    return true
  } catch (error) {
    console.error('Failed to delete chat:', error)
    return false
  }
}

/**
 * 保存消息 (User 或 Assistant)
 */
export async function saveMessage(
  chatId: string, 
  message: Partial<ChatMessage>
): Promise<ChatMessage | null> {
  const session = await auth()
  if (!session?.user?.id) throw new Error('Unauthorized')

  try {
    // 1. 先确认会话存在且属于该用户
    const chat = await prisma.chat.findUnique({
      where: { id: chatId, userId: session.user.id }
    })
    if (!chat) throw new Error('Chat not found or access denied')

    // 2. 准备存入数据库的数据
    // 提取 metadata 避免 Prisma 报错
    const { id, timestamp, role, content, images, modelId, providerId, ...restMetadata } = message

    const savedMessage = await prisma.message.create({
      data: {
        chatId,
        role: role || 'user',
        content: content || '',
        images: images || [], // 存入数组
        
        // 关键字段提取存储
        modelId: modelId,
        providerId: providerId,

        // 其余零碎字段存入 JSON
        metadata: JSON.parse(
          JSON.stringify({
            ...restMetadata,
            // 如果有一些前端特有的字段，可以在这里补全
          })
        ) as Prisma.InputJsonValue
      }
    })

    // 3. 更新会话的 updatedAt 时间
    await prisma.chat.update({
      where: { id: chatId },
      data: { updatedAt: new Date() }
    })

    // 4. 返回前端需要的格式
    return {
      id: savedMessage.id,
      role: savedMessage.role as any,
      content: savedMessage.content,
      images: savedMessage.images,
      timestamp: savedMessage.createdAt,
      modelId: savedMessage.modelId || undefined,
      providerId: savedMessage.providerId || undefined,
      ...(savedMessage.metadata as any || {})
    }
  } catch (error) {
    console.error('Failed to save message:', error)
    return null
  }
}

/**
 * 清空当前用户的所有会话
 */
export async function clearAllChats(): Promise<boolean> {
  const session = await auth()
  if (!session?.user?.id) return false

  try {
    await prisma.chat.deleteMany({
      where: {
        userId: session.user.id // 🔒 只清空自己的
      }
    })
    revalidatePath('/chat')
    return true
  } catch (error) {
    console.error('Failed to clear chats:', error)
    return false
  }
}
