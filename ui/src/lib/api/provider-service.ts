import { Provider } from '@/types'

/**
 * 提供商数据服务
 * 在实际应用中，这应该从数据库、配置文件或其他存储中获取
 */

// 从环境变量或配置中获取提供商信息
export function getProvidersFromEnvironment(): Provider[] {
  const providers: Provider[] = []

  // OpenAI
  if (process.env.OPENAI_API_KEY) {
    providers.push({
      id: 'openai',
      name: 'OpenAI',
      baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
      apiKey: process.env.OPENAI_API_KEY,
      models: (process.env.OPENAI_MODELS || 'gpt-4,gpt-4-turbo,gpt-4o,gpt-4o-mini,gpt-3.5-turbo').split(','),
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
  }

  // Anthropic
  if (process.env.ANTHROPIC_API_KEY) {
    providers.push({
      id: 'anthropic',
      name: 'Anthropic',
      baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com/v1',
      apiKey: process.env.ANTHROPIC_API_KEY,
      models: (process.env.ANTHROPIC_MODELS || 'claude-3-opus,claude-3-sonnet,claude-3-haiku').split(','),
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
  }

  // Google
  if (process.env.GOOGLE_API_KEY) {
    providers.push({
      id: 'google',
      name: 'Google',
      baseUrl: process.env.GOOGLE_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: process.env.GOOGLE_API_KEY,
      models: (process.env.GOOGLE_MODELS || 'gemini-pro,gemini-pro-vision').split(','),
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
  }

  // 可以继续添加其他提供商...

  return providers
}

/**
 * 从存储中获取提供商信息
 * 这里使用 IndexedDB，但在生产环境中可能需要使用后端API
 */
export async function getProvidersFromStorage(): Promise<Provider[]> {
  try {
    // 尝试从 IndexedDB 获取提供商信息
    if (typeof window !== 'undefined' && window.indexedDB) {
      const { providerStorage } = await import('@/lib/storage')
      return await providerStorage.getProviders()
    }
  } catch (error) {
    console.warn('Failed to get providers from storage:', error)
  }

  // 回退到环境变量
  return getProvidersFromEnvironment()
}

/**
 * 从多个源获取并合并提供商信息
 */
export async function getAllProviders(): Promise<Provider[]> {
  try {
    // 优先从存储中获取
    const storageProviders = await getProvidersFromStorage()

    if (storageProviders.length > 0) {
      return storageProviders
    }

    // 回退到环境变量
    const envProviders = getProvidersFromEnvironment()

    // 如果从环境变量获取到提供商，保存到存储中
    if (envProviders.length > 0 && typeof window !== 'undefined') {
      try {
        const { providerStorage } = await import('@/lib/storage')
        for (const provider of envProviders) {
          await providerStorage.createProvider(provider)
        }
      } catch (error) {
        console.warn('Failed to save providers to storage:', error)
      }
    }

    return envProviders
  } catch (error) {
    console.error('Error getting providers:', error)
    return []
  }
}

/**
 * 根据ID获取提供商
 */
export async function getProviderById(providerId: string): Promise<Provider | null> {
  const providers = await getAllProviders()
  return providers.find(p => p.id === providerId) || null
}

/**
 * 根据模型ID查找对应的提供商
 */
export async function findProviderByModelId(modelId: string): Promise<Provider | null> {
  const providers = await getAllProviders()

  // 解析模型ID格式: "providerId::modelName"
  const parts = modelId.split('::')
  if (parts.length !== 2) {
    return null
  }

  const providerId = parts[0]
  return providers.find(p => p.id === providerId) || null
}

/**
 * 验证提供商配置
 */
export function validateProvider(provider: Provider): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []

  if (!provider.id.trim()) {
    errors.push('Provider ID is required')
  }

  if (!provider.name.trim()) {
    errors.push('Provider name is required')
  }

  if (!provider.baseUrl.trim()) {
    errors.push('Base URL is required')
  }

  if (!provider.apiKey.trim()) {
    errors.push('API key is required')
  }

  if (!provider.models || provider.models.length === 0) {
    errors.push('At least one model is required')
  }

  // 验证 URL 格式
  try {
    new URL(provider.baseUrl)
  } catch {
    errors.push('Invalid base URL format')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * 获取提供商的API端点信息
 */
export function getProviderApiEndpoints(provider: Provider): {
  chat: string
  models?: string
  completions?: string
} {
  const baseUrl = provider.baseUrl.endsWith('/v1')
    ? provider.baseUrl
    : `${provider.baseUrl}/v1`

  return {
    chat: `${baseUrl}/chat/completions`,
    completions: `${baseUrl}/completions`,
    models: provider.baseUrl.includes('openai') ? `${baseUrl}/models` : undefined
  }
}

/**
 * 测试提供商连接
 */
export async function testProviderConnection(provider: Provider): Promise<{
  success: boolean
  error?: string
  details?: any
}> {
  try {
    const endpoints = getProviderApiEndpoints(provider)

    // 尝试获取模型列表（如果提供商支持）
    if (endpoints.models) {
      const response = await fetch(endpoints.models, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${provider.apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(10000), // 10秒超时
      })

      if (response.ok) {
        return {
          success: true,
          details: 'Connection test successful'
        }
      } else {
        return {
          success: false,
          error: `API test failed: ${response.status} ${response.statusText}`
        }
      }
    } else {
      // 对于不支持模型列表API的提供商，发送一个简单的聊天测试请求
      const testResponse = await fetch(endpoints.chat, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${provider.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: provider.models[0],
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 1
        }),
        signal: AbortSignal.timeout(10000)
      })

      if (testResponse.ok) {
        return {
          success: true,
          details: 'Connection test successful'
        }
      } else {
        return {
          success: false,
          error: `API test failed: ${testResponse.status} ${testResponse.statusText}`
        }
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Connection test failed'
    }
  }
}