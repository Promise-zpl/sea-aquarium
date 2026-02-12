import { parseModelId, generateModelId } from '@/lib/utils/model-utils'
import { Provider, Model, ModelInfo } from '@/types'

/**
 * 从模型ID解析提供商和模型信息
 */
export interface ModelResolution {
  providerId: string
  providerName: string
  modelName: string
  modelId: string
  isValid: boolean
  error?: string
}

/**
 * 解析模型ID并获取提供商信息
 */
export function resolveModelFromId(
  modelId: string,
  providers: Provider[]
): ModelResolution {
  // 尝试解析模型ID
  const parsed = parseModelId(modelId)
  if (!parsed) {
    return {
      providerId: '',
      providerName: '',
      modelName: '',
      modelId: '',
      isValid: false,
      error: 'Invalid model ID format'
    }
  }

  // 查找提供商
  const provider = providers.find(p => p.id === parsed.providerId)
  if (!provider) {
    return {
      providerId: '',
      providerName: '',
      modelName: '',
      modelId: '',
      isValid: false,
      error: `Provider not found: ${parsed.providerId}`
    }
  }

  // 检查模型是否在提供商的模型列表中
  const modelExists = provider.models.some(m =>
    typeof m === 'string' ? m === parsed.modelName : m === parsed.modelName
  )

  if (!modelExists) {
    return {
      providerId: '',
      providerName: '',
      modelName: '',
      modelId: '',
      isValid: false,
      error: `Model "${parsed.modelName}" not available for provider "${provider.name}"`
    }
  }

  return {
    providerId: provider.id,
    providerName: provider.name,
    modelName: parsed.modelName,
    modelId: generateModelId(provider.id, parsed.modelName),
    isValid: true
  }
}

/**
 * 从模型信息数组解析多个模型
 */
export function resolveModelsFromRequest(
  modelIds: string[],
  providers: Provider[]
): {
  validModels: ModelResolution[]
  invalidModels: ModelResolution[]
  hasErrors: boolean
} {
  const validModels: ModelResolution[] = []
  const invalidModels: ModelResolution[] = []

  for (const modelId of modelIds) {
    const resolution = resolveModelFromId(modelId, providers)
    if (resolution.isValid) {
      validModels.push(resolution)
    } else {
      invalidModels.push(resolution)
    }
  }

  return {
    validModels,
    invalidModels,
    hasErrors: invalidModels.length > 0
  }
}

/**
 * 向后兼容：处理旧式的provider+model请求
 */
export function resolveLegacyRequest(
  body: any,
  providers: Provider[]
): {
  useLegacy: boolean
  resolutions: ModelResolution[]
  error?: string
} {
  // 检查是否使用新的模型ID格式
  if (body.modelIds && Array.isArray(body.modelIds) && body.modelIds.length > 0) {
    const resolution = resolveModelsFromRequest(body.modelIds, providers)
    return {
      useLegacy: false,
      resolutions: resolution.validModels,
      error: resolution.hasErrors ? resolution.invalidModels.map(m => m.error).join(', ') : undefined
    }
  }

  // 检查是否使用旧的provider+model格式
  if (body.provider) {
    const provider = providers.find(p => p.id === body.provider.id)
    if (!provider) {
      return {
        useLegacy: true,
        resolutions: [],
        error: 'Provider not found'
      }
    }

    const modelName = body.model || provider.models[0]
    const modelId = generateModelId(provider.id, modelName)
    const resolution = resolveModelFromId(modelId, providers)

    return {
      useLegacy: true,
      resolutions: resolution.isValid ? [resolution] : [],
      error: resolution.isValid ? undefined : resolution.error
    }
  }

  return {
    useLegacy: false,
    resolutions: [],
    error: 'No valid model information provided'
  }
}

/**
 * 准备API请求数据
 */
export function prepareChatRequest(
  modelResolution: ModelResolution,
  messages: any[],
  settings?: any
) {
  return {
    model: modelResolution.modelName,
    messages,
    temperature: settings?.temperature ?? 0.7,
    max_tokens: settings?.max_tokens ?? 2048,
    top_p: settings?.top_p,
    frequency_penalty: settings?.frequency_penalty,
    presence_penalty: settings?.presence_penalty,
    stream: settings?.stream ?? false
  }
}

/**
 * 格式化API响应
 */
export function formatChatResponse(
  apiResponse: any,
  modelResolution: ModelResolution
) {
  return {
    success: true,
    data: {
      id: apiResponse.id,
      content: apiResponse.choices[0]?.message?.content || '',
      role: apiResponse.choices[0]?.message?.role || 'assistant',
      usage: apiResponse.usage,
      model: apiResponse.model,
      modelId: modelResolution.modelId,
      modelInfo: {
        id: modelResolution.modelId,
        name: modelResolution.modelName,
        displayName: modelResolution.modelName, // 可以在这里添加display name逻辑
        providerId: modelResolution.providerId,
        providerName: modelResolution.providerName
      },
      providerId: modelResolution.providerId,
      providerName: modelResolution.providerName
    }
  }
}

/**
 * 格式化流式响应块
 */
export function formatStreamChunk(
  data: any,
  modelResolution: ModelResolution
) {
  const choice = data.choices?.[0]
  const content = choice?.delta?.content || ''
  // 检查 stop 和 length 两种完成状态
  const isComplete = choice?.finish_reason === 'stop' || choice?.finish_reason === 'length'

  return {
    messageId: data.id,
    providerId: modelResolution.providerId,
    providerName: modelResolution.providerName,
    model: data.model,
    modelId: modelResolution.modelId,
    modelInfo: {
      id: modelResolution.modelId,
      name: modelResolution.modelName,
      displayName: modelResolution.modelName,
      providerId: modelResolution.providerId,
      providerName: modelResolution.providerName
    },
    content: content,
    isComplete: isComplete,
  }
}