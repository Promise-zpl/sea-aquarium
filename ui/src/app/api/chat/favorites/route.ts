import { NextRequest, NextResponse } from 'next/server'
import { settingsStorage } from '@/lib/storage'

// POST - 添加消息到收藏
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    if (!body.messageId) {
      return NextResponse.json({
        success: false,
        error: {
          message: 'Missing required field: messageId',
        },
      }, { status: 400 })
    }

    await settingsStorage.addToFavorites(body.messageId)

    return NextResponse.json({
      success: true,
      data: {
        message: 'Message added to favorites successfully',
      },
    })
  } catch (error) {
    console.error('Failed to add to favorites:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to add to favorites',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

// GET - 获取所有收藏的消息
export async function GET() {
  try {
    const favoriteMessages = await settingsStorage.getFavoriteMessages()

    return NextResponse.json({
      success: true,
      data: {
        favoriteMessages,
        count: favoriteMessages.length,
      },
    })
  } catch (error) {
    console.error('Failed to get favorites:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to get favorites',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}

// DELETE - 从收藏中移除消息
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

    await settingsStorage.removeFromFavorites(messageId)

    return NextResponse.json({
      success: true,
      data: {
        message: 'Message removed from favorites successfully',
      },
    })
  } catch (error) {
    console.error('Failed to remove from favorites:', error)
    return NextResponse.json({
      success: false,
      error: {
        message: 'Failed to remove from favorites',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
    }, { status: 500 })
  }
}