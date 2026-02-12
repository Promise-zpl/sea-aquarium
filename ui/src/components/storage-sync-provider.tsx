'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

interface StorageSyncContextType {
  isSynced: boolean
  syncStorage: () => Promise<void>
}

const StorageSyncContext = createContext<StorageSyncContextType | undefined>(undefined)

interface StorageSyncProviderProps {
  children: ReactNode
}

export function StorageSyncProvider({ children }: StorageSyncProviderProps) {
  const [isSynced, setIsSynced] = useState(false)
  const [mounted, setMounted] = useState(false)

  const syncStorage = async () => {
    try {
      // On client side, ensure storage is properly initialized
      if (typeof window !== 'undefined' && mounted) {
        // Dynamically import providerStorage to avoid SSR issues
        const { providerStorage } = await import('@/lib/storage/provider-storage')
        await providerStorage.getProviders()
        setIsSynced(true)
      }
    } catch (error) {
      console.error('Failed to sync storage:', error)
      // Still set as synced to avoid blocking the app
      setIsSynced(true)
    }
  }

  useEffect(() => {
    // Mark component as mounted
    setMounted(true)
  }, [])

  useEffect(() => {
    // Only run on client side after mounting
    if (mounted && typeof window !== 'undefined') {
      syncStorage()
    }
  }, [mounted])

  return (
    <StorageSyncContext.Provider value={{ isSynced, syncStorage }}>
      {children}
    </StorageSyncContext.Provider>
  )
}

export function useStorageSync() {
  const context = useContext(StorageSyncContext)
  if (context === undefined) {
    throw new Error('useStorageSync must be used within a StorageSyncProvider')
  }
  return context
}