import { openDB, DBSchema, IDBPDatabase } from 'idb'
import type {
  ImageToImageConfig,
  ImageToImageGeneration,
  ImageToImageHistory
} from '@/types/image-to-image'
import {
  IMAGE_TO_IMAGE_DB_NAME,
  IMAGE_TO_IMAGE_DB_VERSION,
  IMAGE_TO_IMAGE_CONFIG_STORE,
  IMAGE_TO_IMAGE_HISTORY_STORE,
  DEFAULT_IMAGE_TO_IMAGE_CONFIG
} from '@/types/image-to-image'

interface ImageToImageDB extends DBSchema {
  [IMAGE_TO_IMAGE_CONFIG_STORE]: {
    key: string
    value: ImageToImageConfig
  }
  [IMAGE_TO_IMAGE_HISTORY_STORE]: {
    key: string
    value: ImageToImageHistory
  }
}

class ImageToImageStorage {
  private db: IDBPDatabase<ImageToImageDB> | null = null

  // 初始化数据库
  private async initDB(): Promise<IDBPDatabase<ImageToImageDB>> {
    if (this.db) return this.db

    this.db = await openDB<ImageToImageDB>(IMAGE_TO_IMAGE_DB_NAME, IMAGE_TO_IMAGE_DB_VERSION, {
      upgrade(db) {
        // 创建配置存储
        if (!db.objectStoreNames.contains(IMAGE_TO_IMAGE_CONFIG_STORE)) {
          db.createObjectStore(IMAGE_TO_IMAGE_CONFIG_STORE)
        }

        // 创建历史记录存储
        if (!db.objectStoreNames.contains(IMAGE_TO_IMAGE_HISTORY_STORE)) {
          db.createObjectStore(IMAGE_TO_IMAGE_HISTORY_STORE)
        }
      },
    })

    return this.db
  }

  // 保存配置
  async saveConfig(config: ImageToImageConfig): Promise<void> {
    try {
      const db = await this.initDB()
      await db.put(IMAGE_TO_IMAGE_CONFIG_STORE, config, 'config')
    } catch (error) {
      console.error('Failed to save image-to-image config:', error)
      throw error
    }
  }

  // 获取配置
  async getConfig(): Promise<ImageToImageConfig> {
    try {
      const db = await this.initDB()
      const config = await db.get(IMAGE_TO_IMAGE_CONFIG_STORE, 'config')
      return config || DEFAULT_IMAGE_TO_IMAGE_CONFIG
    } catch (error) {
      console.error('Failed to get image-to-image config:', error)
      return DEFAULT_IMAGE_TO_IMAGE_CONFIG
    }
  }

  // 保存生成记录
  async saveGeneration(generation: ImageToImageGeneration): Promise<void> {
    try {
      const db = await this.initDB()
      const history = await this.getHistory()

      // 添加新记录到开头
      history.generations.unshift(generation)

      // 只保留最近10条记录
      if (history.generations.length > 10) {
        history.generations = history.generations.slice(0, 10)
      }

      await db.put(IMAGE_TO_IMAGE_HISTORY_STORE, history, 'history')
    } catch (error) {
      console.error('Failed to save image-to-image generation:', error)
      throw error
    }
  }

  // 获取历史记录
  async getHistory(): Promise<ImageToImageHistory> {
    try {
      const db = await this.initDB()
      const history = await db.get(IMAGE_TO_IMAGE_HISTORY_STORE, 'history')
      return history || { generations: [] }
    } catch (error) {
      console.error('Failed to get image-to-image history:', error)
      return { generations: [] }
    }
  }

  // 获取最近的生成记录
  async getRecentGenerations(limit: number = 10): Promise<ImageToImageGeneration[]> {
    try {
      const history = await this.getHistory()
      return history.generations.slice(0, limit)
    } catch (error) {
      console.error('Failed to get recent image-to-image generations:', error)
      return []
    }
  }

  // 删除生成记录
  async deleteGeneration(generationId: string): Promise<void> {
    try {
      const db = await this.initDB()
      const history = await this.getHistory()

      history.generations = history.generations.filter(gen => gen.id !== generationId)

      await db.put(IMAGE_TO_IMAGE_HISTORY_STORE, history, 'history')
    } catch (error) {
      console.error('Failed to delete image-to-image generation:', error)
      throw error
    }
  }

  // 清空所有生成记录
  async clearAllGenerations(): Promise<void> {
    try {
      const db = await this.initDB()
      await db.put(IMAGE_TO_IMAGE_HISTORY_STORE, { generations: [] }, 'history')
    } catch (error) {
      console.error('Failed to clear image-to-image generations:', error)
      throw error
    }
  }

  // 搜索生成记录
  async searchGenerations(query: string): Promise<ImageToImageGeneration[]> {
    try {
      const history = await this.getHistory()
      const lowerQuery = query.toLowerCase()

      return history.generations.filter(gen =>
        gen.prompt.toLowerCase().includes(lowerQuery) ||
        (gen.negativePrompt && gen.negativePrompt.toLowerCase().includes(lowerQuery))
      )
    } catch (error) {
      console.error('Failed to search image-to-image generations:', error)
      return []
    }
  }

  // 获取生成记录总数
  async getGenerationCount(): Promise<number> {
    try {
      const history = await this.getHistory()
      return history.generations.length
    } catch (error) {
      console.error('Failed to get image-to-image generation count:', error)
      return 0
    }
  }

  // 清理过期数据（可选实现）
  async cleanupExpiredData(daysOld: number = 30): Promise<void> {
    try {
      const db = await this.initDB()
      const history = await this.getHistory()
      const cutoffTime = Date.now() - (daysOld * 24 * 60 * 60 * 1000)

      // 只保留最近30天的记录
      history.generations = history.generations.filter(gen => gen.timestamp > cutoffTime)

      await db.put(IMAGE_TO_IMAGE_HISTORY_STORE, history, 'history')
    } catch (error) {
      console.error('Failed to cleanup expired image-to-image data:', error)
      throw error
    }
  }
}

// 创建单例实例
export const imageToImageStorage = new ImageToImageStorage()

// 导出类型
export type { ImageToImageStorage }