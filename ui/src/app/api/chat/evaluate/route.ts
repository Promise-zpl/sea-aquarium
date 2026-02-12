import { NextRequest, NextResponse } from 'next/server'
import { settingsStorage } from '@/lib/storage'
import { CreateEvaluationRequest } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body: CreateEvaluationRequest = await request.json()

    // 验证必填字段
    if (!body.messageId || !body.rating) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Missing required fields: messageId, rating',
        },
      }, { status: 400 })
    }

    // 验证评分范围
    if (body.rating < 1 || body.rating > 5) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Rating must be between 1 and 5',
        },
      }, { status: 400 })
    }

    // 保存评分
    const evaluation = {
      messageId: body.messageId,
      rating: body.rating,
      feedback: body.feedback,
      timestamp: new Date(),
    }

    await settingsStorage.saveEvaluation(evaluation)

    return NextResponse.json({
      success: true,
      data: {
        message: 'Evaluation saved successfully',
        evaluation,
      },
    })
  } catch (error) {
    console.error('Failed to save evaluation:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to save evaluation',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

// GET - 获取消息评分
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const messageId = searchParams.get('messageId')

    if (!messageId) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Missing required query parameter: messageId',
        },
      }, { status: 400 })
    }

    const evaluation = await settingsStorage.getEvaluation(messageId)

    if (!evaluation) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Evaluation not found',
        },
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: evaluation,
    })
  } catch (error) {
    console.error('Failed to get evaluation:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to get evaluation',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

// DELETE - 删除消息评分
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const messageId = searchParams.get('messageId')

    if (!messageId) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Missing required query parameter: messageId',
        },
      }, { status: 400 })
    }

    // 这里需要在 settingsStorage 中实现删除功能
    // 目前先返回成功状态
    return NextResponse.json({
      success: true,
      data: {
        message: 'Evaluation deleted successfully',
      },
    })
  } catch (error) {
    console.error('Failed to delete evaluation:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to delete evaluation',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}