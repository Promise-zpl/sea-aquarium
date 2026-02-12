import { NextRequest, NextResponse } from 'next/server'
import { providerStorage } from '@/lib/storage'
import { CreateProviderRequest, ApiResponse } from '@/types'

// GET - 获取所有 providers
export async function GET() {
  try {
    const providers = await providerStorage.getProviders()
    return NextResponse.json({
      success: true,
      data: providers,
    })
  } catch (error) {
    console.error('Failed to get providers:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to fetch providers',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

// POST - 创建新 provider
export async function POST(request: NextRequest) {
  try {
    const body: CreateProviderRequest = await request.json()

    // 验证必填字段
    if (!body.name || !body.baseUrl || !body.apiKey) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Missing required fields: name, baseUrl, apiKey',
        },
      }, { status: 400 })
    }

    // 验证 baseUrl 格式
    try {
      new URL(body.baseUrl)
    } catch {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Invalid baseUrl format',
        },
      }, { status: 400 })
    }

    const provider = await providerStorage.createProvider(body)

    return NextResponse.json({
      success: true,
      data: provider,
    }, { status: 201 })
  } catch (error) {
    console.error('Failed to create provider:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to create provider',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}