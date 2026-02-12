import { NextRequest, NextResponse } from 'next/server'

// Next.js proxy to OpenAPI /api/upload_image endpoint
export async function POST(request: NextRequest) {
  try {
    console.log('📤 Next.js proxy /api/upload_image endpoint called')

    // Parse multipart/form-data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const apiUrl = formData.get('apiUrl') as string
    const apiKey = formData.get('apiKey') as string

    // Validate required parameters
    if (!file) {
      console.error('❌ No file provided in upload request')
      return NextResponse.json(
        { detail: 'No file provided' },
        { status: 400 }
      )
    }

    if (!apiUrl) {
      console.error('❌ No API URL provided')
      return NextResponse.json(
        { detail: 'API URL is required' },
        { status: 400 }
      )
    }

    if (!apiKey) {
      console.error('❌ No API Key provided')
      return NextResponse.json(
        { detail: 'API Key is required' },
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
      apiUrl: apiUrl,
      hasApiKey: '***masked***'
    })

    // Create FormData for the upstream OpenAPI request
    const upstreamFormData = new FormData()
    upstreamFormData.append('file', file)

    // Call the actual OpenAPI /api/upload_image endpoint on the user's ComfyUI server
    console.log('📡 Forwarding request to ComfyUI API:', `${apiUrl}/api/upload_image`)

    const upstreamResponse = await fetch(`${apiUrl}/api/upload_image`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: upstreamFormData,
    })

    console.log('📨 Upstream response status:', upstreamResponse.status)

    if (!upstreamResponse.ok) {
      // Try to parse error response from upstream
      let errorDetail = 'Upload failed'
      try {
        const errorData = await upstreamResponse.json()
        errorDetail = errorData.detail || errorData.message || `HTTP ${upstreamResponse.status}`
      } catch {
        errorDetail = `HTTP ${upstreamResponse.status}: ${upstreamResponse.statusText}`
      }

      console.error('❌ Upstream upload failed:', {
        status: upstreamResponse.status,
        statusText: upstreamResponse.statusText,
        errorDetail
      })

      return NextResponse.json(
        { detail: errorDetail },
        { status: upstreamResponse.status }
      )
    }

    // Parse successful response from upstream (should be empty object)
    const responseData = await upstreamResponse.json()
    console.log('✅ Upstream upload successful:', responseData)

    // Return the same response as upstream
    return NextResponse.json(responseData, { status: 200 })

  } catch (error) {
    console.error('❌ Proxy upload failed:', error)

    if (error instanceof Error) {
      // Handle multipart parsing errors
      if (error.message.includes('Failed to parse form data')) {
        return NextResponse.json(
          { detail: 'Invalid multipart form data' },
          { status: 400 }
        )
      }

      // Handle network errors
      if (error.message.includes('fetch failed') || error.message.includes('ECONNREFUSED')) {
        return NextResponse.json(
          { detail: 'Failed to connect to ComfyUI server. Please check the API URL.' },
          { status: 502 }
        )
      }

      return NextResponse.json(
        { detail: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { detail: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Handle other HTTP methods (not allowed)
export async function GET() {
  return NextResponse.json(
    { detail: 'Method not allowed' },
    { status: 405 }
  )
}

export async function PUT() {
  return NextResponse.json(
    { detail: 'Method not allowed' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { detail: 'Method not allowed' },
    { status: 405 }
  )
}

export async function PATCH() {
  return NextResponse.json(
    { detail: 'Method not allowed' },
    { status: 405 }
  )
}