import { NextRequest, NextResponse } from 'next/server'
import type { ComfyUIJobStatusResponse } from '@/types/text-to-image'
import { prisma } from '@/lib/prisma' // 👈 新增
import { uploadImageToMinio, toMinioPath, toPublicUrl } from '@/lib/s3' // 👈 新增

type JobRouteContext = {
  params: Promise<{
    job_id?: string
  }>
}

/**
 * Image-to-Image Job Status API Route
 * GET /api/image-to-image/status/[job_id]
 */
export async function GET(
  request: NextRequest,
  context: JobRouteContext
) {
  const requestId = `status_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 🔍 Starting job status query`)

  try {
    const params = (await context.params) || {}
    const job_id = params.job_id as string | undefined
    const generationId = request.nextUrl.searchParams.get('generationId')
    console.log(`[${requestId}] 📥 Status query received:`, {
      job_id,
      headers: Object.fromEntries(request.headers.entries()),
      searchParams: Object.fromEntries(request.nextUrl.searchParams.entries())
    })

    if (!job_id || typeof job_id !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid job_id`)
      return NextResponse.json(
        { success: false, error: 'Job ID is required and must be a string' },
        { status: 400 }
      )
    }

    // Get API URL and API Key from request headers or query params
    const apiUrl = request.headers.get('x-api-url') || request.nextUrl.searchParams.get('apiUrl')
    const apiKey = request.headers.get('x-api-key') || request.nextUrl.searchParams.get('apiKey')

    if (!apiUrl || !apiKey) {
      console.log(`[${requestId}] ❌ Validation failed: Missing API URL or API Key`)
      return NextResponse.json(
        { success: false, error: 'API URL and API Key are required' },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] 🔍 Querying job status:`, {
      job_id,
      apiUrl: apiUrl.replace(/\/api.*$/, '/api/***'), // 隐藏完整URL但保留域名
      hasApiKey: !!apiKey ? '***hidden***' : false
    })

    console.log(`[${requestId}] 📡 Sending status query to: ${apiUrl}/api/generate/${job_id}`)

    // Call the external ComfyUI API to get job status
    const fetchStartTime = Date.now()
    const response = await fetch(`${apiUrl}/api/generate/${job_id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
    })
    const fetchDuration = Date.now() - fetchStartTime

    console.log(`[${requestId}] ⏱️  Status query completed in ${fetchDuration}ms`)
    console.log(`[${requestId}] 📄 Status API response status: ${response.status} ${response.statusText}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[${requestId}] ❌ ComfyUI status API error:`, {
        job_id,
        status: response.status,
        statusText: response.statusText,
        errorText,
        fetchDuration
      })
      return NextResponse.json(
        {
          success: false,
          error: `ComfyUI status API error: ${response.status} ${response.statusText}`
        },
        { status: response.status }
      )
    }

    const apiResponse: ComfyUIJobStatusResponse = await response.json()

    // 👇👇👇【新增代码开始】👇👇👇
    // 兼容处理：获取图片列表
    const images = apiResponse.files || apiResponse.images || []
    const isCompleted = apiResponse.completed || apiResponse.status === 'success'

    // 如果任务完成，且有数据库 ID，且有图片 -> 执行转存
    if (isCompleted && generationId && images.length > 0) {
        try {
            // 1. 检查数据库状态，防止重复上传
            const currentRecord = await prisma.generation.findUnique({
                where: { id: generationId }
            })

            // 只有当数据库还未成功时才更新
            if (currentRecord && currentRecord.status !== 'SUCCESS') {
                console.log(`[${requestId}] 💾 Job completed. Saving to MinIO...`)
                
                // 2. 构造 ComfyUI 图片下载地址 (优先用内网地址)
                const comfyInternalUrl = (process.env.COMFYUI_API_URL_INTERNAL || apiUrl).replace(/\/$/, '')
                let imageUrlToFetch = images[0]
                
                // 如果不是 http 开头，说明是相对路径或文件名
                if (!imageUrlToFetch.startsWith('http')) {
                    if (imageUrlToFetch.startsWith('/')) {
                        // 情况 A：如果是相对路径 (如 /view?filename=...)，直接拼接域名
                        imageUrlToFetch = `${comfyInternalUrl}${imageUrlToFetch}`
                    } else {
                        // 情况 B：如果是纯文件名 (如 ComfyUI_00089_.png)，构造完整路径
                        imageUrlToFetch = `${comfyInternalUrl}/view?filename=${imageUrlToFetch}&type=output`
                    }
                }

                // 3. 上传到 MinIO
                const fileName = `img2img_${generationId}_0.png`
                const minioUrl = await uploadImageToMinio(imageUrlToFetch, fileName)

                if (minioUrl) {
                    // 4. 更新数据库
                    await prisma.generation.update({
                        where: { id: generationId },
                        data: {
                            status: 'SUCCESS',
                            url: toMinioPath(minioUrl),
                        }
                    })
                    console.log(`[${requestId}] ✅ Database updated with MinIO URL`)
                    
                    // 替换返回给前端的图片地址，直接用 MinIO 的
                    images[0] = toPublicUrl(minioUrl)
                }
            }
        } catch (dbError) {
            console.error(`[${requestId}] ⚠️ Failed to save result to DB:`, dbError)
        }
    }
    // 👆👆👆【新增代码结束】👆👆👆

    
    // 新API返回 prompt_id，为了向后兼容，将其映射为 job_id
    const jobId = apiResponse.prompt_id || apiResponse.job_id || job_id

    console.log(`[${requestId}] ✅ ComfyUI status API response:`, {
      job_id,
      prompt_id: apiResponse.prompt_id,
      mapped_job_id: jobId,
      status: apiResponse.status,
      completed: apiResponse.completed,
      message: apiResponse.message,
      hasFiles: !!apiResponse.files && apiResponse.files.length > 0,
      fileCount: apiResponse.files?.length || 0,
      files: apiResponse.files || [],
      hasImages: images.length > 0,
      imageCount: images.length,
      images: images,
      hasError: !!apiResponse.error,
      errorMessage: apiResponse.error,
      elapsedTime: apiResponse.elapsed_time,
      totalQueryTime: Date.now() - parseInt(requestId.split('_')[1])
    })

    // Return the status response with backward compatibility
    // 将新API的字段映射为旧格式，同时保留新字段
    const responseTime = Date.now() - parseInt(requestId.split('_')[1])
    console.log(`[${requestId}] 🎉 Status query completed successfully in ${responseTime}ms`)

    return NextResponse.json({
      ...apiResponse,
      // 向后兼容字段
      job_id: jobId,
      images: images.map(imageUrl => toPublicUrl(imageUrl)), // 将 files 映射为 images
      // 如果新API没有返回这些字段，尝试从 status 和 completed 推断
      progress: apiResponse.progress ?? (apiResponse.completed ? 100 : 0),
    })

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[1])
    console.error(`[${requestId}] 💥 Job status query error after ${responseTime}ms:`, error)

    let errorMessage = 'Internal server error'
    if (error instanceof Error) {
      errorMessage = error.message
      console.error(`[${requestId}] 💥 Status query error details:`, {
        name: error.name,
        message: error.message,
        stack: error.stack
      })
    } else {
      console.error(`[${requestId}] 💥 Unknown status query error type:`, typeof error, error)
    }

    console.log(`[${requestId}] ❌ Status query failed after ${responseTime}ms with error: ${errorMessage}`)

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

export async function DELETE() {
  return NextResponse.json(
    { success: false, error: 'Method not allowed' },
    { status: 405 }
  )
}
