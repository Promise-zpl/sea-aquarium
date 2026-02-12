import { NextRequest, NextResponse } from 'next/server'

type JobRouteContext = {
  params: Promise<{
    job_id?: string
  }>
}

/**
 * Image-to-Video Job Cancel API Route
 * DELETE /api/image-to-video/cancel/[job_id]
 */
export async function DELETE(
  request: NextRequest,
  context: JobRouteContext
) {
  try {
    const params = (await context.params) || {}
    const job_id = params.job_id as string | undefined

    if (!job_id || typeof job_id !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Job ID is required and must be a string' },
        { status: 400 }
      )
    }

    // Get API URL and API Key from request headers or query params
    const apiUrl = request.headers.get('x-api-url') || request.nextUrl.searchParams.get('apiUrl')
    const apiKey = request.headers.get('x-api-key') || request.nextUrl.searchParams.get('apiKey')

    if (!apiUrl || !apiKey) {
      return NextResponse.json(
        { success: false, error: 'API URL and API Key are required' },
        { status: 400 }
      )
    }

    console.log('Cancelling image-to-video job:', { job_id, apiUrl })

    // Call the external ComfyUI API to cancel the job
    const response = await fetch(`${apiUrl}/api/generate/${job_id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('ComfyUI cancel API error:', {
        job_id,
        status: response.status,
        statusText: response.statusText,
        errorText
      })
      return NextResponse.json(
        {
          success: false,
          error: `ComfyUI cancel API error: ${response.status} ${response.statusText}`
        },
        { status: response.status }
      )
    }

    console.log('Successfully cancelled image-to-video job:', { job_id })

    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Image-to-video job cancelled successfully'
    })

  } catch (error) {
    console.error('Image-to-video job cancel error:', error)

    let errorMessage = 'Internal server error'
    if (error instanceof Error) {
      errorMessage = error.message
    }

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

export async function POST() {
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
