'use client'

import { useState, useEffect, useCallback } from 'react'
import { ChatSession, ChatComparisonSession } from '@/types'
import { chatStorage } from '@/lib/storage'

export function useChatHistory() {
  const [singleChats, setSingleChats] = useState<ChatSession[]>([])
  const [comparisonChats, setComparisonChats] = useState<ChatComparisonSession[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load all chat history
  const loadHistory = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [single, comparison] = await Promise.all([
        chatStorage.getChatSessions(),
        chatStorage.getComparisonSessions(),
      ])

      setSingleChats(single)
      setComparisonChats(comparison)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load chat history')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  // Get all sessions (both single and comparison)
  const getAllSessions = useCallback(() => {
    return [
      ...singleChats.map(chat => ({ ...chat, type: 'single' as const })),
      ...comparisonChats.map(chat => ({ ...chat, type: 'comparison' as const })),
    ].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
  }, [singleChats, comparisonChats])

  // Search across all sessions
  const searchAllSessions = useCallback(async (query: string) => {
    try {
      const [singleResults, comparisonResults] = await Promise.all([
        chatStorage.searchChatSessions(query),
        chatStorage.searchComparisonSessions(query),
      ])

      return {
        single: singleResults,
        comparison: comparisonResults,
        all: [
          ...singleResults.map(chat => ({ ...chat, type: 'single' as const })),
          ...comparisonResults.map(chat => ({ ...chat, type: 'comparison' as const })),
        ].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()),
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search sessions')
      return { single: [], comparison: [], all: [] }
    }
  }, [])

  // Delete single chat session
  const deleteSingleChat = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const success = await chatStorage.deleteChatSession(id)
      if (success) {
        setSingleChats(prev => prev.filter(chat => chat.id !== id))
      }
      return success
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete single chat')
      return false
    }
  }, [])

  // Delete comparison session
  const deleteComparisonChat = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const success = await chatStorage.deleteComparisonSession(id)
      if (success) {
        setComparisonChats(prev => prev.filter(chat => chat.id !== id))
      }
      return success
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete comparison chat')
      return false
    }
  }, [])

  // Clear all chat history
  const clearAllHistory = useCallback(async (): Promise<boolean> => {
    try {
      setError(null)
      await chatStorage.clearAllChatData()
      setSingleChats([])
      setComparisonChats([])
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear chat history')
      return false
    }
  }, [])

  // Get session statistics
  const getStatistics = useCallback(() => {
    const totalSingleMessages = singleChats.reduce((acc, chat) => acc + chat.messages.length, 0)
    const totalComparisonMessages = comparisonChats.reduce((acc, chat) => acc + chat.messages.length, 0)
    const totalMessages = totalSingleMessages + totalComparisonMessages

    return {
      totalSingleChats: singleChats.length,
      totalComparisonChats: comparisonChats.length,
      totalSessions: singleChats.length + comparisonChats.length,
      totalSingleMessages,
      totalComparisonMessages,
      totalMessages,
      averageMessagesPerSingleChat: singleChats.length > 0 ? totalSingleMessages / singleChats.length : 0,
      averageMessagesPerComparisonChat: comparisonChats.length > 0 ? totalComparisonMessages / comparisonChats.length : 0,
    }
  }, [singleChats, comparisonChats])

  // Get sessions by date range
  const getSessionsByDateRange = useCallback((startDate: Date, endDate: Date) => {
    const filteredSingle = singleChats.filter(chat =>
      chat.updatedAt >= startDate && chat.updatedAt <= endDate
    )
    const filteredComparison = comparisonChats.filter(chat =>
      chat.updatedAt >= startDate && chat.updatedAt <= endDate
    )

    return {
      single: filteredSingle,
      comparison: filteredComparison,
    }
  }, [singleChats, comparisonChats])

  // Get sessions by provider
  const getSessionsByProvider = useCallback((providerId: string) => {
    const filteredSingle = singleChats.filter(chat =>
      chat.messages.some(msg => msg.providerId === providerId)
    )
    const filteredComparison = comparisonChats.filter(chat =>
      chat.selectedProviders.includes(providerId) ||
      chat.messages.some(msg =>
        msg.aiResponses.some(response => response.providerId === providerId)
      )
    )

    return {
      single: filteredSingle,
      comparison: filteredComparison,
    }
  }, [singleChats, comparisonChats])

  // Export chat history
  const exportHistory = useCallback(() => {
    const history = {
      singleChats,
      comparisonChats,
      exportedAt: new Date().toISOString(),
      statistics: getStatistics(),
    }

    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ai-playground-history-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [singleChats, comparisonChats, getStatistics])

  // Import chat history
  const importHistory = useCallback((file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const data = JSON.parse(e.target?.result as string)

          // Clear existing history
          await chatStorage.clearAllChatData()

          // Import single chats
          if (data.singleChats && Array.isArray(data.singleChats)) {
            for (const chat of data.singleChats) {
              await chatStorage.saveChatSession(chat)
            }
          }

          // Import comparison chats
          if (data.comparisonChats && Array.isArray(data.comparisonChats)) {
            for (const chat of data.comparisonChats) {
              await chatStorage.saveComparisonSession(chat)
            }
          }

          // Reload history
          await loadHistory()
          resolve(true)
        } catch (err) {
          setError('Failed to import chat history: Invalid file format')
          resolve(false)
        }
      }
      reader.onerror = () => {
        setError('Failed to read history file')
        resolve(false)
      }
      reader.readAsText(file)
    })
  }, [loadHistory])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    singleChats,
    comparisonChats,
    loading,
    error,
    getAllSessions,
    searchAllSessions,
    deleteSingleChat,
    deleteComparisonChat,
    clearAllHistory,
    getStatistics,
    getSessionsByDateRange,
    getSessionsByProvider,
    exportHistory,
    importHistory,
    clearError,
    refresh: loadHistory,
  }
}