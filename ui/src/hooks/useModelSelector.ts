'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Provider, Model, ModelInfo, ModelSelection } from '@/types'
import {
  generateModelsFromProviders,
  generateModelId,
  parseModelId,
  createModelInfo,
  groupModelsByProvider,
  searchModels,
  filterAvailableModels,
  isValidModelId
} from '@/lib/utils/model-utils'

export interface UseModelSelectorOptions {
  providers: Provider[]
  initialSelectedModels?: string[]
  maxSelections?: number
  autoSelectFirst?: boolean  // 是否自动选择第一个可用模型
}

export interface UseModelSelectorReturn {
  // 数据状态
  availableModels: Model[]
  selectedModels: string[]
  groupedModels: Record<string, Model[]>
  isLoading: boolean
  error: string | null

  // 计算属性
  selectedModelsInfo: ModelInfo[]
  isMaxSelectionsReached: boolean
  hasSelection: boolean

  // 操作方法
  toggleModel: (modelId: string) => void
  selectModel: (modelId: string) => void
  clearSelection: () => void
  selectMultiple: (modelIds: string[]) => void
  searchModels: (query: string) => Model[]
  isModelSelected: (modelId: string) => boolean
  canSelectMore: () => boolean

  // 工具方法
  getModelById: (modelId: string) => Model | undefined
  getModelsByProvider: (providerId: string) => Model[]
  refreshModels: () => void
}

