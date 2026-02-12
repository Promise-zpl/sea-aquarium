import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'

// 默认在 Next.js 服务器上保存文件，也可以配置使用外部后端
export async function POST(request: NextRequest) {
  try {
    console.log('📤 Chat file upload endpoint called')

    // Parse multipart/form-data
    const formData = await request.formData()
    const file = formData.get('file') as File

    // Validate required parameters
    if (!file) {
      console.error('❌ No file provided in upload request')
      return NextResponse.json(
        { detail: 'No file provided' },
        { status: 400 }
      )
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      console.error('❌ Invalid file type:', file.type)
      return NextResponse.json(
        { detail: 'Invalid file type. Only images are allowed' },
        { status: 400 }
      )
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      console.error('❌ File too large:', file.size)
      return NextResponse.json(
        { detail: 'File size must be less than 10MB' },
        { status: 400 }
      )
    }

    console.log('✅ Request validation passed:', {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
    })

    // 检查是否配置了外部后端URL
    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL
    
    // 如果配置了外部后端，则使用外部后端
    if (backendUrl) {
      console.log('📡 Using external backend:', backendUrl)
      return await uploadToExternalBackend(file, backendUrl)
    }

    // 默认：在 Next.js 服务器上直接保存文件
    console.log('💾 Saving file locally on Next.js server')
    return await saveFileLocally(file)
  } catch (error) {
    console.error('❌ Upload error:', error)
    return NextResponse.json(
      {
        detail: 'Upload failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

// 在本地保存文件
async function saveFileLocally(file: File) {
  try {
    // 获取文件扩展名
    const fileExt = path.extname(file.name).toLowerCase() || '.png'
    
    // 生成唯一文件名
    const uniqueFilename = `chat_${randomUUID()}${fileExt}`
    
    // 确定上传目录（使用 public/uploads/chat 以便可以通过URL访问）
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'chat')
    
    // 确保目录存在
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true })
    }
    
    // 文件保存路径
    const filePath = path.join(uploadDir, uniqueFilename)
    
    // 读取文件内容
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    
    // 保存文件
    await writeFile(filePath, buffer)
    
    console.log('✅ File saved locally:', uniqueFilename)
    
    // 返回文件信息（使用 API 路由访问，避免静态目录挂载差异）
    return NextResponse.json({
      filename: uniqueFilename,
      url: `/api/chat/files/${uniqueFilename}`,
      message: 'File uploaded successfully',
    })
  } catch (error) {
    console.error('❌ Failed to save file locally:', error)
    throw error
  }
}

// 上传到外部后端
async function uploadToExternalBackend(file: File, backendUrl: string) {
  try {
    // Create FormData for the backend request
    const backendFormData = new FormData()
    backendFormData.append('file', file)

    console.log('📡 Sending upload request to:', `${backendUrl}/api/chat/upload`)

    // Call the backend API with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000) // 30秒超时

    try {
      const response = await fetch(`${backendUrl}/api/chat/upload`, {
        method: 'POST',
        body: backendFormData,
        signal: controller.signal,
      })
      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ Backend API error:', errorText)
        return NextResponse.json(
          { detail: `Backend API error: ${response.status} ${response.statusText}` },
          { status: response.status }
        )
      }

      const data = await response.json()
      console.log('✅ File uploaded to external backend:', data)

      // Return the response with the file URL (relative to frontend)
      return NextResponse.json({
        ...data,
        url: `/api/chat/files/${data.filename}`, // Use frontend proxy URL
      })
    } catch (fetchError: any) {
      clearTimeout(timeoutId)
      
      // Handle connection errors - 如果外部后端连接失败，回退到本地保存
      if (fetchError.name === 'AbortError') {
        console.warn('⚠️ External backend timeout, falling back to local storage')
        return await saveFileLocally(file)
      }
      
      if (fetchError.code === 'ECONNREFUSED' || fetchError.cause?.code === 'ECONNREFUSED') {
        console.warn('⚠️ External backend connection refused, falling back to local storage')
        return await saveFileLocally(file)
      }
      
      throw fetchError
    }
  } catch (error) {
    console.error('❌ Failed to upload to external backend:', error)
    throw error
  }
}
