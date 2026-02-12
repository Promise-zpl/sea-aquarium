import { NextRequest, NextResponse } from 'next/server'
import type { ComfyUIGenerateRequest, ComfyUIGenerateResponse } from '@/types/text-to-image'
import { auth } from '@/auth' // 👈 新增
import { prisma } from '@/lib/prisma' // 👈 新增
import { deleteImageFromMinio, toMinioPath, toPublicUrl } from '@/lib/s3' // 👈 新增
import { generateVideoThumbnailUrl, isThumbnailMostlyBlack } from '@/lib/video-thumbnail'

export const runtime = 'nodejs'
/**
 * Image-to-Video Generation API Route (ComfyUI Compatible)
 * POST /api/image-to-video/generate
 */
export async function POST(request: NextRequest) {
  const requestId = `img2vid_gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 🚀 Starting image-to-video generation request`)

  try {
    const body = await request.json()

    // Read API URL/Key from headers (do not require in body)
    const apiUrl = request.headers.get('x-api-url')
    const apiKey = request.headers.get('x-api-key')

    console.log(`[${requestId}] 📥 Request received:`, {
      hasStartImage: !!body.startImage,
      hasEndImage: !!body.endImage,
      hasPrompt: !!body.prompt,
      hasWorkflow: !!body.workflow,
      workflow: body.workflow || 'text2video_basic (default)',
      hasApiUrl: !!apiUrl,
      hasApiKey: !!apiKey ? '***hidden***' : false
    })

    // Validate required fields
    if (!body.startImage || typeof body.startImage !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid start image`)
      return NextResponse.json(
        { success: false, error: 'Start image is required and must be a string (filename)' },
        { status: 400 }
      )
    }

    if (!body.endImage || typeof body.endImage !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid end image`)
      return NextResponse.json(
        { success: false, error: 'End image is required and must be a string (filename)' },
        { status: 400 }
      )
    }

    if (!body.prompt || typeof body.prompt !== 'string' || !body.prompt.trim()) {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid prompt`)
      return NextResponse.json(
        { success: false, error: 'Prompt is required and must be a non-empty string' },
        { status: 400 }
      )
    }

    // Workflow is optional, use default if not provided
    const workflowValue = body.workflow || 'text2video_basic'

    if (!apiUrl || typeof apiUrl !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid API URL`)
      return NextResponse.json(
        { success: false, error: 'API URL is required and must be a string' },
        { status: 400 }
      )
    }

    if (!apiKey || typeof apiKey !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid API Key`)
      return NextResponse.json(
        { success: false, error: 'API Key is required and must be a string' },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] ✅ All validation passed`)

    // 👇👇👇【新增代码开始】👇👇👇
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    const userId = session.user.id

    // 在数据库创建 PENDING 记录
    const paramsToStore = {
      ...body,
      startImage: body.startImage,
      endImage: body.endImage,
      workflow: workflowValue,
      cfg: body.cfgScale ?? body.cfg,
      provider: body.provider || 'COMFYUI'
    }

    const newGeneration = await prisma.generation.create({
      data: {
        userId: userId,
        type: 'IMAGE_TO_VIDEO', // ⚠️ 标记为图生视频
        prompt: body.prompt,
        url: '', 
        status: 'PENDING',
        // 将原图路径存入 params，方便前端回显
        params: JSON.stringify(paramsToStore),
      }
    })
    console.log(`[${requestId}] 📝 Database record created: ${newGeneration.id}`)
    // 👆👆👆【新增代码结束】👆👆👆

    // Prepare the request to ComfyUI API
    // Pass start/end images at top-level (no custom_params)
    const apiRequestData: ComfyUIGenerateRequest = {
      prompt: body.prompt.trim(), // Required prompt for video description
      negative_prompt: body.negativePrompt || '',
      workflow: workflowValue,
      start_image: body.startImage,
      end_image: body.endImage
    }

    // Log the exact outbound request (masking API key)
    console.log(`[${requestId}] 🔧 Prepared ComfyUI API request:`, {
      apiUrl,
      workflow: apiRequestData.workflow,
      startImage: apiRequestData.start_image,
      endImage: apiRequestData.end_image,
      prompt: body.prompt ? `${body.prompt.substring(0, 50)}${body.prompt.length > 50 ? '...' : ''}` : 'N/A',
      promptLength: body.prompt?.length || 0,
      negativePromptLength: body.negativePrompt?.length || 0,
      headers: {
        'Content-Type': 'application/json',
        Authorization: apiKey ? 'Bearer ***hidden***' : 'None'
      },
      body: apiRequestData
    })

    console.log(`[${requestId}] 📡 Sending request to ComfyUI API at: ${apiUrl}/api/generate`)

    // Call the external ComfyUI API
    const fetchStartTime = Date.now()
    const response = await fetch(`${apiUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(apiRequestData),
    })
    const fetchDuration = Date.now() - fetchStartTime

    console.log(`[${requestId}] ⏱️  API request completed in ${fetchDuration}ms`)
    console.log(`[${requestId}] 📄 API Response status: ${response.status} ${response.statusText}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[${requestId}] ❌ ComfyUI API error:`, {
        status: response.status,
        statusText: response.statusText,
        errorText,
        fetchDuration
      })
      return NextResponse.json(
        {
          success: false,
          error: `ComfyUI API error: ${response.status} ${response.statusText}`
        },
        { status: response.status }
      )
    }

    const apiResponse: ComfyUIGenerateResponse = await response.json()

    // 新API返回 prompt_id，为了向后兼容，将其映射为 job_id
    const jobId = apiResponse.prompt_id || apiResponse.job_id

    console.log(`[${requestId}] ✅ ComfyUI API response:`, {
      success: !!jobId,
      prompt_id: apiResponse.prompt_id,
      job_id: jobId,
      client_id: apiResponse.client_id,
      status: apiResponse.status,
      message: apiResponse.message,
      workflow: apiResponse.workflow,
      hasImages: !!apiResponse.images && apiResponse.images.length > 0,
      imageCount: apiResponse.images?.length || 0,
      hasMetadata: !!apiResponse.metadata,
      totalProcessingTime: Date.now() - parseInt(requestId.split('_')[2])
    })

    if (!jobId) {
      console.error(`[${requestId}] ❌ No job_id or prompt_id in API response`)
      return NextResponse.json(
        {
          success: false,
          error: 'No job ID received from ComfyUI API'
        },
        { status: 500 }
      )
    }

    // Return success response with job_id
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.log(`[${requestId}] 🎉 Image-to-video generation request completed successfully in ${responseTime}ms`)

    return NextResponse.json({
      success: true,
      job_id: jobId,
      generationId: newGeneration.id, // 👈 新增：返回数据库 ID
      status: apiResponse.status,
      message: apiResponse.message || 'Image-to-video task created'
    })

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.error(`[${requestId}] 💥 Image-to-video generation error after ${responseTime}ms:`, error)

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

    console.log(`[${requestId}] ❌ Request failed after ${responseTime}ms with error: ${errorMessage}`)

    return NextResponse.json(
      {
        success: false,
        error: errorMessage
      },
      { status: 500 }
    )
  }
}

// 👇👇👇【新增 GET：获取图生视频历史】👇👇👇
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = session.user.id

    const history = await prisma.generation.findMany({
      where: { userId: userId, type: 'IMAGE_TO_VIDEO' },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    const recordsNeedingThumbnails = history
      .filter((record) => record.status === 'SUCCESS' && record.url)
      .slice(0, 3)

    for (const record of recordsNeedingThumbnails) {
      const shouldRegenerate = !record.thumbnailUrl
        ? true
        : await isThumbnailMostlyBlack(toPublicUrl(record.thumbnailUrl))

      if (!shouldRegenerate) continue

      const thumbnailUrl = await generateVideoThumbnailUrl(toPublicUrl(record.url), record.id)
      if (thumbnailUrl) {
        await prisma.generation.update({
          where: { id: record.id },
          data: { thumbnailUrl: toMinioPath(thumbnailUrl) }
        })
        record.thumbnailUrl = toMinioPath(thumbnailUrl)
      }
    }

    const formattedHistory = history.map(record => {
      let params: any = {}
      try { params = typeof record.params === 'string' ? JSON.parse(record.params) : record.params } catch (e) {}

      // 构造 MinIO 完整路径 (如果 params 里存的是相对路径)
      // 注意：这里假设前端能处理全链接或相对路径，或者我们统一返回 URL
      // 为了简单，我们直接返回 params 里的值，前端 Upload 接口返回的通常是 path
      
      return {
        id: record.id,
        jobId: params['jobId'] || record.id,
        prompt: record.prompt,
        resultVideo: record.status === 'SUCCESS' ? toPublicUrl(record.url) : null,
        thumbnailUrl: record.thumbnailUrl ? toPublicUrl(record.thumbnailUrl) : null,
        status: record.status.toLowerCase(),
        timestamp: new Date(record.createdAt).getTime(),
        // 回显原图
        startFrame: toPublicUrl(params.startImage || ''),
        endFrame: toPublicUrl(params.endImage || ''),
        message: record.status === 'SUCCESS' ? 'Completed' : 'Processing...',
      }
    })

    return NextResponse.json({ success: true, data: formattedHistory })
  } catch (error) {
    console.error('Fetch history error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch history' }, { status: 500 })
  }
}

// 👇👇👇【新增 DELETE：删除记录】👇👇👇
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = session.user.id

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

    const record = await prisma.generation.findUnique({ where: { id } })
    if (!record) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (record.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // 删除 MinIO 文件
    if (record.url) {
        await deleteImageFromMinio(record.url)
    }

    // 删除数据库记录
    await prisma.generation.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete error:', error)
    return NextResponse.json({ success: false }, { status: 500 })
  }
}