export function useModelSelector({
  providers,
  initialSelectedModels = [],
  maxSelections = 2,
  autoSelectFirst = false
}: UseModelSelectorOptions): UseModelSelectorReturn {
  const [availableModels, setAvailableModels] = useState<Model[]>([])
  const [selectedModels, setSelectedModels] = useState<string[]>(initialSelectedModels)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 根据提供商生成模型列表
  const generateModels = useCallback(() => {
    try {
      setIsLoading(true)
      setError(null)

      const models = generateModelsFromProviders(providers)
      setAvailableModels(models)

      // 如果设置了自动选择第一个可用模型，且当前没有选中任何模型
      if (autoSelectFirst && selectedModels.length === 0 && models.length > 0) {
        const firstAvailableModel = models.find(m => m.isAvailable)
        if (firstAvailableModel) {
          setSelectedModels([firstAvailableModel.id])
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load models')
      console.error('Error generating models:', err)
    } finally {
      setIsLoading(false)
    }
  }, [providers, autoSelectFirst, selectedModels.length])

  // 初始化和提供商变化时重新生成模型列表
  useEffect(() => {
    generateModels()
  }, [generateModels])

  // 按提供商分组模型
  const groupedModels = useMemo(() => {
    return groupModelsByProvider(availableModels)
  }, [availableModels])

  // 获取选中模型的详细信息
  const selectedModelsInfo = useMemo(() => {
    return selectedModels
      .map(modelId => {
        const model = availableModels.find(m => m.id === modelId)
        if (!model) return null

        return {
          id: model.id,
          name: model.name,
          displayName: model.displayName,
          providerId: model.providerId,
          providerName: model.providerName
        } as ModelInfo
      })
      .filter(Boolean) as ModelInfo[]
  }, [selectedModels, availableModels])

  // 计算属性
  const isMaxSelectionsReached = selectedModels.length >= maxSelections
  const hasSelection = selectedModels.length > 0

  // 检查模型是否被选中
  const isModelSelected = useCallback((modelId: string) => {
    return selectedModels.includes(modelId)
  }, [selectedModels])

  // 检查是否还能选择更多模型
  const canSelectMore = useCallback(() => {
    return selectedModels.length < maxSelections
  }, [selectedModels.length, maxSelections])

  // 切换模型选择状态
  const toggleModel = useCallback((modelId: string) => {
    if (!isValidModelId(modelId)) return

    setSelectedModels(prev => {
      if (prev.includes(modelId)) {
        // 取消选择
        return prev.filter(id => id !== modelId)
      } else if (prev.length < maxSelections) {
        // 添加选择
        return [...prev, modelId]
      }
      // 已达最大选择数量，不做改变
      return prev
    })
  }, [maxSelections])

  // 选择单个模型（替换当前选择）
  const selectModel = useCallback((modelId: string) => {
    if (!isValidModelId(modelId)) return
    setSelectedModels([modelId])
  }, [])

  // 清空选择
  const clearSelection = useCallback(() => {
    setSelectedModels([])
  }, [])

  // 选择多个模型
  const selectMultiple = useCallback((modelIds: string[]) => {
    const validIds = modelIds.filter(isValidModelId).slice(0, maxSelections)
    setSelectedModels(validIds)
  }, [maxSelections])

  // 搜索模型
  const searchAvailableModels = useCallback((query: string) => {
    return searchModels(availableModels, query)
  }, [availableModels])

  // 根据ID获取模型
  const getModelById = useCallback((modelId: string) => {
    return availableModels.find(m => m.id === modelId)
  }, [availableModels])

  // 获取特定提供商的模型
  const getModelsByProvider = useCallback((providerId: string) => {
    return availableModels.filter(m => m.providerId === providerId)
  }, [availableModels])

  // 刷新模型列表
  const refreshModels = useCallback(() => {
    generateModels()
  }, [generateModels])

  return {
    // 数据状态
    availableModels,
    selectedModels,
    groupedModels,
    isLoading,
    error,

    // 计算属性
    selectedModelsInfo,
    isMaxSelectionsReached,
    hasSelection,

    // 操作方法
    toggleModel,
    selectModel,
    clearSelection,
    selectMultiple,
    searchModels: searchAvailableModels,
    isModelSelected,
    canSelectMore,

    // 工具方法
    getModelById,
    getModelsByProvider,
    refreshModels
  }
}

/**
 * 简化版本的单模型选择Hook
 */
export function useSingleModelSelector(
  providers: Provider[],
  initialModelId?: string
): Omit<UseModelSelectorReturn, 'isMaxSelectionsReached' | 'selectMultiple'> & {
  selectedModel: string | null
  selectSingleModel: (modelId: string) => void
} {
  const selector = useModelSelector({
    providers,
    initialSelectedModels: initialModelId ? [initialModelId] : [],
    maxSelections: 1,
    autoSelectFirst: !initialModelId
  })

  const selectedModel = selector.selectedModels[0] || null

  const selectSingleModel = useCallback((modelId: string) => {
    selector.selectModel(modelId)
  }, [selector.selectModel])

  return {
    ...selector,
    selectedModel,
    selectSingleModel
  }
}

/**
 * 获取默认推荐模型的Hook
 */
export function useRecommendedModels(providers: Provider[]): Model[] {
  return useMemo(() => {
    const models = generateModelsFromProviders(providers)

    // 推荐逻辑：
    // 1. 优先选择GPT-4、Claude-3、Gemini Pro等主流模型
    // 2. 按提供商平衡选择
    const recommendedModelNames = [
      'gpt-4', 'gpt-4-turbo', 'gpt-4o',
      'claude-3-opus', 'claude-3-sonnet',
      'gemini-pro'
    ]

    const recommended = models.filter(model =>
      recommendedModelNames.some(name =>
        model.name.toLowerCase().includes(name.toLowerCase())
      )
    )

    // 如果没有找到推荐模型，返回前几个可用模型
    if (recommended.length === 0) {
      return filterAvailableModels(models).slice(0, 6)
    }

    // 按提供商分组，每个提供商最多选择2个推荐模型
    const grouped = groupModelsByProvider(recommended)
    const balanced: Model[] = []

    Object.values(grouped).forEach(providerModels => {
      balanced.push(...providerModels.slice(0, 2))
    })

    return balanced.slice(0, 8) // 最多返回8个推荐模型
  }, [providers])
}