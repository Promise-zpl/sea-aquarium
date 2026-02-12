'use client'

import { useState, useEffect, useCallback } from 'react'
import { ChatSession, ChatMessage } from '@/types'
import { chatStorage } from '@/lib/storage'

export function useSingleChat() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load all sessions
  const loadSessions = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const storedSessions = await chatStorage.getChatSessions()
      setSessions(storedSessions)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  // Create a new session
  const createSession = useCallback(async (title: string, providerId: string, model: string): Promise<ChatSession | null> => {
    try {
      setError(null)
      const newSession = await chatStorage.createChatSession(title, providerId, model)
      setSessions(prev => [newSession, ...prev])
      setCurrentSession(newSession)
      return newSession
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create session'
      setError(errorMessage)
      return null
    }
  }, [])

  // Load a specific session
  const loadSession = useCallback(async (id: string): Promise<ChatSession | null> => {
    try {
      setError(null)
      const session = await chatStorage.getChatSession(id)
      setCurrentSession(session)
      return session
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load session'
      setError(errorMessage)
      return null
    }
  }, [])

  // Add a message to current session
  const addMessage = useCallback(async (message: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<ChatMessage | null> => {
    if (!currentSession) {
      setError('No active session')
      return null
    }

    try {
      setError(null)
      const newMessage = await chatStorage.addMessage(currentSession.id, message)

      // Update current session
      const updatedSession = {
        ...currentSession,
        messages: [...currentSession.messages, newMessage],
        updatedAt: new Date(),
      }
      setCurrentSession(updatedSession)

      // Update session in sessions list
      setSessions(prev => prev.map(s => s.id === currentSession.id ? updatedSession : s))

      return newMessage
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add message'
      setError(errorMessage)
      return null
    }
  }, [currentSession])

  // Add user message
  const addUserMessage = useCallback(async (content: string, providerId: string, model: string): Promise<ChatMessage | null> => {
    return addMessage({
      role: 'user',
      content,
      providerId,
      model,
      modelId: `${providerId}::${model}`,
    })
  }, [addMessage])

  // Add assistant message
  const addAssistantMessage = useCallback(async (
    content: string,
    providerId: string,
    model: string,
    tokens?: number
  ): Promise<ChatMessage | null> => {
    return addMessage({
      role: 'assistant',
      content,
      providerId,
      model,
      modelId: `${providerId}::${model}`,
      tokens,
    })
  }, [addMessage])

  // Update message rating
  const updateMessageRating = useCallback(async (messageId: string, rating: number, feedback?: string) => {
    if (!currentSession) return

    try {
      // Update in storage
      await chatStorage.saveEvaluation({
        messageId,
        rating,
        feedback,
        timestamp: new Date(),
      })

      // Update local state
      const updatedMessages = currentSession.messages.map(msg =>
        msg.id === messageId ? { ...msg, rating, feedback } : msg
      )

      const updatedSession = {
        ...currentSession,
        messages: updatedMessages,
        updatedAt: new Date(),
      }

      setCurrentSession(updatedSession)
      setSessions(prev => prev.map(s => s.id === currentSession.id ? updatedSession : s))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update message rating')
    }
  }, [currentSession])

  // Toggle message favorite
  const toggleMessageFavorite = useCallback(async (messageId: string) => {
    if (!currentSession) return

    try {
      const message = currentSession.messages.find(msg => msg.id === messageId)
      if (!message) return

      const isFavorite = !message.isFavorite

      // Update in storage
      if (isFavorite) {
        await chatStorage.addToFavorites(messageId)
      } else {
        await chatStorage.removeFromFavorites(messageId)
      }

      // Update local state
      const updatedMessages = currentSession.messages.map(msg =>
        msg.id === messageId ? { ...msg, isFavorite } : msg
      )

      const updatedSession = {
        ...currentSession,
        messages: updatedMessages,
        updatedAt: new Date(),
      }

      setCurrentSession(updatedSession)
      setSessions(prev => prev.map(s => s.id === currentSession.id ? updatedSession : s))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle message favorite')
    }
  }, [currentSession])

  // Delete a session
  const deleteSession = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const success = await chatStorage.deleteChatSession(id)
      if (success) {
        setSessions(prev => prev.filter(s => s.id !== id))
        if (currentSession?.id === id) {
          setCurrentSession(null)
        }
      }
      return success
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete session'
      setError(errorMessage)
      return false
    }
  }, [currentSession])

  // Clear current session
  const clearCurrentSession = useCallback(() => {
    setCurrentSession(null)
  }, [])

  // Search sessions
  const searchSessions = useCallback(async (query: string): Promise<ChatSession[]> => {
    try {
      return await chatStorage.searchChatSessions(query)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search sessions')
      return []
    }
  }, [])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Get session messages count
  const getMessageCount = useCallback((sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId)
    return session ? session.messages.length : 0
  }, [sessions])

  // Get session title
  const getSessionTitle = useCallback((sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId)
    return session?.title || 'Untitled Session'
  }, [sessions])

  return {
    sessions,
    currentSession,
    loading,
    error,
    createSession,
    loadSession,
    addMessage,
    addUserMessage,
    addAssistantMessage,
    updateMessageRating,
    toggleMessageFavorite,
    deleteSession,
    clearCurrentSession,
    searchSessions,
    getMessageCount,
    getSessionTitle,
    clearError,
    refresh: loadSessions,
  }
}