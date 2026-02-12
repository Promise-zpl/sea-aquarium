import { NextRequest, NextResponse } from 'next/server'
import { Provider } from '@/types'
import { generateModelsFromProviders } from '@/lib/utils/model-utils'

type ProviderRouteContext = {
  params: Promise<{
    id?: string
  }>
}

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

export async function GET(
  request: NextRequest,
  context: ProviderRouteContext
) {
  try {
    const params = (await context.params) || {}
    const providerId = params.id as string | undefined
    const { searchParams } = new URL(request.url)
    const includeUnavailable = searchParams.get('includeUnavailable') === 'true'

    // 查找指定的提供商
    if (!providerId) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider ID is required',
        }
      }, { status: 400 })
    }

    const provider = mockProviders.find(p => p.id === providerId)

    if (!provider) {
      return NextResponse.json({
        success: false,
        error: {
          message: `Provider not found: ${providerId}`,
        }
      }, { status: 404 })
    }

    // 生成该提供商的模型列表
    let models = generateModelsFromProviders([provider])

    // 过滤不可用的模型（除非明确要求包含）
    if (!includeUnavailable) {
      models = models.filter(m => m.isAvailable)
    }

    // 构建响应数据
    const responseData = {
      success: true,
      data: {
        provider: {
          id: provider.id,
          name: provider.name,
          enabled: provider.enabled
        },
        models,
        summary: {
          total: models.length,
          available: models.filter(m => m.isAvailable).length
        }
      }
    }

    return NextResponse.json(responseData)
  } catch (error) {
    console.error('Provider models API error:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to fetch provider models',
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