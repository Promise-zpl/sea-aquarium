import { NextRequest, NextResponse } from 'next/server'

type JobRouteContext = {
  params: Promise<{
    job_id?: string
  }>
}

/**
 * Image-to-Image Job Cancel API Route (ComfyUI Compatible)
 * DELETE /api/image-to-image/cancel/[job_id]
 */
export async function DELETE(
  request: NextRequest,
  context: JobRouteContext
) {
  const params = (await context.params) || {}
  const jobId = params.job_id
  const requestId = `img2img_cancel_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 🚫 Starting image-to-image job cancellation for job: ${jobId}`)

  try {
    // 验证 job_id 参数
    if (!jobId || typeof jobId !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Invalid job_id`)
      return NextResponse.json(
        { success: false, error: 'Job ID is required and must be a string' },
        { status: 400 }
      )
    }

    // 从请求头获取 API URL 和 API Key
    const apiUrl = request.headers.get('x-api-url')
    const apiKey = request.headers.get('x-api-key')

    if (!apiUrl || !apiKey) {
      console.log(`[${requestId}] ❌ Validation failed: Missing API URL or API Key in headers`)
      return NextResponse.json(
        { success: false, error: 'API URL and API Key are required in headers' },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] 📥 Cancel request:`, {
      jobId,
      apiUrl: apiUrl.replace(/\/api.*$/, '/api/***'), // 隐藏完整URL但保留域名
      hasApiKey: !!apiKey ? '***hidden***' : false
    })

    console.log(`[${requestId}] 📡 Sending cancel request to ComfyUI API at: ${apiUrl}/api/cancel/${jobId}`)

    // 调用外部 ComfyUI API 取消任务
    const fetchStartTime = Date.now()
    const response = await fetch(`${apiUrl}/api/cancel/${jobId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    })
    const fetchDuration = Date.now() - fetchStartTime

    console.log(`[${requestId}] ⏱️  Cancel request completed in ${fetchDuration}ms`)
    console.log(`[${requestId}] 📄 Cancel API response status: ${response.status} ${response.statusText}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[${requestId}] ❌ ComfyUI cancel API error:`, {
        status: response.status,
        statusText: response.statusText,
        errorText,
        fetchDuration
      })

      // 如果是404错误，表示任务不存在
      if (response.status === 404) {
        return NextResponse.json(
          {
            success: false,
            error: 'Job not found',
            job_id: jobId,
            status: 'not_found'
          },
          { status: 404 }
        )
      }

      // 如果是409错误，表示任务已经完成或无法取消
      if (response.status === 409) {
        return NextResponse.json(
          {
            success: false,
            error: 'Job cannot be cancelled (already completed or failed)',
            job_id: jobId,
            status: 'cannot_cancel'
          },
          { status: 409 }
        )
      }

      return NextResponse.json(
        {
          success: false,
          error: `ComfyUI cancel API error: ${response.status} ${response.statusText}`,
          job_id: jobId
        },
        { status: response.status }
      )
    }

    // 尝试解析响应，某些API可能返回空响应或简单状态
    let responseData = {}
    try {
      const responseText = await response.text()
      if (responseText) {
        responseData = JSON.parse(responseText)
      }
    } catch (parseError) {
      console.log(`[${requestId}] ℹ️  No JSON response body from cancel API (this is normal)`)
    }

    console.log(`[${requestId}] ✅ ComfyUI cancel API response:`, {
      success: true,
      job_id: jobId,
      responseData,
      totalProcessingTime: Date.now() - parseInt(requestId.split('_')[2])
    })

    // 返回成功响应
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.log(`[${requestId}] 🎉 Job cancellation completed successfully in ${responseTime}ms`)

    return NextResponse.json({
      success: true,
      job_id: jobId,
      status: 'cancelled',
      message: '图生图任务已成功取消',
      timestamp: Date.now()
    })

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.error(`[${requestId}] 💥 Image-to-image job cancellation error after ${responseTime}ms:`, error)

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

    console.log(`[${requestId}] ❌ Job cancellation failed after ${responseTime}ms with error: ${errorMessage}`)

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        job_id: jobId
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