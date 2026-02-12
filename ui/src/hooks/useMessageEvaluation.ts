'use client'

import { useState, useEffect, useCallback } from 'react'
import { MessageEvaluation } from '@/types'
import { settingsStorage } from '@/lib/storage'

export function useMessageEvaluation() {
  const [evaluations, setEvaluations] = useState<MessageEvaluation[]>([])
  const [favoriteMessages, setFavoriteMessages] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load evaluations and favorites
  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [loadedEvaluations, loadedFavorites] = await Promise.all([
        settingsStorage.getAllEvaluations(),
        settingsStorage.getFavoriteMessages(),
      ])

      setEvaluations(loadedEvaluations)
      setFavoriteMessages(loadedFavorites)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load evaluation data')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadData()
  }, [loadData])

  // Save evaluation
  const saveEvaluation = useCallback(async (
    messageId: string,
    rating: number,
    feedback?: string
  ): Promise<boolean> => {
    try {
      setError(null)

      const evaluation: MessageEvaluation = {
        messageId,
        rating,
        feedback,
        timestamp: new Date(),
      }

      await settingsStorage.saveEvaluation(evaluation)

      setEvaluations(prev => {
        const filtered = prev.filter(e => e.messageId !== messageId)
        return [...filtered, evaluation]
      })

      return true
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save evaluation'
      setError(errorMessage)
      return false
    }
  }, [])

  // Get evaluation for a specific message
  const getEvaluation = useCallback(async (messageId: string): Promise<MessageEvaluation | null> => {
    try {
      return await settingsStorage.getEvaluation(messageId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get evaluation')
      return null
    }
  }, [])

  // Get rating for a specific message
  const getRating = useCallback((messageId: string): number | undefined => {
    const evaluation = evaluations.find(e => e.messageId === messageId)
    return evaluation?.rating
  }, [evaluations])

  // Get feedback for a specific message
  const getFeedback = useCallback((messageId: string): string | undefined => {
    const evaluation = evaluations.find(e => e.messageId === messageId)
    return evaluation?.feedback
  }, [evaluations])

  // Add to favorites
  const addToFavorites = useCallback(async (messageId: string): Promise<boolean> => {
    try {
      setError(null)
      await settingsStorage.addToFavorites(messageId)

      setFavoriteMessages(prev => {
        if (!prev.includes(messageId)) {
          return [...prev, messageId]
        }
        return prev
      })

      return true
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add to favorites'
      setError(errorMessage)
      return false
    }
  }, [])

  // Remove from favorites
  const removeFromFavorites = useCallback(async (messageId: string): Promise<boolean> => {
    try {
      setError(null)
      await settingsStorage.removeFromFavorites(messageId)

      setFavoriteMessages(prev => prev.filter(id => id !== messageId))
      return true
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove from favorites'
      setError(errorMessage)
      return false
    }
  }, [])

  // Check if message is favorite
  const isFavorite = useCallback(async (messageId: string): Promise<boolean> => {
    try {
      return await settingsStorage.isFavorite(messageId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check favorite status')
      return false
    }
  }, [])

  // Check if message is favorite (from local state)
  const isFavoriteLocal = useCallback((messageId: string): boolean => {
    return favoriteMessages.includes(messageId)
  }, [favoriteMessages])

  // Toggle favorite status
  const toggleFavorite = useCallback(async (messageId: string): Promise<boolean> => {
    if (favoriteMessages.includes(messageId)) {
      return await removeFromFavorites(messageId)
    } else {
      return await addToFavorites(messageId)
    }
  }, [favoriteMessages, addToFavorites, removeFromFavorites])

  // Get all messages with a specific rating
  const getMessagesByRating = useCallback((rating: number): string[] => {
    return evaluations
      .filter(e => e.rating === rating)
      .map(e => e.messageId)
  }, [evaluations])

  // Get average rating
  const getAverageRating = useCallback((): number => {
    if (evaluations.length === 0) return 0

    const sum = evaluations.reduce((acc, e) => acc + e.rating, 0)
    return Math.round((sum / evaluations.length) * 100) / 100
  }, [evaluations])

  // Get rating distribution
  const getRatingDistribution = useCallback(() => {
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }

    evaluations.forEach(e => {
      if (e.rating >= 1 && e.rating <= 5) {
        distribution[e.rating as keyof typeof distribution]++
      }
    })

    return distribution
  }, [evaluations])

  // Search evaluations
  const searchEvaluations = useCallback((query: string): MessageEvaluation[] => {
    const lowerQuery = query.toLowerCase()
    return evaluations.filter(e =>
      e.feedback?.toLowerCase().includes(lowerQuery) ||
      e.messageId.toLowerCase().includes(lowerQuery)
    )
  }, [evaluations])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    evaluations,
    favoriteMessages,
    loading,
    error,
    saveEvaluation,
    getEvaluation,
    getRating,
    getFeedback,
    addToFavorites,
    removeFromFavorites,
    isFavorite,
    isFavoriteLocal,
    toggleFavorite,
    getMessagesByRating,
    getAverageRating,
    getRatingDistribution,
    searchEvaluations,
    clearError,
    refresh: loadData,
  }
}