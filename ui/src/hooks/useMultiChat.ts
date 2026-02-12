'use client'

import { useState, useEffect, useCallback } from 'react'
import { ChatComparisonSession, MultiChatMessage, CreateMultiChatRequest } from '@/types'
import { chatStorage } from '@/lib/storage'

export function useMultiChat() {
  const [sessions, setSessions] = useState<ChatComparisonSession[]>([])
  const [currentSession, setCurrentSession] = useState<ChatComparisonSession | null>(null)
  const [selectedProviders, setSelectedProviders] = useState<string[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load all comparison sessions
  const loadSessions = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const storedSessions = await chatStorage.getComparisonSessions()
      setSessions(storedSessions)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load comparison sessions')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  // Create a new comparison session
  const createSession = useCallback(async (
    title: string,
    selectedProviders: string[]
  ): Promise<ChatComparisonSession | null> => {
    try {
      setError(null)
      const newSession = await chatStorage.createComparisonSession(title, selectedProviders)
      setSessions(prev => [newSession, ...prev])
      setCurrentSession(newSession)
      return newSession
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create comparison session'
      setError(errorMessage)
      return null
    }
  }, [])

  // Load a specific comparison session
  const loadSession = useCallback(async (id: string): Promise<ChatComparisonSession | null> => {
    try {
      setError(null)
      const session = await chatStorage.getComparisonSession(id)
      setCurrentSession(session)
      return session
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load comparison session'
      setError(errorMessage)
      return null
    }
  }, [])

  // Add a multi-message to current session
  const addMultiMessage = useCallback(async (
    userMessage: string,
    aiResponses: Array<{
      providerId: string
      model: string
      content: string
      tokens?: number
    }>
  ): Promise<MultiChatMessage | null> => {
    if (!currentSession) {
      setError('No active comparison session')
      return null
    }

    try {
      setError(null)
      const newMultiMessage = await chatStorage.addMultiMessage(currentSession.id, userMessage, aiResponses)

      // Update current session
      const updatedSession = {
        ...currentSession,
        messages: [...currentSession.messages, newMultiMessage],
        updatedAt: new Date(),
      }
      setCurrentSession(updatedSession)

      // Update session in sessions list
      setSessions(prev => prev.map(s => s.id === currentSession.id ? updatedSession : s))

      return newMultiMessage
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add multi-message'
      setError(errorMessage)
      return null
    }
  }, [currentSession])

  // Update AI response rating
  const updateResponseRating = useCallback(async (
    messageId: string,
    providerId: string,
    rating: number,
    feedback?: string
  ) => {
    if (!currentSession) return

    try {
      // Update in storage
      await chatStorage.saveEvaluation({
        messageId: `${messageId}-${providerId}`,
        rating,
        feedback,
        timestamp: new Date(),
      })

      // Update local state
      const updatedMessages = currentSession.messages.map(msg => {
        if (msg.id === messageId) {
          return {
            ...msg,
            aiResponses: msg.aiResponses.map(response =>
              response.providerId === providerId
                ? { ...response, rating, feedback }
                : response
            ),
          }
        }
        return msg
      })

      const updatedSession = {
        ...currentSession,
        messages: updatedMessages,
        updatedAt: new Date(),
      }

      setCurrentSession(updatedSession)
      setSessions(prev => prev.map(s => s.id === currentSession.id ? updatedSession : s))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update response rating')
    }
  }, [currentSession])

  // Toggle AI response favorite
  const toggleResponseFavorite = useCallback(async (messageId: string, providerId: string) => {
    if (!currentSession) return

    try {
      const multiMessage = currentSession.messages.find(msg => msg.id === messageId)
      if (!multiMessage) return

      const aiResponse = multiMessage.aiResponses.find(response => response.providerId === providerId)
      if (!aiResponse) return

      const isFavorite = !aiResponse.isFavorite

      // Update in storage
      if (isFavorite) {
        await chatStorage.addToFavorites(`${messageId}-${providerId}`)
      } else {
        await chatStorage.removeFromFavorites(`${messageId}-${providerId}`)
      }

      // Update local state
      const updatedMessages = currentSession.messages.map(msg => {
        if (msg.id === messageId) {
          return {
            ...msg,
            aiResponses: msg.aiResponses.map(response =>
              response.providerId === providerId
                ? { ...response, isFavorite }
                : response
            ),
          }
        }
        return msg
      })

      const updatedSession = {
        ...currentSession,
        messages: updatedMessages,
        updatedAt: new Date(),
      }

      setCurrentSession(updatedSession)
      setSessions(prev => prev.map(s => s.id === currentSession.id ? updatedSession : s))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle response favorite')
    }
  }, [currentSession])

  // Delete a comparison session
  const deleteSession = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const success = await chatStorage.deleteComparisonSession(id)
      if (success) {
        setSessions(prev => prev.filter(s => s.id !== id))
        if (currentSession?.id === id) {
          setCurrentSession(null)
        }
      }
      return success
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete comparison session'
      setError(errorMessage)
      return false
    }
  }, [currentSession])

  // Clear current session
  const clearCurrentSession = useCallback(() => {
    setCurrentSession(null)
  }, [])

  // Search comparison sessions
  const searchSessions = useCallback(async (query: string): Promise<ChatComparisonSession[]> => {
    try {
      return await chatStorage.searchComparisonSessions(query)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search comparison sessions')
      return []
    }
  }, [])

  // Get session message count
  const getMessageCount = useCallback((sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId)
    return session ? session.messages.length : 0
  }, [sessions])

  // Get session title
  const getSessionTitle = useCallback((sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId)
    return session?.title || 'Untitled Comparison Session'
  }, [sessions])

  // Get providers in current session
  const getCurrentSessionProviders = useCallback(() => {
    return currentSession?.selectedProviders || []
  }, [currentSession])

  // Check if provider is in current session
  const isProviderInCurrentSession = useCallback((providerId: string) => {
    return currentSession?.selectedProviders.includes(providerId) || false
  }, [currentSession])

  // Get response by provider in a specific message
  const getResponseByProvider = useCallback((messageId: string, providerId: string) => {
    const multiMessage = currentSession?.messages.find(msg => msg.id === messageId)
    return multiMessage?.aiResponses.find(response => response.providerId === providerId)
  }, [currentSession])

  // Send a message in comparison mode
  const sendMessage = useCallback(async (
    sessionId: string,
    message: string,
    mode: 'single' | 'comparison',
    providerIds: string[]
  ) => {
    if (!message.trim()) return

    setIsStreaming(true)

    try {
      setError(null)

      // Get providers
      const { providerStorage } = await import('@/lib/storage')
      const providers = await Promise.all(
        providerIds.map(id => providerStorage.getProvider(id))
      )
      const validProviders = providers.filter(p => p && p.enabled)

      if (validProviders.length === 0) {
        throw new Error('No valid providers found')
      }

      // Get or create session
      let session: ChatComparisonSession | null = null
      if (sessionId) {
        session = await chatStorage.getComparisonSession(sessionId)
      }

      if (!session) {
        const title = message.length > 50 ? message.substring(0, 47) + '...' : message
        session = await createSession(title, providerIds)
        if (!session) {
          throw new Error('Failed to create session')
        }
      }

      // Send messages to all providers
      const responses: Array<{
        providerId: string
        model: string
        content: string
        tokens?: number
      }> = []

      const messageData = {
        messages: [{ role: 'user', content: message }],
        temperature: 0.7,
        max_tokens: 2048,
        stream: false,
      }

      // Send to all providers in parallel
      const promises = validProviders.map(async (provider) => {
        if (!provider || !provider.models.length) return null

        try {
          const response = await fetch('/api/chat/multi', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              providerId: provider.id,
              model: provider.models[0], // Use first available model
              ...messageData,
            }),
          })

          if (!response.ok) {
            console.error(`Provider ${provider.name} error:`, response.statusText)
            return {
              providerId: provider.id,
              model: provider.models[0],
              content: `Error: ${response.statusText}`,
              error: true,
            }
          }

          const data = await response.json()
          return {
            providerId: provider.id,
            model: provider.models[0],
            content: data.data?.content || data.error?.message || 'No response',
            tokens: data.data?.usage?.total_tokens,
          }
        } catch (error) {
          console.error(`Provider ${provider?.name} error:`, error)
          return {
            providerId: provider!.id,
            model: provider!.models[0],
            content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            error: true,
          }
        }
      })

      const results = await Promise.all(promises)
      const validResults = results.filter(r => r !== null) as typeof responses
      responses.push(...validResults)

      // Add multi-message to session
      await addMultiMessage(message, responses)

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message'
      setError(errorMessage)
      throw error
    } finally {
      setIsStreaming(false)
    }
  }, [createSession, addMultiMessage])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    sessions,
    currentSession,
    selectedProviders,
    setSelectedProviders,
    isStreaming,
    loading,
    error,
    createSession,
    loadSession,
    addMultiMessage,
    sendMessage,
    updateResponseRating,
    toggleResponseFavorite,
    deleteSession,
    clearCurrentSession,
    searchSessions,
    getMessageCount,
    getSessionTitle,
    getCurrentSessionProviders,
    isProviderInCurrentSession,
    getResponseByProvider,
    clearError,
    refresh: loadSessions,
  }
}