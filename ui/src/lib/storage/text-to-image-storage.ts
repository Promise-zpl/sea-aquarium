import { indexedDBManager } from './indexed-db'
import type {
  TextToImageConfig,
  TextToImageGeneration,
  TextToImageHistory
} from '@/types/text-to-image'
import {
  TEXT_TO_IMAGE_CONFIG_STORE,
  TEXT_TO_IMAGE_HISTORY_STORE,
  DEFAULT_TEXT_TO_IMAGE_CONFIG
} from '@/types/text-to-image'

/**
 * Text-to-Image storage management using IndexedDB
 */
export class TextToImageStorage {
  private static instance: TextToImageStorage
  private readonly CONFIG_KEY = 'config'
  private readonly MAX_HISTORY_ITEMS = 10

  constructor() {
    // Ensure database is initialized
    indexedDBManager.init().catch(console.error)
  }

  static getInstance(): TextToImageStorage {
    if (!TextToImageStorage.instance) {
      TextToImageStorage.instance = new TextToImageStorage()
    }
    return TextToImageStorage.instance
  }

  // API Configuration Management
  async saveConfig(config: TextToImageConfig): Promise<void> {
    try {
      await indexedDBManager.set(TEXT_TO_IMAGE_CONFIG_STORE, this.CONFIG_KEY, config)
    } catch (error) {
      console.error('Failed to save text-to-image config:', error)
      throw error
    }
  }

  async getConfig(): Promise<TextToImageConfig> {
    try {
      const config = await indexedDBManager.get<TextToImageConfig>(
        TEXT_TO_IMAGE_CONFIG_STORE,
        this.CONFIG_KEY
      )
      return config || DEFAULT_TEXT_TO_IMAGE_CONFIG
    } catch (error) {
      console.error('Failed to get text-to-image config:', error)
      return DEFAULT_TEXT_TO_IMAGE_CONFIG
    }
  }

  // Generation History Management
  async saveGeneration(generation: TextToImageGeneration): Promise<void> {
    try {
      await indexedDBManager.set(TEXT_TO_IMAGE_HISTORY_STORE, generation.id, generation)
      await this.cleanupOldHistory()
    } catch (error) {
      console.error('Failed to save text-to-image generation:', error)
      throw error
    }
  }

  async getGeneration(id: string): Promise<TextToImageGeneration | null> {
    try {
      return await indexedDBManager.get<TextToImageGeneration>(
        TEXT_TO_IMAGE_HISTORY_STORE,
        id
      )
    } catch (error) {
      console.error('Failed to get text-to-image generation:', error)
      return null
    }
  }

  async getAllGenerations(): Promise<TextToImageGeneration[]> {
    try {
      const generations = await indexedDBManager.getAll<TextToImageGeneration>(
        TEXT_TO_IMAGE_HISTORY_STORE
      )
      // Sort by timestamp in descending order (newest first)
      return generations.sort((a, b) => b.timestamp - a.timestamp)
    } catch (error) {
      console.error('Failed to get all text-to-image generations:', error)
      return []
    }
  }

  async getRecentGenerations(limit: number = 10): Promise<TextToImageGeneration[]> {
    try {
      const allGenerations = await this.getAllGenerations()
      return allGenerations.slice(0, limit)
    } catch (error) {
      console.error('Failed to get recent text-to-image generations:', error)
      return []
    }
  }

  async deleteGeneration(id: string): Promise<void> {
    try {
      await indexedDBManager.remove(TEXT_TO_IMAGE_HISTORY_STORE, id)
    } catch (error) {
      console.error('Failed to delete text-to-image generation:', error)
      throw error
    }
  }

  async clearAllGenerations(): Promise<void> {
    try {
      await indexedDBManager.clear(TEXT_TO_IMAGE_HISTORY_STORE)
    } catch (error) {
      console.error('Failed to clear text-to-image generations:', error)
      throw error
    }
  }

  // Search functionality
  async searchGenerations(query: string): Promise<TextToImageGeneration[]> {
    try {
      const allGenerations = await this.getAllGenerations()
      const lowerQuery = query.toLowerCase()

      return allGenerations.filter(generation =>
        generation.prompt.toLowerCase().includes(lowerQuery) ||
        (generation.negativePrompt &&
         generation.negativePrompt.toLowerCase().includes(lowerQuery))
      )
    } catch (error) {
      console.error('Failed to search text-to-image generations:', error)
      return []
    }
  }

  // Statistics
  async getGenerationCount(): Promise<number> {
    try {
      const allGenerations = await this.getAllGenerations()
      return allGenerations.length
    } catch (error) {
      console.error('Failed to get generation count:', error)
      return 0
    }
  }

  // Private helper methods
  private async cleanupOldHistory(): Promise<void> {
    try {
      const allGenerations = await this.getAllGenerations()

      if (allGenerations.length > this.MAX_HISTORY_ITEMS) {
        // Sort by timestamp and keep only the newest items
        const sortedGenerations = allGenerations.sort((a, b) => b.timestamp - a.timestamp)
        const toDelete = sortedGenerations.slice(this.MAX_HISTORY_ITEMS)

        for (const generation of toDelete) {
          await indexedDBManager.remove(TEXT_TO_IMAGE_HISTORY_STORE, generation.id)
        }
      }
    } catch (error) {
      console.error('Failed to cleanup old history:', error)
    }
  }

  // Export/Import functionality
  async exportHistory(): Promise<TextToImageHistory> {
    try {
      const generations = await this.getAllGenerations()
      return { generations }
    } catch (error) {
      console.error('Failed to export text-to-image history:', error)
      throw error
    }
  }

  async importHistory(history: TextToImageHistory): Promise<void> {
    try {
      // Clear existing history first
      await this.clearAllGenerations()

      // Import all generations
      for (const generation of history.generations) {
        await indexedDBManager.set(TEXT_TO_IMAGE_HISTORY_STORE, generation.id, generation)
      }

      // Cleanup to enforce max items limit
      await this.cleanupOldHistory()
    } catch (error) {
      console.error('Failed to import text-to-image history:', error)
      throw error
    }
  }
}

// Export singleton instance
export const textToImageStorage = TextToImageStorage.getInstance()