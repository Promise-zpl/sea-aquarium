import { NextRequest, NextResponse } from 'next/server'
import type { ComfyUIGenerateRequest, ComfyUIGenerateResponse } from '@/types/text-to-image'
import { auth } from '@/auth' // 👈 新增
import { prisma } from '@/lib/prisma' // 👈 新增
import { deleteImageFromMinio, toMinioPath, toPublicUrl } from '@/lib/s3' // 👈 新增
import { generateVideoThumbnailUrl, isThumbnailMostlyBlack } from '@/lib/video-thumbnail'

export const runtime = 'nodejs'

/**
 * Text-to-Video Generation API Route (ComfyUI Compatible)
 * POST /api/text-to-video/generate
 */
export async function POST(request: NextRequest) {
  const requestId = `video_gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

  console.log(`[${requestId}] 🚀 Starting text-to-video generation request`)

  try {
    const body = await request.json()

    console.log(`[${requestId}] 📥 Request received:`, {
      hasPrompt: !!body.prompt,
      promptLength: body.prompt?.length || 0,
      hasWorkflow: !!body.workflow,
      hasApiUrl: !!body.apiUrl,
      hasApiKey: !!body.apiKey ? '***hidden***' : false
    })

    // Validate required fields
    if (!body.prompt || typeof body.prompt !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid prompt`)
      return NextResponse.json(
        { success: false, error: 'Prompt is required and must be a string' },
        { status: 400 }
      )
    }

    if (!body.workflow || typeof body.workflow !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid workflow`)
      return NextResponse.json(
        { success: false, error: 'Workflow is required and must be a string' },
        { status: 400 }
      )
    }

    if (!body.apiUrl || typeof body.apiUrl !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid API URL`)
      return NextResponse.json(
        { success: false, error: 'API URL is required and must be a string' },
        { status: 400 }
      )
    }

    if (!body.apiKey || typeof body.apiKey !== 'string') {
      console.log(`[${requestId}] ❌ Validation failed: Missing or invalid API Key`)
      return NextResponse.json(
        { success: false, error: 'API Key is required and must be a string' },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] ✅ Basic validation passed`)

    // Validate optional parameters
    const validationErrors = []

    if (body.width !== undefined) {
      if (typeof body.width !== 'number') {
        validationErrors.push('Width must be a number')
      } else if (body.width < 64 || body.width > 2048) {
        validationErrors.push('Width must be between 64 and 2048')
      } else if (body.width % 8 !== 0) {
        validationErrors.push(`Width must be divisible by 8 (current value: ${body.width}, nearest valid: ${Math.round(body.width / 8) * 8})`)
      }
    }

    if (body.height !== undefined) {
      if (typeof body.height !== 'number') {
        validationErrors.push('Height must be a number')
      } else if (body.height < 64 || body.height > 2048) {
        validationErrors.push('Height must be between 64 and 2048')
      } else if (body.height % 8 !== 0) {
        validationErrors.push(`Height must be divisible by 8 (current value: ${body.height}, nearest valid: ${Math.round(body.height / 8) * 8})`)
      }
    }

    if (body.steps !== undefined && (typeof body.steps !== 'number' || body.steps < 1 || body.steps > 100)) {
      validationErrors.push('Steps must be a number between 1-100')
    }

    if (body.cfgScale !== undefined && (typeof body.cfgScale !== 'number' || body.cfgScale < 1 || body.cfgScale > 20)) {
      validationErrors.push('CFG Scale must be a number between 1.0-20.0')
    }

    if (body.batchSize !== undefined && (typeof body.batchSize !== 'number' || body.batchSize < 1 || body.batchSize > 4)) {
      validationErrors.push('Batch Size must be a number between 1-4')
    }

    if (validationErrors.length > 0) {
      console.log(`[${requestId}] ❌ Optional parameter validation failed:`, validationErrors)
      return NextResponse.json(
        { success: false, error: validationErrors.join('; ') },
        { status: 400 }
      )
    }

    console.log(`[${requestId}] ✅ All validation passed`)

    // Prepare the request to ComfyUI API
    const apiRequestData: ComfyUIGenerateRequest = {
      prompt: body.prompt,
      negative_prompt: body.negativePrompt || '',
      workflow: body.workflow,
      custom_params: body.customParams
    }

    if (body.width !== undefined) {
      apiRequestData.width = body.width
    }
    if (body.height !== undefined) {
      apiRequestData.height = body.height
    }
    if (body.steps !== undefined) {
      apiRequestData.steps = body.steps
    }
    if (body.cfgScale !== undefined) {
      apiRequestData.cfg_scale = body.cfgScale
    }
    if (body.seed !== undefined) {
      apiRequestData.seed = body.seed
    }
    if (body.samplerName !== undefined) {
      apiRequestData.sampler_name = body.samplerName
    }
    if (body.batchSize !== undefined) {
      apiRequestData.batch_size = body.batchSize
    }
    if (body.outputFormat !== undefined) {
      apiRequestData.output_format = body.outputFormat
    }

    console.log(`[${requestId}] 🔧 Prepared ComfyUI API request:`, {
      apiUrl: body.apiUrl,
      workflow: body.workflow,
      promptPreview: body.prompt.substring(0, 100) + (body.prompt.length > 100 ? '...' : ''),
      promptLength: body.prompt.length,
      negativePromptLength: body.negativePrompt?.length || 0,
      width: apiRequestData.width,
      height: apiRequestData.height,
      steps: apiRequestData.steps,
      cfg_scale: apiRequestData.cfg_scale,
      seed: apiRequestData.seed,
      sampler_name: apiRequestData.sampler_name,
      batch_size: apiRequestData.batch_size,
      output_format: apiRequestData.output_format
    })

    // 👇👇👇【新增代码开始】👇👇👇
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }
    const userId = session.user.id

    // 在数据库创建 PENDING 记录
    const paramsToStore = {
      ...body,
      workflow: body.workflow || 'text2video_basic',
      cfg: body.cfgScale ?? body.cfg,
      provider: body.provider || 'COMFYUI'
    }

    const newGeneration = await prisma.generation.create({
      data: {
        userId: userId,
        type: 'TEXT_TO_VIDEO', // ⚠️ 标记为文生视频
        prompt: body.prompt,
        url: '', 
        status: 'PENDING',
        params: JSON.stringify(paramsToStore),
      }
    })
    console.log(`[${requestId}] 📝 Database record created: ${newGeneration.id}`)
    // 👆👆👆【新增代码结束】👆👆👆

    console.log(`[${requestId}] 📡 Sending request to ComfyUI API at: ${body.apiUrl}/api/generate`)

    // Call the external ComfyUI API
    const fetchStartTime = Date.now()
    const response = await fetch(`${body.apiUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${body.apiKey}`,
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

    // Return success response with job_id (使用 prompt_id 作为 job_id 以保持向后兼容)
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.log(`[${requestId}] 🎉 Request completed successfully in ${responseTime}ms`)

    return NextResponse.json({
      success: true,
      job_id: jobId, // 返回映射后的 job_id
      generationId: newGeneration.id, // 👈 新增：返回数据库 ID
      status: apiResponse.status,
      message: apiResponse.message
    })

  } catch (error) {
    const responseTime = Date.now() - parseInt(requestId.split('_')[2])
    console.error(`[${requestId}] 💥 Text-to-video generation error after ${responseTime}ms:`, error)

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

// 👇👇👇【新增 GET：获取当前用户的文生视频历史】👇👇👇
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const userId = session.user.id

    const history = await prisma.generation.findMany({
      where: { userId: userId, type: 'TEXT_TO_VIDEO' }, // 👈 只查文生视频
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

    // 格式化数据
    const formattedHistory = history.map(record => {
      let params: any = {}
      try { params = typeof record.params === 'string' ? JSON.parse(record.params) : record.params } catch (e) {}

        return {
          id: record.id,
          jobId: params['jobId'] || record.id,
          prompt: record.prompt,
          resultVideo: record.status === 'SUCCESS' ? toPublicUrl(record.url) : null, // 👈 映射视频 URL
          thumbnailUrl: record.thumbnailUrl ? toPublicUrl(record.thumbnailUrl) : null,
          status: record.status.toLowerCase(),
          createdAt: record.createdAt,
        metadata: {
          width: params['width'],
          height: params['height'],
          steps: params['steps'],
          cfgScale: params['cfgScale'],
          seed: params['seed'],
          workflow: params['workflow']
        }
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

