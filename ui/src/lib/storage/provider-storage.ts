import { Provider, Model, CreateProviderRequest, UpdateProviderRequest } from '@/types/provider'
import { indexedDBManager } from './indexed-db'
import { generateUUID } from '../crypto-polyfill'

export class ProviderStorage {
  private readonly storageKey = 'ai-playground-providers'
  private readonly storeName = 'providers'

  async getProviders(): Promise<Provider[]> {
    try {
      // On client side, try IndexedDB first as primary storage
      if (this.isClientSide()) {
        await indexedDBManager.init()
        const providers = await indexedDBManager.getAll<Provider>(this.storeName)
        if (providers.length > 0) {
          return providers
        }
      }

      // Fallback to localStorage if IndexedDB is empty
      if (this.isClientSide()) {
        const localData = localStorage.getItem(this.storageKey)
        if (localData) {
          try {
            const localProviders = JSON.parse(localData) as Provider[]
            if (localProviders && localProviders.length > 0) {
              // Migrate to IndexedDB for future use
              await this.saveProviders(localProviders)
              return localProviders
            }
          } catch (error) {
            console.warn('Failed to parse localStorage data:', error)
          }
        }
      }
    } catch (error) {
      console.error('Failed to read from client storage:', error)
      return []
    }

    return []
  }

  private isClientSide(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined'
  }

  async getProvider(id: string): Promise<Provider | null> {
    try {
      await indexedDBManager.init()
      const provider = await indexedDBManager.get<Provider>(this.storeName, id)
      if (provider) {
        return provider
      }
    } catch (error) {
      console.warn('Failed to read from IndexedDB, falling back to localStorage:', error)
    }

    const providers = await this.getProviders()
    return providers.find(p => p.id === id) || null
  }

  async createProvider(data: CreateProviderRequest): Promise<Provider> {
    try {
      const provider: Provider = {
        id: generateUUID(),
        name: data.name,
        baseUrl: data.baseUrl,
        apiKey: data.apiKey,
        models: data.models || [],
        enabled: data.enabled ?? true,
        description: data.description,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }

      const providers = await this.getProviders()
      const updatedProviders = [...providers, provider]

      await this.saveProviders(updatedProviders)
      return provider
    } catch (error) {
      console.error('[providerStorage] createProvider failed', error)
      throw error
    }
  }

  async updateProvider(id: string, data: UpdateProviderRequest): Promise<Provider | null> {
    const providers = await this.getProviders()
    const index = providers.findIndex(p => p.id === id)

    if (index === -1) {
      return null
    }

    const updatedProvider: Provider = {
      ...providers[index],
      ...data,
      updatedAt: Date.now(),
    }

    providers[index] = updatedProvider
    await this.saveProviders(providers)
    return updatedProvider
  }

  async deleteProvider(id: string): Promise<boolean> {
    const providers = await this.getProviders()
    const filteredProviders = providers.filter(p => p.id !== id)

    if (filteredProviders.length === providers.length) {
      return false
    }

    await this.saveProviders(filteredProviders)
    return true
  }

  async updateProviderModels(id: string, models: string[]): Promise<boolean> {
    const providers = await this.getProviders()
    const index = providers.findIndex(p => p.id === id)

    if (index === -1) {
      return false
    }

    providers[index] = {
      ...providers[index],
      models,
      updatedAt: Date.now(),
    }

    await this.saveProviders(providers)
    return true
  }

  private async saveProviders(providers: Provider[]): Promise<void> {
    const isClient = this.isClientSide()

    try {
      if (isClient) {
        // On client side, use IndexedDB as primary storage
        try {
          await indexedDBManager.init()
          await indexedDBManager.clear(this.storeName)

          for (const provider of providers) {
            await indexedDBManager.set(this.storeName, provider.id, provider)
          }
        } catch (error) {
          console.warn('Failed to save to IndexedDB, falling back to localStorage:', error)

          // Fallback to localStorage only if IndexedDB fails
          try {
            localStorage.setItem(this.storageKey, JSON.stringify(providers))
          } catch (localStorageError) {
            console.error('Failed to save to localStorage as well:', localStorageError)
          }
        }
      }
    } catch (error) {
      console.error('Failed to save providers to any storage:', error)
      throw error
    }
  }

  async clearAll(): Promise<void> {
    try {
      // Clear IndexedDB first
      await indexedDBManager.init()
      await indexedDBManager.clear(this.storeName)

      // Also clear localStorage as fallback
      localStorage.removeItem(this.storageKey)
    } catch (error) {
      console.warn('Failed to clear IndexedDB, clearing localStorage:', error)
      localStorage.removeItem(this.storageKey)
    }
  }
}

export const providerStorage = new ProviderStorage()