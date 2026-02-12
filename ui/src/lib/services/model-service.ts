import { Provider, Model, ModelInfo } from '@/types'
import {
  generateModelId,
  parseModelId,
  generateModelsFromProviders,
  createModelInfo,
  findModel,
  groupModelsByProvider,
  filterAvailableModels
} from '@/lib/utils/model-utils'

/**
 * 模型管理服务类
 */
export class ModelService {
  private providers: Provider[] = []
  private models: Model[] = []

  /**
   * 设置提供商列表并生成模型
   */
  setProviders(providers: Provider[]) {
    this.providers = providers
    this.models = generateModelsFromProviders(providers)
    return this.models
  }

  /**
   * 获取所有模型
   */
  getAllModels(): Model[] {
    return [...this.models]
  }

  /**
   * 获取可用模型
   */
  getAvailableModels(): Model[] {
    return filterAvailableModels(this.models)
  }

  /**
   * 根据ID获取模型
   */
  getModelById(modelId: string): Model | undefined {
    return this.models.find(m => m.id === modelId)
  }

  /**
   * 根据提供商获取模型
   */
  getModelsByProvider(providerId: string): Model[] {
    return this.models.filter(m => m.providerId === providerId)
  }

  /**
   * 获取模型信息
   */
  getModelInfo(modelId: string): ModelInfo | null {
    const model = this.getModelById(modelId)
    if (!model) return null

    return {
      id: model.id,
      name: model.name,
      displayName: model.displayName,
      providerId: model.providerId,
      providerName: model.providerName
    }
  }

  /**
   * 验证模型选择是否有效
   */
  validateModelSelection(modelIds: string[]): {
    isValid: boolean
    invalidIds: string[]
    validModels: Model[]
  } {
    const validModels: Model[] = []
    const invalidIds: string[] = []

    for (const modelId of modelIds) {
      const model = this.getModelById(modelId)
      if (model && model.isAvailable) {
        validModels.push(model)
      } else {
        invalidIds.push(modelId)
      }
    }

    return {
      isValid: invalidIds.length === 0,
      invalidIds,
      validModels
    }
  }

  /**
   * 检查模型是否可用
   */
  isModelAvailable(modelId: string): boolean {
    const model = this.getModelById(modelId)
    return model ? model.isAvailable : false
  }

  /**
   * 获取模型统计信息
   */
  getModelStats(): {
    total: number
    available: number
    byProvider: Record<string, { total: number; available: number }>
  } {
    const byProvider: Record<string, { total: number; available: number }> = {}
    const grouped = groupModelsByProvider(this.models)

    Object.entries(grouped).forEach(([providerId, models]) => {
      byProvider[providerId] = {
        total: models.length,
        available: models.filter(m => m.isAvailable).length
      }
    })

    return {
      total: this.models.length,
      available: this.models.filter(m => m.isAvailable).length,
      byProvider
    }
  }

  /**
   * 搜索模型
   */
  searchModels(query: string): Model[] {
    if (!query.trim()) return this.getAvailableModels()

    const lowerQuery = query.toLowerCase()
    return this.getAvailableModels().filter(model =>
      model.name.toLowerCase().includes(lowerQuery) ||
      model.displayName.toLowerCase().includes(lowerQuery) ||
      model.providerName.toLowerCase().includes(lowerQuery) ||
      (model.description && model.description.toLowerCase().includes(lowerQuery))
    )
  }

  /**
   * 获取推荐模型
   */
  getRecommendedModels(limit: number = 6): Model[] {
    const available = this.getAvailableModels()

    // 推荐模型列表（按优先级排序）
    const recommendedNames = [
      'gpt-4', 'gpt-4-turbo', 'gpt-4o', 'gpt-4o-mini',
      'claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku',
      'gemini-pro', 'gemini-pro-vision'
    ]

    const recommended: Model[] = []
    const usedProviders = new Set<string>()

    // 首先添加高优先级推荐模型
    for (const name of recommendedNames) {
      const model = available.find(m =>
        m.name.toLowerCase().includes(name.toLowerCase()) &&
        !usedProviders.has(m.providerId)
      )

      if (model && recommended.length < limit) {
        recommended.push(model)
        usedProviders.add(model.providerId)
      }
    }

    // 如果推荐模型不够，添加其他可用模型
    if (recommended.length < limit) {
      const remaining = available.filter(m =>
        !usedProviders.has(m.providerId)
      )

      recommended.push(...remaining.slice(0, limit - recommended.length))
    }

    return recommended.slice(0, limit)
  }

  /**
   * 根据能力筛选模型
   */
  getModelsByCapability(capability: string): Model[] {
    return this.getAvailableModels().filter(model =>
      model.capabilities?.some(cap => cap === capability)
    )
  }

  /**
   * 检查模型是否支持特定能力
   */
  hasCapability(modelId: string, capability: string): boolean {
    const model = this.getModelById(modelId)
    return model ? model.capabilities?.some(cap => cap === capability) || false : false
  }

  /**
   * 更新模型使用统计
   */
  updateModelUsage(modelId: string): void {
    const model = this.getModelById(modelId)
    if (model) {
      model.lastUsed = new Date()
      model.usageCount = (model.usageCount || 0) + 1
    }
  }

  /**
   * 获取热门模型（按使用频率）
   */
  getPopularModels(limit: number = 5): Model[] {
    return this.getAvailableModels()
      .sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0))
      .slice(0, limit)
  }

  /**
   * 获取最近使用的模型
   */
  getRecentlyUsedModels(limit: number = 5): Model[] {
    const modelsWithLastUsed = this.getAvailableModels()
      .filter(m => m.lastUsed)
      .sort((a, b) => (b.lastUsed?.getTime() || 0) - (a.lastUsed?.getTime() || 0))

    return modelsWithLastUsed.slice(0, limit)
  }

  /**
   * 为聊天请求准备模型信息
   */
  prepareModelsForChat(modelIds: string[]): {
    isValid: boolean
    models: Array<{
      modelId: string
      providerId: string
      modelName: string
      modelInfo: ModelInfo
    }>
    errors: string[]
  } {
    const validation = this.validateModelSelection(modelIds)
    const models: Array<{
      modelId: string
      providerId: string
      modelName: string
      modelInfo: ModelInfo
    }> = []
    const errors: string[] = []

    for (const model of validation.validModels) {
      const parsed = parseModelId(model.id)
      if (!parsed) {
        errors.push(`Invalid model ID: ${model.id}`)
        continue
      }

      const modelInfo = this.getModelInfo(model.id)
      if (!modelInfo) {
        errors.push(`Model info not found: ${model.id}`)
        continue
      }

      models.push({
        modelId: model.id,
        providerId: parsed.providerId,
        modelName: parsed.modelName,
        modelInfo
      })
    }

    return {
      isValid: validation.isValid && errors.length === 0,
      models,
      errors: [...validation.invalidIds.map(id => `Invalid model: ${id}`), ...errors]
    }
  }
}

// 导出单例实例
export const modelService = new ModelService()

// 导出便捷函数
export const initializeModels = (providers: Provider[]) => {
  return modelService.setProviders(providers)
}

export const getAvailableModels = () => {
  return modelService.getAvailableModels()
}

export const validateModelSelection = (modelIds: string[]) => {
  return modelService.validateModelSelection(modelIds)
}