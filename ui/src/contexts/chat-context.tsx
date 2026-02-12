'use client'

import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react'
import { chatService } from '@/lib/services/chat-service'
import { ChatMessage, ChatSession } from '@/types/chat'
import { chatStorage } from '@/lib/storage/chat-storage'
import { ModelInfo } from '@/types'

interface ChatState {
  sessions: ChatSession[]
  currentSessionId: string | null
  isLoading: boolean
  error: string | null
  streamingMessages: Map<string, ChatMessage> // uniqueKey -> message
}

type ChatAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'CLEAR_ERROR'; payload?: void }
  | { type: 'SET_SESSIONS'; payload: ChatSession[] }
  | { type: 'ADD_SESSION'; payload: ChatSession }
  | { type: 'SET_CURRENT_SESSION'; payload: string | null }
  | { type: 'ADD_MESSAGE'; payload: { sessionId: string; message: ChatMessage } }
  | { type: 'UPDATE_STREAMING_MESSAGE'; payload: { messageId: string; providerId: string; content: string; isComplete?: boolean; providerName?: string; model?: string; modelId?: string } }
  | { type: 'COMPLETE_STREAMING_MESSAGE'; payload: { sessionId: string; messageId: string; message: ChatMessage } }
  | { type: 'UPDATE_SESSION_TITLE'; payload: { sessionId: string; title: string } }
  | { type: 'DELETE_SESSION'; payload: string }
  | { type: 'CLEAR_STREAMING_MESSAGES' }
  | { type: 'SAVE_SESSION'; payload: ChatSession }

