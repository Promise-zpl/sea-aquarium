import { NextRequest, NextResponse } from 'next/server'
import { resolveModelsFromRequest, resolveModelFromId } from '@/lib/api/model-utils'

// 模拟提供商数据 - 在实际应用中应该从数据库获取
const mockProviders = [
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { modelIds } = body

    // 验证请求参数
    if (!modelIds || !Array.isArray(modelIds)) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'modelIds must be an array',
          code: 'INVALID_PARAMETER_TYPE'
        }
      }, { status: 400 })
    }

    if (modelIds.length === 0) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'modelIds cannot be empty',
          code: 'EMPTY_MODEL_LIST'
        }
      }, { status: 400 })
    }

    // 验证每个模型ID
    const validation = resolveModelsFromRequest(modelIds, mockProviders)

    // 构建响应
    const responseData = {
      success: !validation.hasErrors,
      data: {
        validModels: validation.validModels.map(v => ({
          modelId: v.modelId,
          providerId: v.providerId,
          providerName: v.providerName,
          modelName: v.modelName
        })),
        invalidModels: validation.invalidModels.map(v => ({
          modelId: v.modelId || 'unknown',
          error: v.error || 'Unknown error'
        })),
        summary: {
          total: modelIds.length,
          valid: validation.validModels.length,
          invalid: validation.invalidModels.length,
          isValid: !validation.hasErrors
        }
      }
    }

    return NextResponse.json(responseData)
  } catch (error) {
    console.error('Model validation API error:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to validate models',
        code: 'MODEL_VALIDATION_ERROR',
        details: error instanceof Error ? error.message : 'Unknown error'
      }
    }, { status: 500 })
  }
}

// GET 方法：验证单个模型ID
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const modelId = searchParams.get('modelId')

    if (!modelId) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'modelId parameter is required'
        }
      }, { status: 400 })
    }

    // 验证模型ID
    const resolution = resolveModelFromId(modelId, mockProviders)

    const responseData = {
      success: resolution.isValid,
      data: {
        modelId,
        isValid: resolution.isValid,
        providerId: resolution.providerId,
        providerName: resolution.providerName,
        modelName: resolution.modelName,
        error: resolution.error
      }
    }

    return NextResponse.json(responseData)
  } catch (error) {
    console.error('Model validation API error:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to validate model',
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
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}