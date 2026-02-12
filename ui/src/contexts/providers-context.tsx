'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { Provider } from '@/types'
import { providerStorage } from '@/lib/storage'

interface ProvidersContextType {
  providers: Provider[]
  loading: boolean
  error: string | null
  refreshProviders: () => Promise<void>
  createProvider: (provider: Omit<Provider, 'id'>) => Promise<Provider | null>
  updateProvider: (id: string, data: Partial<Provider>) => Promise<Provider | null>
  deleteProvider: (id: string) => Promise<boolean>
  testProvider: (id: string) => Promise<{ success: boolean; error?: string }>
  getProviderById: (id: string) => Provider | undefined
  toggleProvider: (id: string) => Promise<boolean>
  activeProviders: Provider[]
  providersWithModels: Provider[]
}

const ProvidersContext = createContext<ProvidersContextType | undefined>(undefined)

export function useProvidersContext() {
  const context = useContext(ProvidersContext)
  if (context === undefined) {
    throw new Error('useProvidersContext must be used within a ProvidersProvider')
  }
  return context
}

interface ProvidersProviderProps {
  children: ReactNode
}

export function ProvidersProvider({ children }: ProvidersProviderProps) {
  const [providers, setProviders] = useState<Provider[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [initialized, setInitialized] = useState(false)

  // Global request deduplication
  const loadProviders = async () => {
    if (loading) return // Prevent concurrent requests

    try {
      setLoading(true)
      setError(null)

      // Use providerStorage which handles localStorage, IndexedDB, and server storage
      const storedProviders = await providerStorage.getProviders()
      setProviders(storedProviders)

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load providers'
      setError(errorMessage)
      setProviders([])
    } finally {
      setLoading(false)
    }
  }

  // Initialize providers on mount
  useEffect(() => {
    if (!initialized) {
      setInitialized(true)
      loadProviders()
    }
  }, [initialized])

  const createProvider = async (data: Omit<Provider, 'id'>): Promise<Provider | null> => {
    try {
      setError(null)

      // Use providerStorage to create the provider
      const newProvider = await providerStorage.createProvider(data)

      // Update local state
      setProviders(prev => [...prev, newProvider])

      return newProvider
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create provider'
      setError(errorMessage)
      throw err
    }
  }

  const updateProvider = async (id: string, data: Partial<Provider>): Promise<Provider | null> => {
    try {
      setError(null)

      // Use providerStorage to update the provider
      const updatedProvider = await providerStorage.updateProvider(id, data)
      if (!updatedProvider) {
        throw new Error('Provider not found')
      }

      // Update local state
      setProviders(prev => prev.map(p => p.id === id ? updatedProvider : p))

      return updatedProvider
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update provider'
      setError(errorMessage)
      throw err
    }
  }

  const deleteProvider = async (id: string): Promise<boolean> => {
    try {
      setError(null)

      // Use providerStorage to delete the provider
      const success = await providerStorage.deleteProvider(id)
      if (!success) {
        throw new Error('Provider not found')
      }

      // Update local state
      setProviders(prev => prev.filter(p => p.id !== id))

      return true
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete provider'
      setError(errorMessage)
      throw err
    }
  }

  const testProvider = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setError(null)
      // Get provider data to send in request body (for server-side access)
      // This is necessary because server-side API routes can't access client-side storage
      const provider = providers.find(p => p.id === id)
      const response = await fetch(`/api/providers/${id}/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(provider ? { provider } : {}),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return {
          success: false,
          error: errorData.error || `Test failed: ${response.statusText}`
        }
      }

      const result = await response.json()
      return {
        success: result.success,
        error: result.error
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Test failed'
      return {
        success: false,
        error: errorMessage
      }
    }
  }

  const refreshProviders = async () => {
    setInitialized(false) // Reset to force reload
  }

  const getProviderById = (id: string): Provider | undefined => {
    return providers.find(p => p.id === id)
  }

  const toggleProvider = async (id: string): Promise<boolean> => {
    const provider = getProviderById(id)
    if (!provider) return false

    try {
      await updateProvider(id, { enabled: !provider.enabled })
      return true
    } catch {
      return false
    }
  }

  // Computed values
  const activeProviders = providers.filter(p => p.enabled)
  const providersWithModels = providers.filter(p => p.models.length > 0 && p.enabled)

  const value: ProvidersContextType = {
    providers,
    loading,
    error,
    refreshProviders,
    createProvider,
    updateProvider,
    deleteProvider,
    testProvider,
    getProviderById,
    toggleProvider,
    activeProviders,
    providersWithModels,
  }

  return (
    <ProvidersContext.Provider value={value}>
      {children}
    </ProvidersContext.Provider>
  )
}