const initialState: ChatState = {
  sessions: [],
  currentSessionId: null,
  isLoading: false,
  error: null,
  streamingMessages: new Map(),
}

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }

    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false }

    case 'CLEAR_ERROR':
      return { ...state, error: null }

    case 'SET_SESSIONS':
      return { ...state, sessions: action.payload }

    case 'ADD_SESSION':
      return {
        ...state,
        sessions: [action.payload, ...state.sessions],
        currentSessionId: action.payload.id,
      }

    case 'SET_CURRENT_SESSION':
      return { ...state, currentSessionId: action.payload }

    case 'ADD_MESSAGE':
      const sessionExists = state.sessions.some(s => s.id === action.payload.sessionId)
      if (!sessionExists) {
        // If session doesn't exist, create it with the message
        return {
          ...state,
          sessions: [
            {
              id: action.payload.sessionId,
              title: action.payload.message.content.slice(0, 50) + (action.payload.message.content.length > 50 ? '...' : ''),
              messages: [action.payload.message],
              createdAt: new Date(),
              updatedAt: new Date(),
              mode: 'single',
              selectedModels: action.payload.message.modelInfo ? [action.payload.message.modelInfo] : [],
            } as ChatSession,
            ...state.sessions,
          ],
        }
      }
      return {
        ...state,
        sessions: state.sessions.map(session =>
          session.id === action.payload.sessionId
            ? {
                ...session,
                messages: [...session.messages, action.payload.message],
                updatedAt: new Date(),
              }
            : session
        ) as ChatSession[],
      }

    case 'UPDATE_STREAMING_MESSAGE':
      const { messageId, providerId, content, isComplete, providerName, model, modelId } = action.payload
      
      // Create unique key using modelId if available, fallback to providerId
      const modelKey = modelId || `${providerId}::${model}`
      const uniqueKey = `${messageId}-${modelKey}`
      
      const existingMessage = state.streamingMessages.get(uniqueKey)

      // For streaming, accumulate content since API sends incremental chunks
      // Use original timestamp for first message to maintain order
      const updatedMessage = {
        id: uniqueKey, // Use unique key as the message ID for React
        role: 'assistant' as const,
        content: existingMessage ? existingMessage.content + content : content, // Accumulate content
        timestamp: existingMessage?.timestamp || new Date(), // Keep original timestamp or create new Date
        isStreaming: !isComplete,
        providerId: providerId,
        providerName: providerName || existingMessage?.providerName || '',
        model: model || existingMessage?.model || '',
        modelId: modelId || `${providerId}::${model}`, // Use provided modelId or construct it
      }

      const newStreamingMessages = new Map(state.streamingMessages)
      if (isComplete) {
        newStreamingMessages.delete(uniqueKey)
      } else {
        newStreamingMessages.set(uniqueKey, updatedMessage)
      }

      return { ...state, streamingMessages: newStreamingMessages }

    case 'COMPLETE_STREAMING_MESSAGE': {
      // Remove the streaming message when it's complete
      const completedStreamingMessages = new Map(state.streamingMessages)
      // Use modelId to construct the key, matching the format used in UPDATE_STREAMING_MESSAGE
      const messageToComplete = action.payload.message
      const modelKey = messageToComplete.modelId || `${messageToComplete.providerId}::${messageToComplete.model}`
      const streamingKey = `${action.payload.messageId}-${modelKey}`
      
      completedStreamingMessages.delete(streamingKey)
      
      return {
        ...state,
        sessions: state.sessions.map(session =>
          session.id === action.payload.sessionId
            ? (() => {
                // Check if message already exists to prevent duplicates (React strict mode may call reducer twice)
                const messageId = action.payload.message.id
                const modelId = action.payload.message.modelId
                const messageExists = session.messages.some(msg => 
                  msg.id === messageId || 
                  (msg.modelId === modelId && 
                   msg.role === 'assistant' && 
                   msg.content === action.payload.message.content)
                )
                
                return {
                  ...session,
                  messages: messageExists ? session.messages : [...session.messages, action.payload.message],
                  updatedAt: new Date(),
                }
              })()
            : session
        ),
        streamingMessages: completedStreamingMessages,
      }
    }

    case 'UPDATE_SESSION_TITLE':
      return {
        ...state,
        sessions: state.sessions.map(session =>
          session.id === action.payload.sessionId
            ? { ...session, title: action.payload.title }
            : session
        ),
      }

    case 'DELETE_SESSION':
      return {
        ...state,
        sessions: state.sessions.filter(session => session.id !== action.payload),
        currentSessionId:
          state.currentSessionId === action.payload ? null : state.currentSessionId,
      }

    case 'CLEAR_STREAMING_MESSAGES':
      return { ...state, streamingMessages: new Map() }

    case 'SAVE_SESSION': {
      const sessionAlreadyExists = state.sessions.some(s => s.id === action.payload.id)
      if (sessionAlreadyExists) {
        // Update existing session, but merge messages to avoid losing any
        return {
          ...state,
          sessions: state.sessions.map(session => {
            if (session.id === action.payload.id) {
              // Merge messages: combine existing messages with new ones, deduplicate by id
              const existingMessages = session.messages || []
              const newMessages = action.payload.messages || []
              const allMessages = [...existingMessages, ...newMessages]
              const messageMap = new Map<string, ChatMessage>()
              
              // Add all messages to map (later messages override earlier ones with same id)
              allMessages.forEach(msg => {
                messageMap.set(msg.id, msg)
              })
              
              // Helper function to safely get timestamp as number
              const getTimestamp = (timestamp: Date | string | undefined): number => {
                if (!timestamp) return 0
                if (timestamp instanceof Date) return timestamp.getTime()
                if (typeof timestamp === 'string') return new Date(timestamp).getTime()
                return 0
              }
              
              // Convert back to array and sort by timestamp
              const mergedMessages = Array.from(messageMap.values()).sort(
                (a, b) => getTimestamp(a.timestamp) - getTimestamp(b.timestamp)
              )
              
              return {
                ...action.payload,
                messages: mergedMessages.length > 0 ? mergedMessages : action.payload.messages,
              }
            }
            return session
          }),
        }
      } else {
        // Add new session if it doesn't exist
        return {
          ...state,
          sessions: [action.payload, ...state.sessions],
        }
      }
    }

    default:
      return state
  }
}

