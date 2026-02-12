import { NextRequest, NextResponse } from 'next/server'

/**
 * Text-to-Image Upload API Route
 * POST /api/text-to-image/upload
 */
export async function POST(request: NextRequest) {
  const requestId = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 📤 Starting image upload request`)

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

      console.log(`[${requestId}] 📡 Sending upload request to: ${apiUrl}/api/upload_image`)

      // Call the external ComfyUI API to upload the image
      const fetchStartTime = Date.now()
      const response = await fetch(`${apiUrl}/api/upload_image?keep_filename=${keepFilename}`, {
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

      console.log(`[${requestId}] ✅ ComfyUI upload API response:`, {
        success: true,
        hasFilename: !!apiResponse.filename,
        filename: apiResponse.filename,
        totalUploadTime: Date.now() - parseInt(requestId.split('_')[1])
      })

      // Return success response
      const responseTime = Date.now() - parseInt(requestId.split('_')[1])
      console.log(`[${requestId}] 🎉 Upload completed successfully in ${responseTime}ms`)

      return NextResponse.json({
        success: true,
        filename: apiResponse.filename,
        message: 'Image uploaded successfully'
      })

    } catch (formDataError) {
      console.error(`[${requestId}] ❌ FormData parsing error:`, formDataError)
      return NextResponse.json(
        { success: false, error: 'Invalid form data' },
        { status: 400 }
      )
    }

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[1])
    console.error(`[${requestId}] 💥 Image upload error after ${responseTime}ms:`, error)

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