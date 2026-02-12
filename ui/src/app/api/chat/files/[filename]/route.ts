import { NextRequest, NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'

// 获取聊天文件 - 默认从本地读取，也可以配置使用外部后端
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params

    // Validate filename format (prevent path traversal)
    // 支持两种格式：chat_[uuid].ext 或 chat_[hex32].ext
    if (!/^chat_[a-f0-9-]{36}\.(png|jpg|jpeg|webp|gif|bmp)$/i.test(filename) && 
        !/^chat_[a-f0-9]{32}\.(png|jpg|jpeg|webp|gif|bmp)$/i.test(filename)) {
      return NextResponse.json(
        { detail: 'Invalid filename format' },
        { status: 400 }
      )
    }

    // 检查是否配置了外部后端URL
    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL
    
    // 如果配置了外部后端，则从外部后端获取
    if (backendUrl) {
      console.log('📡 Fetching file from external backend:', filename)
      return await fetchFromExternalBackend(filename, backendUrl)
    }

    // 默认：从本地文件系统读取
    console.log('💾 Fetching file from local storage:', filename)
    return await fetchFromLocalStorage(filename)
  } catch (error) {
    console.error('❌ File fetch error:', error)
    return NextResponse.json(
      {
        detail: 'Failed to fetch file',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// 从本地文件系统读取文件
async function fetchFromLocalStorage(filename: string) {
  try {
    const filePath = path.join(process.cwd(), 'public', 'uploads', 'chat', filename)
    
    // 检查文件是否存在
    if (!existsSync(filePath)) {
      return NextResponse.json(
        { detail: 'File not found' },
        { status: 404 }
      )
    }

    // 读取文件
    const fileBuffer = await readFile(filePath)
    
    // 确定内容类型
    const ext = path.extname(filename).toLowerCase()
    const contentTypeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.bmp': 'image/bmp',
    }
    const contentType = contentTypeMap[ext] || 'application/octet-stream'

    // 返回文件
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('❌ Failed to read file from local storage:', error)
    throw error
  }
}

// 从外部后端获取文件
async function fetchFromExternalBackend(filename: string, backendUrl: string) {
  try {
    const response = await fetch(`${backendUrl}/api/chat/files/${filename}`, {
      method: 'GET',
    })

    if (!response.ok) {
      return NextResponse.json(
        { detail: 'File not found' },
        { status: response.status }
      )
    }

    // Get the file content and content type
    const blob = await response.blob()
    const contentType = response.headers.get('content-type') || 'application/octet-stream'

    // Return the file
    return new NextResponse(blob, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('❌ Failed to fetch file from external backend:', error)
    // 如果外部后端失败，尝试从本地读取（如果文件在本地）
    console.log('⚠️ Trying to fetch from local storage as fallback')
    return await fetchFromLocalStorage(filename)
  }
}
