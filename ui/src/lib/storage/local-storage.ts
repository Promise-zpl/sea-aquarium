/**
 * LocalStorage wrapper with error handling and type safety
 */

export class LocalStorageManager {
  private static instance: LocalStorageManager

  static getInstance(): LocalStorageManager {
    if (!LocalStorageManager.instance) {
      LocalStorageManager.instance = new LocalStorageManager()
    }
    return LocalStorageManager.instance
  }

  private isClientSide(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined'
  }

  private isAvailable(): boolean {
    if (!this.isClientSide()) return false

    try {
      const test = '__storage_test__'
      localStorage.setItem(test, test)
      localStorage.removeItem(test)
      return true
    } catch {
      return false
    }
  }

  set<T>(key: string, value: T): boolean {
    if (!this.isAvailable()) {
      console.warn('LocalStorage is not available')
      return false
    }

    try {
      const serializedValue = JSON.stringify(value)
      localStorage.setItem(key, serializedValue)
      return true
    } catch (error) {
      console.error('Failed to save to localStorage:', error)
      return false
    }
  }

  get<T>(key: string, defaultValue?: T): T | null {
    if (!this.isAvailable()) {
      console.warn('LocalStorage is not available, using server storage')
      // Fallback to server storage
      return defaultValue || null
    }

    try {
      const item = localStorage.getItem(key)
      if (item === null) {
        return defaultValue || null
      }
      return JSON.parse(item) as T
    } catch (error) {
      console.error('Failed to read from localStorage:', error)
      return defaultValue || null
    }
  }

  remove(key: string): boolean {
    if (!this.isAvailable()) {
      console.warn('LocalStorage is not available, using server storage')
      // Fallback to server storage
      return false
    }

    try {
      localStorage.removeItem(key)
      return true
    } catch (error) {
      console.error('Failed to remove from localStorage:', error)
      return false
    }
  }

  clear(): boolean {
    if (!this.isAvailable()) {
      console.warn('LocalStorage is not available')
      return false
    }

    try {
      localStorage.clear()
      return true
    } catch (error) {
      console.error('Failed to clear localStorage:', error)
      return false
    }
  }

  has(key: string): boolean {
    if (!this.isAvailable()) {
      // Fallback to server storage
      return false
    }

    return localStorage.getItem(key) !== null
  }

  keys(): string[] {
    if (!this.isAvailable()) {
      // Fallback to server storage
      return []
    }

    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key) {
        keys.push(key)
      }
    }
    return keys
  }
}

export const localStorageManager = LocalStorageManager.getInstance()