interface ChatContextType extends ChatState {
  createNewSession: (
    mode: 'single' | 'comparison',
    models: ModelInfo | ModelInfo[],
    firstMessage: string,
    images?: string[]
  ) => Promise<string>
  sendMessage: (
    sessionId: string,
    message: string,
    mode: 'single' | 'comparison',
    models: ModelInfo | ModelInfo[],
    skipUserMessage?: boolean,
    images?: string[]
  ) => Promise<void>
  deleteSession: (sessionId: string) => Promise<void>
  setCurrentSession: (sessionId: string | null) => void
  clearError: () => void
  stopStreaming: (sessionId: string) => boolean
  stopAllStreaming: () => void
  isStreaming: (sessionId: string) => boolean
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

interface ChatProviderProps {
  children: ReactNode
}

export function ChatProvider({ children }: ChatProviderProps) {
  const [state, dispatch] = useReducer(chatReducer, initialState)

  // Load sessions from storage on mount
  useEffect(() => {
    loadSessions()
  }, [])

  const loadSessions = async () => {
    try {
      const sessions = await chatStorage.getChatSessions()
      // Ensure each session has its messages loaded
      const sessionsWithMessages = await Promise.all(
        sessions.map(async (session) => {
          // Reload session to ensure messages are included
          const fullSession = await chatStorage.getChatSession(session.id)
          return fullSession || session
        })
      )
      dispatch({ type: 'SET_SESSIONS', payload: sessionsWithMessages })
    } catch (error) {
      console.error('Failed to load sessions:', error)
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load sessions' })
    }
  }
  
  // Helper function to ensure date fields are Date objects
  const ensureDateFields = (session: ChatSession): ChatSession => {
    return {
      ...session,
      createdAt: session.createdAt instanceof Date ? session.createdAt : new Date(session.createdAt),
      updatedAt: session.updatedAt instanceof Date ? session.updatedAt : new Date(session.updatedAt),
      messages: session.messages?.map(msg => ({
        ...msg,
        timestamp: msg.timestamp instanceof Date ? msg.timestamp : new Date(msg.timestamp)
      })) || []
    }
  }

  // Helper function to load a session (single or comparison)
  const loadSessionById = async (sessionId: string): Promise<ChatSession | null> => {
    try {
      // Try single session first
      let session = await chatStorage.getChatSession(sessionId)
      if (session) {
        // Ensure date fields are Date objects
        session = ensureDateFields(session)
        // Log for debugging
        console.log(`[loadSessionById] Loaded single session ${sessionId}:`, {
          title: session.title,
          messageCount: session.messages?.length || 0,
          messages: session.messages?.map(m => ({
            id: m.id,
            role: m.role,
            hasContent: !!m.content,
            contentLength: m.content?.length || 0,
          })) || []
        })
        return session
      }
      
      // Try comparison session
      const comparisonSession = await chatStorage.getComparisonSession(sessionId)
      if (comparisonSession) {
        // Convert comparison session (MultiChatMessage format) to ChatSession format
        // Each MultiChatMessage becomes a ChatMessage with userMessage and aiResponses
        const convertedMessages: ChatMessage[] = comparisonSession.messages.map((msg: any) => {
          return {
            id: msg.id,
            role: 'user' as const, // Base role, but will use userMessage and aiResponses
            content: msg.userMessage?.content || '',
            timestamp: msg.userMessage?.timestamp || msg.createdAt || new Date(),
            userMessage: typeof msg.userMessage === 'string' 
              ? msg.userMessage 
              : msg.userMessage?.content || '',
            aiResponses: msg.aiResponses?.map((response: any) => ({
              id: response.id || `${msg.id}_${response.providerId}`,
              providerId: response.providerId,
              providerName: response.providerName,
              model: response.model,
              modelId: `${response.providerId}::${response.model}`,
              content: response.content,
              timestamp: response.timestamp || msg.createdAt || new Date(),
              tokens: response.tokens,
              rating: response.rating,
              feedback: response.feedback,
              isFavorite: response.isFavorite,
            })),
            providerId: msg.aiResponses?.[0]?.providerId || '',
            model: msg.aiResponses?.[0]?.model || '',
            modelId: msg.aiResponses?.[0] ? `${msg.aiResponses[0].providerId}::${msg.aiResponses[0].model}` : '',
          } as ChatMessage
        })
        
        return {
          id: comparisonSession.id,
          title: comparisonSession.title,
          userId: comparisonSession.userId || '',
          messages: convertedMessages,
          createdAt: comparisonSession.createdAt,
          updatedAt: comparisonSession.updatedAt,
          mode: 'comparison' as const,
          models: [],
          selectedModels: [],
        } as ChatSession
      }
      
      return null
    } catch (error) {
      console.error(`Failed to load session ${sessionId}:`, error)
      return null
    }
  }

  const normalizeModelSelection = (modelSelection: ModelInfo | ModelInfo[] | null | undefined): ModelInfo[] => {
    if (!modelSelection) {
      return []
    }

    if (Array.isArray(modelSelection)) {
      return modelSelection.filter((model): model is ModelInfo => Boolean(model))
    }

    return [modelSelection]
  }

  const createNewSession = async (
    mode: 'single' | 'comparison',
    models: ModelInfo | ModelInfo[],
    firstMessage: string,
    images?: string[]
  ): Promise<string> => {
    dispatch({ type: 'SET_LOADING', payload: true })
    dispatch({ type: 'CLEAR_ERROR' })

    try {
      let session: ChatSession
      const normalizedModels = normalizeModelSelection(models)
      const primaryModel = normalizedModels[0]

      if (!primaryModel) {
        throw new Error('No model selected for the session.')
      }

      if (mode === 'comparison' && normalizedModels.length < 2) {
        throw new Error('Comparison mode requires at least two models.')
      }

      if (mode === 'single') {
        // Create AI Chat session with selected model
        session = await chatStorage.createChatSessionWithModels(
          firstMessage.slice(0, 50) + (firstMessage.length > 50 ? '...' : ''),
          [primaryModel],
          'single'
        )

        // Add session to state first (with empty messages array)
        // This ensures ADD_MESSAGE can find the session
        dispatch({ type: 'ADD_SESSION', payload: { ...session, messages: [] } })
        dispatch({ type: 'SET_CURRENT_SESSION', payload: session.id })

        // Add user message to storage (this will be the only source of truth)
        const savedUserMessage = await chatStorage.addMessage(session.id, {
          role: 'user',
          content: firstMessage,
          providerId: primaryModel.providerId,
          model: primaryModel.name,
          modelId: primaryModel.id,
          modelInfo: primaryModel,
          images: images,
        })
        
        // Add user message to state immediately for display
        dispatch({
          type: 'ADD_MESSAGE',
          payload: { sessionId: session.id, message: savedUserMessage },
        })
      } else {
        // Create comparison session with selected models
        session = await chatStorage.createChatSessionWithModels(
          firstMessage.slice(0, 50) + (firstMessage.length > 50 ? '...' : ''),
          normalizedModels,
          'comparison'
        )

        // Add session to state first (with empty messages array)
        dispatch({ type: 'ADD_SESSION', payload: { ...session, messages: [] } })
        dispatch({ type: 'SET_CURRENT_SESSION', payload: session.id })

        // Add user message for each model (so each side shows the user message)
        for (const modelInfo of normalizedModels) {
          const savedUserMessage = await chatStorage.addMessage(session.id, {
            role: 'user',
            content: firstMessage,
            providerId: modelInfo.providerId,
            model: modelInfo.name,
            modelId: modelInfo.id,
            modelInfo: modelInfo,
            images: images,
          })
          
          // Add user message to state for display
          dispatch({
            type: 'ADD_MESSAGE',
            payload: { sessionId: session.id, message: savedUserMessage },
          })
        }
      }

      // Load all sessions to ensure sidebar has the latest data
      // The current session with messages is already in state via ADD_SESSION and ADD_MESSAGE above
      const allSessions = await chatStorage.getChatSessions()
      
      // Update sessions list, but preserve the current session's messages that were just added
      // Find the current session in state (it should have messages from ADD_MESSAGE)
      // We'll merge it with the session from storage to ensure consistency
      const updatedSession = await chatStorage.getChatSession(session.id)
      
      // Update the sessions list, ensuring the current session keeps its messages
      const sessionsToSet = allSessions.map(s => 
        s.id === session.id ? (updatedSession || s) : s
      )
      
      // If the session is not in allSessions (shouldn't happen, but just in case), add it
      if (!sessionsToSet.find(s => s.id === session.id)) {
        sessionsToSet.unshift(updatedSession || session)
      }
      
      dispatch({ type: 'SET_SESSIONS', payload: sessionsToSet })

      dispatch({ type: 'SET_LOADING', payload: false })

      // After creating session and ensuring user message is displayed, trigger AI response
      // This ensures the user message appears before the AI streaming starts
      // Build AI message in standard multimodal format
      let aiMessage: any
      if (images && images.length > 0) {
        // 多模态格式：content 是数组
        const content: any[] = []
        
        // 添加文本部分（如果有）
        if (firstMessage) {
          content.push({
            type: "text",
            text: firstMessage
          })
        }
        
        // 添加图片部分（base64 格式）
        images.forEach(base64 => {
          content.push({
            type: "image_url",
            image_url: {
              url: base64
            }
          })
        })
        
        aiMessage = {
          role: 'user',
          content: content
        }
      } else {
        // 纯文本格式
        aiMessage = {
          role: 'user',
          content: firstMessage
        }
      }
      
      setTimeout(async () => {
        try {
          await sendMessage(
            session.id,
            aiMessage,
            mode,
            mode === 'single' ? primaryModel : normalizedModels,
            true,
            images
          ) // Skip adding user message since it's already added
        } catch (error) {
          console.error('Failed to send AI response after session creation:', error)
        }
      }, 100) // Small delay to ensure UI updates first

      return session.id
    } catch (error) {
      console.error('Failed to create session:', error)
      dispatch({ type: 'SET_ERROR', payload: 'Failed to create session' })
      throw error
    }
  }

  const sendMessage = async (
    sessionId: string,
    message: string | any, // 支持字符串或多模态消息对象
    mode: 'single' | 'comparison',
    models: ModelInfo | ModelInfo[],
    skipUserMessage = false, // Add flag to skip adding user message (for first messages)
    images?: string[]
  ) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    dispatch({ type: 'CLEAR_ERROR' })

    // Track completed models to avoid processing data after isComplete: true
    // Use modelId to distinguish different models, even from the same provider
    const completedModels = new Set<string>()
    // Track accumulated content for each model (messageId-modelId -> accumulated content)
    const accumulatedContent = new Map<string, string>()

    try {
      const normalizedModels = normalizeModelSelection(models)
      const primaryModel = normalizedModels[0]

      if (!primaryModel) {
        throw new Error('No model selected for this chat session.')
      }

      if (mode === 'comparison' && normalizedModels.length < 2) {
        throw new Error('Comparison mode requires at least two models.')
      }

      // Check if this is the first message in a new session
      const currentSession = state.sessions.find(s => s.id === sessionId)
      const isFirstMessage = !currentSession || currentSession.messages.length === 0

      // Add user message unless it's explicitly skipped (for first messages in createNewSession)
      if (!skipUserMessage && !isFirstMessage) {
        // Extract actual message content for storage
        let actualMessage: string
        if (typeof message === 'string') {
          // 旧格式：字符串，可能包含图片标记
          actualMessage = message.replace(/\[image:[^\]]+\]/g, '').trim()
        } else {
          // 新格式：多模态消息对象，提取文本部分
          if (Array.isArray(message.content)) {
            const textParts = message.content
              .filter((item: any) => item.type === 'text')
              .map((item: any) => item.text)
            actualMessage = textParts.join(' ').trim()
          } else {
            actualMessage = message.content || ''
          }
        }
        
        // First save to IndexedDB to get the consistent message ID
        const savedUserMessage = await chatStorage.addMessage(sessionId, {
          role: 'user',
          content: actualMessage,
          providerId: primaryModel.providerId,
          model: primaryModel.name,
          modelId: primaryModel.id,
          modelInfo: primaryModel,
          images: images,
        })

        // Add to state with the saved message (which has the correct ID from IndexedDB)
        dispatch({
          type: 'ADD_MESSAGE',
          payload: { sessionId, message: savedUserMessage },
        })
      }

      // Send message to API
      let response: Response | Response[]

      if (mode === 'single') {
        response = await chatService.sendSingleMessage(primaryModel.id, message, sessionId)
      } else {
        response = await chatService.sendComparisonMessage(
          normalizedModels.map(m => m.id),
          message,
          sessionId
        )
      }

      // Process streaming response
      await chatService.processStreamingResponse(
        response,
        async (chunk) => {
          // Use modelId to distinguish different models, fallback to providerId if modelId is not available
          const modelKey = chunk.modelId || `${chunk.providerId}::${chunk.model}`
          
          // Skip processing if this model has already completed
          if (modelKey && completedModels.has(modelKey)) {
            return
          }

          // Create unique key for tracking accumulated content using modelId
          const uniqueKey = `${chunk.messageId}-${modelKey}`
          
          // Always accumulate content
          if (chunk.content) {
            const existingContent = accumulatedContent.get(uniqueKey) || ''
            accumulatedContent.set(uniqueKey, existingContent + chunk.content)
          }

          if (chunk.isComplete) {
            // Mark this model as completed using modelId
            if (modelKey) {
              completedModels.add(modelKey)
            }

            // Get the full accumulated content
            const fullContent = accumulatedContent.get(uniqueKey) || ''
            
            // Only save and update state if there's actual content
            if (fullContent.trim().length > 0) {
              // First save to IndexedDB to get the consistent message ID
              const savedMessage = await chatStorage.addMessage(sessionId, {
                role: 'assistant',
                content: fullContent,
                providerId: chunk.providerId,
                providerName: chunk.providerName,
                model: chunk.model,
                modelId: chunk.modelId || `${chunk.providerId}::${chunk.model}`,
              })

              // Update state with the saved message (which has the correct ID from IndexedDB)
              dispatch({
                type: 'COMPLETE_STREAMING_MESSAGE',
                payload: { sessionId, messageId: chunk.messageId, message: savedMessage },
              })
            }
            
            // Clean up accumulated content for this model
            accumulatedContent.delete(uniqueKey)
          } else {
            // Update streaming message in state
            dispatch({
              type: 'UPDATE_STREAMING_MESSAGE',
              payload: {
                messageId: chunk.messageId,
                content: chunk.content,
                isComplete: false,
                providerId: chunk.providerId,
                providerName: chunk.providerName,
                model: chunk.model,
                modelId: chunk.modelId,
              },
            })
          }
        },
        sessionId
      )

      dispatch({ type: 'SET_LOADING', payload: false })
    } catch (error) {
      console.error('Failed to send message:', error)
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to send message'
      })
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const deleteSession = async (sessionId: string) => {
    try {
      // Delete from IndexedDB
      await chatStorage.deleteChatSession(sessionId)
      dispatch({ type: 'DELETE_SESSION', payload: sessionId })
    } catch (error) {
      console.error('Failed to delete session:', error)
      dispatch({ type: 'SET_ERROR', payload: 'Failed to delete session' })
    }
  }

  const setCurrentSession = async (sessionId: string | null) => {
    dispatch({ type: 'SET_CURRENT_SESSION', payload: sessionId })
    
    // When switching to a session, reload its messages to ensure they're up to date
    if (sessionId) {
      try {
        // Use helper function to load session (handles both single and comparison)
        const session = await loadSessionById(sessionId)
        if (session) {
          
          // Update the session in state with its messages
          // SAVE_SESSION will add the session if it doesn't exist, or update it if it does
          dispatch({ type: 'SAVE_SESSION', payload: session })
        } else {
          console.warn(`[setCurrentSession] Session ${sessionId} not found in storage`)
        }
      } catch (error) {
        console.error('Failed to load session messages:', error)
      }
    }
  }

  const clearError = () => {
    dispatch({ type: 'SET_ERROR', payload: null })
  }

  const stopStreaming = (sessionId: string): boolean => {
    const success = chatService.stopStreaming(sessionId)
    if (success) {
      // Clear any streaming messages for this session
      dispatch({ type: 'CLEAR_STREAMING_MESSAGES' })
    }
    return success
  }

  const stopAllStreaming = (): void => {
    chatService.stopAllStreaming()
    dispatch({ type: 'CLEAR_STREAMING_MESSAGES' })
  }

  const isStreaming = (sessionId: string): boolean => {
    return chatService.isStreaming(sessionId)
  }

  const contextValue: ChatContextType = {
    ...state,
    createNewSession,
    sendMessage,
    deleteSession,
    setCurrentSession,
    clearError,
    stopStreaming,
    stopAllStreaming,
    isStreaming,
  }

  return (
    <ChatContext.Provider value={contextValue}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider')
  }
  return context
}
