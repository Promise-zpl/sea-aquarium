import type { TextToVideoConfig, TextToVideoGeneration, TextToVideoStorage } from '@/types/text-to-video'

class TextToVideoStorageManager implements TextToVideoStorage {
  private readonly CONFIG_KEY = 'textToVideo_config'
  private readonly GENERATIONS_KEY = 'textToVideo_generations'
  private readonly MAX_GENERATIONS = 100

  // Config operations
  async getConfig(): Promise<TextToVideoConfig> {
    if (typeof window === 'undefined') {
      return { apiUrl: '', apiKey: '' }
    }

    try {
      const stored = localStorage.getItem(this.CONFIG_KEY)
      if (stored) {
        return JSON.parse(stored)
      }
    } catch (error) {
      console.error('Failed to get config from storage:', error)
    }

    return { apiUrl: '', apiKey: '' }
  }

  async saveConfig(config: TextToVideoConfig): Promise<void> {
    if (typeof window === 'undefined') {
      return
    }

    try {
      localStorage.setItem(this.CONFIG_KEY, JSON.stringify(config))
    } catch (error) {
      console.error('Failed to save config to storage:', error)
      throw new Error('Failed to save config')
    }
  }

  // Generation operations
  async saveGeneration(generation: TextToVideoGeneration): Promise<void> {
    if (typeof window === 'undefined') {
      return
    }

    try {
      const generations = await this.getRecentGenerations(this.MAX_GENERATIONS - 1)
      const updatedGenerations = [generation, ...generations].slice(0, this.MAX_GENERATIONS)
      localStorage.setItem(this.GENERATIONS_KEY, JSON.stringify(updatedGenerations))
    } catch (error) {
      console.error('Failed to save generation:', error)
      throw new Error('Failed to save generation')
    }
  }

  async getGeneration(id: string): Promise<TextToVideoGeneration | null> {
    if (typeof window === 'undefined') {
      return null
    }

    try {
      const generations = await this.getRecentGenerations()
      return generations.find(g => g.id === id) || null
    } catch (error) {
      console.error('Failed to get generation:', error)
      return null
    }
  }

  async deleteGeneration(id: string): Promise<void> {
    if (typeof window === 'undefined') {
      return
    }

    try {
      const generations = await this.getRecentGenerations()
      const updatedGenerations = generations.filter(g => g.id !== id)
      localStorage.setItem(this.GENERATIONS_KEY, JSON.stringify(updatedGenerations))
    } catch (error) {
      console.error('Failed to delete generation:', error)
      throw new Error('Failed to delete generation')
    }
  }

  async getRecentGenerations(limit: number = 10): Promise<TextToVideoGeneration[]> {
    if (typeof window === 'undefined') {
      return []
    }

    try {
      const stored = localStorage.getItem(this.GENERATIONS_KEY)
      if (stored) {
        const generations: TextToVideoGeneration[] = JSON.parse(stored)
        return generations
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, limit)
      }
    } catch (error) {
      console.error('Failed to get generations from storage:', error)
    }

    return []
  }

  async searchGenerations(query: string): Promise<TextToVideoGeneration[]> {
    if (typeof window === 'undefined') {
      return []
    }

    try {
      const generations = await this.getRecentGenerations(this.MAX_GENERATIONS)
      const lowercaseQuery = query.toLowerCase()

      return generations.filter(generation =>
        generation.prompt.toLowerCase().includes(lowercaseQuery) ||
        generation.negativePrompt?.toLowerCase().includes(lowercaseQuery)
      )
    } catch (error) {
      console.error('Failed to search generations:', error)
      return []
    }
  }

  async clearAllGenerations(): Promise<void> {
    if (typeof window === 'undefined') {
      return
    }

    try {
      localStorage.removeItem(this.GENERATIONS_KEY)
    } catch (error) {
      console.error('Failed to clear generations:', error)
      throw new Error('Failed to clear generations')
    }
  }

  async getGenerationCount(): Promise<number> {
    if (typeof window === 'undefined') {
      return 0
    }

    try {
      const generations = await this.getRecentGenerations(this.MAX_GENERATIONS)
      return generations.length
    } catch (error) {
      console.error('Failed to get generation count:', error)
      return 0
    }
  }
}

// Export singleton instance
export const textToVideoStorage = new TextToVideoStorageManager()