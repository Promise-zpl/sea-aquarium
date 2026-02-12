import { Provider, Model, ModelInfo, ModelCapability } from '@/types'

/**
 * 生成唯一的模型ID
 * 格式: "providerId::modelName"
 */
export function generateModelId(providerId: string, modelName: string): string {
  return `${providerId}::${modelName}`
}

/**
 * 从模型ID解析提供商ID和模型名
 */
export function parseModelId(modelId: string): { providerId: string; modelName: string } | null {
  const parts = modelId.split('::')
  if (parts.length !== 2) {
    return null
  }
  return {
    providerId: parts[0],
    modelName: parts[1]
  }
}

/**
 * 从提供商列表生成模型列表
 */
export function generateModelsFromProviders(providers: Provider[]): Model[] {
  const models: Model[] = []

  for (const provider of providers) {
    if (!provider.enabled) continue

    for (const modelName of provider.models) {
      const model: Model = {
        id: generateModelId(provider.id, modelName),
        name: modelName,
        displayName: generateModelDisplayName(modelName),
        providerId: provider.id,
        providerName: provider.name,
        isAvailable: true,
        capabilities: inferModelCapabilities(modelName) as ModelCapability[],
        contextWindow: inferContextWindow(modelName),
        lastUsed: undefined,
        usageCount: 0
      }
      models.push(model)
    }
  }

  return models.sort((a, b) => a.providerName.localeCompare(b.providerName))
}

/**
 * 生成模型的显示名称
 */
export function generateModelDisplayName(modelName: string): string {
  const displayNames: Record<string, string> = {
    'gpt-4': 'GPT-4',
    'gpt-4-turbo': 'GPT-4 Turbo',
    'gpt-4o': 'GPT-4o',
    'gpt-4o-mini': 'GPT-4o Mini',
    'gpt-3.5-turbo': 'GPT-3.5 Turbo',
    'claude-3-opus': 'Claude 3 Opus',
    'claude-3-sonnet': 'Claude 3 Sonnet',
    'claude-3-haiku': 'Claude 3 Haiku',
    'gemini-pro': 'Gemini Pro',
    'gemini-pro-vision': 'Gemini Pro Vision',
    'llama-2-70b': 'LLaMA 2 70B',
    'llama-2-13b': 'LLaMA 2 13B',
    'llama-2-7b': 'LLaMA 2 7B'
  }

  return displayNames[modelName] || modelName.toUpperCase().replace(/[-_]/g, ' ')
}

/**
 * 推断模型能力
 */
export function inferModelCapabilities(modelName: string) {
  const capabilities = new Set<string>()

  // 基础文本生成能力
  capabilities.add('text_generation')

  // 代码生成能力
  if (modelName.includes('codex') ||
      modelName.includes('code') ||
      modelName.includes('gpt-4') ||
      modelName.includes('claude') ||
      modelName.includes('gemini')) {
    capabilities.add('code_generation')
  }

  // 分析能力
  if (modelName.includes('gpt-4') ||
      modelName.includes('claude-3') ||
      modelName.includes('gemini')) {
    capabilities.add('analysis')
  }

  // 多语言能力
  if (modelName.includes('gpt') ||
      modelName.includes('claude') ||
      modelName.includes('gemini')) {
    capabilities.add('multilingual')
  }

  // 视觉能力
  if (modelName.includes('vision') ||
      modelName.includes('gpt-4-vision') ||
      modelName.includes('gemini-pro-vision') ||
      modelName.includes('claude-3')) {
    capabilities.add('vision')
  }

  return Array.from(capabilities)
}

/**
 * 推断上下文窗口大小
 */
export function inferContextWindow(modelName: string): number {
  const contextWindows: Record<string, number> = {
    'gpt-4': 8192,
    'gpt-4-turbo': 128000,
    'gpt-4o': 128000,
    'gpt-4o-mini': 128000,
    'gpt-3.5-turbo': 16385,
    'claude-3-opus': 200000,
    'claude-3-sonnet': 200000,
    'claude-3-haiku': 200000,
    'gemini-pro': 32768,
    'gemini-pro-vision': 16384
  }

  return contextWindows[modelName] || 4096
}

/**
 * 创建模型信息对象
 */
export function createModelInfo(modelId: string, provider: Provider): ModelInfo | null {
  const parsed = parseModelId(modelId)
  if (!parsed) return null

  return {
    id: modelId,
    name: parsed.modelName,
    displayName: generateModelDisplayName(parsed.modelName),
    providerId: provider.id,
    providerName: provider.name
  }
}

/**
 * 验证模型ID格式
 */
export function isValidModelId(modelId: string): boolean {
  return parseModelId(modelId) !== null
}

/**
 * 根据提供商ID和模型名查找模型
 */
export function findModel(models: Model[], providerId: string, modelName: string): Model | undefined {
  const modelId = generateModelId(providerId, modelName)
  return models.find(m => m.id === modelId)
}

/**
 * 按提供商分组模型
 */
export function groupModelsByProvider(models: Model[]): Record<string, Model[]> {
  const grouped: Record<string, Model[]> = {}

  for (const model of models) {
    if (!grouped[model.providerId]) {
      grouped[model.providerId] = []
    }
    grouped[model.providerId].push(model)
  }

  return grouped
}

/**
 * 过滤可用模型
 */
export function filterAvailableModels(models: Model[]): Model[] {
  return models.filter(model => model.isAvailable)
}

/**
 * 搜索模型
 */
export function searchModels(models: Model[], query: string): Model[] {
  if (!query.trim()) return models

  const lowerQuery = query.toLowerCase()
  return models.filter(model =>
    model.name.toLowerCase().includes(lowerQuery) ||
    model.displayName.toLowerCase().includes(lowerQuery) ||
    model.providerName.toLowerCase().includes(lowerQuery) ||
    (model.description && model.description.toLowerCase().includes(lowerQuery))
  )
}