import { NextRequest, NextResponse } from 'next/server'
import { uploadImageToMinio } from '@/lib/s3' // 👈 新增这一行

/**
 * Image-to-Image Upload API Route
 * POST /api/image-to-image/upload
 */
export async function POST(request: NextRequest) {
  const requestId = `img2img_upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 📤 Starting image-to-image upload request`)

  try {
    // Get API URL and API Key from request headers
    const apiUrl = request.headers.get('x-api-url')
    const apiKey = request.headers.get('x-api-key')

    if (!apiUrl || !apiKey) {
      console.log(`[${requestId}] ❌ Validation failed: Missing API URL or API Key`)
      return NextResponse.json(
        { success: false, error: 'API URL and API Key are required' },
        { status: 400 }
      )
    }

    // Get query parameters
    const keepFilename = request.nextUrl.searchParams.get('keepFilename') === 'true'

    console.log(`[${requestId}] 📥 Upload request received:`, {
      apiUrl: apiUrl.replace(/\/api.*$/, '/api/***'), // 隐藏完整URL但保留域名
      hasApiKey: !!apiKey ? '***hidden***' : false,
      keepFilename,
      contentType: request.headers.get('content-type')
    })

    try {
      const formData = await request.formData()
      const file = formData.get('file') as File

      if (!file) {
        console.log(`[${requestId}] ❌ Validation failed: No file provided`)
        return NextResponse.json(
          { success: false, error: 'File is required' },
          { status: 400 }
        )
      }

      // Validate file type
      const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/jpg']
      if (!allowedTypes.includes(file.type)) {
        console.log(`[${requestId}] ❌ Validation failed: Unsupported file type: ${file.type}`)
        return NextResponse.json(
          { success: false, error: `Unsupported file type: ${file.type}. Allowed types: ${allowedTypes.join(', ')}` },
          { status: 400 }
        )
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024 // 10MB
      if (file.size > maxSize) {
        console.log(`[${requestId}] ❌ Validation failed: File too large: ${file.size} bytes`)
        return NextResponse.json(
          { success: false, error: `File too large. Maximum size: ${maxSize / (1024 * 1024)}MB` },
          { status: 400 }
        )
      }

      console.log(`[${requestId}] ✅ File validation passed:`, {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type
      })

      // Create FormData for the external API call
      const externalFormData = new FormData()
      externalFormData.append('file', file)

      console.log(`[${requestId}] 📡 Sending upload request to: ${apiUrl}/api/upload_files`)

      // Call the external ComfyUI API to upload the image
      const fetchStartTime = Date.now()
      const response = await fetch(`${apiUrl}/api/upload_files?keep_filename=${keepFilename}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
        body: externalFormData,
      })
      const fetchDuration = Date.now() - fetchStartTime

      console.log(`[${requestId}] ⏱️  Upload request completed in ${fetchDuration}ms`)
      console.log(`[${requestId}] 📄 Upload API response status: ${response.status} ${response.statusText}`)

      if (!response.ok) {
        const errorText = await response.text()
        console.error(`[${requestId}] ❌ ComfyUI upload API error:`, {
          status: response.status,
          statusText: response.statusText,
          errorText,
          fetchDuration
        })
        return NextResponse.json(
          {
            success: false,
            error: `ComfyUI upload API error: ${response.status} ${response.statusText}`
          },
          { status: response.status }
        )
      }

      const apiResponse = await response.json()

      // 从响应中提取 path 和 filename
      // 根据实际 API 响应，返回格式为: { filename, message, path }
      const path = apiResponse.path || apiResponse.file_path
      const filename = apiResponse.filename || apiResponse.file_name || apiResponse.name
      // 👇👇👇【新增】同步上传原图到 MinIO 👇👇👇
      let minioUrl = null
      try {
          if (filename) {
              // 1. 构造内网访问地址 (ComfyUI 上传的文件默认在 input 目录，所以 type=input)
              // 优先使用环境变量里的内网地址
              const comfyInternalUrl = (process.env.COMFYUI_API_URL_INTERNAL || apiUrl).replace(/\/$/, '')
              const viewUrl = `${comfyInternalUrl}/view?filename=${filename}&type=input`

              // 2. 构造 MinIO 文件名 (加前缀和时间戳)
              const minioFileName = `img2img_source_${Date.now()}_${filename}`

              console.log(`[${requestId}] 🔄 Syncing source image to MinIO: ${viewUrl}`)
              
              // 3. 执行转存
              minioUrl = await uploadImageToMinio(viewUrl, minioFileName)
              
              if (minioUrl) {
                  console.log(`[${requestId}] ✅ Source image synced to MinIO: ${minioUrl}`)
              }
          }
      } catch (minioError) {
          console.error(`[${requestId}] ⚠️ Failed to sync source image to MinIO:`, minioError)
          // 即使转存失败，也不阻断主流程，让用户能继续使用
      }
      // 👆👆👆【新增结束】👆👆👆
      if (!path) {
        console.error(`[${requestId}] ❌ No path in upload response:`, apiResponse)
        return NextResponse.json(
          {
            success: false,
            error: 'Upload response missing path field'
          },
          { status: 500 }
        )
      }

      console.log(`[${requestId}] ✅ ComfyUI upload API response:`, {
        success: true,
        filename: filename,
        path: path,
        message: apiResponse.message,
        apiResponse: apiResponse,
        totalUploadTime: Date.now() - parseInt(requestId.split('_')[2])
      })

      // Return success response
      const responseTime = Date.now() - parseInt(requestId.split('_')[2])
      console.log(`[${requestId}] 🎉 Upload completed successfully in ${responseTime}ms`)

      return NextResponse.json({
        success: true,
        filename: filename,
        path: path,
        minioUrl: minioUrl, // 👈 新增字段：返回永久存储地址
        message: apiResponse.message || 'Image uploaded successfully for image-to-image generation'
      })

    } catch (formDataError) {
      console.error(`[${requestId}] ❌ FormData parsing error:`, formDataError)
      return NextResponse.json(
        { success: false, error: 'Invalid form data' },
        { status: 400 }
      )
    }

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.error(`[${requestId}] 💥 Image-to-image upload error after ${responseTime}ms:`, error)

    let errorMessage = 'Internal server error'
    if (error instanceof Error) {
      errorMessage = error.message
      console.error(`[${requestId}] 💥 Error details:`, {
        name: error.name,
        message: error.message,
        stack: error.stack
      })
    } else {
      console.error(`[${requestId}] 💥 Unknown error type:`, typeof error, error)
    }

    console.log(`[${requestId}] ❌ Upload failed after ${responseTime}ms with error: ${errorMessage}`)

    return NextResponse.json(
      {
        success: false,
        error: errorMessage
      },
      { status: 500 }
    )
  }
}

// Handle other HTTP methods
export async function GET() {
  return NextResponse.json(
    { success: false, error: 'Method not allowed' },
    { status: 405 }
  )
}

export async function PUT() {
  return NextResponse.json(
    { success: false, error: 'Method not allowed' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { success: false, error: 'Method not allowed' },
    { status: 405 }
  )
}