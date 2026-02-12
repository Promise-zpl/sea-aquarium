import { NextRequest, NextResponse } from 'next/server'
import { providerStorage } from '@/lib/storage'
import { UpdateProviderRequest, ApiResponse } from '@/types'

type ProviderRouteContext = {
  params: Promise<{
    id?: string
  }>
}

// GET - 获取单个 provider
export async function GET(
  request: NextRequest,
  context: ProviderRouteContext
) {
  try {
    const params = (await context.params) || {}
    const id = params.id as string | undefined

    if (!id) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider ID is required',
        },
      }, { status: 400 })
    }
    const provider = await providerStorage.getProvider(id)

    if (!provider) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider not found',
        },
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: provider,
    })
  } catch (error) {
    console.error('Failed to get provider:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to fetch provider',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

// PUT - 更新 provider
export async function PUT(
  request: NextRequest,
  context: ProviderRouteContext
) {
  try {
    const params = (await context.params) || {}
    const id = params.id as string | undefined

    if (!id) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider ID is required',
        },
      }, { status: 400 })
    }
    const body: UpdateProviderRequest = await request.json()

    // 验证 baseUrl 格式（如果提供）
    if (body.baseUrl) {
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
    }

    const provider = await providerStorage.updateProvider(id, body)

    if (!provider) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider not found',
        },
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: provider,
    })
  } catch (error) {
    console.error('Failed to update provider:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to update provider',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

// DELETE - 删除 provider
export async function DELETE(
  request: NextRequest,
  context: ProviderRouteContext
) {
  try {
    const params = (await context.params) || {}
    const id = params.id as string | undefined

    if (!id) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider ID is required',
        },
      }, { status: 400 })
    }
    const success = await providerStorage.deleteProvider(id)

    if (!success) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Provider not found',
        },
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: { message: 'Provider deleted successfully' },
    })
  } catch (error) {
    console.error('Failed to delete provider:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to delete provider',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}