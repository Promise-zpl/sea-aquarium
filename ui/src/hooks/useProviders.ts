'use client'

import { useState, useEffect, useCallback } from 'react'
import { Provider, CreateProviderRequest, UpdateProviderRequest } from '@/types'
import { providerStorage } from '@/lib/storage'
import { testProviderConnection } from '@/lib/api/provider-service'

// Global flags to prevent multiple requests
let isGlobalLoading = false
let hasLoadedOnce = false
let lastLoadTime = 0

export function useProviders() {
  const [providers, setProviders] = useState<Provider[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load providers with extreme deduplication
  const loadProviders = useCallback(async () => {
    // Prevent multiple simultaneous requests
    const now = Date.now()
    if (isGlobalLoading || (hasLoadedOnce && now - lastLoadTime < 1000)) {
      return
    }

    isGlobalLoading = true
    hasLoadedOnce = true
    lastLoadTime = now

    try {
      setLoading(true)
      setError(null)

      const storedProviders = await providerStorage.getProviders()
      setProviders(storedProviders)

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load providers'
      setError(errorMessage)
      setProviders([])
    } finally {
      setLoading(false)
      isGlobalLoading = false
    }
  }, [])

  // Simple, strict effect - only run once
  useEffect(() => {
    // Only run if we're in the browser and haven't loaded yet
    if (typeof window !== 'undefined' && !hasLoadedOnce) {
      loadProviders()
    }
  }, []) // Absolutely no dependencies

  // Manual refresh with debouncing
  const refreshProviders = useCallback(async () => {
    // Reset the flags to allow a new load
    isGlobalLoading = false
    hasLoadedOnce = false
    lastLoadTime = 0
    await loadProviders()
  }, [])

  // Create a new provider
  const createProvider = useCallback(async (data: CreateProviderRequest): Promise<Provider | null> => {
    try {
      setError(null)
      const newProvider = await providerStorage.createProvider(data)

      setProviders(prev => {
        return [...prev, newProvider]
      })

      return newProvider
    } catch (err) {
      console.error('[useProviders] Failed to create provider', err)
      const errorMessage = err instanceof Error ? err.message : 'Failed to create provider'
      setError(errorMessage)
      throw err
    }
  }, [])

  // Update an existing provider
  const updateProvider = useCallback(async (id: string, data: UpdateProviderRequest): Promise<Provider | null> => {
    try {
      setError(null)
      const updatedProvider = await providerStorage.updateProvider(id, data)

      if (!updatedProvider) {
        throw new Error('Provider not found')
      }

      setProviders(prev => {
        return prev.map(p => p.id === id ? updatedProvider : p)
      })

      return updatedProvider
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update provider'
      setError(errorMessage)
      throw err
    }
  }, [])

  // Delete a provider
  const deleteProvider = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null)
      const deleted = await providerStorage.deleteProvider(id)
      if (!deleted) {
        throw new Error('Failed to delete provider')
      }

      setProviders(prev => prev.filter(p => p.id !== id))

      return true
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete provider'
      setError(errorMessage)
      throw err
    }
  }, [])

  // Test provider connection
  const testProvider = useCallback(async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setError(null)
      const provider = await providerStorage.getProvider(id)
      if (!provider) {
        return {
          success: false,
          error: 'Provider not found'
        }
      }

      return await testProviderConnection(provider)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Test failed'
      return {
        success: false,
        error: errorMessage
      }
    }
  }, [])

  // Get active providers
  const activeProviders = providers.filter(p => p.enabled)

  // Get provider by ID from local state
  const getProviderById = useCallback((id: string): Provider | undefined => {
    return providers.find(p => p.id === id)
  }, [providers])

  // Get providers with available models
  const providersWithModels = providers.filter(p => p.models.length > 0 && p.enabled)

  // Toggle provider enabled status
  const toggleProvider = useCallback(async (id: string): Promise<boolean> => {
    const provider = getProviderById(id)
    if (!provider) return false

    try {
      await updateProvider(id, { enabled: !provider.enabled })
      return true
    } catch {
      return false
    }
  }, [getProviderById, updateProvider])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    providers,
    activeProviders,
    providersWithModels,
    loading,
    error,
    createProvider,
    updateProvider,
    deleteProvider,
    testProvider,
    getProviderById,
    toggleProvider,
    clearError,
    refreshProviders,
  }
}