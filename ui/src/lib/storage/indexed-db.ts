/**
 * IndexedDB wrapper for storing large amounts of data like chat history
 */

export class IndexedDBManager {
  private static instance: IndexedDBManager
  private db: IDBDatabase | null = null
  private readonly dbName = 'ai-playground-db'
  private readonly version = 2
  private isServer: boolean

  constructor() {
    this.isServer = typeof window === 'undefined' || typeof indexedDB === 'undefined'
  }

  static getInstance(): IndexedDBManager {
    if (!IndexedDBManager.instance) {
      IndexedDBManager.instance = new IndexedDBManager()
    }
    return IndexedDBManager.instance
  }

  async init(): Promise<void> {
    if (this.db || this.isServer) {
      return
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version)

      request.onerror = () => {
        console.error('Failed to open IndexedDB')
        reject(new Error('Failed to open IndexedDB'))
      }

      request.onsuccess = () => {
        this.db = request.result
        resolve()
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result

        // Create object stores
        if (!db.objectStoreNames.contains('providers')) {
          db.createObjectStore('providers')
        }
        if (!db.objectStoreNames.contains('chatSessions')) {
          db.createObjectStore('chatSessions')
        }
        if (!db.objectStoreNames.contains('comparisonSessions')) {
          db.createObjectStore('comparisonSessions')
        }
        if (!db.objectStoreNames.contains('evaluations')) {
          db.createObjectStore('evaluations')
        }
        if (!db.objectStoreNames.contains('favorites')) {
          db.createObjectStore('favorites')
        }

        // Create text-to-image object stores
        if (!db.objectStoreNames.contains('textToImageConfig')) {
          db.createObjectStore('textToImageConfig')
        }
        if (!db.objectStoreNames.contains('textToImageHistory')) {
          const historyStore = db.createObjectStore('textToImageHistory', { keyPath: 'id' })
          // Create index for timestamp to support sorting and pagination
          historyStore.createIndex('timestamp', 'timestamp', { unique: false })
        }
      }
    })
  }

  private async getObjectStore(storeName: string, mode: IDBTransactionMode = 'readonly'): Promise<IDBObjectStore> {
    if (!this.db) {
      await this.init()
    }

    if (!this.db) {
      throw new Error('Database not initialized')
    }

    const transaction = this.db.transaction(storeName, mode)
    return transaction.objectStore(storeName)
  }

  async set(storeName: string, key: string, value: any): Promise<void> {
    if (this.isServer) {
      // Fallback to server storage
      return Promise.reject(new Error("Server-side storage not supported"))
    }

    const store = await this.getObjectStore(storeName, 'readwrite')
    return new Promise((resolve, reject) => {
      const request = store.put(value, key)
      request.onerror = () => reject(new Error(`Failed to save to ${storeName}`))
      request.onsuccess = () => resolve()
    })
  }

  async get<T>(storeName: string, key: string): Promise<T | null> {
    if (this.isServer) {
      // Fallback to server storage
      return Promise.reject(new Error("Server-side storage not supported"))
    }

    const store = await this.getObjectStore(storeName)
    return new Promise((resolve, reject) => {
      const request = store.get(key)
      request.onerror = () => reject(new Error(`Failed to read from ${storeName}`))
      request.onsuccess = () => resolve(request.result || null)
    })
  }

  async remove(storeName: string, key: string): Promise<void> {
    if (this.isServer) {
      // Fallback to server storage
      return Promise.reject(new Error("Server-side storage not supported"))
    }

    const store = await this.getObjectStore(storeName, 'readwrite')
    return new Promise((resolve, reject) => {
      const request = store.delete(key)
      request.onerror = () => reject(new Error(`Failed to delete from ${storeName}`))
      request.onsuccess = () => resolve()
    })
  }

  async clear(storeName: string): Promise<void> {
    if (this.isServer) {
      // Fallback to server storage
      return Promise.reject(new Error("Server-side storage not supported"))
    }

    const store = await this.getObjectStore(storeName, 'readwrite')
    return new Promise((resolve, reject) => {
      const request = store.clear()
      request.onerror = () => reject(new Error(`Failed to clear ${storeName}`))
      request.onsuccess = () => resolve()
    })
  }

  async getAll<T>(storeName: string): Promise<T[]> {
    if (this.isServer) {
      // Fallback to server storage
      return Promise.reject(new Error("Server-side storage not supported"))
    }

    const store = await this.getObjectStore(storeName)
    return new Promise((resolve, reject) => {
      const request = store.getAll()
      request.onerror = () => reject(new Error(`Failed to read all from ${storeName}`))
      request.onsuccess = () => resolve(request.result || [])
    })
  }

  async getAllKeys(storeName: string): Promise<string[]> {
    if (this.isServer) {
      // Fallback to server storage
      return Promise.reject(new Error("Server-side storage not supported"))
    }

    const store = await this.getObjectStore(storeName)
    return new Promise((resolve, reject) => {
      const request = store.getAllKeys()
      request.onerror = () => reject(new Error(`Failed to read all keys from ${storeName}`))
      request.onsuccess = () => resolve(request.result as string[] || [])
    })
  }

  async has(storeName: string, key: string): Promise<boolean> {
    if (this.isServer) {
      // Fallback to server storage
      return Promise.reject(new Error("Server-side storage not supported"))
    }

    const store = await this.getObjectStore(storeName)
    return new Promise((resolve, reject) => {
      const request = store.get(key)
      request.onerror = () => reject(new Error(`Failed to check key in ${storeName}`))
      request.onsuccess = () => resolve(request.result !== undefined)
    })
  }
}

export const indexedDBManager = IndexedDBManager.getInstance()