import { NextRequest, NextResponse } from 'next/server'
import { Provider } from '@/types'
import { generateModelsFromProviders, groupModelsByProvider } from '@/lib/utils/model-utils'

// 模拟提供商数据 - 在实际应用中应该从数据库获取
const mockProviders: Provider[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY || '',
    models: ['gpt-4', 'gpt-4-turbo', 'gpt-4o', 'gpt-4o-mini', 'gpt-3.5-turbo'],
    enabled: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    models: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
    enabled: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    id: 'google',
    name: 'Google',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    apiKey: process.env.GOOGLE_API_KEY || '',
    models: ['gemini-pro', 'gemini-pro-vision'],
    enabled: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
]

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const providerId = searchParams.get('providerId')
    const includeUnavailable = searchParams.get('includeUnavailable') === 'true'

    // 在实际应用中，这里应该从数据库获取提供商信息
    let providers = mockProviders

    // 如果指定了providerId，只返回该提供商的模型
    if (providerId) {
      providers = providers.filter(p => p.id === providerId)
    }

    // 生成模型列表
    let models = generateModelsFromProviders(providers)

    // 过滤不可用的模型（除非明确要求包含）
    if (!includeUnavailable) {
      models = models.filter(m => m.isAvailable)
    }

    // 按提供商分组
    const grouped = groupModelsByProvider(models)

    // 构建响应数据
    const responseData = {
      success: true,
      data: {
        models,
        grouped,
        summary: {
          total: models.length,
          available: models.filter(m => m.isAvailable).length,
          byProvider: Object.entries(grouped).reduce((acc, [providerId, providerModels]) => {
            acc[providerId] = {
              total: providerModels.length,
              available: providerModels.filter(m => m.isAvailable).length,
              providerName: providerModels[0]?.providerName || providerId
            }
            return acc
          }, {} as Record<string, { total: number; available: number; providerName: string }>)
        }
      }
    }

    return NextResponse.json(responseData)
  } catch (error) {
    console.error('Models API error:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to fetch models',
        code: 'MODELS_FETCH_ERROR',
        details: error instanceof Error ? error.message : 'Unknown error'
      }
    }, { status: 500 })
  }
}

// 处理 OPTIONS 请求（CORS）
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}