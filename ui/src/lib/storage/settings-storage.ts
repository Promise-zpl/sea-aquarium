import { Settings, UserPreferences, MessageEvaluation } from '@/types'
import { localStorageManager } from './local-storage'
import { indexedDBManager } from './indexed-db'
import { generateUUID } from '../crypto-polyfill'

export class SettingsStorage {
  private readonly settingsKey = 'ai-playground-settings'
  private readonly preferencesKey = 'ai-playground-preferences'
  private readonly evaluationsStore = 'evaluations'
  private readonly favoritesStore = 'favorites'

  // Settings
  getSettings(): Settings {
    return localStorageManager.get<Settings>(this.settingsKey, {
      theme: 'system',
      language: 'en',
      streamEnabled: true,
      showTokenCount: true,
    })!
  }

  saveSettings(settings: Settings): void {
    localStorageManager.set(this.settingsKey, settings)
  }

  // User Preferences
  getUserPreferences(): UserPreferences {
    return localStorageManager.get<UserPreferences>(this.preferencesKey, {
      settings: this.getSettings(),
      favoriteMessages: [],
      recentProviders: [],
      customPrompts: [],
    })!
  }

  saveUserPreferences(preferences: UserPreferences): void {
    localStorageManager.set(this.preferencesKey, preferences)
    // Also save settings separately for easier access
    this.saveSettings(preferences.settings)
  }

  addRecentProvider(providerId: string): void {
    const preferences = this.getUserPreferences()
    const recentProviders = preferences.recentProviders.filter(id => id !== providerId)
    recentProviders.unshift(providerId)

    // Keep only the last 5 providers
    preferences.recentProviders = recentProviders.slice(0, 5)

    this.saveUserPreferences(preferences)
  }

  // Message Evaluations
  async saveEvaluation(evaluation: MessageEvaluation): Promise<void> {
    try {
      await indexedDBManager.init()
      await indexedDBManager.set(this.evaluationsStore, evaluation.messageId, evaluation)
    } catch (error) {
      console.warn('Failed to save evaluation to IndexedDB, falling back to localStorage:', error)
      const key = `evaluation-${evaluation.messageId}`
      localStorageManager.set(key, evaluation)
    }
  }

  async getEvaluation(messageId: string): Promise<MessageEvaluation | null> {
    try {
      await indexedDBManager.init()
      return await indexedDBManager.get<MessageEvaluation>(this.evaluationsStore, messageId)
    } catch (error) {
      console.warn('Failed to read evaluation from IndexedDB, falling back to localStorage:', error)
      const key = `evaluation-${messageId}`
      return localStorageManager.get<MessageEvaluation>(key)
    }
  }

  async getAllEvaluations(): Promise<MessageEvaluation[]> {
    try {
      await indexedDBManager.init()
      return await indexedDBManager.getAll<MessageEvaluation>(this.evaluationsStore)
    } catch (error) {
      console.warn('Failed to read evaluations from IndexedDB:', error)
      return []
    }
  }

  // Message Favorites
  async addToFavorites(messageId: string): Promise<void> {
    const favorite = {
      messageId,
      isFavorite: true,
      timestamp: new Date(),
    }

    try {
      await indexedDBManager.init()
      await indexedDBManager.set(this.favoritesStore, messageId, favorite)
    } catch (error) {
      console.warn('Failed to save favorite to IndexedDB, falling back to localStorage:', error)
      const key = `favorite-${messageId}`
      localStorageManager.set(key, favorite)
    }

    // Also update user preferences
    const preferences = this.getUserPreferences()
    if (!preferences.favoriteMessages.includes(messageId)) {
      preferences.favoriteMessages.push(messageId)
      this.saveUserPreferences(preferences)
    }
  }

  async removeFromFavorites(messageId: string): Promise<void> {
    try {
      await indexedDBManager.init()
      await indexedDBManager.remove(this.favoritesStore, messageId)
    } catch (error) {
      console.warn('Failed to remove favorite from IndexedDB, falling back to localStorage:', error)
      const key = `favorite-${messageId}`
      localStorageManager.remove(key)
    }

    // Also update user preferences
    const preferences = this.getUserPreferences()
    preferences.favoriteMessages = preferences.favoriteMessages.filter(id => id !== messageId)
    this.saveUserPreferences(preferences)
  }

  async isFavorite(messageId: string): Promise<boolean> {
    try {
      await indexedDBManager.init()
      return await indexedDBManager.has(this.favoritesStore, messageId)
    } catch (error) {
      console.warn('Failed to check favorite in IndexedDB, falling back to localStorage:', error)
      const key = `favorite-${messageId}`
      return localStorageManager.has(key)
    }
  }

  async getFavoriteMessages(): Promise<string[]> {
    try {
      await indexedDBManager.init()
      const keys = await indexedDBManager.getAllKeys(this.favoritesStore)
      return keys
    } catch (error) {
      console.warn('Failed to get favorites from IndexedDB:', error)
      const preferences = this.getUserPreferences()
      return preferences.favoriteMessages
    }
  }

  // Custom Prompts
  addCustomPrompt(name: string, content: string): void {
    const preferences = this.getUserPreferences()
    const prompt = {
      id: generateUUID(),
      name,
      content,
    }
    preferences.customPrompts.push(prompt)
    this.saveUserPreferences(preferences)
  }

  updateCustomPrompt(id: string, name: string, content: string): boolean {
    const preferences = this.getUserPreferences()
    const index = preferences.customPrompts.findIndex(p => p.id === id)

    if (index === -1) {
      return false
    }

    preferences.customPrompts[index] = { id, name, content }
    this.saveUserPreferences(preferences)
    return true
  }

  deleteCustomPrompt(id: string): boolean {
    const preferences = this.getUserPreferences()
    const filteredPrompts = preferences.customPrompts.filter(p => p.id !== id)

    if (filteredPrompts.length === preferences.customPrompts.length) {
      return false
    }

    preferences.customPrompts = filteredPrompts
    this.saveUserPreferences(preferences)
    return true
  }

  // Clear all data
  clearAllData(): void {
    localStorageManager.remove(this.settingsKey)
    localStorageManager.remove(this.preferencesKey)

    // Clear all evaluation and favorite keys from localStorage
    const keys = localStorageManager.keys()
    keys.forEach(key => {
      if (key.startsWith('evaluation-') || key.startsWith('favorite-')) {
        localStorageManager.remove(key)
      }
    })
  }
}

export const settingsStorage = new SettingsStorage()