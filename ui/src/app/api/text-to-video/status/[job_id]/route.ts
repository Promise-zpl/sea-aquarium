import { NextRequest, NextResponse } from 'next/server'
import type { ComfyUIJobStatusResponse } from '@/types/text-to-image'
import { prisma } from '@/lib/prisma' // 👈 新增
import { uploadImageToMinio, toMinioPath, toPublicUrl } from '@/lib/s3' // 👈 新增
import { generateVideoThumbnailUrl } from '@/lib/video-thumbnail'

export const runtime = 'nodejs'

type JobRouteContext = {
  params: Promise<{
    job_id?: string
  }>
}

/**
 * Text-to-Video Job Status API Route
 * GET /api/text-to-video/status/[job_id]
 */
export async function GET(
  request: NextRequest,
  context: JobRouteContext
) {
  const requestId = `video_status_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 🔍 Starting video job status query`)

  try {
    const params = (await context.params) || {}
    const job_id = params.job_id as string | undefined

    // 👇👇👇【新增】获取数据库记录 ID 👇👇👇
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
      apiUrl: apiUrl.replace(/\/api.*$/, '/api/***'),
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

    // 新API返回 files 而不是 images，为了向后兼容，将 files 映射为 images
    const images = apiResponse.files || apiResponse.images || []
    
    // 新API返回 prompt_id，为了向后兼容，将其映射为 job_id
    const mappedJobId = apiResponse.prompt_id || apiResponse.job_id || job_id

    // For video, we expect the response to have a video URL
    // The API might return video in files/images array or a separate video field
    // Check if response has a video field (from our status route processing)
    let videoUrl = ''
    if ((apiResponse as any).video) {
      videoUrl = (apiResponse as any).video
    } else if (images && images.length > 0) {
      // If files/images array contains video URL, use the first one
      videoUrl = images[0]
    }

    // 👇👇👇【新增代码开始：转存视频到 MinIO】👇👇👇
    const isCompleted = apiResponse.completed || apiResponse.status === 'success' || (apiResponse.status as string) === 'completed'

    if (isCompleted && generationId && videoUrl) {
      try {
        // 1. 检查数据库状态，防止重复上传
        const currentRecord = await prisma.generation.findUnique({
          where: { id: generationId }
        })

        if (!currentRecord) return

        let finalVideoUrl = currentRecord.url

        if (!finalVideoUrl) {
          console.log(`[${requestId}] 💾 Job completed. Saving Video to MinIO...`)

          // 2. 构造 ComfyUI 视频下载地址 (优先用内网地址)
          const comfyInternalUrl = (process.env.COMFYUI_API_URL_INTERNAL || apiUrl).replace(/\/$/, '')
          let videoUrlToFetch = videoUrl

          if (!videoUrlToFetch.startsWith('http')) {
            // 处理相对路径或文件名
            if (videoUrlToFetch.startsWith('/')) {
              videoUrlToFetch = `${comfyInternalUrl}${videoUrlToFetch}`
            } else {
              videoUrlToFetch = `${comfyInternalUrl}/view?filename=${videoUrlToFetch}&type=output`
            }
          }

          // 3. 上传到 MinIO
          const extension = videoUrlToFetch.split('.').pop()?.split('?')[0] || 'mp4'
          const minioFileName = `text2video_${generationId}.${extension}`

          const minioUrl = await uploadImageToMinio(videoUrlToFetch, minioFileName)

          if (minioUrl) {
            finalVideoUrl = minioUrl
          }
        }

        let thumbnailUrl = currentRecord.thumbnailUrl
        if (finalVideoUrl && !thumbnailUrl) {
          thumbnailUrl = await generateVideoThumbnailUrl(toPublicUrl(finalVideoUrl), generationId)
        }

        if (finalVideoUrl || thumbnailUrl) {
          await prisma.generation.update({
            where: { id: generationId },
            data: {
              status: 'SUCCESS',
              url: finalVideoUrl ? toMinioPath(finalVideoUrl) : currentRecord.url,
              thumbnailUrl: thumbnailUrl ? toMinioPath(thumbnailUrl) : currentRecord.thumbnailUrl,
            }
          })
        }

        if (finalVideoUrl) {
          console.log(`[${requestId}] ✅ Database updated with Video URL: ${finalVideoUrl}`)

          // 替换返回给前端的 URL，让前端直接用 MinIO 的视频
          videoUrl = toPublicUrl(finalVideoUrl)
          if (images.length > 0) images[0] = toPublicUrl(finalVideoUrl)
        }
      } catch (dbError) {
        console.error(`[${requestId}] ⚠️ Failed to save video to DB/MinIO:`, dbError)
      }
    }
    // 👆👆👆【新增代码结束】👆👆👆

    // 推断进度：如果新API没有返回 progress，根据 completed 状态推断
    let progress = apiResponse.progress
    if (progress === undefined && apiResponse.completed !== undefined) {
      progress = apiResponse.completed ? 100 : 0
    }

    console.log(`[${requestId}] ✅ ComfyUI status API response:`, {
      job_id,
      prompt_id: apiResponse.prompt_id,
      mapped_job_id: mappedJobId,
      status: apiResponse.status,
      completed: apiResponse.completed,
      progress: progress,
      message: apiResponse.message,
      hasFiles: !!apiResponse.files && apiResponse.files.length > 0,
      fileCount: apiResponse.files?.length || 0,
      hasImages: images.length > 0,
      imageCount: images.length,
      hasVideo: !!videoUrl,
      videoUrl: videoUrl || 'N/A',
      hasError: !!apiResponse.error,
      errorMessage: apiResponse.error,
      elapsedTime: apiResponse.elapsed_time,
      totalQueryTime: Date.now() - parseInt(requestId.split('_')[2])
    })

    // Return the status response with video URL
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.log(`[${requestId}] 🎉 Status query completed successfully in ${responseTime}ms`)

    // Return response in a format compatible with video generation
    // 将新API的字段映射为旧格式以保持向后兼容
    return NextResponse.json({
      ...apiResponse,
      job_id: mappedJobId, // 映射后的 job_id
      images: images.map(imageUrl => toPublicUrl(imageUrl)), // 映射后的 images（来自 files）
      video: toPublicUrl(videoUrl), // Add video field for easier access
      progress: progress, // 推断后的进度
      current_step: apiResponse.current_step,
      total_steps: apiResponse.total_steps
    })

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.error(`[${requestId}] 💥 Video job status query error after ${responseTime}ms:`, error)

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

